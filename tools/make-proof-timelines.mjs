// Proof timeline maker. No dependencies; run with: node tools/make-proof-timelines.mjs [--check]
//
// Reads every data/proof/<column>/<platform>/manifest.json and writes timeline.json beside it in the
// format described in tools/proof-timeline.md (helworks-proof-timeline/1). Every file it writes is
// validated against that format; any violation exits non-zero. With --check nothing is written: the
// existing timeline.json files are validated, and compared with what this script would write now.
//
// Honesty rule: an event is written only when the manifest recorded it. Nothing is taken from the
// caption text. Times given in UTC are turned into clip seconds with the manifest's own reference for
// the clip start. Anything that cannot be placed in clip time is left out and said in completenessNote.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { validateRunBundle } from './proof-run.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const PROOF = path.join(ROOT, 'data', 'proof');
const FORMAT = 'helworks-proof-timeline/1';
const TOLERANCE_S = 0.05;
const checkOnly = process.argv.includes('--check');

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const r3 = x => Math.round(x * 1000) / 1000;

// ---------------------------------------------------------------------------------------------------
// Plain-words texts (pt-BR, en, es) for checks and notes. Keys name the manifest field they describe.
// ---------------------------------------------------------------------------------------------------
const TEXT = {
  // pause: in-clip freeze observations
  frameCounterEqual: ['O contador de quadros do jogo é o mesmo no início e no fim da pausa', 'The game frame counter is the same at the start and at the end of the pause', 'El contador de cuadros del juego es el mismo al inicio y al final de la pausa'],
  registersDigestEqual: ['Os registradores da CPU são idênticos no início e no fim da pausa', 'The CPU registers are identical at the start and at the end of the pause', 'Los registros de la CPU son idénticos al inicio y al final de la pausa'],
  ramDigestEqual: ['A memória do console é idêntica no início e no fim da pausa', 'The console memory is identical at the start and at the end of the pause', 'La memoria de la consola es idéntica al inicio y al final de la pausa'],
  wasmMemorySha256Equal: ['A memória WebAssembly do jogo é idêntica no início e no fim da pausa', 'The game WebAssembly memory is identical at the start and at the end of the pause', 'La memoria WebAssembly del juego es idéntica al inicio y al final de la pausa'],
  entityPosesEqual: ['As posições dos objetos da cena são as mesmas no início e no fim da pausa', 'The scene object positions are the same at the start and at the end of the pause', 'Las posiciones de los objetos de la escena son las mismas al inicio y al final de la pausa'],
  pausedCallFramesEqual: ['O código do jogo está parado no mesmo ponto no início e no fim da pausa', 'The game code is stopped at the same point at the start and at the end of the pause', 'El código del juego está detenido en el mismo punto al inicio y al final de la pausa'],
  allTargetsPaused: ['Todas as partes da página (página e workers) estão pausadas', 'Every part of the page (page and workers) is paused', 'Todas las partes de la página (página y workers) están en pausa'],
  allHaltedBoth: ['Todas as threads do jogo estão paradas no início e no fim da pausa', 'Every game thread is halted at the start and at the end of the pause', 'Todos los hilos del juego están detenidos al inicio y al final de la pausa'],
  preExistingThreadContextsEqual: ['Os registradores de todas as threads do jogo são idênticos no início e no fim da pausa', 'The registers of every game thread are identical at the start and at the end of the pause', 'Los registros de todos los hilos del juego son idénticos al inicio y al final de la pausa'],
  preExistingThreadRipsEqual: ['Todas as threads do jogo estão paradas na mesma instrução no início e no fim da pausa', 'Every game thread is stopped at the same instruction at the start and at the end of the pause', 'Todos los hilos del juego están detenidos en la misma instrucción al inicio y al final de la pausa'],
  windowNotHung: ['O Windows não marcou a janela como "Não respondendo" no fim da pausa', 'Windows did not mark the window "Not Responding" at the end of the pause', 'Windows no marcó la ventana como "No responde" al final de la pausa'],
  frameCounterAdvancedAtClipEnd: ['No fim do clipe o contador de quadros avançou depois da retomada', 'At the end of the clip the frame counter has moved on after the resume', 'Al final del clip el contador de cuadros avanzó después de la reanudación'],
  // pause: video
  pausedIntervalFramesIdentical: ['Na gravação, a imagem fica idêntica durante toda a pausa', 'In the recording, the picture stays identical for the whole pause', 'En la grabación, la imagen queda idéntica durante toda la pausa'],
  strictFromPauseAckIdentical: ['Na gravação, a imagem já está idêntica desde o instante exato da confirmação da pausa (sem margem)', 'In the recording, the picture is already identical from the exact instant the pause is confirmed (no margin)', 'En la grabación, la imagen ya es idéntica desde el instante exacto de la confirmación de la pausa (sin margen)'],
  pausedIntervalFramesNearIdentical: ['Na gravação (vídeo com perdas), a imagem fica parada durante toda a pausa', 'In the recording (lossy video), the picture stays still for the whole pause', 'En la grabación (vídeo con pérdidas), la imagen queda quieta durante toda la pausa'],
  framesDifferBeforeAndAfter: ['Na gravação, a imagem se move antes e depois da pausa', 'In the recording, the picture moves before and after the pause', 'En la grabación, la imagen se mueve antes y después de la pausa'],
  // frame step
  allStepsExact: ['Cada step avançou exatamente o número de quadros pedido', 'Every step advanced exactly the number of frames asked for', 'Cada paso avanzó exactamente el número de cuadros pedido'],
  chainContiguous: ['Os steps se encadeiam sem pular quadros: cada um começa onde o anterior terminou', 'The steps chain without skipping frames: each starts where the previous one ended', 'Los pasos se encadenan sin saltar cuadros: cada uno empieza donde terminó el anterior'],
  framesPresentedExactlyPerStep: ['O emulador mostrou exatamente um quadro novo por quadro avançado', 'The emulator presented exactly one new frame per frame advanced', 'El emulador mostró exactamente un cuadro nuevo por cuadro avanzado'],
  frozenAtStart: ['O jogo está congelado no início', 'The game is frozen at the start', 'El juego está congelado al inicio'],
  frozenAtEnd: ['O jogo está congelado no fim', 'The game is frozen at the end', 'El juego está congelado al final'],
  frame_delta_equals_total: ['O contador de quadros avançou no total exatamente a soma dos steps', 'The frame counter advanced in total exactly the sum of the steps', 'El contador de cuadros avanzó en total exactamente la suma de los pasos'],
  ram_changed: ['A memória do console mudou do início ao fim (os steps executaram o jogo)', 'The console memory changed from start to end (the steps ran the game)', 'La memoria de la consola cambió del inicio al final (los pasos ejecutaron el juego)'],
  registers_changed: ['Os registradores da CPU mudaram do início ao fim (os steps executaram o jogo)', 'The CPU registers changed from start to end (the steps ran the game)', 'Los registros de la CPU cambiaron del inicio al final (los pasos ejecutaron el juego)'],
  between_samples_stable: ['Entre um step e outro o contador de quadros fica parado', 'Between steps the frame counter stays still', 'Entre un paso y otro el contador de cuadros queda quieto'],
  no_hidden_progress: ['O jogo não avançou nada além dos steps pedidos', 'The game did not advance beyond the steps asked for', 'El juego no avanzó nada más allá de los pasos pedidos'],
  identicalBetweenSteps: ['Na gravação, a imagem não muda entre um step e outro', 'In the recording, the picture does not change between steps', 'En la grabación, la imagen no cambia entre un paso y otro'],
  frozenLeadIdentical: ['Na gravação, a imagem fica parada antes do primeiro step', 'In the recording, the picture stays still before the first step', 'En la grabación, la imagen queda quieta antes del primer paso'],
  wholeWindowIdenticalAfterLastStep: ['Na gravação, a janela inteira fica parada depois do último step', 'In the recording, the whole window stays still after the last step', 'En la grabación, toda la ventana queda quieta después del último paso'],
  stepPictureChanged: ['Na gravação, a imagem mudou com este step', 'In the recording, the picture changed with this step', 'En la grabación, la imagen cambió con este paso'],
  stepPictureHeld: ['Na gravação, a imagem fica parada depois deste step até o próximo comando', 'In the recording, the picture stays still after this step until the next command', 'En la grabación, la imagen queda quieta después de este paso hasta el siguiente comando'],
  // restart / replay
  frozenIntervalsIdentical: ['Na gravação, a imagem nunca muda enquanto o jogo está congelado', 'In the recording, the picture never changes while the game is frozen', 'En la grabación, la imagen nunca cambia mientras el juego está congelado'],
  replayPixelIdentical: ['Cada quadro mostrado na repetição é idêntico, pixel a pixel e com o mesmo número de quadro, ao da primeira execução', 'Every frame shown in the replay is pixel-identical, with the same frame number, to the first run', 'Cada cuadro mostrado en la repetición es idéntico, píxel a píxel y con el mismo número de cuadro, al de la primera ejecución'],
  holdEqual: ['A imagem parada no ponto de partida é a mesma nas duas execuções', 'The still picture at the starting point is the same in both runs', 'La imagen quieta en el punto de partida es la misma en las dos ejecuciones'],
  finalEqual: ['A imagem final é a mesma nas duas execuções', 'The final picture is the same in both runs', 'La imagen final es la misma en las dos ejecuciones'],
  segmentMatch: ['As imagens do trecho com entrada da segunda execução aparecem na primeira, na mesma ordem', 'The pictures of the second run input stretch appear in the first run, in the same order', 'Las imágenes del tramo con entrada de la segunda ejecución aparecen en la primera, en el mismo orden'],
  sameImagesSameOrder: ['As imagens mostradas com o jogo congelado depois de cada passo são as mesmas, na mesma ordem, nas duas execuções', 'The pictures shown with the game frozen after each item are the same, in the same order, in both runs', 'Las imágenes mostradas con el juego congelado después de cada paso son las mismas, en el mismo orden, en las dos ejecuciones'],
  sameFinalPicture: ['A imagem final é a mesma nas duas execuções', 'The final picture is the same in both runs', 'La imagen final es la misma en las dos ejecuciones'],
  sameWindowGeometry: ['A janela do emulador novo ocupa o mesmo lugar da anterior', 'The new emulator window has the same place and size as the previous one', 'La ventana del emulador nuevo ocupa el mismo lugar que la anterior'],
  frameCountersAfterEachScriptItemEqual: ['O contador de quadros depois de cada passo do roteiro é o mesmo nas duas execuções', 'The frame counter after each script item is the same in both runs', 'El contador de cuadros después de cada paso del guion es el mismo en las dos ejecuciones'],
  checkpointIdentical: ['Neste ponto de controle a imagem do jogo é idêntica, pixel a pixel, à da primeira execução', 'At this checkpoint the game picture is pixel-identical to the first run', 'En este punto de control la imagen del juego es idéntica, píxel a píxel, a la de la primera ejecución'],
  record_changed_state: ['O roteiro gravado mudou o estado do jogo (memória, registradores e quadro)', 'The recorded script changed the game state (memory, registers and frame)', 'El guion grabado cambió el estado del juego (memoria, registros y cuadro)'],
  restart_equals_base: ['Depois do reinício o estado do jogo é idêntico ao do ponto de partida (memória, registradores e quadro)', 'After the restart the game state is identical to the starting point (memory, registers and frame)', 'Después del reinicio el estado del juego es idéntico al del punto de partida (memoria, registros y cuadro)'],
  replay_equals_record: ['Depois da repetição o estado do jogo é idêntico ao do fim da gravação (memória, registradores e quadro)', 'After the replay the game state is identical to the end of the recording (memory, registers and frame)', 'Después de la repetición el estado del juego es idéntico al del final de la grabación (memoria, registros y cuadro)'],
  recordChangesPicture: ['Na gravação, a imagem muda enquanto o roteiro é gravado', 'In the recording, the picture changes while the script is recorded', 'En la grabación, la imagen cambia mientras se graba el guion'],
  stillAfterRecord: ['Na gravação, a imagem fica parada depois da gravação do roteiro', 'In the recording, the picture stays still after the script is recorded', 'En la grabación, la imagen queda quieta después de grabar el guion'],
  basePictureEqualsRestarted: ['Depois do reinício a imagem é a mesma do ponto de partida', 'After the restart the picture is the same as at the starting point', 'Después del reinicio la imagen es la misma del punto de partida'],
  recordedPictureEqualsReplayed: ['Depois da repetição a imagem é a mesma do fim da gravação', 'After the replay the picture is the same as at the end of the recording', 'Después de la repetición la imagen es la misma del final de la grabación'],
  stillAfterReplay: ['Na gravação, a imagem fica parada depois da repetição', 'In the recording, the picture stays still after the replay', 'En la grabación, la imagen queda quieta después de la repetición'],
  // save / load
  save_ok_frozen_unchanged: ['O save_state terminou e o jogo continua congelado no mesmo quadro', 'save_state completed and the game is still frozen at the same frame', 'save_state terminó y el juego sigue congelado en el mismo cuadro'],
  ran_on: ['Depois do save o jogo rodou e avançou', 'After the save the game ran and moved on', 'Después del save el juego corrió y avanzó'],
  load_back_to_saved_frame: ['O load_state voltou o jogo ao quadro salvo', 'load_state took the game back to the saved frame', 'load_state devolvió el juego al cuadro guardado'],
  step_after_load_exact: ['O step depois do load avançou exatamente 1 quadro', 'The step after the load advanced exactly 1 frame', 'El paso después del load avanzó exactamente 1 cuadro'],
  rerun_frozen_after_pause: ['Depois de rodar de novo, a pausa congelou o jogo', 'After running again, the pause froze the game', 'Después de correr de nuevo, la pausa congeló el juego'],
  jumpBackPixelEqual: ['O primeiro quadro mostrado depois do load é idêntico, pixel a pixel, ao mesmo quadro da primeira vez', 'The first frame shown after the load is pixel-identical to the same frame the first time', 'El primer cuadro mostrado después del load es idéntico, píxel a píxel, al mismo cuadro de la primera vez'],
  rerunPixelIdentical: ['Depois do load, os quadros com o mesmo número são idênticos pixel a pixel aos da primeira vez', 'After the load, frames with the same number are pixel-identical to the first time', 'Después del load, los cuadros con el mismo número son idénticos píxel a píxel a los de la primera vez'],
  frozenBeforeSave: ['Na gravação, a imagem fica parada antes do save', 'In the recording, the picture stays still before the save', 'En la grabación, la imagen queda quieta antes del save'],
  frozenAfterSave: ['Na gravação, a imagem fica parada depois do save, até o jogo voltar a rodar', 'In the recording, the picture stays still after the save until the game runs again', 'En la grabación, la imagen queda quieta después del save hasta que el juego vuelve a correr'],
  frozenBeforeLoad: ['Na gravação, a imagem fica parada entre a pausa e o load', 'In the recording, the picture stays still between the pause and the load', 'En la grabación, la imagen queda quieta entre la pausa y el load'],
  frozenAfterLoad: ['Na gravação, a imagem fica parada depois do load, até o jogo voltar a rodar', 'In the recording, the picture stays still after the load until the game runs again', 'En la grabación, la imagen queda quieta después del load hasta que el juego vuelve a correr'],
  frozenTail: ['Na gravação, a imagem fica parada depois da última pausa', 'In the recording, the picture stays still after the last pause', 'En la grabación, la imagen queda quieta después de la última pausa'],
  pictureBeforeLoadDiffersFromSaved: ['Antes do load a imagem é diferente da do momento salvo (o jogo andou)', 'Before the load the picture differs from the saved moment (the game moved on)', 'Antes del load la imagen es distinta de la del momento guardado (el juego avanzó)'],
  afterLoadEqualsSavedPicture: ['Logo depois do load a imagem é a mesma do momento salvo', 'Right after the load the picture is the same as at the saved moment', 'Justo después del load la imagen es la misma del momento guardado'],
  afterLoadPlusStepEqualsOriginalPictureAtSameFrame: ['Depois do load e do step, a imagem é a que o jogo mostrou no mesmo quadro da primeira vez', 'After the load and the step, the picture is the one the game showed at the same frame the first time', 'Después del load y del paso, la imagen es la que el juego mostró en el mismo cuadro la primera vez'],
  continuationAfterLoadEqualsOriginal: ['Ao rodar de novo depois do load, as imagens seguintes são idênticas às da primeira vez', 'Running again after the load, the next pictures are identical to the first time', 'Al correr de nuevo después del load, las imágenes siguientes son idénticas a las de la primera vez'],
  pictureAfterLoadEqualsSave: ['Logo depois do load a janela mostra a imagem do momento salvo', 'Right after the load the window shows the saved-moment picture', 'Justo después del load la ventana muestra la imagen del momento guardado'],
  pictureAfterRunOnDiffersFromSave: ['Depois de rodar, a imagem é diferente da do momento salvo (o jogo andou)', 'After running, the picture differs from the saved moment (the game moved on)', 'Después de correr, la imagen es distinta de la del momento guardado (el juego avanzó)'],
  replayAfterLoadMatchesRunAfterSave: ['Depois do load o jogo repete as mesmas imagens que mostrou depois do save, na mesma ordem e a partir da mesma primeira imagem', 'After the load the game repeats the pictures it showed after the save, in the same order and from the same first picture', 'Después del load el juego repite las mismas imágenes que mostró después del save, en el mismo orden y desde la misma primera imagen'],
  registersRestoredLightCheck: ['Depois do load os registradores da CPU são iguais aos do momento salvo', 'After the load the CPU registers equal those of the saved moment', 'Después del load los registros de la CPU son iguales a los del momento guardado'],
  sequenceAfterLoadRepeatsSequenceAfterSave: ['Depois do load o jogo repete, na mesma ordem e a partir do ponto salvo, as imagens que mostrou depois do save', 'After the load the game repeats, in the same order and from the saved point, the pictures it showed after the save', 'Después del load el juego repite, en el mismo orden y desde el punto guardado, las imágenes que mostró después del save'],
  pictureJumpsBack: ['Na gravação, a imagem volta para a do momento salvo', 'In the recording, the picture goes back to the saved moment', 'En la grabación, la imagen vuelve a la del momento guardado'],
  savedPointStill: ['Na gravação, a imagem fica parada no momento salvo', 'In the recording, the picture stays still at the saved moment', 'En la grabación, la imagen queda quieta en el momento guardado'],
  pausedDiffersFromSaved: ['Na pausa a imagem é diferente da do momento salvo (o jogo andou)', 'While paused the picture differs from the saved moment (the game moved on)', 'En la pausa la imagen es distinta de la del momento guardado (el juego avanzó)'],
  afterLoadStill: ['Na gravação, a imagem fica parada depois do load', 'In the recording, the picture stays still after the load', 'En la grabación, la imagen queda quieta después del load'],
  loadIdenticalToSavedPoint: ['Depois do load o estado do jogo é idêntico ao do momento salvo (memória, registradores e quadro)', 'After the load the game state is identical to the saved moment (memory, registers and frame)', 'Después del load el estado del juego es idéntico al del momento guardado (memoria, registros y cuadro)'],
};
const NOTE = {
  recordRun: ['Primeira execução: o roteiro de entradas é tocado', 'First run: the input script is played', 'Primera ejecución: se reproduce el guion de entradas'],
  replayRun: ['Segunda execução: o mesmo roteiro é repetido', 'Second run: the same script is replayed', 'Segunda ejecución: se repite el mismo guion'],
  launch: ['O emulador é aberto (início controlado, jogo congelado)', 'The emulator is launched (controlled start, game frozen)', 'Se abre el emulador (inicio controlado, juego congelado)'],
  stop: ['O emulador é fechado', 'The emulator is closed', 'Se cierra el emulador'],
  speedUnlimited: ['Velocidade do emulador sem limite (só a do computador; o tempo do jogo não muda)', 'Emulator speed unlimited (host speed only; game time does not change)', 'Velocidad del emulador sin límite (solo la del ordenador; el tiempo del juego no cambia)'],
  speedLimited: ['Velocidade do emulador volta ao normal', 'Emulator speed back to normal', 'La velocidad del emulador vuelve a la normal'],
  inputUnknownButtons: ['Comando de entrada do roteiro (os botões não foram registrados)', 'Script input command (the buttons were not logged)', 'Comando de entrada del guion (los botones no se registraron)'],
  checkpoint: ['Ponto de controle "{0}" (quadro {1}): o jogo fica parado para comparação', 'Checkpoint "{0}" (frame {1}): the game holds still for comparison', 'Punto de control "{0}" (cuadro {1}): el juego queda quieto para comparar'],
};
const COMMAND_NOTES = ['launch', 'stop', 'speedUnlimited', 'speedLimited', 'inputUnknownButtons'];
const fill = (s, args) => s.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)]));

