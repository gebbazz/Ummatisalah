'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const workerSource = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const appSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function createWorkerHarness({ clients = [], scope = 'https://app.example/' } = {}) {
  const handlers = {};
  const notifications = [];
  const opened = [];
  const self = {
    location: { origin: 'https://app.example' },
    registration: {
      scope,
      async showNotification(title, options) {
        notifications.push({ title, options });
      }
    },
    clients: {
      async matchAll() { return clients; },
      async openWindow(url) { opened.push(url); return { url }; },
      async claim() {}
    },
    skipWaiting() {},
    addEventListener(type, handler) { handlers[type] = handler; }
  };
  vm.runInNewContext(workerSource, { self, URL, Promise, String });
  return { handlers, notifications, opened };
}

test('RP-132 service worker displays a validated same-origin background push notification', async () => {
  const harness = createWorkerHarness();
  let completion;
  harness.handlers.push({
    data: { json: () => ({
      title: 'Prayer Reminder — Fajr',
      body: 'Your saved mosque: Fajr is approaching.',
      url: '/index.html?tab=prayers',
      tag: 'prayer-fajr-2026-12-06'
    }) },
    waitUntil(promise) { completion = promise; }
  });
  await completion;
  assert.equal(harness.notifications.length, 1);
  assert.equal(harness.notifications[0].title, 'Prayer Reminder — Fajr');
  assert.equal(harness.notifications[0].options.body, 'Your saved mosque: Fajr is approaching.');
  assert.equal(harness.notifications[0].options.data.url, 'https://app.example/index.html?tab=prayers');
  assert.equal(harness.notifications[0].options.tag, 'prayer-fajr-2026-12-06');
  assert.equal(harness.notifications[0].options.renotify, false);
  assert.equal(Object.hasOwn(harness.notifications[0].options, 'icon'), false, 'let iOS use the installed web-app icon instead of an oversized notification graphic');
  assert.equal(Object.hasOwn(harness.notifications[0].options, 'image'), false, 'do not attach unsupported rich notification artwork');
});

test('RP-132 push payload cannot direct notification clicks to an external origin', async () => {
  const harness = createWorkerHarness();
  let completion;
  harness.handlers.push({
    data: { json: () => ({ title: 'Reminder', url: 'https://attacker.example/phish' }) },
    waitUntil(promise) { completion = promise; }
  });
  await completion;
  assert.equal(harness.notifications[0].options.data.url, 'https://app.example/index.html');
});

test('RP-132 malformed or text-only push payload safely falls back to bounded defaults', async () => {
  const harness = createWorkerHarness();
  let completion;
  harness.handlers.push({
    data: { json() { throw new Error('not JSON'); }, text() { return 'Plain reminder'; } },
    waitUntil(promise) { completion = promise; }
  });
  await completion;
  assert.equal(harness.notifications[0].title, 'UmmahSalah Prayer Reminder');
  assert.equal(harness.notifications[0].options.body, 'Plain reminder');
  assert.equal(harness.notifications[0].options.data.url, 'https://app.example/index.html');
});

test('RP-132 notification click focuses an existing app window and navigates only within origin', async () => {
  const actions = [];
  const client = {
    url: 'https://app.example/index.html',
    async navigate(url) { actions.push(['navigate', url]); this.url = url; },
    async focus() { actions.push(['focus']); }
  };
  const harness = createWorkerHarness({ clients: [client] });
  let completion;
  let closed = false;
  harness.handlers.notificationclick({
    notification: {
      data: { url: 'https://attacker.example/steal' },
      close() { closed = true; }
    },
    waitUntil(promise) { completion = promise; }
  });
  await completion;
  assert.equal(closed, true);
  assert.deepEqual(actions, [
    ['focus']
  ]);
  assert.deepEqual(harness.opened, []);
});

test('RP-132 notification click opens the app when no app window exists', async () => {
  const harness = createWorkerHarness();
  let completion;
  harness.handlers.notificationclick({
    notification: { data: { url: '/index.html?source=prayer-push' }, close() {} },
    waitUntil(promise) { completion = promise; }
  });
  await completion;
  assert.deepEqual(harness.opened, ['https://app.example/index.html?source=prayer-push']);
});

test('RP-157 public deployment modal removes source exports while the canonical push worker remains available', () => {
  assert.doesNotMatch(appSource, /id=\"dl-(?:html|manifest|sw|rp|all)-btn\"/);
  assert.doesNotMatch(appSource, /function triggerFileDownload/);
  assert.doesNotMatch(appSource, /app\.netlify\.com\/drop/);
  assert.match(appSource, /navigator\.serviceWorker\.register\('\.\/sw\.js'/);
  assert.match(appSource, /Add to Home Screen/);
  assert.match(workerSource, /self\.addEventListener\('push'/);
  assert.match(workerSource, /self\.addEventListener\('notificationclick'/);
});

test('RP-132 null and array JSON payloads safely use default notification content', async () => {
  for (const parsed of [null, ['unexpected']]) {
    const harness = createWorkerHarness();
    let completion;
    harness.handlers.push({
      data: { json: () => parsed },
      waitUntil(promise) { completion = promise; }
    });
    await completion;
    assert.equal(harness.notifications[0].title, 'UmmahSalah Prayer Reminder');
    assert.equal(harness.notifications[0].options.body, 'A prayer reminder is ready.');
  }
});

test('RP-140 project-site push resolves legacy root payload within installed scope', async () => {
  const harness = createWorkerHarness({ scope: 'https://app.example/Ummatisalah/' });
  let completion;
  harness.handlers.push({ data: { json: () => ({ url: '/index.html?tab=prayers' }) }, waitUntil(p) { completion = p; } });
  await completion;
  assert.equal(harness.notifications[0].options.data.url, 'https://app.example/Ummatisalah/index.html?tab=prayers');
});

test('RP-140 notification click skips unrelated same-origin windows and blocks out-of-scope destinations', async () => {
  let focused = false;
  const harness = createWorkerHarness({ scope: 'https://app.example/Ummatisalah/', clients: [{ url: 'https://app.example/other/', async focus() { focused = true; } }] });
  let completion;
  harness.handlers.notificationclick({ notification: { data: { url: '/other/' }, close() {} }, waitUntil(p) { completion = p; } });
  await completion;
  assert.equal(focused, false);
  assert.deepEqual(harness.opened, ['https://app.example/Ummatisalah/index.html']);
});
