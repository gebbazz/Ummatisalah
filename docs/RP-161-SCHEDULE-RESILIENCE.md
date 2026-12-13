# RP-161 — Prayer schedule architecture and offline resilience

**Version:** `2026.12.13-RP161`  
**App-shell cache:** `ummahsalah-v161-20261213`  
**Base:** RP-160 API security branch `b42627397a547fcdc66005be191e29a51053a484`  
**Status:** development implementation; draft pull request only.

## Purpose

Continue UmmahSalah's mosque timetable work while Masjidi's promised API documentation, dedicated API credentials and cooperation proposal are pending. This milestone is deliberately provider-neutral. It does not guess Masjidi response fields or activate live provider synchronization.

## Implemented

- Extended `assets/js/mosque-data-layer.js` with a versioned canonical daily schedule snapshot contract.
- Kept Adhan and Iqamah as separate values for each prayer; Sunrise is Adhan-only. Jumu'ah Khutbah and Iqamah remain separate optional fields.
- Requires a stable mosque ID, mosque-local ISO date, valid IANA timezone, strict 24-hour times and explicit provenance.
- Provenance records source type, source ID, source label, optional source URL, retrieval timestamp, validity window and optional named verification evidence.
- Verification is fail-closed: a schedule cannot be marked verified without a named verifier and a valid verification date.
- Unknown time fields and ambiguous values are rejected. No missing Iqamah, Khutbah or prayer value is estimated or generated.
- Added authority-aware schedule selection and merge rules. Verified local-official schedules take precedence over provider data; mismatched mosque IDs, dates or timezones cannot be merged.
- Added a namespaced local-storage cache adapter. Offline reads retain the last saved schedule and explicitly label it fresh or stale; stale records are not silently deleted.
- Corrected the legacy mosque-record merge guard so a schedule marked `scheduleStatus: verified` is protected even when the older `scheduleVerified` boolean is absent.
- Kept the user-supplied Masjid Al-Iman 2026 timetable embedded in the offline app shell and unchanged.
- Aligned app, manifest, version metadata and service-worker cache to RP-161.

## Not included / not claimed

- No Masjidi API schema mapping or live API request.
- No production API key, Worker secret or D1 mutation.
- No mosque registration, timetable submission or update request.
- No change to Masjid Al-Iman's official timetable or prayer-time calculation methods.
- The new schedule cache contract is implemented and unit-tested; live provider-to-cache wiring awaits Masjidi's actual documented response schema.
- No merge or deployment.

## Validation plan

- Canonical schema validation: separate Adhan/Iqamah, Jumu'ah fields, date/timezone checks and unknown-field rejection.
- Verification provenance and source trust ordering.
- Verified local timetable precedence over newer unverified provider payload.
- Mosque/date/timezone isolation in merge operations.
- Fresh and stale offline-cache behavior, corrupted cache handling and storage failure behavior.
- Legacy mosque-record merge regression.
- Full Node regression, Worker type-check/dry-run and existing Chromium browser regression through GitHub Actions.

## Next

1. Continue independent frontend integration of the schedule cache without touching the verified Al-Iman timetable.
2. When Masjidi replies, inspect its documentation and cooperation proposal before deciding whether to use read-only endpoints, update endpoints or both.
3. Map only fields confirmed by their documentation and one real authorized response.
4. Verify Masjid Al-Iman's exact provider identity before connecting its provider record.
5. Run physical iPhone/Android tests after a release candidate is approved.

## Roadmap

- Completed: RP-154 official local timetable restoration and version/notification improvements.
- Completed: RP-155/RP-156 Masjidi proxy foundation and provider-neutral mosque data contracts.
- Completed: RP-160 public API rate limiting and CI verification.
- Current: RP-161 canonical schedule snapshots, provenance-aware selection and offline fallback.
- Pending external dependency: Masjidi API documentation, dedicated credentials and cooperation proposal.
- Upcoming: RP-162 connect verified provider data and frontend cache; RP-163 device acceptance and release readiness.
