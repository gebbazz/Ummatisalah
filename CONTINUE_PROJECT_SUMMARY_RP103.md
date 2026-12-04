# UmmahSalah — portable project continuation summary (RP-103)

Checkpoint: 2026-12-04
Latest development branch: rp-103-quran-browser-regression
Base: rp-102-quran-verse-bookmarks-ci
RP-102 application version: 2026.12.04-RP102 (RP-103 is test infrastructure only)
Repository: https://github.com/gebbazz/Ummatisalah
Production deployment: not performed.

## Start here
RP-103 adds automated Chromium browser regression coverage for RP-102 Quran verse highlighting and chapter/verse bookmarks. The app source/runtime remains RP-102.

## RP-102 Quran bookmark behavior under test
- Each Ayah has a dedicated Highlight button. It highlights the complete verse row; selecting it again clears the highlight.
- Clicking a Quran word still performs the existing word/audio seek action; verse highlighting is separate.
- The main bookmark button is context-aware: a selected verse in the current Surah bookmarks that Ayah; otherwise it bookmarks the current Surah.
- Existing chapter records { num, label } are preserved without migration. New verse records use { type: 'verse', num, ayah, label }.
- Highlight/bookmark labels are translated into all seven supported languages: English, Danish, Arabic, Turkish, Urdu, Swahili and Somali.
- Mixed chapter/verse bookmarks share the bookmark list and jump dropdown. Opening a verse bookmark loads its Surah, restores its highlight and scrolls it into view.
- Remove-one and clear-all work for both types.

## RP-103 browser regression
File: tests/browser/quran-bookmarks.playwright.cjs
- Chromium at mobile (390x844) and desktop (1365x900) viewports.
- Local static HTTP server and deterministic mocked Quran API responses.
- Covers existing legacy chapter bookmarks, verse highlighting, context-aware verse/chapter save, navigation/highlight restoration, localStorage persistence after reload, remove-one and clear-all.
- Fails on uncaught page errors.
- Uses a clean-profile-only seed guard so reloading does not overwrite saved bookmark data.
- Separate GitHub Actions job installs Playwright 1.56.1 and Chromium. It is pinned to Ubuntu 24.04 because ubuntu-latest mapped to Ubuntu 26.04, unsupported by Playwright 1.56.1.

## RP-103 CI status
- Initial run 47389008140: Node tests and source ZIP packaging succeeded; browser job failed during Chromium dependency installation because ubuntu-latest was Ubuntu 26.04.
- Corrected run 47389362105: Chromium installation succeeded; browser test exposed a test-fixture issue where the seed script overwrote localStorage on reload. The seed is now guarded to run only for a clean browser profile.
- A new run after the fixture fix must complete before the browser suite can be marked passing.
- The successful RP-103 Node job uploaded a complete source artifact; latest commit has a new fixture correction, so retrieve the latest artifact after the next run.

## Locked user-confirmed Quran audio
Preserve exact source mappings:
- Saad al-Ghamdi: EveryAyah Ghamadi_40kbps
- Yasir al-Dawsari: EveryAyah Yasser_Ad-Dussary_128kbps

## Floating player
RP-100 centralized Quran audio creation and bound the floating controller directly to active audio events independent of hostname. RP-101 added behavior-level tests. Preserve this integration.

## Next tasks
1. Verify the next RP-103 Actions run, especially quran-browser-regression, after the clean-profile seed fix.
2. Retrieve the newest RP-103 source ZIP artifact.
3. Fix any remaining browser test or app issue exposed by Chromium.
4. Perform actual manual browser/mobile testing when a suitable browser session/device is available.
5. Test Quran playback/floating player with both confirmed reciters, other reciters, verse navigation and auto-advance.
6. Test browser CacheStorage preservation, offline navigation and PWA updates.
7. Keep PRs draft/unmerged and production untouched until explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after every development prompt/milestone.
- Update the master continuation prompt, chronological prompts history and portable summary.
- Preserve the existing monolithic static application architecture and all working features.
- Never claim browser/device/deployment verification unless actually performed.
