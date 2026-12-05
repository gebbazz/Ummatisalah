# RP-115 — Notification denial and unsupported-browser fallback coverage

Date: 2026-12-05
Branch: rp-115-notification-fallback-coverage
Base: rp-114-browser-notification-integration

## Scope
- Verify denied browser notification permission is clearly explained.
- Verify a user click after denial does not call Notification.requestPermission again.
- Verify browsers without the Notification API display an explicit unsupported message and disable only the browser-notification control.
- Keep the local in-app reminder explanation and toast/chime fallback visible.
- Preserve the iOS Home Screen guidance and granted-permission service-worker dispatch coverage.

## Regression preservation
- Keep mobile and desktop Quran verse/chapter bookmark persistence.
- Keep Saad al-Ghamdi and Yasir al-Dawsari floating-player controls.
- Keep offline app-shell recovery/reconnect and two-tab update handover.
- No remote push subscription or guaranteed closed-app delivery is introduced.
- No production deployment, PR merge or physical-device verification in this milestone.

## Release metadata
- App version: 2026.12.05-RP115
- Service-worker cache: ummahsalah-v115-20261205
