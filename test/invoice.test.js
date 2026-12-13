const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: mixed 5% and 12% invoice without a coupon (#1001)',
    items: [
      { id: 'rice', name: 'Rice', price: 500, qty: 1, hsn: '1006', gstRate: 5 },
      { id: 'ghee', name: 'Ghee', price: 500, qty: 1, hsn: '0405', gstRate: 12 }
    ],
    coupon: '',
    expected: { subtotal: 1000, discount: 0, tax: 85, cgst: 42.5, sgst: 42.5, total: 1085 }
  },
  {
    name: 'FIXED BEHAVIOUR: SAVE10 invoice discount uses subtotal before tax (#1002)',
    items: [
      { id: 'rice', name: 'Rice', price: 500, qty: 1, hsn: '1006', gstRate: 5 },
      { id: 'ghee', name: 'Ghee', price: 500, qty: 1, hsn: '0405', gstRate: 12 }
    ],
    coupon: 'SAVE10',
    expected: { subtotal: 1000, discount: 100, tax: 76.5, cgst: 38.25, sgst: 38.25, total: 976.5 }
  },
  {
    name: 'FIXED BEHAVIOUR: SAVE10 invoice applies the ₹150 maximum discount (#1004)',
    items: [
      { id: 'bulk-rice', name: 'Bulk Rice', price: 2240, qty: 1, hsn: '1006', gstRate: 5 }
    ],
    coupon: 'SAVE10',
    expected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  },
  {
    name: 'CURRENT BEHAVIOUR: 18% invoice without a coupon (#1008)',
    items: [
      { id: 'tea', name: 'Packaged Tea', price: 1000, qty: 1, hsn: '0902', gstRate: 18 },
      { id: 'coffee', name: 'Coffee', price: 800, qty: 1, hsn: '0901', gstRate: 18 }
    ],
    coupon: '',
    expected: { subtotal: 1800, discount: 0, tax: 324, cgst: 162, sgst: 162, total: 2124 }
  }
];

for (const example of cases) {
  test(example.name, () => {
    const order = { items: example.items, coupon: example.coupon };
    const pricingTotals = pricing.computeTotals(order.items, order.coupon);
    const figures = invoice.computeInvoiceFigures(order);

    assert.ok(pricingTotals);
    assert.deepEqual(
      {
        subtotal: figures.subtotal,
        discount: figures.discount,
        tax: figures.tax,
        cgst: figures.cgst,
        sgst: figures.sgst,
        total: figures.total
      },
      example.expected
    );
  });
}

test('FIXED BEHAVIOUR: invoice matches checkout totals and post-discount HSN GST', () => {
  const checkoutCases = [
    { items: cases[0].items, coupon: '' },
    { items: cases[1].items, coupon: 'SAVE10' },
    {
      items: [{ id: 'oil', name: 'Groundnut Oil', price: 1120, qty: 2, hsn: '1508', gstRate: 5 }],
      coupon: 'SAVE10'
    },
    { items: cases[3].items, coupon: '' }
  ];

  for (const example of checkoutCases) {
    const order = { items: example.items, coupon: example.coupon };
    const checkout = pricing.computeTotals(order.items, order.coupon);
    const figures = invoice.computeInvoiceFigures(order);

    assert.deepEqual(
      {
        subtotal: figures.subtotal,
        discount: figures.discount,
        tax: figures.tax,
        cgst: figures.cgst,
        sgst: figures.sgst,
        total: figures.total,
        lines: figures.rows.map((row) => ({
          hsn: row.hsn,
          gstPercent: row.gstPercent,
          lineTax: row.lineTax
        }))
      },
      {
        subtotal: checkout.subtotal,
        discount: checkout.discount,
        tax: checkout.tax,
        cgst: checkout.cgst,
        sgst: checkout.sgst,
        total: checkout.total,
        lines: checkout.lines.map((line) => ({
          hsn: line.hsn,
          gstPercent: line.gstPercent,
          lineTax: line.tax
        }))
      }
    );
  }

  const staleRateFigures = invoice.computeInvoiceFigures({
    items: [{ id: 'oil', name: 'Groundnut Oil', price: 1120, qty: 2, hsn: '1508', gstRate: 18 }],
    coupon: 'SAVE10'
  });
  assert.deepEqual(
    {
      subtotal: staleRateFigures.subtotal,
      discount: staleRateFigures.discount,
      tax: staleRateFigures.tax,
      total: staleRateFigures.total,
      gstPercent: staleRateFigures.rows[0].gstPercent,
      lineTax: staleRateFigures.rows[0].lineTax
    },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5, gstPercent: 5, lineTax: 104.5 }
  );
});
