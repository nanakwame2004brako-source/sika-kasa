// Reads Ghanaian mobile money and bank alerts. No DOM and no storage, so it can be tested in Node.
(function (root) {
  'use strict';

  // Order matters: G-Money is a GCB product, so it has to be tried before GCB.
  const PROVIDERS = [
    { id: 'mtn', name: 'MTN MoMo', kind: 'momo', sender: /mobile\s*money|momo(?!\s*adv)/i, body: /mtn|mobile\s*money|momo/i },
    { id: 'telecel', name: 'Telecel Cash', kind: 'momo', sender: /t-?cash|telecel|voda/i, body: /telecel\s*cash|vodafone\s*cash/i },
    { id: 'at', name: 'AT Money', kind: 'momo', sender: /^at\s*-?(money|mobile)|airteltigo|tigo/i, body: /\bat\s*money|airteltigo/i },
    { id: 'gmoney', name: 'G-Money', kind: 'momo', sender: /g-?money/i, body: /\bg-?money\b/i },
    { id: 'zeepay', name: 'Zeepay', kind: 'momo', sender: /zeepay/i, body: /\bzeepay\b/i },
    { id: 'hubtel', name: 'Hubtel', kind: 'momo', sender: /hubtel/i, body: /\bhubtel\b/i },
    { id: 'affinity', name: 'Affinity Ghana', kind: 'momo', sender: /affinity/i, body: /\baffinity\b/i },
    { id: 'accrue', name: 'Accrue', kind: 'momo', sender: /accrue/i, body: /\baccrue\b/i },
    { id: 'eversend', name: 'Eversend', kind: 'momo', sender: /eversend/i, body: /\beversend\b/i },
    { id: 'chipper', name: 'Chipper Cash', kind: 'momo', sender: /chipper/i, body: /\bchipper\b/i },
    { id: 'expresspay', name: 'ExpressPay', kind: 'momo', sender: /expresspay/i, body: /\bexpresspay\b/i },
    { id: 'nsano', name: 'Nsano', kind: 'momo', sender: /nsano/i, body: /\bnsano\b/i },
    { id: 'slydepay', name: 'Slydepay', kind: 'momo', sender: /slydepay/i, body: /\bslydepay\b/i },
    { id: 'oze', name: 'Oze', kind: 'momo', sender: /^oze\b/i, body: /\boze\b/i },
    { id: 'paystack', name: 'Paystack', kind: 'momo', sender: /paystack/i, body: /\bpaystack\b/i },
    { id: 'gcb', name: 'GCB Bank', kind: 'bank', sender: /gcb/i, body: /\bgcb\b/i },
    { id: 'ecobank', name: 'Ecobank', kind: 'bank', sender: /ecobank/i, body: /\becobank\b/i },
    { id: 'stanbic', name: 'Stanbic Bank', kind: 'bank', sender: /stanbic/i, body: /\bstanbic\b/i },
    { id: 'stanchart', name: 'Standard Chartered', kind: 'bank', sender: /stan(dard)?\s*chart|^scb/i, body: /\bstandard chartered\b/i },
    { id: 'fidelity', name: 'Fidelity Bank', kind: 'bank', sender: /fidelity/i, body: /\bfidelity\b/i },
    { id: 'calbank', name: 'CalBank', kind: 'bank', sender: /cal\s*bank/i, body: /\bcal\s*bank\b/i },
    { id: 'absa', name: 'Absa Bank', kind: 'bank', sender: /absa/i, body: /\babsa\b/i },
    { id: 'access', name: 'Access Bank', kind: 'bank', sender: /^access/i, body: /\baccess bank\b/i },
    { id: 'gtbank', name: 'GTBank', kind: 'bank', sender: /gt\s*bank|gtb/i, body: /\bgt\s*bank\b/i },
    { id: 'zenith', name: 'Zenith Bank', kind: 'bank', sender: /zenith/i, body: /\bzenith\b/i },
    { id: 'uba', name: 'UBA', kind: 'bank', sender: /^uba/i, body: /\buba\b/i },
    { id: 'cbg', name: 'CBG', kind: 'bank', sender: /^cbg|consolidated/i, body: /\bcbg\b|consolidated bank/i },
    { id: 'adb', name: 'ADB', kind: 'bank', sender: /^adb|agric/i, body: /\badb\b/i },
    { id: 'nib', name: 'NIB', kind: 'bank', sender: /^nib/i, body: /\bnib\b/i },
    { id: 'republic', name: 'Republic Bank', kind: 'bank', sender: /republic/i, body: /\brepublic bank\b/i },
    { id: 'prudential', name: 'Prudential Bank', kind: 'bank', sender: /prudential/i, body: /\bprudential bank\b/i },
    { id: 'socgen', name: 'Societe Generale', kind: 'bank', sender: /soc(iete)?\s*gen|^sg-?/i, body: /\bsociete generale\b/i },
    { id: 'atlantic', name: 'First Atlantic', kind: 'bank', sender: /atlant|^fab\b/i, body: /\bfirst atlantic\b/i },
    { id: 'omnibsic', name: 'OmniBSIC', kind: 'bank', sender: /omni/i, body: /\bomnibsic\b/i },
    { id: 'boa', name: 'Bank of Africa', kind: 'bank', sender: /^boa|bank\s*of\s*africa/i, body: /\bbank of africa\b/i },
    { id: 'fnb', name: 'First National Bank', kind: 'bank', sender: /^fnb|first\s*national/i, body: /\bfnb\b|first national bank/i },
    { id: 'firstbank', name: 'FirstBank Ghana', kind: 'bank', sender: /first\s*bank|fbnbank/i, body: /\bfirst\s*bank|fbnbank\b/i },
    { id: 'umb', name: 'UMB Bank', kind: 'bank', sender: /^umb|universal\s*merchant/i, body: /\bumb\b|universal merchant bank/i },
    { id: 'arb', name: 'ARB Apex / Rural Bank', kind: 'bank', sender: /arb\s*apex|rural\s*bank/i, body: /\barb apex|rural bank\b/i },
    { id: 'sinapi', name: 'Sinapi Aba', kind: 'bank', sender: /sinapi/i, body: /\bsinapi aba\b/i },
    { id: 'bayport', name: 'Bayport', kind: 'bank', sender: /bayport/i, body: /\bbayport\b/i },
    { id: 'letshego', name: 'Letshego Ghana', kind: 'bank', sender: /letshego/i, body: /\bletshego\b/i },
    { id: 'opportunity', name: 'Opportunity Intl', kind: 'bank', sender: /opportunity/i, body: /\bopportunity international\b/i },
    { id: 'sisl', name: 'Services Integrity (SISL)', kind: 'bank', sender: /^sisl|services\s*integrity/i, body: /\bservices integrity\b/i },
    { id: 'panafrican', name: 'Pan-African Savings', kind: 'bank', sender: /pan-?african|^pasl/i, body: /\bpan-?african savings\b/i }
  ];

  // Digital lenders the Bank of Ghana has approved. Their texts are about a loan, so they ask to be logged as one instead of becoming income.
  // Many of these names are ordinary words, so only the exact sender ID counts, written any way: "Fido GH", "FIDO-GH", "fidogh".
  const LENDERS = [
    ['fido', 'Fido', 'fido fidocredit fidogh', /\bfido\b/i],
    ['momoadvance', 'MoMo Advance', 'momoadvance momoadv', /\bmomo advance\b/i],
    ['qwikloan', 'Qwikloan', 'qwikloan qwiksave', /\bqwik\s?loan\b/i],
    ['xtracash', 'XtraCash', 'xtracash', /\bxtra\s?cash\b/i],
    ['formscap', 'FormsCap', 'formscap', /\bformscap\b/i],
    ['sparkabsa', 'Spark by Absa', 'sparkbyabsa sparkabsa', /\bspark by absa\b/i],
    ['goxpress', 'Goxpress', 'goxpress', /\bgoxpress\b/i],
    ['bosea', 'Bosea Loan', 'bosealoan bosea', /\bbosea\b/i],
    ['readyloan', 'ReadyLoan', 'readyloan', /\bready\s?loan\b/i],
    ['easycash', 'Easycash', 'easycash', /(?!)/],
    ['fastkash', 'FastKash', 'fastkash', /\bfastkash\b/i],
    ['adepa', 'Adepa Loan', 'adepaloan adepa', /\badepa loan\b/i],
    ['mht', 'MHT', 'mht', /(?!)/],
    ['peakcash', 'Peakcash', 'peakcash', /\bpeakcash\b/i],
    ['cashback', 'Cashback', 'cashback', /(?!)/],
    ['jemicash', 'JemiCash', 'jemicash', /\bjemicash\b/i],
    ['alphamaga', 'Alphamaga', 'alphamaga', /\balphamaga\b/i],
    ['loanbase', 'LoanBase', 'loanbase', /\bloanbase\b/i],
    ['integrity', 'Integrity', 'integrity', /(?!)/],
    ['bestpoint', 'BestPoint', 'bestpoint bestmomo', /\bbest\s?point\b/i],
    ['shieldmf', 'Shield MF', 'shieldmf', /\bshield microfinance\b/i],
    ['fastcash', 'FastCash', 'fastcash', /(?!)/],
    ['speed', 'Speed MF', 'speednano speedmf', /\bspeed microfinance\b/i]
  ].map(([id, name, ids, body]) => ({ id, name, kind: 'loan', loan: true, ids: ids.split(' '), body }));
  LENDERS.forEach(p => { p.sender = { test: sender => p.ids.includes(normSender(sender)) }; });
  PROVIDERS.push(...LENDERS);
  // A lender's exact name wins over a wallet whose name is inside it: "BestMomo" is a lender, not MTN MoMo.
  const BY_SENDER = [...LENDERS, ...PROVIDERS.filter(p => !p.loan)];
  // Words that mark a wallet alert as a loan coming in or going back.
  const LOAN_WORDS = /\bloan\b|disburs|qwik\s?loan|momo advance|xtra\s?cash|\bfido\b|repayment/i;
  const isLoanText = text => LOAN_WORDS.test(text || '');

  const CUR = '(?:GH[S₵¢ȻC]|GH\\s?[₵¢]|₵|¢)';
  const NUM = '(\\d[\\d,]*(?:\\.\\d{1,2})?|\\.\\d{1,2})';
  const MONEY = new RegExp(CUR + '\\.?\\s*(-?)\\s*' + NUM + '|' + NUM + '\\s*' + CUR, 'gi');

  const OUT_WORDS = /payment made|you have sent|you sent|sent to|\bsent\b|cash\s?-?out|debited|withdraw(?:n|al)|\bwdl\b|paid to|you(?: have)? paid|\bpaid\b|your payment of|transferred|transfer (?:of|to)|purchase|bought|debit|charged|\bDR\b/i;
  const IN_WORDS = /payment received|received|cash\s?-?in|credited|deposit(?:ed)?|credit|\bCR\b|refunded|revers(?:ed|al)/i;
  const FAILED = /\b(?:failed|fail|unsuccessful|declined|insufficient|not successful|not completed|cancelled|canceled|could not be|has requested|is requesting|request from|to approve|pending)\b/i;
  const PROMO = /\b(?:win|promo|bonus|offer|qualify|eligible|loan limit|discount|subscribe|otp|one[- ]time|verification code)\b/i;

  const num = s => parseFloat(String(s).replace(/,/g, ''));

  function providerForSender(sender) {
    return BY_SENDER.find(p => p.sender.test(sender || '')) || null;
  }
  function providerForBody(body) {
    return PROVIDERS.find(p => p.body.test(body || '')) || null;
  }
  // Fake MoMo alerts usually come from ordinary phone numbers; real ones come from a named sender.
  function isNamedSender(sender) {
    return /[a-z]/i.test(sender || '');
  }
  // "MTN MoMo", "mtn-momo" and "MTNMOMO" are one sender.
  const normSender = sender => String(sender || '').toLowerCase().replace(/[\s\-_.]/g, '');
  // A sender ID you can add yourself: letters and digits, at least one letter, 2 to 11 characters, the most a phone network allows.
  const okSender = sender => { const n = normSender(sender); return /^[a-z0-9&]{2,11}$/.test(n) && /[a-z]/.test(n); };

  function findBalance(text) {
    const gap = '[^.\\n]{0,45}?';
    const value = '\\s*(-?)\\s*' + NUM;
    const words = ['(?:current|new)\\s+bal(?:ance|\\.)?', 'avail\\w*\\.?\\s+bal(?:ance|\\.)?', '(?<!ledger\\s)\\bbal(?:ance|\\.)?', 'bal(?:ance|\\.)?'];
    for (const w of words) {
      const m = text.match(new RegExp(w + gap + CUR + '\\.?' + value, 'i')) ||
        text.match(new RegExp(w + '\\s*(?:is|was)?\\s*[:=]?' + value + '(?!\\d)', 'i'));
      if (m) return { value: (m[1] ? -1 : 1) * num(m[2]), index: m.index };
    }
    return null;
  }

  function findFee(text) {
    const one = label => {
      const m = text.match(new RegExp('(?:' + label + ')[^.\\d]{0,24}?' + CUR + '\\.?\\s*' + NUM, 'i'));
      return m ? num(m[1]) : 0;
    };
    const fee = one('transaction fee|fee charged|fee was|fee|you were charged|service charge');
    const levy = one('e-?levy(?: charge)?|tax charged|tax was|tax');
    return Math.round((fee + levy) * 100) / 100;
  }

  // Returns the first amount that is not a balance, fee or limit. labelled is true when only those exist.
  function findAmount(text) {
    let first = null;
    MONEY.lastIndex = 0;
    let m;
    while ((m = MONEY.exec(text))) {
      const value = num(m[2] || m[3]);
      if (!(value > 0)) continue;
      if (first === null) first = value;
      const before = text.slice(Math.max(0, m.index - 34), m.index);
      if (/(?:bal(?:ance)?|fee|charged?|levy|tax|commission|limit)\b[^.\d]*$/i.test(before)) continue;
      return { value, labelled: false };
    }
    const plain = text.match(new RegExp('(?:amt|amount)\\s*[:=]?\\s*' + NUM, 'i'));
    if (plain) return { value: num(plain[1]), labelled: false };
    return { value: first, labelled: true };
  }

  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

  // Ghanaian alerts write the day first. Returns null when the message carries no usable date.
  function findDate(text) {
    let y, mo, d, m, end;
    if ((m = text.match(/\b(20\d{2})[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/))) [y, mo, d] = [+m[1], +m[2], +m[3]];
    else if ((m = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?[-\/ ,]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-\/ ,]*(20\d{2}|\d{2})(?!\d)/i))) [d, mo, y] = [+m[1], MONTHS[m[2].toLowerCase()], +m[3]];
    else if ((m = text.match(/\b(\d{1,2})[-\/](\d{1,2})[-\/](20\d{2}|\d{2})(?!\d)/))) [d, mo, y] = [+m[1], +m[2], +m[3]];
    else return null;
    if (y < 100) y += 2000;
    const check = new Date(y, mo - 1, d);
    if (check.getMonth() !== mo - 1 || check.getDate() !== d) return null;
    end = m.index + m[0].length;
    const t = text.slice(end, end + 24).match(/^[\sT,]*(?:at\s*|time:?\s*)?(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i);
    let hasTime = false, half = false, h = 0, mi = 0, s = 0;
    if (t && +t[1] < 24 && +t[2] < 60) {
      hasTime = true;
      h = +t[1]; mi = +t[2]; s = +(t[3] || 0);
      if (/pm/i.test(t[4] || '') && h < 12) h += 12;
      if (/am/i.test(t[4] || '') && h === 12) h = 0;
      half = !t[4] && h < 12;
    }
    return { ms: new Date(y, mo - 1, d, h, mi, s).getTime(), hasTime, half };
  }

  const DAY = 86400000;
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

  // The date in the message wins. A date far from the arrival time is something else (a due date, an expiry).
  function chooseWhen(text, receivedAt) {
    const found = findDate(text);
    if (found && receivedAt && (found.ms > receivedAt + DAY || found.ms < receivedAt - 45 * DAY)) {
      return { when: receivedAt, dateFrom: 'received' };
    }
    if (found && receivedAt && found.hasTime) {
      // "02:15" that arrives at 14:16 was written without pm. Read as morning, it would lose to an older balance.
      if (found.half && Math.abs(receivedAt - found.ms - DAY / 2) <= 20 * 60000) found.ms += DAY / 2;
      // Nothing can be paid after its own alert arrived.
      if (found.ms > receivedAt + 10 * 60000) return { when: receivedAt, dateFrom: 'received' };
    }
    if (found && receivedAt && !found.hasTime && found.ms > receivedAt) return { when: receivedAt, dateFrom: 'received' };
    if (!found) return receivedAt ? { when: receivedAt, dateFrom: 'received' } : { when: null, dateFrom: 'none' };
    if (found.hasTime) return { when: found.ms, dateFrom: 'message' };
    if (receivedAt && sameDay(found.ms, receivedAt)) return { when: receivedAt, dateFrom: 'message' };
    return { when: found.ms + DAY / 2, dateFrom: 'message', rough: true };
  }

  function clean(name) {
    return name.replace(/\s+/g, ' ').replace(/^[\s\-–:,.]+|[\s\-–:,.]+$/g, '').slice(0, 48);
  }

  function findParty(text, dir) {
    const desc = text.match(/(?:\bdesc(?:ription)?|narration|details|remarks?)\s*[:\-]\s*([^\n]{3,60}?)(?=\s*(?:[,;.|]|\bdate\b|\bavail|\bbal|\bon \d|$))/i);
    if (desc) return clean(desc[1]);
    const stop = '(?=\\s*(?:\\(|,|;|\\.(?:\\s|$)|\\bon\\b|\\bat \\d|\\bcurrent\\b|\\bavailable\\b|\\bnew balance|\\bbalance|\\bwith\\b|\\bref|\\byour\\b|\\bhas\\b|\\bvia\\b|\\btransaction\\b|\\bfee\\b|\\bis\\b|\\n|$))';
    const words = dir === 'in' ? ['from', 'by'] : ['to', 'at', 'for', 'from'];
    for (const w of words) {
      const re = new RegExp('\\b' + w + '\\s+(?:(\\+?\\d{9,13})\\s*[-–,]?\\s*)?([A-Za-z][A-Za-z0-9 .&\'’*/-]{1,46}?)?' + stop, 'gi');
      let m;
      while ((m = re.exec(text))) {
        const name = clean(m[2] || '');
        if (name.length > 1 && !/^(?:your|you|the|a\/?c|acc(?:oun)?t|ghs|ghc|gh|my|this|approve|check|dial|mobile money wallet)\b/i.test(name)) return name;
        if (m[1]) return m[1];
        if (re.lastIndex === m.index) re.lastIndex++;
      }
    }
    return '';
  }

  function findReference(text) {
    const m = text.match(/\b(?:reference|ref|message)\s*[:\-]\s*([^.\n]{1,60}?)\s*(?:\.|\n|$|\b(?:transaction|financial|external|fee|current|available|your|trans)\b)/i);
    const ref = m ? clean(m[1]) : '';
    return /[a-z]/i.test(ref) && !/^[A-Z0-9]{8,}$/.test(ref) ? ref : '';
  }

  function findTxnId(text) {
    const m = text.match(/\b(?:financial\s+)?trans(?:action)?\.?\s*(?:id|no|number)\.?\s*[:#]?\s*([A-Z0-9-]{6,})/i) ||
      text.match(/^\s*(\d{10,})\s+confirmed/i);
    return m && /\d/.test(m[1]) ? m[1] : '';
  }

  // Last digits of a masked account number, so two accounts at one bank stay apart.
  function findAccountTail(text) {
    const re = /\b(?:a\/?c|acc(?:oun)?t)\.?\s*(?:no\.?|number|num)?\s*[:#]?\s*([\dX*x.]*[\dX*x])/gi;
    let m;
    while ((m = re.exec(text))) {
      const tail = m[1].match(/(\d{3,})$/);
      // "to A/C 5678" is the other person's account.
      if (tail && !/\bto\s+$/i.test(text.slice(0, m.index))) return tail[1].slice(-4);
    }
    return '';
  }

  function hash(s) {
    let h = 5381;
    const t = s.replace(/\s+/g, ' ').trim();
    for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h.toString(36) + t.length.toString(36);
  }

  const CATEGORY_WORDS = [
    ['Transport & Bolt', /\b(?:bolt|uber|yango|shell|goil|total ?energies|star oil|fuel|transport|trotro|taxi|lorry|stc)\b/i],
    ['Data & Airtime', /\b(?:airtime|data|bundle|internet|broadband|wifi|mashup)\b/i],
    ['Food & Chop', /\b(?:food|chop|waakye|kenkey|jollof|banku|fufu|kfc|papaye|pizza|restaurant|eatery|cafe|lunch|breakfast|supper|bakery|grill)\b/i],
    ['Bills & Rent', /\b(?:ecg|electricity|prepaid|ghana water|water|rent|dstv|gotv|netflix|spotify|insurance|school fees|fees)\b/i],
    ['Shopping', /\b(?:melcom|shoprite|palace|maxmart|jumia|mall|supermarket|mart|shop|store|boutique|pharmacy)\b/i],
    ['Salary & Freelance', /\b(?:salary|stipend|payroll|wages|allowance|invoice)\b/i]
  ];

  function guessCategory(p, text) {
    if (p.cashOut) return 'Own transfer';
    if (/revers(?:ed|al)|refund/i.test(text.slice(0, 160))) return p.dir === 'in' ? 'Refund' : 'Other';
    if (p.dir === 'in' && /interest/i.test(text.slice(0, 160))) return 'Interest';
    const probe = p.title + ' ' + p.reference;
    for (const [cat, re] of CATEGORY_WORDS) {
      if (p.dir === 'in' && cat !== 'Salary & Freelance') continue;
      if (re.test(probe)) return cat;
    }
    return p.dir === 'in' ? 'Money received' : 'Other';
  }

  /**
   * Returns { status, ... } where status is:
   *   'tx'      a finished transaction
   *   'balance' a balance notice with no transaction
   *   'unread'  looks like money moved, but the direction or amount is unclear
   *   'ignore'  promos, codes, failed payments and anything else
   */
  function parse(body, receivedAt) {
    const text = String(body || '').replace(/ /g, ' ').trim();
    if (!text) return { status: 'ignore' };
    MONEY.lastIndex = 0;
    const hasMoney = MONEY.test(text) || /\b(?:amt|amount)\s*[:=]?\s*\d/i.test(text);
    if (!hasMoney) return { status: 'ignore' };

    const balance = findBalance(text);
    const txnId = findTxnId(text);
    const solid = !!(balance || txnId);
    const when = chooseWhen(text, receivedAt);
    const tail = findAccountTail(text);

    // Ads and safety tips often sit at the end of a real alert, so only the opening decides.
    if (FAILED.test(text.slice(0, 130))) return { status: 'ignore' };
    if (!solid && PROMO.test(text)) return { status: 'ignore' };

    const lead = balance && balance.index > 0 ? text.slice(0, balance.index) : text;
    const found = findAmount(text);
    let out = lead.search(OUT_WORDS);
    let inn = lead.search(IN_WORDS);
    if (out < 0 && inn < 0) {
      if (found.labelled) return balance ? { status: 'balance', balance: balance.value, tail, ...when } : { status: 'ignore' };
      out = text.search(OUT_WORDS);
      inn = text.search(IN_WORDS);
      if (out < 0 && inn < 0) return { status: solid ? 'unread' : 'ignore' };
    }
    const dir = inn < 0 || (out >= 0 && out < inn) ? 'out' : 'in';
    const amount = found.value;
    if (!amount) return { status: solid ? 'unread' : 'ignore' };

    // Banks write ATM WDL, CASH WDL or ATM WITHDRAWAL. A fee for one is a fee, not cash.
    const act = lead.replace(/\b(?:atm|cash)?[\s-]*(?:withdraw\w*|cash\s?-?out|wdl|atm)[\s-]*(?:card|fee|charge|levy|commission|tax|pin|maint\w*)/gi, ' ');
    const cashOut = dir === 'out' && /cash\s?-?out|withdraw|\bwdl\b|\batm\b|\bcash\s+w\/?d\b/i.test(act);
    const result = {
      status: 'tx', dir, amount, cashOut, tail, txnId,
      fee: findFee(text),
      balance: balance ? balance.value : null,
      reference: findReference(text),
      hash: hash(text),
      ...when
    };
    const party = findParty(text, dir);
    result.title = party || (cashOut ? 'Cash withdrawal' : dir === 'in' ? 'Money received' : 'Payment');
    result.category = guessCategory(result, text);
    return result;
  }

  // Splits a paste holding several alerts. A blank line always separates; known openings separate too.
  function splitPaste(raw) {
    return String(raw || '')
      .split(/\n\s*\n|\n(?=\s*(?:you have|your |payment |cash |\d{10,} confirmed|confirmed|debit|credit|dear|acct|a\/c))/i)
      .map(s => s.trim()).filter(Boolean);
  }

  const api = { PROVIDERS, LENDERS, isLoanText, parse, splitPaste, providerForSender, providerForBody, isNamedSender, normSender, okSender, hash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SikaSms = api;
})(typeof window !== 'undefined' ? window : globalThis);
