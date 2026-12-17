# RP-204 — owner-reviewable staging configuration template

Date: 17 December 2026
Repository: https://github.com/gebbazz/Ummatisalah
Branch: `rp-172-cross-device-sync-and-layout-fix`
PR #67 remains draft/open/unmerged.

## Added

- `cloudflare/wrangler.staging.example.toml` is a standalone, deliberately non-deployable example. It has placeholder Worker/D1/origin values, a missing staging-only entry point, `workers_dev = false`, no routes, no cron, and no VAPID or Masjidi secrets.
- `tests/rp-204-staging-template.test.js` checks that the template stays non-deployable, does not contain production Worker/D1/origin values, has no cron/public workers.dev route/secrets, and that the RP188 staging plan remains disabled and unapproved.

## Why it is still blocked

RP202 inspected repository configuration only. No Cloudflare account connector was available, so the existence and ownership of a separate staging Worker, D1 database and HTTPS frontend origin remain unknown. The current `cloudflare/wrangler.toml` is production-bound and must not be used for staging. The example file is not evidence that staging exists and is not a deployable config.

## Owner confirmation required

Please confirm whether a separate staging environment already exists in the Cloudflare account. If it does, provide only these non-secret identifiers: staging Worker name and workers.dev origin, staging D1 database name and UUID, and the separate HTTPS staging frontend origin. Do not share VAPID keys, API keys, installation tokens, subscription endpoints, personal data or account credentials.

If no staging resources exist, a separate free-plan staging design can be prepared, but no resource should be created until the account owner explicitly authorizes that provisioning step. Do not upgrade billing. Keep cron, push and provider integration disabled; use synthetic-only data and distinct bindings.

## Validation and release status

- RP203 matching-head Actions run 49939345593 passed all six jobs, including the temporary local D1 schema probe and full Node regression suite.
- RP204's four template guard tests passed a local Node 22.16 smoke run against a synthetic fixture production config and the RP188 plan.
- RP204 matching-head GitHub Actions run 49940157198 is still in progress at this checkpoint. All five browser/backend jobs except the service-worker job's temporary local D1 schema step have passed; no failure is currently reported.
- No Cloudflare account inspection, provisioning, remote D1 operation, Worker deployment, Pages deployment, secret change, production config edit, timetable change, live push or provider request occurred.

## Next

Once the owner confirms whether the staging resources exist and supplies the non-secret identifiers, replace the placeholders and run the isolation validator. Keep deployment authorization false until a separate explicit deployment approval. If no staging resources exist, first obtain approval for free-plan resource creation; do not silently create them.

Preserve the official Masjid Al-Iman timetable and current production push behavior. Masjidi exact mosque identity/key/payload and mosque cooperation remain pending. Iftar and Taraweeh remain deferred.