var test = require('node:test');
var assert = require('node:assert').strict;
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// Leave gstRate unset to exercise HSN lookup on saved order lines.
function item(hsn, price, qty) {
  return { name: 'Product ' + hsn, hsn: hsn, price: price, qty: qty };
}

function check(order, expected, billedTotal) {
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);
  assert.equal(billed.total, billedTotal);
  assert.deepEqual({
    subtotal: printed.subtotal,
    discount: printed.discount,
    tax: printed.tax,
    total: printed.total,
    lines: printed.rows.map(function (row) { return [row.gstPercent, row.lineTax]; })
  }, expected);
}

test('#1001 prints 5% and 12% GST', function () {
  check({ items: [item('1006', 100, 2), item('0405', 300, 1)], coupon: '' }, {
    subtotal: 500, discount: 0, tax: 46, total: 546, lines: [[5, 10], [12, 36]]
  }, 546);
});

test('#1002 applies SAVE10 before GST', function () {
  check({ items: [item('0902', 300, 2)], coupon: 'SAVE10' }, {
    subtotal: 600, discount: 60, tax: 97.2, total: 637.2, lines: [[18, 97.2]]
  }, 637.2);
});

test('#1004 caps SAVE10 at ₹150', function () {
  check({ items: [item('0405', 560, 4)], coupon: 'SAVE10' }, {
    subtotal: 2240, discount: 150, tax: 250.8, total: 2340.8, lines: [[12, 250.8]]
  }, 2340.8);
});

test('CURRENT BEHAVIOUR: #1008 matches checkout at 18% without a coupon', function () {
  check({ items: [item('0902', 140, 2), item('0901', 120, 1)], coupon: '' }, {
    subtotal: 400, discount: 0, tax: 72, total: 472, lines: [[18, 50.4], [18, 21.6]]
  }, 472);
});

test('Invoice matches checkout for mixed slabs with capped SAVE10', function () {
  var order = { items: [item('1006', 560, 2), item('0405', 1120, 1)], coupon: 'SAVE10' };
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);
  assert.equal(billed.discount, 150);
  ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total'].forEach(function (key) {
    assert.equal(printed[key], billed[key], key);
  });
  assert.deepEqual(printed.rows.map(function (row) {
    return [row.gstPercent, row.lineTax];
  }), billed.lines.map(function (line) {
    return [line.gstPercent, line.tax];
  }));
});
