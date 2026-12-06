# RP-125 — Expanded full-Surah audio verification

## Objective
Extend RP-124's real app-integrated Al-Fatihah playback verification to a second Surah, Al-Bayyinah (98), with eight Ayahs, for Saad al-Ghamdi and Yasir al-Dawsari.

## Test design
- Uses the actual numeric Surah loader and Play Full Surah button in UmmahSalah.
- The test API fixture supplies eight synthetic display rows to exercise the UI. These strings are test placeholders, not Quran text.
- The EveryAyah audio requests are real network requests and are never fulfilled by a test fixture.
- Checks exact sequential URLs in the reciter-specific directory: 098001.mp3 through 098008.mp3.
- Requires eight audio ended events and zero media errors for each reciter.
- Retains the existing seven-Ayah Al-Fatihah test.

## Validation status
Pending live audio integration workflow and standard Node/Chromium CI. Do not describe the Al-Bayyinah playback as passed until run logs confirm all eight Ayahs for both reciters.

## Limits
CI Chromium results do not replace physical Android/iOS tests or prove all 114 Surahs.
