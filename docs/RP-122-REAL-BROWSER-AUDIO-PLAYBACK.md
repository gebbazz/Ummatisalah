# RP-122 — Real Chromium Quran audio playback

## Goal
RP-121 verified recognizable MP3 prefixes for eight sample Ayahs. RP-122 adds a separate browser test to verify that real media can load and playback can advance in Chromium.

## Test behavior
- Uses the eight live EveryAyah URLs from RP-121: four representative Ayahs for Saad al-Ghamdi and four for Yasir al-Dawsari.
- Creates a real `HTMLAudioElement` for each URL.
- Waits for `canplay`, calls `play()`, and checks that `currentTime` advances at least 0.15 seconds.
- Pauses and clears each media element after the check.
- Does not intercept or mock audio network requests.
- Uses a 20-second media-ready timeout and 10-second playback-progress timeout.
- Ignores `net::ERR_ABORTED` only when Chromium reports the expected transfer cancellation after a successful playback is paused/cleared. Other request failures remain fatal.

## Results
- Initial live run [47689640721](https://github.com/gebbazz/Ummatisalah/actions/runs/47689640721) played all eight samples, but was marked failed because intentional pause/cleanup produced expected `net::ERR_ABORTED` request events.
- After narrowing the failure filter, live run [47689762578](https://github.com/gebbazz/Ummatisalah/actions/runs/47689762578) passed all eight samples. Each reached readyState 4 and playback advanced approximately 0.17–0.22 seconds.
- Standard Node and Chromium mobile/desktop CI run [47689767541](https://github.com/gebbazz/Ummatisalah/actions/runs/47689767541) passed both jobs.

## Limits
A successful CI Chromium test proves media load/playback progress for these selected Ayah files in that runner at test time. It does not prove complete Surah continuity, every Ayah endpoint, physical iOS/Android behavior, speaker output on the user's device or future provider uptime.

## Release boundary
PR #32 remains draft/open/unmerged. No application runtime code, release metadata, production deployment or physical-device testing changed.
