# RP-114 — Browser notification integration verification

Date: 2026-12-05
Branch: rp-114-browser-notification-integration
Base: rp-113-notification-permission-ux

## Scope
- Validate notification permission behavior in a real Chromium browser session, in addition to Node helper tests.
- Confirm the app does not request permission automatically when the page opens.
- Confirm Notification.requestPermission is called only after the explicit Enable Browser Alerts button is clicked.
- Simulate an iPhone Safari user agent and verify the regular browser tab receives Home Screen installation guidance.
- Grant notification permission in Chromium and verify ServiceWorkerRegistration.showNotification can display a notification that is returned by getNotifications.
- Keep notification semantics accurate: these are local reminders while the app is open; no remote push subscription or guaranteed closed-app delivery is implemented.

## Regression preservation
- Keep existing mobile and desktop Quran verse/chapter bookmark persistence tests.
- Keep Saad al-Ghamdi and Yasir al-Dawsari floating-player playback/control tests.
- Keep offline app-shell recovery/reconnect tests.
- Keep two-tab service-worker update handover and exactly-one-announcement tests.
- No production deployment, PR merge or physical iOS/Android device test is performed by this milestone.

## Release metadata
- App version: 2026.12.05-RP114
- Service-worker cache: ummahsalah-v114-20261205
