// Run: node tests/book.test.js
const assert = require('assert');
const B = require('../assets/book.js');

const t0 = new Date(2026, 11, 10, 9, 0).getTime();
const H = 3600000;
let id = 1;
const sms = (sender, body, ts, sim = '1') => ({ id: id++, sender, body, ts, sim });
const run = (s, list) => { const ix = B.makeIndex(s); return list.map(m => B.importMessage(s, m, ix, t0)); };
const paid = (amt, bal, txn, to = 'KOJO TEST') => `Payment made for GHS ${amt} to ${to}. Current Balance: GHS ${bal}. Reference: x. Transaction ID: ${txn}. Fee charged: GHS 0.00`;
const OUT_MSG = paid('10.00', '90.00', 'A1000002');
const CASH_OUT = 'Cash Out made for GHS 200.00 to KOFI AGENT, Current Balance: GHS 1,093.00 Financial Transaction Id: 41234567893. Cash-out fee is charged automatically from your MTN MobileMoney wallet. Fee charged: GHS 2.00.';

const tests = {
  'balance is the one in the latest message, whatever order they arrive in'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0 + 2 * H), sms('MobileMoney', paid('5.00', '100.00', 'A1000001'), t0)]);
    const mtn = s.accounts.find(a => a.provider === 'mtn');
    assert.equal(B.balanceOf(s, mtn.id).value, 90);
    assert.equal(B.balanceOf(s, mtn.id).basis, 'message');
  },
  'a later entry without a balance moves it, an earlier one does not'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0)]);
    const acc = s.accounts.find(a => a.provider === 'mtn').id;
    B.addManual(s, { kind: 'out', acc, amount: 20, title: 'Waakye', cat: 'Food & Chop', when: t0 + H });
    B.addManual(s, { kind: 'out', acc, amount: 7, title: 'Old', cat: 'Other', when: t0 - H });
    assert.equal(B.balanceOf(s, acc).value, 70);
  },
  'the next message corrects a drifted balance'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0)]);
    const acc = s.accounts.find(a => a.provider === 'mtn').id;
    B.addManual(s, { kind: 'out', acc, amount: 20, title: 'x', cat: 'Other', when: t0 + H });
    run(s, [sms('MobileMoney', paid('1.00', '500.00', 'A1000003'), t0 + 2 * H)]);
    assert.equal(B.balanceOf(s, acc).value, 500);
  },
  'balance is unknown until a message or you give it'() {
    const s = B.emptyState();
    assert.equal(B.balanceOf(s, 'cash').value, null);
    B.setBalance(s, 'cash', 50, t0);
    B.addManual(s, { kind: 'out', acc: 'cash', amount: 20, title: 'x', cat: 'Other', when: t0 + 1 });
    assert.equal(B.balanceOf(s, 'cash').value, 30);
  },
  'reading the same inbox twice adds nothing'() {
    const s = B.emptyState();
    const list = [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0), sms('GCB Bank', 'Debit Alert: A/C XX1234 debited with GHS 40.00 at MELCOM. Balance: GHS 15.00', t0)];
    run(s, list);
    assert.equal(s.txs.length, 2);
    assert.deepEqual(run(s, list).map(r => r.type), ['dup', 'dup']);
    run(s, [{ body: list[1].body }]);
    assert.equal(s.txs.length, 2);
  },
  'a deleted message entry stays deleted, and undo brings it back'() {
    const s = B.emptyState();
    const list = [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0)];
    run(s, list);
    const gone = B.removeTx(s, s.txs[0].id);
    run(s, list);
    assert.equal(s.txs.length, 0);
    B.undoRemove(s, gone);
    assert.equal(s.txs.length, 1);
    assert.equal(run(s, list)[0].type, 'dup');
  },
  'two accounts at one bank stay apart'() {
    const s = B.emptyState();
    run(s, [sms('GCB Bank', 'Debit Alert: A/C XX1234 debited with GHS 40.00. Balance: GHS 15.00', t0), sms('GCB Bank', 'Debit Alert: A/C XX9876 debited with GHS 4.00. Balance: GHS 800.00', t0 + 1)]);
    const gcb = s.accounts.filter(a => a.provider === 'gcb');
    assert.deepEqual(gcb.map(a => B.balanceOf(s, a.id).value), [15, 800]);
    assert.equal(B.total(s).value, 815);
  },
  'two SIMs can be split into two wallets and stay split'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('1.00', '10.00', 'A1000001'), t0, '1'), sms('MobileMoney', paid('1.00', '70.00', 'A1000002'), t0 + 1, '2')]);
    const first = s.accounts.find(a => a.provider === 'mtn').id;
    assert.equal(B.simsSeen(s, first).length, 2);
    B.splitBySim(s, first);
    run(s, [sms('MobileMoney', paid('1.00', '69.00', 'A1000003'), t0 + 2, '2')]);
    assert.deepEqual(s.accounts.filter(a => a.provider === 'mtn').map(a => B.balanceOf(s, a.id).value), [10, 69]);
  },
  'cash out moves money to Cash and is not spending'() {
    const s = B.emptyState();
    B.setBalance(s, 'cash', 5, t0 - 1);
    run(s, [sms('MobileMoney', 'Cash Out made for GHS 200.00 to AGENT. Current Balance: GHS 10.00. Transaction ID: A1000009. Fee charged: GHS 2.00', t0)]);
    assert.equal(B.balanceOf(s, 'cash').value, 205);
    assert.deepEqual([B.flows(s.txs).spent, B.flows(s.txs).income], [2, 0]);
    B.removeTx(s, s.txs.find(t => t.src === 'sms').id);
    assert.equal(s.txs.length, 0);
  },
  'a move between your own accounts is not income or spending'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('60.00', '40.00', 'A1000011', 'MY NAME'), t0), sms('T-CASH', '0000012345678911 Confirmed. You have received GHS60.00 from MY NAME on 2026-12-10 at 09:01:00. Your Telecel Cash balance is GHS60.00.', t0 + 60000)]);
    assert.equal(B.pairOwnTransfers(s), 1);
    assert.deepEqual([B.flows(s.txs).spent, B.flows(s.txs).income], [0, 0]);
  },
  'an entry typed by hand is joined to its message'() {
    const s = B.emptyState();
    const mtn = B.addAccount(s, { name: 'MTN MoMo', kind: 'momo', provider: 'mtn' });
    B.addManual(s, { kind: 'out', acc: mtn.id, amount: 10, title: 'Waakye', cat: 'Food & Chop', when: t0 + H });
    assert.equal(run(s, [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0)])[0].type, 'merged');
    assert.equal(s.txs.length, 1);
    assert.equal(s.txs[0].title, 'Waakye');
    assert.equal(B.balanceOf(s, mtn.id).value, 90);
  },
  'unknown senders wait for you, phone numbers are ignored'() {
    const s = B.emptyState();
    const body = 'You have sent GHS 10.00 to KOJO TEST. Balance: GHS 5.00';
    assert.equal(run(s, [sms('SUSUBOX', body, t0)])[0].type, 'newSender');
    assert.equal(run(s, [sms('+233240000000', body, t0)])[0].type, 'ignored');
    assert.equal(s.txs.length, 0);
    B.addAccount(s, { name: 'Susubox', sender: 'SUSUBOX' });
    assert.equal(run(s, [sms('SUSUBOX', body, t0)])[0].type, 'added');
  },
  'a category you choose changes its name, and three uses decide the next message'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('1.00', '10.00', 'A1000001', 'AUNTIE MANU'), t0), sms('MobileMoney', paid('2.00', '8.00', 'A1000002', 'AUNTIE MANU'), t0 + 1)]);
    assert.equal(B.setCategory(s, s.txs[0], 'Food & Chop'), 1);
    run(s, [sms('MobileMoney', paid('3.00', '5.00', 'A1000003', 'AUNTIE MANU'), t0 + 2)]);
    assert.notEqual(s.txs[2].cat, 'Food & Chop');
    assert.deepEqual(B.suggestion(s, 'AUNTIE MANU', 'out', s.txs[2]), { cat: 'Food & Chop', count: 2 });
    B.setCategory(s, s.txs[2], 'Food & Chop');
    run(s, [sms('MobileMoney', paid('4.00', '1.00', 'A1000004', 'AUNTIE MANU'), t0 + 3)]);
    assert.ok(s.txs.every(t => t.cat === 'Food & Chop'));
  },
  'old data moves over: samples dropped, real entries kept, wrong dates fixed by the message'() {
    const s = B.fromOldApp([
      { id: 1, date: '2026-12-14', type: 'income', amount: 2450, title: 'VoltX Mobility Stipend', account: 'GCB / Bank', category: 'x' },
      { id: 1797, date: '2026-12-14', type: 'expense', amount: 10, title: 'KOJO TEST', account: 'MTN MoMo', category: 'Food & Chop' }
    ], { focus: '20K Challenge', target: 20000, saved: 100 });
    assert.equal(s.txs.length, 1);
    assert.equal(s.goals[0].saved, 100);
    run(s, [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0)]);
    assert.equal(s.txs.length, 1);
    assert.equal(s.txs[0].when, t0);
  },
  'backup restores everything on a new phone and changes nothing on the same phone'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', 'Cash Out made for GHS 20.00 to AGENT. Current Balance: GHS 10.00. Transaction ID: A1000009. Fee charged: GHS 2.00', t0), sms('MobileMoney', paid('1.00', '9.00', 'A1000010'), t0 + 1)]);
    s.goals = [{ id: 'g1', name: 'g', target: 10, saved: 1, by: null }];
    s.skipped['h:deleted:0'] = 1;
    const b = B.readBackup(B.toBackup(s, t0));
    const fresh = B.emptyState();
    assert.deepEqual(B.mergeBackup(fresh, b), { added: 3, accountsAdded: 1 });
    assert.equal(B.total(fresh).value, B.total(s).value);
    assert.equal(fresh.goals[0].target, 10);
    assert.equal(fresh.skipped['h:deleted:0'], 1);
    assert.equal(B.mergeBackup(s, b).added, 0);
    const half = B.emptyState();
    run(half, [sms('MobileMoney', paid('1.00', '9.00', 'A1000010'), t0 + 1)]);
    assert.equal(B.mergeBackup(half, b).added, 2);
    assert.equal(half.accounts.filter(a => a.provider === 'mtn').length, 1);
  },
  'a damaged or foreign backup is refused'() {
    assert.equal(B.readBackup('nope'), null);
    assert.equal(B.readBackup('{"app":"other"}'), null);
    const b = B.readBackup(JSON.stringify({ app: 'sika-kasa', accounts: [{ id: 'a"><x', name: 'n' }, { id: 'ok', name: 'n' }], txs: [{ id: 't1', acc: 'ok', amount: 'NaN', when: 1 }, { id: 't2', acc: 'gone', amount: 1, when: 1 }] }));
    assert.deepEqual([b.accounts.length, b.txs.length], [1, 0]);
  },
  'spending adds up by group, and a message gets the exact category only inside its broad one'() {
    const s = B.emptyState();
    const add = (cat, amount) => B.addManual(s, { kind: 'out', acc: 'cash', amount, title: cat, cat, when: t0 });
    add('Waakye', 20); add('Food & Chop', 5); add('Trotro', 8); add('Made up', 1); add(B.OWN, 99);
    const g = B.flows(s.txs).groups;
    assert.deepEqual(g.map(x => [x.name, x.sum]), [['Food & Chop', 25], ['Transport & Bolt', 8], ['Other', 1]]);
    assert.deepEqual(g[0].cats, [['Waakye', 20], ['Food & Chop', 5]]);
    assert.ok(B.toCsv(s).split('\n')[0].endsWith('Reference,Group'));
  },
  'a deleted wallet stays deleted, and undo puts everything back'() {
    const s = B.emptyState();
    const momo = B.addAccount(s, { name: 'MTN MoMo', kind: 'momo', provider: 'mtn' });
    B.addManual(s, { kind: 'in', acc: momo.id, amount: 100, title: 'Pay', cat: 'Other', when: t0 });
    B.addManual(s, { kind: 'move', acc: momo.id, to: 'cash', amount: 40, when: t0 + 1 });
    B.setBalance(s, 'cash', 40, t0 + 2);
    const before = JSON.stringify(s);
    const gone = B.removeAccount(s, momo.id, t0 + 3);
    assert.deepEqual(s.accounts.map(a => a.id), ['cash']);
    assert.equal(s.txs.length, 1);
    assert.equal(s.txs[0].link, null);
    assert.equal(B.total(s).value, 40);
    assert.equal(s.closed.length, 1);
    B.undoRemoveAccount(s, gone);
    s.txs.sort((a, b) => a.when - b.when || (a.dir === 'out' ? -1 : 1));
    assert.equal(JSON.stringify(s), before);
  },
  'messages do not bring a deleted wallet back, until you do'() {
    const s = B.emptyState();
    const a = { id: 1, sender: 'MobileMoney', sim: '1', ts: t0, body: OUT_MSG };
    const read = () => B.importMessage(s, a, B.makeIndex(s), t0).type;
    assert.equal(read(), 'added');
    const id = s.txs.find(t => t.key).acc;
    B.removeAccount(s, id, t0);
    assert.equal(read(), 'ignored');
    assert.ok(!s.accounts.some(x => x.provider === 'mtn'));
    // The same holds after a backup is moved to a new phone.
    const other = B.emptyState();
    B.mergeBackup(other, B.readBackup(B.toBackup(s, 1)));
    assert.equal(B.importMessage(other, a, B.makeIndex(other), t0).type, 'ignored');
    B.bringBack(s, id);
    assert.equal(s.closed.length, 0);
    assert.equal(read(), 'added');
    assert.equal(read(), 'dup');
  },
  'deleting one of two SIM wallets does not pour its messages into the other'() {
    const s = B.emptyState();
    const one = B.addAccount(s, { name: 'MTN 1', kind: 'momo', provider: 'mtn', sim: '1' });
    const two = B.addAccount(s, { name: 'MTN 2', kind: 'momo', provider: 'mtn', sim: '2' });
    B.removeAccount(s, two.id, t0);
    const msg = sim => ({ id: sim, sender: 'MobileMoney', sim, ts: t0, body: OUT_MSG });
    assert.equal(B.importMessage(s, msg('2'), B.makeIndex(s), t0).type, 'ignored');
    const r = B.importMessage(s, msg('1'), B.makeIndex(s), t0);
    assert.equal(r.type, 'added');
    assert.equal(r.tx.acc, one.id);
  },
  'an older backup restores a deleted wallet, and a pasted alert opens it again'() {
    const s = B.emptyState();
    B.importMessage(s, { id: 1, sender: 'MobileMoney', sim: '1', ts: t0, body: CASH_OUT }, B.makeIndex(s), t0);
    const file = B.toBackup(s, 1);
    const n = s.txs.length, id = s.txs.find(t => t.key).acc;
    B.removeAccount(s, id, t0);
    const pasted = JSON.parse(JSON.stringify(s));
    B.mergeBackup(s, B.readBackup(file));
    assert.equal(s.txs.length, n);
    assert.ok(s.txs.every(x => s.txs.some(o => o.id === x.link)));
    assert.equal(s.closed.length, 0);
    assert.equal(B.importMessage(pasted, { body: CASH_OUT }, B.makeIndex(pasted), t0).type, 'added');
    assert.equal(pasted.closed.length, 0);
  },
  'a cash withdrawal is not counted twice when its wallet comes back, and deleted cash stays away'() {
    const s = B.emptyState();
    const m = { id: 1, sender: 'MobileMoney', sim: '1', ts: t0, body: CASH_OUT };
    B.importMessage(s, m, B.makeIndex(s), t0);
    assert.equal(s.txs.length, 2);
    const id = s.txs.find(t => t.key).acc;
    B.removeAccount(s, id, t0);
    B.bringBack(s, id);
    B.importMessage(s, m, B.makeIndex(s), t0);
    assert.equal(s.txs.length, 2);
    assert.ok(s.txs.every(t => s.txs.some(o => o.id === t.link)));
    const t = B.emptyState();
    B.removeAccount(t, 'cash', t0);
    B.importMessage(t, m, B.makeIndex(t), t0);
    assert.equal(t.txs.length, 1);
    assert.ok(!t.accounts.some(a => a.kind === 'cash'));
  },
  'payday lands on the right date, even in short months'() {
    const at = (m, d) => new Date(2026, m, d, 12).getTime();
    const on = (day, now) => { const d = new Date(B.nextPayday(day, now)); return `${d.getDate()}/${d.getMonth() + 1}`; };
    assert.equal(on(0, at(11, 16)), '1/1');
    assert.equal(on(25, at(11, 16)), '25/12');
    assert.equal(on(25, at(11, 25)), '25/1');
    assert.equal(on(31, at(1, 10)), '28/2');
    assert.equal(on(31, at(1, 28)), '31/3');
  },
  'safe to spend shares out what is left until payday'() {
    const at = (d, h) => new Date(2026, 11, d, h).getTime();
    const s = B.emptyState(), now = at(16, 12), plan = { day: 25, keep: 100 };
    const pay = (amount, h) => B.addManual(s, { kind: 'out', acc: 'cash', amount, title: 'x', cat: 'Other', when: at(16, h) });
    assert.equal(B.safeToday(s, plan, now).known, false);
    B.setBalance(s, 'cash', 1000, at(15, 12));
    let x = B.safeToday(s, plan, now);
    assert.deepEqual([x.days, x.perDay, x.left], [9, 100, 100]);
    pay(30, 9);
    x = B.safeToday(s, plan, now);
    assert.deepEqual([x.perDay, x.left, x.over], [100, 70, 0]);
    const other = B.addAccount(s, { name: 'Box' });
    B.setBalance(s, other.id, 0, at(15, 12));
    B.addManual(s, { kind: 'move', acc: 'cash', to: other.id, amount: 20, when: at(16, 10) });
    assert.equal(B.safeToday(s, plan, now).left, 70);
    pay(110, 11);
    x = B.safeToday(s, plan, now);
    assert.deepEqual([x.left, x.over, x.tomorrow], [0, 40, 95]);
    x = B.safeToday(s, { day: 25, keep: 2000 }, now);
    assert.deepEqual([x.left, x.perDay, x.short], [0, 0, 1140]);
    assert.equal(B.safeToday(s, { day: 17, keep: 0 }, now).tomorrow, null);
  },
  'payday and the amount kept aside survive a backup'() {
    const s = B.emptyState();
    s.plan = { day: 25, keep: 800 };
    const b = B.readBackup(B.toBackup(s, 1));
    assert.deepEqual(b.plan, s.plan);
    const fresh = B.emptyState();
    B.mergeBackup(fresh, b);
    assert.deepEqual(fresh.plan, s.plan);
    const mine = B.emptyState();
    mine.plan = { day: 0, keep: 50 };
    B.mergeBackup(mine, b);
    assert.deepEqual(mine.plan, { day: 0, keep: 50 });
    const bad = plan => B.readBackup(JSON.stringify({ ...JSON.parse(B.toBackup(s, 1)), plan })).plan;
    [undefined, null, {}, { day: 40, keep: 1 }, { day: '25', keep: 1 }, { day: 5, keep: -1 }, { day: 5, keep: 'x' }].forEach(p => assert.equal(bad(p), null));
  },
  'a time written without pm still puts the newest balance first'() {
    const s = B.emptyState();
    const at = (h, m) => new Date(2026, 11, 10, h, m).getTime();
    const gcb = (bal, time) => `Debit Alert: A/C XXXX1234 debited with GHS 5.00 at SHOP on 10/12/2026 ${time}. Avail Bal: GHS ${bal}`;
    run(s, [sms('GCB Bank', gcb('100.00', '09:30'), at(9, 31)), sms('GCB Bank', gcb('40.00', '02:15'), at(14, 16)), sms('GCB Bank', gcb('70.00', '11:00'), at(11, 1))]);
    assert.equal(B.balanceOf(s, s.txs[0].acc).value, 40);
  },
  'a message cannot be dated after it arrived'() {
    const s = B.emptyState();
    run(s, [sms('GCB Bank', 'Debit Alert: A/C XXXX1234 debited with GHS 5.00 at SHOP on 10/12/2026 18:00. Avail Bal: GHS 100.00', t0), sms('GCB Bank', 'Debit Alert: A/C XXXX1234 debited with GHS 6.00 at SHOP on 10/12/2026 11:00. Avail Bal: GHS 94.00', t0 + 2 * H)]);
    assert.equal(B.balanceOf(s, s.txs[0].acc).value, 94);
  },
  'reading again corrects old dates and balances, and leaves what you changed'() {
    const s = B.emptyState();
    const list = [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0), sms('MobileMoney', paid('5.00', '85.00', 'A1000003'), t0 + H)];
    run(s, list);
    Object.assign(s.txs[1], { when: t0 - 9 * H, bal: 1, title: 'Mine', cat: 'Waakye' });
    delete s.txs[1].via;
    run(s, list);
    assert.deepEqual([s.txs[1].when, s.txs[1].bal, s.txs[1].title, s.txs[1].cat], [t0 + H, 85, 'Mine', 'Waakye']);
    assert.ok(s.txs[1].via);
    Object.assign(s.txs[1], { when: t0 - 9 * H, dateFrom: 'you' });
    run(s, list);
    assert.equal(s.txs[1].when, t0 - 9 * H);
  },
  'every way of writing a withdrawal goes to cash, and a fee does not'() {
    const s = B.emptyState();
    s.rules['out:atm wdl osu'] = 'Shopping';
    run(s, [
      sms('GCB Bank', 'Debit Alert: A/C XXXX1234 debited with GHS 100.00. Desc: ATM WDL OSU. Avail Bal: GHS 900.00', t0),
      sms('GCB Bank', 'Your A/C XXXX1234 has been debited GHS 50.00 ATM Withdrawal ACCRA. Avail Bal: GHS 850.00', t0 + H),
      sms('MobileMoney', CASH_OUT, t0 + 2 * H),
      sms('GCB Bank', 'Debit Alert: A/C XXXX1234 debited with GHS 2.00. Desc: ATM CARD FEE. Avail Bal: GHS 848.00', t0 + 3 * H),
      sms('GCB Bank', 'Debit Alert: A/C XXXX1234 debited with GHS 1.00. Desc: WITHDRAWAL CHARGE. Avail Bal: GHS 847.00', t0 + 4 * H)
    ]);
    assert.deepEqual(s.txs.filter(t => t.acc === 'cash').map(t => t.amount), [100, 50, 200]);
    assert.equal(B.pots(s, t0 + 5 * H).length, 3);
  },
  'cash asks what it was for until it is all explained'() {
    const s = B.emptyState(), now = t0 + 5 * H;
    run(s, [sms('MobileMoney', CASH_OUT, t0)]);
    let p = B.pots(s, now)[0];
    assert.deepEqual([p.left, p.sum, B.balanceOf(s, 'cash').value], [200, 0, null]);
    B.addManual(s, { kind: 'out', acc: 'cash', amount: 80, title: 'Market', cat: 'Other', when: t0 + H });
    B.fileCash(s);
    p = B.pots(s, now)[0];
    assert.deepEqual([p.left, p.used.length], [120, 1]);
    B.finishPot(s, p.tx, 50, now);
    assert.equal(B.pots(s, now).length, 0);
    assert.equal(B.balanceOf(s, 'cash').value, 50);
    assert.equal(B.flows(s.txs).byCat.Other, 150);
    B.addManual(s, { kind: 'out', acc: 'cash', amount: 20, title: 'Trotro', cat: 'Other', when: now + H });
    assert.equal(B.balanceOf(s, 'cash').value, 30);
    assert.equal(B.pots(B.emptyState(), now).length, 0);
  },
  'a known cash balance is not replaced when you say what is left'() {
    const s = B.emptyState();
    B.setBalance(s, 'cash', 30, t0 - H);
    run(s, [sms('MobileMoney', CASH_OUT, t0)]);
    B.finishPot(s, B.pots(s, t0 + H)[0].tx, 60, t0 + H);
    assert.equal(B.balanceOf(s, 'cash').value, 90);
  },
  'money out of one wallet and into another at the same time is one transfer'() {
    const s = B.emptyState();
    const inn = (amt, ts, txn) => sms('T-CASH', `${txn} Confirmed. You have received GHS${amt} from ME. Your Telecel Cash balance is GHS500.00.`, ts);
    run(s, [sms('MobileMoney', paid('60.00', '40.00', 'A1000011', 'ECG PREPAID'), t0), inn('60.00', t0 + 60000, '0000012345678911')]);
    assert.equal(B.pairOwnTransfers(s), 1);
    assert.equal(s.txs[0].link, s.txs[1].id);
    assert.equal(B.pairOwnTransfers(s), 0);
    B.separate(s, s.txs[0]);
    assert.equal(B.pairOwnTransfers(s), 0);
    assert.deepEqual([B.flows(s.txs).spent, B.flows(s.txs).income], [60, 60]);
    const far = B.emptyState();
    run(far, [sms('MobileMoney', paid('60.00', '40.00', 'A1000011', 'ECG PREPAID'), t0), inn('60.00', t0 + 9 * 60000, '0000012345678911')]);
    assert.equal(B.pairOwnTransfers(far), 0);
  },
  'a withdrawal that lands in another wallet is a transfer, not cash'() {
    const s = B.emptyState();
    run(s, [sms('Affinity', 'Withdrawal of GHS 70.00 was successful. New balance: GHS 30.00', t0), sms('MobileMoney', 'Payment received for GHS 70.00 from AFFINITY Current Balance: GHS 170.00. Transaction ID: B1000001', t0 + 60000)]);
    assert.equal(s.txs.filter(t => t.acc === 'cash').length, 1);
    B.pairOwnTransfers(s);
    assert.equal(s.txs.filter(t => t.acc === 'cash').length, 0);
    assert.deepEqual([B.flows(s.txs).spent, B.flows(s.txs).income, B.pots(s, t0 + H).length], [0, 0, 0]);
  },
  'one payment reported by two senders counts once'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('50.00', '150.00', 'A1000021', 'SHOP'), t0), sms('Hubtel', 'You have paid GHS 50.00 to SHOP. Transaction ID: H1000021', t0 + 30000)]);
    assert.equal(B.pairOwnTransfers(s), 1);
    const twin = s.txs.find(t => t.dup);
    assert.equal(B.account(s, twin.acc).provider, 'hubtel');
    assert.equal(B.flows(s.txs).spent, 50);
    B.separate(s, twin);
    B.pairOwnTransfers(s);
    assert.equal(B.flows(s.txs).spent, 100);
  },
  'two wallets that each state a new balance are asked about, not merged'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('50.00', '150.00', 'A1000021'), t0), sms('GCB Bank', 'Debit Alert: A/C XXXX1234 debited with GHS 50.00 at SHOP. Avail Bal: GHS 700.00', t0 + 30000)]);
    assert.equal(B.pairOwnTransfers(s), 0);
    const [a, b] = B.twins(s, t0 + H)[0];
    assert.equal(B.flows(s.txs).spent, 100);
    B.countOnce(s, a, b);
    assert.deepEqual([B.flows(s.txs).spent, B.twins(s, t0 + H).length, B.balanceOf(s, b.acc).value], [50, 0, 700]);
  },
  'the same payment twice in one wallet counts once, two real ones count twice'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('50.00', '150.00', 'A1000021'), t0), sms('MobileMoney', 'You have sent GHS 50.00 to KOJO TEST. Current Balance: GHS 150.00', t0 + 20000), sms('MobileMoney', paid('50.00', '100.00', 'A1000022'), t0 + 60000)]);
    assert.equal(B.pairOwnTransfers(s), 1);
    assert.equal(B.flows(s.txs).spent, 100);
  },
  'a cash withdrawal reported twice fills cash once'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', CASH_OUT, t0), sms('MobileMoney', 'Cash Out of GHS 200.00 at KOFI AGENT done. Current Balance: GHS 1,093.00', t0 + 20000)]);
    B.pairOwnTransfers(s);
    assert.equal(s.txs.filter(t => t.acc === 'cash').length, 1);
    assert.equal(B.pots(s, t0 + H)[0].left, 200);
    B.separate(s, s.txs.find(t => t.dup));
    assert.equal(s.txs.filter(t => t.acc === 'cash').length, 2);
  },
  'a payment to yourself becomes a transfer, now and next time'() {
    const s = B.emptyState();
    const tel = B.addAccount(s, { name: 'Telecel Cash', kind: 'momo', provider: 'telecel' });
    run(s, [sms('MobileMoney', paid('60.00', '40.00', 'A1000011', 'MY NAME'), t0)]);
    B.makeTransfer(s, s.txs[0], tel.id, true);
    assert.deepEqual([s.txs.length, B.flows(s.txs).spent], [2, 0]);
    assert.equal(run(s, [sms('T-CASH', '0000012345678911 Confirmed. You have received GHS60.00 from MY NAME. Your Telecel Cash balance is GHS60.00.', t0 + 20 * 60000)])[0].type, 'merged');
    assert.equal(s.txs.length, 2);
    assert.equal(B.balanceOf(s, tel.id).value, 60);
    run(s, [sms('MobileMoney', paid('5.00', '35.00', 'A1000012', 'MY NAME'), t0 + 3 * H)]);
    assert.equal(B.flows(s.txs).spent, 0);
    assert.equal(B.balanceOf(s, tel.id).value, 65);
  },
  'a sender can be moved to another wallet, with what it logged'() {
    const s = B.emptyState();
    const a = 'Debit Alert: A/C XXXX1234 debited with GHS 5.00 at SHOP. Avail Bal: GHS 100.00', b = 'Debit Alert: A/C XXXX9876 debited with GHS 6.00 at SHOP. Avail Bal: GHS 20.00';
    run(s, [sms('GCB Bank', a, t0), sms('GCB Bank', b, t0)]);
    const mine = B.addAccount(s, { name: 'Savings' });
    const ch = B.channels(s).find(c => c.tail === '9876');
    const other = B.channels(s).find(c => c.tail === '1234').goes;
    assert.equal(B.moveChannel(s, ch.key, mine.id), 1);
    assert.equal(B.balanceOf(s, mine.id).value, 20);
    run(s, [sms('GCB Bank', b.replace('20.00', '14.00'), t0 + H), sms('GCB Bank', a.replace('100.00', '95.00'), t0 + H)]);
    assert.deepEqual([B.balanceOf(s, mine.id).value, B.balanceOf(s, other).value], [14, 95]);
    const fresh = B.emptyState();
    B.mergeBackup(fresh, B.readBackup(B.toBackup(s, 1)));
    run(fresh, [sms('GCB Bank', b.replace('20.00', '3.00'), t0 + 2 * H, '7')]);
    assert.equal(B.balanceOf(fresh, mine.id).value, 3);
  },
  'a stated balance moves with its sender'() {
    const s = B.emptyState();
    run(s, [sms('GCB Bank', 'Your balance is GHS 55.00', t0)]);
    const mine = B.addAccount(s, { name: 'Savings' });
    const c = B.channels(s)[0], was = c.goes;
    B.moveChannel(s, c.key, mine.id);
    assert.deepEqual([B.balanceOf(s, mine.id).value, B.balanceOf(s, was).value], [55, null]);
  },
  'an ignored sender logs nothing, and can be turned back on'() {
    const s = B.emptyState();
    const list = [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0), sms('MobileMoney', CASH_OUT, t0 + H)];
    run(s, list);
    const c = B.channels(s)[0];
    B.moveChannel(s, c.key, 'off');
    assert.equal(s.txs.length, 0);
    assert.equal(run(s, list)[0].type, 'ignored');
    B.moveChannel(s, c.key, c.goes);
    run(s, list);
    assert.equal(s.txs.length, 3);
  },
  'deleting a wallet stops the senders you moved there, and undo restores them'() {
    const s = B.emptyState();
    const list = [sms('MobileMoney', paid('10.00', '90.00', 'A1000002'), t0)];
    run(s, list);
    const mine = B.addAccount(s, { name: 'Mine' });
    const k = B.channels(s)[0].key;
    B.moveChannel(s, k, mine.id);
    const gone = B.removeAccount(s, mine.id, t0);
    assert.equal(run(s, list)[0].type, 'ignored');
    B.undoRemoveAccount(s, gone);
    assert.equal(s.routes[k], mine.id);
    B.removeAccount(s, mine.id, t0);
    const back = B.bringBack(s, mine.id);
    run(s, list);
    assert.equal(s.txs[0].acc, back.id);
    assert.equal(s.closed.length, 0);
  },
  'goals: the old one is kept, and the pace reaches the date'() {
    const s = B.upgrade({ ...B.emptyState(), goal: { name: 'Camera', target: 2000, saved: 500 } });
    assert.deepEqual([s.goals.length, s.goals[0].name, s.goal], [1, 'Camera', undefined]);
    const day = 86400000, g = { target: 1000, saved: 300 };
    assert.deepEqual(B.goalPace({ ...g, by: t0 + 70 * day }, t0), { left: 700, per: 'week', amount: 70 });
    assert.deepEqual(B.goalPace({ ...g, by: t0 + 4 * day }, t0), { left: 700, per: 'day', amount: 175 });
    assert.equal(B.goalPace({ ...g, by: t0 - day }, t0).per, 'late');
    assert.equal(B.goalPace({ ...g, by: null }, t0).per, null);
    const old = JSON.parse(B.toBackup(B.emptyState(), 1));
    delete old.goals;
    old.goal = { name: 'Camera', target: 2000, saved: 500 };
    const f = B.emptyState();
    B.mergeBackup(f, B.readBackup(JSON.stringify(old)));
    B.mergeBackup(f, B.readBackup(JSON.stringify(old)));
    assert.equal(f.goals.length, 1);
  },
  'goals: urgent first, and money is shared by need'() {
    const day = 86400000;
    const mk = (id, o) => ({ id, name: id, target: 1000, saved: 0, by: null, urgent: false, term: 'short', log: [], ...o });
    const list = [mk('later', {}), mk('done', { saved: 1000, urgent: true }), mk('rent', { urgent: true, by: t0 + 70 * day }), mk('trip', { by: t0 + 70 * day })];
    assert.deepEqual(B.goalOrder(list).map(g => g.id), ['rent', 'trip', 'later', 'done']);
    assert.equal(B.goalsWeek(list, t0), 200);
    assert.deepEqual(B.shareOut(list, 150, t0), { parts: [{ id: 'rent', amount: 100 }, { id: 'trip', amount: 50 }], rest: 0 });
    assert.deepEqual(B.shareOut(list, 300, t0).parts, [{ id: 'rent', amount: 200 }, { id: 'trip', amount: 100 }]);
    const all = B.shareOut(list, 5000, t0);
    assert.deepEqual([all.parts.map(p => p.amount), all.rest], [[1000, 1000, 1000], 2000]);
    B.moveGoal(list[2], 40.1, t0);
    B.moveGoal(list[2], -10.05, t0 + 1);
    assert.deepEqual([list[2].saved, list[2].log.map(x => x.amount)], [30.05, [40.1, -10.05]]);
    const s = B.emptyState(), f = B.emptyState();
    s.goals = list;
    B.mergeBackup(f, B.readBackup(B.toBackup(s, 1)));
    const r = f.goals.find(g => g.id === 'rent');
    assert.deepEqual([f.goals.length, r.urgent, r.term, r.log.length], [4, true, 'short', 2]);
  },
  'your own categories survive a backup, and cannot repeat a name'() {
    const s = B.emptyState();
    s.myCats = [{ name: 'Studio lights', group: 'Work & Business' }];
    const b = B.readBackup(B.toBackup(s, 1));
    assert.deepEqual(b.myCats, s.myCats);
    const fresh = B.emptyState();
    B.mergeBackup(fresh, b);
    B.mergeBackup(fresh, b);
    assert.equal(fresh.myCats.length, 1);
    ['', 'trotro', 'Shopping', 'studio LIGHTS', 'Refund', 'other'].forEach(n => assert.ok(B.catProblem(s.myCats, n), n));
    assert.equal(B.catProblem(s.myCats, 'Gimbal'), '');
    const old = JSON.parse(B.toBackup(s, 1));
    delete old.myCats;
    assert.deepEqual(B.readBackup(JSON.stringify(old)).myCats, []);
  },
  'names: one shop is one name, whatever the alert adds to it'() {
    const want = {
      'Kofi Mensah': 'KOFI MENSAH', '  kofi   mensah ': 'KOFI MENSAH',
      'KOFI MENSAH 0244123456': 'KOFI MENSAH', 'MTN MOMO/KOFI MENSAH-233244123456': 'MTN MOMO KOFI MENSAH',
      'BOLT.EU*987654321': 'BOLT EU', 'TELECEL CASH#0000123456789 Melcom Ltd.': 'TELECEL CASH MELCOM LTD',
      'POS/GCB/SHELL-OSU/00123456': 'POS GCB SHELL OSU', 'Shell 24': 'SHELL 24', 'ACCT 12345': 'ACCT 12345',
      '0244123456': '', ' - . ': '', '': ''
    };
    Object.entries(want).forEach(([raw, n]) => assert.equal(B.normalName(raw), n, raw));
    assert.equal(B.normalName(null), '');
    ['Payment', 'Money received', 'Cash withdrawal'].forEach(t => assert.equal(B.who(t), '', t));
  },
  'suggestions: the most used category, then the latest, and never for a blank name'() {
    const s = B.emptyState();
    const add = (title, cat, n, dir) => B.addManual(s, { kind: dir || 'out', acc: 'cash', amount: 10, title, cat, when: t0 + n * 60000 });
    assert.equal(B.suggestion(s, 'KOJO', 'out'), null);
    add('Kojo 0244123456', 'Trotro', 1); add('KOJO', 'Rent', 2);
    assert.deepEqual(B.suggestion(s, 'kojo', 'out'), { cat: 'Rent', count: 1 });
    const t = add('KOJO.', 'Trotro', 3);
    assert.deepEqual(B.suggestion(s, 'kojo', 'out'), { cat: 'Trotro', count: 2 });
    assert.deepEqual(B.suggestion(s, 'kojo', 'out', t), { cat: 'Rent', count: 1 });
    add('KOJO', 'Other', 4); add('KOJO', 'Other', 5); add('KOJO', 'Other', 6); add('KOJO', 'Salary', 7, 'in');
    assert.deepEqual(B.suggestion(s, 'kojo', 'out'), { cat: 'Trotro', count: 2 });
    assert.deepEqual(B.suggestion(s, 'kojo', 'in'), { cat: 'Salary', count: 1 });
    [1, 2, 3].forEach(n => add('Payment', 'Rent', n));
    ['', '  ', '0244123456', 'Payment'].forEach(x => assert.equal(B.suggestion(s, x, 'out'), null));
  },
  'suggestions: a message follows three uses, not two, and is marked'() {
    const s = B.emptyState();
    const read = (id, n) => B.importMessage(s, { id, sender: 'MobileMoney', sim: 1, ts: t0 + n * 3600000, body: `Payment made for GHS ${20 + n}.00 to KOJO STORES. Current Balance: GHS ${500 - n}.00 . Transaction ID: 70000000${n}. Fee charged: GHS 0.00` }, B.makeIndex(s), t0 + n * 3600000).tx;
    const a = read(1, 1);
    assert.ok(a && /KOJO STORES/i.test(a.title), a && a.title);
    assert.ok(!a.autoCat);
    B.setCategory(s, a, 'Rent');
    const b = read(2, 2);
    assert.ok(b.cat !== 'Rent' && !b.autoCat, 'one use only suggests');
    assert.deepEqual(B.suggestion(s, b.title, 'out', b), { cat: 'Rent', count: 1 });
    B.setCategory(s, b, 'Rent');
    const c = read(3, 3);
    assert.ok(c.cat !== 'Rent', 'two uses only suggest');
    B.setCategory(s, c, 'Rent');
    const d = read(4, 4);
    assert.deepEqual([d.cat, d.autoCat], ['Rent', true]);
    assert.equal(B.readBackup(B.toBackup(s, 1)).txs.find(t => t.id === d.id).autoCat, true);
    B.setCategory(s, d, 'Market foodstuff');
    assert.equal(d.autoCat, undefined);
  },
  'suggestions: names taught before 3.11.0 keep their category'() {
    const s = B.emptyState();
    s.rules['out:kojo stores'] = 'Rent';
    const t = B.importMessage(s, { id: 1, sender: 'MobileMoney', sim: 1, ts: t0, body: 'Payment made for GHS 20.00 to KOJO STORES. Current Balance: GHS 500.00 . Transaction ID: 700000001. Fee charged: GHS 0.00' }, B.makeIndex(s), t0).tx;
    assert.deepEqual([t.cat, t.autoCat], ['Rent', true]);
    B.setCategory(s, t, 'Trotro');
    assert.equal(s.rules['out:kojo stores'], 'Trotro');
  },
  'by name: totals, order, and money in apart from money out'() {
    const s = B.emptyState();
    const bank = B.addAccount(s, { name: 'Bank', kind: 'bank' });
    const add = (title, amount, cat, n, dir) => B.addManual(s, { kind: dir || 'out', acc: 'cash', amount, title, cat, when: t0 + n * 60000 });
    add('Bolt', 10, 'Trotro', 1); add('BOLT 12345678', 15, 'Trotro', 5); add('bolt', 5, 'Other', 3);
    add('Ama', 100, 'Rent', 2); add('AMA', 100, 'Salary', 4, 'in'); add('Payment', 7, 'Other', 6); add('Zed', 900, 'Salary', 7, 'in');
    B.addManual(s, { kind: 'move', acc: 'cash', to: bank.id, amount: 400, when: t0 });
    const g = B.byName(s.txs);
    assert.deepEqual(g.map(x => [x.key, x.count, x.spent, x.income, x.cat]), [['AMA', 2, 100, 100, 'Salary'], ['BOLT', 3, 30, 0, 'Trotro'], ['', 1, 7, 0, 'Other'], ['ZED', 1, 0, 900, 'Salary']]);
    assert.deepEqual([g[1].name, g[1].last, g[1].txs.map(t => t.amount)], ['BOLT 12345678', t0 + 5 * 60000, [15, 5, 10]]);
    assert.deepEqual(B.byName(s.txs, 'often').map(x => x.key), ['BOLT', 'AMA', '', 'ZED']);
    assert.deepEqual(B.byName(s.txs, 'az').map(x => x.key), ['AMA', 'BOLT', 'ZED', '']);
  },
  'by name: changing them all keeps to one name and direction, and can be undone'() {
    const s = B.emptyState();
    const add = (title, cat, dir) => B.addManual(s, { kind: dir || 'out', acc: 'cash', amount: 10, title, cat, when: t0 });
    const a = add('Kojo', 'Trotro'), b = add('KOJO 0244123456', 'Rent'), c = add('Kojo', 'Salary', 'in'), d = add('Ama', 'Trotro');
    a.autoCat = true;
    b.catByYou = true;
    s.rules['out:kojo'] = 'Trotro';
    const before = JSON.stringify([s.txs, s.rules]);
    const back = B.recategorize(s, 'KOJO', 'out', 'Lunch at work');
    assert.deepEqual([back.was.length, a.cat, b.cat, c.cat, d.cat, a.autoCat, s.rules['out:kojo']], [2, 'Lunch at work', 'Lunch at work', 'Salary', 'Trotro', undefined, 'Lunch at work']);
    B.undoRecategorize(s, back);
    assert.deepEqual([a.cat, a.autoCat, a.catByYou, b.cat, b.catByYou, s.rules['out:kojo']], ['Trotro', true, undefined, 'Rent', true, 'Trotro']);
    assert.deepEqual(JSON.parse(JSON.stringify([s.txs, s.rules])).length, JSON.parse(before).length);
    assert.equal(B.recategorize(s, '', 'out', 'Rent').was.length, 0);
  },
  'sums work out the way money does'() {
    const want = { '25': 25, '1,200.50': 1200.5, '12.50+3': 15.5, '10 + 2 × 5': 20, '100−30÷4': 92.5, '0.1+0.2': 0.3, '1.005×100': 100.5, '50+': 50, '9*2': 18, '.5+.5': 1, '5−8': -3 };
    Object.entries(want).forEach(([t, n]) => assert.equal(B.calc(t), n, t));
    ['', 'abc', '5÷0', '+5', '5++5', '1.2.3', '−4'].forEach(t => assert.ok(isNaN(B.calc(t)), t));
  },
  'csv defuses formulas and keeps commas'() {
    const s = B.emptyState();
    B.addManual(s, { kind: 'out', acc: 'cash', amount: 1, title: '=HYPERLINK("x"),y', cat: 'Other', when: t0 });
    assert.ok(B.toCsv(s).includes(`"'=HYPERLINK(""x""),y"`));
  }
};

