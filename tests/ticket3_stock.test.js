'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('stock checks permit an order equal to sellable stock and reserve/release quantities', function () {
  var products = [{ id: 7, name: 'Item', stock: 4, reserved: 1 }];
  var items = [{ id: 7, qty: 3 }];

  assert.deepEqual(inventory.check(products, items), { ok: true });
  inventory.reserve(products, items);
  assert.equal(products[0].stock, 1);
  inventory.release(products, items);
  assert.equal(products[0].stock, 4);
  assert.equal(products[0].reserved, 1);
});

test('stock checks aggregate duplicate product lines before accepting an order', function () {
  var products = [{ id: 1, name: 'Item', stock: 5, reserved: 0 }];
  var items = [{ id: 1, qty: 3 }, { id: 1, qty: 3 }];

  assert.equal(inventory.check(products, items).ok, false);
});

test('cancelling a cash order restores its stock only once', function () {
  var db = {
    products: [{ id: 7, stock: 8, reserved: 0 }],
    orders: [{
      id: 1009,
      status: 'completed',
      paymentMode: 'cash',
      items: [{ id: 7, qty: 2 }]
    }]
  };

  assert.equal(orders.cancel(db, 1009).ok, true);
  assert.equal(db.products[0].stock, 10);
  assert.equal(orders.cancel(db, 1009).ok, false);
  assert.equal(db.products[0].stock, 10);
});
