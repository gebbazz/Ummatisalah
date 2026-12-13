# RP-160 — Public API rate limiting and Masjidi integration readiness

**Status:** security implementation added to the RP-160 development branch; production deployment remains blocked pending owner approval.

## Security change

- All public API routes other than the liveness-only `GET /health` route now have per-route fixed-window limits.
- Rate counters use atomic D1 upserts to avoid concurrent-request bypasses.
- Cloudflare edge-provided `CF-Connecting-IP` is the client identity; caller-supplied forwarding headers are not trusted.
- Only a keyed HMAC of the client identity is stored in D1. Raw IP addresses are not persisted.
- HMAC uses the existing Worker-only VAPID private secret; rotating that secret resets active counters.
- Rate buckets expire after two minutes and are cleaned during the existing scheduled Worker invocation.
- Missing edge identity or D1 failure causes a fail-closed 503; excess requests receive 429 and `Retry-After`.
- CORS remains exact-origin but is explicitly documented as a browser policy, not API authentication.

## Initial route limits

| Route | Limit |
|---|---:|
| `GET /api/masjids` | 20/minute/client |
| `GET /api/masjids/{id}/times/day/{date}` | 30/minute/client |
| `GET /api/push-config` | 60/minute/client |
| `POST /api/push-subscriptions` | 20/minute/client |
| `POST /api/schedule-prayer-reminders` | 30/minute/client |

## Masjidi API contract checked

The current provider documentation describes:
- Base URL `https://api.masjidiapp.cc/v2`.
- `apikey` request header.
- `GET /masjids` search by name or geographic coordinates; directory results include numeric `masjid_id`, name, address, coordinates and contact details.
- `GET /masjids/{id}/salahandiqamatimes/day/{date}` for the day-level Salah and Iqamah endpoint.
- Salah is adhan/prayer time; Iqamah is the congregation time maintained by the mosque administrator.

The documentation reviewed does not provide enough machine-readable field detail to safely map the day endpoint into UmmahSalah's internal canonical schedule. The Worker therefore continues to return provider JSON without inventing a field mapping. No shared demo key is embedded or used.

## Remaining live integration blockers

1. Owner obtains a dedicated production API key from Masjidi and configures it only with `wrangler secret put MASJIDI_API_KEY` in the secure terminal prompt.
2. Search for Masjid Al-Iman by exact name and location, then verify the numeric provider ID against the mosque's identity/address. Do not assume a similarly named result is the right mosque.
3. Capture and inspect one real authorized day response and, if necessary, the masjid settings and simplified Iqamah configuration. Only then implement a strict provider-to-canonical mapper.
4. Keep the existing user-supplied official 2026 Masjid Al-Iman timetable authoritative until the mosque/provider identity and data are independently confirmed.
5. Test local D1 migration, rate-limit boundaries, Worker type-check/dry-run, all Node regression tests and browser acceptance.

## Deployment controls

- No production D1 migration, Worker deployment, API key creation or secret update is performed by this code change.
- No Pages merge/deployment or PR merge.
- PR #57 remains a draft; RP-160 will be a separate draft pull request.
