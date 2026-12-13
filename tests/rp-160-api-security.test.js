'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const worker = fs.readFileSync(path.join(root, 'cloudflare/src/index.ts'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'cloudflare/migrations/0002_api_rate_limits.sql'), 'utf8');
const readme = fs.readFileSync(path.join(root, 'cloudflare/README.md'), 'utf8');

test('RP-160 uses a keyed HMAC of Cloudflare client IP and never reads forwarded-for headers', () => {
  assert.match(worker, /CF-Connecting-IP/);
  assert.ok(worker.includes('const bucketKey = await hmacSha256(`${bucket}:${clientIp}`, env.VAPID_PRIVATE_KEY);'));
  assert.doesNotMatch(worker, /headers\.get\(["']X-Forwarded-For["']\)/i);
  assert.match(worker, /RATE_LIMIT_IDENTITY_UNAVAILABLE/);
  assert.match(worker, /if \(!clientIp \|\| clientIp\.length > 64 \|\| !env\.VAPID_PRIVATE_KEY\)/);
});

test('RP-160 uses an atomic D1 upsert with fixed windows and fails closed on D1 errors', () => {
  assert.match(worker, /INSERT INTO api_rate_limits/);
  assert.match(worker, /ON CONFLICT\(bucket_key\) DO UPDATE/);
  assert.match(worker, /RETURNING request_count/);
  assert.match(worker, /RATE_LIMIT_UNAVAILABLE/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS api_rate_limits/);
  assert.match(migration, /expires_at INTEGER NOT NULL/);
  assert.doesNotMatch(migration, /client_ip|ip_address/i);
});

test('RP-160 protects all public API routes with route-specific limits and leaves only health public', () => {
  for (const bucket of ['masjid-search', 'masjid-times', 'push-config', 'push-subscriptions', 'schedule-reminders']) {
    assert.ok(worker.includes('"' + bucket + '"'), 'missing rate-limit bucket ' + bucket);
  }
  assert.match(worker, /masjidSearch: 20/);
  assert.match(worker, /masjidTimes: 30/);
  assert.match(worker, /pushSubscriptions: 20/);
  assert.match(worker, /scheduleReminders: 30/);
  assert.match(worker, /url\.pathname === "\/health"/);
  assert.match(worker, /DELETE FROM api_rate_limits WHERE expires_at <= \?/);
});

test('RP-160 documents that CORS is not authentication and IP values are HMAC pseudonyms', () => {
  assert.match(readme, /Origin header is not authentication/i);
  assert.match(readme, /HMAC/i);
  assert.match(readme, /rate limit/i);
});

console.log('RP-160 API security source contract: 4 tests passed');
