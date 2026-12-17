-- Isolated synthetic command protocol, installed before fixture data.
-- No enrollment, device integration, production consent or migration.
CREATE TABLE mosque_reminder_consent_receipt_rp200 (
 owner_subject TEXT NOT NULL,
 request_id TEXT NOT NULL,
 installation_id TEXT NOT NULL REFERENCES mosque_reminder_installation_rp197(installation_id),
 request_digest TEXT NOT NULL CHECK(length(request_digest)=64),
 epoch INTEGER NOT NULL CHECK(typeof(epoch)='integer' AND epoch>0),
 enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
 preferences_json TEXT NOT NULL CHECK(json_valid(preferences_json) AND json_type(preferences_json)='array'),
 issued_at TEXT NOT NULL,
 expires_at TEXT NOT NULL,
 PRIMARY KEY(owner_subject,request_id),
 UNIQUE(installation_id,epoch),
 FOREIGN KEY(installation_id,epoch) REFERENCES mosque_reminder_permission_rp197(installation_id,epoch)
);
CREATE TABLE mosque_reminder_consent_command_rp200 (
 owner_subject TEXT NOT NULL,
 request_id TEXT NOT NULL,
 installation_id TEXT NOT NULL REFERENCES mosque_reminder_installation_rp197(installation_id),
 request_digest TEXT NOT NULL CHECK(length(request_digest)=64),
 expected_epoch INTEGER NOT NULL CHECK(typeof(expected_epoch)='integer' AND expected_epoch>=0 AND expected_epoch<2147483647),
 enabled INTEGER NOT NULL CHECK(typeof(enabled)='integer' AND enabled IN (0,1)),
 preferences_json TEXT NOT NULL CHECK(json_valid(preferences_json) AND json_type(preferences_json)='array'),
 PRIMARY KEY(owner_subject,request_id)
);
CREATE TRIGGER mosque_rp200_command_validate BEFORE INSERT ON mosque_reminder_consent_command_rp200
BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM mosque_reminder_installation_rp197 i WHERE i.installation_id=NEW.installation_id AND i.owner_subject=NEW.owner_subject)
 OR EXISTS(SELECT 1 FROM mosque_reminder_consent_receipt_rp200 r WHERE r.owner_subject=NEW.owner_subject AND r.request_id=NEW.request_id)
 THEN RAISE(ABORT,'synthetic owner and unused receipt key required') END;
 SELECT CASE WHEN NEW.expected_epoch<>COALESCE((SELECT MAX(p.epoch) FROM mosque_reminder_permission_rp197 p WHERE p.installation_id=NEW.installation_id),0)
 THEN RAISE(ABORT,'stale synthetic consent epoch') END;
 SELECT CASE WHEN (NEW.enabled=0 AND json_array_length(NEW.preferences_json)<>0)
 OR (NEW.enabled=1 AND (json_array_length(NEW.preferences_json)<1 OR json_array_length(NEW.preferences_json)>12))
 THEN RAISE(ABORT,'explicit synthetic preference set required') END;
 SELECT CASE WHEN EXISTS(SELECT 1 FROM json_each(NEW.preferences_json) q WHERE q.type<>'object')
 THEN RAISE(ABORT,'invalid synthetic preference item') END;
 SELECT CASE WHEN EXISTS(SELECT 1 FROM json_each(NEW.preferences_json) q
 WHERE (SELECT COUNT(*) FROM json_each(q.value))<>2
 OR COALESCE(json_type(q.value,'$.prayer'),'')<>'text'
 OR COALESCE(json_type(q.value,'$.kind'),'')<>'text'
 OR NOT ((json_extract(q.value,'$.prayer') IN ('fajr','dhuhr','asr','maghrib','isha') AND json_extract(q.value,'$.kind') IN ('adhan','iqamah'))
 OR (json_extract(q.value,'$.prayer')='jumuah' AND json_extract(q.value,'$.kind') IN ('khutbah','iqamah'))))
 THEN RAISE(ABORT,'invalid synthetic preference item') END;
 SELECT CASE WHEN EXISTS(SELECT 1 FROM json_each(NEW.preferences_json) q GROUP BY json_extract(q.value,'$.prayer'),json_extract(q.value,'$.kind') HAVING COUNT(*)>1)
 THEN RAISE(ABORT,'duplicate synthetic preference item') END;
