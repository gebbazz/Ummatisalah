# RP-103 — Quran bookmark Chromium regression

## Purpose
Add real-browser regression coverage for the RP-102 Quran verse highlight and dual bookmark feature without changing application runtime code or app version.

## Test added
File: tests/browser/quran-bookmarks.playwright.cjs

- Starts the existing static application from a local HTTP server.
- Launches Chromium at mobile (390x844) and desktop (1365x900) viewport sizes.
- Uses deterministic mock responses for AlQuran Cloud and Quran.com APIs. No live API uptime or audio playback is tested.
- Seeds a pre-existing chapter bookmark in salam_danmark_state_v1 and verifies the legacy record is not migrated or lost.
- Loads a Surah, selects/highlights an Ayah and checks visual class plus aria-pressed.
- Verifies the bookmark button switches to verse mode when a verse is selected.
- Saves the verse, switches Surahs, confirms chapter mode, and saves the chapter.
- Uses the bookmark dropdown to reopen the saved verse and checks the correct Surah and highlight are restored.
- Reloads the browser page and verifies legacy and new bookmarks persist in localStorage.
- Verifies individual removal and clear-all.
- Fails if uncaught browser page errors occur.

## CI changes
A separate quran-browser-regression GitHub Actions job:
1. Checks out the branch.
2. Installs Node.js 22.
3. Installs Playwright 1.56.1 without adding a runtime dependency.
4. Installs Chromium.
5. Runs the browser regression script.

The existing Node regression job and complete source ZIP artifact packaging remain enabled. The artifact naming is incremented to RP-103.

## Compatibility
- No application source, Quran text, translations, audio URLs, word timing, bookmarks schema, floating player, service worker or runtime app version changed.
- RP-102 remains the current application version.
- This browser test uses API fixtures, so it verifies frontend behavior and browser localStorage, not live API connectivity, real audio playback, or production deployment.

## Validation boundary
RP-103 CI status is pending until GitHub Actions reports the new browser job result. Do not claim it passed before verifying the run.
