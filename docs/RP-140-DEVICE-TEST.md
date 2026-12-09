# RP-140 controlled device test preparation

Base: bfdd76683897c6df0a79aabdcf4f56df94bef9ca. RP-139 CI passed both jobs (run 48192105601). Source archive artifact 16230713638 expires January 8, 2027.

RP-140 fixes notification destination resolution for the GitHub Pages project scope, including legacy root-relative backend payloads. The embedded worker is synchronized and regression tests cover project scope and unrelated windows. No production release/version change yet. The backend URL remains a placeholder until owner-approved staging or production integration.

## Acceptance plan
1. Validate the isolated branch in CI. Do not merge or deploy.
2. Obtain approval for a separate test hosting origin and corresponding isolated backend configuration or an explicitly approved production integration; do not silently broaden CORS or alter the live Worker.
3. On a supported physical test device, explicitly opt in. iOS requires the installed Home Screen app. Confirm subscription registration and a scheduled prayer job via aggregate D1 counts, never dump subscription credentials.
4. Close the app and verify receipt at the expected prayer time, then tap the notification and verify the project path. A sent status is not proof of display.
5. Disable background push and verify the test installation and associated jobs are removed. Record actual observed evidence, not assumptions.

Remaining risks: historical Worker errors, VAPID key-pair compatibility, free-tier dispatch capacity, limited scheduler observations and unverified device delivery. Independent private backup required. No private keys or live subscription data in backups. Preserve existing features; release cache/version identifiers must be updated coherently before any approved deployment.