// ---------------------------------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------------------------------
class Timeline {
  constructor(column, platform, m) {
    this.column = column; this.platform = platform; this.m = m;
    this.origin = clipOrigin(m);
    this.durationS = videoDuration(m);
    this.events = [];
    this.missing = [];   // completenessNote sentences about commands that are not in events
    this.remarks = [];   // completenessNote sentences about how times were placed
    this.dropped = [];   // things the manifest has but that fall outside the clip
    this.commandNoteTimes = [];
  }
  /** Clip seconds for a UTC string, or null. */
  at(utc) { return utc ? r3((Date.parse(utc) - this.origin) / 1000) : null; }
  /** The manifest's own clip time must match one of the UTC-derived times: proves the clip origin. */
  confirm(what, t, ...candidates) {
    if (typeof t !== 'number') return;
    if (!candidates.some(c => c !== null && Math.abs(c - t) <= 0.01)) throw new Error(`${what}: manifest t=${t} matches none of ${candidates.join(', ')} (clip origin?)`);
  }
  inClip(t) { return t !== null && t !== undefined && t >= -TOLERANCE_S && t <= this.durationS + TOLERANCE_S; }
  push(ev) {
    if (!this.inClip(ev.t)) return false;
    ev.t = Math.min(Math.max(ev.t, 0), this.durationS);
    if (ev.tEnd !== undefined && ev.tEnd !== null) {
      if (ev.tEnd > this.durationS + TOLERANCE_S || ev.tEnd < ev.t) delete ev.tEnd;
      else ev.tEnd = Math.min(ev.tEnd, this.durationS);
    }
    this.events.push(ev);
    return true;
  }
  /** A command: t is the request time when known, otherwise the ack time (and the caller says so). */
  command(type, { req = null, ack = null, frame = null, frameAfter = null, ...extra }) {
    const ev = { t: req ?? ack };
    if (req !== null && ack !== null) { ev.tEnd = ack; ev.waitedS = r3(ack - req); }
    ev.frame = frame ?? null;
    if (frameAfter !== null && frameAfter !== undefined) ev.frameAfter = frameAfter;
    ev.type = type;
    Object.assign(ev, extra);
    return this.push(ev);
  }
  check(key, ok, t, tEnd = null, extra = {}) {
    if (typeof ok !== 'boolean') return false;
    const [what, whatEn, whatEs] = TEXT[key];
    const ev = { t };
    if (tEnd !== null && tEnd !== undefined && tEnd > t) ev.tEnd = tEnd;
    Object.assign(ev, { type: 'check', ok, what, whatEn, whatEs }, extra);
    const placed = this.push(ev);
    if (!placed) this.dropped.push(`check "${whatEn}" (manifest time ${t} s)`);
    return placed;
  }
  note(key, t, tEnd = null, args = []) {
    const [what, whatEn, whatEs] = NOTE[key].map(s => fill(s, args));
    const ev = { t };
    if (tEnd !== null && tEnd !== undefined && tEnd > t) ev.tEnd = tEnd;
    Object.assign(ev, { type: 'note', what, whatEn, whatEs });
    // Notes that stand for a command the format has no type for (launch, speed, input without buttons).
    if (COMMAND_NOTES.includes(key)) this.commandNoteTimes.push(t);
    return this.push(ev);
  }
  state(state, t0, t1) { return this.push({ t: r3(t0), tEnd: r3(t1), type: 'state', state }); }
}

