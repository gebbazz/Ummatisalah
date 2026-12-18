-- Synthetic reference overlay ONLY, installed before fixtures are seeded.
-- Atomic completion reconciliation into RP197 compatibility state.
-- RP197 has no completed enum; 'rehearsal-claimed' is retained as its
-- compatibility state, while the immutable completion row is definitive.
-- No live migration, scheduler, real notification, or dispatch authority.
DROP TRIGGER mosque_rp198_no_legacy_claim;
CREATE TRIGGER mosque_rp199_no_legacy_claim BEFORE UPDATE ON mosque_reminder_job_fixture_rp197
WHEN NEW.state='rehearsal-claimed'
 AND EXISTS(SELECT 1 FROM mosque_reminder_attempt_rp198 a WHERE a.job_id=OLD.job_id)
 AND NOT EXISTS(SELECT 1 FROM mosque_reminder_rehearsal_completion_rp198 c WHERE c.job_id=OLD.job_id)
BEGIN SELECT RAISE(ABORT,'leased synthetic job cannot use legacy rehearsal claim'); END;
CREATE TRIGGER mosque_rp199_completion_reconcile AFTER INSERT ON mosque_reminder_rehearsal_completion_rp198
BEGIN
 UPDATE mosque_reminder_job_fixture_rp197
 SET state='rehearsal-claimed',claimed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id=NEW.job_id AND state='pending';
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'synthetic completion reconciliation required') END;
END;
-- A completed rehearsal is immutable history, not a cancellable pending job.
-- Retain its logical slot: a replacement release must not replay a completed
-- synthetic reminder. This is intentionally conservative, not a live send policy.
CREATE TRIGGER mosque_rp199_completed_no_cancellation BEFORE UPDATE ON mosque_reminder_job_fixture_rp197
WHEN NEW.state='cancelled' AND EXISTS(SELECT 1 FROM mosque_reminder_rehearsal_completion_rp198 c WHERE c.job_id=OLD.job_id)
BEGIN SELECT RAISE(ABORT,'completed synthetic job is terminal'); END;

-- Receipt access is authorized by the adapter, not by direct DB access.
-- Deliberately historical: expiration/revocation/cancellation do not erase a
-- completed record. Never project prayer/timetable values or live eligibility.
CREATE VIEW mosque_reminder_completion_receipt_rp199 AS
 SELECT j.installation_id,c.job_id,c.lease_id,c.runner_key,c.attempt_no
 FROM mosque_reminder_rehearsal_completion_rp198 c
 JOIN mosque_reminder_job_fixture_rp197 j ON j.job_id=c.job_id
 JOIN mosque_reminder_attempt_rp198 a ON a.job_id=c.job_id AND a.attempt_no=c.attempt_no
  AND a.lease_id=c.lease_id AND a.runner_key=c.runner_key
 WHERE j.state='rehearsal-claimed';

-- Read-only owner-scoped status projection. No lease IDs or timing values.
-- Actual eligibility takes precedence over virtual due/lease states; historical
-- completed/legacy/cancelled states remain terminal regardless of withdrawal.
CREATE VIEW mosque_reminder_lifecycle_rp199 AS
 SELECT j.installation_id,j.job_id,i.owner_subject,
 CASE
  WHEN EXISTS(SELECT 1 FROM mosque_reminder_completion_receipt_rp199 r WHERE r.job_id=j.job_id) THEN 'rehearsal-completed'
  WHEN j.state='cancelled' THEN 'cancelled'
  WHEN j.state='rehearsal-claimed' THEN 'legacy-rehearsal-claimed'
  WHEN NOT EXISTS(SELECT 1 FROM mosque_reminder_eligible_job_rp197 e WHERE e.job_id=j.job_id) THEN 'ineligible'
  WHEN NOT EXISTS(SELECT 1 FROM mosque_reminder_clock_rp198) THEN 'clock-unavailable'
  WHEN EXISTS(SELECT 1 FROM mosque_reminder_clock_rp198 c WHERE c.now_s>=CAST(strftime('%s',j.utc_instant) AS INTEGER)) THEN 'virtual-window-closed'
  WHEN EXISTS(SELECT 1 FROM mosque_reminder_clock_rp198 c WHERE c.now_s<CAST(strftime('%s',j.utc_instant) AS INTEGER)-120) THEN 'awaiting-due'
  WHEN EXISTS(SELECT 1 FROM mosque_reminder_attempt_rp198 a CROSS JOIN mosque_reminder_clock_rp198 c
   WHERE a.job_id=j.job_id AND a.leased_at_s<=c.now_s AND a.expires_at_s>c.now_s
   AND NOT EXISTS(SELECT 1 FROM mosque_reminder_attempt_rp198 n WHERE n.job_id=a.job_id AND n.attempt_no>a.attempt_no)) THEN 'leased'
  WHEN EXISTS(SELECT 1 FROM mosque_reminder_attempt_rp198 a WHERE a.job_id=j.job_id) THEN 'recoverable'
  ELSE 'due'
 END AS lifecycle
 FROM mosque_reminder_job_fixture_rp197 j
 JOIN mosque_reminder_installation_rp197 i USING(installation_id);
