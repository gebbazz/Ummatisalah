# RP209 private staging access review — HOLD

RP208 service-worker and four other jobs passed (five of six total). The WebKit desktop schedule/cache checks and online PWA checks passed, but the offline controller snapshot arrived incomplete. RP209 uses a bounded direct by-value observation, retains exact activated script/controller/title and transport/recovery assertions, and adds focused tests; this is a test harness correction, not a proven browser fix until matching-head CI.

## Proposed architecture, not deployed

Prefer a single isolated HTTPS staging origin serving the test UI and synthetic-only API from the dedicated staging Worker, avoiding production origin, storage, service worker, subscriptions and cross-origin cookie dependencies. A same-origin Worker-hosted UI is a candidate, not a configured frontend. No production app copy or production service worker installation. Keep both public URL switches off until owner explicitly authorizes a verified access plan; do not enable previews, custom routes, Git builds or paid services.

Use an owner-only Cloudflare Access policy for the staging hostname if the account's free-plan access configuration supports it; verify terms and no billing changes before activation. Never use account-wide policies affecting production. Access must cover every route including static assets; the separate Worker must reject absent authorization and validate trusted identity, issuer/audience, expiry, and owner scope before reading D1. Use supported authenticated Worker context only where applicable; for static asset/router limitations use validated JWT via a reviewed implementation. Mere Origin, IP, or header presence is not authentication. Never log tokens or personal data. Fail closed if policy or validation is unavailable. No login implementation or access policy configured in RP209.

Official references:
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/changelog/post/2025-10-03-one-click-access-for-workers/

## Staging runtime and D1 gate

A later separate staging entrypoint starts with a read-only, authenticated test-only health contract and no production imports, no outbound provider calls, push or cron. A separate synthetic SQL migration directory is required (not production migrations); first independently verify staging binding UUID via dashboard, require explicit migration approval, use an isolated test marker in the empty staging DB with exact expected schema/digest, then read only and fail closed on absence or discrepancy. A marker is defense in depth, not proof of binding identity. No remote SQL or marker creation in RP209. Later private acceptance must demonstrate anonymous denial, wrong audience/issuer rejection, exact owner access, no unintended routes, production untouched, fixture-only data and no actual notification dispatch. Clear test browser state after testing; keep no real personal records in staging.

RP204 example remains non-deployable, RP208 authorization false and origin null. No source runtime integration, remote invocation or deploy. Next: matching-head CI, local-only synthetic marker/health design and owner review of access plan. No production merge/deployment or provider activation.
