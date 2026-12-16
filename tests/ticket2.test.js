'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var dates = require('../lib/dates');
var orders = require('../lib/orders');
var ledger = require('../lib/ledger');

function makeOrder(id, date, status, customer, coupon) {
  return {
    id: id,
    date: date,
    status: status,
    customer: customer || 'Walk-in',
    coupon: coupon || ''
  };
}

test('date keys normalize picker and stored dates to sortable keys', function () {
  assert.equal(dates.dateSortKey('2022-03-05'), '20220305');
  assert.equal(dates.dateSortKey('05/03/2022'), '20220305');
});

test('single-digit stored dates sort and filter as real calendar dates', function () {
  var db = {
    orders: [
      makeOrder(1, '5/3/2022'),
      makeOrder(2, '15/03/2022')
    ]
  };

  assert.equal(dates.dateSortKey('5/3/2022'), '20220305');
  assert.deepEqual(orders.list(db, {}).map(function (order) { return order.id; }), [2, 1]);
  assert.deepEqual(orders.list(db, { from: '2022-03-10' }).map(function (order) { return order.id; }), [2]);
});

test('order history sorts newest first and uses descending IDs on the same date', function () {
  var db = {
    orders: [
      makeOrder(10, '04/03/2022'),
      makeOrder(11, '05/03/2022'),
      makeOrder(12, '05/03/2022')
    ]
  };

  assert.deepEqual(orders.list(db, {}).map(function (order) { return order.id; }), [12, 11, 10]);
});

test('order history filters inclusively by date, status, and searchable fields', function () {
  var db = {
    orders: [
      makeOrder(1001, '04/03/2022', 'completed', 'Meera Joshi'),
      makeOrder(1002, '05/03/2022', 'pending', 'Anil Kulkarni', 'SAVE10'),
      makeOrder(1003, '06/03/2022', 'cancelled', 'Walk-in')
    ]
  };

  assert.deepEqual(orders.list(db, {
    from: '2022-03-05',
    to: '2022-03-05',
    status: 'pending',
    search: 'save10'
  }).map(function (order) { return order.id; }), [1002]);
});

test('cancelling a Khata order restores deducted stock and reverses its debit once', function () {
  var db = {
    products: [{ id: 7, stock: 8, reserved: 0 }],
    customers: [{ id: 4, name: 'Suresh', openingBalance: 10, totalBilled: 20, totalSettled: 5 }],
    orders: [{
      id: 1007,
      date: '04/03/2022',
      status: 'pending',
      paymentMode: 'khata',
      customerId: 4,
      total: 20,
      items: [{ id: 7, qty: 2 }]
    }]
  };

  var result = orders.cancel(db, 1007, 'Test cancellation');
  assert.equal(result.ok, true);
  assert.equal(db.products[0].stock, 10);
  assert.equal(db.customers[0].totalBilled, 0);
  assert.equal(ledger.listCustomers(db)[0].balance, 5);
  assert.equal(orders.cancel(db, 1007).ok, false);
  assert.equal(db.products[0].stock, 10);
});

test('Khata charges respect the credit limit and settlements reduce the balance', function () {
  var db = {
    customers: [{
      id: 1,
      name: 'Meera',
      creditLimit: 100,
      openingBalance: 20,
      totalBilled: 30,
      totalSettled: 10
    }],
    settlements: [],
    nextSettlementId: 501
  };

  assert.equal(ledger.chargeOrderToKhata(db, 1, 61).ok, false);
  assert.equal(ledger.chargeOrderToKhata(db, 1, 60).ok, true);
  var settlement = ledger.recordSettlement(db, 1, 25, 'upi', 'Part payment');

  assert.equal(settlement.ok, true);
  assert.equal(settlement.customer.balance, 75);
  assert.equal(db.settlements[0].id, 501);
  assert.equal(db.settlements[0].amount, 25);
});
