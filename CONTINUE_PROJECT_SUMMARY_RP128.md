# UmmahSalah — continuation summary RP-128

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-128-persistent-profile-restart
PR #38: https://github.com/gebbazz/Ummatisalah/pull/38 (draft, open, unmerged).
PR #37: RP-127 PWA install/offline acceptance passed.
PR #36: RP-126 live Al-Mulk audio passed.
PR #35: RP-125 Al-Bayyinah audio passed.
No production deployment.

## Objective
Add an end-to-end browser persistence test that closes the full Chromium process and reopens the same browser profile offline, checking that Quran chapter and verse bookmarks survive.

## Changes
- Added Playwright persistent-profile restart test.
- Creates a legacy chapter bookmark, a verse bookmark and another chapter bookmark through the actual Quran UI.
- Closes the persistent Chromium context and reopens the same profile in a new browser process.
- Starts offline; requires the service-worker cached app shell to load and all bookmark records to remain.
- Reconnects and checks that bookmark data remains intact.
- Added Node regression assertions and a device acceptance checklist.
- No production runtime, manifest, version, service-worker or deployment changes.

## Validation — PASSED
Workflow: https://github.com/gebbazz/Ummatisalah/actions/runs/47701231440
- Node regression suite: passed.
- Existing Quran bookmark/player browser regression on mobile-sized and desktop Chromium: passed.
- PWA online installability smoke: passed.
- PWA offline navigation and online recovery: passed.
- Persistent Chromium profile restart: passed.
- Chapter bookmark, verse bookmark and second chapter bookmark survived a full Chromium process close/reopen.
- Offline cached app shell loaded in the reopened profile.
- Bookmark records remained intact after reconnection.
- No browser test errors observed.
The browser test is a Chromium persistent-profile simulation, not physical Android/iOS Home Screen installation evidence.

## Physical device validation — NOT EXECUTED
Actual Android Chrome and iOS/iPadOS Safari installation, update, audio, offline and prayer-alert checks still require physical devices and an HTTPS staging/production URL. Checklist: docs/RP-128-PERSISTENT-PROFILE.md.

## Release boundary
Keep PR #38 draft/unmerged; PR #37, #36 and #35 remain draft/unmerged. Do not merge or deploy without explicit approval.
