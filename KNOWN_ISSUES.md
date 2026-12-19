# Known issues and open evidence

| Issue | Status / next evidence |
| --- | --- |
| Prayer notifications interrupted after reported iOS 27.3 update | Reactivation reportedly queued 33 reminders; cause, push-service acceptance and actual delivery are unverified. RP-210 source recovery candidate prepared; exact-head CI passed; owner device test pending. Queue count does not prove delivery. |
| Notification banner/layout & update/version visibility | Preserve previous fixes and re-test across physical devices before release. |
| Prayer times mismatch / global mosque search | Keep official embedded Masjid Al-Iman active; verify exact identities and local official schedules before change. |
| Masjidi | GET-only server proxy and provider-neutral design exist, not approved for live frontend/provider schedule activation. Need dedicated API authorization/key, exact mosque ID, provider schema and verified data/cooperation. |
| Canonical mosque/admin/schedule design | RP182–204 reference schemas, authorization, consent, synthetic reminders and staging gates are prototypes, not deployed production authentication or publication. |
| Private staging | Owner dashboard evidence previously established separate resources and disabled routes/triggers; distinct HTTPS frontend, private authentication and runtime identity tests still outstanding. Do not deploy or migrate. |
| Browser regression | RP211 matching-head CI passed; RP210 full local Node suite 328/328 passed, local Chromium unavailable; RP210 matching-head CI passed; RP213 follow-up Run 386 failed Node static assertion (336/337); all five browser jobs passed. RP214 local correction passes 337/337; exact-head candidate CI and physical delivery remain pending. |
| Continuity | Repository-only new-chat transfer passed and owner confirmed; different authorized account and other provider not verified. GitHub access and independent backups are necessary fallbacks. |
| Development coordination | Hourly development paused by explicit owner request; latest recorded run completed. Weekly/monthly read-only reviews remain enabled. Atomic expected-head publication reduces ref races; it is not a distributed lock. |

RP-213 uses in-memory current-session acknowledgements only, expires them after 24 hours and invalidates on identity/settings/consent changes. No delivery telemetry or real notification evidence. Automated browser regressions passed on the published runtime; physical acceptance pending. Local Chromium unavailable; no device delivery evidence.

RP-215 draft-only correction authorized; CI acceptance must be verified from matching run. Physical delivery and staging/provider gates remain open.

RP-215 Run 387 completed green. RP-216 synthetic local health contract is not real staging auth or physical D1 attestation; fixture check has no deployed entrypoint. Runtime verification, staging access policy, marker creation, provider and physical device gates remain held.

RP-217 authorized for draft-only CI; local marker reference remains not a real staging health/auth mechanism. Exact matching-head CI must be checked before RP-218.

RP-217 green. RP-218 local reference verifies synthetic signatures and marker rehearsal only. Real Access issuer/audience, owner policy, trusted keys/rotation, bounded deadlines/rate, separate origin, physical D1 binding and migration remain gated.

RP-219 source publication authorized; verify matching CI before RP-220. Actual Access and D1 identity, separate origin and physical delivery remain unverified.
