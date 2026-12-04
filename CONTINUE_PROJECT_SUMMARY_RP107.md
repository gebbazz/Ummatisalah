# UmmahSalah — portable project continuation summary (RP-107)

Checkpoint: 2026-12-04
Latest branch: rp-107-multi-tab-update-sync
Base branch: rp-106-offline-update-reliability
App version: 2026.12.04-RP107
Service-worker cache: ummahsalah-v107-20261204
Production deployment: not performed.
PR #16 (RP-106) remains open, draft and unmerged, based on rp-105-global-auto-update.
PR #15 (RP-105) remains open, draft and unmerged, based on rp-104-fix-floating-player-selector.

## RP-107 — Multi-tab update synchronization and slow-network reliability
- Preserved RP-106 offline-safe service worker and the permanent global updater.
- Added Web Locks serialization around last-seen-version storage and the one-time update announcement. Tabs in the same browser profile that reload together should not display duplicate version dialogs. Browsers without Web Locks retain the existing synchronous localStorage fallback.
- Preserved exactly one service-worker registration and one controllerchange reload per controlled page.
- Updated version/meta/manifest/version.json/embedded worker/standalone sw.js/cache identifier to RP-107.
- Added Node tests for Web Locks serialization, delayed network and delayed CacheStorage writes, and cache-write/quota failure fallback to a valid network response.
- Added a real Chromium two-tab test: start two pages on RP-106, publish RP-107 while both remain open, call registration.update(), verify both tabs reload under the new controller, verify exactly one update announcement across the shared profile, and verify Quran bookmark persistence in both tabs.
- Existing offline recovery test remains in place.
- Updated permanent lock, README and CI source ZIP artifact naming.

## RP-106 verified foundation
- Required app-shell files (root, index.html, manifest.json, version.json) must cache before a new worker can install/activate. Failed install leaves previous active worker/cache available.
- Optional icon caching is non-blocking.
- Network app-shell response cache writes are awaited; a cache-write failure does not suppress a successful network response.
- Offline navigation falls back to exact cached request, then last known-good index.html.
- Cache cleanup is scoped to UmmahSalah app-shell cache names; Quran audio and user-owned caches are preserved.
- Downloadable String.raw worker is tested byte-for-byte against sw.js.
- RP-106 run 47408904509 passed Node and Chromium jobs; Node 31/31, mobile/desktop browser regression and offline recovery/reconnect passed.
- RP-106 full source ZIP generated.

## Data and architecture constraints
- Preserve static monolithic application/PWA architecture and all working functionality.
- App settings and Quran bookmarks use localStorage key salam_danmark_state_v1 with window.name fallback.
- Service worker must not modify localStorage/sessionStorage/IndexedDB.
- Quran reciters: Saad al-Ghamdi EveryAyah Ghamadi_40kbps; Yasir al-Dawsari EveryAyah Yasser_Ad-Dussary_128kbps.
- Preserve Quran highlighting/bookmarks, seven translations, reciter controls, floating player, prayer view and mosque features.
- A bookmark is a URL, not a separate app copy; service-worker updates apply on the same canonical origin. Separate forks/domains/native APKs are outside this update channel unless integrated.
- A closed/offline/suspended device cannot be remotely forced to update; it updates when it reconnects and launches/resumes.

## Validation status
- RP-107 GitHub Actions run 47412068659 passed both Node and Chromium jobs.
- Node regression suite passed all 34 tests.
- Chromium passed mobile and desktop Quran bookmark/floating-player regressions, offline shell recovery/reconnect, and the live two-tab RP-106 to RP-107 handover. Both tabs reloaded, exactly one update announcement appeared, and bookmarks remained available in both tabs.
- Final documentation-inclusive GitHub Actions run 47412386681 also passed both jobs. The RP-107 source ZIP artifact was generated from that exact commit.
- Do not claim RP-107 complete until both Node and Chromium jobs pass.
- No production deployment, merge or physical-device verification performed.
- Android Chrome, iOS Safari Home Screen and desktop Chrome/Edge/Firefox manual checks remain future work.

## Next tasks
1. Validate RP-107 CI, fix any failing multi-tab or slow-network tests, and regenerate the full source ZIP from the final passing commit.
2. Add multi-tab visibility/reconnect and unstable connection coverage if needed.
3. Manually verify Android Chrome, iOS Safari Home Screen, desktop Chrome/Edge/Firefox.
4. Continue prayer view, mosque discovery, and timezone validation.
5. Preserve the dependency chain: RP-105 PR #15 -> RP-106 PR #16 -> RP-107 PR (target RP-106). Do not merge any PR without explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after each milestone.
- Update master continuation prompt, chronological prompt history and portable summary.
- Preserve docs/LOCKED_GLOBAL_AUTO_UPDATE.md and all update tests in every future branch and ZIP.
- Never merge PRs or deploy production without explicit user approval.
