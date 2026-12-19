# Deployment status

- Development PR #67 is the approved draft, open and unmerged branch. Previous verified RP-209 source SHA: 56648a01e8e99f443ef7df8f98de752e554818b5.
- Candidate application version remains RP172 (2026.12.16-RP172); RP-210 changes only browser recovery source, synthetic regression tests and continuity records. No service worker, manifest, version, database, deployment workflow or timetable change; version alignment remains a separate release gate. Do not mistake restore-point numbers for deployed versions.
- Published app: https://gebbazz.github.io/Ummatisalah/. Exact currently served client/controller build is not independently checked here. Pages workflow deploys on main or explicit manual dispatch; neither is approved.
- Existing RP209 validation: https://github.com/gebbazz/Ummatisalah/actions/runs/50065031175, completed successfully at matching PR head. RP211 CI 50367335516 also succeeded. RP210 matching-head CI 50373265507 succeeded (6/6). Independently resolve RP213 matching-head CI.
- Production Worker/D1/push credentials, routes and schedules unchanged in this milestone. No production probe, merge, dispatch or test push.
- Owner previously provisioned isolated staging D1 and default Hello World Worker. Earlier dashboard observations show separate binding and disabled public/preview routes, but runtime access, data isolation, separate HTTPS origin, auth, synthetic marker and health checks still require owner review. Existing RP204 template deliberately non-deployable; RP208 plan authorization false. See docs/RP-209-PRIVATE-STAGING-ACCESS.md.

- RP213 changes only browser health status and recovery evidence freshness, synthetic tests and continuity records; no runtime version bump, backend route, migration, provider schedule, service worker or production changes.

- RP214 is unpublished: Run 386 at f34b0a90e7973ea861f1d710ce5f763e3c2ba2d7 failed one Node assertion; five browser jobs succeeded. Local correction touches test/continuity docs only relative to that exact head. No remote writes, production checks, deploy or actual push in this continuation. Runtime version remains RP172.

- RP-215 owner authorized draft-only publication of the assertion and continuity/acceptance records. No runtime, service worker, release version or deployment workflow changes. Independently verify current PR and exact-head CI; no physical-device evidence.

- RP-215 matching-head CI Run 387 passed. RP-216 is an unpublished local design reference; unchanged production/app/Worker/migrations/CI config. No network, deployment, remote DB, real push or provider activation. No staging runtime authorization.

- RP-217 owner authorized only draft-branch publication of design reference, tests and continuity. No actual staging entrypoint, authentication, database migration or activation. No production app, Worker, migration or workflow changes.

- RP-218 unpublished local design only. No change to application runtime, production Worker, staging Wrangler template, workflows or registered migrations. No deployment, Access activation, remote SQL, provider, real push or production probe.

- RP-219 authorized draft-only source publication; production and runtime unchanged, no Access-policy activation or remote SQL. Actual staging remains held.