END;
CREATE TRIGGER mosque_rp200_command_execute AFTER INSERT ON mosque_reminder_consent_command_rp200
BEGIN
 -- Entire new epoch, preference set and receipt are one atomic statement.
 -- Fixed 30-day fictional consent lifetime is not a live product policy.
 INSERT INTO mosque_reminder_permission_rp197(installation_id,epoch,enabled,issued_at,expires_at)
 VALUES(NEW.installation_id,NEW.expected_epoch+1,NEW.enabled,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now','+30 days'));
 INSERT INTO mosque_reminder_preference_rp197(installation_id,epoch,prayer,kind)
 SELECT NEW.installation_id,NEW.expected_epoch+1,json_extract(q.value,'$.prayer'),json_extract(q.value,'$.kind') FROM json_each(NEW.preferences_json) q;
 INSERT INTO mosque_reminder_consent_receipt_rp200
 SELECT NEW.owner_subject,NEW.request_id,NEW.installation_id,NEW.request_digest,p.epoch,p.enabled,NEW.preferences_json,p.issued_at,p.expires_at
 FROM mosque_reminder_permission_rp197 p WHERE p.installation_id=NEW.installation_id AND p.epoch=NEW.expected_epoch+1;
 DELETE FROM mosque_reminder_consent_command_rp200 WHERE owner_subject=NEW.owner_subject AND request_id=NEW.request_id;
END;
CREATE TRIGGER mosque_rp200_receipt_no_update BEFORE UPDATE ON mosque_reminder_consent_receipt_rp200
BEGIN SELECT RAISE(ABORT,'synthetic consent receipt immutable'); END;
CREATE TRIGGER mosque_rp200_receipt_no_delete BEFORE DELETE ON mosque_reminder_consent_receipt_rp200
BEGIN SELECT RAISE(ABORT,'synthetic consent receipt immutable'); END;
-- Existing trusted fixture seed epochs are not retroactively sealed.
-- For command-created epochs, receipt seals the entire preference set.
CREATE TRIGGER mosque_rp200_preference_sealed BEFORE INSERT ON mosque_reminder_preference_rp197
WHEN EXISTS(SELECT 1 FROM mosque_reminder_consent_receipt_rp200 r WHERE r.installation_id=NEW.installation_id AND r.epoch=NEW.epoch)
BEGIN SELECT RAISE(ABORT,'synthetic consent preference set sealed'); END;
CREATE VIEW mosque_reminder_consent_current_rp200 AS
 SELECT i.installation_id,i.owner_subject,COALESCE(p.epoch,0) AS epoch,
 CASE WHEN p.epoch IS NULL THEN 'not-configured' WHEN p.enabled=0 THEN 'disabled'
 WHEN datetime(p.issued_at)>datetime('now') THEN 'not-yet-active'
 WHEN datetime(p.expires_at)<=datetime('now') THEN 'expired'
 ELSE 'enabled' END AS consent_state,
 p.issued_at,p.expires_at,
 COALESCE((SELECT json_group_array(json_object('prayer',q.prayer,'kind',q.kind))
 FROM mosque_reminder_preference_rp197 q WHERE q.installation_id=i.installation_id AND q.epoch=p.epoch),'[]') AS preferences_json
 FROM mosque_reminder_installation_rp197 i
 LEFT JOIN mosque_reminder_permission_rp197 p ON p.installation_id=i.installation_id
 AND p.epoch=(SELECT MAX(n.epoch) FROM mosque_reminder_permission_rp197 n WHERE n.installation_id=i.installation_id);
