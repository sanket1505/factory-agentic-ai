import {knowledge} from './agents.js';

export function cosine(a,b){
  if(!Array.isArray(a)||!Array.isArray(b)||!a.length||a.length!==b.length ||
    !a.every(Number.isFinite)||!b.every(Number.isFinite)) throw new Error('Invalid embedding vectors');
  let dot=0,aa=0,bb=0;
  for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}
  if(!aa||!bb) throw new Error('Zero embedding vector');
  return dot/Math.sqrt(aa*bb);
}

export function createRetriever(){
  let cache;
  async function embed(input,inputType,config){
    const headers={'Content-Type':'application/json'};
    if(config.key) headers.Authorization='Bearer '+config.key;
    const response=await fetch(config.base.replace(/\/$/,'')+'/embeddings',{
      method:'POST',headers,signal:AbortSignal.timeout(30000),
      body:JSON.stringify({model:config.model,input,input_type:inputType,modality:'text',encoding_format:'float'})
    });
    if(!response.ok) throw new Error('Embedding NIM returned HTTP '+response.status);
    const result=await response.json();
    if(!Array.isArray(result.data)||result.data.length!==input.length) throw new Error('Invalid embedding response');
    return input.map((_,i)=>{
      const matches=result.data.filter(row=>row.index===i);
      if(matches.length!==1) throw new Error('Invalid embedding index');
      const vector=matches[0].embedding;
      cosine(vector,vector);
      return vector;
    });
  }
  return async function retrieve(query){
    const config={base:process.env.NIM_EMBED_BASE_URL,model:process.env.NIM_EMBED_MODEL,
      key:process.env.NIM_EMBED_API_KEY||process.env.NIM_API_KEY};
    if(!config.base||!config.model) throw new Error('Configure NIM_EMBED_BASE_URL and NIM_EMBED_MODEL first');
    const cacheKey=JSON.stringify([config.base,config.model,config.key]);
    if(!cache||cache.key!==cacheKey){
      const vectors=await embed(knowledge.map(k=>k.text),'passage',config);
      cache={key:cacheKey,vectors};
    }
    const [queryVector]=await embed([query],'query',config);
    return knowledge.map((doc,i)=>({id:doc.id,text:doc.text,score:cosine(queryVector,cache.vectors[i])}))
      .sort((a,b)=>b.score-a.score);
  };
}

export function retrievalQuery(state){
  const signals=state.observations.flatMap(o=>o.signals);
  return signals.length?'Factory maintenance guidance for abnormal '+[...new Set(signals)].join(' and ')+' readings':
    'Factory maintenance guidance for normal operation and sensor limits';
}
