# UmmahSalah — Prayer alert scheduling requirements

Status: Active project requirement, introduced in RP-109.

## Alert timing behavior
- The Alert Timing selector is functional, not presentation-only.
- Values `0`, `10`, and `15` trigger enabled prayer reminders at Adhan time, 10 minutes before, or 15 minutes before, using the selected mosque's local prayer schedule and timezone.
- Value `iqamah` suppresses the separate Adhan lead reminder and delegates to the existing exact Iqamah-time alert path.
- Each Fajr, Dhuhr, Asr, Maghrib and Isha reminder respects its corresponding `state.prayerAlerts` toggle.
- A due alert is delivered once within its scheduled local minute during normal foreground ticking.
- On foreground visibility, pageshow, focus, or online recovery, run an immediate bounded catch-up check. Resume recovery may deliver an enabled reminder up to five minutes after its scheduled local target; ordinary one-second ticks retain the one-minute window.
- Lifecycle recovery never bypasses persisted duplicate keys. It is not background push delivery and does not promise alerts while the app is closed or suspended.
- Delivered keys are saved in app state to prevent duplicate reminders after a reload.
- For a next-day prayer whose lead time falls before local midnight, compute the reminder on the preceding mosque-local date.
- Browser notifications are shown only when permission is granted; in-app toast feedback remains available without notification permission.
- This is an in-app/foreground scheduler, not remote push scheduling. Closed or suspended browsers cannot be guaranteed to deliver a reminder at its exact time.

## Safety and compatibility
- Keep mosque-local date/time distinct from device-local date/time.
- Do not alter prayer calculations, calculation method, Asr method, high-latitude rule, verified Iqamah schedules, or mosque offsets.
- Preserve the RP-108 timezone offset and cache isolation fixes.
- Preserve the RP-107 Web Locks update announcement and RP-106 offline-safe service worker.
- Never use unverified congregation placeholders to schedule Iqamah alerts.

## Regression coverage
- 15-minute reminder fires at the selected mosque-local target minute.
- Same reminder is not duplicated during repeated ticker calls or page reloads.
- A next-day Fajr at 00:10 with a 15-minute lead fires at 23:55 on the preceding local date.
- Iqamah mode does not emit a duplicate Adhan lead reminder.
- Disabled prayer toggles suppress their own reminders.
- Existing mobile/desktop Quran, offline recovery, service-worker and multi-tab update regressions continue to pass.
