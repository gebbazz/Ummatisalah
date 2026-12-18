# Deployment status

- Development PR #67 is the approved draft, open and unmerged branch. Previous verified RP-209 source SHA: 56648a01e8e99f443ef7df8f98de752e554818b5.
- Candidate application version remains RP172 (2026.12.16-RP172); RP-211 changes no runtime, service worker, app manifest, version, database, deployment workflow or timetable. Do not mistake restore-point numbers for deployed versions.
- Published app: https://gebbazz.github.io/Ummatisalah/. Exact currently served client/controller build is not independently checked here. Pages workflow deploys on main or explicit manual dispatch; neither is approved.
- Existing RP209 validation: https://github.com/gebbazz/Ummatisalah/actions/runs/50065031175, completed successfully at matching PR head. Do not treat this as new RP211 CI.
- Production Worker/D1/push credentials, routes and schedules unchanged in this milestone. No production probe, merge, dispatch or test push.
- Owner previously provisioned isolated staging D1 and default Hello World Worker. Earlier dashboard observations show separate binding and disabled public/preview routes, but runtime access, data isolation, separate HTTPS origin, auth, synthetic marker and health checks still require owner review. Existing RP204 template deliberately non-deployable; RP208 plan authorization false. See docs/RP-209-PRIVATE-STAGING-ACCESS.md.
