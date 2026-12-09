'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const worker = fs.readFileSync(path.join(root, 'cloudflare/src/index.ts'), 'utf8');
const config = fs.readFileSync(path.join(root, 'cloudflare/wrangler.toml'), 'utf8');
const schema = fs.readFileSync(path.join(root, 'cloudflare/migrations/0001_push.sql'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'cloudflare/package.json'), 'utf8'));
const docs = fs.readFileSync(path.join(root, 'cloudflare/README.md'), 'utf8');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const supabaseMigration = fs.readFileSync(path.join(root, 'supabase/migrations/20261206000400_atomic_push_installation_registration.sql'), 'utf8');

test('RP-138 D1 migration executes on SQLite and creates the required indexed tables', () => {
  const script = [
    'import sqlite3,sys',
    'db=sqlite3.connect(":memory:")',
    'db.executescript(sys.argv[1])',
    'tables={r[0] for r in db.execute("select name from sqlite_master where type=\'table\'")}',
    'assert {"push_installations","prayer_push_jobs"}.issubset(tables)',
    'indexes={r[0] for r in db.execute("select name from sqlite_master where type=\'index\'")}',
    'assert {"prayer_push_jobs_due_idx","prayer_push_jobs_installation_idx"}.issubset(indexes)',
  ].join(';');
  execFileSync('python3', ['-c', script, schema], { stdio: 'pipe' });
});

test('RP-138 Worker provides the three app-compatible push endpoints and health check', () => {
  assert.match(worker, /\/api\/push-config/);
  assert.match(worker, /\/api\/push-subscriptions/);
  assert.match(worker, /\/api\/schedule-prayer-reminders/);
  assert.match(worker, /\/health/);
  assert.match(app, /https:\/\/ummahsalah-push-api\.gebbaz\.workers\.dev\/api/);
  assert.doesNotMatch(app, /YOUR_WORKER\.YOUR_SUBDOMAIN\.workers\.dev/);
  assert.match(app, /callPushBackend\('push-config'/);
  assert.match(app, /callPushBackend\('push-subscriptions'/);
  assert.match(app, /callPushBackend\('schedule-prayer-reminders'/);
  assert.match(app, /url\.hostname\.endsWith\('\.workers\.dev'\)/);
  assert.match(app, /url\.pathname === '\/api'/);
});

test('RP-138 Worker protects origins, installation tokens and push endpoints', () => {
  assert.match(worker, /request\.headers\.get\("Origin"\) === env\.APP_ORIGIN/);
  assert.doesNotMatch(worker, /Access-Control-Allow-Origin"\s*:\s*"\*"/);
  assert.match(worker, /SHA-256/);
  assert.match(worker, /validToken/);
  assert.match(worker, /url\.protocol === "https:"/);
  assert.match(worker, /ALLOWED_PUSH_HOSTS/);
  assert.match(worker, /VAPID_PRIVATE_KEY/);
});

test('RP-138 scheduled dispatcher is minute-based and conservative under Free CPU limits', () => {
  assert.match(config, /crons = \["\* \* \* \* \*"\]/);
  assert.match(worker, /async scheduled\(/);
  assert.match(worker, /WHERE status = 'pending' AND COALESCE\(retry_at, scheduled_at\) <= \?/);
  assert.match(worker, /buildPushPayload/);
  assert.match(worker, /status === 404|response\.status === 404/);
  assert.match(worker, /response\.status === 410/);
  assert.match(worker, /retry_at/);
});

test('RP-139 Cloudflare configuration targets the verified resources without embedded credentials', () => {
  assert.match(config, /^name = "ummahsalah-push-api"$/m);
  assert.match(config, /^binding = "DB"$/m);
  assert.match(config, /^database_name = "ummahsalah-push"$/m);
  assert.match(config, /^database_id = "62b5d908-002b-496c-9bac-23554837b14b"$/m);
  assert.match(config, /^APP_ORIGIN = "https:\/\/gebbazz\.github\.io"$/m);
  assert.doesNotMatch(config, /^\s*(VAPID_PRIVATE_KEY|VAPID_PUBLIC_KEY|VAPID_SUBJECT|CLOUDFLARE_API_TOKEN|API_TOKEN|account_id)\s*=/mi);
  assert.equal(pkg.dependencies['@block65/webcrypto-web-push'], '2.0.0');
  assert.match(docs, /never commit/i);
});

test('RP-138 repairs malformed RP-137 Supabase SQL function guard', () => {
  assert.match(supabaseMigration, /p_endpoint_hash !~ '\^\[0-9a-f\]\{64\}\$'/);
  assert.match(supabaseMigration, /p_installation_token_hash !~ '\^\[0-9a-f\]\{64\}\$'/);
  assert.match(supabaseMigration, /returning id into registered_id/);
  assert.doesNotMatch(supabaseMigration, /\n or p_installation_token_hash !~/);
});
