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
- Real app live audio run [47695808318](https://github.com/gebbazz/Ummatisalah/actions/runs/47695808318):
  - Saad al-Ghamdi: Al-Fatihah 7/7 and Al-Bayyinah 8/8 Ayahs completed in order, zero media errors.
  - Yasir al-Dawsari: Al-Fatihah 7/7 and Al-Bayyinah 8/8 Ayahs completed in order, zero media errors.
  - 80 EveryAyah media responses observed.
- Independent live run [47695724387](https://github.com/gebbazz/Ummatisalah/actions/runs/47695724387) also passed the same sequence.
- Standard Node regression and Chromium mobile/desktop browser suites passed on final source snapshot run [47696405099](https://github.com/gebbazz/Ummatisalah/actions/runs/47696405099).
- Complete RP-125 source artifact 16006682893 downloaded; outer and inner ZIP integrity verified. 147 source entries; SHA-256: 3ff696c34b49a6f3f2dfb1f899ca29f803aefe706fb9f0c8b6e1b3362dc4f85e.
- A final repeat of the live workflow with the added early-error guard was still running at the time this summary was written; the already-completed live runs above independently verify the full two-Surah behavior.

## Limits
Verified Surahs are Al-Fatihah and Al-Bayyinah only, in CI Chromium. This does not prove all 114 Surahs, physical Android/iOS device playback or future provider uptime.

## Release boundary
PR #35 remains draft/open/unmerged. No production deployment. Keep all earlier PRs unmerged.
