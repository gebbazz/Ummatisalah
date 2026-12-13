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
    if (!times || typeof times !== 'object' || Array.isArray(times) ||
        Object.keys(times).some(key => !PRAYERS.includes(key) && key !== 'jumuah')) return null;
    const result = {};
    for (const prayer of PRAYERS) {
      if (times[prayer] !== undefined) {
        if (!validTime(times[prayer])) return null;
        result[prayer] = times[prayer];
      }
    }
    return Object.keys(result).length ? result : null;
  }


  const SCHEDULE_SOURCE_TYPES = Object.freeze([
    'local-official', 'mosque-authorized', 'provider', 'user-entered', 'calculated'
  ]);
  const SCHEDULE_TRUST = Object.freeze({
    'local-official': 100,
    'mosque-authorized': 90,
    provider: 70,
    'user-entered': 40,
    calculated: 10
  });
  const SCHEDULE_CACHE_PREFIX = 'ummahsalah:schedule:v1:';
  const SCHEDULE_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

  function validIsoTimestamp(value) {
    if (typeof value !== 'string' || value.length > 40 || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return false;
    return Number.isFinite(Date.parse(value));
  }

  function normalizePrayerSlots(times) {
    if (!times || typeof times !== 'object' || Array.isArray(times)) return null;
    const result = {};
    for (const prayer of PRAYERS) {
      const slot = times[prayer];
      if (slot === undefined || slot === null) continue;
      if (!slot || typeof slot !== 'object' || Array.isArray(slot) ||
          Object.keys(slot).some(key => key !== 'adhan' && key !== 'iqamah')) return null;
      const normalized = {};
      for (const field of ['adhan', 'iqamah']) {
        if (slot[field] !== undefined && slot[field] !== null && slot[field] !== '') {
          if (!validTime(slot[field])) return null;
          normalized[field] = slot[field];
        }
      }
      if (prayer === 'sunrise' && normalized.iqamah) return null;
      if (Object.keys(normalized).length) result[prayer] = Object.freeze(normalized);
    }
    if (times.jumuah !== undefined && times.jumuah !== null) {
      const slot = times.jumuah;
      if (!slot || typeof slot !== 'object' || Array.isArray(slot) ||
          Object.keys(slot).some(key => key !== 'khutbah' && key !== 'iqamah')) return null;
      const normalized = {};
      for (const field of ['khutbah', 'iqamah']) {
        if (slot[field] !== undefined && slot[field] !== null && slot[field] !== '') {
          if (!validTime(slot[field])) return null;
          normalized[field] = slot[field];
        }
      }
      if (Object.keys(normalized).length) result.jumuah = Object.freeze(normalized);
    }
    return Object.keys(result).length ? Object.freeze(result) : null;
  }

  function normalizeScheduleSnapshot(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    const mosqueId = text(input.mosqueId, 180);
    const date = validIsoDate(input.date) ? input.date : null;
    const timezone = validTimezone(input.timezone) ? input.timezone : null;
    const times = normalizePrayerSlots(input.times);
    const rawSource = input.provenance;
    if (!mosqueId || !date || !timezone || !times || !rawSource ||
        typeof rawSource !== 'object' || Array.isArray(rawSource) ||
        !SCHEDULE_SOURCE_TYPES.includes(rawSource.sourceType)) return null;

    const sourceId = text(rawSource.sourceId, 160);
    const sourceLabel = text(rawSource.sourceLabel, 200);
    if (!sourceId || !sourceLabel) return null;
    const verified = rawSource.verified === true &&
      !!text(rawSource.verifiedBy, 120) && validIsoDate(rawSource.verifiedAt);
    const validFrom = rawSource.validFrom == null ? null : (validIsoDate(rawSource.validFrom) ? rawSource.validFrom : false);
    const validThrough = rawSource.validThrough == null ? null : (validIsoDate(rawSource.validThrough) ? rawSource.validThrough : false);
    if (validFrom === false || validThrough === false ||
        (validFrom && validThrough && validFrom > validThrough)) return null;
    if ((validFrom && date < validFrom) || (validThrough && date > validThrough)) return null;
    const sourceUrl = text(rawSource.sourceUrl, 500);
    if (sourceUrl) {
      try {
        const parsed = new URL(sourceUrl);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      } catch (_) { return null; }
    }
    const retrievedAt = validIsoTimestamp(rawSource.retrievedAt) ? rawSource.retrievedAt : null;
    return Object.freeze({
      schemaVersion: 1,
      mosqueId,
      date,
      timezone,
      times,
      provenance: Object.freeze({
        sourceType: rawSource.sourceType,
        sourceId,
        sourceLabel,
        sourceUrl: sourceUrl || null,
        verified,
        verifiedBy: verified ? text(rawSource.verifiedBy, 120) : null,
        verifiedAt: verified ? rawSource.verifiedAt : null,
        retrievedAt,
        validFrom: validFrom || null,
        validThrough: validThrough || null
      })
    });
  }

  function scheduleCacheKey(mosqueId, date) {
    const id = text(mosqueId, 180);
    if (!id || !validIsoDate(date)) return null;
    return SCHEDULE_CACHE_PREFIX + encodeURIComponent(id) + ':' + date;
  }

  function cacheTimestamp(value) {
    if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString();
    if (validIsoTimestamp(value)) return value;
    return new Date().toISOString();
  }

  function saveScheduleSnapshot(storage, input, savedAt) {
    if (!storage || typeof storage.setItem !== 'function') return { ok: false, reason: 'storage-unavailable' };
    const snapshot = normalizeScheduleSnapshot(input);
    if (!snapshot) return { ok: false, reason: 'invalid-snapshot' };
    const key = scheduleCacheKey(snapshot.mosqueId, snapshot.date);
    const cachedAt = cacheTimestamp(savedAt);
    try {
      storage.setItem(key, JSON.stringify({ schemaVersion: 1, savedAt: cachedAt, snapshot }));
      return { ok: true, key, savedAt: cachedAt, snapshot };
    } catch (_) {
      return { ok: false, reason: 'storage-write-failed' };
    }
  }

  function loadScheduleSnapshot(storage, mosqueId, date, options) {
    const key = scheduleCacheKey(mosqueId, date);
    if (!key || !storage || typeof storage.getItem !== 'function') return null;
    try {
      const raw = storage.getItem(key);
      if (!raw) return null;
      const cached = JSON.parse(raw);
      if (!cached || cached.schemaVersion !== 1) return null;
      const snapshot = normalizeScheduleSnapshot(cached.snapshot);
      if (!snapshot || snapshot.mosqueId !== mosqueId || snapshot.date !== date) return null;
      const now = options && options.now instanceof Date ? options.now.getTime() :
        (options && typeof options.now === 'number' ? options.now : Date.now());
      const maxAge = options && Number.isFinite(options.maxAgeMs) && options.maxAgeMs >= 0
        ? options.maxAgeMs : SCHEDULE_CACHE_MAX_AGE_MS;
      const savedTime = validIsoTimestamp(cached.savedAt) ? Date.parse(cached.savedAt) : NaN;
      const ageMs = Number.isFinite(savedTime) ? Math.max(0, now - savedTime) : null;
      return Object.freeze({
        snapshot,
        savedAt: validIsoTimestamp(cached.savedAt) ? cached.savedAt : null,
        ageMs,
        freshness: ageMs !== null && ageMs <= maxAge ? 'fresh' : 'stale'
      });
    } catch (_) {
      return null;
    }
  }

  function scheduleTrustScore(snapshot) {
    if (!snapshot || !snapshot.provenance) return -1;
    const sourceType = snapshot.provenance.sourceType;
    const base = SCHEDULE_TRUST[sourceType];
    if (base === undefined) return -1;
    return base + (snapshot.provenance.verified ? 20 : 0);
  }

  function mergeScheduleSnapshots(existing, incoming) {
    const current = normalizeScheduleSnapshot(existing);
    const next = normalizeScheduleSnapshot(incoming);
    if (!current) return next;
    if (!next || current.mosqueId !== next.mosqueId || current.date !== next.date ||
        current.timezone !== next.timezone) return current;
    const currentScore = scheduleTrustScore(current);
    const nextScore = scheduleTrustScore(next);
    if (nextScore > currentScore) return next;
    if (nextScore < currentScore) return current;
    const currentRetrieved = current.provenance.retrievedAt ? Date.parse(current.provenance.retrievedAt) : 0;
    const nextRetrieved = next.provenance.retrievedAt ? Date.parse(next.provenance.retrievedAt) : 0;
    return nextRetrieved > currentRetrieved ? next : current;
  }

  function selectBestScheduleSnapshot(candidates, options) {
    if (!Array.isArray(candidates)) return null;
    const settings = options || {};
    const mosqueId = text(settings.mosqueId, 180);
    const date = validIsoDate(settings.date) ? settings.date : null;
    const timezone = settings.timezone == null ? null : (validTimezone(settings.timezone) ? settings.timezone : false);
    if (!mosqueId || !date || timezone === false) return null;
    const now = settings.now instanceof Date ? settings.now.getTime() :
      (typeof settings.now === 'number' ? settings.now : Date.now());
    const maxAge = Number.isFinite(settings.maxAgeMs) && settings.maxAgeMs >= 0
      ? settings.maxAgeMs : SCHEDULE_CACHE_MAX_AGE_MS;
    const eligible = candidates.map(normalizeScheduleSnapshot).filter(snapshot =>
      snapshot && snapshot.mosqueId === mosqueId && snapshot.date === date &&
      (!timezone || snapshot.timezone === timezone)
    );
    if (!eligible.length) return null;
    eligible.sort((a, b) => {
      const trust = scheduleTrustScore(b) - scheduleTrustScore(a);
      if (trust) return trust;
      const aTime = a.provenance.retrievedAt ? Date.parse(a.provenance.retrievedAt) : 0;
      const bTime = b.provenance.retrievedAt ? Date.parse(b.provenance.retrievedAt) : 0;
      return bTime - aTime;
    });
    const snapshot = eligible[0];
    const retrieved = snapshot.provenance.retrievedAt ? Date.parse(snapshot.provenance.retrievedAt) : NaN;
    const ageMs = Number.isFinite(retrieved) ? Math.max(0, now - retrieved) : null;
    return Object.freeze({
      snapshot,
      freshness: ageMs !== null && ageMs <= maxAge ? 'fresh' : 'stale',
      ageMs
    });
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
    const currentScheduleIsOfficial = current.scheduleSource === 'local-official';
    const currentScheduleIsVerified = current.scheduleVerified === true || current.scheduleStatus === 'verified';
    if (currentScheduleIsOfficial || (currentScheduleIsVerified && incoming.scheduleStatus !== 'verified')) {
      merged.prayerTimes = current.prayerTimes;
      merged.scheduleStatus = current.scheduleStatus || 'verified';
      merged.scheduleEvidence = current.scheduleEvidence || null;
      if (current.scheduleSource) merged.scheduleSource = current.scheduleSource;
      if (current.scheduleVerified === true) merged.scheduleVerified = true;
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
    normalizeScheduleSnapshot,
    scheduleCacheKey,
    saveScheduleSnapshot,
    loadScheduleSnapshot,
    mergeScheduleSnapshots,
    selectBestScheduleSnapshot,
    validIsoDate,
    validTime
  });
  root.UmmahSalahMosqueData = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
