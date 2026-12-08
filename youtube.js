(async () => {
  const link = document.querySelector('#live-stream-link');
  if (!link) return;
  const response = await fetch('data/youtube.json', {cache: 'no-cache'});
  if (!response.ok) return;
  const {videoId} = await response.json();
  if (typeof videoId !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;

  link.href = 'https://www.youtube.com/watch?v=' + videoId;
  link.removeAttribute('aria-label');
  link.textContent = 'Assistir Live Stream!';
})().catch(() => {});
