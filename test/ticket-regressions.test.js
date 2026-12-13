const test = require('node:test');
const assert = require('node:assert/strict');
const sampleDb = require('../data/db.json');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const ledger = require('../lib/ledger');
const dates = require('../lib/dates');
const orders = require('../lib/orders');
const inventory = require('../lib/inventory');

function freshDb() { return JSON.parse(JSON.stringify(sampleDb)); }

test('invoice uses the exact checkout totals and line GST after discount', () => {
  const db = freshDb();
  for (const order of db.orders) {
    const expected = pricing.computeTotals(order.items, order.coupon);
    const actual = invoice.computeInvoiceFigures(order);
    assert.deepEqual(
      [actual.subtotal, actual.discount, actual.tax, actual.total],
      [expected.subtotal, expected.discount, expected.tax, expected.total],
      `order #${order.id}`
    );
  }
});

test('invoice honors persisted gstRate values in either decimal or percent form', () => {
  const order = { items: [{ name: 'Item', price: 100, qty: 1, gstRate: 0.05 }] };
  assert.deepEqual([invoice.computeInvoiceFigures(order).tax, invoice.computeInvoiceFigures(order).rows[0].gstPercent], [5, 5]);
});

test('Khata settlement cannot exceed the outstanding balance and leaves state unchanged', () => {
  const db = freshDb();
  const customer = db.customers[0];
  const balance = customer.openingBalance + customer.totalBilled - customer.totalSettled;
  const before = JSON.stringify(db);
  const result = ledger.recordSettlement(db, customer.id, balance + 0.01, 'cash', 'overpay');
  assert.equal(result.ok, false);
  assert.equal(JSON.stringify(db), before);
});

test('date range filters reject malformed and impossible dates instead of including records', () => {
  const db = freshDb();
  for (const value of ['not-a-date', '2022-02-30', '31/02/2022', '2022-2-01']) {
    assert.equal(dates.normalizeDateKey(value), null, value);
    assert.deepEqual(orders.list(db, { from: value }), [], value);
  }
});

test('date normalization rejects impossible dates and does not compare raw invalid strings', () => {
  assert.equal(dates.normalizeDateKey('2022-02-30'), null);
  assert.equal(dates.normalizeDateKey('31/02/2022'), null);
  assert.equal(dates.normalizeDateKey('2022-2-01'), null);
});

test('inventory rejects fractional quantities and aggregates duplicate lines at the exact boundary', () => {
  const products = [{ id: 1, name: 'Last unit', stock: 1, reserved: 0 }];
  assert.equal(inventory.check(products, [{ id: 1, qty: 0.5 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }]).ok, true);
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }, { id: 1, qty: 1 }]).ok, false);
});
