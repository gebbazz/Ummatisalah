# RP-135 — Client opt-in and prayer reminder scheduling

## User-facing changes

- Added a separate Background Prayer Push section to the Prayer & Adhan Alerts view.
- Kept the existing local browser alert button and local reminder fallback intact.
- Background push remains opt-in and requests notification permission only after the user presses Enable Background Push.
- On supported installed browsers, the app obtains a browser PushSubscription, registers it with the Supabase backend and stores a random installation token locally.
- The server stores only the SHA-256 hash of that installation token.
- Added a Disable action that revokes the server installation record, unsubscribes the browser PushSubscription and clears the local installation token.
- Added a status message distinguishing backend-not-configured, unsupported, blocked, enabled and disabled states.

## Prayer schedule generation

- The app computes the next seven days from its existing `getPrayerScheduleForDate` engine and the selected mosque's IANA timezone.
- Uses the existing prayer alert toggles and alert timing preference (Adhan, 10 minutes before, 15 minutes before, or Iqamah).
- Uses an iterative Intl-based local-time-to-UTC conversion to account for timezone and daylight-saving transitions.
- Daily reminders cover Fajr, Dhuhr, Asr, Maghrib and Isha.
- Friday Jumu'ah reminders are queued only when the selected mosque's congregation schedule is marked verified.
- Iqamah reminders are not queued when the selected mosque's congregation schedule is unverified.
- Added Jumu'ah to the server's allowed prayer queue values.
- Refreshes the server queue when relevant application state is saved and when the app returns to the foreground or reconnects.

The server queue is based on the app's selected mosque and existing calculation engine. It does not derive prayer times from GPS or invent mosque timetables.

## Not configured yet

The frontend intentionally contains a placeholder:

`PUSH_BACKEND_BASE_URL = 'https://YOUR_PROJECT_REF.supabase.co/functions/v1'`

This means the background push button remains disabled until the owner creates a Supabase Free project and the real project URL is configured in a later reviewed change.

No Supabase project, APP_ORIGIN, VAPID key, database password, secret API key or dispatch secret has been created or added. No migrations, Edge Functions or Cron jobs have been deployed. No real subscription or push delivery has been tested.

## Manual owner setup after Supabase Free project creation

1. Confirm the GitHub Pages site URL in repository Settings → Pages.
2. Set Supabase Edge Function secret `APP_ORIGIN` to the exact origin (scheme + host, no path).
3. Generate and store `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` and `PUSH_DISPATCH_SECRET` as server-side Supabase secrets.
4. Configure `PUSH_BACKEND_BASE_URL` to the project's `https://PROJECT_REF.supabase.co/functions/v1` endpoint in a reviewed source change.
5. Apply all Supabase migrations and deploy the four Edge Functions.
6. Install the Vault-backed Cron SQL from the RP-134 example.
7. Test a single opted-in Android device and a supported iOS/iPadOS Home Screen app before broader use.

Do not enable billing or upgrade the Supabase project. Do not commit any private credentials. This milestone does not perform any remote setup or deployment.

## Platform and timing limits

- iPhone/iPad users must add the web app to the Home Screen and open the installed app before enabling push.
- Background delivery depends on platform/browser support, permission, battery/network policy and the browser push service.
- Supabase Cron polls once per minute; notifications are not guaranteed at the exact prayer minute.
- The app continues to show its existing in-app/local reminder fallback.
- Physical Android Chrome and iOS/iPadOS Safari tests remain pending.
