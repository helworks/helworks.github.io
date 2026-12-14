import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
import { spawnSync } from 'node:child_process';

const num = x => typeof x === 'number' && Number.isFinite(x);
const str = x => typeof x === 'string' && x.length > 0;
const hash = x => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const states = ['running', 'frozen', 'loading', 'restarting'];
const types = ['state', 'pause', 'resume', 'step', 'input', 'save', 'load', 'restart', 'seek', 'check', 'note'];
const commands = ['pause', 'resume', 'step', 'input', 'save', 'load', 'restart', 'seek'];
// The platform defines coverage independently of what a particular game build maps.
const dsButtons = ['a', 'b', 'x', 'y', 'l', 'r', 'start', 'select', 'up', 'down', 'left', 'right'];
const array = x => Array.isArray(x) ? x : [];
const json = bytes => JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
const seconds = n => Math.round(n * 1e9) / 1e9;

function windowOf(run, manifest) {
  const { startS, endS } = manifest.clipWindow || {};
  if (!num(startS) || !num(endS) || startS < 0 || endS <= startS || endS > run.durationS) throw new Error('invalid clip window');
  for (const e of array(run.events)) {
    if (e.type === 'state' || e.tEnd === undefined) continue;
    if ([startS, endS].some(boundary => e.t < boundary && e.tEnd > boundary)) throw new Error(`clip boundary crosses pending event ${e.id}`);
  }
  return { startS, endS };
}

/** Pure projection. No writes, no replacement of the full recording, no inferred commands. */
export function projectRunTimeline(run, manifest) {
  const { startS, endS } = windowOf(run, manifest);
  const events = [];
  for (const original of run.events) {
    const isState = original.type === 'state';
    // Points use [start,end); an operation ending exactly at end is retained in full.
    if (isState ? original.tEnd <= startS || original.t >= endS : original.t < startS || original.t >= endS) continue;
    const { id, evidence, ...fields } = structuredClone(original);
    const e = { ...fields, sourceEventId: id, t: seconds(Math.max(original.t, startS) - startS) };
    if (original.tEnd !== undefined) e.tEnd = seconds(Math.min(original.tEnd, endS) - startS);
    if (isState && original.t < startS) delete e.frame;
    if (isState && original.tEnd > endS) delete e.frameAfter;
    events.push(e);
  }
  const first = events.find(e => e.type === 'state' && e.t === 0);
  const start = startS === 0 ? structuredClone(run.start) : { frame: first?.frame ?? null, state: first?.state ?? null };
  return {
    format: 'helworks-proof-timeline/1', platform: run.platform, feature: run.feature,
    video: { file: manifest.video, ...(manifest.videoFallback ? { fallback: manifest.videoFallback } : {}), durationS: seconds(endS - startS), fps: run.fps },
    recordedUtc: run.recordedUtc, subject: structuredClone(run.subject), start,
    completeness: 'full', completenessNote: null, source: 'recording', runId: run.runId,
    singleRun: true, timeBase: 'clip', clipWindow: structuredClone(manifest.clipWindow),
    runTimeline: structuredClone(manifest.runTimeline), receipt: structuredClone(manifest.receipt),
    master: structuredClone(manifest.master), logs: structuredClone(manifest.logs), events,
  };
}

function sha256File(file) {
  const digest = createHash('sha256');
  const fd = fs.openSync(file, 'r');
  const buffer = Buffer.allocUnsafe(1024 * 1024);
  try { let n; while ((n = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) digest.update(buffer.subarray(0, n)); }
  finally { fs.closeSync(fd); }
  return digest.digest('hex');
}

/** Override only to use an equally trusted media inspector; never take duration from manifest. */
export function probeMedia(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'format=format_name,start_time,duration:stream=start_time,duration,avg_frame_rate', '-of', 'json', file], { encoding: 'utf8', windowsHide: true });
  if (r.error || r.status !== 0) throw new Error(`ffprobe: ${r.error?.message || r.stderr || r.status}`);
  return mediaInfoFromProbe(JSON.parse(r.stdout));
}

export function mediaInfoFromProbe(data) {
  const stream = data.streams?.[0];
  const [n, d] = String(stream?.avg_frame_rate).split('/').map(Number);
  let durationS = Number(stream?.duration);
  if (!Number.isFinite(durationS)) {
    durationS = Number(data.format?.duration);
    // Matroska Duration is the end timestamp when capture retains absolute input PTS.
    if (String(data.format?.format_name).split(',').includes('matroska')) durationS -= Number(stream?.start_time ?? data.format?.start_time ?? 0);
  }
  return { durationS, fps: n / d };
}

