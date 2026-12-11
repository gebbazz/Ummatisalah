# UmmahSalah — Continue Project Summary RP-154

Current prepared version: `2026.12.11-RP154`  
Cache: `ummahsalah-v154-20261211`  
Repository: https://github.com/gebbazz/Ummatisalah  
Development branch: `rp-154-official-timetable-notification-update`  
Production remains unchanged; do not merge or deploy without explicit approval.

## RP-154 completed

- Restored the full user-supplied Masjid Al-Iman (Amager) 2026 annual timetable from prior restore points. It contains all 365 dates and all 12 Adhan/Iqamah/Sunrise fields. The normalized JSON archive is `assets/data/masjid-al-iman-2026.json`; the data is embedded in `index.html` to keep the app standalone and offline-capable.
- Verified official Al-Iman values take precedence for 2026. Other dates/mosques retain the existing local solar/AlAdhan calculation path.
- Corrected timezone zero-offset parsing by reading the `timeZoneName` part from `Intl.DateTimeFormat.formatToParts()`. Bare GMT/UTC now resolves to zero on a simulated UTC-05:00 device.
- Added a persistent version badge to the app header; tapping it opens current-version information. The automatic updater and one-time changed-version popup remain.
- Removed forced large `icon` and rich `image` options from push notifications to simplify iOS rendering. Physical-device visual confirmation remains pending.
- Aligned app/manifest/version/service-worker metadata to RP-154.

## Tests

`TZ=UTC node --test tests/*.test.js` — 128 passed, 0 failed. Worker syntax, data file and inline worker parity checks also pass. Playwright and physical-device tests were not run in this workspace.

## Global prayer-time synchronization status

The local Masjid Al-Iman timetable is restored. Global synchronization for other mosques is not yet live. Masjidi provides a documented API for mosque directory and mosque-maintained prayer/Iqamah data, but a production API key is required and must be kept server-side. The current Masjidi docs say keys are free by request. Masjidbox currently states that it has no public prayer-times API; use only mosque-provided iCal/CSV exports where available. No key or confirmed Masjid Al-Iman Masjidi numeric ID is configured here.

## Next steps

1. RP-155: obtain the free Masjidi production key and store it as a Cloudflare Worker secret, never in `index.html`.
2. Build/test a read-only Cloudflare proxy for global mosque search and date-scoped prayer/Iqamah data.
3. RP-156: connect provider search to the mosque picker and apply verified official times only after explicit mosque selection; preserve local official schedules and safe calculated fallback.
4. RP-157: run browser and physical-device acceptance, including iPhone push banner artwork and update popup/version badge.
5. Open/maintain a review PR; do not merge or deploy until the user explicitly approves.

## Locked requirements

- Preserve Quran reciters Saad al-Ghamdi and Yasir al-Dawsari, floating Quran mini-player, verse/chapter bookmarks, Arabic/translation separation, offline Quran storage and audio continuity.
- Preserve push notification subscriptions and the current Cloudflare D1/Worker setup.
- Preserve the single canonical service worker, version manager, offline cache safety and version popup.
- Never invent mosque Iqamah times. Distinguish official, imported, calculated and unverified schedules.
- Continue producing numbered source ZIP, complete restore ZIP, continuation ZIP, master continuation prompt and chronological prompts file for each completed milestone.