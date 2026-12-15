const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  { id: 1001, lines: [['0902', 140, 2], ['0713', 165, 2]], coupon: '', total: 676.90 },
  { id: 1002, lines: [['1006', 640, 1], ['1512', 190, 2]], coupon: 'SAVE10', total: 963.90 },
  { id: 1004, lines: [['1508', 1120, 2]], coupon: 'SAVE10', total: 2194.50 },
  { id: 1008, lines: [['0902', 140, 1], ['2106', 180, 2]], coupon: '', total: 590 }
];

for (const example of cases) {
  test('invoice for order #' + example.id, () => {
    const items = example.lines.map(([hsn, price, qty]) => ({ hsn, price, qty }));
    const order = { items, coupon: example.coupon, total: example.total };
    const checkout = pricing.computeTotals(items, order.coupon);
    const printed = invoice.computeInvoiceFigures(order);
    assert.equal(checkout.total, example.total);
    assert.equal(printed.total, checkout.total);
    for (const field of ['subtotal', 'discount', 'tax', 'cgst', 'sgst']) {
      assert.equal(printed[field], checkout[field], field);
    }
    printed.rows.forEach((row, index) => {
      assert.equal(row.gstPercent, checkout.lines[index].gstPercent);
      assert.equal(row.lineTax, checkout.lines[index].tax);
    });
    assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
    assert.match(invoice.render({ ...order, total: order.total + 1 }), /Accountant Reconciliation Notice/);
  });
}
