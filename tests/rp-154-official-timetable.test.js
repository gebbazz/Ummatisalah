'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const timetable = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/masjid-al-iman-2026.json'), 'utf8'));
const executableData = app;

test('RP-155 restores all 365 original Masjid Al-Iman annual timetable dates and all Adhan/Iqamah fields', () => {
  assert.equal(timetable.mosqueId, 'al-iman-cphs');
  assert.equal(timetable.timezone, 'Europe/Copenhagen');
  assert.equal(timetable.year, 2026);
  assert.equal(Object.keys(timetable.days).length, 365);
  for (const [date, day] of Object.entries(timetable.days)) {
    assert.match(date, /^2026-\d{2}-\d{2}$/);
    for (const field of ['fajr','fajrIqamah','sunrise','dhuhr','dhuhrIqamah','asrMithl1','asrMithl2','asrIqamah','maghrib','maghribIqamah','isha','ishaIqamah']) {
      assert.match(day[field], /^\d{2}:\d{2}$/, `${date} ${field} must be a supplied HH:MM value`);
    }
  }
  assert.deepEqual(timetable.days['2026-12-02'], {
    fajr:'05:58',fajrIqamah:'06:08',sunrise:'08:08',dhuhr:'12:04',dhuhrIqamah:'12:14',
    asrMithl1:'13:30',asrMithl2:'13:30',asrIqamah:'13:40',maghrib:'15:49',maghribIqamah:'15:56',isha:'17:45',ishaIqamah:'17:55'
  });
});

test('RP-155 loads the timetable before app startup and gives verified local data precedence over calculations', () => {
  assert.match(app, /window\.__UMMAHSALAH_OFFICIAL_TIMETABLES__ = \{/);
  assert.match(executableData, /window\.__UMMAHSALAH_OFFICIAL_TIMETABLES__/);
  assert.match(app, /const OFFICIAL_MOSQUE_TIMETABLES = window\.__UMMAHSALAH_OFFICIAL_TIMETABLES__ \|\| \{\}/);
  assert.match(app, /const officialDay = officialSource && officialSource\.dates && officialSource\.dates\[isoDate\]/);
  assert.match(app, /Masjid Al-Iman official Yearly Calendar 2026/);
  assert.match(app, /return \{\s*source: `\$\{officialSource\.source\}/);
  assert.match(app, /Fajr: hhmmToMins\(officialDay\.fajr\)/);
  assert.match(app, /Fajr: hhmmToMins\(officialDay\.fajrIqamah\)/);
  const assignment = app.match(/window\.__UMMAHSALAH_OFFICIAL_TIMETABLES__ = (\{[\s\S]*?\});/);
  assert.ok(assignment, 'inline timetable object is present in the app shell');
  const context = { window: {} };
  vm.runInNewContext(`window.__UMMAHSALAH_OFFICIAL_TIMETABLES__ = ${assignment[1]};`, context);
  const liveDays = context.window.__UMMAHSALAH_OFFICIAL_TIMETABLES__['al-iman-cphs'].dates;
  assert.equal(Object.keys(liveDays).length, 365);
  assert.deepEqual(JSON.parse(JSON.stringify(liveDays['2026-12-02'])), timetable.days['2026-12-02']);
});

test('RP-159 keeps the annual timetable and provider data layer available offline in the required app shell', () => {
  assert.match(worker, /const REQUIRED_CORE = \[.*'\.\/index\.html'.*'\.\/assets\/js\/mosque-data-layer\.js'.*\]/);
  assert.match(worker, /event\.request\.mode === 'navigate'/);
  assert.match(app, /window\.__UMMAHSALAH_OFFICIAL_TIMETABLES__ = \{/);
  assert.match(app, /<script src=\"\.\/assets\/js\/mosque-data-layer\.js\"><\/script>/);
  assert.doesNotMatch(app, /const sw = String\.raw/);
});
