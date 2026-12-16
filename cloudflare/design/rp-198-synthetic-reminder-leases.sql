-- Synthetic reference clock, not wall-clock scheduling. Trusted fixture seeding ONLY.
-- No live delivery, token, subscription, retry worker, or production migration.
CREATE TABLE mosque_reminder_clock_rp198 (
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 now_s INTEGER NOT NULL CHECK(typeof(now_s)='integer' AND now_s>0)
);
CREATE TRIGGER mosque_rp198_clock_monotonic BEFORE UPDATE ON mosque_reminder_clock_rp198
WHEN NEW.singleton<>OLD.singleton OR NEW.now_s<OLD.now_s
BEGIN SELECT RAISE(ABORT,'synthetic clock cannot move backwards'); END;
CREATE TRIGGER mosque_rp198_clock_no_delete BEFORE DELETE ON mosque_reminder_clock_rp198
BEGIN SELECT RAISE(ABORT,'synthetic clock immutable identity'); END;

CREATE TABLE mosque_reminder_attempt_rp198 (
 job_id TEXT NOT NULL REFERENCES mosque_reminder_job_fixture_rp197(job_id),
 attempt_no INTEGER NOT NULL CHECK(attempt_no>0),
 lease_id TEXT NOT NULL UNIQUE,
 runner_key TEXT NOT NULL CHECK(length(runner_key)>0),
 leased_at_s INTEGER NOT NULL,
 expires_at_s INTEGER NOT NULL CHECK(expires_at_s>leased_at_s),
 PRIMARY KEY(job_id,attempt_no)
);
CREATE TABLE mosque_reminder_rehearsal_completion_rp198 (
 job_id TEXT PRIMARY KEY REFERENCES mosque_reminder_job_fixture_rp197(job_id),
 attempt_no INTEGER NOT NULL,
 lease_id TEXT NOT NULL UNIQUE REFERENCES mosque_reminder_attempt_rp198(lease_id),
 runner_key TEXT NOT NULL,
 completed_at_s INTEGER NOT NULL,
 FOREIGN KEY(job_id,attempt_no) REFERENCES mosque_reminder_attempt_rp198(job_id,attempt_no)
);
-- Virtual due window only, while actual RP197 permission/release/event still eligible.
-- An RP197 legacy rehearsal-claimed/cancelled row cannot enter this new path.
CREATE VIEW mosque_reminder_due_rp198 AS
 SELECT j.*,c.now_s,CAST(strftime('%s',j.utc_instant) AS INTEGER) AS event_s
 FROM mosque_reminder_eligible_job_rp197 j CROSS JOIN mosque_reminder_clock_rp198 c
 WHERE j.state='pending'
 AND c.now_s>=CAST(strftime('%s',j.utc_instant) AS INTEGER)-120
 AND c.now_s<CAST(strftime('%s',j.utc_instant) AS INTEGER)
 AND NOT EXISTS(SELECT 1 FROM mosque_reminder_rehearsal_completion_rp198 x WHERE x.job_id=j.job_id);
CREATE VIEW mosque_reminder_claimable_rp198 AS
 SELECT d.*,COALESCE((SELECT MAX(a.attempt_no) FROM mosque_reminder_attempt_rp198 a WHERE a.job_id=d.job_id),0)+1 AS next_attempt
 FROM mosque_reminder_due_rp198 d
 WHERE NOT EXISTS(SELECT 1 FROM mosque_reminder_attempt_rp198 a WHERE a.job_id=d.job_id AND a.expires_at_s>d.now_s);
CREATE VIEW mosque_reminder_active_attempt_rp198 AS
 SELECT a.*,d.now_s FROM mosque_reminder_attempt_rp198 a JOIN mosque_reminder_due_rp198 d USING(job_id)
 WHERE a.leased_at_s<=d.now_s AND a.expires_at_s>d.now_s
 AND NOT EXISTS(SELECT 1 FROM mosque_reminder_attempt_rp198 n WHERE n.job_id=a.job_id AND n.attempt_no>a.attempt_no);

CREATE TRIGGER mosque_rp198_attempt_admit BEFORE INSERT ON mosque_reminder_attempt_rp198
WHEN NOT EXISTS(SELECT 1 FROM mosque_reminder_claimable_rp198 d
 WHERE d.job_id=NEW.job_id AND d.next_attempt=NEW.attempt_no AND d.now_s=NEW.leased_at_s
 AND NEW.expires_at_s=MIN(d.now_s+30,d.event_s))
BEGIN SELECT RAISE(ABORT,'current due and unleased synthetic job required'); END;
CREATE TRIGGER mosque_rp198_completion_admit BEFORE INSERT ON mosque_reminder_rehearsal_completion_rp198
WHEN NOT EXISTS(SELECT 1 FROM mosque_reminder_active_attempt_rp198 a
 WHERE a.job_id=NEW.job_id AND a.attempt_no=NEW.attempt_no AND a.lease_id=NEW.lease_id
 AND a.runner_key=NEW.runner_key AND a.now_s=NEW.completed_at_s)
BEGIN SELECT RAISE(ABORT,'current active synthetic attempt required'); END;
CREATE TRIGGER mosque_rp198_attempt_no_update BEFORE UPDATE ON mosque_reminder_attempt_rp198
BEGIN SELECT RAISE(ABORT,'synthetic attempt immutable'); END;
CREATE TRIGGER mosque_rp198_attempt_no_delete BEFORE DELETE ON mosque_reminder_attempt_rp198
BEGIN SELECT RAISE(ABORT,'synthetic attempt immutable'); END;
CREATE TRIGGER mosque_rp198_completion_no_update BEFORE UPDATE ON mosque_reminder_rehearsal_completion_rp198
BEGIN SELECT RAISE(ABORT,'synthetic completion immutable'); END;
CREATE TRIGGER mosque_rp198_completion_no_delete BEFORE DELETE ON mosque_reminder_rehearsal_completion_rp198
BEGIN SELECT RAISE(ABORT,'synthetic completion immutable'); END;
-- Prevent mixing the old one-shot claim with the new lease path. Cancellation
-- remains available at all times through RP197, and suppresses all attempts.
CREATE TRIGGER mosque_rp198_no_legacy_claim BEFORE UPDATE ON mosque_reminder_job_fixture_rp197
WHEN NEW.state='rehearsal-claimed' AND EXISTS(SELECT 1 FROM mosque_reminder_attempt_rp198 a WHERE a.job_id=OLD.job_id)
BEGIN SELECT RAISE(ABORT,'leased synthetic job cannot use legacy rehearsal claim'); END;
