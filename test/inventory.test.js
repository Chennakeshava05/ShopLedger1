const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('CURRENT BEHAVIOUR: accepts qty 1 when 1 unit is sellable', () => {
  const products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: rejects qty 2 when 1 unit is sellable', () => {
  const products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: accepts qty 0 when 1 unit is sellable', () => {
  const products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: stock 4 with 3 reserved accepts qty 1', () => {
  const product = { id: 1, name: 'Rice', stock: 4, reserved: 3 };
  assert.equal(inventory.getSellableStock(product), 1);
  assert.deepEqual(inventory.check([product], [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores physical stock', () => {
  const product = {
    id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 50, stock: 4, reserved: 3
  };
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 1
  }];
  const order = { id: 1001, status: 'pending', paymentMode: 'cash', items };
  const db = { products: [product], orders: [] };
  const counts = () => ({ stock: product.stock, reserved: product.reserved });

  assert.deepEqual(counts(), { stock: 4, reserved: 3 });
  inventory.reserve(db.products, items);
  db.orders.push(order);
  assert.deepEqual(counts(), { stock: 3, reserved: 3 });

  assert.equal(orders.cancel(db, order.id, 'Test cancellation').ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(counts(), { stock: 4, reserved: 3 });
});

test('FIXED BEHAVIOUR: allows buying the last sellable unit', () => {
  const products = [{ id: 1, name: 'Rice', stock: 4, reserved: 3 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('FIXED BEHAVIOUR: checks the total quantity across lines for the same product', () => {
  const products = [{ id: 1, name: 'Rice', stock: 4, reserved: 1 }];
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }, { id: 1, qty: 2 }]).ok, true);
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }, { id: 1, qty: 2 }]).ok, false);
});

test('FIXED BEHAVIOUR: cancelling an order restores stock exactly once', () => {
  const product = {
    id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 50, stock: 6, reserved: 2
  };
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  }];
  const order = { id: 1001, status: 'pending', paymentMode: 'cash', items };
  const db = { products: [product], orders: [order] };
  const counts = () => ({ stock: product.stock, reserved: product.reserved });

  assert.deepEqual(counts(), { stock: 6, reserved: 2 });
  inventory.reserve(db.products, items);
  assert.deepEqual(counts(), { stock: 4, reserved: 2 });

  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(counts(), { stock: 6, reserved: 2 });

  assert.deepEqual(orders.cancel(db, order.id), {
    ok: false,
    error: 'Order #1001 is already cancelled'
  });
  assert.deepEqual(counts(), { stock: 6, reserved: 2 });
});
