// Local Node review candidate only: no Worker export, external DB, real Access,
// key discovery, production imports, network requests, or deployment capability.
import { DatabaseSync } from 'node:sqlite';
import { createHash, createPublicKey, verify as verifySignature } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { TextDecoder } from 'node:util';

const reviewed = JSON.parse(readFileSync(new URL('./rp-208-staging-owner-plan.json', import.meta.url), 'utf8'));
const SQL = readFileSync(new URL('./rp-218-staging-migrations/0001_synthetic_health_marker.sql', import.meta.url), 'utf8');
const IDENTITY = Object.freeze({
  mode: 'synthetic-local-reference',
  origin: 'https://rp218-staging.invalid',
  workerName: 'rp218-synthetic-only',
  databaseName: 'rp218-synthetic-only',
  databaseId: '00000000-0000-4000-8000-000000000218',
  reviewedWorkerName: reviewed.workerName,
  reviewedDatabaseName: reviewed.databaseName,
  reviewedDatabaseId: reviewed.databaseId,
  markerMigration: '0001_synthetic_health_marker.sql',
  publicRoute: false, networkEgress: false, pushEnabled: false,
  providerEnabled: false, cronEnabled: false, deploymentAuthorized: false,
});
export const rp218LocalIdentity = () => ({...IDENTITY});
export const rp218SessionContract = Object.freeze({
  issuer: 'https://rp218-auth.invalid/',
  audience: 'rp218-synthetic-health',
  subject: 'synthetic-owner',
  scope: 'staging:health:read',
  keyId: 'rp218-local-ephemeral',
});
export const rp218HealthPath = '/reference/private-health';
const C = rp218SessionContract;
const digest = s => createHash('sha256').update(s, 'utf8').digest('hex');
const MARKER = 'RP218_SYNTHETIC_ONLY';
const MARKER_DIGEST = digest(MARKER);
const expect = {singleton:1, environment:'synthetic-local-reference', schema_version:1, marker:MARKER, marker_digest:MARKER_DIGEST};
const exact = (val, expected) => !!val && typeof val === 'object' && !Array.isArray(val) &&
  Object.keys(val).length === Object.keys(expected).length &&
  Object.entries(expected).every(([k,v]) => Object.hasOwn(val,k) && val[k]===v);
