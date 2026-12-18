'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const mod=import('../cloudflare/design/rp-188-staging-isolation.mjs');
const root=path.resolve(__dirname,'..');
// Read the existing checked-in config, not secrets or live account state.
const config=fs.readFileSync(path.join(root,'cloudflare/wrangler.toml'),'utf8');
const app=fs.readFileSync(path.join(root,'index.html'),'utf8');
const read=(key)=>new RegExp('^'+key+'\\s*=\\s*"([^"]+)"','m').exec(config)?.[1];
const production={workerName:read('name'),databaseName:read('database_name'),databaseId:read('database_id'),
 appOrigin:read('APP_ORIGIN'),workerOrigin:new URL(/PUSH_BACKEND_BASE_URL\s*=\s*'([^']+)'/.exec(app)[1]).origin};
const template=JSON.parse(fs.readFileSync(path.join(root,'cloudflare/design/rp-188-staging-plan.example.json'),'utf8'));
const synthetic={...template,workerOrigin:'https://ummahsalah-push-api-staging.synthetic-account.workers.dev',
 appOrigin:'https://staging.example.test',databaseId:'00000000-0000-4000-8000-000000000188'};
test('RP-188 incomplete staging template is blocked, never deploy-authorized',async()=>{
 const {validateStagingIsolation}=await mod;
 const r=validateStagingIsolation(template,production);
 assert.equal(r.ok,false);assert.equal(r.deploymentAuthorized,false);
 assert.ok(r.blockers.includes('separate-confirmed-database-id-required'));
 assert.ok(r.blockers.includes('distinct-https-staging-frontend-origin-required'));
});
test('RP-188 production name, database ID, endpoint and same-origin Pages paths are rejected',async()=>{
 const {validateStagingIsolation}=await mod;
 for(const changes of [
  {workerName:production.workerName},{databaseName:production.databaseName},
  {databaseId:production.databaseId},{workerOrigin:production.workerOrigin},
  {appOrigin:production.appOrigin},{appOrigin:production.appOrigin+'/staging/'},
  {appOrigin:'http://staging.example.test'},{workerOrigin:synthetic.appOrigin},
  {appOrigin:synthetic.workerOrigin},{databaseId:'00000000-0000-0000-0000-000000000000'},
  {appOrigin:'https://user:password@staging.example.test'},
  {workerOrigin:'https://different-name.synthetic-account.workers.dev'}
 ]){
  const r=validateStagingIsolation({...synthetic,...changes},production);
  assert.equal(r.ok,false,JSON.stringify(changes));assert.equal(r.deploymentAuthorized,false);
 }
});
test('RP-188 live cron, push, provider, reused VAPID, production data and purported approval are blocked',async()=>{
 const {validateStagingIsolation}=await mod;
 for(const changes of [{cronEnabled:true},{pushMode:'live'},{providerMode:'live'},{vapidMode:'production'},{dataMode:'production'},{approvedForDeployment:true},{secret:'synthetic-no-value'}]){
  const r=validateStagingIsolation({...synthetic,...changes},production);
  assert.equal(r.ok,false);assert.equal(r.deploymentAuthorized,false);
 }
});
test('RP-188 synthetic structural separation is review-only, unknown production reference fails closed',async()=>{
 const {validateStagingIsolation}=await mod;
 const r=validateStagingIsolation(synthetic,production);
 assert.equal(r.ok,true);assert.equal(r.status,'structural-check-only');assert.equal(r.deploymentAuthorized,false);
 assert.equal(validateStagingIsolation(synthetic,null).ok,false);
 assert.equal(validateStagingIsolation(synthetic,{...production,databaseId:null}).ok,false);
});
