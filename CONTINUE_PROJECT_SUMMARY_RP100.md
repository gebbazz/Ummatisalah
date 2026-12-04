# UmmahSalah — portable project continuation summary (RP-100)

Checkpoint: 2026-12-04
Latest branch: rp-100-quran-floating-player-regression-fix
App version: 2026.12.04-RP100
Repository: https://github.com/gebbazz/Ummatisalah
Production deployment: not performed or verified.

## Start here
Continue from RP-100. The project is a monolithic static app; preserve existing UI and architecture. Inspect GitHub branch/PR status before editing. Do not merge or deploy without explicit approval.

## User-confirmed Quran audio
The user personally tested and confirmed Saad al-Ghamdi and Yasir al-Dawsari audio works. Treat these mappings as locked: Saad uses EveryAyah Ghamadi_40kbps; Yasir uses EveryAyah Yasser_Ad-Dussary_128kbps. Do not change them casually.

## RP-100 — floating Quran player regression fix
Root cause: the old floating controller hooked HTMLMediaElement.prototype.play only when the audio URL hostname matched islamic.network, alquran or quran. RP-98 introduced EveryAyah URLs, so the controller did not observe these otherwise working audio elements. The floating UI markup remained present; event detection was the broken part.

Fix: centralized createQuranAudio(url) used by both full-Surah and single-Ayah paths; dispatches quran:audio-created after assigning the active audio. Floating controller directly binds play/pause/ended/error listeners to the active audio, without provider filtering. stopFullSurah emits quran:stop. Existing reciter source mappings are unchanged. App/PWA/service-worker version bumped to RP-100.

Local validation: 12 Node.js tests passed; four inline JS blocks and standalone sw.js pass node --check. CI workflow updated to run all tests/*.test.js and package RP-100. Real browser visual verification of floating player remains pending; user-confirmed audio playback is separate evidence.

## Next tasks
1. Verify GitHub Actions and PR status for RP-100.
2. Browser-test floating player for both reciters and other reciters: single/full Surah, pause/resume, next/previous, stop, auto-advance, switching and scrolling.
3. Test PWA CacheStorage preservation and offline navigation.
4. Continue prayer-view, mosque discovery and timezone validation.
5. Produce incremented RP ZIP and update all handover files after every development prompt/milestone.

Do not merge or deploy without explicit user approval.
