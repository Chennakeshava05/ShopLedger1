const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shopledger-http-'));
const dbFile = path.join(tempDir, 'db.json');
fs.copyFileSync(path.join(__dirname, '..', 'data', 'db.json'), dbFile);
process.env.SHOPLEDGER_DB_FILE = dbFile;
const app = require('../server');
let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('HTTP API handles bad quantities, last unit, and idempotent stock restoration', async () => {
  const readDb = () => JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const post = (url, body) => fetch(baseUrl + url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  });

  for (const qty of ['abc', '2', -1, 0, 1.5, '']) {
    const response = await post('/api/orders', { items: [{ id: 6, qty }] });
    assert.equal(response.status, 400, String(qty));
  }
  const beforeBad = readDb();
  assert.equal(beforeBad.products.find(p => p.id === 6).stock, 1);

  const exact = await post('/api/orders', { items: [{ id: 6, qty: 1 }] });
  assert.equal(exact.status, 201);
  const order = await exact.json();
  assert.equal(readDb().products.find(p => p.id === 6).stock, 0);
  assert.equal((await post('/api/orders', { items: [{ id: 6, qty: 1 }] })).status, 409);

  assert.equal((await post(`/api/orders/${order.id}/cancel`, {})).status, 200);
  assert.equal(readDb().products.find(p => p.id === 6).stock, 1);
  assert.equal((await post(`/api/orders/${order.id}/cancel`, {})).status, 400);
  assert.equal(readDb().products.find(p => p.id === 6).stock, 1);
});

test('HTTP settlement rejects overpayment without writing a settlement', async () => {
  const dbBefore = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const customer = dbBefore.customers.find(c => c.id === 1);
  const balance = customer.openingBalance + customer.totalBilled - customer.totalSettled;
  const response = await fetch(baseUrl + '/api/customers/1/settle', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ amount: balance + 1 })
  });
  assert.equal(response.status, 400);
  assert.deepEqual(JSON.parse(fs.readFileSync(dbFile, 'utf8')), dbBefore);
});

test('HTTP order history supports valid ranges and returns 400 for invalid dates', async () => {
  const valid = await fetch(baseUrl + '/api/orders?from=2022-01-01&to=2022-01-31');
  assert.equal(valid.status, 200);
  assert.deepEqual((await valid.json()).map(order => order.id), [1004, 1003, 1002]);
  const empty = await fetch(baseUrl + '/api/orders?from=2030-01-01&to=2030-12-31');
  assert.equal(empty.status, 200);
  assert.deepEqual(await empty.json(), []);

  for (const query of ['from=2022-02-30', 'to=31%2F02%2F2022']) {
    const invalid = await fetch(baseUrl + '/api/orders?' + query);
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: 'Invalid date filter' });
  }
});
