# UmmahSalah — continuation summary RP-125

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-125-al-bayyinah-full-surah-audio
Pull request: https://github.com/gebbazz/Ummatisalah/pull/35 (draft, open, unmerged)
Base: rp-124-full-surah-audio-continuity

## Purpose
Broaden live, app-integrated full-Surah playback verification beyond Al-Fatihah. RP-125 adds Al-Bayyinah (Surah 98, eight Ayahs) for both protected reciters.

## Changes
- Generalized the Playwright full-Surah verifier to accept Surah number, expected Ayah count and display label.
- Added a test-only eight-Ayah synthetic API fixture for Surah 98. It drives UI structure only; it is not Quran text and does not mock audio.
- The test uses the application's numeric Surah loader (98) and actual Play Full Surah control.
- EveryAyah media remains live network audio. Expected audio paths are checked in order for Surah 001 and Surah 098.
- First live run confirmed Al-Fatihah still passed but exposed a genuine app issue: changing reciters after loading a chapter through the numeric field reset the chapter to the dropdown's stale value.
- Fixed reciter, translation-edition and Tajweed change handlers to preserve the current numeric Surah using a shared bounded chapter resolver.
- Added Node regression coverage for numeric chapter retention and two-Surah audio integration.
- Bumped app release metadata to 2026.12.06-RP125, PWA manifest version, standalone service-worker cache to ummahsalah-v125-20261206, and embedded downloadable worker in lockstep.
- Updated PWA update-announcement tests and RP-125 artifact naming.
- Existing Quran/audio/prayer/bookmark/offline functionality otherwise unchanged.

## Validation
- Node regression suite: passed on final code snapshot run 47695451187.
- Chromium mobile/desktop browser regression: running/pending at handover.
- Real-app live audio integration for both Surahs and both reciters: running/pending at handover.
- Earlier RP-125 live attempt correctly caught the chapter-reset defect; do not treat Al-Bayyinah as passed until the final run logs show all eight Ayahs for both reciters.

## Limits
A successful RP-125 run verifies Al-Fatihah and Al-Bayyinah sequential playback in CI Chromium for both reciters. It does not prove all 114 Surahs, physical Android/iOS device playback or future provider uptime.

## Release boundary
PR #35 remains draft/open/unmerged. No production deployment. Keep all earlier PRs unmerged.
