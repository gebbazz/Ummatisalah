# UmmahSalah — continuation summary RP-127

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-127-pwa-install-offline-acceptance
Base: rp-126-al-mulk-full-surah-coverage
PR: pending CI validation; intended draft PR #37.
PR #36 remains draft/open/unmerged. No deployment.

## Objective
Add an actual Chromium PWA installability/offline navigation smoke test and a precise physical-device acceptance checklist. Keep the scope honest: browser simulation does not equal physical Android/iOS installation.

## Changes
- Added Playwright PWA smoke test that serves the real app over localhost, waits for service-worker activation and controller, validates standalone manifest scope/start URL, checks icon reachability and versioned app-shell cache, switches browser context offline and verifies cached navigation, then restores connectivity.
- Added Node regression assertions for manifest scope, icon asset, secure-context service-worker registration, same-origin cache scope and offline fallback.
- Added physical Android Chrome and iOS/iPadOS Safari checklist with explicit pending states and evidence fields.
- No production app code, manifest, version, service-worker code or release metadata changed.

## Validation
- Node regression and browser PWA smoke: pending.
- RP-126 live Al-Mulk audio run remains separately pending at the last observed status; RP-126 standard Node and mobile/desktop Chromium suite passed.
- Physical device testing: not executed; requires actual devices and a deployed HTTPS test environment.

## Limits
Localhost Chromium is a browser-level simulation. It does not prove Home Screen install behavior, real iOS/Android background behavior, push notifications, device-specific offline persistence or production hosting.

## Release boundary
Keep PR #37 draft/unmerged; PR #36 and PR #35 remain draft/unmerged. No production deployment without explicit approval.
