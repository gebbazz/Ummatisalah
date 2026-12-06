'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261206000200_push_dispatch_claiming.sql'), 'utf8');
const dispatcher = fs.readFileSync(path.join(root, 'supabase/functions/dispatch-prayer-push/index.ts'), 'utf8');
const cron = fs.readFileSync(path.join(root, 'supabase/cron/setup_push_dispatch.sql.example'), 'utf8');
const config = fs.readFileSync(path.join(root, 'supabase/config.toml'), 'utf8');

test('RP-134 due-job claiming is bounded and safe against concurrent Cron invocations', () => {
  assert.match(migration, /for update of j skip locked/i);
  assert.match(migration, /interval '5 minutes'/i);
  assert.match(migration, /interval '10 minutes'/i);
  assert.match(migration, /least\(greatest\(coalesce\(p_limit, 25\), 1\), 50\)/i);
  assert.match(migration, /grant execute on function public\.claim_due_prayer_push_jobs\(integer\) to service_role/i);
  assert.match(migration, /revoke all on function public\.claim_due_prayer_push_jobs\(integer\) from public, anon, authenticated/i);
});

test('RP-134 dispatcher is protected by a server-only shared secret and VAPID private key', () => {
  assert.match(dispatcher, /PUSH_DISPATCH_SECRET/);
  assert.match(dispatcher, /x-dispatch-secret/);
  assert.match(dispatcher, /constantTimeEqual/);
  assert.match(dispatcher, /VAPID_PRIVATE_KEY/);
  assert.match(dispatcher, /VAPID_SUBJECT/);
  assert.match(dispatcher, /SUPABASE_SECRET_KEYS/);
  assert.match(config, /\[functions\.dispatch-prayer-push\][\s\S]*?verify_jwt = false/);
  assert.doesNotMatch(dispatcher, /console\.log\([^)]*privateKey/i);
});

test('RP-134 dispatcher sends generic minimal push content and handles permanent endpoint expiry', () => {
  assert.match(dispatcher, /from "jsr:@daaku\/webpush@0\.2\.0"/);
  assert.match(dispatcher, /await send\(subscription, payload/);
  assert.match(dispatcher, /A prayer-time reminder is ready\./);
  assert.match(dispatcher, /statusCode === 404 \|\| pushError\.statusCode === 410/);
  assert.match(dispatcher, /push_installations"[\s\S]*?delete\(\)/);
  assert.match(dispatcher, /attempt_count\) >= 3/);
  assert.match(dispatcher, /status: exhausted \? "failed" : "pending"/);
});

test('RP-134 Cron template stores secrets in Vault and schedules a one-minute dispatcher', () => {
  assert.match(cron, /vault\.create_secret/);
  assert.match(cron, /ummahsalah_project_url/);
  assert.match(cron, /ummahsalah_push_dispatch_secret/);
  assert.match(cron, /cron\.schedule/);
  assert.match(cron, /'\* \* \* \* \*'/);
  assert.match(cron, /x-dispatch-secret/);
  assert.match(cron, /YOUR_PROJECT_REF/);
  assert.match(cron, /REPLACE_WITH_RANDOM/);
});