/** UTC time (ms) of the clip's first frame, from the manifest's own reference. */
function clipOrigin(m) {
  const timeline = m.capture && typeof m.capture.timeline === 'string' ? m.capture.timeline : '';
  const pinned = timeline.match(/clip t = host time - pause request \+ ([\d.]+) s/);
  if (pinned && m.pause && m.pause.requestUtc) return Date.parse(m.pause.requestUtc) - Number(pinned[1]) * 1000;
  if (!m.recordedUtc) throw new Error('manifest has no recordedUtc');
  return Date.parse(m.recordedUtc);
}

function probe(m) {
  const e = m.encode || {};
  return e['clip.mp4'] || (e.probe && e.probe['clip.mp4']) || null;
}
function videoDuration(m) {
  if (typeof m.durationS === 'number') return m.durationS;
  const p = probe(m);
  if (p && p.format && p.format.duration) return r3(Number(p.format.duration));
  const last = (m.segments || []).reduce((a, s) => Math.max(a, s.t1), 0);
  if (last > 0) return last;
  throw new Error('no clip duration');
}
function videoFps(m) {
  const p = probe(m);
  const rate = p && p.streams && p.streams[0] && p.streams[0].r_frame_rate;
  if (!rate) return null;
  const [a, b] = rate.split('/').map(Number);
  return b ? r3(a / b) : a;
}

const SUBJECT_FIELDS = ['adapter', 'emulatorSha256', 'executableSha256', 'pdbSha256', 'apkSha256', 'elfSha256', 'browser',
  'browserSha256', 'browserArgs', 'launchArgs', 'mcpSha256', 'discSha256', 'contentName', 'contentSha256', 'scene', 'renderer', 'displayMode'];
function subject(m) {
  const s = {};
  for (const k of SUBJECT_FIELDS) if (m[k] !== undefined && m[k] !== null) s[k] = m[k];
  return s;
}

/** Spec state for a manifest segment label, or a run note, or null (represented by command events). */
function segmentKind(label, note) {
  const s = String(label).toLowerCase();
  const n = String(note || '').toLowerCase();
  if (s === 'frozen' && /stop of|launched|reset|restarted/.test(n)) return { state: 'restarting' };
  // "frozen-restarted" (frozen after a restart) is frozen; "restart: launch B ..." is the restart itself.
  if (s.startsWith('frozen') || s.includes(' frozen') || s === 'paused' || s === 'saved' || s === 'loaded') return { state: 'frozen' };
  if (s.includes('restart')) return { state: 'restarting' };
  if (s === 'running') return { state: 'running' };
  if (s === 'loading') return { state: 'loading' };
  if (s === 'stepping') return null;
  if (/replay|run b|launch b plays/.test(s)) return { note: 'replayRun' };
  if (/record|plays the input|run a/.test(s)) return { note: 'recordRun' };
  throw new Error(`unknown segment state "${label}"`);
}
function addSegments(tl) {
  for (const seg of tl.m.segments || []) {
    const kind = segmentKind(seg.state, seg.note);
    if (!kind) continue;
    if (kind.state) tl.state(kind.state, seg.t0, seg.t1);
    else tl.note(kind.note, r3(seg.t0), r3(seg.t1));
  }
}
/** The 'stepping' segment that ends at the given ack time (the manifest's own record of when it started). */
function steppingSegmentEndingAt(m, tAck) {
  return (m.segments || []).find(s => s.state === 'stepping' && Math.abs(s.t1 - tAck) <= 0.002) || null;
}
function button(name) {
  const b = String(name).toLowerCase();
  const dpad = b.match(/^dpad_(up|down|left|right)$/);
  return dpad ? dpad[1] : b;
}

