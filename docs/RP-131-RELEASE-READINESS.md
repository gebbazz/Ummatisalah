# RP-131 — Release-readiness gate

## Scope
Documentation and automated release-gate checks only. No production application runtime, manifest, version, service worker, hosting configuration or deployment was changed in RP-131.

## Verified repository facts
- The service worker's required app shell is `./`, `./index.html`, `./manifest.json` and `./version.json`; `./icon-512.jpg` is optional to the install cache.
- The PWA manifest requests standalone display and uses a relative app scope.
- Service-worker registration is limited to HTTPS and localhost.
- The app's notification UI says local browser reminders operate while UmmahSalah is open, not remote push alerts.
- Browser notification permission is requested only following an explicit user action.
- This repository does not prove a configured push server or native iOS/Android release pipeline.
- Physical-device installation, offline relaunch, audio, update handover and notification behavior remain unverified.

## Automated release gate
- [ ] Root required deployment files are present.
- [ ] Manifest has standalone display and start URL inside scope.
- [ ] Worker required-core list includes the manifest and version metadata.
- [ ] Deployment guide names every required root file and mandates HTTPS.
- [ ] Deployment guide does not claim remote push or closed-app notifications.
- [ ] Deployment guide does not claim native app binaries are already configured.
- [ ] Existing Node, Chromium Quran, PWA, persistent-profile and update-handover suites pass.

## Physical-device acceptance — pending
| Platform | Install | Force-close/reopen | Offline relaunch | Both reciters | Bookmark persistence | Update handover | Prayer alerts |
|---|---|---|---|---|---|---|---|
| Android Chrome | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| iOS/iPadOS Safari | Pending | Pending | Pending | Pending | Pending | Pending | Pending |

Record model, OS, browser, deployed URL, commit, version, date and evidence for each physical test. Do not infer a pass from desktop Chromium or a simulated user-agent.

## Release blockers
1. Physical Android and iOS/iPadOS testing is outstanding.
2. Closed-app/background prayer notification delivery is not established; implement and validate a push architecture separately if required.
3. No reviewed staging deployment or production URL is evidenced by this repository snapshot.
4. Native store packages/signing and store submission are not established by this web/PWA branch.
5. Do not merge or deploy without explicit project-owner approval.

## Release decision
**NOT READY FOR PRODUCTION RELEASE** until the applicable blockers are resolved and documented. RP-131 is a release-readiness documentation/test milestone, not a deployment approval.
