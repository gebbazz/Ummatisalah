# UmmahSalah — continuation summary RP-121

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-121-multi-surah-audio-smoke
Pull request: [#31 — draft, open and unmerged](https://github.com/gebbazz/Ummatisalah/pull/31)
Base: rp-120-live-audio-smoke-ci
App runtime version and service-worker cache: unchanged.

## Purpose
Broaden live EveryAyah source checks beyond Al-Fatihah 1:1 to representative Ayahs across multiple Surahs for both configured reciters.

## Changes
- Expanded the source matrix to four sample Ayahs per reciter: Al-Fatihah 1:1, Al-Baqarah 2:255, Al-Ikhlas 112:1 and An-Nas 114:6.
- Total live sample requests: eight (four per reciter).
- Each request remains bounded to the first 4096 bytes with a 15-second timeout and stream cancellation.
- Retained HTTP status, content-type rejection, minimum prefix size and ID3/MPEG signature validation.
- Added unit coverage for the two-reciter/eight-sample matrix.
- Updated standard CI artifact naming to RP-121.
- No app runtime, reciter mapping, Quran player, bookmarks, prayer calculations, notification logic, offline behavior, app version or service-worker cache changes.

## Validation
- Live multi-Surah workflow [47689047713](https://github.com/gebbazz/Ummatisalah/actions/runs/47689047713): passed 8/8. Each sample returned HTTP 206, audio/mpeg, 4096 inspected bytes and a recognizable MP3 prefix.
- Standard Node/Chromium CI [47689091940](https://github.com/gebbazz/Ummatisalah/actions/runs/47689091940): both jobs passed.
- CI source artifact 16004740115 downloaded; outer and inner ZIP integrity verified.
- RP-120 standard Node and Chromium CI passed in run 47688784848.

## Limits
A successful prefix check only proves that the selected Ayah endpoints returned recognizable MP3 data at test time. It does not prove complete Surah continuity, all Ayah URLs, browser CORS, decoding or audible playback on physical devices.

## Release boundary
PR #31 remains draft/open/unmerged. No merge, production deployment or physical-device testing. Preserve all existing app functionality.
