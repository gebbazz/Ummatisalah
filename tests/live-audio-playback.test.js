'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SOURCES } = require('./live-audio-source-smoke.cjs');

test('real browser audio playback smoke covers both reciters and all eight representative Ayahs', () => {
  assert.equal(SOURCES.length, 8);
  assert.deepEqual([...new Set(SOURCES.map(source => source.reciter))], [
    'Saad al-Ghamdi',
    'Yasir al-Dawsari'
  ]);
  assert.equal(new Set(SOURCES.map(source => source.url)).size, 8);
});

test('real browser playback test uses actual media URLs without replacing them with mocked responses', () => {
  const script = fs.readFileSync(path.join(__dirname, 'browser', 'live-audio-playback.playwright.cjs'), 'utf8');
  assert.match(script, /new Audio\(\)/);
  assert.match(script, /audio\.src = url/);
  assert.match(script, /await audio\.play\(\)/);
  assert.match(script, /audio\.currentTime >= 0\.15/);
  assert.match(script, /--autoplay-policy=no-user-gesture-required/);
  assert.match(script, /!errorText\.includes\('ERR_ABORTED'\)/, 'expected abort after pausing a playing media element is not treated as a playback failure');
  assert.doesNotMatch(script, /page\.route\s*\(/);
});
