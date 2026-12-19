-- RP-184 isolated SQLite design: load after RP-182; no live migration.
-- Evidence registration is internal only; refs point to private protected cases.
-- No uploaded documents, contact details or bearer tokens belong in these tables.
CREATE TABLE mosque_onboarding_evidence (
  evidence_id TEXT PRIMARY KEY NOT NULL,
  subject_id TEXT NOT NULL CHECK(length(trim(subject_id))>0),
  purpose TEXT NOT NULL CHECK(purpose IN ('existing-mosque','new-listing')),
  target_key TEXT NOT NULL CHECK(length(target_key)>0),
  case_ref TEXT NOT NULL CHECK(length(trim(case_ref))>0),
  consent_version TEXT NOT NULL CHECK(length(trim(consent_version))>0),
  expires_at TEXT NOT NULL CHECK(datetime(expires_at) IS NOT NULL)
);
CREATE TABLE mosque_onboarding_request (
  request_id TEXT PRIMARY KEY NOT NULL,
  subject_id TEXT NOT NULL CHECK(length(trim(subject_id))>0),
  purpose TEXT NOT NULL CHECK(purpose IN ('existing-mosque','new-listing')),
  target_key TEXT NOT NULL CHECK(length(target_key)>0),
  mosque_id TEXT REFERENCES mosque_identity(id),
  proposed_listing_json TEXT,
  requested_role TEXT NOT NULL CHECK(requested_role IN ('schedule-editor','mosque-admin')),
  evidence_id TEXT UNIQUE NOT NULL REFERENCES mosque_onboarding_evidence(evidence_id),
  submitted_at TEXT NOT NULL CHECK(datetime(submitted_at) IS NOT NULL),
  claim_id TEXT UNIQUE REFERENCES mosque_admin_claim(claim_id),
  CHECK((purpose='existing-mosque' AND mosque_id IS NOT NULL AND proposed_listing_json IS NULL AND claim_id IS NOT NULL)
     OR (purpose='new-listing' AND mosque_id IS NULL AND proposed_listing_json IS NOT NULL AND claim_id IS NULL))
);
-- Only one submission per exact subject/purpose/target in this prototype.
-- Reapplication after resolution requires a future, audited revision design.
CREATE UNIQUE INDEX mosque_onboarding_one_request ON mosque_onboarding_request(subject_id,purpose,target_key);
CREATE TRIGGER mosque_onboarding_evidence_matches BEFORE INSERT ON mosque_onboarding_request
WHEN NOT EXISTS (
  SELECT 1 FROM mosque_onboarding_evidence e WHERE e.evidence_id=NEW.evidence_id
    AND e.subject_id=NEW.subject_id AND e.purpose=NEW.purpose AND e.target_key=NEW.target_key
    AND datetime(e.expires_at)>datetime('now')
)
 OR (NEW.purpose='existing-mosque' AND NOT EXISTS(
  SELECT 1 FROM mosque_admin_claim c
  JOIN mosque_onboarding_evidence e ON e.evidence_id=NEW.evidence_id
  WHERE c.claim_id=NEW.claim_id AND c.mosque_id=NEW.mosque_id
    AND c.applicant_subject=NEW.subject_id AND c.requested_role=NEW.requested_role
    AND c.evidence_ref=e.case_ref
 ))
BEGIN SELECT RAISE(ABORT,'evidence or claim binding mismatch'); END;
CREATE TRIGGER mosque_onboarding_request_no_update BEFORE UPDATE ON mosque_onboarding_request
BEGIN SELECT RAISE(ABORT,'request is immutable'); END;
CREATE TRIGGER mosque_onboarding_request_no_delete BEFORE DELETE ON mosque_onboarding_request
BEGIN SELECT RAISE(ABORT,'request is immutable'); END;
CREATE TRIGGER mosque_onboarding_evidence_no_update BEFORE UPDATE ON mosque_onboarding_evidence
BEGIN SELECT RAISE(ABORT,'evidence is immutable'); END;
