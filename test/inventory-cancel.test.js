const test = require('node:test');
const assert = require('node:assert/strict');
const sampleDb = require('../data/db.json');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function freshDb() {
  return JSON.parse(JSON.stringify(sampleDb));
}

test('inventory.check rejects quantities above sellable stock and empty stock', () => {
  const products = [
    { id: 11, name: 'Spice', stock: 4, reserved: 3 },
    { id: 10, name: 'Out of stock', stock: 0, reserved: 0 }
  ];
  assert.equal(inventory.check(products, [{ id: 11, qty: 2 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 10, qty: 1 }]).ok, false);
});

test('orders.cancel blocks a second cancellation and reverses a Khata debit once', () => {
  const db = freshDb();
  const customer = db.customers.find(item => item.id === 1);
  const initialBilled = customer.totalBilled;
  const result = orders.cancel(db, 1001, 'test cancellation');
  assert.equal(result.ok, true);
  assert.equal(Math.round(customer.totalBilled * 100) / 100, 1305.11);
  assert.equal(orders.cancel(db, 1001, 'again').ok, false);
  assert.equal(Math.round(customer.totalBilled * 100) / 100, 1305.11);
});

test('orders.cancel rejects unsupported states without changing stock or ledger', () => {
  const db = freshDb();
  const order = db.orders.find(item => item.id === 1001);
  const product = db.products.find(item => item.id === order.items[0].id);
  order.status = 'shipped';
  const beforeStock = product.stock;
  const beforeBilled = db.customers.find(item => item.id === order.customerId).totalBilled;
  assert.equal(orders.cancel(db, order.id, 'invalid state').ok, false);
  assert.equal(product.stock, beforeStock);
  assert.equal(db.customers.find(item => item.id === order.customerId).totalBilled, beforeBilled);
  assert.equal(order.status, 'shipped');
});

test('inventory.check allows exact sellable stock and rejects excess quantity', () => {
  const db = freshDb();
  const ghee = db.products.find(product => product.id === 6);
  const spice = db.products.find(product => product.id === 11);
  assert.equal(inventory.check(db.products, [{ id: 6, qty: 1 }]).ok, true);
  assert.equal(inventory.check(db.products, [{ id: 11, qty: 1 }]).ok, true);
  assert.equal(inventory.check(db.products, [{ id: 11, qty: 2 }]).ok, false);
  assert.equal(inventory.getSellableStock(ghee), 1);
  assert.equal(inventory.getSellableStock(spice), 1);
});

test('inventory.check rejects invalid quantities and aggregate duplicate lines above stock', () => {
  const products = [{ id: 11, name: 'Spice', stock: 4, reserved: 3 }];
  assert.equal(inventory.check(products, [{ id: 11, qty: 0 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 11, qty: NaN }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 11, qty: 1 }, { id: 11, qty: 1 }]).ok, false);
});

test('reserve then cancel restores stock by item id and preserves wholesale reservations', () => {
  const db = freshDb();
  const product = db.products.find(item => item.id === 1);
  const initialStock = product.stock;
  const initialReserved = product.reserved;
  const order = {
    id: 9001, date: '2022-03-16', customer: 'Test', customerId: null,
    paymentMode: 'cash', status: 'completed', items: [{ id: 1, qty: 3 }], total: 0
  };
  db.orders.push(order);
  inventory.reserve(db.products, order.items);
  assert.equal(product.stock, initialStock - 3);
  const result = orders.cancel(db, order.id, 'test restoration');
  assert.equal(result.ok, true);
  assert.equal(product.stock, initialStock);
  assert.equal(product.reserved, initialReserved);
});


test('inventory.release supports legacy productId item keys', () => {
  const products = [{ id: 1, stock: 15, reserved: 2 }];
  inventory.release(products, [{ productId: 1, qty: 3 }]);
  assert.equal(products[0].stock, 18);
  assert.equal(products[0].reserved, 2);
});
