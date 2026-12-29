import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {cosine,createRetriever} from '../src/retrieval.js';
import {createFactoryServer} from '../src/server.js';

test('cosine validates vectors',()=>{
  assert.equal(cosine([1,0],[1,0]),1);
  assert.equal(cosine([1,0],[0,1]),0);
  assert.throws(()=>cosine([0,0],[1,0]));
  assert.throws(()=>cosine([1],[1,2]));
});

test('embedding retrieval indexes passages, ranks queries and caches the index',async()=>{
  const requests=[];
  const nim=createServer(async(req,res)=>{
    let body='';for await(const c of req) body+=c;
    const input=JSON.parse(body);requests.push({path:req.url,...input});
    const vectors=input.input_type==='passage'?[[1,0],[0,1]]:[[0,1]];
    res.writeHead(200,{'Content-Type':'application/json'});
    res.end(JSON.stringify({data:vectors.map((embedding,index)=>({index,embedding})).reverse()}));
  });
  await new Promise(resolve=>nim.listen(0,'127.0.0.1',resolve));
  const old={base:process.env.NIM_EMBED_BASE_URL,model:process.env.NIM_EMBED_MODEL};
  process.env.NIM_EMBED_BASE_URL='http://127.0.0.1:'+nim.address().port+'/v1';
  process.env.NIM_EMBED_MODEL='embedding-test';
  const app=createFactoryServer();
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
  try{
    const retrieve=createRetriever();
    assert.equal((await retrieve('bearing vibration'))[0].id,'KB-02');
    assert.equal((await retrieve('bearing vibration'))[0].id,'KB-02');
    assert.deepEqual(requests.map(r=>r.input_type),['passage','query','query']);
    assert.ok(requests.every(r=>r.path==='/v1/embeddings'));
    const response=await fetch('http://127.0.0.1:'+app.address().port+'/api/retrieve',{
      method:'POST',headers:{'Content-Type':'application/json'},body:'{}'
    });
    assert.equal(response.status,200);
    assert.equal((await response.json()).results[0].id,'KB-02');
  } finally {
    for(const [key,value] of Object.entries({NIM_EMBED_BASE_URL:old.base,NIM_EMBED_MODEL:old.model})){
      if(value===undefined) delete process.env[key]; else process.env[key]=value;
    }
    await Promise.all([new Promise(r=>app.close(r)),new Promise(r=>nim.close(r))]);
  }
});
