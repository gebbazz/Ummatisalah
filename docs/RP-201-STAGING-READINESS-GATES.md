# RP-201 — staging readiness and approval gates
17 December 2026 | Draft PR #67 | Decision: HOLD live activation

## What is verified
- RP200 matching-head GitHub Actions 49937114594: six jobs passed, including
  browser regression and temporary Wrangler local D1 consent/lease/receipt SQL.
- RP201 new end-to-end Node SQLite/D1-shaped acceptance uses one isolated DB and
  actual synthetic reference adapters (RP192 draft creation/submission, RP193
  independent review, RP194 readiness, RP195 strict read/in-process response,
  RP196 candidate & held snapshot, RP197 jobs, RP198 leases, RP199 receipts,
  RP200 consent). Fictional identity, admin decisions, evidence, source
  provenance, attestations and installation rows are trusted seeds, not real
  onboarding/authentication/consent.
- Seven scenarios: happy path, opt-out/regrant/installation separation/lease
  recovery, replacement release and historical receipt, independent-review
  evidence withdrawal, editor authority withdrawal, protected-identity
  withdrawal, and unavailable DB with fresh recovery. Every authorization
  output remains false (or absent on older private draft-only commands).
- No app runtime edits, no external requests, no network listener, no remote
  databases, no actual subscriptions, real notifications, or provider sync.
  Simulated clock and test interleaving are NOT evidence of distributed
  concurrency, production scheduling or actual device behavior.

## Gate register — all real gates remain blocked / unverified
| Gate | Required evidence | Status |
|---|---|---|
| S1: Resource isolation | Account-owner confirmation of distinct free staging Worker, staging D1 name/UUID, distinct HTTPS frontend/origin; scoped access, no billing upgrade; verify via authorized account tools. | Not verified |
| S2: Runtime separation | Staging-only bindings, no production D1/VAPID/key/origin; disabled cron, push, provider fetch; synthetic seed only; route not exposed publicly; production config diff empty. | Not verified |
| S3: Authentication | Server-side identity verification, issuer/audience/expiry, role and installation ownership, administrator delegation/revocation, independent reviewer and authorizer separation; real threat model and access tests. | Not implemented in staging |
| S4: Mosque identity and source permission | Canonical ID and exact provider ID mapping, official mosque/admin cooperation, consent and permitted use, geographic/timezone verification, documented source authority and attribution. | Awaiting verified evidence |
| S5: Timetable data | Masjidi official docs/key arrangement (never paste secret), exact mosque and normalized timetable payload, dates/timezone/DST, explicit Adhan vs Iqamah vs Friday conventions, missing values, revision/digest/validity, independent comparison with authorized official timetable. Preserve Masjid Al-Iman. | Awaiting provider/evidence |
| S6: Consent and privacy | Approved consent language, real device permission, owner session/enrollment, explicit settings, expiry and retention policy, withdrawal/suppression, minimal data and privacy review. Fictional 30-day lifetime is not policy. | Not approved |
| S7: Delivery safety | Approved due/late/quiet-time rules, actual wall-clock scheduling, distributed lease/fencing and retry idempotence, provider/network failure, rate and capacity tests, safe cancellation/suppression, test-only subscriptions and separate VAPID, explicit no-production-send verification. | Not validated |
| S8: Device acceptance | Separate staged builds, actual iPhone PWA and Android device, desktop browsers, update/version popup, notification presentation and source/time matching, offline Quran and protected mosque regression. | Not performed |
| S9: Change control | Current-head green CI, independent review, migration review/backup and rollback, explicit user approval for named staging scope and separate approval for production/merge. | No deployment/merge approval |

RP188 example is intentionally incomplete. Its structural validator can only
reject an unsafe plan or return structural-check-only; it does not prove actual
resource isolation or authorize deployment. No credentials or production IDs
copied into this register. Do not publish any secrets, real device tokens or
personal data. Confirm through authorized account views only, do not probe
unrelated endpoints. If any gate is unknown, retain HOLD. User's earlier desire
for free staging is not evidence that staging exists or authorization to merge
or activate production/provider integration. Do not create paid resources.

## Next decision / milestone
RP202: read-only staging/configuration evidence review (authorized accessible
repository/config only, no account/session probing or provisioning); specify
missing evidence, verify actual local D1 and next head CI, then design an
explicit, isolated runtime boundary for the synthetic acceptance harness if
necessary. If resource verification requires owner action, request only the
minimum non-secret confirmation. Masjidi remains pending. No Iftar/Taraweeh,
no change to official Al-Iman timings, offline Quran, currently deployed push,
main or GitHub Pages without explicit approval.
