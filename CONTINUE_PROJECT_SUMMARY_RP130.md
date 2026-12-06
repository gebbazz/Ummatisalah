# UmmahSalah — continuation summary RP-130

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-130-multi-profile-isolation
Base: rp-129-update-handover-profile-restart
PR: pending CI; intended draft PR #40.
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

## Validation
Pending CI. Physical Android/iOS checks remain not executed. Desktop Chromium profile simulation only.

## Release boundary
Keep PR #40 draft/unmerged; do not merge or deploy without explicit approval.
