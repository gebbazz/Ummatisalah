const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('<!-- TAB 5: NOTIFICATIONS & ISLAMIC EVENTS -->');
assert.notEqual(start, -1, 'notifications tab must exist');
const end = html.indexOf('<!-- TAB ', start + 10);
const section = html.slice(start, end === -1 ? undefined : end);

test('notification preferences keep all controls inside the prayer card', () => {
  const pushText = 'Delivery depends on browser, device, connectivity and the push service. It may not arrive at the exact prayer minute.</p>';
  const pushAt = section.indexOf(pushText);
  const timingAt = section.indexOf('id="notif-lead-select"');
  assert.notEqual(pushAt, -1, 'background push panel must exist');
  assert.ok(timingAt > pushAt, 'alert timing must follow background push');
  const between = section.slice(pushAt + pushText.length, timingAt);
  assert.match(between, /^\s*<\/div>\s*<div class="flex items-center justify-between/, 'only the background-push panel should close before alert timing');
  assert.doesNotMatch(between, /^\s*<\/div>\s*<\/div>/, 'prayer preferences card must not close prematurely');
  for (const id of ['notif-lead-select', 'sound-toggle-btn', 'test-iqamah-buzz-btn', 'test-kahf-popup-btn', 'prayer-alert-toggles', 'custom-reminder-form']) {
    assert.ok(section.includes('id="' + id + '"'), 'missing prayer control: ' + id);
    assert.ok(section.indexOf('id="' + id + '"') < section.indexOf('<!-- Islamic Events Notification List -->') || !section.includes('<!-- Islamic Events Notification List -->'), id + ' should be in notification tab');
  }
});

test('notification grid cards can shrink within the responsive grid', () => {
  assert.match(section, /lg:col-span-5 min-w-0/);
  assert.match(section, /lg:col-span-7 min-w-0/);
});
