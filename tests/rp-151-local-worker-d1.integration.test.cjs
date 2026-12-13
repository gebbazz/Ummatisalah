'use strict';

const assert = require('node:assert/strict');
const { spawn, execFile } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(__dirname, '..');
const CLOUDFLARE = path.join(ROOT, 'cloudflare');
const WRANGLER = path.join(CLOUDFLARE, 'node_modules', '.bin', 'wrangler');
const CONFIG = path.join(CLOUDFLARE, 'wrangler.toml');
const APP_ORIGIN = 'https://gebbazz.github.io';
const INSTALLATION_TOKEN = 'rp151-local-integration-token-0123456789abcdef';
const PUSH_ENDPOINT = 'https://fcm.googleapis.com/fcm/send/rp151-local-test-endpoint';
const PUBLIC_KEY = 'B'.repeat(87);
const P256DH = 'A'.repeat(87);
const AUTH_SECRET = 'C'.repeat(22);

async function reservePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function runWrangler(args, options = {}) {
  const result = await execFileAsync(WRANGLER, [...args, '--config', CONFIG], {
    cwd: ROOT,
    env: process.env,
    timeout: 120_000,
    maxBuffer: 8 * 1024 * 1024,
    ...options
  });
  return result;
}

function parseJsonOutput(output) {
  const start = output.indexOf('[');
  if (start < 0) throw new Error('Wrangler did not return JSON output: ' + output.slice(-2000));
  for (let i = start; i < output.length; i += 1) {
    if (output[i] !== '[') continue;
    try {
      return JSON.parse(output.slice(i));
    } catch {
      // Continue in case Wrangler printed a non-JSON bracketed status line first.
    }
  }
  throw new Error('Could not parse Wrangler JSON output: ' + output.slice(-2000));
}

async function queryCounts(persistPath) {
  const sql = 'SELECT (SELECT COUNT(*) FROM push_installations) AS installations, (SELECT COUNT(*) FROM prayer_push_jobs) AS jobs';
  const result = await runWrangler([
    'd1', 'execute', 'ummahsalah-push',
    '--local',
    '--persist-to', persistPath,
    '--command', sql,
    '--json'
  ]);
  const payload = parseJsonOutput(result.stdout + '\n' + result.stderr);
  const rows = payload.flatMap(item => item.results || []);
  assert.equal(rows.length, 1, 'D1 count query returns one row');
  return {
    installations: Number(rows[0].installations),
    jobs: Number(rows[0].jobs)
  };
}

async function waitForWorker(child, baseUrl, output) {
  const deadline = Date.now() + 45_000;
  let lastError;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error('Wrangler exited before becoming ready.\n' + output());
    }
    try {
      const response = await fetch(baseUrl + '/health');
      if (response.ok) return;
      lastError = new Error('Health endpoint returned HTTP ' + response.status);
    } catch (error) {
      lastError = error;
    }
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  throw new Error('Local Worker did not become ready: ' + String(lastError) + '\n' + output());
}

