# RP-199 — synthetic completion receipts and lifecycle reconciliation
17 December 2026 — draft PR #67 only.

RP198 run 49935111876: all five browser jobs passed; backend failed at actual
temporary Wrangler D1 lease seed with "Expression tree is too large (maximum
depth 100)". RP199 reproduces limit with Python SQLite and addresses it: one
fresh statement-local materialization of trust inputs (no persistent cache);
split mandatory RP197 admission and transition triggers into smaller checks,
with every original predicate preserved; avoid duplicate deep release join in
admission adapter, where same-statement mandatory trigger remains the gate.
Simplify status query to avoid excessive nested views. D1 test seeds via current
permission; exercises mandatory strict trigger and actual lease write shape.
Explicit --sqlite-depth-probe option uses Python sqlite3 limit 100, NOT Wrangler
or D1; entire probe passed. Actual matching-head Wrangler test remains pending.
Materialization may have performance cost at scale, not measured.

RP199 overlay (installed before synthetic fixtures, not a migration/backfill):
one immutable completion record atomically reconciles RP197 parent to compatibility
state rehearsal-claimed, confirmed by exact receipt view. Distinct canonical
lifecycle projection reports rehearsal-completed rather than treating it as pending.
Completion and parent update roll back together. Completed slot remains occupied,
cannot cancel or replay after replacement; historical receipt survives expiry/
withdrawal and does not authorize queue/dispatch/publication. Exact runner, install,
job and lease token required; no disclosure to owner or other runner. Identical
completion retries recover durable receipt, including lost write acknowledgement.
Owner-only lifecycle status omits token and timetable values; consent opt-out/
regrant does not revive old job. Legacy one-shot claim is distinct.

Seven new cases, 96 combined focused local tests passed; SQLite depth-100
compatibility probe passed including actual SQL shape, not distributed execution.
All objects are local fixture design only, no production auth/consent, real
scheduling, subscriptions, external sends, device registration, routes or deployed
migrations. Still no real provider authorization/exact Masjidi payload, staged
resource validation, approved delivery policy or physical-device acceptance.
Next RP200: verify matching-head actual D1; expand synthetic installation/prefs
management with atomic consent epoch commands and scoped consent receipts;
no real signup/notification sending. Preserve official Al-Iman and Quran.
No Iftar/Taraweeh, main merge, production deployment or changes.
