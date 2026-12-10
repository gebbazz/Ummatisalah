# RP-151 — Local Cloudflare Worker and D1 integration acceptance

## Purpose

Exercise the actual Worker request handlers and a real local D1 database through Wrangler. This complements RP-150's mocked browser lifecycle test and does not use the production Worker or production D1.

## Automated local integration coverage

The CI script `tests/rp-151-local-worker-d1.integration.test.cjs`:

1. Creates an isolated temporary Wrangler persistence directory.
2. Applies the existing D1 migration locally.
3. Starts the actual Worker locally with disposable test-only VAPID variables.
4. Verifies public health and allowed-origin CORS preflight.
5. Verifies an unapproved browser origin is rejected.
6. Retrieves the public VAPID configuration from the local Worker.
7. Rejects malformed installation tokens and unapproved push endpoint hosts.
8. Registers a synthetic push subscription and verifies the installation row is persisted in local D1.
9. Schedules a valid prayer reminder and verifies the job is persisted in local D1.
10. Repeats the same reminder and verifies the database uniqueness constraint prevents a duplicate job.
11. Rejects an unknown prayer name, invalid timezone and reminder outside the permitted eight-day horizon without mutating D1.
12. Unsubscribes and verifies both the installation and its queued reminder are removed from local D1.
13. Verifies an unsubscribed installation cannot schedule more reminders.

## Isolation and safety

- The test uses only local Wrangler/Miniflare state in a fresh temporary directory.
- Synthetic FCM endpoint and subscription keys are test data.
- VAPID values are disposable test-only variables; no private key or production secret is read.
- No request is sent to the production Worker endpoint.
- No production D1 database is accessed or mutated.
- The temporary database is deleted when the test exits.
- The scheduled dispatcher is not invoked; no real push notification can be sent.

## What this does not prove

- Live Cloudflare Worker deployment health or production D1 schema state.
- Real browser push endpoint acceptance or VAPID key compatibility.
- Real Android/iOS notification delivery, closed-app presentation or tap-through.
- Cron timing, queue throughput or real push-service retry behaviour.

Physical-device acceptance remains a separate required step after explicit deployment approval.

## CI

The local integration acceptance runs in the service-worker CI job after Worker TypeScript/dry-run validation and before the complete Node regression suite.
