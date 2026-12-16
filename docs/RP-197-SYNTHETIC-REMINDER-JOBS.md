# RP-197 — synthetic reminder job lifecycle
17 December 2026 — draft PR #67 only. RP196 CI passed all six jobs (run 49933134799).

This isolated reference overlay is not a deployed migration, real account system,
push queue or scheduler. It adds fixture installation identities, append-only
permission epochs and per-prayer/kind opt-in. Highest epoch controls eligibility
(including expired, future and disabled epochs); exact current permission must
outlast the event. Fixture rows are trusted seeding, not an enrollment API.

Admission uses an injected synthetic session verifier, exact installation owner,
RP196 fresh event revalidation, and one conditional SQL insert rechecking strict
release/evidence and permission at write time. The exact event key is unique per
installation, with a single active logical slot across replacement release IDs.
Retry after uncertain write reads the same eligible receipt; after cancellation
the same event is not revived. A new release requires cancellation of the stale
active slot. Distinct injected runner verifier/subject is required for rehearsal
claim and withdrawn-job cancellation, owner can cancel their own job. Claims
re-read the exact event and atomically transition once; cancellation is terminal.
No live queue, dispatch or publication permission is returned.

82 focused local tests passed (six new RP197 tests). D1-shaped SQLite tests
exercise writes and deterministic interleaving of revocation between candidate
check and mutation, not distributed workers. Extended actual temporary Wrangler
local D1 schema/permission-view probe is in CI, not yet verified on current head.
Direct SQL is trusted fixture-only: it cannot authenticate callers or independently
validate timetable content/projection; do not grant untrusted DB access. Synthetic
claim uses the 48h admission window, not production due-time scheduling; no lease,
crash recovery, production auth, real preferences management, service binding,
notification delivery, physical-device validation or staged deployment.

Next: RP198 synthetic due-window and recoverable claim/lease design, plus actual
local D1 lifecycle compatibility. Ensure real consent, exact provider/mosque identity,
independent release authority, staged isolation and explicit approval before live
integration. No changes to official Al-Iman or live Quran/push/app, no Masjidi
activation, Iftar/Taraweeh, main merge, production deployment or migration.
