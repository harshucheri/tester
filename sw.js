/* Tester service worker.
   Network-first for everything. HTML and data.json are never cached: the app is judged
   off the live screen and a stale card is worse than no install.
   Only the install icons are cached, so the home-screen icon survives a cold start. */
const ICONS = 'tester-icons-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([ICONS]);
    const names = await caches.keys();
    await Promise.all(names.filter(n => !keep.has(n)).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (/\.(png|ico)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(ICONS);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req, { cache: 'no-store' });
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  // Everything else, including the page, data.json and app.js: always the network.
  event.respondWith(fetch(req, { cache: 'no-store' }));
});
