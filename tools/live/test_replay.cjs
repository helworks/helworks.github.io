const {test} = require('node:test');
const assert = require('node:assert/strict');
const {compile, activeAt, buttonsFor, frameAt, deviceAt, operationAt, replayRunAt, executionFor, requirementEvidence, presentationRate} = require('./replay.js');
const replay = events => compile({format:'helworks-proof-timeline/1', video:{durationS:20}, events});

test('single-run pause freeze uses a complete set of recorded checks from one phase',()=>{
  const ids=['all_observations_frozen','frame_counter_constant','observations_identical','coverage_complete','visual_frozen'];
  const data={singleRun:true,feature:'pause',video:{durationS:20},events:ids.map((id,i)=>({type:'check',checkId:'scene.'+id,t:3+i,ok:true}))};
  assert.equal(requirementEvidence(data).freeze,7);
  for(let i=0;i<ids.length;i++) {
    assert.equal(requirementEvidence({...data,events:data.events.filter((_,j)=>j!==i)}).freeze,null);
    assert.equal(requirementEvidence({...data,events:data.events.map((e,j)=>j===i?{...e,ok:false}:e)}).freeze,null);
    assert.equal(requirementEvidence({...data,events:data.events.map((e,j)=>j===i?{...e,checkId:'menu.'+ids[i]}:e)}).freeze,null);
  }
  assert.equal(requirementEvidence({...data,singleRun:false}).freeze,null);
});

test('proof percentage counts only requirements evidenced in this recording',()=>{
  const {proofCoverage}=require('./replay.js');
  assert.deepEqual(proofCoverage(require('../../data/proof/saveLoad/gamecube/timeline.json')),{demonstrated:3,total:4,percent:75});
  assert.deepEqual(proofCoverage(require('../../data/proof/restartReplay/ds/timeline.json')),{demonstrated:1,total:4,percent:25});
  assert.deepEqual(proofCoverage({feature:'pause',events:[]}),{demonstrated:0,total:3,percent:0});
  assert.equal(proofCoverage(null),null);
  assert.equal(proofCoverage({feature:'pause'}),null);
  assert.equal(proofCoverage({feature:'unknown',events:[]}),null);
  assert.deepEqual(proofCoverage({feature:'pause',video:{durationS:5},events:[
    {type:'check',requirement:'pause',t:0,ok:true},
    {type:'check',requirement:'freeze',t:2,ok:false},
    {type:'check',requirement:'resume',t:6,ok:true}
  ]}),{demonstrated:1,total:3,percent:33});
});

test('proofs above 30 seconds fit 30 seconds; shorter clips retain their original speed',()=>{
  for(const duration of [0,10,29.99,30,NaN,Infinity])assert.equal(presentationRate(duration),1);
  for(const duration of [30.01,60,134.896,227.15,247.8])assert.ok(Math.abs(duration/presentationRate(duration)-30)<1e-9);
  const raw=require('../../data/proof/timelineSeek/wii/timeline.json'),timeline=compile(raw);
  assert.equal(timeline.duration,raw.video.durationS);
  assert.equal(timeline.requirements.seekBoth,224.207); // Evidence stays on the source clock.
});

test('clips beyond the native browser rate limit still finish in 30 seconds and respect preview looping',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const html=fs.readFileSync(path.join(__dirname,'scene.html'),'utf8');
  const code=html.slice(html.indexOf('let fastProofPlayback=null;'),html.indexOf("video.addEventListener('durationchange'"));
  let tick,now=0,advanced=0,rate=1;
  const video={duration:600,currentTime:0,paused:false,seeking:false,readyState:4,loop:false,dataset:{},
    get playbackRate(){return rate;},set playbackRate(value){if(value>16){const error=new Error();error.name='NotSupportedError';throw error;}rate=value;}};
  const context={video,window:{HELWORKS_REPLAY:{presentationRate}},performance:{now:()=>now},setInterval:fn=>{tick=fn;},next:()=>advanced++};
  vm.runInNewContext(code+';updateProofSpeed();',context);
  tick();now=15000;tick();assert.equal(video.currentTime,300);
  now=30000;tick();assert.equal(advanced,1);
  video.loop=true;tick();assert.equal(video.currentTime,0);assert.equal(advanced,1);
  video.paused=true;now=35000;tick();video.paused=false;now=40000;tick();assert.equal(video.currentTime,0);
});

