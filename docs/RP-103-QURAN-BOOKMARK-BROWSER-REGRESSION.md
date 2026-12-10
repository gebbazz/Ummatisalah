# RP-103 — Quran bookmark Chromium regression

## Purpose
Add real-browser regression coverage for RP-102 Quran verse highlighting and chapter/verse bookmarks without changing application runtime code or app version.

## Test
File: tests/browser/quran-bookmarks.playwright.cjs

- Starts the static application through a local HTTP server.
- Launches Chromium at mobile (390x844) and desktop (1365x900) viewports.
- Uses deterministic mock responses for AlQuran Cloud and Quran.com. No live API uptime or audio playback is tested.
- Seeds a legacy chapter bookmark only when localStorage is empty, so page reloads preserve the data under test.
- Provides a deterministic Tailwind bootstrap stub with only the minimal .hidden CSS needed for tab visibility; external CDN requests are not needed.
- Loads a Surah, selects/highlights an Ayah, and checks the amber highlight class and aria-pressed state.
- Verifies the main bookmark button changes to verse mode when an Ayah is selected.
- Saves a verse bookmark, changes Surah, confirms chapter mode, and saves a chapter bookmark.
- Uses the bookmark dropdown to reopen the saved verse and verifies the correct Surah and highlight are restored.
- Reloads the browser page and verifies legacy and new bookmark records persist in localStorage.
- Verifies individual removal and clear-all.
- Fails on uncaught browser page errors.

## CI changes and results
A separate quran-browser-regression GitHub Actions job installs Playwright 1.56.1 and Chromium on ubuntu-24.04. The runner is pinned because ubuntu-latest mapped to Ubuntu 26.04, unsupported by Playwright 1.56.1.

Run 47389877889 completed successfully:
- service-worker-tests: success
- quran-browser-regression: success
- Browser logs explicitly confirm mobile and desktop PASS.
- The complete RP-103 source ZIP packaging/upload step succeeded.

## Compatibility
- No application source, Quran text, translations, audio URLs, word timing, bookmark schema, floating player, service worker or runtime app version changed.
- RP-102 remains the current application version.
- API responses are fixtures; tests do not prove live API connectivity, actual audio playback, physical device behavior or production deployment.

## Next coverage
Extend Playwright tests to cover Quran audio and floating-player interactions with deterministic media stubs, while preserving real playback implementation. Continue CacheStorage/offline/PWA regression coverage.
