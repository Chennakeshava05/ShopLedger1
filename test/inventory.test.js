const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'R1', name: 'Rice', hsn: '1006', price: 60, stock, reserved };
}

function line({ id, sku, name, hsn, price }, qty) {
  return { id, sku, name, hsn, price, qty };
}

function counts({ stock, reserved }) {
  return { stock, reserved };
}

test('last unit accepted', () => {
  const p = product(1, 0);
  assert.equal(inventory.check([p], [line(p, 1)]).ok, true);
});

test('two exceed one sellable unit', () => {
  const p = product(1, 0);
  assert.equal(inventory.check([p], [line(p, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: zero passes stock check', () => {
  const p = product(1, 0);
  assert.equal(inventory.check([p], [line(p, 0)]).ok, true);
});

test('last unreserved unit accepted', () => {
  const p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [line(p, 1)]).ok, true);
  assert.equal(inventory.check([p], [line(p, 2)]).ok, false);
});

test('cancellation restores physical stock', () => {
  const p = product(6, 3);
  const items = [line(p, 2)];
  const db = { products: [p], orders: [{ id: 101, status: 'pending', items }] };
  assert.deepEqual(counts(p), { stock: 6, reserved: 3 });
  inventory.reserve(db.products, items);
  assert.deepEqual(counts(p), { stock: 4, reserved: 3 });
  assert.equal(orders.cancel(db, 101).ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(counts(p), { stock: 6, reserved: 3 });
});

test('combined lines cannot oversell', () => {
  const p = product(6, 3);
  assert.equal(inventory.check([p], [line(p, 2), line(p, 2)]).ok, false);
  assert.equal(inventory.check([p], [line(p, 2), line(p, 1)]).ok, true);
});

test('sell remaining units and restore exactly once', () => {
  const p = product(5, 3);
  const items = [line(p, 2)];
  const db = { products: [p], orders: [{ id: 102, status: 'pending', items }] };
  assert.equal(inventory.check(db.products, items).ok, true);
  inventory.reserve(db.products, items);
  assert.equal(inventory.check(db.products, [line(p, 1)]).ok, false);
  assert.equal(orders.cancel(db, 102).ok, true);
  assert.deepEqual(counts(p), { stock: 5, reserved: 3 });
  assert.equal(orders.cancel(db, 102).ok, false);
  assert.deepEqual(counts(p), { stock: 5, reserved: 3 });
});
