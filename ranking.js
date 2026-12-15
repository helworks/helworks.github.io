'use strict';

// Progress estimates describe work, independently of proof publication status.
const harnessCheckpointModel = (() => {
  const definitions = [
    {id:'pause',label:'Pause',short:'PAUSE',weight:1,steps:[
      ['command','Expose pause control','CONTROL',20],['freeze','Keep game state frozen','FREEZE',35],
      ['resume','Resume execution correctly','RESUME',25],['validate','Validate at boot, menu and scene','VALIDATE',20]]},
    {id:'frameStep',label:'Frames',short:'FRAMES',weight:2,steps:[
      ['counter','Observe guest frame boundaries','COUNTER',20],['step','Advance exactly the requested frames','STEP',40],
      ['halt','Return to a stable paused state','HALT',25],['validate','Validate repeated exact steps','VALIDATE',15]]},
    {id:'saveLoad',label:'Save / Load',short:'S/L',weight:3,steps:[
      ['capture','Capture the required machine state','CAPTURE',25],['restore','Restore the saved state','RESTORE',35],
      ['resume','Continue with the same result','RESUME',25],['validate','Validate with a reproducible test','VALIDATE',15]]},
    {id:'restartReplay',label:'Replay',short:'REPLAY',weight:3,steps:[
      ['restart','Restart from a controlled initial state','RESTART',20],['inputs','Prove every platform key in the same replay proof','ALL KEYS',30],
      ['match','Reach the same state again','MATCH',35],['validate','Validate repetition and divergence detection','VALIDATE',15]]},
    {id:'timelineSeek',label:'Timeline',short:'TIME',weight:4,steps:[
      ['record','Record recoverable execution points','RECORD',25],['seek','Seek forwards and backwards','SEEK',35],
      ['resume','Resume correctly from the selected point','RESUME',25],['validate','Validate state at multiple seek targets','VALIDATE',15]]},
    {id:'codeRerun',label:'Code',short:'CODE',weight:5,steps:[
      ['restore','Restore an earlier execution point','RESTORE',20],['patch','Apply changed game code safely','PATCH',35],
      ['rerun','Rerun from that point with changed code','RERUN',30],['validate','Validate the changed result reproducibly','VALIDATE',15]]}
  ].map(feature => ({...feature,steps:feature.steps.map(([id,label,short,weight])=>({id,label,short,weight}))}));
  function replayCoverage(coverage, source) {
    // One proof must contain the entire inventory. Never union different proofs.
    const normalize = key => typeof key === 'string' ? key.trim().toLowerCase() : '';
    const required = Array.isArray(coverage?.requiredKeys) ? coverage.requiredKeys.map(normalize) : [];
    if (!source || coverage?.proof !== source || typeof coverage?.inventoryEvidence!=='string' || !coverage.inventoryEvidence.trim() || !required.length || required.some(key=>!key) || new Set(required).size!==required.length) return null;
    const checks = Array.isArray(coverage.checks) ? coverage.checks : [];
    const proven = required.filter(key=>checks.some(check=>normalize(check.key)===key && check.proof===source && check.press===true && check.release===true && check.replayMatch===true && typeof check.evidence==='string' && check.evidence.trim()));
    return {required,proven,missing:required.filter(key=>!proven.includes(key)),completion:proven.length/required.length,proof:source};
  }
  function assessFeature(definition, capability = {}, review) {
    capability = capability && typeof capability === 'object' ? capability : {};
    // Reviewed source estimates expire when the underlying evidence changes.
    const matches = review && review.status === capability.status && review.source === capability.source && review.scopeEn === capability.scopeEn;
    const authored = capability.progress?.checkpoints;
    const entries = authored || (matches ? review.checkpoints : null);
    const proven = ['verified','footage'].includes(capability.status);
    const stale = !!review && !matches && !authored && !proven;
    const coverage = definition.id==='restartReplay' ? replayCoverage(capability.progress?.inputCoverage || (matches ? review.inputCoverage : null),capability.source) : null;
    const checkpoints = definition.steps.map(step => {
      const entry = entries?.[step.id];
      const valid = entry && Number.isFinite(entry.completion) && entry.completion >= 0 && entry.completion <= 1 && typeof entry.reason === 'string' && entry.reason.trim() && (entry.completion === 0 || (typeof entry.evidence === 'string' && entry.evidence.trim()));
      let completion = null, reason = stale ? 'Evidence changed; reassess this checkpoint.' : 'Not assessed from the available evidence.', basis = 'unassessed';
      if (valid) { completion=entry.completion; reason=entry.reason; basis='estimate'; }
      else if (!entries && proven) { completion=1; reason='Covered by the published feature qualification, within its documented scope.'; basis='qualified'; }
      else if (!entries && capability.status === 'unsupported') { completion=0; reason='The current audit reports this feature as unsupported.'; basis='pending'; }
      if (definition.id==='restartReplay' && step.id==='inputs') {
        completion = coverage ? Math.min(completion ?? 1,coverage.completion) : completion===0?0:null;
        reason = coverage ? coverage.proven.length+'/'+coverage.required.length+' keys proven in this single proof. Missing: '+(coverage.missing.join(', ')||'none')+'.' : 'Missing a reviewed full key inventory and per-key evidence from one proof. Different proofs cannot be combined.';
        basis = coverage ? 'key-coverage' : 'unassessed';
      }
      return {...step,completion,reason,basis,evidence:valid?entry.evidence||null:proven?capability.source||null:null};
    });
    const score = checkpoints.reduce((sum,step)=>sum+step.weight*(step.completion??0),0);
    const unknown = checkpoints.reduce((sum,step)=>sum+(step.completion===null?step.weight:0),0);
    const pending = Math.max(0,100-score-unknown);
    const next = checkpoints.find(step=>step.completion!==1) || null;
    return {...definition,status:capability.status||'unverified',scope:capability.scopeEn||'',checkpoints,score,unknown,pending,next,stale,coverage,publicationPending:capability.status==='footage'};
  }
  function platform(capabilities = {}, reviews = {}) {
    const features = definitions.map(feature=>assessFeature(feature,capabilities[feature.id],reviews[feature.id]));
    const totalWeight = definitions.reduce((sum,feature)=>sum+feature.weight,0);
    const score = features.reduce((sum,feature)=>sum+feature.score*feature.weight,0)/totalWeight;
    const unknown = features.reduce((sum,feature)=>sum+feature.unknown*feature.weight,0)/totalWeight;
    const unfinished = features.find(feature=>feature.next);
    const next = unfinished ? unfinished.short+': '+unfinished.next.short+(unfinished.next.completion===null?'?':'') : null;
    return {features,score,unknown,percent:Math.round(score),verified:features.filter(feature=>feature.status==='verified').length,next};
  }
  function label(value) {
    if (value.unknown >= 100-1e-8) return '--';
    return (value.score<100?Math.min(99,Math.round(value.score)):100)+'%';
  }
  return {definitions,assessFeature,platform,label,replayCoverage};
})();

