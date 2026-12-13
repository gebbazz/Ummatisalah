# RP-162 — Schedule source UI and safe cache consumption

**Version:** `2026.12.13-RP162`  
**App-shell cache:** `ummahsalah-v162-20261213`  
**Base:** RP-161 branch `rp-161-prayer-data-resilience`  
**Status:** incremental development; draft PR only.

## Purpose
Expose schedule provenance and cache freshness in the prayer interface while preparing the frontend to consume RP-161 canonical snapshots. This milestone must not change the user's official Masjid Al-Iman timetable or invent provider data.

## Implemented
- Added a compact schedule-source badge and explanatory detail beneath the 7-day timetable heading.
- Embedded official local timetable is checked before any browser cache lookup and remains authoritative for dates present in the embedded annual timetable.
- Other mosque schedules may consume RP-161 snapshots from localStorage through the canonical data-layer API.
- Cached snapshots must match the selected mosque ID and IANA timezone, use an allowed source type and contain all six Adhan values. Missing values are rejected, never estimated.
- Fresh cached schedules may be used online and offline.
- Stale cached schedules are ignored while online; the app retains its existing local calculation fallback and explains that the older cache was not used.
- Stale snapshots may be used while offline only as a clearly labelled fallback with a prompt to confirm the times with the mosque.
- Unverified cached schedules are labelled unverified. Their Iqamah/Jumu'ah values are not presented as verified.
- Seven-day rows evaluate Iqamah verification for each date independently.
- App metadata, manifest and service-worker cache are aligned to RP-162.

## Boundaries
- The current frontend connection reads canonical snapshots already present in localStorage. It does not create a provider snapshot from guessed fields.
- No Masjidi API mapping or live request.
- No production API key, Worker secret, D1 mutation or mosque timetable update.
- No change to the embedded Masjid Al-Iman 2026 timetable.
- No merge or deployment.
- Browser automation is not a substitute for physical iPhone/Android acceptance.

## Tests
- Node source/integration tests verify source priority, metadata UI, source/timezone validation, freshness handling and preservation of Al-Iman's 13 December 2026 Fajr value (06:10).
- Browser acceptance covers official-first behavior, fresh verified cache, unverified cache, stale-online rejection and stale-offline fallback.
- Final status must be based on the latest GitHub Actions run, not an earlier attempt.

## Next
RP-163 should inspect Masjidi's promised documentation and cooperation proposal. Only after confirming endpoint permissions, exact schema and one authorized real response should the provider cache write adapter be added.


## Final validation — GitHub Actions run #321
- Run ID: `49147664138`, attempt 1.
- Commit: `7572f8104ddbcbbb91c35210c80fb5c285f23e3c`.
- Worker type-check/dry-run: passed.
- Local Worker/D1 integration: passed.
- Node regression: **156 passed, 0 failed**.
- Chromium browser regression: passed, including the new schedule-cache UI acceptance, official Al-Iman priority, verified/unverified cache handling, stale online/offline behavior, PWA, persistent-profile update handover, multi-profile isolation and push opt-in/opt-out.
- Both required GitHub Actions jobs concluded successfully.
- Physical iPhone/Android acceptance remains outstanding and is not claimed.