/** Checks local bytes and declared criteria; fullApproval additionally requires an external policy. */
export function validateRunBundle({ manifest, timeline, receipt, baseDir, policy, mediaProbe = probeMedia }) {
  const errors = [];
  const need = (ok, message) => { if (!ok) errors.push(message); };
  const result = () => ({ errors, singleRun: errors.length === 0, policyValidated: errors.length === 0 && !!policy, fullApproval: errors.length === 0 && !!policy });
  if (!object(manifest) || !object(timeline)) { need(false, 'manifest/timeline object required'); return result(); }
  function artifact(ref, label, parse = false) {
    if (!object(ref) || !str(ref.path) || !hash(ref.sha256)) { need(false, `${label} path/sha256`); return null; }
    // Relative local paths permit preserved evidence outside the website checkout; no network URLs.
    if (path.isAbsolute(ref.path) || /^[a-z]+:/i.test(ref.path)) { need(false, `${label} path must be relative`); return null; }
    const file = path.resolve(baseDir, ref.path);
    try {
      if (sha256File(file) !== ref.sha256) { need(false, `${label} sha256 mismatch`); return null; }
      return parse ? json(fs.readFileSync(file)) : file;
    } catch (e) { need(false, `${label}: ${e.message}`); return null; }
  }
  try {
    need(manifest.singleRun === true, 'manifest singleRun must be true');
    need(manifest.timelineSource === 'recording', 'manifest timelineSource');
    const run = artifact(manifest.runTimeline, 'runTimeline', true);
    const storedReceipt = artifact(manifest.receipt, 'receipt', true);
    if (!run || !storedReceipt) return result();
    if (receipt !== undefined) need(same(receipt, storedReceipt), 'receipt differs from hashed receipt');
    receipt = storedReceipt;
    need(!receipt.aborted, 'receipt records aborted qualification');
    if (Object.hasOwn(receipt, 'singleRun')) need(receipt.singleRun === true, 'receipt singleRun is not true');
    if (Object.hasOwn(receipt, 'captureVerified')) need(receipt.captureVerified === true, 'receipt capture was not verified');
    need(run.format === 'helworks-proof-run/1', 'run format');
    need(receipt.format === 'helworks-proof-receipt/1', 'receipt format');
    need(str(run.runId), 'runId required');
    for (const [label, doc] of [['manifest', manifest], ['timeline', timeline], ['receipt', receipt]]) need(doc.runId === run.runId, `${label} runId mismatch`);
    for (const key of ['platform', 'feature', 'subject', 'recordedUtc']) {
      if (Object.hasOwn(manifest, key)) need(same(manifest[key], run[key]), `manifest ${key} mismatch`);
    }
    for (const key of ['platform', 'feature', 'subject', 'criteria', 'master', 'logs']) need(same(receipt[key], run[key]), `receipt ${key} mismatch`);
    need(same(receipt.runTimeline, manifest.runTimeline), 'receipt runTimeline mismatch');
    for (const key of ['master', 'logs']) need(same(manifest[key], run[key]), `manifest ${key} mismatch`);
    need(str(run.platform) && str(run.feature), 'run platform/feature');
    need(run.timeBase === 'run', 'run timeBase');
    need(num(run.durationS) && run.durationS > 0 && num(run.fps) && run.fps > 0, 'run duration/fps');
    need(str(run.recordedUtc) && Number.isFinite(Date.parse(run.recordedUtc)), 'run recordedUtc');
    need(object(run.subject) && hash(run.subject.emulatorSha256) && hash(run.subject.contentSha256) && str(run.subject.renderer), 'subject emulator/content hashes and renderer');
    need(object(run.start) && (run.start.frame === null || Number.isSafeInteger(run.start.frame)) && (run.start.state === null || states.includes(run.start.state)), 'run start');
    need(same(run.durationS, run.master?.durationS) && same(run.fps, run.master?.fps), 'master duration/fps mismatch');
    const window = windowOf(run, manifest);
    const duration = window.endS - window.startS;
    const media = [[run.master, 'master']];
    need(Array.isArray(manifest.clips) && manifest.clips.length > 0, 'clips required');
    const clipPaths = array(manifest.clips).map(c => c.path);
    need(new Set(clipPaths).size === clipPaths.length, 'duplicate clips');
    need(str(manifest.video) && clipPaths.includes(manifest.video), 'video absent from hashed clips');
    if (manifest.videoFallback) need(clipPaths.includes(manifest.videoFallback), 'fallback absent from hashed clips');
    for (const c of array(manifest.clips)) {
      need(num(c.durationS) && Math.abs(c.durationS - duration) <= 1 / run.fps + 1e-9, `clip ${c.path} duration mismatch`);
      need(num(c.fps) && c.fps > 0, `clip ${c.path} fps`);
      media.push([c, `clip ${c.path}`]);
    }
    for (const [ref, label] of media) {
      const file = artifact(ref, label);
      if (!file) continue;
      try {
        const measured = mediaProbe(file);
        need(num(measured.durationS) && Math.abs(measured.durationS - ref.durationS) <= 1 / run.fps + 1e-9, `${label} measured duration mismatch`);
        need(num(measured.fps) && Math.abs(measured.fps - ref.fps) < 0.001, `${label} measured fps mismatch`);
      } catch (e) { need(false, `${label} media inspection: ${e.message}`); }
    }
    const eventById = new Map(); let previousT = -Infinity; let stateEnd = -Infinity;
    need(Array.isArray(run.events) && run.events.length > 0, 'run events required');
    for (const e of array(run.events)) {
      if (!object(e)) { need(false, 'invalid event'); continue; }
      need(str(e.id) && !eventById.has(e.id), `event id duplicate/missing ${e.id}`);
      eventById.set(e.id, e);
      need(types.includes(e.type), `event ${e.id} type`);
      need(num(e.t) && e.t >= 0 && e.t <= run.durationS && e.t >= previousT, `event ${e.id} time/order`); previousT = e.t;
      if (e.tEnd !== undefined) need(num(e.tEnd) && e.tEnd >= e.t && e.tEnd <= run.durationS, `event ${e.id} tEnd`);
      if (commands.includes(e.type)) need(num(e.tEnd), `command ${e.id} needs acknowledgement tEnd`);
      if (e.waitedS !== undefined) need(num(e.waitedS) && e.waitedS >= 0 && num(e.tEnd) && Math.abs(e.waitedS - (e.tEnd - e.t)) < 1e-6, `event ${e.id} waitedS`);
      if (e.frame !== undefined) need(e.frame === null || Number.isSafeInteger(e.frame), `event ${e.id} frame`);
      if (e.frameAfter !== undefined) need(Number.isSafeInteger(e.frameAfter), `event ${e.id} frameAfter`);
      if (e.type === 'state') {
        need(states.includes(e.state) && num(e.tEnd) && e.tEnd > e.t && e.t >= stateEnd, `state ${e.id} invalid/overlapping`); stateEnd = e.tEnd;
      }
      if (e.type === 'check') need(str(e.checkId) && typeof e.ok === 'boolean', `check ${e.id} checkId/ok`);
      if (['check', 'note'].includes(e.type)) for (const k of ['what', 'whatEn', 'whatEs']) need(str(e[k]), `event ${e.id} ${k}`);
      if (['input', 'step'].includes(e.type)) need(Array.isArray(e.buttons) && e.buttons.every(b => str(b) && b === b.toLowerCase()), `event ${e.id} buttons`);
      if (e.type === 'input') need(['press', 'release', 'hold'].includes(e.action) && e.buttons?.length > 0, `event ${e.id} input`);
      if (e.type === 'step') need(e.frames === null || (Number.isSafeInteger(e.frames) && e.frames > 0), `event ${e.id} frames`);
      if (e.ok === false) need(false, `failed check/event ${e.id}`);
    }
    const logged = new Map();
    need(Array.isArray(run.logs) && run.logs.length > 0, 'logs required');
    for (const [i, ref] of array(run.logs).entries()) {
      const file = artifact(ref, `log ${i}`); if (!file) continue;
      const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(x => x.trim());
      for (const line of lines) {
        const entry = JSON.parse(line);
        need(entry.runId === run.runId, `log ${i} runId mismatch`);
        need(object(entry.event) && str(entry.event.id), `log ${i} event required`);
        if (!entry.event) continue;
        need(!logged.has(entry.event.id), `log duplicate event ${entry.event.id}`);
        logged.set(entry.event.id, entry.event);
        need(same(entry.event, eventById.get(entry.event.id)), `log event ${entry.event.id} differs from run`);
      }
    }
    for (const [id, event] of eventById) need(same(event, logged.get(id)), `event ${id} missing/different in log`);
    const checks = new Map();
    need(Array.isArray(receipt.checks), 'receipt checks required');
    for (const c of array(receipt.checks)) {
      need(str(c.id) && !checks.has(c.id), `duplicate/missing check ${c.id}`); checks.set(c.id, c);
      need(c.runId === run.runId, `check ${c.id} runId mismatch`);
      const event = eventById.get(c.eventId);
      need(event?.type === 'check' && event.checkId === c.id && event.ok === c.ok, `check ${c.id} event mismatch`);
      need(same(c.evidence, event?.evidence), `check ${c.id} evidence differs from logged evidence`);
      need(c.ok === true, `check ${c.id} failed/false`);
    }
    for (const e of array(run.events).filter(e => e.type === 'check')) need(checks.get(e.checkId)?.eventId === e.id, `check event ${e.id} missing from receipt`);
    const criteria = run.criteria || {};
    need(str(criteria.id) && Array.isArray(criteria.requiredChecks) && criteria.requiredChecks.length > 0, 'declared criteria required');
    need(new Set(array(criteria.requiredChecks)).size === array(criteria.requiredChecks).length, 'duplicate required criterion');
    for (const id of array(criteria.requiredChecks)) need(str(id) && checks.get(id)?.ok === true, `required criterion ${id} missing/failed`);
    need(Array.isArray(criteria.identity) && criteria.identity.length > 0, 'identity declarations required');
    const phases = new Set();
    for (const identity of array(criteria.identity)) {
      need(str(identity.phase) && !phases.has(identity.phase), 'identity phase duplicate/missing'); phases.add(identity.phase);
      for (const kind of ['code', 'pc', 'counter']) {
        const id = identity[kind]; const c = checks.get(id); const ev = c?.evidence;
        need(array(criteria.requiredChecks).includes(id), `identity ${kind} must be a required criterion`);
        need(c?.ok === true && ev?.kind === kind, `identity ${kind} evidence missing/failed`);
        if (ev?.kind !== kind) continue;
        if (kind === 'code') need(hash(ev.expectedSha256) && ev.expectedSha256 === ev.actualSha256 && Number.isSafeInteger(ev.bytesCompared) && ev.bytesCompared > 0, `identity code mismatch`);
        if (kind === 'pc') need([ev.value, ev.codeStart, ev.codeEnd].every(Number.isSafeInteger) && ev.codeStart >= 0 && ev.codeStart <= ev.value && ev.value < ev.codeEnd, 'identity pc outside game code');
        if (kind === 'counter') {
          const before = eventById.get(ev.beforeEventId); const after = eventById.get(ev.afterEventId);
          need(Number.isSafeInteger(ev.before) && Number.isSafeInteger(ev.after) && ev.before >= 0 && ev.after > ev.before && before && after && before.t < after.t && after.t <= eventById.get(c.eventId)?.t, 'identity counter must advance between ordered run observations');
        }
      }
    }
    if (run.feature === 'restartReplay') {
      need(Array.isArray(criteria.digitalButtons) && criteria.digitalButtons.length > 0, 'Replay digital-button declaration required');
      if (run.platform === 'ds') {
        for (const button of dsButtons) need(array(criteria.digitalButtons).includes(button), `DS Replay missing digital-button ${button}`);
      }
      for (const button of array(criteria.digitalButtons)) need([...checks.values()].some(c => array(criteria.requiredChecks).includes(c.id) && c.ok === true && c.evidence?.kind === 'digital-button' && c.evidence.button === button && c.evidence.observedInGame === true), `digital-button ${button} missing game observation`);
    }
    if (policy) {
      need(policy.platform === run.platform && policy.feature === run.feature, 'policy platform/feature mismatch');
      for (const key of ['id', 'requiredChecks', 'identity', 'digitalButtons']) need(same(policy[key], criteria[key]), `policy ${key} mismatch`);
    }
    need(same(timeline, projectRunTimeline(run, manifest)), 'timeline projection mismatch');
  } catch (e) { need(false, `invalid bundle: ${e.message}`); }
  return result();
}
