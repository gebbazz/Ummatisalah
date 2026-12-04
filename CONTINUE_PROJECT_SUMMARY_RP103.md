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

## RP-103 browser regression — PASS
File: tests/browser/quran-bookmarks.playwright.cjs
- Chromium at mobile (390x844) and desktop (1365x900) viewports.
- Local static HTTP server and deterministic mocked Quran API responses.
- Covers existing legacy chapter bookmarks, verse highlighting, context-aware verse/chapter save, navigation/highlight restoration, localStorage persistence after reload, remove-one and clear-all.
- Fails on uncaught browser page errors.
- Browser test fixture seeds localStorage only when empty, and provides a deterministic minimal Tailwind bootstrap stub.
- GitHub Actions run 47389877889 completed successfully: service-worker-tests and quran-browser-regression both passed. The logs explicitly report PASS for mobile and desktop scenarios.
- Browser coverage uses API fixtures; it does not prove live Quran API connectivity or actual audio playback.

## Locked user-confirmed Quran audio
Preserve exact source mappings:
- Saad al-Ghamdi: EveryAyah Ghamadi_40kbps
- Yasir al-Dawsari: EveryAyah Yasser_Ad-Dussary_128kbps

## Floating player
RP-100 centralized Quran audio creation and bound the floating controller directly to active audio events independent of hostname. RP-101 added behavior-level tests. Preserve this integration.

## Validation boundary
- RP-102 Node regression: 21/21 passed; RP-102 source ZIP artifact was uploaded.
- RP-103 Node regression and ZIP packaging: passed.
- RP-103 Chromium browser regression: passed on both mobile and desktop viewports with mocked Quran API responses.
- Physical mobile devices, live Quran APIs/audio and production deployment have not been verified.

## Next tasks
1. Extend browser coverage to Quran audio/floating player interactions with deterministic media stubs, without altering real playback code.
2. Test old chapter bookmark import from actual user storage backups where safely available; never overwrite user data.
3. Test browser CacheStorage preservation, offline navigation and PWA updates.
4. Perform actual manual browser/mobile testing when a suitable browser session/device is available.
5. Continue prayer-view, mosque discovery and timezone validation.
6. Keep PRs draft/unmerged and production untouched until explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after every development prompt/milestone.
- Update the master continuation prompt, chronological prompts history and portable summary.
- Preserve the existing monolithic static application architecture and all working features.
- Never claim browser/device/deployment verification unless actually performed.
