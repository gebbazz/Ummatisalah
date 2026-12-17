'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const cloudflare = path.join(__dirname, '../cloudflare');
const templatePath = path.join(cloudflare, 'wrangler.staging.example.toml');
const template = fs.readFileSync(templatePath, 'utf8');
const production = fs.readFileSync(path.join(cloudflare, 'wrangler.toml'), 'utf8');
const stagingPlan = JSON.parse(fs.readFileSync(path.join(cloudflare, 'design/rp-188-staging-plan.example.json'), 'utf8'));

test('RP204 staging example remains deliberately non-deployable', () => {
  assert.match(template, /REPLACE_WITH_STAGING_WORKER_NAME/);
  assert.match(template, /REPLACE_WITH_STAGING_D1_DATABASE_NAME/);
  assert.match(template, /REPLACE_WITH_STAGING_D1_UUID/);
  assert.match(template, /REPLACE_WITH_STAGING_FRONTEND_ORIGIN\.invalid/);
  assert.match(template, /RP204_STAGING_ENTRYPOINT_NOT_CREATED\.ts/);
  assert.equal(fs.existsSync(path.join(cloudflare, 'src/RP204_STAGING_ENTRYPOINT_NOT_CREATED.ts')), false);
});

test('RP204 example has no cron, public workers.dev route or secret values', () => {
  assert.match(template, /workers_dev\s*=\s*false/);
  assert.match(template, /crons\s*=\s*\[\s*\]/);
  assert.doesNotMatch(template, /routes\s*=/);
  assert.doesNotMatch(template, /VAPID_(?:PUBLIC|PRIVATE)_KEY\s*=/);
  assert.doesNotMatch(template, /MASJIDI_API_KEY\s*=/);
});

test('RP204 template contains no production Worker, D1 identity or app origin', () => {
  const workerName = production.match(/^name\s*=\s*"([^"]+)"/m)?.[1];
  const databaseName = production.match(/database_name\s*=\s*"([^"]+)"/m)?.[1];
  const databaseId = production.match(/database_id\s*=\s*"([^"]+)"/m)?.[1];
  const appOrigin = production.match(/APP_ORIGIN\s*=\s*"([^"]+)"/m)?.[1];
  assert.ok(workerName && databaseName && databaseId && appOrigin);
  for (const value of [workerName, databaseName, databaseId, appOrigin]) {
    assert.equal(template.includes(value), false);
  }
});

test('RP188 staging plan remains disabled and explicitly unapproved', () => {
  assert.equal(stagingPlan.cronEnabled, false);
  assert.equal(stagingPlan.pushMode, 'disabled');
  assert.equal(stagingPlan.providerMode, 'disabled');
  assert.equal(stagingPlan.vapidMode, 'separate-unconfigured');
  assert.equal(stagingPlan.dataMode, 'synthetic-only');
  assert.equal(stagingPlan.approvedForDeployment, false);
  assert.equal(stagingPlan.workerOrigin, null);
  assert.equal(stagingPlan.appOrigin, null);
  assert.equal(stagingPlan.databaseId, null);
});