Object.assign(tests, {
  'another currency is turned into cedis at the typed rate'() {
    assert.equal(B.toCedis('USD', 20, 11.35), 227);
    assert.equal(B.toCedis('NGN', 5000, 7.8), 39);
    assert.equal(B.toCedis('XOF', 1500, 19.333), 29);
  },
  'a backup keeps the other currency and the rates, and drops bad ones'() {
    const s = B.emptyState();
    const t = B.addManual(s, { kind: 'in', acc: 'cash', amount: 227, title: 'Client', cat: 'Other', when: Date.now() });
    t.fx = { c: 'USD', n: 20, r: 11.35 };
    const u = B.addManual(s, { kind: 'in', acc: 'cash', amount: 5, title: 'Odd', cat: 'Other', when: Date.now() });
    u.fx = { c: 'XXX', n: 1, r: 1 };
    s.rates = { USD: { r: 11.35, at: 5 }, XXX: { r: 2, at: 1 }, EUR: { r: -1, at: 1 } };
    const b = B.readBackup(B.toBackup(s, Date.now()));
    assert.deepEqual(b.txs.find(x => x.id === t.id).fx, { c: 'USD', n: 20, r: 11.35 });
    assert.equal(b.txs.find(x => x.id === u.id).fx, undefined);
    assert.deepEqual(b.rates, { USD: { r: 11.35, at: 5 } });
    const other = B.emptyState();
    other.rates = { USD: { r: 12, at: 9 } };
    B.mergeBackup(other, b);
    assert.equal(other.rates.USD.r, 12);
    const blank = B.emptyState();
    B.mergeBackup(blank, b);
    assert.equal(blank.rates.USD.r, 11.35);
  },
  'the calculator works on top of the notes'() {
    assert.equal(B.calcOn(200, ''), 200);
    assert.equal(B.calcOn(200, '−35'), 165);
    assert.equal(B.calcOn(200, '×2'), 400);
    assert.equal(B.calcOn(200, '45×2'), 290);
    assert.equal(B.calcOn(0, '12.50+3×4'), 24.5);
    assert.equal(B.calcOn(0, '12+'), 12);
    assert.equal(B.calcOn(0, '12+0.'), 12);
    assert.equal(B.calcOn(20.1, '+0.2'), 20.3);
    assert.equal(B.calcOn(20, '−35'), -15);
    assert.ok(isNaN(B.calcOn(0, '5÷0')));
  },
  'counting cash sets the balance and adds no income'() {
    const s = B.emptyState();
    B.addManual(s, { kind: 'in', acc: 'cash', amount: 50, title: 'Gift', cat: 'Other', when: Date.now() - 5000 });
    B.setBalance(s, 'cash', 320.5, Date.now());
    assert.equal(s.txs.length, 1);
    assert.equal(B.balanceOf(s, 'cash').value, 320.5);
  }
});

