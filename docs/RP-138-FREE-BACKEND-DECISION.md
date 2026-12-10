# RP-138 — Free backend comparison and Cloudflare Workers/D1 prototype

## Decision from current investigation

Keep GitHub Pages as the permanent frontend host. For a no-monthly-subscription background push backend, Cloudflare Workers Free + D1 is the strongest candidate found so far. Supabase Free remains in the repository as an alternative, but its seven-day low-activity pause is a reliability risk for a public prayer reminder service.

This is a candidate/prototype, not a final production provider commitment. The owner has not created a Cloudflare account, database or Worker, and nothing has been deployed.

## Evidence checked — official documentation

### Cloudflare Workers Free
- Default Workers Free plan: 100,000 requests/day.
- 10 ms CPU per HTTP or sub-hour Cron invocation.
- Up to five Cron Triggers per account.
- Workers Free is available by default; Paid starts at $5/month. No paid plan is needed for this prototype.
- Cron Triggers can run every minute and execute on UTC time.

### Cloudflare D1 Free
- 5 million rows read/day.
- 100,000 rows written/day.
- 5 GB total Free-plan storage.
- Free per-database maximum is 500 MB.
- Queries fail until the daily reset after exceeding read/write limits.
- No Supabase-style seven-day inactivity pause was found in the reviewed Workers/D1 documentation.

### Compared alternatives
- Supabase Free: project pauses after low database activity over a seven-day period; dashboard or genuine app database activity can prevent pausing, but the vendor says a few requests/day are usually enough, not a guarantee.
- GitHub Actions: scheduled workflows can be delayed or dropped, so not suitable as the sole minute-level prayer push dispatcher.
- Firebase Cloud Functions: requires the Blaze billing plan even though it has no-cost usage allowances, so it conflicts with the no-billing-account preference.

## Important Cloudflare Free limitations

The prototype intentionally dispatches one push job per minute to stay conservative with the 10 ms Cron CPU allowance. That gives a theoretical ceiling of 1,440 jobs/day before missed invocations, retries and operational overhead. This is suitable only for small-scale testing/early beta, not a promise of global-scale capacity. We must monitor CPU usage and queue backlog. Do not silently increase batch size or enable paid billing.

Cloudflare Cron uses UTC and scheduled invocations are not an exact-second SLA. Browser push services and mobile operating systems can also delay or suppress delivery. Never promise exact-minute notification display.

## RP-138 implementation

- Added Cloudflare Worker API with app-compatible endpoints: push-config, push-subscriptions, schedule-prayer-reminders and health.
- Added D1 migration for private installation subscriptions and prayer reminder queue.
- Added Web Push sender using `@block65/webcrypto-web-push` 2.0.0, a WebCrypto implementation supporting Cloudflare Workers.
- Added minute Cron dispatcher with one-job claim, retry handling, stale-lock recovery, 404/410 subscription cleanup and expiry.
- Added local VAPID key conversion/generation script; private keys remain server secrets.
- Added exact-origin CORS, token hashing, HTTPS push endpoint host validation, request-size limits, timezone/prayer validation and eight-day schedule horizon.
- Made frontend push backend URL provider-neutral, accepting Cloudflare Workers or the existing Supabase Functions route.
- Default URL remains a placeholder; background push remains disabled until owner configures a real backend.
- Repaired malformed SQL in the prior RP-137 atomic Supabase registration migration. RP-138 includes an automated guard against recurrence.

## Not deployed

- GitHub Pages unchanged.
- No Cloudflare account or billing profile created.
- No D1 database, Worker, Cron Trigger or secrets created.
- No Supabase project created/deployed.
- No VAPID private key committed.
- No real push sent.

## Validation gate

- Node tests validate D1 schema in SQLite, route names, provider-neutral frontend, security safeguards, cron configuration and repaired Supabase SQL.
- CI also installs the pinned Web Push/Wrangler dependencies, type-checks and dry-runs the Worker bundle.
- Existing Supabase/Deno tests and full Quran/PWA Playwright regression remain required.
- Physical Android and iOS/iPadOS push delivery remains pending.

## Setup is owner-controlled

Before any real deployment, owner must create a Cloudflare Free account, confirm no paid plan is activated, create the D1 database, confirm the exact GitHub Pages origin, configure Worker secrets and approve deployment. Never paste secrets into GitHub or this chat.

Official sources:
- https://developers.cloudflare.com/workers/platform/pricing/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/reference/faq/
- https://supabase.com/docs/guides/platform/free-project-pausing
- https://firebase.google.com/docs/functions/faq-and-troubleshooting
