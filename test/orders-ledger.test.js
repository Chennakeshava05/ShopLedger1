const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const march = '15/03/2022';
const january = '30/01/2022';
const december = '28/12/2021';

function history(filters) {
  const db = { orders: [december, march, january].map(date => ({ date })) };
  return orders.list(db, filters).map(order => order.date);
}

test('newest first', () => {
  assert.deepEqual(history(), [march, january, december]);
});

test('from January', () => {
  assert.deepEqual(history({ from: '2022-01-30' }), [march, january]);
});

test('through January', () => {
  assert.deepEqual(history({ to: '2022-01-30' }), [january, december]);
});

test('January to March', () => {
  assert.deepEqual(history({ from: '2022-01-30', to: '2022-03-15' }), [march, january]);
});

test('ISO comparison keys', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(march), '2022-03-15');
});

function account() {
  return {
    customers: [{ id: 1, name: 'Meera', totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }],
    nextSettlementId: 501,
    settlements: []
  };
}

function checkPayment(amount, total, balance, recorded) {
  const db = account();
  const result = ledger.recordSettlement(db, 1, amount);
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, total);
  assert.equal(db.customers[0].balance, balance);
  assert.equal(db.settlements.length, 1);
  assert.equal(db.settlements[0].amount, recorded);
}

test('numeric payment', () => {
  checkPayment(500, 1700, 732.01, 500);
});

test('string payment', () => {
  checkPayment('500', 1700, 732.01, 500);
});

for (const amount of [0, -1, 'abc']) {
  test('reject ' + amount, () => {
    const db = account();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, account());
  });
}

test('inclusive cross-year range', () => {
  assert.deepEqual(history({ from: '2021-12-28', to: '2022-03-15' }), [march, january, december]);
});

test('decimal string payment', () => {
  checkPayment('500.25', 1700.25, 731.76, 500.25);
});

test('reject invalid payment types and overflow', () => {
  for (const amount of [true, [500], {}, '1e999', Number.MAX_VALUE, ' ', null]) {
    const db = account();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, account());
  }
});
