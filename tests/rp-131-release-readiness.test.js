'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const deployment = fs.readFileSync(path.join(root, 'DEPLOY_WEB_AND_IOS.md'), 'utf8');
const readiness = fs.readFileSync(path.join(root, 'docs', 'RP-131-RELEASE-READINESS.md'), 'utf8');

test('RP-131 required deployment app-shell files exist in repository root', () => {
  for (const file of ['index.html', 'sw.js', 'manifest.json', 'version.json', 'icon-512.jpg']) {
    assert.ok(fs.existsSync(path.join(root, file)), file + ' must exist in the deployment root');
  }
  for (const file of ['./', './index.html', './manifest.json', './version.json']) {
    assert.ok(worker.includes("'" + file + "'"), 'service worker required core includes ' + file);
  }
  assert.ok(worker.includes("'./icon-512.jpg'"), 'install icon remains an optional core asset');
  assert.equal(version.app, 'UmmahSalah');
  assert.ok(version.version && version.restorePoint && version.cache);
});

test('RP-131 manifest scope and start URL are internally consistent', () => {
  const base = new URL('https://release.example/app/');
  const manifestUrl = new URL('manifest.json', base);
  const scope = new URL(manifest.scope, manifestUrl);
  const start = new URL(manifest.start_url, manifestUrl);
  assert.equal(manifest.display, 'standalone');
  assert.ok(start.href.startsWith(scope.href), 'manifest start URL remains inside app scope');
  assert.ok(fs.existsSync(path.join(root, manifest.icons[0].src.replace(/^\.\//, ''))));
});

test('RP-131 deployment instructions include the actual required version metadata and HTTPS', () => {
  for (const required of ['index.html', 'sw.js', 'manifest.json', 'version.json', 'icon-512.jpg', 'HTTPS']) {
    assert.ok(deployment.includes(required), 'deployment guide must include ' + required);
  }
  assert.match(deployment, /publish the complete repository web root/i);
  assert.match(deployment, /version\.json.*required/i);
});

test('RP-131 documentation does not misrepresent local reminders as remote push', () => {
  assert.match(app, /These are local browser reminders while UmmahSalah is open—not remote push alerts\./);
  assert.match(app, /const permission = await Notification\.requestPermission\(\)/);
  assert.match(deployment, /not remote push alerts/i);
  assert.match(deployment, /Do not advertise reliable closed-app\/background prayer notifications/i);
  assert.match(readiness, /NOT READY FOR PRODUCTION RELEASE/);
  assert.match(readiness, /Physical-device acceptance — pending/);
});

test('RP-131 does not claim native binaries or physical-device checks are complete', () => {
  assert.match(deployment, /do not by themselves prove that a signed iOS.*ready/i);
  assert.match(deployment, /desktop Chromium test is not a substitute/i);
  assert.match(readiness, /Physical Android and iOS\/iPadOS testing is outstanding/);
  assert.match(readiness, /Native store packages\/signing and store submission are not established/);
});
test('RP-149 release version is synchronized across app, manifest, service worker and version metadata', () => {
  assert.equal(version.version, '2026.12.09-RP149');
  assert.equal(version.restorePoint, 'RP-149');
  assert.equal(version.cache, 'ummahsalah-v149-20261209');
  assert.equal(manifest.version, version.version);
  assert.ok(manifest.start_url.includes(version.version));
  assert.match(app, /<meta name="app-version" content="2026\.12\.09-RP149"\s*\/>/);
  assert.match(app, /const APP_VERSION = '2026\.12\.09-RP149'/);
  assert.match(worker, /const CACHE = 'ummahsalah-v149-20261209'/);
});

