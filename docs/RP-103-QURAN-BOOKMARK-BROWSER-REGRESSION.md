# RP-103 — Quran bookmark Chromium regression

## Purpose
Add real-browser regression coverage for RP-102 Quran verse highlighting and chapter/verse bookmarks without changing application runtime code or app version.

## Test
File: tests/browser/quran-bookmarks.playwright.cjs

- Starts the static application through a local HTTP server.
- Launches Chromium at mobile (390x844) and desktop (1365x900) viewports.
- Uses deterministic mock responses for AlQuran Cloud and Quran.com. No live API uptime or audio playback is tested.
- Seeds a legacy chapter bookmark in salam_danmark_state_v1 and verifies that the original record remains unchanged.
- Loads a Surah, selects/highlights an Ayah, and checks the amber highlight class and aria-pressed state.
- Verifies the main bookmark button changes to verse mode when an Ayah is selected.
- Saves a verse bookmark, changes Surah, confirms chapter mode, and saves a chapter bookmark.
- Uses the bookmark dropdown to reopen the saved verse and verifies the correct Surah and highlight are restored.
- Reloads the browser page and verifies legacy and new bookmark records persist in localStorage.
- Verifies individual removal and clear-all.
- Fails on uncaught browser page errors.

## CI changes
A separate quran-browser-regression GitHub Actions job installs Playwright 1.56.1 and Chromium, then runs the test. It uses ubuntu-24.04. The first attempt used ubuntu-latest, which mapped to Ubuntu 26.04 and was not supported by Playwright 1.56.1; the workflow runner has been corrected. The corrected run is pending verification.

The existing Node regression job and complete source ZIP packaging remain enabled with RP-103 artifact naming.

## Compatibility
- No application source, Quran text, translations, audio URLs, word timing, bookmark schema, floating player, service worker or runtime app version changed.
- RP-102 remains the current application version.
- API responses are fixtures; tests do not prove live API connectivity, actual audio playback, physical device behavior or production deployment.

## Validation boundary
The initial RP-103 run's Node tests and ZIP packaging succeeded. The browser job failed before test execution during Chromium dependency installation. The corrected Ubuntu 24.04 run must be confirmed before marking the browser test as passed.
