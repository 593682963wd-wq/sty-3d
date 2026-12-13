const CACHE_STATIC = 'sty-static-43bf7064ba';
const CACHE_SCENE = 'sty-scene-43bf7064ba';
const STATIC_ASSETS = ['./', './index.html', './manifest.json', './gunzip.min.js', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_STATIC).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_STATIC && k !== CACHE_SCENE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith('/scene.bin')) {
    event.respondWith(
      caches.open(CACHE_SCENE).then(async (cache) => {
        const cached = await cache.match('./scene.bin');
        if (cached) return cached;
        const resp = await fetch(req);
        if (resp && resp.ok) {
          cache.put('./scene.bin', resp.clone()).catch(() => {});
        }
        return resp;
      })
    );
    return;
  }

  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_STATIC).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match('./index.html'))
    );
  }
});
