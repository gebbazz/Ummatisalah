# RP-169B chronology addendum — 2026-12-15

- Masjidi support confirmed the shared test key is in public documentation and prefilled in the interactive API explorer. It is rate-limited and for exploration; a separate dedicated free key is arranged for actual integration/launch.
- Reviewed public docs: https://api.masjidiapp.cc/ ; base https://api.masjidiapp.cc/v2; required apikey header; directory, mosque profile/settings, salah settings, iqamah config and daily combined schedule routes.
- Created branch rp-169b-masjidi-demo-key-verification from RP-169A analysis.
- Added a Node 18+ read-only GET smoke-test harness. It reads the demo key from MASJIDI_TEST_API_KEY, does not print it, and saves response captures locally.
- Static syntax validation with node --check passed.
- Live API calls were not made: the available runtime could not resolve/reach api.masjidiapp.cc with a custom apikey header. No authentication success, HTTP response, JSON schema, rate-limit value or mosque match is claimed.
- Next: execute harness in network-enabled environment, inspect actual responses, verify mosque identity, then build fixtures/adapter and test existing Worker proxy in isolated staging.
- No production secret, Worker, D1, Pages, live subscription or deployment changes; no PR merge.
