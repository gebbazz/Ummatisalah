# UmmahSalah — continuation summary RP-131

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-131-release-readiness-deployment-docs
Base: rp-130-multi-profile-isolation
PR: pending CI; intended draft PR #41.
PR #40 RP-130, #39 RP-129, #38 RP-128, #37 RP-127, #36 RP-126 and #35 RP-125 remain draft/open/unmerged unless rechecked. No deployment.

## Objective
Audit actual deployment instructions and create a fail-closed release-readiness gate. Correct stale instructions that omitted version.json and distinguish local in-app/browser alerts from real remote push delivery.

## Changes
- Updated DEPLOY_WEB_AND_IOS.md with complete root file requirements: index.html, sw.js, manifest.json, version.json and icon-512.jpg.
- Added HTTPS, correct MIME/scope, cache/CDN and staging guidance.
- Clarified Android Chrome and iOS Safari PWA install steps and required physical evidence.
- Removed unsupported assumptions that native app binaries or companion Android Studio packages are already available.
- Documented notification limitation: local browser reminders while app is open; no verified remote push server or closed-app delivery.
- Added RP-131 automated release-gate tests for files, manifest scope, deployment docs and truthful notification/native-app claims.
- Added RP-131 physical-device acceptance and release blocker checklist.
- No production runtime, manifest, service-worker, version, hosting configuration or deployment changes.

## Validation
Node and existing browser suites pending CI. Physical device tests remain pending. RP-131 is not deployment approval.

## Release decision
NOT READY FOR PRODUCTION RELEASE until physical device acceptance, any required push architecture and staging verification are complete. No merge or deploy without explicit owner approval.
