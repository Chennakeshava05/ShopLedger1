const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');

test('HTTP stock lifecycle: exact purchase, sold-out rejection, order cancellation and repeat rejection', async () => {
  const root = path.resolve(__dirname,'..');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'shopledger-issue2-'));
  const original = fs.readFileSync(path.join(root,'data/db.json'));
  let server;
  try {
    for (const name of ['lib','routes','public','data','server.js','config.js']) {
      fs.cpSync(path.join(root,name),path.join(tmp,name),{recursive:true});
    }
    fs.symlinkSync(path.join(root,'node_modules'),path.join(tmp,'node_modules'),'junction');
    const app = require(path.join(tmp,'server.js'));
    server = app.listen(0,'127.0.0.1');
    await once(server,'listening');
    const base = 'http://127.0.0.1:'+server.address().port;
    const post = async (url,body) => {
      const response = await fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      return {status:response.status,body:await response.json()};
    };
    const products = async () => await (await fetch(base+'/api/products')).json();
    const snapshot = async () => (await products()).filter(p=>[4,6,11].includes(p.id)).map(p=>[p.id,p.stock,p.reserved,p.sellable]);
    assert.deepEqual(await snapshot(),[[4,22,4,18],[6,1,0,1],[11,4,3,1]]);
    const sale = await post('/api/orders',{items:[{id:6,qty:1},{id:11,qty:1}],paymentMode:'cash'});
    assert.equal(sale.status,201);
    assert.deepEqual(await snapshot(),[[4,22,4,18],[6,0,0,0],[11,3,3,0]]);
    assert.equal((await post('/api/orders',{items:[{id:11,qty:1}]})).status,409);
    const cancellation = await post('/api/orders/'+sale.body.id+'/cancel',{reason:'Regression test'});
    assert.equal(cancellation.status,200);
    assert.equal(cancellation.body.status,'cancelled');
    assert.deepEqual(await snapshot(),[[4,22,4,18],[6,1,0,1],[11,4,3,1]]);
    assert.equal((await post('/api/orders/'+sale.body.id+'/cancel',{})).status,400);
    assert.equal((await post('/api/orders/1007/cancel',{})).status,200);
    assert.deepEqual(await snapshot(),[[4,24,4,20],[6,3,0,3],[11,4,3,1]]);
    assert.equal((await post('/api/orders/1007/cancel',{})).status,400);
    assert.deepEqual(await snapshot(),[[4,24,4,20],[6,3,0,3],[11,4,3,1]]);
  } finally {
    if(server) await new Promise((resolve,reject)=>server.close(err=>err?reject(err):resolve()));
    fs.rmSync(tmp,{recursive:true,force:true});
    assert.deepEqual(fs.readFileSync(path.join(root,'data/db.json')),original);
  }
});
