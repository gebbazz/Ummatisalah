# RP-119 — Live Quran reciter audio source smoke test

## Why this is separate from the regular browser suite

The regular Playwright suite uses deterministic audio/API fixtures so UI regressions remain repeatable. It validates that the Quran player selects the configured reciter URLs and controls playback, but it does not prove that EveryAyah currently serves valid audio bytes. A third-party provider outage should not make every ordinary pull request fail, so live checking is an opt-in workflow.

## What the smoke test checks

- Saad al-Ghamdi: https://everyayah.com/data/Ghamadi_40kbps/001001.mp3
- Yasir al-Dawsari: https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/001001.mp3
- HTTP 200 or 206 response.
- A non-HTML/non-JSON response with a readable body.
- At least 128 bytes from the response prefix.
- An ID3 tag or MPEG audio frame sync in the first 4 KB.
- A 15-second request timeout; only a short prefix is read and the stream is cancelled.

## How to run

Open GitHub Actions, select **Live Quran Reciter Audio Smoke Test**, then select **Run workflow**. The workflow is manual-only and does not run as part of ordinary pull-request CI.

## Limits

A successful smoke test proves that the endpoints returned a recognizable MP3 prefix at test time. It does not prove full-Surah continuity, browser CORS behavior, audio decoding across devices, audible playback, licensing status, or physical-device performance. Follow a successful smoke test with real browser playback checks for both reciters and multiple Surahs.

## Current status

- Standard Node.js and Chromium CI passed in GitHub Actions run #171 / 47687391224.
- The manual live workflow has not yet been dispatched; current endpoint availability is unverified.


## Standard CI validation

GitHub Actions run #171 / 47687391224 and follow-up run #174 / 47687565372 both passed the Node.js regression and Chromium mobile/desktop jobs. Complete source artifacts were downloaded and ZIP integrity checked. The manual live EveryAyah workflow remains undispatched.
