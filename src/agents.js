export const machines = [
  {id:'M-01', name:'CNC mill', temp:64, vibration:2.1, rpm:1200},
  {id:'M-02', name:'Hydraulic press', temp:71, vibration:2.7, rpm:900},
  {id:'M-03', name:'Assembly robot', temp:59, vibration:1.8, rpm:1100}
];
export const scenarios = {
  normal: {label:'Normal operation'},
  heat: {label:'Overheating', id:'M-02', temp:98},
  vibration: {label:'Excess vibration', id:'M-01', vibration:6.4},
  critical: {label:'Critical overheating', id:'M-03', temp:119}
};
export const knowledge = [
  {id:'KB-01', tags:['temperature','heat'], text:'Above 80 °C, schedule a cooling inspection. Above 105 °C, request a controlled stop with human approval.'},
  {id:'KB-02', tags:['vibration'], text:'Above 5 mm/s RMS, inspect bearings and alignment. Above 8 mm/s RMS, request a controlled stop with human approval.'}
];
export function simulate(scenario) {
  if (!Object.hasOwn(scenarios,scenario)) throw new Error('Unknown scenario');
  const data=machines.map(m=>({...m}));
  const s=scenarios[scenario];
  if(s.id) for(const k of ['temp','vibration']) if(s[k]!==undefined) data.find(m=>m.id===s.id)[k]=s[k];
  return data;
}
export function monitor(data) {
  return data.map(m=> {
    const signals=[];
    if(m.temp>80) signals.push('temperature');
    if(m.vibration>5) signals.push('vibration');
    const critical=m.temp>105 || m.vibration>8;
    return {id:m.id, signals, severity:critical?'critical':signals.length?'warning':'normal'};
  });
}
export function predict(data,observations) {
  return observations.filter(o=>o.signals.length).map(o=>{
    const m=data.find(x=>x.id===o.id);
    const risks=o.signals.map(signal=>({
      signal, risk: signal==='temperature'?'Cooling system stress':'Bearing or alignment wear',
      evidence:signal==='temperature'?m.temp+' °C':m.vibration+' mm/s RMS',
      reference:knowledge.find(k=>k.tags.includes(signal))?.id
    }));
    return {id:o.id,severity:o.severity,risks};
  });
}
export function decide(predictions) {
  return predictions.map(p=>({id:p.id, severity:p.severity,
    action:p.severity==='critical'?'controlled_stop':p.risks.some(r=>r.signal==='temperature')?'inspect_cooling':'inspect_bearings',
    requiresApproval:p.severity==='critical',
    reason:p.risks.map(r=>r.risk).join('; '),
    references:p.risks.map(r=>r.reference)
  }));
}
export function orchestrate(decisions) {
  return decisions.map(d=>({...d,status:d.requiresApproval?'awaiting_approval':'recommended'}));
}
export function runPipeline(scenario) {
  const data=simulate(scenario);
  const observations=monitor(data);
  const predictions=predict(data,observations);
  const decisions=decide(predictions);
  const actions=orchestrate(decisions);
  const trace=[
    {agent:'Monitoring', detail:observations.some(o=>o.signals.length)?'Abnormal sensor readings detected':'All sensors within limits', count:observations.filter(o=>o.signals.length).length},
    {agent:'Predictive intelligence',detail:predictions.length?'Risk patterns matched to maintenance guidance':'No failure indicators',count:predictions.length},
    {agent:'Decision-making',detail:decisions.length?'Corrective actions selected using business rules':'No corrective action required',count:decisions.length},
    {agent:'Orchestration',detail:actions.some(a=>a.requiresApproval)?'Critical action held for approval':actions.length?'Recommendations published':'Monitoring continues',count:actions.length}
  ];
  return {scenario,data,observations,predictions,actions,trace};
}

