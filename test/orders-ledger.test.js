const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderHistory() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '28/12/2021' },
      { id: 3, date: '30/01/2022' }
    ]
  };
}

function meeraLedger() {
  return {
    customers: [{ id: 1, name: 'Meera', totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 1
  };
}

test('CURRENT BEHAVIOUR: a date-picker from filter includes orders on or after the date', function () {
  const result = orders.list(orderHistory(), { from: '2022-01-30' });
  assert.deepEqual(result.map(order => order.id), [1, 3]);
});

test('CURRENT BEHAVIOUR: a date-picker to filter includes orders on or before the date', function () {
  const result = orders.list(orderHistory(), { to: '2022-01-30' });
  assert.deepEqual(result.map(order => order.id), [3, 2]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns year-first comparison keys', function () {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns an empty key for missing dates', function () {
  assert.equal(dates.normalizeDateKey(), '');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlements update Meera’s totals', function () {
  const db = meeraLedger();
  const result = ledger.recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(db.nextSettlementId, 2);
});

for (const amount of [0, -500]) {
  test('CURRENT BEHAVIOUR: rejects a settlement of ' + amount + ' without changing the ledger', function () {
    const db = meeraLedger();
    const result = ledger.recordSettlement(db, 1, amount);

    assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
    assert.deepEqual(db, meeraLedger());
  });
}

test('Order history sorts newest first by calendar date', function () {
  assert.deepEqual(orders.list(orderHistory()).map(order => order.id), [1, 3, 2]);
});

test('Order history includes the calendar dates at both date-picker bounds', function () {
  const result = orders.list(orderHistory(), { from: '2022-01-30', to: '2022-03-15' });
  assert.deepEqual(result.map(order => order.id), [1, 3]);
});

test('A JSON string settlement of 500 leaves Meera with a balance of 732.01', function () {
  const db = meeraLedger();
  const result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
});

test('Non-numeric settlement text is rejected without changing the ledger', function () {
  const db = meeraLedger();
  const result = ledger.recordSettlement(db, 1, 'invalid');

  assert.equal(result.ok, false);
  assert.deepEqual(db, meeraLedger());
});
