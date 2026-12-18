'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

test('RP-127 PWA manifest uses standalone display and an in-scope start URL', () => {
  const manifestUrl = new URL('manifest.json', 'https://app.example/');
  const scope = new URL(manifest.scope, manifestUrl);
  const start = new URL(manifest.start_url, manifestUrl);
  assert.equal(manifest.display, 'standalone');
  assert.ok(start.href.startsWith(scope.href));
  assert.ok(manifest.icons.length > 0);
  assert.equal(manifest.icons[0].sizes, '512x512');
  assert.equal(manifest.icons[0].type, 'image/jpeg');
  assert.ok(fs.existsSync(path.join(root, manifest.icons[0].src.replace(/^\.\//, ''))));
  assert.match(app, /<link rel="manifest" href="\.\//);
  assert.match(app, /<link rel="apple-touch-icon"/);
});

test('RP-127 service worker registers on secure contexts and localhost development', () => {
  assert.match(app, /navigator\.serviceWorker\.register\('\.\/sw\.js', \{ updateViaCache: 'none' \}\)/);
  assert.match(app, /location\.protocol !== 'https:' && location\.hostname !== 'localhost'/);
  assert.match(worker, /event\.request\.mode === 'navigate'/);
  assert.match(worker, /caches\.match\('\.\/index\.html'\)/);
});

test('RP-127 offline shell fallback and app cache cleanup stay same-origin and scoped', () => {
  assert.match(worker, /if \(url\.origin !== self\.location\.origin\) return;/);
  assert.match(worker, /const REQUIRED_CORE = \['\.\/', '\.\/index\.html', '\.\/manifest\.json', '\.\/version\.json', '\.\/assets\/js\/mosque-data-layer\.js'\]/);
  assert.match(worker, /await cache\.addAll\(REQUIRED_CORE/);
  assert.match(worker, /if \(event\.request\.mode === 'navigate'\)[\s\S]*?caches\.match\('\.\/index\.html'\)/);
  assert.match(worker, /isAppShellCache/);
  assert.doesNotMatch(worker, /caches\.delete\([^)]*quran/i);
});

test('RP-127 browser acceptance test exercises real service-worker install and offline navigation', () => {
  const browserTest = fs.readFileSync(path.join(__dirname, 'browser', 'pwa-install-offline.playwright.cjs'), 'utf8');
  assert.match(browserTest, /navigator\.serviceWorker\.ready/);
  assert.match(browserTest, /context\.setOffline\(true\)/);
  assert.match(browserTest, /context\.setOffline\(false\)/);
  assert.match(browserTest, /manifest\.display/);
  assert.match(browserTest, /versioned app-shell cache is installed/);
});


test('RP-188 PWA fixture uses app-allowed localhost and bounded actual worker readiness', () => {
  const browserTest = fs.readFileSync(path.join(__dirname, 'browser', 'pwa-install-offline.playwright.cjs'), 'utf8');
  // index.html intentionally allows HTTP development only on hostname localhost.
  assert.match(app, /location\.protocol !== 'https:' && location\.hostname !== 'localhost'/);
  assert.match(browserTest, /server\.listen\(0, 'localhost'/);
  assert.match(browserTest, /const origin = 'http:\/\/localhost:'/);
  assert.match(browserTest, /Promise\.race\(\[[\s\S]*?navigator\.serviceWorker\.ready[\s\S]*?setTimeout/);
  assert.match(browserTest, /waitForControlledSnapshot\(page, registration\.scriptURL\)/);
  assert.match(browserTest, /assert\.equal\(offline\.workerReady, true\)/);
});

test('RP-189 first worker claim reload is isolated from manifest and cache assertions', () => {
  const fixture = fs.readFileSync(path.join(__dirname, 'browser', 'pwa-install-offline.playwright.cjs'), 'utf8');
  assert.match(app, /navigator\.serviceWorker\.addEventListener\('controllerchange', reloadForNewController\)/);
  assert.match(fixture, /await page\.close\(\);\s*page = await context\.newPage\(\)/);
  assert.match(fixture, /url\.origin !== origin/);
  assert.match(fixture, /context\.request\.get\(manifestUrl\.href\)/);
  assert.match(fixture, /cacheInfo\.manifestCached, true/);
  assert.match(fixture, /offline\.controller, true/);
});

test('RP-190 cross-engine outage fixture forces origin transport failure and uncached URL, then real recovery', () => {
  const fixture = fs.readFileSync(path.join(__dirname, 'browser', 'pwa-install-offline.playwright.cjs'), 'utf8');
  assert.match(fixture, /req\.socket\.destroy\(\)/);
  assert.match(fixture, /outage navigation is not already cached by exact URL/);
  assert.match(fixture, /network\.failed\.has\(outageUrl\.pathname \+ outageUrl\.search\)/);
  assert.match(fixture, /network\.served\.has\(recoveryUrl\.pathname \+ recoveryUrl\.search\)/);
  assert.match(fixture, /if \(launched\.config\.engine === 'chromium'\)/);
  assert.match(fixture, /NOT TESTED: browser offline emulation for this engine/);
});

test('RP-193 outage and recovery require exact active registration plus matching controller', () => {
  const fixture = fs.readFileSync(path.join(__dirname, 'browser', 'pwa-install-offline.playwright.cjs'), 'utf8');
  const observer = fs.readFileSync(path.join(__dirname, 'browser', 'rp209-worker-observation.cjs'), 'utf8');
  assert.match(observer, /navigator\.serviceWorker\.getRegistration\(location\.href\)/);
  assert.match(observer, /registration\.active\.state === 'activated'/);
  assert.match(observer, /navigator\.serviceWorker\.controller\?\.scriptURL === expectedScript/);
  assert.match(observer, /Offline worker readiness deadline exceeded/);
});

test('RP-195 active registration and matching controller are asserted from the same successful poll observation', () => {
  const fixture = fs.readFileSync(path.join(__dirname, 'browser', 'pwa-install-offline.playwright.cjs'), 'utf8');
  const observer = fs.readFileSync(path.join(__dirname, 'browser', 'rp209-worker-observation.cjs'), 'utf8');
  assert.match(observer, /JSON\.stringify\(\{ workerReady, controller, title: document\.title \}\)/);
  assert.match(fixture, /const offline = await waitForControlledSnapshot\(page, registration\.scriptURL\)/);
  assert.match(fixture, /assert\.equal\(offline\.controller, true\)/);
  assert.match(fixture, /assert\.equal\(offline\.workerReady, true\)/);
});
