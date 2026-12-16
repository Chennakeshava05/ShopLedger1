'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');

test('invoice figures use HSN GST rates and match a stored no-coupon order', function () {
  var order = {
    id: 1001,
    coupon: '',
    subtotal: 610,
    discount: 0,
    tax: 66.9,
    total: 676.9,
    items: [
      { id: 8, sku: 'BEV-001', name: 'Chai', hsn: '0902', price: 140, qty: 2 },
      { id: 2, sku: 'GRN-002', name: 'Toor Dal', hsn: '0713', price: 165, qty: 2 }
    ]
  };

  var figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.subtotal, order.subtotal);
  assert.equal(figures.tax, order.tax);
  assert.equal(figures.total, order.total);
  assert.deepEqual(figures.rows.map(function (row) { return row.gstPercent; }), [18, 5]);
});

test('invoice figures apply the saved coupon with the same pricing totals', function () {
  var order = {
    id: 1002,
    coupon: 'SAVE10',
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    total: 963.9,
    items: [
      { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 640, qty: 1 },
      { id: 4, sku: 'OIL-001', name: 'Sunflower Oil', hsn: '1512', price: 190, qty: 2 }
    ]
  };

  var figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.subtotal, order.subtotal);
  assert.equal(figures.discount, order.discount);
  assert.equal(figures.tax, order.tax);
  assert.equal(figures.total, order.total);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});
