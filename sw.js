const CACHE = 'ummahsalah-v172-20261216';
const REQUIRED_CORE = ['./', './index.html', './manifest.json', './version.json', './assets/js/mosque-data-layer.js'];
const OPTIONAL_CORE = ['./icon-512.jpg'];
const isAppShellCache = (name) => /^ummahsalah-v\d+-\d{8}(?:-\d{4})?$/.test(name);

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

// Resolve notification links inside the installed app's scope, including GitHub Pages project sites.
function notificationTarget(requested) {
  const scope = new URL(self.registration.scope || '/', self.location.origin);
  const fallback = new URL('index.html', scope);
  try {
    // Older backend payloads used a root-relative index.html path.
    const value = typeof requested === 'string' ? requested : 'index.html';
    const legacy = value === '/index.html' || value.startsWith('/index.html?') || value.startsWith('/index.html#');
    const candidate = new URL(legacy ? value.slice(1) : value, scope);
    if (candidate.origin === scope.origin && candidate.pathname.startsWith(scope.pathname)) return candidate.href;
  } catch (error) {}
  return fallback.href;
}

// Background push delivery is handled by the browser even when no app page is open.
// A trusted server must send a compact JSON payload; this worker never schedules prayer times.
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let payload = {};
    try {
      if (event.data) {
        const parsed = event.data.json();
        payload = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      }
    } catch (error) {
      try { payload = { body: event.data ? event.data.text() : '' }; } catch (ignored) {}
    }

    const title = String(payload.title || 'UmmahSalah Prayer Reminder').slice(0, 100);
    const body = String(payload.body || 'A prayer reminder is ready.').slice(0, 240);
    const requestedUrl = typeof payload.url === 'string' ? payload.url : './index.html';
    const targetUrl = notificationTarget(requestedUrl);

    const tag = typeof payload.tag === 'string'
      ? payload.tag.slice(0, 120)
      : 'ummahsalah-prayer-reminder';
    await self.registration.showNotification(title, {
      body,
      tag,
      renotify: false,
      data: { url: targetUrl }
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const requested = event.notification && event.notification.data
      ? event.notification.data.url
      : './index.html';
    const targetUrl = notificationTarget(requested);

    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (typeof client.focus === 'function' && notificationTarget(client.url) === client.url) {
        if (client.url !== targetUrl && typeof client.navigate === 'function') {
          try { await client.navigate(targetUrl); } catch (error) {}
        }
        await client.focus();
        return;
      }
    }
    if (typeof self.clients.openWindow === 'function') {
      await self.clients.openWindow(targetUrl);
    }
  })());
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
    url.pathname.endsWith('/assets/js/mosque-data-layer.js') ||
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
