# RP-156 — Provider-independent mosque data foundation

**Version:** `2026.12.11-RP156`  
**Cache:** `ummahsalah-v156-20261211`  
**Deployment:** local restore point only; no GitHub push, merge, Worker deployment or Pages deployment.

## Why this milestone exists

UmmahSalah must continue developing while Masjidi's update API documentation and dedicated credentials are pending. The app must not become dependent on one provider, and it must not claim that a mosque has authorized data sharing when it has not.

## Implemented

- Added `assets/js/mosque-data-layer.js`, a provider-neutral data contract for local-official, Masjidi, OpenStreetMap and user-submitted records.
- Provider mosque records are normalized to stable namespaced IDs and validated for name, city, coordinates, timezone, optional website and optional prayer-time fields.
- Directory verification and prayer-schedule verification are separate. A record is unverified by default; verification requires explicit, scoped evidence with a named verifier and date.
- Schedule fields are accepted only in the internal canonical format (`fajr`, `sunrise`, `dhuhr`, `asr`, `maghrib`, `isha`) and strict 24-hour `HH:MM` values. No Masjidi response field mapping is assumed until a real response is inspected.
- Merge rules protect existing local-official data and verified schedules from being overwritten by unverified provider data.
- Mosque-specific consent checks require a granted scope, matching mosque ID, authorizer and grant date before data can be published externally.
- Community-event validation supports Iftar, Taraweeh, Eid, lectures, announcements and community events. Events remain drafts unless a mosque-specific approval record is present.
- OpenStreetMap-discovered and manually added mosques now carry explicit unverified provenance metadata; OSM never supplies invented Iqamah or Jumu'ah times.
- Mosque cards distinguish the official local mosque timetable from calculated prayer times and prompt users to confirm local congregation schedules.
- The new data-layer asset is part of the required offline app shell and is served from the service-worker cache.
- App, manifest, version metadata, standalone worker and embedded downloadable worker are aligned to RP-156.

## Deliberately not implemented yet

- No Masjidi API response mapping: no real provider payload or API key is available to verify the schema.
- No write/update calls to Masjidi: update endpoint documentation and authorization requirements are still pending.
- No mosque is registered, modified or represented as a partner on its behalf.
- No Masjid Al-Iman data is submitted to Masjidi. Its existing user-supplied official 2026 timetable remains local and protected.
- No public UmmahSalah data-publishing endpoint is enabled. It must be designed only after consent, access-control and abuse-prevention requirements are agreed.
- No deployment, merge or production secret changes.

## Verification

- RP-156 data-layer contract tests cover normalization, validation, explicit verification, non-overwrite precedence, consent gating and event approval gating.
- Full browser-independent Node suite: see `RP-156_Test_Log.txt`.
- Cloudflare D1 integration test requires Cloudflare dependencies absent from this restore archive; it is not counted as a pass.
- Live Masjidi calls and physical iPhone/browser acceptance remain outstanding.

## Next steps

1. Continue independent UI and data-layer work without blocking on Masjidi.
2. When Masjidi shares its update API documentation, review authentication, payload schema, rate limits, idempotency, update/delete semantics and partner permissions.
3. Obtain a dedicated API key and configure it only as a Cloudflare Worker secret after explicit owner approval.
4. Test with provider demo/authorized records first; do not onboard a real mosque until its administrator authorizes the specific data-sharing scopes.
5. Pilot with a participating mosque only after consent and record ownership are documented.

## Roadmap

- Completed: RP-154 official Al-Iman timetable, timezone and notification presentation improvements.
- Completed: RP-155 secure read-only Masjidi proxy foundation and version integrity correction.
- Completed: RP-156 provider-neutral data contracts, provenance, consent gates, event approval gates and offline asset integration.
- Current blockers: Masjidi update API documentation and dedicated key; no live schema verification yet.
- Upcoming: live read-only provider adapter after schema verification; mosque-admin authorization workflow; approved events and update submissions; browser/iPhone acceptance.
