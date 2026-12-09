# UmmahSalah — continuation summary RP-127

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-127-pwa-install-offline-acceptance
PR #37: https://github.com/gebbazz/Ummatisalah/pull/37 (draft, open, unmerged).
PR #36: draft/open/unmerged; Al-Mulk live audio passed.
PR #35: draft/open/unmerged.
No production deployment.

## Objective
Add an actual Chromium PWA installability/offline navigation smoke test and a precise physical-device acceptance checklist. Keep the scope honest: browser simulation does not equal physical Android/iOS installation.

## Changes
- Added Playwright PWA smoke test that serves the real app over localhost, waits for service-worker activation and controller, validates standalone manifest scope/start URL, checks icon reachability and versioned app-shell cache, switches browser context offline and verifies cached navigation, then restores connectivity.
- Added Node regression assertions for manifest scope, icon asset, secure-context service-worker registration, same-origin cache scope and offline fallback.
- Added physical Android Chrome and iOS/iPadOS Safari checklist with explicit pending states and evidence fields.
- No production app code, manifest, version, service-worker code or release metadata changed.
- Browser harness stubs the Tailwind global/CDN dependency so the test isolates PWA lifecycle behavior without relying on third-party CDN availability.

## Validation — PASSED
Final head: 96ef3d3cd000e14bb5366695ca9747d1b091f4e6.
- Node regression suite: passed.
- Existing Quran bookmark/player browser regression on mobile-sized and desktop Chromium: passed.
- PWA online installability smoke: passed (active worker, standalone manifest, in-scope start URL, icon, versioned cache).
- PWA offline navigation: passed (cached app shell opened with active worker).
- PWA online recovery: passed.
- Workflow: https://github.com/gebbazz/Ummatisalah/actions/runs/47700221719.

## RP-126 result
The live Al-Mulk test completed successfully in workflow https://github.com/gebbazz/Ummatisalah/actions/runs/47698097588:
- Al-Fatihah: 7/7 for both reciters.
- Al-Bayyinah: 8/8 for both reciters.
- Al-Mulk: 30/30 for both reciters.
- 90 Ayah completions in order, zero media errors, 254 real EveryAyah media responses.
This is CI Chromium evidence, not all 114 Surahs or physical device evidence.

## Physical device validation — NOT EXECUTED
Android Chrome and iOS/iPadOS Safari checklist is available at docs/RP-127-DEVICE-ACCEPTANCE.md. Actual device installation, offline relaunch, update, audio and prayer alert results remain pending.

## Limits
Localhost Chromium is a browser-level simulation. It does not prove Home Screen install behavior, real iOS/Android background behavior, push notifications, device-specific offline persistence or production hosting.

## Release boundary
Keep PR #37 draft/unmerged; PR #36 and PR #35 remain draft/unmerged. No production deployment without explicit approval.