const reviews = {
  "windows": {
    "restartReplay": {
      "status": "experimental",
      "source": "helengine-windows/src/platform/windows/win32/win32_input_replay.hpp:9-66 [sha256:49b2087cdcadad02913b0222ae2c71c0146c6479cc3e425a62d389b18b53ed52]; helengine-windows/src/platform/windows/win32/win32_input_bridge.cpp:123-134,164-178,234-243 [sha256:cbbbf2aa618122d211b5be98bc281c73d642e3d64df07d073466b44d320a7fec]; helengine-windows/tests/window_configuration_tests.cpp:121-139 [sha256:2f2cebb77e354361bd4fec2cfeb8b76796bc33e857d33259c3415b95e8478c3e]; helengine-windows/src/platform/windows/win32/win32_command_line_options.cpp:51-57,105-130 [sha256:fee526ba618029363354859cd229d3d4c88b793f731da1a4c7e1f8629f11ac3b]",
      "scopeEn": "Fresh launch can play frame-indexed keyboard snapshots; no full-state or I/O replay contract.",
      "checkpoints": {
        "restart": {
          "completion": 0.5,
          "reason": "Fresh-launch replay is implemented; equivalent controlled initial state is not established. Half of this checkpoint is estimated complete.",
          "evidence": "helengine-windows/src/platform/windows/win32/win32_input_replay.hpp:9-66 [sha256:49b2087cdcadad02913b0222ae2c71c0146c6479cc3e425a62d389b18b53ed52]; helengine-windows/src/platform/windows/win32/win32_input_bridge.cpp:123-134,164-178,234-243 [sha256:cbbbf2aa618122d211b5be98bc281c73d642e3d64df07d073466b44d320a7fec]; helengine-windows/tests/window_configuration_tests.cpp:121-139 [sha256:2f2cebb77e354361bd4fec2cfeb8b76796bc33e857d33259c3415b95e8478c3e]; helengine-windows/src/platform/windows/win32/win32_command_line_options.cpp:51-57,105-130 [sha256:fee526ba618029363354859cd229d3d4c88b793f731da1a4c7e1f8629f11ac3b]"
        },
        "inputs": {
          "completion": 0.5,
          "reason": "Frame-indexed keyboard replay exists; complete memory-write and I/O replay is not established. Half of this checkpoint is estimated complete.",
          "evidence": "helengine-windows/src/platform/windows/win32/win32_input_replay.hpp:9-66 [sha256:49b2087cdcadad02913b0222ae2c71c0146c6479cc3e425a62d389b18b53ed52]; helengine-windows/src/platform/windows/win32/win32_input_bridge.cpp:123-134,164-178,234-243 [sha256:cbbbf2aa618122d211b5be98bc281c73d642e3d64df07d073466b44d320a7fec]; helengine-windows/tests/window_configuration_tests.cpp:121-139 [sha256:2f2cebb77e354361bd4fec2cfeb8b76796bc33e857d33259c3415b95e8478c3e]; helengine-windows/src/platform/windows/win32/win32_command_line_options.cpp:51-57,105-130 [sha256:fee526ba618029363354859cd229d3d4c88b793f731da1a4c7e1f8629f11ac3b]"
        }
      }
    }
  },
  "ps3": {
    "restartReplay": {
      "status": "experimental",
      "source": "emucap/adapters/rpcs3/experimental/mcp_owned/experimental/native_replay.cpp:216-255,329-385; emucap/adapters/rpcs3/README.md:76-79",
      "scopeEn": "Owned identity-bound restart/replay implementation and source-body regressions exist internally, but public save/load is disabled and no general restart service is admitted. This is not current public support.",
      "checkpoints": {
        "restart": {
          "completion": 0.5,
          "reason": "An internal identity-bound restart implementation exists, but no general restart service is admitted. Integration remains; estimated halfway.",
          "evidence": "emucap/adapters/rpcs3/experimental/mcp_owned/experimental/native_replay.cpp:216-255,329-385; emucap/adapters/rpcs3/README.md:76-79"
        },
        "inputs": {
          "completion": 0.5,
          "reason": "Internal replay and source regressions exist, but public replay support and complete input coverage are not established. Estimated halfway.",
          "evidence": "emucap/adapters/rpcs3/experimental/mcp_owned/experimental/native_replay.cpp:216-255,329-385; emucap/adapters/rpcs3/README.md:76-79"
        }
      }
    },
    "frameStep": {
      "status": "supported",
      "source": "emucap/adapters/_common/emucap_producer.cpp:878-935",
      "scopeEn": "Presented RSX flips via pause-after-n-flips, not instructions or wall-clock frames. Requires an actual rendering path.",
      "checkpoints": {
        "counter": {
          "completion": 1,
          "reason": "The advertised implementation counts presented RSX flips; runtime qualification remains separate.",
          "evidence": "emucap/adapters/_common/emucap_producer.cpp:878-935"
        },
        "step": {
          "completion": 0.5,
          "reason": "Pause-after-N-flips is implemented, conditional on a real rendering path; exact-step runtime behavior still needs qualification. Estimated halfway.",
          "evidence": "emucap/adapters/_common/emucap_producer.cpp:878-935"
        },
        "validate": {
          "completion": 0,
          "reason": "No qualified reproducible frame-step run is reported.",
          "evidence": "emucap/adapters/_common/emucap_producer.cpp:878-935"
        }
      }
    }
  }
};

