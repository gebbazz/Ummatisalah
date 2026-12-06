# RP-123 — Real UmmahSalah app audio integration

## Goal
RP-122 proved that the selected EveryAyah files load and advance in a standalone Chromium HTMLAudioElement. RP-123 exercises the actual UmmahSalah Quran UI and its audio controller using real provider media.

## Test behavior
- Serves the real application locally.
- Uses deterministic Quran text/API payloads only.
- Does not stub HTMLMediaElement, Audio, or EveryAyah media requests.
- Selects Saad al-Ghamdi and Yasir al-Dawsari through the app's reciter selector.
- Clicks the app's Ayah Play control.
- Verifies the app-created audio element selects the expected EveryAyah URL, reaches readyState >= 2 and advances playback.
- Verifies floating player visibility, pause/resume and stop behavior.

## Limits
A successful CI run verifies the app's real player integration for the selected Ayah in CI Chromium. It does not replace physical iOS/Android testing, full-Surah continuity testing or future provider availability.

## Validation status
Pending live integration workflow and standard Node/Chromium PR CI.
