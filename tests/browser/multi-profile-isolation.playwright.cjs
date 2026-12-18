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
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 200, status: 'OK', data: [] }) });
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

async function readProfile(page) {
  return page.evaluate(async () => ({
    state: JSON.parse(localStorage.getItem('salam_danmark_state_v1') || '{}'),
    lastSeen: localStorage.getItem('ummahsalah_last_seen_app_version'),
    caches: await caches.keys()
  }));
}

async function main() {
  const server = await startServer();
  const origin = 'http://localhost:' + server.address().port;
  const rootProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'ummahsalah-rp130-'));
  const profileA = path.join(rootProfile, 'profile-a');
  const profileB = path.join(rootProfile, 'profile-b');
  const contexts = [];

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
  server.setOverride('/index.html', oldIndex);
  server.setOverride('/sw.js', oldWorker);
  server.setOverride('/manifest.json', JSON.stringify(oldManifest));
  server.setOverride('/version.json', JSON.stringify(oldVersion));

  const profiles = [
    {
      id: 'A',
      path: profileA,
      bookmarks: [
        { num: '18', label: '18. Al-Kahf' },
        { type: 'verse', num: '1', ayah: '1', label: '1:1 Al-Fatihah' }
      ]
    },
    {
      id: 'B',
      path: profileB,
      bookmarks: [
        { num: '36', label: '36. Ya-Sin' },
        { type: 'verse', num: '36', ayah: '1', label: '36:1 Ya-Sin' }
      ]
    }
  ];

  try {
    // Establish two completely separate persistent browser profiles on RP-160.
    for (const profile of profiles) {
      const context = await chromium.launchPersistentContext(profile.path, {
        headless: true,
        viewport: { width: 390, height: 844 },
        args: ['--no-sandbox']
      });
      contexts.push(context);
      const page = context.pages()[0] || await context.newPage();
      await configureRoutes(page);
      await page.addInitScript(({ version, bookmarks }) => {
        localStorage.setItem('ummahsalah_last_seen_app_version', version);
        localStorage.setItem('salam_danmark_state_v1', JSON.stringify({
          activeTab: 'prayers',
          lang: 'en',
          quranBookmarks: bookmarks
        }));
      }, { version: OLD_VERSION, bookmarks: profile.bookmarks });
      await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
      await waitForController(page);
      assert.equal(await page.locator('meta[name="app-version"]').getAttribute('content'), OLD_VERSION);
      const saved = await readProfile(page);
      assert.deepEqual(saved.state.quranBookmarks, profile.bookmarks);
    }
    console.log('PASS profile isolation: two independent persistent profiles have distinct Quran bookmark data');

    // Publish RP-172 on the local test server, then update each profile separately.
    const newIndex = sourceIndex;
    const newWorker = sourceWorker;
    const newManifest = sourceManifest;
    const newVersion = sourceVersion;
    server.setOverride('/index.html', newIndex);
    server.setOverride('/sw.js', newWorker);
    server.setOverride('/manifest.json', JSON.stringify(newManifest));
    server.setOverride('/version.json', JSON.stringify(newVersion));

    for (let i = 0; i < contexts.length; i++) {
      const page = contexts[i].pages()[0];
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
      assert.ok((await announcement.innerText()).includes(NEW_VERSION), 'announcement identifies the new version');
      const saved = await readProfile(page);
      assert.equal(saved.lastSeen, NEW_VERSION);
      assert.deepEqual(saved.state.quranBookmarks, profiles[i].bookmarks,
        'profile ' + profiles[i].id + ' retains only its own bookmark data');
      assert.ok(saved.caches.includes('ummahsalah-v172-20261216'));
      assert.ok(!saved.caches.includes('ummahsalah-v161-20261213'));
      await announcement.getByRole('button', { name: 'Continue to UmmahSalah' }).click();
    }
    console.log('PASS independent updates: both profiles receive RP-172 and retain their own bookmarks without cross-profile leakage');

    // Close both profiles, reopen each offline, and re-check version and data isolation.
    for (const context of contexts) await context.close();
    contexts.length = 0;

    for (const profile of profiles) {
      const context = await chromium.launchPersistentContext(profile.path, {
        headless: true,
        viewport: { width: 390, height: 844 },
        args: ['--no-sandbox']
      });
      contexts.push(context);
      context.setOffline(true);
      const page = context.pages()[0] || await context.newPage();
      await configureRoutes(page);
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto(origin + '/index.html?source=bookmark&v=' + NEW_VERSION, {
        waitUntil: 'domcontentloaded',
        timeout: 20000
      });
      assert.match(await page.title(), /UmmahSalah/i);
      assert.equal(await page.locator('meta[name="app-version"]').getAttribute('content'), NEW_VERSION);
      const saved = await readProfile(page);
      assert.equal(saved.lastSeen, NEW_VERSION);
      assert.deepEqual(saved.state.quranBookmarks, profile.bookmarks);
      assert.deepEqual(pageErrors, []);
    }
    console.log('PASS offline restart: both profiles reopen on RP-172 with their own bookmarks intact and no data crossover');
  } finally {
    for (const context of contexts) await context.close();
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(rootProfile, { recursive: true, force: true });
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
