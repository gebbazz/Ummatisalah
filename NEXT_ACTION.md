# Exact next action

Milestone: RP-213 — Notification health monitoring and honest status

Gate: First verify the CI run for the exact RP-210 draft PR #67 head, inspect all jobs and reconcile any failure before extending the baseline. Verify the downloadable full restore ZIP and owner confirmation. The hourly development automation is paused; preserve weekly maintenance and monthly compatibility. Do not resume hourly without explicit owner approval.

1. After RP-210 CI passes, implement source-only, privacy-preserving notification health monitoring: distinguish local consent, OS permission, browser subscription, backend registration, scheduling acceptance and actual delivery evidence. Never claim delivery from a request count or queue result.
2. Use synthetic tests only, including missing subscription, denied permission, interrupted registration, opted-out installation and stale/unknown status. No actual test push or production API invocation. Preserve idempotency and official Masjid Al-Iman timetable.
3. Prepare clear owner-guided device acceptance criteria for RP-214 (cross-platform and physical devices); do not claim device delivery until separately tested. Keep version metadata aligned with the release candidate at the separate release gate.
4. Keep private staging marker/health contract design queued; provider authorization, exact mosque identity and verified prayer data remain mandatory before integration. No merge/deploy or real push.

RP-212 repository-only transfer passed and was owner-confirmed; cross-account/provider verification is still separate. RP-210 source candidate is published for draft validation only, not a production fix.
