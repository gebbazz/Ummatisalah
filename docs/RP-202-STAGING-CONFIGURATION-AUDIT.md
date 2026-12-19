# RP-202 — read-only staging and configuration audit

Date: 17 December 2026
Repository: https://github.com/gebbazz/Ummatisalah
Branch: `rp-172-cross-device-sync-and-layout-fix`
Pull request: https://github.com/gebbazz/Ummatisalah/pull/67
Audit scope: repository and CI evidence only; no Cloudflare account access, resource probing, provisioning, deployment, secrets, or production writes.

## Result

**HOLD: no separate staging environment is verified.** The checked-in Worker configuration is explicitly the existing production configuration. The repository contains a non-deployable staging example, not a verified or provisioned staging environment.

## Verified repository evidence

1. `cloudflare/wrangler.toml` identifies the existing Worker as `ummahsalah-push-api`, binds the existing production D1 database `ummahsalah-push`, sets the production GitHub Pages origin, and enables a one-minute cron trigger. There is no `[env.staging]` configuration in that file. Do not use this config for staging or local acceptance.
2. `cloudflare/src/index.ts` contains the existing live Worker routes for push subscription, reminder scheduling/dispatch, health and the read-only Masjidi proxy. Its environment contract includes VAPID secrets and an optional Masjidi key. The source has a real scheduled dispatcher; this is not a synthetic-only runtime.
3. `.github/workflows/static.yml` deploys GitHub Pages on pushes to `main` or manual workflow dispatch. It uploads the repository root. There is no separate Pages staging workflow in the inspected workflow directory.
4. `.github/workflows/test.yml` runs validation and test jobs. It does not deploy the Cloudflare Worker. `cloudflare/package.json` includes a Wrangler `deploy` script, but no deploy command was run in this audit.
5. The inspected `.github/workflows` directory contains `static.yml`, `test.yml`, and audio validation workflows; no Cloudflare Worker deployment workflow was present.
6. `cloudflare/design/rp-188-staging-plan.example.json` is deliberately incomplete: staging Worker origin, frontend origin and D1 ID are null. It specifies disabled cron, push and provider modes, separate unconfigured VAPID, synthetic-only data and `approvedForDeployment: false`.
7. `cloudflare/design/rp-188-staging-isolation.mjs` explicitly describes its result as `structural-check-only` and always returns `deploymentAuthorized: false`. A passing structural check cannot prove resource ownership, existence, isolation or approval.
8. `cloudflare/README.md` records earlier owner verification of the existing production Worker, D1, VAPID secret names, health/CORS and a cron invocation (RP-139, 8–9 December 2026). This is historical repository documentation, not a fresh account-level verification of staging.

## CI result

RP-201 commit `57863e80149bc8a6732dacc6705a506258c50511` completed GitHub Actions run 49938235508 successfully: all six jobs passed. The passing jobs included the service-worker/backend suite with the temporary local Wrangler/D1 schema probe, Quran browser regression, Chromium desktop, Firefox desktop, WebKit desktop and WebKit mobile. This verifies the tested commit in CI; it does not verify live Cloudflare resources, actual iOS Safari, physical devices or production delivery.

## What remains unverified

- A distinct staging Worker actually exists and is owned by the account.
- A distinct staging D1 database and UUID actually exist.
- A distinct HTTPS staging frontend origin actually exists.
- Staging bindings do not reference production D1, VAPID secrets, APP_ORIGIN, cron or provider credentials.
- Staging cron, push and provider fetch are disabled at the deployed-resource level.
- The synthetic runtime is not publicly exposed and contains no real installation tokens, user data or provider records.
- Real managed authentication, reviewer provisioning, mosque administrator evidence and consent have not been implemented or validated.
- Masjidi exact target mosque identity, dedicated key and reviewed timetable payload remain outstanding.
- Physical-device acceptance and real notification display remain outstanding.

No Cloudflare connector was available for account-level inspection. No Cloudflare dashboard or endpoint was probed. The exact deployed staging state therefore remains unknown; absence of a staging configuration in this branch is not proof that no resource exists in the account.

## Required owner evidence before any remote staging action

Ask the account owner to confirm through their own Cloudflare dashboard whether a separate staging Worker, D1 database and HTTPS frontend already exist. If they do, provide only the non-secret resource names and origins needed to compare isolation. Do not share API keys, VAPID private keys, installation tokens, device subscription endpoints, personal data or account credentials in chat.

If staging does not exist, prepare a free-plan, isolated design first and obtain explicit approval before creating any resource. Do not upgrade billing. Keep cron, push and provider integration disabled. Use synthetic-only data and distinct bindings. Never copy production secrets or production database IDs into staging.

## Next milestone — RP-203

Build and test a local-only synthetic runtime boundary around the RP-201 acceptance harness. It must use a temporary local D1 database, synthetic identity and data, no real secrets, no network egress, no cron, no push delivery, no provider calls and no public route. Add assertions that fail if production Worker/D1/origin bindings or live delivery paths are accidentally selected. This is a local reference harness only, not deployed staging or live authentication.

## Release constraints

- Keep PR #67 open, draft, unmerged and undeployed.
- Do not change `main`, GitHub Pages, production Worker, production D1, VAPID secrets, live push jobs or official timetable data.
- Preserve the embedded Masjid Al-Iman timetable until a replacement is identity-matched, sourced, reviewed and explicitly accepted.
- Defer Iftar and Taraweeh.
- Do not activate Masjidi before exact mosque identity, provider permission/key, actual payload and independent review are established.
- Do not create paid resources or change billing.
- Continue numbered restore ZIPs and updated master/chronology prompts after each completed milestone.