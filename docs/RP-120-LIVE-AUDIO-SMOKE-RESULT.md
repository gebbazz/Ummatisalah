# RP-120 — Live EveryAyah source smoke execution

## Result
GitHub Actions run [47688398637](https://github.com/gebbazz/Ummatisalah/actions/runs/47688398637) passed on commit `14eb6116d4ee4acca24fc80227a10c6545f085ba`.

The job log reports:
- **Saad al-Ghamdi:** HTTP 206, `audio/mpeg`, 4096 bytes inspected, recognizable MP3 prefix.
- **Yasir al-Dawsari:** HTTP 206, `audio/mpeg`, 4096 bytes inspected, recognizable MP3 prefix.

## Scope and limits
The check requests only the first 4096 bytes for Al-Fatihah 1:1 and recognizes an ID3 tag or MPEG frame sync. It confirms the two configured source URLs returned recognizable MP3 data at the time of the run.

It does **not** prove complete Surah continuity, every Ayah URL, browser CORS, browser decoding, audible playback, physical-device behavior, or future provider uptime. Follow with real browser playback for multiple Surahs and physical iOS/Android checks.

## Trigger
The workflow retains `workflow_dispatch` and now also runs on pushes to the isolated branch `rp-120-live-audio-smoke-ci`. This branch-scoped trigger was added solely to execute the live check without altering app behavior.
