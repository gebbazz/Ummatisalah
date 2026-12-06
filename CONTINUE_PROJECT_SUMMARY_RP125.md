# UmmahSalah — continuation summary RP-125

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-125-al-bayyinah-full-surah-audio
Base: rp-124-full-surah-audio-continuity
PR: pending CI validation
App runtime/release metadata and service-worker cache: unchanged.

## Purpose
Broaden live, app-integrated full-Surah playback verification beyond Al-Fatihah. RP-125 adds Al-Bayyinah (Surah 98, eight Ayahs) for both protected reciters.

## Changes
- Generalized the Playwright full-Surah verifier to accept Surah number, expected Ayah count and display label.
- Added a test-only eight-Ayah synthetic API fixture for Surah 98. This fixture drives the UI only; it is not presented as Quran text and does not mock audio.
- The test uses the application's numeric Surah loader (98) and the actual Play Full Surah control.
- EveryAyah media remains live network audio. Expected audio paths are checked in order for Surah 001 and Surah 098.
- Requires all eight Surah 98 audio URLs, eight ended events and zero media errors for each reciter.
- Extended Node assertions, live workflow branch trigger and standard CI source artifact naming to RP-125.
- No application runtime, audio mapping, player, bookmark, prayer, notification, offline or PWA update behavior changed.

## Validation
- Live playback workflow: pending.
- Standard Node/Chromium mobile/desktop CI: pending.
- No claims of live Al-Bayyinah playback until the workflow logs confirm it.

## Limits
A successful RP-125 run will verify Al-Fatihah and Al-Bayyinah sequential playback in CI Chromium for both reciters. It will not prove all 114 Surahs, physical Android/iOS device playback or future provider uptime.

## Release boundary
Keep all PRs draft/unmerged. No production deployment without explicit approval.