const utf8 = new TextDecoder('utf-8',{fatal:true});
function decode(part) {
  if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error('invalid encoding');
  const bytes = Buffer.from(part, 'base64url');
  if (bytes.toString('base64url') !== part) throw new Error('noncanonical encoding');
  return bytes;
}
function verifyToken(token,key,now) {
  if (typeof token !== 'string' || token.length > 8192 || !Number.isSafeInteger(now)) return false;
  try {
    const parts=token.split('.');
    if(parts.length!==3) return false;
    const [h,p,s]=parts;
    const header=JSON.parse(utf8.decode(decode(h)));
    if(!exact(header,{alg:'RS256',typ:'JWT',kid:C.keyId})) return false;
    if(!verifySignature('RSA-SHA256',Buffer.from(h+'.'+p,'ascii'),key,decode(s))) return false;
    const claim=JSON.parse(utf8.decode(decode(p)));
    // This is a deliberately narrow synthetic JWT profile, NOT Cloudflare's live token schema.
    if(!claim || typeof claim!=='object' || Array.isArray(claim) ||
      Object.keys(claim).length!==8 || !['iss','aud','sub','scope','revoked','iat','nbf','exp'].every(k=>Object.hasOwn(claim,k)) || claim.iss!==C.issuer || !Array.isArray(claim.aud) ||
      claim.aud.length!==1 || claim.aud[0]!==C.audience || claim.sub!==C.subject ||
      claim.scope!==C.scope || claim.revoked!==false) return false;
    if(![claim.iat,claim.nbf,claim.exp].every(Number.isSafeInteger)) return false;
    return claim.iat>=0 && claim.iat<=claim.nbf && claim.nbf<=now && now<claim.exp &&
      claim.exp-claim.iat<=300;
  } catch {return false;}
}
function response(status,healthy=false) {
  return new Response(JSON.stringify(healthy
    ? {ok:true,syntheticOnly:true,mode:'local-reference',runtimeVerified:false,deploymentAuthorized:false}
    : {ok:false,code:'unavailable',runtimeVerified:false,deploymentAuthorized:false}),
    {status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
}
function readMarker(db) {
  const rows=db.prepare('SELECT singleton,environment,schema_version,marker,marker_digest FROM rp218_synthetic_health_marker LIMIT 2').all();
  return rows.length===1 && exact(rows[0],expect) && digest(rows[0].marker)===rows[0].marker_digest;
}
// A transaction over a brand-new process-local DB only. Never caller-owned or remote.
// Unexpected schema is rejected before creation. Rollback is local only.
function migrate(db) {
  db.exec('BEGIN IMMEDIATE');
  try {
    if(db.prepare("SELECT name FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' LIMIT 1").get()) throw new Error('nonempty');
    db.exec(SQL);
    db.prepare('INSERT INTO rp218_synthetic_health_marker VALUES (?,?,?,?,?)').run(1,expect.environment,1,MARKER,MARKER_DIGEST);
    if(!readMarker(db)) throw new Error('marker mismatch');
    db.exec('COMMIT');
  } catch(e) {db.exec('ROLLBACK');throw e;}
}
// Fixture states deliberately exercise failure paths without granting control of SQL,
// destination, database handles or network. Ephemeral public PEM only; no private key.
export function createRp218LocalEntrypoint(options={}) {
  if(!options || typeof options!=='object' || Array.isArray(options) ||
    Object.keys(options).some(k=>!['identity','publicKeyPem','clock','fixture'].includes(k))) throw new Error('unsupported local option');
  const {identity, publicKeyPem, clock=()=>Math.floor(Date.now()/1000), fixture='clean'}=options;
  if(!exact(identity,IDENTITY) || typeof clock!=='function' ||
    !['clean','unexpected-schema','missing-marker','wrong-marker'].includes(fixture) ||
    typeof publicKeyPem!=='string' || !publicKeyPem.startsWith('-----BEGIN PUBLIC KEY-----') ||
    publicKeyPem.length>4096) throw new Error('local boundary rejected');
  const key=createPublicKey(publicKeyPem);
  if(key.asymmetricKeyType!=='rsa' || key.asymmetricKeyDetails.modulusLength<2048 || key.asymmetricKeyDetails.modulusLength>4096) throw new Error('local public key rejected');
  const db=new DatabaseSync(':memory:');
  let healthy=false,closed=false;
  try {
    if(fixture==='unexpected-schema') db.exec('CREATE TABLE unexpected_fixture_only (id INTEGER)');
    migrate(db);
    if(fixture==='missing-marker') db.exec('DELETE FROM rp218_synthetic_health_marker');
    if(fixture==='wrong-marker') db.prepare('UPDATE rp218_synthetic_health_marker SET marker=?').run('WRONG_SYNTHETIC_MARKER');
    healthy=true;
    db.exec('PRAGMA query_only=ON');
  } catch {db.close();throw new Error('local migration rejected');}
  return Object.freeze({
    async handle(req) {
      try {
        if(closed || !(req instanceof Request) || req.method!=='GET' ||
          req.url!==IDENTITY.origin+rp218HealthPath ||
          (req.headers.has('origin') && req.headers.get('origin')!==IDENTITY.origin)) return response(404);
        // Explicitly local synthetic Bearer profile. No Access assertion/header alone, no cookies.
        const header=req.headers.get('authorization');
        if(!header || !header.startsWith('Bearer ') || !verifyToken(header.slice(7),key,clock())) return response(403);
        if(!healthy || !readMarker(db)) return response(503);
        return response(200,true);
      } catch {return response(503);}
    },
    close(){if(!closed){closed=true;db.close();}},
  });
}
