# Exact next action

Milestone: RP-216 — Private staging synthetic marker and health-contract preparation

Gate: before beginning, independently verify RP-215 matching-head CI all six jobs succeeded and verify the full numbered restore manifest. If CI has failed or the head moved, reconcile the regression first. Owner approval is required for RP-216. Source-only design and synthetic local tests; no deploy, real push, remote migration, production probes, paid services, provider activation or production data.

1. Verify draft PR #67 head, owner instructions and automation hold.
2. Prepare private staging marker/health contract: distinct HTTPS origin and staging bindings; fail-closed owner-approved auth; synthetic-only marker; no secrets, credentials, real identities or schedule data in responses. Prove local rejection of production/unknown bindings and unauthorized requests.
3. Write local tests and owner review checklist; do not enable private staging runtime until separately authorized. Keep RP-214 physical-device matrix pending until isolated staging is approved and verified.
4. Preserve official Masjid Al-Iman timetable and all existing app functionality; keep Masjidi authorization/key/docs, exact identity and Salah/Iqamah evidence pending. No unverified timetable activation.
5. Update continuity, validate matching-head CI if owner separately authorizes publication, and generate numbered full-source restore.