// ---------------------------------------------------------------------------------------------------
// Column: pause
// ---------------------------------------------------------------------------------------------------
function convertPause(tl) {
  const { m } = tl;
  const p = m.pause;
  const pausedSeg = (m.segments || []).find(s => s.state === 'paused');
  if (pausedSeg) {
    tl.confirm('paused segment start', pausedSeg.t0, tl.at(p.requestUtc), tl.at(p.ackUtc));
    tl.confirm('paused segment end', pausedSeg.t1, tl.at(p.resumeRequestUtc), tl.at(p.resumeAckUtc));
  }
  addSegments(tl);
  tl.command('pause', { req: tl.at(p.requestUtc), ack: tl.at(p.ackUtc), frame: null, frameAfter: p.ackFrame });
  tl.command('resume', { req: tl.at(p.resumeRequestUtc), ack: tl.at(p.resumeAckUtc), frame: p.ackFrame });
  const f = m.freezeCheck || {};
  const obs = (f.observationUtc || []).map(u => tl.at(u));
  if (obs.length) {
    const t0 = obs[0], t1 = obs[obs.length - 1];
    tl.check('frameCounterEqual', f.frameCounterEqual ?? f.frameCountersEqual, t0, t1);
    tl.check('registersDigestEqual', f.registersDigestEqual, t0, t1, f.registersSha256 ? { sha256: f.registersSha256 } : {});
    tl.check('ramDigestEqual', f.ramDigestEqual, t0, t1);
    tl.check('wasmMemorySha256Equal', f.wasmMemorySha256Equal, t0, t1, f.wasmMemorySha256 ? { sha256: f.wasmMemorySha256 } : {});
    tl.check('entityPosesEqual', f.entityPosesEqual, t0, t1);
    tl.check('pausedCallFramesEqual', f.pausedCallFramesEqual, t0, t1);
    tl.check('allTargetsPaused', f.allTargetsPaused, t0, t1);
    tl.check('allHaltedBoth', f.allHaltedBoth, t0, t1);
    tl.check('preExistingThreadContextsEqual', f.preExistingThreadContextsEqual, t0, t1);
    tl.check('preExistingThreadRipsEqual', f.preExistingThreadRipsEqual, t0, t1);
    if (typeof f.windowReportedHungAtPauseEnd === 'boolean') tl.check('windowNotHung', !f.windowReportedHungAtPauseEnd, t1);
  }
  // Switch: the clip ends at the pause ACK where frameAtClipEnd was read (framesSource says so).
  if (typeof f.frameAtClipEnd === 'number' && /clip ends at a pause ACK/.test(m.framesSource || '')) {
    tl.check('frameCounterAdvancedAtClipEnd', f.frameCounterAdvancedAfterResume, tl.durationS);
  } else if (typeof f.frameCounterAdvancedAfterResume === 'boolean') {
    tl.remarks.push('freezeCheck.frameCounterAdvancedAfterResume is not listed: the manifest does not say when that counter was read.');
  }
  const v = m.videoFreezeCheck || {};
  const pausedFrom = tl.at(p.ackUtc), pausedTo = tl.at(p.resumeRequestUtc);
  tl.check('pausedIntervalFramesIdentical', v.pausedIntervalFramesIdentical, pausedFrom, pausedTo);
  tl.check('strictFromPauseAckIdentical', v.strictFromPauseAckIdentical, pausedFrom, pausedTo);
  tl.check('pausedIntervalFramesNearIdentical', v.pausedIntervalFramesNearIdentical, pausedFrom, pausedTo);
  tl.check('framesDifferBeforeAndAfter', v.framesDifferBeforeAndAfter, 0, tl.durationS);
  if (m.postBuildFullMemoryCheck || f.fullMemoryQualification || f.fullQualification || f.registersAndMemory) {
    tl.remarks.push('Full-memory checks made outside the recorded window (qualification or post-build check) are not listed.');
  }
  if (m.platform === 'switch') {
    tl.missing.push('The resume that starts the clip and the pause whose ACK ends it are described in the manifest notes but were not logged with times, so they are not listed.');
  }
  tl.remarks.push('Frame-counter status samples (manifest "frames") are not listed: the format has no event type for them.');
}

// ---------------------------------------------------------------------------------------------------
// Column: frameStep
// ---------------------------------------------------------------------------------------------------
function convertFrameStep(tl) {
  const { m } = tl;
  addSegments(tl);
  const placed = [];
  let fromSegment = 0;
  for (const s of m.steps) {
    let req = tl.at(s.requestUtc), ack = tl.at(s.ackUtc);
    tl.confirm('step', s.t, req, ack);
    if (req === null) {
      const seg = steppingSegmentEndingAt(m, ack);
      if (seg) { req = r3(seg.t0); fromSegment++; }
    }
    tl.command('step', { req, ack, frame: s.guestFrameBefore, frameAfter: s.guestFrameAfter, frames: s.frames, buttons: [] });
    placed.push({ t: req ?? ack, ack, s });
  }
  if (fromSegment) tl.remarks.push(`Step send times are the start of the manifest's matching "stepping" segments (the manifest logs only the ack time of each step) for ${fromSegment} of ${m.steps.length} steps.`);
  const first = placed[0], last = placed[placed.length - 1];
  // Per-step picture results, matched by index.
  const per = (m.videoStepCheck && (m.videoStepCheck.perStep || m.videoStepCheck.intervals)) || [];
  placed.forEach((p, i) => {
    const next = placed[i + 1] ? placed[i + 1].t : tl.durationS;
    const q = per[i] || {};
    if (q.frames !== undefined && q.frames !== p.s.frames) throw new Error(`videoStepCheck entry ${i} does not match step ${i}`);
    const changed = q.imageChanged ?? q.pictureChanged ?? p.s.pictureChanged;
    tl.check('stepPictureChanged', changed, p.ack);
    tl.check('stepPictureHeld', q.identicalUntilNextStep ?? q.identicalAfterSettle ?? q.identicalAfter, p.ack, next);
  });
  const sc = m.stepCheck || {};
  tl.check('allStepsExact', sc.allStepsExact ?? sc.all_exact, first.t, last.ack);
  tl.check('chainContiguous', sc.chainContiguous, first.t, last.ack);
  tl.check('framesPresentedExactlyPerStep', sc.framesPresentedExactlyPerStep, first.t, last.ack);
  tl.check('between_samples_stable', sc.between_samples_stable, first.t, last.ack);
  tl.check('no_hidden_progress', sc.no_hidden_progress, 0, tl.durationS);
  tl.check('frame_delta_equals_total', sc.frame_delta_equals_total, 0, tl.durationS);
  tl.check('ram_changed', sc.ram_changed, 0, tl.durationS);
  tl.check('registers_changed', sc.registers_changed, 0, tl.durationS);
  if (sc.frozenAtStart) tl.check('frozenAtStart', sc.frozenAtStart.state === 'frozen', 0);
  if (sc.frozenAtEnd) tl.check('frozenAtEnd', sc.frozenAtEnd.state === 'frozen', tl.durationS);
  const v = m.videoStepCheck || {};
  tl.check('identicalBetweenSteps', v.identicalBetweenSteps, first.t, last.ack);
  tl.check('frozenLeadIdentical', v.frozenLeadIdentical, 0, first.t);
  tl.check('wholeWindowIdenticalAfterLastStep', v.wholeWindowIdenticalAfterLastStep, last.ack, tl.durationS);
  if (m.observations && ['ram_changed', 'registers_changed', 'frame_delta_equals_total', 'no_hidden_progress'].some(k => k in sc)) tl.remarks.push('The state observations taken just before and just after the recorded window are outside the clip; the checks built on them are shown over the whole clip.');
}

// ---------------------------------------------------------------------------------------------------
// Column: restartReplay
// ---------------------------------------------------------------------------------------------------
function holdFromTap(args) {
  // tap = press the buttons for press_frames, then run after_frames more.
  return { action: 'hold', buttons: args.buttons.map(button), frames: args.press_frames };
}
function rrCheckSegments(tl) {
  const segs = tl.m.segments || [];
  const kind = s => (segmentKind(s.state, s.note) || {});
  return {
    record: segs.find(s => kind(s).note === 'recordRun'),
    replay: segs.find(s => kind(s).note === 'replayRun'),
  };
}

