# UmmahSalah — continuation summary RP-119

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-119-live-reciter-audio-smoke-check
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
- Added a manual GitHub Actions workflow so live provider checks are opt-in and do not make standard PR CI flaky.
- Updated standard CI source artifact naming to RP-119.
- No Quran app runtime code, reciter mapping, audio player, prayer logic, notification behavior, app version or service-worker cache changed.

## Validation
- Unit tests and standard mobile/desktop browser CI are pending on the RP-119 PR.
- The live audio workflow is manual-only; it has not yet been run. Do not claim that current EveryAyah network delivery or playback is verified until that workflow passes.
- The smoke check verifies a recognizable MP3 response prefix, not audible playback, CORS behavior in a browser, full-Surah continuity or physical-device output.
- No merge, production deployment or physical-device testing.

## Next
1. Run standard Node and Chromium CI for RP-119.
2. Manually dispatch the Live Quran Reciter Audio Smoke Test workflow and inspect both source results.
3. If both endpoints return valid MP3 data, continue to a real-browser audible playback check on a physical device.
4. Keep PR draft/unmerged; never deploy without explicit approval.
