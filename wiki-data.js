// Public wiki adapter. Load catalog.js first. No tracker/ranking DOM initialization.
(() => {
  'use strict';

  // tracker.js order, family, type, Demo Disc observation, score / 5, display override.
  const platformInfo = {
    "ps1": ["Sony","console","Menu em execução",3,null],
    "ps2": ["Sony","console","Menu e cena no emulador",4,null],
    "ps3": ["Sony","console","Menu e cena no emulador",4,null],
    "psp": ["Sony","console","Menu e cena no emulador",4,"PSP"],
    "psvita": ["Sony","console","Menu e cena no emulador",4,null],
    "snes": ["Nintendo","console","Menu em execução",3,null],
    "n64": ["Nintendo","console","Menu e cena no emulador",4,null],
    "gamecube": ["Nintendo","console","Menu e cena no emulador",4,null],
    "wii": ["Nintendo","console","Menu e cena no emulador",4,null],
    "wiiu": ["Nintendo","console","Menu e cena no emulador",4,null],
    "ds": ["Nintendo","console","Menu no emulador",3,null],
    "3ds": ["Nintendo","console","Menu no emulador",3,null],
    "switch": ["Nintendo","console","Boot e splash no emulador",2,null],
    "xbox": ["Microsoft","console","Menu e cena no emulador",4,null],
    "x360": ["Microsoft","console","Menu e cena no emulador",4,null],
    "windows": ["Microsoft","other","Cenas renderizadas",4,"Windows · DirectX"],
    "windows-vulkan": ["Microsoft","other","",null,"Windows · Vulkan"],
    "dc": ["Sega","console","Menu e cena no emulador",4,null],
    "webgpu": ["Outros","other","Interação documentada",5,"Web · WebGPU"],
    "linux": ["Outros","other","Interação documentada",5,"Linux · Vulkan"],
    "apple": ["Outros","other","Interação no macOS",5,"Apple · Metal"],
    "android": ["Outros","other","",null,null]
  };
  const names = {
    pause: 'Pausa', frameStep: 'Frames', saveLoad: 'Save / load', restartReplay: 'Replay',
    timelineSeek: 'Timeline', codeRerun: 'Código', gpuTracing: 'GPU Tracing',
    input: 'Controle de entrada', memoryRead: 'Leitura de memória', memoryWrite: 'Escrita de memória',
    crossProcessRestore: 'Restaurar em outro processo', hotReload: 'Hot reload'
  };
  const ranked = new Set(['pause','frameStep','saveLoad','restartReplay','timelineSeek']);

  // Only the remaining partial estimates published in ranking.js for this catalog revision.
  // Never use a score to infer verification. Unknown progress remains null.
  const estimates = {
    "ps3/restartReplay": ["experimental","Owned identity-bound restart/replay implementation and source-body regressions exist internally, but public save/load is disabled and no general restart service is admitted. This is not current public support.",10],
    "windows/restartReplay": ["experimental","Fresh launch can play frame-indexed keyboard snapshots; no full-state or I/O replay contract.",10]
  };

  // Compact index of tracked public receipt.json records for this version of harnesses.json.
  // Each row is [runId, date, passed, total]. The public summary is the catalog scope.
  // A changed catalog revision reads its own receipts instead of reusing stale run IDs.
  const revision = '2026-12-17T03:36:36.249Z';
  const receipts = {
    "ps1/pause": ["ps1-pause-20261209-r2","2026-12-09",55,55],
    "ps1/frameStep": ["ps1-frames-v2-full-20261213-r1","2026-12-13",83,83],
    "ps1/saveLoad": ["ps1-saveload-v4-full-20261213-r1","2026-12-13",79,79],
    "ps1/restartReplay": ["ps1-replay-v3-full-20261213-r1","2026-12-13",229,229],
    "ps1/timelineSeek": ["ps1-timeline-full-20261213-r2","2026-12-13",67,67],
    "ps1/codeRerun": ["ps1-code-20261216-r1","2026-12-16",47,47],
    "ps2/pause": ["ps2-pause-full-20261214-r1","2026-12-14",48,48],
    "ps2/frameStep": ["ps2-frames-full-20261214-r1","2026-12-14",38,38],
    "ps2/saveLoad": ["ps2-saveload-full-20261214-r1","2026-12-14",63,63],
    "ps2/restartReplay": ["ps2-replay-full-20261214-r1","2026-12-14",62,62],
    "ps2/timelineSeek": ["ps2-timeline-full-20261214-r1","2026-12-14",55,55],
    "ps2/codeRerun": ["ps2-code-20261216-r2","2026-12-16",43,43],
    "ps3/pause": ["launch-01ma0s88815n5956tq3excjekh","2026-12-17",48,48],
    "ps3/frameStep": ["launch-01ma0rn30cac8q8s4qn39jcqya","2026-12-17",40,40],
    "psp/pause": ["psp-pause-full-20261209-r1","2026-12-09",44,44],
    "psp/frameStep": ["psp-frames-full-20261209-r5","2026-12-10",84,84],
    "psp/saveLoad": ["psp-saveload-v2-full-20261213-r1","2026-12-13",87,87],
    "psp/restartReplay": ["psp-replay-v2-full-20261213-r1","2026-12-13",169,169],
    "psp/timelineSeek": ["psp-timeline-v1-full-20261212-r1","2026-12-13",66,66],
    "psp/codeRerun": ["psp-code-20261216-r1","2026-12-16",43,43],
    "psvita/pause": [null,"2026-12-07",28,28],
    "psvita/frameStep": [null,"2026-12-07",37,37],
    "psvita/saveLoad": [null,"2026-12-07",18,18],
    "psvita/restartReplay": [null,"2026-12-07",10,10],
    "snes/pause": ["snes-pause-full-20261214-r2","2026-12-14",49,49],
    "snes/frameStep": ["snes-frames-full-20261214-r1","2026-12-14",50,50],
    "snes/saveLoad": ["snes-saveload-full-20261214-r1","2026-12-14",57,57],
    "snes/restartReplay": ["snes-replay-full-20261214-r1","2026-12-14",82,82],
    "snes/timelineSeek": ["snes-timeline-full-20261214-r2","2026-12-14",80,80],
    "n64/pause": ["n64-pause-full-20261210-r2","2026-12-10",44,44],
    "n64/frameStep": ["n64-frames-full-present-20261210-r2","2026-12-11",84,84],
    "n64/saveLoad": ["n64-saveload-full-20261212-r2","2026-12-12",69,69],
    "n64/restartReplay": ["n64-replay-full-20261212-r1","2026-12-12",219,219],
    "n64/timelineSeek": ["n64-timeline-full-20261212-r3","2026-12-13",65,65],
    "n64/codeRerun": ["n64-code-20261216-r1","2026-12-16",43,43],
    "gamecube/pause": ["gamecube-pause-full-20261210-r1","2026-12-11",44,44],
    "gamecube/frameStep": ["gamecube-frames-full-20261210-r3","2026-12-11",84,84],
    "gamecube/saveLoad": ["gamecube-saveload-recapture-full-20261213-r1","2026-12-13",64,64],
    "gamecube/restartReplay": ["gamecube-replay-recapture-full-20261213-r1","2026-12-13",202,202],
    "gamecube/timelineSeek": ["gamecube-timeline-full-20261212-r2","2026-12-13",64,64],
    "gamecube/codeRerun": ["gc-code-20261216-r1","2026-12-16",43,43],
    "wii/pause": ["wii-pause-full-20261209-r1","2026-12-09",44,44],
    "wii/frameStep": ["wii-frames-full-20261210-r1","2026-12-11",84,84],
    "wii/saveLoad": ["wii-saveload-full-20261211-r1","2026-12-11",69,69],
    "wii/restartReplay": ["wii-replay-full-20261213-r1","2026-12-13",193,193],
    "wii/timelineSeek": ["wii-timeline-full-20261212-r1","2026-12-13",69,69],
    "wiiu/pause": ["wiiu-pause-full-20261214-r1","2026-12-14",22,22],
    "wiiu/frameStep": ["wiiu-frames-full-20261214-r1","2026-12-14",59,59],
    "wiiu/saveLoad": ["wiiu-saveload-full-20261214-r1","2026-12-14",38,38],
    "wiiu/restartReplay": ["wiiu-replay-full-20261214-r1","2026-12-14",64,64],
    "wiiu/timelineSeek": ["wiiu-timeline-full-20261215-r1","2026-12-15",60,60],
    "ds/pause": ["ds-pause-full-r2","2026-12-12",49,49],
    "ds/frameStep": ["ds-frames-full-r1","2026-12-13",91,91],
    "ds/saveLoad": ["ds-saveload-full-r1","2026-12-13",60,60],
    "ds/restartReplay": ["ds12-full-r1","2026-12-14",124,124],
    "ds/timelineSeek": ["dst-full-r1","2026-12-14",72,72],
    "ds/codeRerun": ["ds-code-20261216-r1","2026-12-16",43,43],
    "3ds/pause": [null,"2026-12-07",43,43],
    "3ds/frameStep": [null,"2026-12-07",74,74],
    "3ds/saveLoad": [null,"2026-12-07",29,29],
    "3ds/restartReplay": [null,"2026-12-07",11,11],
    "switch/pause": [null,"2026-12-07",31,31],
    "xbox/pause": ["xb-full1","2026-12-14",48,48],
    "xbox/frameStep": ["xb-pair-full-20261215-161202","2026-12-15",181,181],
    "xbox/saveLoad": ["xb-save-full-20261216-163339","2026-12-16",38,38],
    "xbox/restartReplay": ["xbox-replay-20261216-r4","2026-12-16",100,100],
    "xbox/timelineSeek": ["xbox-timeline-20261216-r2","2026-12-16",20,20],
    "xbox/codeRerun": ["xbox-code-20261216-r1","2026-12-16",43,43],
    "x360/pause": ["launch-01ma0ywkh536pnx4jsdaqh9qxz","2026-12-17",52,52],
    "x360/frameStep": ["framesproof-d678ece4-a204-4a75-89a7-73ee7b19c7c3","2026-12-17",41,41],
    "x360/saveLoad": [null,"2026-12-07",17,17],
    "x360/restartReplay": [null,"2026-12-07",9,9],
    "x360/timelineSeek": [null,"2026-12-08",63,63],
    "windows/pause": [null,"2026-12-07",79,79],
    "dc/pause": ["dc-pause-full-20261214-1","2026-12-14",48,48],
    "dc/frameStep": ["dc-frames-full-20261214-1","2026-12-14",37,37],
    "dc/saveLoad": ["dc-saveload-full-20261214-1","2026-12-14",62,62],
    "dc/restartReplay": ["dc-replay-full-20261214-1","2026-12-14",146,146],
    "dc/timelineSeek": ["dc-timeline-full-20261214-1","2026-12-14",54,54],
    "dc/codeRerun": ["dc-code-20261216-r2","2026-12-16",43,43],
    "webgpu/pause": [null,"2026-12-07",41,41],
    "linux/pause": [null,"2026-12-07",39,39],
    "android/pause": [null,"2026-12-08",40,40]
  };

  async function json(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Falha ao carregar ' + url + ' (' + response.status + ')');
    return response.json();
  }

  async function evidence(platform, feature, capability, current) {
    const verified = capability.status === 'verified';
    if (!verified && capability.status !== 'legacy') return null;
    const dir = 'data/proof/' + encodeURIComponent(feature) + '/' + encodeURIComponent(platform) + '/';
    const receiptUrl = dir + 'receipt.json';
    const manifestUrl = dir + 'manifest.json';
    const cached = current && receipts[platform + '/' + feature];
    let summary = capability.scope;
    let details = cached;
    if (!cached || verified !== Boolean(cached[0])) {
      try {
        const [receipt, manifest] = await Promise.all([json(receiptUrl),json(manifestUrl)]);
        // The earliest public Pause manifests omit feature. Their receipts still identify it.
        const oldPause = !verified && feature === 'pause' && manifest.feature === undefined;
        if (receipt.platform !== platform || receipt.feature !== feature ||
          manifest.platform !== platform || (!oldPause && manifest.feature !== feature)
          || manifest.video !== 'clip.mp4' || manifest.videoFallback !== 'clip-h264.mp4') return null;
        const run = manifest.qualification || manifest.evidence;
        if (verified && (receipt.singleRun !== true || run?.singleRun !== true ||
          !receipt.runId || receipt.runId !== run.runId || receipt.total !== run.total ||
          receipt.passed !== run.passed || receipt.fullReceiptSha256 !== run.fullReceiptSha256)) return null;
        details = [receipt.runId || null, receipt.date, receipt.passed, receipt.total];
        summary = receipt.summary || summary;
      } catch {
        // The catalog remains usable when a public artifact is temporarily unavailable.
        return null;
      }
    }
    const [runId,date,passed,total] = details;
    if (verified && (!Number.isInteger(total) || total <= 0 || total !== passed)) return null;
    return {receiptUrl,manifestUrl,timelineUrl:dir+'timeline.json',videoUrl:dir+'clip.mp4',
      fallbackUrl:dir+'clip-h264.mp4',runId,date,passed,total,summary,singleRun:verified};
  }

  async function load() {
    const catalog = window.HELWORKS_CATALOG;
    if (!Array.isArray(catalog)) throw new Error('Carregue catalog.js antes da wiki.');
    const [data,demo] = await Promise.all([json('data/harnesses.json'),
      window.HELWORKS_DEMO || json('data/demodisc.json')]);
    const current = data.updatedAt === revision;
    const harnesses = new Map(data.platforms.map(p => [p.platform,p]));
    const demos = new Map(demo.platforms.map(d => [d.id,d]));
    const order = new Map(Object.keys(platformInfo).map((id,i) => [id,i]));
    const ids = [...new Set([...Object.keys(names), ...data.platforms.flatMap(
      p => Object.keys(p.capabilities || {}))])];
    const sorted = [...catalog].sort((a,b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
    return Promise.all(sorted.map(async item => {
      const id = item.id;
      const [family='Outros', kind='other', support, supportScore=null, display] = platformInfo[id] || [];
      const harness = harnesses.get(id) || {};
      const features = await Promise.all(ids.map(async key => {
        const c = harness.capabilities?.[key] || {};
        const rawStatus = c.status || 'unverified';
        const proof = await evidence(id,key,c,current);
        const approved = rawStatus === 'verified' && proof?.singleRun === true;
        const partial = ['supported','experimental','legacy','footage','verified'].includes(rawStatus);
        const status = approved ? 'aprovado' : partial ? 'parcial' : 'pendente';
        const estimate = current && estimates[id+'/'+key];
        let percent = null;
        if (approved) percent = 100;
        else if (rawStatus === 'unsupported' && ranked.has(key)) percent = 0;
        else if (estimate && estimate[0] === rawStatus && estimate[1] === c.scopeEn) percent = estimate[2];
        return {id:key,name:names[key] || key,status,rawStatus,percent,scope:c.scope || '',
          source:c.source || '',proofUrl:proof?.fallbackUrl || null,proof};
      }));
      return {id,name:display || item.name,family,kind,backend:harness.harness || '',
        environment:harness.environment || '',notes:(harness.notes || []).join(' '),
        support:support || 'Aguardando aferição',supportScore,demo:demos.get(id) || null,
        features,featuresById:Object.fromEntries(features.map(f => [f.id,f]))};
    }));
  }

  window.HelworksWikiData = {load};
})();
