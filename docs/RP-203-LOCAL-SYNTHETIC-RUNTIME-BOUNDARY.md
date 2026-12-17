# RP-203 — local-only synthetic runtime boundary

Date: 17 December 2026
Repository: https://github.com/gebbazz/Ummatisalah
Branch: `rp-172-cross-device-sync-and-layout-fix`
PR #67 remains draft/open/unmerged.

## Implemented

- `cloudflare/design/rp-203-local-runtime-boundary.mjs` defines an exact local-only plan with a synthetic Worker name, localhost-only origin, sentinel D1 identity, no cron, no push, no provider, no VAPID, synthetic-only data, no public route, no network capability and deployment authorization permanently false.
- The validator compares the synthetic plan against the checked-in production Wrangler identity and rejects collisions, activation flags, missing fields and unknown fields (including secret-bearing fields).
- The in-process handler accepts only a localhost GET to `/reference/strict-schedule`. It rejects external origins, write paths, provider paths and other methods. Network, cron, push and provider capabilities throw explicit disabled errors.
- `tests/rp-203-local-runtime-boundary.test.js` adds eight boundary tests and statically checks the RP190/RP192–RP200 reference dependency set for explicit outbound network APIs.

## Security and scope limitations

This is a local test boundary and policy guard, not an OS-level network sandbox, live D1 identity attestation, production authentication system, deployed Worker or proof of resource isolation. The `syntheticLocal` and `remote` DB markers are trusted test-harness assertions; they must only wrap a temporary local fixture database. The production Worker source is deliberately excluded from the synthetic allowlist because it contains a scheduled dispatcher, push credentials and Masjidi integration.

RP201's seven end-to-end scenarios remain the composed acceptance baseline. RP203 adds the local route/capability boundary; it does not convert the RP182–RP200 reference adapters into operational services or expose their write/review/consent/job operations over HTTP.

## Validation

RP203 matching-head GitHub Actions run 49939345593 passed all six jobs: service-worker/backend, temporary Wrangler local D1 schema probe, full Node regression suite (including all eight RP203 tests), Quran browser regression, Chromium desktop, Firefox desktop, WebKit desktop and WebKit mobile. The RP203 eight-test boundary suite also passed an isolated Node 22.16 smoke run against a synthetic fixture config. The full CI suite is the repository-level validation; the isolated smoke used stubbed fixture dependencies.

## Not done

- No Cloudflare account access, staging provisioning, remote D1, Worker deployment, Pages deployment or secret changes.
- No production Worker/config changes, live push, provider calls, real consent, user records or mosque timetable changes.
- No merge or PR conversion from draft.

## Next

RP204: use the matching-head CI result to address any boundary/test failures; then prepare an owner-reviewable staging configuration template using only confirmed non-secret staging resource identifiers. Do not create or deploy resources without explicit approval. If staging resources remain unverified, keep all work local-only.

Preserve the official Masjid Al-Iman timetable and existing production push behavior. Masjidi exact mosque ID/key/payload and mosque cooperation remain pending. Iftar and Taraweeh remain deferred.