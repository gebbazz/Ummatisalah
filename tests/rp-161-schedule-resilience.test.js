'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'assets/js/mosque-data-layer.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const context = { module: { exports: {} }, Intl, Date, Object, Array, Number, String, RegExp, URL };
vm.runInNewContext(source, context, { filename: 'mosque-data-layer.js' });
const data = context.module.exports;

const makeSnapshot = (overrides = {}) => ({
  mosqueId: 'al-iman-cphs',
  date: '2026-12-13',
  timezone: 'Europe/Copenhagen',
  times: {
    fajr: { adhan: '05:58', iqamah: '06:08' },
    sunrise: { adhan: '08:08' },
    dhuhr: { adhan: '12:04', iqamah: '12:14' },
    asr: { adhan: '13:30', iqamah: '13:40' },
    maghrib: { adhan: '15:49', iqamah: '15:56' },
    isha: { adhan: '17:45', iqamah: '17:55' },
    jumuah: { khutbah: '12:30', iqamah: '13:00' }
  },
  provenance: {
    sourceType: 'local-official',
    sourceId: 'al-iman-calendar-2026',
    sourceLabel: 'Masjid Al-Iman official 2026 timetable',
    sourceUrl: 'https://example.org/timetable',
    verified: true,
    verifiedBy: 'Mosque administrator',
    verifiedAt: '2026-12-01',
    retrievedAt: '2026-12-13T10:00:00Z',
    validFrom: '2026-01-01',
    validThrough: '2026-12-31'
  },
  ...overrides
});

function fakeStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test('RP-161 normalizes separate Adhan, Iqamah and Jumuah fields without calculating missing values', () => {
  const snapshot = data.normalizeScheduleSnapshot(makeSnapshot());
  assert.equal(snapshot.schemaVersion, 1);
  assert.equal(snapshot.times.fajr.adhan, '05:58');
  assert.equal(snapshot.times.fajr.iqamah, '06:08');
  assert.equal(snapshot.times.sunrise.adhan, '08:08');
  assert.equal(snapshot.times.sunrise.iqamah, undefined);
  assert.equal(snapshot.times.jumuah.khutbah, '12:30');
  assert.equal(snapshot.times.jumuah.iqamah, '13:00');
  assert.equal(snapshot.provenance.verified, true);
  assert.equal(Object.isFrozen(snapshot), true);
  assert.equal(Object.isFrozen(snapshot.times.fajr), true);
});

test('RP-161 rejects malformed dates, time values, timezone identifiers and ambiguous extra fields', () => {
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({ date: '2026-02-30' })), null);
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({ timezone: 'Not/A_Zone' })), null);
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({
    times: { fajr: { adhan: '25:61' } }
  })), null);
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({
    times: { sunrise: { adhan: '06:00', iqamah: '06:10' } }
  })), null);
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({
    times: { fajr: { adhan: '05:00', estimatedIqamah: '05:15' } }
  })), null);
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({
    times: { fajr: { adhan: '05:00' }, fakePrayer: { adhan: '06:00' } }
  })), null);
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({
    times: { fajr: { adhan: '05:00' } },
    provenance: { sourceType: 'masjidi', sourceId: 'x', sourceLabel: 'unknown schema' }
  })), null);
});

test('RP-161 verification is fail-closed and requires a named verifier and date', () => {
  const snapshot = data.normalizeScheduleSnapshot(makeSnapshot({
    provenance: {
      sourceType: 'provider',
      sourceId: 'provider-1',
      sourceLabel: 'Provider response',
      verified: true,
      verifiedBy: '',
      verifiedAt: '2026-12-13',
      retrievedAt: '2026-12-13T10:00:00Z'
    }
  }));
  assert.equal(snapshot.provenance.verified, false);
  assert.equal(snapshot.provenance.verifiedBy, null);
  assert.equal(data.normalizeScheduleSnapshot(makeSnapshot({
    provenance: { sourceType: 'provider', sourceId: 'x', sourceLabel: 'Provider', verified: true, verifiedBy: 'Admin', verifiedAt: 'not-a-date' }
  })).provenance.verified, false);
});

test('RP-161 selects verified local-official data ahead of a newer unverified provider schedule', () => {
  const official = makeSnapshot();
  const provider = makeSnapshot({
    times: { fajr: { adhan: '06:10', iqamah: '06:25' } },
    provenance: {
      sourceType: 'provider', sourceId: 'provider-22', sourceLabel: 'Directory provider',
      verified: false, retrievedAt: '2026-12-13T11:59:00Z'
    }
  });
  const selected = data.selectBestScheduleSnapshot([provider, official], {
    mosqueId: 'al-iman-cphs', date: '2026-12-13',
    timezone: 'Europe/Copenhagen', now: new Date('2026-12-13T12:00:00Z')
  });
  assert.equal(selected.snapshot.provenance.sourceType, 'local-official');
  assert.equal(selected.snapshot.times.fajr.adhan, '05:58');
  assert.equal(selected.freshness, 'fresh');
});

