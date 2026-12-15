# RP-169B — Masjidi shared demo-key verification

Status: provider supplied a shared, public, rate-limited demo key. Smoke-test harness prepared and syntax-checked. Live HTTP response capture is pending execution from a network-enabled environment.

Official docs: https://api.masjidiapp.cc/
API base: https://api.masjidiapp.cc/v2
Branch: rp-169b-masjidi-demo-key-verification

## Provider confirmation
Masjidi says the test key is in the public documentation and prefilled in its interactive API explorer. It is rate-limited and intended for exploration. A separate dedicated free key can be arranged for actual integration/launch. The demo key is not an UmmahSalah production credential.

## Confirmed documentation facts
- REST/JSON; every request includes the apikey header.
- Numeric masjid IDs.
- Directory search supports searchKey/masjidname or lat/long/dist; dist is in miles.
- Read endpoints include mosque profile, masjid settings, salah settings, iqamah configuration and combined salah/iqamah schedules.
- Daily route: /masjids/{masjidid}/salahandiqamatimes/day/{YYYY-MM-DD}.
- Salah is Adhan time; Iqamah is mosque-maintained congregation time.

Narrative docs do not establish exact JSON property names, nested shape, nullability, timezone representation, pagination or error schema. Do not guess these.

## Existing UmmahSalah foundation
RP-155 already provides Worker-side GET-only proxy routes for directory search and daily combined schedule, optional Worker secret MASJIDI_API_KEY, server-side apikey injection, timeout/size/JSON/input validation, D1-backed rate limiting and generic upstream errors. RP-156 already provides canonical schedule normalization, timezone/provenance validation and local-official timetable precedence. Do not rebuild this foundation.

## Harness
File: scripts/masjidi-readonly-smoke-test.mjs
Requires Node 18+. The script sends GET only, reads MASJIDI_TEST_API_KEY from the environment, never prints it, uses an 8-second timeout and saves JSON captures locally.

macOS/Linux:
export MASJIDI_TEST_API_KEY='public-demo-key'
node scripts/masjidi-readonly-smoke-test.mjs --search-key 'Masjid Al-Iman'

Windows PowerShell:
$env:MASJIDI_TEST_API_KEY = 'public-demo-key'
node scripts/masjidi-readonly-smoke-test.mjs --search-key 'Masjid Al-Iman'

After manually verifying the returned mosque record by locality, address and coordinates:
node scripts/masjidi-readonly-smoke-test.mjs --search-key 'Masjid Al-Iman' --masjid-id 12345 --date 2026-12-15

Replace 12345 with the actual numeric ID returned by the directory. Do not treat it as a real ID. The script then retrieves profile, masjid settings, salah settings, iqamah config, simplified iqamah config and the selected day's combined schedule. Captures are written to ./artifacts/masjidi-rp169b/. Review contact/personal data before sharing; do not commit raw captures by default.

## Execution limitation
The available documentation reader can inspect the public docs, but this execution environment cannot resolve/reach api.masjidiapp.cc for an authenticated HTTP request with a custom apikey header. Therefore no live authentication result, HTTP status, actual response schema, rate limit or mosque match is claimed. The script passed Node syntax validation only. Run it locally or in a network-enabled CI environment, then inspect captures before mapping.

## Boundaries
- Demo key is exploration only; do not use it for production.
- Dedicated UmmahSalah key remains a separate provider request.
- Never place a private key in chat, source, frontend code, GitHub or CI logs.
- GET only; no write operations.
- No production Worker secret changes, D1 changes, deployment, subscription changes or PR merge without explicit owner approval.
- Preserve Masjid Al-Iman's official timetable until provider identity/data are verified and accepted.

## Next
1. Run directory search.
2. Verify candidate mosque identity by address/locality/coordinates.
3. Capture profile/settings/iqamah/daily schedule JSON.
4. Confirm timezone, date semantics and missing Iqamah handling.
5. Create reviewed fixtures and map observed fields into RP-156 canonical schedule.
6. Test through existing proxy in isolated staging.
7. Request dedicated key and traffic arrangements before launch.

Roadmap: RP-169A docs/proxy analysis documented in PR #63; RP-169B harness prepared/live capture pending; RP-169C fixtures and adapter blocked on payloads; RP-169D Masjid Al-Iman validation blocked on verified record; RP-170 device acceptance approval-gated; RP-173 maintenance automation implementation pending.


## First live test — 2026-12-15
The user ran the original harness with `searchKey=Masjid Al-Iman`; the API returned HTTP 400 with an empty body. A direct GET using `apikey: 123-test-key` and query parameter `masjidname=Masjid Al-Iman` returned HTTP 200 and seven visible matching records. This confirms the demo-key request reached a successful directory response with the `masjidname` parameter; it does not yet identify the correct Copenhagen mosque.

The visible matches were in Oakland (CA), Victoria (BC), Fort Lauderdale (FL), Singapore, Helsinki, Bronx (NY), and Alor Setar (Malaysia). None is the target mosque. The actual target is Masjid Al-Iman (Amager), Copenhagen, Denmark, app-local identifier `al-iman-cphs`. Do not select any of the seven records. The user's official 2026 timetable remains authoritative. The script was corrected on this branch to send `masjidname` instead of `searchKey`.

Next: use documented geographic directory search around Amager/Copenhagen and inspect any additional paging/filter parameters documented by Masjidi. Verify address/city/country/coordinates before using a numeric provider ID. If no exact Copenhagen record exists, record that no match was found; do not substitute a same-name mosque.


## Geographic directory test — 2026-12-15
The user ran the corrected harness with latitude 55.661505, longitude 12.602041 and distance 5 miles. The Masjidi directory returned HTTP 200 and a 25,104-byte JSON capture at the user's Mac path `/Users/gebbazz/artifacts/masjidi-rp169b`. The response records have not yet been inspected in this conversation, so no Copenhagen mosque match or provider ID is confirmed. Next inspect the saved `directory-search.json` for city/country/address/coordinates/title and identify any Copenhagen/Amager/Denmark result; do not infer a match from HTTP 200 alone.


## Target-name/address searches — 2026-12-15
The user ran four searches against GET /v2/masjids using masjidname values: `Al-Iman`, `Masjid Al-Iman`, `Olandsgade`, and `Ølandsgade`.
- `Al-Iman` and `Masjid Al-Iman` returned essentially the broad global same-name result set, including records outside Denmark. No Copenhagen/Amager match appeared.
- `Olandsgade` and `Ølandsgade` returned empty response bodies (curl was run with -sS and without -i, so HTTP status was not captured; do not infer whether these were 200-empty or an error).
- Combined with the earlier 5-mile geographic search, no exact Masjid Al-Iman record has been identified. The six Copenhagen-area records are distinct named organisations; the Amager result is Islamisk Kultur Center Amager at Kretavej 23, not confirmed as the target.
- Do not use any of those provider IDs as a substitute. Keep UmmahSalah's local official Masjid Al-Iman timetable and existing source precedence unchanged.

Next: ask Masjidi support whether the target mosque is present under an alternate name/legacy record, and whether they can confirm its provider numeric ID. Provide only the target's verified official name/address/website as supplied by the owner; do not guess an address. In parallel, optionally inspect the API's documented geographic results around the exact owner-confirmed location. No timetable endpoint should be called for a non-matching ID.
