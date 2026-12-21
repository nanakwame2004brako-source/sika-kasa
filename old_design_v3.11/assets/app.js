(function () {
  'use strict';

  const B = window.SikaBook;
  const Sms = window.SikaSms;
  const Cats = window.SikaCats;
  const KEY = 'sk_v3';
  const DAY = 86400000;
  const VERSION = '3.11.0';

  const $ = id => document.getElementById(id);
  const native = () => window.SikaAndroid || null;
  const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CAT_ICON = {
    'Food & Chop': 'food', 'Transport & Bolt': 'car', 'Data & Airtime': 'phone', 'Bills & Rent': 'bill', 'Shopping': 'bag', 'Family & Friends': 'people', 'Savings': 'pig', 'Fees & E-Levy': 'percent',
    'Drinks & Going Out': 'cup', 'Car & Motorbike': 'wrench', 'Home & Repairs': 'hammer', 'Clothes & Beauty': 'shirt', 'Health': 'health', 'Children': 'baby', 'School & Learning': 'school',
    'Church & Giving': 'giving', 'Funerals & Ceremonies': 'flower', 'Work & Business': 'work', 'Farm & Animals': 'sprout', 'Fun & Subscriptions': 'film', 'Travel': 'plane',
    'Salary & Freelance': 'work', 'Money received': 'note', 'Refund': 'back', 'Interest': 'grow', 'Own transfer': 'move'
  };
  // Official Ghanaian wallet/bank logos (local offline files in assets/img/brands/) + fallback brand colours.
  const BRAND_LOGO = {
    mtn: ['img/brands/mtn.svg', '#FFCC00'],
    telecel: ['img/brands/telecel.png', '#FFFFFF'],
    at: ['img/brands/at.png', '#FFFFFF'],
    gmoney: ['img/brands/gmoney.png', '#FFFFFF'],
    zeepay: ['img/brands/zeepay.png', '#FFFFFF'],
    hubtel: ['img/brands/hubtel.png', '#FFFFFF'],
    affinity: ['img/brands/affinity.png', '#FFFFFF'],
    accrue: ['img/brands/accrue.png', '#FFFFFF'],
    eversend: ['img/brands/eversend.png', '#FFFFFF'],
    chipper: ['img/brands/chipper.png', '#FFFFFF'],
    expresspay: ['img/brands/expresspay.png', '#FFFFFF'],
    oze: ['img/brands/oze.png', '#FFFFFF'],
    paystack: ['img/brands/paystack.png', '#FFFFFF'],
    fido: ['img/brands/fido.png', '#FFFFFF'],
    sinapi: ['img/brands/sinapi.png', '#FFFFFF'],
    bayport: ['img/brands/bayport.png', '#FFFFFF'],
    opportunity: ['img/brands/opportunity.png', '#FFFFFF'],
    gcb: ['img/brands/gcb.png', '#FFFFFF'],
    ecobank: ['img/brands/ecobank.png', '#FFFFFF'],
    stanbic: ['img/brands/stanbic.png', '#FFFFFF'],
    stanchart: ['img/brands/stanchart.png', '#FFFFFF'],
    fidelity: ['img/brands/fidelity.png', '#FFFFFF'],
    calbank: ['img/brands/calbank.png', '#FFFFFF'],
    absa: ['img/brands/absa.png', '#FFFFFF'],
    gtbank: ['img/brands/gtbank.png', '#FFFFFF'],
    adb: ['img/brands/adb.png', '#FFFFFF'],
    cbg: ['img/brands/cbg.png', '#FFFFFF'],
    fnb: ['img/brands/fnb.png', '#FFFFFF'],
    uba: ['img/brands/uba.png', '#FFFFFF'],
    zenith: ['img/brands/zenith.png', '#FFFFFF'],
    prudential: ['img/brands/prudential.png', '#FFFFFF'],
    socgen: ['img/brands/socgen.png', '#FFFFFF'],
    atlantic: ['img/brands/atlantic.png', '#FFFFFF'],
    omnibsic: ['img/brands/omnibsic.png', '#FFFFFF'],
    boa: ['img/brands/boa.png', '#FFFFFF'],
    umb: ['img/brands/umb.png', '#FFFFFF']
  };
  const NETWORK = {
    mtn: ['#FFCC00', '#14110E'], telecel: ['#C81E24', '#FFFFFF'], at: ['#1D4ED8', '#FFFFFF'],
    gmoney: ['#0B5563', '#FFFFFF'], zeepay: ['#0A2540', '#FFFFFF'], hubtel: ['#00A88F', '#FFFFFF'],
    affinity: ['#1B365D', '#FFFFFF'], accrue: ['#057A55', '#FFFFFF'], eversend: ['#2563EB', '#FFFFFF'],
    chipper: ['#5B21B6', '#FFFFFF'], expresspay: ['#0EA5E9', '#FFFFFF'], slydepay: ['#0F766E', '#FFFFFF'],
    oze: ['#EA580C', '#FFFFFF'], paystack: ['#00C3F7', '#0A1F17'], fido: ['#16A34A', '#FFFFFF'],
    arb: ['#166534', '#FFFFFF'], sinapi: ['#047857', '#FFFFFF'], bayport: ['#1D4ED8', '#FFFFFF'],
    letshego: ['#0369A1', '#FFFFFF'], opportunity: ['#B91C1C', '#FFFFFF'], sisl: ['#1E3A8A', '#FFFFFF'],
    panafrican: ['#065F46', '#FFFFFF'],
    gcb: ['#1E3A8A', '#FFFFFF'], ecobank: ['#005A8C', '#FFFFFF'], stanbic: ['#0033A0', '#FFFFFF'],
    stanchart: ['#0072AA', '#FFFFFF'], fidelity: ['#E86C1F', '#FFFFFF'], calbank: ['#F59E0B', '#14110E'],
    absa: ['#AF144B', '#FFFFFF'], access: ['#F26522', '#FFFFFF'], gtbank: ['#DD4F05', '#FFFFFF'],
    zenith: ['#D61F26', '#FFFFFF'], uba: ['#C8102E', '#FFFFFF'], cbg: ['#C81E24', '#FFFFFF'],
    adb: ['#15803D', '#FFFFFF'], nib: ['#1E3A8A', '#FFFFFF'], republic: ['#004B87', '#FFFFFF'],
    prudential: ['#0369A1', '#FFFFFF'], socgen: ['#E60028', '#FFFFFF'], atlantic: ['#4C1D95', '#FFFFFF'],
    omnibsic: ['#0F766E', '#FFFFFF'], boa: ['#166534', '#FFFFFF'], fnb: ['#008B8B', '#FFFFFF'],
    firstbank: ['#003B6F', '#FFFFFF'], umb: ['#1E40AF', '#FFFFFF']
  };
  const KIND_ICON = { momo: 'phone', bank: 'bank', cash: 'note', other: 'wallet' };
  function look(a) {
    const pid = a.provider || (Sms.providerForBody(a.name) || Sms.providerForSender(a.name) || {}).id || '';
    const [c, on] = NETWORK[pid] || ['#3A3F4B', '#F4F6FA'];
    return { c, on, pid, plain: !NETWORK[pid], i: KIND_ICON[a.kind] || 'wallet' };
  }
  const KINDS = { momo: 'Mobile money', bank: 'Bank', cash: 'Cash', other: 'Other' };
  const icon = (name, size) => `<svg class="ico" width="${size}" height="${size}" aria-hidden="true"><use href="#sym-${name}"></use></svg>`;
  const line = (name, size) => icon(name, size).replace('class="ico"', 'class="ico line"');
  const catIcon = cat => (window.SikaCatIcons && window.SikaCatIcons[cat]) || CAT_ICON[cat] || CAT_ICON[Cats.groupOf(cat)] || 'other';
  const disc = (cat, size) => `<span class="disc">${line(catIcon(cat), size)}</span>`;
  const badge = (a, size) => {
    const k = look(a);
    const bl = BRAND_LOGO[k.pid];
    if (bl) return `<span class="disc brand-logo" style="background:${bl[1]}"><img src="${bl[0]}" alt="" width="${size}" height="${size}"></span>`;
    return `<span class="disc badge${k.plain ? ' plain' : ''}" style="--c:${k.c};--on:${k.on}">${line(k.i, size)}</span>`;
  };
  const cowrieImg = () => `<img class="cowrie-img" src="img/cowrie_icon.webp" alt="" width="36" height="36">`;

  // ---- State ----
  let state = load();
  let view = 'home';
  let month = startOfMonth(Date.now());
  let ledger = { acc: '', q: '', mode: 'list', day: null };
  let sync = { busy: false, read: 0, error: '' };
  let hideMoney = localStorage.getItem('sk_hide') === '1';
  let storageFull = false;
  let ringWas = 0;
  let dayBars, slices, run;  // what the charts in Stats are showing
  let shown = localStorage.getItem('sk_seen') === null ? null : +localStorage.getItem('sk_seen');
  let rolling = 0;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && saved.v === 3) return B.upgrade({ ...B.emptyState(), ...saved });
    } catch { /* fall through to the older data */ }
    try {
      return B.fromOldApp(JSON.parse(localStorage.getItem('sk_akan_v2_tx')), JSON.parse(localStorage.getItem('sk_akan_v2_goal')));
    } catch { return B.emptyState(); }
  }

  Cats.setOwn(state.myCats);

  let backupTimer = null;
  function save() {
    B.fileCash(state);
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      storageFull = false;
    } catch { storageFull = true; }
    clearTimeout(backupTimer);
    backupTimer = setTimeout(() => {
      // An empty ledger never replaces a good backup.
      if (native() && state.txs.length && autoBackup().on) native().writeAutoBackup(B.toBackup(state, Date.now()));
    }, 1500);
  }

  // ---- Words for money and time ----
  // With amounts hidden, only a transaction you open shows its figures (always = true).
  const digits = (n, always) => (hideMoney && !always ? '••••' : Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const money = (n, always) => (n < 0 && (always || !hideMoney) ? '−' : '') + 'GH₵ ' + digits(n, always);
  const cash = (n, always) => `<span class="amt">${n < 0 && (always || !hideMoney) ? '−' : ''}<span class="cur">GH₵</span><span class="num">${n === null ? '?' : digits(n, always)}</span></span>`;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const two = n => String(n).padStart(2, '0');
  function startOfMonth(ms) { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
  function addMonths(ms, n) { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); }
  const dayKey = ms => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const clock = ms => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
  const monthName = ms => `${MONTHS[new Date(ms).getMonth()]} ${new Date(ms).getFullYear()}`;
  function dayName(ms) {
    const k = dayKey(ms);
    if (k === dayKey(Date.now())) return 'Today';
    if (k === dayKey(Date.now() - DAY)) return 'Yesterday';
    const d = new Date(ms);
    const year = d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear();
    return `${WEEK[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}${year}`;
  }
  const shiftDays = (ms, n) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
  const nextDay = ms => shiftDays(ms, 1);
  const shortDay = ms => `${new Date(ms).getDate()} ${MONTHS[new Date(ms).getMonth()].slice(0, 3)}`;
  function spanName({ from, to }) {
    const a = new Date(from), z = new Date(shiftDays(to, -1));
    const year = d => ` ${d.getFullYear()}`;
    return dayKey(from) === dayKey(z) ? shortDay(from) + year(a) : `${shortDay(from)}${a.getFullYear() === z.getFullYear() ? '' : year(a)} to ${shortDay(z)}${year(z)}`;
  }
  const moment = ms => `${dayName(ms)}, ${clock(ms)}`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

  // ---- Toast ----
  let toastTimer = null, toastAction = null;
  function toast(text, label, action) {
    $('toastText').textContent = text;
    $('toastBtn').hidden = !label;
    $('toastBtn').textContent = label || '';
    toastAction = action || null;
    // An open sheet covers everything else, so the message moves inside it.
    (document.querySelector('dialog[open]') || document.body).appendChild($('toast'));
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, label ? 7000 : 3500);
  }
  function hideToast() { $('toast').hidden = true; toastAction = null; }

  // ---- Shared pieces ----
  const actions = list => `<div class="acts">${list.map(([i, name, attrs]) => `<button type="button" ${attrs}><i>${line(i, 22)}</i>${name}</button>`).join('')}</div>`;
  const amountBox = (id, label, value) => `<label class="amount"><span>${esc(label)}</span><input id="${id}" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${value}"><em>GH₵</em><output id="${id}Sum" for="${id}" hidden></output></label>
    <div class="ops" role="group" aria-label="Calculator">${[['+', 'Plus'], ['−', 'Minus'], ['×', 'Times'], ['÷', 'Divided by'], ['=', 'Work it out']].map(([s, name]) => `<button type="button" data-act="op" data-for="${id}" data-op="${s}" aria-label="${name}">${s}</button>`).join('')}</div>`;
  const chips = id => `<div class="chips" role="group" aria-label="Quick amounts">${[5, 10, 20, 50, 100, 200].map(n => `<button type="button" data-act="chip" data-for="${id}" data-n="${n}" aria-pressed="false">${n}</button>`).join('')}</div>`;
  const isSum = v => /\d\s*[+−×÷*/-]/.test(v);
  function typeSign(input, sign) {
    if (sign === '=') { const r = readAmount(input.value); if (isNaN(r)) formError('That sum does not work out. Check the signs.'); else { input.value = String(r); formError(''); } }
    else if (input.value.trim()) input.value = input.value.trim().replace(/[+−×÷]$/, '') + sign;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    showSum(input);
  }
  function showSum(input) {
    const r = readAmount(input.value), out = $(input.id + 'Sum');
    out.hidden = !isSum(input.value) || isNaN(r);
    out.textContent = out.hidden ? '' : '= ' + r.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    input.classList.toggle('long', input.value.length > 9);
    if ($('shareSum')) showShare();
    markChips(input);
  }
  const markChips = input => document.querySelectorAll(`.chips [data-for="${input.id}"]`).forEach(b => b.setAttribute('aria-pressed', String(readAmount(input.value) === +b.dataset.n)));
  const visibleAccounts = () => state.accounts.filter(a => !a.hidden);
  const hasTwoSims = a => a.kind === 'momo' && a.sim === null && !a.oneWallet && B.simsSeen(state, a.id).length > 1;
  const accName = id => (B.account(state, id) || { name: 'Removed account' }).name;

  function basisText(b) {
    if (b.basis === 'none') return 'Balance not known yet';
    const where = b.basis === 'message' ? 'From message' : 'You set it';
    return `${where}, ${moment(b.when)}${b.changes ? `, ${plural(b.changes, 'entry', 'entries')} since` : ''}`;
  }

  function txRow(t, showDay, inAccount) {
    const sub = (inAccount ? [t.cat, moment(t.when)] : showDay ? [accName(t.acc), moment(t.when)] : [accName(t.acc), t.cat, clock(t.when)]).join(', ') + (t.dup ? ', reported twice' : '');
    return `<button type="button" class="row" data-act="open-tx" data-id="${esc(t.id)}">
      ${disc(t.cat, 20)}
      <span class="row-main"><span class="row-name">${esc(t.title)}</span><span class="row-sub">${esc(sub)}${t.autoCat && t.cat !== B.OWN && (inAccount || !showDay) ? ' <span class="auto">Auto</span>' : ''}</span></span>
      <span class="row-num ${t.dup ? 'once' : t.dir === 'in' && t.cat !== B.OWN ? 'money-in' : ''}">${t.dir === 'in' ? '+' : '−'}${digits(t.amount)}${t.dup ? '<small>not counted</small>' : t.fee ? `<small>fee ${digits(t.fee)}</small>` : ''}</span>
    </button>`;
  }

  function monthBar() {
    const isNow = month >= startOfMonth(Date.now());
    return `<div class="month">
      <button type="button" data-act="month" data-step="-1" aria-label="Previous month">${line('left', 20)}</button>
      <strong aria-live="polite">${monthName(month)}</strong>
      <button type="button" data-act="month" data-step="1" aria-label="Next month" ${isNow ? 'disabled' : ''}>${line('right', 20)}</button>
    </div>`;
  }

  const smsStatus = () => (native() ? native().smsStatus() : 'none');
  function autoBackup() {
    if (!native()) return { on: false };
    try { return JSON.parse(native().autoBackup()); } catch { return { on: false }; }
  }

  const RANGES = `<option value="month">This month</option><option value="3" selected>Last 3 months</option><option value="year">This year</option><option value="all">Every message on this phone</option>`;
  function rangeStart(v) {
    const now = new Date();
    if (v === 'month') return startOfMonth(now.getTime());
    if (v === 'year') return new Date(now.getFullYear(), 0, 1).getTime();
    if (v === 'all') return 0;
    return addMonths(now.getTime(), -3);
  }

  function smsCard() {
    const st = smsStatus();
    if (st === 'granted' && state.sync.since !== null) return '';
    if (st === 'none') return '';
    if (st === 'blocked') {
      return `<section class="sec"><div class="ask stack">
        <h3>Your phone is blocking message access</h3>
        <p>Android does this for apps installed from a file. To allow it:</p>
        <ol><li>Open the app's settings with the button below.</li><li>Tap the three dots at the top right, then <b>Allow restricted settings</b>. If you don't see it, skip this step.</li><li>Tap <b>Permissions</b>, then <b>SMS</b>, then <b>Allow</b>.</li></ol>
        <button type="button" class="btn main wide" data-act="app-settings">Open app settings</button>
      </div></section>`;
    }
    return `<section class="sec"><div class="ask stack">
      <h3>Your alerts already know the story</h3>
      <p>Sika Kasa reads the MoMo and bank alerts on this phone and logs the amount, date and balance. It has no internet access, so your messages stay here.</p>
      <label class="field"><span>Start from</span><select class="in" id="firstRange">${RANGES}</select></label>
      <button type="button" class="btn main wide" data-act="allow-sms">Read my messages</button>
    </div></section>`;
  }

  function noticesHtml() {
    const errs = [], asks = [];
    if (storageFull) errs.push(`The app's storage is full, so the latest changes are not saved. Save a backup in Settings.`);
    if (sync.error) errs.push(sync.error);
    const ask = (text, attrs) => asks.push(`<button type="button" class="row" ${attrs}><span class="row-main">${esc(text)}</span>${line('right', 20)}</button>`);
    const senders = Object.keys(state.newSenders).length;
    if (senders) ask(`${plural(senders, 'new sender')} may be an account of yours`, 'data-act="go" data-view="settings"');
    if (state.unread.length) ask(`${plural(state.unread.length, 'message')} could not be read`, 'data-act="go" data-view="settings"');
    visibleAccounts().filter(hasTwoSims).forEach(a => ask(`${a.name} alerts arrive on two SIMs. One wallet or two?`, `data-act="open-acc" data-id="${esc(a.id)}"`));
    B.twins(state, Date.now()).slice(0, 2).forEach(([a, b]) => ask(`${money(a.amount)} ${a.dir === 'out' ? 'left' : 'reached'} ${accName(a.acc)} and ${accName(b.acc)} at the same time. Same payment?`, `data-act="twin" data-a="${esc(a.id)}" data-b="${esc(b.id)}"`));
    if (!errs.length && !asks.length) return '';
    return `<section class="sec stack">${errs.map(e => `<p class="err" role="alert">${esc(e)}</p>`).join('')}${asks.length ? `<div class="needs">${asks.join('')}</div>` : ''}</section>`;
  }

  // ---- What the month says ----
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function readMonth(now) {
    const d = new Date(now);
    const name = MONTHS[d.getMonth()];
    const start = startOfMonth(now);
    const gone = Math.round(((now - start) / (addMonths(now, 1) - start)) * 100);
    const f = B.flows(B.inRange(state, start, addMonths(now, 1)));
    const used = f.income ? Math.round((f.spent / f.income) * 100) : f.spent ? 100 : 0;
    const m = { income: f.income, spent: f.spent, gone, used, day: d.getDate(), days: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), fast: false };
    const facts = `${used}% of what came in is used, and ${name} is ${gone}% gone.`;
    if (!state.txs.length) return { ...m, says: 'Nothing to say yet.', because: smsStatus() === 'none' || smsStatus() === 'granted' ? 'Add what you spend and this will tell you how the month is going.' : 'Let the app read your alerts and it will tell you how the month is going.' };
    if (!f.income && !f.spent) return { ...m, says: `${name} is quiet so far.`, because: 'Nothing has come in or gone out.' };
    if (!f.income) return { ...m, says: 'Nothing has come in yet.', because: `${cash(f.spent)} has gone out in ${name}.` };
    if (f.spent > f.income) return { ...m, fast: true, says: 'More went out than came in.', because: `The gap is ${cash(f.spent - f.income)}, and ${name} is ${gone}% gone.` };
    if (used > gone + 10) return { ...m, fast: true, says: 'Money is going faster than the month.', because: facts };
    if (used < gone - 10) return { ...m, says: 'You are ahead of the month.', because: facts };
    return { ...m, says: 'You are level with the month.', because: facts };
  }

  // Adinkrahene as a gauge, from pictures of one cast piece. The gold pours round as money is used, and each bead is a day of the month.
  let woke = false;
  function gauge(m, inside) {
    const beads = Array.from({ length: m.days }, (_, i) => {
      const turn = (2 * Math.PI * i) / m.days;
      const state = i + 1 < m.day ? ' on' : i + 1 === m.day ? ' on today' : '';
      return `<i class="bead${state}" style="--i:${i};left:${(50 + 36.93 * Math.sin(turn)).toFixed(2)}%;top:${(50 - 36.93 * Math.cos(turn)).toFixed(2)}%"></i>`;
    }).join('');
    const used = Math.min(100, m.used);
    const first = !woke;
    woke = true;
    return `<div class="gauge${first ? ' waking' : ''}"><div aria-hidden="true"><div class="sun"></div><div class="scene"></div><div class="lens"></div>${used ? `<div class="metal${m.fast ? ' fast' : ''}" style="--was:${Math.min(100, ringWas)};--p:${used}"></div>` : ''}${beads}<div class="front"></div></div><div class="gauge-in">${inside}</div></div>`;
  }

  // The balance rolls from what you last saw to what you have now. The page already holds the right figure, so a stopped roll never shows a wrong one for long.
  function rollTotal(to) {
    cancelAnimationFrame(rolling);
    const from = shown;
    if (to === null || hideMoney) return;
    const keep = () => { shown = to; localStorage.setItem('sk_seen', String(to)); };
    const num = $('total').querySelector('.num'), dec = $('total').querySelector('.dec');
    // The pesewas sit in their own, dimmer, span.
    const write = n => { const [whole, part] = digits(n).split('.'); num.textContent = whole; dec.textContent = '.' + part; };
    if (from === null || from === to || still() || document.hidden) { keep(); return; }
    let began = 0;
    const step = now => {
      began = began || now;
      const p = Math.min(1, (now - began) / 900);
      shown = p < 1 ? from + (to - from) * (1 - Math.pow(1 - p, 4)) : to;
      write(shown);
      if (p < 1) rolling = requestAnimationFrame(step); else keep();
    };
    rolling = requestAnimationFrame(step);
    // If the screen stops drawing halfway, the true figure still lands.
    setTimeout(() => { if (num.isConnected && num.textContent + dec.textContent !== digits(to)) { cancelAnimationFrame(rolling); write(to); keep(); } }, 1400);
  }

  function pickDay(i) {
    const n = dayBars.bars.length;
    dayBars.at = Math.max(0, Math.min(n - 1, i));
    const { name, v } = dayBars.bars[dayBars.at];
    $('dayName').textContent = name;
    $('dayValue').innerHTML = v ? cash(v) : 'Nothing went out';
    $('days').setAttribute('aria-valuenow', dayBars.at + 1);
    $('days').setAttribute('aria-valuetext', `${name}, ${v ? money(v) : 'nothing went out'}`);
    [...$('days').children].forEach((e, x) => e.classList.toggle('on', x === dayBars.at));
  }

  // ---- Home ----
  function accTile(a) {
    const b = B.balanceOf(state, a.id);
    const asks = a.kind === 'cash' ? Math.round(B.pots(state, Date.now()).filter(p => p.tx.acc === a.id).reduce((n, p) => n + p.left, 0) * 100) / 100 : 0;
    return `<button type="button" class="row" data-act="open-acc" data-id="${esc(a.id)}">
      ${badge(a, 20)}
      <span class="row-main"><span class="row-name">${esc(a.name)}</span><span class="row-sub">${asks ? `${money(asks)} not explained yet` : esc(basisText(b))}</span></span>
      ${b.value === null ? '<span class="row-num todo">Set balance</span>' : `<span class="row-num">${b.value < 0 && !hideMoney ? '−' : ''}${digits(b.value)}</span>`}</button>`;
  }

  const TERM = { short: 'Short term', long: 'Long term' };
  const goalTags = g => `<span class="tags">${g.urgent ? '<span class="tag hot">Urgent</span>' : ''}${g.term ? `<span class="tag">${TERM[g.term]}</span>` : ''}</span>`;
  function goalRow(g) {
    const pct = Math.min(100, Math.floor((g.saved / g.target) * 100));
    const pace = B.goalPace(g, Date.now());
    const next = pace.per === 'late' ? ', date passed' : pace.per ? `, ${money(pace.amount)} a ${pace.per}` : '';
    return `<button type="button" class="row goal-row" data-act="open-goal" data-id="${esc(g.id)}">
      <span class="disc">${line('pig', 20)}</span>
      <span class="row-main"><span class="goal-top"><span class="row-name">${esc(g.name)}</span><b>${pct}%</b></span>
        <span class="bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
        <span class="row-sub">${g.saved >= g.target ? 'You have all of it' : `${money(g.saved)} of ${money(g.target)}${next}`}</span>${g.urgent || g.term ? goalTags(g) : ''}</span></button>`;
  }
  function goalsHtml(now) {
    if (!state.goals.length) return '<p class="card pad">Nothing yet. Name one thing, and the app works out what to put aside each week.</p>';
    const week = B.goalsWeek(state.goals, now), open = state.goals.filter(g => g.saved < g.target).length;
    return `<div class="card">${B.goalOrder(state.goals).map(goalRow).join('')}</div>
      ${week && open > 1 ? `<p class="help gap">Together your goals need ${cash(week)} this week.</p>` : ''}
      ${open > 1 ? '<button type="button" class="btn wide gap" data-act="share-goals">Share an amount between goals</button>' : ''}`;
  }

  // Cash taken out counts as a transfer, so the app asks what became of it.
  function cashHtml(now) {
    const list = B.pots(state, now);
    if (!list.length) return '';
    return `<section class="sec"><div class="sec-head"><h3>What was this cash for?</h3></div><div class="needs">${list.slice(0, 3).map(p => `<button type="button" class="row" data-act="pot" data-id="${esc(p.tx.id)}">
      ${disc(B.OWN, 20)}<span class="row-main"><span class="row-name">${money(p.tx.amount)} taken out</span><span class="row-sub">${esc(`${p.other ? accName(p.other.acc) + ', ' : ''}${moment(p.tx.when)}`)}</span></span>
      <span class="row-num todo">${digits(p.left)}<small>to explain</small></span></button>`).join('')}</div>${list.length > 3 ? `<p class="help gap">And ${list.length - 3} more after these.</p>` : ''}</section>`;
  }

  const bigMoney = n => { const [whole, part] = digits(n).split('.'); return hideMoney ? cash(n) : `<span class="amt">${n < 0 ? '−' : ''}<span class="cur">GH₵</span><span class="num">${whole}</span><span class="dec">.${part}</span></span>`; };

  // Under the figure: how today is going, what it is worked out from, and the way to change it.
  function safeHtml(x, t) {
    if (!x.known) return '<p class="safe-says">Set the balance on one of your wallets and this fills in.</p>';
    const full = x.perDay ? Math.min(100, (x.spent / x.perDay) * 100) : 100;
    const says = x.short ? `You are ${cash(x.short)} below what you keep aside.`
      : x.over ? `You are ${cash(x.over)} over today.${x.tomorrow === null ? '' : ` Tomorrow it is ${cash(x.tomorrow)}.`}`
      : x.spent ? `${cash(x.spent)} of today's ${cash(x.perDay)} is spent.` : 'Nothing spent yet today.';
    return `<div class="safe-bar" aria-hidden="true"><i style="width:${full.toFixed(1)}%"></i></div>
          <p class="safe-says">${says}</p>
          <div class="safe-row"><span><small>You have</small><b>${cash(t.value)}</b></span><span><small>Keep aside</small><b>${cash(state.plan.keep)}</b></span><span><small>Lasts until</small><b>${shortDay(x.until)}</b></span></div>
          <button type="button" class="safe-edit" data-act="plan">Change this</button>`;
  }

  const ORD = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  function planSheet() {
    const p = state.plan || { day: 0, keep: '' };
    openSheet('Safe to spend', `<form id="planForm" class="stack" novalidate>
      <label class="field"><span>When do you get paid?</span><select class="in" id="pDay"><option value="0">End of the month</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${p.day === i + 1 ? 'selected' : ''}>The ${ORD(i + 1)}</option>`).join('')}</select></label>
      <label class="field"><span>Keep aside for rent, bills and savings (GH₵)</span><input class="in" id="pKeep" type="text" inputmode="decimal" placeholder="0.00" value="${p.keep || ''}" autocomplete="off"></label>
      <dl class="card pad sum" id="planSum" aria-live="polite"></dl>
      <p class="help">When a bill you kept money for is paid, lower the amount here.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save</button>${state.plan ? '<button type="button" class="btn danger wide" data-act="plan-off">Turn this off</button>' : ''}</form>`);
    const show = () => {
      const keep = $('pKeep').value.trim() ? plainAmount($('pKeep').value) : 0;
      const x = isNaN(keep) ? null : B.safeToday(state, { day: +$('pDay').value, keep }, Date.now());
      const row = (a, b, c) => `<div${c ? ' class="end"' : ''}><dt>${a}</dt><dd>${b}</dd></div>`;
      $('planSum').innerHTML = !x ? '<p class="help">Enter the amount as a number, like 800.</p>' : !x.known ? '<p class="help">No wallet has a balance yet, so there is nothing to share out.</p>'
        : row('You have', cash(x.have)) + (x.spent ? row('Spent today, added back', cash(x.spent)) : '') + row('Keep aside', cash(-keep)) + row(`Days until ${shortDay(x.until)}`, x.days) + row('Safe each day', cash(x.perDay), true);
    };
    $('pKeep').addEventListener('input', () => { formError(''); show(); });
    $('pDay').addEventListener('change', show);
    show();
  }
  function savePlan() {
    const raw = $('pKeep').value.trim();
    const keep = raw ? plainAmount(raw) : 0;
    if (isNaN(keep)) { formError('Enter the amount as a number, like 800.'); $('pKeep').focus(); return; }
    state.plan = { day: +$('pDay').value, keep };
    save(); closeSheet(); go('home'); toast('Saved');
  }

  function renderHome() {
    const t = B.total(state);
    const now = Date.now();
    const reading = smsStatus() === 'granted' && state.sync.since !== null;
    const check = !reading ? '' : sync.busy ? `Reading, ${sync.read} so far` : `Checked ${state.sync.ranAt ? clock(state.sync.ranAt) : 'never'}`;
    const known = a => B.balanceOf(state, a.id).value !== null;
    const accounts = [...visibleAccounts().filter(known), ...visibleAccounts().filter(a => !known(a))];
    const missing = accounts.filter(a => !known(a)).map(a => a.name);
    const m = readMonth(now);
    const recent = [...state.txs].sort(B.order).reverse().slice(0, 4);

    // Real 6-month spending/activity bars for the Home canopy balance card
    const barMonths = [];
    for (let i = 5; i >= 0; i--) {
      const ms = addMonths(startOfMonth(now), -i);
      const fl = B.flows(B.inRange(state, ms, addMonths(ms, 1)));
      barMonths.push({ label: MONTHS[new Date(ms).getMonth()].slice(0, 3), v: fl.spent || fl.income || 0, spent: fl.spent, cur: i === 0 });
    }
    const maxBar = Math.max(1, ...barMonths.map(x => x.v));
    const shortK = n => (hideMoney ? '•••' : n >= 1000 ? `GH₵ ${(n / 1000).toFixed(1)}K` : `GH₵ ${Math.round(n)}`);
    const hr = new Date(now).getHours();
    const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const balParts = t.known && !hideMoney ? digits(t.value).split('.') : null;
    const safe = state.plan && B.safeToday(state, state.plan, now);
    const hero = safe && safe.known ? safe.left : t.known ? t.value : null;
    const balHtml = hero !== t.value ? bigMoney(hero) : !t.known ? cash(null) : hideMoney ? `<span class="amt"><span class="cur">GH₵</span><span class="num">••••</span></span>` : `<span class="amt">${t.value < 0 ? '−' : ''}<span class="cur">GH₵</span><span class="num">${balParts[0]}</span><span class="dec">.${balParts[1]}</span></span>`;

    $('home').innerHTML = `
      <div class="canopy">
        <img class="canopy-wm" src="img/adinkra/gye_nyame.svg" alt="" aria-hidden="true">
        <div class="top">
          <span class="brand"><span class="brand-mark">${cowrieImg()}</span><span>Sika Kasa</span></span>
          <div class="top-right">
            <button type="button" class="icon-pill" data-act="paste-sheet" aria-label="Paste SMS alert">${line('paste', 17)}</button>
            ${check ? `<button type="button" class="icon-pill" data-act="check" ${sync.busy ? 'disabled' : ''} aria-label="${esc(check)}. Refresh messages">${line('refresh', 17)}</button>` : ''}
            <span class="adinkra-pill" aria-hidden="true"><img src="img/adinkra/gye_nyame.svg" alt=""></span>
          </div>
        </div>
        <div class="greet">
          <p class="greet-l1">${greet}</p>
          <p class="greet-l2">N.K.</p>
          <p class="greet-sub">${esc(m.says)} ${m.because}</p>
        </div>
        <div class="glass-bal${(safe && safe.known ? safe.over || safe.short : m.fast) ? ' fast' : ''}">
          <div class="hero-top-row">
            <h2>${safe ? 'Safe to spend today' : 'Total Balance'}</h2>
            <button type="button" class="eye" data-act="hide-money" aria-pressed="${hideMoney}" aria-label="Hide amounts">${line(hideMoney ? 'eye-off' : 'eye', 17)}</button>
          </div>
          <p class="total" style="--n:${hero === null ? 1 : digits(hero).length + (hero < 0 ? 1 : 0)}" id="total">${balHtml}</p>
          ${safe ? safeHtml(safe, t) : ''}
          <div class="trend-row"${safe ? ' hidden' : ''}>
            <span class="trend-ico" aria-hidden="true">${line('out', 11)}</span>
            <span>${m.income || m.spent ? `In +${digits(m.income)} · Out −${digits(m.spent)}` : `${plural(accounts.length, 'wallet')} ready`}</span>
          </div>
          ${safe ? '' : `<button type="button" class="plan-ask" data-act="plan"><span><b>What is safe to spend today?</b><small>Say what you keep aside and when you get paid.</small></span>${line('right', 18)}</button>`}
          <div class="bars" aria-label="Last 6 months activity">
            ${barMonths.map(b => {
              const h = b.v ? Math.max(22, Math.round((b.v / maxBar) * 58)) : 16;
              return `<div class="bcol${b.cur ? ' cur' : ''}"><div class="bcol-bar" style="height:${h}px">${b.cur ? `<span class="bcol-tag">${shortK(b.v)}</span>` : ''}</div><span class="bcol-lbl">${b.label}</span></div>`;
            }).join('')}
          </div>
        </div>
      </div>
      ${smsCard()}
      ${cashHtml(now)}
      ${noticesHtml()}
      <div class="qacts">
        <button type="button" class="qtile" data-act="new-tx" data-kind="in"><span class="qtile-plus">${line('plus', 18)}</span><span>Money in</span></button>
        <button type="button" class="qtile" data-act="new-tx" data-kind="move"><span class="qtile-ico">${line('move', 20)}</span><span>Transfer</span></button>
        <button type="button" class="qtile" data-act="new-tx" data-kind="out"><span class="qtile-ico">${line('out', 20)}</span><span>Money out</span></button>
      </div>
      <section class="sec">
        <div class="sec-head"><h3>Goals</h3><button type="button" class="text-btn" data-act="goal">Add a goal</button></div>
        ${goalsHtml(now)}
      </section>
      <section class="sec">
        <div class="sec-head"><h3>Recent Transactions</h3>${recent.length ? '<button type="button" class="text-btn" data-act="go" data-view="ledger">View All</button>' : ''}</div>
        ${recent.length ? `<div class="card open-list">${recent.map(x => txRow(x, true)).join('')}</div>` : '<p class="card pad">Nothing here yet. The first alert or entry shows up here.</p>'}
      </section>
      <section class="sec">
        <div class="sec-head"><h3>Wallets</h3><button type="button" class="text-btn" data-act="new-acc">Add wallet</button></div>
        <div class="card">${accounts.map(accTile).join('') || `<p class="pad help">${state.accounts.length ? 'Every wallet is hidden. Show them again in Settings.' : 'No wallets. Add one to log money again.'}</p>`}</div>
      </section>
      ${state.txs.length && native() && !autoBackup().on ? `<section class="sec"><div class="ask stack"><h3>These records live on this phone only</h3><p>Lose the phone and they go with it. Pick a file on Google Drive or this phone, and the app keeps it up to date.</p><button type="button" class="btn wide" data-act="auto-on">Choose a backup file</button></div></section>` : ''}`;
    ringWas = m.used;
    rollTotal(hero);
  }

  // ---- Transactions ----
  function renderLedger() {
    const focused = document.activeElement && document.activeElement.id === 'q';
    $('ledger').innerHTML = `
      <div class="page-head"><h2 class="title">Transactions</h2>${monthBar()}
        <div id="ledgerSum"></div>
        <div class="filters">
          <label><span class="sr">Account</span><select class="in" id="accFilter"><option value="">All accounts</option>${state.accounts.map(a => `<option value="${esc(a.id)}" ${a.id === ledger.acc ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>
          <label><span class="sr">Search this month</span><input class="in" id="q" type="search" placeholder="Search" value="${esc(ledger.q)}" autocomplete="off"></label>
        </div>
        <fieldset class="seg"><legend class="sr">Show as</legend>
          <label><input type="radio" name="mode" value="list" ${ledger.mode === 'list' ? 'checked' : ''}><span>By date</span></label>
          <label><input type="radio" name="mode" value="name" ${ledger.mode === 'name' ? 'checked' : ''}><span>By name</span></label>
          <label><input type="radio" name="mode" value="cal" ${ledger.mode === 'cal' ? 'checked' : ''}><span>Calendar</span></label></fieldset>
      </div>
      <section class="sec tight" id="ledgerBody"></section>`;
    renderLedgerBody();
    if (focused) { const q = $('q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }

  function renderLedgerBody() {
    const q = ledger.q.trim().toLowerCase();
    const list = B.inRange(state, month, addMonths(month, 1), ledger.acc || null)
      .filter(t => !q || [t.title, t.cat, Cats.groupOf(t.cat), t.ref, accName(t.acc), t.amount.toFixed(2)].join(' ').toLowerCase().includes(q))
      .sort(B.order).reverse();
    const days = {};
    list.forEach(t => (days[dayKey(t.when)] = days[dayKey(t.when)] || []).push(t));
    const all = B.flows(list);
    $('ledgerSum').innerHTML = list.length ? `<p class="lab">Went out${q || ledger.acc ? ', in this search' : ''}</p><p class="figure">${cash(all.spent)}</p><p class="because">${all.income ? `${cash(all.income)} came in.` : 'Nothing came in.'} ${plural(list.length, 'transaction')}.</p>` : '';

    const block = k => {
      const f = B.flows(days[k]);
      const parts = [f.income ? `in ${digits(f.income)}` : '', f.spent ? `out ${digits(f.spent)}` : ''].filter(Boolean).join(', ');
      return `<h3 class="day-head"><span>${dayName(days[k][0].when)}</span><span>${parts}</span></h3><div class="card">${days[k].map(t => txRow(t, false)).join('')}</div>`;
    };
    const empty = () => {
      if (!state.txs.length) return `<div class="card pad stack gap"><p>Nothing here yet. Every alert and entry will be listed by day.</p><button type="button" class="btn" data-act="new-tx">Add the first one</button></div>`;
      if (q || ledger.acc) return `<div class="card pad stack gap"><p>No match in ${monthName(month)}. It may be in another month.</p><button type="button" class="btn" data-act="clear-filter">Clear search and account</button></div>`;
      return `<p class="card pad gap">Nothing was logged in ${monthName(month)}.</p>`;
    };

    if (ledger.mode === 'list') {
      $('ledgerBody').innerHTML = list.length ? Object.keys(days).map(block).join('') : empty();
      return;
    }
    if (ledger.mode === 'name') {
      const groups = B.byName(list, whoSort);
      const moves = list.length - groups.reduce((n, g) => n + g.txs.length, 0);
      const left = moves ? `<p class="help gap">${plural(moves, 'move')} between your own wallets ${moves === 1 ? 'is' : 'are'} not listed here.</p>` : '';
      $('ledgerBody').innerHTML = !list.length ? empty() : groups.length ? `<div class="chip-cats" role="group" aria-label="Sort by">${[['spend', 'Highest spend'], ['often', 'Most often'], ['az', 'A to Z']].map(([v, n]) => `<button type="button" class="chip-cat" data-act="who-sort" data-sort="${v}" aria-pressed="${v === whoSort}">${n}</button>`).join('')}</div>
        <div class="card gap">${groups.map(whoRow).join('')}</div>${left}` : left;
      return;
    }
    const first = new Date(month);
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    let cells = WEEK.map(w => `<span class="wd">${w}</span>`).join('') + '<span></span>'.repeat(first.getDay());
    for (let d = 1; d <= count; d++) {
      const ms = new Date(first.getFullYear(), first.getMonth(), d).getTime();
      const k = dayKey(ms);
      const spent = days[k] ? B.flows(days[k]).spent : 0;
      cells += `<button type="button" class="${days[k] ? 'has' : ''} ${k === dayKey(Date.now()) ? 'today' : ''}" data-act="day" data-day="${k}" aria-pressed="${ledger.day === k}" aria-label="${d} ${MONTHS[first.getMonth()]}${spent ? ', spent ' + money(spent) : ''}">${d}${spent ? `<small>${hideMoney ? '•••' : spent >= 10000 ? Math.round(spent / 1000) + 'k' : Math.round(spent)}</small>` : ''}</button>`;
    }
    const chosen = ledger.day && days[ledger.day] ? block(ledger.day) : `<p class="help gap">${ledger.day && dayKey(month).slice(0, 7) === ledger.day.slice(0, 7) ? 'Nothing on that day.' : 'The small number is what went out. Tap a day to open it.'}</p>`;
    $('ledgerBody').innerHTML = `<div class="cal">${cells}</div>${chosen}`;
  }

  // ---- Everything from one name ----
  // While this is set, closing a transaction opened from the list goes back to the list. Empty text means the ones with no name.
  let inWho = null, whoSort = 'spend';
  const whoName = g => g.name || 'Unknown recipient';
  function whoRow(g) {
    const sums = g.spent && g.income ? `−${digits(g.spent)}<small class="money-in">+${digits(g.income)}</small>` : g.income ? `+${digits(g.income)}` : g.spent ? `−${digits(g.spent)}` : `${digits(0)}<small>not counted</small>`;
    return `<button type="button" class="row named" data-act="who" data-name="${esc(g.key)}">${disc(g.cat, 20)}
      <span class="row-main"><span class="row-name">${esc(whoName(g))}</span><span class="row-sub">${g.count ? plural(g.count, 'transaction') : 'Reported twice'}, ${esc(g.cat)}</span></span>
      <span class="row-num ${g.income && !g.spent ? 'money-in' : ''}">${sums}</span>${line('right', 16)}</button>`;
  }
  function whoSheet(name) {
    inWho = name;
    openSheet('', '<div id="whoList"></div>');
    fillWho();
  }
  function fillWho() {
    const g = B.byName(B.inRange(state, month, addMonths(month, 1), ledger.acc || null)).find(x => x.key === inWho);
    if (!g) { $('whoList').innerHTML = `<p class="card pad">Nothing is left under this name in ${monthName(month)}.</p>`; return; }
    $('sheetTitle').textContent = whoName(g);
    const days = {};
    g.txs.forEach(t => (days[dayKey(t.when)] = days[dayKey(t.when)] || []).push(t));
    // Changing them all reaches every month and wallet, so the button carries that count.
    const all = [['out', B.named(state, inWho, 'out').length], ['in', B.named(state, inWho, 'in').length]].filter(([, n]) => n);
    const total = all.reduce((n, [, x]) => n + x, 0), many = all.filter(([, n]) => n > 1);
    const change = !inWho ? '<p class="help">These alerts carry no name, so they may have nothing to do with each other. Change them one at a time.</p>'
      : `<div class="stack tight">${many.map(([dir, n]) => `<button type="button" class="btn wide" data-act="recat" data-dir="${dir}">Recategorize all ${n}${all.length > 1 ? (dir === 'out' ? ' going out' : ' coming in') : ''}</button>`).join('')}${many.length && total > g.txs.length ? `<p class="help">That includes ${total - g.txs.length} outside this list.</p>` : ''}</div>`;
    $('whoList').innerHTML = `<div class="stack"><div>
      <p class="lab">${g.spent || !g.income ? 'Went out' : 'Came in'}, ${monthName(month)}</p><p class="figure ${g.spent || !g.income ? '' : 'money-in'}">${cash(g.spent || g.income)}</p>
      <p class="because">${g.spent && g.income ? `${cash(g.income)} came in. ` : ''}${plural(g.count, 'transaction')}. Tap one to edit or delete it.</p></div>${change}</div>
      ${Object.keys(days).map(k => `<h3 class="day-head"><span>${dayName(days[k][0].when)}</span></h3><div class="card">${days[k].map(t => txRow(t, false)).join('')}</div>`).join('')}`;
  }
  function recategorize({ name, dir }, cat) {
    const back = B.recategorize(state, name, dir, cat);
    save();
    render();
    toast(`${plural(back.was.length, 'transaction')} moved to ${cat}`, 'Undo', () => { B.undoRecategorize(state, back); save(); render(); });
  }

  // ---- Stats ----
  let stat;  // {kind, from, to}. kind is week, month, year or custom, and to is the midnight after the last day.
  // A group opens to show its categories, unless the group is all there is to show.
  const INS_PAL = [
    { seg: '#10B981', tileBg: 'rgba(16,185,129,0.20)', tileFg: '#34D399', orbFg: '#059669' },
    { seg: '#6EE7B7', tileBg: 'rgba(56,189,248,0.20)', tileFg: '#38BDF8', orbFg: '#0284C7' },
    { seg: '#A7F3D0', tileBg: 'rgba(167,243,208,0.16)', tileFg: '#D1FAE5', orbFg: '#065F46' },
    { seg: '#34D399', tileBg: 'rgba(245,158,11,0.20)', tileFg: '#FBBF24', orbFg: '#B45309' },
    { seg: '#059669', tileBg: 'rgba(244,63,94,0.20)', tileFg: '#FB7185', orbFg: '#E11D48' },
    { seg: '#047857', tileBg: 'rgba(99,102,241,0.22)', tileFg: '#818CF8', orbFg: '#4F46E5' }
  ];

  function groupRow(g, totalSpent, idx) {
    const p = INS_PAL[idx % INS_PAL.length];
    const pct = totalSpent ? `${Math.round((g.sum / totalSpent) * 1000) / 10}%` : '';
    return `<button type="button" class="cat ins-cat" data-act="group" data-group="${esc(g.name)}"><span class="cat-tile" style="background:${p.tileBg};color:${p.tileFg}">${line(catIcon(g.name), 18)}</span><span class="cat-nm">${esc(g.name)}</span><span class="cat-pc">${pct}</span><b class="cat-am">${digits(g.sum)}</b>${line('right', 15)}</button>`;
  }

  // ---- The transactions inside one category of Stats ----
  // While this is set, closing a transaction opened from the list goes back to the list.
  let inGroup = null;
  function groupSheet(name, cat) {
    inGroup = { name, cat: cat || '' };
    openSheet(name, '<div id="groupList"></div>');
    fillGroup();
  }
  // A fee belongs to Fees, and the payment it came with belongs to its own category.
  const partIn = (t, name, cat) => {
    if (t.dup) return 0;
    const fits = c => Cats.groupOf(c) === name && (!cat || c === cat);
    return (t.fee && fits(B.FEES) ? t.fee : 0) + (t.dir === 'out' && t.cat !== B.OWN && fits(t.cat) ? t.amount : 0);
  };
  function fillGroup() {
    const { name } = inGroup;
    const here = B.inRange(state, stat.from, stat.to);
    const g = B.flows(here).groups.find(x => x.name === name);
    if (g && inGroup.cat && !g.cats.some(([c]) => c === inGroup.cat)) inGroup.cat = '';
    const cat = inGroup.cat;
    const list = here.filter(t => partIn(t, name, cat) > 0).sort(B.order).reverse();
    const sum = Math.round(list.reduce((n, t) => n + partIn(t, name, cat), 0) * 100) / 100;
    const days = {};
    list.forEach(t => (days[dayKey(t.when)] = days[dayKey(t.when)] || []).push(t));
    const chip = (c, label, v) => `<button type="button" class="chip-cat" data-act="group-cat" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(label)}<b>${digits(v)}</b></button>`;
    $('groupList').innerHTML = !list.length ? `<p class="card pad">Nothing is left in ${esc(name)} for ${esc(periodName(stat))}.</p>` : `
      <p class="lab">${esc(cat && cat !== name ? cat : 'Went out')}, ${esc(periodName(stat))}</p><p class="figure">${cash(sum)}</p>
      <p class="because">${plural(list.length, 'transaction')}. Tap one to edit or delete it.</p>
      ${g.cats.length > 1 ? `<div class="chip-cats" role="group" aria-label="Categories in ${esc(name)}">${chip('', 'All', g.sum)}${g.cats.map(([c, v]) => chip(c, c === name ? 'Not sorted further' : c, v)).join('')}</div>` : ''}
      ${Object.keys(days).map(k => `<h3 class="day-head"><span>${dayName(days[k][0].when)}</span></h3><div class="card">${days[k].map(t => txRow(t, false)).join('')}</div>`).join('')}`;
  }

  const FIRST = { week: ms => shiftDays(ms, -new Date(ms).getDay()), month: startOfMonth, year: ms => new Date(new Date(ms).getFullYear(), 0, 1).getTime() };
  const STEP = { week: (ms, n) => shiftDays(ms, 7 * n), month: addMonths, year: (ms, n) => new Date(new Date(ms).getFullYear() + n, 0, 1).getTime() };
  const period = (kind, ms) => { const from = FIRST[kind](ms); return { kind, from, to: STEP[kind](from, 1) }; };
  const periodName = s => (s.kind === 'month' ? monthName(s.from) : s.kind === 'year' ? String(new Date(s.from).getFullYear()) : spanName(s));
  const spentOn = t => (t.dup ? 0 : t.fee + (t.dir === 'out' && t.cat !== B.OWN ? t.amount : 0));
  const capital = t => t[0].toUpperCase() + t.slice(1);
  const percent = n => (n > 0 && n < 1 ? 'under 1%' : `${Math.round(n)}%`);

  function periodBar() {
    const s = stat;
    const seg = `<div class="seg period" role="radiogroup" aria-label="Period">${[['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['custom', 'Custom']].map(([v, t]) => `<label><input type="radio" name="period" value="${v}" ${s.kind === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
    if (s.kind === 'custom') return `${seg}<div class="month one"><button type="button" class="dates" data-act="dates">${line('cal', 20)}<strong>${periodName(s)}</strong></button></div>`;
    return `${seg}<div class="month">
      <button type="button" data-act="period-step" data-step="-1" aria-label="Previous ${s.kind}">${line('left', 20)}</button>
      <strong aria-live="polite">${periodName(s)}</strong>
      <button type="button" data-act="period-step" data-step="1" aria-label="Next ${s.kind}" ${s.to > Date.now() ? 'disabled' : ''}>${line('right', 20)}</button></div>`;
  }

  // The five biggest groups get a colour and the rest share grey. A group asks for the same colour every time.
  function colours(groups) {
    const taken = new Set(), of = {};
    groups.slice(0, 5).forEach(g => {
      let i = Math.max(0, Cats.GROUPS.indexOf(g.name)) % 5;
      while (taken.has(i)) i = (i + 1) % 5;
      taken.add(i);
      of[g.name] = `var(--c${i + 1})`;
    });
    return of;
  }

  function ringChart(f, deltaTxt, deltaSub) {
    const top = f.groups.slice(0, 5).map((g, i) => ({ name: g.name, sum: g.sum, pal: INS_PAL[i] }));
    const rest = f.groups.slice(5);
    if (rest.length) top.push({ name: 'Rest', sum: rest.reduce((n, g) => n + g.sum, 0), pal: INS_PAL[5] });
    let at = 0;
    top.forEach(s => { s.from = at; s.share = (s.sum / f.spent) * 100; at += s.share; });
    slices = { list: top, at: -1, total: f.spent, delta: deltaTxt, deltaSub: deltaSub || '' };
    const cx = 170, cy = 138, R = 74, C = 2 * Math.PI * R;
    let accPx = 0;
    const segs = top.map(s => {
      const len = (s.share / 100) * C;
      const out = `<circle cx="100" cy="100" r="${R}" stroke="${s.pal.seg}" stroke-dasharray="${(len + 0.6).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-accPx).toFixed(2)}"/>`;
      accPx += len;
      return out;
    }).join('');

    // Build collision-free orb + outer label positions for real-world skewed data
    let acc = 0;
    const rawPts = top.map((s, idx) => {
      const mid = acc + s.share / 2;
      acc += s.share;
      const rad = (mid / 100) * Math.PI * 2 - Math.PI / 2;
      return { s, idx, rad, share: s.share };
    });
    // Hide tiny <5% orbs when there are already 4+ slices so they never pile up
    const shownPts = top.length <= 4 ? rawPts : rawPts.filter((p, i) => i < 2 || p.share >= 5);
    // Ensure minimum 32 deg (0.56 rad) angular separation between adjacent orbs
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i < shownPts.length; i++) {
        const diff = shownPts[i].rad - shownPts[i - 1].rad;
        if (diff < 0.56) {
          const nudge = (0.56 - diff) / 2;
          shownPts[i - 1].rad -= nudge;
          shownPts[i].rad += nudge;
        }
      }
    }
    const placed = shownPts.map(p => {
      const ox = cx + R * Math.cos(p.rad);
      const oy = cy + R * Math.sin(p.rad);
      const right = Math.cos(p.rad) >= -0.05;
      const lx = right ? Math.max(ox + 22, cx + R + 16) : Math.min(ox - 22, cx - R - 16);
      const ly = Math.max(22, Math.min(254, oy));
      return { ...p, ox, oy, right, lx, ly };
    });
    // Relax label Y per side so no two labels ever collide vertically
    [true, false].forEach(side => {
      const col = placed.filter(p => p.right === side).sort((a, b) => a.ly - b.ly);
      for (let i = 1; i < col.length; i++) {
        if (col[i].ly - col[i - 1].ly < 34) col[i].ly = col[i - 1].ly + 34;
      }
      for (let i = col.length - 1; i >= 0; i--) {
        if (col[i].ly > 256) col[i].ly = 256;
        if (i > 0 && col[i].ly - col[i - 1].ly < 34) col[i - 1].ly = Math.max(20, col[i].ly - 34);
      }
    });
    const orbs = placed.map(p => {
      const short = p.s.name.split(/[\s&/]+/)[0];
      return `<button type="button" class="orb-btn" data-act="pick-orb" data-idx="${p.idx}" style="left:${p.ox.toFixed(1)}px;top:${p.oy.toFixed(1)}px;color:${p.s.pal.orbFg}" aria-label="${esc(p.s.name)} ${Math.round(p.share)} percent">${line(catIcon(p.s.name), 15)}</button>
        <span class="orb-lbl${p.right ? '' : ' l'}" style="left:${p.lx.toFixed(1)}px;top:${p.ly.toFixed(1)}px"><em>${esc(short)}</em><b>${Math.round(p.share * 10) / 10}%</b></span>`;
    }).join('');
    return `<div class="ins-donut-wrap">
      <div class="ins-ring" id="ringChart" role="slider" tabindex="0" aria-label="Where the money went" aria-valuemin="1" aria-valuemax="${top.length}">
        <svg viewBox="0 0 200 200" aria-hidden="true">${segs}</svg>
        <div class="donut-hole" id="ringMid"></div>
      </div>${orbs}</div>`;
  }
  function pickSlice(i) {
    const n = slices.list.length;
    if (i < 0) {
      slices.at = -1;
      $('ringMid').innerHTML = `<span class="dh-ico">${line('wallet', 16)}</span><span class="dh-lab">Total Spent</span><b class="dh-amt${slices.total >= 1e5 ? ' long' : ''}">${cash(slices.total)}</b>${slices.delta ? `<span class="dh-delta">${slices.delta}</span>` : ''}${slices.deltaSub ? `<span class="dh-sub">${esc(slices.deltaSub)}</span>` : ''}`;
      $('ringChart').querySelectorAll('circle').forEach(c => { c.classList.remove('on'); c.classList.remove('dim'); });
      document.querySelectorAll('.orb-btn').forEach(b => b.classList.remove('on'));
      return;
    }
    slices.at = (i + n) % n;
    const s = slices.list[slices.at];
    $('ringMid').innerHTML = `<span class="dh-lab">${esc(s.name.split(/[\s&/]+/)[0])}</span><b class="dh-amt${s.sum >= 1e5 ? ' long' : ''}">${cash(s.sum)}</b><span class="dh-delta">${Math.round(s.share * 10) / 10}%</span><span class="dh-sub">of this period</span>`;
    $('ringChart').setAttribute('aria-valuenow', slices.at + 1);
    $('ringChart').setAttribute('aria-valuetext', `${s.name}, ${money(s.sum)}, ${percent(s.share)}`);
    $('ringChart').querySelectorAll('circle').forEach((c, x) => { c.classList.toggle('on', x === slices.at); c.classList.toggle('dim', x !== slices.at); });
    document.querySelectorAll('.orb-btn').forEach(b => b.classList.toggle('on', +b.dataset.idx === slices.at));
  }

  // Spending added up day after day. The period before it is drawn behind, so you can see if you are ahead of it.
  function adding(from, to, until) {
    const by = {}, out = [];
    B.inRange(state, from, to).forEach(t => { by[dayKey(t.when)] = (by[dayKey(t.when)] || 0) + spentOn(t); });
    let sum = 0;
    for (let at = from; at < to && at <= until; at = nextDay(at)) out.push({ at, v: sum += by[dayKey(at)] || 0 });
    return out;
  }
  function runChart(now, before, names) {
    run = { now, before, names, n: Math.max(Math.round((stat.to - stat.from) / DAY), before.length), at: now.length - 1 };
    run.max = Math.max(now[now.length - 1].v, before.length ? before[before.length - 1].v : 0);
    const path = l => l.map((p, i) => `${i ? 'L' : 'M'}${((i / (run.n - 1)) * 300).toFixed(1)} ${(118 - (p.v / run.max) * 114).toFixed(1)}`).join('');
    return `<section class="sec"><div class="sec-head"><h3>Running total</h3></div><div class="card pad">
      <div class="split day-pick"><span id="runName"></span><b id="runValue"></b></div>
      <div class="run" id="run" role="slider" tabindex="0" aria-label="Running total" aria-valuemin="1" aria-valuemax="${now.length}">
        <svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">${before.length ? `<path class="was" d="${path(before)}"/>` : ''}<path class="is" d="${path(now)}"/></svg><i id="runMark"></i><u id="runDot"></u></div>
      <div class="days-axis" aria-hidden="true"><span>${shortDay(stat.from)}</span><span>${shortDay(shiftDays(stat.to, -1))}</span></div>
      ${before.length ? `<div class="keys"><span><i class="is"></i>${names[0]}</span><span><i class="was"></i>${names[1]}</span></div>` : ''}</div></section>`;
  }
  function pickRun(i) {
    run.at = Math.max(0, Math.min(run.now.length - 1, i));
    const p = run.now[run.at], b = run.before[Math.min(run.at, run.before.length - 1)];
    $('runName').innerHTML = `By ${shortDay(p.at)}${b ? `<small>${run.names[1]} by then: ${cash(b.v)}</small>` : ''}`;
    $('runValue').innerHTML = cash(p.v);
    const x = `${(run.at / (run.n - 1)) * 100}%`;
    $('runMark').style.left = x;
    $('runDot').style.left = x;
    $('runDot').style.top = `${((118 - (p.v / run.max) * 114) / 120) * 100}%`;
    $('run').setAttribute('aria-valuenow', run.at + 1);
    $('run').setAttribute('aria-valuetext', `By ${shortDay(p.at)}, ${money(p.v)}${b ? `. ${run.names[1]} by then, ${money(b.v)}` : ''}`);
  }

  function inOut(f) {
    const most = Math.max(f.income, f.spent), left = Math.round((f.income - f.spent) * 100) / 100;
    const bar = (name, v) => `<div class="flow"><span>${name}</span><b>${cash(v)}</b><div class="bar" aria-hidden="true">${v ? `<i style="width:${Math.max(2, (v / most) * 100)}%"></i>` : ''}</div></div>`;
    return `<section class="sec"><div class="sec-head"><h3>In and out</h3></div><div class="card pad">${bar('Came in', f.income)}${bar('Went out', f.spent)}
      <p class="split flow-sum"><span>${left < 0 ? 'More went out than came in' : 'Left over'}</span><b>${cash(Math.abs(left))}</b></p></div></section>`;
  }

  function renderStats() {
    const now = Date.now();
    const { kind, from: start, to: end } = stat;
    const days = Math.round((end - start) / DAY);
    const list = B.inRange(state, start, end);
    const f = B.flows(list);
    // Up to two months shows a bar a day. Longer shows a bar a month.
    const byMonth = days > 62;
    const bars = [];
    for (let at = start; at < end; at = byMonth ? addMonths(at, 1) : nextDay(at)) bars.push({ at, v: 0, name: byMonth ? monthName(at) : dayName(at) });
    const slot = {};
    bars.forEach(b => { slot[byMonth ? dayKey(b.at).slice(0, 7) : dayKey(b.at)] = b; });
    list.forEach(t => { slot[byMonth ? dayKey(t.when).slice(0, 7) : dayKey(t.when)].v += spentOn(t); });
    const max = Math.max(...bars.map(b => b.v));
    const count = bars.length;
    const every = kind === 'week' || (byMonth && count <= 12);
    const axis = i => (kind === 'week' ? WEEK[i] : kind === 'month' ? i + 1 : byMonth ? MONTHS[new Date(bars[i].at).getMonth()].slice(0, every ? 1 : 3) : shortDay(bars[i].at));
    const ticks = every ? bars.map((b, i) => i) : [...new Set([0, Math.round(count / 2) - 1, count - 1])].filter(i => i >= 0);
    dayBars = { bars, at: bars.findIndex(b => b.v === max) };
    const people = {};
    list.forEach(t => { if (t.dir === 'out' && t.cat !== B.OWN && !t.dup) { const p = people[t.title.toLowerCase()] = people[t.title.toLowerCase()] || { name: t.title, sum: 0, n: 0 }; p.sum += t.amount; p.n++; } });
    const topPeople = Object.values(people).sort((a, b) => b.sum - a.sum).slice(0, 5);

    // A period that is still running is compared with the same stretch of the one before, so half a month never looks cheap.
    const isNow = kind !== 'custom' && end > now;
    const prior = kind === 'custom' ? shiftDays(start, -days) : STEP[kind](start, -1);
    const priorEnd = isNow ? Math.min(start, prior + (now - start)) : start;
    const before = B.flows(B.inRange(state, prior, priorEnd)).spent;
    const gap = Math.round((f.spent - before) * 100) / 100;
    const name = { week: isNow ? 'last week' : 'the week before', month: MONTHS[new Date(prior).getMonth()], year: String(new Date(prior).getFullYear()), custom: days === 1 ? 'the day before' : `the ${days} days before` }[kind];
    // No comparison when the records do not reach back to the start of it.
    const since = Math.min(state.sync.since === null ? Infinity : state.sync.since, ...state.txs.map(t => t.when));
    const versus = !before || since > prior ? '' : !gap ? ` The same as ${name}${isNow ? ' by this point' : ''}.` : ` ${cash(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than ${name}${isNow ? ' by this point' : ''}.`;
    const was = since > prior ? [] : adding(prior, start, start);
    const colour = colours(f.groups);
    const title = periodName(stat);
    const named = kind === 'month' || kind === 'year';
    const none = `Nothing went out ${named ? `in ${title}` : days === 1 ? `on ${title}` : `from ${title}`}, as far as this app knows.`;

    const pctDelta = before && since <= prior ? `${gap > 0 ? '↑' : '↓'} ${Math.abs(Math.round((gap / before) * 1000) / 10)}%` : '';
    const deltaSub = before && since <= prior ? `vs ${name}` : '';
    $('stats').className = 'insights-view';
    $('stats').innerHTML = `
      <div class="ins-head">
        <span class="ins-back" aria-hidden="true"><img src="img/adinkra/sankofa.svg" alt=""></span>
        <h2 class="ins-title">Insights</h2>
        <button type="button" class="icon-pill" data-act="dates" aria-label="Pick custom dates">${line('cal', 17)}</button>
      </div>
      <div class="ins-bar">${periodBar()}</div>
      ${!f.spent ? `<section class="sec"><p class="card pad">${none}</p></section>${f.income ? inOut(f) : ''}` : `
      <section class="ins-hero">${ringChart(f, pctDelta, deltaSub)}</section>
      <section class="sec tight">
        <div class="card ins-list">${f.groups.map((g, idx) => groupRow(g, f.spent, idx)).join('')}</div>
        <p class="help gap">Tap a category to see its transactions, and to edit or delete them.</p>
      </section>
      <section class="sec">
        <div class="sec-head"><h3>${byMonth ? 'Month by month' : 'Day by day'}</h3></div>
        <div class="card pad"><div class="split day-pick"><span id="dayName"></span><b id="dayValue"></b></div>
        <div class="days" id="days" role="slider" tabindex="0" aria-label="${byMonth ? 'Month' : 'Day'}" aria-valuemin="1" aria-valuemax="${count}">${bars.map(({ v }) => `<i><b style="height:${v ? Math.max(3, (v / max) * 100) : 0}%"></b></i>`).join('')}</div>
        <div class="days-axis${every ? ' every' : ''}" aria-hidden="true">${ticks.map(i => `<span>${axis(i)}</span>`).join('')}</div></div>
      </section>
      ${days > 1 ? runChart(adding(start, end, now), was.length && was[was.length - 1].v ? was : [], [title, capital(name)]) : ''}
      ${inOut(f)}
      <section class="sec">
        <div class="sec-head"><h3>Who got the most</h3></div>
        <div class="card">${topPeople.map(p => `<div class="row"><span class="row-main"><span class="row-name">${esc(p.name)}</span><span class="row-sub">${plural(p.n, 'payment')}</span></span><span class="row-num">${digits(p.sum)}</span></div>`).join('') || '<p class="pad help">Only fees here.</p>'}</div>
      </section>`}${list.length ? `<section class="sec"><button type="button" class="btn wide" data-act="csv-shown">Export ${named ? title : 'these dates'} (CSV)</button></section>` : ''}`;
    if (f.spent) { pickSlice(-1); pickDay(dayBars.at); if (days > 1) pickRun(run.at); }
  }

  // ---- Your own dates ----
  function periodChanged(kind) {
    if (kind !== 'custom') {
      // Going from a month to its week lands on today when today is inside it, otherwise on its first day.
      const now = Date.now();
      stat = period(kind, stat.from <= now && now < stat.to ? now : stat.from);
    }
    render();
    $('stats').querySelector('[name="period"]:checked').focus({ preventScroll: true });
    if (kind === 'custom') datesSheet();
  }
  function stepPeriod(n) {
    stat = period(stat.kind, STEP[stat.kind](stat.from, n));
    render();
    const b = $('stats').querySelector(`[data-step="${n}"]`);
    (b.disabled ? $('stats').querySelector('[data-step="-1"]') : b).focus();
  }
  function showSpan(from, to) { stat = { kind: 'custom', from, to }; closeSheet(); render(); window.scrollTo(0, 0); }
  function datesSheet() {
    openSheet('Choose dates', `<form id="datesForm" class="stack" novalidate>
      <div class="picks quick">${[[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days'], [365, 'Last 365 days']].map(([n, t]) => `<button type="button" class="btn" data-act="dates-last" data-n="${n}">${t}</button>`).join('')}</div>
      <div class="two"><label class="field"><span>From</span><input class="in" id="dFrom" type="date" value="${dayKey(stat.from)}"></label><label class="field"><span>To</span><input class="in" id="dTo" type="date" value="${dayKey(shiftDays(Math.min(stat.to, nextDay(Date.now())), -1))}"></label></div>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Show these dates</button></form>`);
  }
  function saveDates() {
    const day = id => { const v = $(id).value; return v ? new Date(`${v}T00:00`).getTime() : NaN; };
    const from = day('dFrom'), last = day('dTo');
    if (isNaN(from)) { formError('Choose the first day.'); $('dFrom').focus(); return; }
    if (isNaN(last)) { formError('Choose the last day.'); $('dTo').focus(); return; }
    if (last < from) { formError('The last day is before the first day. Swap them.'); $('dTo').focus(); return; }
    if (new Date(last).getFullYear() - new Date(from).getFullYear() > 10) { formError('That is more than ten years. Check the years.'); $('dFrom').focus(); return; }
    showSpan(from, nextDay(last));
  }

  // ---- Daily reminder ----
  const reminder = () => native() && native().reminder ? JSON.parse(native().reminder()) : null;
  const remindTime = () => { const [h, m] = ($('remindAt').value || '20:00').split(':'); return [+h, +m]; };
  function reminderHtml() {
    const r = reminder();
    if (!r) return '';
    const time = `<label class="field"><span>Time</span><input class="in" id="remindAt" type="time" value="${two(r.hour)}:${two(r.min)}"></label>`;
    return `<section class="sec"><div class="sec-head"><h3>Daily reminder</h3></div><div class="card pad stack">${
      r.blocked ? `<p>Your phone is blocking notifications from Sika Kasa, so the reminder cannot show.</p><p class="help">Open the settings, allow notifications, then come back here.</p><button type="button" class="btn main wide" data-act="remind-allow">Open notification settings</button>${r.on ? '<button type="button" class="btn wide" data-act="remind-off">Turn the reminder off</button>' : ''}<input type="hidden" id="remindAt" value="${two(r.hour)}:${two(r.min)}">`
        : r.on ? `<p>You get one every day at ${two(r.hour)}:${two(r.min)}. It can come a few minutes late, because the phone saves battery.</p>${time}<button type="button" class="btn wide" data-act="remind-off">Turn off</button>`
          : `<p>One notification a day, so cash spending gets logged too. It never shows an amount.</p>${time}<button type="button" class="btn main wide" data-act="remind-on">Turn on</button>`}</div></section>`;
  }
  function reminderAnswered() {
    if (view === 'settings') render();
    const r = reminder();
    toast(r.on && !r.blocked ? `Reminder set for ${two(r.hour)}:${two(r.min)} every day` : 'The reminder is off, because notifications are not allowed');
  }
  function reminderTapped() { if (native() && native().takeOpenAdd && native().takeOpenAdd()) { go('home'); fromUnread = null; txSheet(null); } }

  // ---- Settings ----
  function renderSettings() {
    const st = smsStatus();
    const auto = autoBackup();
    const hidden = state.accounts.filter(a => a.hidden);
    const senders = Object.entries(state.newSenders);
    const chans = B.channels(state);
    const reading = st === 'granted' && state.sync.since !== null;

    $('settings').innerHTML = `
      <div class="page-head"><h2 class="title">Settings</h2></div>
      ${smsCard()}${sync.error || storageFull ? noticesHtml() : ''}
      <section class="sec"><div class="sec-head"><h3>Messages</h3></div><div class="card pad stack">
        ${reading ? `<p>New MoMo and bank alerts are added each time you open the app, and right away while it is open.</p>
          <p class="help">${sync.busy ? `Reading messages, ${sync.read} so far` : `Last checked ${state.sync.ranAt ? moment(state.sync.ranAt) : 'never'}`}. Texts from ordinary phone numbers are never read, because fake MoMo alerts come from those.</p>
          <button type="button" class="btn wide" data-act="check" ${sync.busy ? 'disabled' : ''}>Check messages now</button>
          <details><summary>Read older messages</summary><div class="stack"><label class="field"><span>Start from</span><select class="in" id="range">${RANGES}</select></label><button type="button" class="btn" data-act="reread" ${sync.busy ? 'disabled' : ''}>Read from then</button><p class="help">Anything already logged is not added twice.</p></div></details>`
          : st === 'none' ? '<p class="help">Messages are read in the Android app only. Here you can paste them.</p>' : '<p class="help">Off. Use the button above to turn it on, or paste alerts here.</p>'}
        <button type="button" class="btn wide" data-act="paste-sheet">Paste an alert</button>
      </div></section>
      ${chans.length ? `<section class="sec"><div class="sec-head"><h3>Where messages go</h3></div><div class="card">${chans.map(channelRow).join('')}</div><p class="help gap">Tap a sender to send its messages to another wallet, or to stop reading them.</p></section>` : ''}
      ${senders.length ? `<section class="sec"><div class="sec-head"><h3>Is this an account of yours?</h3></div><div class="card">${senders.map(([name, x]) => `<div class="row wrap"><span class="row-main"><span class="row-name">${esc(name)}</span><span class="row-sub">${x.count === 1 ? '1 message looks like a transaction' : `${x.count} messages look like transactions`}</span></span><span class="btn-row"><button type="button" class="btn" data-act="sender-yes" data-sender="${esc(name)}">Add it</button><button type="button" class="btn" data-act="sender-no" data-sender="${esc(name)}">No</button></span></div>`).join('')}</div></section>` : ''}
      ${state.unread.length ? `<section class="sec"><div class="sec-head"><h3>Could not be read</h3></div><p class="help under">These look like money moved, but the wording was unclear. Add them by hand or dismiss them.</p><div class="card">${[...state.unread].reverse().map(u => `<div class="row wrap"><span class="row-main"><span class="row-name">${esc(u.sender)}, ${esc(moment(u.when))}</span><span class="row-sub">${esc(native() ? native().smsBody(String(u.smsId)) || 'The message is no longer on this phone.' : '')}</span></span><span class="btn-row"><button type="button" class="btn" data-act="unread-add" data-key="${esc(u.key)}">Add by hand</button><button type="button" class="btn" data-act="unread-no" data-key="${esc(u.key)}">Dismiss</button></span></div>`).join('')}</div></section>` : ''}
      <section class="sec"><div class="sec-head"><h3>Appearance</h3></div><div class="card pad stack">
        <div class="seg" role="radiogroup" aria-label="Appearance">${[['auto', 'Auto'], ['day', 'Light'], ['dusk', 'Dark']].map(([v, t]) => `<label><input type="radio" name="sky" value="${v}" ${skyChoice() === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        <p class="help">Auto follows your phone's light and dark theme.</p></div></section>
      ${reminderHtml()}
      ${state.myCats.length ? `<section class="sec"><div class="sec-head"><h3>Your own categories</h3></div><div class="card">${state.myCats.map(c => `<div class="row"><span class="row-main"><span class="row-name">${esc(c.name)}</span><span class="row-sub">${esc(c.group)}</span></span><button type="button" class="btn" data-act="drop-cat" data-cat="${esc(c.name)}" aria-label="Remove ${esc(c.name)}">Remove</button></div>`).join('')}</div><p class="help gap">If you remove one, its entries keep the name and count under Other.</p></section>` : ''}
      <section class="sec"><div class="sec-head"><h3>Backup</h3></div><div class="card pad stack">
        ${auto.on ? `<p>Backing up to <b>${esc(auto.name || 'your file')}</b>${auto.place ? ` on ${esc(auto.place)}` : ''}.</p>
          ${auto.ok ? `<p class="help">Last saved ${auto.at ? esc(moment(auto.at)) : 'never'}. It updates after every change.</p>` : `<p class="err" role="alert">The last backup did not save. The file may have been moved or deleted. Choose a new one.</p>`}
          <div class="btn-row"><button type="button" class="btn" data-act="auto-on">Choose another file</button><button type="button" class="btn" data-act="auto-off">Stop</button></div>`
          : native() ? `<p>Pick a file once, on Google Drive or this phone. The app updates it after every change.</p><button type="button" class="btn main wide" data-act="auto-on">Choose a backup file</button>` : ''}
        <div class="btn-row"><button type="button" class="btn" data-act="backup">Save a copy now</button><button type="button" class="btn" data-act="restore">Restore a backup</button></div>
        <p class="help">Restoring adds what is missing and removes nothing. The file is not locked, so anyone who opens it can read it.</p>
        <button type="button" class="text-btn" data-act="csv">Export a spreadsheet (CSV)</button>
      </div></section>
      ${hidden.length ? `<section class="sec"><div class="sec-head"><h3>Hidden wallets</h3></div><div class="card">${hidden.map(a => `<div class="row"><span class="row-main"><span class="row-name">${esc(a.name)}</span></span><span class="btn-row"><button type="button" class="btn" data-act="show-acc" data-id="${esc(a.id)}" aria-label="Show ${esc(a.name)}">Show</button><button type="button" class="btn danger" data-act="ask-delete-acc" data-id="${esc(a.id)}" aria-label="Delete ${esc(a.name)}">Delete</button></span></div>`).join('')}</div></section>` : ''}
      ${state.closed.length ? `<section class="sec"><div class="sec-head"><h3>Deleted wallets</h3></div><div class="card">${[...state.closed].reverse().map(c => `<div class="row"><span class="row-main"><span class="row-name">${esc(c.name)}</span><span class="row-sub">${c.provider || c.sender || (c.routes || []).length ? 'Its messages are ignored' : 'Cash withdrawals are not added to it'}</span></span><button type="button" class="btn" data-act="back-acc" data-id="${esc(c.id)}" aria-label="Bring back ${esc(c.name)}">Bring back</button></div>`).join('')}</div><p class="help gap">Bringing one back reads its messages again. What you typed by hand does not return.</p></section>` : ''}
      <section class="sec"><div class="about"><span class="brand-mark big"><img class="adinkra-about" src="img/adinkra/adinkrahene.svg" alt="" aria-hidden="true"></span><p class="help">Sika Kasa means money talks. Verified Ghanaian Adinkra marks (Gye Nyame, Sankofa, Dwennimmen, Adinkrahene) sit inside your offline MoMo, bank and cash ledger.<br>Sika Kasa ${VERSION}</p></div></section>
      <input type="file" id="restoreFile" accept=".json,application/json" hidden aria-label="Backup file">`;
  }

  const RENDER = { home: renderHome, ledger: renderLedger, stats: renderStats, settings: renderSettings };
  function render() {
    RENDER[view]();
    if (inGroup && $('groupList')) fillGroup();
    if (inWho !== null && $('whoList')) fillWho();
    const asks = B.pots(state, Date.now()).length > 0, tab = document.querySelector('.tab[data-view="home"]');
    tab.classList.toggle('ping', asks);
    if (asks) tab.setAttribute('aria-label', 'Home, cash to explain'); else tab.removeAttribute('aria-label');
  }

  // ---- The sky: blue in light mode, sunset in dark mode, or whichever one you lock it to ----
  const night = matchMedia('(prefers-color-scheme: dark)');
  const skyChoice = () => localStorage.getItem('sk_sky') || 'auto';
  function paintSky() {
    const pick = skyChoice();
    const dusk = pick === 'dusk' || (pick === 'auto' && (native() && native().isNight ? native().isNight() : night.matches));
    document.documentElement.dataset.sky = dusk ? 'dusk' : 'day';
    if (native() && native().setSky) native().setSky(pick);
  }
  night.addEventListener('change', paintSky);

  function go(v) {
    view = v;
    if (inGroup || inWho !== null) { inGroup = null; inWho = null; closeSheet(); }
    Object.keys(RENDER).forEach(k => { $(k).hidden = k !== v; });
    document.documentElement.dataset.view = v;
    document.querySelectorAll('.tab').forEach(b => { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    render();
    window.scrollTo(0, 0);
  }

  // Typing happens in sheets, which a redraw of the page behind does not touch.
  function backgroundRender() {
    render();
  }

  // ---- Reading messages ----
  let again = null;
  async function runSync(full, asked) {
    if (!native() || smsStatus() !== 'granted' || state.sync.since === null) return;
    if (sync.busy) { again = again || full ? 'full' : 'new'; return; }
    sync = { busy: true, read: 0, error: '' };
    backgroundRender();
    const from = full ? state.sync.since : Math.max(state.sync.since, state.sync.last - 2 * DAY);
    const index = B.makeIndex(state);
    const before = state.accounts.length;
    const asking = new Set(B.pots(state, Date.now()).map(p => p.tx.id));
    let offset = 0, added = 0, last = state.sync.last;
    const now = Date.now();
    for (;;) {
      let page;
      try { page = JSON.parse(native().readSms(String(from), offset, 250)); } catch { page = { error: 'inbox' }; }
      if (page.error) { sync.error = 'Your messages could not be read just now. Nothing was lost. Try "Check messages now" in Settings.'; break; }
      page.rows.forEach(m => {
        const r = B.importMessage(state, m, index, now);
        if (r.type === 'added' || r.type === 'merged') added++;
        // A phone clock set wrong must not push the marker into the future and skip real messages.
        if (m.ts > last && m.ts <= now + DAY) last = m.ts;
      });
      offset += page.rows.length;
      sync.read = offset;
      if (!page.more || !page.rows.length) break;
      backgroundRender();
      await new Promise(r => setTimeout(r, 0));
    }
    if (!sync.error) { state.sync.last = last; state.sync.ranAt = now; if (full) state.checked = VERSION; }
    if (added || full) B.pairOwnTransfers(state);
    sync.busy = false;
    save();
    backgroundRender();
    const newAccounts = Math.max(0, state.accounts.length - before);
    const out = B.pots(state, now).find(p => !asking.has(p.tx.id) && p.tx.when > now - 2 * DAY);
    if (out) toast(`You took out ${money(out.tx.amount)} in cash. What was it for?`, 'Tell it', () => potSheet(out.tx.id));
    else if (added) toast(`Added ${plural(added, 'transaction')}${newAccounts ? ` and ${plural(newAccounts, 'account')}` : ''} from messages`);
    else if (asked && !sync.error) toast(`${plural(offset, 'message')} checked. Balances match the newest ones.`);
    if (again) { const f = again === 'full'; again = null; runSync(f); }
  }

  let changeTimer = null;
  function messagesChanged() { clearTimeout(changeTimer); changeTimer = setTimeout(() => runSync(false), 1200); }

  function startReading(range) {
    const from = rangeStart(range);
    state.sync.since = state.sync.since === null ? from : Math.min(state.sync.since, from);
    save();
    runSync(true);
  }

  let wantedRange = '3';
  function permissionAnswered() {
    if (smsStatus() === 'granted') startReading(wantedRange);
    else render();
  }

  function importText(raw, accId) {
    const index = B.makeIndex(state);
    let added = 0, dup = 0, stuck = [];
    Sms.splitPaste(raw).forEach(body => {
      const r = B.importMessage(state, { body }, index, Date.now());
      if (r.type === 'added' || r.type === 'merged' || r.type === 'balance') added++;
      else if (r.type === 'dup') dup++;
      else if (r.type === 'needsAccount' && accId) {
        const p = r.parsed;
        state.txs.push({ id: 'p' + Date.now().toString(36) + added, acc: accId, dir: p.dir, amount: p.amount, fee: p.fee || 0, title: p.title, cat: p.category, when: p.when || Date.now(), ts: 0, bal: p.balance, ref: p.reference, key: `h:${p.hash}:0`, src: 'paste', smsId: null, sim: null, dateFrom: p.dateFrom, link: null });
        added++;
      } else if (r.type === 'needsAccount') stuck.push('account');
      else stuck.push('text');
    });
    if (added) { B.pairOwnTransfers(state); save(); }
    return { added, dup, needsAccount: stuck.includes('account'), unclear: stuck.includes('text') };
  }

  function sharedArrived() {
    const text = native() && native().takeShared();
    if (!text) return;
    const r = importText(text, null);
    if (r.added || r.dup) { closeSheet(); go('home'); toast(r.added ? `Added ${plural(r.added, 'transaction')}` : 'That alert is already logged'); return; }
    pasteSheet(text);
    pasteError(r);
  }

  function pasteError(r) {
    formError(r.needsAccount ? 'Choose the account this alert belongs to, then add it again.' : 'No finished transaction in that text. Paste the whole alert, with the amount in it.');
  }

  // ---- Files ----
  const stamp = () => dayKey(Date.now());
  function webSave(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`Saved ${name}`);
  }
  function exportCsv(txs, name) {
    if (!txs.length) { toast('Nothing to export yet. Log something first.'); return; }
    const text = B.toCsv({ ...state, txs });
    if (native()) native().saveCsv(name, text); else webSave(name, text, 'text/csv');
  }
  function exportShown() {
    const { kind, from, to } = stat;
    const when = kind === 'month' ? dayKey(from).slice(0, 7) : kind === 'year' ? dayKey(from).slice(0, 4) : `${dayKey(from)}_to_${dayKey(shiftDays(to, -1))}`;
    exportCsv(B.inRange(state, from, to), `sika_kasa_${when}.csv`);
  }
  function saveBackup() {
    const name = `sika_kasa_backup_${stamp()}.json`;
    const text = B.toBackup(state, Date.now());
    if (native()) native().saveBackup(name, text); else webSave(name, text, 'application/json');
  }
  function restore(text) {
    const b = B.readBackup(text);
    if (!b) { toast('That file is not a Sika Kasa backup. Nothing was changed.'); return; }
    const r = B.mergeBackup(state, b);
    Cats.setOwn(state.myCats);
    save();
    go('home');
    toast(r.added ? `Restored ${plural(r.added, 'transaction')}` : 'Everything in that backup is already here');
  }
  function fileDone(kind, ok) {
    if (kind === 'csv') toast(ok ? 'Spreadsheet saved' : 'Could not save the spreadsheet');
    if (kind === 'backup') toast(ok ? 'Backup saved' : 'Could not save the backup');
    if (kind === 'link') { toast(ok ? 'Backup is on' : 'That place does not allow automatic backup. Try another.'); backgroundRender(); }
    if (kind === 'auto') { if (!ok) toast('The automatic backup did not save. See Settings.'); if (view === 'settings') backgroundRender(); }
    if (kind === 'open') { if (ok) restore(native().takePickedBackup()); else toast('Could not open that file'); }
  }

  // ---- Sheets ----
  let sheet = null;
  function openSheet(title, body) {
    sheet = $('sheet');
    // The toast may be sitting inside the sheet, and the next line would delete it.
    document.body.appendChild($('toast'));
    sheet.innerHTML = `<div class="sheet-head"><button type="button" data-act="close" aria-label="Close">${line('left', 24)}</button><h2 id="sheetTitle">${esc(title)}</h2></div>${body}`;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  function closeSheet() {
    document.body.appendChild($('toast'));
    if (!sheet || !sheet.open) return;
    if (inGroup && !$('groupList')) { groupSheet(inGroup.name, inGroup.cat); return; }
    if (inWho !== null && !$('whoList')) { whoSheet(inWho); return; }
    inWho = null;
    inGroup = null;
    sheet.close();
  }
  function formError(text) { const e = $('formErr'); e.textContent = text; e.hidden = !text; if (text) e.scrollIntoView({ block: 'nearest' }); }

  const picked = name => { const i = document.querySelector(`#txForm input[name="${name}"]:checked`); return i ? i.value : ''; };
  const accPicks = (name, chosen) => `<div class="picks">${state.accounts.filter(a => !a.hidden || a.id === chosen).map(a => `<label><input type="radio" name="${name}" value="${esc(a.id)}" ${a.id === chosen ? 'checked' : ''}><span><i style="background:${look(a).c}"></i>${esc(a.name)}</span></label>`).join('')}</div>`;
  const COMMON = ['Trotro', 'Airtime', 'Lunch at work', 'Market foodstuff', 'Data bundle', 'ECG light bill', 'Bolt, Uber & Yango'];
  // Spending shows the chosen category, then the ones used most in the last three months, then common ones.
  function catPicks(dir, chosen) {
    let l = B.CATS_IN;
    if (dir === 'out') {
      const used = {};
      state.txs.forEach(t => { if (t.dir === 'out' && t.cat !== B.OWN && t.cat !== 'Other' && t.when > Date.now() - 90 * DAY) used[t.cat] = (used[t.cat] || 0) + 1; });
      l = [...new Set([chosen, ...Object.keys(used).sort((a, b) => used[b] - used[a]), ...COMMON])].slice(0, 7);
    } else if (chosen && !l.includes(chosen)) l = [chosen, ...l];
    return l.map(c => `<label><input type="radio" name="cat" value="${esc(c)}" ${c === chosen ? 'checked' : ''}><span>${line(catIcon(c), 20)}${esc(c)}</span></label>`).join('')
      + (dir === 'out' ? `<button type="button" data-act="all-cats">${line('search', 20)}All ${Cats.ALL.length}</button>` : '');
  }

  // ---- The full category list, on top of the form ----
  let catByYou = false;
  const catRow = (c, note) => `<button type="button" class="row cat-pick-row" data-act="pick-cat" data-cat="${esc(c)}" ${c === picked('cat') ? 'aria-current="true"' : ''}>${disc(c, 19)}<span class="row-main"><span class="row-name">${esc(c)}</span>${note ? `<span class="row-sub">${esc(note)}</span>` : ''}</span>${c === picked('cat') ? '<span class="row-sub">Chosen</span>' : ''}</button>`;
  // Set while the list is choosing for a whole name and not for the open form.
  let catFor = null;
  function catList(q) {
    if (catFor && catFor.dir === 'in') {
      const hits = B.CATS_IN.filter(c => c.toLowerCase().includes(q.trim().toLowerCase()));
      return hits.length ? `<div class="card">${hits.map(c => catRow(c)).join('')}</div>` : '<p class="card pad">Nothing matches. Clear the search to see them all.</p>';
    }
    const other = `<div class="card">${catRow('Other', 'When nothing fits')}${catFor ? '' : catRow(B.OWN, 'Between your own accounts')}</div>`;
    if (!q.trim()) {
      return `<button type="button" class="btn wide" data-act="new-cat">Make your own category</button><div class="card">${Cats.GROUPS.map(g => `<details class="cat-group"><summary class="cat">${disc(g, 20)}<span>${esc(g)}</span><small>${Cats.inGroup(g).length}</small>${line('right', 18)}</summary>${Cats.inGroup(g).map(c => catRow(c)).join('')}</details>`).join('')}</div>${other}`;
    }
    const hits = Cats.search(q);
    const typed = esc(q.trim().slice(0, 40));
    return hits.length ? `<div class="card">${hits.map(c => catRow(c, Cats.groupOf(c))).join('')}</div>` : `<p class="card pad">Nothing matches “${esc(q.trim())}”. Try another word for it, make it a category, or use Other.</p><button type="button" class="btn wide" data-act="new-cat" data-name="${typed}">Make “${typed}” a category</button>${other}`;
  }
  function openCats() {
    const d = $('catSheet');
    d.innerHTML = `<div class="sheet-head"><button type="button" data-act="close-cats" aria-label="Back">${line('left', 24)}</button><h2 id="catTitle">Category</h2></div>
      <label class="field cat-find"><span class="sr">Search categories</span><input class="in" id="catQ" type="search" placeholder="Search, like light bill or trotro" autocomplete="off"></label>
      <div class="stack" id="catList" aria-live="polite">${catList('')}</div>`;
    if (!d.open) d.showModal();
  }
  function newCat(name) {
    $('catSheet').innerHTML = `<div class="sheet-head"><button type="button" data-act="cats-back" aria-label="Back to the categories">${line('left', 24)}</button><h2 id="catTitle">New category</h2></div>
      <form id="newCatForm" class="stack" novalidate><label class="field"><span>Name</span><input class="in" id="cName" maxlength="40" value="${esc(name)}" autocomplete="off"></label>
      <label class="field"><span>Count it under</span><select class="in" id="cGroup">${Cats.GROUPS.map(g => `<option>${esc(g)}</option>`).join('')}</select></label>
      <p class="help">It takes the icon of its group, and Stats adds it up there.</p>
      <p class="err" id="catErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save category</button></form>`;
    $('cName').focus();
  }
  function saveCat() {
    const name = $('cName').value.trim().replace(/\s+/g, ' ');
    const wrong = B.catProblem(state.myCats, name);
    if (wrong) { $('catErr').textContent = wrong; $('catErr').hidden = false; $('cName').focus(); return; }
    state.myCats.push({ name, group: $('cGroup').value });
    Cats.setOwn(state.myCats);
    save();
    chooseCat(name);
  }
  function dropCat(name) {
    const gone = state.myCats.find(c => c.name === name);
    const put = list => { state.myCats = list; Cats.setOwn(list); save(); render(); };
    put(state.myCats.filter(c => c !== gone));
    toast(`${name} removed`, 'Undo', () => put([...state.myCats, gone]));
  }
  function closeCats() { const d = $('catSheet'); catFor = null; if (d.open) d.close(); }
  function chooseCat(c) {
    if (catFor) { const f = catFor; closeCats(); recategorize(f, c); return; }
    catByYou = true;
    $('catPick').innerHTML = catPicks('out', c);
    closeCats();
    hintCat();
    $('catPick').querySelector('input:checked').focus();
  }
  // Until you choose one yourself, a new entry's category follows what you type.
  function suggestCat(title) {
    if (editing || catByYou || document.querySelector('input[name="kind"]:checked').value !== 'out') return;
    const c = B.taught(state, title.trim(), 'out') || Cats.guess(title) || 'Other';
    if (c !== picked('cat')) $('catPick').innerHTML = catPicks('out', c);
  }
  // What this name was before, as one tap. It waits for a pause in the typing.
  const hintHtml = m => `<button type="button" class="hint" data-act="take-hint" data-cat="${esc(m.cat)}">${line(catIcon(m.cat), 18)}Suggested: ${esc(m.cat)} (used ${m.count}x)</button>`;
  let hintTimer = 0;
  const formDir = () => (editing ? editing.dir : document.querySelector('input[name="kind"]:checked').value);
  function hintCat() {
    clearTimeout(hintTimer);
    const box = $('catHint');
    if (!box) return;
    const locked = catByYou || (editing && (editing.catByYou || editing.link)) || formDir() === 'move';
    const m = locked ? null : B.suggestion(state, $('fTitle').value, formDir(), editing);
    box.innerHTML = m && m.cat !== picked('cat') ? hintHtml(m) : '';
  }
  function takeHint(cat) {
    if ($('txForm')) {
      catByYou = true;
      $('catPick').innerHTML = catPicks(formDir(), cat);
      hintCat();
      $('catPick').querySelector('input:checked').focus();
      return;
    }
    const n = B.setCategory(state, editing, cat);
    save();
    render();
    txView(editing);
    toast(n ? `Saved, and ${plural(n, 'other')} from ${editing.title} changed too` : 'Saved');
  }

  let editing = null, fromUnread = null, potFor = null;
  function txView(t) {
    editing = t;
    const item = (label, value, note, copy) => `<div><div><dt>${label}</dt><dd>${esc(value)}${note ? `<small>${note}</small>` : ''}</dd></div>${copy ? `<button type="button" class="copy" data-act="copy" data-text="${esc(value)}" aria-label="Copy ${label.toLowerCase()}">${line('copy', 20)}</button>` : ''}</div>`;
    const how = { message: 'Taken from the message', received: 'The message has no usable date, so this is when it arrived', none: 'The message has no date. Edit it if this is wrong', you: 'You changed this' }[t.dateFrom] || '';
    const from = { sms: 'From a message', paste: 'From pasted text', auto: 'The other side of a transfer' }[t.src] || 'You typed it';
    const other = t.link && state.txs.find(x => x.id === t.link);
    const twin = t.dup ? state.txs.find(x => x.id === t.dup) : state.txs.find(x => x.dup === t.id);
    const past = t.catByYou || t.link || t.cat === B.OWN ? null : B.suggestion(state, t.title, t.dir, t);
    const hint = past && past.cat !== t.cat ? past : null;
    const cashSide = [t, other].find(x => x && x.dir === 'in' && (B.account(state, x.acc) || {}).kind === 'cash');
    openSheet(other ? 'Transfer' : t.dir === 'in' ? 'Money in' : 'Money out', `<div class="stack">
      <div class="big-amt">${disc(t.cat, 26)}<p class="figure ${t.dir === 'in' && t.cat !== B.OWN ? 'money-in' : ''}">${t.dir === 'in' ? '+' : '−'}${cash(t.amount, true)}</p><p>${esc(t.title)}</p></div>
      <dl class="card pad details">
        ${item('Account', accName(t.acc))}${item('Date', moment(t.when), how)}${item('Category', t.cat, t.autoCat && t.cat !== B.OWN ? 'Filled in for you, from what this name was before' : '')}${hint ? `<div class="hint-row">${hintHtml(hint)}</div>` : ''}
        ${other ? item(t.dir === 'in' ? 'Came from' : 'Went to', accName(other.acc)) : ''}${twin ? item('Counted once', `Also reported by ${accName(twin.acc)}`, 'Same amount at the same time') : ''}
        ${t.fee ? item('Fee', money(t.fee, true)) : ''}${t.bal !== null && t.bal !== undefined ? item('Balance after', money(t.bal, true)) : ''}
        ${t.ref ? item('Reference', t.ref, '', true) : ''}${item('How it was added', from)}</dl>
      ${t.smsId && native() ? '<button type="button" class="btn wide" data-act="show-msg">Show the message</button>' : ''}
      ${cashSide ? `<button type="button" class="btn main wide" data-act="pot" data-id="${esc(cashSide.id)}">What was this cash for?</button>` : ''}
      <button type="button" class="btn ${cashSide ? '' : 'main '}wide" data-act="edit-tx">Edit</button>
      ${!other && !twin && state.accounts.length > 1 ? '<button type="button" class="btn wide" data-act="to-transfer">This was between my own wallets</button>' : ''}
      ${twin || (other && other.src !== 'auto') ? `<button type="button" class="btn wide" data-act="apart">${twin ? 'Count them as two payments' : 'These are two separate payments'}</button>` : ''}
      ${t.via ? `<button type="button" class="btn wide" data-act="channel" data-key="${esc(t.via)}">Wrong wallet for this sender?</button>` : ''}
      <button type="button" class="btn danger wide" data-act="delete-tx">Delete</button></div>`);
  }

  function txSheet(tx, preset) {
    if (!state.accounts.length) { newAccSheet(''); toast('Add a wallet first'); return; }
    editing = tx || null;
    catByYou = false;
    const kind = (preset && preset.kind) || 'out';
    const dir = kind === 'in' ? 'in' : 'out';
    const t = tx || { dir, acc: (view === 'ledger' && ledger.acc) || (visibleAccounts()[0] || state.accounts[0]).id, title: '', amount: '', when: Date.now(), cat: dir === 'in' ? 'Money received' : 'Other', ...(preset || {}) };
    const kinds = [['out', 'Money out'], ['in', 'Money in'], ['move', 'Transfer']];
    potFor = (preset && preset.from && state.txs.find(x => x.id === preset.from)) || null;
    const room = potFor ? B.pot(state, potFor).left : 0;
    openSheet(tx ? 'Edit transaction' : potFor ? 'What was it for?' : 'New transaction', `<form id="txForm" class="stack" novalidate>
      ${tx ? '' : `<fieldset${potFor ? ' hidden' : ''}><legend class="sr">What happened</legend><div class="seg">${kinds.map(([v, n]) => `<label><input type="radio" name="kind" value="${v}" ${v === kind ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>`}
      ${amountBox('fAmt', potFor ? `Amount, up to ${digits(room, true)}` : 'Amount', t.amount === '' ? '' : t.amount.toFixed(2))}
      ${tx ? '' : chips('fAmt')}
      <label class="field" id="wTitle"><span>${tx ? 'Name' : 'What was it for?'}</span><input class="in" id="fTitle" maxlength="80" autocomplete="off" value="${esc(t.title)}"></label>
      <fieldset id="wCat"><legend class="lab">Category</legend><div id="catHint" aria-live="polite"></div><div class="cats" id="catPick">${catPicks(t.dir, t.cat)}</div></fieldset>
      <fieldset${potFor ? ' hidden' : ''}><legend class="lab" id="lAcc">Account</legend>${accPicks('acc', t.acc)}</fieldset>
      <fieldset id="wTo" hidden><legend class="lab">To</legend>${accPicks('to', (visibleAccounts().find(a => a.id !== t.acc) || {}).id)}</fieldset>
      <div class="two"><label class="field"><span>Date</span><input class="in" id="fDate" type="date" value="${dayKey(t.when)}" max="${dayKey(Date.now() + DAY)}"></label><label class="field"><span>Time</span><input class="in" id="fTime" type="time" value="${clock(t.when)}"></label></div>
      <div class="foot"><p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">${tx ? 'Save changes' : 'Save'}</button></div></form>`);
    if (!tx) { if (kind === 'move') kindChanged('move'); $('fAmt').focus(); }
    hintCat();
  }

  const readAmount = v => B.calc(v);
  const plainAmount = v => { const n = parseFloat(String(v).replace(/[,\s]/g, '')); return /^[\d,\s]*\.?\d*$/.test(String(v).trim()) && isFinite(n) ? Math.round(n * 100) / 100 : NaN; };

  function kindChanged(kind) {
    const move = kind === 'move';
    $('wTitle').hidden = move;
    $('wCat').hidden = move;
    $('wTo').hidden = !move;
    $('lAcc').textContent = move ? 'From' : 'Account';
    if (!move) { catByYou = false; $('catPick').innerHTML = catPicks(kind, kind === 'in' ? 'Money received' : 'Other'); suggestCat($('fTitle').value); }
    hintCat();
  }

  function saveTx() {
    const amount = readAmount($('fAmt').value);
    const kind = editing ? editing.dir : document.querySelector('input[name="kind"]:checked').value;
    const title = $('fTitle').value.trim();
    if (!(amount > 0)) { formError('Enter an amount above 0, like 25 or 25.50.'); $('fAmt').focus(); return; }
    if (kind !== 'move' && !title) { formError('Say what it was for. One word is enough.'); $('fTitle').focus(); return; }
    if (potFor && amount > B.pot(state, potFor).left) { formError(`There is ${money(B.pot(state, potFor).left, true)} left of that cash. Enter that or less.`); $('fAmt').focus(); return; }
    if (kind === 'move' && picked('acc') === picked('to')) { formError('That moves money to where it already is. Choose two different accounts.'); return; }
    if (!$('fDate').value) { formError('Choose a date.'); $('fDate').focus(); return; }
    let when = new Date(`${$('fDate').value}T${$('fTime').value || '12:00'}`).getTime();
    // The form has no seconds. An entry for this minute happened now, so it counts after a balance set moments ago.
    if (!editing && Math.floor(when / 60000) === Math.floor(Date.now() / 60000)) when = Date.now();

    let note = 'Saved';
    if (!editing) {
      B.addManual(state, { kind, acc: picked('acc'), to: picked('to'), amount, title, cat: picked('cat'), when, ...(potFor ? { from: potFor.id } : {}) });
      if (fromUnread) dropUnread(fromUnread);
    } else {
      const t = editing;
      const cat = picked('cat');
      const other = t.link && state.txs.find(x => x.id === t.link);
      t.amount = amount;
      t.title = title;
      if (t.acc !== picked('acc')) { t.acc = picked('acc'); if (t.via) t.accByYou = true; }
      // Unchanged fields keep the seconds, which decide which message is the latest.
      if (dayKey(t.when) !== $('fDate').value || clock(t.when) !== $('fTime').value) { t.when = when; t.dateFrom = 'you'; }
      if (other) { other.amount = amount; other.when = t.when; }
      if (cat !== t.cat) {
        if (other) B.unlink(state, t);
        if (t.cat === B.OWN) t.apart = true;
        const n = B.setCategory(state, t, cat);
        if (n) note = `Saved, and ${plural(n, 'other')} from ${t.title} changed too`;
      }
    }
    fromUnread = null;
    const cashTx = potFor;
    potFor = null;
    save();
    render();
    if (cashTx && B.pot(state, cashTx).left > 0) potSheet(cashTx.id);
    else { closeSheet(); if (cashTx) note = 'That is all of it explained'; }
    toast(note);
  }

  function dropUnread(key) { state.unread = state.unread.filter(u => u.key !== key); state.skipped[key] = 1; }

  function accSheet(a) {
    editing = a;
    const b = B.balanceOf(state, a.id);
    const k = look(a);
    const mine = state.txs.filter(t => t.acc === a.id).sort(B.order).reverse();
    const at = `data-acc="${esc(a.id)}"`;
    const feeds = B.channels(state).filter(c => c.goes === a.id);
    openSheet(a.name, `<div class="stack">
      <div class="acc-card" style="--c:${k.c};--on:${k.on}"><img class="adinkra-wm sm" src="img/adinkra/dwennimmen.svg" alt="" aria-hidden="true">
        <p>${KINDS[a.kind]}${a.tail ? ` •••• ${esc(a.tail)}` : ''}</p><p class="figure">${cash(b.value)}</p><p class="from">${esc(basisText(b))}</p></div>
      ${actions([['in', 'Money in', `data-act="new-tx" data-kind="in" ${at}`], ['out', 'Money out', `data-act="new-tx" data-kind="out" ${at}`], ['move', 'Transfer', `data-act="new-tx" data-kind="move" ${at}`], ['list', 'History', `data-act="acc-txs" ${mine.length ? '' : 'disabled'}`]])}
      ${hasTwoSims(a) ? `<div class="ask stack"><p>Alerts for ${esc(a.name)} arrive on ${B.simsSeen(state, a.id).length} SIMs. Two wallets need two balances.</p><div class="btn-row"><button type="button" class="btn" data-act="split">Split by SIM</button><button type="button" class="btn" data-act="one-wallet">It is one wallet</button></div></div>` : ''}
      ${mine.length ? `<div class="card">${mine.slice(0, 3).map(t => txRow(t, true, true)).join('')}</div>` : ''}
      ${feeds.length ? `<section><h3 class="sub-h">Its messages come from</h3><div class="card">${feeds.map(channelRow).join('')}</div></section>` : ''}
      <form id="accForm" class="card pad stack" novalidate>
        <label class="field"><span>Name</span><input class="in" id="aName" maxlength="40" value="${esc(a.name)}" autocomplete="off"></label>
        <label class="field"><span>Correct the balance now (GH₵)</span><input class="in" id="aBal" type="text" inputmode="decimal" placeholder="Leave empty to keep it" autocomplete="off"></label>
        ${a.provider || a.sender || feeds.length ? '<p class="help">The next message that states a balance updates it again.</p>' : ''}
        <p class="err" id="formErr" role="alert" hidden></p>
        <button type="submit" class="btn main wide">Save wallet</button>
      </form>
      <div class="stack tight"><button type="button" class="btn wide" data-act="hide-acc">Hide this wallet</button>
      <button type="button" class="btn danger wide" data-act="ask-delete-acc" data-id="${esc(a.id)}">Delete this wallet</button></div></div>`);
  }

  // Says what goes, what stays and what the total becomes, before anything is deleted.
  function deleteAccSheet(a) {
    editing = a;
    const n = state.txs.filter(t => t.acc === a.id).length;
    const b = B.balanceOf(state, a.id).value;
    const now = B.total(state);
    const after = B.total({ ...state, accounts: state.accounts.filter(x => x !== a) });
    const moves = state.txs.some(t => t.acc === a.id && t.link);
    const typed = state.txs.filter(t => t.acc === a.id && t.src === 'manual').length;
    const lines = [
      n ? `${plural(n, 'transaction')} in it ${n === 1 ? 'goes' : 'go'} too, and ${n === 1 ? 'leaves' : 'leave'} your Stats.` : '',
      b && !a.hidden ? `Your total goes from ${cash(now.value)} to ${after.known ? cash(after.value) : 'not known'}.` : '',
      a.provider || a.sender ? `New messages for it are ignored. You can bring it back in Settings${typed ? `, but not the ${plural(typed, 'entry', 'entries')} you typed by hand` : ''}.` : '',
      moves ? 'Moves to or from your other wallets stay in those wallets.' : '',
      n && autoBackup().on ? 'Your automatic backup file drops them as well.' : ''
    ].filter(Boolean);
    openSheet(`Delete ${a.name}?`, `<div class="stack">
      <ul class="card pad facts">${lines.map(x => `<li>${x}</li>`).join('')}</ul>
      ${a.hidden ? '' : '<p class="help">Only want it off the Home screen? Hide it, and the records stay.</p>'}
      <button type="button" class="btn danger fill wide" data-act="delete-acc">${n ? `Delete wallet and ${plural(n, 'transaction')}` : 'Delete wallet'}</button>
      ${a.hidden ? '' : '<button type="button" class="btn wide" data-act="hide-acc">Hide it instead</button>'}
      <button type="button" class="btn wide" data-act="close">Keep it</button></div>`);
  }

  function deleteAcc() {
    const gone = B.removeAccount(state, editing.id, Date.now());
    const filter = ledger.acc;
    if (filter === gone.acc.id) ledger.acc = '';
    save(); closeSheet(); render();
    toast(`${gone.acc.name} deleted`, 'Undo', () => { B.undoRemoveAccount(state, gone); ledger.acc = filter; save(); render(); });
  }

  function saveAcc() {
    const name = $('aName').value.trim();
    const raw = $('aBal').value.trim();
    const minus = /^[-−]/.test(raw);
    const value = raw ? plainAmount(raw.replace(/^[-−]/, '')) * (minus ? -1 : 1) : null;
    if (!name) { formError('Give the wallet a name.'); $('aName').focus(); return; }
    if (raw && isNaN(value)) { formError('Enter the balance as a number, like 120.50.'); $('aBal').focus(); return; }
    if (editing) editing.name = name;
    else {
      const kind = $('aKind').value;
      const sender = $('accForm').dataset.sender || null;
      const p = sender || kind === 'cash' ? null : Sms.providerForBody(name) || Sms.providerForSender(name);
      editing = B.addAccount(state, { name, kind, sender, provider: p && !state.accounts.some(a => a.provider === p.id) ? p.id : null });
      if (sender) { delete state.newSenders[sender]; runSync(true); }
    }
    if (value !== null) B.setBalance(state, editing.id, value, Date.now());
    save();
    closeSheet();
    render();
    toast('Wallet saved');
  }

  function newAccSheet(sender) {
    editing = null;
    const providers = (Sms.PROVIDERS || []);
    const presetRow = p => `<button type="button" class="row preset-row" data-act="pick-wallet" data-pid="${esc(p.id)}" data-pname="${esc(p.name)}" data-pkind="${esc(p.kind)}">
      ${badge({ provider: p.id, kind: p.kind, name: p.name }, 20)}
      <span class="row-main"><span class="row-name">${esc(p.name)}</span><span class="row-sub">${KINDS[p.kind]}</span></span>
      <span class="row-num todo">Use</span></button>`;
    openSheet('Add wallet', `<div class="stack">
      ${!sender ? `<div class="stack">
        <label class="field"><span>Search Ghana MoMo &amp; Banks (${providers.length})</span><input class="in" id="wFind" type="search" placeholder="e.g. MTN, Telecel, GCB, Ecobank, Zeepay..." autocomplete="off"></label>
        <div class="card preset-list" id="presetList">${providers.map(presetRow).join('')}</div>
      </div>` : ''}
      <form id="accForm" class="card pad stack" novalidate data-sender="${esc(sender || '')}">
        <h3 class="sub-h">${sender ? 'New wallet from sender' : 'Or add a custom wallet'}</h3>
        <label class="field"><span>Wallet name</span><input class="in" id="aName" maxlength="40" value="${esc(sender || '')}" placeholder="e.g. Cash, Susu box, Credit union" autocomplete="off"></label>
        <label class="field"><span>Type</span><select class="in" id="aKind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${k === 'bank' && sender ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field"><span>Balance now (GH₵), if you know it</span><input class="in" id="aBal" type="text" inputmode="decimal" autocomplete="off"></label>
        <p class="err" id="formErr" role="alert" hidden></p>
        <button type="submit" class="btn main wide">Add wallet</button>
      </form></div>`);
    const wf = $('wFind');
    if (wf) {
      wf.addEventListener('input', () => {
        const q = wf.value.trim().toLowerCase();
        $('presetList').innerHTML = providers.filter(p => !q || p.name.toLowerCase().includes(q) || p.id.includes(q) || KINDS[p.kind].toLowerCase().includes(q)).map(presetRow).join('') || '<p class="pad help">No built-in match. Add it as a custom wallet below.</p>';
      });
    }
    if (sender) $('aName').focus();
  }

  // ---- Goals ----
  const goalOf = id => state.goals.find(g => g.id === id);
  function goalView(g) {
    const pct = Math.min(100, Math.floor((g.saved / g.target) * 100));
    const pace = B.goalPace(g, Date.now());
    const by = g.by ? esc(shortDay(g.by) + (new Date(g.by).getFullYear() === new Date().getFullYear() ? '' : ' ' + new Date(g.by).getFullYear())) : '';
    const says = !pace.left ? 'You have all of it.' : pace.per === 'late' ? `${by} has passed. Choose a new date, or leave it out.`
      : pace.per ? `Put aside ${cash(pace.amount)} a ${pace.per} to have it by ${by}.` : 'Add a date, and the app works out what to put aside each week.';
    const at = `data-id="${esc(g.id)}"`;
    const log = [...(g.log || [])].reverse();
    openSheet(g.name, `<div class="stack">
      <div class="card pad stack">${g.urgent || g.term ? goalTags(g) : ''}<div><p class="lab">Saved</p><p class="figure">${cash(g.saved)}</p></div>
        <div class="bar" role="img" aria-label="${pct} percent saved"><i style="width:${pct}%"></i></div>
        <div class="split"><span>${pct}% of ${cash(g.target)}</span><span>${pace.left ? `${cash(pace.left)} to go` : ''}</span></div>
        <p>${says}</p></div>
      ${pace.left ? `<button type="button" class="btn main wide" data-act="goal-move" data-sign="1" ${at}>Put money aside</button>` : ''}
      ${g.saved > 0 ? `<button type="button" class="btn wide" data-act="goal-move" data-sign="-1" ${at}>Take some out</button>` : ''}
      <button type="button" class="btn wide" data-act="goal" ${at}>Edit goal</button>
      ${log.length ? `<section><h3 class="sub-h">History</h3><div class="card">${log.slice(0, 20).map(x => `<div class="row"><span class="row-main"><span class="row-name">${x.amount > 0 ? 'Put aside' : 'Taken out'}</span><span class="row-sub">${esc(moment(x.when))}</span></span><span class="row-num">${x.amount > 0 ? '+' : '−'}${digits(x.amount)}</span></div>`).join('')}</div></section>` : ''}</div>`);
  }
  function goalSheet(g) {
    const v = g || { id: '', name: '', target: '', saved: '', by: null, urgent: false, term: null };
    const pick = (name, list, on) => `<div class="seg">${list.map(([val, t]) => `<label><input type="radio" name="${name}" value="${val}" ${val === on ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
    openSheet(g ? 'Edit goal' : 'New goal', `<form id="goalForm" class="stack" novalidate data-id="${esc(v.id)}">
      <label class="field"><span>What are you saving for?</span><input class="in" id="gName" maxlength="40" value="${esc(v.name)}" autocomplete="off"></label>
      <div class="two"><label class="field"><span>Target (GH₵)</span><input class="in" id="gTarget" type="text" inputmode="decimal" value="${esc(v.target)}"></label><label class="field"><span>Saved so far (GH₵)</span><input class="in" id="gSaved" type="text" inputmode="decimal" value="${esc(v.saved)}"></label></div>
      <label class="field"><span>When do you want it? Leave empty if there is no date</span><input class="in" id="gBy" type="date" min="${dayKey(nextDay(Date.now()))}" value="${v.by ? dayKey(v.by) : ''}"></label>
      <fieldset><legend class="lab">How urgent is it?</legend>${pick('gUrgent', [['1', 'Urgent'], ['0', 'Not urgent']], v.urgent ? '1' : '0')}</fieldset>
      <fieldset><legend class="lab">Short or long term?</legend>${pick('gTerm', [['short', 'Short term'], ['long', 'Long term']], v.term || 'short')}<p class="help gap" id="gTermHelp">With a date, anything over a year away is set to long term. You can change it.</p></fieldset>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save goal</button>${g ? `<button type="button" class="btn danger wide" data-act="goal-off" data-id="${esc(g.id)}">Remove goal</button>` : ''}</form>`);
  }
  function saveGoal() {
    const name = $('gName').value.trim();
    const target = plainAmount($('gTarget').value);
    const saved = $('gSaved').value.trim() ? plainAmount($('gSaved').value) : 0;
    if (!name) { formError('Say what it is for. One word is enough.'); $('gName').focus(); return; }
    if (!(target > 0)) { formError('Enter a target above 0.'); $('gTarget').focus(); return; }
    if (isNaN(saved)) { formError('Enter what you have saved as a number.'); $('gSaved').focus(); return; }
    const by = $('gBy').value ? new Date(`${$('gBy').value}T00:00`).getTime() : null;
    const g = goalOf($('goalForm').dataset.id);
    const urgent = chosen('gUrgent') === '1', term = chosen('gTerm');
    if (g) Object.assign(g, { name, target, saved, by, urgent, term });
    else state.goals.push({ id: B.newId('g'), name, target, saved, by, urgent, term, log: [] });
    save(); closeSheet(); render(); toast('Goal saved');
  }

  function goalMoveSheet(g, sign) {
    openSheet(sign > 0 ? 'Put money aside' : 'Take some out', `<form id="goalMoveForm" class="stack" novalidate data-sign="${sign}" data-id="${esc(g.id)}">
      ${amountBox('gAmt', g.name, '')}${chips('gAmt')}
      <p class="help">This updates your goal only. The money stays in the wallet it is in.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">${sign > 0 ? 'Put aside' : 'Take out'}</button></form>`);
    $('gAmt').focus();
  }

  // One amount, split between goals: urgent first, then by what each needs this week.
  function shareSheet() {
    openSheet('Share between goals', `<form id="shareForm" class="stack" novalidate>
      ${amountBox('gAmt', 'How much are you putting aside?', '')}${chips('gAmt')}
      <dl class="card pad sum" id="shareSum" aria-live="polite"></dl>
      <p class="help">Urgent goals get what they need this week first. This updates your goals only. The money stays in the wallet it is in.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Put aside</button></form>`);
    showShare();
    $('gAmt').focus();
  }
  function showShare() {
    const n = readAmount($('gAmt').value);
    if (!(n > 0)) { $('shareSum').innerHTML = '<p class="help">Enter an amount to see who gets what.</p>'; return; }
    const { parts, rest } = B.shareOut(state.goals, n, Date.now());
    $('shareSum').innerHTML = parts.map(p => `<div><dt>${esc(goalOf(p.id).name)}</dt><dd>${cash(p.amount, true)}</dd></div>`).join('') + (rest ? `<div class="end"><dt>Left over, every goal is full</dt><dd>${cash(rest, true)}</dd></div>` : '');
  }
  function saveShare() {
    const n = readAmount($('gAmt').value);
    if (!(n > 0)) { formError('Enter an amount above 0, like 25 or 25.50.'); $('gAmt').focus(); return; }
    const undo = snapshot(), now = Date.now();
    const { parts } = B.shareOut(state.goals, n, now);
    parts.forEach(p => B.moveGoal(goalOf(p.id), p.amount, now));
    save(); closeSheet(); render();
    const full = parts.map(p => goalOf(p.id)).filter(g => g.saved >= g.target);
    toast(full.length ? `Shared. ${full.map(g => g.name).join(' and ')} reached` : `Shared between ${plural(parts.length, 'goal')}`, 'Undo', undo);
  }

  function goalWon(g) {
    openSheet('Goal reached', `<div class="won stack"><i class="piece"></i>
      <div class="card pad"><p class="figure">${cash(g.target, true)}</p><p class="says">${esc(g.name)}: you have all of it.</p>
      <p class="because">You put it aside bit by bit. Now it is a decision, not a wish.</p></div>
      <button type="button" class="btn main wide" data-act="close">Done</button>
      <button type="button" class="btn wide" data-act="goal">Set the next goal</button></div>`);
  }

  function saveGoalMove() {
    const n = readAmount($('gAmt').value);
    const sign = +$('goalMoveForm').dataset.sign, g = goalOf($('goalMoveForm').dataset.id);
    if (!(n > 0)) { formError('Enter an amount above 0, like 25 or 25.50.'); $('gAmt').focus(); return; }
    if (sign < 0 && n > g.saved) { formError(`There is ${money(g.saved, true)} in this goal. Take that or less.`); $('gAmt').focus(); return; }
    const was = g.saved;
    B.moveGoal(g, sign * n, Date.now());
    save(); render();
    if (was < g.target && g.saved >= g.target) { goalWon(g); return; }
    closeSheet(); toast(sign > 0 ? 'Put aside' : 'Taken out');
  }

  // ---- Cash you took out ----
  function potSheet(id) {
    const t = state.txs.find(x => x.id === id);
    if (!t) { closeSheet(); return; }
    const p = B.pot(state, t);
    const row = (a, b, c) => `<div${c ? ' class="end"' : ''}><dt>${a}</dt><dd>${cash(b)}</dd></div>`;
    const open = p.left > 0 && !t.done;
    openSheet('Cash you took out', `<div class="stack">
      <div class="card pad stack"><p class="lab">${esc(`${p.other ? `From ${accName(p.other.acc)}, ` : ''}${moment(t.when)}`)}</p>
        <dl class="sum">${row('Taken out', t.amount)}${row('Spent so far', p.sum)}${row(t.done ? 'You kept' : 'Not explained yet', p.left, true)}</dl>
        <div class="bar" aria-hidden="true"><i style="width:${Math.min(100, (p.sum / t.amount) * 100).toFixed(1)}%"></i></div></div>
      ${open ? `<button type="button" class="btn main wide" data-act="pot-add" data-id="${esc(id)}">Add what I spent it on</button>` : ''}
      ${p.used.length ? `<div class="card">${p.used.map(x => txRow(x, true, true)).join('')}</div>` : ''}
      ${open ? `<form id="potForm" class="card pad stack" novalidate data-id="${esc(id)}">
        <label class="field"><span>How much of it do you still have? (GH₵)</span><input class="in" id="pLeft" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00"></label>
        <p class="help">The rest is logged as cash spending${B.balanceOf(state, t.acc).value === null ? `, and your ${esc(accName(t.acc))} wallet starts from what you have left` : ''}.</p>
        <p class="err" id="formErr" role="alert" hidden></p>
        <button type="submit" class="btn wide">Save what is left</button>
        <button type="button" class="btn wide" data-act="pot-gone" data-id="${esc(id)}">It is all spent</button></form>` : ''}
      ${p.other && open ? `<button type="button" class="btn wide" data-act="not-cash" data-id="${esc(p.other.id)}">This was not cash</button>` : ''}</div>`);
  }
  function closePot(id, left) {
    const undo = snapshot();
    const t = state.txs.find(x => x.id === id);
    B.finishPot(state, t, left, Date.now());
    save(); closeSheet(); render();
    toast(left ? `Saved. ${money(left)} still in ${accName(t.acc)}` : 'Saved. All of it is spent', 'Undo', undo);
  }
  function savePot() {
    const id = $('potForm').dataset.id, raw = $('pLeft').value.trim(), n = raw ? plainAmount(raw) : NaN;
    const room = B.pot(state, state.txs.find(x => x.id === id)).left;
    if (isNaN(n)) { formError('Enter what you have left as a number, like 50.'); $('pLeft').focus(); return; }
    if (n > room) { formError(`Only ${money(room, true)} of it is not explained. Enter that or less.`); $('pLeft').focus(); return; }
    closePot(id, n);
  }
  // Puts everything back the way it was. For changes that touch many entries at once.
  function snapshot() {
    const was = JSON.stringify(state);
    return () => { Object.assign(state, JSON.parse(was)); save(); render(); };
  }

  // ---- Transfers between your own wallets, and payments reported twice ----
  const chosen = name => { const i = sheet.querySelector(`input[name="${name}"]:checked`); return i ? i.value : ''; };
  function transferSheet(t) {
    editing = t;
    const list = visibleAccounts().filter(a => a.id !== t.acc);
    const named = t.src !== 'manual';
    openSheet('Between my own wallets', `<form id="transferForm" class="stack" novalidate>
      <p>${cash(t.amount, true)} ${t.dir === 'out' ? `left ${esc(accName(t.acc))}. Where did it go?` : `reached ${esc(accName(t.acc))}. Where did it come from?`}</p>
      <div class="picks">${list.map(a => `<label><input type="radio" name="tAcc" value="${esc(a.id)}"><span><i style="background:${look(a).c}"></i>${esc(a.name)}</span></label>`).join('')}</div>
      ${named ? `<label class="tick"><input type="checkbox" id="tAlways"><span>Do this every time for ${esc(t.title)}</span></label>` : ''}
      <p class="help">It stops counting as ${t.dir === 'out' ? 'spending' : 'income'}. If the other wallet already logged it, the two are joined.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save as a transfer</button></form>`);
  }
  function saveTransfer() {
    const to = chosen('tAcc');
    if (!to) { formError('Choose the other wallet.'); return; }
    const undo = snapshot();
    B.makeTransfer(state, editing, to, $('tAlways') && $('tAlways').checked);
    save(); closeSheet(); render();
    toast('Saved as a transfer', 'Undo', undo);
  }
  function twinSheet(a, b) {
    openSheet('Same payment?', `<div class="stack">
      <p>Both wallets report ${cash(a.amount, true)} ${a.dir === 'out' ? 'going out' : 'coming in'} at the same time, and each gives a new balance.</p>
      <div class="card">${[a, b].map(t => txRow(t, true)).join('')}</div>
      <button type="button" class="btn main wide" data-act="twin-one" data-a="${esc(a.id)}" data-b="${esc(b.id)}">Same payment, count it once</button>
      <button type="button" class="btn wide" data-act="twin-two" data-a="${esc(a.id)}" data-b="${esc(b.id)}">Two separate payments</button></div>`);
  }

  // ---- Which wallet a sender's messages go to ----
  const channelName = c => c.sender + (c.tail ? ` •••• ${c.tail}` : '') + (c.simNo ? `, SIM ${c.simNo}` : '');
  const channelRow = c => `<button type="button" class="row" data-act="channel" data-key="${esc(c.key)}"><span class="row-main"><span class="row-name">${esc(channelName(c))}</span><span class="row-sub">${c.goes === 'off' ? 'Not read' : c.goes ? `Goes to ${esc(accName(c.goes))}` : 'Its wallet was deleted'}${c.last ? `, last ${esc(moment(c.last))}` : ''}</span></span>${line('right', 20)}</button>`;
  function channelSheet(key) {
    const c = B.channels(state).find(x => x.key === key) || { key, ...B.channelParts(key), n: 0, goes: null, fresh: true };
    const list = state.accounts.filter(a => a.kind !== 'cash');
    const pick = (v, name, colour) => `<label><input type="radio" name="cTo" value="${esc(v)}" ${v === c.goes ? 'checked' : ''}><span>${colour ? `<i style="background:${colour}"></i>` : ''}${esc(name)}</span></label>`;
    openSheet(channelName(c), `<form id="channelForm" class="stack" novalidate data-key="${esc(key)}">
      <p class="lab">Send its messages to</p>
      <div class="picks">${list.map(a => pick(a.id, a.name, look(a).c)).join('')}${pick('new', 'A new wallet')}${pick('off', 'Nowhere, stop reading them')}</div>
      <p class="help">${c.n ? `The ${plural(c.n, 'transaction')} already logged from this sender ${c.n === 1 ? 'moves' : 'move'} too. If you stop reading it, ${c.n === 1 ? 'it goes' : 'they go'} away.` : 'This starts with the messages already on this phone.'} Balances follow the newest message.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save</button></form>`);
  }
  function saveChannel() {
    const key = $('channelForm').dataset.key;
    const c = B.channels(state).find(x => x.key === key);
    const { sender } = B.channelParts(key);
    let to = chosen('cTo');
    if (!to) { formError('Choose where its messages go.'); return; }
    if (c && to === c.goes) { closeSheet(); return; }
    if (to === 'new' && !c) { newAccSheet(sender); return; }
    const undo = snapshot();
    if (to === 'new') {
      const p = Sms.providerForSender(sender);
      to = B.addAccount(state, { name: channelName(c), kind: p ? p.kind : 'bank' }).id;
    }
    const n = B.moveChannel(state, key, to);
    save(); closeSheet(); render();
    toast(to === 'off' ? `${sender} is not read any more` : `${sender} now goes to ${accName(to)}${n ? `, with ${plural(n, 'transaction')}` : ''}`, 'Undo', undo);
    // Messages skipped until now are read too.
    if (to !== 'off' && (!c || c.goes === 'off' || !c.goes)) runSync(true);
  }

  // ---- Pasting ----
  function pasteSheet(text) {
    openSheet('Paste an alert', `<form id="pasteForm" class="stack" novalidate>
      <label class="field"><span>Alert text, one or many</span><textarea class="in" id="paste">${esc(text || '')}</textarea></label>
      <label class="field"><span>If the bank is not named in it, put it in</span><select class="in" id="pasteAcc"><option value="">Choose an account</option>${visibleAccounts().map(a => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}</select></label>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Add from text</button></form>`);
    if (!text) $('paste').focus();
  }

  function savePaste() {
    const r = importText($('paste').value, $('pasteAcc').value || null);
    if (r.added) { closeSheet(); go('home'); toast(`Added ${plural(r.added, 'transaction')}${r.unclear || r.needsAccount ? '. Some text was skipped' : ''}`); }
    else if (r.dup) toast('Already logged');
    else pasteError(r);
  }

  // ---- Actions ----
  const ACTIONS = {
    go: e => { if (e.dataset.view === 'ledger') month = startOfMonth(Date.now()); go(e.dataset.view); },
    close: closeSheet,
    'all-cats': () => { catFor = null; openCats(); },
    who: e => whoSheet(e.dataset.name),
    'who-sort': e => { whoSort = e.dataset.sort; renderLedgerBody(); $('ledgerBody').querySelector(`[data-sort="${whoSort}"]`).focus({ preventScroll: true }); },
    recat: e => { catFor = { name: inWho, dir: e.dataset.dir }; openCats(); },
    'take-hint': e => takeHint(e.dataset.cat),
    'close-cats': closeCats,
    'pick-cat': e => chooseCat(e.dataset.cat),
    check: () => runSync(true, true),
    'allow-sms': () => {
      wantedRange = $('firstRange').value;
      if (smsStatus() === 'granted') startReading(wantedRange); else native().askSms();
    },
    'app-settings': () => native().openAppSettings(),
    reread: () => startReading($('range').value),
    'paste-sheet': () => pasteSheet(''),
    'hide-money': () => { hideMoney = !hideMoney; localStorage.setItem('sk_hide', hideMoney ? '1' : '0'); render(); $('home').querySelector('.eye').focus(); },
    // After a sign, a quick amount joins the sum. Otherwise it replaces what is there.
    chip: e => { const i = $(e.dataset.for); i.value = /[+−×÷]$/.test(i.value) ? i.value + e.dataset.n : e.dataset.n; showSum(i); formError(''); },
    op: e => typeSign($(e.dataset.for), e.dataset.op),
    copy: e => {
      // The app page is a local file, where the newer clipboard call is not available.
      const box = document.createElement('textarea');
      box.value = e.dataset.text;
      box.className = 'sr';
      e.parentNode.appendChild(box);
      box.select();
      const ok = document.execCommand('copy');
      box.remove();
      e.focus();
      toast(ok ? 'Copied' : 'Could not copy');
    },
    'new-tx': e => { fromUnread = null; txSheet(null, { ...(e.dataset.kind ? { kind: e.dataset.kind } : {}), ...(e.dataset.acc ? { acc: e.dataset.acc } : {}) }); },
    'edit-tx': () => txSheet(editing),
    'goal-move': e => goalMoveSheet(goalOf(e.dataset.id), +e.dataset.sign),
    'share-goals': shareSheet,
    'open-goal': e => goalView(goalOf(e.dataset.id)),
    group: e => groupSheet(e.dataset.group),
    'group-cat': e => { inGroup.cat = e.dataset.cat; fillGroup(); const b = [...$('groupList').querySelectorAll('.chip-cat')].find(x => x.dataset.cat === inGroup.cat); if (b) b.focus({ preventScroll: true }); },
    'open-tx': e => { const t = state.txs.find(x => x.id === e.dataset.id); if (t) txView(t); },
    'show-msg': e => {
      const body = native().smsBody(String(editing.smsId));
      const pre = document.createElement('pre');
      pre.className = 'msg';
      pre.tabIndex = -1;
      pre.textContent = body || 'The message is no longer on this phone.';
      e.replaceWith(pre);
      pre.focus();
    },
    'delete-tx': () => {
      const gone = B.removeTx(state, editing.id);
      save(); closeSheet(); render();
      toast('Deleted', 'Undo', () => { B.undoRemove(state, gone); save(); render(); });
    },
    'open-acc': e => { const a = B.account(state, e.dataset.id); if (a) accSheet(a); },
    'pick-orb': e => { const idx = +e.dataset.idx; pickSlice(slices.at === idx ? -1 : idx); },
    'new-acc': () => newAccSheet(''),
    'pick-wallet': e => {
      if ($('aName')) {
        $('aName').value = e.dataset.pname || '';
        $('aKind').value = e.dataset.pkind || 'bank';
        $('aBal').focus();
        $('accForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    'acc-txs': () => { ledger = { ...ledger, acc: editing.id, q: '' }; const list = state.txs.filter(t => t.acc === editing.id); month = startOfMonth(Math.min(Date.now(), Math.max(...list.map(t => t.when)))); closeSheet(); go('ledger'); },
    split: () => { B.splitBySim(state, editing.id); save(); closeSheet(); render(); toast('Split into separate wallets. Tap one to rename it.'); },
    'one-wallet': () => { editing.oneWallet = true; save(); closeSheet(); render(); },
    'hide-acc': () => { const a = editing; a.hidden = true; save(); closeSheet(); render(); toast(`${a.name} is hidden`, 'Undo', () => { a.hidden = false; save(); render(); }); },
    'ask-delete-acc': e => {
      const a = B.account(state, e.dataset.id);
      // An empty wallet with no messages has nothing to warn about, and Undo covers a slip.
      if (a.provider || a.sender || B.channels(state).some(c => c.goes === a.id) || B.balanceOf(state, a.id).value || state.txs.some(t => t.acc === a.id)) deleteAccSheet(a);
      else { editing = a; deleteAcc(); }
    },
    'delete-acc': deleteAcc,
    'back-acc': e => { const a = B.bringBack(state, e.dataset.id); save(); render(); toast(`${a.name} is back`); if (a.kind !== 'cash') runSync(true); },
    'show-acc': e => { B.account(state, e.dataset.id).hidden = false; save(); render(); },
    'sender-yes': e => channelSheet(e.dataset.sender + '||'),
    'sender-no': e => { const s = e.dataset.sender; const was = state.newSenders[s]; delete state.newSenders[s]; state.ignoredSenders[s] = 1; save(); render(); toast(`${s} will be ignored`, 'Undo', () => { delete state.ignoredSenders[s]; state.newSenders[s] = was; save(); render(); }); },
    'unread-no': e => { dropUnread(e.dataset.key); save(); render(); },
    'unread-add': e => {
      const u = state.unread.find(x => x.key === e.dataset.key);
      const p = Sms.providerForSender(u.sender);
      const a = state.accounts.find(x => (p && x.provider === p.id) || x.sender === u.sender);
      fromUnread = u.key;
      txSheet(null, { when: u.when, ...(a ? { acc: a.id } : {}) });
    },
    goal: e => goalSheet(goalOf(e.dataset.id)),
    pot: e => potSheet(e.dataset.id),
    'pot-add': e => { const t = state.txs.find(x => x.id === e.dataset.id); fromUnread = null; txSheet(null, { kind: 'out', acc: t.acc, from: t.id }); },
    'pot-gone': e => closePot(e.dataset.id, 0),
    'not-cash': e => transferSheet(state.txs.find(x => x.id === e.dataset.id)),
    'to-transfer': () => transferSheet(editing),
    apart: () => { const undo = snapshot(); B.separate(state, editing); save(); closeSheet(); render(); toast('Counted as two payments', 'Undo', undo); },
    twin: e => twinSheet(...[e.dataset.a, e.dataset.b].map(id => state.txs.find(x => x.id === id))),
    'twin-one': e => { const undo = snapshot(); B.countOnce(state, ...[e.dataset.a, e.dataset.b].map(id => state.txs.find(x => x.id === id))); save(); closeSheet(); render(); toast('Counted once', 'Undo', undo); },
    'twin-two': e => { const undo = snapshot(); [e.dataset.a, e.dataset.b].forEach(id => { state.txs.find(x => x.id === id).apart = true; }); save(); closeSheet(); render(); toast('Kept as two payments', 'Undo', undo); },
    channel: e => channelSheet(e.dataset.key),
    plan: planSheet,
    'plan-off': () => { const p = state.plan; state.plan = null; save(); closeSheet(); render(); toast('Back to your total balance', 'Undo', () => { state.plan = p; save(); render(); }); },
    'goal-off': e => { const undo = snapshot(); state.goals = state.goals.filter(g => g.id !== e.dataset.id); save(); closeSheet(); render(); toast('Goal removed', 'Undo', undo); },
    month: e => { month = addMonths(month, +e.dataset.step); ledger.day = null; render(); const b = $(view).querySelector(`[data-act="month"][data-step="${e.dataset.step}"]`); if (b && !b.disabled) b.focus(); },
    day: e => { ledger.day = ledger.day === e.dataset.day ? null : e.dataset.day; renderLedgerBody(); const b = $('ledgerBody').querySelector(`[data-day="${e.dataset.day}"]`); if (b) b.focus(); },
    'clear-filter': () => { ledger.acc = ''; ledger.q = ''; render(); },
    'auto-on': () => native().linkAutoBackup('sika_kasa_backup.json', B.toBackup(state, Date.now())),
    'auto-off': () => { native().unlinkAutoBackup(); render(); toast('Automatic backup stopped. The file is still there.'); },
    backup: saveBackup,
    restore: () => { if (native()) native().pickBackup(); else $('restoreFile').click(); },
    csv: () => exportCsv(state.txs, `sika_kasa_${stamp()}.csv`),
    'csv-shown': exportShown,
    dates: datesSheet,
    'period-step': e => stepPeriod(+e.dataset.step),
    'dates-last': e => showSpan(shiftDays(Date.now(), 1 - e.dataset.n), nextDay(Date.now())),
    'new-cat': e => newCat(e.dataset.name || ''),
    'cats-back': openCats,
    'drop-cat': e => dropCat(e.dataset.cat),
    'remind-on': () => native().setReminder(true, ...remindTime()),
    'remind-off': () => { native().setReminder(false, ...remindTime()); render(); toast('Reminder is off'); },
    'remind-allow': () => native().openNotificationSettings(),
    toast: () => { const f = toastAction; hideToast(); if (f) f(); }
  };

  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (el && !el.disabled) ACTIONS[el.dataset.act](el);
    else if (ev.target === sheet) closeSheet();
    else if (ev.target === $('catSheet')) closeCats();
  });
  document.addEventListener('submit', ev => {
    ev.preventDefault();
    ({ planForm: savePlan, txForm: saveTx, accForm: saveAcc, goalForm: saveGoal, goalMoveForm: saveGoalMove, shareForm: saveShare, potForm: savePot, transferForm: saveTransfer, channelForm: saveChannel, datesForm: saveDates, newCatForm: saveCat, pasteForm: savePaste })[ev.target.id]();
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.name === 'kind') kindChanged(el.value);
    if (el.id === 'gBy' && el.value) document.querySelector(`#goalForm [name="gTerm"][value="${new Date(el.value + 'T00:00') - Date.now() > 365 * DAY ? 'long' : 'short'}"]`).checked = true;
    if (el.name === 'cat') { catByYou = true; hintCat(); }
    if (el.name === 'period') periodChanged(el.value);
    if (el.name === 'sky') { localStorage.setItem('sk_sky', el.value); paintSky(); }
    if (el.id === 'remindAt' && reminder().on) native().setReminder(true, ...remindTime());
    if (el.name === 'mode') { ledger.mode = el.value; renderLedgerBody(); }
    if (el.id === 'accFilter') { ledger.acc = el.value; renderLedgerBody(); }
    if (el.id === 'restoreFile' && el.files[0]) el.files[0].text().then(restore, () => toast('Could not open that file'));
  });
  const along = (ev, el) => { const r = el.getBoundingClientRect(); return (ev.clientX - r.left) / r.width; };
  // The ring is picked by the angle of the tap, so its whole wedge counts. A tap in the middle moves to the next slice.
  function ringAt(ev) {
    const r = $('ringChart').getBoundingClientRect();
    const x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < r.width * 0.28) { pickSlice(slices.at + 1); return; }
    const turn = ((Math.atan2(x, -y) / (2 * Math.PI)) * 100 + 100) % 100;
    pickSlice(slices.list.findIndex((s, i) => turn < s.from + s.share || i === slices.list.length - 1));
  }
  function chartAt(ev) {
    if (ev.target.closest('#days')) pickDay(Math.floor(along(ev, $('days')) * dayBars.bars.length));
    if (ev.target.closest('#run')) pickRun(Math.round(along(ev, $('run')) * (run.n - 1)));
  }
  document.addEventListener('pointerdown', chartAt);
  document.addEventListener('pointermove', chartAt);
  document.addEventListener('click', ev => {
    if (ev.target.closest('#ringChart')) ringAt(ev);
    const g = ev.target.closest('#stats [data-group]');
    if (g) { const i = slices.list.findIndex(s => s.name === g.dataset.group); pickSlice(i < 0 ? slices.list.length - 1 : i); }
  });
  // Keeps the keyboard up while a sign is tapped.
  document.addEventListener('mousedown', ev => { if (ev.target.closest('.ops')) ev.preventDefault(); });
  document.addEventListener('keydown', ev => {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    const pick = { days: () => pickDay(dayBars.at + by), run: () => pickRun(run.at + by), ringChart: () => pickSlice(slices.at + by) }[ev.target.id];
    if (by && pick) { ev.preventDefault(); pick(); }
  });
  document.addEventListener('input', ev => { if (ev.target.id === 'fTitle') { clearTimeout(hintTimer); hintTimer = setTimeout(hintCat, 250); } });
  document.addEventListener('input', ev => { if (ev.target.id === 'q') { ledger.q = ev.target.value; renderLedgerBody(); } if (ev.target.id === 'catQ') { $('catList').innerHTML = catList(ev.target.value); $('catList').scrollTop = 0; } if (ev.target.id === 'fTitle') suggestCat(ev.target.value); if (ev.target.closest('.amount')) showSum(ev.target); });

  // ---- Called by the Android side ----
  window.SikaApp = {
    messagesChanged, permissionAnswered, sharedArrived, reminderAnswered, reminderTapped, fileDone, skyChanged: paintSky,
    appResumed() {
      if (smsStatus() === 'granted' && state.sync.since === null && !sync.busy) { backgroundRender(); return; }
      runSync(false);
      if (!sync.busy) backgroundRender();
    },
    back() {
      if ($('catSheet').open) { closeCats(); return true; }
      if (sheet && sheet.open) { closeSheet(); return true; }
      if (view !== 'home') { go('home'); return true; }
      return false;
    }
  };

  stat = period('month', Date.now());
  save();
  paintSky();
  go('home');
  sharedArrived();
  reminderTapped();
  // A new version reads every message once more, so older entries get the corrected dates, balances and transfers.
  runSync(state.checked !== VERSION);
})();
