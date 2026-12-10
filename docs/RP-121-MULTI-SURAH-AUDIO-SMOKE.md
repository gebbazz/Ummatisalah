# RP-121 — Multi-Surah live audio source checks

## Coverage
The live smoke script checks four representative Ayahs for each configured reciter:

| Sample | File |
|---|---|
| Al-Fatihah 1:1 | 001001.mp3 |
| Al-Baqarah 2:255 | 002255.mp3 |
| Al-Ikhlas 112:1 | 112001.mp3 |
| An-Nas 114:6 | 114006.mp3 |

This produces eight requests: four for Saad al-Ghamdi and four for Yasir al-Dawsari.

## Live result
GitHub Actions [run 47689047713](https://github.com/gebbazz/Ummatisalah/actions/runs/47689047713) passed all eight samples. Each returned HTTP 206, `audio/mpeg`, 4096 inspected bytes and a recognizable MP3 prefix.

## Standard CI
Draft PR [#31](https://github.com/gebbazz/Ummatisalah/pull/31) passed Node regression and Chromium mobile/desktop browser tests in [run 47689091940](https://github.com/gebbazz/Ummatisalah/actions/runs/47689091940).

## Safeguards and limits
Each request uses an HTTP Range header for bytes 0–4095, a 15-second timeout and bounded stream reading/cancellation. The script checks HTTP status, rejects obvious HTML/JSON error responses, requires at least 128 bytes and recognizes an ID3 tag or MPEG frame sync.

This validates recognizable MP3 response prefixes for selected Ayahs at test time. It does not prove complete Surah continuity, every Ayah endpoint, browser CORS, browser decoding or audible playback on physical devices.

## Release boundary
PR #31 remains draft/open/unmerged. No application runtime code, release metadata, production deployment or physical-device testing changed.
