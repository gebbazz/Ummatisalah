-- Synthetic reference overlay only. Real case evidence issuance/verification,
-- retention, auth and publication authority are not provided by this schema.
CREATE TABLE mosque_review_evidence_rp193 (
 case_ref TEXT PRIMARY KEY NOT NULL CHECK(length(trim(case_ref))>0),
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
 revision_id TEXT NOT NULL REFERENCES mosque_timetable_submission(revision_id),
 reviewer_subject TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
 outcome TEXT NOT NULL CHECK(outcome IN ('approved','rejected')),
 revision_digest TEXT NOT NULL CHECK(length(revision_digest)=64),
 issued_at TEXT NOT NULL CHECK(datetime(issued_at) IS NOT NULL),
 expires_at TEXT NOT NULL CHECK(datetime(expires_at) IS NOT NULL AND datetime(expires_at)>datetime(issued_at))
);
CREATE TRIGGER mosque_rp193_evidence_no_update BEFORE UPDATE ON mosque_review_evidence_rp193
BEGIN SELECT RAISE(ABORT,'evidence immutable'); END;
CREATE TRIGGER mosque_rp193_evidence_no_delete BEFORE DELETE ON mosque_review_evidence_rp193
BEGIN SELECT RAISE(ABORT,'evidence immutable'); END;
CREATE TABLE mosque_review_evidence_revocation_rp193 (
 case_ref TEXT PRIMARY KEY NOT NULL REFERENCES mosque_review_evidence_rp193(case_ref),
 revoked_at TEXT NOT NULL CHECK(datetime(revoked_at) IS NOT NULL)
);
CREATE TRIGGER mosque_rp193_revocation_no_update BEFORE UPDATE ON mosque_review_evidence_revocation_rp193
BEGIN SELECT RAISE(ABORT,'revocation immutable'); END;
CREATE TRIGGER mosque_rp193_revocation_no_delete BEFORE DELETE ON mosque_review_evidence_revocation_rp193
BEGIN SELECT RAISE(ABORT,'revocation immutable'); END;
-- Historic case access requires current reviewer, evidence and owner's eligible
-- grant. New decisions additionally require latest, unreviewed submission.
CREATE VIEW mosque_review_case_rp193 AS
 SELECT e.case_ref,e.mosque_id,e.revision_id,e.reviewer_subject,e.outcome,e.revision_digest,
 r.series_id,r.timezone,r.valid_from,r.valid_through,r.schedule_json
 FROM mosque_review_evidence_rp193 e
 JOIN mosque_timetable_submission u ON u.revision_id=e.revision_id
 JOIN mosque_timetable_revision r ON r.revision_id=e.revision_id
 JOIN mosque_timetable_series s ON s.series_id=r.series_id AND s.mosque_id=e.mosque_id
 JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
 JOIN mosque_platform_reviewer p ON p.subject_id=e.reviewer_subject
 LEFT JOIN mosque_review_evidence_revocation_rp193 x ON x.case_ref=e.case_ref
 WHERE p.revoked_at IS NULL AND x.case_ref IS NULL
 AND e.reviewer_subject<>s.owner_subject AND e.reviewer_subject<>u.submitter_subject
 AND s.owner_subject=u.submitter_subject
 AND datetime(e.issued_at)<=datetime('now') AND datetime(e.expires_at)>datetime('now')
 AND NOT EXISTS(SELECT 1 FROM mosque_active_admin_scope b WHERE b.subject_id=e.reviewer_subject AND b.mosque_id=e.mosque_id);

