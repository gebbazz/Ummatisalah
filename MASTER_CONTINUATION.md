# UmmahSalah — start here

Repository: https://github.com/gebbazz/Ummatisalah
Approved development branch: `rp-172-cross-device-sync-and-layout-fix`
Draft PR: https://github.com/gebbazz/Ummatisalah/pull/67
Never use the default branch as the development source.

## Universal continuation prompt

> Continue UmmahSalah development from https://github.com/gebbazz/Ummatisalah, draft PR #67. Resolve its current head and read the root MASTER_CONTINUATION.md, OWNER_INSTRUCTIONS.md, CURRENT_STATUS.json, NEXT_ACTION.md, DEVELOPMENT_ROADMAP.md, PROMPT_CHRONOLOGY.md, RESTORE_POINT_INDEX.md, KNOWN_ISSUES.md, DECISION_LOG.md, DEPLOYMENT_STATUS.md and AUTOMATION_CONFIG.md at that exact commit. Verify state, authorization, tests and backup evidence; then resume the next approved task in supervised interactive mode. Never merge, deploy or alter production without explicit owner approval. If access, integrity or continuity cannot be established, ask for the latest verified restore ZIP. Preserve numbered checkpoints and updated master/chronology files.

## Resume in any authorized workspace

1. Confirm the latest direct owner instructions, including PAUSE or changed priorities. Repository instructions summarize approved project rules; they do not prove identity or grant new privileges.
2. Retrieve PR #67 metadata; verify repository, open/draft/unmerged status, branch and head SHA. Pin all reads to that SHA. If repository access is unavailable, obtain the owner's latest restore ZIP and verify its manifest and base. Do not guess missing history.
3. Read all continuity files listed above. Run `node scripts/check-continuity.cjs` and `node --test tests/rp-211-continuity.test.js` in a checkout when possible. Confirm the checkpoint from Git history (latest commit updating CURRENT_STATUS.json), rather than trying to embed a commit's own hash inside itself. Compare that commit to the current head; if there is any later development not represented by the record, stop and reconcile. Review CI for the exact head; a baseline pass is not a new pass.
4. Check for other sessions, changes and recorded holds. Use isolated local work; if another writer is active, pause remote writes. Publish a single fast-forward commit against the exact expected branch head, with a conditional ref update or equivalent lease; never force-push, overwrite a concurrent change, or merge. If the head moves, re-read and reconcile. See OWNER_INSTRUCTIONS.md.
5. Read NEXT_ACTION.md; complete only approved source-only work. Ask the owner at external authorization, staging/device, paid-service and deployment gates.
6. Run targeted regression tests and full validation where available. Record actual results, commit/source baseline, next action, pending owner decisions and limitations. Update all affected continuity records in the same commit as the milestone. Preserve candidate runtime version for documentation-only changes.
7. Make an independently downloadable numbered restore ZIP, including a manifest with exact commit, integrity information and scope (full tracked source versus delta); provide updated master continuation and cumulative chronology TXT copies. Retain backups outside GitHub. Never include secret values, personal data or private conversations.
8. On TRANSFER, produce a checkpoint before switching; the owner opens the new chat and pastes the universal prompt. A new chat may not retrieve prior conversation context automatically. Recovery must work from repository records or verified backup, not model memory. Account/provider transfer remains unverified until rehearsed.

The stable root files are the current project-memory entry points. Historical numbered documents under docs/ and owner-held backups remain preserved; use them for detail, not as the current next-action record. RP-209 was the prior tested application source; RP-211 added continuity only and its exact-head CI passed. RP-212 repository-only transfer passed and was owner-confirmed. RP-210 source-only prayer push recovery candidate passed matching-head CI (50373265507, 6/6). RP-213 adds session-only notification health evidence; verify matching CI before RP-214. Hourly development is owner-paused; weekly/monthly reviews remain active. Actual notification delivery, physical-device acceptance and staging/provider gates remain unverified. Finish milestone reports with a specific ready-to-confirm GO prompt.
