const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');
const fixture = require('../data/db.json');
const fresh = () => structuredClone(fixture);

test('sellable stock excludes wholesale reservations, floors at zero', () => {
  assert.equal(inventory.getSellableStock({stock: 4, reserved: 3}), 1);
  assert.equal(inventory.getSellableStock({stock: 1, reserved: 3}), 0);
});
test('a quantity below sellable succeeds; above sellable and unknown SKU fail', () => {
  const db = fresh();
  assert.equal(inventory.check(db.products,[{id:4,qty:17}]).ok,true);
  assert.equal(inventory.check(db.products,[{id:4,qty:19}]).ok,false);
  assert.equal(inventory.check(db.products,[{id:999,qty:1}]).ok,false);
});
test('reserve deducts physical stock without altering wholesale holds', () => {
  const db = fresh(), product = inventory.find(db.products,4);
  inventory.reserve(db.products,[{id:4,qty:2}]);
  assert.equal(product.stock,20);
  assert.equal(product.reserved,4);
});
test('cancellation marks order, reverses Khata, and rejects repeat or missing order', () => {
  const db = fresh(), customer = db.customers.find(c=>c.id===4);
  const result = orders.cancel(db,1007,'Test');
  assert.equal(result.ok,true);
  assert.equal(result.order.status,'cancelled');
  assert.equal(result.order.cancelReason,'Test');
  assert.equal(customer.totalBilled,0);
  assert.equal(customer.balance,200);
  assert.equal(orders.cancel(db,1007).ok,false);
  assert.equal(orders.cancel(db,9999).ok,false);
});
