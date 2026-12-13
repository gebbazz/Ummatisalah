'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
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
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function copenhagenDate() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Copenhagen', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + '-' + values.month + '-' + values.day;
}

async function openApp(browser, origin, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block'
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.__scheduleTestErrors = pageErrors;
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.hostname === 'cdn.tailwindcss.com') {
      return route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: "window.tailwind = window.tailwind || {}; const style = document.createElement('style'); style.textContent = '.hidden{display:none!important}'; document.head.appendChild(style);"
      });
    }
    return route.abort();
  });

  const date = options.date || copenhagenDate();
  const init = {
    mosqueId: options.mosqueId || 'uk-bham-greenlane',
    date,
    offline: options.offline === true,
    cacheAgeMs: options.cacheAgeMs,
    seedCache: options.seedCache === true,
    verified: options.verified !== false
  };
  await page.addInitScript(config => {
    if (config.offline) {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
    }
    localStorage.setItem('salam_danmark_state_v1', JSON.stringify({
      activeTab: 'prayers',
      lang: 'en',
      selectedMosqueId: config.mosqueId,
      selectedDate: config.date
    }));
    localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.13-RP162');
    if (config.seedCache) {
      const cached = {
        schemaVersion: 1,
        savedAt: new Date(Date.now() - (config.cacheAgeMs || 0)).toISOString(),
        snapshot: {
          schemaVersion: 1,
          mosqueId: 'uk-bham-greenlane',
          date: config.date,
          timezone: 'Europe/London',
          times: {
            fajr: { adhan: '04:50', iqamah: '05:10' },
            sunrise: { adhan: '06:15' },
            dhuhr: { adhan: '12:15', iqamah: '12:30' },
            asr: { adhan: '15:00', iqamah: '15:15' },
            maghrib: { adhan: '18:00', iqamah: '18:05' },
            isha: { adhan: '19:30', iqamah: '19:45' },
            jumuah: { khutbah: '13:00', iqamah: '13:30' }
          },
          provenance: {
            sourceType: 'mosque-authorized',
            sourceId: 'green-lane-test-fixture',
            sourceLabel: 'Green Lane authorized test schedule',
            sourceUrl: 'https://greenlanemasjid.org/',
            verified: config.verified,
            verifiedBy: config.verified ? 'Test verifier' : null,
            verifiedAt: config.verified ? config.date : null,
            retrievedAt: new Date(Date.now() - (config.cacheAgeMs || 0)).toISOString(),
            validFrom: config.date,
            validThrough: config.date
          }
        }
      };
      const key = 'ummahsalah:schedule:v1:uk-bham-greenlane:' + config.date;
      localStorage.setItem(key, JSON.stringify(cached));
    }
  }, init);

  await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => {
    const badge = document.getElementById('schedule-source-badge');
    return badge && badge.textContent && !badge.textContent.includes('Checking schedule source');
  }, null, { timeout: 20000 });
  return { context, page, pageErrors, date };
}

async function main() {
  const server = await startServer();
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const contexts = [];
  try {
    const official = await openApp(browser, origin, {
      mosqueId: 'al-iman-cphs',
      date: '2026-12-13'
    });
    contexts.push(official.context);
    assert.match(await official.page.locator('#schedule-source-badge').innerText(), /Official timetable.*available offline/);
    assert.equal(await official.page.locator('#prayer-cards-grid > div').first().locator('.text-2xl').innerText(), '06:10');
    console.log('PASS official Al-Iman timetable remains first priority and displays its original 13 Dec 2026 Fajr time');

    const fresh = await openApp(browser, origin, { seedCache: true, verified: true });
    contexts.push(fresh.context);
    assert.match(await fresh.page.locator('#schedule-source-badge').innerText(), /Verified mosque schedule.*saved locally/);
    assert.match(await fresh.page.locator('#schedule-source-detail').innerText(), /Green Lane authorized test schedule.*Test verifier/);
    assert.equal(await fresh.page.locator('#prayer-cards-grid > div').first().locator('.text-2xl').innerText(), '04:50');
    console.log('PASS fresh verified mosque-authorized cache is used and its source/verifier are shown');

    const unverified = await openApp(browser, origin, { seedCache: true, verified: false });
    contexts.push(unverified.context);
    assert.match(await unverified.page.locator('#schedule-source-badge').innerText(), /Unverified saved mosque schedule/);
    assert.match(await unverified.page.locator('#schedule-source-detail').innerText(), /verify with the mosque/i);
    assert.match(await unverified.page.locator('#prayer-cards-grid').innerText(), /not verified/i);
    console.log('PASS unverified cached schedule is explicitly labelled and does not present Iqamah as verified');

    const staleOnline = await openApp(browser, origin, {
      seedCache: true,
      cacheAgeMs: 48 * 60 * 60 * 1000,
      verified: true,
      offline: false
    });
    contexts.push(staleOnline.context);
    assert.match(await staleOnline.page.locator('#schedule-source-badge').innerText(), /Local calculation.*older saved data not used/);
    assert.match(await staleOnline.page.locator('#schedule-source-detail').innerText(), /older than 24 hours.*not used while online/i);
    assert.notEqual(await staleOnline.page.locator('#prayer-cards-grid > div').first().locator('.text-2xl').innerText(), '04:50');
    console.log('PASS stale cached provider data is rejected while online and local calculation is shown');

    const staleOffline = await openApp(browser, origin, {
      seedCache: true,
      cacheAgeMs: 48 * 60 * 60 * 1000,
      verified: true,
      offline: true
    });
    contexts.push(staleOffline.context);
    assert.match(await staleOffline.page.locator('#schedule-source-badge').innerText(), /Stale saved schedule.*offline fallback/);
    assert.match(await staleOffline.page.locator('#schedule-source-detail').innerText(), /Confirm these older times with the mosque/i);
    assert.equal(await staleOffline.page.locator('#prayer-cards-grid > div').first().locator('.text-2xl').innerText(), '04:50');
    console.log('PASS stale verified schedule is retained only as an explicitly labelled offline fallback');

    const errors = contexts.flatMap(context => context.pages().flatMap(page => pageErrorsFor(page)));
    assert.deepEqual(errors, [], 'No uncaught browser page errors');
  } finally {
    for (const context of contexts) await context.close();
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

function pageErrorsFor(page) {
  return page.__scheduleTestErrors || [];
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