const platformPixels = new Map();
const platformImages = new Map(), platformSizedPixels = new Map();

const platformLogoWidth = 32, platformLogoHeight = 18;
const platformShortNames = {
  windows: ['Win DirectX', 'Win DX'], 'windows-vulkan': ['Win Vulkan'],
  psp: ['PSP'], psvita: ['PS Vita', 'Vita'], switch: ['Switch'], snes: ['SNES'],
  ps1: ['PlayStation 1', 'PS1'], ps2: ['PlayStation 2', 'PS2'], ps3: ['PlayStation 3', 'PS3'],
  n64: ['Nintendo 64', 'N64'], ds: ['Nintendo DS', 'DS'], '3ds': ['Nintendo 3DS', '3DS'],
  linux: ['Linux Vulkan', 'Linux VK'], apple: ['Apple Metal', 'Metal']
};
function loadPlatformLogos() {
  for (const [id, url] of Object.entries(window.HELWORKS_PLATFORM_LOGOS || {})) {
    const logo = new Image();
    logo.onload = () => {
      platformImages.set(id,logo);
      const sample = document.createElement('canvas');
      sample.width = platformLogoWidth;
      sample.height = platformLogoHeight;
      const ctx = sample.getContext('2d');
      const scale = Math.min((sample.width - 2) / logo.naturalWidth, (sample.height - 2) / logo.naturalHeight);
      const width = Math.max(1, Math.round(logo.naturalWidth * scale));
      const height = Math.max(1, Math.round(logo.naturalHeight * scale));
      ctx.drawImage(logo, Math.floor((sample.width - width) / 2), Math.floor((sample.height - height) / 2), width, height);
      platformPixels.set(id, ctx.getImageData(0, 0, sample.width, sample.height).data);
      fitScene();
    };
    logo.src = url;
  }
}

