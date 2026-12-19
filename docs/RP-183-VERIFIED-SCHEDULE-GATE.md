# RP-183 — Verified schedule eligibility and administrator authorization boundary
Date: 16 December 2026
Baseline: RP-182 commit da0ef2e89c491138637f280553dcb21b0491d226. RP-182 GitHub Actions run 49892445516 succeeded.

## Implemented in draft branch
- The frontend no longer activates any v1 browser-cached mosque timetable, even if its provenance claims verification or an official source. Local storage is not an authoritative server publication channel.
- Matching cached records remain inactive without deletion; status explains why their Adhan and Iqamah were not used. Both online and offline use the existing calculated fallback where there is no embedded official day. Existing calculation-method and local offset behavior is unchanged; fallback is not a verified timetable.
- The entire embedded Al-Iman timetable is unchanged and retains first priority; local test confirms Fajr 06:10 / Iqamah 06:20 on 13 December 2026, even with competing cached data.
- All existing consumers of getPrayerScheduleForDate receive the same protected source selection; no independent provider activation, push backend changes, or production sync added. Full unified publication and push validation are later milestones.
- Server-side authorization contract in cloudflare/design/rp-183-admin-authorization.mjs requires a server-authenticated principal and exact current mosque scope from the authoritative database. Only draft editing/submission actions are allowlisted; no publish/grant-reviewer permission. Recheck each operation; failure defaults to denial. The integration adapter, cryptographic auth/session verification, actual authorizer routing, atomic mutation and draft ownership checks are NOT implemented; do not expose it as an endpoint.
- The authorization contract uses synthetic SQLite fixtures and explicitly injected test-only authentication. No real user identity or evidence has been verified in this step.

## Validation
Existing Node regression tests (RP-156, RP-162) and new RP-183 tests were run locally. The browser test fixture now checks the calculated fallback against an unseeded control for fresh/stale, online/offline, provider/local-official/mosque-authorized and claimed verification; the official source must beat a competing cache. Local browser execution blocked by missing Chromium binary; GitHub Actions is required for real browser evidence. Candidate metadata remains RP172 until a approved release is prepared, no deployment.

## Next steps
RP-184: decide identity service and reviewer provisioning/retention workflow, design claim onboarding and staging-only authentication integration with consent and scoped authority. Before activating provider sync: confirm dedicated Masjidi key and exact target identity, capture reviewed payload, implement authoritative schedule revisions and verification, and design authenticated offline caching with expiry/revocation handling. Audit every consumer including downloads and push scheduling. Preserve official Al-Iman until explicitly accepted replacement; Iftar/Taraweeh remain deferred. No production Worker/D1/secrets modifications, merge, or deployment.
