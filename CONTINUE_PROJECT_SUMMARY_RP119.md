# UmmahSalah — continuation summary RP-119

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-119-live-reciter-audio-smoke-check
Pull request: https://github.com/gebbazz/Ummatisalah/pull/29 (draft, unmerged)
Base: rp-118-browser-notification-count-isolation
App version remains: 2026.12.05-RP117
Service-worker cache remains: ummahsalah-v117-20261205

## Purpose
The regular Chromium suite intentionally uses deterministic audio/API fixtures for reliable UI regression checks. It does not prove that the external EveryAyah host currently returns valid MP3 bytes. RP-119 adds a separate, manually triggered live-source smoke check so external provider availability can be verified without making ordinary CI dependent on a third-party host.

## Changes
- Added tests/live-audio-source-smoke.cjs to request the first 4 KB of Al-Fatihah Ayah 1 from the configured Saad al-Ghamdi and Yasir al-Dawsari EveryAyah source folders.
- Uses an HTTP Range request and a 15-second timeout; reads only a short response prefix and cancels the stream rather than downloading a full Surah.
- Verifies successful HTTP status, rejects obvious HTML/JSON error bodies, requires a minimally sized response and recognizes an ID3 tag or MPEG audio frame sync.
- Added unit tests for ID3, MPEG frame sync and rejection of HTML/arbitrary bytes.
- Added a manual GitHub Actions workflow so live provider checks are opt-in and do not make standard CI flaky.
- Updated standard CI source artifact naming to RP-119.
- No Quran app runtime code, reciter mapping, audio player, prayer logic, notification behavior, app version or service-worker cache changed.

## Validation — GitHub Actions run #171
- Run ID: 47687391224.
- Final RP-119 commit: 285441a4f98777d416eab27c7645528227f6943d.
- Node.js regression job: passed, including the new MP3 signature parser tests.
- Chromium mobile/desktop browser job: passed.
- Browser checks: Quran bookmark/player controls, notification permission flows, iOS guidance, offline recovery/reconnect and two-tab update handover.
- Complete RP-119 source artifact 16003905672 downloaded; outer and inner ZIP integrity checks passed.
- Manual live EveryAyah workflow has NOT been dispatched. Current external endpoint availability and audible playback remain unverified.
- Smoke test validates a recognizable MP3 response prefix only; it does not prove full-Surah continuity, browser CORS, decoding on devices or audible playback.
- No merge, production deployment or physical-device testing.

## Next
1. Manually dispatch the Live Quran Reciter Audio Smoke Test workflow and inspect both source results.
2. If both endpoints return valid MP3 data, continue to real-browser audible playback checks for multiple Surahs and physical devices.
3. Continue physical Android/iOS PWA, offline, prayer notification and update acceptance tests.
4. Keep PR #29 draft/unmerged; never deploy without explicit approval.


## Follow-up validation
- Documentation and handover files were updated after the first successful RP-119 run.
- GitHub Actions run #174 / 47687565372 passed both Node and Chromium jobs on commit eb3c6611bcec5790b3e416037f57b104f4ee3c78.
- The complete RP-119 source artifact 16002894455 was downloaded; outer and inner ZIP integrity checks passed.
- The manual live EveryAyah workflow remains undispatched. No live network availability or audible playback is claimed.
