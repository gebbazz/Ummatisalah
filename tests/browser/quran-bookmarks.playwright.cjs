'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const PORT = 4173;

function startServer() {
  const overrides = new Map();
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const target = path.resolve(ROOT, '.' + pathname);
    if (!target.startsWith(ROOT + path.sep) && target !== ROOT) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const file = target === ROOT ? path.join(ROOT, 'index.html') : target;
    const override = overrides.has(pathname) ? overrides.get(pathname) :
      (pathname === '/' ? overrides.get('/index.html') : undefined);
    const send = (data) => {
      const ext = path.extname(file);
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
      res.end(data);
    };
    if (override !== undefined) { send(override); return; }
    fs.readFile(file, (error, data) => {
      if (error) { res.writeHead(404).end('Not found'); return; }
      send(data);
    });
  });
  server.setOverride = (pathname, content) => overrides.set(pathname, content);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

function mockSurahPayload(surah) {
  const count = surah === 1 ? 3 : 2;
  const arabic = ['بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'الرَّحْمَٰنِ الرَّحِيمِ'];
  const english = ['In the name of Allah, the Most Merciful.', 'All praise is for Allah, Lord of all worlds.', 'The Most Merciful.'];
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
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue();
    if (url.hostname === 'cdn.tailwindcss.com') {
      return route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: "window.tailwind = window.tailwind || {}; const style = document.createElement('style'); style.textContent = '.hidden{display:none!important}'; document.head.appendChild(style);"
      });
    }
    if (url.hostname === 'api.alquran.cloud') {
      const match = url.pathname.match(/\/surah\/(\d+)\/editions\//);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mockSurahPayload(Number(match?.[1] || 1))) });
    }
    if (url.hostname === 'api.quran.com') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ audio_files: [] }) });
    }
    return route.abort();
  });
}

async function seedLegacyChapterBookmark(page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('salam_danmark_state_v1')) {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({
        activeTab: 'prayers',
        lang: 'en',
        quranBookmarks: [{ num: '18', label: '18. Al-Kahf' }]
      }));
    }
    if (!localStorage.getItem('ummahsalah_last_seen_app_version')) {
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.04-RP104');
    }
  });
}

async function installMediaStubs(page) {
  await page.addInitScript(() => {
    const media = HTMLMediaElement.prototype;
    Object.defineProperty(media, 'paused', { configurable: true, get() { return this.__testPaused !== false; } });
    Object.defineProperty(media, 'ended', { configurable: true, get() { return this.__testEnded === true; } });
    Object.defineProperty(media, 'duration', { configurable: true, get() { return 180; } });
    Object.defineProperty(media, 'currentTime', {
      configurable: true,
      get() { return this.__testCurrentTime || 0; },
      set(value) { this.__testCurrentTime = Number(value) || 0; }
    });
    media.play = function () {
      this.__testPaused = false;
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    };
    media.pause = function () {
      this.__testPaused = true;
      this.dispatchEvent(new Event('pause'));
    };
  });
}

async function waitForAyahs(page, count = 1) {
  await page.waitForFunction(n => document.querySelectorAll('#quran-verses-box .quran-ayah-row').length >= n, count, { timeout: 15000 });
}

async function readSavedBookmarks(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('salam_danmark_state_v1') || '{}').quranBookmarks || []);
}