const glyphs = {
  '#': ['01010','01010','11111','01010','11111','01010','01010'],
  '%': ['11001','11001','00010','00100','01000','10011','10011'],
  G: ['01111','10000','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','10101','01010'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  q: ['00000','00000','01101','10011','01111','00001','00001'],
  x: ['00000','00000','10001','01010','00100','01010','10001'],
  z: ['00000','00000','11111','00010','00100','01000','11111'],
  '·': ['000','000','000','010','000','000','000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '?': ['01110','10001','00001','00010','00100','00000','00100'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  í: ['00010','00100','00000','01100','00100','00100','01110'],
  '.': ['000','000','000','000','000','010','010'],
  '(': ['001','010','100','100','100','010','001'],
  ')': ['100','010','001','001','001','010','100'],
  '−': ['00000','00000','00000','11111','00000','00000','00000'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  J: ['00111','00010','00010','00010','00010','10010','01100'],
  N: ['10001','11001','11001','10101','10011','10011','10001'],
  b: ['10000','10000','10110','11001','10001','10001','11110'],
  f: ['00110','01001','01000','11100','01000','01000','01000'],
  '/': ['00001','00001','00010','00100','01000','10000','10000'],
  c: ['00000','00000','01111','10000','10000','10000','01111'],
  p: ['00000','11110','10001','10001','11110','10000','10000'],
  v: ['00000','00000','10001','10001','10001','01010','00100'],
  ':': ['000','010','010','000','010','010','000'],
  a: ['00000','00000','01110','00001','01111','10001','01111'],
  d: ['00001','00001','01101','10011','10001','10001','01111'],
  g: ['00000','01111','10001','10001','01111','00001','01110'],
  i: ['00100','00000','01100','00100','00100','00100','01110'],
  j: ['00010','00000','00110','00010','00010','10010','01100'],
  m: ['00000','00000','11010','10101','10101','10101','10101'],
  n: ['00000','00000','11110','10001','10001','10001','10001'],
  t: ['00100','00100','11111','00100','00100','00100','00011'],
  u: ['00000','00000','10001','10001','10001','10011','01101'],
  y: ['00000','10001','10001','10001','01111','00001','01110'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00001','01110'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  h: ['10000','10000','10110','11001','10001','10001','10001'],
  e: ['00000','00000','01110','10001','11111','10000','01110'],
  l: ['01100','00100','00100','00100','00100','00100','01110'],
  w: ['00000','00000','10001','10001','10101','10101','01010'],
  o: ['00000','00000','01110','10001','10001','10001','01110'],
  r: ['00000','00000','10110','11001','10000','10000','10000'],
  k: ['10000','10000','10010','10100','11000','10100','10010'],
  s: ['00000','00000','01111','10000','01110','00001','11110'],
  ' ': Array(7).fill('000')
};
const rasterText = line => {
  const letters = Array.from(line, c => glyphs[c] || glyphs[c.normalize('NFD')[0]] || glyphs['?']);
  return Array.from({length: 7}, (_, y) => letters.map(g => g[y]).join('0'));
};
const compactGlyphs = {
  '#': ['101','111','101','111','101'],
  A: ['010','101','111','101','101'], B: ['110','101','110','101','110'],
  C: ['011','100','100','100','011'], D: ['110','101','101','101','110'],
  E: ['111','100','110','100','111'], F: ['111','100','110','100','100'],
  G: ['011','100','101','101','011'], H: ['101','101','111','101','101'],
  I: ['111','010','010','010','111'], J: ['001','001','001','101','010'],
  K: ['101','101','110','101','101'], L: ['100','100','100','100','111'],
  M: ['101','111','111','101','101'], N: ['101','111','111','111','101'],
  O: ['010','101','101','101','010'], P: ['110','101','110','100','100'],
  Q: ['010','101','101','011','001'], R: ['110','101','110','101','101'],
  S: ['011','100','010','001','110'], T: ['111','010','010','010','010'],
  U: ['101','101','101','101','111'], V: ['101','101','101','101','010'],
  W: ['101','101','111','111','101'], X: ['101','101','010','101','101'],
  Y: ['101','101','010','010','010'], Z: ['111','001','010','100','111'],
  '0': ['111','101','101','101','111'], '1': ['010','110','010','010','111'],
  '2': ['110','001','010','100','111'], '3': ['110','001','010','001','110'],
  '4': ['101','101','111','001','001'], '5': ['111','100','110','001','110'],
  '6': ['011','100','111','101','111'], '7': ['111','001','010','010','010'],
  '8': ['111','101','111','101','111'], '9': ['111','101','111','001','110'],
  '%': ['101','001','010','100','101'],
  ':': ['000','010','000','010','000'],
  ',': ['000','000','000','010','100'],
  '.': ['000','000','000','000','010'],
  '-': ['000','000','111','000','000'],
  '~': ['000','010','101','000','000'],
  '=': ['000','111','000','111','000'],
  '?': ['110','001','010','000','010'],
  '/': ['001','001','010','100','100'],
  '|': ['010','010','010','010','010'],
  '>': ['100','010','001','010','100'],
  ' ': ['000','000','000','000','000']
};
const smallText = value => {
  const letters = Array.from(value.toUpperCase(), c => compactGlyphs[c] || compactGlyphs[' ']);
  return Array.from({length: 5}, (_, y) => letters.map(g => g[y]).join('0'));
};

const board = document.querySelector('#board');
const panel = board.querySelector('canvas');
const video = board.querySelector('video');
const status = document.querySelector('#status');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const player = HELWORKS_RANKING.createTV(video, paint);
const priority = ['restartReplay', 'timelineSeek', 'saveLoad', 'frameStep', 'pause'];
let ranking = [], highlights = [], offset = 0, step = 1;
let elapsed = 0, lastTick = performance.now(), lastScroll = 0;
let paused = false, revision = null, loading = false;

function paint() {
  if (!ranking.length || document.hidden) return;
  // Keep the broadcast's 426-column grid even in small windows and at fractional zoom.
  const result = HELWORKS_RANKING.draw({
    panel, scale: 1 / (devicePixelRatio || 1), ranking, model: harnessCheckpointModel,
    rasterText, smallText, platformPixels, platformImages, platformShortNames,
    scrollOffset: offset, spotlightElapsedMs: elapsed, rankingDurationMs: 60000,
    tvStatus: player.status
  });
  step = result.scrollStep;
  player.sync(result.tv, highlights, true);
  if (paused || motion.matches) video.pause();
}

function fitScene() {
  board.style.setProperty('--scale', Math.min(innerWidth / 1280, innerHeight / 720));
  paint();
}

async function refresh() {
  if (loading || document.hidden) return;
  loading = true;
  try {
    const res = await fetch('data/harnesses.json', {cache: 'no-cache', signal: AbortSignal.timeout(15000)});
    if (!res.ok) throw new Error('Ranking unavailable');
    const data = await res.json();
    if (revision && revision === data.updatedAt) return;
    const capabilities = new Map(data.platforms.map(p => [p.platform, p.capabilities || {}]));
    if (!capabilities.size) throw new Error('Empty ranking');
    const clips = [];
    const rows = HELWORKS_CATALOG.map(({id, name}) => {
      const features = capabilities.get(id) || {};
      const key = priority.find(k => features[k]?.status === 'verified');
      if (key) clips.push({target: id, clip: 'data/proof/' + key + '/' + id + '/clip-h264.mp4?v=' + encodeURIComponent(data.updatedAt)});
      return {id, name, ...harnessCheckpointModel.platform(features, reviews[id])};
    });
    rows.sort((a,b) => b.score - a.score || b.verified - a.verified || a.name.localeCompare(b.name, 'en'));
    ranking = rows;
    highlights = clips;
    revision = data.updatedAt;
    status.hidden = true;
    paint();
  } catch (error) {
    if (!ranking.length) status.textContent = 'Unable to load ranking. Retrying…';
    console.warn('Ranking update failed', error);
  } finally {
    loading = false;
    clearTimeout(refresh.timer);
    refresh.timer = setTimeout(refresh, ranking.length ? 60000 : 5000);
  }
}

function tick() {
  const now = performance.now();
  const delta = now - lastTick;
  lastTick = now;
  if (document.hidden || paused || !ranking.length) return;
  elapsed += delta;
  if (elapsed - lastScroll < (motion.matches ? 4000 : 120)) return;
  lastScroll = elapsed;
  offset += motion.matches ? step : 1;
  paint();
}

function toggleFullscreen() {
  const request = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  request?.catch(() => {});
}
addEventListener('resize', fitScene);
addEventListener('dblclick', toggleFullscreen);
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyF') toggleFullscreen();
  if (e.code === 'Space') {
    e.preventDefault();
    paused = !paused;
    paint();
  }
});
document.addEventListener('visibilitychange', () => {
  lastTick = performance.now();
  if (document.hidden) video.pause();
  else { paint(); refresh(); }
});
fitScene();
loadPlatformLogos();
refresh();
setInterval(tick, 120);
