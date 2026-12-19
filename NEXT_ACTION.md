# Exact next action

Milestone: RP-220 — Owner-reviewed private staging readiness and activation gate checklist

Gate: verify RP-219 exact-head CI six jobs green and full numbered restore. Owner GO required. Owner-guided readiness checklist and local review only; no actual Access-policy activation, Worker deployment, remote SQL/migration, provider activation, real push, production changes or production probes.

1. Review RP-208 historical staging inventory and RP-216/RP-218 local references. Prepare actionable owner checklist for confirming exact staging Worker, DB main/preview binding/UUID and free-plan limits; separate approved HTTPS origin; no public fallback, production credentials, triggers or Git deployments. Do not collect secrets in chat or repository; record only redacted evidence.
2. Identify actual Access issuer/application audience and trusted key/rotation approach, owner-only policy, route coverage and denial acceptance, bounded timeouts/rate limits, distinct staging-only migration configuration and preflight/rollback requirements. Owner approves each activation separately; do not modify dashboard or run remote SQL.
3. Record blockers and next specific owner decision, including physical-device matrix and verified Masjid Al-Iman and Masjidi cooperation gates. No unverified schedules or provider calls.
4. Update continuation and create numbered full-source restore. Hourly paused; weekly/monthly reviews unchanged.
