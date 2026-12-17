const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Saved lines normally have an HSN and no explicit rate override.
function item(name, price, qty, hsn, gstRate) {
  return { name, price, qty, hsn, gstRate };
}

function checkOrder(items, coupon, billed, expected) {
  const checkout = pricing.computeTotals(items, coupon);
  const figures = invoice.computeInvoiceFigures({ items, coupon });
  assert.equal(checkout.total, billed);
  const { subtotal, discount, tax, cgst, sgst, total, rows } = figures;
  assert.deepEqual({
    subtotal, discount, tax, cgst, sgst, total,
    lines: rows.map(row => [row.gstPercent, row.lineTax])
  }, expected);
}

test('invoice matches checkout for mixed slabs with capped SAVE10', () => {
  const items = [item('Rice', 560, 2, '1006'), item('Ghee', 1120, 1, '0405')];
  const coupon = 'SAVE10';
  const checkout = pricing.computeTotals(items, coupon);
  const figures = invoice.computeInvoiceFigures({ items, coupon });

  assert.equal(checkout.discount, 150);
  for (const key of ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total']) {
    assert.equal(figures[key], checkout[key], key);
  }
  assert.deepEqual(
    figures.rows.map(row => [row.line, row.gstPercent, row.lineTax]),
    checkout.lines.map(line => [line.gross, line.gstPercent, line.tax])
  );
});

test('#1001 prints 5% and 12% HSN slabs without a coupon', () => {
  const items = [item('Dal', 165, 2, '0713'), item('Ghee', 280, 1, '0405')];
  checkOrder(items, '', 660.10, {
    subtotal: 610, discount: 0, tax: 50.10, cgst: 25.05, sgst: 25.05,
    total: 660.10, lines: [[5, 16.50], [12, 33.60]]
  });
});

test('#1002 applies SAVE10 before GST', () => {
  const items = [item('Rice', 640, 1, '1006'), item('Oil', 190, 2, '1512')];
  checkOrder(items, 'SAVE10', 963.90, {
    subtotal: 1020, discount: 102, tax: 45.90, cgst: 22.95, sgst: 22.95,
    total: 963.90, lines: [[5, 28.80], [5, 17.10]]
  });
});

test('#1004 caps SAVE10 at ₹150 before GST', () => {
  checkOrder([item('Oil', 1120, 2, '1508')], 'SAVE10', 2194.50, {
    subtotal: 2240, discount: 150, tax: 104.50, cgst: 52.25, sgst: 52.25,
    total: 2194.50, lines: [[5, 104.50]]
  });
});

test('CURRENT BEHAVIOUR: #1008 matches checkout at 18% without a coupon', () => {
  const items = [item('Tea', 140, 1, '0902'), item('Syrup', 180, 2, '2106', 18)];
  checkOrder(items, '', 590, {
    subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45,
    total: 590, lines: [[18, 25.20], [18, 64.80]]
  });
});
