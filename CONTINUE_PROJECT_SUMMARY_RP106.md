# UmmahSalah — portable project continuation summary (RP-106)

Checkpoint: 2026-12-04
Latest branch: rp-106-offline-update-reliability
Base: rp-105-global-auto-update
App version: 2026.12.04-RP106
Service-worker cache: ummahsalah-v106-20261204
Production deployment: not performed.
RP-105 draft PR #15 remains separate and unmerged.

## RP-106 — Cross-device update reliability and offline recovery
- Preserved the permanent RP-105 global update manager, popup, version tracking, single service-worker registration, and all prior tests.
- Hardened service-worker install: required app shell files (root, index.html, manifest.json, version.json) must be cached successfully before the new worker can install/activate. If a required asset fails, install rejects and the previous active worker/cache is not retired.
- Optional icon caching is non-blocking.
- Fetch handling now awaits successful app-shell CacheStorage writes before resolving the response; a cache-write failure does not suppress a valid network response.
- Offline navigation first tries the exact cached request, then falls back to the cached index.html.
- Only previous UmmahSalah app-shell caches matching the explicit naming policy are retired. Quran audio and user-owned caches remain outside that cleanup.
- Updated standalone sw.js and the generated/downloadable worker using String.raw, preserving regex escapes. Added byte-for-byte parity test.
- Updated app version meta tag, APP_VERSION, manifest.json, version.json, cache key and CI artifact naming to RP-106.
- Added six Node lifecycle tests for required-shell install, failed-install safety, awaited cache writes, offline fallback, unrelated cache preservation and embedded worker parity.
- Added Playwright offline recovery/reconnect test. It checks cached app launch and localStorage-backed Quran bookmark persistence after going offline and after reconnect.
- Permanent lock docs extended with atomic-install and data-preservation requirements.

## RP-105 verified foundation
- Single canonical global update manager for installed PWAs, browser tabs and bookmarks on the same HTTPS origin.
- Automatic checks on launch, visibility resume, reconnect, persisted pageshow and every 15 minutes while visible.
- New service worker skipWaiting/clients.claim; each controlled page reloads once on controllerchange.
- One-time accessible version popup displays exact version and Continue action.
- RP-105 CI run 47399273011 passed Node and Chromium jobs; 24/24 Node tests and mobile/desktop browser regression passed.
- Full RP-105 source ZIP was generated.

## Data persistence
- App settings and Quran bookmarks remain stored in localStorage key salam_danmark_state_v1, with window.name fallback.
- Service worker does not modify localStorage/sessionStorage/IndexedDB.
- Cache cleanup is scoped to app-shell cache names only.
- Browser-level offline persistence verification is included in RP-106 CI.

## Locked earlier functionality
- Quran highlighting/bookmarks and seven language translations.
- Reciters: Saad al-Ghamdi EveryAyah Ghamadi_40kbps; Yasir al-Dawsari EveryAyah Yasser_Ad-Dussary_128kbps.
- Preserve the monolithic static application architecture and all working features.

## Validation status
- RP-106 GitHub Actions run 47408904509 passed both Node and Chromium jobs.
- Node regression suite passed 31/31.
- Chromium passed mobile and desktop Quran bookmark/floating-player regressions, plus real service-worker offline shell recovery, Quran bookmark persistence and reconnect.
- No production deployment, merge or physical device verification performed.
- Real-world tests on Android Chrome, iOS Safari Home Screen and desktop browsers remain future manual validation.

## Next tasks
1. Add multi-tab update handover and slow-network/install-failure tests where useful.
2. Manually verify Android Chrome, iOS Safari Home Screen, desktop Chrome/Edge/Firefox.
3. Continue prayer view, mosque discovery and timezone validation.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after each milestone.
- Update the master continuation prompt, chronological prompt history and portable summary.
- Preserve docs/LOCKED_GLOBAL_AUTO_UPDATE.md and all update tests in every future branch and ZIP.
- Never merge PRs or deploy production without explicit user approval.