test('the displayed step count follows each command, including mixed batches and missing counts',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const html=fs.readFileSync(path.join(__dirname,'scene.html'),'utf8');
  const code=html.slice(html.indexOf('function operationLabel('),html.indexOf('let deviceState ='));
  const label=vm.runInNewContext(code+';operationLabel',{operationLabels:{step:['STEPPING','STEPPED']}});
  const data=replay([{type:'step',t:1,tEnd:2,frames:1},{type:'step',t:3,tEnd:5,frames:15},{type:'step',t:6,tEnd:7}]);
  assert.equal(label(operationAt(data,1.5)),'STEP +1F');
  assert.equal(label(operationAt(data,4)),'STEP +15F');
  assert.equal(label(operationAt(data,6.5)),'STEP ?F');
  assert.equal(label(operationAt(data,1.5)),'STEP +1F');
  const wii=compile(require('../../data/proof/timelineSeek/wii/timeline.json'));
  assert.equal(label(operationAt(wii,10)),'STEP +15F');
});

test('requirement timestamps use acknowledgements and completed observation intervals',()=>{
  const result=requirementEvidence(require('../../data/proof/pause/ds/timeline.json'));
  assert.equal(result.pause,3.007);assert.equal(result.freeze,7.041);assert.equal(result.resume,7.042);
  const load=requirementEvidence(require('../../data/proof/saveLoad/gamecube/timeline.json'));
  assert.equal(load.save,1.454);assert.equal(load.load,6.44);assert.equal(load.resume,7.531);
  assert.equal(load.stateMatch,null); // Video/frame agreement is not a full-state comparison.
});

test('replay input occurrence and matching pictures do not manufacture full coverage or state proof',()=>{
  const result=requirementEvidence(require('../../data/proof/restartReplay/ds/timeline.json'));
  assert.equal(result.restart,14.759);
  assert.equal(result.allKeys,null);assert.equal(result.stateMatch,null);assert.equal(result.divergence,null);
});

test('failed or unacknowledged commands do not acquire requirement timestamps',()=>{
  const result=requirementEvidence({feature:'saveLoad',events:[{type:'save',t:1},{type:'load',t:2,tEnd:3,ok:false},{type:'check',t:3,requirement:'stateMatch',ok:false}]});
  assert.deepEqual(result,{save:null,load:null,stateMatch:null,resume:null});
  const explicit=requirementEvidence({feature:'restartReplay',events:[{type:'check',t:4,tEnd:8,requirement:'allKeys',ok:true}]});
  assert.equal(explicit.allKeys,8);assert.equal(explicit.stateMatch,null);
});

test('execution identity comes from the proof adapter, never from its console',()=>{
  assert.equal(executionFor({platform:'ds',subject:{adapter:'Dolphin (test fixture)'}}).id,'dolphin');
  assert.equal(executionFor({platform:'ds'}).kind,'unknown');
  assert.equal(executionFor({subject:{adapter:'flycast (native emucap adapter)'}}).kind,'emulator');
  assert.equal(executionFor({subject:{adapter:'patched Eden GDB stub'}}).id,'eden');
  assert.equal(executionFor({subject:{adapter:'Chrome DevTools Protocol'}}).kind,'browser');
});

test('native execution and explicit hardware are labelled separately from emulators',()=>{
  for(const adapter of ['native-android lldb-server','native-linux gdb/MI','external debugger, Win32 debug API']) {
    assert.deepEqual(executionFor({subject:{adapter}}),{kind:'hardware',id:null,name:'HARDWARE'});
  }
  assert.equal(executionFor({subject:{execution:{kind:'hardware'}}}).name,'HARDWARE');
  assert.equal(executionFor({subject:{adapter:'unrecognized adapter'}}).kind,'unknown');
});

test('every recorded timeline has an identified execution backend and every logo is bundled',()=>{
  const fs=require('node:fs'),path=require('node:path');
  const root=path.join(__dirname,'../../data/proof');
  const sources=JSON.parse(fs.readFileSync(path.join(__dirname,'emulator-logos/sources.json'),'utf8'));
  let count=0;
  for(const feature of fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory())) {
    for(const platform of fs.readdirSync(path.join(root,feature.name),{withFileTypes:true}).filter(e=>e.isDirectory())) {
      const file=path.join(root,feature.name,platform.name,'timeline.json');if(!fs.existsSync(file))continue;
      const result=executionFor(JSON.parse(fs.readFileSync(file,'utf8')));count++;
      assert.notEqual(result.kind,'unknown',feature.name+'/'+platform.name);
      if(result.id)assert.ok(fs.existsSync(path.join(__dirname,'emulator-logos',sources[result.id].file)));
    }
  }
  assert.ok(count>=59);
});

