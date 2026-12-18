# Known issues and open evidence

| Issue | Status / next evidence |
| --- | --- |
| Prayer notifications interrupted after reported iOS 27.3 update | Reactivation reportedly queued 33 reminders; cause, push-service acceptance and actual delivery are unverified. RP-210 local recovery and owner device test pending. |
| Notification banner/layout & update/version visibility | Preserve previous fixes and re-test across physical devices before release. |
| Prayer times mismatch / global mosque search | Keep official embedded Masjid Al-Iman active; verify exact identities and local official schedules before change. |
| Masjidi | GET-only server proxy and provider-neutral design exist, not approved for live frontend/provider schedule activation. Need dedicated API authorization/key, exact mosque ID, provider schema and verified data/cooperation. |
| Canonical mosque/admin/schedule design | RP182–204 reference schemas, authorization, consent, synthetic reminders and staging gates are prototypes, not deployed production authentication or publication. |
| Private staging | Owner dashboard evidence previously established separate resources and disabled routes/triggers; distinct HTTPS frontend, private authentication and runtime identity tests still outstanding. Do not deploy or migrate. |
| Browser regression | RP209 matching-head CI passed after observation correction; physical device and delivery acceptance remain unverified. |
| Continuity | Repository records added; a clean new chat, different authorized account and other provider have not yet been verified. GitHub access and independent backups are necessary fallbacks. |
| Development coordination | Repeated scheduled runs blocked on missing instructions and uncertainty about overlapping writers. Atomic expected-head publication reduces ref races; it is not a distributed lock. |
