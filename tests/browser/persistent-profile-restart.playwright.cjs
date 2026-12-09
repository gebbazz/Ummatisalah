'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');

function startServer() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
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
      const ext = path.extname(file);
      const types = {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.json': 'application/json',
        '.jpg': 'image/jpeg',
        '.png': 'image/png'
      };
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function mockSurahPayload(surah) {
  const count = surah === 1 ? 3 : 2;
  const arabic = [
    'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    'الرَّحْمَٰنِ الرَّحِيمِ'
  ];
  const english = [
    'In the name of Allah, the Most Merciful.',
    'All praise is for Allah, Lord of all worlds.',
    'The Most Merciful.'
  ];
  return {
    code: 200,
    status: 'OK',
    data: [
      { ayahs: Array.from({ length: count }, (_, i) => ({ numberInSurah: i + 1, text: arabic[i] || arabic[1] })) },
      { ayahs: Array.from({ length: count }, (_, i) => ({ numberInSurah: i + 1, text: english[i] || english[1] })) },
      { ayahs: Array.from({ length: count }, (_, i) => ({ numberInSurah: i + 1, audio: 'https://audio.example/' + String(surah).padStart(3, '0') + String(i + 1).padStart(3, '0') + '.mp3' })) }
    ]
  };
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
      const match = url.pathname.match(/\/surah\/(\d+)\/editions\//);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSurahPayload(Number(match?.[1] || 1)))
      });
    }
    if (url.hostname === 'api.quran.com') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ audio_files: [] }) });
    }
    return route.abort();
  });
}

async function waitForAyahs(page, count) {
  await page.waitForFunction(n => document.querySelectorAll('#quran-verses-box .quran-ayah-row').length >= n,
    count, { timeout: 15000 });
}

async function readBookmarks(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('salam_danmark_state_v1') || '{}').quranBookmarks || []);
}

async function waitForWorker(page) {
  await page.waitForFunction(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const registration = await navigator.serviceWorker.ready;
    return !!registration.active;
  }, null, { timeout: 15000 });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
}

async function main() {
  const server = await startServer();
  const origin = 'http://localhost:' + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ummahsalah-rp128-profile-'));
  let context;

  try {
    // First browser session: seed a legacy chapter bookmark, add a verse bookmark
    // and a second chapter bookmark through the real Quran UI, then close Chromium.
    context = await chromium.launchPersistentContext(profile, {
      headless: true,
      viewport: { width: 390, height: 844 },
      args: ['--no-sandbox']
    });
    let page = context.pages()[0] || await context.newPage();
    await configureRoutes(page);
    await page.addInitScript(() => {
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.06-RP125');
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({
        activeTab: 'prayers',
        lang: 'en',
        quranBookmarks: [{ num: '18', label: '18. Al-Kahf' }]
      }));
    });
    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
    await waitForWorker(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('button[data-tab="habits"]').click();
    await waitForAyahs(page, 3);

    const firstRow = page.locator('#quran-verses-box .quran-ayah-row').first();
    await firstRow.locator('[data-highlight-ayah="1:1"]').click();
    await page.waitForFunction(() => document.querySelector('[data-verse-key="1:1"]')?.classList.contains('border-amber-400'));
    await page.locator('#quran-bookmark-btn').click();
    await page.locator('#quran-surah-select').selectOption('2');
    await waitForAyahs(page, 2);
    await page.locator('#quran-bookmark-btn').click();

    const beforeRestart = await readBookmarks(page);
    assert.equal(beforeRestart.length, 3, 'legacy chapter, verse and new chapter bookmarks are saved');
    assert.ok(beforeRestart.some(item => !item.type && Number(item.num) === 18));
    assert.ok(beforeRestart.some(item => item.type === 'verse' && Number(item.num) === 1 && Number(item.ayah) === 1));
    assert.ok(beforeRestart.some(item => !item.type && Number(item.num) === 2));
    await context.close();
    context = null;
    console.log('PASS first session: chapter and verse bookmarks created and saved');

    // Second browser session reuses the same persistent profile, but starts offline.
    // The real service worker must recover the app shell; browser-owned localStorage
    // must preserve bookmarks across the full Chromium process restart.
    context = await chromium.launchPersistentContext(profile, {
      headless: true,
      viewport: { width: 390, height: 844 },
      args: ['--no-sandbox']
    });
    context.setOffline(true);
    page = context.pages()[0] || await context.newPage();
    await configureRoutes(page);
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded', timeout: 20000 });
    assert.match(await page.title(), /UmmahSalah/i, 'cached app shell opens after full browser restart while offline');
    const afterRestart = await readBookmarks(page);
    assert.equal(afterRestart.length, 3, 'all bookmarks survive full browser restart');
    assert.ok(afterRestart.some(item => !item.type && Number(item.num) === 18));
    assert.ok(afterRestart.some(item => item.type === 'verse' && Number(item.num) === 1 && Number(item.ayah) === 1));
    assert.ok(afterRestart.some(item => !item.type && Number(item.num) === 2));
    await page.locator('button[data-tab="habits"]').click();
    await page.waitForFunction(() => !!document.getElementById('quran-bookmarks-bar'), null, { timeout: 10000 });
    assert.match(await page.locator('#quran-bookmarks-bar').innerText(), /18\. Al-Kahf/);
    assert.deepEqual(pageErrors, [], 'no uncaught page errors during offline profile restoration');
    console.log('PASS second session: offline app shell and all Quran bookmarks restored after browser restart');

    await context.setOffline(false);
    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
    assert.equal((await readBookmarks(page)).length, 3, 'bookmarks remain after online reconnection');
    console.log('PASS reconnection: profile data remains intact after returning online');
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
