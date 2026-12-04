# UmmahSalah — portable project continuation summary (RP-105)

Checkpoint: 2026-12-04
Latest branch: rp-105-global-auto-update
Base: rp-104-fix-floating-player-selector
App version: 2026.12.04-RP105
Service-worker cache: ummahsalah-v105-20261204
Repository: https://github.com/gebbazz/Ummatisalah
Production deployment: not performed.

## RP-105 — Global automatic updates (permanent lock)
- Replaced three overlapping auto-update mechanisms with one canonical installAppUpdateManager() in index.html.
- Registers sw.js once with updateViaCache: none.
- Checks for updates on initial registration/launch, foreground visibility, network reconnection, persisted pageshow and every 15 minutes while visible.
- sw.js uses skipWaiting during install and clients.claim on activate. Existing controlled clients reload once after controllerchange.
- Browser profile stores last seen app version. After the updated app loads, a one-time accessible dialog announces "UmmahSalah has been updated", the exact version, and a Continue button.
- Updates cover installed PWAs, normal browser tabs and saved bookmarks opening the same canonical HTTPS origin. A bookmark is a URL, not a separate stored app.
- Offline/closed devices cannot be updated remotely; they update on reconnection and next launch/resume.
- Updated embedded worker source, sw.js, version.json, manifest.json and CI artifact naming to RP-105.
- Added Node regression tests for single registration, update triggers, version announcement, controller handover and cache cleanup policy.
- Extended Chromium test to verify the exact RP-105 popup appears after a previous-version marker, then does not repeat after reload.
- Added docs/LOCKED_GLOBAL_AUTO_UPDATE.md and README documentation. This requirement must be preserved in all future branches and ZIPs.

## RP-104 verified foundation
- Fixed floating player invalid selector .quran-word.bg-amber-300/75 to .quran-word[class~="bg-amber-300/75"].
- Node regression and Chromium browser tests passed on mobile and desktop in run 47392965840.
- Browser tests verify Quran bookmarks, navigation, persistence, and Saad al-Ghamdi / Yasir al-Dawsari floating player controls.
- Audio bytes/playback and live Quran API were mocked, not physically tested.

## Earlier locked behavior
- Quran highlighting and bookmarks: separate verse highlighting, context-aware verse/chapter bookmarks, legacy chapter compatibility, seven translations, persistence, jump and removal.
- Confirmed reciters: Saad al-Ghamdi EveryAyah Ghamadi_40kbps; Yasir al-Dawsari EveryAyah Yasser_Ad-Dussary_128kbps.
- Preserve the existing monolithic static application architecture and all working functionality.

## Validation status
- RP-105 GitHub Actions run 47398885636 passed both service-worker-tests and quran-browser-regression.
- Chromium test verifies the one-time version popup displays RP-105 after an RP-104 marker and does not repeat after reload; bookmark and floating-player scenarios also pass on mobile and desktop.
- Node regression suite: 24/24 passed.
- No live hosting deployment performed. Auto-update behavior in production is not yet verified on actual globally installed devices.
- RP-104 CI passed both Node and Chromium jobs.

## Next tasks
1. Verify RP-105 Node and Chromium CI; retrieve complete RP-105 source ZIP.
2. Add browser-level tests for service-worker update lifecycle and one-time announcement where practical.
3. Extend CacheStorage/offline/PWA tests while preserving unrelated data.
4. Manual verification on Android Chrome, iOS Safari Home Screen, desktop Chrome/Edge/Firefox.
5. Continue prayer view, mosque discovery and timezone validation.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Produce an incremented complete source ZIP after every development milestone.
- Update master continuation prompt, chronological prompt history and portable summary.
- Preserve the locked global update feature exactly unless explicitly improved with regression tests.
- Never merge PRs or deploy production without explicit approval.
