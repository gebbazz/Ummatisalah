# UmmahSalah — continuation summary RP-118

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-118-browser-notification-count-isolation
Base: rp-117-quran-translation-audio-isolation
App version remains: 2026.12.05-RP117
Service-worker cache remains: ummahsalah-v117-20261205

## Why RP-118 exists
GitHub Actions run 47675512237 for RP-117 passed the Node regression job but failed the Chromium browser job in the granted-notification probe. The test asserted that exactly one showNotification call existed in the page-wide call list. The app can legitimately create a prayer reminder notification before the test's own explicit probe, so the list had two entries. This is a brittle absolute-count assertion, not evidence that the application dispatched an extra erroneous notification.

## Changes
- Browser test now snapshots the notification call count before the explicit service-worker probe and asserts exactly one additional call.
- Probe title/tag updated to RP-118 identifiers.
- GitHub Actions source ZIP artifact labels updated to RP-118.
- Chronological prompt history updated.
- No application runtime code, prayer scheduler, notification UX, Quran audio, bookmarks, service worker, app version or cache key changed.

## Validation
- RP-117 run 47675512237: Node job passed; Chromium job failed at the absolute notification-call count assertion. Earlier browser groups in that run passed: mobile and desktop Quran bookmark/player checks, explicit notification permission flow, and iOS/iPadOS Home Screen guidance.
- RP-118 CI is pending. Do not claim browser tests pass until the new run completes.
- No merge, production deployment or physical-device testing.

## Next
1. Run RP-118 CI and inspect both jobs.
2. If the browser suite passes, download and verify the RP-118 source artifact ZIP.
3. If another failure occurs, inspect the exact job log and make the narrowest behavior-preserving fix.
4. Continue remaining real network audio and physical-device acceptance gates.
5. Keep PR draft/unmerged; never deploy without explicit approval.
