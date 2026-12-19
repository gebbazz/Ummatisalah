'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mod = import('../cloudflare/design/rp-216-private-health.mjs');
const NOW = 100000;
async function setup(t, options = {}) {
  const m = await mod;
  const plan = m.createRp216LocalPlan();
  const principal = {...m.rp216FixtureIdentity, verified: true, revoked: false, notBefore: NOW - 1, expiresAt: NOW + 1};
  const ref = m.createRp216LocalHealthReference({plan, verifySession: async () => principal,
    markerRows: [m.createRp216MarkerFixture()], clock: () => NOW, ...options});
  t.after(() => ref.close());
  return {m, ref, principal, request: (url = plan.origin + m.rp216HealthPath, init) => new Request(url, init)};
}
test('RP216 only exact synthetic local plan is accepted, no production or unknown binding', async () => {
  const m = await mod;
  const plan = m.createRp216LocalPlan();
  const prod = fs.readFileSync(path.join(__dirname, '../cloudflare/wrangler.toml'), 'utf8');
  const val = key => prod.match(new RegExp('^'+key+'\\s*=\\s*"([^"]+)"','m'))[1];
  const owner = require('../cloudflare/design/rp-208-staging-owner-plan.json');
  const bad = {origin: val('APP_ORIGIN'), workerName: val('name'), databaseName: val('database_name'),
    databaseId: val('database_id'), reviewedWorkerName: val('name'), reviewedDatabaseName: val('database_name'),
    reviewedDatabaseId: val('database_id'), mode:'live', dataMode:'real', pushEnabled:true, providerEnabled:true,
    cronEnabled:true, publicRoute:true, networkEgress:true, deploymentAuthorized:true};
  for (const [key,value] of Object.entries(bad)) assert.throws(() =>
    m.createRp216LocalHealthReference({plan:{...plan,[key]:value},verifySession:async()=>null,markerRows:[]}));
  for (const p of [{...plan,databaseId:owner.databaseId},{...plan,databaseId:'00000000-0000-4000-8000-000000000999'},{...plan,secret:'fixture'},{}]) assert.throws(() =>
    m.createRp216LocalHealthReference({plan:p,verifySession:async()=>null,markerRows:[]}));
});
test('RP216 valid owner and marker returns minimal non-attesting health response', async t => {
  const {ref,request}=await setup(t);
  const response=await ref.handle(request());
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('access-control-allow-origin'),null);
  assert.deepEqual(await response.json(),{ok:true,mode:'synthetic-local-reference',schemaVersion:1,syntheticOnly:true,runtimeVerified:false,deploymentAuthorized:false});
});
test('RP216 unauthorized requests fail before any health disclosure, headers cannot authorize', async t => {
  const {ref,request}=await setup(t,{verifySession:async()=>null});
  const r=await ref.handle(request(undefined,{headers:{authorization:'Bearer synthetic-fake','cf-access-authenticated-user-email':'synthetic-owner@example.invalid'}}));
  assert.equal(r.status,403); assert.equal((await r.json()).ok,false);
});
test('RP216 wrong claims, stale or future sessions and missing verification rejected', async t => {
  const m=await mod;
  const valid={...m.rp216FixtureIdentity,verified:true,revoked:false,notBefore:NOW-1,expiresAt:NOW+1};
  let claim=valid;
  const {ref,request}=await setup(t,{verifySession:async()=>claim});
  for(const [key,value] of Object.entries({issuer:'https://other.invalid/',audience:'other',subject:'other',scope:'write',verified:false,revoked:true,notBefore:NOW+1,expiresAt:NOW})){
    claim={...valid,[key]:value};assert.equal((await ref.handle(request())).status,403,key);
  }
  claim={...valid};delete claim.expiresAt;assert.equal((await ref.handle(request())).status,403);
});
test('RP216 verifier failure returns sanitized blocked response',async t=>{
  const {ref,request}=await setup(t,{verifySession:async()=>{throw new Error('synthetic secret detail')}});
  const r=await ref.handle(request());assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/secret detail/);
});
test('RP216 exact HTTPS origin, route and GET only; no CORS or alternate routes',async t=>{
  let calls=0;const {ref,m,request}=await setup(t,{verifySession:async()=>{calls++;return null}});
  const origin=m.createRp216LocalPlan().origin;
  for(const url of ['https://gebbazz.github.io'+m.rp216HealthPath,origin+'/unknown',origin+m.rp216HealthPath+'?x=1','http://rp216-staging.invalid'+m.rp216HealthPath]){
    assert.equal((await ref.handle(request(url))).status,404);
  }
  for(const init of [{method:'POST'},{method:'OPTIONS'},{method:'HEAD'},{headers:{origin:'https://other.invalid'}}])assert.equal((await ref.handle(request(undefined,init))).status,404);
  assert.equal(calls,0);
});
test('RP216 empty marker fails closed',async t=>{
  const {ref,request}=await setup(t,{markerRows:[]});assert.equal((await ref.handle(request())).status,503);
});
for(const [key,value] of Object.entries({environment:'production',schema_version:2,marker:'other',marker_digest:'bad'})){
  test('RP216 marker mismatch rejects '+key,async t=>{
    const m=await mod;const {ref,request}=await setup(t,{markerRows:[{...m.createRp216MarkerFixture(),[key]:value}]});
    const r=await ref.handle(request());assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/MARKER|digest|production/);
  });
}
test('RP216 multiple or malformed markers and unavailable verifier rejected at construction',async()=>{
  const m=await mod;const base={plan:m.createRp216LocalPlan(),verifySession:async()=>null};
  for(const rows of [[m.createRp216MarkerFixture(),m.createRp216MarkerFixture()], [{singleton:1}], [{...m.createRp216MarkerFixture(),singleton:2}]]){
    assert.throws(()=>m.createRp216LocalHealthReference({...base,markerRows:rows}));
  }
  assert.throws(()=>m.createRp216LocalHealthReference({...base,verifySession:null,markerRows:[]}));
});
test('RP216 closed fixture rejects requests and close is idempotent',async t=>{
  const {ref,request}=await setup(t);ref.close();ref.close();assert.equal((await ref.handle(request())).status,404);
});
test('RP216 local-only module is not referenced by deployed source and fixture is outside migrations',()=>{
  const root=path.join(__dirname,'../cloudflare');
  const tpl=fs.readFileSync(path.join(root,'wrangler.staging.example.toml'),'utf8');
  assert.match(tpl,/RP204_STAGING_ENTRYPOINT_NOT_CREATED/);
  assert.equal(fs.existsSync(path.join(root,'migrations/rp-216-synthetic-marker.fixture.sql')),false);
  for(const p of fs.readdirSync(path.join(root,'src'))) if(p.endsWith('.ts')) assert.doesNotMatch(fs.readFileSync(path.join(root,'src',p),'utf8'),/rp-216-private-health|rp216-staging/);
});
test('RP216 missing marker cannot be distinguished by unauthenticated caller',async t=>{
  const {ref,request}=await setup(t,{verifySession:async()=>null,markerRows:[]});
  assert.equal((await ref.handle(request())).status,403);
});
test('RP216 plan mutations after construction cannot enable another origin or route',async t=>{
  const m=await mod;const plan=m.createRp216LocalPlan();
  const {ref,request}=await setup(t,{plan});plan.origin='https://other.invalid';plan.deploymentAuthorized=true;
  assert.equal((await ref.handle(request('https://other.invalid'+m.rp216HealthPath))).status,404);
  assert.equal((await ref.handle(request())).status,200);
});
test('RP216 local health reference rejects database specified by caller',async()=>{
  const m=await mod;assert.throws(()=>m.createRp216LocalHealthReference({plan:m.createRp216LocalPlan(),verifySession:async()=>null,markerRows:[],db:{prepare(){throw new Error('external binding touched');}}}));
  assert.notEqual(m.createRp216LocalPlan().databaseId,require('../cloudflare/design/rp-208-staging-owner-plan.json').databaseId);
});
