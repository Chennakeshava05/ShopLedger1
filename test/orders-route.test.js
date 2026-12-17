const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const store = require('../lib/store');
const orderRoutes = require('../routes/orders');

function freshDb() {
  return {
    products: [{ id: 1, sku: 'TEST-1', name: 'Test Product', hsn: '1006', price: 10, stock: 5, reserved: 0 }],
    orders: [], customers: [], settlements: [], auditLog: [], nextOrderId: 1, nextSettlementId: 1
  };
}

test('POST /orders rejects invalid quantities without changing stock or orders', async t => {
  let db = freshDb();
  const originalRead = store.read;
  const originalWrite = store.write;
  const originalAudit = store.appendAudit;
  store.read = () => db;
  store.write = next => { db = next; };
  store.appendAudit = () => {};

  const app = express();
  app.use(express.json());
  app.use('/api', orderRoutes);
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    store.read = originalRead;
    store.write = originalWrite;
    store.appendAudit = originalAudit;
  });
  await new Promise(resolve => server.once('listening', resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/orders`;

  for (const qty of [0, -1, 1.5, 'invalid']) {
    const response = await fetch(url, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [{ id: 1, qty }] })
    });
    assert.equal(response.status, 400, `qty ${JSON.stringify(qty)} should be rejected`);
    assert.equal(db.products[0].stock, 5);
    assert.equal(db.orders.length, 0);
  }

  const response = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items: [{ id: 1, qty: 2 }] })
  });
  assert.equal(response.status, 201);
  assert.equal(db.products[0].stock, 3);
  assert.equal(db.orders.length, 1);
  assert.equal(db.orders[0].items[0].qty, 2);
});