test('DS replay compares relative guest frames even when restart does not reset its counter',()=>{
  const raw=require('../../data/proof/restartReplay/ds/timeline.json');
  const result=compile(raw).replay;
  assert.equal(result.runs[0].origin,0);assert.equal(result.runs[1].origin,504);
  assert.equal(result.runs[0].maxFrame,504);assert.equal(result.runs[1].maxFrame,504);
  assert.equal(result.runs[0].inputs.length,6);assert.equal(result.runs[1].inputs.length,6);
  assert.deepEqual(result.keys,['a','down','up']);
  assert.equal(replayRunAt(result.runs[1],15).phase,'waiting');
  assert.equal(replayRunAt(result.runs[1],29).frame,504);
  assert.equal(replayRunAt(result.runs[0],0).frame,0);
});

test('3DS restart state supplies the missing command and Save/Load stays on its own timeline',()=>{
  const result=compile(require('../../data/proof/restartReplay/3ds/timeline.json')).replay;
  assert.ok(result.restart.end>result.restart.start);
  assert.equal(result.runs[0].maxFrame,886);assert.equal(result.runs[1].maxFrame,886);
  assert.equal(replayRunAt(result.runs[1],0).phase,'waiting');
  assert.equal(replayRunAt(result.runs[1],135).frame,886);
  assert.equal(replay([{type:'restart',t:2,tEnd:3}]).replay,null);
});

test('replay without run annotations uses recorded segments without claiming a state match',()=>{
  const result=compile(require('../../data/proof/restartReplay/gamecube/timeline.json')).replay;
  assert.equal(result.runs[0].end,result.restart.start);
  assert.equal(result.runs[1].start,result.restart.end);
  assert.equal(result.match,undefined);
});

test('operation status follows exact save/load acknowledgements, not the longer key flash',()=>{
  const data=replay([{type:'save',t:1,tEnd:1.05},{type:'load',t:6,tEnd:6.3}]);
  assert.equal(operationAt(data,0.9),null);
  assert.equal(operationAt(data,1.02).phase,'active');
  assert.equal(operationAt(data,1.05).phase,'complete');
  assert.ok(activeAt(data,1.05).has('save'));
  assert.equal(operationAt(data,2.5),null);
  assert.equal(operationAt(data,6.1).key,'load');
  assert.equal(operationAt(data,6.1).phase,'active');
  assert.equal(operationAt(data,6.3).phase,'complete');
  assert.equal(operationAt(data,1.02).key,'save');
});

test('missing acknowledgements are recorded events, never fabricated successes',()=>{
  const data=replay([{type:'save',t:1},{type:'load',t:3,tEnd:3.4,ok:false}]);
  assert.equal(operationAt(data,1.1).phase,'recorded');
  assert.equal(operationAt(data,3.2).phase,'active');
  assert.equal(operationAt(data,3.4).phase,'failed');
  assert.equal(operationAt(null,2),null);assert.equal(operationAt(data,NaN),null);
});

test('a new command replaces the previous acknowledgement without changing game clocks',()=>{
  const data=compile({format:'helworks-proof-timeline/1',start:{state:'frozen'},events:[
    {type:'save',t:1,tEnd:1.1},{type:'resume',t:1.5,tEnd:1.6}
  ]});
  assert.equal(operationAt(data,1.55).key,'resume');
  assert.equal(operationAt(data,1.55).phase,'active');
  assert.equal(deviceAt(data,1.55).gameTime,0);
});

