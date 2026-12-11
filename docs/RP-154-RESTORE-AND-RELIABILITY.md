# RP-154 — Official mosque timetable restoration, version visibility and notification cleanup

**Release:** `2026.12.11-RP154`  
**App-shell cache:** `ummahsalah-v154-20261211`  
**Base:** GitHub main checkpoint `4e45c86b3a589b0931d718e7ac44aa4d4669d25c`  
**Work branch:** `rp-154-official-timetable-notification-update`

## Delivered

1. Restored the user-supplied Masjid Al-Iman (Amager) 2026 annual timetable from the earlier RP-76/RP-79 restore packages.
   - All 365 Gregorian dates are included.
   - Fajr, Sunrise, Dhuhr, Asr, Maghrib and Isha Adhan values are preserved.
   - Separate Fajr, Dhuhr, Asr, Maghrib and Isha Iqamah values are preserved.
   - The normalized source archive is `assets/data/masjid-al-iman-2026.json`.
   - The application embeds the executable timetable in `index.html` so the app remains a standalone three-file PWA shell and works offline.
   - Exact official timetable values take precedence over astronomical calculations for `al-iman-cphs` dates in 2026. Dates outside the verified range continue to use the existing calculation engine.
   - The timetable's supplied 2 December row is preserved: Fajr 05:58 / Iqamah 06:08, Sunrise 08:08, Dhuhr 12:04 / 12:14, Asr 13:30 / 13:40, Maghrib 15:49 / 15:56, Isha 17:45 / 17:55.
2. Fixed the zero-offset timezone parsing defect.
   - `Intl.DateTimeFormat.formatToParts()` is now used to read the `timeZoneName` part.
   - Bare `GMT`/`UTC` resolves to offset zero instead of falling back to the device timezone.
   - Existing fractional-offset and DST behavior remains covered by regression tests.
3. Added a persistent, compact version badge to the app header.
   - Displays the exact running version in browser tabs and installed PWA layouts.
   - Tapping it opens an accessible version-information dialog.
   - Existing automatic update checks and the one-time update announcement remain in place.
4. Simplified background push notification presentation.
   - Removed the large custom `icon` and rich `image` options from the service-worker push notification.
   - Lets the installed web app/browser use its normal application icon instead of forcing the large artwork into the notification presentation.
   - Push title, body, same-origin click target, tag and duplicate suppression remain unchanged.
5. Aligned `index.html`, `manifest.json`, `version.json`, `sw.js`, and the embedded downloadable worker to RP-154.

## Verification

- `node --check sw.js` — passed.
- `node --check assets/data/masjid-al-iman-2026.js` — not applicable in the final standalone design; timetable is embedded in `index.html` and retained as normalized JSON archive.
- `TZ=UTC node --test tests/*.test.js` — **128 tests passed, 0 failed**.
- Timetable regression checks all 365 dates and 12 time fields, including the 2 December source row.
- Embedded/downloadable service worker is byte-for-byte synchronized with `sw.js`.
- Version metadata and cache identifiers are aligned.
- ZIP integrity is verified in the generated restore-point packages.

## Not yet verified

- No physical iPhone/iPad lock-screen test was available in this work session. The icon simplification is source-tested; visual confirmation on the user's iPhone remains outstanding.
- No real browser automation run was performed because Playwright is not installed in the current workspace.
- No GitHub Pages deployment or production merge was performed. The change remains on a separate branch pending review and explicit approval.

## Global mosque provider integration — dependency

The verified Masjid Al-Iman annual timetable is restored locally. Automatic synchronization for other participating mosques is a separate provider integration and is not represented as complete in RP-154.

- Masjidi documents a global mosque directory and mosque-maintained Salah/Iqamah endpoints. Its API requires an `apikey` header; a production key is free by request from the provider. Official documentation: https://api.masjidiapp.com/ and https://api.masjidiapp.cc/.
- Masjidbox's current official help page says it does **not** offer a public prayer-times API. Its supported alternatives are mosque-owned iCal subscriptions and CSV/Excel exports: https://support.masjidbox.com/does-masjidbox-have-a-public-api-for-prayer-times-sfnfd.
- No Masjidi production key or confirmed provider ID for Masjid Al-Iman was available in this workspace. Do not put a provider key in browser code or claim live provider synchronization until the key is stored as a server-side Cloudflare secret and actual responses have been verified.

## Roadmap

### Completed
- RP-154: restore exact Masjid Al-Iman 2026 timetable, fix UTC zero-offset parsing, show current version, simplify push notification artwork.
- Preserve the existing Quran audio, floating player, bookmark, offline shell, and push-notification behavior.

### Current
- RP-154 review and staging validation on the separate development branch.

### Upcoming
- RP-155: configure Masjidi server-side API key and verified provider ID; build and test the Cloudflare Worker read-only directory/time proxy.
- RP-156: integrate global provider search and source-aware official prayer/Iqamah display with safe fallback and local timetable precedence.
- RP-157: browser/device acceptance, including iPhone lock-screen notification appearance and update-popup confirmation; prepare release candidate.
- Production merge/deployment only after explicit user approval.