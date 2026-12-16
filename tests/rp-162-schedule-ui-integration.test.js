'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));

function embeddedOfficialTimetables() {
  const marker = 'window.__UMMAHSALAH_OFFICIAL_TIMETABLES__ = ';
  const start = app.indexOf(marker);
  assert.notEqual(start, -1, 'official timetable assignment exists');
  const jsonStart = start + marker.length;
  const jsonEnd = app.indexOf(';', jsonStart);
  assert.ok(jsonEnd > jsonStart, 'official timetable JSON terminator exists');
  return JSON.parse(app.slice(jsonStart, jsonEnd));
}

test('RP-162 renders a dedicated schedule-source status row in the timetable view', () => {
  assert.match(app, /id="schedule-source-meta"/);
  assert.match(app, /id="schedule-source-badge"/);
  assert.match(app, /id="schedule-source-detail"/);
  assert.match(app, /renderScheduleSourceStatus\(sched\)/);
});

test('RP-162 checks embedded official timetable data before consulting browser schedule cache', () => {
  const start = app.indexOf('function getPrayerScheduleForDate(mosque, isoDate)');
  const end = app.indexOf('// 4. HIJRI & GREGORIAN DUAL CALENDAR ENGINE', start);
  const source = app.slice(start, end);
  assert.ok(source.indexOf('if (officialDay)') >= 0);
  assert.ok(source.indexOf('if (officialDay)') < source.indexOf('readCachedPrayerSchedule(mosque, isoDate)'));
  assert.match(source, /kind: 'embedded-official'/);
});

test('RP-162 only uses cached schedules for the same mosque timezone and supported source types', () => {
  assert.match(app, /snapshot\.timezone !== expectedTimezone/);
  assert.match(app, /\['local-official', 'mosque-authorized', 'provider'\]\.includes\(snapshot\.provenance\.sourceType\)/);
  assert.match(app, /MOSQUE_DATA_LAYER\.validTime\(slot\.adhan\)/);
});

test('RP-162 rejects stale cached schedules while online and clearly labels offline fallback', () => {
  assert.match(app, /cachedSchedule\.freshness === 'fresh' \|\| isOffline/);
  assert.match(app, /Stale saved schedule · offline fallback/);
  assert.match(app, /older than 24 hours; its times were not used while online/);
  assert.match(app, /Confirm these older times with the mosque/);
});

test('RP-162 hides Iqamah from cached schedules that lack explicit verification evidence', () => {
  assert.match(app, /sched\.scheduleMeta\.kind === 'cached-snapshot'[\s\S]*?sched\.scheduleMeta\.verified === true/);
  assert.match(app, /const dayCongregationVerified = dSched\.scheduleMeta[\s\S]*?dSched\.scheduleMeta\.verified === true/);
});

test('RP-162 leaves the user-supplied Masjid Al-Iman 13 December 2026 timetable values unchanged', () => {
  const timetable = embeddedOfficialTimetables();
  const day = timetable['al-iman-cphs'].dates['2026-12-13'];
  assert.equal(day.fajr, '06:10');
  assert.equal(day.fajrIqamah, '06:20');
  assert.equal(day.sunrise, '08:23');
  assert.equal(day.dhuhr, '12:09');
  assert.equal(day.dhuhrIqamah, '12:19');
  assert.equal(day.maghrib, '15:44');
  assert.equal(day.isha, '17:42');
});

test('RP-172 release metadata stays synchronized', () => {
  assert.equal(version.version, '2026.12.16-RP172');
  assert.equal(version.restorePoint, 'RP-172');
  assert.equal(version.cache, 'ummahsalah-v172-20261216');
  assert.match(app, /<meta name="app-version" content="2026\.12\.13-RP162"/);
});
