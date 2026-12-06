# RP-123 — Real UmmahSalah app audio integration

## Goal
RP-122 proved that selected EveryAyah files load and advance in a standalone Chromium HTMLAudioElement. RP-123 exercises the actual UmmahSalah Quran UI and its audio controller using real provider media.

## Test behavior
- Serves the real application locally.
- Uses deterministic Quran text/API payloads only.
- Does not stub HTMLMediaElement, Audio, or EveryAyah media requests.
- Selects Saad al-Ghamdi and Yasir al-Dawsari through the app's reciter selector.
- Clicks the app's Ayah Play control.
- Verifies the app-created audio element selects the expected EveryAyah URL, reaches readyState >= 2 and advances playback.
- Verifies floating player visibility, pause/resume and stop behavior.

## Runtime fix discovered
The live integration test exposed a real race in the floating controller: an older delayed-hide timeout could add the `hidden` class after a playback session had already started. The timeout guard now hides the player only when `hasActiveSession` is still false. A regression test reproduces the stale timeout ordering and verifies that the active player remains visible.

## Results
- Live integration [run 47690773908](https://github.com/gebbazz/Ummatisalah/actions/runs/47690773908) passed for both reciters. Saad playback advanced ~0.17s and Yasir ~0.16s; both reached readyState 4. Pause/resume/stop and floating player passed.
- Standard Node and Chromium mobile/desktop CI [run 47690779008](https://github.com/gebbazz/Ummatisalah/actions/runs/47690779008) passed both jobs.

## Limits
This verifies app-integrated playback for Al-Fatihah 1:1 with both reciters in CI Chromium. It does not replace full-Surah continuity or physical Android/iOS device testing.

## Release boundary
PR #33 remains draft/open/unmerged. No production deployment or release metadata change.
