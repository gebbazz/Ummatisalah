const CACHE = 'ummahsalah-v106-20261204';
const REQUIRED_CORE = ['./', './index.html', './manifest.json', './version.json'];
const OPTIONAL_CORE = ['./icon-512.jpg'];
const isAppShellCache = (name) => /^ummahsalah-v\\d+-\\d{8}(?:-\\d{4})?$/.test(name);

self.addEventListener('install', (event) => {
  // Do not replace a working offline app unless the new shell is safely cached.
  const installPromise = caches.open(CACHE).then(async (cache) => {
    await cache.addAll(REQUIRED_CORE.map((url) => new Request(url, { cache: 'reload' })));
    await Promise.all(OPTIONAL_CORE.map((url) =>
      cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
    ));
  });
  self.skipWaiting();
  event.waitUntil(installPromise);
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

  event.respondWith((async () => {
    try {
      const response = await fetch(new Request(event.request.url, { cache: 'no-store' }));
      if (response && response.ok) {
        try {
          const cache = await caches.open(CACHE);
          await cache.put(event.request, response.clone());
        } catch (cacheError) {
          // A cache write failure must not turn a successful network response into an error.
        }
      }
      return response;
    } catch (networkError) {
      const exactMatch = await caches.match(event.request);
      if (exactMatch) return exactMatch;
      if (event.request.mode === 'navigate') {
        const appShell = await caches.match('./index.html');
        if (appShell) return appShell;
      }
      return new Response('', { status: 503, statusText: 'Offline' });
    }
  })());
});
