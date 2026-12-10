'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261206000400_atomic_push_installation_registration.sql'), 'utf8');
const schema = fs.readFileSync(path.join(root, 'supabase/migrations/20261206000100_push_notification_schema.sql'), 'utf8');
const registration = fs.readFileSync(path.join(root, 'supabase/functions/push-subscriptions/index.ts'), 'utf8');
const scheduling = fs.readFileSync(path.join(root, 'supabase/functions/schedule-prayer-reminders/index.ts'), 'utf8');

test('RP-137 installation registration is atomic, idempotent and server-role only', () => {
  assert.match(migration, /create or replace function public\.register_push_installation/i);
  assert.match(migration, /security definer/i);
  assert.match(migration, /set search_path = public, pg_temp/i);
  assert.match(migration, /delete from public\.push_installations[\s\S]*?where endpoint_hash = p_endpoint_hash/i);
  assert.match(migration, /on conflict \(installation_token_hash\) do update/i);
  assert.match(migration, /revoke all on function public\.register_push_installation[\s\S]*?from public, anon, authenticated/i);
  assert.match(migration, /grant execute on function public\.register_push_installation[\s\S]*?to service_role/i);
});

test('RP-137 subscription Edge Function delegates endpoint rotation to the atomic database RPC', () => {
  assert.match(registration, /admin\.rpc\("register_push_installation"/);
  assert.match(registration, /p_endpoint_hash: endpointHash/);
  assert.match(registration, /p_installation_token_hash: tokenHash/);
  assert.doesNotMatch(registration, /from\("push_installations"\)\.upsert/);
});

test('RP-137 schedule refresh preserves imminent reminders inside a 30-second delivery grace', () => {
  assert.match(scheduling, /\.gt\("scheduled_at", new Date\(Date\.now\(\) \+ 30_000\)\.toISOString\(\)\)/);
  assert.match(scheduling, /Replace only future pending jobs/);
});

test('RP-137 duplicate schedule refresh never resets an already-sent job to pending', () => {
  assert.match(scheduling, /ignoreDuplicates: true/);
  assert.match(scheduling, /onConflict: "installation_id,prayer_name,scheduled_at"/);
  assert.match(scheduling, /status: "pending"/);
  assert.match(schema, /unique \(installation_id, prayer_name, scheduled_at\)/i);
});
