'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');
const { launchProfile, profileConfig } = require('./rp187-browser-profile.cjs');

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
    viewport: profileConfig().viewport,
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
    verified: options.verified !== false,
    sourceType: options.sourceType || 'mosque-authorized'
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
          mosqueId: config.mosqueId,
          date: config.date,
          timezone: config.mosqueId === 'al-iman-cphs' ? 'Europe/Copenhagen' : 'Europe/London',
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
            sourceType: config.sourceType,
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
      const key = 'ummahsalah:schedule:v1:' + config.mosqueId + ':' + config.date;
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
  let browser;
  const contexts = [];
  try {
    ({ browser } = await launchProfile(playwright));
    const official = await openApp(browser, origin, {
      mosqueId: 'al-iman-cphs',
      date: '2026-12-13', seedCache: true, verified: true, sourceType: 'local-official'
    });
    contexts.push(official.context);
    assert.match(await official.page.locator('#schedule-source-badge').innerText(), /Official timetable.*available offline/);
    assert.equal(await official.page.locator('#prayer-cards-grid > div').first().locator('.text-2xl').innerText(), '06:10');
    console.log('PASS official Al-Iman timetable remains first priority and displays its original 13 Dec 2026 Fajr time');

    const date = '2026-12-13';
    const calculated = await openApp(browser, origin, { date });
    contexts.push(calculated.context);
    const cardTimes = page => page.locator('#prayer-cards-grid > div .text-2xl, #prayer-cards-grid > div strong.tabular-nums').allInnerTexts();
    const expectedCards = await cardTimes(calculated.page);
    const expectedWeek = await calculated.page.locator('#seven-day-tbody').innerText();
    const expectedJumuah = await calculated.page.locator('#jumuah-khutbah-time, #jumuah-iqamah-time').allInnerTexts();
    const expectedFajr = await calculated.page.locator('#prayer-cards-grid > div').first().locator('.text-2xl').innerText();
    assert.notEqual(expectedFajr, '04:50', 'synthetic cache time must differ from calculated control');

    for (const options of [
      { verified: false, sourceType: 'provider' },
      { verified: true, sourceType: 'provider' },
      { verified: true, sourceType: 'mosque-authorized' },
      { verified: true, sourceType: 'local-official' },
      { verified: true, cacheAgeMs: 48 * 60 * 60 * 1000 },
      { verified: true, offline: true },
      { verified: false, offline: true, cacheAgeMs: 48 * 60 * 60 * 1000 }
    ]) {
      const candidate = await openApp(browser, origin, { date, seedCache: true, ...options });
      contexts.push(candidate.context);
      assert.match(await candidate.page.locator('#schedule-source-badge').innerText(), /Local calculation.*saved timetable not used/);
      assert.match(await candidate.page.locator('#schedule-source-detail').innerText(), /requires server verification.*Adhan and Iqamah times were not used/i);
      assert.deepEqual(await cardTimes(candidate.page), expectedCards);
      assert.equal(await candidate.page.locator('#seven-day-tbody').innerText(), expectedWeek);
      assert.deepEqual(await candidate.page.locator('#jumuah-khutbah-time, #jumuah-iqamah-time').allInnerTexts(), expectedJumuah);
      assert.equal(await candidate.page.locator('#prayer-cards-grid > div').first().locator('.text-2xl').innerText(), expectedFajr);
      console.log('PASS candidate ignored:', JSON.stringify(options));
    }

    const errors = contexts.flatMap(context => context.pages().flatMap(page => pageErrorsFor(page)));
    assert.deepEqual(errors, [], 'No uncaught browser page errors');
  } finally {
    for (const context of contexts) await context.close();
    if (browser) await browser.close();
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


