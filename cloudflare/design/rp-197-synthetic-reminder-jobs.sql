-- Isolated synthetic fixture overlay. No real installation, device token,
-- push subscription, scheduled trigger, delivery state or production migration.
CREATE TABLE mosque_reminder_installation_rp197 (
 installation_id TEXT PRIMARY KEY NOT NULL,
 owner_subject TEXT NOT NULL CHECK(length(trim(owner_subject))>0),
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id)
);
CREATE TRIGGER mosque_rp197_installation_no_update BEFORE UPDATE ON mosque_reminder_installation_rp197
BEGIN SELECT RAISE(ABORT,'fixture installation immutable'); END;
CREATE TRIGGER mosque_rp197_installation_no_delete BEFORE DELETE ON mosque_reminder_installation_rp197
BEGIN SELECT RAISE(ABORT,'fixture installation immutable'); END;
-- Append-only permission epochs. Opt-out is a new disabled epoch; old
-- permission does not revive if the newest epoch expires or is disabled.
CREATE TABLE mosque_reminder_permission_rp197 (
 installation_id TEXT NOT NULL REFERENCES mosque_reminder_installation_rp197(installation_id),
 epoch INTEGER NOT NULL CHECK(epoch>0),
 enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
 issued_at TEXT NOT NULL CHECK(datetime(issued_at) IS NOT NULL),
 expires_at TEXT NOT NULL CHECK(datetime(expires_at) IS NOT NULL AND datetime(expires_at)>datetime(issued_at)),
 PRIMARY KEY(installation_id,epoch)
);
CREATE TRIGGER mosque_rp197_permission_no_update BEFORE UPDATE ON mosque_reminder_permission_rp197
BEGIN SELECT RAISE(ABORT,'permission epoch immutable'); END;
CREATE TRIGGER mosque_rp197_permission_no_delete BEFORE DELETE ON mosque_reminder_permission_rp197
BEGIN SELECT RAISE(ABORT,'permission epoch immutable'); END;
CREATE TABLE mosque_reminder_preference_rp197 (
 installation_id TEXT NOT NULL,
 epoch INTEGER NOT NULL,
 prayer TEXT NOT NULL,
 kind TEXT NOT NULL,
 PRIMARY KEY(installation_id,epoch,prayer,kind),
 FOREIGN KEY(installation_id,epoch) REFERENCES mosque_reminder_permission_rp197(installation_id,epoch),
 CHECK((prayer IN ('fajr','dhuhr','asr','maghrib','isha') AND kind IN ('adhan','iqamah')) OR (prayer='jumuah' AND kind IN ('khutbah','iqamah')))
);
CREATE TRIGGER mosque_rp197_preference_no_update BEFORE UPDATE ON mosque_reminder_preference_rp197
BEGIN SELECT RAISE(ABORT,'preference immutable'); END;
CREATE TRIGGER mosque_rp197_preference_no_delete BEFORE DELETE ON mosque_reminder_preference_rp197
BEGIN SELECT RAISE(ABORT,'preference immutable'); END;
CREATE VIEW mosque_reminder_current_preference_rp197 AS
 SELECT i.installation_id,i.owner_subject,i.mosque_id,p.epoch,q.prayer,q.kind,p.expires_at AS permission_expires_at
 FROM mosque_reminder_installation_rp197 i
 JOIN mosque_reminder_permission_rp197 p USING(installation_id)
 JOIN mosque_reminder_preference_rp197 q ON q.installation_id=p.installation_id AND q.epoch=p.epoch
 WHERE p.enabled=1 AND datetime(p.issued_at)<=datetime('now') AND datetime(p.expires_at)>datetime('now')
 AND NOT EXISTS(SELECT 1 FROM mosque_reminder_permission_rp197 n WHERE n.installation_id=p.installation_id AND n.epoch>p.epoch);

