var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// Synthetic order snapshots. Checkout stores HSN and omits the optional gstRate.
var mixedItems = [
  { id: 1, name: 'Rice', sku: 'RICE', hsn: '1006', price: 640, qty: 1 },
  { id: 2, name: 'Ghee', sku: 'GHEE', hsn: '0405', price: 100, qty: 2 }
];
var bulkItems = [
  { id: 1, name: 'Rice', sku: 'RICE', hsn: '1006', price: 560, qty: 4 }
];
var standardItems = [
  { id: 3, name: 'Tea', sku: 'TEA', hsn: '0902', price: 200, qty: 2 },
  { id: 4, name: 'Coffee', sku: 'COFFEE', hsn: '0901', price: 100, qty: 1 }
];

function figures(result) {
  return {
    subtotal: result.subtotal,
    discount: result.discount,
    tax: result.tax,
    cgst: result.cgst,
    sgst: result.sgst,
    total: result.total
  };
}

function compare(id, items, coupon) {
  var checkout = pricing.computeTotals(items, coupon);
  var order = Object.assign({ id: id, items: items, coupon: coupon }, figures(checkout));
  return { checkout: checkout, printed: invoice.computeInvoiceFigures(order) };
}

function gstRows(printed) {
  return printed.rows.map(function (row) {
    return [row.hsn, row.gstPercent, row.line, row.lineTax];
  });
}

test('CURRENT BEHAVIOUR: #1001 prints the 5% and 12% checkout GST slabs', function () {
  var result = compare(1001, mixedItems, '');
  assert.deepEqual(figures(result.checkout), {
    subtotal: 840, discount: 0, tax: 56, cgst: 28, sgst: 28, total: 896
  });
  assert.deepEqual(figures(result.printed), {
    subtotal: 840, discount: 0, tax: 56, cgst: 28, sgst: 28, total: 896
  });
  assert.deepEqual(gstRows(result.printed), [['1006', 5, 640, 32], ['0405', 12, 200, 24]]);
});

test('CURRENT BEHAVIOUR: #1002 applies SAVE10 before GST on the invoice', function () {
  var result = compare(1002, mixedItems, 'SAVE10');
  assert.deepEqual(figures(result.checkout), {
    subtotal: 840, discount: 84, tax: 50.4, cgst: 25.2, sgst: 25.2, total: 806.4
  });
  assert.deepEqual(figures(result.printed), {
    subtotal: 840, discount: 84, tax: 50.4, cgst: 25.2, sgst: 25.2, total: 806.4
  });
  assert.deepEqual(gstRows(result.printed), [['1006', 5, 640, 28.8], ['0405', 12, 200, 21.6]]);
});

test('CURRENT BEHAVIOUR: #1004 caps SAVE10 at 150 before GST on the invoice', function () {
  var result = compare(1004, bulkItems, 'SAVE10');
  assert.deepEqual(figures(result.checkout), {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5
  });
  assert.deepEqual(figures(result.printed), {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5
  });
  assert.deepEqual(gstRows(result.printed), [['1006', 5, 2240, 104.5]]);
});

test('CURRENT BEHAVIOUR: #1008 matches checkout for 18% lines without a coupon', function () {
  var result = compare(1008, standardItems, '');
  var expected = { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 };
  assert.deepEqual(figures(result.checkout), expected);
  assert.deepEqual(figures(result.printed), expected);
  assert.deepEqual(gstRows(result.printed), [['0902', 18, 400, 72], ['0901', 18, 100, 18]]);
});

test('invoice matches checkout GST and total with a capped SAVE10 coupon', function () {
  var items = [
    { id: 1, name: 'Rice', hsn: '1006', price: 560, qty: 3 },
    { id: 2, name: 'Ghee', hsn: '0405', price: 280, qty: 2 }
  ];
  var result = compare(1004, items, 'SAVE10');
  var expected = {
    totals: { subtotal: 2240, discount: 150, tax: 141.08, cgst: 70.54, sgst: 70.54, total: 2231.08 },
    rows: [['1006', 5, 1680, 78.38], ['0405', 12, 560, 62.7]]
  };

  assert.deepEqual({
    totals: figures(result.checkout),
    rows: result.checkout.lines.map(function (line) {
      return [line.hsn, line.gstPercent, line.gross, line.tax];
    })
  }, expected);
  assert.deepEqual({
    totals: figures(result.printed),
    rows: gstRows(result.printed)
  }, expected);
});
