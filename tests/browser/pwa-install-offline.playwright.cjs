'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');
const { launchProfile } = require('./rp187-browser-profile.cjs');

const ROOT = path.resolve(__dirname, '../..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/manifest+json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png'
};

function startServer() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const target = path.resolve(ROOT, '.' + pathname);
    if (!target.startsWith(ROOT + path.sep) && target !== ROOT) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const file = target === ROOT ? path.join(ROOT, 'index.html') : target;
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404).end('Not found');
        return;
      }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, 'localhost', () => resolve(server));
  });
}

async function main() {
  const server = await startServer();
  const address = server.address();
  const origin = 'http://localhost:' + address.port;
  let browser, context;
  try {
    const launched = await launchProfile(playwright);
    browser = launched.browser;
    context = await browser.newContext({ viewport: launched.config.viewport, serviceWorkers: 'allow' });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin ? route.continue() : route.abort();
    });
    await page.addInitScript(() => {
      window.tailwind = window.tailwind || {};
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.13-RP162');
    });

    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => 'serviceWorker' in navigator, null, { timeout: 10000 });
    // The application permits localhost on HTTP. Wait for actual registration
    // readiness with a finite deadline, not a potentially absent getRegistration().
    const registration = await page.evaluate(async () => {
      let timer;
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Service worker readiness deadline exceeded')), 20000); })
      ]).finally(() => clearTimeout(timer));
      if (!reg.active) throw new Error('Service worker is not active');
      return {
        scope: reg.scope,
        active: !!reg.active,
        scriptURL: reg.active?.scriptURL || '',
        controller: !!navigator.serviceWorker.controller
      };
    });
    assert.equal(registration.active, true, 'service worker becomes active');
    assert.match(registration.scriptURL, /\/sw\.js$/);
    assert.ok(registration.scope.startsWith(origin + '/'), 'worker scope is same-origin app scope');

    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
    const pwa = await page.evaluate(async () => {
      const manifestLink = document.querySelector('link[rel="manifest"]');
      const manifestUrl = new URL(manifestLink.href);
      const manifestResponse = await fetch(manifestUrl);
      const manifest = await manifestResponse.json();
      const iconUrl = new URL(manifest.icons[0].src, manifestUrl);
      const iconResponse = await fetch(iconUrl);
      const cacheNames = await caches.keys();
      return {
        manifestStatus: manifestResponse.status,
        manifestUrl: manifestUrl.href,
        startUrl: new URL(manifest.start_url, manifestUrl).href,
        scope: new URL(manifest.scope, manifestUrl).href,
        display: manifest.display,
        iconStatus: iconResponse.status,
        iconType: iconResponse.headers.get('content-type') || '',
        cacheNames
      };
    });
    assert.equal(pwa.manifestStatus, 200);
    assert.equal(pwa.display, 'standalone');
    assert.ok(pwa.startUrl.startsWith(pwa.scope), 'manifest start_url stays inside manifest scope');
    assert.equal(pwa.iconStatus, 200, 'PWA icon is reachable');
    assert.match(pwa.iconType, /image\/jpeg|image\/png/);
    assert.ok(pwa.cacheNames.some(name => /^ummahsalah-v\d+-\d{8}/.test(name)), 'versioned app-shell cache is installed');
    console.log('PASS PWA online installability smoke: active worker, scoped standalone manifest, icon and versioned cache');

    await context.setOffline(true);
    await page.goto(pwa.startUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
    assert.match(await page.title(), /UmmahSalah/i, 'cached app shell opens while offline');
    const offline = await page.evaluate(async () => {
      let timer;
      const ready = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Offline worker readiness deadline exceeded')), 20000); })
      ]).finally(() => clearTimeout(timer));
      return { controller: !!navigator.serviceWorker.controller, workerReady: !!ready.active, title: document.title };
    });
    assert.equal(offline.controller, true);
    assert.equal(offline.workerReady, true);
    assert.match(offline.title, /UmmahSalah/i);
    console.log('PASS PWA offline navigation: cached app shell opens with active service worker');

    await context.setOffline(false);
    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
    assert.match(await page.title(), /UmmahSalah/i);
    if (pageErrors.length) throw new Error('Browser page errors: ' + pageErrors.join(' | '));
    console.log('PASS PWA online recovery after offline navigation');
  } finally {
    if (context) await context.close();
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

