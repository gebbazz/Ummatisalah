-- REVIEW/LOCAL REHEARSAL ONLY. Not registered in any Wrangler config.
-- No IF NOT EXISTS: unexpected schema must fail rather than silently continue.
CREATE TABLE rp218_synthetic_health_marker (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  environment TEXT NOT NULL CHECK (environment = 'synthetic-local-reference'),
  schema_version INTEGER NOT NULL CHECK (schema_version = 1),
  marker TEXT NOT NULL,
  marker_digest TEXT NOT NULL CHECK (length(marker_digest) = 64)
) STRICT;
