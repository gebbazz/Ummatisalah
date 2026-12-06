# UmmahSalah — continuation summary RP-135

Date: 2026-12-06
Repository: https://github.com/gebbazz/Ummatisalah
Branch: rp-135-background-push-optin-ui
Base: rp-134-webpush-dispatch-cron
PR: pending CI; intended draft PR #45.
PR #44 RP-134 remains draft/open/unmerged. PR #43 RP-133 remains draft/open/unmerged. No deployment.

## Objective
Add an explicit user-controlled browser push opt-in flow and schedule the next seven days of prayer reminders from the application's existing selected-mosque calculation engine.

## Changes
- Added origin-checked public push-config Edge Function that returns only VAPID public key.
- Added UI section for Background Prayer Push, separate from existing local browser alerts.
- Permission request occurs only after explicit Enable Background Push click.
- Added PushManager subscription registration and random 32-byte installation token stored locally.
- Server registration receives the browser subscription; database stores SHA-256 installation token hash only.
- Added unsubscribe flow to revoke backend record, unsubscribe browser and clear token.
- Added seven-day reminder generation from getPrayerScheduleForDate and selected mosque timezone.
- Added iterative Intl local-time-to-UTC conversion for DST-aware schedule timestamps.
- Uses existing prayer toggles and timing preference; includes Fajr/Dhuhr/Asr/Maghrib/Isha and verified Friday Jumu'ah.
- Iqamah and Jumu'ah reminders are suppressed when mosque congregation schedule is unverified.
- Added Jumu'ah queue validation and schema migration.
- Refreshes schedule after relevant saved state changes and app foreground/reconnect.
- Added Node regression tests and Deno type-check for push-config.

## Not configured / not deployed
- PUSH_BACKEND_BASE_URL remains a placeholder, so the background push UI is intentionally disabled.
- No Supabase Free project, secrets, migrations, Edge Functions or Cron job deployed.
- No real PushSubscription or live push delivery tested.
- No production deployment.

## Validation
CI pending. Physical Android/iOS device acceptance remains pending.

## Next
1. Inspect RP-135 CI; fix actual errors without weakening tests.
2. Create and integrity-check full RP-135 source ZIP.
3. RP-136: harden backend lifecycle/idempotency and add integration tests for registration, schedule refresh, unsubscribe, push delivery/retry and timezone/DST schedule correctness.
4. Owner must create Supabase Free project, confirm GitHub Pages origin, configure secrets and explicitly authorize remote deployment.
5. Test real Android Chrome and iOS/iPadOS installed web app push before production.