/** 3ds / ds: "inputs" (taps and reset with ack times); steps are only in capture.json. */
function convertRRInputs(tl) {
  const { m } = tl;
  addSegments(tl);
  for (const i of m.inputs) {
    const ack = tl.at(i.ackUtc);
    tl.confirm('input', i.t, ack);
    const frame = null;
    if (i.action === 'tap') tl.command('input', { ack, frame, frameAfter: i.guestFrameAfter, ...holdFromTap(i.args) });
    else if (i.action === 'reset') tl.command('restart', { ack, frame: null, frameAfter: i.guestFrameAfter });
    else throw new Error(`unknown input action ${i.action}`);
  }
  tl.remarks.push('Input and reset times are the acknowledgement times (the manifest does not log when each was sent).');
  tl.missing.push(`The step calls of both runs (${m.script.filter(x => x[0] === 'step').length} step items of the script per run${m.pacing ? `; pacing: "${m.pacing}"` : ''}) have no times in the manifest (eventsSource: "${m.eventsSource}"), so they are not listed.`);
  if (!m.inputs.some(i => i.action === 'reset')) tl.missing.push('The stop of the first emulator process and the launch of the second are known only as manifest segments (shown as the "restarting" state), not as logged commands.');
  const v = m.videoCheck || {};
  const { record, replay } = rrCheckSegments(tl);
  tl.check('frozenIntervalsIdentical', v.frozenIntervalsIdentical, 0, tl.durationS);
  if (v.replay && replay) {
    const ok = v.replay.framesRecorded === v.replay.framesReplayed && v.replay.pixelIdenticalByPosition === v.replay.framesReplayed;
    tl.check('replayPixelIdentical', ok, replay.t0, replay.t1);
  }
  void record;
}

/** dc: named events with ack times. */
function convertRREvents(tl) {
  const { m } = tl;
  addSegments(tl);
  let prev = null;
  let unknownButtons = 0;
  for (const e of m.events) {
    const ack = tl.at(e.ackUtc);
    tl.confirm(e.event, e.t, ack);
    const frame = prev && prev.stateAfter === 'frozen' && typeof prev.guestFrameAfter === 'number' && !/^stop/.test(e.event) ? prev.guestFrameAfter : null;
    const name = e.event;
    let m2;
    if (/-segment-input$/.test(name)) { tl.note('inputUnknownButtons', ack); unknownButtons++; }
    else if (/-segment-run$/.test(name)) tl.command('step', { ack, frame, frameAfter: e.guestFrameAfter, frames: frame !== null ? e.guestFrameAfter - frame : null, buttons: [] });
    else if ((m2 = name.match(/-step-to-(\d+)$/))) tl.command('step', { ack, frame, frameAfter: e.guestFrameAfter, frames: frame !== null ? e.guestFrameAfter - frame : null, buttons: [] });
    else if ((m2 = name.match(/-tap-([a-z0-9_]+)$/))) tl.command('input', { ack, frame, frameAfter: e.guestFrameAfter, action: 'hold', buttons: [button(m2[1])] });
    else if (/^stop-/.test(name)) tl.command('restart', { ack, frame: null });
    else if (/^launch-/.test(name)) tl.note('launch', ack);
    else if (name === 'speed-unlimited') tl.note('speedUnlimited', ack);
    else if (name === 'speed-limited') tl.note('speedLimited', ack);
    else throw new Error(`unknown event ${name}`);
    prev = e;
  }
  tl.remarks.push('All times are acknowledgement times (the manifest does not log when each command was sent). "frame" is the frame the guest was frozen at after the previous command of the same process.');
  if (unknownButtons) tl.missing.push(`The buttons and press length of the ${unknownButtons} "segment-input" commands were not logged (shown as notes); the tap commands do not log their press length.`);
  const v = m.videoReplayCheck || {};
  const { record, replay } = rrCheckSegments(tl);
  const segs = m.segments;
  const lastFrozen = segs[segs.length - 1];
  tl.check('holdEqual', v.holdEqual, replay ? replay.t0 : segs[0].t0);
  tl.check('segmentMatch', v.segmentMatch, replay.t0, replay.t1);
  tl.check('finalEqual', v.finalEqual, lastFrozen.t0, lastFrozen.t1);
  void record;
}

/** gamecube / n64 / wii: two "runs" of script items with ack times. */
function convertRRRuns(tl) {
  const { m } = tl;
  addSegments(tl);
  for (const run of m.runs) {
    for (const it of run.items) {
      const ack = tl.at(it.ackUtc);
      tl.confirm('run item', it.t, ack);
      const [kind, ...args] = it.item;
      if (kind === 'step') tl.command('step', { ack, frame: null, frameAfter: it.guestFrameAfter, frames: args[0], buttons: [] });
      else if (kind === 'tap') tl.command('input', { ack, frame: null, frameAfter: it.guestFrameAfter, action: 'hold', buttons: args[0].map(button), frames: args[1] });
      else throw new Error(`unknown script item ${kind}`);
    }
    if (run.tag === 'record') tl.command('restart', { ack: tl.at(run.stopUtc), frame: null });
    else tl.note('stop', tl.at(run.stopUtc));
  }
  tl.remarks.push('Script item times are acknowledgement times (the manifest does not log when each item was sent); the restart is placed at the logged stop time of the first emulator process.');
  tl.missing.push('The launch of the second emulator process has no logged time (only its launchId); it is inside the manifest\'s "restart" segment.');
  const v = m.videoReplayCheck || {};
  const { replay } = rrCheckSegments(tl);
  tl.check('sameImagesSameOrder', v.sameImagesSameOrder, replay.t0, replay.t1);
  tl.check('frameCountersAfterEachScriptItemEqual', v.frameCountersAfterEachScriptItemEqual, replay.t0, replay.t1);
  tl.check('sameFinalPicture', v.sameFinalPicture, replay.t1);
  tl.check('sameWindowGeometry', v.sameWindowGeometry, replay.t0, replay.t1);
}

/** ps2: launches/stops with UTC times and per-checkpoint times; script items have no times. */
function convertRRCheckpoints(tl) {
  const { m } = tl;
  addSegments(tl);
  const A = m.restart.A, B = m.restart.B;
  const runA = m.segments.find(s => /run a/i.test(s.state)), runB = m.segments.find(s => /run b/i.test(s.state));
  tl.confirm('run A start', runA && runA.t0, tl.at(A.launchUtc));
  tl.confirm('run B start', runB && runB.t0, tl.at(B.launchUtc));
  tl.note('launch', tl.at(A.launchUtc));
  tl.command('restart', { req: tl.at(A.stopUtc), ack: tl.at(B.launchUtc), frame: null });
  tl.note('stop', tl.at(B.stopUtc));
  for (const cp of m.checkpoints) {
    tl.note('checkpoint', cp.tA, null, [cp.cp, cp.guestFrame]);
    tl.note('checkpoint', cp.tB, null, [cp.cp, cp.guestFrame]);
    tl.check('checkpointIdentical', cp.pictureIdentical, cp.tB);
  }
  tl.remarks.push('The restart runs from the logged stop of the first PCSX2 process to the logged launch of the second. Checkpoint times are the manifest\'s own clip times of each checkpoint hold.');
  const items = m.script.filter(x => !('checkpoint' in x)).length;
  tl.missing.push(`The ${items} step and tap items of the script were sent in both runs but have no logged times, so they are not listed (only the checkpoints between them are).`);
}

/** psvita / wiiu: 1-frame steps with buttons, a restart (load_state restored by restart), observations. */
function convertRRMovie(tl) {
  const { m } = tl;
  addSegments(tl);
  for (const s of m.steps) {
    const ack = tl.at(s.ackUtc);
    tl.confirm('step', s.t, ack);
    tl.command('step', { ack, frame: s.guestFrameBefore, frameAfter: s.guestFrameAfter, frames: s.frames, buttons: s.buttons.map(button) });
  }
  const rs = m.restart;
  tl.confirm('restart segment start', m.segments.find(s => s.state === 'restart').t0, tl.at(rs.requestUtc));
  tl.command('load', { req: tl.at(rs.requestUtc), ack: tl.at(rs.ackUtc), frame: rs.ack.frame_before, frameAfter: rs.ack.frame, sha256: rs.ack.sha256, restoredBy: rs.ack.restored_by });
  tl.remarks.push('Step times are acknowledgement times (the manifest does not log when each step was sent); each step is 1 frame with the buttons held during it.');
  const at = key => (m.observations[key] ? r3((m.observations[key].host_ms - tl.origin) / 1000) : null);
  const rc = m.replayCheck || {};
  tl.check('record_changed_state', rc.record_changed_state, at('observation_recorded'));
  tl.check('restart_equals_base', rc.restart_equals_base, at('observation_restarted'));
  tl.check('replay_equals_record', rc.replay_equals_record, at('observation_replayed'));
  const seg = name => m.segments.find(s => s.state === name);
  const v = m.videoReplayCheck || {};
  tl.check('recordChangesPicture', v.recordChangesPicture, seg('record-movie').t0, seg('record-movie').t1);
  tl.check('stillAfterRecord', v.stillAfterRecord, seg('frozen-recorded').t0, seg('frozen-recorded').t1);
  tl.check('basePictureEqualsRestarted', v.basePictureEqualsRestarted, seg('frozen-restarted').t0, seg('frozen-restarted').t1);
  tl.check('recordedPictureEqualsReplayed', v.recordedPictureEqualsReplayed, seg('frozen-replayed').t0, seg('frozen-replayed').t1);
  tl.check('stillAfterReplay', v.stillAfterReplay, seg('frozen-replayed').t0, seg('frozen-replayed').t1);
}

