import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { projectRunTimeline, validateRunBundle, mediaInfoFromProbe } from './proof-run.mjs';
import { validate as validateTimeline, validateProofArtifacts } from './make-proof-timelines.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const clone = x => structuredClone(x);
const text = { what: 'observação', whatEn: 'observation', whatEs: 'observación' };
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(process.platform === 'win32' ? 'C:/temp/' : '/tmp/', 'proof-run-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (name, obj) => {
    const bytes = typeof obj === 'string' ? obj : JSON.stringify(obj);
    fs.writeFileSync(path.join(dir, name), bytes);
    return { path: name, sha256: sha(bytes) };
  };
  const criteria = { id: 'pause-test/1', requiredChecks: ['pause', 'code', 'pc', 'counter'], identity: [{ phase: 'scene', code: 'code', pc: 'pc', counter: 'counter' }] };
  const master = { ...write('master.mp4', 'fixture master bytes'), durationS: 20, fps: 30 };
  const events = [
    { id: 'before', t: 0, type: 'note', ...text },
    { id: 'running', t: 0, tEnd: 8, type: 'state', state: 'running', frame: 0, frameAfter: 480 },
    { id: 'pause-command', t: 4, tEnd: 5, type: 'pause', frame: 240 },
    { id: 'pause-check', t: 5, type: 'check', checkId: 'pause', ok: true, ...text },
    { id: 'after', t: 6, type: 'note', ...text },
    { id: 'frozen', t: 8, tEnd: 20, type: 'state', state: 'frozen', frame: 480 },
    ...['code', 'pc', 'counter'].map((id, i) => ({ id: `${id}-check`, checkId: id, t: 12 + i, type: 'check', ok: true, ...text })),
  ];
  const evidence = {
    code: { kind: 'code', expectedSha256: sha('code'), actualSha256: sha('code'), bytesCompared: 32 },
    pc: { kind: 'pc', value: 104, codeStart: 100, codeEnd: 200 },
    counter: { kind: 'counter', before: 1, after: 2, beforeEventId: 'before', afterEventId: 'after' },
  };
  for (const e of events) if (e.type === 'check' && evidence[e.checkId]) e.evidence = clone(evidence[e.checkId]);
  const run = { format: 'helworks-proof-run/1', runId: 'test-run-1', platform: 'ps1', feature: 'pause', timeBase: 'run', durationS: 20, fps: 30, recordedUtc: '2026-12-09T12:00:00Z', subject: { emulatorSha256: sha('emulator'), contentSha256: sha('disc'), renderer: 'software' }, start: { frame: 0, state: 'running' }, master, logs: [], criteria, events };
  const receipt = { format: 'helworks-proof-receipt/1', runId: run.runId, platform: run.platform, feature: run.feature, subject: run.subject, master, logs: [], criteria, runTimeline: null, checks: events.filter(e => e.type === 'check').map(e => ({ id: e.checkId, eventId: e.id, runId: run.runId, ok: e.ok, ...(evidence[e.checkId] ? { evidence: evidence[e.checkId] } : {}) })) };
  const manifest = { runId: run.runId, singleRun: true, timelineSource: 'recording', video: 'clip.mp4', videoFallback: 'clip-h264.mp4', clipWindow: { startS: 2, endS: 10 }, master, logs: [], runTimeline: null, receipt: null, clips: ['clip.mp4', 'clip-h264.mp4'].map(name => ({ ...write(name, name), durationS: 8, fps: 30 })) };
  const policy = { platform: run.platform, feature: run.feature, ...clone(criteria) };
  const sync = () => {
    run.logs = [write('events.jsonl', run.events.map(event => JSON.stringify({ runId: run.runId, event, raw: { response: 'recorded' } })).join('\n') + '\n')];
    receipt.logs = manifest.logs = clone(run.logs);
    manifest.runTimeline = write('run-timeline.json', run);
    receipt.runTimeline = clone(manifest.runTimeline);
    manifest.receipt = write('receipt.json', receipt);
  };
  sync();
  return { dir, run, receipt, manifest, policy, sync, write,
    validate(timeline = projectRunTimeline(run, manifest), extra = {}) { return validateRunBundle({ manifest, receipt, timeline, baseDir: dir, policy, mediaProbe: file => ({ durationS: path.basename(file) === 'master.mp4' ? 20 : 8, fps: 30 }), ...extra }); } };
}

