'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const PUSH_ORIGIN = 'https://ummahsalah-push-api.gebbaz.workers.dev';
const VAPID_PUBLIC_KEY = 'B'.repeat(87);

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
      const types = {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.json': 'application/json',
        '.jpg': 'image/jpeg',
        '.png': 'image/png'
      };
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, 'localhost', () => resolve(server));
  });
}

async function installPushBrowserStubs(page) {
  await page.addInitScript(() => {
    const state = {
      permissionRequests: 0,
      subscribeCalls: 0,
      unsubscribeCalls: 0,
      subscription: null
    };
    const subscriptionData = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/ummahsalah-test-endpoint',
      expirationTime: null,
      keys: {
        p256dh: 'A'.repeat(87),
        auth: 'B'.repeat(22)
      }
    };
    const subscription = {
      endpoint: subscriptionData.endpoint,
      toJSON: () => JSON.parse(JSON.stringify(subscriptionData)),
      unsubscribe: async () => {
        state.unsubscribeCalls += 1;
        state.subscription = null;
        return true;
      }
    };
    const registration = {
      pushManager: {
        getSubscription: async () => state.subscription,
        subscribe: async () => {
          state.subscribeCalls += 1;
          state.subscription = subscription;
          return subscription;
        }
      },
      showNotification: async () => {},
      update: async () => {},
      active: { scriptURL: location.origin + '/sw.js' }
    };
    const serviceWorker = {
      controller: null,
      ready: Promise.resolve(registration),
      register: async () => registration,
      addEventListener: () => {},
      removeEventListener: () => {}
    };

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: serviceWorker
    });
    class TestNotification {}
    TestNotification.permission = 'default';
    TestNotification.requestPermission = async () => {
      state.permissionRequests += 1;
      TestNotification.permission = 'granted';
      return 'granted';
    };
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: TestNotification
    });
    Object.defineProperty(window, 'PushManager', {
      configurable: true,
      value: function PushManager() {}
    });
    window.__pushTestState = state;
  });
}

async function main() {
  const server = await startServer();
  const origin = 'http://localhost:' + server.address().port;
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const apiCalls = [];
  const pageErrors = [];

  try {
    await installPushBrowserStubs(page);
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.origin === PUSH_ORIGIN) {
        const pathName = url.pathname;
        const method = route.request().method();
        const body = route.request().postDataJSON() || {};
        apiCalls.push({ path: pathName, method, body });

        if (pathName === '/api/push-config' && method === 'GET') {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ vapidPublicKey: VAPID_PUBLIC_KEY })
          });
        }
        if (pathName === '/api/push-subscriptions' && method === 'POST') {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ ok: true, subscribed: body.action === 'subscribe' })
          });
        }
        if (pathName === '/api/schedule-prayer-reminders' && method === 'POST') {
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ ok: true, scheduled: Array.isArray(body.reminders) ? body.reminders.length : 0 })
          });
        }
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Unexpected API request' }) });
      }
      if (url.hostname === 'cdn.tailwindcss.com') {
        return route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: "window.tailwind = window.tailwind || {}; const style = document.createElement('style'); style.textContent = '.hidden{display:none!important}'; document.head.appendChild(style);"
        });
      }
      return route.abort();
    });
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' });
    await page.locator('button[data-tab="notifications"]').click();
    await page.locator('#enable-background-push-btn').waitFor({ state: 'visible' });

    const beforeOptIn = await page.evaluate(() => ({
      permissionRequests: window.__pushTestState.permissionRequests,
      subscriptionCalls: window.__pushTestState.subscribeCalls,
      token: localStorage.getItem('ummahsalah_push_installation_token_v1')
    }));
    assert.equal(beforeOptIn.permissionRequests, 0, 'the app must not request notification permission before explicit opt-in');
    assert.equal(beforeOptIn.subscriptionCalls, 0, 'the app must not create a push subscription before explicit opt-in');
    assert.equal(beforeOptIn.token, null, 'the app must not create an installation token before explicit opt-in');

    await page.locator('#enable-background-push-btn').click();
    await page.waitForFunction(() => window.__pushTestState.subscribeCalls === 1);
    await page.waitForFunction(() => document.getElementById('disable-background-push-btn').disabled === false);

    const enabled = await page.evaluate(() => ({
      permissionRequests: window.__pushTestState.permissionRequests,
      subscribeCalls: window.__pushTestState.subscribeCalls,
      token: localStorage.getItem('ummahsalah_push_installation_token_v1'),
      status: document.getElementById('background-push-status').textContent
    }));
    assert.equal(enabled.permissionRequests, 1, 'permission is requested once, after the user clicks Enable');
    assert.equal(enabled.subscribeCalls, 1, 'the browser creates one subscription');
    assert.match(enabled.token || '', /^[A-Za-z0-9_-]{40,100}$/, 'a random installation token is persisted');
    assert.match(enabled.status, /Background push is enabled|upcoming prayer reminders queued/i);

    const configCall = apiCalls.find(call => call.path === '/api/push-config');
    const subscribeCall = apiCalls.find(call => call.path === '/api/push-subscriptions' && call.body.action === 'subscribe');
    const scheduleCall = apiCalls.find(call => call.path === '/api/schedule-prayer-reminders');
    assert.ok(configCall && configCall.method === 'GET', 'the client retrieves only the public VAPID key');
    assert.ok(subscribeCall, 'the client registers the browser subscription with the backend');
    assert.equal(subscribeCall.body.installationToken, enabled.token);
    assert.ok(scheduleCall, 'the client sends its computed prayer reminder schedule');
    assert.equal(scheduleCall.body.installationToken, enabled.token);
    assert.ok(Array.isArray(scheduleCall.body.reminders), 'the schedule payload contains a reminder array');
    assert.ok(scheduleCall.body.reminders.length > 0, 'the selected mosque produces upcoming prayer reminders');
    for (const reminder of scheduleCall.body.reminders) {
      assert.ok(Number.isFinite(Date.parse(reminder.scheduled_at)), 'each scheduled reminder has an ISO date');
      assert.ok(reminder.timezone, 'each reminder includes its mosque timezone');
    }
    console.log('PASS explicit opt-in: permission, subscription, token registration and prayer schedule');

    await page.locator('#disable-background-push-btn').click();
    await page.waitForFunction(() => window.__pushTestState.unsubscribeCalls === 1);
    await page.waitForFunction(() => document.getElementById('disable-background-push-btn').disabled === true);
    const disabled = await page.evaluate(() => ({
      unsubscribeCalls: window.__pushTestState.unsubscribeCalls,
      token: localStorage.getItem('ummahsalah_push_installation_token_v1'),
      subscriptionExists: !!window.__pushTestState.subscription
    }));
    const unsubscribeCall = apiCalls.find(call => call.path === '/api/push-subscriptions' && call.body.action === 'unsubscribe');
    assert.ok(unsubscribeCall, 'the backend receives an unsubscribe request');
    assert.equal(unsubscribeCall.body.installationToken, enabled.token);
    assert.equal(disabled.unsubscribeCalls, 1, 'the browser push subscription is removed');
    assert.equal(disabled.subscriptionExists, false);
    assert.equal(disabled.token, null, 'the local installation token is removed');
    assert.equal(pageErrors.length, 0, 'the browser flow has no uncaught page errors');
    console.log('PASS explicit opt-out: queued backend jobs are cancelled and local subscription/token are removed');
  } finally {
    await context.close();
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
