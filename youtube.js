(async () => {
  const response = await fetch('data/youtube.json', {cache: 'no-cache'});
  if (!response.ok) return;
  const {videoId} = await response.json();
  if (typeof videoId !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;

  const section = document.createElement('details');
  const summary = document.createElement('summary');
  const player = document.createElement('iframe');
  const watch = document.createElement('a');
  watch.href = 'https://www.youtube.com/watch?v=' + videoId;
  watch.textContent = 'Abrir no YouTube ↗';
  watch.target = '_blank';
  watch.rel = 'noopener noreferrer';
  section.className = 'youtube-live';
  summary.textContent = 'Assistir à transmissão · YouTube';
  player.title = 'Helworks Demo Disc Tracker · YouTube';
  player.allowFullscreen = true;
  player.allow = 'encrypted-media; picture-in-picture; fullscreen';
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  section.append(summary, watch);
  section.addEventListener('toggle', () => {
    if (section.open) {
      player.src = 'https://www.youtube-nocookie.com/embed/' + videoId;
      watch.before(player);
    } else {
      player.remove();
    }
  });
  document.querySelector('#platforms').before(section);
})().catch(() => {});