// ---------------------------------------------------------------------------------------------------
// Column: saveLoad
// ---------------------------------------------------------------------------------------------------
const SL_TYPE = { save_state: 'save', save: 'save', load_state: 'load', load: 'load', resume: 'resume', pause: 'pause', step: 'step' };

/** Common shape: [{ type, req, ack, frame, frameAfter, extra }] in order. */
function placeSaveLoad(tl, list) {
  for (const c of list) {
    const extra = { ...(c.extra || {}) };
    if (c.type === 'step') { extra.frames = c.frames; extra.buttons = []; }
    tl.command(c.type, { req: c.req, ack: c.ack, frame: c.frame, frameAfter: c.frameAfter, ...extra });
  }
}
const firstOf = (list, type, n = 1) => list.filter(c => c.type === type)[n - 1] || null;
const tSent = c => (c ? c.req ?? c.ack : null);
const tDone = c => (c ? c.ack : null);

/** 3ds / ds: events with "action", ack times only. */
function convertSLAck(tl) {
  const { m } = tl;
  addSegments(tl);
  const list = [];
  let prev = null, fromSegment = 0;
  for (const e of m.events) {
    const type = SL_TYPE[e.action];
    if (!type) throw new Error(`unknown action ${e.action}`);
    const ack = tl.at(e.ackUtc);
    tl.confirm(e.action, e.t, ack);
    let req = null, frames = null;
    if (type === 'step') {
      const seg = steppingSegmentEndingAt(m, ack);
      if (seg) { req = r3(seg.t0); frames = seg.frames ?? null; fromSegment++; }
    }
    const frame = prev && prev.stateAfter === 'frozen' && type !== 'pause' ? prev.guestFrameAfter : null;
    if (type === 'step' && frames === null && frame !== null) frames = e.guestFrameAfter - frame;
    list.push({ type, req, ack, frame, frameAfter: e.guestFrameAfter, frames });
    prev = e;
  }
  placeSaveLoad(tl, list);
  tl.remarks.push('Command times are acknowledgement times (the manifest does not log when each was sent)' + (fromSegment ? '; the step starts at the manifest\'s matching "stepping" segment' : '') + '. "frame" is the frame the guest was frozen at after the previous command.');
  const c = m.captureChecks || {};
  const save = firstOf(list, 'save'), pause1 = firstOf(list, 'pause'), load = firstOf(list, 'load'), step = firstOf(list, 'step'), pause2 = firstOf(list, 'pause', 2);
  tl.check('save_ok_frozen_unchanged', c.save_ok_frozen_unchanged, tDone(save));
  tl.check('ran_on', c.ran_on, tDone(pause1));
  tl.check('load_back_to_saved_frame', c.load_back_to_saved_frame, tDone(load));
  tl.check('step_after_load_exact', c.step_after_load_exact, tDone(step));
  tl.check('rerun_frozen_after_pause', c.rerun_frozen_after_pause, tDone(pause2));
  const v = m.videoCheck || {};
  tl.check('frozenIntervalsIdentical', v.frozenIntervalsIdentical, 0, tl.durationS);
  if (v.jumpBack) tl.check('jumpBackPixelEqual', v.jumpBack.pixelEqualToFirstRunSameFrame, tDone(step));
  if (v.rerunIdentical) {
    const ri = v.rerunIdentical;
    tl.check('rerunPixelIdentical', ri.pixelIdentical === ri.sameTagFrames, tSent(firstOf(list, 'resume', 2)), tDone(pause2));
  }
}

/** dc / xbox: events with "event" names and request/ack times. */
function convertSLNamed(tl) {
  const { m } = tl;
  addSegments(tl);
  const list = [];
  let prev = null;
  for (const e of m.events) {
    const type = SL_TYPE[e.event.replace(/\d+$/, '')];
    if (!type) throw new Error(`unknown event ${e.event}`);
    const frame = prev && prev.stateAfter === 'frozen' && type !== 'pause' ? prev.guestFrameAfter : (type === 'save' ? null : null);
    tl.confirm(e.event, e.t, tl.at(e.requestUtc), tl.at(e.ackUtc));
    const extra = {};
    if ((type === 'save' || type === 'load') && e.ack && e.ack.sha256) extra.sha256 = e.ack.sha256;
    list.push({ type, req: tl.at(e.requestUtc), ack: tl.at(e.ackUtc), frame, frameAfter: e.guestFrameAfter, extra });
    prev = e;
  }
  placeSaveLoad(tl, list);
  tl.remarks.push('"frame" is the frame the guest was frozen at after the previous command.');
  const v = m.videoSaveLoadCheck || {};
  const fi = v.frozenIntervalsIdentical || {};
  const save = firstOf(list, 'save'), r1 = firstOf(list, 'resume'), p1 = firstOf(list, 'pause'), load = firstOf(list, 'load'), r2 = firstOf(list, 'resume', 2), p2 = firstOf(list, 'pause', 2);
  tl.check('frozenBeforeSave', fi.before_save_to_resume1, 0, tSent(r1));
  tl.check('frozenBeforeLoad', fi.pause1_to_load, tDone(p1), tSent(load));
  tl.check('frozenAfterLoad', fi.load_to_resume2, tDone(load), tSent(r2));
  tl.check('frozenTail', fi.after_pause2, tDone(p2), tl.durationS);
  tl.check('pictureAfterRunOnDiffersFromSave', v.pictureAfterRunOnDiffersFromSave, tDone(p1));
  tl.check('pictureAfterLoadEqualsSave', v.pictureAfterLoadEqualsSave, tDone(load));
  tl.check('replayAfterLoadMatchesRunAfterSave', v.replayAfterLoadMatchesRunAfterSave, tSent(r2), tDone(p2));
  if (typeof m.registersRestoredLightCheck === 'boolean') {
    tl.check('registersRestoredLightCheck', m.registersRestoredLightCheck, tDone(load));
    tl.remarks.push('The register read after the load has no logged time; its check is shown at the load acknowledgement.');
  }
  void save;
}

/** gamecube / n64 / wii: "actions" with request/ack times and frames before/after. */
function convertSLActions(tl) {
  const { m } = tl;
  addSegments(tl);
  const list = m.actions.map(a => {
    const type = SL_TYPE[a.action];
    if (!type) throw new Error(`unknown action ${a.action}`);
    tl.confirm(a.action, a.t, tl.at(a.requestUtc), tl.at(a.ackUtc));
    return { type, req: tl.at(a.requestUtc), ack: tl.at(a.ackUtc), frame: a.guestFrameBefore, frameAfter: a.guestFrameAfter };
  });
  placeSaveLoad(tl, list);
  const v = m.videoSaveLoadCheck || {};
  const fs2 = v.frozenIntervalsStable || {};
  const save = firstOf(list, 'save'), r1 = firstOf(list, 'resume'), p1 = firstOf(list, 'pause'), load = firstOf(list, 'load'), r2 = firstOf(list, 'resume', 2), p2 = firstOf(list, 'pause', 2);
  tl.check('frozenBeforeSave', fs2.beforeSave, 0, tSent(save));
  tl.check('frozenBeforeLoad', fs2.midAfterPause, tDone(p1), tSent(load));
  tl.check('frozenAfterLoad', fs2.afterLoadBeforeResume, tDone(load), tSent(r2));
  tl.check('frozenTail', fs2.tail, tDone(p2), tl.durationS);
  tl.check('pictureJumpsBack', v.pictureJumpsBack, tSent(r2), tDone(p2));
  tl.check('sequenceAfterLoadRepeatsSequenceAfterSave', v.sequenceAfterLoadRepeatsSequenceAfterSave === true && v.foundInSameOrder === true, tSent(r2), tDone(p2));
  void r1;
}

/** ps1 / ps2 / psp: events with "tool" and request/ack times; the state file digest is known. */
function convertSLTool(tl) {
  const { m } = tl;
  addSegments(tl);
  const sha = m.stateFile && m.stateFile.sha256;
  const list = m.events.map(e => {
    const type = SL_TYPE[e.tool];
    if (!type) throw new Error(`unknown tool ${e.tool}`);
    tl.confirm(e.tag, e.t, tl.at(e.requestUtc), tl.at(e.ackUtc));
    const c = { type, req: tl.at(e.requestUtc), ack: tl.at(e.ackUtc), frame: e.guestFrameBefore, frameAfter: e.guestFrameAfter, extra: {} };
    if ((type === 'save' || type === 'load') && sha) c.extra.sha256 = sha;
    if (type === 'step') c.frames = e.guestFrameAfter - e.guestFrameBefore;
    return c;
  });
  placeSaveLoad(tl, list);
  const v = m.videoLoadCheck || {};
  const save = firstOf(list, 'save'), r1 = firstOf(list, 'resume'), p1 = firstOf(list, 'pause'), load = firstOf(list, 'load'), step = firstOf(list, 'step'), r2 = firstOf(list, 'resume', 2);
  tl.check('frozenBeforeSave', v.frozenBeforeSaveIdentical, 0, tSent(save));
  tl.check('frozenAfterSave', v.frozenAfterSaveIdentical, tDone(save), tSent(r1));
  tl.check('frozenBeforeLoad', v.pausedBeforeLoadIdenticalAfterSettle, tDone(p1), tSent(load));
  tl.check('pictureBeforeLoadDiffersFromSaved', v.pictureBeforeLoadDiffersFromSaved, tSent(load));
  tl.check('frozenAfterLoad', v.afterLoadIdenticalAfterSettle, tDone(load), tSent(step || r2));
  tl.check('afterLoadEqualsSavedPicture', v.afterLoadEqualsSavedPicture, tDone(load));
  tl.check('afterLoadPlusStepEqualsOriginalPictureAtSameFrame', v.afterLoadPlusStepEqualsOriginalPictureAtSameFrame, tDone(step));
  tl.check('continuationAfterLoadEqualsOriginal', v.continuationAfterLoadEqualsOriginal, tSent(r2), tl.durationS);
  if (m.guestStateCheck) tl.remarks.push('The register and memory comparison with the save point (guestStateCheck) was made after the recording and is not listed.');
  if (sha) tl.remarks.push('The save and load sha256 is the manifest\'s stateFile digest.');
}

