# RP-155 — Secure Masjidi provider proxy foundation

**Status:** implementation scaffold complete; live provider acceptance blocked until the owner obtains and configures a private API key.

## Implemented

- Added optional `MASJIDI_API_KEY` Worker environment secret. The key is read only by the Cloudflare Worker and is never part of browser code, HTML, JSON, or repository configuration.
- Added `GET /api/masjids` for name-based and geographic directory searches.
- Added `GET /api/masjids/{numericId}/times/day/{YYYY-MM-DD}` for one-day Salah and Iqamah data.
- Search input validation constrains terms, coordinates, radius, numeric IDs and Gregorian date syntax.
- Provider requests use the documented `apikey` header, an eight-second timeout, JSON validation and a 512 KB response limit.
- Provider error bodies are not forwarded to the browser. Missing key returns an explicit `MASJIDI_NOT_CONFIGURED` 503 response.
- Existing push routes, VAPID secrets, D1 database and cron dispatcher are unchanged.
- The proxy returns the provider's JSON payload without guessing field names. RP-156 must verify a real provider response before mapping any prayer/Iqamah fields into the app.

## Provider contract checked

Official Masjidi documentation identifies `https://api.masjidiapp.cc/v2` as the base URL, requires an `apikey` header, documents `GET /masjids` with `searchKey`/`masjidname` or `lat`/`long`/`dist`, and documents the day endpoint `/masjids/{id}/salahandiqamatimes/day/{date}`. The provider describes Salah as Adhan and Iqamah as mosque-maintained congregation times. The documentation says production keys are issued free on request. The shared demo key is not embedded or used.

## Verification and limitations

- RP-155 source/security contract test: 14 assertions.
- Full regression suite and TypeScript build must be run in the project toolchain before marking the milestone fully verified.
- No live provider request was made: no production API key is configured.
- No provider ID for Masjid Al-Iman has been confirmed.
- The frontend is not yet connected to these endpoints; that is RP-156.
- No deployment, merge or live Cloudflare secret change was performed.

## Required owner action

Obtain a Masjidi production API key from the provider, then add it to the existing Worker with `npx wrangler secret put MASJIDI_API_KEY` from the `cloudflare` directory. Paste the key only into Wrangler's secure terminal prompt; do not send it in chat or commit it.

## Roadmap

- Completed: RP-154 local official Masjid Al-Iman timetable, timezone fix, version visibility and notification simplification.
- Current: RP-155 secure provider proxy scaffold.
- Upcoming: RP-155 live API-key configuration and schema/ID verification; RP-156 frontend mosque search, official schedule integration, provenance, local timetable priority and offline cache; RP-157 browser/iPhone acceptance and release readiness.
- Merge/deploy remains approval-gated.
