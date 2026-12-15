const { test } = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(name, price, qty, hsn) {
  return { name, sku: name, price, qty, hsn, gstRate: null };
}

function compareWithCheckout(items, coupon) {
  const order = { items, coupon };
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const checkoutFigures = pricing.computeTotals(items, coupon);
  return { invoiceFigures, checkoutFigures };
}

test('CURRENT BEHAVIOUR: order 1001 invoice follows mixed HSN slabs and checkout totals', () => {
  const { invoiceFigures, checkoutFigures } = compareWithCheckout([
    line('Assam CTC Masala Chai 250g', 140, 2, '0902'),
    line('Unpolished Toor Dal 1kg', 165, 2, '0713')
  ], '');

  assert.deepEqual(
    { subtotal: invoiceFigures.subtotal, discount: invoiceFigures.discount, tax: invoiceFigures.tax, cgst: invoiceFigures.cgst, sgst: invoiceFigures.sgst, total: invoiceFigures.total, rates: invoiceFigures.rows.map((row) => row.gstPercent), lineTaxes: invoiceFigures.rows.map((row) => row.lineTax) },
    { subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9, rates: [18, 5], lineTaxes: [50.4, 16.5] }
  );
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 }
  );
});

test('CURRENT BEHAVIOUR: order 1002 invoice applies SAVE10 before HSN GST', () => {
  const { invoiceFigures, checkoutFigures } = compareWithCheckout([
    line('Indrayani Basmati Rice 5kg', 640, 1, '1006'),
    line('Cold-Pressed Sunflower Oil 1L', 190, 2, '1512')
  ], 'SAVE10');

  assert.deepEqual(
    { subtotal: invoiceFigures.subtotal, discount: invoiceFigures.discount, tax: invoiceFigures.tax, total: invoiceFigures.total, rates: invoiceFigures.rows.map((row) => row.gstPercent) },
    { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9, rates: [5, 5] }
  );
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 }
  );
});

test('CURRENT BEHAVIOUR: order 1004 invoice honors the SAVE10 cap and HSN GST', () => {
  const { invoiceFigures, checkoutFigures } = compareWithCheckout([
    line('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508')
  ], 'SAVE10');

  assert.deepEqual(
    { subtotal: invoiceFigures.subtotal, discount: invoiceFigures.discount, tax: invoiceFigures.tax, total: invoiceFigures.total, rates: invoiceFigures.rows.map((row) => row.gstPercent) },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5, rates: [5] }
  );
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
});

test('CURRENT BEHAVIOUR: order 1008 invoice matches checkout when every item is taxed at 18%', () => {
  const { invoiceFigures, checkoutFigures } = compareWithCheckout([
    line('Assam CTC Masala Chai 250g', 140, 1, '0902'),
    line('Kokum Sherbet Concentrate 750ml', 180, 2, '2106')
  ], '');

  assert.deepEqual(
    { subtotal: invoiceFigures.subtotal, discount: invoiceFigures.discount, tax: invoiceFigures.tax, cgst: invoiceFigures.cgst, sgst: invoiceFigures.sgst, total: invoiceFigures.total, rates: invoiceFigures.rows.map((row) => row.gstPercent) },
    { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, rates: [18, 18] }
  );
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 500, discount: 0, tax: 90, total: 590 }
  );
});

test('Invoice matches checkout for HSN GST and capped SAVE10 discount', () => {
  const items = [line('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508')];
  const invoiceFigures = invoice.computeInvoiceFigures({ items, coupon: 'SAVE10' });
  const checkoutFigures = pricing.computeTotals(items, 'SAVE10');

  assert.equal(invoiceFigures.subtotal, checkoutFigures.subtotal);
  assert.equal(invoiceFigures.discount, checkoutFigures.discount);
  assert.equal(invoiceFigures.tax, checkoutFigures.tax);
  assert.equal(invoiceFigures.total, checkoutFigures.total);
  assert.deepEqual(invoiceFigures.rows.map((row) => ({ gstPercent: row.gstPercent, lineTax: row.lineTax })),
    checkoutFigures.lines.map((row) => ({ gstPercent: row.gstPercent, lineTax: row.tax })));
});
