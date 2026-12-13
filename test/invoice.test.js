const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const orders = [
  { id: 1001, coupon: '', items: [
    { id: 8, sku: 'BEV-001', name: 'Assam CTC Masala Chai 250g', hsn: '0902', price: 140, qty: 2 },
    { id: 2, sku: 'GRN-002', name: 'Unpolished Toor Dal 1kg', hsn: '0713', price: 165, qty: 2 }
  ] },
  { id: 1002, coupon: 'SAVE10', items: [
    { id: 1, sku: 'GRN-001', name: 'Indrayani Basmati Rice 5kg', hsn: '1006', price: 640, qty: 1 },
    { id: 4, sku: 'OIL-001', name: 'Cold-Pressed Sunflower Oil 1L', hsn: '1512', price: 190, qty: 2 }
  ] },
  { id: 1004, coupon: 'SAVE10', items: [
    { id: 5, sku: 'OIL-002', name: 'Cold-Pressed Groundnut Oil 5L', hsn: '1508', price: 1120, qty: 2 }
  ] },
  { id: 1008, coupon: '', items: [
    { id: 8, sku: 'BEV-001', name: 'Assam CTC Masala Chai 250g', hsn: '0902', price: 140, qty: 1 },
    { id: 12, sku: 'BEV-003', name: 'Kokum Sherbet Concentrate 750ml', hsn: '2106', price: 180, qty: 2 }
  ] }
];

for (const order of orders) {
  test(`invoice figures match checkout for #${order.id}`, () => {
    const actual = invoice.computeInvoiceFigures(order);
    const checkout = pricing.computeTotals(order.items, order.coupon);
    assert.deepEqual(
      [actual.subtotal, actual.discount, actual.tax, actual.cgst, actual.sgst, actual.total],
      [checkout.subtotal, checkout.discount, checkout.tax, checkout.cgst, checkout.sgst, checkout.total]
    );
    assert.equal(actual.rows.length, order.items.length);
    assert.deepEqual(actual.rows.map(row => row.gstPercent), checkout.lines.map(line => line.gstPercent));
  });
}
