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

## Results
Live workflow [run 47691377294](https://github.com/gebbazz/Ummatisalah/actions/runs/47691377294) passed:
- Saad al-Ghamdi: all seven Ayahs played in order; seven ended events; zero media errors.
- Yasir al-Dawsari: all seven Ayahs played in order; seven ended events; zero media errors.
- 38 real EveryAyah media responses observed.

Standard Node and Chromium mobile/desktop CI [run 47691447749](https://github.com/gebbazz/Ummatisalah/actions/runs/47691447749) passed both jobs.

## Limits
A successful test verifies sequential Al-Fatihah playback for the two reciters in CI Chromium. It does not prove all 114 Surahs, all Ayah URLs, physical iOS/Android playback or future provider uptime.

## Release boundary
PR #34 remains draft/open/unmerged. No production deployment or release metadata change.
