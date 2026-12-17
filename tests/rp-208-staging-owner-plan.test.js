'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '../cloudflare');
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'design/rp-208-staging-owner-plan.json'), 'utf8'));
const prod = fs.readFileSync(path.join(dir, 'wrangler.toml'), 'utf8');
const tpl = fs.readFileSync(path.join(dir, 'wrangler.staging.example.toml'), 'utf8');
const production = {};
for (const key of ['name', 'database_name', 'database_id', 'APP_ORIGIN']) {
  const matches = [...prod.matchAll(new RegExp('^'+key+'\\s*=\\s*"([^"]+)"', 'gm'))];
  assert.equal(matches.length, 1, 'production reference must be unambiguous: '+key);
  production[key] = matches[0][1];
}
const expected = {
  kind: 'review-only-not-wrangler', workerName: 'ummahsalah-staging-api',
  workerHostname: 'ummahsalah-staging-api.gebbaz.workers.dev', appOrigin: null,
  databaseName: 'ummahsalah-staging-db', databaseId: 'dd490595-d267-4ded-82d9-975bf253f4b9',
  binding: 'DB', previewDatabaseId: 'dd490595-d267-4ded-82d9-975bf253f4b9',
  workersDev: false, previewUrls: false, customRoutes: [], cronTriggers: [],
  queueConsumers: [], emailTriggers: [], runtimeSecrets: [], previewSecrets: [],
  gitIntegration: false, pushMode: 'disabled', providerMode: 'disabled',
  dataMode: 'synthetic-only', deploymentAuthorized: false, runtimeVerified: false
};
function check(candidate) {
  assert.deepEqual(candidate, expected);
  assert.notEqual(candidate.workerName, production.name);
  assert.notEqual(candidate.databaseName, production.database_name);
  assert.notEqual(candidate.databaseId, production.database_id);
  assert.notEqual(candidate.previewDatabaseId, production.database_id);
  assert.notEqual(candidate.appOrigin, production.APP_ORIGIN);
  assert.equal(candidate.previewDatabaseId, candidate.databaseId);
}
test('RP208 exact owner-reviewed identifiers and disabled capabilities', () => check(plan));
test('RP208 production resource substitutions rejected', () => {
  for (const [key, value] of Object.entries({workerName: production.name, databaseName: production.database_name, databaseId: production.database_id, previewDatabaseId: production.database_id, appOrigin: production.APP_ORIGIN})) {
    assert.throws(() => check({...plan, [key]: value}));
  }
});
test('RP208 activation drift rejected', () => {
  for (const [key, value] of Object.entries({workersDev: true, previewUrls: true, customRoutes: ['example.invalid'], cronTriggers: ['* * * * *'], queueConsumers: ['fixture'], emailTriggers: ['fixture'], gitIntegration: true, pushMode: 'enabled', providerMode: 'enabled', deploymentAuthorized: true, runtimeVerified: true, dataMode: 'real'})) {
    assert.throws(() => check({...plan, [key]: value}));
  }
});
test('RP208 unexpected secret-bearing fields and configured secrets rejected', () => {
  for (const candidate of [{...plan, token: 'synthetic'}, {...plan, runtimeSecrets: ['synthetic']}, {...plan, previewSecrets: ['synthetic']}]) assert.throws(() => check(candidate));
});
test('RP208 previous Wrangler template remains non-deployable', () => {
  assert.match(tpl, /RP204_STAGING_ENTRYPOINT_NOT_CREATED\.ts/);
  assert.equal(fs.existsSync(path.join(dir, 'src/RP204_STAGING_ENTRYPOINT_NOT_CREATED.ts')), false);
  assert.match(tpl, /REPLACE_WITH_STAGING_FRONTEND_ORIGIN\.invalid/);
  assert.match(tpl, /workers_dev\s*=\s*false/);
});
