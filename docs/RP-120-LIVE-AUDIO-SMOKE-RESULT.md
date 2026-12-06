# RP-120 — Live EveryAyah source smoke execution

## Live result
GitHub Actions run [47688398637](https://github.com/gebbazz/Ummatisalah/actions/runs/47688398637) passed. The check was repeated after the RP-120 artifact-label correction in [run 47688584367](https://github.com/gebbazz/Ummatisalah/actions/runs/47688584367); it passed again.

- **Saad al-Ghamdi:** HTTP 206, `audio/mpeg`, 4096 bytes inspected, recognizable MP3 prefix.
- **Yasir al-Dawsari:** HTTP 206, `audio/mpeg`, 4096 bytes inspected, recognizable MP3 prefix.

## Standard CI
Draft PR [#30](https://github.com/gebbazz/Ummatisalah/pull/30) passed standard CI in [run 47688591567](https://github.com/gebbazz/Ummatisalah/actions/runs/47688591567): Node regression and Chromium mobile/desktop jobs both succeeded. CI uploaded source artifact 16004226599.

## Scope and limits
The live smoke script requests only the first 4096 bytes for Al-Fatihah 1:1 and recognizes an ID3 tag or MPEG frame sync. It confirms both configured source URLs returned recognizable MP3 data at the time of each run.

It does **not** prove complete Surah continuity, other Ayah URLs, browser CORS, audio decoding, audible playback, physical-device behavior or future provider uptime. Follow with representative multi-Surah checks, real browser playback and physical iOS/Android acceptance.

## Trigger and release boundary
The workflow retains `workflow_dispatch` and also runs on pushes to the isolated branch `rp-120-live-audio-smoke-ci`. This branch-scoped trigger exists solely to execute live source checks. PR #30 remains draft/open/unmerged. No application runtime code, release metadata, production deployment or physical-device testing changed.
