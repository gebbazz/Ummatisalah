# RP-99 Quran Audio Source Audit and Browser-Validation Record

Date: 4 December 2026
Branch: `rp-99-browser-validation-and-audio-source-audit`
Base: RP-98 Quran reciter audio regression fix

## Source mapping under test

| Reciter | EveryAyah folder | Expected Al-Fatihah 1:1 file |
|---|---|---|
| Saad al-Ghamdi | `Ghamadi_40kbps` | `001001.mp3` |
| Yasir al-Dawsari | `Yasser_Ad-Dussary_128kbps` | `001001.mp3` |

URL form: `https://everyayah.com/data/{folder}/{SSS}{AAA}.mp3`.

## Independent catalogue corroboration

- Saad: https://huggingface.co/datasets/Quran-Auido/saad-al-ghamdi-40kbps reports the upstream folder `Ghamadi_40kbps`, 6,347 ayah files and no upstream omissions.
- Yasir: https://huggingface.co/datasets/maqra-project/yasser-ad-dossari-128kbps reports the upstream folder `Yasser_Ad-Dussary_128kbps`, 6,350 ayah files and no upstream omissions.
- Both catalogues describe one MP3 per ayah using six-digit `SSSAAA.mp3` names; `001001.mp3` is Al-Fatihah 1:1.
- Reciter pages independently identify these EveryAyah folders: https://allahservants.com/en/listen/saad-ghamdi and https://allahservants.com/en/listen/yasser-dosari.

## Local validation

- Four inline scripts: `node --check` PASS.
- Standalone service worker: `node --check` PASS.
- Node test suite: 10 passed, 0 failed.
- Chromium: launch timed out after 15 seconds; no DOM generated. Browser render is not verified.
- Direct MP3 request to EveryAyah: DNS resolution failed before HTTP. No HTTP status, MP3 byte response, media decode or playback is verified.

## Decision

Keep RP-98's direct EveryAyah mapping unchanged. Do not claim that audio playback works until tested in a network-enabled real browser. The external catalogues validate naming and corpus metadata but are not live origin health checks. Do not add a fallback mirror until CORS, attribution/licensing and real playback have been checked.

## Browser acceptance checklist

- [ ] Select Saad al-Ghamdi; play Al-Fatihah 1:1 and a longer Surah.
- [ ] Select Yasir al-Dawsari; play Al-Fatihah 1:1 and a longer Surah.
- [ ] Confirm full-Surah verse progression and no skipped/duplicated verses.
- [ ] Confirm single-ayah play, pause, resume, stop, next/previous and reciter switching.
- [ ] Confirm no Alafasy-only word timings/highlighting are attached to these reciters.
- [ ] Confirm selected reciter, bookmarks, learning progress and offline caches survive app update.