CREATE TABLE mosque_reminder_job_fixture_rp197 (
 job_id TEXT PRIMARY KEY NOT NULL,
 installation_id TEXT NOT NULL REFERENCES mosque_reminder_installation_rp197(installation_id),
 permission_epoch INTEGER NOT NULL,
 event_key TEXT NOT NULL CHECK(length(event_key)=64),
 mosque_id TEXT NOT NULL REFERENCES mosque_identity(id),
 local_date TEXT NOT NULL,
 timezone TEXT NOT NULL,
 release_id TEXT NOT NULL REFERENCES mosque_delivery_release_fixture(release_id),
 revision_id TEXT NOT NULL REFERENCES mosque_timetable_revision(revision_id),
 revision_no INTEGER NOT NULL CHECK(revision_no>0),
 revision_digest TEXT NOT NULL CHECK(length(revision_digest)=64),
 release_expires_at TEXT NOT NULL CHECK(datetime(release_expires_at) IS NOT NULL),
 prayer TEXT NOT NULL,
 kind TEXT NOT NULL,
 local_time TEXT NOT NULL,
 utc_instant TEXT NOT NULL CHECK(datetime(utc_instant) IS NOT NULL),
 state TEXT NOT NULL CHECK(state IN ('pending','rehearsal-claimed','cancelled')),
 created_at TEXT NOT NULL CHECK(datetime(created_at) IS NOT NULL),
 claimed_at TEXT,
 cancelled_at TEXT,
 UNIQUE(installation_id,event_key),
 FOREIGN KEY(installation_id,permission_epoch,prayer,kind) REFERENCES mosque_reminder_preference_rp197(installation_id,epoch,prayer,kind),
 CHECK((state='pending' AND claimed_at IS NULL AND cancelled_at IS NULL)
 OR (state='rehearsal-claimed' AND claimed_at IS NOT NULL AND datetime(claimed_at) IS NOT NULL AND cancelled_at IS NULL)
 OR (state='cancelled' AND cancelled_at IS NOT NULL AND datetime(cancelled_at) IS NOT NULL))
);
-- An active logical reminder slot cannot be queued twice even under a new
-- explicit release. Cancel the obsolete job first. Exact withdrawn events
-- are not re-admitted under the same key; this is conservative fixture policy.
CREATE UNIQUE INDEX mosque_rp197_active_slot ON mosque_reminder_job_fixture_rp197(installation_id,mosque_id,local_date,prayer,kind)
 WHERE state IN ('pending','rehearsal-claimed');
CREATE VIEW mosque_reminder_eligible_job_rp197 AS
 SELECT j.* FROM mosque_reminder_job_fixture_rp197 j
 JOIN mosque_reminder_current_preference_rp197 p ON p.installation_id=j.installation_id AND p.mosque_id=j.mosque_id AND p.epoch=j.permission_epoch AND p.prayer=j.prayer AND p.kind=j.kind
 JOIN mosque_release_fixture_gate_rp194 g ON g.mosque_id=j.mosque_id AND g.release_id=j.release_id AND g.revision_id=j.revision_id
 AND g.revision_no=j.revision_no AND g.revision_digest=j.revision_digest AND g.timezone=j.timezone AND g.expires_at=j.release_expires_at
 AND g.release_from<=j.local_date AND g.release_through>=j.local_date
 WHERE j.state IN ('pending','rehearsal-claimed')
 AND julianday(j.utc_instant)>julianday('now') AND julianday(j.utc_instant)<=julianday('now')+2
 AND julianday(j.utc_instant)<julianday(j.release_expires_at)
 AND julianday(j.utc_instant)<julianday(p.permission_expires_at)
 AND (SELECT COUNT(*) FROM mosque_release_fixture_gate_rp194 q WHERE q.mosque_id=j.mosque_id AND q.release_from<=j.local_date AND q.release_through>=j.local_date)=1;

