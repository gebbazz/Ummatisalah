-- RP-135: allow verified Friday Jumu'ah reminders in the server queue.
alter table public.prayer_push_jobs
  drop constraint if exists prayer_push_jobs_prayer_name_check;

alter table public.prayer_push_jobs
  add constraint prayer_push_jobs_prayer_name_check
  check (prayer_name in ('Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Jumuah'));
