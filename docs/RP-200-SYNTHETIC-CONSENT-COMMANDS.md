# RP-200 — synthetic installation consent and preference commands
17 December 2026 — draft PR #67 only.

RP199 matching-head run 49936362180 passed all six jobs including actual temporary
Wrangler D1 lifecycle/receipt acceptance, confirming RP198 depth-limit correction.

RP200 adds an isolated command table and immutable consent receipt. Injected
synthetic session verifier selects the existing installation owner; no enrollment.
The request contains installation ID, request UUID, expected latest epoch,
explicit enabled boolean, and a complete prayer/kind preference set. Canonical
sorted preferences produce a deterministic request digest, scoped by owner and
request ID. No caller-supplied timestamps or duration. Enabled requires one to
twelve distinct valid choices, disabled requires an empty set. Initial epoch
zero means not configured. A successful command creates next immutable epoch,
entire preference set, and historical receipt atomically; stale or competing
commands do not silently overwrite newer consent. Command row is removed in
the same statement. Command-created preferences are sealed when receipt exists.
Retry only returns exact matching receipt, even if historical or write ack lost;
changed request-key payload/installation fails. Current owner-only inspection
reports separate latest epoch state and preferences, not request history or
active send authority. Fixed fictional 30-day lifetime is an unapproved policy
placeholder, not production consent expiry. Disabled newest epoch never falls
back even when expired; opt-out fences pending leases through RP197 strict gate,
regrant does not resurrect old event. Existing completed rehearsal is immutable.

Seven new tests; 103 combined focused local passed; explicit SQLite depth-100
probe passed new command/receipt/stale/seal checks, not actual Wrangler/D1.
Actual matching-head CI pending. Direct DB remains trusted fixture context;
receipt digest validation/authentication are adapter responsibilities; no real
account, device permission, enrollment, policy consent text, UI, subscription,
migration, scheduler, or outbound messages. No distributed concurrency evidence.
Historical receipt and status do not grant queue/dispatch/publication permission.

Next RP201: synthetic end-to-end acceptance across installation consent, source
withdrawal, release replacement, lease recovery and historical receipts; build
isolated staging readiness and actual authorization evidence checklist. Do not
activate Masjidi or provider synchronization without exact identity, consent,
validated timetable payload and explicit approval; preserve Al-Iman and Quran.
No Iftar/Taraweeh, main merge, deploy or production changes.
