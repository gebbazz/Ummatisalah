-- RP-137: atomically register/rotate a push endpoint for one browser installation.
-- The endpoint is a capability URL; the browser installation token is stored only as a hash.

create or replace function public.register_push_installation(
  p_endpoint text,
  p_endpoint_hash text,
  p_p256dh text,
  p_auth_secret text,
  p_installation_token_hash text,
  p_timezone text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  registered_id uuid;
begin
  if p_endpoint is null or length(p_endpoint) > 2048 or p_endpoint !~ '^https://' then
    raise exception 'Invalid push endpoint';
  end if;
  if p_endpoint_hash is null or p_installation_token_hash is null or
     p_endpoint_hash !~ '^[0-9a-f]{64}
    raise exception 'Invalid endpoint or installation token hash';
  end if;
  if p_p256dh is null or length(p_p256dh) < 80 or length(p_p256dh) > 100 then
    raise exception 'Invalid p256dh key';
  end if;
  if p_auth_secret is null or length(p_auth_secret) < 16 or length(p_auth_secret) > 64 then
    raise exception 'Invalid auth secret';
  end if;
  if p_timezone is null or length(p_timezone) > 80 then
    raise exception 'Invalid timezone';
  end if;

  delete from public.push_installations
  where endpoint_hash = p_endpoint_hash
    and installation_token_hash <> p_installation_token_hash;

  insert into public.push_installations (
    endpoint, endpoint_hash, p256dh, auth_secret, installation_token_hash,
    timezone, enabled, created_at, updated_at, last_seen_at
  ) values (
    p_endpoint, p_endpoint_hash, p_p256dh, p_auth_secret, p_installation_token_hash,
    p_timezone, true, now(), now(), now()
  )
  on conflict (installation_token_hash) do update set
    endpoint = excluded.endpoint,
    endpoint_hash = excluded.endpoint_hash,
    p256dh = excluded.p256dh,
    auth_secret = excluded.auth_secret,
    timezone = excluded.timezone,
    enabled = true,
    updated_at = now(),
    last_seen_at = now()
  returning id into registered_id;

  return registered_id;
end;
$$;

revoke all on function public.register_push_installation(text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.register_push_installation(text, text, text, text, text, text)
  to service_role;
 or p_installation_token_hash !~ '^[0-9a-f]{64}
    raise exception 'Invalid endpoint or installation token hash';
  end if;
  if p_p256dh is null or length(p_p256dh) < 80 or length(p_p256dh) > 100 then
    raise exception 'Invalid p256dh key';
  end if;
  if p_auth_secret is null or length(p_auth_secret) < 16 or length(p_auth_secret) > 64 then
    raise exception 'Invalid auth secret';
  end if;
  if p_timezone is null or length(p_timezone) > 80 then
    raise exception 'Invalid timezone';
  end if;

  delete from public.push_installations
  where endpoint_hash = p_endpoint_hash
    and installation_token_hash <> p_installation_token_hash;

  insert into public.push_installations (
    endpoint, endpoint_hash, p256dh, auth_secret, installation_token_hash,
    timezone, enabled, created_at, updated_at, last_seen_at
  ) values (
    p_endpoint, p_endpoint_hash, p_p256dh, p_auth_secret, p_installation_token_hash,
    p_timezone, true, now(), now(), now()
  )
  on conflict (installation_token_hash) do update set
    endpoint = excluded.endpoint,
    endpoint_hash = excluded.endpoint_hash,
    p256dh = excluded.p256dh,
    auth_secret = excluded.auth_secret,
    timezone = excluded.timezone,
    enabled = true,
    updated_at = now(),
    last_seen_at = now()
  returning id into registered_id;

  return registered_id;
end;
$$;

revoke all on function public.register_push_installation(text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.register_push_installation(text, text, text, text, text, text)
  to service_role;
 then
    raise exception 'Invalid endpoint or installation token hash';
  end if;
  if p_p256dh is null or length(p_p256dh) < 80 or length(p_p256dh) > 100 then
    raise exception 'Invalid p256dh key';
  end if;
  if p_auth_secret is null or length(p_auth_secret) < 16 or length(p_auth_secret) > 64 then
    raise exception 'Invalid auth secret';
  end if;
  if p_timezone is null or length(p_timezone) > 80 then
    raise exception 'Invalid timezone';
  end if;

  delete from public.push_installations
  where endpoint_hash = p_endpoint_hash
    and installation_token_hash <> p_installation_token_hash;

  insert into public.push_installations (
    endpoint, endpoint_hash, p256dh, auth_secret, installation_token_hash,
    timezone, enabled, created_at, updated_at, last_seen_at
  ) values (
    p_endpoint, p_endpoint_hash, p_p256dh, p_auth_secret, p_installation_token_hash,
    p_timezone, true, now(), now(), now()
  )
  on conflict (installation_token_hash) do update set
    endpoint = excluded.endpoint,
    endpoint_hash = excluded.endpoint_hash,
    p256dh = excluded.p256dh,
    auth_secret = excluded.auth_secret,
    timezone = excluded.timezone,
    enabled = true,
    updated_at = now(),
    last_seen_at = now()
  returning id into registered_id;

  return registered_id;
end;
$$;

revoke all on function public.register_push_installation(text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.register_push_installation(text, text, text, text, text, text)
  to service_role;
