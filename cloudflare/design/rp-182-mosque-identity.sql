-- RP-182 prototype: execute only against an isolated test database.
-- Not a migration, no seeds, no live routes. Authenticated server code must own writes.
PRAGMA foreign_keys = ON;

CREATE TABLE mosque_identity (
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=36), -- server-generated UUID
  official_name TEXT NOT NULL CHECK(length(trim(official_name))>0),
  address TEXT NOT NULL CHECK(length(trim(address))>0),
  city TEXT NOT NULL CHECK(length(trim(city))>0),
  country_code TEXT NOT NULL CHECK(country_code GLOB '[A-Z][A-Z]'),
  latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90),
  longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180),
  timezone TEXT NOT NULL CHECK(length(trim(timezone))>0)
);

-- Internal, individually provisioned reviewer subjects, never self-service.
CREATE TABLE mosque_platform_reviewer (
  subject_id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(subject_id))>0),
  revoked_at TEXT
);

-- A candidate identity has no verified authority until independently reviewed.
CREATE TABLE mosque_identity_review (
  mosque_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_identity(id),
  reviewer_id TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
  evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref))>0),
  reviewed_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE TABLE mosque_provider_alias (
  provider TEXT NOT NULL CHECK(provider IN ('local-official','masjidi','openstreetmap','user-submitted')),
  provider_id TEXT NOT NULL CHECK(length(trim(provider_id))>0 AND provider_id=trim(provider_id)),
  mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
  PRIMARY KEY(provider,provider_id),
  CHECK(provider<>'masjidi' OR (provider_id NOT GLOB '*[^0-9]*' AND substr(provider_id,1,1) BETWEEN '1' AND '9'))
);
CREATE TABLE mosque_alias_review (
  provider TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  reviewer_id TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
  evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref))>0),
  reviewed_at TEXT NOT NULL,
  revoked_at TEXT,
  PRIMARY KEY(provider,provider_id),
  FOREIGN KEY(provider,provider_id) REFERENCES mosque_provider_alias(provider,provider_id)
);
CREATE VIEW mosque_reviewed_alias AS
 SELECT a.provider,a.provider_id,a.mosque_id
 FROM mosque_provider_alias a JOIN mosque_alias_review r USING(provider,provider_id)
 JOIN mosque_identity_review i ON i.mosque_id=a.mosque_id
 WHERE r.revoked_at IS NULL AND i.revoked_at IS NULL;

-- Evidence references are opaque references to separately protected case records.
-- A claimant never controls the reviewer, decision, or subject ID from the request body.
CREATE TABLE mosque_admin_claim (
  claim_id TEXT PRIMARY KEY NOT NULL,
  mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
  applicant_subject TEXT NOT NULL CHECK(length(trim(applicant_subject))>0),
  requested_role TEXT NOT NULL CHECK(requested_role IN ('schedule-editor','mosque-admin')),
  evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref))>0),
  submitted_at TEXT NOT NULL
);
CREATE TABLE mosque_admin_decision (
  claim_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_admin_claim(claim_id),
  reviewer_id TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
  outcome TEXT NOT NULL CHECK(outcome IN ('approved','rejected')),
  verified_evidence_ref TEXT NOT NULL CHECK(length(trim(verified_evidence_ref))>0),
  reason TEXT NOT NULL CHECK(length(trim(reason))>0),
  decided_at TEXT NOT NULL,
  expires_at TEXT,
  CHECK((outcome='approved' AND expires_at IS NOT NULL AND datetime(expires_at) IS NOT NULL AND datetime(decided_at) IS NOT NULL AND datetime(expires_at)>datetime(decided_at)) OR (outcome='rejected' AND expires_at IS NULL))
);
CREATE TABLE mosque_admin_revocation (
  claim_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_admin_decision(claim_id),
  reviewer_id TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
  reason TEXT NOT NULL CHECK(length(trim(reason))>0),
  revoked_at TEXT NOT NULL
);
CREATE TRIGGER mosque_identity_review_active_reviewer BEFORE INSERT ON mosque_identity_review
WHEN NOT EXISTS (SELECT 1 FROM mosque_platform_reviewer WHERE subject_id=NEW.reviewer_id AND revoked_at IS NULL)
BEGIN SELECT RAISE(ABORT,'active reviewer required'); END;
CREATE TRIGGER mosque_alias_review_active_identity BEFORE INSERT ON mosque_alias_review
WHEN NOT EXISTS (SELECT 1 FROM mosque_platform_reviewer WHERE subject_id=NEW.reviewer_id AND revoked_at IS NULL)
 OR NOT EXISTS (SELECT 1 FROM mosque_provider_alias a JOIN mosque_identity_review i ON a.mosque_id=i.mosque_id WHERE a.provider=NEW.provider AND a.provider_id=NEW.provider_id AND i.revoked_at IS NULL)
