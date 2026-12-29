import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactoryServer} from '../src/server.js';

test('API runs scenarios, gates critical approvals and exports state',async()=>{
  const server=createFactoryServer();
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const post=(path,data)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  try {
    const initial=await (await fetch(base+'/api/state')).json();
    assert.equal(initial.scenario,'heat');
    const critical=await (await post('/api/run',{scenario:'critical'})).json();
    assert.equal(critical.actions[0].status,'awaiting_approval');
    const stale=await post('/api/approval',{sequence:initial.sequence,id:'M-03',decision:'approve'});
    assert.equal(stale.status,409);
    const approved=await (await post('/api/approval',{sequence:critical.sequence,id:'M-03',decision:'approve'})).json();
    assert.equal(approved.data[2].operatingMode,'stopped');
    assert.equal((await post('/api/approval',{sequence:critical.sequence,id:'M-03',decision:'approve'})).status,400);
    const usd=await (await fetch(base+'/api/scene')).text();
    assert.match(usd,/operatingMode = "stopped"/);
    assert.equal((await post('/api/run',{scenario:'bogus'})).status,400);
    assert.match(await (await fetch(base+'/')).text(),/Factory Operations Console/);
    assert.equal((await fetch(base+'/app.js')).status,200);
    assert.equal((await fetch(base+'/style.css')).status,200);
  } finally {
    await new Promise(resolve=>server.close(resolve));
  }
});
