# UmmahSalah — portable project continuation summary (RP-104)

Checkpoint: 2026-12-04
Latest development branch: rp-104-fix-floating-player-selector
Base: rp-103-quran-browser-regression
Application runtime version: 2026.12.04-RP104
Repository: https://github.com/gebbazz/Ummatisalah
Production deployment: not performed.

## RP-102 Quran bookmarks
- Each Ayah has a dedicated Highlight button. It highlights the complete verse row; selecting it again clears the highlight.
- Clicking a Quran word still performs the existing word/audio seek function; verse highlighting is separate.
- The main bookmark button is context-aware: a selected verse in the current Surah bookmarks that Ayah; otherwise it bookmarks the current Surah.
- Existing chapter records { num, label } remain readable and unchanged. Verse records use { type: 'verse', num, ayah, label }.
- Labels are translated into all seven supported languages.
- Mixed bookmarks share the bookmark list and jump dropdown. Verse bookmarks reopen the correct Surah, restore highlight and scroll to the Ayah.
- Remove-one and clear-all apply to both types.

## RP-103 Chromium coverage
File: tests/browser/quran-bookmarks.playwright.cjs
- Chromium at mobile (390x844) and desktop (1365x900) viewports.
- Local static HTTP server, deterministic Tailwind bootstrap stub and mocked Quran API responses.
- Verifies legacy bookmark compatibility, highlight, chapter/verse save, verse navigation, highlight restoration, localStorage persistence after reload, individual removal and clear-all.
- Extended test creates audio sessions for Saad al-Ghamdi and Yasir al-Dawsari, verifies floating-player activation, next Ayah, pause/resume and stop.
- Media events are deterministic stubs; actual audio bytes/playback and live API connectivity are not tested.

## RP-104 application fix — VERIFIED
- Replaced the invalid selector .quran-word.bg-amber-300/75 with the valid .quran-word[class~="bg-amber-300/75"].
- Prevents DOMException when the floating player looks for the active word highlight and no active playlist row is found.
- Added a Node regression assertion for the corrected selector.
- Bumped app, manifest, service worker and downloadable version metadata to RP-104 / ummahsalah-v104-20261204.
- Preserved app-shell-only cache cleanup; unrelated caches and Quran audio are not targeted.
- GitHub Actions run 47392616837 passed both service-worker-tests and quran-browser-regression.
- Browser logs explicitly confirm PASS on mobile and desktop, including both reciters' floating-player play, pause, next and stop flows.

## Locked user-confirmed Quran audio
Preserve exact source mappings:
- Saad al-Ghamdi: EveryAyah Ghamadi_40kbps
- Yasir al-Dawsari: EveryAyah Yasser_Ad-Dussary_128kbps

## Floating player
RP-100 centralized Quran audio creation and bound the floating controller directly to active audio events independent of hostname. RP-101 added behavior-level tests. RP-103 browser coverage verified player interactions with both confirmed EveryAyah reciters, exposing the selector issue fixed and verified in RP-104.

## Validation status
- RP-102 Node regression: 21/21 passed.
- RP-103 browser bookmark and floating-player interactions passed on mobile and desktop.
- RP-104 Node regression and Chromium browser job both passed; run 47392616837.
- Browser audio uses fake media events; live audio playback, physical mobile devices, live Quran APIs and production deployment have not been verified.

## Next tasks
1. Extend browser coverage to CacheStorage/offline/PWA behavior.
2. Perform manual browser/mobile verification when available.
3. Continue prayer-view, mosque discovery and timezone validation.
4. Keep PR draft/unmerged and production untouched until explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after every development prompt/milestone.
- Update master continuation prompt, chronological prompts history and portable summary.
- Preserve the existing monolithic static application architecture and all working features.
- Never claim browser/device/deployment verification unless actually performed.
