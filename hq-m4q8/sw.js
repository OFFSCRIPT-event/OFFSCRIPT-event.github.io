// OFFSCRIPT HQ: the page itself always comes fresh from the network when online (so updates show at once),
// the cached copy is only the fallback without signal. Icons and manifest are served from the cache.
// The guest list data (Apps Script) always goes to the network.
const CACHE = 'hq-v15';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './logo.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/hq-m4q8/f/') > -1) return;   // f/ = Dateien der Karten: immer frisch, nicht im App-Cache
  const page = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html');
  e.respondWith(caches.open(CACHE).then(async c => {
    if (page) {
      try { const r = await fetch(e.request, { cache: 'no-store' }); if (r.ok) c.put('./index.html', r.clone()); return r; }
      catch (err) { return (await c.match('./index.html')) || (await c.match('./')); }
    }
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
