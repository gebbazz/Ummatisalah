# UmmahSalah — portable project continuation summary (RP-101)

Checkpoint: 2026-12-04
Latest branch: rp-101-floating-player-behavior-tests
Runtime app version: 2026.12.04-RP100 (RP-101 adds regression tests only)
Repository: https://github.com/gebbazz/Ummatisalah
Production deployment: not performed or verified.

## Start here
RP-101 is based on RP-100. It adds a behavior-level test harness for the floating Quran player. Runtime code remains exactly RP-100; no audio mappings or player logic changed in RP-101.

## Locked user-confirmed Quran audio
The user tested and confirmed Saad al-Ghamdi and Yasir al-Dawsari audio works. Preserve exact mappings:
- Saad: EveryAyah Ghamadi_40kbps
- Yasir: EveryAyah Yasser_Ad-Dussary_128kbps

## RP-100 runtime fix
The old floating controller patched HTMLMediaElement.prototype.play and only recognized selected hostnames. It therefore ignored the RP-98 EveryAyah source. RP-100 centralizes audio creation for full-Surah and single-Ayah playback, dispatches quran:audio-created, binds directly to the active audio's play/pause/ended/error events, and emits quran:stop from stopFullSurah. The player no longer depends on provider hostname.

## RP-101 test-only milestone
Adds a VM-based behavior test that extracts and executes the actual floating-controller IIFE with minimal DOM/audio fakes. It verifies that an EveryAyah audio element receives event listeners, playback makes the floating controller visible, pause updates the play icon, and quran:stop hides the controller. This is a unit harness, not a real browser visual test.

Validation: 13 Node.js tests pass locally; four inline scripts and standalone service worker pass node --check. GitHub Actions run must be checked for RP-101. Chromium headless remains unable to produce DOM output in this environment (timed out after 22 seconds), so actual browser rendering/mobile interaction remains unverified.

## Next tasks
1. Verify RP-101 GitHub Actions and downloadable source artifact.
2. Real browser test floating player for both reciters and other sources: single/full Surah, pause/resume, next/previous, stop, auto-advance, switching reciters and scrolling.
3. Test actual browser CacheStorage preservation, offline navigation and PWA updates.
4. Continue prayer-view, mosque discovery and timezone validation.
5. After every user prompt/milestone, create incremented RP ZIP and update master continuation prompt, chronological prompts history and portable summary. Do not merge or deploy without explicit approval.
