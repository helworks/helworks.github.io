import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const js = readFileSync(new URL('../harness.js',import.meta.url),'utf8');
const helper = js.slice(js.indexOf('function displaySteps('),js.indexOf('function proofTimeline('));
const displaySteps = vm.runInNewContext('('+helper+')');

function steps(count) {
  return Array.from({length:count},(_,frame)=>({
    type:'step', frame, frameAfter:frame+1, frames:1, buttons:[], t:frame/60, tEnd:(frame+1)/60
  }));
}

test('short proof lists stay unchanged',()=>{
  const small = steps(30);
  assert.equal(displaySteps(small),small);
});

test('dense steps group only within an uninterrupted sequence of identical inputs',()=>{
  const events = steps(3300);
  for (const e of events.slice(2700,2718)) e.buttons=['cross'];
  events.splice(1200,0,{type:'check',ok:true,t:20});
  const original = structuredClone(events);
  const rows = displaySteps(events);
  assert.deepEqual(Array.from(rows,r=>r.stepCount ?? r.type),[1200,'check',1500,18,582]);
  assert.equal(rows[3].frame,2700);
  assert.equal(rows[3].frameAfter,2718);
  assert.equal(rows[3].tEnd,45.3);
  assert.deepEqual(events,original);
});

test('timing gaps, nonsequential frames and explicit waits interrupt display groups',()=>{
  const events = steps(13200);
  events[900].t+=0.001;
  events[1000].frameAfter+=1;
  events[2000].waitedS=0.01;
  const rows = displaySteps(events);
  assert.deepEqual(Array.from(rows,r=>r.stepCount ?? null),[900,100,null,999,null,11199]);
});