test('device clock continues while game clock holds during a harness pause', () => {
  const data = compile({format:'helworks-proof-timeline/1',start:{state:'frozen'},events:[
    {type:'state',state:'running',t:1,tEnd:4},
    {type:'state',state:'frozen',t:4,tEnd:8},
    {type:'state',state:'running',t:8,tEnd:10}
  ]});
  assert.deepEqual(deviceAt(data,5),{state:'frozen',deviceTime:5,gameTime:3});
  assert.deepEqual(deviceAt(data,7),{state:'frozen',deviceTime:7,gameTime:3});
  assert.deepEqual(deviceAt(data,9),{state:'running',deviceTime:9,gameTime:4});
  assert.deepEqual(deviceAt(data,2),{state:'running',deviceTime:2,gameTime:1});
});
test('stepped games accumulate only execution intervals, excluding load and restart', () => {
  const data = compile({format:'helworks-proof-timeline/1',start:{state:'frozen'},events:[
    {type:'step',t:1,tEnd:2,frame:0,frameAfter:60},
    {type:'step',t:3,tEnd:4,frame:60,frameAfter:120},
    {type:'restart',t:5,tEnd:6,frame:120,frameAfter:0},
    {type:'load',t:7,tEnd:8,frame:0,frameAfter:120}
  ]});
  assert.deepEqual(deviceAt(data,1.5),{state:'running',deviceTime:1.5,gameTime:.5});
  assert.equal(deviceAt(data,2.5).state,'frozen');
  assert.equal(deviceAt(data,5.5).state,'restarting');
  assert.equal(deviceAt(data,7.5).state,'loading');
  assert.equal(deviceAt(data,8).gameTime,2);
  assert.equal(deviceAt(null,5).gameTime,null);
});

test('guest frames follow observed steps, holds, load and restart, including backwards seeks', () => {
  const data = replay([
    {type:'step',t:1,tEnd:3,frame:100,frameAfter:160},
    {type:'state',state:'frozen',t:3,tEnd:6},
    {type:'load',t:6,tEnd:7,frame:160,frameAfter:100},
    {type:'restart',t:8,tEnd:9,frame:100,frameAfter:0}
  ]);
  assert.deepEqual(frameAt(data,0), {frame:null,max:160});
  assert.equal(frameAt(data,2).frame,100);
  assert.equal(frameAt(data,3).frame,160);
  assert.equal(frameAt(data,5).frame,160);
  assert.equal(frameAt(data,7).frame,100);
  assert.equal(frameAt(data,9).frame,0);
  assert.equal(frameAt(data,4).frame,160);
});
test('missing frame observations never become zero or video-derived frames', () => {
  assert.deepEqual(frameAt(null,10),{frame:null,max:null});
  const data = compile({format:'helworks-proof-timeline/1',start:{frame:null},video:{durationS:20,fps:60},events:[{type:'pause',t:1,frame:null}]});
  assert.deepEqual(frameAt(data,10),{frame:null,max:null});
  const zero=compile({format:'helworks-proof-timeline/1',start:{frame:0},events:[]});
  assert.deepEqual(frameAt(zero,0),{frame:0,max:0});
});
test('input release ends the held key before command acknowledgement', () => {
  const data = replay([
    {type:'input', action:'press', buttons:['down'], t:2, tEnd:5},
    {type:'input', action:'release', buttons:['down'], t:2.3}
  ]);
  assert.deepEqual([...activeAt(data,2.1)], ['input:down']);
  assert.equal(activeAt(data,2.3).size, 0);
  assert.equal(activeAt(data,4).size, 0);
});
test('seeks derive state from clip time without retaining future commands', () => {
  const data = replay([{type:'save',t:2},{type:'load',t:8,tEnd:10}]);
  assert.deepEqual([...activeAt(data,9)], ['load']);
  assert.equal(activeAt(data,1).size, 0);
  assert.deepEqual([...activeAt(data,2.05)], ['save']);
  assert.equal(activeAt(data,10).size, 0);
});
test('frozen state is not a held pause button; restart state is visualized', () => {
  const data = replay([{type:'state',state:'frozen',t:0,tEnd:3},{type:'state',state:'restarting',t:3,tEnd:4}]);
  assert.equal(activeAt(data,1).size,0);
  assert.deepEqual([...activeAt(data,3.5)],['restart']);
});
test('only available or recorded controls are displayed', () => {
  const data = replay([{type:'input',action:'press',buttons:['a'],t:1,tEnd:2},{type:'step',t:3}]);
  assert.deepEqual(buttonsFor({pause:{status:'verified'},saveLoad:{status:'unsupported'}},data).map(b=>b.key), ['pause','resume','step','input:a']);
});
