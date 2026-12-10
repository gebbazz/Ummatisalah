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
- First expanded live run confirmed Al-Fatihah passed but exposed a genuine app issue: changing reciters after numeric chapter selection reset to the dropdown's stale value.
- Fixed reciter, translation-edition and Tajweed change handlers to preserve the current numeric Surah using a shared bounded chapter resolver.
- Added Node regression coverage for numeric chapter retention and exact reciter/Surah playlist readiness before playback.
- Added prompt/error-aware waiting so an audio error fails the integration test promptly rather than waiting for all Ayahs.
- Bumped app release metadata to 2026.12.06-RP125, PWA manifest version, and service-worker cache to ummahsalah-v125-20261206; standalone and embedded workers are synchronized.
- Updated PWA updater assertions and RP-125 artifact naming.
- Live integration workflow now runs only when app/runtime/test inputs change, not for docs-only updates.

## Validation — PASS
- Real app live audio run [47696399684](https://github.com/gebbazz/Ummatisalah/actions/runs/47696399684):
  - Saad al-Ghamdi: Al-Fatihah 7/7 and Al-Bayyinah 8/8 Ayahs completed in order, zero media errors.
  - Yasir al-Dawsari: Al-Fatihah 7/7 and Al-Bayyinah 8/8 Ayahs completed in order, zero media errors.
  - 80 EveryAyah media responses observed.
- Independent live runs [47695808318](https://github.com/gebbazz/Ummatisalah/actions/runs/47695808318) and [47695724387](https://github.com/gebbazz/Ummatisalah/actions/runs/47695724387) also passed the same sequence.
- Standard Node regression and Chromium mobile/desktop browser suites passed on final source snapshot run [47697121983](https://github.com/gebbazz/Ummatisalah/actions/runs/47697121983).
- Complete RP-125 source artifact 16007212432 downloaded; outer and inner ZIP integrity verified. 147 source entries; SHA-256: 59d09a97d09e3bc979570c24d652a5cd21c5a935c49b0ad245dd41058122da72.
- The later run on the docs/workflow-only head is a repeat of the same application code; it is separately monitored.

## Limits
Verified Surahs are Al-Fatihah and Al-Bayyinah only, in CI Chromium. This does not prove all 114 Surahs, physical Android/iOS device playback or future provider uptime.

## Release boundary
PR #35 remains draft/open/unmerged. No production deployment. Keep all earlier PRs unmerged.
