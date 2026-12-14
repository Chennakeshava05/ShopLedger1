'use strict';

var assert = require('node:assert/strict');
var fs = require('node:fs');
var os = require('node:os');
var path = require('node:path');
var test = require('node:test');

var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

var sourceData = path.join(__dirname, '..', 'data', 'db.json');

function disposableDatabase(t) {
  var tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shopledger-ticket2-'));
  var copyPath = path.join(tempDir, 'db.json');
  fs.copyFileSync(sourceData, copyPath);
  t.after(function () {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
  return JSON.parse(fs.readFileSync(copyPath, 'utf8'));
}

test('date helpers normalize browser dates and identify the Indian fiscal year', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.getFiscalYear('15/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('15/04/2022'), 'FY22-23');
});

test('order history filters by status and searches order, customer, or coupon', function (t) {
  var db = disposableDatabase(t);
  db.orders = [
    { id: 21, date: '02/03/2022', status: 'completed', customer: 'Meera Joshi', coupon: 'SAVE10' },
    { id: 22, date: '03/03/2022', status: 'pending', customer: 'Walk-in', coupon: '' }
  ];

  assert.deepEqual(orders.list(db, { status: 'completed', search: 'meera' }).map(function (o) { return o.id; }), [21]);
  assert.deepEqual(orders.list(db, { search: 'save10' }).map(function (o) { return o.id; }), [21]);
  assert.deepEqual(orders.list(db, { status: 'pending' }).map(function (o) { return o.id; }), [22]);
});

test('numeric Khata settlement updates balance and prepends a receipt', function (t) {
  var db = disposableDatabase(t);
  var customer = db.customers[0];
  var result = ledger.recordSettlement(db, customer.id, 100, 'cash', 'Counter payment');

  assert.equal(result.ok, true);
  assert.equal(customer.totalSettled, 1300);
  assert.equal(customer.balance, 1132.01);
  assert.equal(db.settlements[0].amount, 100);
  assert.equal(db.settlements[0].note, 'Counter payment');
});

test('cancelling a Khata order reverses billed balance and rejects a second cancellation', function (t) {
  var db = disposableDatabase(t);
  var order = db.orders[0];
  var customer = db.customers[0];
  var previousBilled = customer.totalBilled;
  var result = orders.cancel(db, order.id, 'Test cancellation');

  assert.equal(result.ok, true);
  assert.equal(order.status, 'cancelled');
  assert.equal(order.cancelReason, 'Test cancellation');
  assert.equal(customer.totalBilled, Math.round((previousBilled - order.total) * 100) / 100);
  assert.match(orders.cancel(db, order.id).error, /already cancelled/);
});

test('order date range and newest-first ordering follow calendar dates', function (t) {
  var db = disposableDatabase(t);
  db.orders = [
    { id: 31, date: '31/12/2021', status: 'completed' },
    { id: 1, date: '01/01/2022', status: 'completed' },
    { id: 20, date: '20/01/2022', status: 'completed' },
    { id: 1 + 100, date: '01/02/2022', status: 'completed' }
  ];

  assert.deepEqual(orders.list(db, {}).map(function (o) { return o.date; }), [
    '01/02/2022', '20/01/2022', '01/01/2022', '31/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-01-31' }).map(function (o) { return o.date; }), [
    '20/01/2022', '01/01/2022'
  ]);
});

test('string settlement amount is stored and added as a number', function (t) {
  var db = disposableDatabase(t);
  var customer = db.customers[0];
  var result = ledger.recordSettlement(db, customer.id, '500', 'upi', 'Browser payment');

  assert.equal(result.ok, true);
  assert.equal(customer.totalSettled, 1700);
  assert.equal(typeof customer.totalSettled, 'number');
  assert.equal(customer.balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
  assert.equal(typeof db.settlements[0].amount, 'number');
});

test('cancelling an order restores its deducted stock only once', function (t) {
  var db = disposableDatabase(t);
  var order = db.orders[0];
  var product = db.products.filter(function (p) { return p.id === order.items[0].id; })[0];
  var stockBeforeCancellation = product.stock;

  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.equal(product.stock, stockBeforeCancellation + order.items[0].qty);
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.equal(product.stock, stockBeforeCancellation + order.items[0].qty);
});
