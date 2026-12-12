const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');
const fixture = require('../data/db.json');
const fresh = () => structuredClone(fixture);

test('exact sellable quantity is allowed for all listed SKUs, including reserved stock', () => {
  const db = fresh();
  for (const p of db.products) {
    const qty = inventory.getSellableStock(p);
    if (qty) assert.equal(inventory.check(db.products,[{id:p.id,qty}]).ok,true,p.sku);
  }
});
test('reserve exact remaining quantity without consuming wholesale holds', () => {
  const db = fresh(), items = [{id:6,qty:1},{id:11,qty:1}];
  assert.equal(inventory.check(db.products,items).ok,true);
  inventory.reserve(db.products,items);
  assert.deepEqual(items.map(({id})=>{const p=inventory.find(db.products,id);return [p.stock,p.reserved,inventory.getSellableStock(p)];}),[[0,0,0],[3,3,0]]);
  assert.equal(inventory.check(db.products,[{id:11,qty:1}]).ok,false);
});
test('multiple cart lines cannot collectively exceed the sellable quantity', () => {
  const db = fresh();
  assert.equal(inventory.check(db.products,[{id:4,qty:10},{id:'4',qty:9}]).ok,false);
  assert.equal(inventory.check(db.products,[{id:4,qty:10},{id:'4',qty:8}]).ok,true);
});
test('cancelling seed order #1007 restores physical and sellable stock, not wholesale holds', () => {
  const db = fresh(), before = [6,4].map(id=>({...inventory.find(db.products,id)}));
  assert.equal(orders.cancel(db,1007).ok,true);
  for(const p of before){
    const after=inventory.find(db.products,p.id);
    assert.equal(after.stock,p.stock+2);
    assert.equal(after.reserved,p.reserved);
    assert.equal(inventory.getSellableStock(after),inventory.getSellableStock(p)+2);
  }
  const after = structuredClone(db);
  assert.equal(orders.cancel(db,1007).ok,false);
  assert.deepEqual(db,after);
});
test('reserving and releasing repeated line items restores original quantities', () => {
  const db = fresh(), before = structuredClone(db.products);
  const items = [{id:4,qty:2},{id:4,qty:3}];
  inventory.reserve(db.products,items);
  inventory.release(db.products,items);
  assert.deepEqual(db.products,before);
});
