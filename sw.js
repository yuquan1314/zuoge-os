const CACHE_PREFIX = 'zuoge-os-v';
const CACHE_NAME = 'zuoge-os-v7.0.3';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=7.0.3',
  './app.js?v=7.0.3',
  './manifest.webmanifest?v=7.0.3',
  './icons/icon-192.png?v=7.0.3',
  './icons/icon-512.png?v=7.0.3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((url) =>
          fetch(url, { cache: 'no-cache' }).then(resp => {
            if (!resp.ok) throw new Error(`Cannot cache ${url}: ${resp.status}`);
            return cache.put(url, resp);
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first + no-cache：绕过 GitHub Pages 10 分钟 HTTP 缓存，有网秒拉最新版，断网回退缓存
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  event.respondWith(
    fetch(new Request(event.request.url, { cache: 'no-cache' }))
      .then((resp) => {
        if (resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      })
      .catch(() => caches.open(CACHE_NAME).then(cache => cache.match(event.request, { ignoreSearch: true })))
  );
});
