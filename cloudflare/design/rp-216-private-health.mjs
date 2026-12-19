// Node-only in-memory reference. NOT a Worker handler, production auth,
// D1 identity attestation, or deployment authorization. No outbound I/O.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const reviewed = JSON.parse(readFileSync(new URL('./rp-208-staging-owner-plan.json', import.meta.url), 'utf8'));
const SCHEMA = readFileSync(new URL('./rp-216-synthetic-marker.fixture.sql', import.meta.url), 'utf8');
const PLAN = Object.freeze({
  mode: 'synthetic-local-reference',
  origin: 'https://rp216-staging.invalid',
  workerName: 'rp216-synthetic-only',
  databaseName: 'rp216-synthetic-only',
  databaseId: '00000000-0000-4000-8000-000000000216',
  reviewedWorkerName: reviewed.workerName,
  reviewedDatabaseName: reviewed.databaseName,
  reviewedDatabaseId: reviewed.databaseId,
  dataMode: 'synthetic-only',
  pushEnabled: false, providerEnabled: false, cronEnabled: false,
  publicRoute: false, networkEgress: false, deploymentAuthorized: false,
});
const ISSUER = 'https://rp216-auth.invalid/';
const AUDIENCE = 'rp216-synthetic-health';
const SUBJECT = 'synthetic-owner';
const SCOPE = 'staging:health:read';
const PATH = '/reference/private-health';
const digest = value => createHash('sha256').update(value, 'utf8').digest('hex');
const MARKER = Object.freeze({
  singleton: 1, environment: 'synthetic-local-reference', schema_version: 1,
  marker: 'RP216_SYNTHETIC_MARKER_ONLY',
  marker_digest: digest('RP216_SYNTHETIC_MARKER_ONLY'),
});
const exact = (received, expected) =>
  received !== null && typeof received === 'object' && !Array.isArray(received) &&
  Object.keys(received).length === Object.keys(expected).length &&
  Object.entries(expected).every(([key, value]) => Object.hasOwn(received, key) && received[key] === value);

export const createRp216LocalPlan = () => ({...PLAN});
export const createRp216MarkerFixture = () => ({...MARKER});
export const rp216FixtureIdentity = Object.freeze({issuer: ISSUER, audience: AUDIENCE, subject: SUBJECT, scope: SCOPE});
export const rp216HealthPath = PATH;

function reply(status, healthy = false) {
  // No binding identifiers, marker/digest, owner identity, error details or tokens.
  const payload = healthy
    ? {ok: true, mode: 'synthetic-local-reference', schemaVersion: 1, syntheticOnly: true,
       runtimeVerified: false, deploymentAuthorized: false}
    : {ok: false, code: 'unavailable', runtimeVerified: false, deploymentAuthorized: false};
  return new Response(JSON.stringify(payload), {status, headers: {
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
    'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  }});
}

function authorized(principal, now) {
  // The dependencies are local fixtures. No header or client claims are trusted.
  // A future runtime requires separately reviewed cryptographic verification.
  return principal?.verified === true && principal.issuer === ISSUER &&
    principal.audience === AUDIENCE && principal.subject === SUBJECT &&
    principal.scope === SCOPE && principal.revoked === false &&
    Number.isSafeInteger(now) && Number.isSafeInteger(principal.notBefore) &&
    Number.isSafeInteger(principal.expiresAt) && principal.notBefore <= now &&
    now < principal.expiresAt && principal.expiresAt > principal.notBefore;
}

export function createRp216LocalHealthReference(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options) ||
      Object.keys(options).some(key => !['plan', 'verifySession', 'markerRows', 'clock'].includes(key))) {
    throw new Error('RP216 unsupported fixture option');
  }
  const {plan, verifySession, markerRows, clock = Date.now} = options;
  if (!exact(plan, PLAN) || typeof verifySession !== 'function' ||
      typeof clock !== 'function' || !Array.isArray(markerRows) || markerRows.length > 1) {
    throw new Error('RP216 local fixture boundary rejected');
  }
  // The only database is created here, in memory, never from a caller binding,
  // file path, URL, D1 handle, Worker environment, or production service.
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(SCHEMA);
    const insert = db.prepare('INSERT INTO staging_synthetic_marker VALUES (?, ?, ?, ?, ?)');
    for (const r of markerRows) {
      if (!r || Object.keys(r).length !== Object.keys(MARKER).length ||
          !Object.keys(MARKER).every(k => Object.hasOwn(r, k))) throw new Error('Invalid synthetic fixture');
      insert.run(r.singleton, r.environment, r.schema_version, r.marker, r.marker_digest);
    }
    db.exec('PRAGMA query_only = ON');
  } catch {
    db.close();
    throw new Error('RP216 local fixture initialization rejected');
  }
  let closed = false;
  return Object.freeze({
    async handle(request) {
      try {
        if (closed || !(request instanceof Request) ||
            request.url !== PLAN.origin + PATH || request.method !== 'GET' ||
            request.headers.has('origin') && request.headers.get('origin') !== PLAN.origin) return reply(404);
        const principal = await verifySession(request);
        if (!authorized(principal, clock())) return reply(403);
        const rows = db.prepare('SELECT singleton, environment, schema_version, marker, marker_digest FROM staging_synthetic_marker LIMIT 2').all();
        if (rows.length !== 1 || !exact(rows[0], MARKER) ||
            digest(rows[0].marker) !== rows[0].marker_digest) return reply(503);
        return reply(200, true);
      } catch { return reply(503); }
    },
    close() { if (!closed) { closed = true; db.close(); } },
  });
}
