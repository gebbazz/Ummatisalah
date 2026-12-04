# UmmahSalah — portable project continuation summary (RP-103)

Checkpoint: 2026-12-04
Latest development branch: rp-103-quran-browser-regression
Base: rp-102-quran-verse-bookmarks-ci
RP-102 application version: 2026.12.04-RP102 (no application feature code changed in RP-103)
Repository: https://github.com/gebbazz/Ummatisalah
Production deployment: not performed.

## Start here
RP-103 adds automated Chromium browser regression coverage for the RP-102 Quran verse highlighting and chapter/verse bookmark behavior. It is a test/infrastructure milestone; the application runtime remains RP-102.

## RP-102 Quran bookmark behavior under test
- Each Ayah has a dedicated Highlight button. It highlights the complete verse row; selecting it again clears the highlight.
- Clicking a Quran word still performs the existing word/audio seek action; verse highlighting is separate.
- The main bookmark button is context-aware: a selected verse in the current Surah bookmarks that Ayah; otherwise it bookmarks the current Surah.
- Existing chapter records { num, label } are preserved without migration. New verse records use { type: 'verse', num, ayah, label }.
- Highlight/bookmark labels are translated into all seven supported languages: English, Danish, Arabic, Turkish, Urdu, Swahili and Somali.
- Mixed chapter/verse bookmarks share the bookmark list and jump dropdown. Opening a verse bookmark loads its Surah, restores its highlight and scrolls it into view.
- Remove-one and clear-all work for both types.

## RP-103 browser regression
Added tests/browser/quran-bookmarks.playwright.cjs and a separate GitHub Actions job.
- Runs Chromium at mobile (390x844) and desktop (1365x900) viewports.
- Uses a local static HTTP server.
- Mocks Quran API responses; it does not rely on external Quran API uptime or fetch live audio.
- Seeds an existing legacy chapter bookmark, verifies it remains unchanged, then creates a verse bookmark and a chapter bookmark.
- Verifies context-aware button text, highlight class/aria-pressed, Surah/verse navigation, highlight restoration, browser reload persistence, individual removal and clear-all.
- Fails on uncaught page errors.
- Workflow installs Playwright and Chromium, runs the browser regression, and separately runs existing Node tests and packages a complete RP-103 ZIP artifact.

## Validation status
- RP-102 GitHub Actions run 47386808004 completed successfully; 21 Node tests passed and the RP-102 ZIP artifact uploaded.
- RP-103 browser workflow is newly added and must be checked after its pull request triggers CI. Do not claim the browser test passed until the run and job are confirmed.
- Real device testing and live audio/API behavior are still outstanding.
- Production deployment has not been performed.

## Locked user-confirmed Quran audio
Preserve exact source mappings:
- Saad al-Ghamdi: EveryAyah Ghamadi_40kbps
- Yasir al-Dawsari: EveryAyah Yasser_Ad-Dussary_128kbps

## Floating player
RP-100 centralized Quran audio creation and bound the floating controller directly to active audio events independent of hostname. RP-101 added behavior-level tests. Preserve this integration.

## Next tasks
1. Verify RP-103 GitHub Actions, particularly quran-browser-regression, and retrieve the RP-103 ZIP artifact.
2. Fix any browser-test or app issues exposed by Chromium; preserve existing behavior.
3. Perform actual manual browser/mobile testing when a suitable browser session/device is available.
4. Test Quran playback/floating player with both confirmed reciters, other reciters, verse navigation and auto-advance.
5. Test browser CacheStorage preservation, offline navigation and PWA updates.
6. Continue prayer-view, mosque discovery and timezone validation.
7. Keep PRs draft/unmerged and production untouched until explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after every development prompt/milestone.
- Update the master continuation prompt, chronological prompts history and portable summary.
- Preserve the existing monolithic static application architecture and all working features.
- Never claim browser/device/deployment verification unless actually performed.