-- Admission must satisfy current permission and release trust atomically.
-- SQL cannot authenticate a DB caller or validate actual timezone projection;
-- trusted synthetic adapter also revalidates all event fields via RP196.
CREATE TRIGGER mosque_rp197_job_admit BEFORE INSERT ON mosque_reminder_job_fixture_rp197
BEGIN
 SELECT CASE WHEN NEW.state<>'pending' OR julianday(NEW.utc_instant)<=julianday('now')
 OR julianday(NEW.utc_instant)>julianday('now')+2 OR julianday(NEW.utc_instant)>=julianday(NEW.release_expires_at)
 THEN RAISE(ABORT,'current synthetic permission and exact release required') END;
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM mosque_reminder_current_preference_rp197 p
 WHERE p.installation_id=NEW.installation_id AND p.mosque_id=NEW.mosque_id
 AND p.epoch=NEW.permission_epoch AND p.prayer=NEW.prayer AND p.kind=NEW.kind
 AND julianday(NEW.utc_instant)<julianday(p.permission_expires_at))
 THEN RAISE(ABORT,'current synthetic permission and exact release required') END;
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM mosque_release_fixture_gate_rp194 g
 WHERE g.mosque_id=NEW.mosque_id AND g.release_id=NEW.release_id AND g.revision_id=NEW.revision_id
 AND g.revision_no=NEW.revision_no AND g.revision_digest=NEW.revision_digest AND g.timezone=NEW.timezone
 AND g.expires_at=NEW.release_expires_at AND g.release_from<=NEW.local_date AND g.release_through>=NEW.local_date)
 THEN RAISE(ABORT,'current synthetic permission and exact release required') END;
 SELECT CASE WHEN (SELECT COUNT(*) FROM mosque_release_fixture_gate_rp194 q
 WHERE q.mosque_id=NEW.mosque_id AND q.release_from<=NEW.local_date AND q.release_through>=NEW.local_date)<>1
 THEN RAISE(ABORT,'current synthetic permission and exact release required') END;
END;
CREATE TRIGGER mosque_rp197_job_identity BEFORE UPDATE ON mosque_reminder_job_fixture_rp197
BEGIN
 SELECT CASE WHEN (NEW.job_id,NEW.installation_id,NEW.permission_epoch,NEW.event_key,NEW.mosque_id,NEW.local_date,NEW.timezone,NEW.release_id,NEW.revision_id,NEW.revision_no,NEW.revision_digest,NEW.release_expires_at,NEW.prayer,NEW.kind,NEW.local_time,NEW.utc_instant,NEW.created_at) IS NOT (OLD.job_id,OLD.installation_id,OLD.permission_epoch,OLD.event_key,OLD.mosque_id,OLD.local_date,OLD.timezone,OLD.release_id,OLD.revision_id,OLD.revision_no,OLD.revision_digest,OLD.release_expires_at,OLD.prayer,OLD.kind,OLD.local_time,OLD.utc_instant,OLD.created_at)
 THEN RAISE(ABORT,'immutable event or invalid job transition') END;
 SELECT CASE WHEN NOT ((OLD.state='pending' AND NEW.state='rehearsal-claimed' AND NEW.claimed_at IS NOT NULL AND NEW.cancelled_at IS NULL)
 OR (OLD.state IN ('pending','rehearsal-claimed') AND NEW.state='cancelled' AND NEW.claimed_at IS OLD.claimed_at AND NEW.cancelled_at IS NOT NULL))
 THEN RAISE(ABORT,'immutable event or invalid job transition') END;
 SELECT CASE WHEN NEW.state='rehearsal-claimed'
 AND NOT EXISTS(SELECT 1 FROM mosque_reminder_eligible_job_rp197 x WHERE x.job_id=OLD.job_id)
 THEN RAISE(ABORT,'immutable event or invalid job transition') END;
END;
CREATE TRIGGER mosque_rp197_job_no_delete BEFORE DELETE ON mosque_reminder_job_fixture_rp197
BEGIN SELECT RAISE(ABORT,'fixture job history immutable'); END;
