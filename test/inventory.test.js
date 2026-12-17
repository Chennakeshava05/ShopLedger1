const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) { return { id: 10, name: 'Rice', stock, reserved }; }

test('inventory.check allows buying exactly the last sellable unit', () => {
  const products = [product(1, 0)];
  assert.deepEqual(inventory.check(products, [{ id: 10, qty: 1 }]), { ok: true });
});
test('inventory.check rejects quantity above sellable stock', () => {
  assert.equal(inventory.check([product(1, 0)], [{ id: 10, qty: 2 }]).ok, false);
});
test('inventory.check rejects zero quantity', () => {
  assert.equal(inventory.check([product(1, 0)], [{ id: 10, qty: 0 }]).ok, false);
});
test('inventory.check allows exactly the remaining sellable unit after reservations', () => {
  assert.equal(inventory.check([product(4, 3)], [{ id: 10, qty: 1 }]).ok, true);
});
test('inventory.check aggregates duplicate product lines before checking stock', () => {
  assert.equal(inventory.check([product(1, 0)], [
    { id: 10, qty: 1 }, { id: 10, qty: 1 }
  ]).ok, false);
});

test('inventory.check rejects negative and nonnumeric quantities', () => {
  for (const qty of [-1, 'not-a-number', NaN]) {
    assert.equal(inventory.check([product(4, 0)], [{ id: 10, qty }]).ok, false);
  }
});
test('cancelling pending order restores stock once and leaves unrelated reservations unchanged', () => {
  const p = product(4, 1);
  const db = { products: [p], orders: [], nextOrderId: 1001 };
  const items = [{ id: p.id, sku: 'RICE-10', name: p.name, hsn: '1006', price: 100, qty: 1 }];
  const before = { stock: p.stock, reserved: p.reserved };

  inventory.reserve(db.products, items);
  const afterReserve = { stock: p.stock, reserved: p.reserved };
  const order = orders.add(db, { status: 'pending', items, total: 105 });
  const result = orders.cancel(db, order.id, 'test');
  const afterCancel = { stock: p.stock, reserved: p.reserved };

  assert.deepEqual(before, { stock: 4, reserved: 1 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 1 });
  assert.equal(result.ok, true);
  assert.deepEqual(afterCancel, { stock: 4, reserved: 1 });
  assert.equal(orders.cancel(db, order.id, 'again').ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 4, reserved: 1 });
});
