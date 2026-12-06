# UmmahSalah — continuation summary RP-129

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-129-update-handover-profile-restart
Base: rp-128-persistent-profile-restart
PR: pending CI; intended draft PR #39.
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

## Validation
Pending CI. Physical Android/iOS testing remains not executed. This is a desktop Chromium simulation only.

## Release boundary
Keep PR #39 draft/unmerged; do not merge or deploy without explicit approval.
