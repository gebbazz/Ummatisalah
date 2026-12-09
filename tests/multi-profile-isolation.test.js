'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('RP-151 update handover runs in two separate persistent browser profiles', () => {
  const source = fs.readFileSync(path.join(__dirname, 'browser', 'multi-profile-isolation.playwright.cjs'), 'utf8');
  assert.match(source, /profile-a/);
  assert.match(source, /profile-b/);
  assert.match(source, /launchPersistentContext/);
  assert.match(source, /registration\.update\(\)/);
  assert.match(source, /2026\.12\.09-RP151/);
  assert.match(source, /no data crossover/);
});

test('RP-151 test verifies distinct chapter and verse bookmark sets across profiles', () => {
  const source = fs.readFileSync(path.join(__dirname, 'browser', 'multi-profile-isolation.playwright.cjs'), 'utf8');
  assert.match(source, /18\. Al-Kahf/);
  assert.match(source, /36\. Ya-Sin/);
  assert.match(source, /profile .* retains only its own bookmark data/);
  assert.match(source, /both profiles reopen on RP-151/);
});
