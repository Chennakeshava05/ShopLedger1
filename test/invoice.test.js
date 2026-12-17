'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: order #1001 mixed 5% and 12% slabs without a coupon',
    order: {
      id: 1001,
      coupon: '',
      items: [
        { name: 'Rice', sku: 'RICE', hsn: '1006', gstRate: 5, price: 100, qty: 1 },
        { name: 'Ghee', sku: 'GHEE', hsn: '0405', gstRate: 12, price: 100, qty: 1 }
      ]
    },
    expectedInvoice: { subtotal: 200, discount: 0, tax: 17, cgst: 8.5, sgst: 8.5, total: 217, slabs: [5, 12] },
    expectedCheckout: { subtotal: 200, discount: 0, tax: 17, total: 217 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1002 SAVE10 applies to a ₹1,020 mixed slab basket',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        { name: 'Tea', sku: 'TEA', hsn: '0902', gstRate: 18, price: 600, qty: 1 },
        { name: 'Rice', sku: 'RICE', hsn: '1006', gstRate: 5, price: 420, qty: 1 }
      ]
    },
    expectedInvoice: { subtotal: 1020, discount: 102, tax: 116.1, cgst: 58.05, sgst: 58.05, total: 1034.1, slabs: [18, 5] },
    expectedCheckout: { subtotal: 1020, discount: 102, tax: 116.1, total: 1034.1 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1004 SAVE10 on ₹2,240 uses checkout cap and post-discount GST',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [
        { name: 'Rice', sku: 'RICE', hsn: '1006', gstRate: 5, price: 1500, qty: 1 },
        { name: 'Ghee', sku: 'GHEE', hsn: '0405', gstRate: 12, price: 740, qty: 1 }
      ]
    },
    expectedInvoice: { subtotal: 2240, discount: 150, tax: 152.83, cgst: 76.42, sgst: 76.41, total: 2242.83, slabs: [5, 12] },
    expectedCheckout: { subtotal: 2240, discount: 150, tax: 152.83, total: 2242.83 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1008 all 18% slabs without a coupon',
    order: {
      id: 1008,
      coupon: '',
      items: [
        { name: 'Tea', sku: 'TEA', hsn: '0902', gstRate: 18, price: 200, qty: 1 },
        { name: 'Coffee', sku: 'COFFEE', hsn: '0901', gstRate: 18, price: 300, qty: 1 }
      ]
    },
    expectedInvoice: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, slabs: [18, 18] },
    expectedCheckout: { subtotal: 500, discount: 0, tax: 90, total: 590 }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      slabs: invoiceFigures.rows.map(row => row.gstPercent)
    }, scenario.expectedInvoice);
    assert.deepEqual({
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      total: checkoutFigures.total
    }, scenario.expectedCheckout);
  });
}

test('CORRECT BEHAVIOUR: invoice matches checkout for order #1004 HSN slab and capped SAVE10', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Groundnut Oil', sku: 'OIL', hsn: '1508', gstRate: 5, price: 2240, qty: 1 }
    ]
  };
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const checkoutFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total
  }, {
    subtotal: checkoutFigures.subtotal,
    discount: checkoutFigures.discount,
    tax: checkoutFigures.tax,
    cgst: checkoutFigures.cgst,
    sgst: checkoutFigures.sgst,
    total: checkoutFigures.total
  });
  assert.deepEqual(invoiceFigures.rows.map(row => row.gstPercent), [5]);
});
