import test from 'node:test';
import assert from 'node:assert/strict';
import {runPipeline,simulate,monitor,predict,decide,orchestrate} from '../src/agents.js';
import {sceneUSD} from '../src/usd.js';
test('normal operation has no actions',()=>{
  const r=runPipeline('normal');
  assert.equal(r.actions.length,0);
  assert.ok(r.observations.every(o=>o.severity==='normal'));
});
test('heat flows through all four agents',()=>{
  const data=simulate('heat'), obs=monitor(data), risks=predict(data,obs), decisions=decide(risks), actions=orchestrate(decisions);
  assert.equal(obs[1].severity,'warning');
  assert.equal(risks[0].risks[0].reference,'KB-01');
  assert.equal(actions[0].action,'inspect_cooling');
  assert.equal(actions[0].status,'recommended');
});
test('vibration maps to bearing inspection',()=>{
  const r=runPipeline('vibration');
  assert.equal(r.actions[0].action,'inspect_bearings');
  assert.equal(r.actions[0].references[0],'KB-02');
});
test('critical stop waits for human approval',()=>{
  const r=runPipeline('critical');
  assert.equal(r.actions[0].action,'controlled_stop');
  assert.equal(r.actions[0].status,'awaiting_approval');
  assert.equal(r.actions[0].requiresApproval,true);
});
test('invalid scenarios rejected and runs independent',()=>{
  assert.throws(()=>runPipeline('invalid'));
  const a=runPipeline('heat');a.data[1].temp=0;
  assert.equal(runPipeline('heat').data[1].temp,98);
});
test('USD scene includes machine state',()=>{
  const usd=sceneUSD(runPipeline('critical'));
  assert.ok(usd.startsWith('#usda 1.0'));
  assert.match(usd,/def Xform "Machine_3"/);
  assert.match(usd,/operatingState = "critical"/);
});
