// The ledger: accounts, entries, balances, message import, backup. No DOM, so it can be tested in Node.
(function (root) {
  'use strict';

  const Sms = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./sms.js') : root.SikaSms;
  const Cats = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./categories.js') : root.SikaCats;
  const DAY = 86400000;
  const OWN = 'Own transfer';
  const FEES = 'Fees & E-Levy';
  // Money lent or borrowed is neither income nor spending. Only what is paid on top of the amount lent counts, as Loan Fees & Interest.
  const DEBT = 'Debt or IOU';
  const LOANFEE = 'Loan Fees & Interest';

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
  /** What was typed on the calculator, worked out on top of what is already there. "−35" takes away, "×2" doubles it, and "45×2" is added. NaN when it does not work out. */
  function calcOn(base, typed) {
    const t = String(typed).replace(/[+−×÷]?\.?$/, '');
    if (!t) return base;
    const signed = /^[+−×÷]/.test(t);
    if (!base && !signed) return calc(t);
    return calc(base + (signed ? '' : '+') + t);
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
      rates: {},
      main: { c: 'GHS', mode: 'show', r: 0 },
      unread: [],
      newSenders: {},
      ignoredSenders: {},
      closed: [],
      goals: [],
      plan: null,
      channels: {},
      routes: {},
      own: {},
      myCats: [],
      trustedSenders: { off: [], mine: [] },
      debts: [],
      loanNotes: [],
      notLoan: {},
      sync: { since: null, last: 0, ranAt: 0 }
    };
  }

  /** Brings records saved by an older version up to this one. */
  function upgrade(s) {
    if (s.goal && s.goal.target > 0) s.goals.push({ id: newId('g'), name: s.goal.name, target: s.goal.target, saved: s.goal.saved || 0, by: null });
    delete s.goal;
    const ts = s.trustedSenders || {};
    s.trustedSenders = { off: Array.isArray(ts.off) ? ts.off : [], mine: Array.isArray(ts.mine) ? ts.mine : [] };
    if (!Array.isArray(s.debts)) s.debts = [];
    if (!Array.isArray(s.loanNotes)) s.loanNotes = [];
    if (!s.notLoan || typeof s.notLoan !== 'object') s.notLoan = {};
    s.main = readMain(s.main);
    return s;
  }

  // ---- Trusted senders ----
  // A phone number is never read. A known MoMo or bank sender is read unless you switch it off. Any other name is read only once you add it.
  const isMine = (s, sender) => !!sender && s.trustedSenders.mine.some(m => Sms.normSender(m) === Sms.normSender(sender));
  /** 'phone', 'off', 'known', 'mine', or 'new' for a named sender nobody has trusted yet. */
  function senderTrust(s, sender) {
    if (!Sms.isNamedSender(sender)) return 'phone';
    const p = Sms.providerForSender(sender);
    if (p) return s.trustedSenders.off.includes(p.id) ? 'off' : 'known';
    return isMine(s, sender) ? 'mine' : 'new';
  }
  function trustProvider(s, id, on) {
    s.trustedSenders.off = s.trustedSenders.off.filter(x => x !== id);
    if (!on) s.trustedSenders.off.push(id);
  }
  /** Returns 'ok', 'bad' (not a sender ID), 'known' (already on the list) or 'dup'. */
  function addSender(s, raw) {
    const name = String(raw || '').trim();
    if (!Sms.okSender(name)) return 'bad';
    if (Sms.providerForSender(name)) return 'known';
    if (isMine(s, name)) return 'dup';
    s.trustedSenders.mine.push(name);
    [s.newSenders, s.ignoredSenders].forEach(list => Object.keys(list).forEach(k => { if (Sms.normSender(k) === Sms.normSender(name)) delete list[k]; }));
    return 'ok';
  }
  function dropSender(s, name) {
    s.trustedSenders.mine = s.trustedSenders.mine.filter(m => Sms.normSender(m) !== Sms.normSender(name));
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
    s.txs.forEach(t => { if (ids.has(t.dup)) delete t.dup; });
    const routes = Object.keys(s.routes).filter(k => s.routes[k] === id);
    routes.forEach(k => { s.routes[k] = 'off'; });
    const closed = acc.provider || acc.sender || routes.length || (acc.kind === 'cash' && !s.accounts.some(a => a.kind === 'cash'))
      ? { id: acc.id, name: acc.name, kind: acc.kind, provider: acc.provider, sender: acc.sender, tail: acc.tail, sim: acc.sim, when: now, keys: txs.map(t => t.key).filter(Boolean), routes } : null;
    if (closed) s.closed.push(closed);
    return { acc, at, txs, links, closed };
  }
  function undoRemoveAccount(s, gone) {
    s.closed = s.closed.filter(c => c !== gone.closed);
    s.accounts.splice(gone.at, 0, gone.acc);
    s.txs.push(...gone.txs);
    gone.links.forEach(([t, link]) => { t.link = link; });
    if (gone.closed) gone.closed.routes.forEach(k => { s.routes[k] = gone.acc.id; });
    pairOwnTransfers(s);
  }
  /** Puts the wallet back, empty. Reading the messages again fills it. */
  function bringBack(s, id) {
    const c = s.closed.find(x => x.id === id);
    const acc = addAccount(s, { name: c.name, kind: c.kind, provider: c.provider, sender: c.sender, tail: c.tail, sim: c.sim });
    s.closed = s.closed.filter(x => x !== c);
    (c.routes || []).forEach(k => { s.routes[k] = acc.id; });
    return acc;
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
  // A second report of one payment moves no money.
  const net = t => (t.dup || t.held ? 0 : (t.dir === 'in' ? t.amount : -t.amount) - (t.fee || 0));

  // The newest message that states a balance decides it. Entries made after that message move it up or down.
  function balanceOf(s, accId) {
    const acc = account(s, accId);
    const list = s.txs.filter(t => t.acc === accId).sort(order);
    let from = -1;
    for (let i = list.length - 1; i >= 0; i--) if (!list[i].held && list[i].bal !== null && list[i].bal !== undefined) { from = i; break; }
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

  // ---- Other currencies ----
  // Records stay in cedis. The app has no internet, so the rate is the one you type, kept for next time.
  // One naira or one CFA franc is worth very little, so those rates are for 1,000.
  const CURRENCIES = {
    USD: { sign: '$', name: 'US dollar', short: 'Dollar', per: 1 }, GBP: { sign: '£', name: 'pound', short: 'Pound', per: 1 }, EUR: { sign: '€', name: 'euro', short: 'Euro', per: 1 },
    NGN: { sign: '₦', name: 'naira', short: 'Naira', per: 1000 }, XOF: { sign: 'CFA\u00a0', name: 'CFA francs', short: 'Franc', per: 1000 }, CNY: { sign: 'CN¥', name: 'yuan', short: 'Yuan', per: 1 }
  };
  const toCedis = (code, n, rate) => round((n * rate) / CURRENCIES[code].per);

  // ---- Main currency ----
  // 'show': records stay in cedis, as the alerts are, and are shown and typed in c at r cedis for `per` units.
  // 'count': the numbers are counted as c, with no conversion; only the sign changes.
  const CEDI = { c: 'GHS', mode: 'show', r: 0 };
  function readMain(o) {
    if (!o || typeof o !== 'object' || !CURRENCIES[o.c]) return { ...CEDI };
    if (o.mode === 'count') return { c: o.c, mode: 'count', r: 0 };
    const r = +o.r;
    return o.mode === 'show' && isFinite(r) && r > 0 && r < 1e6 ? { c: o.c, mode: 'show', r: round(r) || r } : { ...CEDI };
  }
  const converts = m => m.mode === 'show' && m.c !== 'GHS' && m.r > 0;
  /** Cedis as shown in the main currency. */
  const shown = (m, n) => (n === null || n === undefined || !converts(m) ? n : round((n * CURRENCIES[m.c].per) / m.r));
  /** An amount typed in the main currency, in cedis. */
  const fromShown = (m, n) => (!converts(m) || !isFinite(n) ? n : round((n * m.r) / CURRENCIES[m.c].per));
  const mainSign = m => (m.c === 'GHS' ? 'GH₵' : CURRENCIES[m.c].sign.trim());

  function inRange(s, from, to, accId) {
    return s.txs.filter(t => t.when >= from && t.when < to && (!accId || t.acc === accId));
  }

  // Moves between your own accounts are not income or spending, but their fees are real spending.
  function flows(list) {
    let income = 0, spent = 0;
    const byCat = {};
    for (const t of list) {
      if (t.dup || t.held || t.loanAsk) continue;
      if (t.fee) { spent += t.fee; byCat[FEES] = (byCat[FEES] || 0) + t.fee; }
      if (t.debt) {
        if (t.loanFee && t.dir === 'out') { spent += t.loanFee; byCat[LOANFEE] = (byCat[LOANFEE] || 0) + t.loanFee; }
        if (t.loanFee && t.dir === 'in') income += t.loanFee;
        continue;
      }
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
    return { keys, hashes, closed: new Set(s.closed.flatMap(c => c.keys)), byKey: new Map(s.txs.filter(t => t.key).map(t => [t.key, t])) };
  }

  // ---- Where messages go ----
  // A channel is a sender, plus the account number and SIM when the messages carry them. s.routes sends a channel to a wallet you chose, or to 'off'.
  const channel = (sender, tail, sim) => [sender, tail || '', sim || ''].join('|');
  function channelParts(k) { const p = k.split('|'); const sim = p.pop(), tail = p.pop(); return { sender: p.join('|'), tail, sim }; }
  function routeFor(s, k) {
    if (s.routes[k]) return s.routes[k];
    const all = Object.keys(s.routes);
    if (!all.length) return null;
    const c = channelParts(k);
    const whole = s.routes[channel(c.sender)];
    if (whole) return whole;
    // A new phone or a moved SIM changes the SIM number, and the choice still holds.
    if (s.channels[k]) return null;
    const same = new Set(all.filter(x => { const p = channelParts(x); return p.sender === c.sender && p.tail === c.tail; }).map(x => s.routes[x]));
    if (same.size !== 1) return null;
    return (s.routes[k] = [...same][0]);
  }
  function channels(s) {
    const at = {};
    const put = k => (at[k] = at[k] || { key: k, ...channelParts(k), n: 0, last: 0, goes: null });
    s.txs.forEach(t => { if (t.via) { const c = put(t.via); c.n++; if (t.when > c.last) { c.last = t.when; if (!t.accByYou) c.goes = t.acc; } } });
    Object.entries(s.channels).forEach(([k, x]) => { const c = put(k); c.goes = c.goes || x.acc; c.last = Math.max(c.last, x.last); });
    Object.keys(s.routes).forEach(put);
    Object.keys(s.ignoredSenders).forEach(n => { put(channel(n)).goes = 'off'; });
    const list = Object.values(at);
    list.forEach(c => { c.goes = routeFor(s, c.key) || c.goes; if (c.goes !== 'off' && !account(s, c.goes)) c.goes = null; });
    const shown = list.filter(c => c.tail || c.sim || !list.some(o => o !== c && o.sender === c.sender));
    shown.forEach(c => { const sims = shown.filter(o => o.sender === c.sender && o.tail === c.tail).map(o => o.sim).sort(); c.simNo = sims.length > 1 ? sims.indexOf(c.sim) + 1 : 0; });
    return shown.sort((a, b) => b.last - a.last);
  }
  /** Sends a channel to another wallet, with what it already logged, or to 'off', which takes those entries away. Returns how many entries moved. */
  function moveChannel(s, k, to) {
    const { sender } = channelParts(k);
    const mine = s.txs.filter(t => t.via === k && !t.accByYou);
    s.routes[k] = to;
    delete s.ignoredSenders[sender];
    delete s.newSenders[sender];
    if (s.channels[k]) s.channels[k].acc = to;
    const ids = new Set(mine.map(t => t.id));
    const partner = t => t.link && s.txs.find(x => x.id === t.link);
    const gone = new Set();
    mine.forEach(t => {
      const o = partner(t);
      if (to === 'off') { gone.add(t); if (o && o.src === 'auto') gone.add(o); else if (o) unlink(s, o); return; }
      t.acc = to;
      if (o && o.acc === to) { unlink(s, t); t.cat = plainCat(s, t); } else if (o && o.src === 'auto') o.title = (o.dir === 'in' ? 'From ' : 'To ') + account(s, to).name;
    });
    if (gone.size) s.txs = s.txs.filter(t => !gone.has(t));
    s.txs.forEach(t => { if (ids.has(t.dup) || ids.has(t.id)) delete t.dup; });
    s.accounts.forEach(a => {
      if (!a.check || a.check.via !== k || a.id === to) return;
      const c = a.check, b = to !== 'off' && account(s, to);
      a.check = null;
      if (b && (!b.check || c.when > b.check.when)) b.check = c;
    });
    pairOwnTransfers(s);
    return mine.length;
  }

  function route(s, msg, parsed, goes) {
    if (goes && account(s, goes)) return account(s, goes);
    const provider = msg.sender ? Sms.providerForSender(msg.sender) : Sms.providerForBody(msg.body);
    let found = s.accounts.filter(a => (provider && a.provider === provider.id) || (msg.sender && a.sender === msg.sender));
    if (!found.length) {
      if (!provider) return isMine(s, msg.sender) ? addAccount(s, { name: msg.sender, kind: 'bank', sender: msg.sender, tail: parsed.tail || '' }) : null;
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
    if (msg.sender && ['phone', 'off'].includes(senderTrust(s, msg.sender))) return { type: 'ignored' };
    if (msg.sender && s.ignoredSenders[msg.sender]) return { type: 'ignored' };
    const p = Sms.parse(msg.body, msg.ts || 0);
    if (p.status === 'ignore') return { type: 'ignored' };

    const ts = msg.ts || 0;
    const known = msg.sender ? Sms.providerForSender(msg.sender) : Sms.providerForBody(msg.body);
    // A lender's own text repeats the wallet alert for the same money, so it only asks to be logged as a loan.
    if (known && known.loan && msg.sender && !s.accounts.some(a => a.provider === known.id)) {
      if (p.status !== 'tx' || !(p.amount > 0)) return { type: 'ignored' };
      const key = `l:${Sms.hash(msg.body)}:${ts}`;
      if (!s.skipped[key] && !s.loanNotes.some(n => n.key === key)) {
        s.loanNotes.push({ key, lender: known.id, name: known.name, amount: p.amount, dir: p.dir, when: p.when || ts || now });
        if (s.loanNotes.length > 20) s.loanNotes.shift();
      }
      return { type: 'loan' };
    }
    const via = msg.sender ? channel(msg.sender, known && known.kind === 'momo' ? '' : p.tail, msg.sim) : null;
    const goes = via && routeFor(s, via);
    if (goes === 'off') return { type: 'ignored' };
    const land = acc => { if (via) s.channels[via] = { acc: acc.id, last: Math.max(ts, (s.channels[via] || { last: 0 }).last) }; return acc; };
    // An alert you paste yourself still counts, and opens the wallet again.
    if (msg.sender && !goes && isClosed(s, msg, known, p.tail)) return { type: 'ignored' };
    const mapped = goes || known || isMine(s, msg.sender) || s.accounts.some(a => msg.sender && a.sender === msg.sender);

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
      const acc = land(route(s, msg, p, goes));
      const when = p.when || now;
      if (!acc.check || when > acc.check.when || (when === acc.check.when && acc.check.from === 'message')) acc.check = { value: p.balance, when, ts, from: 'message', via };
      return { type: 'balance', acc };
    }

    const provId = known ? known.id : 's-' + msg.sender;
    const h = Sms.hash(msg.body);
    const key = p.txnId ? `i:${provId}:${p.txnId}:${p.dir}` : `h:${h}:${ts}`;
    if (msg.sender && !goes && index.closed.has(key)) return { type: 'ignored' };
    const had = msg.sender && index.byKey.get(key);
    if (had) { recheck(s, had, p, msg, via); if (!had.accByYou) land(account(s, had.acc)); return { type: 'dup' }; }
    if (index.keys.has(key) || index.keys.has(`h:${h}:0`) || (!ts && index.hashes.has(h))) return { type: 'dup' };
    index.keys.add(key);
    if (!p.txnId) index.hashes.add(h);

    const acc = land(route(s, msg, p, goes));
    const when = p.when || now;
    const facts = { ...(via ? { via } : {}), ...(p.rough ? { rough: true } : {}), amount: p.amount, fee: p.fee, when, ts, bal: p.balance, ref: p.reference, key, src: msg.sender ? 'sms' : 'paste', smsId: msg.id || null, sim: msg.sim || null, dateFrom: p.dateFrom };

    // The other side of a transfer you told the app about, now with its own message.
    const side = s.txs.find(t => t.src === 'auto' && t.link && !t.key && t.acc === acc.id && t.dir === p.dir && t.amount === p.amount && Math.abs(t.when - when) <= 2 * DAY);
    if (side) { Object.assign(side, facts); index.byKey.set(key, side); return { type: 'merged', tx: side }; }

    const typed = findTyped(s, acc.id, p, when);
    if (typed) {
      Object.assign(typed, facts);
      // A repayment you typed is now backed by its alert, so deleting the debt keeps it.
      delete typed.debtMade;
      index.byKey.set(key, typed);
      if (typed.old) { typed.title = p.title; typed.cat = knownCat(s, p.title, p.dir) || closer(p); delete typed.old; }
      // Version 1.0 stored the fee as its own entry; the message already carries it.
      const oldFee = p.fee > 0 ? s.txs.findIndex(t => t.old && t.acc === acc.id && t.amount === p.fee && / Fee \/ E-Levy$/.test(t.title)) : -1;
      if (oldFee > -1) s.txs.splice(oldFee, 1);
      return { type: 'merged', tx: typed };
    }

    const past = p.cashOut ? null : knownCat(s, p.title, p.dir);
    // A fake "you have received" alert states a balance your wallet never had. A fresh one that does not add up waits for you.
    const before = balanceOf(s, acc.id);
    const odd = msg.sender && ts && now - ts < 2 * DAY && p.dir === 'in' && p.balance !== null && p.balance !== undefined &&
      before.value !== null && before.basis === 'message' && Math.abs(round(before.value + p.amount - (p.fee || 0)) - p.balance) > 1;
    const loanLike = !p.cashOut && !past && !s.notLoan[ruleKey(p.title, p.dir)] && Sms.isLoanText(p.title + ' ' + msg.body);
    const tx = { id: newId('t'), acc: acc.id, dir: p.dir, title: p.title, cat: p.cashOut ? OWN : past || closer(p), link: null, ...(past ? { autoCat: true } : {}), ...facts,
      ...(odd ? { held: true, heldFrom: before.value } : {}), ...(loanLike ? { loanAsk: true } : {}) };
    s.txs.push(tx);
    index.byKey.set(key, tx);
    const mine = account(s, s.own[ruleKey(p.title, p.dir)]);
    if (p.cashOut) linkCash(s, tx, acc);
    else if (mine && mine !== acc) makeTransfer(s, tx, mine.id);
    return { type: 'added', tx };
  }

  // Reading a message again puts its date, balance and sender right on the entry it made. What you changed yourself stays.
  function recheck(s, t, p, msg, via) {
    if (t.dateFrom !== 'you' && p.when) {
      t.when = p.when;
      t.ts = msg.ts || 0;
      t.dateFrom = p.dateFrom;
      if (p.rough) t.rough = true; else delete t.rough;
    }
    t.bal = p.balance;
    t.smsId = msg.id || null;
    t.sim = msg.sim || null;
    if (via && !t.accByYou) t.via = via;
    const o = t.link && s.txs.find(x => x.id === t.link);
    if (o && o.src === 'auto') o.when = t.when;
    if (p.cashOut && t.cat !== OWN && !t.debt && !t.catByYou && !t.apart && !t.dup) { t.cat = OWN; if (!t.link) linkCash(s, t, account(s, t.acc)); }
  }

  // ---- Names ----
  // One shop arrives as "BOLT.EU/0244123456" today and "Bolt Eu 99812345" tomorrow. This makes them one name.
  function normalName(raw) {
    return String(raw || '').toUpperCase().replace(/\d{6,}/g, ' ').replace(/[/.\-*#]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // What the reader writes when the alert has no name in it.
  const NO_NAME = new Set(['PAYMENT', 'MONEY RECEIVED', 'CASH WITHDRAWAL', 'CASH RECEIVED']);
  const names = new Map();
  /** The name a transaction is grouped under. Empty when it has none. Worked out from the title, so an edited title is never out of step. */
  function who(title) {
    let n = names.get(title);
    if (n === undefined) { n = normalName(title); if (NO_NAME.has(n)) n = ''; names.set(title, n); }
    return n;
  }
  const ownMove = t => !!t.link || t.cat === OWN || !!t.debt;
  const named = (s, name, dir) => s.txs.filter(t => (!dir || t.dir === dir) && !ownMove(t) && who(t.title) === name);

  // These say nothing about the name, so they are never suggested.
  const UNSORTED = new Set(['Other', 'Money received', OWN, FEES, DEBT]);
  const AUTO_FROM = 3;
  /** The category this name had most often, and how many times. The latest one wins a tie. */
  function suggestion(s, title, dir, except) {
    const name = who(title);
    if (!name) return null;
    const seen = {};
    named(s, name, dir).forEach(t => {
      if (t === except || t.dup || UNSORTED.has(t.cat)) return;
      const c = seen[t.cat] = seen[t.cat] || { cat: t.cat, count: 0, last: 0 };
      c.count++;
      c.last = Math.max(c.last, t.when);
    });
    const best = Object.values(seen).sort((a, b) => b.count - a.count || b.last - a.last)[0];
    return best ? { cat: best.cat, count: best.count } : null;
  }
  // Before 3.11.0 one correction taught the app a name for good. Those names keep their category.
  const taught = (s, title, dir) => s.rules[ruleKey(title, dir)] || null;
  function knownCat(s, title, dir) {
    const m = suggestion(s, title, dir);
    return taught(s, title, dir) || (m && m.count >= AUTO_FROM ? m.cat : null);
  }

  /** One line for each name. Money in and money out stay apart, and moves between your own wallets are left out. */
  function byName(list, sort) {
    const at = {};
    list.filter(t => !ownMove(t)).forEach(t => { const k = who(t.title); (at['n' + k] = at['n' + k] || { key: k, txs: [] }).txs.push(t); });
    const all = Object.values(at).map(g => {
      const txs = g.txs.sort(order).reverse(), f = flows(txs), cats = {};
      txs.forEach(t => { cats[t.cat] = (cats[t.cat] || 0) + 1; });
      // The list is newest first, so a tie goes to the latest category.
      const cat = Object.keys(cats).reduce((a, b) => (cats[b] > cats[a] ? b : a));
      return { key: g.key, name: g.key ? txs[0].title : '', count: txs.filter(t => !t.dup).length, spent: f.spent, income: f.income, last: txs[0].when, cat, txs };
    });
    const az = (a, b) => !a.key - !b.key || a.key.localeCompare(b.key);
    const by = { spend: (a, b) => b.spent - a.spent || b.income - a.income || az(a, b), often: (a, b) => b.count - a.count || b.spent - a.spent || az(a, b), az };
    return all.sort(by[sort] || by.spend);
  }

  /** Gives every transaction with this name and direction one category. Returns what undoRecategorize needs. */
  function recategorize(s, name, dir, cat) {
    if (!name || cat === OWN) return { was: [], rules: s.rules };
    const list = named(s, name, dir), back = { was: list.map(t => ({ id: t.id, cat: t.cat, catByYou: t.catByYou, autoCat: t.autoCat })), rules: { ...s.rules } };
    list.forEach(t => {
      t.cat = cat;
      t.catByYou = true;
      delete t.autoCat;
      if (taught(s, t.title, dir)) s.rules[ruleKey(t.title, dir)] = cat;
    });
    return back;
  }
  function undoRecategorize(s, back) {
    s.rules = back.rules;
    back.was.forEach(w => {
      const t = s.txs.find(x => x.id === w.id);
      if (!t) return;
      t.cat = w.cat;
      ['catByYou', 'autoCat'].forEach(k => { if (w[k]) t[k] = true; else delete t[k]; });
    });
  }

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
    const left = s.txs.find(t => t.src === 'auto' && t.dir === 'in' && !t.link && t.acc === cash.id && t.amount === tx.amount && t.when === tx.when);
    if (left) { left.link = tx.id; tx.link = left.id; return; }
    const other = { id: newId('t'), acc: cash.id, dir: 'in', amount: tx.amount, fee: 0, title: 'From ' + acc.name, cat: OWN, when: tx.when, ts: tx.ts, bal: null, ref: '', key: null, src: 'auto', smsId: null, sim: null, dateFrom: tx.dateFrom, link: tx.id };
    tx.link = other.id;
    s.txs.push(other);
  }

  const plainCat = (s, t) => knownCat(s, t.title, t.dir) || (t.dir === 'in' ? 'Money received' : Cats.guess(t.title) || 'Other');

  // Takes a transfer apart. A side the app made up goes; a side with its own message becomes an ordinary entry.
  function unlink(s, t) {
    const o = t.link && s.txs.find(x => x.id === t.link);
    t.link = null;
    if (!o) return;
    o.link = null;
    if (o.src === 'auto') s.txs = s.txs.filter(x => x !== o);
    else { o.cat = plainCat(s, o); o.apart = true; }
  }
  /** "These are two separate payments", for a transfer or for one payment reported twice. */
  function separate(s, t) {
    const o = s.txs.find(x => x.id === (t.link || t.dup)) || s.txs.find(x => x.dup === t.id);
    const pair = [t, o].filter(Boolean);
    if (t.link) { unlink(s, t); t.cat = plainCat(s, t); t.catByYou = false; }
    pair.forEach(x => {
      x.apart = true;
      delete x.dup;
      if (x.wasCash) { delete x.wasCash; linkCash(s, x, account(s, x.acc)); }
    });
  }
  /** Makes an entry one side of a transfer with another wallet of yours, and joins the other side when it is already logged. */
  function makeTransfer(s, t, accId, always) {
    const here = account(s, t.acc), there = account(s, accId);
    unlink(s, t);
    const dir = t.dir === 'out' ? 'in' : 'out';
    let o = s.txs.filter(x => x.acc === accId && x.dir === dir && !x.link && !x.dup && x.amount === t.amount && Math.abs(x.when - t.when) <= 2 * DAY)
      .sort((x, y) => Math.abs(x.when - t.when) - Math.abs(y.when - t.when))[0];
    if (!o) {
      o = { id: newId('t'), acc: accId, dir, amount: t.amount, fee: 0, title: (dir === 'in' ? 'From ' : 'To ') + here.name, when: t.when, ts: t.ts || 0, bal: null, ref: '', key: null, src: 'auto', smsId: null, sim: null, dateFrom: t.dateFrom };
      s.txs.push(o);
    }
    t.cat = o.cat = OWN;
    t.link = o.id;
    o.link = t.id;
    delete t.apart; delete o.apart; delete t.dup;
    if (always) s.own[ruleKey(t.title, t.dir)] = there.id;
    return o;
  }

  // ---- Income, spending and transfers ----
  /** Every entry is income, an expense, a transfer or a debt. A transfer moves money between your own wallets and a debt is money lent, borrowed or paid back: neither counts as income or spending. */
  const kindOf = t => (t.debt ? 'debt' : t.cat === OWN || t.link ? 'transfer' : t.dir === 'in' ? 'income' : 'expense');
  /** Turns an entry into income, an expense, or a transfer with another wallet of yours. The wallet's balance follows. Returns false when nothing changed. */
  function setKind(s, t, kind, otherAcc) {
    if (kind === 'debt') return false;
    if (kind === 'transfer' && (!otherAcc || otherAcc === t.acc || !account(s, otherAcc))) return false;
    let changed = !!t.loanAsk;
    delete t.loanAsk;
    if (t.debt) { unlinkDebt(s, t); changed = true; }
    if (kind === 'transfer') {
      const o = t.link && s.txs.find(x => x.id === t.link);
      if (o && o.acc === otherAcc) return changed;
      delete t.dirByYou;
      makeTransfer(s, t, otherAcc, false);
      return true;
    }
    if (kindOf(t) === kind) return changed;
    if (t.link) unlink(s, t);
    if (t.cat === OWN) t.apart = true;
    t.dir = kind === 'income' ? 'in' : 'out';
    t.dirByYou = true;
    delete t.autoCat;
    delete t.catByYou;
    t.cat = plainCat(s, t);
    return true;
  }

  /** Empties entries and goals. Wallets keep the balance they show now, and messages already read do not come back. Returns how many entries went. */
  function clearRecords(s, now) {
    s.accounts.forEach(a => {
      const b = balanceOf(s, a.id);
      if (b.value !== null) a.check = { value: b.value, when: now, ts: now, from: b.basis === 'you' ? 'you' : 'message' };
    });
    const n = s.txs.length;
    s.txs.forEach(t => { if (t.key) s.skipped[t.key] = 1; });
    s.txs = [];
    s.goals = [];
    s.unread = [];
    s.debts = [];
    s.loanNotes.forEach(x => { s.skipped[x.key] = 1; });
    s.loanNotes = [];
    return n;
  }

  // ---- Debts and IOUs ----
  // 'payable' is money you owe, 'receivable' money owed to you. The entries linked to one are the money moving: 'open' when it was lent, 'pay' when some came back.
  const debtOf = (s, id) => s.debts.find(d => d.id === id) || null;
  const owedOn = d => round(d.principal + (d.interestFee || 0));
  const debtLeft = d => (d.status === 'settled' ? 0 : round(Math.max(0, owedOn(d) - d.paid)));
  // Money in opens a loan you took and pays back one you gave; money out the other way round.
  const debtDir = (d, role) => ((d.type === 'payable') === (role === 'open') ? 'in' : 'out');
  /** Works out what is paid, which part of each repayment went past the amount lent, and whether the debt is settled. */
  function syncDebt(s, d) {
    let left = d.principal, paid = 0;
    d.history = [];
    s.txs.filter(t => t.debt === d.id).sort(order).forEach(t => {
      d.history.push(t.id);
      if (t.debtRole !== 'pay') { delete t.loanFee; return; }
      const part = Math.min(t.amount, Math.max(0, left));
      left = round(left - part);
      paid = round(paid + t.amount);
      if (t.amount - part > 0.004) t.loanFee = round(t.amount - part); else delete t.loanFee;
    });
    d.paid = paid;
    d.status = d.settledByYou || paid >= owedOn(d) - 0.004 ? 'settled' : 'open';
    return d;
  }
  /** o: { type, counterparty, principal, interestFee, dueDate, acc, asLiabilityWallet, when, tx (an entry to link), moved (log the money moving now) }. Null when the amount is not above 0. */
  function addDebt(s, o, now) {
    const type = o.type === 'receivable' ? 'receivable' : 'payable';
    const d = {
      id: newId('d'), type, counterparty: str(o.counterparty, 40).trim() || (type === 'payable' ? 'Lender' : 'Someone'), principal: round(+o.principal || 0), interestFee: round(Math.max(0, +o.interestFee || 0)),
      paid: 0, dueDate: isFinite(o.dueDate) && o.dueDate ? +o.dueDate : null, linkedWalletId: account(s, o.acc) ? o.acc : null,
      asLiabilityWallet: type === 'payable' && !!o.asLiabilityWallet, status: 'open', history: [], created: now
    };
    if (!(d.principal > 0)) return null;
    s.debts.push(d);
    const t = o.tx && s.txs.find(x => x.id === o.tx);
    if (t) linkDebt(s, t, d.id, 'open');
    else if (o.moved && d.linkedWalletId) {
      s.txs.push({ id: newId('t'), acc: d.linkedWalletId, dir: debtDir(d, 'open'), amount: d.principal, fee: 0, title: d.counterparty, cat: DEBT, when: o.when || now, ts: 0, bal: null, ref: '', key: null, src: 'manual', smsId: null, sim: null, dateFrom: 'you', link: null, debt: d.id, debtRole: 'open', debtMade: true });
    }
    return syncDebt(s, d);
  }
  function editDebt(s, id, o) {
    const d = debtOf(s, id);
    if (!d || !(+o.principal > 0)) return false;
    d.counterparty = str(o.counterparty, 40).trim() || d.counterparty;
    d.principal = round(+o.principal);
    d.interestFee = round(Math.max(0, +o.interestFee || 0));
    d.dueDate = isFinite(o.dueDate) && o.dueDate ? +o.dueDate : null;
    d.asLiabilityWallet = d.type === 'payable' && !!o.asLiabilityWallet;
    syncDebt(s, d);
    return true;
  }
  /** Links an entry to a debt: role 'open' when it is the money lent, 'pay' when it pays some back. The entry's direction has to fit. */
  function linkDebt(s, t, id, role) {
    const d = debtOf(s, id);
    role = role === 'pay' ? 'pay' : 'open';
    if (!d || !t || t.dup || t.dir !== debtDir(d, role)) return false;
    if (t.link) unlink(s, t);
    const was = t.debt && t.debt !== id ? debtOf(s, t.debt) : null;
    t.debt = id;
    t.debtRole = role;
    t.cat = DEBT;
    ['autoCat', 'catByYou', 'loanAsk', 'apart', 'held'].forEach(k => delete t[k]);
    if (was) syncDebt(s, was);
    syncDebt(s, d);
    return true;
  }
  function unlinkDebt(s, t) {
    const d = t.debt ? debtOf(s, t.debt) : null;
    ['debt', 'debtRole', 'loanFee', 'debtMade'].forEach(k => delete t[k]);
    t.cat = plainCat(s, t);
    if (d) syncDebt(s, d);
  }
  /** Logs a repayment from or to a wallet. Returns the entry, or null. */
  function payDebt(s, id, o, now) {
    const d = debtOf(s, id);
    if (!d || !account(s, o.acc) || !(+o.amount > 0)) return null;
    const t = { id: newId('t'), acc: o.acc, dir: debtDir(d, 'pay'), amount: round(+o.amount), fee: 0, title: d.counterparty, cat: DEBT, when: o.when || now, ts: 0, bal: null, ref: '', key: null, src: 'manual', smsId: null, sim: null, dateFrom: 'you', link: null, debt: d.id, debtRole: 'pay', debtMade: true };
    s.txs.push(t);
    syncDebt(s, d);
    return t;
  }
  /** Settled by hand, for a debt forgiven or paid outside the app. */
  function settleDebt(s, id, on) {
    const d = debtOf(s, id);
    if (!d) return;
    if (on) d.settledByYou = true; else delete d.settledByYou;
    syncDebt(s, d);
  }
  /** Removes a debt. Entries made for it go too; entries from alerts become ordinary income and spending again. */
  function removeDebt(s, id) {
    const d = debtOf(s, id);
    if (!d) return 0;
    const made = s.txs.filter(t => t.debt === id && t.debtMade);
    s.txs = s.txs.filter(t => !made.includes(t));
    s.txs.filter(t => t.debt === id).forEach(t => unlinkDebt(s, t));
    s.debts = s.debts.filter(x => x !== d);
    return made.length;
  }
  /** Debts with an amount still open, as wallets with a balance below zero: [{ debt, value }]. */
  const liabilities = s => s.debts.filter(d => d.type === 'payable' && d.asLiabilityWallet && debtLeft(d) > 0).map(d => ({ debt: d, value: -debtLeft(d) }));
  /** Wallets, plus what is owed to you, less what you owe. */
  function netWorth(s) {
    const sum = type => s.debts.filter(d => d.type === type).reduce((n, d) => n + debtLeft(d), 0);
    const owe = round(sum('payable')), owed = round(sum('receivable'));
    return { value: round(total(s).value + owed - owe), owe, owed };
  }
  /** Open debts due within 3 days or already late, soonest first: [{ debt, days }] where days below 0 means late. */
  function dueSoon(s, now) {
    const d0 = new Date(now), today = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate()).getTime();
    return s.debts.filter(d => d.dueDate && debtLeft(d) > 0).map(d => ({ debt: d, days: Math.round((new Date(new Date(d.dueDate).toDateString()).getTime() - today) / DAY) }))
      .filter(x => x.days <= 3).sort((a, b) => a.days - b.days);
  }
  /** The wallet entry a lender's text is about, if the wallet's own alert came in: same amount, same direction, within 2 days. */
  const loanMatch = (s, n) => s.txs.filter(t => !t.debt && !t.link && !t.dup && t.dir === n.dir && t.amount === n.amount && Math.abs(t.when - n.when) <= 2 * DAY).sort(order).pop() || null;
  function dropLoanNote(s, key) {
    s.skipped[key] = 1;
    s.loanNotes = s.loanNotes.filter(n => n.key !== key);
  }
  /** "It is not a loan": counted as income or spending, and the same name does not ask again. */
  function notALoan(s, t) {
    delete t.loanAsk;
    s.notLoan[ruleKey(t.title, t.dir)] = 1;
  }
  /** "It is real": a held alert counts, and its balance stands. */
  function release(s, t) { delete t.held; delete t.heldFrom; }

  // ---- Profiles ----
  // Each profile keeps its records under its own storage name. The first keeps sk_v3, so nothing saved before profiles existed is lost.
  const profileKey = id => (id === 'main' ? 'sk_v3' : 'sk_v3_p_' + id);
  /** The list of profiles from sk_profiles, put right: there is always 'main', and the active one exists. */
  function readProfiles(text) {
    let d = null;
    try { d = JSON.parse(text); } catch { d = null; }
    const pinOk = x => x && /^[0-9a-f]{32}$/.test(x.salt) && /^[0-9a-f]{64}$/.test(x.hash) && Number.isInteger(x.n) && x.n >= 1000;
    const list = (d && Array.isArray(d.list) ? d.list : []).filter(p => p && (p.id === 'main' || okId(p.id))).map(p => ({
      id: p.id, name: str(p.name, 24).trim() || 'Profile', ...(pinOk(p.pin) ? { pin: { salt: p.pin.salt, hash: p.pin.hash, n: p.pin.n } } : {}), ...(p.id !== 'main' && p.greet ? { greet: str(p.greet, 24) } : {})
    }));
    if (!list.some(p => p.id === 'main')) list.unshift({ id: 'main', name: 'Personal' });
    const ids = list.map(p => p.id).filter((id, i, all) => all.indexOf(id) === i);
    const out = { active: 'main', list: ids.map(id => list.find(p => p.id === id)) };
    if (d && ids.includes(d.active)) out.active = d.active;
    return out;
  }
  function addProfile(reg, name) {
    const clean = str(name, 24).trim();
    if (!clean || reg.list.some(p => p.name.toLowerCase() === clean.toLowerCase()) || reg.list.length >= 8) return null;
    const p = { id: newId('p'), name: clean };
    reg.list.push(p);
    return p;
  }
  function removeProfile(reg, id) {
    if (id === 'main' || !reg.list.some(p => p.id === id)) return false;
    reg.list = reg.list.filter(p => p.id !== id);
    if (reg.active === id) reg.active = 'main';
    return true;
  }
  // A 4-digit PIN has 10,000 values, so it only stops someone opening the app on your phone. The salt and 100,000 rounds of SHA-256 keep it out of the stored text.
  const subtle = () => (root.crypto && root.crypto.subtle) || null;
  const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  async function hashPin(pin, salt, n) {
    const c = subtle();
    if (!c) throw new Error('no crypto');
    const key = await c.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
    const bytes = new Uint8Array(salt.match(/../g).map(h => parseInt(h, 16)));
    return hex(await c.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes, iterations: n }, key, 256));
  }
  const goodPin = pin => /^\d{4}$/.test(String(pin));
  async function makePin(pin) {
    if (!goodPin(pin)) return null;
    const salt = hex(root.crypto.getRandomValues(new Uint8Array(16)));
    return { salt, hash: await hashPin(pin, salt, 100000), n: 100000 };
  }
  async function pinMatches(p, pin) {
    if (!p || !p.pin) return true;
    if (!goodPin(pin)) return false;
    return (await hashPin(pin, p.pin.salt, p.pin.n)) === p.pin.hash;
  }
  const canLock = () => !!subtle();

  const near = (a, b, minutes) => Math.abs(a.when - b.when) <= minutes * 60000;
  // Entries of one amount that came from messages with a real time, so the same time means something.
  function byAmount(s) {
    const at = {};
    s.txs.forEach(t => { if (t.key && !t.rough && !t.apart && !t.dup) (at[t.amount] = at[t.amount] || []).push(t); });
    return Object.values(at).filter(l => l.length > 1);
  }
  const autoSide = (s, t) => { const o = t.link && s.txs.find(x => x.id === t.link); return o && o.src === 'auto' ? o : null; };
  // Two reports in one direction: 'once' when they are one payment, 'ask' when both wallets state a new balance of their own.
  function sameTwice(s, a, b) {
    if (a.dir !== b.dir || (a.link && !autoSide(s, a)) || (b.link && !autoSide(s, b))) return '';
    const both = a.bal !== null && b.bal !== null;
    if (a.acc === b.acc) return both && a.bal === b.bal && near(a, b, 10) ? 'once' : '';
    if (!near(a, b, 3)) return '';
    return both && a.bal !== b.bal ? 'ask' : 'once';
  }
  function countOnce(s, keep, t) {
    const made = autoSide(s, t), kept = autoSide(s, keep);
    if (made) {
      s.txs.forEach(x => { if (x.from === made.id) { if (kept) x.from = kept.id; else delete x.from; } });
      s.txs = s.txs.filter(x => x !== made);
      t.link = null;
      if (account(s, made.acc).kind === 'cash') t.wasCash = true;
    }
    t.dup = keep.id;
  }
  function twins(s, now) {
    const out = [];
    byAmount(s).forEach(l => l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a.when > now - 30 * DAY && sameTwice(s, a, b) === 'ask') out.push([a, b].sort(order)); })));
    return out;
  }

  // The same amount at the same time is one event. Out of one wallet and into another is a transfer, so it is neither spending nor income.
  // The same direction twice is one payment reported by two senders, and counts once. Returns how many pairs were found.
  function pairOwnTransfers(s) {
    let pairs = 0;
    byAmount(s).forEach(l => {
      l.filter(o => o.dir === 'out').forEach(o => {
        const made = autoSide(s, o);
        // Cash taken out may turn out to be a transfer, unless you have already said what the cash was for.
        if (o.link && !(made && account(s, made.acc).kind === 'cash' && !made.done && !s.txs.some(x => x.from === made.id))) return;
        if (o.catByYou && o.cat !== OWN) return;
        const i = l.filter(x => x.dir === 'in' && !x.link && x.acc !== o.acc && !(x.catByYou && x.cat !== OWN) && x.cat !== 'Refund' &&
          near(x, o, made ? 5 : [OWN, 'Other'].includes(o.cat) && [OWN, 'Money received'].includes(x.cat) ? 10 : 2))
          .sort((x, y) => Math.abs(x.when - o.when) - Math.abs(y.when - o.when))[0];
        if (!i) return;
        if (made) s.txs = s.txs.filter(x => x !== made);
        o.cat = i.cat = OWN;
        o.link = i.id;
        i.link = o.id;
        pairs++;
      });
      l.sort(order).forEach((a, n) => l.slice(n + 1).forEach(b => {
        if (a.dup || b.dup || sameTwice(s, a, b) !== 'once') return;
        if (a.bal === null && b.bal !== null) countOnce(s, b, a); else countOnce(s, a, b);
        pairs++;
      }));
    });
    return pairs;
  }

  // ---- Cash you took out ----
  // Each transfer into Cash waits to hear what it was spent on. An entry's from names the withdrawal it came out of.
  const ASK_DAYS = 14;
  function cashIns(s) {
    const cash = new Set(s.accounts.filter(a => a.kind === 'cash' && !a.hidden).map(a => a.id));
    return s.txs.filter(t => cash.has(t.acc) && t.dir === 'in' && t.cat === OWN && t.link && !t.done);
  }
  function pot(s, t) {
    const used = s.txs.filter(x => x.from === t.id).sort(order);
    const sum = round(used.reduce((n, x) => n + x.amount + (x.fee || 0), 0));
    return { tx: t, used, sum, left: round(Math.max(0, t.amount - sum)), other: s.txs.find(x => x.id === t.link) };
  }
  const pots = (s, now) => cashIns(s).filter(t => t.when > now - ASK_DAYS * DAY).map(t => pot(s, t)).filter(p => p.left > 0).sort((a, b) => order(b.tx, a.tx));
  // Cash spending typed on its own counts against the oldest withdrawal still open at that time.
  function fileCash(s) {
    const ins = cashIns(s).sort(order);
    if (!ins.length) return;
    const ids = new Set(s.txs.map(t => t.id));
    s.txs.filter(t => t.dir === 'out' && (!t.from || !ids.has(t.from)) && ins.some(i => i.acc === t.acc && i.when <= t.when)).sort(order).forEach(t => {
      const i = ins.find(x => x.acc === t.acc && x.when <= t.when && t.when - x.when < ASK_DAYS * DAY && pot(s, x).left > 0);
      if (i) t.from = i.id;
    });
  }
  /** You still have this much of it. The rest was spent, and a Cash wallet with no balance starts from here. */
  function finishPot(s, t, left, now) {
    const gap = round(pot(s, t).left - left);
    const unknown = balanceOf(s, t.acc).value === null;
    if (gap > 0) addManual(s, { kind: 'out', acc: t.acc, amount: gap, title: 'Cash spending', cat: 'Other', when: now, from: t.id });
    if (unknown) setBalance(s, t.acc, left, now);
    t.done = true;
  }

  // ---- Goals ----
  /** What to put aside each week, or each day in the last week, to have it all by the date. */
  // Urgent goals come first, then the ones with the nearest date. Goals you have reached go last.
  function goalOrder(goals) {
    const rank = g => (g.saved >= g.target ? 2 : g.urgent ? 0 : 1);
    return [...goals].sort((a, b) => rank(a) - rank(b) || (a.by || Infinity) - (b.by || Infinity) || 0);
  }

  // Adds to a goal, or takes from it with a minus amount, and keeps a note of when.
  function moveGoal(g, amount, now) {
    g.saved = round(g.saved + amount);
    g.log = [...(g.log || []), { when: now, amount: round(amount) }].slice(-200);
  }

  // Shares an amount between unfinished goals. Urgent goals get what they need this week, then the others do, then the rest fills goals up in the same order.
  function shareOut(goals, amount, now) {
    const open = goalOrder(goals).filter(g => g.saved < g.target);
    const got = {};
    let rest = round(amount);
    const give = (g, want) => {
      const n = round(Math.min(rest, want, g.target - g.saved - (got[g.id] || 0)));
      if (n > 0) { got[g.id] = round((got[g.id] || 0) + n); rest = round(rest - n); }
    };
    open.forEach(g => { const p = goalPace(g, now); if (p.per === 'week') give(g, p.amount); else if (p.per) give(g, p.left); });
    open.forEach(g => give(g, Infinity));
    return { parts: open.filter(g => got[g.id]).map(g => ({ id: g.id, amount: got[g.id] })), rest };
  }

  // What all the dated goals need this week, together.
  function goalsWeek(goals, now) {
    return round(goals.reduce((n, g) => {
      const p = goalPace(g, now);
      return n + (p.per === 'week' ? p.amount : p.per === 'day' ? Math.min(p.left, p.amount * 7) : 0);
    }, 0));
  }

  function goalPace(g, now) {
    const left = round(Math.max(0, g.target - g.saved));
    if (!left || !g.by) return { left, per: null };
    const days = Math.ceil((g.by - now) / DAY);
    if (days < 1) return { left, per: 'late' };
    const up = n => Math.ceil(n * 100 - 1e-6) / 100;
    return days < 8 ? { left, per: 'day', amount: up(left / days) } : { left, per: 'week', amount: up(left / (days / 7)) };
  }

  function addManual(s, e) {
    const base = { fee: 0, ts: 0, bal: null, ref: '', key: null, src: 'manual', smsId: null, sim: null, dateFrom: 'you', link: null };
    if (e.kind !== 'move') {
      const tx = { ...base, id: newId('t'), acc: e.acc, dir: e.kind, amount: round(e.amount), title: e.title, cat: e.cat, when: e.when, ...(e.from ? { from: e.from } : {}) };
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
    s.txs.forEach(t => { if (gone.some(g => g.id === t.link)) t.link = null; if (gone.some(g => g.id === t.dup)) delete t.dup; });
    gone.forEach(t => { if (t.key) s.skipped[t.key] = 1; });
    s.debts.filter(d => gone.some(t => t.debt === d.id)).forEach(d => syncDebt(s, d));
    return gone;
  }
  function undoRemove(s, gone) {
    gone.forEach(t => { if (t.key) delete s.skipped[t.key]; s.txs.push(t); });
    gone.forEach(t => { const o = t.link && s.txs.find(x => x.id === t.link); if (o) o.link = t.id; });
    pairOwnTransfers(s);
  }

  // Changing a category also changes the others with that name, unless you chose theirs. Returns how many. Three of them are enough for the next message to follow.
  function setCategory(s, tx, cat) {
    tx.cat = cat;
    tx.catByYou = true;
    delete tx.autoCat;
    const name = who(tx.title);
    if (cat === OWN || tx.link || !name) return 0;
    if (taught(s, tx.title, tx.dir)) s.rules[ruleKey(tx.title, tx.dir)] = cat;
    let n = 0;
    s.txs.forEach(t => {
      if (t !== tx && !t.catByYou && !ownMove(t) && t.dir === tx.dir && t.cat !== cat && who(t.title) === name) { t.cat = cat; delete t.autoCat; n++; }
    });
    return n;
  }

  function simsSeen(s, accId) {
    return [...new Set(s.txs.filter(t => t.acc === accId && t.sim).map(t => t.sim))];
  }
  function splitBySim(s, accId) {
    const acc = account(s, accId);
    const [first, ...rest] = simsSeen(s, accId);
    Object.keys(s.routes).forEach(k => { if (s.routes[k] === accId && rest.includes(channelParts(k).sim)) delete s.routes[k]; });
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
    if (oldGoal && oldGoal.target > 0) s.goals = [{ id: newId('g'), name: String(oldGoal.focus || 'Savings goal'), target: +oldGoal.target, saved: +oldGoal.saved || 0, by: null }];
    return s;
  }

  // ---- Backup ----
  /** Why a new category cannot have this name. Empty when it can. */
  function catProblem(mine, name) {
    if (!name) return 'Give the category a name.';
    const taken = [...Cats.ALL.filter(c => !c.yours).map(c => c.name), ...Cats.GROUPS, ...CATS_IN, FEES, DEBT, LOANFEE, OWN, 'Other', ...mine.map(c => c.name)];
    return taken.some(x => x.toLowerCase() === name.toLowerCase()) ? `There is already a category called ${name}.` : '';
  }

  function toBackup(s, now) {
    const txs = s.txs.map(t => { const c = { ...t }; delete c.smsId; delete c.sim; return c; });
    return JSON.stringify({ app: 'sika-kasa', version: 3, savedAt: now, accounts: s.accounts, txs, rules: s.rules, rates: s.rates, skipped: s.skipped, goals: s.goals, plan: s.plan, routes: s.routes, own: s.own, myCats: s.myCats, trusted: s.trustedSenders, debts: s.debts, closed: s.closed.map(c => ({ ...c, sim: null })) });
  }

  const str = (v, n) => String(v === null || v === undefined ? '' : v).slice(0, n || 80);
  const okId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v);

  function readBackup(text) {
    let d;
    try { d = JSON.parse(text); } catch { return null; }
    if (!d || d.app !== 'sika-kasa' || !Array.isArray(d.accounts) || !Array.isArray(d.txs)) return null;
    const check = c => (c && isFinite(c.value) && isFinite(c.when) ? { value: +c.value, when: +c.when, ts: +c.ts || 0, from: c.from === 'message' ? 'message' : 'you', ...(c.via ? { via: str(c.via, 120) } : {}) } : null);
    const accounts = d.accounts.filter(a => a && okId(a.id)).map(a => ({
      id: a.id, name: str(a.name, 40) || 'Account', kind: ['momo', 'bank', 'cash', 'other'].includes(a.kind) ? a.kind : 'other',
      provider: a.provider ? str(a.provider, 20) : null, sender: a.sender ? str(a.sender, 40) : null, tail: str(a.tail, 6), sim: null, hidden: !!a.hidden, check: check(a.check)
    }));
    const ids = new Set(accounts.map(a => a.id));
    const txs = d.txs.filter(t => t && okId(t.id) && ids.has(t.acc) && t.amount > 0 && isFinite(t.when)).map(t => ({
      id: t.id, acc: t.acc, dir: t.dir === 'in' ? 'in' : 'out', amount: round(+t.amount), fee: round(+t.fee || 0), title: str(t.title) || 'Payment', cat: str(t.cat, 40) || 'Other',
      when: +t.when, ts: +t.ts || 0, bal: t.bal === null || !isFinite(t.bal) ? null : +t.bal, ref: str(t.ref), key: t.key ? str(t.key, 90) : null,
      src: ['sms', 'paste', 'manual', 'auto'].includes(t.src) ? t.src : 'manual', smsId: null, sim: null, dateFrom: str(t.dateFrom, 10), link: okId(t.link) ? t.link : null, ...(t.via ? { via: str(t.via, 120) } : {}), ...(okId(t.from) ? { from: t.from } : {}), ...(okId(t.dup) ? { dup: t.dup } : {}), ...(t.fx && CURRENCIES[t.fx.c] && t.fx.n > 0 && t.fx.r > 0 ? { fx: { c: t.fx.c, n: +t.fx.n, r: +t.fx.r } } : {}),
      ...(okId(t.debt) ? { debt: t.debt, debtRole: t.debtRole === 'pay' ? 'pay' : 'open' } : {}), ...(t.held === true && isFinite(t.heldFrom) ? { heldFrom: +t.heldFrom } : {}),
      ...Object.fromEntries(['catByYou', 'autoCat', 'accByYou', 'dirByYou', 'done', 'apart', 'rough', 'wasCash', 'debtMade', 'loanAsk', 'held'].filter(k => t[k] === true).map(k => [k, true]))
    }));
    const rules = {};
    Object.entries(d.rules || {}).forEach(([k, v]) => { rules[str(k, 90)] = str(v, 40); });
    // Before 3.9.0 there was one goal.
    const goals = (Array.isArray(d.goals) ? d.goals : [d.goal]).filter(g => g && g.target > 0).map(g => ({ id: okId(g.id) ? g.id : newId('g'), name: str(g.name, 40) || 'Savings goal', target: +g.target, saved: +g.saved || 0, by: +g.by || null, urgent: g.urgent === true, term: ['short', 'long'].includes(g.term) ? g.term : null, log: (Array.isArray(g.log) ? g.log : []).filter(x => x && isFinite(x.when) && isFinite(x.amount)).slice(-200).map(x => ({ when: +x.when, amount: +x.amount })) }));
    const routes = {}, own = {};
    Object.entries(d.routes || {}).forEach(([k, v]) => { if (v === 'off' || ids.has(v)) routes[str(k, 120)] = v; });
    Object.entries(d.own || {}).forEach(([k, v]) => { if (ids.has(v)) own[str(k, 90)] = v; });
    const plan = d.plan && Number.isInteger(d.plan.day) && d.plan.day >= 0 && d.plan.day <= 31 && d.plan.keep >= 0 ? { day: d.plan.day, keep: round(+d.plan.keep) } : null;
    const skipped = Object.keys(d.skipped || {}).map(k => str(k, 90));
    const myCats = [];
    (Array.isArray(d.myCats) ? d.myCats : []).forEach(c => { if (c && Cats.GROUPS.includes(c.group) && !catProblem(myCats, str(c.name, 40))) myCats.push({ name: str(c.name, 40), group: c.group }); });
    const closed = (Array.isArray(d.closed) ? d.closed : []).filter(c => c && okId(c.id)).map(c => ({
      id: c.id, name: str(c.name, 40) || 'Wallet', kind: ['momo', 'bank', 'cash', 'other'].includes(c.kind) ? c.kind : 'other', provider: c.provider ? str(c.provider, 20) : null,
      sender: c.sender ? str(c.sender, 40) : null, tail: str(c.tail, 6), sim: null, when: +c.when || 0, keys: (Array.isArray(c.keys) ? c.keys : []).map(k => str(k, 90)), routes: (Array.isArray(c.routes) ? c.routes : []).map(k => str(k, 120))
    }));
    const rates = {};
    Object.entries(d.rates || {}).forEach(([k, v]) => { if (CURRENCIES[k] && v && v.r > 0) rates[k] = { r: +v.r, at: +v.at || 0 }; });
    const tr = d.trusted || {};
    const providerIds = new Set(Sms.PROVIDERS.map(p => p.id));
    const trusted = { off: (Array.isArray(tr.off) ? tr.off : []).filter(x => providerIds.has(x)), mine: (Array.isArray(tr.mine) ? tr.mine : []).map(x => str(x, 20).trim()).filter(Sms.okSender) };
    const debts = (Array.isArray(d.debts) ? d.debts : []).filter(x => x && okId(x.id) && x.principal > 0).map(x => ({
      id: x.id, type: x.type === 'receivable' ? 'receivable' : 'payable', counterparty: str(x.counterparty, 40) || 'Lender', principal: round(+x.principal), interestFee: round(Math.max(0, +x.interestFee || 0)),
      paid: 0, dueDate: isFinite(x.dueDate) && x.dueDate ? +x.dueDate : null, linkedWalletId: ids.has(x.linkedWalletId) ? x.linkedWalletId : null,
      asLiabilityWallet: x.type !== 'receivable' && x.asLiabilityWallet === true, status: 'open', history: [], created: +x.created || 0, ...(x.settledByYou === true ? { settledByYou: true } : {})
    }));
    const debtIds = new Set(debts.map(x => x.id));
    txs.forEach(t => { if (t.debt && !debtIds.has(t.debt)) { delete t.debt; delete t.debtRole; delete t.debtMade; if (t.cat === DEBT) t.cat = 'Other'; } });
    return { savedAt: +d.savedAt || 0, accounts, txs, rules, rates, goals, plan, routes, own, skipped, myCats, closed, trusted, debts };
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
    // The newer rate wins.
    s.rates = s.rates || {};
    Object.entries(b.rates || {}).forEach(([k, v]) => { if (!s.rates[k] || s.rates[k].at < v.at) s.rates[k] = v; });
    b.goals.forEach(g => { if (!s.goals.some(x => x.id === g.id || x.name.toLowerCase() === g.name.toLowerCase())) s.goals.push(g); });
    Object.entries(b.routes).forEach(([k, v]) => { if (!s.routes[k]) s.routes[k] = map[v] || 'off'; });
    Object.entries(b.own).forEach(([k, v]) => { if (!s.own[k]) s.own[k] = map[v]; });
    s.txs.forEach(t => { if (t.dup && !present.has(t.dup)) delete t.dup; });
    pairOwnTransfers(s);
    if (!s.plan && b.plan) s.plan = b.plan;
    // A sender switched off or added on either phone stays that way.
    b.trusted.off.forEach(id => { if (!s.trustedSenders.off.includes(id)) s.trustedSenders.off.push(id); });
    b.trusted.mine.forEach(n => { if (!isMine(s, n)) s.trustedSenders.mine.push(n); });
    (b.debts || []).forEach(d => { if (!debtOf(s, d.id)) s.debts.push({ ...d, linkedWalletId: d.linkedWalletId && map[d.linkedWalletId] }); });
    s.txs.forEach(t => { if (t.debt && !debtOf(s, t.debt)) unlinkDebt(s, t); });
    s.debts.forEach(d => syncDebt(s, d));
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
        t.dup ? 'reported twice' : t.debt ? (t.debtRole === 'pay' ? 'debt repaid ' : 'debt ') + t.dir : t.cat === OWN ? 'transfer ' + t.dir : t.dir === 'in' ? 'income' : 'expense', t.amount, t.fee || 0, t.title, (account(s, t.acc) || {}).name, t.cat, t.bal, t.ref, t.dir === 'out' && t.cat !== OWN && !t.debt ? Cats.groupOf(t.cat) : '']);
    });
    return '﻿' + rows.map(r => r.map(cell).join(',')).join('\n');
  }

  const api = { readMain, shown, fromShown, mainSign, DEBT, LOANFEE, debtOf, owedOn, debtLeft, debtDir, syncDebt, addDebt, editDebt, linkDebt, unlinkDebt, payDebt, settleDebt, removeDebt, liabilities, netWorth, dueSoon, loanMatch, dropLoanNote, notALoan, release, profileKey, readProfiles, addProfile, removeProfile, hashPin, makePin, pinMatches, goodPin, canLock, senderTrust, trustProvider, addSender, dropSender, kindOf, setKind, clearRecords, CURRENCIES, toCedis, normalName, who, named, suggestion, taught, byName, recategorize, undoRecategorize, upgrade, channels, channelParts, moveChannel, makeTransfer, unlink, separate, twins, countOnce, plainCat, pot, pots, fileCash, finishPot, goalPace, goalOrder, moveGoal, shareOut, goalsWeek, newId, calc, calcOn, catProblem, OWN, FEES, CATS_IN, knownCat, emptyState, account, addAccount, removeAccount, undoRemoveAccount, bringBack, balanceOf, total, nextPayday, safeToday, setBalance, inRange, flows, makeIndex, importMessage, pairOwnTransfers, addManual, removeTx, undoRemove, setCategory, simsSeen, splitBySim, fromOldApp, toBackup, readBackup, mergeBackup, toCsv, order, net };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SikaBook = api;
})(typeof window !== 'undefined' ? window : globalThis);
