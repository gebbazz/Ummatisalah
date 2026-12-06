# UmmahSalah — continuation summary RP-128

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-128-persistent-profile-restart
Base: rp-127-pwa-install-offline-acceptance
PR: pending CI; intended draft PR #38.
PRs #35, #36 and #37 remain draft/open/unmerged. No deployment.

## Objective
Add an end-to-end browser persistence test that closes the full Chromium process and reopens the same browser profile offline, checking that Quran chapter and verse bookmarks survive.

## Changes
- Added Playwright persistent-profile restart test.
- Creates a legacy chapter bookmark, a verse bookmark and another chapter bookmark through the actual Quran UI.
- Closes the persistent Chromium context and reopens the same profile in a new browser process.
- Starts offline; requires the service-worker cached app shell to load and all bookmark records to remain.
- Reconnects and checks that bookmark data remains intact.
- Added Node assertions and a device acceptance checklist.
- No production runtime, manifest, version, service-worker or deployment changes.

## Validation
Node and Playwright CI pending. Physical Android/iOS testing remains not executed. This test is a Chromium persistent-profile simulation, not physical Home Screen installation proof.

## Release boundary
Keep PR #38 draft/unmerged; do not merge or deploy without explicit approval.