// 4.1: trusted senders, the three kinds of entry, clearing records.
Object.assign(tests, {
  'a phone number is never read, even with a MoMo wording'() {
    const s = B.emptyState();
    const r = run(s, [sms('+233240000000', paid('10.00', '90.00', 'P1'), t0), sms('0244123456', paid('10.00', '90.00', 'P2'), t0)]);
    assert.deepEqual(r.map(x => x.type), ['ignored', 'ignored']);
    assert.equal(s.txs.length, 0);
  },
  'a known sender switched off is not read, and is read again when switched on'() {
    const s = B.emptyState();
    B.trustProvider(s, 'mtn', false);
    assert.equal(B.senderTrust(s, 'MobileMoney'), 'off');
    assert.equal(run(s, [sms('MobileMoney', paid('10.00', '90.00', 'Q1'), t0)])[0].type, 'ignored');
    B.trustProvider(s, 'mtn', true);
    assert.equal(run(s, [sms('MobileMoney', paid('10.00', '90.00', 'Q1'), t0)])[0].type, 'added');
  },
  'an unknown named sender waits until you add it, then gets its own wallet'() {
    const s = B.emptyState();
    const body = 'Your acct 1234 has been debited GHS 40.00 for KOJO SHOP. Avail Bal: GHS 960.00. Trans ID: RB12345678';
    assert.equal(run(s, [sms('AsanteRB', body, t0)])[0].type, 'newSender');
    assert.equal(B.addSender(s, 'Asante RB'), 'ok');
    assert.equal(s.newSenders.AsanteRB, undefined);
    assert.equal(B.senderTrust(s, 'ASANTE-RB'), 'mine');
    assert.equal(run(s, [sms('AsanteRB', body, t0)])[0].type, 'added');
    const acc = s.accounts.find(a => a.sender === 'AsanteRB');
    assert.ok(acc);
    assert.equal(B.balanceOf(s, acc.id).value, 960);
  },
  'a sender ID you add must be letters and digits, 11 at most, and not already listed'() {
    const s = B.emptyState();
    assert.equal(B.addSender(s, '0244123456'), 'bad');
    assert.equal(B.addSender(s, 'ThisNameIsTooLong'), 'bad');
    assert.equal(B.addSender(s, 'x'), 'bad');
    assert.equal(B.addSender(s, 'GCB Bank'), 'known');
    assert.equal(B.addSender(s, 'MyCU'), 'ok');
    assert.equal(B.addSender(s, 'mycu'), 'dup');
    B.dropSender(s, 'MYCU');
    assert.equal(s.trustedSenders.mine.length, 0);
  },
  'trusted senders survive a backup and a restore into another phone'() {
    const s = B.emptyState();
    B.trustProvider(s, 'gcb', false);
    B.addSender(s, 'MyCU');
    const b = B.readBackup(B.toBackup(s, t0));
    assert.deepEqual(b.trusted, { off: ['gcb'], mine: ['MyCU'] });
    const other = B.emptyState();
    B.mergeBackup(other, b);
    assert.equal(B.senderTrust(other, 'GCB'), 'off');
    assert.equal(B.senderTrust(other, 'MYCU'), 'mine');
  },
  'records saved before 4.1 get an empty trusted list'() {
    const old = B.emptyState();
    delete old.trustedSenders;
    const s = B.upgrade({ ...B.emptyState(), ...old, trustedSenders: undefined });
    assert.deepEqual(s.trustedSenders, { off: [], mine: [] });
  },
  'every entry is income, an expense or a transfer'() {
    const s = B.emptyState();
    const bank = B.addAccount(s, { name: 'Bank', kind: 'bank' });
    const inc = B.addManual(s, { kind: 'in', acc: 'cash', amount: 50, title: 'Gift', cat: 'Money received', when: t0 });
    const exp = B.addManual(s, { kind: 'out', acc: 'cash', amount: 20, title: 'Waakye', cat: 'Food & Chop', when: t0 });
    const mv = B.addManual(s, { kind: 'move', acc: 'cash', to: bank.id, amount: 30, when: t0 });
    assert.deepEqual([inc, exp, mv].map(B.kindOf), ['income', 'expense', 'transfer']);
    const f = B.flows(s.txs);
    assert.equal(f.income, 50);
    assert.equal(f.spent, 20);
  },
  'an expense turned into income moves the balance the other way'() {
    const s = B.emptyState();
    B.setBalance(s, 'cash', 100, t0 - H);
    const t = B.addManual(s, { kind: 'out', acc: 'cash', amount: 20, title: 'Kofi', cat: 'Other', when: t0 });
    assert.equal(B.balanceOf(s, 'cash').value, 80);
    assert.ok(B.setKind(s, t, 'income'));
    assert.equal(t.dir, 'in');
    assert.equal(t.cat, 'Money received');
    assert.equal(B.balanceOf(s, 'cash').value, 120);
    assert.equal(B.setKind(s, t, 'income'), false);
  },
  'an expense turned into a transfer adds the other side and stops counting as spending'() {
    const s = B.emptyState();
    const bank = B.addAccount(s, { name: 'Bank', kind: 'bank' });
    B.setBalance(s, bank.id, 0, t0 - H);
    const t = B.addManual(s, { kind: 'out', acc: 'cash', amount: 40, title: 'Bank deposit', cat: 'Other', when: t0 });
    assert.equal(B.setKind(s, t, 'transfer', 'cash'), false);
    assert.ok(B.setKind(s, t, 'transfer', bank.id));
    assert.equal(B.kindOf(t), 'transfer');
    assert.equal(B.balanceOf(s, bank.id).value, 40);
    assert.equal(B.flows(s.txs).spent, 0);
    assert.ok(B.setKind(s, t, 'expense'));
    assert.equal(s.txs.length, 1);
    assert.equal(B.balanceOf(s, bank.id).value, 0);
    assert.equal(B.flows(s.txs).spent, 40);
  },
  'a cash withdrawal turned into an expense stays an expense when read again'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', CASH_OUT, t0)]);
    const t = s.txs.find(x => x.dir === 'out' && x.acc !== 'cash');
    assert.equal(B.kindOf(t), 'transfer');
    B.setKind(s, t, 'expense');
    run(s, [sms('MobileMoney', CASH_OUT, t0)]);
    assert.equal(B.kindOf(t), 'expense');
    assert.equal(s.txs.length, 1);
  },
  'clearing records keeps wallets, their balances and trusted senders, and old messages stay out'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('10.00', '90.00', 'C1'), t0)]);
    B.addSender(s, 'MyCU');
    s.goals.push({ id: 'g1', name: 'Rent', target: 100, saved: 10, by: null });
    s.rates = { USD: { r: 15, at: t0 } };
    const mtn = s.accounts.find(a => a.provider === 'mtn');
    assert.equal(B.clearRecords(s, t0 + H), 1);
    assert.equal(s.txs.length + s.goals.length, 0);
    assert.ok(s.accounts.includes(mtn));
    assert.equal(B.balanceOf(s, mtn.id).value, 90);
    assert.equal(s.rates.USD.r, 15);
    assert.equal(B.senderTrust(s, 'MyCU'), 'mine');
    run(s, [sms('MobileMoney', paid('10.00', '90.00', 'C1'), t0)]);
    assert.equal(s.txs.length, 0);
  }
});

