-- Isolated synthetic overlay after RP191. NOT a deployable migration.
-- One command statement atomically performs mutation and writes receipt; any
-- constraint or trigger error rolls back the entire statement.
CREATE TABLE mosque_draft_receipt_rp192 (
 subject_id TEXT NOT NULL,
 request_id TEXT NOT NULL,
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
 operation TEXT NOT NULL CHECK(operation IN ('create','submit')),
 request_digest TEXT NOT NULL CHECK(length(request_digest)=64),
 series_id TEXT NOT NULL REFERENCES mosque_timetable_series(series_id),
 revision_id TEXT NOT NULL REFERENCES mosque_timetable_revision(revision_id),
 created_at TEXT NOT NULL CHECK(datetime(created_at) IS NOT NULL),
 PRIMARY KEY(subject_id,request_id)
);
CREATE TRIGGER mosque_rp192_receipt_no_update BEFORE UPDATE ON mosque_draft_receipt_rp192
BEGIN SELECT RAISE(ABORT,'receipt immutable'); END;
CREATE TRIGGER mosque_rp192_receipt_no_delete BEFORE DELETE ON mosque_draft_receipt_rp192
BEGIN SELECT RAISE(ABORT,'receipt immutable'); END;

-- Command rows are consumed within the same statement; no persistent duplicate
-- schedule payload is retained in the logical receipt table. This is not a
-- physical data erasure/retention guarantee. Only trusted server-side code may
-- write either table; triggers cannot authenticate arbitrary DB callers.
CREATE TABLE mosque_draft_command_rp192 (
 subject_id TEXT NOT NULL,
 request_id TEXT NOT NULL,
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
 operation TEXT NOT NULL CHECK(operation IN ('create','submit')),
 request_digest TEXT NOT NULL CHECK(length(request_digest)=64),
 series_id TEXT NOT NULL,
 revision_id TEXT NOT NULL,
 timezone TEXT,
 valid_from TEXT,
 valid_through TEXT,
 schedule_json TEXT,
 PRIMARY KEY(subject_id,request_id),
 CHECK((operation='create' AND timezone IS NOT NULL AND valid_from IS NOT NULL AND valid_through IS NOT NULL AND schedule_json IS NOT NULL)
    OR (operation='submit' AND timezone IS NULL AND valid_from IS NULL AND valid_through IS NULL AND schedule_json IS NULL))
);
CREATE TRIGGER mosque_rp192_command_eligible BEFORE INSERT ON mosque_draft_command_rp192
WHEN NOT EXISTS(SELECT 1 FROM mosque_draft_write_scope_rp191 a WHERE a.subject_id=NEW.subject_id AND a.mosque_id=NEW.mosque_id)
 OR EXISTS(SELECT 1 FROM mosque_draft_receipt_rp192 p WHERE p.subject_id=NEW.subject_id AND p.request_id=NEW.request_id)
 OR (NEW.operation='create' AND NOT EXISTS(SELECT 1 FROM mosque_identity i WHERE i.id=NEW.mosque_id AND i.timezone=NEW.timezone))
 OR (NEW.operation='submit' AND NOT EXISTS(
  SELECT 1 FROM mosque_timetable_revision r JOIN mosque_timetable_series s USING(series_id)
  WHERE r.revision_id=NEW.revision_id AND s.series_id=NEW.series_id AND s.mosque_id=NEW.mosque_id AND s.owner_subject=NEW.subject_id
   AND NOT EXISTS(SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=s.series_id AND n.revision_no>r.revision_no)
   AND NOT EXISTS(SELECT 1 FROM mosque_timetable_submission u WHERE u.revision_id=r.revision_id)
 ))
BEGIN SELECT RAISE(ABORT,'eligible request and unused receipt key required'); END;

CREATE TRIGGER mosque_rp192_execute_command AFTER INSERT ON mosque_draft_command_rp192
BEGIN
 INSERT INTO mosque_timetable_series(series_id,mosque_id,owner_subject,created_at)
 SELECT NEW.series_id,NEW.mosque_id,NEW.subject_id,strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE NEW.operation='create';
 INSERT INTO mosque_timetable_revision(revision_id,series_id,revision_no,predecessor_id,timezone,valid_from,valid_through,schedule_json,created_at)
 SELECT NEW.revision_id,NEW.series_id,1,NULL,NEW.timezone,NEW.valid_from,NEW.valid_through,NEW.schedule_json,strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE NEW.operation='create';
 INSERT INTO mosque_timetable_submission(revision_id,submitter_subject,submitted_at)
 SELECT NEW.revision_id,NEW.subject_id,strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE NEW.operation='submit';
 INSERT INTO mosque_draft_receipt_rp192(subject_id,request_id,mosque_id,operation,request_digest,series_id,revision_id,created_at)
 VALUES(NEW.subject_id,NEW.request_id,NEW.mosque_id,NEW.operation,NEW.request_digest,NEW.series_id,NEW.revision_id,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
 DELETE FROM mosque_draft_command_rp192 WHERE subject_id=NEW.subject_id AND request_id=NEW.request_id;
END;
