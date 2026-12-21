// The ledger: accounts, entries, balances, message import, backup. No DOM, so it can be tested in Node.
(function (root) {
  'use strict';

  const Sms = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./sms.js') : root.SikaSms;
  const Cats = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./categories.js') : root.SikaCats;
  const DAY = 86400000;
  const OWN = 'Own transfer';
  const FEES = 'Fees & E-Levy';

  // Spending has its own list in categories.js.
  const CATS_IN = ['Salary & Freelance', 'Money received', 'Refund', 'Interest', OWN];

  const round = n => Math.round(n * 100) / 100;
  /** Works out "12.50 + 3 × 4". Multiplying and dividing go first. A sign left at the end is ignored. NaN when it is not a sum. */
  function calc(text) {
    const t = String(text).replace(/[,\s]/g, '').replace(/[×x*]/gi, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/[+\-*/]$/, '');
    if (!/^(\d+\.?\d*|\.\d+)([+\-*/](\d+\.?\d*|\.\d+))*$/.test(t)) return NaN;
    const part = t.split(/([+\-*/])/);
    const sum = [+part[0]];
    for (let i = 1; i < part.length; i += 2) {
      const n = +part[i + 1];
      if (part[i] === '*') sum.push(sum.pop() * n);
      else if (part[i] === '/') sum.push(sum.pop() / n);
      else sum.push(part[i] === '-' ? -n : n);
    }
    const r = sum.reduce((a, b) => a + b, 0);
    return isFinite(r) ? Math.round((r + Math.sign(r) * 1e-9) * 100) / 100 : NaN;
  }
  let counter = 0;
  const newId = p => p + Date.now().toString(36) + (counter++).toString(36) + Math.random().toString(36).slice(2, 6);

  function emptyState() {
    return {
      v: 3,
      accounts: [{ id: 'cash', name: 'Cash', kind: 'cash', provider: null, sender: null, tail: '', sim: null, hidden: false, check: null }],
      txs: [],
      skipped: {},
      rules: {},
      unread: [],
      newSenders: {},
      ignoredSenders: {},
      closed: [],
      goal: null,
      plan: null,
      myCats: [],
      sync: { since: null, last: 0, ranAt: 0 }
    };
  }

  const account = (s, id) => s.accounts.find(a => a.id === id);

  function addAccount(s, a) {
    const acc = { id: newId('a'), name: 'Account', kind: 'bank', provider: null, sender: null, tail: '', sim: null, hidden: false, check: null, ...a };
    s.accounts.push(acc);
    reopen(s, acc);
    return acc;
  }

  // ---- Deleted wallets ----
  // A deleted wallet leaves a note in s.closed, so its messages do not bring it back: what fed it, and the keys of the messages it held.
  const feeds = (a, provider, sender) => !!((provider && a.provider === provider) || (sender && a.sender === sender));
  const sameFeed = (c, a) => (c.kind === 'cash' && a.kind === 'cash') ||
    (feeds(c, a.provider, a.sender) && (!c.tail || !a.tail || c.tail === a.tail) && (c.sim === null || a.sim === null || c.sim === a.sim));
  function reopen(s, acc) { s.closed = s.closed.filter(c => !sameFeed(c, acc)); }

  /** Deletes a wallet and its entries. The other half of a move stays in the other wallet. Returns what undoRemoveAccount needs. */
  function removeAccount(s, id, now) {
    const at = s.accounts.findIndex(a => a.id === id);
    const acc = s.accounts[at];
    const txs = s.txs.filter(t => t.acc === id);
    const ids = new Set(txs.map(t => t.id));
    const links = s.txs.filter(t => t.acc !== id && ids.has(t.link)).map(t => [t, t.link]);
    links.forEach(([t]) => { t.link = null; });
    s.accounts = s.accounts.filter(a => a !== acc);
    s.txs = s.txs.filter(t => t.acc !== id);
    const closed = acc.provider || acc.sender || (acc.kind === 'cash' && !s.accounts.some(a => a.kind === 'cash'))
      ? { id: acc.id, name: acc.name, kind: acc.kind, provider: acc.provider, sender: acc.sender, tail: acc.tail, sim: acc.sim, when: now, keys: txs.map(t => t.key).filter(Boolean) } : null;
    if (closed) s.closed.push(closed);
    return { acc, at, txs, links, closed };
  }
  function undoRemoveAccount(s, gone) {
    s.closed = s.closed.filter(c => c !== gone.closed);
    s.accounts.splice(gone.at, 0, gone.acc);
    s.txs.push(...gone.txs);
    gone.links.forEach(([t, link]) => { t.link = link; });
  }
  /** Puts the wallet back, empty. Reading the messages again fills it. */
  function bringBack(s, id) {
    const c = s.closed.find(x => x.id === id);
    return addAccount(s, { name: c.name, kind: c.kind, provider: c.provider, sender: c.sender, tail: c.tail, sim: c.sim });
  }

  // Does this message belong to a deleted wallet? While another wallet has the same sender, only a matching SIM or account number says so.
  function isClosed(s, msg, provider, tail) {
    const id = provider && provider.id;
    const exact = a => (a.sim !== null && a.sim === msg.sim) || (a.kind !== 'momo' && !!a.tail && a.tail === tail);
    const open = s.accounts.filter(a => feeds(a, id, msg.sender));
    const shut = s.closed.filter(c => feeds(c, id, msg.sender));
    if (open.length) return shut.some(exact) && !open.some(exact);
    return shut.some(c => (c.sim === null || !msg.sim || c.sim === msg.sim) && (c.kind === 'momo' || !c.tail || !tail || c.tail === tail));
  }

  const order = (a, b) => a.when - b.when || (a.ts || 0) - (b.ts || 0) || (a.smsId || 0) - (b.smsId || 0) || (a.id < b.id ? -1 : 1);
  const net = t => (t.dir === 'in' ? t.amount : -t.amount) - (t.fee || 0);

  // The newest message that states a balance decides it. Entries made after that message move it up or down.
  function balanceOf(s, accId) {
    const acc = account(s, accId);
    const list = s.txs.filter(t => t.acc === accId).sort(order);
    let from = -1;
    for (let i = list.length - 1; i >= 0; i--) if (list[i].bal !== null && list[i].bal !== undefined) { from = i; break; }
    const check = acc && acc.check;
    let anchor = null;
    let later = [];
    if (from >= 0) {
      anchor = { value: list[from].bal, when: list[from].when, ts: list[from].ts || 0, basis: 'message' };
      later = list.slice(from + 1);
    }
    if (check && (!anchor || check.when > anchor.when || (check.when === anchor.when && (check.ts || 0) > anchor.ts))) {
      anchor = { value: check.value, when: check.when, ts: check.ts || 0, basis: check.from };
      later = list.filter(t => t.when > check.when);
    }
    if (!anchor) return { value: null, basis: 'none', when: null, changes: 0 };
    return { value: round(anchor.value + later.reduce((sum, t) => sum + net(t), 0)), basis: anchor.basis, when: anchor.when, changes: later.length };
  }

  function total(s) {
    let value = 0, known = 0, unknown = 0;
    for (const a of s.accounts) {
      if (a.hidden) continue;
      const b = balanceOf(s, a.id);
      if (b.value === null) unknown++;
      else { value += b.value; known++; }
    }
    return { value: round(value), known, unknown };
  }

  /** The next payday after today. day 0 means the month runs out, and a 31st falls on the last day of a short month. */
  function nextPayday(day, now) {
    const d = new Date(now);
    const on = m => new Date(d.getFullYear(), m, Math.min(day, new Date(d.getFullYear(), m + 1, 0).getDate())).getTime();
    if (!day) return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    return on(d.getMonth()) > now ? on(d.getMonth()) : on(d.getMonth() + 1);
  }

  /** What can go out today so the money lasts until payday: (what you had this morning - what you keep aside) / days left, less what went out today. */
  function safeToday(s, plan, now) {
    const counted = s.accounts.filter(a => !a.hidden && balanceOf(s, a.id).value !== null).map(a => a.id);
    const d = new Date(now);
    const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const until = nextPayday(plan.day, now);
    const days = Math.round((until - today) / DAY);
    if (!counted.length) return { known: false, until, days };
    const have = total(s).value;
    const spent = flows(s.txs.filter(t => t.when >= today && t.when <= now && counted.includes(t.acc))).spent;
    const free = round(have + spent - plan.keep);
    const down = n => Math.floor(Math.max(0, n) * 100 + 1e-6) / 100;
    const perDay = down(free / days);
    return {
      known: true, until, days, have, spent, perDay,
      left: round(Math.max(0, perDay - spent)), over: round(Math.max(0, spent - perDay)),
      short: round(Math.max(0, plan.keep - have)), tomorrow: days > 1 ? down((have - plan.keep) / (days - 1)) : null
    };
  }

  function setBalance(s, accId, value, now) {
    account(s, accId).check = { value: round(value), when: now, ts: now, from: 'you' };
  }

  function inRange(s, from, to, accId) {
    return s.txs.filter(t => t.when >= from && t.when < to && (!accId || t.acc === accId));
  }

  // Moves between your own accounts are not income or spending, but their fees are real spending.
  function flows(list) {
    let income = 0, spent = 0;
    const byCat = {};
    for (const t of list) {
      if (t.fee) { spent += t.fee; byCat[FEES] = (byCat[FEES] || 0) + t.fee; }
      if (t.cat === OWN) continue;
      if (t.dir === 'in') income += t.amount;
      else { spent += t.amount; byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; }
    }
    // The same spending added up by group, each with the categories inside it, biggest first.
    const by = {};
    Object.entries(byCat).forEach(([cat, v]) => {
      const g = by[Cats.groupOf(cat)] = by[Cats.groupOf(cat)] || { name: Cats.groupOf(cat), sum: 0, cats: [] };
      g.sum += v;
      g.cats.push([cat, round(v)]);
    });
    const groups = Object.values(by).sort((a, b) => b.sum - a.sum);
    groups.forEach(g => { g.sum = round(g.sum); g.cats.sort((a, b) => b[1] - a[1]); });
    return { income: round(income), spent: round(spent), byCat, groups };
  }

  function makeIndex(s) {
    const keys = new Set(Object.keys(s.skipped));
    s.txs.forEach(t => t.key && keys.add(t.key));
    const hashes = new Set();
    keys.forEach(k => { if (k.startsWith('h:')) hashes.add(k.split(':')[1]); });
    return { keys, hashes, closed: new Set(s.closed.flatMap(c => c.keys)) };
  }

  function route(s, msg, parsed) {
    const provider = msg.sender ? Sms.providerForSender(msg.sender) : Sms.providerForBody(msg.body);
    let found = s.accounts.filter(a => (provider && a.provider === provider.id) || (msg.sender && a.sender === msg.sender));
    if (!found.length) {
      if (!provider) return null;
      return addAccount(s, { name: provider.name, kind: provider.kind, provider: provider.id, tail: provider.kind === 'bank' ? parsed.tail || '' : '' });
    }
    const bySim = found.filter(a => a.sim !== null && a.sim === msg.sim);
    found = bySim.length ? bySim : found.filter(a => a.sim === null).length ? found.filter(a => a.sim === null) : found;
    if (found[0].kind === 'momo' || !parsed.tail) return found[0];
    const exact = found.find(a => a.tail === parsed.tail);
    if (exact) return exact;
    const open = found.find(a => !a.tail);
    if (open) { open.tail = parsed.tail; return open; }
    return addAccount(s, { name: `${provider ? provider.name : found[0].name.replace(/ \d+$/, '')} ${parsed.tail}`, kind: found[0].kind, provider: found[0].provider, sender: found[0].sender, tail: parsed.tail });
  }

  const ruleKey = (title, dir) => dir + ':' + title.toLowerCase();

  // An entry typed by hand for the same payment becomes the message's entry instead of a second one.
  function findTyped(s, accId, p, when) {
    return s.txs.find(t => !t.key && !t.link && t.acc === accId && t.dir === p.dir && t.amount === p.amount &&
      (t.old ? Math.abs(t.when - when) < 60 * DAY : new Date(t.when).toDateString() === new Date(when).toDateString()));
  }

  /** msg: { id, sender, body, ts, sim }. A pasted message has no id, sender or ts. */
  function importMessage(s, msg, index, now) {
    if (msg.sender && !Sms.isNamedSender(msg.sender)) return { type: 'ignored' };
    if (msg.sender && s.ignoredSenders[msg.sender]) return { type: 'ignored' };
    const p = Sms.parse(msg.body, msg.ts || 0);
    if (p.status === 'ignore') return { type: 'ignored' };

    const ts = msg.ts || 0;
    const known = msg.sender ? Sms.providerForSender(msg.sender) : Sms.providerForBody(msg.body);
    // An alert you paste yourself still counts, and opens the wallet again.
    if (msg.sender && isClosed(s, msg, known, p.tail)) return { type: 'ignored' };
    const mapped = known || s.accounts.some(a => msg.sender && a.sender === msg.sender);

    if (p.status === 'unread') {
      if (!mapped || !msg.sender) return { type: 'unread' };
      const key = `u:${Sms.hash(msg.body)}:${ts}`;
      if (!s.skipped[key] && !s.unread.some(u => u.key === key)) {
        s.unread.push({ key, smsId: msg.id, sender: msg.sender, when: ts });
        if (s.unread.length > 60) s.unread.shift();
      }
      return { type: 'unread' };
    }

    if (!mapped) {
      if (!msg.sender) return { type: 'needsAccount', parsed: p };
      const seen = s.newSenders[msg.sender] || { count: 0, last: 0 };
      if (ts > seen.last) { seen.count++; seen.last = ts; }
      s.newSenders[msg.sender] = seen;
      return { type: 'newSender' };
    }

    if (p.status === 'balance') {
      const acc = route(s, msg, p);
      const when = p.when || now;
      if (!acc.check || when > acc.check.when) acc.check = { value: p.balance, when, ts, from: 'message' };
      return { type: 'balance', acc };
    }

    const provId = known ? known.id : 's-' + msg.sender;
    const h = Sms.hash(msg.body);
    const key = p.txnId ? `i:${provId}:${p.txnId}:${p.dir}` : `h:${h}:${ts}`;
    if (msg.sender && index.closed.has(key)) return { type: 'ignored' };
    if (index.keys.has(key) || index.keys.has(`h:${h}:0`) || (!ts && index.hashes.has(h))) return { type: 'dup' };
    index.keys.add(key);
    if (!p.txnId) index.hashes.add(h);

    const acc = route(s, msg, p);
    const when = p.when || now;
    const facts = { amount: p.amount, fee: p.fee, when, ts, bal: p.balance, ref: p.reference, key, src: msg.sender ? 'sms' : 'paste', smsId: msg.id || null, sim: msg.sim || null, dateFrom: p.dateFrom };

    const typed = findTyped(s, acc.id, p, when);
    if (typed) {
      Object.assign(typed, facts);
      if (typed.old) { typed.title = p.title; typed.cat = knownCat(s, p.title, p.dir) || closer(p); delete typed.old; }
      // Version 1.0 stored the fee as its own entry; the message already carries it.
      const oldFee = p.fee > 0 ? s.txs.findIndex(t => t.old && t.acc === acc.id && t.amount === p.fee && / Fee \/ E-Levy$/.test(t.title)) : -1;
      if (oldFee > -1) s.txs.splice(oldFee, 1);
      return { type: 'merged', tx: typed };
    }

    const tx = { id: newId('t'), acc: acc.id, dir: p.dir, title: p.title, cat: knownCat(s, p.title, p.dir) || closer(p), link: null, ...facts };
    s.txs.push(tx);
    if (p.cashOut && tx.cat === OWN) linkCash(s, tx, acc);
    return { type: 'added', tx };
  }

  const knownCat = (s, title, dir) => s.rules[ruleKey(title, dir)] || null;

  // The message gives a broad category. Name the exact one only when it sits inside that broad one.
  function closer(p) {
    const c = p.dir === 'out' && !p.cashOut ? Cats.guess(`${p.title} ${p.reference || ''}`) : null;
    const g = c && Cats.groupOf(c);
    return g && (g === p.category || (p.category === 'Transport & Bolt' && g === 'Car & Motorbike')) ? c : p.category;
  }

  function linkCash(s, tx, acc) {
    let cash = s.accounts.find(a => a.kind === 'cash');
    if (!cash && s.closed.some(c => c.kind === 'cash')) return;
    if (!cash) cash = addAccount(s, { name: 'Cash', kind: 'cash' });
    // The cash side is still here when the wallet it came from was deleted and brought back.
    const left = s.txs.find(t => t.src === 'auto' && !t.link && t.acc === cash.id && t.amount === tx.amount && t.when === tx.when);
    if (left) { left.link = tx.id; tx.link = left.id; return; }
    const other = { id: newId('t'), acc: cash.id, dir: 'in', amount: tx.amount, fee: 0, title: 'From ' + acc.name, cat: OWN, when: tx.when, ts: tx.ts, bal: null, ref: '', key: null, src: 'auto', smsId: null, sim: null, dateFrom: tx.dateFrom, link: tx.id };
    tx.link = other.id;
    s.txs.push(other);
  }

  // Money leaving one of your accounts and reaching another within minutes is one move, not spending plus income.
  function pairOwnTransfers(s) {
    const outs = s.txs.filter(t => t.src === 'sms' && t.dir === 'out' && t.cat === 'Other' && !t.catByYou);
    const ins = s.txs.filter(t => t.src === 'sms' && t.dir === 'in' && t.cat === 'Money received' && !t.catByYou);
    let pairs = 0;
    for (const o of outs) {
      const i = ins.find(x => x.cat !== OWN && x.acc !== o.acc && x.amount === o.amount && Math.abs(x.when - o.when) <= 10 * 60000);
      if (i) { o.cat = OWN; i.cat = OWN; pairs++; }
    }
    return pairs;
  }

  function addManual(s, e) {
    const base = { fee: 0, ts: 0, bal: null, ref: '', key: null, src: 'manual', smsId: null, sim: null, dateFrom: 'you', link: null };
    if (e.kind !== 'move') {
      const tx = { ...base, id: newId('t'), acc: e.acc, dir: e.kind, amount: round(e.amount), title: e.title, cat: e.cat, when: e.when };
      s.txs.push(tx);
      return tx;
    }
    const a = { ...base, id: newId('t'), acc: e.acc, dir: 'out', amount: round(e.amount), title: 'To ' + account(s, e.to).name, cat: OWN, when: e.when };
    const b = { ...base, id: newId('t'), acc: e.to, dir: 'in', amount: round(e.amount), title: 'From ' + account(s, e.acc).name, cat: OWN, when: e.when, link: a.id };
    a.link = b.id;
    s.txs.push(a, b);
    return a;
  }

  // Returns the removed entries so the screen can offer Undo.
  function removeTx(s, id) {
    const gone = s.txs.filter(t => t.id === id || t.link === id);
    s.txs = s.txs.filter(t => !gone.includes(t));
    s.txs.forEach(t => { if (gone.some(g => g.id === t.link)) t.link = null; });
    gone.forEach(t => { if (t.key) s.skipped[t.key] = 1; });
    return gone;
  }
  function undoRemove(s, gone) {
    gone.forEach(t => { if (t.key) delete s.skipped[t.key]; s.txs.push(t); });
    gone.forEach(t => { const o = t.link && s.txs.find(x => x.id === t.link); if (o) o.link = t.id; });
  }

  // Changing a category teaches the app: the same name gets it from now on. Returns how many others changed.
  function setCategory(s, tx, cat) {
    tx.cat = cat;
    tx.catByYou = true;
    if (cat === OWN || tx.link) return 0;
    s.rules[ruleKey(tx.title, tx.dir)] = cat;
    let n = 0;
    s.txs.forEach(t => {
      if (t !== tx && !t.catByYou && !t.link && t.dir === tx.dir && t.cat !== cat && t.title.toLowerCase() === tx.title.toLowerCase()) { t.cat = cat; n++; }
    });
    return n;
  }

  function simsSeen(s, accId) {
    return [...new Set(s.txs.filter(t => t.acc === accId && t.sim).map(t => t.sim))];
  }
  function splitBySim(s, accId) {
    const acc = account(s, accId);
    const [first, ...rest] = simsSeen(s, accId);
    acc.sim = first;
    rest.forEach((sim, i) => {
      const b = addAccount(s, { name: `${acc.name} ${i + 2}`, kind: acc.kind, provider: acc.provider, sender: acc.sender, sim });
      s.txs.forEach(t => { if (t.acc === accId && t.sim === sim) t.acc = b.id; });
    });
    return rest.length;
  }

  // ---- Data from version 1.0 ----
  const OLD_SAMPLES = { 1: 'VoltX Mobility Stipend', 2: 'Bolt Ride, Kwabenya', 3: 'MTN Data & Broadband', 4: 'Video Edit Client Payout', 5: 'Lunch & Refreshments' };
  const OLD_ACCOUNTS = { 'MTN MoMo': ['momo', 'mtn'], 'Telecel Cash': ['momo', 'telecel'], 'GCB / Bank': ['bank', 'gcb'], 'Cash': ['cash', null] };

  function fromOldApp(oldTxs, oldGoal) {
    const s = emptyState();
    (Array.isArray(oldTxs) ? oldTxs : []).forEach(x => {
      if (OLD_SAMPLES[x.id] === x.title || !(x.amount > 0)) return;
      const [kind, provider] = OLD_ACCOUNTS[x.account] || ['other', null];
      const acc = s.accounts.find(a => (kind === 'cash' ? a.kind === 'cash' : a.name === x.account)) || addAccount(s, { name: String(x.account), kind, provider });
      const [y, m, d] = String(x.date).split('-').map(Number);
      const cat = x.category === 'Savings / 20K Goal' ? 'Savings' : String(x.category || 'Other');
      s.txs.push({ id: 'old' + x.id, acc: acc.id, dir: x.type === 'income' ? 'in' : 'out', amount: round(+x.amount), fee: 0, title: String(x.title || 'Payment'), cat, when: new Date(y, m - 1, d, 12).getTime() || Date.now(), ts: 0, bal: null, ref: '', key: null, src: 'manual', smsId: null, sim: null, dateFrom: 'you', link: null, old: true });
    });
    if (oldGoal && oldGoal.target > 0) s.goal = { name: String(oldGoal.focus || 'Savings goal'), target: +oldGoal.target, saved: +oldGoal.saved || 0 };
    return s;
  }

  // ---- Backup ----
  /** Why a new category cannot have this name. Empty when it can. */
  function catProblem(mine, name) {
    if (!name) return 'Give the category a name.';
    const taken = [...Cats.ALL.filter(c => !c.yours).map(c => c.name), ...Cats.GROUPS, ...CATS_IN, FEES, 'Other', ...mine.map(c => c.name)];
    return taken.some(x => x.toLowerCase() === name.toLowerCase()) ? `There is already a category called ${name}.` : '';
  }

  function toBackup(s, now) {
    const txs = s.txs.map(t => { const c = { ...t }; delete c.smsId; delete c.sim; return c; });
    return JSON.stringify({ app: 'sika-kasa', version: 3, savedAt: now, accounts: s.accounts, txs, rules: s.rules, skipped: s.skipped, goal: s.goal, myCats: s.myCats, closed: s.closed.map(c => ({ ...c, sim: null })) });
  }

  const str = (v, n) => String(v === null || v === undefined ? '' : v).slice(0, n || 80);
  const okId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v);

  function readBackup(text) {
    let d;
    try { d = JSON.parse(text); } catch { return null; }
    if (!d || d.app !== 'sika-kasa' || !Array.isArray(d.accounts) || !Array.isArray(d.txs)) return null;
    const check = c => (c && isFinite(c.value) && isFinite(c.when) ? { value: +c.value, when: +c.when, ts: +c.ts || 0, from: c.from === 'message' ? 'message' : 'you' } : null);
    const accounts = d.accounts.filter(a => a && okId(a.id)).map(a => ({
      id: a.id, name: str(a.name, 40) || 'Account', kind: ['momo', 'bank', 'cash', 'other'].includes(a.kind) ? a.kind : 'other',
      provider: a.provider ? str(a.provider, 20) : null, sender: a.sender ? str(a.sender, 40) : null, tail: str(a.tail, 6), sim: null, hidden: !!a.hidden, check: check(a.check)
    }));
    const ids = new Set(accounts.map(a => a.id));
    const txs = d.txs.filter(t => t && okId(t.id) && ids.has(t.acc) && t.amount > 0 && isFinite(t.when)).map(t => ({
      id: t.id, acc: t.acc, dir: t.dir === 'in' ? 'in' : 'out', amount: round(+t.amount), fee: round(+t.fee || 0), title: str(t.title) || 'Payment', cat: str(t.cat, 40) || 'Other',
      when: +t.when, ts: +t.ts || 0, bal: t.bal === null || !isFinite(t.bal) ? null : +t.bal, ref: str(t.ref), key: t.key ? str(t.key, 90) : null,
      src: ['sms', 'paste', 'manual', 'auto'].includes(t.src) ? t.src : 'manual', smsId: null, sim: null, dateFrom: str(t.dateFrom, 10), link: okId(t.link) ? t.link : null, ...(t.catByYou ? { catByYou: true } : {})
    }));
    const rules = {};
    Object.entries(d.rules || {}).forEach(([k, v]) => { rules[str(k, 90)] = str(v, 40); });
    const goal = d.goal && d.goal.target > 0 ? { name: str(d.goal.name, 40), target: +d.goal.target, saved: +d.goal.saved || 0 } : null;
    const skipped = Object.keys(d.skipped || {}).map(k => str(k, 90));
    const myCats = [];
    (Array.isArray(d.myCats) ? d.myCats : []).forEach(c => { if (c && Cats.GROUPS.includes(c.group) && !catProblem(myCats, str(c.name, 40))) myCats.push({ name: str(c.name, 40), group: c.group }); });
    const closed = (Array.isArray(d.closed) ? d.closed : []).filter(c => c && okId(c.id)).map(c => ({
      id: c.id, name: str(c.name, 40) || 'Wallet', kind: ['momo', 'bank', 'cash', 'other'].includes(c.kind) ? c.kind : 'other', provider: c.provider ? str(c.provider, 20) : null,
      sender: c.sender ? str(c.sender, 40) : null, tail: str(c.tail, 6), sim: null, when: +c.when || 0, keys: (Array.isArray(c.keys) ? c.keys : []).map(k => str(k, 90))
    }));
    return { savedAt: +d.savedAt || 0, accounts, txs, rules, goal, skipped, myCats, closed };
  }

  // Adds what is missing and never removes or overwrites what is already here.
  function mergeBackup(s, b) {
    const map = {};
    let accountsAdded = 0;
    b.accounts.forEach(a => {
      const same = s.accounts.find(x => x.id === a.id) ||
        s.accounts.find(x => a.provider && x.provider === a.provider && x.tail === a.tail) ||
        s.accounts.find(x => x.kind === a.kind && x.name === a.name);
      if (same) {
        if (a.check && (!same.check || a.check.when > same.check.when)) same.check = a.check;
        map[a.id] = same.id;
      } else { s.accounts.push({ ...a }); reopen(s, a); map[a.id] = a.id; accountsAdded++; }
    });
    const ids = new Set(s.txs.map(t => t.id));
    const keys = new Set(s.txs.map(t => t.key).filter(Boolean));
    const fresh = b.txs.filter(t => !ids.has(t.id) && !(t.key && keys.has(t.key)));
    const freshIds = new Set(fresh.map(t => t.id));
    const added = fresh.filter(t => !(t.src === 'auto' && t.link && !freshIds.has(t.link)));
    const present = new Set([...ids, ...added.map(t => t.id)]);
    added.forEach(t => {
      if (t.key) delete s.skipped[t.key];
      s.txs.push({ ...t, acc: map[t.acc], link: present.has(t.link) ? t.link : null });
    });
    // A move whose other half was already here is joined up again.
    s.txs.forEach(t => { const o = t.link && s.txs.find(x => x.id === t.link); if (o && !o.link) o.link = t.id; });
    b.closed.forEach(c => { if (!s.accounts.some(a => sameFeed(c, a)) && !s.closed.some(x => x.id === c.id)) s.closed.push(c); });
    // What you deleted on the old phone stays deleted when the new phone reads the same messages.
    const logged = new Set(s.txs.map(t => t.key).filter(Boolean));
    b.skipped.forEach(k => { if (!logged.has(k)) s.skipped[k] = 1; });
    s.rules = { ...b.rules, ...s.rules };
    b.myCats.forEach(c => { if (!catProblem(s.myCats, c.name)) s.myCats.push(c); });
    if (!s.goal && b.goal) s.goal = b.goal;
    return { added: added.length, accountsAdded };
  }

  // Names come from messages, so a leading = + - @ is defused before a spreadsheet can run it.
  function toCsv(s) {
    const cell = v => {
      let t = String(v === null || v === undefined ? '' : v);
      if (typeof v !== 'number' && /^[=+\-@\t]/.test(t)) t = "'" + t;
      return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    };
    const two = n => String(n).padStart(2, '0');
    const rows = [['Date', 'Time', 'Type', 'Amount', 'Fee', 'Title', 'Account', 'Category', 'Balance after', 'Reference', 'Group']];
    [...s.txs].sort(order).reverse().forEach(t => {
      const d = new Date(t.when);
      rows.push([`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, `${two(d.getHours())}:${two(d.getMinutes())}`,
        t.cat === OWN ? 'transfer ' + t.dir : t.dir === 'in' ? 'income' : 'expense', t.amount, t.fee || 0, t.title, (account(s, t.acc) || {}).name, t.cat, t.bal, t.ref, t.dir === 'out' && t.cat !== OWN ? Cats.groupOf(t.cat) : '']);
    });
    return '﻿' + rows.map(r => r.map(cell).join(',')).join('\n');
  }

  const api = { calc, catProblem, OWN, FEES, CATS_IN, knownCat, emptyState, account, addAccount, removeAccount, undoRemoveAccount, bringBack, balanceOf, total, nextPayday, safeToday, setBalance, inRange, flows, makeIndex, importMessage, pairOwnTransfers, addManual, removeTx, undoRemove, setCategory, simsSeen, splitBySim, fromOldApp, toBackup, readBackup, mergeBackup, toCsv, order, net };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SikaBook = api;
})(typeof window !== 'undefined' ? window : globalThis);
