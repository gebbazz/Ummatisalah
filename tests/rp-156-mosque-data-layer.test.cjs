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
const context = { module: { exports: {} }, Intl, Date, Object, Array, Number, String, RegExp };
vm.runInNewContext(source, context, { filename: 'mosque-data-layer.js' });
const data = context.module.exports;

const record = (overrides = {}) => ({
  id: 'm-100', name: 'Example Mosque', city: 'Copenhagen', country: 'Denmark',
  address: 'Example Street 1', lat: 55.67, lng: 12.56, timezone: 'Europe/Copenhagen',
  prayerTimes: { fajr: '05:30', dhuhr: '12:15', asr: '14:00', maghrib: '16:10', isha: '18:00' },
  ...overrides
});

test('RP-161 data layer is loaded before the app and cached for offline use', () => {
  assert.match(app, /<script src="\.\/assets\/js\/mosque-data-layer\.js"><\/script>/);
  assert.match(worker, /\.\/assets\/js\/mosque-data-layer\.js/);
  assert.equal(version.restorePoint, 'RP-162');
  assert.equal(manifest.version, version.version);
});

test('RP-161 normalizes provider records with stable namespaced IDs and no default verification', () => {
  const mosque = data.normalizeMosqueRecord(record(), 'masjidi');
  assert.equal(mosque.id, 'masjidi:m-100');
  assert.equal(mosque.directoryStatus, 'unverified');
  assert.equal(mosque.scheduleStatus, 'unverified');
  assert.equal(mosque.consent.status, 'not-granted');
});

test('RP-161 rejects malformed coordinates, missing identity and invalid timezone values', () => {
  assert.equal(data.normalizeMosqueRecord(record({ lat: 999 }), 'masjidi'), null);
  assert.equal(data.normalizeMosqueRecord(record({ name: '' }), 'masjidi'), null);
  const mosque = data.normalizeMosqueRecord(record({ timezone: 'Not/A_Timezone' }), 'masjidi');
  assert.equal(mosque.timezone, null);
});

test('RP-161 only marks directory and schedule verified with explicit scoped evidence', () => {
  const evidence = {
    directory: { status: 'verified', scope: 'directory', verifiedBy: 'Mosque admin', verifiedAt: '2026-12-11' },
    schedule: { status: 'verified', scope: 'schedule', verifiedBy: 'Mosque admin', verifiedAt: '2026-12-11' }
  };
  const mosque = data.normalizeMosqueRecord(record(), 'masjidi', evidence);
  assert.equal(mosque.directoryStatus, 'verified');
  assert.equal(mosque.scheduleStatus, 'verified');
  assert.equal(data.normalizeMosqueRecord(record(), 'masjidi', { directory: evidence.schedule }).directoryStatus, 'unverified');
});

test('RP-161 never allows unverified provider data to overwrite an official local schedule', () => {
  const official = { id: 'masjidi:m-100', directorySource: 'local-official', scheduleSource: 'local-official', scheduleVerified: true, prayerTimes: { fajr: '05:00' } };
  const provider = data.normalizeMosqueRecord(record(), 'masjidi');
  const merged = data.mergeMosqueRecords([official], provider)[0];
  assert.equal(merged.directorySource, 'local-official');
  assert.deepEqual(merged.prayerTimes, { fajr: '05:00' });
});

test('RP-161 publishing requires mosque-specific consent, scope and an identified authorizer', () => {
  assert.equal(data.canPublishMosqueData('m-100', null, 'publish-schedule'), false);
  assert.equal(data.canPublishMosqueData('m-100', {
    status: 'granted', mosqueId: 'm-100', scopes: ['publish-schedule'],
    authorizedBy: 'Mosque administrator', grantedAt: '2026-12-11'
  }, 'publish-schedule'), true);
  assert.equal(data.canPublishMosqueData('m-100', {
    status: 'granted', mosqueId: 'another-mosque', scopes: ['publish-schedule'],
    authorizedBy: 'Mosque administrator', grantedAt: '2026-12-11'
  }, 'publish-schedule'), false);
});

test('RP-161 community events remain drafts until mosque-specific approval is supplied', () => {
  const event = { id: 'evt-1', title: 'Community Iftar', category: 'iftar', date: '2027-03-10', startTime: '18:30', mosqueId: 'm-100', venue: 'Main hall' };
  assert.equal(data.normalizeCommunityEvent(event).publicationStatus, 'draft');
  const approved = data.normalizeCommunityEvent(event, { approval: {
    status: 'approved', scope: 'publish-events', mosqueId: 'm-100',
    authorizedBy: 'Mosque administrator', approvedAt: '2026-12-11'
  } });
  assert.equal(approved.publicationStatus, 'approved');
  assert.equal(data.normalizeCommunityEvent({ ...event, category: 'unknown' }), null);
});

test('RP-161 app labels official timetable separately from calculated schedules and tags OSM/manual entries unverified', () => {
  assert.match(app, /Official mosque timetable/);
  assert.match(app, /Prayer times calculated · confirm local congregation times/);
  assert.match(app, /directoryProvider: 'user-submitted', directoryStatus: 'unverified'/);
  assert.match(app, /directoryProvider: mappedRecord\.provider/);
  assert.match(app, /scheduleVerified: false, jumuah: 'Not provided'/);
});
