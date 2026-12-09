# UmmahSalah — portable project continuation summary (RP-110)

Checkpoint: 2026-12-04
Latest branch: rp-110-prayer-alert-resume-reliability
Base branch: rp-109-prayer-alert-scheduling
App version: 2026.12.04-RP110
Service-worker cache: ummahsalah-v110-20261204
Production deployment: not performed.

## RP-110 — Prayer alert foreground/resume recovery
- Preserved RP-109 mosque-local Adhan reminder scheduling, RP-108 timezone fixes, RP-107 multi-tab updater and RP-106 offline-safe service worker.
- Added immediate prayer ticker recovery on document visibility becoming visible, pageshow, window focus and online reconnection.
- Normal one-second foreground ticks retain the one-minute delivery window.
- Lifecycle recovery allows a bounded five-minute catch-up window, preventing a reminder from being silently lost when timer execution was suspended/throttled for a short period.
- Persisted mosque/date/prayer/lead delivery keys continue to suppress duplicates across repeated lifecycle events and reloads.
- Delayed recovery notification text now reports the actual scheduled Adhan clock time rather than claiming the Adhan is happening now or still 10/15 minutes away.
- Recovery handler skips hidden pages and uses a synchronous try/finally guard so ordinary ticks do not inherit resume grace.
- Explicit limitation: this remains local foreground recovery, not remote push delivery. A closed or suspended browser may not execute timers or show a reminder until it resumes; no exact-time background delivery is promised.
- Added Node tests for bounded five-minute recovery, ordinary one-minute cutoff, duplicate suppression, delayed-message accuracy, hidden-page suppression and visibility/pageshow/focus/online handler wiring.
- Advanced app version/cache to 2026.12.04-RP110 / ummahsalah-v110-20261204; aligned manifest, version.json, standalone and embedded worker, browser test and CI artifact naming.
- Updated docs/LOCKED_GLOBAL_AUTO_UPDATE.md, docs/PRAYER_ALERT_SCHEDULING.md and README.
- GitHub Actions run 47423666632 passed both jobs on source commit 9609c2585b55a2b1630a86ff6da7fe4d268d44b2.
- Node regression suite passed 42/42, including bounded recovery, regular-tick cutoff, lifecycle event wiring, duplicate suppression and delayed-message accuracy.
- Chromium passed mobile/desktop Quran/player regressions, offline recovery/reconnect and live two-tab RP-109 to RP-110 handover with exactly one announcement.
- Complete RP-110 source ZIP generated from the tested commit.
- No production deployment, merge or physical-device verification performed.

## RP-109 verified foundation
- Alert Timing 0/10/15 is active for mosque-local Adhan reminders; Iqamah mode uses the existing exact Iqamah-time path.
- Per-prayer toggles, persisted duplicate keys, and tomorrow-Fajr-before-midnight scheduling.
- GitHub Actions run 47416137246 passed Node 39/39 and Chromium mobile/desktop Quran/player, offline recovery and RP-108 to RP-109 two-tab update.
- Complete RP-109 source ZIP generated.

## RP-108 verified foundation
- Bare GMT/UTC is offset zero independent of device timezone; solar cache includes IANA timezone.
- Node 37/37 passed UTC under simulated UTC-05:00, fractional offsets, Copenhagen/Sydney DST and timezone-specific cache isolation.
- Chromium passed mobile/desktop Quran/player, offline recovery and live two-tab update.

## RP-107 verified foundation
- Web Locks serialize last-seen-version and one-time announcement across tabs where supported; localStorage fallback remains.
- Exactly one canonical SW registration and per-tab controllerchange reload.
- Slow network/cache writes awaited; successful network response retained when CacheStorage write fails.
- Run 47412729550 passed Node 34/34 and Chromium mobile/desktop, offline recovery and two-tab update handover.

## RP-106 verified foundation
- Required app shell cache install, safe failed install, optional icon, awaited cache writes, offline navigation fallback.
- Only UmmahSalah app-shell caches are cleaned; Quran audio/user caches preserved.
- Embedded downloadable worker is String.raw and byte-for-byte parity-tested against sw.js.

## Data and architecture constraints
- Preserve static monolithic application/PWA architecture and all working functionality.
- App settings and Quran bookmarks use localStorage key salam_danmark_state_v1 with window.name fallback.
- Service worker must not modify localStorage/sessionStorage/IndexedDB.
- Quran reciters: Saad al-Ghamdi EveryAyah Ghamadi_40kbps; Yasir al-Dawsari EveryAyah Yasser_Ad-Dussary_128kbps.
- Preserve Quran highlighting/bookmarks, seven translations, reciter controls, floating player, prayer view and mosque features.
- Preserve calculation method, Asr juristic method, high-latitude rule, mosque offsets, Adhan adjustments and verified congregation schedules.
- Mosque-local prayer dates/times must remain separate from device-local date/time.
- A bookmark is a URL, not a separate app copy; service-worker updates apply on the same canonical origin. Separate forks/domains/native APKs are outside this update channel unless integrated.
- Closed/offline/suspended devices cannot be remotely forced to update; they update when they reconnect and launch/resume.
- Live mosque sync requires existing Masjidi API key and Supabase server configuration; never invent or expose credentials.

## Validation status
- RP-110 CI pending; no merge, production deployment or physical-device verification performed.
- Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox manual checks remain future work.

## Next tasks
1. Validate RP-110 Node and Chromium tests; fix failures and regenerate full source ZIP from final passing commit.
2. Continue worldwide mosque discovery quality, timezone resolution and duplicate/invalid result handling.
3. Inspect notification permission UX and document platform-specific installed-PWA limitations without claiming background push support.
4. Manually verify Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox.
5. Preserve PR chain: RP-105 #15 -> RP-106 #16 -> RP-107 #17 -> RP-108 #18 -> RP-109 #19 -> RP-110 #20. Do not merge any PR without explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after each milestone.
- Update master continuation prompt, chronological prompt history and portable summary.
- Preserve docs/LOCKED_GLOBAL_AUTO_UPDATE.md, docs/PRAYER_TIMEZONE_REQUIREMENTS.md, docs/PRAYER_ALERT_SCHEDULING.md and all regression tests in every future branch and ZIP.
- Never merge PRs or deploy production without explicit user approval.