/** psvita / wiiu: events keyed save/resume/pause/load with request/ack times and acks. */
function convertSLDict(tl) {
  const { m } = tl;
  addSegments(tl);
  const e = m.events;
  for (const [k, x] of Object.entries(e)) tl.confirm(k, x.t, tl.at(x.requestUtc), tl.at(x.ackUtc));
  const list = [
    { type: 'save', req: tl.at(e.save.requestUtc), ack: tl.at(e.save.ackUtc), frame: e.save.ack.frame, frameAfter: e.save.ack.frame, extra: { sha256: e.save.ack.sha256 } },
    { type: 'resume', req: tl.at(e.resume.requestUtc), ack: tl.at(e.resume.ackUtc), frame: e.resume.ack.frame },
    { type: 'pause', req: tl.at(e.pause.requestUtc), ack: tl.at(e.pause.ackUtc), frame: null, frameAfter: e.pause.ack.frame },
    { type: 'load', req: tl.at(e.load.requestUtc), ack: tl.at(e.load.ackUtc), frame: e.load.ack.frame_before, frameAfter: e.load.ack.frame, extra: { sha256: e.load.ack.sha256, restoredBy: e.load.ack.restored_by } },
  ];
  placeSaveLoad(tl, list);
  const [save, resume, pause, load] = list;
  const v = m.videoLoadCheck || {};
  tl.check('savedPointStill', v.savedPointStill, 0, tSent(resume));
  tl.check('frozenBeforeLoad', v.pausedStillAfterSettle, tDone(pause), tSent(load));
  tl.check('pausedDiffersFromSaved', v.pausedDiffersFromSaved, tSent(load));
  tl.check('pictureJumpsBack', v.pictureJumpsBack, tDone(load));
  tl.check('afterLoadStill', v.afterLoadStillAfterSettle, tDone(load), tl.durationS);
  const loaded = m.observations && m.observations.loaded;
  if (m.loadCheck && loaded) {
    const t = r3((loaded.host_ms - tl.origin) / 1000);
    if (!tl.check('loadIdenticalToSavedPoint', m.loadCheck.identical_to_saved_point, t)) {
      tl.dropped.pop();
      tl.remarks.push(`The state comparison with the save point (loadCheck, ${m.loadCheck.identical_to_saved_point ? 'identical' : 'NOT identical'}) was read ${r3(t - tl.durationS)} s after the clip ends, so it is not listed.`);
    }
  }
  void save;
}

// ---------------------------------------------------------------------------------------------------
// Dispatch, start state, completeness
// ---------------------------------------------------------------------------------------------------
function convert(column, platform, m) {
  const tl = new Timeline(column, platform, m);
  if (column === 'pause') convertPause(tl);
  else if (column === 'frameStep') convertFrameStep(tl);
  else if (column === 'restartReplay') {
    if (m.inputs) convertRRInputs(tl);
    else if (Array.isArray(m.events)) convertRREvents(tl);
    else if (m.runs) convertRRRuns(tl);
    else if (m.checkpoints) convertRRCheckpoints(tl);
    else if (m.movie) convertRRMovie(tl);
    else throw new Error('unknown restartReplay manifest variant');
  } else if (column === 'saveLoad') {
    if (Array.isArray(m.events) && m.events[0].action) convertSLAck(tl);
    else if (Array.isArray(m.events) && m.events[0].event) convertSLNamed(tl);
    else if (m.actions) convertSLActions(tl);
    else if (Array.isArray(m.events) && m.events[0].tool) convertSLTool(tl);
    else if (m.events && !Array.isArray(m.events)) convertSLDict(tl);
    else throw new Error('unknown saveLoad manifest variant');
  } else throw new Error(`unknown column ${column}`);

  const RANK = { state: 0, note: 1, pause: 2, resume: 2, step: 2, input: 2, save: 2, load: 2, restart: 2, seek: 2, check: 3 };
  const events = tl.events.map((e, i) => ({ e, i })).sort((a, b) => a.e.t - b.e.t || RANK[a.e.type] - RANK[b.e.type] || a.i - b.i).map(x => x.e);

  // Start: state of a segment that begins at 0; frame when the game is frozen at 0 and the first
  // command that knows its starting frame comes before anything that could move it.
  const firstState = events.find(e => e.type === 'state' && e.t === 0);
  const start = { frame: null, state: firstState ? firstState.state : null };
  if (start.state === 'frozen') {
    const first = events.find(e => ['pause', 'resume', 'step', 'input', 'save', 'load', 'restart', 'seek'].includes(e.type));
    const blocked = first && tl.commandNoteTimes.some(t => t <= first.t);
    if (first && !blocked && typeof first.frame === 'number') start.frame = first.frame;
    else if (first && !blocked && first.type === 'save' && typeof first.frameAfter === 'number') start.frame = first.frameAfter;
  }

  let completeness = tl.missing.length ? 'partial' : 'full';
  if (!events.some(e => !['state', 'note', 'check'].includes(e.type))) completeness = 'segments';
  const noteParts = [...tl.missing, ...tl.remarks];
  if (tl.dropped.length) noteParts.push(`Outside the clip and not listed: ${tl.dropped.join('; ')}.`);

  return {
    format: FORMAT,
    platform,
    feature: column,
    video: { file: m.video, ...(m.videoFallback ? { fallback: m.videoFallback } : {}), durationS: tl.durationS, fps: videoFps(m) },
    recordedUtc: m.recordedUtc ?? null,
    subject: subject(m),
    start,
    completeness,
    completenessNote: noteParts.length ? noteParts.join(' ') : null,
    source: 'manifest.json',
    events,
  };
}

// ---------------------------------------------------------------------------------------------------
// Validation against tools/proof-timeline.md
// ---------------------------------------------------------------------------------------------------
const STATES = ['running', 'frozen', 'loading', 'restarting'];
const COMMON = ['t', 'tEnd', 'waitedS', 'frame', 'frameAfter', 'type'];
const TYPES = {
  state: ['state'], pause: [], resume: [], step: ['frames', 'buttons'], input: ['action', 'buttons', 'frames'],
  save: ['sha256'], load: ['sha256', 'restoredBy'], restart: [], seek: ['target', 'checkpoint', 'framesRerun'],
  check: ['ok', 'what', 'whatEn', 'whatEs', 'sha256', 'requirement'], note: ['what', 'whatEn', 'whatEs'],
};
const REQUIREMENTS = {
  pause: ['pause', 'freeze', 'resume'], frameStep: ['exactStep', 'freeze', 'repeatSteps'],
  saveLoad: ['save', 'load', 'stateMatch', 'resume'], restartReplay: ['restart', 'allKeys', 'stateMatch', 'divergence'],
  timelineSeek: ['record', 'seekBoth', 'stateMatch', 'resume'], codeRerun: ['restore', 'patch', 'rerun', 'result'],
};
const isNum = x => typeof x === 'number' && Number.isFinite(x);
const isStr = x => typeof x === 'string' && x.length > 0;
const RUN_FIELDS = ['runId', 'singleRun', 'timeBase', 'clipWindow', 'runTimeline', 'receipt', 'master', 'logs'];
const hasRunBinding = doc => doc && RUN_FIELDS.some(key => Object.hasOwn(doc, key));

