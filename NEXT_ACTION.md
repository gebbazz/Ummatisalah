# Exact next action

Milestone: RP-212 — Read-only transfer verification

1. In a new authorized conversation/workspace, the owner pastes the universal prompt from MASTER_CONTINUATION.md without uploading a ZIP.
2. Resolve draft PR #67, pin its head, fetch the eleven stable root records, run the continuity checker where a checkout is available, and report the checkpoint, source baseline, outstanding notification issue, staging hold, provider blockers, and next milestone independently.
3. Compare the recovered state with the owner-held RP-211 handoff; report whether repository-only recovery succeeded. Do not claim a cross-account or different-AI result without testing it separately. If repository access fails, use the ZIP and verify integrity before proceeding.
4. After the owner confirms the transfer check, resume the still-reserved RP-210 notification recovery. Inspect existing subscription/permission and reminder idempotency logic; use local synthetic tests for valid subscription, missing subscription with retained consent, opt-out, revoked permission, repeated retries, queue-vs-delivery distinction, and unchanged official timetable. Device delivery needs separate owner testing.
5. Keep private staging marker/health contract design queued; provider authorization and verified data are still required before mosque sync. No merge/deploy or real push.

Completion criteria: the new workspace recovers accurate current state, rules and next action without previous chat context; no repository write or upload of a backup is necessary for the read-only rehearsal.