CREATE TABLE mosque_review_receipt_rp193 (
 reviewer_subject TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
 request_id TEXT NOT NULL,
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
 revision_id TEXT NOT NULL REFERENCES mosque_timetable_review(revision_id),
 case_ref TEXT NOT NULL REFERENCES mosque_review_evidence_rp193(case_ref),
 outcome TEXT NOT NULL CHECK(outcome IN ('approved','rejected')),
 request_digest TEXT NOT NULL CHECK(length(request_digest)=64),
 created_at TEXT NOT NULL CHECK(datetime(created_at) IS NOT NULL),
 PRIMARY KEY(reviewer_subject,request_id)
);
CREATE TRIGGER mosque_rp193_receipt_no_update BEFORE UPDATE ON mosque_review_receipt_rp193
BEGIN SELECT RAISE(ABORT,'review receipt immutable'); END;
CREATE TRIGGER mosque_rp193_receipt_no_delete BEFORE DELETE ON mosque_review_receipt_rp193
BEGIN SELECT RAISE(ABORT,'review receipt immutable'); END;
CREATE TABLE mosque_review_command_rp193 (
 reviewer_subject TEXT NOT NULL,
 request_id TEXT NOT NULL,
 mosque_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 case_ref TEXT NOT NULL,
 outcome TEXT NOT NULL CHECK(outcome IN ('approved','rejected')),
 revision_digest TEXT NOT NULL CHECK(length(revision_digest)=64),
 request_digest TEXT NOT NULL CHECK(length(request_digest)=64),
 reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
 PRIMARY KEY(reviewer_subject,request_id)
);
-- This guard is scoped to the exact preassigned trusted evidence. A direct DB
-- caller is not authenticated by SQL; only trusted reference code has access.
CREATE TRIGGER mosque_rp193_command_eligible BEFORE INSERT ON mosque_review_command_rp193
WHEN (SELECT COUNT(*) FROM mosque_review_case_rp193 c WHERE c.revision_id=NEW.revision_id AND c.mosque_id=NEW.mosque_id AND c.reviewer_subject=NEW.reviewer_subject AND c.outcome=NEW.outcome)<>1
 OR NOT EXISTS(SELECT 1 FROM mosque_review_case_rp193 c WHERE c.case_ref=NEW.case_ref AND c.revision_id=NEW.revision_id AND c.mosque_id=NEW.mosque_id AND c.reviewer_subject=NEW.reviewer_subject AND c.outcome=NEW.outcome AND c.revision_digest=NEW.revision_digest
 AND NOT EXISTS(SELECT 1 FROM mosque_timetable_revision n JOIN mosque_timetable_revision r ON r.revision_id=c.revision_id WHERE n.series_id=r.series_id AND n.revision_no>r.revision_no)
 AND NOT EXISTS(SELECT 1 FROM mosque_timetable_review d WHERE d.revision_id=c.revision_id))
 OR EXISTS(SELECT 1 FROM mosque_review_receipt_rp193 p WHERE p.reviewer_subject=NEW.reviewer_subject AND p.request_id=NEW.request_id)
BEGIN SELECT RAISE(ABORT,'eligible independent evidence and latest pending revision required'); END;
-- Defense in depth: direct insertion into old review table must be covered by
-- the currently executing exact command and eligible case.
CREATE TRIGGER mosque_rp193_review_scope BEFORE INSERT ON mosque_timetable_review
WHEN NOT EXISTS(
 SELECT 1 FROM mosque_review_command_rp193 w JOIN mosque_review_case_rp193 c ON c.case_ref=w.case_ref
 WHERE w.revision_id=NEW.revision_id AND w.reviewer_subject=NEW.reviewer_subject
 AND w.outcome=NEW.outcome AND w.reason=NEW.reason AND w.case_ref=NEW.evidence_ref
 AND c.revision_id=w.revision_id AND c.mosque_id=w.mosque_id AND c.reviewer_subject=w.reviewer_subject AND c.outcome=w.outcome AND c.revision_digest=w.revision_digest
)
BEGIN SELECT RAISE(ABORT,'eligible review command required'); END;

CREATE TRIGGER mosque_rp193_execute_command AFTER INSERT ON mosque_review_command_rp193
BEGIN
 INSERT INTO mosque_timetable_review(revision_id,reviewer_subject,outcome,evidence_ref,reason,reviewed_at)
 VALUES(NEW.revision_id,NEW.reviewer_subject,NEW.outcome,NEW.case_ref,NEW.reason,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
 INSERT INTO mosque_review_receipt_rp193(reviewer_subject,request_id,mosque_id,revision_id,case_ref,outcome,request_digest,created_at)
 VALUES(NEW.reviewer_subject,NEW.request_id,NEW.mosque_id,NEW.revision_id,NEW.case_ref,NEW.outcome,NEW.request_digest,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
 DELETE FROM mosque_review_command_rp193 WHERE reviewer_subject=NEW.reviewer_subject AND request_id=NEW.request_id;
END;
