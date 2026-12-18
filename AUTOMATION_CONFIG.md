# Automation configuration and holds

Last observed 2026-12-18: hourly UmmahSalah Hybrid Development 2.0 is enabled under Continuation Protocol 2.1; latest recorded run completed without development progress. Weekly maintenance and monthly compatibility tasks are separate. No automation setting is changed by RP-211.

Recommended transition discussed with owner: pause only hourly development and retain weekly read-only maintenance and monthly compatibility checks; supervised interactive development is preferred during mosque/provider cooperation. The owner approved the continuity architecture, not an actual change to the hourly schedule. Confirm separately before changing it.

Scheduled runs must check latest owner instructions and current repository records instead of starting from stale hard-coded RP-209. Never assume a schedule record guarantees exclusive access. If interactive development or another writer is active, do not write. If owner chooses to pause, use the scheduling interface and verify the saved state. Do not treat this file as the schedule's live state. Protocol 2.2 remains proposed, not adopted.

Resume automation only after owner approval, reliable transfer and coordination, validated staging and external integration readiness. Maintenance reviews must never silently deploy or mutate production.
