-- RP-134: safely claim due push jobs and recover abandoned claims.
alter table public.prayer_push_jobs
  drop constraint if exists prayer_push_jobs_status_check;

alter table public.prayer_push_jobs
  add constraint prayer_push_jobs_status_check
  check (status in ('pending', 'processing', 'sent', 'expired', 'failed'));

alter table public.prayer_push_jobs
  add column if not exists locked_at timestamptz;

create or replace function public.claim_due_prayer_push_jobs(p_limit integer default 25)
returns table (
  job_id uuid,
  installation_id uuid,
  endpoint text,
  p256dh text,
  auth_secret text,
  prayer_name text,
  scheduled_at timestamptz,
  timezone text,
  attempt_count integer
)
language sql
security definer
set search_path = public, pg_temp
as $$
  with candidates as (
    select j.id
    from public.prayer_push_jobs as j
    join public.push_installations as i on i.id = j.installation_id
    where i.enabled = true
      and j.scheduled_at <= now()
      and j.scheduled_at >= now() - interval '10 minutes'
      and j.attempt_count < 3
      and (
        j.status = 'pending'
        or (j.status = 'processing' and j.locked_at < now() - interval '5 minutes')
      )
    order by j.scheduled_at asc
    for update of j skip locked
    limit least(greatest(coalesce(p_limit, 25), 1), 50)
  ),
  claimed as (
    update public.prayer_push_jobs as j
    set status = 'processing',
        attempt_count = j.attempt_count + 1,
        locked_at = now()
    from candidates as c
    where j.id = c.id
    returning j.id, j.installation_id, j.prayer_name, j.scheduled_at, j.timezone, j.attempt_count
  )
  select
    c.id,
    c.installation_id,
    i.endpoint,
    i.p256dh,
    i.auth_secret,
    c.prayer_name,
    c.scheduled_at,
    c.timezone,
    c.attempt_count
  from claimed as c
  join public.push_installations as i on i.id = c.installation_id;
$$;

revoke all on function public.claim_due_prayer_push_jobs(integer) from public, anon, authenticated;
grant execute on function public.claim_due_prayer_push_jobs(integer) to service_role;
