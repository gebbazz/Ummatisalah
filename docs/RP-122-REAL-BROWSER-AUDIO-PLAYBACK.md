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

## Limits
A successful CI Chromium test proves media load/playback progress for these selected Ayah files in that runner at test time. It does not prove complete Surah continuity, every Ayah endpoint, physical iOS/Android behavior, speaker output on the user's device or future provider uptime.

## Validation status
Pending live Chromium workflow and standard Node/Chromium PR CI.
