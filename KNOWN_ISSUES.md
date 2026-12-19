# Known issues and open evidence

| Issue | Status / next evidence |
| --- | --- |
| Prayer notifications interrupted after reported iOS 27.3 update | Reactivation reportedly queued 33 reminders; cause, push-service acceptance and actual delivery are unverified. RP-210 source recovery candidate prepared; exact-head CI passed; owner device test pending. Queue count does not prove delivery. |
| Notification banner/layout & update/version visibility | Preserve previous fixes and re-test across physical devices before release. |
| Prayer times mismatch / global mosque search | Keep official embedded Masjid Al-Iman active; verify exact identities and local official schedules before change. |
| Masjidi | GET-only server proxy and provider-neutral design exist, not approved for live frontend/provider schedule activation. Need dedicated API authorization/key, exact mosque ID, provider schema and verified data/cooperation. |
| Canonical mosque/admin/schedule design | RP182–204 reference schemas, authorization, consent, synthetic reminders and staging gates are prototypes, not deployed production authentication or publication. |
| Private staging | Owner dashboard evidence previously established separate resources and disabled routes/triggers; distinct HTTPS frontend, private authentication and runtime identity tests still outstanding. Do not deploy or migrate. |
| Browser regression | RP211 matching-head CI passed; RP210 full local Node suite 328/328 passed, local Chromium unavailable; RP210 matching-head CI passed; RP213 matching CI and physical device delivery acceptance remain unverified. |
| Continuity | Repository-only new-chat transfer passed and owner confirmed; different authorized account and other provider not verified. GitHub access and independent backups are necessary fallbacks. |
| Development coordination | Hourly development paused by explicit owner request; latest recorded run completed. Weekly/monthly read-only reviews remain enabled. Atomic expected-head publication reduces ref races; it is not a distributed lock. |

RP-213 uses in-memory current-session acknowledgements only, expires them after 24 hours and invalidates on identity/settings/consent changes. No delivery telemetry or real notification evidence. UI/browser acceptance pending.
