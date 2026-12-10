# RP-150 — Browser push opt-in lifecycle acceptance

## Purpose

Exercise the real application notification controls in Chromium while replacing browser-owned push primitives and the remote Worker HTTP API with deterministic test doubles. This verifies the frontend's opt-in and opt-out sequence without registering a real device, creating a production push subscription, scheduling real reminders, or contacting the live Worker.

## Automated browser acceptance

The CI script `tests/browser/push-optin-lifecycle.playwright.cjs` verifies:

1. Before the user presses **Enable Background Push**, no notification permission request is made, no PushManager subscription is created, and no installation token is stored.
2. After explicit opt-in, permission is requested once.
3. The client fetches only the public VAPID key.
4. The browser subscription is sent to the configured API route with a random installation token.
5. The app computes upcoming prayer reminders using the selected mosque timezone and sends the schedule to the backend.
6. Explicit opt-out calls the backend unsubscribe route, unsubscribes the browser object, and removes the local installation token.
7. The test makes no live API requests and records no real subscription or scheduled job.

## What this does not prove

- Actual Worker/D1 request handling or live scheduled dispatch.
- VAPID key compatibility with a real browser push service.
- Delivery to a physical Android or iOS device.
- Notification presentation while the app is closed.
- Notification tap-through on a physical device.
- Reliability or exact-minute delivery.

The existing RP-149 Cloudflare TypeScript/dry-run and static backend regression checks remain separate evidence. Real-device acceptance remains a required RP-151 task.

## CI

The new browser test is included in `.github/workflows/test.yml` and runs after the existing multi-profile acceptance. It uses mocked browser push APIs and a mocked Worker API response.

## Production safeguards

This work updates only the release-candidate source branch. It does not merge PR #53, deploy GitHub Pages or Cloudflare Worker, mutate D1, rotate VAPID secrets, register a real device, or schedule a live prayer reminder.
