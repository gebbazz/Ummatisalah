-- Synthetic reference overlay only. No publication writer or production
-- migration. Trusted fixture seeds are NOT real consent, evidence or authority.
CREATE TABLE mosque_release_provenance_rp194 (
 provenance_ref TEXT PRIMARY KEY NOT NULL CHECK(length(trim(provenance_ref))>0),
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
 revision_id TEXT NOT NULL REFERENCES mosque_timetable_review(revision_id),
 owner_subject TEXT NOT NULL,
 verifier_subject TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
 source_ref TEXT NOT NULL CHECK(length(trim(source_ref))>0),
 consent_ref TEXT NOT NULL CHECK(length(trim(consent_ref))>0),
 revision_digest TEXT NOT NULL CHECK(length(revision_digest)=64),
 valid_from TEXT NOT NULL,
 valid_through TEXT NOT NULL CHECK(valid_through>=valid_from),
 verified_at TEXT NOT NULL CHECK(datetime(verified_at) IS NOT NULL),
 expires_at TEXT NOT NULL CHECK(datetime(expires_at) IS NOT NULL AND datetime(expires_at)>datetime(verified_at))
);
CREATE TRIGGER mosque_rp194_provenance_no_update BEFORE UPDATE ON mosque_release_provenance_rp194
BEGIN SELECT RAISE(ABORT,'provenance immutable'); END;
CREATE TRIGGER mosque_rp194_provenance_no_delete BEFORE DELETE ON mosque_release_provenance_rp194
BEGIN SELECT RAISE(ABORT,'provenance immutable'); END;
CREATE TABLE mosque_release_provenance_revocation_rp194 (
 provenance_ref TEXT PRIMARY KEY NOT NULL REFERENCES mosque_release_provenance_rp194(provenance_ref),
 reason TEXT NOT NULL CHECK(length(trim(reason))>0),
 revoked_at TEXT NOT NULL CHECK(datetime(revoked_at) IS NOT NULL)
);
CREATE TRIGGER mosque_rp194_provenance_revocation_no_update BEFORE UPDATE ON mosque_release_provenance_revocation_rp194
BEGIN SELECT RAISE(ABORT,'provenance revocation immutable'); END;
CREATE TRIGGER mosque_rp194_provenance_revocation_no_delete BEFORE DELETE ON mosque_release_provenance_revocation_rp194
BEGIN SELECT RAISE(ABORT,'provenance revocation immutable'); END;

-- Exact approved RP193 decision and receipt, current case, owner grant and
-- independent provenance checker. Multiple current cases or provenance
-- records are ambiguous; references do not self-authenticate.
CREATE VIEW mosque_release_current_trust_rp194 AS
 WITH current_cases AS MATERIALIZED (SELECT * FROM mosque_review_case_rp193)
 SELECT pr.provenance_ref,pr.source_ref,pr.consent_ref,pr.verifier_subject,pr.owner_subject,
 pr.valid_from AS source_from,pr.valid_through AS source_through,pr.verified_at,pr.expires_at AS provenance_expires_at,
 c.case_ref,c.reviewer_subject,e.expires_at AS review_evidence_expires_at,c.mosque_id,c.revision_id,c.series_id,c.revision_digest,
 c.timezone,c.valid_from,c.valid_through,c.schedule_json,d.reviewed_at
 FROM current_cases c
 JOIN mosque_review_evidence_rp193 e ON e.case_ref=c.case_ref
 JOIN mosque_timetable_review d ON d.revision_id=c.revision_id AND d.reviewer_subject=c.reviewer_subject AND d.evidence_ref=c.case_ref AND d.outcome='approved'
 JOIN mosque_review_receipt_rp193 rr ON rr.revision_id=c.revision_id AND rr.reviewer_subject=c.reviewer_subject AND rr.case_ref=c.case_ref AND rr.mosque_id=c.mosque_id AND rr.outcome='approved'
 JOIN mosque_timetable_series s ON s.series_id=c.series_id
 JOIN mosque_release_provenance_rp194 pr ON pr.revision_id=c.revision_id AND pr.mosque_id=c.mosque_id AND pr.owner_subject=s.owner_subject AND pr.revision_digest=c.revision_digest
 JOIN mosque_platform_reviewer p ON p.subject_id=pr.verifier_subject
 LEFT JOIN mosque_release_provenance_revocation_rp194 x ON x.provenance_ref=pr.provenance_ref
 WHERE c.outcome='approved' AND p.revoked_at IS NULL AND x.provenance_ref IS NULL
 AND pr.verifier_subject<>s.owner_subject AND pr.verifier_subject<>c.reviewer_subject
 AND NOT EXISTS(SELECT 1 FROM mosque_active_admin_scope b WHERE b.mosque_id=c.mosque_id AND b.subject_id=pr.verifier_subject)
 AND datetime(pr.verified_at)<=datetime('now') AND datetime(pr.expires_at)>datetime('now')
 AND datetime(e.issued_at)<=datetime(d.reviewed_at) AND datetime(e.expires_at)>datetime(d.reviewed_at)
 AND datetime(pr.verified_at)>=datetime(d.reviewed_at)
 AND pr.valid_from>=c.valid_from AND pr.valid_through<=c.valid_through
 AND (SELECT COUNT(*) FROM current_cases q WHERE q.revision_id=c.revision_id AND q.mosque_id=c.mosque_id AND q.reviewer_subject=c.reviewer_subject AND q.outcome=c.outcome)=1;

