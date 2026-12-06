# RP-132 — Background push event foundation

## Implemented in this checkpoint

The service worker now supports the browser-side delivery half of Web Push:

- Handles a browser-delivered `push` event when the browser has a valid push subscription and receives a push from a trusted push service.
- Accepts a compact JSON payload with optional `title`, `body`, `url` and `tag`.
- Applies bounded title/body/tag lengths and safe defaults.
- Restricts notification navigation to the application's own origin.
- On notification click, closes the notification, focuses/navigates an existing app window, or opens the app when no window is available.
- Keeps the standalone `sw.js` and the downloadable embedded worker source in `index.html` synchronized.
- Adds Node VM tests for valid push payloads, malformed payloads, external URL rejection, notification click routing and embedded worker parity.

The service worker does not calculate prayer times, infer a user's location, or schedule alerts. Those decisions belong on a trusted server using explicit user preferences and a verified prayer schedule.

## Not implemented yet — no closed-app notification claim

This checkpoint does **not** make background prayer notifications operational by itself. A real Web Push deployment still needs:

1. A trusted HTTPS backend/API to create and revoke subscriptions.
2. VAPID public/private key configuration; the private key must remain server-side and must never be committed to this repository or shipped to the browser.
3. Explicit opt-in consent and a browser-generated PushSubscription from each installation.
4. Authenticated subscription storage linked to the user's account or a carefully designed anonymous installation identity.
5. A scheduler/queue that computes prayer reminder times using the selected mosque's verified schedule and the user's chosen lead time.
6. A push sender that encrypts and sends payloads, handles expired/invalid subscriptions (for example 404/410), retries transient failures safely and deduplicates delivery.
7. User controls to pause, change, and revoke subscriptions; account deletion must remove associated subscription records.
8. Privacy/security review, rate limits, abuse protection, monitoring and real-device delivery tests.

Do not put precise location, sensitive account data, or unnecessary personal details in push payloads. Prefer generic notification text and resolve detailed prayer information after the app opens. Never send alerts based on unverified Iqamah or mosque schedules.

## Platform and hosting constraints

- Web Push requires HTTPS and browser/platform support. iOS/iPadOS Web Push is available for qualifying Home Screen web apps on supported OS versions; this must be verified on actual devices.
- Browser notification permission must follow a clear user gesture and explanation. Do not request it automatically at page load.
- Notification delivery timing is controlled by the browser and push service; it is not guaranteed to occur at an exact second.
- Android and iOS/iPadOS behavior, power-saving effects, permission revocation and subscription rotation require physical-device acceptance.
- A service-worker event handler alone cannot send push messages or wake itself on a timer.

## Backend selection is a required design decision

No backend provider, hosting environment, account credentials, VAPID keys or subscription database is configured in this repository. Do not invent these values or deploy a guessed endpoint. Before implementing the sender/scheduler, select the actual hosting/backend platform and provision secrets securely.

## Release status

RP-132 is a browser-side push-event foundation only. It is not a completed push notification system, not proof of closed-app prayer alert delivery, and not production deployment approval.
