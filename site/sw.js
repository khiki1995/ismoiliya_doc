/* Offline support: precache the app shell + data, cache Google Fonts on first use. */
const VERSION = 'zr-v7';
const SHELL = [
  './', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'data/book.js', 'data/quran.js', 'data/tr-ru.js', 'data/tr-en.js', 'data/quiz.js',
  'img/compiler.jpg','img/fig-348.jpg','img/fig-351.jpg','img/fig-352.jpg','img/fig-355.jpg','img/fig-356.jpg','img/fig-359.jpg','img/fig-362.jpg','img/fig-366.jpg','img/fig-367.jpg','img/fig-370.jpg','img/fig-371.jpg','img/fig-382.jpg','img/fig-385.jpg','img/fig-386.jpg','img/fig-389.jpg','img/fig-390.jpg'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // fonts: cache-first
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // own files: network-first so updates arrive, cache as fallback
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(VERSION).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
