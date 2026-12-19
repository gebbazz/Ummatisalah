'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const OLD_VERSION = '2026.12.13-RP161';
const NEW_VERSION = '2026.12.16-RP172';

function startServer() {
  const overrides = new Map();
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const target = path.resolve(ROOT, '.' + pathname);
    if (!target.startsWith(ROOT + path.sep) && target !== ROOT) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const file = target === ROOT ? path.join(ROOT, 'index.html') : target;
    const override = overrides.get(pathname) ?? (pathname === '/' ? overrides.get('/index.html') : undefined);
    const send = data => {
      const ext = path.extname(file);
      const types = {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.json': 'application/json',
        '.jpg': 'image/jpeg',
        '.png': 'image/png'
      };
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    };
    if (override !== undefined) return send(override);
    fs.readFile(file, (error, data) => {
      if (error) return res.writeHead(404).end('Not found');
      send(data);
    });
  });
  server.setOverride = (pathname, content) => overrides.set(pathname, content);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function configureRoutes(page) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'cdn.tailwindcss.com') {
      return route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: "window.tailwind = window.tailwind || {}; const style = document.createElement('style'); style.textContent = '.hidden{display:none!important}'; document.head.appendChild(style);"
      });
    }
    if (url.hostname === 'api.alquran.cloud') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ code: 200, status: 'OK', data: [] })
      });
    }
    return route.abort();
  });
}

async function waitForController(page) {
  await page.waitForFunction(async () => {
    if (!navigator.serviceWorker) return false;
    const registration = await navigator.serviceWorker.ready;
    return !!registration.active && !!navigator.serviceWorker.controller;
  }, null, { timeout: 20000 });
}

async function readState(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('salam_danmark_state_v1') || '{}'));
}