const got = (amt, bal, txn, from = 'AMA TEST') => `Payment received for GHS ${amt} from ${from} Current Balance: GHS ${bal} . Available Balance: GHS ${bal}. Reference: x. Transaction ID: ${txn}. TRANSACTION FEE: 0.00`;
const mtnOf = s => s.accounts.find(a => a.provider === 'mtn');
Object.assign(tests, {
  'a loan taken is not income, paying it back is not spending, and only the interest counts'() {
    const s = B.emptyState();
    B.setBalance(s, 'cash', 100, t0 - H);
    const d = B.addDebt(s, { type: 'payable', counterparty: 'Fido', principal: 500, interestFee: 50, acc: 'cash', moved: true, asLiabilityWallet: true, when: t0 }, t0);
    assert.equal(B.balanceOf(s, 'cash').value, 600);
    assert.equal(B.flows(s.txs).income, 0);
    assert.equal(B.kindOf(s.txs[0]), 'debt');
    assert.deepEqual(B.liabilities(s).map(x => x.value), [-550]);
    B.payDebt(s, d.id, { acc: 'cash', amount: 300, when: t0 + H }, t0);
    assert.equal(B.flows(s.txs).spent, 0);
    assert.equal(B.debtLeft(d), 250);
    B.payDebt(s, d.id, { acc: 'cash', amount: 250, when: t0 + 2 * H }, t0);
    const f = B.flows(s.txs);
    assert.equal(f.spent, 50);
    assert.equal(f.byCat[B.LOANFEE], 50);
    assert.equal(d.status, 'settled');
    assert.equal(B.liabilities(s).length, 0);
    assert.equal(B.balanceOf(s, 'cash').value, 50);
  },
  'the main currency shows cedis in dollars at your rate, or counts the same numbers as naira'() {
    assert.deepEqual(B.readMain(undefined), { c: 'GHS', mode: 'show', r: 0 });
    assert.deepEqual(B.readMain({ c: 'USD', mode: 'show', r: 0 }), { c: 'GHS', mode: 'show', r: 0 }, 'showing needs a rate');
    assert.deepEqual(B.readMain({ c: 'XXX', mode: 'count' }), { c: 'GHS', mode: 'show', r: 0 });
    const usd = B.readMain({ c: 'USD', mode: 'show', r: 15.6 });
    assert.equal(B.shown(usd, 156), 10);
    assert.equal(B.fromShown(usd, 10), 156);
    assert.equal(B.shown(usd, null), null);
    assert.equal(B.mainSign(usd), '$');
    const ngn = B.readMain({ c: 'NGN', mode: 'show', r: 9.5 });
    assert.equal(B.shown(ngn, 9.5), 1000, 'the naira rate is cedis for 1,000 naira');
    const count = B.readMain({ c: 'NGN', mode: 'count', r: 9.5 });
    assert.deepEqual(count, { c: 'NGN', mode: 'count', r: 0 });
    assert.equal(B.shown(count, 250), 250);
    assert.equal(B.fromShown(count, 250), 250);
    assert.equal(B.mainSign(count), '₦');
    const s = B.upgrade({ ...B.emptyState(), main: { c: 'EUR', mode: 'show', r: '17.2' } });
    assert.deepEqual(s.main, { c: 'EUR', mode: 'show', r: 17.2 });
  },
  'a typed repayment that its alert later confirms stays when the debt is deleted'() {
    const s = B.emptyState();
    const mtn = B.addAccount(s, { name: 'MTN MoMo', kind: 'momo', provider: 'mtn' });
    B.setBalance(s, mtn.id, 1000, t0 - H);
    const d = B.addDebt(s, { type: 'payable', counterparty: 'Kofi', principal: 200, acc: mtn.id, moved: false, when: t0 }, t0);
    const typed = B.payDebt(s, d.id, { acc: mtn.id, amount: 120, when: t0 + H }, t0 + H);
    assert.ok(s.txs.some(t => t.debtMade), 'the typed repayment is marked as made for the debt');
    const r = B.importMessage(s, { id: 9, sender: 'MobileMoney', sim: 1, ts: t0 + 2 * H, body: paid('120.00', '880.00', '81000001') }, B.makeIndex(s), t0 + 2 * H);
    assert.equal(r.type, 'merged');
    assert.equal(r.tx.debt, d.id);
    assert.ok(!r.tx.debtMade);
    B.removeDebt(s, d.id);
    assert.equal(s.txs.length, 1, 'the confirmed payment is kept');
    assert.ok(!s.txs[0].debt);
    void typed;
  },
  'money lent out is not spending, and net worth counts it as still yours'() {
    const s = B.emptyState();
    B.setBalance(s, 'cash', 200, t0 - H);
    B.addDebt(s, { type: 'receivable', counterparty: 'Kofi', principal: 80, acc: 'cash', moved: true, when: t0 }, t0);
    B.addDebt(s, { type: 'payable', counterparty: 'Susu group', principal: 30, acc: 'cash', moved: false }, t0);
    assert.equal(B.total(s).value, 120);
    assert.equal(B.flows(s.txs).spent, 0);
    assert.deepEqual(B.netWorth(s), { value: 170, owe: 30, owed: 80 });
  },
  'an entry from an alert turns into a debt and back, keeping its wallet balance'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', got('500.00', '600.00', 'L1', 'FIDO'), t0)]);
    const t = s.txs[0];
    assert.equal(t.loanAsk, true);
    assert.equal(B.flows(s.txs).income, 0);
    const d = B.addDebt(s, { type: 'payable', counterparty: 'Fido', principal: 500, tx: t.id }, t0);
    assert.equal(t.debt, d.id);
    assert.ok(!t.loanAsk);
    assert.equal(B.balanceOf(s, mtnOf(s).id).value, 600);
    assert.equal(B.linkDebt(s, t, d.id, 'pay'), false, 'money in cannot pay back a loan you took');
    assert.ok(B.setKind(s, t, 'income'));
    assert.equal(B.kindOf(t), 'income');
    assert.equal(d.history.length, 0);
    assert.equal(B.flows(s.txs).income, 500);
  },
  'a payment from MoMo becomes a repayment of an open loan'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('100.00', '400.00', 'R1', 'QWIKLOAN'), t0)]);
    const t = s.txs[0];
    const d = B.addDebt(s, { type: 'payable', counterparty: 'Qwikloan', principal: 300, acc: mtnOf(s).id, asLiabilityWallet: true }, t0);
    assert.ok(B.linkDebt(s, t, d.id, 'pay'));
    assert.equal(d.paid, 100);
    assert.deepEqual(B.liabilities(s).map(x => x.value), [-200]);
    assert.equal(B.flows(s.txs).spent, 0);
  },
  'removing a debt removes the entries made for it and frees the ones from alerts'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', paid('100.00', '400.00', 'R2', 'AMA'), t0)]);
    const fromAlert = s.txs[0];
    const d = B.addDebt(s, { type: 'receivable', counterparty: 'Ama', principal: 100, tx: fromAlert.id }, t0);
    B.payDebt(s, d.id, { acc: 'cash', amount: 40 }, t0 + H);
    assert.equal(s.txs.length, 2);
    assert.equal(B.removeDebt(s, d.id), 1);
    assert.equal(s.txs.length, 1);
    assert.equal(B.kindOf(fromAlert), 'expense');
    assert.equal(s.debts.length, 0);
  },
  'a lender\'s own text asks to be logged as a loan and books nothing'() {
    const s = B.emptyState();
    const r = run(s, [sms('FIDO GH', 'Your loan of GHS 500.00 has been disbursed. You received GHS 500.00. Repay by 20/12/2026.', t0)]);
    assert.equal(r[0].type, 'loan');
    assert.equal(s.txs.length, 0);
    assert.equal(s.loanNotes.length, 1);
    assert.equal(s.loanNotes[0].amount, 500);
    run(s, [sms('MobileMoney', got('500.00', '500.00', 'L2', 'FIDO'), t0 + 60000)]);
    assert.equal(B.loanMatch(s, s.loanNotes[0]), s.txs[0]);
    B.dropLoanNote(s, s.loanNotes[0].key);
    assert.equal(s.loanNotes.length, 0);
  },
  '"not a loan" counts the entry and that name does not ask again'() {
    const s = B.emptyState();
    run(s, [sms('MobileMoney', got('50.00', '50.00', 'N1', 'FIDO'), t0)]);
    B.notALoan(s, s.txs[0]);
    assert.equal(B.flows(s.txs).income, 50);
    run(s, [sms('MobileMoney', got('20.00', '70.00', 'N2', 'FIDO'), t0 + H)]);
    assert.ok(!s.txs[1].loanAsk);
  },
  'a fresh alert whose balance does not add up waits and moves nothing'() {
    const s = B.emptyState();
    const now = t0 + 3 * H;
    const ix = () => B.makeIndex(s);
    B.importMessage(s, sms('MobileMoney', paid('10.00', '200.00', 'F1'), t0), ix(), now);
    const r = B.importMessage(s, sms('MobileMoney', got('500.00', '1,500.00', 'F2', 'KWAKU'), t0 + H), ix(), now);
    const mtn = mtnOf(s).id;
    assert.equal(r.tx.held, true);
    assert.equal(B.balanceOf(s, mtn).value, 200);
    assert.equal(B.flows(s.txs).income, 0);
    B.release(s, r.tx);
    assert.equal(B.balanceOf(s, mtn).value, 1500);
    const ok = B.importMessage(s, sms('MobileMoney', got('100.00', '1,600.00', 'F3'), t0 + 2 * H), ix(), now);
    assert.ok(!ok.tx.held);
    const old = B.importMessage(s, sms('MobileMoney', got('5.00', '9.00', 'F4'), t0 + 2.5 * H), ix(), t0 + 9 * 24 * H);
    assert.ok(!old.tx.held, 'messages read days later are not held');
  },
  'debts survive a backup and land in another phone once'() {
    const s = B.emptyState();
    const d = B.addDebt(s, { type: 'payable', counterparty: 'Fido', principal: 200, interestFee: 20, acc: 'cash', moved: true, asLiabilityWallet: true, dueDate: t0 + 24 * H }, t0);
    B.payDebt(s, d.id, { acc: 'cash', amount: 50 }, t0);
    const b = B.readBackup(B.toBackup(s, t0));
    assert.equal(b.debts.length, 1);
    const other = B.emptyState();
    B.mergeBackup(other, b);
    B.mergeBackup(other, b);
    assert.equal(other.debts.length, 1);
    assert.equal(B.debtLeft(other.debts[0]), 170);
    assert.equal(other.txs.filter(t => t.debt).length, 2);
  },
  'due within 3 days or late shows up, settled and later ones do not'() {
    const s = B.emptyState();
    const day = 24 * H;
    B.addDebt(s, { type: 'payable', counterparty: 'A', principal: 10, dueDate: t0 + 2 * day }, t0);
    B.addDebt(s, { type: 'payable', counterparty: 'B', principal: 10, dueDate: t0 - day }, t0);
    B.addDebt(s, { type: 'payable', counterparty: 'C', principal: 10, dueDate: t0 + 9 * day }, t0);
    const done = B.addDebt(s, { type: 'receivable', counterparty: 'D', principal: 10, dueDate: t0 }, t0);
    B.settleDebt(s, done.id, true);
    assert.deepEqual(B.dueSoon(s, t0).map(x => [x.debt.counterparty, x.days]), [['B', -1], ['A', 2]]);
  },
  'clearing records also clears debts and lender notes'() {
    const s = B.emptyState();
    B.addDebt(s, { type: 'payable', counterparty: 'A', principal: 10, acc: 'cash', moved: true }, t0);
    run(s, [sms('Qwikloan', 'Your Qwikloan of GHS 100.00 has been disbursed to your wallet.', t0)]);
    B.clearRecords(s, t0 + H);
    assert.equal(s.debts.length + s.loanNotes.length, 0);
    run(s, [sms('Qwikloan', 'Your Qwikloan of GHS 100.00 has been disbursed to your wallet.', t0)]);
    assert.equal(s.loanNotes.length, 0);
  },
  'records from 3.7.2 and 4.0.2 load with balances, wallets and goals intact'() {
    const v372 = { v: 3, accounts: [{ id: 'cash', name: 'Cash', kind: 'cash', provider: null, sender: null, tail: '', sim: null, hidden: false, check: { value: 50, when: t0, ts: t0, from: 'you' } }, { id: 'a1', name: 'MTN MoMo', kind: 'momo', provider: 'mtn', sender: 'MobileMoney', tail: '', sim: null, hidden: false, check: null }],
      txs: [{ id: 't1', acc: 'a1', dir: 'in', amount: 300, fee: 0, title: 'AMA', cat: 'Money received', when: t0, ts: t0, bal: 300, ref: '', key: 'i:mtn:1:in', src: 'sms', smsId: 1, sim: null, dateFrom: 'message', link: null }],
      skipped: {}, rules: {}, unread: [], newSenders: {}, ignoredSenders: {}, closed: [], goal: { name: 'Rent', target: 1000, saved: 200 }, plan: null, channels: {}, routes: {}, own: {}, myCats: [], sync: { since: 0, last: 0, ranAt: 0 } };
    const s = B.upgrade({ ...B.emptyState(), ...JSON.parse(JSON.stringify(v372)) });
    assert.equal(B.balanceOf(s, 'a1').value, 300);
    assert.equal(B.balanceOf(s, 'cash').value, 50);
    assert.equal(s.goals[0].saved, 200);
    assert.deepEqual([s.debts, s.loanNotes], [[], []]);
    const v402 = { ...v372, goals: [{ id: 'g1', name: 'Rent', target: 1000, saved: 250, by: null }], trustedSenders: undefined };
    delete v402.goal;
    const s2 = B.upgrade({ ...B.emptyState(), ...JSON.parse(JSON.stringify(v402)) });
    assert.equal(B.total(s2).value, 350);
    assert.equal(s2.goals[0].saved, 250);
    assert.deepEqual(s2.trustedSenders, { off: [], mine: [] });
  },
  'profiles: the first keeps sk_v3, others get their own key, and a broken list is put right'() {
    assert.equal(B.profileKey('main'), 'sk_v3');
    const reg = B.readProfiles('not json');
    assert.deepEqual(reg, { active: 'main', list: [{ id: 'main', name: 'Personal' }] });
    const biz = B.addProfile(reg, 'Business');
    assert.equal(B.profileKey(biz.id), 'sk_v3_p_' + biz.id);
    assert.equal(B.addProfile(reg, 'business'), null);
    reg.active = biz.id;
    const back = B.readProfiles(JSON.stringify(reg));
    assert.equal(back.active, biz.id);
    assert.equal(B.removeProfile(back, 'main'), false);
    assert.ok(B.removeProfile(back, biz.id));
    assert.equal(back.active, 'main');
    assert.equal(B.readProfiles(JSON.stringify({ active: 'gone', list: [{ id: '<x>', name: 'bad' }] })).active, 'main');
  },
  async 'a PIN is stored salted and hashed, and only the right one opens'() {
    const p = { id: 'main', name: 'Personal', pin: await B.makePin('2580') };
    assert.ok(!JSON.stringify(p).includes('2580'));
    assert.equal(p.pin.hash.length, 64);
    assert.ok(await B.pinMatches(p, '2580'));
    assert.equal(await B.pinMatches(p, '2581'), false);
    assert.equal(await B.makePin('12a4'), null);
    const again = await B.makePin('2580');
    assert.notEqual(again.hash, p.pin.hash, 'a new salt every time');
    assert.ok(B.readProfiles(JSON.stringify({ list: [p] })).list[0].pin);
  }
});

(async () => {
  let bad = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); } catch (e) { bad++; console.log('FAIL ' + name + '\n  ' + e.message.split('\n').slice(0, 6).join('\n  ')); }
  }
  console.log(bad ? `${bad} failed` : `all ${Object.keys(tests).length} tests pass`);
  process.exit(bad ? 1 : 0);
})();
