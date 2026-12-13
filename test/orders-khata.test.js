const test = require('node:test');
const assert = require('node:assert/strict');
const sampleDb = require('../data/db.json');
const dates = require('../lib/dates');
const orders = require('../lib/orders');
const ledger = require('../lib/ledger');

function freshDb() {
  return JSON.parse(JSON.stringify(sampleDb));
}

test('orders.list keeps search and status filtering', () => {
  const db = freshDb();
  assert.deepEqual(orders.list(db, { search: 'meera' }).map(order => order.id).sort(), [1001, 1006]);
  assert.deepEqual(orders.list(db, { status: 'pending' }).map(order => order.id), [1007]);
});

test('recordSettlement accepts a numeric amount and updates settlement and balance', () => {
  const db = freshDb();
  const result = ledger.recordSettlement(db, 1, 500, 'upi', 'test');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
  assert.equal(db.settlements[0].mode, 'upi');
});

test('chargeOrderToKhata enforces the customer credit limit', () => {
  const db = freshDb();
  const result = ledger.chargeOrderToKhata(db, 1, 4000);
  assert.equal(result.ok, false);
  assert.match(result.error, /credit limit exceeded/i);
});

test('orders.list filters a chronological date range and sorts newest first', () => {
  const db = freshDb();
  assert.deepEqual(
    orders.list(db, { from: '2021-12-28', to: '2022-02-05' }).map(order => order.id),
    [1005, 1004, 1003, 1002, 1001]
  );
});

test('normalizeDateKey produces one chronological key for both accepted date formats', () => {
  assert.equal(dates.normalizeDateKey('28/12/2021'), '2021-12-28');
  assert.equal(dates.normalizeDateKey('2021-12-28'), '2021-12-28');
});

test('getFiscalYear accepts Indian and ISO dates around the fiscal-year boundary', () => {
  assert.equal(dates.getFiscalYear('28/12/2021'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-01-05'), 'FY21-22');
  assert.equal(dates.getFiscalYear('05/04/2022'), 'FY22-23');
});

test('getFiscalYear returns the fallback for empty and invalid dates', () => {
  for (const value of ['', null, '2022-02-30', 'not-a-date']) {
    assert.equal(dates.getFiscalYear(value), 'FY21-22', String(value));
  }
});

test('recordSettlement adds numeric strings as numbers and rejects invalid amounts without mutation', () => {
  const db = freshDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'test');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(typeof result.customer.totalSettled, 'number');
  assert.equal(result.customer.balance, 732.01);

  for (const amount of ['abc', NaN, Infinity, '0', 0, -10]) {
    const invalidDb = freshDb();
    const before = JSON.parse(JSON.stringify(invalidDb));
    assert.equal(ledger.recordSettlement(invalidDb, 1, amount, 'upi', 'test').ok, false, String(amount));
    assert.deepEqual(invalidDb, before, String(amount));
  }
});


test('orders.list breaks same-day ties by newer numeric id first', () => {
  const db = freshDb();
  db.orders.push(
    { id: 9001, date: '2022-03-10', status: 'completed' },
    { id: 9002, date: '10/03/2022', status: 'completed' }
  );
  assert.deepEqual(orders.list(db, { from: '2022-03-10', to: '2022-03-10' }).map(order => order.id), [9002, 9001]);
});

