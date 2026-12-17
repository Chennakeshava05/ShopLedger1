const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const scenarios = [
  { name: '#1001 mixed 5% and 12%, no coupon', id: 1001, coupon: '', items: [
    { name: 'Rice', sku: 'RICE', price: 1000, qty: 1, hsn: '1006' },
    { name: 'Ghee', sku: 'GHEE', price: 500, qty: 1, hsn: '0405' }
  ] },
  { name: '#1002 SAVE10', id: 1002, coupon: 'SAVE10', items: [
    { name: 'Rice', sku: 'RICE', price: 1000, qty: 1, hsn: '1006' }
  ] },
  { name: '#1004 SAVE10 capped on ₹2,240', id: 1004, coupon: 'SAVE10', items: [
    { name: 'Rice', sku: 'RICE', price: 2240, qty: 1, hsn: '1006' }
  ] },
  { name: '#1008 all 18%, no coupon', id: 1008, coupon: '', items: [
    { name: 'Tea', sku: 'TEA', price: 1000, qty: 1, hsn: '0902' }
  ] }
];

function comparableInvoice(figures) {
  return { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax,
    cgst: figures.cgst, sgst: figures.sgst, total: figures.total,
    rates: figures.rows.map(row => row.gstPercent),
    lineTaxes: figures.rows.map(row => row.lineTax) };
}

function comparableCheckout(totals) {
  return { subtotal: totals.subtotal, discount: totals.discount, tax: totals.tax,
    cgst: totals.cgst, sgst: totals.sgst, total: totals.total,
    rates: totals.lines.map(line => line.gstPercent),
    lineTaxes: totals.lines.map(line => line.tax) };
}

for (const scenario of scenarios) {
  test(`invoice matches checkout for ${scenario.name}`, () => {
    const invoiceFigures = invoice.computeInvoiceFigures({ id: scenario.id, coupon: scenario.coupon, items: scenario.items });
    const checkoutFigures = pricing.computeTotals(scenario.items, scenario.coupon);
    assert.deepEqual(comparableInvoice(invoiceFigures), comparableCheckout(checkoutFigures));
  });
}
