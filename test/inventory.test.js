'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return {
    id: 41,
    sku: 'TEST-041',
    name: 'Test item',
    hsn: '1006',
    price: 10,
    stock: stock,
    reserved: reserved
  };
}

function orderItem(qty) {
  // Matches the line item shape built in routes/orders.js.
  return {
    id: 41,
    sku: 'TEST-041',
    name: 'Test item',
    hsn: '1006',
    price: 10,
    qty: qty
  };
}

test('CURRENT BEHAVIOUR: inventory.check allows buying the one remaining sellable unit', function () {
  var p = product(1, 0);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepEqual(inventory.check([p], [orderItem(1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects a quantity above one sellable unit', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [orderItem(2)]), {
    ok: false,
    msg: 'Test item is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory.check accepts a zero quantity when one unit is sellable', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [orderItem(0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check allows the one sellable unit after reservations', function () {
  var p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepEqual(inventory.check([p], [orderItem(1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock', function () {
  var p = product(5, 1);
  var item = orderItem(2);
  var db = {
    products: [p],
    orders: [{
      id: 9001,
      status: 'pending',
      paymentMode: 'cash',
      items: [item]
    }]
  };

  var beforeOrder = { stock: p.stock, reserved: p.reserved };
  inventory.reserve(db.products, [item]);
  var afterReserve = { stock: p.stock, reserved: p.reserved };
  var result = orders.cancel(db, 9001, 'Test cancellation');
  var afterCancel = { stock: p.stock, reserved: p.reserved };

  assert.deepEqual(beforeOrder, { stock: 5, reserved: 1 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 1 });
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 5, reserved: 1 });
});

test('Exactly the remaining sellable quantity can be bought, but more cannot', function () {
  var p = product(4, 3);
  assert.deepEqual(inventory.check([p], [orderItem(1)]), { ok: true });
  assert.deepEqual(inventory.check([p], [orderItem(2)]), {
    ok: false,
    msg: 'Test item is out of stock (1 sellable available)'
  });
});

test('Cancelling a pending order restores its stock exactly once', function () {
  var p = product(5, 1);
  var item = orderItem(2);
  var db = {
    products: [p],
    orders: [{
      id: 9002,
      status: 'pending',
      paymentMode: 'cash',
      items: [item]
    }]
  };

  inventory.reserve(db.products, [item]);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 3, reserved: 1 });

  var result = orders.cancel(db, 9002, 'Test cancellation');
  assert.equal(result.ok, true);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 1 });

  var secondResult = orders.cancel(db, 9002, 'Repeat cancellation');
  assert.equal(secondResult.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 1 });
});
