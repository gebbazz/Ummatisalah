'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const designDir = path.join(__dirname, '../cloudflare/design');
const apiPromise = import('../cloudflare/design/rp-203-local-runtime-boundary.mjs');

const wrangler = fs.readFileSync(path.join(__dirname, '../cloudflare/wrangler.toml'), 'utf8');
const capture = (pattern, label) => {
  const match = wrangler.match(pattern);
  assert.ok(match, 'production Wrangler config contains ' + label);
  return match[1];
};
const production = Object.freeze({
  workerName: capture(/^name\s*=\s*"([^"]+)"/m, 'Worker name'),
  databaseName: capture(/database_name\s*=\s*"([^"]+)"/m, 'D1 name'),
  databaseId: capture(/database_id\s*=\s*"([^"]+)"/m, 'D1 ID'),
  appOrigin: capture(/APP_ORIGIN\s*=\s*"([^"]+)"/m, 'Pages origin'),
  cronEnabled: /crons\s*=\s*\[\s*"[^"]+"\s*\]/m.test(wrangler),
});

async function fixture() {
  const { createRp203SyntheticPlan, createRp203LocalSyntheticRuntime } = await apiPromise;
  const plan = createRp203SyntheticPlan();
  const db = { syntheticLocal: true, remote: false, prepare() { throw new Error('stub DB must not be queried'); } };
  let calls = 0;
  const strictScheduleHandler = async request => {
    calls++;
    return new Response(JSON.stringify({ mode: 'synthetic-local-reference', ok: true,
      path: new URL(request.url).pathname, publicationAuthorized: false }),
    { status: 200, headers: { 'cache-control': 'no-store' } });
  };
  const runtime = createRp203LocalSyntheticRuntime({
    mode: 'synthetic-local-reference', plan, production, db, strictScheduleHandler,
  });
  return { plan, db, runtime, get calls() { return calls; } };
}

test('RP203 accepts only a distinct localhost synthetic plan against the checked-in production config', async () => {
  const { createRp203SyntheticPlan, validateRp203SyntheticPlan } = await apiPromise;
  const plan = createRp203SyntheticPlan();
  const result = validateRp203SyntheticPlan(plan, production);
  assert.equal(result.ok, true);
  assert.equal(result.status, 'local-only-reference');
  assert.equal(result.deploymentAuthorized, false);
  assert.deepEqual(result.blockers, []);
  assert.notEqual(plan.workerName, production.workerName);
  assert.notEqual(plan.databaseName, production.databaseName);
  assert.notEqual(plan.databaseId, production.databaseId);
  assert.notEqual(plan.appOrigin, production.appOrigin);
});

test('RP203 rejects production bindings and every activation flag', async () => {
  const { createRp203SyntheticPlan, validateRp203SyntheticPlan } = await apiPromise;
  const cases = [
    ['workerName', production.workerName],
    ['databaseName', production.databaseName],
    ['databaseId', production.databaseId],
    ['workerOrigin', production.appOrigin],
    ['appOrigin', production.appOrigin],
    ['cronEnabled', true],
    ['pushMode', 'enabled'],
    ['providerMode', 'enabled'],
    ['vapidMode', 'configured'],
    ['dataMode', 'production'],
    ['publicRoute', true],
    ['networkEgress', true],
    ['deploymentAuthorized', true],
  ];
  for (const [key, value] of cases) {
    const plan = { ...createRp203SyntheticPlan(), [key]: value };
    const result = validateRp203SyntheticPlan(plan, production);
    assert.equal(result.ok, false, key + ' must be rejected');
    assert.equal(result.deploymentAuthorized, false);
  }
});

test('RP203 rejects unknown fields, including secret-bearing fields', async () => {
  const { createRp203SyntheticPlan, validateRp203SyntheticPlan } = await apiPromise;
  const plan = { ...createRp203SyntheticPlan(), VAPID_PRIVATE_KEY: 'never-allowed' };
  const result = validateRp203SyntheticPlan(plan, production);
  assert.equal(result.ok, false);
  assert.ok(result.blockers.includes('unexpected-or-missing-plan-fields'));
});

