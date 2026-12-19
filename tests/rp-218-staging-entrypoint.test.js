'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {generateKeyPairSync,sign}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const mod=import('../cloudflare/design/rp-218-staging-entrypoint.mjs');
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const other=generateKeyPairSync('rsa',{modulusLength:2048});
const pem=publicKey.export({type:'spki',format:'pem'}).toString();
const now=100000;
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
async function token(changes={},headerChanges={},key=privateKey) {
  const {rp218SessionContract:c}=await mod;
  const h=b64({alg:'RS256',typ:'JWT',kid:c.keyId,...headerChanges});
  const p=b64({iss:c.issuer,aud:[c.audience],sub:c.subject,scope:c.scope,revoked:false,iat:now-10,nbf:now-5,exp:now+30,...changes});
  return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),key).toString('base64url');
}
async function setup(t,opts={}) {
  const m=await mod;const identity=m.rp218LocalIdentity();const runtime=m.createRp218LocalEntrypoint({identity,publicKeyPem:pem,clock:()=>now,...opts});
  t.after(()=>runtime.close());
  const url=identity.origin+m.rp218HealthPath;
  return {m,runtime,url,call:(auth,init={})=>runtime.handle(new Request(url,{...init,headers:{...(auth?{authorization:'Bearer '+auth}:{}),...init.headers}}))};
}
test('RP218 signed local owner and valid migrated marker yields minimal non-attesting response',async t=>{
  const {call}=await setup(t);const r=await call(await token());
  assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true,syntheticOnly:true,mode:'local-reference',runtimeVerified:false,deploymentAuthorized:false});
  assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('access-control-allow-origin'),null);
});
test('RP218 no bearer or arbitrary Access headers cannot authenticate',async t=>{
  const {call}=await setup(t);assert.equal((await call()).status,403);
  assert.equal((await call(null,{headers:{'cf-access-jwt-assertion':'fake','cf-access-authenticated-user-email':'owner@example.invalid'}})).status,403);
});
test('RP218 forged signature and tampered claim rejected',async t=>{
  const {call}=await setup(t);assert.equal((await call(await token({}, {},other.privateKey))).status,403);
  const [h,p,s]=(await token()).split('.');assert.equal((await call(h+'.'+b64({sub:'synthetic-owner'})+'.'+s)).status,403);
});
test('RP218 wrong alg/kid or attacker-controlled key reference rejected',async t=>{
  const {call}=await setup(t);for(const h of [{alg:'none'},{alg:'HS256'},{kid:'other'},{jku:'https://untrusted.invalid'}])assert.equal((await call(await token({},h))).status,403);
});
test('RP218 signed wrong issuer/audience/subject/scope/revocation denied',async t=>{
  const {call}=await setup(t);
  for(const changes of [{iss:'https://wrong.invalid/'},{aud:['wrong']},{aud:['rp218-synthetic-health','other']},{aud:'rp218-synthetic-health'},{sub:'other'},{scope:'write'},{revoked:true}])assert.equal((await call(await token(changes))).status,403);
});
test('RP218 expired/future/unbounded/malformed signed temporal claims denied',async t=>{
  const {call}=await setup(t);
  for(const changes of [{exp:now},{nbf:now+1},{iat:now+1},{exp:now+301},{exp:'100010'},{iat:-1},{nbf:null}])assert.equal((await call(await token(changes))).status,403);
});
test('RP218 malformed, oversized and noncanonical tokens fail closed',async t=>{
  const {call}=await setup(t);for(const bad of ['bad','a.b.c','a'.repeat(8193),(await token())+'='])assert.equal((await call(bad)).status,403);
});
test('RP218 only exact local HTTPS target, GET and same-origin allowed',async t=>{
  const {runtime,url,call}=await setup(t);const jwt=await token();
  for(const u of [url+'?q=1',url.replace('https:','http:'),url.replace('rp218-staging.invalid','gebbazz.github.io'),url.replace('/private-health','/other')])assert.equal((await runtime.handle(new Request(u,{headers:{authorization:'Bearer '+jwt}}))).status,404);
  for(const init of [{method:'POST'},{method:'OPTIONS'},{method:'HEAD'},{headers:{origin:'https://untrusted.invalid'}}])assert.equal((await call(jwt,init)).status,404);
});
test('RP218 production and unknown identities, enabled capabilities and caller DB rejected',async()=>{
  const m=await mod;const plan=m.rp218LocalIdentity();
  const prod=fs.readFileSync(path.join(__dirname,'../cloudflare/wrangler.toml'),'utf8');
  const val=k=>prod.match(new RegExp('^'+k+'\\s*=\\s*"([^"]+)"','m'))[1];
  for(const [k,v] of Object.entries({origin:val('APP_ORIGIN'),workerName:val('name'),databaseName:val('database_name'),databaseId:val('database_id'),reviewedDatabaseId:val('database_id'),reviewedWorkerName:val('name'),reviewedDatabaseName:val('database_name'),publicRoute:true,networkEgress:true,pushEnabled:true,providerEnabled:true,cronEnabled:true,deploymentAuthorized:true,markerMigration:'../migrations/0001.sql'})) assert.throws(()=>m.createRp218LocalEntrypoint({identity:{...plan,[k]:v},publicKeyPem:pem}));
  assert.throws(()=>m.createRp218LocalEntrypoint({identity:{...plan,databaseId:'other'},publicKeyPem:pem}));
  assert.throws(()=>m.createRp218LocalEntrypoint({identity:plan,publicKeyPem:pem,db:{}}));
});
test('RP218 private key and weak RSA public key rejected',async()=>{
  const m=await mod;const identity=m.rp218LocalIdentity();
  assert.throws(()=>m.createRp218LocalEntrypoint({identity,publicKeyPem:privateKey.export({type:'pkcs8',format:'pem'}).toString()}));
  const weak=generateKeyPairSync('rsa',{modulusLength:1024}).publicKey.export({type:'spki',format:'pem'}).toString();
  assert.throws(()=>m.createRp218LocalEntrypoint({identity,publicKeyPem:weak}));
});
test('RP218 migration refuses pre-existing schema, invalid fixture or alternate SQL',async()=>{
  const m=await mod;const identity=m.rp218LocalIdentity();
  for(const fixture of ['unexpected-schema','unknown'])assert.throws(()=>m.createRp218LocalEntrypoint({identity,publicKeyPem:pem,fixture}));
  assert.throws(()=>m.createRp218LocalEntrypoint({identity,publicKeyPem:pem,sql:'fixture'}));
});
for(const fixture of ['missing-marker','wrong-marker'])test('RP218 '+fixture+' fails closed only after authorization',async t=>{
  const {call}=await setup(t,{fixture});assert.equal((await call()).status,403);
  const r=await call(await token());assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/marker|digest|synthetic-owner/);
});
test('RP218 closed entrypoint rejects and plan mutation cannot authorize alternate origin',async t=>{
  const m=await mod;const identity=m.rp218LocalIdentity();const {runtime,call}=await setup(t,{identity});
  identity.origin='https://other.invalid';identity.deploymentAuthorized=true;
  assert.equal((await call(await token())).status,200);
  runtime.close();assert.equal((await call(await token())).status,404);
});
test('RP218 isolated migration has no deploy configuration or production imports',()=>{
  const root=path.join(__dirname,'../cloudflare');
  const tpl=fs.readFileSync(path.join(root,'wrangler.staging.example.toml'),'utf8');
  assert.match(tpl,/RP204_STAGING_ENTRYPOINT_NOT_CREATED/);
  assert.equal(fs.existsSync(path.join(root,'migrations/0001_synthetic_health_marker.sql')),false);
  assert.doesNotMatch(fs.readFileSync(path.join(root,'wrangler.toml'),'utf8'),/rp-218|rp218/);
  for(const p of fs.readdirSync(path.join(root,'src')))if(p.endsWith('.ts'))assert.doesNotMatch(fs.readFileSync(path.join(root,'src',p),'utf8'),/rp-218-staging-entrypoint/);
});
test('RP218 signed extraneous claim, missing claims and unknown clock fail closed',async t=>{
  const {call}=await setup(t);assert.equal((await call(await token({extra:'fixture'}))).status,403);
  assert.equal((await call(await token({scope:undefined}))).status,403);
  const other=await setup(t,{clock:()=>NaN});assert.equal((await other.call(await token())).status,403);
});
