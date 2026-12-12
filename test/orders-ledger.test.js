'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function makeOrdersDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function makeMeeraDb() {
  return {
    nextSettlementId: 501,
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: []
  };
}

test('CURRENT BEHAVIOUR: orders.list default ordering for mixed DD/MM/YYYY dates', function () {
  var result = orders.list(makeOrdersDb());
  assert.deepEqual(result.map(function (order) { return order.id; }), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: orders.list applies YYYY-MM-DD date-picker range as string bounds', function () {
  var result = orders.list(makeOrdersDb(), { from: '2022-01-01', to: '2022-02-28' });
  assert.deepEqual(result.map(function (order) { return order.id; }), [2]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts date-picker values to DD/MM/YYYY text', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 2022-01-30 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey('28/12/2021'), '28/12/2021');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces Meera balance by ₹500', function () {
  var db = makeMeeraDb();
  var result = ledger.recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement amount is converted before updating totalSettled', function () {
  var db = makeMeeraDb();
  var result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement amount is rejected', function () {
  var result = ledger.recordSettlement(makeMeeraDb(), 1, 0);
  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
});

test('CURRENT BEHAVIOUR: negative settlement amount is rejected', function () {
  var result = ledger.recordSettlement(makeMeeraDb(), 1, -10);
  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
});

test('CURRENT BEHAVIOUR: non-numeric settlement amount is rejected without ledger changes', function () {
  var db = makeMeeraDb();
  var result = ledger.recordSettlement(db, 1, 'not-a-number');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('Orders are listed newest first by calendar date', function () {
  var result = orders.list(makeOrdersDb());
  assert.deepEqual(result.map(function (order) { return order.id; }), [1, 2, 3]);
});

test('Orders date-picker from/to filters include only dates in the requested range', function () {
  var result = orders.list(makeOrdersDb(), { from: '2022-01-01', to: '2022-02-28' });
  assert.deepEqual(result.map(function (order) { return order.id; }), [2]);
});

test('String settlement amount is converted before updating Meera balance', function () {
  var db = makeMeeraDb();
  var result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(typeof result.customer.totalSettled, 'number');
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('Invalid settlement amounts are rejected without changing the ledger', function () {
  [0, -10, 'not-a-number'].forEach(function (amount) {
    var db = makeMeeraDb();
    var result = ledger.recordSettlement(db, 1, amount);

    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});
