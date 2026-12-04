# RP-103 — Quran bookmark Chromium regression

## Purpose
Add real-browser regression coverage for RP-102 Quran verse highlighting and chapter/verse bookmarks without changing application runtime code or app version.

## Test
File: tests/browser/quran-bookmarks.playwright.cjs

- Starts the static application through a local HTTP server.
- Launches Chromium at mobile (390x844) and desktop (1365x900) viewports.
- Uses deterministic mock responses for AlQuran Cloud and Quran.com. No live API uptime or audio playback is tested.
- Seeds a legacy chapter bookmark only when localStorage is empty, so page reloads preserve the data under test.
- Loads a Surah, selects/highlights an Ayah, and checks the amber highlight class and aria-pressed state.
- Verifies the main bookmark button changes to verse mode when an Ayah is selected.
- Saves a verse bookmark, changes Surah, confirms chapter mode, and saves a chapter bookmark.
- Uses the bookmark dropdown to reopen the saved verse and verifies the correct Surah and highlight are restored.
- Reloads the browser page and verifies legacy and new bookmark records persist in localStorage.
- Verifies individual removal and clear-all.
- Fails on uncaught browser page errors.

## CI changes
A separate quran-browser-regression GitHub Actions job installs Playwright 1.56.1 and Chromium, then runs the test. It uses ubuntu-24.04. The initial ubuntu-latest run mapped to Ubuntu 26.04 and was unsupported by Playwright 1.56.1.

## Findings and current status
- Run 47389008140: Node regression and source ZIP packaging passed; Chromium install failed on Ubuntu 26.04.
- Run 47389362105: Chromium install passed; browser test reached localStorage reload persistence and failed because the test seed script overwrote storage on every page load. This was a test-fixture issue, not evidence of app storage loss.
- Fixed the seed to run only when localStorage is empty. A new Actions run is required to verify the corrected test.
- Existing Node regression and complete source ZIP packaging remain enabled.

## Compatibility
- No application source, Quran text, translations, audio URLs, word timing, bookmark schema, floating player, service worker or runtime app version changed.
- RP-102 remains the current application version.
- API responses are fixtures; tests do not prove live API connectivity, actual audio playback, physical device behavior or production deployment.

## Validation boundary
Do not mark the browser suite as passed until the new run after the seed fix completes successfully.
