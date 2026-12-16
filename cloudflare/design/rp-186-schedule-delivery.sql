-- Isolated read-contract fixture schema, NOT a production migration or publisher.
-- Only synthetic test setup may seed these records. A real publication authority,
-- immutable approval evidence, releases, rollback and D1 security are future work.
CREATE TABLE mosque_delivery_protected_identity (
  mosque_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_identity(id),
  reason TEXT NOT NULL CHECK(length(trim(reason))>0)
);
CREATE TABLE mosque_delivery_release_fixture (
  release_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES mosque_timetable_review(revision_id),
  approval_ref TEXT UNIQUE NOT NULL CHECK(length(trim(approval_ref))>0),
  source_ref TEXT NOT NULL CHECK(length(trim(source_ref))>0),
  revision_digest TEXT NOT NULL CHECK(length(revision_digest)=64),
  valid_from TEXT NOT NULL,
  valid_through TEXT NOT NULL CHECK(valid_through>=valid_from),
  released_at TEXT NOT NULL CHECK(datetime(released_at) IS NOT NULL),
  expires_at TEXT NOT NULL CHECK(datetime(expires_at) IS NOT NULL AND datetime(expires_at)>datetime(released_at))
);
CREATE TABLE mosque_delivery_release_revocation (
  release_id TEXT PRIMARY KEY NOT NULL REFERENCES mosque_delivery_release_fixture(release_id),
  reason TEXT NOT NULL CHECK(length(trim(reason))>0),
  revoked_at TEXT NOT NULL CHECK(datetime(revoked_at) IS NOT NULL)
);
CREATE TRIGGER mosque_delivery_release_immutable BEFORE UPDATE ON mosque_delivery_release_fixture BEGIN SELECT RAISE(ABORT,'immutable release'); END;
CREATE TRIGGER mosque_delivery_release_no_delete BEFORE DELETE ON mosque_delivery_release_fixture BEGIN SELECT RAISE(ABORT,'immutable release'); END;
CREATE TRIGGER mosque_delivery_revocation_immutable BEFORE UPDATE ON mosque_delivery_release_revocation BEGIN SELECT RAISE(ABORT,'immutable revocation'); END;
CREATE TRIGGER mosque_delivery_revocation_no_delete BEFORE DELETE ON mosque_delivery_release_revocation BEGIN SELECT RAISE(ABORT,'immutable revocation'); END;
-- A newer private draft must NOT silently replace an earlier explicit release.
-- This view requires an actual separate release fixture + an approved review,
-- currently reviewed mosque, active reviewer and current owner scope. No browser or
-- client claims, and no direct read from latest draft status for delivery.
CREATE VIEW mosque_delivery_release_candidate AS
 SELECT l.release_id,l.revision_id,l.approval_ref,l.source_ref,l.revision_digest,
   l.valid_from AS release_from,l.valid_through AS release_through,l.released_at,l.expires_at,
   r.revision_no,r.timezone,r.valid_from,r.valid_through,r.schedule_json,
   s.mosque_id,i.timezone AS canonical_timezone
 FROM mosque_delivery_release_fixture l
 JOIN mosque_timetable_review d ON d.revision_id=l.revision_id
 JOIN mosque_timetable_revision r ON r.revision_id=l.revision_id
 JOIN mosque_timetable_series s ON s.series_id=r.series_id
 JOIN mosque_identity i ON i.id=s.mosque_id
 JOIN mosque_identity_review ir ON ir.mosque_id=s.mosque_id
 JOIN mosque_platform_reviewer p ON p.subject_id=d.reviewer_subject
 LEFT JOIN mosque_delivery_release_revocation x ON x.release_id=l.release_id
 LEFT JOIN mosque_delivery_protected_identity z ON z.mosque_id=s.mosque_id
 WHERE d.outcome='approved' AND d.reviewer_subject<>s.owner_subject AND p.revoked_at IS NULL
   AND ir.revoked_at IS NULL AND x.release_id IS NULL AND z.mosque_id IS NULL
   AND EXISTS (SELECT 1 FROM mosque_active_admin_scope a WHERE a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject)
   AND r.timezone=i.timezone
   AND l.valid_from>=r.valid_from AND l.valid_through<=r.valid_through
   AND datetime(d.reviewed_at)<=datetime(l.released_at)
   AND datetime(l.released_at)<=datetime('now') AND datetime(l.expires_at)>datetime('now');
