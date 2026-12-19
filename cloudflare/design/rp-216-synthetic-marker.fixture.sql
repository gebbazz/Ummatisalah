-- LOCAL IN-MEMORY FIXTURE ONLY. Not a Wrangler migration. Never execute remotely.
CREATE TABLE staging_synthetic_marker (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  environment TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  marker TEXT NOT NULL,
  marker_digest TEXT NOT NULL
) STRICT;
