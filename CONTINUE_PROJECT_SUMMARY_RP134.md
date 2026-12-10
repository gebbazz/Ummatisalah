# UmmahSalah — continuation summary RP-134

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-134-webpush-dispatch-cron
Base: rp-133-supabase-free-backend-foundation
PR: pending CI; intended draft PR #44.
PR #43 RP-133 remains draft/open/unmerged. PR #42 RP-132 remains draft/open/unmerged. No deployment.

## Objective
Implement the server-side Web Push delivery worker and safe scheduled queue claiming for the approved GitHub Pages + Supabase Free architecture.

## Changes
- Added migration for processing locks and atomic claim function using FOR UPDATE SKIP LOCKED.
- Added Supabase Edge Function dispatcher using @daaku/webpush@0.2.0.
- Dispatcher authenticates with PUSH_DISPATCH_SECRET using constant-time comparison.
- VAPID private JWK and subscriber contact read only from server environment secrets.
- Claims at most 25 jobs per invocation; SQL hard cap 50.
- Five-minute stale lock recovery; ten-minute delivery lateness window.
- Three attempts maximum; expired 404/410 subscriptions removed.
- Generic notification payload without user location or personal information.
- Added Vault-backed pg_cron/pg_net one-minute setup example with placeholders only.
- Added Node regression tests and Deno type-check to CI.
- No Supabase project, secrets, migration, Edge Function, Cron job or app integration deployed.

## Validation
CI pending. Real push service/device tests are not performed. The Web Push package is pinned; actual live delivery still requires owner-configured VAPID secrets and a Supabase Free project.

## Next
1. Inspect RP-134 CI and fix actual type/test failures without weakening checks.
2. Package and integrity-check full RP-134 source ZIP; update handover files.
3. RP-135: client opt-in UI, permission flow, installation token, PushManager subscription, queue refresh from verified prayer times, unsubscribe controls.
4. Owner creates Supabase Free project, verifies GitHub Pages origin, configures server secrets, and explicitly authorizes remote migration/function deployment.
5. Physical Android/iOS device push acceptance required before production.
