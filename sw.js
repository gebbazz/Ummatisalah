const CACHE = 'ummahsalah-v100-20261204';
const CORE = ['./', './index.html', './manifest.json', './version.json', './icon-512.jpg'];
const isAppShellCache = (name) => /^ummahsalah-v\d+-\d{8}(?:-\d{4})?$/.test(name);

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(CORE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names
          .filter((name) => name !== CACHE && isAppShellCache(name))
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isAppShellRequest =
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/manifest.json') ||
    url.pathname.endsWith('/version.json') ||
    url.pathname.endsWith('/icon-512.jpg');

  if (!isAppShellRequest) return;

  event.respondWith(
    fetch(new Request(event.request.url, { cache: 'no-store' }))
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) =>
        cached || (event.request.mode === 'navigate'
          ? caches.match('./index.html')
          : new Response('', { status: 503, statusText: 'Offline' }))
      ))
  );
});
