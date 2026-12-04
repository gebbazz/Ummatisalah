# UmmahSalah — portable project continuation summary (RP-104)

Checkpoint: 2026-12-04
Latest development branch: rp-104-fix-floating-player-selector
Base: rp-103-quran-browser-regression
Application runtime version: 2026.12.04-RP104
Repository: https://github.com/gebbazz/Ummatisalah
Production deployment: not performed.

## Start here
RP-104 fixes an invalid CSS selector in the floating Quran player that was exposed by the RP-103 Chromium test. It preserves existing player behavior and uses a valid class-token attribute selector.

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
- Extended test also creates audio sessions for Saad al-Ghamdi and Yasir al-Dawsari, verifies floating-player activation, next Ayah, pause/resume and stop.
- Run 47391893274 confirmed all bookmark and player interactions passed on both viewports, but final page-error assertion detected an invalid selector in the app. RP-104 fixes that selector; rerun the full suite before marking the expanded test completely green.
- Media events are deterministic stubs; actual audio bytes/playback and live API connectivity are not tested.

## RP-104 application fix
- Replaced the invalid selector .quran-word.bg-amber-300/75 with the valid .quran-word[class~="bg-amber-300/75"].
- This prevents DOMException when the floating player looks for the active word highlight and no active playlist row is found.
- Added a Node regression assertion for the corrected selector.
- Bumped app, manifest, service worker and downloadable version metadata to RP-104 / ummahsalah-v104-20261204.
- Preserved app-shell-only cache cleanup; unrelated caches and Quran audio are not targeted.

## Locked user-confirmed Quran audio
Preserve exact source mappings:
- Saad al-Ghamdi: EveryAyah Ghamadi_40kbps
- Yasir al-Dawsari: EveryAyah Yasser_Ad-Dussary_128kbps

## Floating player
RP-100 centralized Quran audio creation and bound the floating controller directly to active audio events independent of hostname. RP-101 added behavior-level tests. RP-103 browser coverage verified player interactions with both confirmed EveryAyah reciters, exposing the selector issue now fixed in RP-104.

## Validation status
- RP-102 Node regression: 21/21 passed.
- RP-103 browser bookmark and floating-player interactions passed on mobile and desktop; page-error assertion failed only on the invalid CSS selector now fixed in RP-104.
- RP-104 Node and Chromium CI are pending.
- Physical mobile devices, live Quran APIs/audio and production deployment have not been verified.

## Next tasks
1. Verify RP-104 Node and Chromium CI, including no uncaught page errors.
2. Retrieve the complete RP-104 source ZIP artifact.
3. Extend browser coverage to CacheStorage/offline/PWA behavior.
4. Perform manual browser/mobile verification when available.
5. Continue prayer-view, mosque discovery and timezone validation.
6. Keep PR draft/unmerged and production untouched until explicit approval.

## Standing requirements
- Work directly on GitHub with branches, commits and draft PRs.
- Generate a complete incremented source ZIP after every development prompt/milestone.
- Update master continuation prompt, chronological prompts history and portable summary.
- Preserve the existing monolithic static application architecture and all working features.
- Never claim browser/device/deployment verification unless actually performed.
