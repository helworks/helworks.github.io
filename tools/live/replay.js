(function (root) {
  'use strict';
  const controls = [
    {key: 'pause', label: 'PAUSE ||', feature: 'pause'},
    {key: 'resume', label: 'PLAY >', feature: 'pause'},
    {key: 'step', label: 'STEP >|', feature: 'frameStep'},
    {key: 'save', label: 'SAVE', feature: 'saveLoad'},
    {key: 'load', label: 'LOAD', feature: 'saveLoad'},
    {key: 'restart', label: 'REPLAY', feature: 'restartReplay'},
    {key: 'seek', label: 'TIMELINE', feature: 'timelineSeek'},
    {key: 'code', label: 'CODE', feature: 'codeRerun'},
    {key: 'gpu', label: 'GPU', feature: 'gpuTracing'}
  ];
  const known = new Set(controls.map(control => control.key));
  function presentationRate(duration) {
    return Number.isFinite(duration)&&duration>30?duration/30:1;
  }
  const requirementOrder={pause:['pause','freeze','resume'],frameStep:['exactStep','freeze','repeatSteps'],saveLoad:['save','load','stateMatch','resume'],restartReplay:['restart','allKeys','stateMatch','divergence'],timelineSeek:['record','seekBoth','stateMatch','resume'],codeRerun:['restore','patch','rerun','result']};
  function requirementEvidence(data) {
    const duration=Number(data.video?.durationS)||Infinity;
    const events=(data.events||[]).filter(e=>Number.isFinite(e.t)&&e.t>=0&&e.t<=duration&&(!Number.isFinite(e.tEnd)||e.tEnd<=duration)&&e.ok!==false).sort((a,b)=>a.t-b.t);
    const result={};
    const end=e=>e?(Number.isFinite(e.tEnd)&&e.tEnd>=e.t?e.tEnd:e.t):null;
    const command=(type,after=0)=>events.find(e=>e.type===type&&e.t>=after&&Number.isFinite(e.tEnd)&&e.tEnd>=e.t);
    const checks=events.filter(e=>e.type==='check'&&e.ok===true);
    const text=e=>e.whatEn||'';
    const find=predicate=>checks.find(predicate);
    result.pause=end(command('pause'));result.save=end(command('save'));result.load=end(command('load'));
    const resume=command('resume',data.feature==='saveLoad'?(result.load??Infinity):0);
    const resumed=resume&&(resume.frameAfter>resume.frame||events.some(e=>e.type==='state'&&e.state==='running'&&e.t>=resume.t&&e.t<=end(resume)+0.25));
    result.resume=resumed?end(resume):null;
    result.restart=end(command('restart')||events.find(e=>e.type==='state'&&e.state==='restarting'&&Number.isFinite(e.tEnd)));
    result.freeze=end(find(e=>end(e)>e.t&&/same at the start and at the end of the pause|identical.*(?:whole pause|start and at the end of the pause)|never changes while.*frozen|does not change between steps|never changes.*frozen/i.test(text(e))));
    if(data.singleRun===true&&data.feature==='pause') {
      const required=['all_observations_frozen','frame_counter_constant','observations_identical','coverage_complete','visual_frozen'];
      for(const check of checks.filter(e=>e.checkId?.endsWith('.observations_identical'))) {
        const phase=check.checkId.slice(0,-'observations_identical'.length);
        const group=required.map(id=>checks.find(e=>e.checkId===phase+id));
        if(group.every(Boolean))result.freeze=result.freeze??Math.max(...group.map(end));
      }
    }
    result.exactStep=end(find(e=>/every step advanced exactly|each of.*requested advances moved exactly|step.*advanced exactly.*frame/i.test(text(e))));
    result.repeatSteps=end(find(e=>/every step advanced exactly|steps chain without skipping|each of.*requested advances moved exactly/i.test(text(e))));
    result.stateMatch=end(find(e=>/(?:state digest|registers.*memory|memory.*registers|full.state|machine state)/i.test(text(e))&&/equals|are identical|is identical|identical to|matches|same state/i.test(text(e))&&!/not identical|not the same|different|divergen/i.test(text(e))));
    result.divergence=end(find(e=>/(?:changed|tampered|altered|different) input/i.test(text(e))&&/(?:detected|reported|identified).*divergen|divergen.*(?:detected|reported|identified)/i.test(text(e))));
    result.record=end(find(e=>/timeline recording advanced.*completed/i.test(text(e))));
    const seeks=events.filter(e=>e.type==='seek'&&Number.isFinite(e.frame)&&Number.isFinite(e.frameAfter)&&Number.isFinite(e.tEnd));
    const backward=seeks.find(e=>e.frameAfter<e.frame),forward=seeks.find(e=>e.frameAfter>e.frame);
    result.seekBoth=backward&&forward?Math.max(end(backward),end(forward)):null;
    // Explicit rule checks can carry evidence the recording's legacy prose cannot express.
    // All-keys coverage is never inferred from input occurrence or combined across clips.
    for(const check of checks)if((requirementOrder[data.feature]||[]).includes(check.requirement)) {
      const time=end(check);result[check.requirement]=result[check.requirement]==null?time:Math.min(result[check.requirement],time);
    }
    return Object.fromEntries((requirementOrder[data.feature]||[]).map(id=>[id,result[id]??null]));
  }
  function proofCoverage(data) {
    if (!data || !Array.isArray(data.events)) return null;
    const evidence = requirementEvidence(data), values = Object.values(evidence);
    if (!values.length) return null;
    const demonstrated = values.filter(Number.isFinite).length;
    return {demonstrated, total: values.length, percent: Math.round(100 * demonstrated / values.length)};
  }
  function executionFor(data) {
    const subject=data?.subject||{},declared=subject.execution;
    if(declared?.kind==='hardware')return {kind:'hardware',id:null,name:'HARDWARE'};
    const adapter=String(declared?.name||subject.adapter||'');
    const emulators=[['dolphin','Dolphin'],['azahar','Azahar'],['melonds','melonDS'],['pcsx2','PCSX2'],['ppsspp','PPSSPP'],['vita3k','Vita3K'],['rpcs3','RPCS3'],['flycast','Flycast'],['mupen64plus','Mupen64Plus'],['mednafen','Mednafen'],['xenia','Xenia'],['xemu','xemu'],['cemu','Cemu'],['eden','Eden']];
    const match=emulators.find(([id])=>new RegExp('\\b'+id+'\\b','i').test(adapter));
    if(match)return {kind:'emulator',id:match[0],name:match[1]};
    if(/\bChrome\b/i.test(adapter))return {kind:'browser',id:'chrome',name:'Chrome'};
    if(/^native-(android|linux)\b/i.test(adapter)||/\bWin32 debug API\b/i.test(adapter))return {kind:'hardware',id:null,name:'HARDWARE'};
    return {kind:'unknown',id:null,name:'UNKNOWN'};
  }
  function replayRuns(data) {
    if(data.feature!=='restartReplay')return null;
    const events=data.events.filter(e=>Number.isFinite(e.t)).sort((a,b)=>a.t-b.t);
    const restart=events.find(e=>e.type==='state'&&e.state==='restarting') || events.find(e=>e.type==='restart');
    if(!restart || !Number.isFinite(restart.tEnd) || restart.tEnd<restart.t)return null;
    const duration=Number(data.video?.durationS)||0;
    const notes=['First run:','Second run:'].map(prefix=>events.find(e=>e.type==='note'&&e.whatEn?.startsWith(prefix)&&Number.isFinite(e.tEnd)));
    const bounds=[[notes[0]?.t??0,notes[0]?.tEnd??restart.t],[notes[1]?.t??restart.tEnd,notes[1]?.tEnd??duration]];
    const runs=bounds.map(([start,end])=>{
      const commands=events.filter(e=>e.t>=start&&e.t<end&&['step','input','resume','pause'].includes(e.type));
      const origin=commands.find(e=>Number.isInteger(e.frame))?.frame??null;
      const points=[];
      for(const e of commands) {
        if(Number.isInteger(e.frame))points.push({t:e.t,frame:e.frame-origin});
        if(Number.isInteger(e.frameAfter))points.push({t:e.tEnd??e.t,frame:e.frameAfter-origin});
      }
      points.sort((a,b)=>a.t-b.t);
      const inputs=commands.filter(e=>e.type==='input'&&e.action==='press').map(e=>({t:e.t,frame:Number.isInteger(e.frame)&&origin!==null?e.frame-origin:null,keys:(e.buttons||[]).map(String)}));
      return {start,end,origin,points,inputs,maxFrame:origin===null?null:Math.max(0,...points.map(p=>p.frame))};
    });
    return {restart:{start:restart.t,end:restart.tEnd},runs,keys:[...new Set(runs.flatMap(run=>run.inputs.flatMap(e=>e.keys)))].sort()};
  }
  function replayRunAt(run,time) {
    if(time<run.start)return {phase:'waiting',frame:0};
    const point=run.points.findLast(point=>point.t<=Math.min(time,run.end));
    return {phase:time>=run.end?'recorded':'running',frame:point?.frame??null};
  }
  function compile(data) {
    if (data?.format !== 'helworks-proof-timeline/1' || !Array.isArray(data.events)) throw new Error('Unknown replay format');
    const intervals = [], operations = [], held = new Map(), used = new Set(), framePoints = [], statePoints = [];
    const statePoint = (t, state, priority = 1) => {
      if (Number.isFinite(t) && t >= 0 && ['frozen','running','loading','restarting'].includes(state)) statePoints.push({t,state,priority});
    };
    statePoint(0, data.start?.state);
    const framePoint = (t, frame) => {
      if (Number.isFinite(t) && t >= 0 && Number.isInteger(frame) && frame >= 0) framePoints.push({t, frame});
    };
    framePoint(0, data.start?.frame);
    const duration = Number(data.video?.durationS) || 0;
    const add = (key, start, end) => {
      used.add(key);
      if (Number.isFinite(start) && Number.isFinite(end) && end > start) intervals.push({key, start, end});
    };
    for (const event of [...data.events].filter(e => Number.isFinite(e.t) && e.t >= 0).sort((a, b) => a.t - b.t)) {
      if (known.has(event.type)) operations.push({key:event.type,start:event.t,
        end:Number.isFinite(event.tEnd)&&event.tEnd>=event.t?event.tEnd:null,ok:event.ok!==false,
        frames:event.type==='step'&&Number.isInteger(event.frames)&&event.frames>0?event.frames:null});
      framePoint(event.t, event.frame);
      framePoint(Number.isFinite(event.tEnd) ? event.tEnd : event.t, event.frameAfter);
      const end = Number.isFinite(event.tEnd) ? event.tEnd : event.t;
      if (event.type === 'state') {
        statePoint(event.t,event.state,2);
        if (event.state === 'running' && end > event.t) statePoint(end,'frozen',0);
      } else if (event.type === 'step' || (event.type === 'input' && event.action === 'press' && event.frameAfter > event.frame)) {
        statePoint(event.t,'running'); statePoint(end,'frozen',0);
      } else if (event.type === 'pause' || event.type === 'resume') statePoint(end,event.type === 'pause' ? 'frozen' : 'running');
      else if (event.type === 'restart' || event.type === 'load') {
        statePoint(event.t,event.type === 'restart' ? 'restarting' : 'loading'); statePoint(end,'frozen',0);
      }
      if (event.type === 'input') {
        for (const button of event.buttons || []) {
          const key = 'input:' + String(button).toLowerCase();
          used.add(key);
          if (event.action === 'press') {
            if (held.has(key)) add(key, held.get(key).t, event.t);
            held.set(key, event);
          } else if (event.action === 'release' && held.has(key)) {
            add(key, held.get(key).t, event.t);
            held.delete(key);
          }
        }
      } else if (known.has(event.type)) {
        // Very short command acknowledgements get a brief visual key flash.
        add(event.type, event.t, Math.max(event.t + 0.12, Number(event.tEnd) || event.t));
      } else if (event.type === 'state' && ['restarting', 'loading'].includes(event.state)) {
        add(event.state === 'restarting' ? 'restart' : 'load', event.t, event.tEnd);
      }
    }
    for (const [key, event] of held) add(key, event.t, Number(event.tEnd) > event.t ? event.tEnd : duration);
    framePoints.sort((a, b) => a.t - b.t);
    const maxFrame = framePoints.reduce((max, point) => Math.max(max, point.frame), 0);
    statePoints.sort((a,b) => a.t-b.t || a.priority-b.priority);
    let gameTime = 0;
    statePoints.forEach((point,index) => {
      const previous = statePoints[index-1];
      if (previous?.state === 'running') gameTime += point.t - previous.t;
      point.gameTime = gameTime;
    });
    return {intervals, operations, used, duration, framePoints, maxFrame, statePoints, replay:replayRuns(data), execution:executionFor(data), requirements:requirementEvidence(data), platform: data.platform, feature: data.feature};
  }
  function operationAt(timeline,time) {
    if (!Number.isFinite(time)) return null;
    let latest=null;
    for(const operation of timeline?.operations||[]) {
      if(operation.start>time)break;
      latest=operation;
    }
    if(!latest)return null;
    if(latest.end===null)return time<latest.start+1.2?{...latest,phase:'recorded'}:null;
    if(time<latest.end)return {...latest,phase:'active'};
    return time<latest.end+1.2?{...latest,phase:latest.ok?'complete':'failed'}:null;
  }
  function deviceAt(timeline, time) {
    const deviceTime = Math.max(0, Number.isFinite(time) ? time : 0);
    const points = timeline?.statePoints || [];
    let low=0, high=points.length;
    while(low<high) {const mid=(low+high)>>>1; if(points[mid].t<=deviceTime) low=mid+1; else high=mid;}
    const point=points[low-1];
    return {state:point?.state || null, deviceTime,
      gameTime:point ? point.gameTime + (point.state==='running' ? deviceTime-point.t : 0) : null};
  }
  function frameAt(timeline, time) {
    const points = timeline?.framePoints || [];
    let low = 0, high = points.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (points[mid].t <= time) low = mid + 1;
      else high = mid;
    }
    // Only recorded observations: wall time and video FPS do not determine guest frames.
    return {frame: low ? points[low - 1].frame : null, max: points.length ? timeline.maxFrame : null};
  }
  function activeAt(timeline, time) {
    const active = new Set();
    for (const interval of timeline?.intervals || []) {
      if (time >= interval.start && time < interval.end) active.add(interval.key);
    }
    return active;
  }
  function buttonsFor(capabilities = {}, timeline = null) {
    const buttons = controls.filter(control => ['verified', 'footage', 'supported'].includes(capabilities[control.feature]?.status) || timeline?.used.has(control.key));
    const inputs = [...(timeline?.used || [])].filter(key => key.startsWith('input:')).sort();
    return [...buttons, ...inputs.map(key => ({key, label: key.slice(6).toUpperCase()}))];
  }
  const api = {compile, activeAt, buttonsFor, frameAt, deviceAt, operationAt, replayRunAt, executionFor, requirementOrder, requirementEvidence, proofCoverage, presentationRate};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HELWORKS_REPLAY = api;
})(globalThis);
