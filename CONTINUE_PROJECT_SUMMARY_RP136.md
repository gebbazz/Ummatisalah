# UmmahSalah — continuation summary RP-136

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-136-vapid-provisioning-and-schedule-tests
Base: rp-135-background-push-optin-ui
PR: pending CI; intended draft PR #46.
PR #45 RP-135 remains draft/open/unmerged. PR #44 RP-134, #43 RP-133, #42 RP-132 and #41 RP-131 remain draft/open/unmerged. No deployment.

## Objective
Provide safe local VAPID provisioning for the owner and deterministic tests for prayer reminder generation across timezones and DST.

## Changes
- Added local Node-only VAPID secret generator using built-in crypto; generates P-256 JWK and independent 32-byte dispatch secret.
- Requires an explicit mailto:/https contact subject.
- Generator prints secrets only to local stdout; no network, account creation or deployment.
- Added deterministic tests for actual client scheduling functions: seven-day horizon, daily toggles, verified Jumu'ah, unverified Iqamah suppression, future-only times and Copenhagen spring/autumn DST conversions.
- Added documentation on safe VAPID secret provisioning and manual Supabase setup.
- Updated CI source artifact naming to RP-136.

## Not configured / not deployed
No Supabase project, APP_ORIGIN, project URL, VAPID key, dispatch secret, database password or service key configured. No remote migrations, Edge Functions, Cron job, real browser subscription or live push delivery. GitHub Pages remains the frontend host. No billing activation or deployment.

## Validation
CI pending.

## Next
1. Inspect RP-136 CI and fix actual failures without weakening checks.
2. Package and integrity-check full RP-136 source ZIP.
3. RP-137: test backend lifecycle edge cases and add a local Supabase integration harness if possible; ensure rescheduling does not cancel imminently due reminders and endpoint rotation is idempotent.
4. Owner creates Supabase Free project, verifies GitHub Pages origin, stores secrets and explicitly authorizes remote deployment.
5. Physical Android/iOS device push acceptance required before production.
