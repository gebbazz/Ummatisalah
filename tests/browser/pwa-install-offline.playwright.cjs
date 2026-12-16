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
  // Deliberately fail the actual transport rather than returning HTTP 503:
  // the service worker handles network errors by reading its cached app shell.
  const network = { unavailable: false, failed: new Set(), served: new Set() };
  const server = http.createServer((req, res) => {
    if (network.unavailable) {
      network.failed.add(req.url);
      req.socket.destroy();
      return;
    }
    network.served.add(req.url);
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
    server.listen(0, 'localhost', () => resolve({ server, network }));
  });
}

async function main() {
  const { server, network } = await startServer();
  const address = server.address();
  const origin = 'http://localhost:' + address.port;
  let browser, context;
  try {
    const launched = await launchProfile(playwright);
    browser = launched.browser;
    context = await browser.newContext({ viewport: launched.config.viewport, serviceWorkers: 'allow' });
    let page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    // Do not intercept same-origin traffic: it must reach the real service
    // worker, not the engine-specific Playwright routing layer.
    await context.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => route.abort());
    const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version;
    await context.addInitScript(currentVersion => {
      window.tailwind = window.tailwind || {};
      localStorage.setItem('ummahsalah_last_seen_app_version', currentVersion);
    }, version);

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
    // Initial clients.claim() triggers the application's deliberate
    // controllerchange reload. Use a fresh document after activation so the
    // installability checks cannot be interrupted by that first reload.
    await page.close();
    page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(origin + '/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });

    // Verify the actual document manifest link, HTTP metadata, and real
    // worker-installed cache independently. HTTP metadata checks use the
    // local fixture server directly, not an in-page fetch racing navigation.
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    assert.ok(manifestHref, 'app document declares its manifest');
    const manifestUrl = new URL(manifestHref, page.url());
    assert.equal(manifestUrl.origin, origin);
    const manifestResponse = await context.request.get(manifestUrl.href);
    assert.equal(manifestResponse.status(), 200);
    const manifest = await manifestResponse.json();
    const iconUrl = new URL(manifest.icons[0].src, manifestUrl);
    assert.equal(iconUrl.origin, origin);
    const iconResponse = await context.request.get(iconUrl.href);
    const cacheInfo = await page.evaluate(async href => ({
      names: await caches.keys(),
      manifestCached: !!(await caches.match(href)),
      controller: !!navigator.serviceWorker.controller
    }), manifestUrl.href);
    assert.equal(cacheInfo.controller, true);
    assert.equal(cacheInfo.manifestCached, true, 'worker cached required manifest');
    const pwa = {
      manifestStatus: manifestResponse.status(),
      startUrl: new URL(manifest.start_url, manifestUrl).href,
      scope: new URL(manifest.scope, manifestUrl).href,
      display: manifest.display,
      iconStatus: iconResponse.status(),
      iconType: iconResponse.headers()['content-type'] || '',
      cacheNames: cacheInfo.names
    };
    assert.equal(new URL(pwa.startUrl).origin, origin);
    assert.equal(new URL(pwa.scope).origin, origin);
    assert.equal(pwa.manifestStatus, 200);
    assert.equal(pwa.display, 'standalone');
    assert.ok(pwa.startUrl.startsWith(pwa.scope), 'manifest start_url stays inside manifest scope');
    assert.equal(pwa.iconStatus, 200, 'PWA icon is reachable');
    assert.match(pwa.iconType, /image\/jpeg|image\/png/);
    assert.ok(pwa.cacheNames.some(name => /^ummahsalah-v\d+-\d{8}/.test(name)), 'versioned app-shell cache is installed');
    console.log('PASS PWA online installability smoke: active worker, scoped standalone manifest, icon and versioned cache');

    // All engines: exercise real service-worker fallback during local origin
    // transport failure. Browser stays online; this is NOT airplane-mode proof.
    const outageUrl = new URL(pwa.startUrl);
    outageUrl.searchParams.set('rp190-outage', '1');
    assert.equal(await page.evaluate(async href => !!(await caches.match(href)), outageUrl.href), false,
      'outage navigation is not already cached by exact URL');
    network.unavailable = true;
    const outage = await page.goto(outageUrl.href, { waitUntil: 'domcontentloaded', timeout: 20000 });
    assert.ok(outage && outage.ok(), 'worker returns successful cached navigation');
    assert.ok(network.failed.has(outageUrl.pathname + outageUrl.search), 'origin transport actually failed for navigation');
    assert.match(await page.title(), /UmmahSalah/i, 'cached app shell opens during origin outage');
    const assertControlled = async () => {
      // Check the concrete active registration and controller together.
      // RP192 WebKit desktop rendered the cached shell but its ready promise
      // timed out; an active registration + matching controller is the state
      // we need, not a second readiness promise settlement on this navigation.
      // Return the exact successful observation. RP194 failed when a second
      // registration lookup disagreed with the preceding successful poll.
      // Do not weaken the active/controller checks; avoid splitting one
      // assertion across two separate browser observations.
      let handle;
      try {
        handle = await page.waitForFunction(async expectedScript => {
          const registration = await navigator.serviceWorker.getRegistration(location.href);
          const workerReady = !!registration?.active && registration.active.state === 'activated' &&
            registration.active.scriptURL === expectedScript;
          const controller = navigator.serviceWorker.controller?.scriptURL === expectedScript;
          return workerReady && controller ? { workerReady, controller, title: document.title } : false;
        }, registration.scriptURL, { timeout: 20000, polling: 250 });
      } catch (error) {
        throw new Error('Offline worker readiness deadline exceeded: ' + String(error));
      }
      const offline = await handle.jsonValue();
      await handle.dispose();
      assert.equal(offline.controller, true);
      assert.equal(offline.workerReady, true);
      assert.match(offline.title, /UmmahSalah/i);
    };
    await assertControlled();
    console.log('PASS PWA origin transport outage: uncached navigation served by cached app shell with active worker');

    network.unavailable = false;
    const recoveryUrl = new URL(pwa.startUrl);
    recoveryUrl.searchParams.set('rp190-recovery', '1');
    await page.goto(recoveryUrl.href, { waitUntil: 'domcontentloaded', timeout: 20000 });
    assert.match(await page.title(), /UmmahSalah/i);
    assert.ok(network.served.has(recoveryUrl.pathname + recoveryUrl.search), 'recovery navigation reached restored origin');
    await assertControlled();
    console.log('PASS PWA origin recovery: live origin reached and worker remains active');

    // Preserve Chromium's previously passing actual browser offline emulation.
    // Firefox and WebKit failed at the emulation navigation before reaching the
    // worker; their origin-outage coverage is reported separately, not as
    // equivalent to OS/device offline or browser-emulated offline acceptance.
    if (launched.config.engine === 'chromium') {
      await context.setOffline(true);
      await page.goto(pwa.startUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await assertControlled();
      console.log('PASS PWA Chromium browser offline emulation');
      await context.setOffline(false);
      await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
      assert.match(await page.title(), /UmmahSalah/i);
    } else {
      console.log('NOT TESTED: browser offline emulation for this engine; RP-189 failed, physical device acceptance required');
    }
    if (pageErrors.length) throw new Error('Browser page errors: ' + pageErrors.join(' | '));
    console.log('PASS PWA recovery checks');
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

