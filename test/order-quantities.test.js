const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../server');
const store = require('../lib/store');

async function setup(t) {
  const db = {
    products: [
      { id: 1, sku: 'R1', name: 'Rice', hsn: '1006', price: 100, stock: 10 },
      { id: 2, sku: 'D1', name: 'Dal', hsn: '0713', price: 20, stock: 10 }
    ],
    customers: [{ id: 7, name: 'Test customer', balance: 0, totalBilled: 0 }],
    orders: [],
    auditLog: [],
    nextOrderId: 1
  };
  t.mock.method(store, 'read', () => db);
  const write = t.mock.method(store, 'write', () => {});

  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');

  async function placeOrder(items) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, paymentMode: 'khata', customerId: 7 })
    });
    return { status: response.status, body: await response.json() };
  }

  return { db, write, placeOrder };
}

test('whole numbers and digit strings bill and deduct the requested units once', async t => {
  const { db, write, placeOrder } = await setup(t);
  const result = await placeOrder([{ id: 1, qty: 2 }, { id: 2, qty: '3' }]);

  assert.equal(result.status, 201);
  assert.deepEqual(result.body.items.map(item => item.qty), [2, 3]);
  assert.deepEqual(db.products.map(product => product.stock), [8, 7]);
  assert.equal(result.body.total, 273);
  assert.equal(db.customers[0].balance, 273);
  assert.deepEqual(db.orders, [result.body]);
  assert.equal(write.mock.callCount(), 1);
});

const invalidQuantities = [
  0, -1, 1.5, 'invalid', '2pcs', '1.5', '1e2', '0x10', '', ' ', null, undefined,
  true, [2], {}, Number.MAX_SAFE_INTEGER + 1
];

for (const qty of invalidQuantities) {
  test('rejects quantity ' + JSON.stringify(qty) + ' without saving a sale', async t => {
    const { db, write, placeOrder } = await setup(t);
    const before = structuredClone(db);
    const result = await placeOrder([{ id: 1, qty }]);

    assert.equal(result.status, 400);
    assert.deepEqual(db, before);
    assert.equal(write.mock.callCount(), 0);
  });
}

test('an invalid second line rejects the entire Khata sale before any changes', async t => {
  const { db, write, placeOrder } = await setup(t);
  const before = structuredClone(db);
  const result = await placeOrder([{ id: 1, qty: 2 }, { id: 2, qty: 1.5 }]);

  assert.equal(result.status, 400);
  assert.match(result.body.error, /item 2.*positive integer/i);
  assert.deepEqual(db, before);
  assert.equal(write.mock.callCount(), 0);
});

test('invalid item containers and null lines return a client error', async t => {
  const { write, placeOrder } = await setup(t);
  for (const items of [{ length: 1 }, [null]]) {
    const result = await placeOrder(items);
    assert.equal(result.status, 400);
  }
  assert.equal(write.mock.callCount(), 0);
});

test('valid quantities above available stock still return a stock conflict', async t => {
  const { write, placeOrder } = await setup(t);
  const result = await placeOrder([{ id: 1, qty: 11 }]);

  assert.equal(result.status, 409);
  assert.equal(write.mock.callCount(), 0);
});
