# RP-136 — VAPID provisioning and prayer schedule verification

## Local VAPID secret generator

Run locally from the repository root:

```bash
node scripts/generate-vapid-secrets.cjs mailto:YOUR-REAL-CONTACT
```

The script generates:
- A P-256 VAPID private JWK.
- The VAPID subject contact string.
- A separate cryptographically random 32-byte dispatch secret.

It prints the secrets once to stdout. Copy them directly into the Supabase Dashboard → Edge Functions → Secrets. Do not paste the output into GitHub, commit it, save it in the repository, send it in chat, or include it in screenshots or logs. If a terminal transcript is shared, regenerate the secrets before use.

The script has no network access and does not deploy anything. It does not create a Supabase account or project.

## Prayer schedule verification

RP-136 adds deterministic tests for the client schedule generator:
- Seven-day schedule horizon.
- Daily prayer toggles.
- Friday Jumu'ah only when the selected mosque's timetable is verified.
- Iqamah suppression when congregation times are unverified.
- Selected mosque IANA timezone.
- Europe/Copenhagen spring and autumn DST conversions.
- Every scheduled timestamp must be in the future.

These tests exercise the app's actual scheduling functions with a deterministic clock and test prayer timetable. They do not prove that a real mosque's timetable is correct or that a browser push reaches a physical device.

## Owner setup remains pending

GitHub Pages remains the frontend host. Supabase Free remains backend-only. The project URL, APP_ORIGIN, VAPID secrets and dispatch secret are not configured. Do not deploy migrations, functions or Cron until the owner creates the Free project and explicitly authorizes remote setup.

No billing activation, production deployment, PR merge or real push delivery is part of RP-136.
