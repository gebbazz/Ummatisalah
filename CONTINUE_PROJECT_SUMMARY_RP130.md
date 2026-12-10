# UmmahSalah — continuation summary RP-130

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-130-multi-profile-isolation
PR #40: https://github.com/gebbazz/Ummatisalah/pull/40 (draft, open, unmerged).
PR #39: RP-129 update handover passed.
PR #38: RP-128 persistent profile restart passed.
PR #37: RP-127 PWA install/offline acceptance passed.
PR #36: RP-126 live Al-Mulk audio passed.
PR #35: RP-125 Al-Bayyinah audio passed.
No production deployment.

## Objective
Verify that two separate persistent browser profiles can receive an app update independently without sharing Quran bookmarks or app state.

## Changes
- Added Playwright test with two distinct persistent Chromium profiles.
- Seeds each profile with a different chapter and verse bookmark set.
- Simulates RP-125 → RP-130 service-worker update in both profiles.
- Verifies update announcements, new app cache activation and profile-specific bookmark preservation.
- Closes/reopens both profiles offline and checks that RP-130 shell and each profile's own bookmarks remain intact.
- Added Node regression assertions and physical-device checklist.
- No production runtime, manifest, version, service-worker or deployment changes.

## Validation — PASSED
Workflow: https://github.com/gebbazz/Ummatisalah/actions/runs/47702214764
- Node regression suite: passed.
- Existing mobile-sized and desktop Chromium Quran bookmark/player regression: passed.
- PWA online installability, offline navigation and online recovery: passed.
- Persistent-profile restart and offline bookmark acceptance: passed.
- Persistent-profile RP-125 → RP-129 update handover: passed.
- Multi-profile isolation: passed for two independent persistent Chromium profiles.
- Both profiles received RP-130, each retained its own distinct chapter and verse bookmarks, and no data crossover occurred.
- Both profiles closed/reopened offline with RP-130 shell and their own data intact.
- No browser test errors observed.
This is desktop Chromium profile-isolation evidence, not physical Android/iOS Home Screen evidence.

## Physical device validation — NOT EXECUTED
Actual Android Chrome and iOS/iPadOS Safari installation, update, audio, offline and prayer-alert checks still require physical devices and an HTTPS staging/production URL. Checklist: docs/RP-130-MULTI-PROFILE.md.

## Release boundary
Keep PR #40 draft/unmerged; PR #39, #38, #37, #36 and #35 remain draft/unmerged. Do not merge or deploy without explicit approval.
