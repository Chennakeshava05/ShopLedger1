const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

const ghee = { id: 1, sku: 'DRY-001', name: 'A2 Gir Cow Ghee 500ml', hsn: '0405',
  price: 560, stock: 1, reserved: 0 };
const chilli = { id: 2, sku: 'SPC-001', name: 'Byadgi Chilli Powder', hsn: '0904',
  price: 150, stock: 4, reserved: 3 };

function line({ id, sku, name, hsn, price }, qty) {
  return { id, sku, name, hsn, price, qty };
}

test('one remaining unit can be sold', () => {
  assert.equal(inventory.check([ghee], [line(ghee, 1)]).ok, true);
});

test('two units exceed one sellable unit', () => {
  assert.equal(inventory.check([ghee], [line(ghee, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: a zero quantity passes the stock check', () => {
  assert.equal(inventory.check([ghee], [line(ghee, 0)]).ok, true);
});

test('three reserved out of four leave one available', () => {
  assert.equal(inventory.getSellableStock(chilli), 1);
  assert.equal(inventory.check([chilli], [line(chilli, 1)]).ok, true);
  assert.equal(inventory.check([chilli], [line(chilli, 2)]).ok, false);
});

test('cancelling a pending order restores physical stock once', () => {
  const product = { ...chilli, stock: 8 };
  const items = [line(product, 2)];
  const db = { products: [product], orders: [{ id: 1007, status: 'pending', items }] };
  const counts = () => [product.stock, product.reserved];
  assert.deepEqual(counts(), [8, 3]);
  inventory.reserve(db.products, items);
  assert.deepEqual(counts(), [6, 3]);
  assert.equal(orders.cancel(db, 1007).ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(counts(), [8, 3]);
  assert.equal(orders.cancel(db, 1007).ok, false);
  assert.deepEqual(counts(), [8, 3]);
});

test('split lines can buy all sellable stock but no more', () => {
  const product = { ...chilli, stock: 6 };
  const items = [line(product, 2), line(product, 1)];
  assert.equal(inventory.check([product], items).ok, true);
  assert.equal(inventory.check([product], [...items, line(product, 1)]).ok, false);
});

test('last units of two products can be sold and returned exactly once', () => {
  const products = [{ ...ghee }, { ...chilli }];
  const items = products.map(p => line(p, 1));
  const db = { products, orders: [{ id: 1007, status: 'pending', items }] };
  assert.equal(inventory.check(products, items).ok, true);
  inventory.reserve(products, items);
  assert.deepEqual(products.map(inventory.getSellableStock), [0, 0]);
  assert.equal(orders.cancel(db, 1007).ok, true);
  assert.deepEqual(products, [ghee, chilli]);
  assert.equal(orders.cancel(db, 1007).ok, false);
  assert.deepEqual(products, [ghee, chilli]);
});
