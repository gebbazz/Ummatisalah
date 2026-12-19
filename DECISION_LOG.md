# Decision log

| Date | Decision | Reason / qualification |
| --- | --- | --- |
| 2026-12-16 | Defer Iftar/Taraweeh; protect official Al-Iman schedule and verified integration | Owner priorities; provider authorization and exact identity required |
| 2026-12-17 | Separate free staging, synthetic-only and fail closed | Owner-provisioned resources; no app activation or migration |
| 2026-12-17 | Hourly development under Protocol 2.1 | Owner approved continuing safe milestones within a session; subsequent runs repeatedly blocked |
| 2026-12-18 | Prefer supervised interactive development during mosque cooperation | Discussed and recommended; actual scheduling pause not separately authorized |
| 2026-12-18 | Implement permanent continuity architecture now | Explicit owner request; move RP-211 before pending RP-210 without renumbering |
| 2026-12-18 | Stable root documents plus exact-head verification, local checker and backup manifest | Portable bootstrap that does not depend on AI memory; current commit resolved from Git history to avoid a self-referential hash |
| 2026-12-18 | Next RP-212 read-only new-chat rehearsal, then RP-210 | Test continuity before relying on it; alternate accounts/providers remain separate acceptance checks |
| 2026-12-18 | Confirm RP-212, approve RP-210 and ready-to-confirm GO prompts | Repository-only transfer passed; alternate account/provider pending |
| 2026-12-18 | Pause hourly development only and publish RP-210 to draft PR 67 for CI | Explicit owner approval; verified hourly paused, other schedules unchanged; no merge or deploy |
| 2026-12-19 | Implement RP-213 after passing RP-210 CI and restore check | Session-only observation, no delivery claims, no new health API or telemetry; physical-device gate separate |

| 2026-12-19 | RP-214 local preparation only | Run 386 red due to one formatting-sensitive assertion; correct local test without changing runtime, preserve exact remote head separately; explicit publication approval before further CI. |

| 2026-12-20 | Owner-approved RP-215 draft-only publication | Exact-head lease, no forced ref, no merge/deploy/notification/production change; external manifest records matching CI. |

| 2026-12-20 | RP-216 local-only synthetic marker and health contract | Node in-memory fixture, reserved .invalid origin, strict plan and verified fixture claims; no live auth or binding attestation. Previous RP-215 CI green. |

| 2026-12-20 | Owner-approved RP-217 draft-only publication | Atomic expected-head update; keep synthetic local fixture isolated from runtime; exact CI evidence externally recorded. |

| 2026-12-20 | RP-218 local-only staging entrypoint/auth/migration review | Signed synthetic JWT with pinned ephemeral public key; isolated transaction rehearsal; no live Worker/auth/migration or production imports. |

| 2026-12-20 | Owner-authorized RP-219 draft publication only | Conditional fast-forward; local synthetic design not live Access or D1; actual matching CI recorded externally. |