async function main() {
  const server = await startServer();
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const failures = [];
  try {
    for (const viewport of [{ width: 390, height: 844, label: 'mobile' }, { width: 1365, height: 900, label: 'desktop' }]) {
      const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
      const page = await context.newPage();
      page.on('pageerror', error => failures.push(viewport.label + ': ' + error.message));
      await configureRoutes(page);
      await seedLegacyChapterBookmark(page);
      await installMediaStubs(page);
      await page.goto('http://127.0.0.1:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
      const updateDialog = page.locator('#ummahsalah-update-announcement');
      await updateDialog.waitFor({ state: 'visible', timeout: 10000 });
      assert.match(await updateDialog.innerText(), /UmmahSalah has been updated/);
      assert.match(await updateDialog.innerText(), /2026\.12\.05-RP114/);
      await updateDialog.getByRole('button', { name: 'Continue to UmmahSalah' }).click();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);
      assert.equal(await page.locator('#ummahsalah-update-announcement').count(), 0, 'same version announcement is shown only once');
      await page.locator('button[data-tab="habits"]').click();
      await waitForAyahs(page, 3);

      assert.match(await page.locator('#quran-bookmarks-bar').innerText(), /Chapter: 18\. Al-Kahf/);
      assert.equal((await readSavedBookmarks(page)).length, 1);

      const firstRow = page.locator('#quran-verses-box .quran-ayah-row').first();
      await firstRow.locator('[data-highlight-ayah="1:1"]').click();
      await page.waitForFunction(() => document.querySelector('[data-verse-key="1:1"]')?.classList.contains('border-amber-400'));
      assert.equal(await firstRow.locator('[data-highlight-ayah]').getAttribute('aria-pressed'), 'true');
      assert.match(await page.locator('#quran-bookmark-btn').innerText(), /Bookmark Verse/);
      await page.locator('#quran-bookmark-btn').click();
      let saved = await readSavedBookmarks(page);
      assert.equal(saved.length, 2);
      assert.ok(saved.some(b => b.type === 'verse' && Number(b.num) === 1 && Number(b.ayah) === 1));
      assert.ok(saved.some(b => !b.type && Number(b.num) === 18), 'legacy chapter record remains unchanged');

      await firstRow.locator('[data-highlight-ayah="1:1"]').click();
      await page.locator('#quran-surah-select').selectOption('2');
      await waitForAyahs(page, 2);
      assert.match(await page.locator('#quran-bookmark-btn').innerText(), /Bookmark Chapter/);
      await page.locator('#quran-bookmark-btn').click();
      saved = await readSavedBookmarks(page);
      assert.ok(saved.some(b => !b.type && Number(b.num) === 2));

      await page.locator('#quran-bm-dropdown').selectOption('verse:1:1');
      await page.waitForFunction(() => document.querySelector('#quran-surah-select')?.value === '1');
      await page.waitForFunction(() => document.querySelector('[data-verse-key="1:1"]')?.classList.contains('border-amber-400'));
      assert.equal(await page.locator('[data-verse-key="1:1"] [data-highlight-ayah]').getAttribute('aria-pressed'), 'true');

      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('button[data-tab="habits"]').click();
      await waitForAyahs(page, 3);
      saved = await readSavedBookmarks(page);
      assert.equal(saved.length, 3);
      assert.ok(saved.some(b => b.type === 'verse' && Number(b.num) === 1 && Number(b.ayah) === 1));
      assert.ok(saved.some(b => !b.type && Number(b.num) === 18));
      assert.ok(saved.some(b => !b.type && Number(b.num) === 2));

      await page.locator('#quran-bookmarks-bar [data-bm-del-index="0"]').click();
      assert.equal((await readSavedBookmarks(page)).length, 2);
      await page.locator('#quran-bm-clear-btn').click();
      assert.equal((await readSavedBookmarks(page)).length, 0);
      assert.match(await page.locator('#quran-bookmarks-bar').innerText(), /No Quran bookmarks yet/);

      for (const reciter of [
        { id: 'everyayah.saad-al-ghamdi', directory: 'Ghamadi_40kbps' },
        { id: 'everyayah.yasir-al-dawsari', directory: 'Yasser_Ad-Dussary_128kbps' }
      ]) {
        await page.locator('#quran-reciter-select').selectOption(reciter.id);
        await waitForAyahs(page, 3);
        await page.locator('#quran-verses-box .quran-ayah-row').first().locator('.play-ayah-btn').click();
        await page.waitForFunction(() => !!window.__quranAudio && !!window.__quranAudio.src);
        const audioSrc = await page.evaluate(() => window.__quranAudio?.src || '');
        assert.match(audioSrc, new RegExp(reciter.directory + '/001001\\.mp3$'));
        // Media bytes are mocked; dispatch the native play event to exercise the floating controller deterministically.
        await page.evaluate(() => {
          const audio = window.__quranAudio;
          audio.__testPaused = false;
          audio.dispatchEvent(new Event('play'));
        });
        await page.waitForFunction(() => {
          const bar = document.getElementById('quranFloatingCtrl');
          return bar && !bar.classList.contains('hidden');
        });
        assert.match(await page.locator('#qFloatLabel').innerText(), /1:1/);

        if (reciter.id === 'everyayah.saad-al-ghamdi') {
          await page.locator('#qFloatNextBtn').evaluate(button => button.click());
          await page.waitForFunction(() => window.__quranAudio?.src.endsWith('001002.mp3'));
          await page.evaluate(() => {
            const audio = window.__quranAudio;
            audio.__testPaused = false;
            audio.dispatchEvent(new Event('play'));
          });
          await page.locator('#qFloatPlayPauseBtn').evaluate(button => button.click());
          await page.waitForFunction(() => window.__quranAudio?.paused === true);
          await page.locator('#qFloatPlayPauseBtn').evaluate(button => button.click());
          await page.waitForFunction(() => window.__quranAudio?.paused === false);
        }

        await page.locator('#qFloatStopBtn').evaluate(button => button.click());
        await page.waitForFunction(() => document.getElementById('quranFloatingCtrl')?.classList.contains('hidden'), null, { timeout: 5000 });
      }

      await context.close();
      console.log('PASS ' + viewport.label + ': bookmark persistence/navigation plus Saad/Yasir floating-player play, pause, next and stop');
    }

    // Exercise the real browser notification permission flow in Chromium.
    // The default state must not prompt until the user explicitly clicks.
    const permissionContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const permissionPage = await permissionContext.newPage();
    permissionPage.on('pageerror', error => failures.push('notification permission: ' + error.message));
    await configureRoutes(permissionPage);
    await permissionPage.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({ activeTab: 'prayers', lang: 'en' }));
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.05-RP114');
      window.__notificationPermissionRequestCalls = 0;
      const nativeRequestPermission = Notification.requestPermission.bind(Notification);
      Object.defineProperty(Notification, 'requestPermission', {
        configurable: true,
        value: (...args) => {
          window.__notificationPermissionRequestCalls++;
          return nativeRequestPermission(...args);
        }
      });
    });
    await permissionPage.goto('http://127.0.0.1:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
    await permissionPage.locator('button[data-tab="notifications"]').click();
    await permissionPage.waitForFunction(() => !!document.getElementById('browser-notif-status')?.textContent.trim());
    assert.match(await permissionPage.locator('#browser-notif-status').innerText(), /Browser notifications are optional/);
    assert.equal(await permissionPage.evaluate(() => window.__notificationPermissionRequestCalls), 0,
      'permission is not requested automatically when the app opens');
    await permissionPage.locator('#enable-browser-notif-btn').click();
    await permissionPage.waitForFunction(() => window.__notificationPermissionRequestCalls === 1);
    assert.equal(await permissionPage.evaluate(() => window.__notificationPermissionRequestCalls), 1,
      'permission request occurs only after the explicit button click');
    await permissionContext.close();
    console.log('PASS notifications: permission request is user-initiated, never automatic');

    // iPhone/iPad browser tabs must be guided to install the Home Screen app.
    const iosContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    });
    const iosPage = await iosContext.newPage();
    iosPage.on('pageerror', error => failures.push('iOS notification guidance: ' + error.message));
    await configureRoutes(iosPage);
    await iosPage.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({ activeTab: 'prayers', lang: 'en' }));
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.05-RP114');
    });
    await iosPage.goto('http://127.0.0.1:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
    await iosPage.locator('button[data-tab="notifications"]').click();
    await iosPage.waitForFunction(() => !!document.getElementById('browser-notif-status')?.textContent.trim());
    assert.match(await iosPage.locator('#browser-notif-status').innerText(), /iPhone or iPad.*Home Screen/);
    assert.equal(await iosPage.locator('#enable-browser-notif-btn').isEnabled(), true,
      'iOS browser guidance remains actionable without requesting unsupported permission');
    await iosContext.close();
    console.log('PASS notifications: iPhone/iPad browser tab receives Home Screen installation guidance');

    // With a granted browser permission, exercise the real service-worker notification API.
    const grantedContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await grantedContext.grantPermissions(['notifications'], { origin: 'http://127.0.0.1:' + PORT });
    const grantedPage = await grantedContext.newPage();
    grantedPage.on('pageerror', error => failures.push('granted notifications: ' + error.message));
    await configureRoutes(grantedPage);
    await grantedPage.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({ activeTab: 'prayers', lang: 'en' }));
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.05-RP114');
    });
    await grantedPage.goto('http://127.0.0.1:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
    await grantedPage.locator('button[data-tab="notifications"]').click();
    await grantedPage.waitForFunction(() => !!document.getElementById('browser-notif-status')?.textContent.trim());
    assert.match(await grantedPage.locator('#browser-notif-status').innerText(), /Browser notifications are enabled/);
    assert.equal(await grantedPage.locator('#enable-browser-notif-btn').isDisabled(), true,
      'already-granted permission is shown as enabled');
    const shownNotifications = await grantedPage.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      if (typeof registration.showNotification !== 'function' || typeof registration.getNotifications !== 'function') return -1;
      await registration.showNotification('RP-114 integration check', {
        body: 'Service-worker notification delivery is available.',
        tag: 'rp114-browser-integration'
      });
      return (await registration.getNotifications({ tag: 'rp114-browser-integration' })).length;
    });
    assert.equal(shownNotifications, 1, 'service worker can display and enumerate a notification when permission is granted');
    await grantedContext.close();
    console.log('PASS notifications: granted permission and service-worker displayNotification API');

    // RP-114: exercise browser notification permission behavior in Chromium.
    // Permission must remain untouched until the user explicitly clicks.
    const permissionContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const permissionPage = await permissionContext.newPage();
    permissionPage.on('pageerror', error => failures.push('notification permission: ' + error.message));
    await configureRoutes(permissionPage);
    await permissionPage.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({ activeTab: 'prayers', lang: 'en' }));
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.05-RP114');
      window.__notificationPermissionRequestCalls = 0;
      const nativeRequestPermission = Notification.requestPermission.bind(Notification);
      Object.defineProperty(Notification, 'requestPermission', {
        configurable: true,
        value: (...args) => {
          window.__notificationPermissionRequestCalls++;
          return nativeRequestPermission(...args);
        }
      });
    });
    await permissionPage.goto('http://127.0.0.1:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
    await permissionPage.locator('button[data-tab="notifications"]').click();
    await permissionPage.waitForFunction(() => !!document.getElementById('browser-notif-status')?.textContent.trim());
    assert.match(await permissionPage.locator('#browser-notif-status').innerText(), /Browser notifications are optional/);
    assert.equal(await permissionPage.evaluate(() => window.__notificationPermissionRequestCalls), 0,
      'permission is not requested automatically when the app opens');
    await permissionPage.locator('#enable-browser-notif-btn').click();
    await permissionPage.waitForFunction(() => window.__notificationPermissionRequestCalls === 1);
    assert.equal(await permissionPage.evaluate(() => window.__notificationPermissionRequestCalls), 1,
      'permission request occurs only after the explicit button click');
    await permissionContext.close();
    console.log('PASS notifications: permission request is user-initiated, never automatic');

    // iPhone/iPad browser tabs must receive Home Screen installation guidance.
    const iosContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    });
    const iosPage = await iosContext.newPage();
    iosPage.on('pageerror', error => failures.push('iOS notification guidance: ' + error.message));
    await configureRoutes(iosPage);
    await iosPage.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({ activeTab: 'prayers', lang: 'en' }));
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.05-RP114');
    });
    await iosPage.goto('http://127.0.0.1:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
    await iosPage.locator('button[data-tab="notifications"]').click();
    await iosPage.waitForFunction(() => !!document.getElementById('browser-notif-status')?.textContent.trim());
    assert.match(await iosPage.locator('#browser-notif-status').innerText(), /iPhone or iPad.*Home Screen/);
    assert.equal(await iosPage.locator('#enable-browser-notif-btn').isEnabled(), true,
      'iOS browser guidance remains actionable without requesting unsupported permission');
    await iosContext.close();
    console.log('PASS notifications: iPhone/iPad browser tab receives Home Screen installation guidance');

    // A granted permission must allow a real service-worker notification.
    const grantedContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await grantedContext.grantPermissions(['notifications'], { origin: 'http://127.0.0.1:' + PORT });
    const grantedPage = await grantedContext.newPage();
    grantedPage.on('pageerror', error => failures.push('granted notifications: ' + error.message));
    await configureRoutes(grantedPage);
    await grantedPage.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({ activeTab: 'prayers', lang: 'en' }));
      localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.05-RP114');
    });
    await grantedPage.goto('http://127.0.0.1:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
    await grantedPage.locator('button[data-tab="notifications"]').click();
    await grantedPage.waitForFunction(() => !!document.getElementById('browser-notif-status')?.textContent.trim());
    assert.match(await grantedPage.locator('#browser-notif-status').innerText(), /Browser notifications are enabled/);
    assert.equal(await grantedPage.locator('#enable-browser-notif-btn').isDisabled(), true,
      'already-granted permission is shown as enabled');
    const shownNotifications = await grantedPage.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      if (typeof registration.showNotification !== 'function' || typeof registration.getNotifications !== 'function') return -1;
      await registration.showNotification('RP-114 integration check', {
        body: 'Service-worker notification delivery is available.',
        tag: 'rp114-browser-integration'
      });
      return (await registration.getNotifications({ tag: 'rp114-browser-integration' })).length;
    });
    assert.equal(shownNotifications, 1, 'service worker can display and enumerate a notification when permission is granted');
    await grantedContext.close();
    console.log('PASS notifications: granted permission and service-worker displayNotification API');

    // Exercise the real localhost service worker: first control the page online,
    // then take the browser offline and prove the last known-good app shell and
    // browser-owned Quran bookmark state remain available.
    const offlineContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const offlinePage = await offlineContext.newPage();
    offlinePage.on('pageerror', error => failures.push('offline recovery: ' + error.message));
    await configureRoutes(offlinePage);
    await offlinePage.addInitScript(() => {
      localStorage.setItem('salam_danmark_state_v1', JSON.stringify({
        activeTab: 'prayers',
        lang: 'en',
        quranBookmarks: [{ num: '18', label: '18. Al-Kahf' }]
      }));
    });
    await offlinePage.goto('http://localhost:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' });
    await offlinePage.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const registration = await navigator.serviceWorker.ready;
      return !!registration.active;
    }, null, { timeout: 15000 });
    await offlinePage.reload({ waitUntil: 'domcontentloaded' });
    await offlinePage.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 10000 });
    await offlineContext.setOffline(true);
    await offlinePage.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
    assert.match(await offlinePage.title(), /UmmahSalah/);
    assert.equal((await readSavedBookmarks(offlinePage)).length, 1, 'Quran bookmark survives offline app-shell recovery');
    await offlineContext.setOffline(false);
    await offlinePage.reload({ waitUntil: 'domcontentloaded' });
    assert.match(await offlinePage.title(), /UmmahSalah/);
    assert.equal((await readSavedBookmarks(offlinePage)).length, 1, 'Quran bookmark remains after reconnect');
    await offlineContext.close();
    console.log('PASS offline recovery: cached app shell, Quran bookmark persistence and online reconnection');

    // Open two tabs on the same RP-110 install, then publish RP-114 while both
    // are live. The updated worker must claim both clients and each tab must
    // reload once; Web Locks serializes the one-time version announcement.
    const multiTabContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await multiTabContext.addInitScript(() => {
      if (!localStorage.getItem('ummahsalah_last_seen_app_version')) {
        localStorage.setItem('ummahsalah_last_seen_app_version', '2026.12.04-RP110');
      }
      if (!localStorage.getItem('salam_danmark_state_v1')) {
        localStorage.setItem('salam_danmark_state_v1', JSON.stringify({
          activeTab: 'prayers', lang: 'en',
          quranBookmarks: [{ num: '18', label: '18. Al-Kahf' }]
        }));
      }
    });
    const tabA = await multiTabContext.newPage();
    const tabB = await multiTabContext.newPage();
    tabA.on('pageerror', error => failures.push('multi-tab A: ' + error.message));
    tabB.on('pageerror', error => failures.push('multi-tab B: ' + error.message));
    await configureRoutes(tabA);
    await configureRoutes(tabB);

    const currentWorker = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const rp110Worker = currentWorker.replaceAll('ummahsalah-v114-20261205', 'ummahsalah-v110-20261204');
    const currentIndex = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const rp110Index = currentIndex
      .replaceAll('2026.12.05-RP114', '2026.12.04-RP110')
      .replaceAll('RP-111', 'RP-110')
      .replaceAll('RP111', 'RP110')
      .replaceAll('ummahsalah-v114-20261205', 'ummahsalah-v110-20261204');
    const currentManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
    const rp110Manifest = { ...currentManifest, version: '2026.12.04-RP110', start_url: './index.html?source=bookmark&v=2026.12.04-RP110' };
    const currentVersion = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
    const rp110Version = { ...currentVersion, version: '2026.12.04-RP110', restorePoint: 'RP-110', cache: 'ummahsalah-v110-20261204' };
    server.setOverride('/sw.js', rp110Worker);
    server.setOverride('/index.html', rp110Index);
    server.setOverride('/manifest.json', JSON.stringify(rp110Manifest));
    server.setOverride('/version.json', JSON.stringify(rp110Version));

    await Promise.all([
      tabA.goto('http://localhost:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' }),
      tabB.goto('http://localhost:' + PORT + '/index.html', { waitUntil: 'domcontentloaded' })
    ]);
    await Promise.all([tabA, tabB].map(page => page.waitForFunction(async () => {
      if (!navigator.serviceWorker?.controller) return false;
      const registration = await navigator.serviceWorker.ready;
      return !!registration.active;
    }, null, { timeout: 15000 })));
    assert.equal(await tabA.locator('meta[name="app-version"]').getAttribute('content'), '2026.12.04-RP110');
    assert.equal(await tabB.locator('meta[name="app-version"]').getAttribute('content'), '2026.12.04-RP110');

    server.setOverride('/sw.js', currentWorker);
    server.setOverride('/index.html', currentIndex);
    server.setOverride('/manifest.json', JSON.stringify(currentManifest));
    server.setOverride('/version.json', JSON.stringify(currentVersion));
    await tabA.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
    });
    await Promise.all([tabA, tabB].map(page => page.waitForFunction(
      () => document.querySelector('meta[name="app-version"]')?.content === '2026.12.05-RP114',
      null, { timeout: 20000 }
    )));
    await tabA.waitForTimeout(500);
    const announcementCount =
      await tabA.locator('#ummahsalah-update-announcement').count() +
      await tabB.locator('#ummahsalah-update-announcement').count();
    assert.equal(announcementCount, 1, 'exactly one tab announces RP-114 across a shared browser profile');
    assert.equal((await readSavedBookmarks(tabA)).length, 1, 'Quran bookmark survives multi-tab controller handover');
    assert.equal((await readSavedBookmarks(tabB)).length, 1, 'Quran bookmark is shared and retained in the second tab');
    await multiTabContext.close();
    console.log('PASS multi-tab update: both tabs hand over to RP-114 and exactly one version announcement is shown');

    assert.deepEqual(failures, [], 'No uncaught browser page errors');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