test('projects a continuous window without inventing boundary frames or checks', t => {
  const f = fixture(t); const original = clone(f.run);
  const tl = projectRunTimeline(f.run, f.manifest);
  assert.equal(tl.timeBase, 'clip'); assert.equal(tl.video.durationS, 8);
  assert.deepEqual(tl.start, { state: 'running', frame: null });
  assert.deepEqual(tl.events.map(e => [e.sourceEventId, e.t, e.tEnd]), [['running', 0, 6], ['pause-command', 2, 3], ['pause-check', 3, undefined], ['after', 4, undefined], ['frozen', 6, 8]]);
  assert.equal(tl.events[0].frame, undefined);
  assert.equal(tl.events.at(-1).frameAfter, undefined);
  assert.deepEqual(f.run, original);
  const full = projectRunTimeline(f.run, { ...f.manifest, clipWindow: { startS: 0, endS: 20 } });
  assert.equal(full.events.some(e => Object.hasOwn(e, 'evidence')), false);
  assert.deepEqual(validateTimeline(full, 'pause', 'ps1'), []);
  assert.equal(f.validate(tl).fullApproval, true);
});
test('technical validity alone never certifies the feature policy', t => {
  const f = fixture(t); const r = f.validate(undefined, { policy: undefined });
  assert.deepEqual(r.errors, []); assert.equal(r.policyValidated, false); assert.equal(r.fullApproval, false);
});
test('presentation check requirements are valid only for their feature',t=>{
  const f=fixture(t),tl=projectRunTimeline(f.run,f.manifest);
  const check=tl.events.find(e=>e.type==='check');
  check.requirement='freeze';
  assert.deepEqual(validateTimeline(tl,'pause','ps1'),[]);
  check.requirement='allKeys';
  assert.match(validateTimeline(tl,'pause','ps1').join(';'),/requirement/);
});
test('rejects conflicting identity metadata advertised by the manifest', t => {
  for (const [key, value] of Object.entries({ platform: 'wii', feature: 'saveLoad', subject: { renderer: 'different' }, recordedUtc: '2020-01-01T00:00:00Z' })) {
    const f = fixture(t);
    f.manifest[key] = value;
    assert.equal(f.validate().fullApproval, false, key);
    assert.match(f.validate().errors.join(';'), new RegExp(`manifest ${key} mismatch`));
  }
});
test('player schema accepts projections and preserves legacy data without promoting singleRun', t => {
  const f = fixture(t); const tl = projectRunTimeline(f.run, f.manifest);
  assert.deepEqual(validateTimeline(tl, 'pause', 'ps1'), []);
  const old = { format: 'helworks-proof-timeline/1', platform: 'ps1', feature: 'pause', video: { file: 'clip.mp4', durationS: 3, fps: 30 }, recordedUtc: null, subject: {}, start: { frame: null, state: null }, completeness: 'segments', completenessNote: 'Only state was recorded', source: 'manifest.json', events: [{ type: 'state', t: 0, tEnd: 3, state: 'running' }] };
  const before = clone(old);
  assert.deepEqual(validateTimeline(old, 'pause', 'ps1'), []);
  assert.deepEqual(old, before); assert.equal(old.singleRun, undefined);
});
test('checks measured video duration rather than trusting a matching declaration', t => {
  const f = fixture(t);
  assert.match(f.validate(undefined, { mediaProbe: () => ({ durationS: 999, fps: 30 }) }).errors.join(';'), /measured duration/);
});
test('allows append order to differ while requiring all original events exactly once', t => {
  const f = fixture(t);
  f.run.logs = [f.write('events.jsonl', [...f.run.events].reverse().map(event => JSON.stringify({ runId: f.run.runId, event })).join('\n'))];
  f.receipt.logs = f.manifest.logs = clone(f.run.logs);
  f.manifest.runTimeline = f.write('run-timeline.json', f.run);
  f.receipt.runTimeline = clone(f.manifest.runTimeline);
  f.manifest.receipt = f.write('receipt.json', f.receipt);
  assert.deepEqual(f.validate().errors, []);
});
test('CLI validation dispatch enforces evidence bindings instead of only player syntax', t => {
  const f = fixture(t); const timeline = projectRunTimeline(f.run, f.manifest);
  const args = { manifest: f.manifest, timeline, column: 'pause', platform: 'ps1', baseDir: f.dir, policy: f.policy, mediaProbe: file => ({ durationS: path.basename(file) === 'master.mp4' ? 20 : 8, fps: 30 }) };
  assert.equal(validateProofArtifacts(args).fullApproval, true);
  f.manifest.runId = 'different';
  assert.match(validateProofArtifacts(args).errors.join(';'), /runId/);
  const legacy = clone(timeline);
  for (const key of ['runId', 'singleRun', 'timeBase', 'clipWindow', 'runTimeline', 'receipt', 'master', 'logs']) delete legacy[key];
  for (const e of legacy.events) { delete e.sourceEventId; delete e.checkId; }
  const result = validateProofArtifacts({ ...args, manifest: { timelineSource: 'recording' }, timeline: legacy });
  assert.deepEqual(result, { errors: [], singleRun: false, policyValidated: false, fullApproval: false });
});
test('handles exact command boundaries and derives a known initial frame only from its original boundary', t => {
  const f = fixture(t);
  const atAck = projectRunTimeline(f.run, { ...f.manifest, clipWindow: { startS: 4, endS: 5 } });
  assert.equal(atAck.events.find(e => e.type === 'pause').tEnd, 1);
  assert.equal(atAck.events.some(e => e.type === 'check'), false);
  assert.deepEqual(projectRunTimeline(f.run, { ...f.manifest, clipWindow: { startS: 8, endS: 10 } }).start, { frame: 480, state: 'frozen' });
  assert.deepEqual(projectRunTimeline(f.run, { ...f.manifest, clipWindow: { startS: 9, endS: 10 } }).start, { frame: null, state: 'frozen' });
});
test('rejects malformed declarations and duplicate checks or events without throwing', t => {
  for (const mutate of [
    f => f.run.events.push(clone(f.run.events.at(-1))),
    f => f.receipt.checks.push(clone(f.receipt.checks.at(-1))),
    f => delete f.run.events[2].tEnd,
    f => f.run.events[1].tEnd = 9,
    f => f.receipt.checks.at(-1).runId = 'other',
    f => f.run.criteria.identity = [],
    f => f.run.criteria.requiredChecks = [],
  ]) {
    const f = fixture(t); mutate(f); f.sync();
    assert.equal(f.validate().fullApproval, false);
    assert.ok(f.validate().errors.length > 0);
  }
});
function replayFixture(t, platform, buttons) {
  const f = fixture(t);
  f.run.platform = f.receipt.platform = f.policy.platform = platform;
  f.run.feature = f.receipt.feature = f.policy.feature = 'restartReplay';
  f.run.criteria.digitalButtons = buttons;
  for (const [i, button] of buttons.entries()) {
    const event = { id: `button-${button}`, t: 16 + i / 4, type: 'check', checkId: `button.${button}`, ok: true, ...text };
    event.evidence = { kind: 'digital-button', button, observedInGame: true };
    f.run.events.push(event); f.run.criteria.requiredChecks.push(event.checkId);
    f.receipt.checks.push({ id: event.checkId, eventId: event.id, runId: f.run.runId, ok: true, evidence: { kind: 'digital-button', button, observedInGame: true } });
  }
  f.receipt.criteria = clone(f.run.criteria); Object.assign(f.policy, clone(f.run.criteria));
  f.sync();
  return f;
}
test('accepts every Replay button only with a required passing game observation and rejects omitted coverage', t => {
  const f = replayFixture(t, 'ps1', ['a', 'b']);
  assert.equal(f.validate().fullApproval, true);
  f.receipt.checks.at(-1).evidence.observedInGame = false;
  f.sync(); assert.match(f.validate().errors.join(';'), /digital-button b/);
});
test('DS Replay requires all twelve buttons even when the receipt, policy and journal agree on a subset', t => {
  const ten = ['a', 'b', 'l', 'r', 'start', 'select', 'up', 'down', 'left', 'right'];
  for (const missing of [['x', 'y'], ['x'], ['y']]) {
    const buttons = [...ten, 'x', 'y'].filter(button => !missing.includes(button));
    const result = replayFixture(t, 'ds', buttons).validate();
    assert.equal(result.fullApproval, false);
    for (const button of missing) assert.ok(result.errors.includes(`DS Replay missing digital-button ${button}`));
  }
  assert.equal(replayFixture(t, 'ds', [...ten, 'y', 'x']).validate().fullApproval, true);
});
test('rejects missing/unreadable artifacts and a mixed-run JSONL record', t => {
  const f = fixture(t);
  fs.unlinkSync(path.join(f.dir, 'clip-h264.mp4'));
  assert.ok(f.validate().errors.some(e => e.includes('clip-h264')));
  const g = fixture(t);
  g.run.logs = [g.write('events.jsonl', g.run.events.map((event, i) => JSON.stringify({ runId: i === 0 ? 'other' : g.run.runId, event })).join('\n'))];
  g.receipt.logs = g.manifest.logs = clone(g.run.logs);
  g.manifest.runTimeline = g.write('run-timeline.json', g.run);
  g.receipt.runTimeline = clone(g.manifest.runTimeline); g.manifest.receipt = g.write('receipt.json', g.receipt);
  assert.match(g.validate().errors.join(';'), /log 0 runId/);
});
test('invalid player event containers report validation errors instead of aborting the audit', t => {
  const f = fixture(t);
  const timeline = projectRunTimeline(f.run, f.manifest); timeline.events = {};
  const result = validateProofArtifacts({ manifest: f.manifest, timeline, column: 'pause', platform: 'ps1', baseDir: f.dir, mediaProbe: file => ({ durationS: path.basename(file) === 'master.mp4' ? 20 : 8, fps: 30 }) });
  assert.equal(result.fullApproval, false); assert.ok(result.errors.includes('events'));
});
test('receipt identity evidence cannot be added or changed after its logged check', t => {
  const f = fixture(t);
  f.receipt.checks.at(-1).evidence.after = 3;
  f.sync();
  assert.match(f.validate().errors.join(';'), /evidence.*log|logged.*evidence/);
});
test('media inspector measures timestamp span for epoch-timestamp Matroska and duration for MP4', () => {
  assert.deepEqual(mediaInfoFromProbe({ streams: [{ avg_frame_rate: '60/1', start_time: '1000.000000' }], format: { format_name: 'matroska,webm', start_time: '1000.000000', duration: '1001.000000' } }), { durationS: 1, fps: 60 });
  assert.deepEqual(mediaInfoFromProbe({ streams: [{ avg_frame_rate: '30/1', start_time: '1000', duration: '1.5' }], format: { format_name: 'mov,mp4', duration: '1001.5' } }), { durationS: 1.5, fps: 30 });
});
test('explicit aborted qualification or failed capture cannot qualify after passing checks', t => {
  for (const failure of [{ aborted: { kind: 'cleanup failed' } }, { singleRun: false }, { captureVerified: false }]) {
    const f = fixture(t); Object.assign(f.receipt, failure); f.sync();
    assert.equal(f.validate().fullApproval, false);
    assert.match(f.validate().errors.join(';'), /aborted|singleRun|capture/);
  }
});
for (const [name, mutate, pattern] of [
  ['mixed run', f => f.receipt.runId = 'other', /runId/],
  ['missing criterion', f => f.receipt.checks.pop(), /check|criterion/],
  ['hidden failure outside clip', f => { f.run.events.at(-1).ok = false; f.receipt.checks.at(-1).ok = false; }, /fail|false/],
  ['stopped game counter', f => f.receipt.checks.at(-1).evidence.after = 1, /counter/],
  ['PC outside game code', f => f.receipt.checks.find(c => c.id === 'pc').evidence.value = 999, /pc/],
  ['absent code evidence', f => delete f.receipt.checks.find(c => c.id === 'code').evidence, /code/],
  ['different code bytes', f => f.receipt.checks.find(c => c.id === 'code').evidence.actualSha256 = sha('bad'), /code/],
  ['missing policy criterion', f => { f.run.criteria.requiredChecks.pop(); f.receipt.criteria = clone(f.run.criteria); }, /policy/],
  ['swapped renderer', f => f.receipt.subject = { ...f.receipt.subject, renderer: 'other' }, /subject/],
]) test(`rejects ${name}`, t => {
  const f = fixture(t); mutate(f); f.sync();
  const r = f.validate(); assert.equal(r.fullApproval, false); assert.match(r.errors.join(';'), pattern);
});
test('rejects altered bytes of every referenced artifact', t => {
  const f = fixture(t);
  for (const ref of [f.manifest.master, ...f.manifest.logs, f.manifest.runTimeline, f.manifest.receipt, ...f.manifest.clips]) {
    const file = path.join(f.dir, ref.path); const before = fs.readFileSync(file);
    fs.appendFileSync(file, 'tamper');
    assert.match(f.validate().errors.join(';'), /sha256/, ref.path);
    fs.writeFileSync(file, before);
  }
});
test('rejects manufactured, removed, or modified published events', t => {
  const f = fixture(t);
  for (const edit of [tl => tl.events.push({ type: 'pause', t: 7 }), tl => tl.events.pop(), tl => tl.events[2].ok = false]) {
    const tl = projectRunTimeline(f.run, f.manifest); edit(tl);
    assert.match(f.validate(tl).errors.join(';'), /projection/);
  }
});
test('rejects windows crossing pending commands, invalid bounds, and wrong clip duration', t => {
  const f = fixture(t);
  for (const clipWindow of [{ startS: 4.5, endS: 10 }, { startS: 2, endS: 4.5 }, { startS: 9, endS: 2 }, { startS: -1, endS: 10 }, { startS: 2, endS: 21 }]) {
    const manifest = { ...f.manifest, clipWindow };
    assert.throws(() => projectRunTimeline(f.run, manifest), /window|boundary/);
  }
  f.manifest.clips[0].durationS = 7;
  assert.match(f.validate().errors.join(';'), /duration/);
});
test('rejects canonical events that are absent from the hashed log', t => {
  const f = fixture(t); f.run.events[2].frame = 999;
  f.manifest.runTimeline = f.write('run-timeline.json', f.run);
  f.receipt.runTimeline = clone(f.manifest.runTimeline);
  f.manifest.receipt = f.write('receipt.json', f.receipt);
  assert.match(f.validate().errors.join(';'), /log/);
});
test('Replay cannot qualify without every declared digital button observed in game', t => {
  const f = fixture(t);
  f.run.feature = f.receipt.feature = f.policy.feature = 'restartReplay';
  f.run.criteria.digitalButtons = ['a', 'b']; f.receipt.criteria = clone(f.run.criteria); f.policy.digitalButtons = ['a', 'b'];
  f.sync(); assert.match(f.validate().errors.join(';'), /digital.button/);
});
