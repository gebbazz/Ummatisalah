# UmmahSalah — continuation summary RP-137

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-137-subscription-idempotency-queue-safety
Base: rp-136-vapid-provisioning-and-schedule-tests
PR: pending CI; intended draft PR #47.
PR #46 RP-136 remains draft/open/unmerged. PR #45 RP-135, #44 RP-134, #43 RP-133, #42 RP-132 and #41 RP-131 remain draft/open/unmerged. No deployment.

## Objective
Harden push subscription rotation and schedule refresh idempotency before any live backend is provisioned.

## Changes
- Added atomic Postgres registration function for push installations.
- Edge Function now uses the RPC rather than direct upsert.
- Registration handles browser endpoint rotation and local installation token regeneration atomically.
- RPC uses SECURITY DEFINER with fixed search_path and service_role-only execution.
- Schedule refresh cancels only pending jobs more than 30 seconds in the future, preserving imminent jobs.
- Schedule upsert uses ignoreDuplicates so existing sent jobs cannot be reset to pending and redelivered.
- Added Node regression tests and lifecycle documentation.
- Updated CI focused test/artifact naming.

## Not configured / not deployed
No Supabase project, secrets, migration, Edge Function, Cron job, real subscription or push delivery deployed. GitHub Pages remains the frontend host. No paid billing or production deployment.

## Validation
CI pending.

## Next
1. Inspect RP-137 CI; fix genuine failures without weakening checks.
2. Package and integrity-check full RP-137 source ZIP.
3. RP-138: create a local backend integration harness to test Supabase Edge Function contracts and Postgres migrations without touching the owner's remote project; add endpoint expiry/retry and opt-out lifecycle tests.
4. Owner creates Supabase Free project, verifies GitHub Pages origin, stores secrets and explicitly authorizes remote deployment.
5. Physical Android/iOS device push acceptance required before production.
