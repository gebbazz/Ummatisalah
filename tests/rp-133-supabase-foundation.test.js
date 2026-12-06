'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261206000100_push_notification_schema.sql'), 'utf8');
const config = fs.readFileSync(path.join(root, 'supabase/config.toml'), 'utf8');
const shared = fs.readFileSync(path.join(root, 'supabase/functions/_shared/push.ts'), 'utf8');
const subscriptions = fs.readFileSync(path.join(root, 'supabase/functions/push-subscriptions/index.ts'), 'utf8');
const scheduling = fs.readFileSync(path.join(root, 'supabase/functions/schedule-prayer-reminders/index.ts'), 'utf8');
const docs = fs.readFileSync(path.join(root, 'docs/RP-133-SUPABASE-SETUP.md'), 'utf8');

test('RP-133 private push tables enable RLS and expose no browser-role policies', () => {
  assert.match(migration, /create table if not exists public\.push_installations/i);
  assert.match(migration, /create table if not exists public\.prayer_push_jobs/i);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /revoke all on table public\.push_installations from anon, authenticated/i);
  assert.match(migration, /revoke all on table public\.prayer_push_jobs from anon, authenticated/i);
  assert.doesNotMatch(migration, /create policy/i);
});

test('RP-133 Edge Functions require an exact configured GitHub Pages origin', () => {
  assert.match(shared, /Deno\.env\.get\("APP_ORIGIN"\)/);
  assert.match(shared, /origin === allowedOrigin/);
  assert.match(subscriptions, /assertOrigin\(request\)/);
  assert.match(scheduling, /assertOrigin\(request\)/);
  assert.doesNotMatch(shared, /Access-Control-Allow-Origin.*\*/);
});

test('RP-133 subscription endpoint validation is HTTPS-only and allowlisted', () => {
  assert.match(subscriptions, /url\.protocol === "https:"/);
  assert.match(subscriptions, /fcm\.googleapis\.com/);
  assert.match(subscriptions, /push\.services\.mozilla\.com/);
  assert.match(subscriptions, /web\.push\.apple\.com/);
  assert.match(subscriptions, /validP256dh/);
  assert.match(subscriptions, /validAuthSecret/);
  assert.match(subscriptions, /installation_token_hash: tokenHash/);
  assert.match(shared, /crypto\.subtle\.digest\("SHA-256"/);
});

test('RP-133 scheduling limits request size, prayer names and future horizon', () => {
  assert.match(scheduling, /body\.reminders\.length > 48/);
  assert.match(scheduling, /Fajr.*Sunrise.*Dhuhr.*Asr.*Maghrib.*Isha/);
  assert.match(scheduling, /MAX_HORIZON_MS = 8 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(scheduling, /new Intl\.DateTimeFormat\("en", \{ timeZone: reminder\.timezone \}\)/);
  assert.match(scheduling, /status: "pending"/);
});

test('RP-133 service-role credentials are server-side and no real secrets are committed', () => {
  assert.match(shared, /SUPABASE_SECRET_KEYS/);
  assert.match(shared, /createClient\(url, serviceKey/);
  assert.match(config, /verify_jwt = false/);
  assert.doesNotMatch(config, /service_role|private_key|secret_key/i);
  assert.match(docs, /must never be embedded in the frontend/i);
  assert.match(docs, /No Supabase project URL, project reference, keys, VAPID credentials or APP_ORIGIN have been configured/);
});

test('RP-133 Free-plan setup keeps GitHub Pages as the frontend host', () => {
  assert.match(docs, /website and PWA remain hosted by GitHub Pages/i);
  assert.match(docs, /Free project only/i);
  assert.match(docs, /Do not enable a paid plan/i);
  assert.match(docs, /does not create a Supabase account\/project/i);
  assert.match(config, /project_id = "ummahsalah"/);
});
