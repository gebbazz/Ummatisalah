# RP-125 — Expanded full-Surah audio verification

## Objective
Extend RP-124's real app-integrated Al-Fatihah playback verification to Al-Bayyinah (98, eight Ayahs) for Saad al-Ghamdi and Yasir al-Dawsari.

## Test design
- Uses the actual numeric Surah loader and Play Full Surah control.
- Test API fixture supplies eight synthetic display rows to exercise the UI. These strings are test placeholders, not Quran text.
- EveryAyah audio requests are real network requests and are never fulfilled by a fixture.
- Checks exact sequential URLs 098001.mp3 through 098008.mp3 for each reciter.
- Requires eight ended events and zero media errors per reciter.
- Retains the seven-Ayah Al-Fatihah test.
- Waits for the exact expected first playlist URL before playback and exits promptly if a media error is emitted.

## Defect found and corrected
The first expanded live run passed the existing Al-Fatihah tests for both reciters, then timed out after changing reciters on the numeric Surah 98 selection. The app's reciter-change handler read the Surah dropdown, which could be stale when the user had loaded a chapter via the numeric field. This reset the active chapter.

The app now uses a shared bounded current-Surah resolver (numeric field first, dropdown fallback) for reciter, translation-edition and Tajweed changes. A Node regression test covers the resolver and handler wiring.

## Release metadata
- App version: 2026.12.06-RP125
- PWA manifest version: 2026.12.06-RP125
- Service-worker cache: ummahsalah-v125-20261206
- Standalone sw.js and downloadable embedded worker are synchronized.

## Validation — PASS
Live run [47696399684](https://github.com/gebbazz/Ummatisalah/actions/runs/47696399684):
- Saad al-Ghamdi: Al-Fatihah 7/7 and Al-Bayyinah 8/8 Ayahs played in order, zero media errors.
- Yasir al-Dawsari: Al-Fatihah 7/7 and Al-Bayyinah 8/8 Ayahs played in order, zero media errors.
- 80 EveryAyah media responses observed.

Independent live runs [47695808318](https://github.com/gebbazz/Ummatisalah/actions/runs/47695808318) and [47695724387](https://github.com/gebbazz/Ummatisalah/actions/runs/47695724387) passed the same sequence.

Standard Node regression and Chromium mobile/desktop CI passed on [run 47697121983](https://github.com/gebbazz/Ummatisalah/actions/runs/47697121983). Complete RP-125 artifact 16007212432 downloaded; outer and inner ZIP integrity verified (147 source entries).

The later workflow run on the docs/workflow-only head is a repeat of the same application code and is being monitored.

## Limits
CI Chromium results do not replace physical Android/iOS tests or prove all 114 Surahs.
