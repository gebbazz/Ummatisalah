/* UmmahSalah RP-156: provider-neutral mosque/event data contracts.
 * This module deliberately does not assume Masjidi's response field names.
 * Provider payloads must be mapped only after their live schema is verified.
 */
(function (root) {
  'use strict';

  const PROVIDERS = Object.freeze({
    localOfficial: Object.freeze({ id: 'local-official', trust: 100, writable: false }),
    masjidi: Object.freeze({ id: 'masjidi', trust: 70, writable: false }),
    openStreetMap: Object.freeze({ id: 'openstreetmap', trust: 30, writable: false }),
    userSubmitted: Object.freeze({ id: 'user-submitted', trust: 10, writable: false })
  });
  const EVENT_CATEGORIES = Object.freeze(['iftar', 'taraweeh', 'eid', 'lecture', 'announcement', 'community']);
  const PRAYERS = Object.freeze(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']);

  function text(value, max) {
    return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max
      ? value.trim() : null;
  }
  function validIsoDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function validTime(value) { return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
  function validTimezone(value) {
    if (typeof value !== 'string' || value.length > 80) return false;
    try { new Intl.DateTimeFormat('en', { timeZone: value }); return true; }
    catch (_) { return false; }
  }
  function validCoordinate(value, min, max) {
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
  }
  function verifiedEvidence(evidence, scope) {
    if (!evidence || typeof evidence !== 'object') return false;
    return evidence.status === 'verified' && evidence.scope === scope &&
      !!text(evidence.verifiedBy, 120) && validIsoDate(evidence.verifiedAt);
  }
  function normalizePrayerTimes(times) {
    if (!times || typeof times !== 'object' || Array.isArray(times)) return null;
    const result = {};
    for (const prayer of PRAYERS) {
      if (times[prayer] !== undefined) {
        if (!validTime(times[prayer])) return null;
        result[prayer] = times[prayer];
      }
    }
    return Object.keys(result).length ? result : null;
  }

  function normalizeMosqueRecord(record, providerId, evidence) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
    const provider = Object.values(PROVIDERS).find(item => item.id === providerId);
    if (!provider) return null;
    const externalId = text(String(record.id == null ? '' : record.id), 120);
    const name = text(record.name, 180);
    const city = text(record.city, 120);
    const latitude = record.lat;
    const longitude = record.lng;
    if (!externalId || !name || !city || !validCoordinate(latitude, -90, 90) ||
        !validCoordinate(longitude, -180, 180)) return null;
    const timezone = validTimezone(record.timezone) ? record.timezone : null;
    const schedule = normalizePrayerTimes(record.prayerTimes);
    const scheduleVerified = !!schedule && verifiedEvidence(evidence && evidence.schedule, 'schedule');
    const directoryVerified = verifiedEvidence(evidence && evidence.directory, 'directory');
    return Object.freeze({
      id: provider.id + ':' + externalId,
      externalId,
      provider: provider.id,
      providerTrust: provider.trust,
      name,
      city,
      address: text(record.address, 240),
      country: text(record.country, 100),
      lat: latitude,
      lng: longitude,
      timezone,
      website: text(record.website, 500),
      directoryStatus: directoryVerified ? 'verified' : 'unverified',
      directoryEvidence: directoryVerified ? Object.freeze({ ...evidence.directory }) : null,
      prayerTimes: schedule || null,
      scheduleStatus: scheduleVerified ? 'verified' : (schedule ? 'unverified' : 'not-provided'),
      scheduleEvidence: scheduleVerified ? Object.freeze({ ...evidence.schedule }) : null,
      consent: Object.freeze({ status: 'not-granted', scopes: [] })
    });
  }

  function normalizeCommunityEvent(event, context) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return null;
    const title = text(event.title, 180);
    const category = EVENT_CATEGORIES.includes(event.category) ? event.category : null;
    const date = validIsoDate(event.date) ? event.date : null;
    const startTime = validTime(event.startTime) ? event.startTime : null;
    const mosqueId = text(event.mosqueId, 160);
    const venue = text(event.venue, 240);
    if (!title || !category || !date || !startTime || !mosqueId || !venue) return null;
    const approval = context && context.approval;
    const approved = !!approval && approval.status === 'approved' &&
      approval.scope === 'publish-events' && !!text(approval.authorizedBy, 120) &&
      validIsoDate(approval.approvedAt) && approval.mosqueId === mosqueId;
    return Object.freeze({
      id: text(event.id, 120) || null,
      title, category, date, startTime, mosqueId, venue,
      endTime: validTime(event.endTime) ? event.endTime : null,
      description: text(event.description, 1000),
      publicationStatus: approved ? 'approved' : 'draft',
      approval: approved ? Object.freeze({ ...approval }) : null
    });
  }

  function canPublishMosqueData(mosqueId, consent, scope) {
    return !!consent && consent.status === 'granted' && consent.mosqueId === mosqueId &&
      Array.isArray(consent.scopes) && consent.scopes.includes(scope) &&
      !!text(consent.authorizedBy, 120) && validIsoDate(consent.grantedAt);
  }

  // Merge only by stable provider identity. Never let a provider record overwrite
  // an existing official local record or a verified schedule with unverified data.
  function mergeMosqueRecords(existing, incoming) {
    const result = Array.isArray(existing) ? existing.slice() : [];
    if (!incoming || typeof incoming.id !== 'string') return result;
    const index = result.findIndex(item => item && item.id === incoming.id);
    if (index < 0) { result.push(incoming); return result; }
    const current = result[index];
    const currentOfficial = current.directorySource === 'local-official' || current.scheduleSource === 'local-official';
    const incomingVerified = incoming.directoryStatus === 'verified';
    if (currentOfficial && !incomingVerified) return result;
    const merged = { ...current, ...incoming };
    if (current.scheduleVerified === true && incoming.scheduleStatus !== 'verified') {
      merged.prayerTimes = current.prayerTimes;
      merged.scheduleStatus = current.scheduleStatus || 'verified';
      merged.scheduleEvidence = current.scheduleEvidence || null;
    }
    result[index] = merged;
    return result;
  }

  const api = Object.freeze({
    version: '1.0.0',
    providers: PROVIDERS,
    eventCategories: EVENT_CATEGORIES,
    normalizeMosqueRecord,
    normalizeCommunityEvent,
    canPublishMosqueData,
    mergeMosqueRecords,
    validIsoDate,
    validTime
  });
  root.UmmahSalahMosqueData = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
