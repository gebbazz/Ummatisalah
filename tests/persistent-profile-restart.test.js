'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('RP-128 persistent-profile browser test closes and reopens Chromium with the same profile', () => {
  const source = fs.readFileSync(path.join(__dirname, 'browser', 'persistent-profile-restart.playwright.cjs'), 'utf8');
  assert.match(source, /launchPersistentContext\(profile/);
  assert.match(source, /await context\.close\(\)/);
  assert.match(source, /context\.setOffline\(true\)/);
  assert.match(source, /cached app shell opens after full browser restart while offline/);
  assert.match(source, /all bookmarks survive full browser restart/);
  assert.match(source, /verse bookmark/);
});

test('RP-128 persistence test asserts legacy chapter, verse and new chapter bookmark records', () => {
  const source = fs.readFileSync(path.join(__dirname, 'browser', 'persistent-profile-restart.playwright.cjs'), 'utf8');
  assert.match(source, /Number\(item\.num\) === 18/);
  assert.match(source, /item\.type === 'verse'.*Number\(item\.ayah\) === 1/);
  assert.match(source, /Number\(item\.num\) === 2/);
  assert.match(source, /PASS reconnection: profile data remains intact/);
});
