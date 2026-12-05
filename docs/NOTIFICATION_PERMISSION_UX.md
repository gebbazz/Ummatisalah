# RP-113 — Browser notification permission UX

Date: 2026-12-05
Branch: rp-113-notification-permission-ux
Base: rp-112-global-discovery-resilience

## Permission and capability states
- Check secure-context support and the Notification API before requesting permission.
- Request permission only after an explicit user click; never prompt automatically on page load.
- Display a localized status message for granted, default, denied, unsupported and insecure-context states.
- If permission is denied, explain that the site permission must be changed in browser settings; do not repeatedly prompt.
- On iPhone/iPad browsers, explain that notifications require adding UmmahSalah to the Home Screen and opening the installed app; do not show an impossible permission prompt from a regular browser tab.
- When browser notifications are granted, prefer ServiceWorkerRegistration.showNotification where available (including installed PWAs), with Notification constructor fallback.
- Keep in-app toast/chime alerts available when browser notifications are unavailable or denied.
- Explain that these are local reminders while UmmahSalah is open, not remote push alerts. Do not claim background delivery or guaranteed delivery while the app is closed/suspended.

## Regression coverage
- Test unsupported API, insecure context, iOS browser tab, iOS installed standalone app and denied permission.
- Verify localized status wiring, user-gesture permission request, in-app fallback and no remote Push API subscription code.
- Preserve existing prayer alert scheduling and service-worker/global-update behavior.

## Release metadata
- App version: 2026.12.05-RP113
- Service-worker cache: ummahsalah-v113-20261205