BEGIN SELECT RAISE(ABORT,'active reviewer and reviewed identity required'); END;
CREATE TRIGGER mosque_admin_decision_independent BEFORE INSERT ON mosque_admin_decision
WHEN NOT EXISTS (SELECT 1 FROM mosque_platform_reviewer WHERE subject_id=NEW.reviewer_id AND revoked_at IS NULL)
 OR EXISTS (SELECT 1 FROM mosque_admin_claim WHERE claim_id=NEW.claim_id AND applicant_subject=NEW.reviewer_id)
 OR (NEW.outcome='approved' AND NOT EXISTS (SELECT 1 FROM mosque_admin_claim c JOIN mosque_identity_review i ON c.mosque_id=i.mosque_id WHERE c.claim_id=NEW.claim_id AND i.revoked_at IS NULL))
BEGIN SELECT RAISE(ABORT,'independent active reviewer and reviewed mosque required'); END;
CREATE TRIGGER mosque_admin_revoke_active_reviewer BEFORE INSERT ON mosque_admin_revocation
WHEN NOT EXISTS (SELECT 1 FROM mosque_platform_reviewer WHERE subject_id=NEW.reviewer_id AND revoked_at IS NULL)
BEGIN SELECT RAISE(ABORT,'active reviewer required'); END;
-- Prevent an existing review or scoped decision from being transferred to another applicant or mosque.
CREATE TRIGGER mosque_alias_no_update BEFORE UPDATE ON mosque_provider_alias BEGIN SELECT RAISE(ABORT,'alias is immutable'); END;
CREATE TRIGGER mosque_claim_no_update BEFORE UPDATE ON mosque_admin_claim BEGIN SELECT RAISE(ABORT,'claim is immutable'); END;
CREATE TRIGGER mosque_decision_no_update BEFORE UPDATE ON mosque_admin_decision BEGIN SELECT RAISE(ABORT,'decision is immutable'); END;
CREATE TRIGGER mosque_revocation_no_update BEFORE UPDATE ON mosque_admin_revocation BEGIN SELECT RAISE(ABORT,'revocation is immutable'); END;
CREATE TRIGGER mosque_revocation_no_delete BEFORE DELETE ON mosque_admin_revocation BEGIN SELECT RAISE(ABORT,'revocation is immutable'); END;
-- Scope-only grants; no publication permission. Reads must use authenticated subject + exact mosque.
CREATE VIEW mosque_active_admin_scope AS
 SELECT c.applicant_subject AS subject_id,c.mosque_id,c.requested_role AS role,c.claim_id,d.expires_at
 FROM mosque_admin_claim c JOIN mosque_admin_decision d USING(claim_id)
 JOIN mosque_identity_review i ON i.mosque_id=c.mosque_id
 LEFT JOIN mosque_admin_revocation r USING(claim_id)
 WHERE d.outcome='approved' AND i.revoked_at IS NULL AND r.claim_id IS NULL
 AND datetime(d.decided_at)<=datetime('now') AND datetime(d.expires_at)>datetime('now');
-- This prototype uses immutable records and one-way revocation. Correction/re-review
-- procedures must be designed before deployment; never silently rebind evidence.
CREATE TRIGGER mosque_identity_no_update BEFORE UPDATE ON mosque_identity BEGIN SELECT RAISE(ABORT,'identity revision required'); END;
CREATE TRIGGER mosque_identity_review_revoke_only BEFORE UPDATE ON mosque_identity_review
WHEN OLD.revoked_at IS NOT NULL OR NEW.revoked_at IS NULL OR NEW.mosque_id IS NOT OLD.mosque_id OR NEW.reviewer_id IS NOT OLD.reviewer_id OR NEW.evidence_ref IS NOT OLD.evidence_ref OR NEW.reviewed_at IS NOT OLD.reviewed_at
BEGIN SELECT RAISE(ABORT,'review is immutable except one-way revocation'); END;
CREATE TRIGGER mosque_alias_review_revoke_only BEFORE UPDATE ON mosque_alias_review
WHEN OLD.revoked_at IS NOT NULL OR NEW.revoked_at IS NULL OR NEW.provider IS NOT OLD.provider OR NEW.provider_id IS NOT OLD.provider_id OR NEW.reviewer_id IS NOT OLD.reviewer_id OR NEW.evidence_ref IS NOT OLD.evidence_ref OR NEW.reviewed_at IS NOT OLD.reviewed_at
BEGIN SELECT RAISE(ABORT,'review is immutable except one-way revocation'); END;
CREATE TRIGGER mosque_reviewer_revoke_only BEFORE UPDATE ON mosque_platform_reviewer
WHEN OLD.revoked_at IS NOT NULL OR NEW.revoked_at IS NULL OR NEW.subject_id IS NOT OLD.subject_id
BEGIN SELECT RAISE(ABORT,'reviewer is immutable except one-way revocation'); END;
CREATE TRIGGER mosque_identity_review_no_delete BEFORE DELETE ON mosque_identity_review BEGIN SELECT RAISE(ABORT,'review is immutable'); END;
CREATE TRIGGER mosque_alias_review_no_delete BEFORE DELETE ON mosque_alias_review BEGIN SELECT RAISE(ABORT,'review is immutable'); END;
CREATE TRIGGER mosque_decision_no_delete BEFORE DELETE ON mosque_admin_decision BEGIN SELECT RAISE(ABORT,'decision is immutable'); END;
