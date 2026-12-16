# RP-182 — Canonical mosque identity and administrator verification foundation

Status: isolated schema prototype and regression tests; not deployed, not a production migration.
Baseline: PR #67, branch `rp-172-cross-device-sync-and-layout-fix`, commit `d121e6faad5e3a22aaa33088b6750ecb3a1d49e5`.

## Design implemented
- Server-issued canonical UUID, full name/address/country/coordinates/timezone; similar names never imply equivalence.
- Exact, provider-scoped unique aliases, with separate identity and alias review records. A pending alias is not a verified match. Masjidi IDs are canonical positive digit strings, not guessed. The existing `al-iman-cphs` ID remains untouched.
- Independent mosques need no provider alias. Claim applicant is an authenticated subject (future server adapter); role is restricted to mosque-admin or schedule-editor. Reviewer is separately provisioned, active and cannot approve their own claim.
- Decisions bind the claim's exact mosque and applicant; approved scope expires and can be revoked. Revoking canonical identity removes active alias and role visibility. Evidence refs are opaque; no evidence stored in this fixture.
- The scope view is not a publication authorization mechanism. No timetable submission or publication route exists. No provider synchronization is enabled.

## Server-side implementation gates
The SQL under `cloudflare/design/` is intentionally NOT under `cloudflare/migrations/`. It must not be applied to staging or production as-is. SQLite tests exercise relational invariants only; **they do not establish identity authentication, evidence authenticity, D1 compatibility, or secure API operation**.

Before integration: choose an approved identity service, validate issuer/audience/session expiry and MFA for privileged reviewers, derive subject server-side, independently establish mosque authority, validate canonical UUID/address/coordinates/IANA timezone/date inputs, and use parameterized database statements. Reject unknown fields including caller-provided verification/reviewer flags. Require active trusted reviewer on every sensitive mutation; reviewer provisioning and revocation require a separate privileged process. Recheck exact mosque scope on every action, not merely at login. Use globally unique issuer-bound subject IDs. Avoid exposing case references in public APIs. Require independent review of all initial timetable submissions and a separate reviewed publication revision. Validate evidence access, privacy, retention, audit, disputes, corrections and re-review before any migration. Prototype identity/reviews are immutable; supported correction and re-verification flows remain to be designed. Production D1 migration and transactional behavior must be independently validated. Database constraints are defense in depth; database writer permissions are critical. Do not enable any live endpoint or publish timetable data until all gates pass.

## Acceptance tests
Run `node --test tests/rp-182-mosque-identity.test.js` on Node 22.13+ or 24. Synthetic SQLite in-memory database only; automatically picked up by existing Node regression glob. Tests cover same-name separation, cross-provider mapping, pending aliases, invalid and duplicate aliases, independent reviewer, cross-mosque scope, rejection, expiration, revocation and attempted scope transfer. No real mosque identifiers or credentials are seeded.

## Next milestone RP-183
Design and test the server authentication/authorization boundary and authoritative schedule eligibility policy. Ensure fresh unverified cache candidates cannot supply active Adhan or Iqamah, while retaining the embedded official Masjid Al-Iman timetable and clearly labelled calculated fallback. Review existing browser and schedule-cache fixtures before changing behavior. Masjidi dedicated key, exact identity and verified payload still outstanding. Iftar/Taraweeh remain deferred. No merge or deployment without explicit approval.
