# RP-137 — Push subscription idempotency and queue safety

## Subscription lifecycle fixes

The registration endpoint now calls an atomic Postgres function instead of performing a direct table upsert.

The function:
- Deletes an older row for the same browser push endpoint if its local installation token has changed (for example, after browser storage was cleared).
- Upserts by the hashed installation token so a token can rotate to a new endpoint without creating duplicate installations.
- Re-enables the installation and updates its endpoint keys/timezone atomically.
- Runs as SECURITY DEFINER with a fixed search_path.
- Revokes execution from public, anon and authenticated roles; only service_role can call it.

Deleting an old endpoint row cascades its old reminder jobs. The app's next schedule refresh repopulates jobs for the newly registered installation.

## Schedule refresh safety

- Schedule refresh cancels only pending jobs scheduled more than 30 seconds in the future.
- Jobs already due or within the 30-second grace window are allowed to finish instead of being silently dropped during a preference refresh.
- The queue upsert uses `ignoreDuplicates: true`, so a repeated refresh cannot change an already-sent job back to pending and cause a duplicate push.
- The existing unique key `(installation_id, prayer_name, scheduled_at)` remains the deduplication boundary.

A reminder inside the 30-second grace period may still arrive after the user changes a preference. This is intentional: it avoids cancelling a notification that is already at the delivery boundary. Later reminders are recalculated from the new preferences.

## Validation

Node regression tests check the atomic registration contract, server-only execution, endpoint rotation, the grace window and duplicate suppression. Deno type-check and existing Playwright suites run in CI.

No Supabase project or secret is configured; no remote migration/function deployment or live push delivery has occurred.
