-- Isolated SQLite reference after RP-182. NOT a D1 migration.
-- No publication table or active schedule view exists here.
CREATE TABLE mosque_timetable_series (
  series_id TEXT PRIMARY KEY NOT NULL,
  mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
  owner_subject TEXT NOT NULL CHECK(length(trim(owner_subject))>0),
  created_at TEXT NOT NULL CHECK(datetime(created_at) IS NOT NULL)
);
CREATE TABLE mosque_timetable_revision (
  revision_id TEXT PRIMARY KEY NOT NULL,
  series_id TEXT NOT NULL REFERENCES mosque_timetable_series(series_id),
  revision_no INTEGER NOT NULL CHECK(revision_no>0),
  predecessor_id TEXT UNIQUE REFERENCES mosque_timetable_revision(revision_id),
  timezone TEXT NOT NULL CHECK(length(trim(timezone))>0),
  valid_from TEXT NOT NULL,
  valid_through TEXT NOT NULL CHECK(valid_through>=valid_from),
  schedule_json TEXT NOT NULL,
  created_at TEXT NOT NULL CHECK(datetime(created_at) IS NOT NULL),
  UNIQUE(series_id,revision_no),
  CHECK((revision_no=1 AND predecessor_id IS NULL) OR (revision_no>1 AND predecessor_id IS NOT NULL))
);
CREATE TRIGGER mosque_timetable_predecessor_matches BEFORE INSERT ON mosque_timetable_revision
WHEN NEW.revision_no>1 AND NOT EXISTS (
  SELECT 1 FROM mosque_timetable_revision p
  WHERE p.revision_id=NEW.predecessor_id AND p.series_id=NEW.series_id AND p.revision_no=NEW.revision_no-1
)
BEGIN SELECT RAISE(ABORT,'revision predecessor mismatch'); END;
CREATE TABLE mosque_timetable_submission (
  revision_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_timetable_revision(revision_id),
  submitter_subject TEXT NOT NULL,
  submitted_at TEXT NOT NULL CHECK(datetime(submitted_at) IS NOT NULL)
);
CREATE TABLE mosque_timetable_review (
  revision_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_timetable_submission(revision_id),
  reviewer_subject TEXT NOT NULL REFERENCES mosque_platform_reviewer(subject_id),
  outcome TEXT NOT NULL CHECK(outcome IN ('approved','rejected')),
  evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref))>0),
  reason TEXT NOT NULL CHECK(length(trim(reason))>0),
  reviewed_at TEXT NOT NULL CHECK(datetime(reviewed_at) IS NOT NULL)
);
CREATE TRIGGER mosque_timetable_submission_scope BEFORE INSERT ON mosque_timetable_submission
WHEN NOT EXISTS (
  SELECT 1 FROM mosque_timetable_revision r JOIN mosque_timetable_series s USING(series_id)
    JOIN mosque_active_admin_scope a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
  WHERE r.revision_id=NEW.revision_id AND s.owner_subject=NEW.submitter_subject
    AND NOT EXISTS (SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=r.series_id AND n.revision_no>r.revision_no)
)
BEGIN SELECT RAISE(ABORT,'active owner scope and latest revision required'); END;
CREATE TRIGGER mosque_timetable_review_scope BEFORE INSERT ON mosque_timetable_review
WHEN NOT EXISTS (
  SELECT 1 FROM mosque_platform_reviewer p JOIN mosque_timetable_submission u ON u.revision_id=NEW.revision_id
    JOIN mosque_timetable_revision r ON r.revision_id=u.revision_id JOIN mosque_timetable_series s USING(series_id)
    JOIN mosque_active_admin_scope a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
  WHERE p.subject_id=NEW.reviewer_subject AND p.revoked_at IS NULL AND p.subject_id<>u.submitter_subject
    AND NOT EXISTS(SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=r.series_id AND n.revision_no>r.revision_no)
)
BEGIN SELECT RAISE(ABORT,'independent active reviewer, latest revision and active owner scope required'); END;
CREATE TRIGGER mosque_timetable_series_no_update BEFORE UPDATE ON mosque_timetable_series BEGIN SELECT RAISE(ABORT,'series immutable'); END;
CREATE TRIGGER mosque_timetable_revision_no_update BEFORE UPDATE ON mosque_timetable_revision BEGIN SELECT RAISE(ABORT,'revision immutable'); END;
CREATE TRIGGER mosque_timetable_revision_no_delete BEFORE DELETE ON mosque_timetable_revision BEGIN SELECT RAISE(ABORT,'revision immutable'); END;
CREATE TRIGGER mosque_timetable_submission_no_update BEFORE UPDATE ON mosque_timetable_submission BEGIN SELECT RAISE(ABORT,'submission immutable'); END;
CREATE TRIGGER mosque_timetable_submission_no_delete BEFORE DELETE ON mosque_timetable_submission BEGIN SELECT RAISE(ABORT,'submission immutable'); END;
CREATE TRIGGER mosque_timetable_review_no_update BEFORE UPDATE ON mosque_timetable_review BEGIN SELECT RAISE(ABORT,'review immutable'); END;
CREATE TRIGGER mosque_timetable_review_no_delete BEFORE DELETE ON mosque_timetable_review BEGIN SELECT RAISE(ABORT,'review immutable'); END;
CREATE VIEW mosque_timetable_revision_status AS
 SELECT r.revision_id,r.series_id,r.revision_no,s.mosque_id,s.owner_subject,
 CASE WHEN EXISTS(SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=r.series_id AND n.revision_no>r.revision_no) THEN 'superseded'
      WHEN d.outcome='approved' THEN 'review-approved-unpublished'
      WHEN d.outcome='rejected' THEN 'review-rejected'
      WHEN u.revision_id IS NOT NULL THEN 'pending-review' ELSE 'draft' END AS status
 FROM mosque_timetable_revision r JOIN mosque_timetable_series s USING(series_id)
 LEFT JOIN mosque_timetable_submission u USING(revision_id)
 LEFT JOIN mosque_timetable_review d USING(revision_id);
CREATE TRIGGER mosque_timetable_revision_scope BEFORE INSERT ON mosque_timetable_revision
WHEN NOT EXISTS(
 SELECT 1 FROM mosque_timetable_series s JOIN mosque_identity i ON i.id=s.mosque_id
 JOIN mosque_active_admin_scope a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
 WHERE s.series_id=NEW.series_id AND i.timezone=NEW.timezone
)
BEGIN SELECT RAISE(ABORT,'active owner scope and canonical timezone required'); END;
