'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('RP-154 exposes the exact running version in the shared browser and installed-app header', () => {
  assert.match(app, /id="app-version-badge"/);
  assert.match(app, /versionBadge\.textContent = 'Version ' \+ APP_VERSION/);
  assert.match(app, /versionBadge\.addEventListener\('click', \(\) => showAppUpdateAnnouncement\(APP_VERSION, false\)\)/);
  assert.match(app, /Current version: /);
  assert.match(app, /This is the version currently running in this browser or installed app\./);
});

test('RP-154 preserves the one-time update announcement while offering a manual version-information dialog', () => {
  assert.match(app, /previousVersion && previousVersion !== APP_VERSION/);
  assert.match(app, /showAppUpdateAnnouncement\(APP_VERSION\)/);
  assert.match(app, /function showAppUpdateAnnouncement\(version, isUpdate = true\)/);
  assert.match(app, /isUpdate \? 'UmmahSalah has been updated' : 'UmmahSalah version information'/);
});

test('RP-154 push notifications omit oversized icon and rich image options for cleaner iOS rendering', () => {
  const pushBlock = worker.slice(worker.indexOf("self.addEventListener('push'"), worker.indexOf("self.addEventListener('notificationclick'"));
  assert.doesNotMatch(pushBlock, /\bicon\s*:/);
  assert.doesNotMatch(pushBlock, /\bimage\s*:/);
  assert.match(pushBlock, /renotify:\s*false/);
});