const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Model saved lines without an explicit GST override so HSN determines the rate.
function item(name, hsn, price, qty, gstRate) {
  return { name, hsn, price, qty, gstRate };
}

function calculate(items, coupon = '') {
  const billed = pricing.computeTotals(items, coupon);
  const printed = invoice.computeInvoiceFigures({ items, coupon });
  return { billed, printed };
}

function totals({ subtotal, discount, tax, total }) {
  return { subtotal, discount, tax, total };
}

test('#1001 prints 5% and 12% HSN rates without a coupon', () => {
  const { billed, printed } = calculate([
    item('Rice', '1006', 100, 2),
    item('Ghee', '0405', 300, 1)
  ]);
  assert.deepEqual(totals(billed), { subtotal: 500, discount: 0, tax: 46, total: 546 });
  assert.deepEqual(totals(printed), totals(billed));
  assert.deepEqual(printed.rows.map(r => [r.gstPercent, r.lineTax]), [[5, 10], [12, 36]]);
});

test('#1002 applies SAVE10 before 5% GST', () => {
  const { billed, printed } = calculate([item('Rice', '1006', 510, 2)], 'SAVE10');
  assert.deepEqual(totals(billed), { subtotal: 1020, discount: 102, tax: 45.90, total: 963.90 });
  assert.deepEqual(totals(printed), totals(billed));
});

test('#1004 caps SAVE10 at ₹150 on ₹2,240', () => {
  const { billed, printed } = calculate([
    item('Rice', '1006', 280, 4),
    item('Ghee', '0405', 560, 2)
  ], 'SAVE10');
  assert.deepEqual(totals(billed), { subtotal: 2240, discount: 150, tax: 177.65, total: 2267.65 });
  assert.deepEqual(totals(printed), totals(billed));
  assert.deepEqual(printed.rows.map(r => r.lineTax), [52.25, 125.40]);
  assert.deepEqual([printed.cgst, printed.sgst], [88.83, 88.82]);
});

test('#1008 matches checkout for 18% items without a coupon', () => {
  const { billed, printed } = calculate([
    item('Tea', '0902', 140, 2),
    item('Coffee', '0901', 220, 1, 18)
  ]);
  assert.deepEqual(totals(printed), { subtotal: 500, discount: 0, tax: 90, total: 590 });
  assert.deepEqual(totals(printed), totals(billed));
  assert.deepEqual(printed.rows.map(r => [r.gstPercent, r.lineTax]), [[18, 50.4], [18, 39.6]]);
});

test('SAVE10 reduces each mixed-slab line before GST', () => {
  const { billed, printed } = calculate([
    item('Rice', '1006', 300, 2),
    item('Ghee', '0405', 400, 1)
  ], 'SAVE10');
  assert.deepEqual(totals(printed), totals(billed));
  assert.deepEqual(printed.rows.map(r => [r.line, r.gstPercent, r.lineTax]), [
    [600, 5, 27],
    [400, 12, 43.20]
  ]);
  assert.deepEqual([printed.cgst, printed.sgst], [35.10, 35.10]);
});
