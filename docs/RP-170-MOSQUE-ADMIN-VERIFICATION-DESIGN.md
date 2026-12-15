# RP-170 — Self-service mosque administration and verification design

Status: DESIGN SPECIFICATION ONLY — no application code, database, secrets, live service or production configuration changed.
Branch: `rp-170-mosque-admin-verification-design`
Parent: `rp-169b-masjidi-demo-key-verification`

## 1. Product decision

UmmahSalah must not make Masjidi registration a prerequisite for a mosque to appear or be maintained. Masjidi is one optional provider. The platform must support:
- provider-sourced mosque records and schedules;
- mosque-submitted official schedules;
- other provider integrations where rights and quality are established;
- calculated prayer times as a clearly labelled fallback, never represented as mosque-confirmed;
- distinct Adhan and Iqamah values;
- seasonal/community schedules including Ramadan, Iftar, Taraweeh and Eid;
- downloadable calendars from permitted source data or UmmahSalah-generated schedules.

This document specifies a hybrid self-service process: automated evidence collection and checks, risk-based approval, and manual exception review. It does not assert that current UmmahSalah code already implements these features.

## 2. Applicant journey

1. User signs in and chooses “Manage a mosque”.
2. Search existing directory first; claim an existing listing or request a new listing. Duplicate detection uses normalized name, address, country and coordinates; uncertain matches are sent to review.
3. Applicant identifies their role (imam, mosque employee, trustee/committee member, appointed volunteer, other) and submits only necessary contact and affiliation details.
4. Applicant chooses an available verification route and provides evidence.
5. System runs deterministic checks and creates a review case with evidence provenance, timestamps and risk flags.
6. Applicant receives status updates and can respond to a request for additional evidence.
7. Once approved, an administrator role is scoped to that mosque only. No global admin rights are implied.
8. Administrator completes a guided mosque profile and submits schedules.
9. Schedule submissions are validated and previewed. High-impact or low-confidence changes require second-person confirmation or platform review before publication.
10. All changes are versioned and auditable; rollback is available.

## 3. Verification methods and trust levels

Never equate control of an email inbox with legal or organisational authority. Email verification proves inbox control only.

### Evidence routes
A. Official-domain email: send one-time, expiring verification link to an address on a domain independently linked to the mosque. This is supporting evidence, not sufficient by itself for high-trust publishing rights.

B. Website control: prove control of the mosque's official website by publishing a one-time token at a known path or DNS TXT record. Domain association must be independently checked; a newly supplied domain is not automatically trusted.

C. Provider attestation: where Masjidi or another provider exposes an authorised contact/ownership status and permits this use, accept it as supporting evidence. Provider presence alone is not proof of the applicant's authority.

D. Existing trusted directory/partner attestation: an already verified partner organisation may confirm the administrator. Record who attested and when.

E. Manual exception: for mosques without an official domain/email or provider presence, collect a committee authorisation letter or other proportionate evidence and have a reviewer verify it. Provide a non-digital route if required. Do not demand passports or unrelated personal identity documents as a default.

### Trust tiers
- T0 — unclaimed listing: public factual directory data only; no edit rights.
- T1 — contact verified: inbox/phone confirmed; may save a draft claim, cannot publish official schedules.
- T2 — mosque association verified: evidence supports the applicant's relationship to the mosque; may edit profile drafts and submit timetable proposals.
- T3 — publishing administrator: stronger evidence plus approval; may publish routine schedule changes within the mosque scope. Sensitive/high-impact changes may still require second-person approval.
- T4 — platform reviewer: separately authorised UmmahSalah staff role; can approve/reject claims, resolve disputes and revoke access. This role must never be granted through mosque self-registration.

Automated approval is allowed only when independent evidence meets a documented rule for the required tier and no conflict/risk flags exist. All other cases route to a review queue. Do not use an opaque AI-only decision for authority grants. AI may assist extraction/duplicate detection but a deterministic policy and human exception path control the decision.

