import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {runPipeline} from './agents.js';
import {sceneUSD} from './usd.js';
import {createRetriever,retrievalQuery} from './retrieval.js';
const root=new URL('../public/',import.meta.url);
export function createFactoryServer(){
  let state=runPipeline('heat'), sequence=1;
  const retrieve=createRetriever();
  function snapshot(){return {...state,sequence, nimConfigured:Boolean(process.env.NIM_BASE_URL && process.env.NIM_MODEL),
    embeddingsConfigured:Boolean(process.env.NIM_EMBED_BASE_URL && process.env.NIM_EMBED_MODEL)};}
  async function body(req){
    if(!req.headers['content-type']?.startsWith('application/json')) throw new Error('Expected application/json');
    let s='';
    for await(const c of req){s+=c;if(s.length>4096) throw new Error('Request too large');}
    return JSON.parse(s||'{}');
  }
  function send(res,status,data,type='application/json'){
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(type==='application/json'?JSON.stringify(data):data);
  }
  async function advisory(){
    const base=process.env.NIM_BASE_URL, model=process.env.NIM_MODEL;
    if(!base||!model) throw new Error('Configure NIM_BASE_URL and NIM_MODEL first');
    const headers={'Content-Type':'application/json'};
    if(process.env.NIM_API_KEY) headers.Authorization='Bearer '+process.env.NIM_API_KEY;
    const maxTokens=Number(process.env.NIM_MAX_TOKENS||2048);
    if(!Number.isInteger(maxTokens)||maxTokens<1||maxTokens>32768) throw new Error('NIM_MAX_TOKENS must be an integer from 1 to 32768');
    async function complete(instruction,input){
      const response=await fetch(base.replace(/\/$/,'')+'/chat/completions',{
        method:'POST',headers,signal:AbortSignal.timeout(90000),
        body:JSON.stringify({model,temperature:0,max_tokens:maxTokens,messages:[
          {role:'system',content:instruction},
          {role:'user',content:JSON.stringify(input)}
        ]})
      });
      if(!response.ok) throw new Error('NIM returned HTTP '+response.status);
      const result=await response.json();
      const text=result.choices?.[0]?.message?.content;
      if(typeof text!=='string'||!text.trim()){
        const reason=result.choices?.[0]?.finish_reason;
        throw new Error(reason==='length'?'NIM exhausted its token limit before answering. Try a non-reasoning model or increase NIM_MAX_TOKENS.':'NIM returned an empty answer. Check the model ID and endpoint.');
      }
      return text.slice(0,4000);
    }
    const signalCount=new Set(state.observations.flatMap(o=>o.signals)).size;
    const guidance=process.env.NIM_EMBED_BASE_URL && process.env.NIM_EMBED_MODEL ?
      (await retrieve(retrievalQuery(state))).slice(0,Math.max(1,signalCount)) : [];
    const findings=await complete(
      'Act as the predictive intelligence agent. Explain the simulated sensor risks using only the supplied evidence and knowledge references. Be concise. Do not invent measurements.',
      {observations:state.observations,predictions:state.predictions,retrievedGuidance:guidance}
    );
    const review=await complete(
      'Act as the decision review agent. Review the supplied risk analysis and rule-based actions in two short sentences. Explain the recommendation and any human approval requirement. You cannot authorize or execute actions.',
      {findings,actions:state.actions}
    );
    return {summary:'Predictive agent: '+findings+'\nDecision review agent: '+review,guidance};
  }
  return createServer(async(req,res)=>{
    try{
      const path=new URL(req.url,'http://localhost').pathname;
      if(req.method==='POST' && req.headers.origin && new URL(req.headers.origin).host!==req.headers.host)
        return send(res,403,{error:'Cross-origin requests are disabled'});
      if(req.method==='GET'&&path==='/api/state') return send(res,200,snapshot());
      if(req.method==='POST'&&path==='/api/run'){
        const input=await body(req);
        state=runPipeline(input.scenario);sequence++;
        return send(res,200,snapshot());
      }
      if(req.method==='POST'&&path==='/api/approval'){
        const input=await body(req);
        if(input.sequence!==sequence) return send(res,409,{error:'Scenario changed. Review the latest run.'});
        const action=state.actions.find(a=>a.id===input.id&&a.status==='awaiting_approval');
        if(!action||!['approve','reject'].includes(input.decision)) return send(res,400,{error:'No pending action or invalid decision'});
        action.status=input.decision==='approve'?'simulated_stop_executed':'rejected';
        if(input.decision==='approve') state.data.find(m=>m.id===input.id).operatingMode='stopped';
        return send(res,200,snapshot());
      }
      if(req.method==='GET'&&path==='/api/scene') return send(res,200,sceneUSD(state),'text/plain; charset=utf-8');
      if(req.method==='POST'&&path==='/api/retrieve'){
        await body(req);
        const current=sequence;
        const results=await retrieve(retrievalQuery(state));
        if(current!==sequence) return send(res,409,{error:'Scenario changed during retrieval'});
        return send(res,200,{results});
      }
      if(req.method==='POST'&&path==='/api/advisory') {
        await body(req);
        const current=sequence;
        const result=await advisory();
        if(current!==sequence) return send(res,409,{error:'Scenario changed during NIM request'});
        return send(res,200,result);
      }
      const files={'/':'index.html','/app.js':'app.js','/style.css':'style.css'};
      if(req.method==='GET'&&Object.hasOwn(files,path)){
        const name=files[path];
        const types={'html':'text/html','js':'text/javascript','css':'text/css'};
        return send(res,200,await readFile(new URL(name,root)),types[name.split('.').pop()]+'; charset=utf-8');
      }
      send(res,404,{error:'Not found'});
    } catch(e){send(res,400,{error:e.message});}
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const server=createFactoryServer();
  let port=Number(process.env.PORT||3000);
  if(!Number.isInteger(port)||port<1||port>65535){
    console.error('PORT must be an integer between 1 and 65535.');
    process.exitCode=1;
  } else {
    const lastPort=process.env.PORT?port:3010;
    server.on('error',error=>{
      if(error.code==='EADDRINUSE' && port<lastPort){
        console.log('Port '+port+' is in use. Trying '+(port+1)+'.');
        port++;
        server.listen(port,'127.0.0.1');
      } else {
        console.error('Could not start factory console on port '+port+': '+error.message);
        console.error('Set PORT to an available port and run npm start again.');
        process.exitCode=1;
      }
    });
    server.listen(port,'127.0.0.1',()=>console.log('Factory console: http://127.0.0.1:'+server.address().port));
  }
}
