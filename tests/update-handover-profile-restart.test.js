'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('RP-150 update handover test simulates a new worker in the same persistent profile', () => {
  const source = fs.readFileSync(path.join(__dirname, 'browser', 'update-handover-profile-restart.playwright.cjs'), 'utf8');
  assert.match(source, /registration\.update\(\)/);
  assert.match(source, /NEW_VERSION/);
  assert.match(source, /ummahsalah-v150-20261209/);
  assert.match(source, /UmmahSalah has been updated/);
  assert.match(source, /all Quran bookmarks survive service-worker update handover/);
  assert.match(source, /old app-shell cache is retired after successful activation/);
  assert.match(source, /context\.setOffline\(true\)/);
});

test('RP-150 versioned app metadata stays aligned across manifest, version file and service worker source', () => {
  const root = path.resolve(__dirname, '..');
  const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(app, /const APP_VERSION = '2026\.12\.09-RP149'/);
  assert.equal(manifest.version, version.version);
  assert.equal(version.cache, 'ummahsalah-v149-20261209');
  assert.match(worker, /ummahsalah-v149-20261209/);
});
