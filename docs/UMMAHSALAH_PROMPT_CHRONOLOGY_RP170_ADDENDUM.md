# RP-170 chronology addendum — 2026-12-15

- Owner accepted the multi-source global architecture recommendation and asked how mosque administrators will submit and be verified, specifically whether onboarding can be automated rather than manual email correspondence.
- Decision: design a self-service mosque onboarding and management workflow with automated evidence collection and deterministic checks, plus human review for exceptional/ambiguous/high-risk cases. Email verification proves inbox control only, not authority to represent a mosque.
- Created design-only branch rp-170-mosque-admin-verification-design from RP-169B.
- Added docs/RP-170-MOSQUE-ADMIN-VERIFICATION-DESIGN.md covering applicant journey, verification evidence routes, trust tiers, mosque-scoped roles, timetable publication workflow, Ramadan/Iftar/Taraweeh/Eid data types, provider-neutral global source policy, privacy/security controls, phased rollout, acceptance criteria and open decisions.
- No application code, database, authentication, Worker, D1, production settings, secrets or deployment changed. No merge.
- Next: draft PR for review; inspect actual existing auth/admin/data architecture before implementation; confirm privacy/retention decisions and Masjidi endpoint/licensing support; design staging pilot.
