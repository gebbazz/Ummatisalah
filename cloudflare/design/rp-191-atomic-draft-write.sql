-- Synthetic local reference overlay after RP-182/185/186; NOT a migration.
-- No live route, publication, evidence store, or authentication implementation.
-- Owner's exact grant is eligible only if unique and both reviewers remain active.
CREATE VIEW mosque_draft_write_scope_rp191 AS
 SELECT a.subject_id,a.mosque_id
 FROM mosque_active_admin_scope a
 JOIN mosque_admin_decision d ON d.claim_id=a.claim_id
 JOIN mosque_platform_reviewer p ON p.subject_id=d.reviewer_id
 JOIN mosque_identity_review i ON i.mosque_id=a.mosque_id
 JOIN mosque_platform_reviewer q ON q.subject_id=i.reviewer_id
 LEFT JOIN mosque_delivery_protected_identity z ON z.mosque_id=a.mosque_id
 WHERE p.revoked_at IS NULL AND q.revoked_at IS NULL AND z.mosque_id IS NULL
   AND a.role IN ('schedule-editor','mosque-admin')
   AND datetime(i.reviewed_at)<=datetime('now')
 GROUP BY a.subject_id,a.mosque_id
 HAVING COUNT(*)=1;
-- Defense in depth even if a reference caller attempts direct writes. These
-- triggers validate scope/ownership/timezone/latest state, not trusted identity
-- authentication or full timetable content. Database access remains server-only.
CREATE TRIGGER mosque_rp191_series_scope BEFORE INSERT ON mosque_timetable_series
WHEN NOT EXISTS(SELECT 1 FROM mosque_draft_write_scope_rp191 a
 WHERE a.mosque_id=NEW.mosque_id AND a.subject_id=NEW.owner_subject)
BEGIN SELECT RAISE(ABORT,'eligible draft scope required'); END;
CREATE TRIGGER mosque_rp191_revision_scope BEFORE INSERT ON mosque_timetable_revision
WHEN NOT EXISTS(
 SELECT 1 FROM mosque_timetable_series s JOIN mosque_identity i ON i.id=s.mosque_id
 JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
 WHERE s.series_id=NEW.series_id AND i.timezone=NEW.timezone
 AND (NEW.revision_no=1 OR EXISTS(
   SELECT 1 FROM mosque_timetable_revision p WHERE p.series_id=s.series_id
   AND p.revision_id=NEW.predecessor_id AND p.revision_no=NEW.revision_no-1
   AND NOT EXISTS(SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=s.series_id AND n.revision_no>p.revision_no)
 ))
)
BEGIN SELECT RAISE(ABORT,'eligible scope, timezone and latest predecessor required'); END;
CREATE TRIGGER mosque_rp191_submission_scope BEFORE INSERT ON mosque_timetable_submission
WHEN NOT EXISTS(
 SELECT 1 FROM mosque_timetable_revision r JOIN mosque_timetable_series s USING(series_id)
 JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
 WHERE r.revision_id=NEW.revision_id AND s.owner_subject=NEW.submitter_subject
 AND NOT EXISTS (SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=s.series_id AND n.revision_no>r.revision_no)
)
BEGIN SELECT RAISE(ABORT,'eligible scope and latest owner revision required'); END;
