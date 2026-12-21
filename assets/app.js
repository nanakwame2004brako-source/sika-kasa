(function () {
  'use strict';

  const B = window.SikaBook;
  const Sms = window.SikaSms;
  const Cats = window.SikaCats;
  // Profiles: sk_profiles lists them. Each keeps its records under its own name; the first keeps sk_v3, so nothing older is lost.
  const PROF = 'sk_profiles';
  const profiles = B.readProfiles(localStorage.getItem(PROF));
  const profile = () => profiles.list.find(p => p.id === profiles.active);
  const KEY = B.profileKey(profiles.active);
  const Fx = window.SikaFx;
  const DAY = 86400000;
  const VERSION = '4.3.0';
  // One app.js for the phone and the web. The phone app has no internet; the web app keeps records in the browser.
  const STAYS = () => (native() ? 'It has no internet access, so your messages stay here.' : 'Your records stay on this device.');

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
  // A traditional symbol. The plain line icons stay for back, close and other small controls.
  const sg = (name, size) => `<svg class="sg" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><use href="#ad-${name}"></use></svg>`;
  const line = (name, size) => icon(name, size).replace('class="ico"', 'class="ico line"');
  const catIcon = cat => (window.SikaCatIcons && window.SikaCatIcons[cat]) || CAT_ICON[cat] || CAT_ICON[Cats.groupOf(cat)] || 'other';
  const disc = (cat, size) => `<span class="disc">${line(catIcon(cat), size)}</span>`;
  const badge = (a, size) => {
    const k = look(a);
    const bl = BRAND_LOGO[k.pid];
    if (bl) return `<span class="disc brand-logo" style="background:${bl[1]}"><img src="${bl[0]}" alt="" width="${size}" height="${size}"></span>`;
    return `<span class="disc badge${k.plain ? ' plain' : ''}" style="--c:${k.c};--on:${k.on}">${line(k.i, size)}</span>`;
  };


  // ---- State ----
  let state = load();
  let view = 'home';
  let month = startOfMonth(Date.now());
  let ledger = { acc: '', q: '', mode: 'list', day: null, type: 'all' };
  let sync = { busy: false, read: 0, error: '' };
  let hideMoney = localStorage.getItem('sk_hide') === '1';
  let storageFull = false;
  let dayBars, slices, run;  // what the charts in Stats are showing
  let shown = localStorage.getItem('sk_seen') === null ? null : +localStorage.getItem('sk_seen');

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && saved.v === 3) return B.upgrade({ ...B.emptyState(), ...saved });
    } catch { /* fall through to the older data */ }
    if (profiles.active !== 'main') return B.emptyState();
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
      if (native() && profiles.active === 'main' && state.txs.length && autoBackup().on) native().writeAutoBackup(B.toBackup(state, Date.now()));
    }, 1500);
  }

  // ---- Words for money and time ----
  // With amounts hidden, only a transaction you open shows its figures (always = true).
  // Records are in cedis. The main currency (Settings) decides how they are shown: converted at your rate, or the same numbers with another sign.
  const SIGN = () => B.mainSign(state.main);
  const counted = () => state.main.mode === 'count' && state.main.c !== 'GHS';
  const mainName = () => (state.main.c === 'GHS' ? 'Ghana cedi' : B.CURRENCIES[state.main.c].name);
  const plainDigits = n => Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const digits = (n, always) => (hideMoney && !always ? '••••' : plainDigits(B.shown(state.main, n)));
  const money = (n, always) => (n < 0 && (always || !hideMoney) ? '−' : '') + SIGN() + '\u00a0' + digits(n, always);
  // What you type is in the main currency too. A prefilled amount left as it was keeps its exact cedis.
  const inCedis = n => B.fromShown(state.main, n);
  const typedOf = n => B.shown(state.main, n).toFixed(2);
  const keptOr = (el, old, n) => (typeof old === 'number' && el.value.trim() === el.defaultValue.trim() ? old : inCedis(n));
  // Hidden amounts show a row of cowries, the app's mark, centred where the figure was.
  const veil = n => `<span class="veil" role="img" aria-label="Amount hidden">${'<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#mark"></use></svg>'.repeat(n)}</span>`;
  const cash = (n, always) => (hideMoney && !always && n !== null ? veil(3) : `<span class="amt">${n < 0 && (always || !hideMoney) ? '−' : ''}<span class="cur">${SIGN()}</span><span class="num">${n === null ? '?' : digits(n, always)}</span></span>`);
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

  // ---- A short buzz ----
  // On the phone the app's own bridge does it; in a browser, vibration where there is one. 'tap' is light, 'confirm' is two pulses.
  function haptic(type) {
    const h = window.AndroidHaptics;
    if (h && h.trigger) { try { h.trigger(type); } catch { /* no buzz */ } return; }
    if (navigator.vibrate) navigator.vibrate(type === 'confirm' ? [12, 30, 12] : 10);
  }

  // ---- The name in the greeting ----
  const savedName = () => ((profiles.active === 'main' ? localStorage.getItem('sk_name') : profile().greet) || '').trim();
  const userName = () => savedName() || 'Nimpa';
  const greetingName = () => { const n = userName(); return n.endsWith('.') ? n : n + '.'; };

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
  const actions = list => `<div class="acts">${list.map(([i, name, attrs]) => `<button type="button" ${attrs}><i>${sg(i, 24)}</i>${name}</button>`).join('')}</div>`;
  const amountBox = (id, label, value, any) => `<label class="amount"><span>${esc(label)}</span><input id="${id}" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${value}">${any ? `<button type="button" class="cur-btn" data-act="cur-open" aria-label="Currency, ${mainName()}" aria-expanded="false"><span id="curSign">${SIGN()}</span>${line('right', 14)}</button>` : `<em>${SIGN()}</em>`}<output id="${id}Sum" for="${id}" hidden></output></label>${any ? '<div id="curBox"></div>' : ''}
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
    if (input.id === 'fAmt') showRate();
    markChips(input);
  }
  const markChips = input => document.querySelectorAll(`.chips [data-for="${input.id}"]`).forEach(b => b.setAttribute('aria-pressed', String(readAmount(input.value) === +b.dataset.n)));
  const visibleAccounts = () => state.accounts.filter(a => !a.hidden);
  // Income or spending: not a transfer, not a debt.
  const counts = t => { const k = B.kindOf(t); return k === 'income' || k === 'expense'; };
  const hasTwoSims = a => a.kind === 'momo' && a.sim === null && !a.oneWallet && B.simsSeen(state, a.id).length > 1;
  const accName = id => (B.account(state, id) || { name: 'Removed account' }).name;

  function basisText(b) {
    if (b.basis === 'none') return 'Balance not known yet';
    const where = b.basis === 'message' ? 'From message' : 'You set it';
    return `${where}, ${moment(b.when)}${b.changes ? `, ${plural(b.changes, 'entry', 'entries')} since` : ''}`;
  }

  function txRow(t, showDay, inAccount) {
    const sub = (inAccount ? [t.cat, moment(t.when)] : showDay ? [accName(t.acc), moment(t.when)] : [accName(t.acc), t.cat, clock(t.when)]).join(', ') + (t.dup ? ', reported twice' : t.held ? ', check this alert' : t.loanAsk ? ', a loan?' : '');
    const plain = counts(t), wait = t.dup || t.held || t.loanAsk;
    return `<button type="button" class="row" data-act="open-tx" data-id="${esc(t.id)}">
      ${disc(t.cat, 20)}
      <span class="row-main"><span class="row-name">${esc(t.title)}</span><span class="row-sub">${esc(sub)}${t.autoCat && plain && (inAccount || !showDay) ? ' <span class="auto">Auto</span>' : ''}</span></span>
      <span class="row-num ${wait ? 'once' : t.dir === 'in' && plain ? 'money-in' : ''}">${hideMoney ? veil(3) : (t.dir === 'in' ? '+' : '−') + digits(t.amount)}${wait ? `<small>${t.dup ? 'not counted' : 'not counted yet'}</small>` : t.fee ? `<small>fee ${digits(t.fee)}</small>` : ''}</span>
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

  // Only the first profile reads messages, so one alert never lands in two profiles.
  const smsStatus = () => (native() && profiles.active === 'main' ? native().smsStatus() : 'none');
  function autoBackup() {
    if (!native() || profiles.active !== 'main') return { on: false };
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
      <p>Sikakwan reads the MoMo and bank alerts on this phone and logs the amount, date and balance. ${STAYS()}</p>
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
    state.txs.filter(t => t.held).slice(-3).forEach(t => ask(`Check this alert: ${money(t.amount)} from ${t.title} does not add up`, `data-act="open-tx" data-id="${esc(t.id)}"`));
    state.loanNotes.slice(-3).forEach(n => ask(`${n.name} says ${money(n.amount)} ${n.dir === 'in' ? 'was lent to you' : 'was paid back'}. Log it as a debt?`, `data-act="loan-note" data-key="${esc(n.key)}"`));
    state.txs.filter(t => t.loanAsk).slice(-3).forEach(t => ask(`${money(t.amount)} ${t.dir === 'in' ? 'from' : 'to'} ${t.title} looks like a loan. Log it as one?`, `data-act="open-tx" data-id="${esc(t.id)}"`));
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

  // The digits that changed since you last looked slide to the new figure.
  let rolled = { from: null, at: 0, done: false };
  function rollTotal(to) {
    if (to === null || hideMoney) return;
    const now = Date.now(), first = !rolled.done;
    let from = shown;
    shown = to;
    localStorage.setItem('sk_seen', String(to));
    // A redraw in the middle of a roll plays the same roll again.
    if (from === to && !first) { if (now - rolled.at > 350) return; from = rolled.from; }
    rolled = { from, at: now, done: rolled.done };
    const num = $('total').querySelector('.num'), dec = $('total').querySelector('.dec');
    const [a, b] = first || from === null ? ['', ''] : digits(from).split('.');
    const up = first || to >= from;
    Fx.started.then(() => { rolled.done = true; if (num.isConnected) { Fx.digits(num, a, up); Fx.digits(dec, b ? '.' + b : '', up); } });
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
  const TERM = { short: 'Short term', long: 'Long term' };
  const goalTags = g => `<span class="tags">${g.urgent ? '<span class="tag hot">Urgent</span>' : ''}${g.term ? `<span class="tag">${TERM[g.term]}</span>` : ''}</span>`;
  function goalRow(g) {
    const pct = Math.min(100, Math.floor((g.saved / g.target) * 100));
    const pace = B.goalPace(g, Date.now());
    const next = pace.per === 'late' ? ', date passed' : pace.per ? `, ${money(pace.amount)} a ${pace.per}` : '';
    return `<button type="button" class="row goal-row" data-act="open-goal" data-id="${esc(g.id)}">
      <span class="disc">${line(g.saved >= g.target ? 'check' : 'pig', 20)}</span>
      <span class="row-main"><span class="goal-top"><span class="row-name">${esc(g.name)}</span><b>${pct}%</b></span>
        <span class="bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
        <span class="row-sub">${g.saved >= g.target ? 'You have all of it' : `${money(g.saved)} of ${money(g.target)}${next}`}</span>${g.urgent || g.term ? goalTags(g) : ''}</span></button>`;
  }
  // Cash taken out counts as a transfer, so the app asks what became of it.
  function cashHtml(now) {
    const list = B.pots(state, now);
    if (!list.length) return '';
    return `<section class="sec"><div class="sec-head"><h3>What was this cash for?</h3></div><div class="needs">${list.slice(0, 3).map(p => `<button type="button" class="row" data-act="pot" data-id="${esc(p.tx.id)}">
      ${disc(B.OWN, 20)}<span class="row-main"><span class="row-name">${money(p.tx.amount)} taken out</span><span class="row-sub">${esc(`${p.other ? accName(p.other.acc) + ', ' : ''}${moment(p.tx.when)}`)}</span></span>
      <span class="row-num todo">${digits(p.left)}<small>to explain</small></span></button>`).join('')}</div>${list.length > 3 ? `<p class="help gap">And ${list.length - 3} more after these.</p>` : ''}</section>`;
  }

  const bigMoney = (n, many) => { const [whole, part] = digits(n).split('.'); return hideMoney ? veil(many || 3) : `<span class="amt">${n < 0 ? '−' : ''}<span class="cur">${SIGN()}</span><span class="num">${whole}</span><span class="dec">.${part}</span></span>`; };

  // ---- The goals page ----
  let goalFilter = 'all';
  const GOAL_FILTERS = { all: ['All', () => true], urgent: ['Urgent', g => g.urgent], calm: ['Not urgent', g => !g.urgent], short: ['Short term', g => g.term === 'short'], long: ['Long term', g => g.term === 'long'] };
  let goalsTab = 'goals';
  const goalsSeg = () => `<fieldset class="seg gtab"><legend class="sr">Show</legend>${[['goals', 'Goals'], ['debts', 'Debts and IOUs']].map(([v, n]) => `<label><input type="radio" name="gtab" value="${v}" ${goalsTab === v ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>`;
  function renderGoals() {
    if (goalsTab === 'debts') { renderDebts(); return; }
    const all = state.goals, open = all.filter(g => g.saved < g.target);
    const head = `<div class="title-row"><h2 class="title">Goals</h2>${all.length ? '<button type="button" class="text-btn" data-act="goal">Add goal</button>' : ''}</div>${goalsSeg()}`;
    if (!all.length) {
      $('goals').innerHTML = `<div class="page-head">${head}</div><section class="sec goal-none"><span class="goal-sign" aria-hidden="true">${sg('antswele', 96)}</span>
        <h3>Pick one thing to save for</h3><p>Name it, set the amount and the date. The app works out what to put aside each week.</p><button type="button" class="btn main wide" data-act="goal">Add a goal</button></section>`;
      return;
    }
    const sum = k => all.reduce((n, g) => n + g[k], 0), saved = sum('saved'), target = sum('target'), week = B.goalsWeek(all, Date.now());
    const pct = Math.min(100, Math.floor((saved / target) * 100)), left = open.reduce((n, g) => n + g.target - g.saved, 0);
    const fit = B.goalOrder(all).filter(GOAL_FILTERS[goalFilter][1]), now = fit.filter(g => g.saved < g.target), done = fit.filter(g => g.saved >= g.target);
    $('goals').innerHTML = `<div class="page-head">${head}
        <p class="lab">Saved so far</p><p class="figure">${cash(saved)}</p>${strokes(pct)}<div class="split"><span>${pct}% of ${cash(target)}</span><span>${left ? `${cash(left)} to go` : 'All of it'}</span></div></div>
      ${week ? `<section class="sec"><div class="week"><p>Put aside this week</p><p class="week-sum">${cash(week)}</p>${open.length > 1 ? '<button type="button" class="btn" data-act="share-goals">Share it out</button>' : ''}</div></section>` : ''}
      <section class="sec">
        ${all.length > 1 ? `<div class="chip-cats" role="group" aria-label="Show">${Object.entries(GOAL_FILTERS).map(([k, [name, fits]]) => `<button type="button" class="chip-cat" data-act="goal-filter" data-k="${k}" aria-pressed="${k === goalFilter}">${name}<b>${all.filter(fits).length}</b></button>`).join('')}</div>` : ''}
        <div class="goal-list">${now.map(goalCard).join('')}${!fit.length ? '<p class="card pad help">No goal has this label.</p>' : ''}</div></section>
      ${done.length ? `<section class="sec"><div class="sec-head"><h3>Reached</h3></div><div class="card">${done.map(goalRow).join('')}</div></section>` : ''}`;
  }
  function goalCard(g) {
    const pct = Math.min(99, Math.floor((g.saved / g.target) * 100)), pace = B.goalPace(g, Date.now());
    const says = pace.per === 'late' ? 'The date has passed' : pace.per ? `${money(pace.amount)} a ${pace.per}, by ${shortDay(g.by)}` : 'No date set';
    return `<article class="card goal"><button type="button" class="goal-open" data-act="open-goal" data-id="${esc(g.id)}">
        <span class="goal-name">${sign('antswele', g.urgent ? 'orange' : 'purple')}<span><b>${esc(g.name)}</b><small>${says}</small></span>${line('right', 16)}</span>
        <span class="goal-sum"><b>${cash(g.saved)}</b><span>of ${cash(g.target)}</span></span>${strokes(pct)}${g.urgent || g.term ? goalTags(g) : ''}</button>
      <button type="button" class="btn" data-act="goal-move" data-sign="1" data-id="${esc(g.id)}" aria-label="Put money aside for ${esc(g.name)}">Put aside</button></article>`;
  }
  const strokes = pct => { const n = 36, full = pct >= 100 ? n : Math.min(n - 1, Math.ceil((pct / 100) * n)); return `<div class="strokes" role="img" aria-label="${pct} percent saved">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}"${i < full ? ' class="full"' : ''}></i>`).join('')}</div>`; };

  function safeSheet() {
    const t = B.total(state), x = B.safeToday(state, state.plan, Date.now());
    const row = (a, b, c) => `<div${c ? ' class="end"' : ''}><dt>${a}</dt><dd>${b}</dd></div>`;
    const says = !x.known ? 'Set the balance on one of your wallets and this fills in.'
      : x.short ? `You are ${cash(x.short)} below what you keep aside.`
      : x.over ? `You are ${cash(x.over)} over today.${x.tomorrow === null ? '' : ` Tomorrow it is ${cash(x.tomorrow)}.`}`
      : x.spent ? `${cash(x.spent)} of today's ${cash(x.perDay)} is spent.` : 'Nothing spent yet today.';
    openSheet('Safe to spend today', `<div class="stack">
      <div class="big-amt"><p class="figure">${x.known ? cash(x.left) : cash(null)}</p><p class="because">${says}</p></div>
      <div class="nwomu" aria-hidden="true"></div>
      ${x.known ? `<dl class="card pad sum">${row('You have', cash(t.value))}${row('Keep aside', cash(-state.plan.keep))}${row('Lasts until', shortDay(x.until))}${row('Safe each day', cash(x.perDay), true)}</dl>` : ''}
      <button type="button" class="btn main wide" data-act="plan">Change this</button></div>`);
  }

  const ORD = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  function planSheet() {
    const p = state.plan || { day: 0, keep: '' };
    openSheet('Safe to spend', `<form id="planForm" class="stack" novalidate>
      <label class="field"><span>When do you get paid?</span><select class="in" id="pDay"><option value="0">End of the month</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${p.day === i + 1 ? 'selected' : ''}>The ${ORD(i + 1)}</option>`).join('')}</select></label>
      <label class="field"><span>Keep aside for rent, bills and savings (${SIGN()})</span><input class="in" id="pKeep" type="text" inputmode="decimal" placeholder="0.00" value="${p.keep ? typedOf(p.keep) : ''}" autocomplete="off"></label>
      <dl class="card pad sum" id="planSum" aria-live="polite"></dl>
      <p class="help">When a bill you kept money for is paid, lower the amount here.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save</button>${state.plan ? '<button type="button" class="btn danger wide" data-act="plan-off">Turn this off</button>' : ''}</form>`);
    const show = () => {
      const keep = $('pKeep').value.trim() ? inCedis(plainAmount($('pKeep').value)) : 0;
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
    const keep = raw ? keptOr($('pKeep'), (state.plan || {}).keep, plainAmount(raw)) : 0;
    if (isNaN(keep)) { formError('Enter the amount as a number, like 800.'); $('pKeep').focus(); return; }
    state.plan = { day: +$('pDay').value, keep };
    save(); closeSheet(); go('home'); toast('Saved');
  }

  const sym = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ad-${name}"></use></svg>`;
  const sign = (name, colour) => `<span class="sign ${colour}">${sym(name)}</span>`;
  const mark = () => '<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><use href="#mark"></use></svg>';

  // ---- The comb: one stroke for each stretch of time, tall where money went out ----
  let comb = { span: '1M', bins: [], at: -1 };
  const SPANS = { '1W': ['Last 7 days', 28], '1M': ['Last 30 days', 30], '3M': ['Last 3 months', 90], '1Y': ['Last 12 months', 52] };
  function combBins() {
    const n = SPANS[comb.span][1], end = nextDay(Date.now()), bins = [];
    for (let i = n; i > 0; i--) {
      if (comb.span === '1W') { const d = shiftDays(end, -Math.ceil(i / 4)), q = (4 - (i % 4)) % 4; bins.push({ from: d + q * 6 * 3600000, v: 0 }); }
      else bins.push({ from: shiftDays(end, comb.span === '1Y' ? -7 * i : -i), v: 0 });
    }
    B.inRange(state, bins[0].from, end).forEach(t => {
      let i = bins.length - 1;
      while (i > 0 && bins[i].from > t.when) i--;
      bins[i].v += spentOn(t);
    });
    return bins;
  }
  function combName(b) {
    if (comb.span === '1W') return `${dayName(b.from)}, ${['night', 'morning', 'afternoon', 'evening'][Math.floor(new Date(b.from).getHours() / 6)]}`;
    return comb.span === '1Y' ? `Week from ${shortDay(b.from)}` : dayName(b.from);
  }
  function combSays() {
    const b = comb.bins[comb.at];
    $('combName').textContent = b ? combName(b) : `Went out, ${SPANS[comb.span][0].toLowerCase()}`;
    $('combSum').innerHTML = cash(b ? b.v : comb.bins.reduce((n, x) => n + x.v, 0));
    $('comb').setAttribute('aria-valuenow', comb.at + 1);
    $('comb').setAttribute('aria-valuetext', `${$('combName').textContent}, ${$('combSum').textContent}`);
  }
  function drawComb(grow) {
    comb.bins = combBins();
    comb.at = -1;
    const max = Math.max(1, ...comb.bins.map(b => b.v));
    // The square root keeps small days visible next to a rent day.
    $('comb').innerHTML = comb.bins.map((b, i) => `<i class="${b.v ? 'has' : ''}"><b style="--i:${i};--h:${b.v ? (20 + Math.sqrt(b.v / max) * 76).toFixed(1) : 11}%"></b></i>`).join('');
    $('comb').setAttribute('aria-valuemax', comb.bins.length);
    $('comb').classList.toggle('grow', !!grow);
    combSays();
  }
  function holdComb(i) {
    comb.at = Math.max(0, Math.min(comb.bins.length - 1, i));
    $('comb').classList.remove('grow');
    $('comb').classList.add('held');
    [...$('comb').children].forEach((e, x) => {
      const near = Math.exp(-((x - comb.at) ** 2) / 7);
      e.classList.toggle('on', x === comb.at);
      e.firstChild.style.setProperty('--m', (comb.bins[x].v ? 0.8 + 0.2 * near : 1 + 0.5 * near).toFixed(3));
    });
    combSays();
  }
  function dropComb() {
    if (comb.at < 0 || !$('comb')) return;
    comb.at = -1;
    $('comb').classList.remove('held');
    [...$('comb').children].forEach(e => e.classList.remove('on'));
    combSays();
  }

  let combDrawn = false;
  // Home answers one question: where do I stand? The balance and what it means, this month in and out, the wallets, the latest entries.
  function renderHome() {
    const t = B.total(state);
    const now = Date.now();
    const reading = smsStatus() === 'granted' && state.sync.since !== null;
    const known = a => B.balanceOf(state, a.id).value !== null;
    const accounts = [...visibleAccounts().filter(known), ...visibleAccounts().filter(a => !known(a))];
    const m = readMonth(now);
    const recent = [...state.txs].sort(B.order).reverse().slice(0, 5);
    const hr = new Date(now).getHours();
    const hello = hr < 12 ? 'Maakye' : hr < 17 ? 'Maaha' : 'Maadwo';
    const safe = state.plan && B.safeToday(state, state.plan, now);
    const mon = MONTHS[new Date(now).getMonth()];
    const owing = state.debts.some(d => B.debtLeft(d) > 0), worth = B.netWorth(state);
    const lia = B.liabilities(state), due = B.dueSoon(state, now);

    $('home').innerHTML = `
      <div class="top"><span class="brand">${mark()}<span>Sikakwan</span></span>
        <div class="top-right">${reading ? `<button type="button" class="ghost${sync.busy ? ' spin' : ''}" data-act="check" ${sync.busy ? 'disabled' : ''} aria-label="${sync.busy ? `Reading messages, ${sync.read} so far` : `Checked ${state.sync.ranAt ? clock(state.sync.ranAt) : 'never'}. Check messages again`}">${sg('akoben', 22)}</button>` : ''}
        <button type="button" class="ghost eye" data-act="hide-money" aria-pressed="${hideMoney}" aria-label="Hide amounts">${sg(hideMoney ? 'nku-shut' : 'nku', 25)}</button>
        <button type="button" class="ghost" data-act="go" data-view="settings" aria-label="Settings">${sg('sesa', 25)}</button></div></div>
      <div class="hero">
        <div class="hero-lab"><h2>Total balance</h2>${profiles.list.length > 1 ? `<button type="button" class="text-btn prof" data-act="profiles" aria-label="Profile: ${esc(profile().name)}. Switch profile">${esc(profile().name)}</button>` : ''}</div>
        <p class="total${hideMoney ? ' masked' : ''}${t.known && Math.abs(t.value) >= 1e6 ? ' long' : ''}" id="total">${t.known ? bigMoney(t.value, 4) : cash(null)}</p>
        <p class="hero-says"><span lang="ak">${hello}</span>, ${esc(greetingName())} ${esc(m.says)}</p>
        ${owing ? `<button type="button" class="worth" data-act="go-debts"><span>Net worth after debts</span><b>${hideMoney ? veil(3) : cash(worth.value)}</b></button>` : ''}
        <button type="button" class="safe-line" data-act="${state.plan ? 'safe' : 'plan'}">${sign('eban', 'blue')}<span>${!safe ? 'Work out what is safe to spend today' : safe.known ? `Safe to spend today <b>${safe.over || safe.short ? 'nothing more' : hideMoney ? veil(3) : cash(safe.left)}</b>` : 'Set a balance to see what is safe to spend'}</span>${line('right', 16)}</button>
      </div>
      <section class="sec pulse" aria-label="${mon} so far">
        <button type="button" class="pulse-half in" data-act="ledger-type" data-type="income"><span>Income</span><b>${hideMoney ? veil(3) : cash(m.income)}</b></button>
        <button type="button" class="pulse-half out" data-act="ledger-type" data-type="expense"><span>Expenses</span><b>${hideMoney ? veil(3) : cash(m.spent)}</b></button>
      </section>
      ${smsCard()}
      ${!native() && !state.txs.length ? `<section class="sec"><div class="ask stack"><h3>Try Sikakwan</h3><p>Load sample Ghana MoMo, bank, cash and goal data to explore the app, or add your own entries right away. On iPhone Safari, tap <b>Share &rarr; Add to Home Screen</b> to install.</p><button type="button" class="btn main wide" data-act="load-demo">Load sample Ghana data</button></div></section>` : ''}
      ${cashHtml(now)}
      ${noticesHtml()}
      <section class="sec">
        <div class="sec-head"><h3>Wallets</h3><button type="button" class="text-btn" data-act="new-acc">Add wallet</button></div>
        ${accounts.length || lia.length ? `<div class="strip">${accounts.map(walletCard).join('')}${lia.map(loanCard).join('')}</div>` : `<p class="card pad help">${state.accounts.length ? 'Every wallet is hidden. Show them again in Settings.' : 'No wallets. Add one to log money again.'}</p>`}
      </section>
      ${due.length ? `<section class="sec stack">${due.slice(0, 2).map(({ debt: d, days }) => `<button type="button" class="safe-line due${days < 0 ? ' late' : ''}" data-act="open-debt" data-id="${esc(d.id)}">${sign(d.type === 'payable' ? 'zegbagba' : 'gui', days < 0 ? 'orange' : 'blue')}<span>${esc(d.counterparty)} <b>${hideMoney ? veil(3) : cash(B.debtLeft(d))}</b> ${esc(dueWords(days, d.type))}</span>${line('right', 16)}</button>`).join('')}</section>` : ''}
      <section class="sec">
        <div class="sec-head"><h3>Latest</h3>${recent.length ? '<button type="button" class="text-btn" data-act="go" data-view="ledger">See all →</button>' : ''}</div>
        ${recent.length ? `<div class="card open-list">${recent.map(x => txRow(x, true)).join('')}</div>` : '<p class="card pad">Nothing here yet. The first alert or entry shows up here.</p>'}
      </section>
      ${state.txs.length && native() && !autoBackup().on ? `<section class="sec"><div class="ask stack"><h3>These records live on this phone only</h3><p>Lose the phone and they go with it. Pick a file on Google Drive or this phone, and the app keeps it up to date.</p><button type="button" class="btn wide" data-act="auto-on">Choose a backup file</button></div></section>` : ''}`;
    rollTotal(t.known ? t.value : null);
  }
  function walletCard(a) {
    const b = B.balanceOf(state, a.id);
    const asks = a.kind === 'cash' ? B.pots(state, Date.now()).filter(p => p.tx.acc === a.id).length : 0;
    return `<button type="button" class="wcard" data-act="open-acc" data-id="${esc(a.id)}" style="--c:${look(a).c}">
      ${badge(a, 18)}<span class="w-name">${esc(a.name)}</span>
      <span class="w-val">${b.value === null ? '<span class="todo">Set balance</span>' : bigMoney(b.value)}</span>${asks ? `<span class="dotnote">${asks} to explain</span>` : ''}</button>`;
  }

  // A loan shown with the wallets, with what is left as a balance below zero.
  function loanCard({ debt: d, value }) {
    const a = { name: d.counterparty, kind: 'other', provider: null };
    return `<button type="button" class="wcard owe" data-act="open-debt" data-id="${esc(d.id)}" style="--c:${look(a).c}">
      ${badge(a, 18)}<span class="w-name">${esc(d.counterparty)}</span><span class="w-val">${bigMoney(value)}</span><span class="dotnote">Loan</span></button>`;
  }

  // ---- The plus button ----
  function plusSheet() {
    const item = (attrs, s, name, says) => `<button type="button" ${attrs}>${s}<span><b>${name}</b><small>${says}</small></span></button>`;
    openSheet('Add', `<div class="menu">
      ${item('data-act="new-tx" data-kind="out"', sign('zegbagba', 'orange'), 'Money out', 'Something you paid for')}
      ${item('data-act="new-tx" data-kind="in"', sign('gui', 'green'), 'Money in', 'Pay, a gift, a refund')}
      ${item('data-act="add-cash"', sign('agaga', 'green'), 'Add cash', 'Tap your notes or use the calculator')}
      ${item('data-act="new-tx" data-kind="move"', sign('nkonson', 'blue'), 'Transfer', 'From one of your wallets to another')}
      ${item('data-act="paste-sheet"', sign('akoben', 'inky'), 'Paste an alert', 'Copy the message, and the app reads it')}
      ${item('data-act="debt"', sign('nkonson', 'orange'), 'Debt or IOU', 'Money you borrowed or lent')}
      ${item('data-act="goal"', sign('antswele', 'purple'), 'New goal', 'Something to save for')}</div>`);
  }

  // ---- First run ----
  let wheel = null;
  function hideWelcome() { $('welcome').hidden = true; $('welcome').innerHTML = ''; clearInterval(wheel); localStorage.setItem('sk_wel', '1'); }
  // Sign-up: once, on the first profile, for new and existing users alike.
  const signUpDue = () => profiles.active === 'main' && !localStorage.getItem('sk_signed');
  const smsWelcomeDue = () => native() && smsStatus() === 'ask' && state.sync.since === null && !localStorage.getItem('sk_wel');
  function setName(v) {
    if (profiles.active !== 'main') { if (v) profile().greet = v; else delete profile().greet; saveProfiles(); }
    else if (v) localStorage.setItem('sk_name', v); else localStorage.removeItem('sk_name');
  }
  // After sign-up: on to reading messages on the phone, or into the app.
  function signedUp() {
    localStorage.setItem('sk_signed', '1');
    if (smsWelcomeDue()) welcome(2); else { hideWelcome(); render(); }
  }
  async function saveSignUp() {
    const name = $('welName').value.trim().replace(/\s+/g, ' ');
    const a = $('welPin') ? $('welPin').value : '', b = $('welPin2') ? $('welPin2').value : '';
    const err = m => { const e = $('welErr'); e.textContent = m; e.hidden = false; };
    if (!name) { err('Type the name the app should call you.'); $('welName').focus(); return; }
    if (a || b) {
      if (!B.goodPin(a)) { err('The PIN is 4 digits.'); $('welPin').focus(); return; }
      if (a !== b) { err('The two PINs are not the same.'); $('welPin2').value = ''; $('welPin2').focus(); return; }
    }
    setName(name);
    if (a) {
      profile().pin = await B.makePin(a);
      saveProfiles();
      sessionStorage.setItem('sk_open', profile().id);
      guardScreen();
    }
    haptic('confirm');
    signedUp();
    toast(a ? `Welcome, ${name}. The app is locked with your PIN.` : `Welcome, ${name}`);
  }
  function welcome(step) {
    const w = $('welcome'), first = step === 1;
    if (step === 'me') {
      clearInterval(wheel);
      if (w.hidden) { w.hidden = false; w.innerHTML = '<div class="wel"><div class="wel-sky a"></div><div class="wel-sky b"></div><div class="wel-top"></div><div class="wel-body"></div></div>'; }
      const pinField = (id, label) => `<label class="field"><span>${label}</span><input class="in pin-in" id="${id}" type="password" inputmode="numeric" maxlength="4" autocomplete="off" pattern="[0-9]*"></label>`;
      w.querySelector('.wel').dataset.step = 'me';
      w.querySelector('.wel-top').innerHTML = `<div class="big-sign" aria-hidden="true">${sym('fihankra')}</div>`;
      w.querySelector('.wel-body').innerHTML = `<form id="welForm" class="wel-in" novalidate><h2 tabindex="-1">Make Sikakwan yours.</h2>
        <p>Your name stays on this ${native() ? 'phone' : 'device'}. A PIN keeps other people out of your records.</p>
        <label class="field"><span>Your name</span><input class="in" id="welName" maxlength="24" autocomplete="given-name" value="${esc(savedName())}"></label>
        ${B.canLock() ? `${pinField('welPin', 'PIN, 4 digits')}${pinField('welPin2', 'The PIN again')}<p class="help">The app asks for it when it opens and after a minute away. A PIN cannot be recovered: if you forget it, you erase the records and restore a backup. Leave it empty to open without one.</p>` : ''}
        <p class="err" id="welErr" role="alert" hidden></p>
        <button type="submit" class="btn main wide">Continue</button>
        <button type="button" class="btn wide" data-act="wel-later">Set it up later</button></form>`;
      w.querySelector('h2').focus();
      return;
    }
    clearInterval(wheel);
    if (w.hidden) { w.hidden = false; w.innerHTML = '<div class="wel"><div class="wel-sky a"></div><div class="wel-sky b"></div><div class="wel-top"></div><div class="wel-body"></div></div>'; }
    w.querySelector('.wel').dataset.step = step;
    w.querySelector('.wel-top').innerHTML = first ? `<div class="wheel" aria-hidden="true">${[['MoMo', line('phone', 24), 'orange'], ['Banks', line('bank', 24), 'purple'], ['Cash', sym('agaga'), 'green'], ['Goals', sym('antswele'), 'inky']].map(([n, i, c]) => `<div><span class="sign ${c}">${i}</span>${n}</div>`).join('')}</div>` : `<div class="big-sign" aria-hidden="true">${sym('eban')}</div>`;
    w.querySelector('.wel-body').innerHTML = first
      ? `<div class="wel-in"><h2 tabindex="-1">Your money sits in many places. See it in one.</h2><p>Sikakwan reads the MoMo and bank alerts on this phone and keeps the amount, the date and the balance.</p><button type="button" class="btn main wide" data-act="wel-next">Continue</button></div>`
      : `<div class="wel-in"><h2 tabindex="-1">Your messages stay on this phone.</h2><p>${native() ? 'The app has no internet access, so it cannot send them anywhere.' : 'Your records stay on this device and are never sent anywhere.'} Eban, the fence above, is the Akan sign for safety.</p><label class="field"><span>Start from</span><select class="in" id="welRange">${RANGES}</select></label><button type="button" class="btn main wide" data-act="wel-read">Read my messages</button><button type="button" class="btn wide" data-act="wel-skip">Not now</button></div>`;
    if (!first) { w.querySelector('h2').focus(); return; }
    const rows = [...w.querySelectorAll('.wheel div')];
    let at = 0;
    const put = (r, d) => { r.style.transform = `translateY(${d * 66}px) scale(${d ? .78 : 1})`; r.style.opacity = d === 0 ? 1 : Math.abs(d) > 1 ? 0 : .5; };
    const turn = () => rows.forEach((r, i) => {
      const d = ((i - at + rows.length + 1) % rows.length) - 1;
      // The word that left at the top goes round the back, then comes in from below.
      if (d === 1 && at) { r.style.transition = 'none'; put(r, 2); r.getBoundingClientRect(); r.style.transition = ''; }
      put(r, d === 2 ? -2 : d);
    });
    turn();
    if (!Fx.still()) wheel = setInterval(() => { at++; turn(); }, 1500);
  }

  // ---- Transactions ----
  const TYPES = [['all', 'All'], ['income', 'Income'], ['expense', 'Expenses'], ['transfer', 'Transfers'], ['debt', 'Debts']];
  function renderLedger() {
    const focused = document.activeElement && document.activeElement.id === 'q';
    $('ledger').innerHTML = `
      <div class="page-head"><h2 class="title">Activity</h2>
        <fieldset class="seg type-seg"><legend class="sr">Show</legend>${TYPES.map(([v, n]) => `<label><input type="radio" name="ltype" value="${v}" ${ledger.type === v ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
        ${monthBar()}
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
      .filter(t => ledger.type === 'all' || B.kindOf(t) === ledger.type)
      .filter(t => !q || [t.title, t.cat, Cats.groupOf(t.cat), t.ref, accName(t.acc), t.amount.toFixed(2), typedOf(t.amount)].join(' ').toLowerCase().includes(q))
      .sort(B.order).reverse();
    const days = {};
    list.forEach(t => (days[dayKey(t.when)] = days[dayKey(t.when)] || []).push(t));
    const all = B.flows(list);
    $('ledgerSum').innerHTML = list.length ? `<p class="lab">Went out${q || ledger.acc || ledger.type !== 'all' ? ', in this search' : ''}</p><p class="figure">${cash(all.spent)}</p><p class="because">${all.income ? `${cash(all.income)} came in.` : 'Nothing came in.'} ${plural(list.length, 'transaction')}.</p>` : '';

    const block = k => {
      const f = B.flows(days[k]);
      const parts = [f.income ? `in ${digits(f.income)}` : '', f.spent ? `out ${digits(f.spent)}` : ''].filter(Boolean).join(', ');
      return `<h3 class="day-head"><span>${dayName(days[k][0].when)}</span><span>${parts}</span></h3><div class="card">${days[k].map(t => txRow(t, false)).join('')}</div>`;
    };
    const empty = () => {
      if (!state.txs.length) return `<div class="card pad stack gap"><p>Nothing here yet. Every alert and entry will be listed by day.</p><button type="button" class="btn" data-act="new-tx">Add the first one</button></div>`;
      if (q || ledger.acc || ledger.type !== 'all') return `<div class="card pad stack gap"><p>No match in ${monthName(month)}. It may be in another month.</p><button type="button" class="btn" data-act="clear-filter">Show everything</button></div>`;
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
  function groupRow(g, totalSpent, of) {
    return `<button type="button" class="cat ins-cat" data-act="group" data-group="${esc(g.name)}"><span class="cat-tile" style="--k:${of[g.name] || 'var(--c-rest)'}">${line(catIcon(g.name), 18)}</span><span class="cat-nm">${esc(g.name)}</span><span class="cat-pc">${totalSpent ? percent((g.sum / totalSpent) * 100) : ''}</span><b class="cat-am">${digits(g.sum)}</b>${line('right', 16)}</button>`;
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
    if (t.dup || t.held || t.loanAsk) return 0;
    const fits = c => Cats.groupOf(c) === name && (!cat || c === cat);
    if (t.debt) return t.dir === 'out' && t.loanFee && fits(B.LOANFEE) ? t.loanFee : 0;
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
  const spentOn = t => (t.dup || t.held || t.loanAsk ? 0 : t.fee + (t.dir !== 'out' ? 0 : t.debt ? t.loanFee || 0 : t.cat !== B.OWN ? t.amount : 0));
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

  // The dial: comb strokes set in a ring. Each category gets strokes by its share, and at least one.
  const TEETH = 72;
  function ringChart(f, deltaTxt, deltaSub) {
    const of = colours(f.groups);
    const top = f.groups.slice(0, 5).map(g => ({ name: g.name, sum: g.sum, k: of[g.name] }));
    const rest = f.groups.slice(5);
    if (rest.length) top.push({ name: 'Rest', sum: rest.reduce((n, g) => n + g.sum, 0), k: 'var(--c-rest)' });
    const gaps = top.length > 1 ? top.length : 0, free = TEETH - gaps;
    top.forEach(s => { s.share = (s.sum / f.spent) * 100; s.n = Math.max(1, Math.round((s.share / 100) * free)); });
    let over = top.reduce((n, s) => n + s.n, 0) - free;
    while (over) { const s = over > 0 ? top.reduce((a, b) => (b.n > a.n ? b : a)) : top[0]; s.n -= Math.sign(over); over -= Math.sign(over); }
    let tooth = 0;
    const lines = top.map((s, i) => {
      s.first = tooth;
      const l = Array.from({ length: s.n }, (_, j) => `<line data-s="${i}" x1="160" y1="22" x2="160" y2="${52 - (j % 2 ? 7 : 0)}" style="--k:${s.k};--a:${(((tooth + j) / TEETH) * 360).toFixed(2)}deg;--i:${tooth + j}"/>`).join('');
      tooth += s.n + (gaps ? 1 : 0);
      s.last = tooth;
      return l;
    }).join('');
    slices = { list: top, at: -1, total: f.spent, delta: deltaTxt, deltaSub: deltaSub || '' };
    const grow = dialWas !== `${stat.from}/${stat.to}`;
    dialWas = `${stat.from}/${stat.to}`;
    return `<div class="dial${grow ? ' grow' : ''}" id="ringChart" role="slider" tabindex="0" aria-label="Where the money went" aria-valuemin="1" aria-valuemax="${top.length}">
      <svg class="teeth" viewBox="0 0 320 320" aria-hidden="true">${lines}</svg><div class="dial-mid" id="ringMid"></div></div>`;
  }
  let dialWas = '';
  function pickSlice(i) {
    const n = slices.list.length, all = $('ringChart').querySelectorAll('line');
    if (i >= 0) $('ringChart').classList.remove('grow');
    if (i < 0) {
      slices.at = -1;
      $('ringMid').innerHTML = `<span class="dh-lab">Went out</span><b class="dh-amt${slices.total >= 1e5 ? ' long' : ''}">${cash(slices.total)}</b>${slices.delta ? `<span class="dh-delta">${slices.delta}</span>` : ''}${slices.deltaSub ? `<span class="dh-sub">${esc(slices.deltaSub)}</span>` : ''}`;
      all.forEach(l => l.classList.remove('on', 'dim'));
      return;
    }
    slices.at = i % n;
    const s = slices.list[slices.at];
    $('ringMid').innerHTML = `<span class="dh-lab">${esc(s.name)}</span><b class="dh-amt${s.sum >= 1e5 ? ' long' : ''}">${cash(s.sum)}</b><span class="dh-sub">${percent(s.share)} of it</span>`;
    $('ringChart').setAttribute('aria-valuenow', slices.at + 1);
    $('ringChart').setAttribute('aria-valuetext', `${s.name}, ${money(s.sum)}, ${percent(s.share)}`);
    all.forEach(l => { l.classList.toggle('on', +l.dataset.s === slices.at); l.classList.toggle('dim', +l.dataset.s !== slices.at); });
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
    list.forEach(t => { if (t.dir === 'out' && counts(t) && !t.dup && !t.held && !t.loanAsk) { const p = people[t.title.toLowerCase()] = people[t.title.toLowerCase()] || { name: t.title, sum: 0, n: 0 }; p.sum += t.amount; p.n++; } });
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
    $('stats').innerHTML = `
      <div class="page-head"><h2 class="title">Spending</h2></div>
      <div class="page-head" style="padding-top:0">${periodBar()}</div>
      <section class="sec"><div class="card pad comb-card">
        <div class="comb-head"><span id="combName"></span><b id="combSum"></b></div>
        <div class="comb" id="comb" role="slider" tabindex="0" aria-label="Money that went out" aria-valuemin="1"></div>
        <div class="range" role="group" aria-label="How far back">${Object.keys(SPANS).map(k => `<button type="button" data-act="span" data-span="${k}" aria-pressed="${k === comb.span}" aria-label="${SPANS[k][0]}"><span>${k}</span></button>`).join('')}</div>
      </div></section>
      ${!f.spent ? `<section class="sec"><p class="card pad">${none}</p></section>${f.income ? inOut(f) : ''}` : `
      <section class="sec tight">${ringChart(f, pctDelta, deltaSub)}</section>
      <section class="sec tight">
        <div class="card">${f.groups.map(g => groupRow(g, f.spent, colour)).join('')}</div>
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
    drawComb(!combDrawn);
    if (!combDrawn) Fx.started.then(() => { combDrawn = true; if ($('comb')) drawComb(true); });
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
      r.blocked ? `<p>Your phone is blocking notifications from Sikakwan, so the reminder cannot show.</p><p class="help">Open the settings, allow notifications, then come back here.</p><button type="button" class="btn main wide" data-act="remind-allow">Open notification settings</button>${r.on ? '<button type="button" class="btn wide" data-act="remind-off">Turn the reminder off</button>' : ''}<input type="hidden" id="remindAt" value="${two(r.hour)}:${two(r.min)}">`
        : r.on ? `<p>You get one every day at ${two(r.hour)}:${two(r.min)}. It can come a few minutes late, because the phone saves battery.</p>${time}<button type="button" class="btn wide" data-act="remind-off">Turn off</button>`
          : `<p>One notification a day, so cash spending gets logged too. It never shows an amount.</p>${time}<button type="button" class="btn main wide" data-act="remind-on">Turn on</button>`}</div></section>`;
  }
  function reminderAnswered() {
    if (view === 'settings') render();
    const r = reminder();
    toast(r.on && !r.blocked ? `Reminder set for ${two(r.hour)}:${two(r.min)} every day` : 'The reminder is off, because notifications are not allowed');
  }
  function reminderTapped() { if (native() && native().takeOpenAdd && native().takeOpenAdd()) { go('home'); fromUnread = null; txSheet(null); } }

  // ---- Trusted senders ----
  const trustedSummary = () => {
    const off = state.trustedSenders.off.length, mine = state.trustedSenders.mine.length;
    return `${Sms.PROVIDERS.length - off} of ${Sms.PROVIDERS.length} known names${mine ? `, ${plural(mine, 'of your own', 'of your own')}` : ''}`;
  };
  function trustedSheet() {
    const row = p => `<label class="tick row-tick"><input type="checkbox" role="switch" data-trust="${esc(p.id)}" ${state.trustedSenders.off.includes(p.id) ? '' : 'checked'}><span>${esc(p.name)}</span></label>`;
    const group = (kind, name) => `<section><h3 class="sub-h">${name}</h3><div class="card pad">${Sms.PROVIDERS.filter(p => p.kind === kind).map(row).join('')}</div></section>`;
    openSheet('Trusted senders', `<div class="stack">
      <p>Sikakwan reads alerts only from these names. Texts from phone numbers are never read, because fake MoMo alerts come from those.</p>
      <section><h3 class="sub-h">Added by you</h3>
        <div class="card">${state.trustedSenders.mine.map(n => `<div class="row"><span class="row-main"><span class="row-name">${esc(n)}</span></span><button type="button" class="btn" data-act="drop-sender" data-name="${esc(n)}" aria-label="Remove ${esc(n)}">Remove</button></div>`).join('') || '<p class="pad help">None yet. Add a rural bank, credit union or savings app by the name its alerts come from.</p>'}</div>
        <form id="trustForm" class="stack gap" novalidate><label class="field"><span>Sender name, as it shows in your messages</span><input class="in" id="trustName" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="e.g. AsanteRB"></label>
        <p class="err" id="formErr" role="alert" hidden></p><button type="submit" class="btn wide">Add sender</button></form></section>
      ${group('momo', 'Mobile money and payment apps')}${group('bank', 'Banks and savings')}
      <p class="help">Switching a name off stops new alerts from it. What it already logged stays.</p></div>`);
  }
  function saveTrust() {
    const name = $('trustName').value.trim();
    const r = B.addSender(state, name);
    const why = { bad: 'Use the sender name: letters and numbers, 2 to 11 of them, not a phone number.', known: `${name} is already on the list below.`, dup: `${name} is already added.` }[r];
    if (why) { formError(why); $('trustName').focus(); return; }
    haptic('confirm');
    save(); trustedSheet(); render(); toast(`${name} is trusted. Its alerts are read from now on.`);
    runSync(true);
  }
  function setTrust(el) {
    B.trustProvider(state, el.dataset.trust, el.checked);
    const p = Sms.PROVIDERS.find(x => x.id === el.dataset.trust);
    haptic('tap');
    save(); render();
    toast(el.checked ? `${p.name} is read again` : `${p.name} is not read any more`);
    if (el.checked) runSync(true);
  }

  // ---- Reset ----
  const RESET_SAYS = {
    clear: ['Clear transactions, goals and debts', 'Every transaction, goal and debt goes. Wallets keep the balance they show now, and your name, rates and trusted senders stay. Alerts already read do not come back.'],
    all: ['Erase everything', `Every record, wallet, goal, debt and setting on this ${native() ? 'phone' : 'device'} goes, and the app starts again as new.${native() ? ' A backup file you chose stays where it is.' : ''}`]
  };
  function resetSheet(tier) {
    const many = profiles.list.length > 1;
    const [title, says] = tier === 'all' && many ? [`Erase ${profile().name}`, `Every record, wallet, goal and debt in ${profile().name} goes.${profiles.active === 'main' ? ' The profile stays, empty, and reads your messages again.' : ' The profile goes too.'}`] : RESET_SAYS[tier];
    openSheet(title, `<form id="resetForm" class="stack" novalidate data-tier="${tier}">
      <p>${esc(says)}</p>${tier === 'all' && many ? `<label class="tick"><input type="checkbox" id="resetEvery"><span>Erase every profile on this ${native() ? 'phone' : 'device'}</span></label>` : ''}
      <button type="button" class="btn main wide" data-act="backup">Download backup (.json)</button>
      <label class="field"><span>Type RESET to confirm</span><input class="in" id="resetWord" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn danger wide" id="resetGo" disabled>${title}</button></form>`);
  }
  function saveReset() {
    if ($('resetWord').value.trim() !== 'RESET') { formError('Type RESET in capitals to confirm.'); return; }
    haptic('confirm');
    if ($('resetForm').dataset.tier === 'all') {
      if (profiles.list.length === 1 || ($('resetEvery') && $('resetEvery').checked)) {
        Object.keys(localStorage).filter(k => k.startsWith('sk_')).forEach(k => localStorage.removeItem(k));
        sessionStorage.clear();
      } else eraseProfile(profiles.active);
      location.reload();
      return;
    }
    const n = B.clearRecords(state, Date.now());
    save(); closeSheet(); go('home');
    toast(`${plural(n, 'transaction')}, every goal and every debt cleared`);
  }

  // ---- Debts and IOUs ----
  let editingDebt = null, debtPreset = {};
  const debtById = id => B.debtOf(state, id);
  const daysTo = ms => { const d = new Date(Date.now()); return Math.round((new Date(new Date(ms).toDateString()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / DAY); };
  const dueWords = (days, type) => (days < 0 ? `${type === 'payable' ? 'was due' : 'was due back'} ${plural(-days, 'day')} ago` : days === 0 ? 'is due today' : days === 1 ? 'is due tomorrow' : `is due in ${days} days`);
  const dueText = d => (d.dueDate && B.debtLeft(d) > 0 ? capital(dueWords(daysTo(d.dueDate), d.type)) + '.' : '');
  const paidStrokes = pct => strokes(pct).replace('percent saved', 'percent paid');
  const accOptions = sel => visibleAccounts().map(a => `<option value="${esc(a.id)}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
  // "FIDO" from an alert becomes the lender's own name.
  const lenderName = title => { const p = Sms.providerForSender(title) || Sms.providerForBody(title); return p && p.loan ? p.name : title; };

  function renderDebts() {
    const all = state.debts, open = all.filter(d => B.debtLeft(d) > 0), done = all.filter(d => !(B.debtLeft(d) > 0));
    const head = `<div class="title-row"><h2 class="title">Debts</h2>${all.length ? '<button type="button" class="text-btn" data-act="debt">Add debt</button>' : ''}</div>${goalsSeg()}`;
    if (!all.length) {
      $('goals').innerHTML = `<div class="page-head">${head}</div><section class="sec goal-none"><span class="goal-sign" aria-hidden="true">${sg('nkonson', 96)}</span>
        <h3>Money you borrowed or lent</h3><p>A loan from Fido or a friend, or money you lent out. It is not income or spending, so it stays out of both, and you see what is left to pay.</p><button type="button" class="btn main wide" data-act="debt">Add a debt or IOU</button></section>`;
      return;
    }
    const w = B.netWorth(state);
    $('goals').innerHTML = `<div class="page-head">${head}
        <div class="pulse">
          <button type="button" class="pulse-half out" data-act="ledger-type" data-type="debt"><span>I owe</span><b>${hideMoney ? veil(3) : cash(w.owe)}</b></button>
          <button type="button" class="pulse-half in" data-act="ledger-type" data-type="debt"><span>Owed to me</span><b>${hideMoney ? veil(3) : cash(w.owed)}</b></button>
        </div>
        <p class="because">Net worth after debts: ${hideMoney ? veil(3) : cash(w.value)}. That is your wallets, plus what is owed to you, less what you owe.</p></div>
      ${open.length ? `<section class="sec"><div class="goal-list">${open.sort((a, b) => (a.dueDate || 9e15) - (b.dueDate || 9e15)).map(debtCard).join('')}</div></section>` : ''}
      ${done.length ? `<section class="sec"><div class="sec-head"><h3>Settled</h3></div><div class="card">${done.map(d => `<button type="button" class="row" data-act="open-debt" data-id="${esc(d.id)}"><span class="row-main"><span class="row-name">${esc(d.counterparty)}</span><span class="row-sub">${d.type === 'payable' ? 'You owed' : 'Owed to you'} ${esc(money(B.owedOn(d)))}</span></span>${line('right', 16)}</button>`).join('')}</div></section>` : ''}`;
  }
  function debtCard(d) {
    const owed = B.owedOn(d), pct = Math.min(99, Math.floor((d.paid / owed) * 100));
    return `<article class="card goal"><button type="button" class="goal-open" data-act="open-debt" data-id="${esc(d.id)}">
        <span class="goal-name">${sign(d.type === 'payable' ? 'zegbagba' : 'gui', d.type === 'payable' ? 'orange' : 'green')}<span><b>${esc(d.counterparty)}</b><small>${d.type === 'payable' ? 'You owe' : 'Owes you'}${d.dueDate ? ', ' + esc(dueWords(daysTo(d.dueDate), d.type)) : ''}</small></span>${line('right', 16)}</span>
        <span class="goal-sum"><b>${cash(B.debtLeft(d))}</b><span>left of ${cash(owed)}</span></span>${paidStrokes(pct)}</button>
      <button type="button" class="btn" data-act="debt-pay" data-id="${esc(d.id)}">${d.type === 'payable' ? 'Pay back' : 'Got some back'}</button></article>`;
  }
  function debtView(d) {
    if (!d) return;
    B.syncDebt(state, d);
    const owed = B.owedOn(d), left = B.debtLeft(d), pct = Math.min(100, Math.floor((d.paid / owed) * 100));
    const list = state.txs.filter(t => t.debt === d.id).sort(B.order).reverse();
    openSheet(d.counterparty, `<div class="stack">
      <div class="big-amt"><p class="lab">${d.type === 'payable' ? 'You owe' : 'Owed to you'}</p><p class="figure">${cash(left, true)}</p>
        <p class="because">${cash(d.paid, true)} of ${cash(owed, true)} paid back${d.interestFee ? `, with ${cash(d.interestFee, true)} of interest and fees on top of ${cash(d.principal, true)}` : ''}. ${dueText(d)}${d.status === 'settled' ? ' Settled.' : ''}</p></div>
      ${paidStrokes(pct)}
      ${list.length ? `<div class="card">${list.map(t => txRow(t, true)).join('')}</div>` : '<p class="card pad help">No money for it is logged in the app.</p>'}
      ${left > 0 ? `<button type="button" class="btn main wide" data-act="debt-pay" data-id="${esc(d.id)}">${d.type === 'payable' ? 'Log a repayment' : 'Log money paid back to you'}</button>` : ''}
      <button type="button" class="btn wide" data-act="debt-edit" data-id="${esc(d.id)}">Edit</button>
      ${left > 0 || d.settledByYou ? `<button type="button" class="btn wide" data-act="debt-settle" data-id="${esc(d.id)}">${d.settledByYou ? 'Open it again' : 'Mark as settled'}</button>` : ''}
      <button type="button" class="btn danger wide" data-act="debt-delete" data-id="${esc(d.id)}">Delete</button></div>`);
  }
  function debtSheet(d, preset) {
    const p = preset || {};
    const fromTx = p.tx && state.txs.find(t => t.id === p.tx);
    const type = d ? d.type : fromTx ? (fromTx.dir === 'in' ? 'payable' : 'receivable') : p.type || 'payable';
    editingDebt = d || null;
    debtPreset = p;
    openSheet(d ? 'Edit debt' : 'Debt or IOU', `<form id="debtForm" class="stack" novalidate data-type="${type}">
      ${d || fromTx ? '' : `<fieldset class="seg"><legend class="sr">Who owes</legend>${[['payable', 'I owe'], ['receivable', 'Owed to me']].map(([v, n]) => `<label><input type="radio" name="dType" value="${v}" ${v === type ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>`}
      <label class="field"><span>Lender or person</span><input class="in" id="dWho" maxlength="40" value="${esc(d ? d.counterparty : p.counterparty || '')}" placeholder="e.g. Fido, Auntie Ama" autocomplete="off"></label>
      <label class="field"><span>Amount lent</span><input class="in" id="dAmt" inputmode="decimal" autocomplete="off" value="${esc(d ? typedOf(d.principal) : p.principal ? typedOf(+p.principal) : '')}"></label>
      <label class="field"><span>Interest and fees on top, if any</span><input class="in" id="dFee" inputmode="decimal" autocomplete="off" value="${d && d.interestFee ? typedOf(d.interestFee) : ''}" placeholder="0.00"></label>
      <label class="field"><span>Due date, if there is one</span><input class="in" id="dDue" type="date" value="${d && d.dueDate ? dayKey(d.dueDate) : ''}"></label>
      ${d || fromTx ? '' : `<label class="field"><span>Wallet the money ${type === 'payable' ? 'went into' : 'came from'}</span><select class="in" id="dAcc">${accOptions((visibleAccounts()[0] || {}).id)}</select></label>
        <label class="tick"><input type="checkbox" id="dMoved" ${p.note ? '' : 'checked'}><span>Log the money moving now</span></label>`}
      <label class="tick" id="dWalletTick" ${type === 'payable' ? '' : 'hidden'}><input type="checkbox" id="dWallet" ${(d ? d.asLiabilityWallet : p.asLiabilityWallet) ? 'checked' : ''}><span>Show it with my wallets, as a balance below zero</span></label>
      <p class="help">${fromTx ? `${cash(fromTx.amount, true)} ${fromTx.dir === 'in' ? 'reached' : 'left'} ${esc(accName(fromTx.acc))}. It stops counting as ${fromTx.dir === 'in' ? 'income' : 'spending'}.` : 'Money borrowed is not income and money lent is not spending. Only interest and fees count, once they are paid.'}</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">${d ? 'Save' : 'Add debt'}</button></form>`);
  }
  function saveDebt() {
    const form = $('debtForm'), pick = sheet.querySelector('input[name="dType"]:checked');
    const type = pick ? pick.value : form.dataset.type;
    const old = editingDebt || {}, pre = debtPreset.principal;
    const amt = keptOr($('dAmt'), typeof old.principal === 'number' ? old.principal : pre, plainAmount($('dAmt').value));
    const fee = $('dFee').value.trim() ? keptOr($('dFee'), old.interestFee, plainAmount($('dFee').value)) : 0;
    if (!(amt > 0)) { formError('Type the amount lent, like 500 or 500.00.'); $('dAmt').focus(); return; }
    if (!(fee >= 0)) { formError('Interest and fees: type an amount, or leave it empty.'); $('dFee').focus(); return; }
    const o = { type, counterparty: $('dWho').value, principal: amt, interestFee: fee, dueDate: $('dDue').value ? new Date($('dDue').value + 'T12:00').getTime() : null, asLiabilityWallet: $('dWallet').checked };
    const undo = snapshot();
    if (editingDebt) {
      B.editDebt(state, editingDebt.id, o);
      save(); render(); debtView(editingDebt); toast('Saved', 'Undo', undo);
      return;
    }
    const p = debtPreset;
    const d = B.addDebt(state, { ...o, tx: p.tx, acc: $('dAcc') ? $('dAcc').value : null, moved: $('dMoved') ? $('dMoved').checked : false, when: Date.now() }, Date.now());
    if (p.note) B.dropLoanNote(state, p.note);
    haptic('confirm');
    save(); render(); debtView(d);
    toast(`${d.counterparty} is in your debts`, 'Undo', () => { undo(); closeSheet(); });
  }
  function payDebtSheet(d) {
    if (!d) return;
    editingDebt = d;
    const left = B.debtLeft(d);
    openSheet(d.type === 'payable' ? `Pay back ${d.counterparty}` : `${d.counterparty} paid back`, `<form id="payDebtForm" class="stack" novalidate>
      <label class="field"><span>Amount</span><input class="in" id="pAmt" inputmode="decimal" autocomplete="off" value="${left ? typedOf(left) : ''}"></label>
      <label class="field"><span>${d.type === 'payable' ? 'From wallet' : 'Into wallet'}</span><select class="in" id="pAcc">${accOptions(d.linkedWalletId)}</select></label>
      <label class="field"><span>Date</span><input class="in" id="pWhen" type="date" value="${dayKey(Date.now())}"></label>
      <p class="help">Anything past the ${cash(d.principal, true)} lent counts as ${d.type === 'payable' ? 'Loan Fees & Interest, under spending' : 'income'}. If an alert for it comes in, the two are joined.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Log it</button></form>`);
  }
  function savePayDebt() {
    const d = editingDebt, n = keptOr($('pAmt'), B.debtLeft(editingDebt), plainAmount($('pAmt').value));
    if (!(n > 0)) { formError('Type the amount, like 100 or 100.00.'); $('pAmt').focus(); return; }
    const day = $('pWhen').value, when = !day || day === dayKey(Date.now()) ? Date.now() : new Date(day + 'T12:00').getTime();
    const undo = snapshot();
    B.payDebt(state, d.id, { acc: $('pAcc').value, amount: n, when }, Date.now());
    haptic('confirm');
    save(); render(); debtView(d);
    toast(d.status === 'settled' ? `${d.counterparty} is settled` : `${money(B.debtLeft(d), true)} left`, 'Undo', () => { undo(); const back = debtById(d.id); if (back && sheet && sheet.open) debtView(back); });
  }
  // From an entry's type switch, or "Is this a loan?": a new debt, or a repayment of one that is open.
  function debtPick(t) {
    editing = t;
    const fits = state.debts.filter(d => B.debtLeft(d) > 0 && B.debtDir(d, 'pay') === t.dir);
    openSheet('Debt or IOU', `<div class="stack">
      <p>${cash(t.amount, true)} ${t.dir === 'in' ? 'reached' : 'left'} ${esc(accName(t.acc))}. What was it?</p>
      <div class="menu">
        <button type="button" data-act="debt-new-from">${sign(t.dir === 'in' ? 'gui' : 'zegbagba', t.dir === 'in' ? 'green' : 'orange')}<span><b>${t.dir === 'in' ? 'I borrowed it' : 'I lent it'}</b><small>A new debt ${t.dir === 'in' ? 'you owe' : 'owed to you'}</small></span></button>
        ${fits.map(d => `<button type="button" data-act="debt-link" data-id="${esc(d.id)}">${sign('nkonson', 'blue')}<span><b>${t.dir === 'out' ? `Paid back to ${esc(d.counterparty)}` : `${esc(d.counterparty)} paid me back`}</b><small>${cash(B.debtLeft(d), true)} left</small></span></button>`).join('')}
      </div></div>`);
  }
  function loanNoteSheet(n) {
    if (!n) return;
    const match = B.loanMatch(state, n);
    openSheet(n.name, `<div class="stack">
      <p>${esc(n.name)} says ${cash(n.amount, true)} ${n.dir === 'in' ? 'was lent to you' : 'was paid back'} on ${esc(moment(n.when))}.${match ? ` ${esc(accName(match.acc))} logged the same amount, so the debt is linked to that entry and counted once.` : ''}</p>
      <button type="button" class="btn main wide" data-act="loan-log" data-key="${esc(n.key)}">${n.dir === 'in' ? 'Log it as a loan' : 'Log it as a repayment'}</button>
      <button type="button" class="btn wide" data-act="loan-dismiss" data-key="${esc(n.key)}">Dismiss</button></div>`);
  }
  function logLoanNote(n) {
    const match = B.loanMatch(state, n);
    if (n.dir === 'in') { debtSheet(null, { note: n.key, tx: match && match.id, type: 'payable', principal: n.amount, counterparty: n.name, asLiabilityWallet: true }); return; }
    const d = state.debts.find(x => x.type === 'payable' && B.debtLeft(x) > 0 && x.counterparty.toLowerCase() === n.name.toLowerCase());
    if (match) { B.dropLoanNote(state, n.key); save(); debtPick(match); return; }
    if (d) { B.dropLoanNote(state, n.key); save(); payDebtSheet(d); $('pAmt').value = typedOf(n.amount); return; }
    toast(`Add the loan from ${n.name} first, then log this repayment on it.`);
  }

  // ---- Main currency ----
  const curPlural = c => ({ USD: 'US dollars', GBP: 'pounds', EUR: 'euros', NGN: 'naira', XOF: 'CFA francs', CNY: 'yuan' })[c] || 'cedis';
  const mainSays = () => { const m = state.main; return m.c === 'GHS' ? 'Ghana cedi' : m.mode === 'count' ? `${capital(B.CURRENCIES[m.c].name)}, counted as is` : `${capital(B.CURRENCIES[m.c].name)}, GH₵${m.r.toFixed(2)} for ${B.CURRENCIES[m.c].sign.trim()}${B.CURRENCIES[m.c].per.toLocaleString('en-GB')}`; };
  function mainSheet() {
    const m = state.main, opts = [['GHS', 'GH₵', 'Ghana cedi'], ...Object.entries(B.CURRENCIES).map(([k, x]) => [k, x.sign.trim(), capital(x.name)])];
    openSheet('Main currency', `<form id="mainForm" class="stack" novalidate>
      <fieldset><legend class="lab">Show my money in</legend><div class="picks">${opts.map(([k, sgn, n]) => `<label><input type="radio" name="mainCur" value="${k}" ${k === m.c ? 'checked' : ''}><span><b class="cur-s">${esc(sgn)}</b>${esc(n)}</span></label>`).join('')}</div></fieldset>
      <div id="mainMore"></div>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save</button></form>`);
    drawMain(m.mode);
  }
  function drawMain(mode) {
    const c = (sheet.querySelector('input[name="mainCur"]:checked') || {}).value || 'GHS';
    const box = $('mainMore');
    if (c === 'GHS') { box.innerHTML = '<p class="help">Every amount is in cedis, as your MoMo and bank alerts are.</p>'; return; }
    const x = B.CURRENCIES[c], m = state.main;
    const rate = $('mRate') ? $('mRate').value : m.c === c && m.r ? m.r.toFixed(2) : state.rates && state.rates[c] ? String(state.rates[c].r) : '';
    const pick = mode === 'count' ? 'count' : 'show';
    box.innerHTML = `<fieldset class="seg"><legend class="sr">How</legend>${[['show', 'Convert my cedis'], ['count', 'Count in it']].map(([v, n]) => `<label><input type="radio" name="mainMode" value="${v}" ${v === pick ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
      ${pick === 'show' ? `<label class="field"><span>GH₵ for ${perName(c)}</span><input class="in" id="mRate" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(rate)}"></label>
        <p class="help">Your records stay in cedis, as your alerts are. Every amount is shown in ${esc(curPlural(c))} at this rate, and what you type is in ${esc(curPlural(c))} too. Change the rate when it moves, or go back to cedis any time: nothing in your records changes.</p>`
        : `<p class="help">Nothing is converted: every amount keeps its number and shows ${esc(x.sign.trim())}. MoMo and bank alerts from Ghana are in cedis, so their numbers would be counted as ${esc(curPlural(c))}. Use this only if your money is not in cedis.</p>`}`;
  }
  function saveMain() {
    const c = sheet.querySelector('input[name="mainCur"]:checked').value;
    const mode = (sheet.querySelector('input[name="mainMode"]:checked') || {}).value || 'show';
    let next = { c: 'GHS', mode: 'show', r: 0 };
    if (c !== 'GHS' && mode === 'count') next = { c, mode: 'count', r: 0 };
    else if (c !== 'GHS') {
      const r = plainAmount($('mRate').value);
      if (!(r > 0)) { formError(`Enter how many cedis you get for ${perName(c)}, like ${c === 'NGN' || c === 'XOF' ? '9.50' : '15.60'}.`); $('mRate').focus(); return; }
      next = { c, mode: 'show', r };
      state.rates = { ...(state.rates || {}), [c]: { r, at: Date.now() } };
    }
    const undo = snapshot();
    state.main = B.readMain(next);
    haptic('confirm');
    save(); closeSheet(); render();
    toast(`Amounts are in ${curPlural(state.main.c)} now`, 'Undo', undo);
  }

  // ---- Profiles and the PIN ----
  function saveProfiles() { try { localStorage.setItem(PROF, JSON.stringify(profiles)); } catch { storageFull = true; } }
  const WAIT = 'sk_pinwait';
  const waits = () => { try { return JSON.parse(localStorage.getItem(WAIT)) || {}; } catch { return {}; } };
  const keepWaits = w => localStorage.setItem(WAIT, JSON.stringify(w));
  // The phone keeps a locked profile out of screenshots and the recent apps list.
  const guardScreen = () => { if (native() && native().setSecure) native().setSecure(!!profile().pin); };
  function profileSheet() {
    const row = p => `<button type="button" class="row" data-act="profile-to" data-id="${esc(p.id)}" ${p.id === profiles.active ? 'aria-current="true"' : ''}><span class="row-main"><span class="row-name">${esc(p.name)}</span><span class="row-sub">${[p.id === profiles.active ? 'Open now' : 'Tap to open', p.pin ? 'PIN' : '', p.id === 'main' && native() ? 'reads your messages' : ''].filter(Boolean).join(', ')}</span></span>${p.id === profiles.active ? '' : line('right', 16)}</button>`;
    openSheet('Profiles and PIN', `<div class="stack">
      <div class="card">${profiles.list.map(row).join('')}</div>
      <form id="profileForm" class="stack gap" novalidate><label class="field"><span>New profile</span><input class="in" id="profName" maxlength="24" autocomplete="off" placeholder="e.g. Business, Family"></label>
        <p class="err" id="formErr" role="alert" hidden></p><button type="submit" class="btn wide" ${profiles.list.length >= 8 ? 'disabled' : ''}>Add profile</button></form>
      <section><h3 class="sub-h">PIN for ${esc(profile().name)}</h3><div class="card pad stack">
        ${!B.canLock() ? '<p class="help">This browser cannot lock a profile.</p>' : profile().pin ? '<div class="btn-row"><button type="button" class="btn" data-act="pin-set">Change PIN</button><button type="button" class="btn" data-act="pin-off">Remove PIN</button></div>' : '<button type="button" class="btn main wide" data-act="pin-set">Lock with a PIN</button>'}
        <p class="help">The PIN is asked when the profile opens, and again after a minute away. It stops someone opening it on this ${native() ? 'phone' : 'device'}. It does not lock a backup file, and it cannot be recovered.</p></div></section>
      ${profiles.active === 'main' ? '' : `<button type="button" class="btn danger wide" data-act="reset" data-tier="all">Delete ${esc(profile().name)}</button>`}
      <p class="help">Each profile keeps its own wallets, entries, goals and debts.${native() ? ` Only ${esc(profiles.list[0].name)} reads your messages, so one alert never lands twice.` : ''}</p></div>`);
  }
  function saveProfile() {
    const p = B.addProfile(profiles, $('profName').value);
    if (!p) { formError(profiles.list.length >= 8 ? 'Eight profiles is the most.' : $('profName').value.trim() ? 'There is already a profile with that name.' : 'Give the profile a name.'); $('profName').focus(); return; }
    saveProfiles();
    haptic('confirm');
    profileSheet();
    toast(`${p.name} added. Tap it to open it.`);
  }
  function switchTo(id) {
    if (id === profiles.active) return;
    save();
    profiles.active = id;
    saveProfiles();
    sessionStorage.removeItem('sk_open');
    location.reload();
  }
  function eraseProfile(id) {
    localStorage.removeItem(B.profileKey(id));
    if (id === 'main') { ['sk_name', 'sk_signed', 'sk_akan_v2_tx', 'sk_akan_v2_goal'].forEach(k => localStorage.removeItem(k)); delete profiles.list[0].pin; } else B.removeProfile(profiles, id);
    const w = waits(); delete w[id]; keepWaits(w);
    saveProfiles();
    sessionStorage.removeItem('sk_open');
  }
  function pinSheet(mode) {
    const has = !!profile().pin;
    const field = (id, label) => `<label class="field"><span>${label}</span><input class="in pin-in" id="${id}" type="password" inputmode="numeric" maxlength="4" autocomplete="off" pattern="[0-9]*"></label>`;
    openSheet(mode === 'off' ? 'Remove the PIN' : has ? 'Change the PIN' : 'Lock with a PIN', `<form id="pinForm" class="stack" novalidate data-mode="${mode}">
      ${has ? field('pinOld', 'PIN now') : ''}${mode === 'off' ? '' : field('pinNew', 'New PIN, 4 digits') + field('pinTwo', 'The new PIN again')}
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">${mode === 'off' ? 'Remove the PIN' : 'Save the PIN'}</button></form>`);
  }
  async function savePin() {
    const mode = $('pinForm').dataset.mode, p = profile();
    if (p.pin && !(await B.pinMatches(p, $('pinOld').value))) { formError('That is not the PIN now.'); $('pinOld').value = ''; $('pinOld').focus(); return; }
    if (mode === 'off') { delete p.pin; saveProfiles(); guardScreen(); profileSheet(); toast(`${p.name} opens without a PIN now`); return; }
    const a = $('pinNew').value, b = $('pinTwo').value;
    if (!B.goodPin(a)) { formError('The PIN is 4 digits.'); $('pinNew').focus(); return; }
    if (a !== b) { formError('The two PINs are not the same.'); $('pinTwo').value = ''; $('pinTwo').focus(); return; }
    p.pin = await B.makePin(a);
    saveProfiles();
    sessionStorage.setItem('sk_open', p.id);
    guardScreen();
    haptic('confirm');
    profileSheet();
    toast(`${p.name} is locked with a PIN`);
  }
  let pinTyped = '', pinFor = null, pinBusy = false, pinTick = null, pinForgot = false;
  function lockScreen(p) {
    pinFor = p; pinTyped = ''; pinForgot = false;
    if (!$('lock')) document.body.insertAdjacentHTML('beforeend', '<div id="lock" role="dialog" aria-modal="true" aria-labelledby="lockTitle" hidden></div>');
    $('lock').hidden = false;
    [...document.body.children].forEach(c => { if (c.id !== 'lock') c.inert = true; });
    drawLock('');
  }
  function unlock() {
    $('lock').hidden = true;
    $('lock').innerHTML = '';
    [...document.body.children].forEach(c => { c.inert = false; });
    clearTimeout(pinTick);
  }
  function drawLock(msg) {
    clearTimeout(pinTick);
    const w = waits()[pinFor.id], wait = w && w.until > Date.now() ? Math.ceil((w.until - Date.now()) / 1000) : 0;
    const others = profiles.list.filter(p => p.id !== pinFor.id);
    const cowrie = on => `<svg viewBox="0 0 100 100" aria-hidden="true" class="${on ? 'on' : ''}"><use href="#mark"></use></svg>`;
    $('lock').innerHTML = pinForgot ? `<div class="lock-in stack">
      <h2 id="lockTitle">Forgot the PIN?</h2>
      <p>A PIN cannot be recovered, not even by Sikakwan. To use ${esc(pinFor.name)} again, erase it: its records go, and a backup you saved can be restored after.</p>
      <label class="field"><span>Type RESET to erase ${esc(pinFor.name)}</span><input class="in" id="lockWord" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <button type="button" class="btn danger wide" data-pin="erase">Erase ${esc(pinFor.name)}</button>
      <button type="button" class="btn wide" data-pin="back-to-pin">Back</button></div>` : `<div class="lock-in">
      <span class="lock-mark">${mark()}</span>
      <h2 id="lockTitle">${esc(profiles.list.length > 1 || !savedName() ? pinFor.name : `Welcome back, ${savedName()}`)}</h2>
      <p class="lock-dots" role="img" aria-label="${pinTyped.length} of 4 digits">${[0, 1, 2, 3].map(i => cowrie(i < pinTyped.length)).join('')}</p>
      <p class="lock-msg" role="alert">${esc(wait ? `Too many wrong tries. Wait ${wait} seconds.` : msg || 'Enter the PIN')}</p>
      <div class="keys pin-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-pin="${n}" ${wait ? 'disabled' : ''}>${n}</button>`).join('')}<span></span><button type="button" data-pin="0" ${wait ? 'disabled' : ''}>0</button><button type="button" data-pin="del" aria-label="Delete the last digit">${line('left', 22)}</button></div>
      ${others.length ? `<div class="lock-others">${others.map(p => `<button type="button" class="text-btn" data-pin="to:${esc(p.id)}">Open ${esc(p.name)}</button>`).join('')}</div>` : ''}
      <button type="button" class="text-btn" data-pin="forgot">Forgot the PIN?</button></div>`;
    if (wait) pinTick = setTimeout(() => drawLock(''), 1000);
  }
  async function pinKey(k) {
    if (pinBusy) return;
    if (k.startsWith('to:')) { switchTo(k.slice(3)); return; }
    if (k === 'forgot' || k === 'back-to-pin') { pinForgot = k === 'forgot'; drawLock(''); return; }
    if (k === 'erase') { if ($('lockWord').value.trim() !== 'RESET') { $('lockWord').focus(); return; } eraseProfile(pinFor.id); location.reload(); return; }
    const w = waits(), x = w[pinFor.id] || { fails: 0, until: 0 };
    if (x.until > Date.now()) return;
    haptic('tap');
    if (k === 'del') { pinTyped = pinTyped.slice(0, -1); drawLock(''); return; }
    if (pinTyped.length >= 4) return;
    pinTyped += k;
    drawLock('');
    if (pinTyped.length < 4) return;
    pinBusy = true;
    const ok = await B.pinMatches(pinFor, pinTyped);
    pinBusy = false;
    pinTyped = '';
    if (ok) { delete w[pinFor.id]; keepWaits(w); sessionStorage.setItem('sk_open', pinFor.id); haptic('confirm'); unlock(); return; }
    x.fails++;
    // Five tries, then a wait that doubles: 30 seconds, a minute, two, up to half an hour.
    if (x.fails >= 5) x.until = Date.now() + 30000 * 2 ** Math.min(6, x.fails - 5);
    w[pinFor.id] = x;
    keepWaits(w);
    drawLock(x.fails >= 5 ? '' : `Wrong PIN. ${plural(5 - x.fails, 'try', 'tries')} before a wait.`);
  }
  document.addEventListener('click', ev => { const b = ev.target.closest('#lock [data-pin]'); if (b && !b.disabled) pinKey(b.dataset.pin); });
  document.addEventListener('keydown', ev => {
    if (!$('lock') || $('lock').hidden || pinForgot) return;
    if (/^\d$/.test(ev.key)) { ev.preventDefault(); pinKey(ev.key); } else if (ev.key === 'Backspace') { ev.preventDefault(); pinKey('del'); }
  });
  // After a minute away, a locked profile asks again.
  let awayAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { awayAt = Date.now(); return; }
    if (profile().pin && awayAt && Date.now() - awayAt > 60000 && (!$('lock') || $('lock').hidden)) { sessionStorage.removeItem('sk_open'); lockScreen(profile()); }
  });

  // ---- Settings ----
  function renderSettings() {
    const st = smsStatus();
    const auto = autoBackup();
    const hidden = state.accounts.filter(a => a.hidden);
    const senders = Object.entries(state.newSenders);
    const chans = B.channels(state);
    const reading = st === 'granted' && state.sync.since !== null;

    $('settings').innerHTML = `
      <div class="page-head"><div class="title-row with-back"><button type="button" class="ghost" data-act="go" data-view="home" aria-label="Back to Home">${line('left', 24)}</button><h2 class="title">Settings</h2></div></div>
      ${smsCard()}${sync.error || storageFull ? noticesHtml() : ''}
      <section class="sec"><div class="sec-head"><h3>Messages</h3></div><div class="card pad stack">
        ${reading ? `<p>New MoMo and bank alerts are added each time you open the app, and right away while it is open.</p>
          <p class="help">${sync.busy ? `Reading messages, ${sync.read} so far` : `Last checked ${state.sync.ranAt ? moment(state.sync.ranAt) : 'never'}`}. Texts from ordinary phone numbers are never read, because fake MoMo alerts come from those.</p>
          <button type="button" class="btn wide" data-act="check" ${sync.busy ? 'disabled' : ''}>Check messages now</button>
          <details><summary>Read older messages</summary><div class="stack"><label class="field"><span>Start from</span><select class="in" id="range">${RANGES}</select></label><button type="button" class="btn" data-act="reread" ${sync.busy ? 'disabled' : ''}>Read from then</button><p class="help">Anything already logged is not added twice.</p></div></details>`
          : st === 'none' ? `<p class="help">${native() ? `Messages are read in ${esc(profiles.list[0].name)} only, so one alert never lands in two profiles. Here you can paste them.` : 'Messages are read in the Android app only. Here you can paste them.'}</p>` : '<p class="help">Off. Use the button above to turn it on, or paste alerts here.</p>'}
        <button type="button" class="btn wide" data-act="paste-sheet">Paste an alert</button>
      </div></section>
      ${chans.length ? `<section class="sec"><div class="sec-head"><h3>Where messages go</h3></div><div class="card">${chans.map(channelRow).join('')}</div><p class="help gap">Tap a sender to send its messages to another wallet, or to stop reading them.</p></section>` : ''}
      ${senders.length ? `<section class="sec"><div class="sec-head"><h3>Is this an account of yours?</h3></div><div class="card">${senders.map(([name, x]) => `<div class="row wrap"><span class="row-main"><span class="row-name">${esc(name)}</span><span class="row-sub">${x.count === 1 ? '1 message looks like a transaction' : `${x.count} messages look like transactions`}</span></span><span class="btn-row"><button type="button" class="btn" data-act="sender-yes" data-sender="${esc(name)}">Add it</button><button type="button" class="btn" data-act="sender-no" data-sender="${esc(name)}">No</button></span></div>`).join('')}</div></section>` : ''}
      ${state.unread.length ? `<section class="sec"><div class="sec-head"><h3>Could not be read</h3></div><p class="help under">These look like money moved, but the wording was unclear. Add them by hand or dismiss them.</p><div class="card">${[...state.unread].reverse().map(u => `<div class="row wrap"><span class="row-main"><span class="row-name">${esc(u.sender)}, ${esc(moment(u.when))}</span><span class="row-sub">${esc(native() ? native().smsBody(String(u.smsId)) || 'The message is no longer on this phone.' : '')}</span></span><span class="btn-row"><button type="button" class="btn" data-act="unread-add" data-key="${esc(u.key)}">Add by hand</button><button type="button" class="btn" data-act="unread-no" data-key="${esc(u.key)}">Dismiss</button></span></div>`).join('')}</div></section>` : ''}
      <section class="sec"><div class="card"><button type="button" class="row" data-act="main-cur"><span class="disc">${sg('nkyinkyim', 20)}</span><span class="row-main"><span class="row-name">Main currency</span><span class="row-sub">${esc(mainSays())}</span></span>${line('right', 16)}</button></div></section>
      <section class="sec"><div class="card"><button type="button" class="row" data-act="profiles"><span class="disc">${sg('kokloxo', 20)}</span><span class="row-main"><span class="row-name">Profiles and PIN</span><span class="row-sub">${esc(profile().name)}${profile().pin ? ', locked with a PIN' : ''}${profiles.list.length > 1 ? `, ${plural(profiles.list.length - 1, 'other')}` : ''}</span></span>${line('right', 16)}</button></div></section>
      <section class="sec"><div class="card"><button type="button" class="row" data-act="trusted"><span class="disc">${sg('eban', 20)}</span><span class="row-main"><span class="row-name">Trusted senders</span><span class="row-sub">${trustedSummary()}</span></span>${line('right', 16)}</button></div></section>
      <section class="sec"><div class="sec-head"><h3>Your name</h3></div><div class="card pad stack">
        <label class="field"><span>Shown in the greeting on Home</span><input class="in" id="userName" type="text" maxlength="40" placeholder="Nimpa" value="${esc(savedName())}" autocomplete="given-name"></label>
        <p class="help">Leave it empty to use Nimpa. Saved on this ${native() ? 'phone' : 'device'} only.</p>
      </div></section>
      <section class="sec"><div class="sec-head"><h3>Appearance</h3></div><div class="card pad stack">
        <div class="seg" role="radiogroup" aria-label="Appearance">${[['auto', 'Auto'], ['day', 'Light'], ['dusk', 'Dark']].map(([v, t]) => `<label><input type="radio" name="sky" value="${v}" ${skyChoice() === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        <p class="help">Auto follows your phone's light and dark theme.</p></div></section>
      <section class="sec"><div class="card"><button type="button" class="row" data-act="signs"><span class="disc">${sg('adinkrahene', 20)}</span><span class="row-main"><span class="row-name">What the symbols mean</span><span class="row-sub">Akan, Ga and Ewe</span></span>${line('right', 16)}</button></div></section>
      ${reminderHtml()}
      ${state.myCats.length ? `<section class="sec"><div class="sec-head"><h3>Your own categories</h3></div><div class="card">${state.myCats.map(c => `<div class="row"><span class="row-main"><span class="row-name">${esc(c.name)}</span><span class="row-sub">${esc(c.group)}</span></span><button type="button" class="btn" data-act="drop-cat" data-cat="${esc(c.name)}" aria-label="Remove ${esc(c.name)}">Remove</button></div>`).join('')}</div><p class="help gap">If you remove one, its entries keep the name and count under Other.</p></section>` : ''}
      <section class="sec"><div class="sec-head"><h3>Backup</h3></div><div class="card pad stack">
        ${auto.on ? `<p>Backing up to <b>${esc(auto.name || 'your file')}</b>${auto.place ? ` on ${esc(auto.place)}` : ''}.</p>
          ${auto.ok ? `<p class="help">Last saved ${auto.at ? esc(moment(auto.at)) : 'never'}. It updates after every change.</p>` : `<p class="err" role="alert">The last backup did not save. The file may have been moved or deleted. Choose a new one.</p>`}
          <div class="btn-row"><button type="button" class="btn" data-act="auto-on">Choose another file</button><button type="button" class="btn" data-act="auto-off">Stop</button></div>`
          : native() && profiles.active === 'main' ? `<p>Pick a file once, on Google Drive or this phone. The app updates it after every change.</p><button type="button" class="btn main wide" data-act="auto-on">Choose a backup file</button>` : ''}
        <div class="btn-row"><button type="button" class="btn" data-act="backup">Save a copy now</button><button type="button" class="btn" data-act="restore">Restore a backup</button></div>
        <p class="help">Restoring adds what is missing and removes nothing. The file is not locked, so anyone who opens it can read it.</p>
        <button type="button" class="text-btn" data-act="csv">Export a spreadsheet (CSV)</button>
      </div></section>
      ${hidden.length ? `<section class="sec"><div class="sec-head"><h3>Hidden wallets</h3></div><div class="card">${hidden.map(a => `<div class="row"><span class="row-main"><span class="row-name">${esc(a.name)}</span></span><span class="btn-row"><button type="button" class="btn" data-act="show-acc" data-id="${esc(a.id)}" aria-label="Show ${esc(a.name)}">Show</button><button type="button" class="btn danger" data-act="ask-delete-acc" data-id="${esc(a.id)}" aria-label="Delete ${esc(a.name)}">Delete</button></span></div>`).join('')}</div></section>` : ''}
      ${state.closed.length ? `<section class="sec"><div class="sec-head"><h3>Deleted wallets</h3></div><div class="card">${[...state.closed].reverse().map(c => `<div class="row"><span class="row-main"><span class="row-name">${esc(c.name)}</span><span class="row-sub">${c.provider || c.sender || (c.routes || []).length ? 'Its messages are ignored' : 'Cash withdrawals are not added to it'}</span></span><button type="button" class="btn" data-act="back-acc" data-id="${esc(c.id)}" aria-label="Bring back ${esc(c.name)}">Bring back</button></div>`).join('')}</div><p class="help gap">Bringing one back reads its messages again. What you typed by hand does not return.</p></section>` : ''}
      <section class="sec"><div class="sec-head"><h3>Reset app data</h3></div><div class="card pad stack">
        <p class="help">Both ask you to save a backup first and to type RESET. Neither can be undone.${profiles.list.length > 1 ? ` They change ${esc(profile().name)} only.` : ''}</p>
        <button type="button" class="btn wide" data-act="reset" data-tier="clear">Clear transactions, goals and debts</button>
        <button type="button" class="btn danger wide" data-act="reset" data-tier="all">${profiles.list.length > 1 ? `Erase ${esc(profile().name)}` : 'Erase everything'}</button>
      </div></section>
      <section class="sec"><div class="about">${mark()}<p class="help">Sikakwan means money's road. The shell is a cowrie, once money here: the word cedi comes from sedie, its Akan name. The buttons are Akan, Ga and Ewe symbols.<br>Sikakwan ${VERSION}</p></div></section>
      <input type="file" id="restoreFile" accept=".json,application/json" hidden aria-label="Backup file">`;
  }

  const RENDER = { home: renderHome, ledger: renderLedger, goals: renderGoals, stats: renderStats, settings: renderSettings };
  function render() {
    RENDER[view]();
    if (inGroup && $('groupList')) fillGroup();
    if (inWho !== null && $('whoList')) fillWho();
    const asks = B.pots(state, Date.now()).length > 0, tab = document.querySelector('.tab[data-view="home"]');
    tab.classList.toggle('ping', asks);
    if (asks) tab.setAttribute('aria-label', 'Home, cash to explain'); else tab.setAttribute('aria-label', 'Home');
  }

  // ---- The sky: blue in light mode, sunset in dark mode, or whichever one you lock it to ----
  const night = matchMedia('(prefers-color-scheme: dark)');
  const skyChoice = () => localStorage.getItem('sk_sky') || 'auto';
  function paintSky() {
    const pick = skyChoice();
    const dusk = pick === 'dusk' || (pick === 'auto' && (native() && native().isNight ? native().isNight() : night.matches));
    document.documentElement.dataset.sky = dusk ? 'dusk' : 'day';
    // The bars around the page stay black until the start-up animation ends.
    if (native() && native().setSky) Fx.started.then(() => native().setSky(pick));
  }
  night.addEventListener('change', paintSky);

  // Tabs left to right, so a page slides in from the side it sits on.
  const PLACE = { home: 0, ledger: 1, goals: 2, stats: 3, settings: 4 };
  let settled = false;
  Fx.started.then(() => { settled = true; });
  // A page swap glides for 220 ms: a View Transition where the WebView has one, the .arrive slide where not, nothing when the phone asks for less motion.
  function go(v) {
    const from = view;
    view = v;
    if (inGroup || inWho !== null) { inGroup = null; inWho = null; closeSheet(); }
    const swap = () => {
      Object.keys(RENDER).forEach(k => { $(k).hidden = k !== view; });
      document.documentElement.dataset.view = view;
      document.querySelectorAll('.tab').forEach(b => { if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      render();
      window.scrollTo(0, 0);
    };
    const glide = settled && from !== v && !Fx.still();
    if (glide) document.documentElement.dataset.going = PLACE[v] < PLACE[from] ? 'back' : 'on';
    if (glide && document.startViewTransition) {
      // A quick second tap skips the first glide; that is expected, not an error.
      const vt = document.startViewTransition(swap);
      [vt.ready, vt.finished, vt.updateCallbackDone].forEach(p => p.catch(() => {}));
      return;
    }
    swap();
    if (glide) { $(v).classList.remove('arrive'); void $(v).offsetWidth; $(v).classList.add('arrive'); }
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
    hideWelcome();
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
    // Any app can hand text to this one, so a shared alert waits for you to look at it and tap Add.
    pasteSheet(text);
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
    exportCsv(B.inRange(state, from, to), `sikakwan_${when}.csv`);
  }
  function saveBackup() {
    const name = `sikakwan_backup_${stamp()}.json`;
    const text = B.toBackup(state, Date.now());
    if (native()) native().saveBackup(name, text); else webSave(name, text, 'application/json');
  }
  function restore(text) {
    const b = B.readBackup(text);
    if (!b) { toast('That file is not a Sikakwan backup. Nothing was changed.'); return; }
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
      state.txs.forEach(t => { if (t.dir === 'out' && counts(t) && t.cat !== 'Other' && t.when > Date.now() - 90 * DAY) used[t.cat] = (used[t.cat] || 0) + 1; });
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
    const past = t.catByYou || t.link || t.debt || t.cat === B.OWN ? null : B.suggestion(state, t.title, t.dir, t);
    const debt = t.debt && B.debtOf(state, t.debt);
    const debtSays = debt && (t.debtRole === 'pay' ? (debt.type === 'payable' ? 'Paying it back' : 'Paid back to you') : (debt.type === 'payable' ? 'The money you borrowed' : 'The money you lent'));
    const hint = past && past.cat !== t.cat ? past : null;
    const cashSide = [t, other].find(x => x && x.dir === 'in' && (B.account(state, x.acc) || {}).kind === 'cash');
    openSheet(other ? 'Transfer' : t.dir === 'in' ? 'Money in' : 'Money out', `<div class="stack">
      <div class="big-amt">${disc(t.cat, 26)}<p class="figure ${t.dir === 'in' && counts(t) ? 'money-in' : ''}">${t.dir === 'in' ? '+' : '−'}${cash(t.amount, true)}</p><p>${esc(t.title)}</p></div>
      ${t.held ? `<div class="ask stack warn"><h3>Check this alert before you act on it</h3><p>It says ${esc(accName(t.acc))} now holds ${cash(t.bal, true)}, but the wallet was at ${cash(t.heldFrom, true)} before it, so it does not add up. Fake "you have received" texts look like this. Check the balance in your wallet's own app or USSD menu, and send nothing back until you have.</p><button type="button" class="btn main wide" data-act="held-ok">It is real, count it</button><button type="button" class="btn danger wide" data-act="delete-tx">It is fake, delete it</button></div>` : ''}
      ${t.loanAsk ? `<div class="ask stack"><h3>Is this a loan?</h3><p>A loan is not ${t.dir === 'in' ? 'income' : 'spending'}. Logged as one, it shows what is left to pay, and only the interest counts as spending.</p><button type="button" class="btn main wide" data-act="debt-pick">Log it as a debt</button><button type="button" class="btn wide" data-act="not-loan">Not a loan</button></div>` : ''}
      <fieldset class="seg kind-seg"><legend class="sr">Type</legend>${[['expense', 'Expense'], ['income', 'Income'], ['transfer', 'Transfer'], ['debt', 'Debt']].map(([v, n]) => `<label><input type="radio" name="txKind" value="${v}" ${B.kindOf(t) === v ? 'checked' : ''} ${v === 'transfer' && state.accounts.length < 2 ? 'disabled' : ''}><span>${n}</span></label>`).join('')}</fieldset>
      <div class="nwomu" aria-hidden="true"></div>
      <dl class="card pad details">
        ${item('Account', accName(t.acc))}${item('Date', moment(t.when), how)}${debt ? item('Debt', debt.counterparty, debtSays) : item('Category', t.cat, t.autoCat && counts(t) ? 'Filled in for you, from what this name was before' : '')}${t.loanFee ? item(t.dir === 'out' ? 'Interest and fees in it' : 'Interest in it', money(t.loanFee, true), `Counted as ${t.dir === 'out' ? 'spending' : 'income'}`) : ''}${hint ? `<div class="hint-row">${hintHtml(hint)}</div>` : ''}
        ${other ? item(t.dir === 'in' ? 'Came from' : 'Went to', accName(other.acc)) : ''}${twin ? item('Counted once', `Also reported by ${accName(twin.acc)}`, 'Same amount at the same time') : ''}
        ${t.fx ? item('In the other currency', foreign(t.fx.c, t.fx.n), `At ${money(t.fx.r, true)} for ${perName(t.fx.c)}`) : ''}${t.fee ? item('Fee', money(t.fee, true)) : ''}${t.bal !== null && t.bal !== undefined ? item('Balance after', money(t.bal, true)) : ''}
        ${t.ref ? item('Reference', t.ref, '', true) : ''}${item('How it was added', from)}</dl>
      ${debt ? `<button type="button" class="btn wide" data-act="open-debt" data-id="${esc(debt.id)}">Open the debt</button>` : ''}
      ${t.smsId && native() ? '<button type="button" class="btn wide" data-act="show-msg">Show the message</button>' : ''}
      ${cashSide ? `<button type="button" class="btn main wide" data-act="pot" data-id="${esc(cashSide.id)}">What was this cash for?</button>` : ''}
      <button type="button" class="btn ${cashSide ? '' : 'main '}wide" data-act="edit-tx">Edit</button>
      ${twin || (other && other.src !== 'auto') ? `<button type="button" class="btn wide" data-act="apart">${twin ? 'Count them as two payments' : 'These are two separate payments'}</button>` : ''}
      ${t.via ? `<button type="button" class="btn wide" data-act="channel" data-key="${esc(t.via)}">Wrong wallet for this sender?</button>` : ''}
      <button type="button" class="btn danger wide" data-act="delete-tx">Delete</button></div>`);
  }

  function txSheet(tx, preset) {
    if (!state.accounts.length) { newAccSheet(''); toast('Add a wallet first'); return; }
    editing = tx || null;
    catByYou = false;
    cur = 'GHS';
    const kind = (preset && preset.kind) || 'out';
    const dir = kind === 'in' ? 'in' : 'out';
    const t = tx || { dir, acc: (view === 'ledger' && ledger.acc) || (visibleAccounts()[0] || state.accounts[0]).id, title: '', amount: '', when: Date.now(), cat: dir === 'in' ? 'Money received' : 'Other', ...(preset || {}) };
    const kinds = [['out', 'Money out'], ['in', 'Money in'], ['move', 'Transfer']];
    potFor = (preset && preset.from && state.txs.find(x => x.id === preset.from)) || null;
    const room = potFor ? B.pot(state, potFor).left : 0;
    openSheet(tx ? 'Edit transaction' : potFor ? 'What was it for?' : 'New transaction', `<form id="txForm" class="stack" novalidate>
      ${tx ? '' : `<fieldset${potFor ? ' hidden' : ''}><legend class="sr">What happened</legend><div class="seg">${kinds.map(([v, n]) => `<label><input type="radio" name="kind" value="${v}" ${v === kind ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>`}
      ${amountBox('fAmt', potFor ? `Amount, up to ${digits(room, true)}` : 'Amount', t.amount === '' ? '' : typedOf(t.amount), !tx && !potFor)}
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

  // ---- Other currencies ----
  let cur = 'GHS';
  const perName = c => { const x = B.CURRENCIES[c]; return x.per === 1 ? `1 ${x.name}` : `${x.per.toLocaleString('en-GB')} ${x.name}`; };
  const foreign = (c, n) => B.CURRENCIES[c].sign + plainDigits(n);
  function openCurrency() {
    const box = $('curBox'), b = sheet.querySelector('.cur-btn'), show = !box.querySelector('.cur-list');
    b.setAttribute('aria-expanded', show);
    drawCurrency(show);
    if (show) box.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  function drawCurrency(list) {
    const known = (state.rates || {})[cur], was = $('fRate') && $('fRate').dataset.cur === cur ? $('fRate').value : known ? String(known.r) : '';
    $('curBox').innerHTML = `${list ? `<div class="chip-cats cur-list" role="group" aria-label="Currency">${[['GHS', SIGN(), state.main.c === 'GHS' ? 'Cedi' : B.CURRENCIES[state.main.c].short], ...(state.main.c !== 'GHS' && !counted() ? [['CEDI', 'GH₵', 'Cedi']] : []), ...Object.entries(B.CURRENCIES).filter(([k]) => k !== state.main.c).map(([k, x]) => [k, x.sign.trim(), x.short])].map(([k, s, n]) => `<button type="button" class="chip-cat" data-act="cur" data-cur="${k}" aria-pressed="${k === cur}"><span class="cur-s">${s}</span> ${n}</button>`).join('')}</div>` : ''}
      ${cur === 'GHS' || cur === 'CEDI' ? '' : `<div class="rate"><label class="field"><span>${counted() ? SIGN() : 'GH₵'} for ${perName(cur)}</span><input class="in" id="fRate" data-cur="${cur}" type="text" inputmode="decimal" placeholder="0.00" autocomplete="off" value="${esc(was)}"></label>
        <p class="rate-says" id="rateSays" aria-live="polite"></p>${known ? `<p class="help">Your rate from ${shortDay(known.at)}. Change it if it moved.</p>` : `<p class="help">${native() ? 'The app has no internet, so it uses' : 'Your records stay on this device. The app uses'} the rate you type and remembers it.</p>`}</div>`}`;
    showRate();
  }
  function setCurrency(c) {
    cur = c;
    $('curSign').textContent = c === 'GHS' ? SIGN() : c === 'CEDI' ? 'GH₵' : B.CURRENCIES[c].sign.trim();
    const b = sheet.querySelector('.cur-btn');
    b.setAttribute('aria-label', `Currency, ${c === 'GHS' ? mainName() : c === 'CEDI' ? 'Ghana cedi' : B.CURRENCIES[c].name}`);
    b.setAttribute('aria-expanded', 'false');
    drawCurrency(false);
    if ($('fRate') && !$('fRate').value) $('fRate').focus(); else b.focus();
  }
  function showRate() {
    if (!$('rateSays')) return;
    const n = readAmount($('fAmt').value), r = plainAmount($('fRate').value);
    $('rateSays').innerHTML = n > 0 && r > 0 ? `That is ${cash(B.toCedis(cur, n, r), true)}` : `Type both amounts to see it in ${counted() ? 'cedis' : curPlural(state.main.c)}.`;
  }

  // ---- Add cash by tapping notes ----
  // Colour and Adinkra symbol of each note in the 2026 Heritage Series. Drawn, never photographed: the Bank of Ghana asks for written permission before its notes are pictured.
  const NOTES = [[200, 'adinkrahene'], [100, 'binkabi'], [50, 'fawohodie'], [20, 'dono'], [10, 'epa'], [5, 'neaonnim'], [2, 'nyamedua'], [1, 'bese']];
  const COINS = [2, 1, .5, .2, .1, .05];
  const isCoin = v => v[0] === 'c', worth = v => +v.slice(1), coinName = n => (n < 1 ? `${Math.round(n * 100)}p` : String(n));
  // Each piece keeps its own number, so a piece already on the pile is moved along and never drawn again.
  let hand = [], dealt = 0, typed = '', worked = false;
  // The notes and what was typed on the calculator make one total.
  const cashTotal = () => B.calcOn(handSum(), typed);
  const spaced = s => s.replace(/[+−×÷]/g, ' $& ').trim();
  const handSum = () => Math.round(hand.reduce((n, p) => n + worth(p.v), 0) * 100) / 100;
  const face = v => {
    const n = worth(v);
    if (isCoin(v)) return `<span class="coin${n >= 1 ? ` c${n}` : ''}"><b>${coinName(n)}</b></span>`;
    return `<span class="note n${n}"><span class="note-n"><small>GH₵</small>${n}</span>${sg(NOTES.find(x => x[0] === n)[1], 40)}</span>`;
  };
  function cashSheet(acc) {
    const purse = visibleAccounts().find(a => a.kind === 'cash') || visibleAccounts()[0];
    if (!purse) { newAccSheet(''); toast('Add a wallet first'); return; }
    hand = [];
    typed = '';
    worked = false;
    const keys = [['C', 'Clear'], ['back', 'Rub out'], ['÷', 'Divided by'], ['×', 'Times'], '7', '8', '9', ['−', 'Minus'], '4', '5', '6', ['+', 'Plus'], '1', '2', '3', ['=', 'Work it out'], '0', ['.', 'Point']];
    const pick = (v, label) => `<div class="pick-note"><button type="button" class="put" data-act="note" data-v="${v}" aria-label="Add ${label}">${face(v)}</button><span data-count="${v}"></span></div>`;
    openSheet('Add cash', `<form id="cashForm" class="stack" novalidate>
      <fieldset class="seg"><legend class="sr">Add with</legend><label><input type="radio" name="cashBy" value="notes" checked><span>Notes</span></label><label><input type="radio" name="cashBy" value="calc"><span>Calculator</span></label></fieldset>
      <div class="purse"><p class="lab" id="cashLab">In your hand</p><p class="figure"><span class="amt"><span class="cur">GH₵</span><span class="num" id="cashNum">0.00</span></span></p>
        <button type="button" class="pile" id="pile" data-act="note-back" disabled aria-label="Take the last one back"></button>
        <div class="slip" id="slip" hidden><small id="slipHand"></small><p id="slipSum" aria-live="polite"></p></div></div>
      <div class="keys" id="byCalc" role="group" aria-label="Calculator" hidden>${keys.map(k => { const [v, name] = [].concat(k); return `<button type="button" data-act="key" data-k="${v}"${name ? ` aria-label="${name}"` : ''}>${v === 'back' ? line('rub', 24) : v}</button>`; }).join('')}</div>
      <div class="stack" id="byNotes"><fieldset><legend class="lab">Notes</legend><div class="notes">${NOTES.map(([n]) => pick('n' + n, `${n} cedi note`)).join('')}</div></fieldset>
      <fieldset><legend class="lab">Coins</legend><div class="coins">${COINS.map(n => pick('c' + n, n < 1 ? `${Math.round(n * 100)} pesewa coin` : `${n} cedi coin`)).join('')}</div></fieldset></div>
      <fieldset><legend class="lab">Into</legend>${accPicks('cashAcc', acc || purse.id)}</fieldset>
      <fieldset><legend class="lab">What are you doing?</legend><div class="seg"><label><input type="radio" name="cashHow" value="got" checked><span>I received it</span></label><label><input type="radio" name="cashHow" value="count"><span>Counting it</span></label></div>
        <p class="help gap" id="cashHelp"></p></fieldset>
      <label class="field" id="wFrom"><span>Who is it from? You can leave this empty</span><input class="in" id="cFrom" maxlength="80" autocomplete="off"></label>
      <div class="foot"><p class="err" id="formErr" role="alert" hidden></p><button type="submit" class="btn main wide" id="cashGo"></button></div></form>`);
    sheet.querySelectorAll('input[name="cashHow"], input[name="cashAcc"]').forEach(i => i.addEventListener('change', sayCash));
    sheet.querySelectorAll('input[name="cashBy"]').forEach(i => i.addEventListener('change', () => { formError(''); sayCash(); }));
    sayCash();
  }
  function sayCash() {
    const sum = cashTotal(), count = chosen('cashHow') === 'count', name = accName(chosen('cashAcc')), calc = chosen('cashBy') === 'calc', notes = plural(hand.length, 'piece');
    ['pile', 'byNotes'].forEach(id => { $(id).hidden = calc; });
    ['slip', 'byCalc'].forEach(id => { $(id).hidden = !calc; });
    $('cashLab').textContent = calc ? 'Total' : hand.length ? (typed ? `${notes}, then ${spaced(typed)}` : `${notes} in your hand`) : typed ? 'From the calculator' : 'In your hand';
    $('slipHand').textContent = hand.length ? `${notes}, ${money(handSum(), true)}` : '';
    $('slipSum').textContent = typed ? spaced(typed) : hand.length ? 'Add to it or take away' : 'Type an amount or a sum';
    $('slipSum').classList.toggle('none', !typed);
    $('slipSum').scrollLeft = 1e4;
    if (!isNaN(sum)) Fx.count($('cashNum'), sum, x => (x < 0 ? '−' : '') + plainDigits(x));
    $('wFrom').hidden = count;
    $('cashHelp').textContent = count ? `${name} is set to this total. Nothing is added to your income.` : 'Added as money in. Took it out of MoMo or the bank? Use Transfer, so it is not counted twice.';
    $('cashGo').textContent = isNaN(sum) ? 'Finish the sum' : sum < 0 ? 'Less than zero' : !(sum > 0) ? (calc ? 'Type an amount to start' : 'Tap a note to start') : count ? `Set ${name} to ${money(sum, true)}` : `Put ${money(sum, true)} in ${name}`;
  }
  function drawPile(tapped) {
    const pile = $('pile'), show = hand.slice(-7), old = new Map([...pile.children].filter(e => !e.gone).map(e => [+e.dataset.k, e]));
    show.forEach((p, i) => {
      let e = old.get(p.k);
      old.delete(p.k);
      const isNew = !e;
      if (isNew) {
        e = document.createElement('span');
        e.className = 'lay';
        e.dataset.k = p.k;
        e.innerHTML = `<span class="lay-in" style="transform:rotate(${(p.k * 37) % 9 - 4}deg)">${face(p.v)}</span>`;
      }
      e.style.setProperty('--i', i - (show.length - 1) / 2);
      if (!isNew) return;
      pile.insertBefore(e, [...pile.children].find(x => +x.dataset.k > p.k) || null);
      if (tapped) Fx.fly(tapped, e.firstElementChild); else Fx.appear(e);
    });
    old.forEach(e => { e.gone = true; Fx.vanish(e); });
  }
  function drawHand(v, tapped) {
    const n = hand.filter(p => p.v === v).length, s = sheet.querySelector(`[data-count="${v}"]`), b = s.querySelector('b');
    $('pile').disabled = !hand.length;
    if (!n) s.textContent = '';
    else if (b) { b.textContent = n; b.parentNode.setAttribute('aria-label', `Take one back, ${n} added`); }
    else { s.innerHTML = `<button type="button" class="less" data-act="note-off" data-v="${v}" aria-label="Take one back, ${n} added"><b>${n}</b>${line('minus', 14)}</button>`; Fx.appear(s.firstElementChild); }
    drawPile(tapped);
    formError('');
    sayCash();
  }
  function pressKey(k) {
    haptic('tap');
    // After =, a number starts a new sum and a sign carries on from the answer.
    if (worked && /[\d.]/.test(k)) typed = '';
    worked = k === '=';
    const last = typed.match(/[\d.]*$/)[0];
    if (k === 'C') typed = '';
    else if (k === 'back') typed = typed.slice(0, -1);
    else if (k === '=') {
      const r = cashTotal(), own = /^[+−×÷]/.test(typed);
      if (isNaN(r)) { formError('That sum does not work out. Check the signs.'); return; }
      const n = own ? Math.round((r - handSum()) * 100) / 100 : B.calcOn(0, typed);
      typed = !n ? '' : (n < 0 ? '−' : own ? '+' : '') + Math.abs(n);
    } else if (/[+−×÷]/.test(k)) {
      const t = typed.replace(/[+−×÷]?\.?$/, '');
      // With nothing there yet, a sign has nothing to work on.
      if (t || hand.length) typed = t + k;
    } else if (last.replace('.', '').length >= 9 || typed.length >= 40) return;
    else if (k === '.') { if (!last.includes('.')) typed += last ? '.' : '0.'; }
    else typed = last === '0' ? typed.slice(0, -1) + k : typed + k;
    formError('');
    sayCash();
  }
  function putNote(e) {
    hand.push({ k: ++dealt, v: e.dataset.v });
    drawHand(e.dataset.v, e.firstElementChild);
  }
  function takeNote(v) {
    let at = hand.length - 1;
    while (v && at >= 0 && hand[at].v !== v) at--;
    if (at < 0) return;
    const gone = hand.splice(at, 1)[0].v;
    drawHand(gone);
    // Its minus button may be gone now, so the focus goes to the note itself.
    if (v && !hand.some(p => p.v === gone)) sheet.querySelector(`.put[data-v="${gone}"]`).focus({ preventScroll: true });
  }
  function saveCash() {
    const sum = cashTotal(), id = chosen('cashAcc'), a = B.account(state, id), was = a && a.check;
    if (isNaN(sum)) { formError('That sum does not work out. Check the signs.'); return; }
    if (sum < 0) { formError('That comes to less than zero. Take away less.'); return; }
    if (!sum) { formError(chosen('cashBy') === 'calc' ? 'Type an amount first.' : 'Tap the notes you have first.'); return; }
    haptic('confirm');
    if (chosen('cashHow') === 'count') {
      B.setBalance(state, id, sum, Date.now());
      save(); closeSheet(); render();
      toast(`${a.name} set to ${money(sum, true)}`, 'Undo', () => { a.check = was; save(); render(); });
      return;
    }
    const tx = B.addManual(state, { kind: 'in', acc: id, amount: sum, title: $('cFrom').value.trim() || 'Cash received', cat: 'Money received', when: Date.now() });
    save(); closeSheet(); render();
    toast(`${money(sum, true)} put in ${a.name}`, 'Undo', () => { state.txs = state.txs.filter(t => t !== tx); save(); render(); });
  }

  // ---- What the symbols mean ----
  const SIGNS = [
    ['Akan', 'Adinkra', 'ak', [['sankofa', 'Sankofa', 'Go back and get it', 'Activity and history'], ['tabono', 'Tabono', 'The paddle: strength and persistence', 'Add'], ['sesa', 'Sesa Wo Suban', 'Change your character', 'Settings'], ['akoben', 'Akoben', 'The war horn: a call to act', 'Check and paste messages'], ['nkonson', 'Nkonsonkonson', 'The chain', 'Transfer'], ['eban', 'Eban', 'The fence: safety', 'Safe to spend'], ['nkyinkyim', 'Nkyinkyim', 'The twists on the way', 'Out this month']]],
    ['Ga', 'Samai', 'gaa', [['antswele', 'Antswele', 'The ladder', 'Goals']]],
    ['Ewe', 'Dzesiwo', 'ee', [['kokloxo', 'Kokloxɔ', 'The hen coop: a fowl is not shy of its own home', 'Home'], ['agaga', 'Agaga lolo', 'The big cowry: value', 'Cash'], ['gui', 'Gui', 'The gourd: looks plain, proves useful', 'Money in'], ['zegbagba', 'Zegbagbã', 'The broken pot: whoever fetches water breaks one', 'Money out'], ['gomekadi', 'Gomekaɖi', 'The lantern: light on a thing', 'Stats'], ['nku', 'Ŋku kple alɔ̃', 'The eye and its brow', 'Hide amounts']]]
  ];
  function signsSheet() {
    openSheet('What the symbols mean', `<div class="stack">${SIGNS.map(([who, name, lang, list]) => `<section><h3 class="sub-h">${who} <span class="soft">${name}</span></h3><div class="card">${list.map(([id, n, means, where]) => `<div class="row"><span class="disc">${sg(id, 22)}</span><span class="row-main"><span class="row-name" lang="${lang}">${n}</span><span class="row-sub">${means}</span></span><span class="sign-for">${where}</span></div>`).join('')}</div></section>`).join('')}</div>`);
  }

  function saveTx() {
    const typed = readAmount($('fAmt').value), rate = cur === 'GHS' || cur === 'CEDI' ? 0 : plainAmount($('fRate').value);
    const amount = cur === 'GHS' ? keptOr($('fAmt'), editing && editing.amount, typed) : cur === 'CEDI' ? typed : rate > 0 && typed > 0 ? B.toCedis(cur, typed, rate) : 0;
    const kind = editing ? editing.dir : document.querySelector('input[name="kind"]:checked').value;
    const title = $('fTitle').value.trim();
    if (!(typed > 0)) { formError('Enter an amount above 0, like 25 or 25.50.'); $('fAmt').focus(); return; }
    if (!(amount > 0)) { formError(rate > 0 ? 'That is less than one pesewa.' : `Enter how many ${counted() ? curPlural(state.main.c) : 'cedis'} you get for ${perName(cur)}.`); $('fRate').focus(); return; }
    if (kind !== 'move' && !title) { formError('Say what it was for. One word is enough.'); $('fTitle').focus(); return; }
    if (potFor && amount > B.pot(state, potFor).left) { formError(`There is ${money(B.pot(state, potFor).left, true)} left of that cash. Enter that or less.`); $('fAmt').focus(); return; }
    if (kind === 'move' && picked('acc') === picked('to')) { formError('That moves money to where it already is. Choose two different accounts.'); return; }
    if (!$('fDate').value) { formError('Choose a date.'); $('fDate').focus(); return; }
    let when = new Date(`${$('fDate').value}T${$('fTime').value || '12:00'}`).getTime();
    // The form has no seconds. An entry for this minute happened now, so it counts after a balance set moments ago.
    if (!editing && Math.floor(when / 60000) === Math.floor(Date.now() / 60000)) when = Date.now();

    let note = 'Saved';
    if (!editing) {
      const made = B.addManual(state, { kind, acc: picked('acc'), to: picked('to'), amount, title, cat: picked('cat'), when, ...(potFor ? { from: potFor.id } : {}) });
      if (cur !== 'GHS' && cur !== 'CEDI') { made.fx = { c: cur, n: typed, r: rate }; state.rates = { ...state.rates, [cur]: { r: rate, at: Date.now() } }; }
      if (fromUnread) dropUnread(fromUnread);
    } else {
      const t = editing;
      const cat = picked('cat');
      const other = t.link && state.txs.find(x => x.id === t.link);
      if (amount !== t.amount) delete t.fx;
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
      <div class="acc-card" style="--c:${k.c};--on:${k.on}">
        <p>${KINDS[a.kind]}${a.tail ? ` •••• ${esc(a.tail)}` : ''}</p><p class="figure">${cash(b.value)}</p><p class="from">${esc(basisText(b))}</p></div>
      ${actions([a.kind === 'cash' ? ['agaga', 'Add cash', `data-act="add-cash" ${at}`] : ['gui', 'Money in', `data-act="new-tx" data-kind="in" ${at}`], ['zegbagba', 'Money out', `data-act="new-tx" data-kind="out" ${at}`], ['nkonson', 'Transfer', `data-act="new-tx" data-kind="move" ${at}`], ['sankofa', 'History', `data-act="acc-txs" ${mine.length ? '' : 'disabled'}`]])}
      ${hasTwoSims(a) ? `<div class="ask stack"><p>Alerts for ${esc(a.name)} arrive on ${B.simsSeen(state, a.id).length} SIMs. Two wallets need two balances.</p><div class="btn-row"><button type="button" class="btn" data-act="split">Split by SIM</button><button type="button" class="btn" data-act="one-wallet">It is one wallet</button></div></div>` : ''}
      ${mine.length ? `<div class="card">${mine.slice(0, 3).map(t => txRow(t, true, true)).join('')}</div>` : ''}
      ${feeds.length ? `<section><h3 class="sub-h">Its messages come from</h3><div class="card">${feeds.map(channelRow).join('')}</div></section>` : ''}
      <form id="accForm" class="card pad stack" novalidate>
        <label class="field"><span>Name</span><input class="in" id="aName" maxlength="40" value="${esc(a.name)}" autocomplete="off"></label>
        <label class="field"><span>Correct the balance now (${SIGN()})</span><input class="in" id="aBal" type="text" inputmode="decimal" placeholder="Leave empty to keep it" autocomplete="off"></label>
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
    const value = raw ? inCedis(plainAmount(raw.replace(/^[-−]/, ''))) * (minus ? -1 : 1) : null;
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
        <label class="field"><span>Balance now (${SIGN()}), if you know it</span><input class="in" id="aBal" type="text" inputmode="decimal" autocomplete="off"></label>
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
        ${strokes(pct)}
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
      <div class="two"><label class="field"><span>Target (${SIGN()})</span><input class="in" id="gTarget" type="text" inputmode="decimal" value="${v.target === '' ? '' : typedOf(v.target)}"></label><label class="field"><span>Saved so far (${SIGN()})</span><input class="in" id="gSaved" type="text" inputmode="decimal" value="${v.saved === '' ? '' : typedOf(v.saved)}"></label></div>
      <label class="field"><span>When do you want it? Leave empty if there is no date</span><input class="in" id="gBy" type="date" min="${dayKey(nextDay(Date.now()))}" value="${v.by ? dayKey(v.by) : ''}"></label>
      <fieldset><legend class="lab">How urgent is it?</legend>${pick('gUrgent', [['1', 'Urgent'], ['0', 'Not urgent']], v.urgent ? '1' : '0')}</fieldset>
      <fieldset><legend class="lab">Short or long term?</legend>${pick('gTerm', [['short', 'Short term'], ['long', 'Long term']], v.term || 'short')}<p class="help gap" id="gTermHelp">With a date, anything over a year away is set to long term. You can change it.</p></fieldset>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save goal</button>${g ? `<button type="button" class="btn danger wide" data-act="goal-off" data-id="${esc(g.id)}">Remove goal</button>` : ''}</form>`);
  }
  function saveGoal() {
    const name = $('gName').value.trim();
    const was = goalOf($('goalForm').dataset.id) || {};
    const target = keptOr($('gTarget'), was.target, plainAmount($('gTarget').value));
    const saved = $('gSaved').value.trim() ? keptOr($('gSaved'), was.saved, plainAmount($('gSaved').value)) : 0;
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
    const n = inCedis(readAmount($('gAmt').value));
    if (!(n > 0)) { $('shareSum').innerHTML = '<p class="help">Enter an amount to see who gets what.</p>'; return; }
    const { parts, rest } = B.shareOut(state.goals, n, Date.now());
    $('shareSum').innerHTML = parts.map(p => `<div><dt>${esc(goalOf(p.id).name)}</dt><dd>${cash(p.amount, true)}</dd></div>`).join('') + (rest ? `<div class="end"><dt>Left over, every goal is full</dt><dd>${cash(rest, true)}</dd></div>` : '');
  }
  function saveShare() {
    const n = inCedis(readAmount($('gAmt').value));
    if (!(n > 0)) { formError('Enter an amount above 0, like 25 or 25.50.'); $('gAmt').focus(); return; }
    const undo = snapshot(), now = Date.now();
    const { parts } = B.shareOut(state.goals, n, now);
    parts.forEach(p => B.moveGoal(goalOf(p.id), p.amount, now));
    save(); closeSheet(); render();
    const full = parts.map(p => goalOf(p.id)).filter(g => g.saved >= g.target);
    toast(full.length ? `Shared. ${full.map(g => g.name).join(' and ')} reached` : `Shared between ${plural(parts.length, 'goal')}`, 'Undo', undo);
  }

  function goalWon(g) {
    openSheet('Goal reached', `<div class="won stack">${mark()}
      <div class="card pad"><p class="figure">${cash(g.target, true)}</p><p class="says">${esc(g.name)}: you have all of it.</p>
      <p class="because">You put it aside bit by bit. Now it is a decision, not a wish.</p></div>
      <button type="button" class="btn main wide" data-act="close">Done</button>
      <button type="button" class="btn wide" data-act="goal">Set the next goal</button></div>`);
  }

  function saveGoalMove() {
    const n = inCedis(readAmount($('gAmt').value));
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
        <label class="field"><span>How much of it do you still have? (${SIGN()})</span><input class="in" id="pLeft" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00"></label>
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
    const id = $('potForm').dataset.id, raw = $('pLeft').value.trim(), n = raw ? inCedis(plainAmount(raw)) : NaN;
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
      <div class="picks">${list.map(a => `<label><input type="radio" name="tAcc" value="${esc(a.id)}"><span><i style="background:${look(a).c}"></i>${esc(a.name)}</span></label>`).join('')}${t.dir === 'out' ? B.liabilities(state).map(({ debt: d }) => `<label><input type="radio" name="tAcc" value="debt:${esc(d.id)}"><span><i style="background:${look({ name: d.counterparty, kind: 'other' }).c}"></i>${esc(d.counterparty)}, loan</span></label>`).join('') : ''}</div>
      ${named ? `<label class="tick"><input type="checkbox" id="tAlways"><span>Do this every time for ${esc(t.title)}</span></label>` : ''}
      <p class="help">It stops counting as ${t.dir === 'out' ? 'spending' : 'income'}. If the other wallet already logged it, the two are joined.</p>
      <p class="err" id="formErr" role="alert" hidden></p>
      <button type="submit" class="btn main wide">Save as a transfer</button></form>`);
  }
  function saveTransfer() {
    const to = chosen('tAcc');
    if (!to) { formError('Choose the other wallet.'); return; }
    const undo = snapshot();
    // Moving money to a loan shown as a wallet pays some of it back.
    if (to.startsWith('debt:')) {
      if (!B.linkDebt(state, editing, to.slice(5), 'pay')) { formError('This payment cannot go to that loan.'); return; }
      haptic('confirm'); save(); closeSheet(); render(); toast('Logged as a repayment', 'Undo', undo); return;
    }
    if ($('tAlways') && $('tAlways').checked) B.makeTransfer(state, editing, to, true); else B.setKind(state, editing, 'transfer', to);
    haptic('confirm');
    save(); closeSheet(); render();
    toast('Saved as a transfer', 'Undo', undo);
  }
  const KIND_SAYS = { income: 'Counted as income', expense: 'Counted as an expense' };
  function changeKind(kind) {
    haptic('tap');
    if (kind === 'transfer') { transferSheet(editing); return; }
    if (kind === 'debt') { debtPick(editing); return; }
    const undo = snapshot(), t = editing;
    if (!B.setKind(state, t, kind)) return;
    save(); render(); txView(t);
    toast(KIND_SAYS[kind], 'Undo', () => { undo(); const back = state.txs.find(x => x.id === t.id); if (back && sheet && sheet.open) txView(back); });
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

  // ---- Sample data, offered on the web app only ----
  function loadDemo() {
    const now = Date.now(), h = 3600000;
    const getOrAdd = (spec, bal) => {
      const a = state.accounts.find(x => (spec.provider ? x.provider === spec.provider : x.kind === spec.kind)) || B.addAccount(state, spec);
      B.setBalance(state, a.id, bal, now - 160 * DAY);
      return a;
    };
    const mtn = getOrAdd({ name: 'MTN MoMo', kind: 'momo', provider: 'mtn' }, 4470.29);
    const gcb = getOrAdd({ name: 'GCB Bank', kind: 'bank', provider: 'gcb' }, 3634.40);
    const tel = getOrAdd({ name: 'Telecel Cash', kind: 'momo', provider: 'telecel' }, 2584.50);
    const aff = getOrAdd({ name: 'Affinity Ghana', kind: 'momo', provider: 'affinity' }, 2349.92);
    const cashAcc = getOrAdd({ name: 'Cash', kind: 'cash' }, 480);
    const items = [
      [gcb, 'in', 4200, 'Salary & Freelance', 'Client Retainer', 2 * h],
      [mtn, 'out', 150, 'ECG light bill', 'ECG Prepaid Light', 4 * h],
      [tel, 'out', 324.5, 'Supermarket', 'Melcom Groceries', 22 * h],
      [mtn, 'out', 68, 'Waakye', 'Auntie Muni Waakye', 28 * h],
      [mtn, 'out', 125, 'Bolt, Uber & Yango', 'Bolt Airport City', 46 * h],
      [aff, 'out', 500, 'Susu', 'Monthly Susu', 54 * h],
      [mtn, 'out', 95, 'Data bundle', 'MTN Turbonet Data', 72 * h],
      [gcb, 'out', 154.4, 'Pharmacy & medicine', 'Ernest Chemists', 96 * h],
      [mtn, 'out', 208.14, 'Money for parents', 'Sent to Mum', 120 * h],
      [gcb, 'out', 220, 'Supermarket', 'Shoprite Accra Mall', 150 * h],
      [mtn, 'out', 171.65, 'Petrol & diesel', 'Goil Fuel Station', 180 * h],
      [cashAcc, 'out', 45, 'Food & Chop', 'Kenkey & Fried Fish', 18 * h],
      [mtn, 'out', 850, 'Supermarket', 'Nov Groceries', 36 * DAY],
      [gcb, 'out', 620, 'Rent', 'Oct Utilities', 65 * DAY],
      [mtn, 'out', 540, 'Food & Chop', 'Sep Chop & Dining', 95 * DAY],
      [tel, 'out', 410, 'Transport & Bolt', 'Aug Rides', 125 * DAY],
      [mtn, 'out', 310, 'Data bundle', 'Jul Data & Calls', 155 * DAY]
    ];
    items.forEach(([acc, kind, amount, cat, title, ago]) => B.addManual(state, { acc: acc.id, kind, amount, cat, title, when: now - ago }));
    state.rates = { ...(state.rates || {}), USD: { r: 15.6, at: now - 3 * h } };
    const usdTx = B.addManual(state, { acc: gcb.id, kind: 'out', amount: 156, cat: 'Subscriptions', title: 'Cloud Storage ($10)', when: now - 14 * h });
    usdTx.fx = { c: 'USD', n: 10, r: 15.6 };
    if (!state.plan) state.plan = { day: 28, keep: 3500 };
    if (!state.goals.length) {
      state.goals.push(
        { id: B.newId('g'), name: 'Rent Advance', target: 12000, saved: 7800, by: now + 95 * DAY, urgent: true, term: 'short', log: [{ when: now - 12 * DAY, amount: 1500 }, { when: now - 4 * DAY, amount: 800 }] },
        { id: B.newId('g'), name: 'Emergency Fund', target: 5000, saved: 3200, by: now + 180 * DAY, urgent: false, term: 'short', log: [{ when: now - 7 * DAY, amount: 500 }] },
        { id: B.newId('g'), name: 'New MacBook', target: 18000, saved: 4500, by: now + 420 * DAY, urgent: false, term: 'long', log: [{ when: now - 20 * DAY, amount: 1000 }] }
      );
    }
    save(); render(); toast('Sample Ghana data loaded. Clear it anytime in Settings.');
  }

  // ---- Actions ----
  const ACTIONS = {
    go: e => { if (e.dataset.view === 'ledger') month = startOfMonth(Date.now()); if (e.classList.contains('tab')) haptic('tap'); go(e.dataset.view); },
    close: closeSheet,
    'all-cats': () => { catFor = null; openCats(); },
    who: e => whoSheet(e.dataset.name),
    'who-sort': e => { whoSort = e.dataset.sort; renderLedgerBody(); $('ledgerBody').querySelector(`[data-sort="${whoSort}"]`).focus({ preventScroll: true }); },
    recat: e => { catFor = { name: inWho, dir: e.dataset.dir }; openCats(); },
    'take-hint': e => takeHint(e.dataset.cat),
    'close-cats': closeCats,
    'pick-cat': e => chooseCat(e.dataset.cat),
    check: () => runSync(true, true),
    plus: plusSheet,
    'add-cash': e => cashSheet(e.dataset.acc),
    note: putNote,
    key: e => pressKey(e.dataset.k),
    'note-off': e => takeNote(e.dataset.v),
    'note-back': () => takeNote(),
    'cur-open': openCurrency,
    cur: e => setCurrency(e.dataset.cur),
    signs: signsSheet,
    'goal-filter': e => { goalFilter = e.dataset.k; renderGoals(); const b = $('goals').querySelector(`[data-k="${goalFilter}"]`); if (b) b.focus({ preventScroll: true }); },
    safe: safeSheet,
    span: e => { comb.span = e.dataset.span; document.querySelectorAll('.range button').forEach(b => b.setAttribute('aria-pressed', String(b === e))); drawComb(true); },
    'wel-next': () => welcome(signUpDue() ? 'me' : 2),
    'wel-later': signedUp,
    'wel-skip': hideWelcome,
    'wel-read': () => { wantedRange = $('welRange').value; native().askSms(); },
    'allow-sms': () => {
      wantedRange = $('firstRange').value;
      if (smsStatus() === 'granted') startReading(wantedRange); else native().askSms();
    },
    'app-settings': () => native().openAppSettings(),
    reread: () => startReading($('range').value),
    'paste-sheet': () => pasteSheet(''),
    'hide-money': () => { haptic('tap'); hideMoney = !hideMoney; localStorage.setItem('sk_hide', hideMoney ? '1' : '0'); render(); $('home').querySelector('.eye').focus(); },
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
    'clear-filter': () => { ledger.acc = ''; ledger.q = ''; ledger.type = 'all'; render(); },
    'ledger-type': e => { ledger = { ...ledger, type: e.dataset.type, acc: '', q: '' }; month = startOfMonth(Date.now()); go('ledger'); },
    'auto-on': () => native().linkAutoBackup('sikakwan_backup.json', B.toBackup(state, Date.now())),
    'auto-off': () => { native().unlinkAutoBackup(); render(); toast('Automatic backup stopped. The file is still there.'); },
    backup: saveBackup,
    restore: () => { if (native()) native().pickBackup(); else $('restoreFile').click(); },
    csv: () => exportCsv(state.txs, `sikakwan_${stamp()}.csv`),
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
    toast: () => { const f = toastAction; hideToast(); if (f) f(); },
    trusted: trustedSheet,
    'drop-sender': e => { const n = e.dataset.name; B.dropSender(state, n); save(); trustedSheet(); render(); toast(`${n} is not read any more`, 'Undo', () => { B.addSender(state, n); save(); render(); if (sheet && sheet.open && $('trustForm')) trustedSheet(); }); },
    reset: e => resetSheet(e.dataset.tier),
    debt: () => debtSheet(null, {}),
    'open-debt': e => debtView(debtById(e.dataset.id)),
    'debt-pay': e => payDebtSheet(debtById(e.dataset.id)),
    'debt-edit': e => debtSheet(debtById(e.dataset.id)),
    'debt-settle': e => { const d = debtById(e.dataset.id), undo = snapshot(); B.settleDebt(state, d.id, !d.settledByYou); save(); render(); debtView(d); toast(d.settledByYou ? `${d.counterparty} is settled` : `${d.counterparty} is open again`, 'Undo', undo); },
    'debt-delete': e => { const d = debtById(e.dataset.id), undo = snapshot(), n = B.removeDebt(state, d.id); save(); closeSheet(); render(); toast(`${d.counterparty} deleted${n ? `, with ${plural(n, 'entry', 'entries')} made for it` : ''}`, 'Undo', undo); },
    'debt-pick': () => debtPick(editing),
    'debt-new-from': () => { const t = editing; debtSheet(null, { tx: t.id, principal: t.amount, counterparty: lenderName(t.title), asLiabilityWallet: t.dir === 'in' && !!(Sms.providerForSender(t.title) || {}).loan }); },
    'debt-link': e => { const t = editing, undo = snapshot(); if (!B.linkDebt(state, t, e.dataset.id, 'pay')) return; haptic('confirm'); save(); render(); txView(t); toast('Logged as a repayment', 'Undo', () => { undo(); const back = state.txs.find(x => x.id === t.id); if (back && sheet && sheet.open) txView(back); }); },
    'not-loan': () => { const t = editing; B.notALoan(state, t); save(); render(); txView(t); toast(`Counted as ${t.dir === 'in' ? 'income' : 'spending'}. ${t.title} will not ask again.`); },
    'held-ok': () => { const t = editing; B.release(state, t); save(); render(); txView(t); toast(`Counted. ${accName(t.acc)} shows the balance from this alert.`); },
    'loan-note': e => loanNoteSheet(state.loanNotes.find(n => n.key === e.dataset.key)),
    'loan-log': e => { const n = state.loanNotes.find(x => x.key === e.dataset.key); if (n) logLoanNote(n); },
    'loan-dismiss': e => { B.dropLoanNote(state, e.dataset.key); save(); closeSheet(); render(); },
    'go-debts': () => { goalsTab = 'debts'; go('goals'); },
    profiles: profileSheet,
    'main-cur': mainSheet,
    'profile-to': e => switchTo(e.dataset.id),
    'pin-set': () => pinSheet('set'),
    'pin-off': () => pinSheet('off'),
    'load-demo': loadDemo
  };

  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (el && !el.disabled) ACTIONS[el.dataset.act](el);
    else if (ev.target === sheet) closeSheet();
    else if (ev.target === $('catSheet')) closeCats();
  });
  document.addEventListener('submit', ev => {
    ev.preventDefault();
    ({ planForm: savePlan, txForm: saveTx, accForm: saveAcc, goalForm: saveGoal, goalMoveForm: saveGoalMove, shareForm: saveShare, cashForm: saveCash, potForm: savePot, transferForm: saveTransfer, channelForm: saveChannel, datesForm: saveDates, newCatForm: saveCat, pasteForm: savePaste, trustForm: saveTrust, resetForm: saveReset, welForm: saveSignUp, mainForm: saveMain, debtForm: saveDebt, payDebtForm: savePayDebt, profileForm: saveProfile, pinForm: savePin })[ev.target.id]();
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.name === 'kind') kindChanged(el.value);
    if (el.name === 'txKind') changeKind(el.value);
    if (el.name === 'ltype') { ledger.type = el.value; haptic('tap'); renderLedgerBody(); }
    if (el.name === 'gtab') { goalsTab = el.value; haptic('tap'); renderGoals(); }
    if (el.name === 'mainCur') drawMain((sheet.querySelector('input[name="mainMode"]:checked') || {}).value || state.main.mode);
    if (el.name === 'mainMode') drawMain(el.value);
    if (el.name === 'dType') $('dWalletTick').hidden = el.value !== 'payable';
    if (el.dataset.trust) setTrust(el);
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
    const tooth = (turn / 100) * TEETH;
    pickSlice(slices.list.findIndex((s, i) => tooth < s.last - .5 || i === slices.list.length - 1));
  }
  function chartAt(ev) {
    if (ev.target.closest('#comb') && (ev.type === 'pointerdown' || ev.buttons || ev.pointerType === 'mouse')) holdComb(Math.floor(along(ev, $('comb')) * comb.bins.length)); else dropComb();
    if (ev.target.closest('#days')) pickDay(Math.floor(along(ev, $('days')) * dayBars.bars.length));
    if (ev.target.closest('#run')) pickRun(Math.round(along(ev, $('run')) * (run.n - 1)));
  }
  document.addEventListener('pointerdown', chartAt);
  document.addEventListener('pointermove', chartAt);
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, () => { if (comb.at >= 0) dropComb(); }));
  document.addEventListener('click', ev => {
    if (ev.target.closest('#ringChart')) ringAt(ev);
    const g = ev.target.closest('#stats [data-group]');
    if (g) { const i = slices.list.findIndex(s => s.name === g.dataset.group); pickSlice(i < 0 ? slices.list.length - 1 : i); }
  });
  // Keeps the keyboard up while a sign is tapped.
  document.addEventListener('mousedown', ev => { if (ev.target.closest('.ops')) ev.preventDefault(); });
  document.addEventListener('keydown', ev => {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    const pick = { comb: () => holdComb(comb.at < 0 ? comb.bins.length - 1 : comb.at + by), days: () => pickDay(dayBars.at + by), run: () => pickRun(run.at + by), ringChart: () => pickSlice(slices.at + by) }[ev.target.id];
    if (by && pick) { ev.preventDefault(); pick(); }
  });
  document.addEventListener('input', ev => {
    if (ev.target.id === 'userName') {
      const v = ev.target.value.trim();
      setName(v);
    }
    if (ev.target.id === 'resetWord') $('resetGo').disabled = ev.target.value.trim() !== 'RESET';
  });
  document.addEventListener('input', ev => { if (ev.target.id === 'fRate') showRate(); if (ev.target.id === 'fTitle') { clearTimeout(hintTimer); hintTimer = setTimeout(hintCat, 250); } });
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
      if (!$('welcome').hidden) {
        const at = $('welcome').querySelector('.wel').dataset.step;
        if (at === '2') { welcome(localStorage.getItem('sk_signed') ? 1 : 'me'); return true; }
        if (at === 'me' && smsWelcomeDue()) { welcome(1); return true; }
        return false;
      }
      if (view !== 'home') { go('home'); return true; }
      return false;
    }
  };

  // The web app works offline once it has been opened. The phone app has its files already.
  if (!native() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  stat = period('month', Date.now());
  if (smsWelcomeDue()) welcome(1); else if (signUpDue()) welcome('me');
  save();
  paintSky();
  go('home');
  guardScreen();
  if (profile().pin && sessionStorage.getItem('sk_open') !== profiles.active) lockScreen(profile());
  sharedArrived();
  reminderTapped();
  // A new version reads every message once more, so older entries get the corrected dates, balances and transfers.
  runSync(state.checked !== VERSION);
})();