test('RP203 requires an explicitly marked temporary local DB and in-process handler', async () => {
  const { createRp203LocalSyntheticRuntime } = await apiPromise;
  const base = await fixture();
  assert.throws(() => createRp203LocalSyntheticRuntime({
    mode: 'synthetic-local-reference', plan: base.plan, production,
    db: { prepare() {}, remote: true, syntheticLocal: false },
    strictScheduleHandler: async () => new Response('no'),
  }), /boundary rejected/);
  assert.throws(() => createRp203LocalSyntheticRuntime({
    mode: 'synthetic-local-reference', plan: base.plan, production,
    db: base.db, strictScheduleHandler: null,
  }), /boundary rejected/);
  assert.throws(() => createRp203LocalSyntheticRuntime({
    mode: 'production', plan: base.plan, production,
    db: base.db, strictScheduleHandler: async () => new Response('no'),
  }), /boundary rejected/);
});

test('RP203 routes only the local strict GET and does not expose write/provider/push paths', async () => {
  const f = await fixture();
  const ok = await f.runtime.handle(new Request('http://localhost/reference/strict-schedule?mosqueId=synthetic&date=2099-01-01'));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  assert.equal(f.calls, 1);

  const external = await f.runtime.handle(new Request('https://example.com/reference/strict-schedule'));
  assert.equal(external.status, 403);
  const write = await f.runtime.handle(new Request('http://localhost/api/push-subscriptions', { method: 'POST' }));
  assert.equal(write.status, 404);
  const provider = await f.runtime.handle(new Request('http://localhost/api/masjids'));
  assert.equal(provider.status, 404);
  const wrongMethod = await f.runtime.handle(new Request('http://localhost/reference/strict-schedule', { method: 'POST' }));
  assert.equal(wrongMethod.status, 405);
  assert.equal(f.calls, 1);
});

test('RP203 explicitly denies network, cron, push and provider capabilities', async () => {
  const f = await fixture();
  for (const capability of ['networkFetch','scheduled','dispatchPush','providerFetch']) {
    await assert.rejects(f.runtime[capability]('https://example.com'), /disabled/);
  }
});

test('RP203 synthetic adapter dependency set contains no outbound network APIs', () => {
  const files = [
    'rp-190-staging-draft-scope.mjs',
    'rp-192-draft-request-receipts.mjs',
    'rp-193-independent-review.mjs',
    'rp-194-release-readiness.mjs',
    'rp-195-strict-synthetic-delivery.mjs',
    'rp-196-candidate-revalidation.mjs',
    'rp-197-synthetic-reminder-jobs.mjs',
    'rp-198-synthetic-reminder-leases.mjs',
    'rp-199-synthetic-reminder-receipts.mjs',
    'rp-200-synthetic-consent-commands.mjs',
  ];
  for (const file of files) {
    const source = fs.readFileSync(path.join(designDir, file), 'utf8');
    assert.doesNotMatch(source, /\bfetch\s*\(/, file + ' must not call fetch');
    assert.doesNotMatch(source, /\bnew\s+WebSocket\b/, file + ' must not open WebSockets');
    assert.doesNotMatch(source, /from\s*['"]node:(?:http|https|net|tls|dgram)['"]/, file + ' must not import network modules');
  }
});

test('RP203 checked-in production Worker remains outside the synthetic runtime allowlist', async () => {
  const { createRp203SyntheticPlan } = await apiPromise;
  const worker = fs.readFileSync(path.join(__dirname, '../cloudflare/src/index.ts'), 'utf8');
  assert.match(worker, /async scheduled\s*\(/);
  assert.match(worker, /dispatchOne\(env\)/);
  assert.match(worker, /MASJIDI_API_KEY/);
  assert.match(worker, /VAPID_PRIVATE_KEY/);
  assert.notEqual(createRp203SyntheticPlan().workerName, production.workerName);
});
