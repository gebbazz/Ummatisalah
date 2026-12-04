# UmmahSalah — portable project continuation summary (RP-108)

Checkpoint: 2026-12-04
Latest branch: rp-108-timezone-prayer-validation
Base branch: rp-107-multi-tab-update-sync
App version: 2026.12.04-RP108
Service-worker cache: ummahsalah-v108-20261204
Production deployment: not performed.

## RP-108 — Prayer-time timezone reliability
- Preserved RP-107 global auto-update manager, multi-tab announcement serialization and RP-106 offline-safe service worker.
- Fixed zero-offset IANA zones: Intl may format UTC as bare "GMT"; this now returns offset 0 rather than incorrectly inheriting the device's local timezone.
- Added the IANA timezone identifier to the astronomical prayer calculation cache key. Identical date/coordinates/method with different timezones cannot reuse a cached time set from another zone.
- Added Node regression tests for UTC while simulating a UTC-05:00 device, UTC+05:45 Kathmandu, UTC+05:30 Kolkata, Newfoundland fractional offsets, Copenhagen CET/CEST, Sydney AEDT/AEST, and northern/southern DST.
- Added a cache isolation test: same date/coordinates with UTC and Asia/Kolkata must differ by 330 minutes and create separate solar-cache entries.
- Added metadata and embedded/standalone worker parity checks for RP-108.
- Added docs/PRAYER_TIMEZONE_REQUIREMENTS.md and updated README.
- App version/cache metadata advanced to 2026.12.04-RP108 / ummahsalah-v108-20261204.

## RP-107 verified foundation
- Web Locks serialize last-seen-version read/write and the one-time update announcement across tabs where supported; synchronous localStorage fallback remains for browsers without Web Locks.
- Exactly one canonical service-worker registration remains, and each controlled tab reloads once on controllerchange.
- Slow network and CacheStorage writes are awaited; valid network response remains usable when cache persistence fails.
- RP-107 run 47412729550 passed both CI jobs; Node 34/34 and Chromium mobile, desktop, offline recovery and live two-tab handover passed.
- RP-107 full source ZIP generated from the tested source commit.

## RP-106 verified foundation
- Required app shell cache install, safe failed install, optional icon, awaited cache writes, offline navigation fallback.
- Only UmmahSalah app-shell caches are cleaned; Quran audio/user caches preserved.
- Embedded downloadable worker is String.raw and byte-for-byte parity-tested against sw.js.
- RP-106 CI run 47408904509 passed both jobs; Node 31/31 and Chromium mobile/desktop plus offline recovery passed.

## Data and architecture constraints
- Preserve static monolithic application/PWA architecture and all working functionality.
- App settings and Quran bookmarks use localStorage key salam_danmark_state_v1 with window.name fallback.
- Service worker must not modify localStorage/sessionStorage/IndexedDB.
- Quran reciters: Saad al-Ghamdi EveryAyah Ghamadi_40kbps; Yasir al-Dawsari EveryAyah Yasser_Ad-Dussary_128kbps.
- Preserve Quran highlighting/bookmarks, seven translations, reciter controls, floating player, prayer view and mosque features.
- Preserve calculation method, Asr juristic method, high-latitude rule, mosque offsets, Adhan adjustments and verified congregation schedules during timezone fixes.
- Mosque-local prayer dates/times must remain separate from device-local time.
- A bookmark is a URL, not a separate app copy; service-worker updates apply on the same canonical origin. Separate forks/domains/native APKs are outside this update channel unless integrated.
- A closed/offline/suspended device cannot be remotely forced to update; it updates when it reconnects and launches/resumes.
- Live mosque sync requires existing Masjidi API key and Supabase server configuration; never invent or expose credentials.

## Validation status
- Final GitHub Actions run 47414597955 passed both Node and Chromium jobs on source commit 82c7b082ac9f8fd67bcacd45cc22e46e514a3a2b.
- Node regression suite passed 37/37, including UTC under simulated UTC-05:00 device, fractional offsets, northern/southern DST and timezone-isolated solar cache.
- Chromium passed mobile/desktop Quran and floating-player regressions, offline recovery/reconnect, and live two-tab RP-107 to RP-108 handover with one announcement.
- Complete RP-108 source ZIP artifact was generated from the tested commit.
- No production deployment, merge or physical-device verification performed.
- Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox manual checks remain future work.

## Next tasks
1. Validate RP-108 timezone/DST/cache tests and browser regressions; fix any failures and regenerate the full source ZIP from the final passing commit.
2. Continue timezone date-boundary and notification scheduling checks (especially midnight, DST transition days, foreground/resume).
3. Improve worldwide mosque discovery quality, timezone resolution and duplicate/invalid result handling.
4. Manually verify Android Chrome, iOS Safari Home Screen, desktop Chrome/Edge/Firefox.
5. Preserve PR dependency chain: RP-105 PR #15 -> RP-106 PR #16 -> RP-107 PR #17 -> RP-108 PR #18. Do not merge any PR without explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after each milestone.
- Update master continuation prompt, chronological prompt history and portable summary.
- Preserve docs/LOCKED_GLOBAL_AUTO_UPDATE.md, docs/PRAYER_TIMEZONE_REQUIREMENTS.md and all regression tests in every future branch and ZIP.
- Never merge PRs or deploy production without explicit user approval.
