const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function history(filters) {
  const db = { orders: [
    { id: 1001, date: '28/12/2021' },
    { id: 1008, date: '15/03/2022' },
    { id: 1004, date: '30/01/2022' }
  ] };
  return orders.list(db, filters).map(order => order.id);
}

test('history sorts newest first across months and years', () => {
  assert.deepEqual(history(), [1008, 1004, 1001]);
});

test('from and to use inclusive calendar dates', () => {
  assert.deepEqual(history({ from: '2022-01-30' }), [1008, 1004]);
  assert.deepEqual(history({ to: '2022-01-30' }), [1004, 1001]);
  assert.deepEqual(history({ from: '2022-01-30', to: '2022-03-15' }), [1008, 1004]);
});

test('normalizeDateKey returns ISO keys for both formats', () => {
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

function account() {
  return {
    customers: [{ id: 1, name: 'Meera Joshi', openingBalance: 0, totalBilled: 2432.01,
      totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('numeric 500 reduces the balance to ₹732.01', () => {
  const db = account();
  const result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('string 500 adds a numeric ₹500 settlement', () => {
  const db = account();
  const result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('zero and negative settlements leave the account unchanged', () => {
  for (const amount of [0, -500]) {
    const db = account();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, account());
  }
});

test('invalid amounts leave balances, entries and IDs unchanged', () => {
  for (const amount of ['abc', '', ' ', '0', '-1', NaN, Infinity, 'Infinity', true, [500], null,
    0.001, '1e308', Number.MAX_SAFE_INTEGER]) {
    const db = account();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, account());
  }
});

test('a cross-year range includes both endpoints newest first', () => {
  assert.deepEqual(history({ from: '2021-12-28', to: '2022-03-15' }), [1008, 1004, 1001]);
  assert.equal(dates.getFiscalYear('31/03/2023'), 'FY22-23');
  assert.equal(dates.getFiscalYear('2023-04-01'), 'FY23-24');
});

test('numeric and string payments produce identical ledger entries and balances', () => {
  const numeric = account();
  const text = account();
  ledger.recordSettlement(numeric, 1, 500);
  ledger.recordSettlement(text, 1, '500');
  assert.deepEqual(text, numeric);
});

test('a settlement in paise keeps the entry and customer total consistent', () => {
  const db = account();
  assert.equal(ledger.recordSettlement(db, 1, '500.01').ok, true);
  assert.equal(db.settlements[0].amount, 500.01);
  assert.equal(db.customers[0].totalSettled, 1700.01);
  assert.equal(db.customers[0].balance, 732);
});
