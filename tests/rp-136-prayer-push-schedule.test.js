'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const generator = path.join(root, 'scripts', 'generate-vapid-secrets.cjs');

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, 'expected function markers exist');
  return source.slice(start, end);
}

function scheduleContext({ nowIso = '2026-12-07T00:00:00.000Z', mosque = {}, state = {} } = {}) {
  const fixedNow = Date.parse(nowIso);
  class FixedDate extends Date {
    static now() { return fixedNow; }
  }
  const addDaysIso = (iso, delta) => {
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day + delta, 12)).toISOString().slice(0, 10);
  };
  const defaultSchedule = {
    adhan: { Fajr: 360, Sunrise: 420, Dhuhr: 720, Asr: 900, Maghrib: 1080, Isha: 1200 },
    iqamah: { Fajr: 375, Sunrise: null, Dhuhr: 735, Asr: 915, Maghrib: 1095, Isha: 1215 },
    jumuah: '12:30',
    jumuahIqamah: '13:00'
  };
  const source = extractBetween(
    app,
    '    function localPrayerDateTimeToUtc(',
    '    async function refreshPushReminderScheduleIfSubscribed('
  );
  const context = {
    Date: FixedDate,
    Intl,
    Math,
    Number,
    JSON,
    String,
    Array,
    state: {
      prayerAlerts: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true, Jumuah: true },
      alertLead: '0',
      ...state
    },
    getSelectedMosque: () => ({
      id: 'test-mosque',
      name: 'Test Mosque',
      tz: 'Europe/Copenhagen',
      scheduleVerified: true,
      ...mosque
    }),
    getDenmarkNowParts: (tz) => ({
      iso: nowIso.slice(0, 10),
      tzName: tz || 'Europe/Copenhagen'
    }),
    addDaysIso,
    getPrayerScheduleForDate: () => defaultSchedule,
    hhmmToMins: (value) => {
      const [hour, minute] = value.split(':').map(Number);
      return hour * 60 + minute;
    }
  };
  vm.createContext(context);
  vm.runInContext(source + '\nglobalThis.__convert = localPrayerDateTimeToUtc; globalThis.__build = buildNextPrayerPushReminders;', context);
  return context;
}

test('RP-136 local prayer-time conversion correctly crosses Copenhagen spring and autumn DST changes', () => {
  const ctx = scheduleContext();
  const spring = ctx.__convert('2027-03-28', 4 * 60, 'Europe/Copenhagen');
  const autumn = ctx.__convert('2027-10-31', 4 * 60, 'Europe/Copenhagen');
  assert.equal(spring.toISOString(), '2027-03-28T02:00:00.000Z');
  assert.equal(autumn.toISOString(), '2027-10-31T03:00:00.000Z');
});

test('RP-136 seven-day schedule respects all daily toggles and adds only one verified Friday Jumuah', () => {
  const ctx = scheduleContext();
  const reminders = ctx.__build();
  assert.equal(reminders.length, 36);
  assert.equal(reminders.filter(item => item.prayer_name === 'Jumuah').length, 1);
  assert.ok(reminders.every(item => Date.parse(item.scheduled_at) > Date.parse('2026-12-07T00:00:00.000Z')));
  assert.ok(reminders.every(item => item.timezone === 'Europe/Copenhagen'));
});

test('RP-136 schedule respects disabled prayer toggles and does not queue unverified Jumuah', () => {
  const ctx = scheduleContext({
    state: {
      prayerAlerts: { Fajr: true, Dhuhr: false, Asr: false, Maghrib: true, Isha: false, Jumuah: false },
      alertLead: '10'
    }
  });
  const reminders = ctx.__build();
  assert.equal(reminders.length, 14);
  assert.ok(reminders.every(item => ['Fajr', 'Maghrib'].includes(item.prayer_name)));
});

test('RP-136 Iqamah reminders are suppressed when mosque congregation times are unverified', () => {
  const ctx = scheduleContext({
    mosque: { scheduleVerified: false },
    state: { alertLead: 'iqamah' }
  });
  assert.equal(ctx.__build().length, 0);
});

test('RP-136 VAPID generator creates a valid P-256 private JWK and independent dispatch secret', () => {
  const result = spawnSync(process.execPath, [generator, 'mailto:security@example.invalid'], {
    encoding: 'utf8',
    cwd: root
  });
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  const jwk = JSON.parse(output.VAPID_PRIVATE_KEY);
  assert.equal(jwk.kty, 'EC');
  assert.equal(jwk.crv, 'P-256');
  assert.ok(jwk.d && jwk.x && jwk.y);
  assert.equal(output.VAPID_SUBJECT, 'mailto:security@example.invalid');
  assert.match(output.PUSH_DISPATCH_SECRET, /^[A-Za-z0-9_-]{43}$/);
});

test('RP-136 VAPID generator refuses to run without an explicit contact subject', () => {
  const result = spawnSync(process.execPath, [generator], { encoding: 'utf8', cwd: root });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Usage:/);
});
