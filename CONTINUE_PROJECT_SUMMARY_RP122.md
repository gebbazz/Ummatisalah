# UmmahSalah — continuation summary RP-122

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-122-real-browser-audio-playback
Base: rp-121-multi-surah-audio-smoke
App runtime version and service-worker cache: unchanged.
PR: pending CI validation.

## Purpose
Move beyond MP3 prefix checks and attempt actual media playback in Chromium using the real EveryAyah URLs for both configured reciters.

## Changes
- Added a Playwright script that creates a real HTMLAudioElement for each of the eight RP-121 sample URLs.
- Waits for media canplay, calls audio.play(), and verifies playback time advances at least 0.15 seconds before pausing.
- Uses real network media requests; no mocked audio responses or route interception.
- Adds bounded readiness and playback timeouts.
- Adds Node regression tests for the eight-source matrix and real-browser harness wiring.
- Updates CI artifact naming to RP-122.
- Adds a separate manually runnable and branch-scoped live browser playback workflow.
- No application runtime, reciter mapping, Quran player, bookmarks, prayer calculations, notification logic, offline behavior, app version or service-worker cache changes.

## Validation
- Local/remote Node regression: pending.
- Real Chromium live playback: pending.
- Standard mobile/desktop Quran browser regression: pending.
- RP-121 live MP3 prefix check passed 8/8; RP-121 standard Node and Chromium CI passed.

## Limits
A successful Chromium playback check proves that the selected sample Ayah files can load and advance in the CI Chromium environment at test time. It does not prove complete Surah continuity, all Ayah URLs, physical iOS/Android audio behavior, or future provider uptime.

## Release boundary
No PR merge, production deployment or physical-device testing. Preserve all existing app functionality.
