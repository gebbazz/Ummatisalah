// RP-203 local-only boundary for the synthetic acceptance harness.
// This is an in-process test adapter, NOT a Worker entry point, authentication
// system, deployment validator, network sandbox, or production authorization.
const PLAN_KEYS = [
  'workerName','workerOrigin','appOrigin','databaseName','databaseId',
  'cronEnabled','pushMode','providerMode','vapidMode','dataMode',
  'publicRoute','networkEgress','deploymentAuthorized',
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOCAL_ORIGIN = 'http://localhost';
const LOCAL_PATH = '/reference/strict-schedule';
const LOCAL_DB_ID = '00000000-0000-4000-8000-000000000203';

const exactObject = (value, keys) =>
  !!value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

const localOrigin = value => {
  if (value !== LOCAL_ORIGIN) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' && url.hostname === 'localhost' &&
      !url.username && !url.password && !url.port && url.pathname === '/' &&
      !url.search && !url.hash;
  } catch { return false; }
};

export function createRp203SyntheticPlan() {
  return Object.freeze({
    workerName: 'rp203-synthetic-local-only',
    workerOrigin: LOCAL_ORIGIN,
    appOrigin: LOCAL_ORIGIN,
    databaseName: 'rp203-synthetic-local-only',
    databaseId: LOCAL_DB_ID,
    cronEnabled: false,
    pushMode: 'disabled',
    providerMode: 'disabled',
    vapidMode: 'none',
    dataMode: 'synthetic-only',
    publicRoute: false,
    networkEgress: false,
    deploymentAuthorized: false,
  });
}

export function validateRp203SyntheticPlan(plan, production) {
  const blockers = [];
  if (!exactObject(production, ['workerName','databaseName','databaseId','appOrigin','cronEnabled']) ||
      typeof production.workerName !== 'string' || !production.workerName ||
      typeof production.databaseName !== 'string' || !production.databaseName ||
      typeof production.databaseId !== 'string' || !UUID.test(production.databaseId) ||
      typeof production.appOrigin !== 'string' || !/^https:\/\//.test(production.appOrigin) ||
      production.cronEnabled !== true) {
    blockers.push('production-reference-not-verified');
  }
  if (!exactObject(plan, PLAN_KEYS)) {
    blockers.push('unexpected-or-missing-plan-fields');
    return Object.freeze({
      ok: false, status: 'blocked', deploymentAuthorized: false,
      blockers: Object.freeze(blockers),
    });
  }
  if (plan.workerName !== 'rp203-synthetic-local-only' ||
      plan.workerName === production?.workerName) blockers.push('local-worker-name-required');
  if (!localOrigin(plan.workerOrigin) || plan.workerOrigin === production?.appOrigin)
    blockers.push('localhost-worker-origin-required');
  if (!localOrigin(plan.appOrigin) || plan.appOrigin === production?.appOrigin)
    blockers.push('localhost-app-origin-required');
  if (plan.databaseName !== 'rp203-synthetic-local-only' ||
      plan.databaseName === production?.databaseName) blockers.push('distinct-synthetic-database-required');
  if (plan.databaseId !== LOCAL_DB_ID || plan.databaseId === production?.databaseId ||
      !UUID.test(String(plan.databaseId))) blockers.push('synthetic-database-id-required');
  if (plan.cronEnabled !== false) blockers.push('cron-must-be-disabled');
  if (plan.pushMode !== 'disabled') blockers.push('push-must-be-disabled');
  if (plan.providerMode !== 'disabled') blockers.push('provider-must-be-disabled');
  if (plan.vapidMode !== 'none') blockers.push('vapid-secrets-must-be-absent');
  if (plan.dataMode !== 'synthetic-only') blockers.push('synthetic-data-only');
  if (plan.publicRoute !== false) blockers.push('public-route-must-be-disabled');
  if (plan.networkEgress !== false) blockers.push('network-egress-must-be-disabled');
  if (plan.deploymentAuthorized !== false) blockers.push('deployment-authorization-must-remain-false');
  return Object.freeze({
    ok: blockers.length === 0,
    status: blockers.length ? 'blocked' : 'local-only-reference',
    deploymentAuthorized: false,
    blockers: Object.freeze(blockers),
  });
}

const response = (status, code, extra = {}) => new Response(JSON.stringify({
  mode: 'synthetic-local-reference',
  ok: false,
  code,
  deploymentAuthorized: false,
}), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  },
});

const disabled = capability => async () => {
  throw new Error('RP203 synthetic boundary: ' + capability + ' disabled');
};

export function createRp203LocalSyntheticRuntime({
  mode, plan, production, db, strictScheduleHandler,
} = {}) {
  const assessment = validateRp203SyntheticPlan(plan, production);
  if (mode !== 'synthetic-local-reference' || !assessment.ok ||
      typeof db?.prepare !== 'function' || db.syntheticLocal !== true ||
      db.remote !== false || typeof strictScheduleHandler !== 'function') {
    throw new Error('RP203 synthetic local runtime boundary rejected configuration');
  }

  // The db markers are trusted test-harness assertions. They are not a way to
  // identify or authenticate a real D1 database. Construct this only around a
  // temporary local fixture database, never around Worker production bindings.
  const handle = async request => {
    if (!(request instanceof Request)) return response(400, 'invalid-request');
    const url = new URL(request.url);
    if (url.origin !== LOCAL_ORIGIN) return response(403, 'local-origin-required');
    if (url.pathname !== LOCAL_PATH) return response(404, 'route-not-available');
    if (request.method !== 'GET') return response(405, 'method-not-allowed', { allow: 'GET' });
    return strictScheduleHandler(request);
  };

  return Object.freeze({
    assessment,
    handle,
    networkFetch: disabled('network egress'),
    scheduled: disabled('cron'),
    dispatchPush: disabled('push delivery'),
    providerFetch: disabled('provider access'),
  });
}