-- Only latest reviewed revision can be considered for NEW release review.
-- An earlier explicit fixture is separately checked below; newer private
-- drafts do not silently replace it.
CREATE VIEW mosque_release_readiness_rp194 AS
 SELECT t.* FROM mosque_release_current_trust_rp194 t
 JOIN mosque_timetable_revision r ON r.revision_id=t.revision_id
 WHERE NOT EXISTS(SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=r.series_id AND n.revision_no>r.revision_no);

-- Extra distinct release-attestation fixture; deliberately no application
-- insertion path. Old RP186 release fixture alone is never eligible here.
CREATE TABLE mosque_release_attestation_fixture_rp194 (
 release_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_delivery_release_fixture(release_id),
 attestation_ref TEXT UNIQUE NOT NULL CHECK(length(trim(attestation_ref))>0),
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
 revision_id TEXT NOT NULL REFERENCES mosque_timetable_review(revision_id),
 case_ref TEXT NOT NULL REFERENCES mosque_review_evidence_rp193(case_ref),
 provenance_ref TEXT NOT NULL REFERENCES mosque_release_provenance_rp194(provenance_ref),
 revision_digest TEXT NOT NULL CHECK(length(revision_digest)=64),
 authorizer_subject TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
 approved_at TEXT NOT NULL CHECK(datetime(approved_at) IS NOT NULL),
 expires_at TEXT NOT NULL CHECK(datetime(expires_at) IS NOT NULL AND datetime(expires_at)>datetime(approved_at))
);
CREATE TRIGGER mosque_rp194_attestation_no_update BEFORE UPDATE ON mosque_release_attestation_fixture_rp194
BEGIN SELECT RAISE(ABORT,'attestation immutable'); END;
CREATE TRIGGER mosque_rp194_attestation_no_delete BEFORE DELETE ON mosque_release_attestation_fixture_rp194
BEGIN SELECT RAISE(ABORT,'attestation immutable'); END;
CREATE TABLE mosque_release_attestation_revocation_rp194 (
 release_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_release_attestation_fixture_rp194(release_id),
 revoked_at TEXT NOT NULL CHECK(datetime(revoked_at) IS NOT NULL)
);
CREATE TRIGGER mosque_rp194_attestation_revocation_no_update BEFORE UPDATE ON mosque_release_attestation_revocation_rp194
BEGIN SELECT RAISE(ABORT,'attestation revocation immutable'); END;
CREATE TRIGGER mosque_rp194_attestation_revocation_no_delete BEFORE DELETE ON mosque_release_attestation_revocation_rp194
BEGIN SELECT RAISE(ABORT,'attestation revocation immutable'); END;
-- Statement-local materialization bounds SQLite expression depth without
-- caching authorization, skipping checks, or changing row semantics.
CREATE VIEW mosque_release_fixture_gate_rp194 AS
 WITH current_trust AS MATERIALIZED (SELECT * FROM mosque_release_current_trust_rp194),
 legacy_candidates AS MATERIALIZED (SELECT * FROM mosque_delivery_release_candidate)
 SELECT l.*,t.provenance_ref,t.case_ref,a.attestation_ref,t.source_from,t.source_through
 FROM legacy_candidates l
 JOIN mosque_release_attestation_fixture_rp194 a ON a.release_id=l.release_id AND a.mosque_id=l.mosque_id AND a.revision_id=l.revision_id
 JOIN current_trust t ON t.mosque_id=l.mosque_id AND t.revision_id=l.revision_id AND t.case_ref=a.case_ref AND t.provenance_ref=a.provenance_ref
 JOIN mosque_platform_reviewer p ON p.subject_id=a.authorizer_subject
 LEFT JOIN mosque_release_attestation_revocation_rp194 x ON x.release_id=l.release_id
 WHERE a.revision_digest=l.revision_digest AND a.revision_digest=t.revision_digest
 AND a.attestation_ref=l.approval_ref AND t.source_ref=l.source_ref
 AND l.release_from>=t.source_from AND l.release_through<=t.source_through
 AND p.revoked_at IS NULL AND x.release_id IS NULL
 AND a.authorizer_subject<>t.owner_subject AND a.authorizer_subject<>t.reviewer_subject AND a.authorizer_subject<>t.verifier_subject
 AND NOT EXISTS(SELECT 1 FROM mosque_active_admin_scope b WHERE b.mosque_id=l.mosque_id AND b.subject_id=a.authorizer_subject)
 AND datetime(a.approved_at)>=datetime(t.verified_at) AND datetime(a.approved_at)<=datetime(l.released_at)
 -- Reject a new fixture for a revision already superseded when released.
 AND NOT EXISTS(SELECT 1 FROM mosque_timetable_revision r JOIN mosque_timetable_revision n ON n.series_id=r.series_id AND n.revision_no>r.revision_no WHERE r.revision_id=l.revision_id AND julianday(n.created_at)<=julianday(l.released_at))
 AND datetime(a.expires_at)>datetime('now')
 AND datetime(l.expires_at)<=datetime(a.expires_at)
 AND datetime(l.expires_at)<=datetime(t.provenance_expires_at)
 AND datetime(l.expires_at)<=datetime(t.review_evidence_expires_at)
 AND (SELECT COUNT(*) FROM current_trust q WHERE q.mosque_id=l.mosque_id AND q.revision_id=l.revision_id)=1;