## 4. Administrator roles and access controls

- Mosque Owner/Primary Administrator: manage mosque profile and invite/remove mosque-scoped administrators.
- Schedule Editor: prepare prayer, Iqamah, Ramadan, Iftar, Taraweeh and Eid schedules; submit for publication.
- Announcements Editor: manage approved events/announcements.
- Read-only Auditor: view records and change history.
- UmmahSalah Platform Reviewer: cross-mosque verification and moderation, granted only through a secure internal process.

Requirements:
- least privilege and mosque-level tenant isolation;
- MFA/passkeys for privileged accounts where supported;
- expiring, single-use invitations;
- at least two administrators encouraged for continuity, not mandatory for small mosques;
- re-verification on ownership transfer, suspicious activity or prolonged inactivity;
- immediate revocation and session/token invalidation;
- immutable audit trail for actor, action, timestamp, before/after version and reason;
- no exposure of private evidence in public APIs or logs.

## 5. Timetable submission and publication

Support structured form entry, CSV template import, PDF/image upload and provider import where available. Uploaded documents are evidence/input; OCR can prefill a draft but must not publish without validation.

Each schedule must record:
- mosque ID and location;
- local timezone (IANA identifier, e.g. Europe/Copenhagen);
- effective start/end dates and calendar year;
- prayer names and Adhan times;
- Iqamah times separately, allowing explicit “not supplied” rather than invented values;
- calculation method and parameters if values are calculated;
- source type, uploader, verification status and source document reference;
- version and publication timestamp.

Validation:
- parse times strictly and reject malformed values;
- validate date coverage, timezone, daylight-saving transitions and duplicate/missing days;
- detect impossible ordering/outliers and sudden large changes;
- compare against prior published version and available independent source;
- show full preview before submission;
- use a second administrator or platform review for first publication, annual timetable replacement, large changes, timezone changes or disputed data;
- permit routine low-risk updates by T3 admins with alerts and rollback;
- never overwrite a verified local official timetable with provider or calculated data automatically.

Status model: Draft → Submitted → Automated checks → (Approved/Needs review/Rejected) → Published → Superseded/Withdrawn. Rejection includes a reason and resubmission path.

## 6. Ramadan and community schedules

Separate data models from ordinary daily Salah/Iqamah:
- Ramadan calendar and daily Iftar/fast-breaking time;
- communal Iftar event details (date, start time, location, optional capacity/booking link);
- Taraweeh schedule (dates, start time, notes, optional imam/programme details);
- Qiyam/last-ten-nights programme if supplied;
- Eid prayer sessions;
- general mosque events and announcements.

Do not infer communal Iftar event time solely from Maghrib. Maghrib can be displayed as the calculated/official fast-breaking time with provenance, while a communal Iftar gathering is a separate event. Taraweeh is never inferred from ordinary Iqamah records. Each seasonal record has its own date range, timezone, source and approval.

## 7. Global coverage and provider-neutral source policy

A mosque can exist in UmmahSalah without appearing in Masjidi. Use provider adapters behind a canonical internal schema. A provider record must be identity-matched to the mosque before linking; never match by name alone.

Proposed precedence per mosque and date:
1. verified mosque-approved official timetable;
2. verified mosque-administered current schedule;
3. trusted provider data, only after identity and freshness checks;
4. calculation-engine output, explicitly labelled calculated.

Do not silently mix sources within one day's timetable. If a fallback is necessary, label each affected value and explain source. Iqamah is never generated by the calculation engine.

Provider records retain provider name, provider ID, retrieval time, licence/terms constraints and mapping version. Provider API absence or limited country coverage must not block direct mosque administration.

## 8. Privacy, security and abuse prevention

