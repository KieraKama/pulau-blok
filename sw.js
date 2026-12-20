// Pulau Blok offline helper: keeps a copy of the game so it opens without internet.
const CACHE = 'pulau-blok-4d32d214';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.indexOf('pulau-blok-') === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Newest game when online (gives up after 4 seconds); saved copy when offline.
    e.respondWith(new Promise(resolve => {
      let done = false;
      const fallback = () => { if (done) return; done = true; caches.match('./index.html').then(r => resolve(r || Response.error())); };
      const timer = setTimeout(fallback, 4000);
      fetch(req).then(res => {
        if (done) return;
        if (res && res.ok) { done = true; clearTimeout(timer); const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); resolve(res); }
        else { clearTimeout(timer); fallback(); }
      }).catch(() => { clearTimeout(timer); fallback(); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
