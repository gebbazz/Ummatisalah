# UmmahSalah — portable project continuation summary (RP-109)

Checkpoint: 2026-12-04
Latest branch: rp-109-prayer-alert-scheduling
Base branch: rp-108-timezone-prayer-validation
App version: 2026.12.04-RP109
Service-worker cache: ummahsalah-v109-20261204
Production deployment: not performed.

## RP-109 — Functional mosque-local prayer alert scheduling
- Preserved RP-108 timezone fixes, RP-107 multi-tab updater and RP-106 offline-safe service worker.
- Found the Alert Timing preference (0 / 10 / 15 / Iqamah) was saved but not read by the live ticker; the preference was effectively inert for Adhan lead reminders.
- Added checkPrayerAdhanAlerts() to the live one-second ticker.
- Values 0, 10 and 15 now schedule enabled prayer reminders at Adhan time, 10 minutes before, or 15 minutes before, using the selected mosque's local schedule.
- Iqamah mode suppresses the separate Adhan lead alert and leaves the existing exact Iqamah-time alert path active.
- Each reminder respects its prayer toggle and is persisted by a mosque/date/prayer/lead key to suppress duplicates across repeated ticks and reloads.
- Added next-day schedule evaluation so a tomorrow Fajr at 00:10 with a 15-minute lead can alert at 23:55 on the preceding mosque-local date.
- Browser Notification is used only when permission is granted; toast remains available without permission.
- This is foreground/in-app scheduling only; closed/suspended browsers cannot be guaranteed exact-time delivery.
- Added Node tests for timing, duplicate suppression, midnight rollover, Iqamah mode, disabled prayer toggles and ticker integration.
- Added docs/PRAYER_ALERT_SCHEDULING.md and updated README.
- App version/cache advanced to 2026.12.04-RP109 / ummahsalah-v109-20261204.

## RP-108 verified foundation
- Bare GMT/UTC is offset zero independent of device timezone.
- Solar calculation cache includes IANA timezone.
- Node 37/37 passed for UTC under simulated UTC-05:00 device, fractional offsets, Copenhagen/Sydney DST, northern/southern DST and timezone-specific cache isolation.
- Chromium passed mobile/desktop Quran and player tests, offline recovery and live two-tab RP-107 to RP-108 handover.
- RP-108 run 47414797728 passed both CI jobs and generated full source ZIP.

## RP-107 verified foundation
- Web Locks serialize last-seen-version and one-time announcement across tabs where supported; localStorage fallback remains.
- Exactly one canonical SW registration and per-tab controllerchange reload.
- Slow network/cache writes awaited; successful network response retained when CacheStorage write fails.
- RP-107 run 47412729550 passed Node 34/34 and Chromium mobile/desktop, offline recovery and two-tab update handover.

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
- Preserve calculation method, Asr juristic method, high-latitude rule, mosque offsets, Adhan adjustments and verified congregation schedules during timezone/alert work.
- Mosque-local prayer dates/times must remain separate from device-local time.
- A bookmark is a URL, not a separate app copy; service-worker updates apply on the same canonical origin. Separate forks/domains/native APKs are outside this update channel unless integrated.
- Closed/offline/suspended devices cannot be remotely forced to update; they update when they reconnect and launch/resume.
- Live mosque sync requires existing Masjidi API key and Supabase server configuration; never invent or expose credentials.

## Validation status
- GitHub Actions run 47415855978 passed both Node and Chromium jobs on source commit f3d3c2b64a4b3b2a3cd5620a07063fd46ff2e407.
- Node regression suite passed 39/39, including Adhan lead timing, duplicate suppression, midnight rollover, Iqamah mode and disabled prayer toggles.
- Chromium passed mobile/desktop Quran/player, offline recovery/reconnect, and live two-tab RP-108 to RP-109 handover with exactly one announcement.
- Complete RP-109 source ZIP artifact generated from the tested commit.
- No production deployment, merge or physical-device verification performed.
- Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox manual checks remain future work.

## Next tasks
1. Validate RP-109 Node and Chromium tests; fix failures and regenerate full source ZIP from final passing commit.
2. Add visibility/foreground/resume scheduling tests and document notification limitations on mobile PWA platforms.
3. Continue worldwide mosque discovery quality, timezone resolution and duplicate/invalid result handling.
4. Manually verify Android Chrome, iOS Safari Home Screen, desktop Chrome/Edge/Firefox.
5. Preserve PR chain: RP-105 #15 -> RP-106 #16 -> RP-107 #17 -> RP-108 #18 -> RP-109 #19. Do not merge any PR without explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after each milestone.
- Update master continuation prompt, chronological prompt history and portable summary.
- Preserve docs/LOCKED_GLOBAL_AUTO_UPDATE.md, docs/PRAYER_TIMEZONE_REQUIREMENTS.md, docs/PRAYER_ALERT_SCHEDULING.md and all regression tests in every future branch and ZIP.
- Never merge PRs or deploy production without explicit user approval.