- Collect only applicant name, role, contact and evidence necessary for the claim.
- No default collection of passport, national ID, date of birth or unrelated personal documents.
- Restrict evidence access to authorised reviewers; encrypt in transit and at rest; use short-lived signed upload/download URLs.
- Define retention/deletion periods for rejected applications and evidence, subject to legal requirements.
- Rate-limit claims, verification attempts and uploads; malware-scan files; restrict file types/size.
- Detect duplicate claims, conflicting administrators, rapid schedule edits and suspicious account changes.
- Notify existing administrators when a new claim is submitted; provide a dispute/appeal route.
- Require review for conflicting claims; freeze only the disputed edit permissions, not public prayer information.
- Keep public schedule API separate from private admin/evidence APIs.
- Secrets remain server-side; never expose provider credentials in browser code.
- Maintain audit events and security alerts without logging passwords, tokens, full evidence or API keys.

## 9. Automation vs manual workload

Automate:
- directory lookup and duplicate suggestions;
- one-time email verification;
- website/DNS challenge verification;
- form completeness and file validation;
- OCR-assisted draft extraction;
- timetable format, timezone, date coverage and anomaly checks;
- notifications, reminders, audit logging, versioning and rollback;
- low-risk renewal prompts.

Human review remains for:
- no official digital presence;
- conflicting or disputed claims;
- uncertain mosque identity;
- suspicious evidence or unusual activity;
- first publication or major changes when assurance is insufficient;
- appeals and account ownership transfers.

Operational goal: routine cases should not require personal email correspondence with the project owner. Reviewers use a central queue with evidence, clear decision rules and templated responses.

## 10. Phased implementation

Phase 0 — design and legal review: confirm data controller, privacy/retention, terms, roles and source policy.

Phase 1 — foundations: mosque-scoped roles, claim request records, audit log, notifications, review queue. No public self-service publishing yet.

Phase 2 — verification: email/domain/site challenge, provider attestations where permitted, manual exception queue, dispute/appeal.

Phase 3 — timetable workflow: structured editor, CSV import, PDF/image OCR drafts, validation, preview, approval, versioning and rollback.

Phase 4 — Ramadan/community: Iftar, Taraweeh, Eid and events data models and calendar/download outputs.

Phase 5 — pilot: a small set of consenting partner mosques across differing coverage conditions (including one Masjidi-listed and one independent mosque), staging-only, with explicit acceptance criteria.

Phase 6 — gradual rollout: invite-only, then self-service with monitoring and abuse controls.

## 11. Acceptance criteria

- A mosque can request a listing or claim an existing one without contacting the owner by email.
- Duplicate claims are detected and routed safely.
- Inbox verification alone cannot grant publishing authority.
- A verified administrator can only manage their own mosque.
- An independent mosque can onboard without Masjidi.
- A submitted annual timetable is validated and previewed before publication.
- Adhan and Iqamah remain distinct; missing Iqamah stays missing.
- Ramadan Iftar, communal Iftar events, Taraweeh and Eid are separate record types.
- Every published change has provenance, actor, version and rollback.
- Conflicting claims and unusual timetable changes require review.
- No production data or existing Masjid Al-Iman timetable is changed by the pilot.

## 12. Open decisions before implementation

1. Which existing UmmahSalah identity/authentication system will own mosque-admin accounts?
2. Which privacy jurisdiction and retention schedule govern applicants and evidence?
3. Who besides the project owner may be appointed as platform reviewer?
4. Which independent source/website verification rules are acceptable in each pilot country?
5. What exact upload/download and calendar licensing rules apply to provider-supplied PDFs/PNGs?

## Roadmap update

- RP-169A: Masjidi API contract analysis — documented.
- RP-169B: demo key and live directory exploration — ongoing; target mosque not yet matched.
- RP-170: mosque administration and verification — design specification drafted; not implemented.
- RP-171: Ramadan/Iftar/Taraweeh and calendar support — requirements to validate.
- RP-172: maintenance lifecycle — previously prepared; implementation/coverage review remains separate.
- RP-173: automated maintenance and monitoring — planned.
- Production changes/deployment/PR merge: not authorised by this design approval.
