# RP-198 — recoverable synthetic reminder lease rehearsal
17 December 2026. Draft PR #67 only. RP197 matching-head CI run 49934217802 passed all six jobs.

Separate reference overlay using the RP197 pending job and eligible-release view.
A trusted monotonic virtual clock is seeded in a temporary fixture DB (not
supplied by a request). A job becomes claimable 120 virtual seconds before its
event, strictly before the event. Atomic leases last 30 virtual seconds, clipped
to the event boundary. Every attempt has a new UUID, monotonically increasing
attempt number, runner key and immutable timestamps. A second runner cannot
claim until the old lease expires; the old token cannot finish a newer attempt.
No lease extension or actual scheduler exists.

The injected synthetic runner verifier and RP196 fresh exact queue-window
revalidation are required for both acquisition and completion; atomic SQL
checks real RP197 release/permission eligibility, virtual due time, absence of
a completion, and current lease ownership/expiry at insertion. Completion
writes a single immutable rehearsal record, not a send. A lost acquisition
acknowledgement can be recovered only with the adapter-generated token and
current lease. A lost completion acknowledgement currently fails closed;
durable completion prevents another claim, but retry receipt is not yet exposed.
RP197 legacy one-shot claim cannot mix with active/history lease path; owner
cancellation and withdrawal still fence all attempts. Parent job remains
pending for this overlay; completion record is terminal for RP198 only.
No actual transport, notification job, account, real consent, production
lease or scheduling policy. No public route, UI, Worker configuration or
production migration. Virtual clock and direct DB seeding are trusted fixtures;
they cannot establish actual due authorization or distributed concurrency.

Seven new test cases; 89 combined focused local tests passed. Actual Wrangler
local D1 schema + SQL-only job admission/lease expiration/reclaim/stale-token
rejection/terminal completion probe added to existing CI. Dynamic tomorrow date
avoids hard-coded date drift; placeholder projection is deliberate in SQL-only
probe, not evidence of normalized timetable validity. Matching-head CI pending.
No Wrangler dependencies installed in scratch; CI will run the actual D1 probe.

Next RP199: durable completion and uncertain-write receipt semantics,
explicit terminal lifecycle reconciliation and isolated consent-change rehearsal.
No real delivery until actual staged auth/provider/consent evidence and explicit
approval. Preserve official Al-Iman and Quran; no Masjidi integration, Iftar/
Taraweeh, merge, deploy or production changes.
