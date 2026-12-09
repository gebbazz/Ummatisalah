# UmmahSalah — continuation summary RP-118

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-118-browser-notification-count-isolation
Pull request: https://github.com/gebbazz/Ummatisalah/pull/28 (draft, unmerged)
Base: rp-117-quran-translation-audio-isolation
App version remains: 2026.12.05-RP117
Service-worker cache remains: ummahsalah-v117-20261205

## Why RP-118 exists
GitHub Actions run 47675512237 for RP-117 passed the Node regression job but failed the Chromium browser job in the granted-notification probe. The test asserted that exactly one showNotification call existed in the page-wide call list. The app can legitimately create a prayer reminder notification before the test's own explicit probe, so the list had two entries. This was a brittle absolute-count assertion, not evidence that the application dispatched an extra erroneous notification.

## Changes
- Browser test now snapshots the notification call count before the explicit service-worker probe and asserts exactly one additional call.
- Probe title/tag updated to RP-118 identifiers.
- GitHub Actions source ZIP artifact labels updated to RP-118.
- Added continuation summary, master continuation prompt and chronological prompt history.
- No application runtime code, prayer scheduler, notification UX, Quran audio, bookmarks, service worker, app version or cache key changed.

## Validation — successful GitHub Actions run #168
- Run ID: 47686811943
- Commit: a8f4d2321ed7641d1153f43e21a71dea3009df8e
- Node.js regression job: passed.
- Chromium browser job: passed.
- Mobile and desktop Quran bookmark persistence/navigation and Saad/Yasir floating-player play, pause, next and stop: passed.
- Notification permission is user-initiated: passed.
- iPhone/iPad Home Screen installation guidance: passed.
- Granted permission and service-worker notification dispatch: passed.
- Denied permission does not repeat the browser prompt: passed.
- Unsupported Notification API preserves the in-app reminder fallback: passed.
- Offline app-shell recovery, bookmark persistence and online reconnection: passed.
- Two-tab service-worker update handover and exactly one version announcement: passed.
- Complete RP-118 source ZIP artifact uploaded by CI and downloaded; outer and inner ZIP integrity checks passed.
- This browser suite uses deterministic API/audio fixtures for relevant UI checks; it does not prove live EveryAyah network availability or real audio playback.
- No physical-device testing, merge or production deployment.

## Next
1. Continue real EveryAyah network/audio playback verification for Saad al-Ghamdi and Yasir al-Dawsari.
2. Continue physical Android/iOS PWA, offline, prayer notification and update acceptance tests.
3. Keep PR #28 draft/unmerged; never deploy without explicit approval.
