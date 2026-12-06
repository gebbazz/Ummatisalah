# UmmahSalah — continuation summary RP-122

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-122-real-browser-audio-playback
Pull request: [#32 — draft, open and unmerged](https://github.com/gebbazz/Ummatisalah/pull/32)
Base: rp-121-multi-surah-audio-smoke
App runtime version and service-worker cache: unchanged.

## Purpose
Move beyond MP3 prefix checks and verify that the real EveryAyah media URLs can load and playback can advance in Chromium for both configured reciters.

## Changes
- Added a Playwright script that creates a real HTMLAudioElement for each of the eight RP-121 sample URLs.
- Waits for media canplay, calls audio.play(), and verifies playback time advances at least 0.15 seconds before pausing.
- Uses real network media requests; no mocked audio responses or route interception.
- Adds bounded readiness and playback timeouts.
- Ignores Chromium net::ERR_ABORTED when pause()/source cleanup cancels the remaining media transfer after playback has already succeeded. Other network failures still fail the test.
- Adds Node regression tests for the eight-source matrix and real-browser harness wiring.
- Adds a separate manually runnable and branch-scoped live browser playback workflow.
- Updates CI artifact naming to RP-122.
- No application runtime, reciter mapping, Quran player, bookmarks, prayer calculations, notification logic, offline behavior, app version or service-worker cache changes.

## Validation
- Live Chromium playback run [47689762578](https://github.com/gebbazz/Ummatisalah/actions/runs/47689762578): passed all eight real media samples. Every HTMLAudioElement reached readyState 4 and playback advanced approximately 0.17–0.22 seconds before pausing.
- The first attempt run 47689640721 also achieved playback on all eight samples but was marked failed because Chromium emitted expected net::ERR_ABORTED after intentional pause/cleanup. The harness was corrected to ignore only that expected cancellation; the repeated run passed.
- Standard Node and Chromium mobile/desktop CI [47689767541](https://github.com/gebbazz/Ummatisalah/actions/runs/47689767541): both jobs passed.
- CI source artifact 16004570986 downloaded; outer and inner ZIP integrity verified.

## Limits
A successful Chromium playback check proves the selected Ayah files can load and playback can advance in the CI Chromium environment at test time. It does not prove complete Surah continuity, all Ayah URLs, physical iOS/Android audio behavior, speaker output on the user's device, or future provider uptime.

## Release boundary
PR #32 remains draft/open/unmerged. No merge, production deployment or physical-device testing. Preserve all existing app functionality.
