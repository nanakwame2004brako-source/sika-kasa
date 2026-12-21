// Run: node tests/sms.test.js
// The alert texts are written from the usual wording of each provider, with invented names and numbers.
const assert = require('assert');
const { parse, splitPaste, providerForSender, isNamedSender } = require('../assets/sms.js');
const sms = require('../assets/sms.js');

const got = new Date(2026, 11, 14, 10, 30, 0).getTime();
const at = (...a) => new Date(...a).getTime();

const cases = [
  ['MTN payment', 'Payment made for GHS 55.00 to ACCRA CHOP BAR (0240000000). Current Balance: GHS 1,200.00. Available Balance: GHS 1,200.00. Reference: lunch. Transaction ID: 41234567890. Fee charged: GHS 0.55 TAX charged: GHS 0.00. Download the MoMo App.',
    { status: 'tx', dir: 'out', amount: 55, fee: 0.55, balance: 1200, title: 'ACCRA CHOP BAR', reference: 'lunch', txnId: '41234567890', category: 'Food & Chop', when: got, dateFrom: 'received' }],
  ['MTN received', 'Payment received for GHS 100.00 from AMA TEST Current Balance: GHS 1,300.00 . Available Balance: GHS 1,300.00. Reference: rent. Transaction ID: 41234567891. TRANSACTION FEE: 0.00',
    { status: 'tx', dir: 'in', amount: 100, balance: 1300, title: 'AMA TEST', fee: 0 }],
  ['MTN airtime with body date', 'Your payment of GHS 5.00 to MTN AIRTIME has been completed at 2026-12-13 08:22:33. Your new balance: GHS 1,295.00. Fee was GHS 0.00 Tax was GHS -. Reference: -. Financial Transaction Id: 41234567892. External Transaction Id: -.',
    { status: 'tx', dir: 'out', amount: 5, balance: 1295, title: 'MTN AIRTIME', category: 'Data & Airtime', when: at(2026, 11, 13, 8, 22, 33), dateFrom: 'message' }],
  ['MTN cash out', 'Cash Out made for GHS 200.00 to KOFI AGENT, Current Balance: GHS 1,093.00 Financial Transaction Id: 41234567893. Cash-out fee is charged automatically from your MTN MobileMoney wallet. Fee charged: GHS 2.00.',
    { status: 'tx', dir: 'out', amount: 200, cashOut: true, balance: 1093, fee: 2, category: 'Own transfer', title: 'KOFI AGENT' }],
  ['MTN cash in', 'Cash In received for GHS 300.00 from KOFI AGENT. Current Balance: GHS 1,393.00. Available Balance: GHS 1,393.00. Transaction ID: 41234567894. Fee charged: GHS 0.',
    { status: 'tx', dir: 'in', amount: 300, balance: 1393 }],
  ['Telecel sent', '0000012345678901 Confirmed. GHS50.00 sent to 0200000000 - YAW TEST on 2026-12-12 at 14:22:10. Your Telecel Cash balance is GHS310.40. You were charged GHS0.38. Your E-levy charge is GHS0.00. Reference: fuel.',
    { status: 'tx', dir: 'out', amount: 50, balance: 310.4, fee: 0.38, title: 'YAW TEST', txnId: '0000012345678901', when: at(2026, 11, 12, 14, 22, 10), category: 'Transport & Bolt' }],
  ['Telecel received', '0000012345678902 Confirmed. You have received GHS400.00 from CLIENT STUDIO on 2026-12-12 at 15:00:00. Your Telecel Cash balance is GHS710.40. Reference: video edit.',
    { status: 'tx', dir: 'in', amount: 400, balance: 710.4, title: 'CLIENT STUDIO' }],
  ['Bank debit, day first', 'Dear Customer, your A/C XXXXXX1234 has been debited with GHS 180.00 at SHELL KWABENYA on 12/11/2026 09:15. Avail Bal: GHS 2,020.00',
    { status: 'tx', dir: 'out', amount: 180, balance: 2020, tail: '1234', title: 'SHELL KWABENYA', category: 'Transport & Bolt', when: at(2026, 10, 12, 9, 15) }],
  ['Bank credit, month name', 'Credit Alert! Acct: 144XXXXX9876 Amt: GHS 2,450.00 CR Desc: SALARY DEC Date: 11-DEC-2026 Ledger Bal: GHS 9,999.00 Avail Bal: GHS 4,470.00',
    { status: 'tx', dir: 'in', amount: 2450, balance: 4470, tail: '9876', title: 'SALARY DEC', category: 'Salary & Freelance', when: at(2026, 11, 11, 12) }],
  ['Balance before amount is not read as the amount', 'Your account 1234567890 new balance is GHS 70.00 after GHS 30.00 was debited.',
    { status: 'tx', dir: 'out', amount: 30, balance: 70 }],
  ['Debit and credit in one line', 'GHS 60.00 has been debited from your account and credited to ESI TEST. Balance: GHS 12.00.',
    { status: 'tx', dir: 'out', amount: 60, balance: 12 }],
  ['Due date is not the transaction date', 'You have sent GHS 10.00 to KOJO TEST. Balance: GHS 5.00. Your loan is due on 30/01/2027.',
    { status: 'tx', when: got, dateFrom: 'received' }],
  ['Overdrawn balance', 'Debit Alert: A/C 00001111 debited with GHS 40.00. Balance: GHS -15.00', { status: 'tx', balance: -15, amount: 40 }],
  ['Cedi sign', 'You have sent GH₵20 to EFUA TEST. Balance: GH₵80.5', { status: 'tx', amount: 20, balance: 80.5, dir: 'out' }],
  ['Balance notice', 'Your current balance is GHS 45.20. Dial *170# for more.', { status: 'balance', balance: 45.2 }],
  ['Failed payment', 'Your payment of GHS 55.00 to ACCRA CHOP BAR failed. Current Balance: GHS 3.00.', { status: 'ignore' }],
  ['Payment request', 'KOFI TEST has requested GHS 55.00. Dial *170# to approve. Current balance: GHS 3.00', { status: 'ignore' }],
  ['Promo', 'Send money today and win GHS 5,000! Dial *170#.', { status: 'ignore' }],
  ['Code', 'Your OTP for the payment of GHS 20.00 is 123456.', { status: 'ignore' }],
  ['Chat', 'Please bring 2 cedis', { status: 'ignore' }],
  ['Safety tip at the end does not block', 'You have sent GHS 10.00 to KOJO TEST. Balance: GHS 5.00. Never share your OTP. Win a promo bonus.', { status: 'tx', amount: 10 }],
  ['Unclear but solid', 'Adjustment GHS 10.00 on wallet. New balance GHS 5.00. Transaction ID: 99887766', { status: 'unread' }]
];