export function validate(tl, column, platform) {
  const errs = [];
  const need = (cond, msg) => { if (!cond) errs.push(msg); };
  need(tl && typeof tl === 'object', 'not an object');
  if (!tl || typeof tl !== 'object') return errs;
  const allowedTop = ['format', 'platform', 'feature', 'video', 'recordedUtc', 'subject', 'start', 'completeness', 'completenessNote', 'source', 'events'];
  if (hasRunBinding(tl)) allowedTop.push(...RUN_FIELDS);
  for (const k of Object.keys(tl)) need(allowedTop.includes(k), `unknown field "${k}"`);
  need(tl.format === FORMAT, 'format');
  need(tl.platform === platform, `platform is "${tl.platform}"`);
  need(tl.feature === column, `feature is "${tl.feature}"`);
  const v = tl.video || {};
  need(isStr(v.file), 'video.file');
  need(isNum(v.durationS) && v.durationS > 0, 'video.durationS');
  need(v.fps === null || (isNum(v.fps) && v.fps > 0), 'video.fps');
  need(tl.recordedUtc === null || !Number.isNaN(Date.parse(tl.recordedUtc)), 'recordedUtc');
  need(tl.subject && typeof tl.subject === 'object' && !Array.isArray(tl.subject), 'subject');
  need(tl.start && typeof tl.start === 'object', 'start');
  if (tl.start) {
    need(tl.start.frame === null || Number.isInteger(tl.start.frame), 'start.frame');
    need(tl.start.state === null || STATES.includes(tl.start.state), 'start.state');
  }
  need(['full', 'partial', 'segments'].includes(tl.completeness), 'completeness');
  need(tl.completenessNote === null || isStr(tl.completenessNote), 'completenessNote');
  if (tl.completeness !== 'full') need(isStr(tl.completenessNote), 'completenessNote must say what is missing');
  need(['manifest.json', 'recording'].includes(tl.source), 'source');
  need(Array.isArray(tl.events), 'events');
  const dur = v.durationS;
  let prevT = -Infinity;
  (Array.isArray(tl.events) ? tl.events : []).forEach((e, i) => {
    const at = `events[${i}]`;
    need(e && typeof e === 'object', `${at} not an object`);
    if (!e || typeof e !== 'object') return;
    need(Object.hasOwn(TYPES, e.type), `${at} unknown type "${e.type}"`);
    const allowed = [...COMMON, ...(TYPES[e.type] || []), ...(hasRunBinding(tl) ? ['sourceEventId', 'checkId'] : [])];
    for (const k of Object.keys(e)) need(allowed.includes(k), `${at} (${e.type}) unknown field "${k}"`);
    need(isNum(e.t), `${at} t`);
    need(e.t >= -TOLERANCE_S && e.t <= dur + TOLERANCE_S, `${at} t=${e.t} outside 0..${dur}`);
    need(e.t >= prevT, `${at} not sorted by t`);
    prevT = e.t;
    if (e.tEnd !== undefined) need(isNum(e.tEnd) && e.tEnd >= e.t && e.tEnd <= dur + TOLERANCE_S, `${at} tEnd`);
    if (e.waitedS !== undefined) need(isNum(e.waitedS) && e.waitedS >= 0, `${at} waitedS`);
    if (e.frame !== undefined) need(e.frame === null || Number.isInteger(e.frame), `${at} frame`);
    if (e.frameAfter !== undefined) need(Number.isInteger(e.frameAfter), `${at} frameAfter`);
    const hasButtons = () => need(Array.isArray(e.buttons) && e.buttons.every(b => isStr(b) && b === b.toLowerCase()), `${at} buttons`);
    switch (e.type) {
      case 'state': need(STATES.includes(e.state), `${at} state "${e.state}"`); need(isNum(e.tEnd), `${at} state without tEnd`); break;
      case 'step': need(e.frames === null || (Number.isInteger(e.frames) && e.frames > 0), `${at} frames`); hasButtons(); break;
      case 'input': need(['press', 'release', 'hold'].includes(e.action), `${at} action`); hasButtons(); need(e.buttons && e.buttons.length > 0, `${at} input without buttons`);
        if (e.frames !== undefined) need(Number.isInteger(e.frames) && e.frames > 0, `${at} frames`); break;
      case 'save': case 'load':
        if (e.sha256 !== undefined) need(/^[0-9a-f]{64}$/.test(e.sha256), `${at} sha256`);
        if (e.restoredBy !== undefined) need(isStr(e.restoredBy), `${at} restoredBy`); break;
      case 'check': need(typeof e.ok === 'boolean', `${at} ok`);
        if (e.requirement !== undefined) need(REQUIREMENTS[column]?.includes(e.requirement), `${at} requirement is not valid for ${column}`);
        if (e.sha256 !== undefined) need(/^[0-9a-f]{64}$/.test(e.sha256), `${at} sha256`);
      // fall through
      case 'note': for (const k of ['what', 'whatEn', 'whatEs']) need(isStr(e[k]), `${at} ${k}`); break;
      default: break;
    }
  });
  return errs;
}

// Kept separate from syntax validation so callers cannot confuse legacy format checks with evidence.
export function validateProofArtifacts({ manifest, timeline, column, platform, baseDir, policy, mediaProbe }) {
  const errors = validate(timeline, column, platform);
  if (!hasRunBinding(manifest) && !hasRunBinding(timeline)) return { errors, singleRun: false, policyValidated: false, fullApproval: false };
  const bound = validateRunBundle({ manifest, timeline, baseDir, policy, mediaProbe });
  errors.push(...bound.errors);
  return { ...bound, errors, singleRun: bound.singleRun && !errors.length, policyValidated: bound.policyValidated && !errors.length, fullApproval: bound.fullApproval && !errors.length };
}

// ---------------------------------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------------------------------
const serialize = obj => JSON.stringify(obj, null, 2) + '\n';
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
let policies;
const policyIndex = process.argv.indexOf('--policy');
if (policyIndex !== -1) {
  try {
    if (!process.argv[policyIndex + 1]) throw new Error('missing file after --policy');
    const supplied = readJson(process.argv[policyIndex + 1]);
    policies = Array.isArray(supplied) ? supplied : [supplied];
  } catch (e) { console.error(`FAIL policy: ${e.message}`); process.exit(1); }
}
let failures = 0, written = 0, unchanged = 0;
const summary = [];
for (const column of fs.readdirSync(PROOF).sort()) {
  const colDir = path.join(PROOF, column);
  if (!fs.statSync(colDir).isDirectory()) continue;
  for (const platform of fs.readdirSync(colDir).sort()) {
    const dir = path.join(colDir, platform);
    const manifestFile = path.join(dir, 'manifest.json');
    const outFile = path.join(dir, 'timeline.json');
    if (!fs.existsSync(manifestFile)) continue;
    const where = `${column}/${platform}`;
    let made;
    // A timeline written by the recording run itself is never regenerated; it is only validated.
    let manifest;
    try { manifest = readJson(manifestFile); } catch (e) { console.log(`FAIL     ${where}: manifest.json is not valid JSON`); failures++; continue; }
    let own;
    try { own = readJson(outFile); } catch { /* handled below if recording-owned */ }
    if (manifest.timelineSource === 'recording' || hasRunBinding(manifest) || hasRunBinding(own)) {
      if (!own) { console.log(`FAIL     ${where}: recorded timeline.json is missing or not valid JSON`); failures++; continue; }
      const policy = policies?.find(p => p.platform === platform && p.feature === column);
      const validation = validateProofArtifacts({ manifest, timeline: own, column, platform, baseDir: dir, policy });
      const errs = validation.errors;
      if (policies && !policy && (hasRunBinding(manifest) || hasRunBinding(own))) errs.push('no external policy for this platform/feature');
      if (own.source !== 'recording') errs.push('source is not "recording"');
      if (errs.length) { console.log(`FAIL     ${where}: ${errs.join('; ')}`); failures++; continue; }
      const counts = {};
      for (const e of own.events) counts[e.type] = (counts[e.type] || 0) + 1;
      const qualification = validation.singleRun ? (validation.fullApproval ? '; single-run policy verified' : '; single-run links valid, FEATURE POLICY NOT VERIFIED') : '';
      summary.push(`${own.completeness.padEnd(8)} ${where.padEnd(24)} ${Object.entries(counts).map(([k, n]) => `${k}:${n}`).join(' ')} (recorded${qualification})`);
      continue;
    }
    try { made = convert(column, platform, manifest); } catch (e) { console.log(`FAIL     ${where}: ${e.message}`); failures++; continue; }
    const text = serialize(made);
    if (checkOnly) {
      if (!fs.existsSync(outFile)) { console.log(`FAIL     ${where}: no timeline.json`); failures++; continue; }
      let existing;
      try { existing = readJson(outFile); } catch { console.log(`FAIL     ${where}: timeline.json is not valid JSON`); failures++; continue; }
      const errs = validate(existing, column, platform);
      if (errs.length) { console.log(`FAIL     ${where}: ${errs.join('; ')}`); failures++; continue; }
      if (fs.readFileSync(outFile, 'utf8') !== text) { console.log(`STALE    ${where}: differs from what the manifest gives now`); failures++; continue; }
    } else {
      const errs = validate(made, column, platform);
      if (errs.length) { console.log(`FAIL     ${where}: ${errs.join('; ')}`); failures++; continue; }
      if (fs.existsSync(outFile) && fs.readFileSync(outFile, 'utf8') === text) unchanged++;
      else { fs.writeFileSync(outFile, text); written++; }
    }
    const counts = {};
    for (const e of made.events) counts[e.type] = (counts[e.type] || 0) + 1;
    summary.push(`${made.completeness.padEnd(8)} ${where.padEnd(24)} ${Object.entries(counts).map(([k, n]) => `${k}:${n}`).join(' ')}`);
  }
}
for (const line of summary) console.log(line);
if (checkOnly) console.log(failures ? `${failures} problem(s)` : `all ${summary.length} timeline.json files are valid and current`);
else console.log(`${written} written, ${unchanged} unchanged${failures ? `, ${failures} failed` : ''}`);
process.exit(failures ? 1 : 0);
}
