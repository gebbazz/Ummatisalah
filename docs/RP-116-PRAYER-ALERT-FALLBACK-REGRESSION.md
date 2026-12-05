# RP-116 — Prayer alert in-app fallback regression

Date: 2026-12-05
Branch: rp-116-prayer-alert-fallback-regression
Base: rp-115-notification-fallback-coverage

## Scope
- Exercise the real checkPrayerAdhanAlerts scheduler in a deterministic Node VM harness.
- Verify a due Fajr reminder still invokes the in-app alert toast when Notification.permission is denied.
- Verify the same in-app alert toast remains active when the Notification API is unsupported.
- Check reminder title, mosque name, alert severity and one-shot behavior.
- Do not introduce remote push, background delivery claims or changes to the prayer-time calculation.

## Regression preservation
- Keep the RP-115 denied-permission no-repeat and unsupported API browser tests.
- Keep mobile/desktop Quran bookmarks, Saad/Yasir floating-player controls, offline recovery and two-tab update tests.
- No production deployment, PR merge or physical-device verification in this milestone.

## Release metadata
- App version: 2026.12.05-RP116
- Service-worker cache: ummahsalah-v116-20261205