let failed = 0;
for (const [name, text, want] of cases) {
  const r = parse(text, got);
  for (const k of Object.keys(want)) {
    try { assert.deepStrictEqual(r[k], want[k]); }
    catch { failed++; console.log(`FAIL ${name}: ${k} = ${JSON.stringify(r[k])}, want ${JSON.stringify(want[k])}`); }
  }
}

const check = (name, ok) => { if (!ok) { failed++; console.log('FAIL ' + name); } };
check('paste without a date has none', parse('You have sent GHS 10.00 to KOJO TEST. Balance: GHS 5.00').when === null);
check('split on blank line', splitPaste('a\n\nb').length === 2);
check('split on opening', splitPaste('You have sent GHS 1 to A.\nPayment received for GHS 2 from B').length === 2);
check('MobileMoney sender', providerForSender('MobileMoney').id === 'mtn');
check('T-CASH sender', providerForSender('T-CASH').id === 'telecel');
check('G-Money before GCB', providerForSender('G-Money').id === 'gmoney');
check('GCB sender', providerForSender('GCB Bank').id === 'gcb');
check('phone number is not a named sender', !isNamedSender('+233240000000'));

check('Nsano sender', providerForSender('NSANO').id === 'nsano');
check('Consolidated Bank sender', providerForSender('Consolidated').id === 'cbg');
check('FAB sender', providerForSender('FAB').id === 'atlantic');
check('sender names are compared without case or spaces', sms.normSender('MTN Mo-Mo') === sms.normSender('mtnmomo'));
check('a sender ID needs a letter', !sms.okSender('1234') && !sms.okSender('+233244') && sms.okSender('MyCU2'));
check('a sender ID is 11 characters at most', !sms.okSender('ABCDEFGHIJKL') && sms.okSender('ABCDEFGHIJK'));

// The Bank of Ghana list from the 4.1 spec: every name lands on a wallet or bank, and every lender is a lender.
const BOG = 'MobileMoney MTNMoMo TelecelCash Telecel VodafoneCash ATMoney AirtelTigo ATMobile GMoney Zeepay Hubtel ExpressPay Nsano Absa AbsaGH AccessBank AccessGH ADB BankOfAfrica BOA CalBank CalBankGH CBG CBGGhana Consolidated Ecobank EcobankGH Fidelity FidelityGH FirstAtlantic FirstAtlant FAB FirstNational FNB FNBGhana FirstBank FBNBank GCB GTBank NIB OmniBSIC Prudential Republic RepublicGH SocieteGenerale SG Stanbic StandardChart SCB UBA UMB Zenith ZenithBank ZenithGH'.split(' ');
const LENDERS = 'Fido FidoCredit FidoGH MoMoAdvance Qwikloan Qwiksave Xtracash FormsCap SparkByAbsa Goxpress BoseaLoan ReadyLoan Easycash FastKash AdepaLoan MHT Peakcash Cashback JemiCash Alphamaga LoanBase Integrity BestPoint BestMomo ShieldMF FastCash SpeedNano SpeedMF'.split(' ');
check('every BoG wallet and bank name is known', BOG.every(n => providerForSender(n) && !providerForSender(n).loan));
check('every BoG lender is a lender', LENDERS.every(n => providerForSender(n) && providerForSender(n).loan));
check('a lender name with a wallet name inside is still the lender', providerForSender('BestMomo').id === 'bestpoint' && providerForSender('SparkByAbsa').id === 'sparkabsa' && providerForSender('MoMoAdvance').id === 'momoadvance');
check('lender names count only whole', !providerForSender('Cashback Promo') && providerForSender('Fido GH').id === 'fido');
check('plain MTN is not a wallet sender, so airtime texts never set the MoMo balance', providerForSender('MTN') === null);
check('loan words', sms.isLoanText('Your loan of GHS 500 has been disbursed') && sms.isLoanText('Payment to QWIKLOAN repayment') && !sms.isLoanText('Payment received from AMA'));

console.log(failed ? `${failed} failed` : `all ${cases.length + 20} cases pass`);
process.exit(failed ? 1 : 0);
