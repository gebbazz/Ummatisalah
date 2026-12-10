# RP-134 — Web Push sender and scheduled dispatcher

## What RP-134 adds

- A server-only Supabase Edge Function that claims due reminder jobs and sends encrypted Web Push notifications.
- A VAPID private key read only from Supabase Edge Function secrets as a JWK JSON value.
- A separate dispatch shared secret checked with a constant-time comparison.
- A database claim function using `FOR UPDATE SKIP LOCKED` to prevent concurrent Cron invocations from sending the same job simultaneously.
- Recovery of abandoned processing claims after five minutes.
- A ten-minute lateness window; reminders older than that are marked expired rather than delivered late.
- At most 25 jobs claimed per invocation and 50 as the SQL upper bound.
- Three delivery attempts maximum for transient failures.
- Removal of subscriptions when the push service reports a permanent expired endpoint (404/410).
- Generic notification text without GPS coordinates or other personal information.
- A Vault-backed Cron SQL template that invokes the dispatcher once per minute.

## Security and reliability notes

- The dispatcher does not accept browser-origin calls. It requires the server-only `PUSH_DISPATCH_SECRET` header.
- The VAPID private key and dispatch secret must be set in Supabase Edge Function Secrets. They must never be committed to GitHub or embedded in the app.
- The Supabase service/secret API key is read from the Edge Function environment only.
- Cron secrets are referenced from Supabase Vault; never paste real values into this example SQL file.
- The sender uses `@daaku/webpush@0.2.0`, a WebCrypto-based Web Push implementation. It must still be validated with real subscriptions and device delivery before production use.
- Push delivery timing is controlled by the browser and push service; one-minute Cron polling does not guarantee exact-minute delivery.
- A free Supabase project may pause under Free-plan inactivity rules. While paused, scheduled push delivery is unavailable.

## Manual setup required after the owner creates a Supabase Free project

1. Configure `SUPABASE_URL` and the Supabase server secret key as platform-provided Edge Function environment variables.
2. Set `APP_ORIGIN` to the verified GitHub Pages origin.
3. Generate a VAPID key pair locally. Store the private JWK JSON as `VAPID_PRIVATE_KEY`; store a `mailto:` contact as `VAPID_SUBJECT`.
4. Generate a random secret of at least 32 characters and set it as `PUSH_DISPATCH_SECRET`.
5. Apply both database migrations.
6. Deploy `push-subscriptions`, `schedule-prayer-reminders` and `dispatch-prayer-push`.
7. In Supabase SQL Editor, enable `pg_cron`, `pg_net` and Vault if they are not already enabled.
8. Edit the placeholder values in `supabase/cron/setup_push_dispatch.sql.example` and run the SQL in the Supabase Dashboard. This SQL is intentionally an example and is not part of the automatic migrations.
9. Verify Cron job run history and test a single reminder with a real test device before enabling general user controls.

The owner must perform project creation and secret entry in their own Supabase account. No credentials are requested in this chat.

## Not yet completed

- No Supabase project has been created or linked.
- No migrations, Edge Functions, VAPID keys, Cron job or secrets have been deployed.
- The frontend does not yet request permission, create PushSubscriptions, or schedule reminders.
- No real push service or physical Android/iOS device has been tested.

RP-134 is an implementation checkpoint, not a live notification service or deployment approval.
