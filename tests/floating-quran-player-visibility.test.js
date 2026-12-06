'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const appSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('floating Quran player delayed hide cannot hide a session that has started', () => {
  const start = appSource.indexOf('    function updateVisibility() {', appSource.indexOf('function initQuranFloatingController'));
  const end = appSource.indexOf('\n    function syncPlayState(', start);
  assert.ok(start >= 0 && end > start, 'floating player visibility function exists');
  const helper = appSource.slice(start, end) + `
    globalThis.setActiveSession = value => { hasActiveSession = value; };
    globalThis.runUpdateVisibility = updateVisibility;
  `;

  const classes = new Set(['hidden', 'opacity-0', 'translate-y-4']);
  const timers = [];
  const classList = {
    add: (...values) => values.forEach(value => classes.add(value)),
    remove: (...values) => values.forEach(value => classes.delete(value)),
    contains: value => classes.has(value)
  };
  const context = {
    floatBar: { classList },
    requestAnimationFrame: callback => callback(),
    setTimeout: callback => { timers.push(callback); return timers.length; }
  };

  vm.runInNewContext(`
    let hasActiveSession = false;
    let isTopControlsOutOfView = false;
    ${helper}
  `, context);

  // The initial inactive state schedules a delayed hide.
  context.runUpdateVisibility();
  assert.equal(timers.length, 1);

  // Playback starts before that old timeout fires.
  context.setActiveSession(true);
  context.runUpdateVisibility();
  assert.equal(classList.contains('hidden'), false);

  // The stale timeout must not hide the now-active floating player.
  timers.shift()();
  assert.equal(classList.contains('hidden'), false);
  assert.equal(classList.contains('opacity-100'), true);

  // Once playback stops, a new delayed hide is still allowed.
  context.setActiveSession(false);
  context.runUpdateVisibility();
  timers.shift()();
  assert.equal(classList.contains('hidden'), true);
});

test('floating player delayed hide guard depends on session state, not header visibility', () => {
  assert.match(appSource, /if \(!hasActiveSession\) floatBar\.classList\.add\('hidden'\);/);
  assert.doesNotMatch(appSource, /if \(!hasActiveSession \|\| !isTopControlsOutOfView\) floatBar\.classList\.add\('hidden'\);/);
});
