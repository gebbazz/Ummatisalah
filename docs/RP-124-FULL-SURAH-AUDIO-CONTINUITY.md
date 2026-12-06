# RP-124 — Full-Surah audio continuity through UmmahSalah

## Goal
RP-123 verified one Ayah per reciter through the actual UmmahSalah interface. RP-124 checks sequential full-Surah playback for Al-Fatihah (seven Ayahs).

## Test behavior
- Uses the actual UmmahSalah Quran interface and Play Full Surah control.
- Selects Saad al-Ghamdi and Yasir al-Dawsari.
- Quran text/API data is a deterministic seven-Ayah fixture; EveryAyah audio is real network media.
- Tracks each active audio element created by the app.
- Requires the seven expected Ayah URLs to be created in order.
- Requires seven ended events and zero media errors for each reciter.

## Limits
A successful test verifies sequential Al-Fatihah playback for the two reciters in CI Chromium. It does not prove all 114 Surahs, all Ayah URLs, physical iOS/Android playback or future provider uptime.

## Validation status
Pending live full-Surah workflow and standard Node/Chromium PR CI.
