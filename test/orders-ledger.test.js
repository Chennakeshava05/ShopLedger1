const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function dbWithDates() {
  return { orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ] };
}
function settlementDb() {
  return { customers: [{ id: 7, name: 'Meera', openingBalance: 0, totalBilled: 2432.01, totalSettled: 1200 }],
    settlements: [], nextSettlementId: 501 };
}

test('orders.list sorts DD/MM/YYYY dates newest first by calendar date', () => {
  assert.deepEqual(orders.list(dbWithDates()).map(o => o.id), [1, 2, 3]);
});
test('orders.list applies inclusive YYYY-MM-DD picker date range to DD/MM/YYYY orders', () => {
  const db = dbWithDates();
  assert.deepEqual(orders.list(db, { from: '2022-02-01' }).map(o => o.id), [1]);
  assert.deepEqual(orders.list(db, { to: '2022-02-01' }).map(o => o.id), [2, 3]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-03-01' }).map(o => o.id), [2]);
});
test('date helpers preserve normalization and generate sortable calendar keys', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '15/03/2022');
  assert.equal(dates.toDateSortKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.toDateSortKey('15/03/2022'), '2022-03-15');
});
for (const amount of [500, '500']) {
  test(`settlement amount ${JSON.stringify(amount)} is numeric and updates Meera balance`, () => {
    const result = ledger.recordSettlement(settlementDb(), 7, amount, 'upi', 'payment');
    assert.equal(result.ok, true);
    assert.equal(result.customer.totalSettled, 1700);
    assert.equal(result.customer.balance, 732.01);
    assert.equal(result.settlement.amount, 500);
  });
}
for (const [label, amount] of [['zero', 0], ['negative', -10], ['non-numeric', 'abc']]) {
  test(`settlement rejects ${label} amount without changing balances`, () => {
    const db = settlementDb();
    const before = { ...db.customers[0] };
    const result = ledger.recordSettlement(db, 7, amount, 'upi', 'payment');
    assert.equal(result.ok, false);
    assert.deepEqual(db.customers[0], before);
    assert.equal(db.settlements.length, 0);
  });
}
