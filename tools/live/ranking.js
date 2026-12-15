/* Full-scene OLED ranking. Scores and qualification semantics belong to the supplied model. */
(function (root) {
  'use strict';
  const ink = '#f0cf86', off = '#282119', background = '#100c15', muted = '#b29c72';
  const allLabels = ['PAUSE', 'FRAMES', 'SAVE/LOAD', 'REPLAY', 'TIMELINE', 'CODE'];
  const icons = [
    ['1100011','1100011','1100011','1100011','1100011','1100011','1100011'],
    ['1000011','1100011','1110011','1111011','1110011','1100011','1000011'],
    ['1111110','1010101','1011101','1000001','1011101','1010101','1111111'],
    ['0011100','0100010','1000001','1000000','1000100','0100110','0011111'],
    ['0000000','0101010','0101010','1111111','0101010','0101010','0000000'],
    ['0000000','0010100','0100010','1000001','0100010','0010100','0000000']
  ];
  const previous = new WeakMap(), spotlightPixels = new WeakMap();
  // Separate media element: switching scenes must not disturb the active proof or its saved time.
  function createTV(video, repaint = () => {}) {
    let current = '', visible = false, state = 'NO FOOTAGE YET';
    const change = value => { state = value; video.dataset.ready = String(value === 'PLAYING'); repaint(); };
    video.addEventListener('loadedmetadata', () => {
      const rate = Number.isFinite(video.duration) ? Math.max(1,video.duration/30) : 1;
      video.playbackRate = Math.min(16,rate);
      video.dataset.presentationRate = String(rate);
    });
    video.addEventListener('loadeddata', () => { change('PLAYING'); if (visible) video.play().catch(() => {}); });
    video.addEventListener('error', () => change('FOOTAGE UNAVAILABLE'));
    return {
      get status() { return state; },
      sync(box, highlights, active) {
        visible = Boolean(active && box);
        if (!visible) { video.pause(); return; }
        Object.assign(video.style, {left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
        const clip = highlights.find(item => item.target === box.platform);
        video.dataset.platform = box.platform;
        if ((clip?.clip || '') !== current) {
          current = clip?.clip || '';
          video.dataset.ready = 'false';
          state = current ? 'LOADING FOOTAGE' : 'NO FOOTAGE YET';
          if (current) video.src = current;
          else { video.removeAttribute('src'); video.load(); }
        }
        if (current && state === 'PLAYING' && video.paused) video.play().catch(() => {});
      }
    };
  }
  function scrollingRows(count, rowHeight, top, bottom, offset) {
    if (!count) return [];
    const scrolls = count * rowHeight > bottom - top;
    const position = scrolls ? ((offset % (count * rowHeight)) + count * rowHeight) % (count * rowHeight) : 0;
    const first = Math.floor(position / rowHeight), shift = position % rowHeight;
    return Array.from({length: Math.min(count, Math.ceil((bottom - top + shift) / rowHeight))}, (_, i) => ({
      rankIndex: (first + i) % count, top: top + i * rowHeight - shift, clipTop: top, clipBottom: bottom
    }));
  }
  // Each rank holds the spotlight for one 15 s slot of the current Ranking visit; a visit of
  // floor(visit / 15 s) slots covers #1..#N (capped by the ranking) and repeats while held.
  const spotlightSlotMs = 15000;
  function spotlightIndex(elapsedMs, visitMs, count) {
    if (!count) return -1;
    const slots = Math.max(1, Math.min(count, Math.floor((Number.isFinite(visitMs) ? visitMs : 0) / spotlightSlotMs)));
    const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
    return Math.floor(elapsed / spotlightSlotMs) % slots;
  }
  const average = values => values.length ? {
    score: values.reduce((sum, value) => sum + value.score, 0) / values.length,
    unknown: values.reduce((sum, value) => sum + value.unknown, 0) / values.length
  } : null;

  function draw(options) {
    const {panel, model, rasterText, smallText, platformPixels, platformShortNames = {},
      isPreview, checkpointSummary} = options;
    // Sorting is presentation only; preserve the model's scores, weights and tie ordering.
    const ranking = [...(options.ranking || [])].sort((a, b) => b.score - a.score);
    const scale = options.scale || 1, dpr = root.devicePixelRatio || 1, ratio = scale * dpr;
    const pitch = Math.max(2, Math.floor(3 * ratio)), pixel = Math.max(1, Math.round(pitch * 2 / 3));
    const width = Math.round(1280 * ratio), height = Math.round(720 * ratio);
    const columns = Math.floor(width / pitch), gridHeight = Math.floor(height / pitch) - (options.reservedRows || 0);
    const rows = Array.from({length: gridHeight}, () => Array(columns).fill(off));
    const bars = [], inspectButtons = [];
    const inspectSignature = JSON.stringify([ranking, options.scrollOffset, ratio, pitch]);
    const prior = previous.get(panel);
    const inspectContainer = root.document?.querySelector?.('#harness-inspect');
    const refreshInspect = isPreview && (prior?.inspectSignature !== inspectSignature || inspectContainer?.childElementCount === 0);
    const margin = 3, headerBottom = 0, contentTop = 17, footerTop = gridHeight - 25;
    const rowHeight = Math.max(22, Math.floor((footerTop - contentTop) / 8));
    const rankWidth = 15, logoLeft = 16, nameLeft = 50;
    const rankingRight = Math.round(columns * .7);
    const totalLeft = Math.round(rankingRight * .325), featureLeft = Math.round(rankingRight * .415);
    const labels = allLabels.slice(0, model.definitions?.length || allLabels.length);
    const cellWidth = (rankingRight - featureLeft - margin) / labels.length;
    const scrollOffset = Number.isFinite(options.scrollOffset) ? options.scrollOffset : 0;
    const entries = scrollingRows(ranking.length, rowHeight, contentTop, footerTop, scrollOffset);
    const spotlightRank = spotlightIndex(options.spotlightElapsedMs, options.rankingDurationMs, ranking.length);
    const put = (bitmap, left, top, color = ink, clipTop = 0, clipBottom = gridHeight) => {
      left = Math.floor(left); top = Math.floor(top);
      bitmap.forEach((line, dy) => {
        const y = top + dy;
        if (y < clipTop || y >= clipBottom || !rows[y]) return;
        for (let dx = 0; dx < line.length; dx++) {
          const x = left + dx;
          if (line[dx] === '1' && x >= 0 && x < columns) rows[y][x] = color;
        }
      });
    };
    const center = (bitmap, left, right, top, color = ink, clipTop, clipBottom) =>
      put(bitmap, left + Math.floor((right - left - bitmap[0].length) / 2), top, color, clipTop, clipBottom);
    const rule = (y, left = 0, right = columns, color = ink) => {
      if (rows[y]) rows[y].fill(color, Math.max(0, left), Math.min(columns, right));
    };
    const logoAt = (rgba, sourceWidth, sourceHeight, left, top, clipTop = 0, clipBottom = gridHeight, liftNeutral = false) => {
      if (!rgba) return;
      for (let y = 0; y < sourceHeight; y++) for (let x = 0; x < sourceWidth; x++) {
        if (top + y < clipTop || top + y >= clipBottom || !rows[top + y]) continue;
        const index = (y * sourceWidth + x) * 4, alpha = rgba[index + 3] / 255;
        if (!alpha || left + x < 0 || left + x >= columns) continue;
        let color = [rgba[index], rgba[index + 1], rgba[index + 2]];
        if (Math.max(...color) < (liftNeutral ? 180 : 100) && Math.max(...color) - Math.min(...color) < 40) color = [240, 207, 134];
        rows[top + y][left + x] = 'rgb(' + color.map((v, i) => Math.round(v * alpha + [40, 33, 25][i] * (1 - alpha))).join(',') + ')';
      }
    };
    const displayLabel = value => value ? model.label(value) : '--';
    const bar = (value, left, top, barWidth, barHeight = 2, clipTop = 0, clipBottom = gridHeight) => {
      bars.push({value, left, top, width: barWidth, height: barHeight, clipTop, clipBottom});
    };

    const overall = average(ranking);
    put(smallText('RANKING'), margin, 3);
    center(smallText('ESTIMATED PROGRESS'), nameLeft, rankingRight, 3, muted);
    center(smallText('NO'), 0, rankWidth, 10);
    put(smallText('PLATFORM'), nameLeft, 10);
    center(smallText('TOTAL'), totalLeft, featureLeft - 2, 10);
    const tableLabels = labels.length === 5 ? labels : ['PAUSE', 'FRAMES', 'SAVE', 'REPLAY', 'TIME', 'CODE'];
    tableLabels.forEach((label, index) => center(smallText(label), Math.floor(featureLeft + index * cellWidth), Math.floor(featureLeft + (index + 1) * cellWidth), 10));
    rule(contentTop - 2, 0, rankingRight, muted);

    entries.forEach(({rankIndex, top, clipTop, clipBottom}) => {
      const platform = ranking[rankIndex], middle = top + Math.floor((rowHeight - 7) / 2);
      if (!platform) return;
      center(smallText(String(rankIndex + 1)), 2, rankWidth, middle + 1, ink, clipTop, clipBottom);
      logoAt(platformPixels?.get(platform.id), 32, 18, logoLeft, top + Math.floor((rowHeight - 18) / 2), clipTop, clipBottom);
      const names = [...new Set([platform.name, ...(platformShortNames[platform.id] || []), platform.id.toUpperCase()])];
      const available = totalLeft - nameLeft - 4;
      let name = names.find(value => rasterText(value)[0].length <= available), font = rasterText;
      if (!name) { font = smallText; name = names.find(value => smallText(value)[0].length <= available) || platform.id.toUpperCase(); }
      put(font(name), nameLeft, middle + (font === smallText ? 1 : 0), ink, clipTop, clipBottom);
      center(rasterText(displayLabel(platform)), totalLeft, featureLeft - 2, top + 4, ink, clipTop, clipBottom);
      bar(platform, totalLeft + 3, top + 14, featureLeft - totalLeft - 8, 2, clipTop, clipBottom);
      labels.forEach((_, index) => {
        const feature = platform.features[index], left = Math.floor(featureLeft + index * cellWidth), right = Math.floor(featureLeft + (index + 1) * cellWidth);
        center(rasterText(displayLabel(feature)), left, right, top + 4, ink, clipTop, clipBottom);
        bar(feature, left + 5, top + 14, right - left - 10, 2, clipTop, clipBottom);
        if (refreshInspect && feature && checkpointSummary) {
          const button = root.document.createElement('span'), hitTop = Math.max(top + 2, clipTop), hitBottom = Math.min(top + rowHeight - 2, clipBottom);
          button.tabIndex = 0; button.className = 'checkpoint-inspect'; button.setAttribute('role', 'img');
          button.title = checkpointSummary(platform, feature); button.setAttribute('aria-label', button.title);
          button.dataset.platform = platform.id; button.dataset.feature = feature.id;
          Object.assign(button.style, {left: left * pitch / ratio + 'px', top: hitTop * pitch / ratio + 'px', width: (right - left) * pitch / ratio + 'px', height: Math.max(0, hitBottom - hitTop) * pitch / ratio + 'px'});
          if (hitBottom > hitTop) inspectButtons.push(button);
        }
      });
      const edge = top + rowHeight - 1;
      if (edge >= clipTop && edge < clipBottom) rule(edge, margin, rankingRight - margin, '#655237');
    });
    if (ranking.length) {
      for (const entry of entries.filter(row => row.rankIndex === spotlightRank)) {
        for (let inset = 0; inset < 2; inset++) {
          for (const y of [entry.top + inset, entry.top + rowHeight - 1 - inset]) {
            if (y >= contentTop && y < footerTop) rule(y, 0, rankingRight);
          }
          for (let y = Math.max(contentTop, entry.top); y < Math.min(footerTop, entry.top + rowHeight); y++) {
            rows[y][inset] = rows[y][rankingRight - 1 - inset] = ink;
          }
        }
      }
    } else {
      center(smallText('WAITING FOR PLATFORM DATA'), 0, rankingRight, contentTop + 24, muted);
    }
    for (let y = headerBottom + 1; y < footerTop; y++) rows[y][rankingRight] = ink;
    // The spotlight follows the sorted data (slot index into the current order), independently of table scrolling.
    const leader = ranking[spotlightRank], spotlightLeft = rankingRight + 5, spotlightRight = columns - 5;
    const nextFeature = leader?.features.find(feature => feature.next);
    const nextStep = nextFeature?.next;
    const paragraph = (text, top, color = ink) => {
      const lines = []; let line = '';
      for (const word of text.toUpperCase().split(/\s+/)) {
        const candidate = line ? line + ' ' + word : word;
        if (line && smallText(candidate)[0].length > spotlightRight - spotlightLeft) { lines.push(line); line = word; }
        else line = candidate;
      }
      if (line) lines.push(line);
      lines.forEach((value, i) => center(smallText(value), spotlightLeft, spotlightRight, top + i * 9, color));
      return top + lines.length * 9;
    };
    let tv = null;
    if (leader) {
      paragraph('#' + (spotlightRank + 1) + ' ' + leader.name + ' TV', 5);
      const tvTop = 27, tvBottom = 95;
      tv = {platform:leader.id,left:spotlightLeft*pitch/ratio,top:tvTop*pitch/ratio,
        width:(spotlightRight-spotlightLeft)*pitch/ratio,height:(tvBottom-tvTop)*pitch/ratio};
      if (options.tvStatus !== 'PLAYING') paragraph(options.tvStatus || 'NO FOOTAGE YET', 57, muted);
      const source = options.platformImages?.get(leader.id);
      const logoWidth = Math.floor((spotlightRight - spotlightLeft) * .66), logoHeight = 18;
      // Sample the original SVG/image at the exact OLED resolution of this display.
      if (source?.naturalWidth) {
        let samples = spotlightPixels.get(source);
        if (!samples) { samples = new Map(); spotlightPixels.set(source, samples); }
        const key = logoWidth + ':' + logoHeight;
        if (!samples.has(key)) {
          const sample = root.document.createElement('canvas'); sample.width = logoWidth; sample.height = logoHeight;
          const factor = Math.min(logoWidth / source.naturalWidth, logoHeight / source.naturalHeight);
          const w = Math.max(1, Math.round(source.naturalWidth * factor)), h = Math.max(1, Math.round(source.naturalHeight * factor));
          const context = sample.getContext('2d');
          context.drawImage(source, Math.floor((logoWidth-w)/2), Math.floor((logoHeight-h)/2), w, h);
          samples.set(key, context.getImageData(0,0,logoWidth,logoHeight).data);
        }
        logoAt(samples.get(key),logoWidth,logoHeight,spotlightLeft+Math.floor((spotlightRight-spotlightLeft-logoWidth)/2),tvBottom+3,0,gridHeight,true);
      }
      const scoreTop = tvBottom + 27;
      center(rasterText(displayLabel(leader)), spotlightLeft, spotlightRight, scoreTop);
      center(smallText('OVERALL PROGRESS'), spotlightLeft, spotlightRight, scoreTop + 11, muted);
      rule(scoreTop + 20, spotlightLeft, spotlightRight, muted);
      center(smallText(nextStep || !options.showVerified ? 'NEXT TARGET' : 'VERIFIED'), spotlightLeft, spotlightRight, scoreTop + 24, muted);
      if (nextStep) {
        const targetBottom = paragraph(nextFeature.label, scoreTop + 33);
        paragraph(nextStep.label, targetBottom + 2);
      } else if (options.showVerified) {
        paragraph(leader.verified + '/' + labels.length + ' THROUGH TIMELINE', scoreTop + 35);
      } else {
        paragraph('All checkpoints complete', scoreTop + 35);
      }
    }
    rule(footerTop);
    labels.forEach((label, index) => {
      const left = Math.floor(index * columns / labels.length), right = Math.floor((index + 1) * columns / labels.length);
      const text = smallText(label), group = 9 + text[0].length, start = left + Math.floor((right - left - group) / 2);
      put(icons[index], start, footerTop + 4); put(text, start + 9, footerTop + 5);
      const summary = average(ranking.map(platform => platform.features[index]).filter(Boolean));
      center(rasterText(displayLabel(summary)), left, right, footerTop + 15);
    });

    const resized = panel.width !== width || panel.height !== height;
    if (resized) { panel.width = width; panel.height = height; }
    panel.style.width = '1280px'; panel.style.height = '720px'; panel.style.translate = '0 0';
    const bounds = panel.getBoundingClientRect();
    const snap = coordinate => (Math.round(coordinate * dpr) / dpr - coordinate) / scale;
    panel.style.translate = snap(bounds.left) + 'px ' + snap(bounds.top) + 'px';
    const ctx = panel.getContext('2d'), cached = previous.get(panel);
    const full = resized || !cached || panel.dataset.scene !== 'ranking' || cached.pitch !== pitch || cached.rows.length !== rows.length;
    if (full) { ctx.fillStyle = background; ctx.fillRect(0, 0, width, height); }
    rows.forEach((line, y) => line.forEach((color, x) => {
      // Bars are repainted below; reset their former region when content scrolls.
      if (!full && cached.rows[y]?.[x] === color && !(y >= contentTop && y < footerTop)) return;
      ctx.fillStyle = background; ctx.fillRect(x * pitch, y * pitch, pitch, pitch);
      ctx.fillStyle = color; ctx.fillRect(x * pitch, y * pitch, pixel, pixel);
    }));
    bars.forEach(item => {
      const x = item.left * pitch, y = item.top * pitch, w = item.width * pitch, h = item.height * pitch - (pitch - pixel);
      if (w <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(0, item.clipTop * pitch, width, (item.clipBottom - item.clipTop) * pitch); ctx.clip();
      ctx.fillStyle = background; ctx.fillRect(x, y, w, h);
      const count = Math.floor(w / 3), active = Math.round(count * Math.max(0, Math.min(100, item.value?.score || 0)) / 100);
      for (let segment = 0; segment < count; segment++) {
        ctx.fillStyle = segment < active ? ink : '#655237';
        ctx.fillRect(x + segment * 3, y, 1, h);
      }
      ctx.restore();
    });
    previous.set(panel, {rows, pitch, inspectSignature});
    panel.dataset.scene = 'ranking'; panel.dataset.rankScroll = String(scrollOffset);
    panel.dataset.visibleRanks = entries.map(entry => entry.rankIndex + 1).join(',');
    panel.dataset.overallProgress = overall ? String(overall.score) : '';
    panel.dataset.rankingWidth = String(rankingRight * pitch);
    panel.dataset.leader = ranking[0]?.id || '';
    panel.dataset.spotlight = leader?.id || '';
    panel.dataset.spotlightRank = leader ? String(spotlightRank + 1) : '';
    panel.dataset.nextTarget = nextStep ? nextFeature.label + ': ' + nextStep.label : '';
    panel.setAttribute('aria-label', 'Helworks ranking. Overall progress ' + displayLabel(overall) + '. ' + ranking.map((platform, index) => (index + 1) + '. ' + platform.name + ' ' + displayLabel(platform) + '; ' + platform.features.map((feature, i) => labels[i] + ' ' + displayLabel(feature)).join(', ')).join('. '));
    return {tv,scrollEnabled: ranking.length * rowHeight > footerTop - contentTop, scrollStep: rowHeight, inspectButtons: refreshInspect ? inspectButtons : undefined};
  }
  // The shared canvas can be painted by another scene between ranking frames.
  const invalidate = panel => previous.delete(panel);
  root.HELWORKS_RANKING = Object.freeze({draw, invalidate, createTV, spotlightIndex});
})(typeof window === 'undefined' ? globalThis : window);
