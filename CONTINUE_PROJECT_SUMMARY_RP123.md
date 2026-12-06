# UmmahSalah — continuation summary RP-123

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-123-real-app-audio-integration
Pull request: [#33 — draft, open and unmerged](https://github.com/gebbazz/Ummatisalah/pull/33)
Base: rp-122-real-browser-audio-playback
App version/cache: unchanged (runtime code fix only; release metadata remains unchanged).

## Purpose
Verify actual Quran audio playback through UmmahSalah's own reciter selector, Ayah play control, floating player, pause/resume and stop controls using real EveryAyah media requests.

## Changes
- Added Playwright integration test that serves the real app locally and mocks only Quran text/API responses.
- EveryAyah media requests are allowed through to the real provider; no media stubs or route fulfillment.
- Selects Saad al-Ghamdi and Yasir al-Dawsari through the app UI.
- Clicks the actual Ayah play button and verifies the app-created audio element reaches readyState >= 2, advances playback, and uses the expected reciter URL.
- Verifies floating player visibility, pause/resume progress, and stop behavior.
- Fixed a real floating-player race: a stale delayed-hide timeout could add the hidden class after a playback session had started. The timeout now hides only when the session is still inactive.
- Added a regression test that reproduces the stale timeout ordering and proves an active player stays visible.
- Added Node regression tests for integration harness coverage.
- Updates CI artifact naming to RP-123.
- No reciter URL mapping, Quran content, bookmarks, prayer calculations, notification logic, offline behavior, app version or service-worker cache changed.

## Validation
- Live app integration [47690773908](https://github.com/gebbazz/Ummatisalah/actions/runs/47690773908): passed both reciters through the actual app UI.
  - Saad: readyState 4, playback advanced 0.17s; pause/resume/stop and floating player passed.
  - Yasir: readyState 4, playback advanced 0.16s; pause/resume/stop and floating player passed.
  - Two real EveryAyah media responses observed.
- Standard Node/Chromium mobile/desktop CI [47690779008](https://github.com/gebbazz/Ummatisalah/actions/runs/47690779008): both jobs passed.
- CI source artifact 160047... (see workflow artifact) generated and integrity-checked.

## Limits
This verifies app-integrated playback for Al-Fatihah 1:1 with both reciters in CI Chromium. It does not replace full-Surah continuity or physical Android/iOS device testing.

## Release boundary
PR #33 remains draft/open/unmerged. No merge or production deployment. Preserve all existing app functionality.
