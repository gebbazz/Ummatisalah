# UmmahSalah — continuation summary RP-129

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-129-update-handover-profile-restart
PR #39: https://github.com/gebbazz/Ummatisalah/pull/39 (draft, open, unmerged).
PR #38: RP-128 persistent profile restart passed.
PR #37: RP-127 PWA install/offline acceptance passed.
PR #36: RP-126 live Al-Mulk audio passed.
PR #35: RP-125 Al-Bayyinah audio passed.
No production deployment.

## Objective
Verify that a previously used persistent browser profile receives a new service-worker/app version after restart, announces the update, preserves Quran bookmarks, and remains usable offline after the update.

## Changes
- Added Playwright update handover test using a persistent Chromium profile.
- Starts on RP-125 with chapter and verse bookmarks already saved.
- Closes and reopens the browser profile, simulates RP-129 publication, and triggers registration.update().
- Verifies update announcement, new app-shell cache, retirement of old cache after activation, and bookmark preservation.
- Closes/reopens profile offline and verifies updated app shell and bookmark persistence.
- Added Node regression assertions and physical-device update checklist.
- No production runtime, manifest, version, service-worker or deployment changes.

## Validation — PASSED
Workflow: https://github.com/gebbazz/Ummatisalah/actions/runs/47701693855
- Node regression suite: passed.
- Existing mobile-sized and desktop Chromium Quran bookmark/player regression: passed.
- PWA online installability, offline navigation and online recovery: passed.
- Persistent-profile restart and offline bookmark acceptance: passed.
- Simulated RP-125 → RP-129 service-worker update handover: passed.
- RP-129 update announcement appeared; new app-shell cache installed; old cache retired after successful activation.
- Chapter and verse bookmarks remained intact through update handover.
- Updated RP-129 shell and all bookmarks survived a further browser restart while offline.
- No browser test errors observed.
This is a desktop Chromium persistent-profile simulation, not physical Android/iOS Home Screen evidence.

## Physical device validation — NOT EXECUTED
Actual Android Chrome and iOS/iPadOS Safari installation, update, audio, offline and prayer-alert checks still require physical devices and an HTTPS staging/production URL. Checklist: docs/RP-129-UPDATE-HANDOVER.md.

## Release boundary
Keep PR #39 draft/unmerged; PR #38, #37, #36 and #35 remain draft/unmerged. Do not merge or deploy without explicit approval.
