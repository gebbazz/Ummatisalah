# UmmahSalah Cloudflare Free backend prototype

This optional backend keeps the UmmahSalah website and PWA on GitHub Pages. It uses Cloudflare Workers + D1 only for background push endpoints, subscription storage and the scheduled dispatcher.

## Why this alternative was selected for evaluation

Unlike Supabase Free, Cloudflare Workers/D1 has no documented seven-day inactivity pause for the Free plan. Workers Free is the default account plan; it includes scheduled Cron Triggers and D1. No paid plan is required for this prototype. The account owner must still review Cloudflare's current signup and verification requirements; this repository does not create an account or accept terms.

## Free limits that affect the design

- Workers: 100,000 requests/day and 10 ms CPU per invocation.
- Cron Triggers: up to five per account.
- D1: 5 million rows read/day, 100,000 rows written/day, 5 GB total Free-plan storage; the per-database Free limit is 500 MB.
- The prototype uses one Cron Trigger every minute and deliberately dispatches one push per tick to stay conservative with the 10 ms CPU allowance. This is a small-beta throughput limit, not a global-scale guarantee.
- Cron uses UTC. A scheduled invocation and the downstream browser push service/device can be delayed; do not promise exact-second notification delivery.
- Exceeding D1 daily read/write quotas causes D1 queries to fail until the daily reset. Monitor quotas before increasing the dispatch batch size.

Official references:
- Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cron Triggers: https://developers.cloudflare.com/workers/configuration/cron-triggers/
- D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- D1 FAQ: https://developers.cloudflare.com/d1/reference/faq/

## API compatibility

The Worker exposes the same endpoint names expected by the app's provider-neutral client:

- `GET /api/push-config`
- `POST /api/push-subscriptions`
- `POST /api/schedule-prayer-reminders`
- `GET /health`
- `GET /api/masjids?searchKey=...` or `?lat=...&long=...&dist=...` (Masjidi directory proxy)
- `GET /api/masjids/{numericId}/times/day/{YYYY-MM-DD}` (one-day Salah + Iqamah proxy)

The RP-146 development branch configures the app's backend base URL to the existing Worker endpoint (`https://ummahsalah-push-api.gebbaz.workers.dev/api`). This frontend configuration is not live on GitHub Pages until the owner approves and merges the integration and the site is deployed. The existing Worker and D1 database have been provisioned and initial infrastructure checks passed. GitHub Pages stays the frontend host. The existing Supabase Functions source remains in the repository as an alternative/prototype; only one backend should be configured for a given deployment.

## Local development and setup

Prerequisites: Node.js 22+ and a Cloudflare account on the Free plan.

1. Create a D1 database named `ummahsalah-push` in the Cloudflare dashboard or with Wrangler.
2. Copy the generated D1 database ID into `wrangler.toml`. Never use the all-zero placeholder for deployment.
3. Set `APP_ORIGIN` to the exact origin of the live GitHub Pages site (scheme + hostname only, no path). Confirm it in GitHub repository Settings → Pages before setting it.
4. Install dependencies from this directory: `npm install`.
5. Apply the local schema: `npx wrangler d1 migrations apply ummahsalah-push --local`.
6. Generate VAPID keys locally: `node scripts/generate-vapid-keys.cjs mailto:YOUR-CONTACT`.
7. Set the three generated VAPID values as Worker secrets using `npx wrangler secret put VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`. Paste values only into the terminal prompt; never into source or GitHub.
8. For local testing, use `wrangler dev` with local-only `.dev.vars`; never commit `.dev.vars`.
9. Deploy only after explicit owner approval: `npx wrangler deploy`.

The migration and worker are safe to test locally without creating a live Cloudflare resource. A real Cloudflare deployment requires owner-controlled account access and explicit approval.

## Security

- Exact-origin CORS check; no wildcard origin.
- Installation bearer tokens are hashed with SHA-256 before storage.
- Push endpoints must be HTTPS and use known browser push-service hosts.
- VAPID private key is a Worker secret, never a browser variable.
- D1 is accessed only through the Worker; no direct browser binding.
- Unsubscribe deletes queued jobs and installation data.
- Reminders are accepted only from app-computed prayer times, with an eight-day horizon and bounded request size.
- Push content is generic and avoids location or account data.

## Important operational caveats

- One push is dispatched per minute in the Free prototype (maximum theoretical 1,440/day before missed runs/retries). This is not sufficient for a large public user base; measure actual queue backlog and CPU time.
- Web Push delivery depends on the browser vendor push service and device OS. A successful push-service response is not proof the notification was displayed.
- iOS/iPadOS Web Push requires a qualifying Home Screen web app and supported OS version; test on physical devices.
- If Cloudflare Free quotas become insufficient, the service should stop safely and report queue backlog; it must not silently enable paid billing.
- RP-139: the owner verified the existing Worker, D1 schema, three VAPID secret names, health and CORS endpoints, and one successful cron invocation on December 8–9, 2026. No devices or jobs were registered at inspection; actual delivery, key compatibility and historical errors remain unverified. Do not deploy from this development branch without owner approval. Never commit credentials.


## Masjidi global mosque data proxy (RP-155)

The Worker also exposes read-only Masjidi routes. The Masjidi API key is optional during development, but **must be configured as a Worker secret before these routes can return provider data**:

```sh
npx wrangler secret put MASJIDI_API_KEY
```

Run the command from this `cloudflare` directory and paste the production key only into Wrangler's interactive prompt. Never add it to `wrangler.toml`, `.dev.vars` committed to source, frontend code, HTML, JSON, GitHub Actions logs, or chat messages.

Routes:
- `GET /api/masjids?searchKey=Masjid%20Al-Iman`
- `GET /api/masjids?lat=55.67&long=12.60&dist=15`
- `GET /api/masjids/{masjid_id}/times/day/2026-12-11`

The proxy validates inputs, applies a timeout and response-size limit, and returns the provider's JSON without imposing an unverified schema. The frontend integration and field mapping are deliberately deferred until a real response and mosque record have been checked. The Masjidi API documents the `apikey` header and these endpoint patterns at https://api.masjidiapp.com/.

No production secret has been set by this repository change. Do not deploy the Worker until the owner explicitly approves.


## RP-160 API abuse protection

All public API routes except `GET /health` are protected by a fixed-window, per-client rate limit stored atomically in D1:

| Route group | Limit |
|---|---:|
| Masjid directory search | 20 requests / minute |
| Masjid day timetable | 30 requests / minute |
| Push configuration | 60 requests / minute |
| Push subscription changes | 20 requests / minute |
| Prayer reminder scheduling | 30 requests / minute |

Cloudflare's edge-provided `CF-Connecting-IP` is used as the client identity. The Worker does not trust `X-Forwarded-For`. The address is never written to D1: a keyed HMAC derived from the existing Worker-only VAPID private secret is stored instead. HMAC buckets expire after two minutes and are cleaned by the scheduled Worker. Rotating the VAPID private key resets active rate-limit buckets.

Rate limiting fails closed with HTTP 503 if the client identity, HMAC secret or D1 counter is unavailable. Requests over the route limit receive HTTP 429 with `Retry-After`. The limits are initial conservative defaults and should be reviewed against real traffic and the Masjidi provider's own quotas.

**CORS is not authentication.** The exact-origin check is retained as a browser policy, but non-browser clients can forge an Origin header. Public read-only mosque endpoints therefore rely on edge rate limits and provider credentials held only in Worker secrets. Do not expose provider write/update endpoints through this proxy.

The D1 migration `0002_api_rate_limits.sql` must be applied before deploying this Worker revision.
