import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createFactoryServer} from '../src/server.js';

test('NIM passes predictive findings to decision review without changing actions',async()=>{
  const requests=[];
  const nim=createServer(async(req,res)=>{
    let body='';
    for await(const chunk of req) body+=chunk;
    requests.push({path:req.url,body:JSON.parse(body),authorization:req.headers.authorization});
    res.writeHead(200,{'Content-Type':'application/json'});
    res.end(JSON.stringify({choices:[{message:{content:requests.length===1?'Cooling stress identified.':'Inspect cooling system.'}}]}));
  });
  await new Promise(resolve=>nim.listen(0,'127.0.0.1',resolve));
  const previous={url:process.env.NIM_BASE_URL,model:process.env.NIM_MODEL,key:process.env.NIM_API_KEY};
  process.env.NIM_BASE_URL='http://127.0.0.1:'+nim.address().port+'/v1';
  process.env.NIM_MODEL='test-model';
  process.env.NIM_API_KEY='test-key';
  const app=createFactoryServer();
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+app.address().port;
  try{
    const response=await fetch(base+'/api/advisory',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    assert.equal(response.status,200);
    assert.match((await response.json()).summary,/Predictive agent: Cooling stress/);
    assert.equal(requests.length,2);
    assert.equal(requests[0].path,'/v1/chat/completions');
    assert.equal(requests[0].authorization,'Bearer test-key');
    assert.match(requests[1].body.messages[1].content,/Cooling stress identified/);
    const state=await (await fetch(base+'/api/state')).json();
    assert.equal(state.actions[0].action,'inspect_cooling');
  } finally {
    for(const [key,value] of Object.entries({NIM_BASE_URL:previous.url,NIM_MODEL:previous.model,NIM_API_KEY:previous.key})){
      if(value===undefined) delete process.env[key]; else process.env[key]=value;
    }
    await Promise.all([new Promise(resolve=>app.close(resolve)),new Promise(resolve=>nim.close(resolve))]);
  }
});