async function request(baseUrl, pathname, { method = 'GET', origin = APP_ORIGIN, body, headers = {}, clientIp = '198.51.100.23' } = {}) {
  const response = await fetch(baseUrl + pathname, {
    method,
    headers: {
      ...(origin ? { Origin: origin } : {}),
      ...(clientIp !== null ? { 'CF-Connecting-IP': clientIp } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await response.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: response.status, headers: response.headers, body: json };
}

async function main() {
  assert.ok(fs.existsSync(WRANGLER), 'Cloudflare dependencies must be installed before this test');
  const persistPath = fs.mkdtempSync(path.join(os.tmpdir(), 'ummahsalah-rp151-d1-'));
  const port = await reservePort();
  const baseUrl = 'http://127.0.0.1:' + port;
  let child;
  let output = '';

  try {
    await runWrangler([
      'd1', 'migrations', 'apply', 'ummahsalah-push',
      '--local',
      '--persist-to', persistPath,
      '--force'
    ]);

    child = spawn(WRANGLER, [
      'dev',
      '--local',
      '--ip', '127.0.0.1',
      '--port', String(port),
      '--persist-to', persistPath,
      '--var', 'VAPID_PUBLIC_KEY:' + PUBLIC_KEY,
      '--var', 'VAPID_PRIVATE_KEY:rp151-local-only-not-a-real-private-key',
      '--var', 'VAPID_SUBJECT:mailto:rp151@example.invalid',
      '--config', CONFIG
    ], {
      cwd: ROOT,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    child.stdout.on('data', chunk => { output += chunk.toString(); });
    child.stderr.on('data', chunk => { output += chunk.toString(); });

    await waitForWorker(child, baseUrl, () => output);

    const health = await request(baseUrl, '/health', { origin: null });
    assert.equal(health.status, 200, 'health probe is public');
    assert.deepEqual(health.body, { ok: true });

    const preflight = await request(baseUrl, '/api/push-subscriptions', { method: 'OPTIONS' });
    assert.equal(preflight.status, 204, 'allowed-origin preflight succeeds');
    assert.equal(preflight.headers.get('access-control-allow-origin'), APP_ORIGIN);

    const blocked = await request(baseUrl, '/api/push-config', { origin: 'https://example.invalid' });
    assert.equal(blocked.status, 403, 'unapproved browser origin is rejected');


    const missingRateIdentity = await request(baseUrl, '/api/masjids?searchKey=Masjid%20Al-Iman', { clientIp: '' });
    assert.equal(missingRateIdentity.status, 503, 'provider routes fail closed when Cloudflare client identity is unavailable');
    assert.equal(missingRateIdentity.body.code, 'RATE_LIMIT_IDENTITY_UNAVAILABLE');

    let firstSearch;
    let lastSearch;
    for (let i = 0; i < 21; i += 1) {
      const result = await request(baseUrl, '/api/masjids?searchKey=Masjid%20Al-Iman', {
        clientIp: '198.51.100.23'
      });
      if (i === 0) firstSearch = result;
      if (i === 20) lastSearch = result;
    }
    assert.equal(firstSearch.status, 503, 'first provider request reaches the explicit unconfigured-key response');
    assert.equal(firstSearch.body.code, 'MASJIDI_NOT_CONFIGURED');
    assert.equal(lastSearch.status, 429, 'the twenty-first mosque search in one minute is rate limited');
    assert.equal(lastSearch.body.code, 'RATE_LIMIT_EXCEEDED');
    assert.equal(lastSearch.headers.get('x-ratelimit-limit'), '20');
    assert.ok(Number(lastSearch.headers.get('retry-after')) >= 1, 'rate-limit response tells the client when to retry');

    const otherClientSearch = await request(baseUrl, '/api/masjids?searchKey=Masjid%20Al-Iman', {
      clientIp: '198.51.100.24'
    });
    assert.equal(otherClientSearch.status, 503, 'a separate client IP has an independent rate-limit bucket');
    assert.equal(otherClientSearch.body.code, 'MASJIDI_NOT_CONFIGURED');

    const rateStats = await runWrangler([
      'd1', 'execute', 'ummahsalah-push', '--local', '--persist-to', persistPath,
      '--command',
      "SELECT COUNT(*) AS buckets, SUM(CASE WHEN bucket_key LIKE '%198.51.100.23%' THEN 1 ELSE 0 END) AS raw_ip_matches FROM api_rate_limits",
      '--json'
    ]);
    const rateRows = parseJsonOutput(rateStats.stdout + rateStats.stderr).flatMap(item => item.results || []);
    assert.equal(Number(rateRows[0].buckets), 2, 'rate-limit buckets are separated by client IP');
    assert.equal(Number(rateRows[0].raw_ip_matches || 0), 0, 'raw client IP addresses are not stored in D1');

    const config = await request(baseUrl, '/api/push-config');
    assert.equal(config.status, 200);
    assert.equal(config.body.vapidPublicKey, PUBLIC_KEY);

    const invalidToken = await request(baseUrl, '/api/push-subscriptions', {
      method: 'POST',
      body: { action: 'subscribe', installationToken: 'short', subscription: {} }
    });
    assert.equal(invalidToken.status, 400, 'invalid installation token is rejected');

    const invalidEndpoint = await request(baseUrl, '/api/push-subscriptions', {
      method: 'POST',
      body: {
        action: 'subscribe',
        installationToken: INSTALLATION_TOKEN,
        subscription: {
          endpoint: 'https://example.invalid/not-a-push-service',
          keys: { p256dh: P256DH, auth: AUTH_SECRET }
        }
      }
    });
    assert.equal(invalidEndpoint.status, 400, 'unapproved push endpoint host is rejected');

    const subscribe = await request(baseUrl, '/api/push-subscriptions', {
      method: 'POST',
      body: {
        action: 'subscribe',
        installationToken: INSTALLATION_TOKEN,
        timezone: 'Europe/Copenhagen',
        subscription: {
          endpoint: PUSH_ENDPOINT,
          keys: { p256dh: P256DH, auth: AUTH_SECRET }
        }
      }
    });
    assert.equal(subscribe.status, 200);
    assert.deepEqual(subscribe.body, { ok: true, subscribed: true });

    let counts = await queryCounts(persistPath);
    assert.deepEqual(counts, { installations: 1, jobs: 0 }, 'subscription is persisted in local D1');

    const scheduledAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const reminder = {
      prayer_name: 'Fajr',
      scheduled_at: scheduledAt,
      timezone: 'Europe/Copenhagen'
    };
    const schedule = await request(baseUrl, '/api/schedule-prayer-reminders', {
      method: 'POST',
      body: { installationToken: INSTALLATION_TOKEN, reminders: [reminder] }
    });
    assert.equal(schedule.status, 200);
    assert.deepEqual(schedule.body, { ok: true, scheduled: 1 });

    counts = await queryCounts(persistPath);
    assert.deepEqual(counts, { installations: 1, jobs: 1 }, 'valid reminder is persisted in local D1');

    const duplicate = await request(baseUrl, '/api/schedule-prayer-reminders', {
      method: 'POST',
      body: { installationToken: INSTALLATION_TOKEN, reminders: [reminder] }
    });
    assert.equal(duplicate.status, 200);
    counts = await queryCounts(persistPath);
    assert.deepEqual(counts, { installations: 1, jobs: 1 }, 'unique installation/prayer/time constraint prevents duplicate jobs');

    const invalidPrayer = await request(baseUrl, '/api/schedule-prayer-reminders', {
      method: 'POST',
      body: {
        installationToken: INSTALLATION_TOKEN,
        reminders: [{ ...reminder, prayer_name: 'NotAPrayer', scheduled_at: new Date(Date.now() + 6 * 60_000).toISOString() }]
      }
    });
    assert.equal(invalidPrayer.status, 400, 'unknown prayer name is rejected');

    const invalidTimezone = await request(baseUrl, '/api/schedule-prayer-reminders', {
      method: 'POST',
      body: {
        installationToken: INSTALLATION_TOKEN,
        reminders: [{ ...reminder, timezone: 'Not/A_Timezone', scheduled_at: new Date(Date.now() + 6 * 60_000).toISOString() }]
      }
    });
    assert.equal(invalidTimezone.status, 400, 'invalid IANA timezone is rejected');

    const invalidHorizon = await request(baseUrl, '/api/schedule-prayer-reminders', {
      method: 'POST',
      body: {
        installationToken: INSTALLATION_TOKEN,
        reminders: [{ ...reminder, scheduled_at: new Date(Date.now() + 10 * 24 * 60 * 60_000).toISOString() }]
      }
    });
    assert.equal(invalidHorizon.status, 400, 'reminder outside the eight-day horizon is rejected');

    counts = await queryCounts(persistPath);
    assert.deepEqual(counts, { installations: 1, jobs: 1 }, 'rejected schedule payloads do not mutate D1');

    const unsubscribe = await request(baseUrl, '/api/push-subscriptions', {
      method: 'POST',
      body: { action: 'unsubscribe', installationToken: INSTALLATION_TOKEN }
    });
    assert.equal(unsubscribe.status, 200);
    assert.deepEqual(unsubscribe.body, { ok: true, subscribed: false });

    counts = await queryCounts(persistPath);
    assert.deepEqual(counts, { installations: 0, jobs: 0 }, 'unsubscribe removes installation and its queued jobs from local D1');

    const missingInstallation = await request(baseUrl, '/api/schedule-prayer-reminders', {
      method: 'POST',
      body: { installationToken: INSTALLATION_TOKEN, reminders: [reminder] }
    });
    assert.equal(missingInstallation.status, 404, 'an unsubscribed installation cannot schedule reminders');

    console.log('PASS RP-151 local Worker/D1 integration: health, CORS, config, validation, subscribe, schedule, deduplication, unsubscribe and D1 cleanup');
  } finally {
    if (child && child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([
        new Promise(resolve => child.once('exit', resolve)),
        new Promise(resolve => setTimeout(resolve, 5000))
      ]);
    }
    fs.rmSync(persistPath, { recursive: true, force: true });
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
