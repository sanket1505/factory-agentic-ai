const el=id=>document.getElementById(id);
let current;
const actionNames={controlled_stop:'Controlled stop',inspect_cooling:'Inspect cooling system',inspect_bearings:'Inspect bearings and alignment'};
function scene(state){
  const project=([x,y,z])=>[380+(x-z)*22,146+(x+z)*9-y*25];
  const poly=(pts,fill,stroke='#253847')=>'<polygon points="'+pts.map(p=>project(p).join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1" stroke-linejoin="round"/>';
  const box=(x,y,z,w,h,d,colors)=>{
    let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
    return poly([[a,t,c],[b,t,c],[b,t,e],[a,t,e]],colors[0])+
      poly([[a,y,e],[b,y,e],[b,t,e],[a,t,e]],colors[1])+
      poly([[b,y,c],[b,y,e],[b,t,e],[b,t,c]],colors[2]);
  };
  const floor=['#334858','#253542','#1b2a37'],base=['#526575','#344656','#263846'],body=['#8799a6','#566e80','#3c5263'],dark=['#415968','#263b4b','#203442'];
  let s=box(0,-.35,0,15,.35,7,floor);
  for(let x=-7;x<=7;x++){
    const a=project([x,.012,-3.5]),b=project([x,.012,3.5]);
    s+='<path d="M'+a.join(' ')+' L'+b.join(' ')+'" stroke="#465b6a" stroke-width=".7"/>';
  }
  for(let z=-3;z<=3;z++){
    const a=project([-7.5,.012,z]),b=project([7.5,.012,z]);
    s+='<path d="M'+a.join(' ')+' L'+b.join(' ')+'" stroke="#465b6a" stroke-width=".7"/>';
  }
  state.data.forEach((m,i)=>{
    let x=(i-1)*4.5,sev=state.observations[i].severity;
    let color={normal:'#56d8a9',warning:'#ffbf61',critical:'#ff6778'}[sev];
    s+=box(x,.04,0,3.3,.22,3.1,base)+box(x,.26,0,2.7,.23,2.6,dark);
    s+=box(x,.49,0,2.35,1.65,2.15,body);
    s+=box(x,2.14,0,1.95,.16,1.8,dark);
    s+=box(x-.62,2.3,-.45,.34,.38,.34,[color,color,color]);
    // front panel and ventilation slots
    s+=poly([[x-.85,.8,1.08],[x+.25,.8,1.08],[x+.25,1.85,1.08],[x-.85,1.85,1.08]],'#233947');
    s+=poly([[x-.7,1.35,1.09],[x+.08,1.35,1.09],[x+.08,1.72,1.09],[x-.7,1.72,1.09]],'#64a9ad');
    for(let j=0;j<3;j++) s+=poly([[x+.4,.85+j*.23,1.09],[x+.95,.85+j*.23,1.09],[x+.95,.92+j*.23,1.09],[x+.4,.92+j*.23,1.09]],'#263b4b');
    const p=project([x,0,3.6]);
    s+='<text x="'+p[0]+'" y="'+(p[1]+16)+'" fill="'+color+'" font-size="12" font-weight="700" text-anchor="middle">'+m.id+'</text>';
  });
  el('scene').innerHTML='<svg viewBox="0 0 760 290" role="img" aria-label="Isometric preview of three factory machines">'+s+'</svg>';
}
function render(state){
  current=state;
  const count=state.observations.filter(o=>o.severity!=='normal').length;
  el('connected').textContent=state.data.length;
  el('healthy').textContent=state.data.length-count;
  el('anomalies').textContent=count;
  el('pending').textContent=state.actions.filter(a=>a.status==='awaiting_approval').length;
  el('scenario').value=state.scenario;
  el('runid').textContent='RUN '+String(state.sequence).padStart(3,'0');
  scene(state);
  el('machines').innerHTML=state.data.map((m,i)=>{
    const sev=m.operatingMode==='stopped'?'stopped':state.observations[i].severity;
    return '<div class="machine"><div><b>'+m.name+'</b><small>'+m.id+'</small></div><div>'+m.temp+' °C<small>Temperature</small></div><div>'+m.vibration+' mm/s<small>Vibration RMS</small></div><span class="badge '+sev+'">'+sev+'</span></div>';
  }).join('');
  el('trace').innerHTML=state.trace.map((t,i)=>'<div class="step"><span class="step-num">0'+(i+1)+'</span><div><b>'+t.agent+'</b><p>'+t.detail+'</p><small>Completed · '+t.count+' records</small></div></div>').join('');
  el('actions').innerHTML=state.actions.length?state.actions.map(a=>'<div class="action"><div><b>'+a.id+' · '+actionNames[a.action]+'</b><p>'+a.reason+' · '+a.references.join(', ')+'</p><span class="badge '+(a.status==='awaiting_approval'?'critical':'')+'">'+a.status.replaceAll('_',' ')+'</span></div>'+(a.status==='awaiting_approval'?'<div class="action-buttons"><button data-id="'+a.id+'" data-decision="approve">Approve</button><button class="reject" data-id="'+a.id+'" data-decision="reject">Reject</button></div>':'')+'</div>').join(''):'<p>All machines are within operating limits. No action required.</p>';
  el('nim').disabled=!state.nimConfigured;
  el('retrieve').disabled=!state.embeddingsConfigured;
  el('retrieve').title=state.embeddingsConfigured?'Search maintenance guidance using NVIDIA embeddings':'Configure the embedding endpoint on the server';
  el('nim').title=state.nimConfigured?'Run predictive and decision reviews through NIM':'Set NIM_BASE_URL and NIM_MODEL on the server to enable';
}
async function api(path,data){
  const res=await fetch(path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const out=await res.json();
  if(!res.ok) throw new Error(out.error||'Request failed');
  return out;
}
function error(e){el('error').textContent=e.message;el('error').hidden=false;}
function clear(){el('error').hidden=true;el('summary').hidden=true;}
el('run').addEventListener('click',async()=>{
  clear();el('run').disabled=true;
  try{render(await api('/api/run',{scenario:el('scenario').value}));}catch(e){error(e);}finally{el('run').disabled=false;}
});
el('actions').addEventListener('click',async e=>{
  const b=e.target.closest('button[data-decision]');if(!b)return;
  clear();b.disabled=true;
  try{render(await api('/api/approval',{sequence:current.sequence,id:b.dataset.id,decision:b.dataset.decision}));}
  catch(e){error(e);b.disabled=false;}
});
el('nim').addEventListener('click',async()=>{
  clear();el('nim').disabled=true;
  try{const r=await api('/api/advisory',{});el('summary').textContent=r.summary+formatGuidance(r.guidance);el('summary').hidden=false;}
  catch(e){error(e);}finally{el('nim').disabled=!current?.nimConfigured;}
});
function formatGuidance(results){
  return results?.length?'\nRetrieved guidance\n'+results.map(r=>r.id+' · cosine '+r.score.toFixed(3)+' · '+r.text).join('\n'):'';
}
el('retrieve').addEventListener('click',async()=>{
  clear();el('retrieve').disabled=true;
  try{const r=await api('/api/retrieve',{});el('summary').textContent=formatGuidance(r.results).trim();el('summary').hidden=false;}
  catch(e){error(e);}finally{el('retrieve').disabled=!current?.embeddingsConfigured;}
});
api('/api/state').then(render).catch(error);