test('RP-161 merge rejects a different mosque, date or timezone and preserves official schedule precedence', () => {
  const official = data.normalizeScheduleSnapshot(makeSnapshot());
  const provider = data.normalizeScheduleSnapshot(makeSnapshot({
    times: { fajr: { adhan: '06:10' } },
    provenance: {
      sourceType: 'provider', sourceId: 'p-1', sourceLabel: 'Provider',
      verified: true, verifiedBy: 'Provider operator', verifiedAt: '2026-12-13',
      retrievedAt: '2026-12-13T11:59:00Z'
    }
  }));
  assert.equal(data.mergeScheduleSnapshots(official, provider).times.fajr.adhan, '05:58');
  assert.equal(data.mergeScheduleSnapshots(official, makeSnapshot({ date: '2026-12-14' })).date, '2026-12-13');
  assert.equal(data.mergeScheduleSnapshots(official, makeSnapshot({ timezone: 'UTC' })).timezone, 'Europe/Copenhagen');
});

test('RP-161 stores an offline snapshot and returns stale data with an explicit freshness label', () => {
  const storage = fakeStorage();
  const snapshot = makeSnapshot();
  const key = data.scheduleCacheKey('al-iman-cphs', '2026-12-13');
  assert.ok(key.startsWith('ummahsalah:schedule:v1:'));
  const saved = data.saveScheduleSnapshot(storage, snapshot, '2026-12-13T11:00:00Z');
  assert.equal(saved.ok, true);
  const fresh = data.loadScheduleSnapshot(storage, 'al-iman-cphs', '2026-12-13', {
    now: new Date('2026-12-13T11:30:00Z'), maxAgeMs: 60 * 60 * 1000
  });
  assert.equal(fresh.freshness, 'fresh');
  assert.equal(fresh.snapshot.times.isha.iqamah, '17:55');
  const stale = data.loadScheduleSnapshot(storage, 'al-iman-cphs', '2026-12-13', {
    now: new Date('2026-12-14T13:00:00Z'), maxAgeMs: 60 * 60 * 1000
  });
  assert.equal(stale.freshness, 'stale');
  assert.equal(stale.snapshot.times.fajr.adhan, '05:58');
  assert.equal(data.loadScheduleSnapshot(storage, 'another-mosque', '2026-12-13'), null);
});

test('RP-161 ignores corrupted cache entries and storage failures without deleting valid fallback data', () => {
  const storage = fakeStorage();
  const key = data.scheduleCacheKey('al-iman-cphs', '2026-12-13');
  storage.setItem(key, '{bad json');
  assert.equal(data.loadScheduleSnapshot(storage, 'al-iman-cphs', '2026-12-13'), null);
  const noStorage = data.saveScheduleSnapshot(null, makeSnapshot());
  assert.equal(noStorage.ok, false);
  const invalid = data.saveScheduleSnapshot(storage, makeSnapshot({
    times: { fajr: { adhan: '99:99' } }
  }));
  assert.equal(invalid.ok, false);
  assert.equal(storage.getItem(key), '{bad json');
});

test('RP-161 legacy mosque-record merge retains verified scheduleStatus even without the old boolean flag', () => {
  const current = {
    id: 'masjidi:m-100',
    scheduleStatus: 'verified',
    scheduleSource: 'mosque-authorized',
    prayerTimes: { fajr: '05:00' }
  };
  const incoming = {
    id: 'masjidi:m-100',
    directoryStatus: 'unverified',
    scheduleStatus: 'unverified',
    prayerTimes: { fajr: '06:00' }
  };
  const merged = data.mergeMosqueRecords([current], incoming)[0];
  assert.equal(merged.prayerTimes.fajr, '05:00');
  assert.equal(merged.scheduleStatus, 'verified');
  assert.equal(merged.scheduleSource, 'mosque-authorized');
});

test('RP-161 aligns version metadata and keeps the official Al-Iman timetable in the offline app shell', () => {
  assert.equal(version.restorePoint, 'RP-172');
  assert.equal(version.version, manifest.version);
  assert.equal(version.cache, 'ummahsalah-v172-20261216');
  assert.match(app, /2026\.12\.16-RP172/);
  assert.match(app, /window\.__UMMAHSALAH_OFFICIAL_TIMETABLES__/);
  assert.match(worker, /ummahsalah-v172-20261216/);
  assert.match(worker, /assets\/js\/mosque-data-layer\.js/);
});
