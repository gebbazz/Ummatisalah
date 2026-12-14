# RP-169A — Masjidi API contract analysis

**Status:** documentation and source analysis complete; no provider payload mapping or live API integration performed.
**Repository:** https://github.com/gebbazz/Ummatisalah
**Parent:** RP-168K candidate commit `76e96ff214f404e6441f44fb0aa7bb6caaeab6b9`
**API documentation:** https://api.masjidiapp.cc/
**Documented API base:** `https://api.masjidiapp.cc/v2`

## 1. What the official documentation establishes

- REST API; JSON for ordinary data endpoints.
- Every request requires the `apikey` header.
- API resources use numeric `masjid_id` identifiers.
- Date path parameters use `YYYY-MM-DD`.
- Mosque directory supports name search (`masjidname`, `searchKey`) and geographic search (`lat`, `long`, `dist`); `dist` is described in miles.
- `GET /masjids` returns the directory data needed to discover a `masjid_id`; the documentation describes results as including ID, name, address, coordinates and contact details.
- `GET /masjids/{id}` retrieves a mosque profile.
- `GET /masjids/{id}/masjidsettings` exposes calculation/display settings including timezone and juristic (Asr) method.
- `GET /masjids/{id}/salahsettings` exposes prayer calculation parameters and per-prayer adjustments.
- `GET /masjids/{id}/iqamaconfig` and `/iqamaconfig/simple` expose mosque congregation-time rules, including fixed times, offsets and day/date overrides.
- `GET /masjids/{id}/salahandiqamatimes/day/{date}` is the documented one-day combined Salah and Iqamah endpoint.
- Month/year schedule endpoints are also documented, as are PDF/PNG calendar endpoints.
- The docs describe Salah as Adhan time and Iqamah as the mosque-maintained congregation time.
- The provider states that data is maintained by mosque administrators through the Masjidi admin portal/app and changes are reflected in the API within moments. Calendar image caching is stated as 24 hours.

## 2. Existing UmmahSalah implementation discovered

The complete RP-168K candidate already contains a secure provider proxy foundation from RP-155:

- Worker secret binding: optional `MASJIDI_API_KEY`.
- Provider base URL: `https://api.masjidiapp.cc/v2`.
- `GET /api/masjids` supports validated name or coordinate search.
- `GET /api/masjids/{numericId}/times/day/{YYYY-MM-DD}` proxies the documented daily combined schedule endpoint.
- Provider requests are GET-only and send the key in the `apikey` header from Worker-side code.
- The proxy has an 8-second timeout, 512 KB response limit, JSON validation, input validation, D1-backed rate limits and generic upstream errors.
- Provider payloads are passed through without guessed field mapping.
- Missing key returns `MASJIDI_NOT_CONFIGURED`; no live key is present in repository configuration.
- The browser does not receive the Masjidi key.
- The proxy currently has no month/year route. The API docs show these endpoints exist, but implementing extra routes is deferred until there is a concrete app requirement.

The RP-156 provider-neutral data layer already requires a canonical internal schedule shape, explicit timezone and provenance, validates prayer slots and protects verified local-official schedules from unverified provider data.

## 3. Important constraints and non-assumptions

The public documentation page describes the API and operation names but the response schemas were not fully available in the extracted text reviewed for this checkpoint. Consequently, this checkpoint does NOT assert exact JSON field names, nested response shapes, nullability, error schema, pagination schema or timezone field names.

No live API call was made. The public shared demo key mentioned in the docs was not used. No dedicated UmmahSalah API key has been received/configured.

No Masjid Al-Iman record or Masjidi numeric ID has been confirmed. A name search result alone will not prove that a directory record is the same physical mosque. Match must be reviewed against address, city/country, coordinates and mosque confirmation.

No CORS behaviour, production rate limits, SLA, usage quota, freshness guarantee beyond the documentation's stated update behaviour, or contractual permission for any write operation is inferred.

The WhatsApp reply says there is no public API for writes. UmmahSalah therefore remains read-only. No write/update/delete endpoint may be added without explicit written authorization and documented scope.

## 4. Recommended read-only integration sequence

1. Obtain a dedicated API key from Masjidi support. Their docs say keys are free on request; do not use the shared demo key for production.
2. Add the dedicated key only as the Cloudflare Worker secret `MASJIDI_API_KEY`, after owner approval. Never paste it into chat, source, a client bundle, `wrangler.toml`, or CI logs.
3. Use the existing `GET /api/masjids?searchKey=...` proxy to discover likely mosque records.
4. Verify a candidate record using profile/address/coordinates and the mosque's identity; do not auto-bind based on name alone.
5. Retrieve one-day data using the existing daily proxy for a controlled date.
6. Capture and review a real, authorized JSON response. Record exact property names, value types, date semantics, timezone source, missing values and Iqamah exceptions.
7. Map the observed provider payload into RP-156's canonical `normalizeScheduleSnapshot` contract in a separate adapter module with fixture-based tests.
8. Retrieve `masjidsettings`, `salahsettings` and `iqamaconfig` only if needed to explain/validate time semantics; avoid recomputing or overriding provider-published times without a defined requirement.
9. Preserve the local-official schedule precedence and offline fallback. Provider data must not overwrite the protected Masjid Al-Iman timetable until verified and explicitly selected.
10. Compare daily and monthly provider data against the mosque's published timetable and mosque-admin confirmation before any user-facing rollout.

## 5. Open questions for Masjidi

- Please issue a dedicated API key for UmmahSalah and confirm the permitted production usage.
- What are the per-key request limits and any caching requirements?
- Is the API intended for public end-user apps, and are attribution or branding requirements applicable?
- Can the response schema/OpenAPI JSON be downloaded directly for machine-readable validation?
- What timezone convention is used in returned schedule values, and is each mosque's IANA timezone returned in profile/settings?
- Are empty/missing Iqamah values represented as null, omitted properties, or another documented form?
- Are there any restrictions on caching daily/monthly schedule responses?
- Please confirm that read-only mosque discovery and prayer/Iqamah retrieval are permitted for UmmahSalah.

## 6. Test plan after key and payload are available

- Authentication success and missing/invalid key handling.
- Directory name and coordinate search; malformed parameters.
- Mosque identity matching, including duplicate/similar names.
- Day schedule success, invalid date, unknown mosque and provider errors.
- Timezone and date-boundary checks around midnight/DST.
- Salah versus Iqamah separation and missing Iqamah values.
- Monthly schedule consistency against daily endpoint.
- Provider response size, timeout, rate-limit and malformed JSON handling.
- Canonical normalization, provenance and no-overwrite precedence.
- Cache freshness, stale fallback and offline operation.
- Worker secret non-disclosure in responses, logs and client bundles.
- Full Node, Worker/D1 and browser tests before any rollout.

## 7. Safety boundary

This milestone is analysis only. No code/runtime change, secret creation, D1 mutation, Worker deployment, Pages deployment, PR merge or production change is performed. Existing PRs remain draft/unmerged. Production remains unchanged.

## Roadmap

- RP-168J: complete source reconciliation and notification layout regression — CI passed.
- RP-168K: responsive overflow diagnostic — CI passed; historical 471px issue not reproduced on complete candidate.
- RP-169A: official Masjidi API contract and existing proxy analysis — this checkpoint.
- RP-169B: dedicated API key and authorized live schema capture — waiting on provider/owner.
- RP-169C: response fixture and canonical adapter — only after schema inspection.
- RP-169D: Masjid Al-Iman record match and schedule validation — requires verified record and mosque confirmation.
- RP-170: browser/iPhone acceptance and controlled rollout — approval gated.
