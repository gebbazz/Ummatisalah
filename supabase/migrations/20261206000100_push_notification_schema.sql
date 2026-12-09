-- RP-133: private storage for consent-based Web Push installations and prayer reminders.
-- Browser clients must never receive the service-role key or direct table privileges.

create extension if not exists pgcrypto;

create table if not exists public.push_installations (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  endpoint_hash text not null unique,
  p256dh text not null,
  auth_secret text not null,
  installation_token_hash text not null unique,
  timezone text not null default 'UTC',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.prayer_push_jobs (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references public.push_installations(id) on delete cascade,
  prayer_name text not null check (prayer_name in ('Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha')),
  scheduled_at timestamptz not null,
  timezone text not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'expired', 'failed')),
  attempt_count integer not null default 0 check (attempt_count between 0 and 5),
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (installation_id, prayer_name, scheduled_at)
);

create index if not exists prayer_push_jobs_due_idx
  on public.prayer_push_jobs (scheduled_at)
  where status = 'pending';

create index if not exists prayer_push_jobs_installation_idx
  on public.prayer_push_jobs (installation_id, scheduled_at);

alter table public.push_installations enable row level security;
alter table public.prayer_push_jobs enable row level security;

-- No anon/authenticated policies are intentionally created. Only Edge Functions
-- using the server-side secret key may read or mutate push endpoints and jobs.
revoke all on table public.push_installations from anon, authenticated;
revoke all on table public.prayer_push_jobs from anon, authenticated;
grant all on table public.push_installations to service_role;
grant all on table public.prayer_push_jobs to service_role;

comment on table public.push_installations is
  'Private Web Push endpoints. Endpoint and browser keys are sensitive; access only through trusted Edge Functions.';
comment on table public.prayer_push_jobs is
  'Prayer reminder queue populated from client-computed verified prayer times; dispatched by a scheduled Edge Function.';