async function main() {
  const server = await startServer();
  const origin = 'http://localhost:' + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ummahsalah-rp129-profile-'));
  let context;

  const sourceIndex = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sourceWorker = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const sourceManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const sourceVersion = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const oldIndex = sourceIndex
    .replaceAll(NEW_VERSION, OLD_VERSION)
    .replaceAll('RP-172', 'RP-161')
    .replaceAll('RP172', 'RP161')
    .replaceAll('ummahsalah-v172-20261216', 'ummahsalah-v161-20261213');
  const oldWorker = sourceWorker.replaceAll('ummahsalah-v172-20261216', 'ummahsalah-v161-20261213');
  const oldManifest = {
    ...sourceManifest,
    version: OLD_VERSION,
    start_url: './index.html?source=bookmark&v=' + OLD_VERSION
  };
  const oldVersion = {
    ...sourceVersion,
    version: OLD_VERSION,
    restorePoint: 'RP-161',
    cache: 'ummahsalah-v161-20261213'
  };

  try {
    // Install and use the old release in a persistent browser profile.
    context = await chromium.launchPersistentContext(profile, {
      headless: true,
      viewport: { width: 390, height: 844 },
      args: ['--no-sandbox']
    });
    let page = context.pages()[0] || await context.newPage();
    await configureRoutes(page);
    await page.addInitScript(version => {
      localStorage.setItem('ummahsalah_last_seen_app_version', version);
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({
        activeTab: 'prayers',
        lang: 'en',
        quranBookmarks: [
          { num: '18', label: '18. Al-Kahf' },
          { type: 'verse', num: '1', ayah: '1', label: '1:1 Al-Fatihah' },
          { num: '2', label: '2. Al-Baqarah' }
        ]
      }));
    }, OLD_VERSION);
    server.setOverride('/index.html', oldIndex);
    server.setOverride('/sw.js', oldWorker);
    server.setOverride('/manifest.json', JSON.stringify(oldManifest));
    server.setOverride('/version.json', JSON.stringify(oldVersion));
    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
    await waitForController(page);
    const initialMeta = await page.locator('meta[name="app-version"]').getAttribute('content');
    assert.equal(initialMeta, OLD_VERSION);
    const initialState = await readState(page);
    assert.equal(initialState.quranBookmarks.length, 3);
    await context.close();
    context = null;
    console.log('PASS RP-161 persistent profile established with three saved Quran bookmarks');

    // Publish a simulated new release to the local test server only.
    const newIndex = sourceIndex;
    const newWorker = sourceWorker;
    const newManifest = sourceManifest;
    const newVersion = sourceVersion;

    // Reopen the same profile on the old version, then publish the new worker.
    context = await chromium.launchPersistentContext(profile, {
      headless: true,
      viewport: { width: 390, height: 844 },
      args: ['--no-sandbox']
    });
    page = context.pages()[0] || await context.newPage();
    await configureRoutes(page);
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
    await waitForController(page);
    assert.equal(await page.locator('meta[name="app-version"]').getAttribute('content'), OLD_VERSION);
    assert.equal((await readState(page)).quranBookmarks.length, 3);

    server.setOverride('/index.html', newIndex);
    server.setOverride('/sw.js', newWorker);
    server.setOverride('/manifest.json', JSON.stringify(newManifest));
    server.setOverride('/version.json', JSON.stringify(newVersion));

    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
    });

    await page.waitForFunction(version =>
      document.querySelector('meta[name="app-version"]')?.content === version,
      NEW_VERSION,
      { timeout: 25000 }
    );
    const announcement = page.locator('#ummahsalah-update-announcement');
    await announcement.waitFor({ state: 'visible', timeout: 15000 });
    assert.match(await announcement.innerText(), /UmmahSalah has been updated/);
    assert.match(await announcement.innerText(), new RegExp(NEW_VERSION.replaceAll('.', '\\.')));

    const afterUpdate = await page.evaluate(async () => ({
      state: JSON.parse(localStorage.getItem('salam_danmark_state_v1') || '{}'),
      lastSeen: localStorage.getItem('ummahsalah_last_seen_app_version'),
      caches: await caches.keys(),
      worker: (await navigator.serviceWorker.ready).active?.scriptURL || ''
    }));
    assert.equal(afterUpdate.lastSeen, NEW_VERSION);
    assert.equal(afterUpdate.state.quranBookmarks.length, 3, 'all Quran bookmarks survive service-worker update handover');
    assert.ok(afterUpdate.state.quranBookmarks.some(item => item.type === 'verse' && Number(item.num) === 1 && Number(item.ayah) === 1));
    assert.ok(afterUpdate.caches.includes('ummahsalah-v172-20261216'), 'new app-shell cache is installed');
    assert.ok(!afterUpdate.caches.includes('ummahsalah-v161-20261213'), 'old app-shell cache is retired after successful activation');
    assert.match(afterUpdate.worker, /\/sw\.js$/);
    await announcement.getByRole('button', { name: 'Continue to UmmahSalah' }).click();
    assert.deepEqual(pageErrors, []);
    console.log('PASS update handover: RP-172 announced, new worker/cache active, all chapter and verse bookmarks preserved');

    await context.close();
    context = null;

    // Close/reopen once more offline to prove the new release and user data persist.
    context = await chromium.launchPersistentContext(profile, {
      headless: true,
      viewport: { width: 390, height: 844 },
      args: ['--no-sandbox']
    });
    context.setOffline(true);
    page = context.pages()[0] || await context.newPage();
    await configureRoutes(page);
    page.on('pageerror', error => pageErrors.push('offline relaunch: ' + error.message));
    await page.goto(origin + '/index.html?source=bookmark&v=' + NEW_VERSION, {
      waitUntil: 'domcontentloaded',
      timeout: 20000
    });
    assert.match(await page.title(), /UmmahSalah/i);
    assert.equal(await page.locator('meta[name="app-version"]').getAttribute('content'), NEW_VERSION);
    const offlineState = await readState(page);
    assert.equal(offlineState.quranBookmarks.length, 3);
    assert.ok(offlineState.quranBookmarks.some(item => item.type === 'verse' && Number(item.ayah) === 1));
    assert.deepEqual(pageErrors, []);
    console.log('PASS RP-172 offline relaunch: updated app shell and all Quran bookmarks persist after profile restart');
  } finally {
    if (context) await context.close();
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
