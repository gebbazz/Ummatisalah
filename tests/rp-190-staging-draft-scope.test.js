'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const load=()=>import('../cloudflare/design/rp-190-staging-draft-scope.mjs');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const issuer='https://auth.example.invalid/';
const action='edit-schedule-draft';
async function fixture(t) {
 const mod=await load(), db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design/rp-182-mosque-identity.sql'),'utf8'));
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)','reviewer');
 run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)','identity-reviewer');
 for(const id of [A,B]){
  run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Synthetic','Synthetic','Synthetic','DK',55,12,'Europe/Copenhagen');
  run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',id,'identity-reviewer','synthetic','2000-01-01');
 }
 const key=mod.syntheticSubjectKey(issuer,'editor');
 const claim=(id='claim',expires='2099-01-01')=>{
  run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',id,A,key,'schedule-editor','synthetic','2000-01-01');
  run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',id,'reviewer','approved','synthetic','synthetic','2000-01-02',expires);
 };
 // Async D1-shaped wrapper over real in-memory SQLite, NOT a D1 emulator.
 let reads=0;
 const binding={prepare(sql){return {bind(...args){return {async all(){
  reads++;assert.match(sql,/^SELECT /);return {success:true,results:db.prepare(sql).all(...args)};
 }}}}}};
 const verifySession=async req=>req==='valid-fixture'?{issuer,subject:'editor'}:req==='wrong-issuer'?{issuer:'https://other.invalid/',subject:'editor'}:null;
 const config={mode:'synthetic-local-reference',db:binding,issuer,verifySession};
 return {mod,run,claim,config,reads:()=>reads,gate:mod.createSyntheticStagingDraftGate(config)};
}
test('RP-190 async fixture gate requires approved exact mosque and authenticated issuer-bound subject',async t=>{
 const {gate,claim,reads}=await fixture(t);
 assert.equal(await gate('valid-fixture',action,A),false);claim();
 assert.equal(await gate('valid-fixture',action,A),true);
 assert.equal(await gate('valid-fixture',action,B),false);
 const before=reads();
 assert.equal(await gate({issuer,subject:'editor',verified:true,role:'mosque-admin'},action,A),false);
 assert.equal(await gate('wrong-issuer',action,A),false);
 assert.equal(await gate('valid-fixture','publish-schedule',A),false);
 assert.equal(await gate('valid-fixture','grant-reviewer',A),false);
 assert.equal(reads(),before,'untrusted requests never query scope');
});
test('RP-190 revoked grant and duplicate active grants fail closed on fresh queries',async t=>{
 const {gate,claim,run}=await fixture(t);claim();
 assert.equal(await gate('valid-fixture',action,A),true);
 claim('duplicate');assert.equal(await gate('valid-fixture',action,A),false);
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','duplicate','reviewer','test','2000-01-03');
 assert.equal(await gate('valid-fixture',action,A),true);
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','claim','reviewer','test','2000-01-03');
 assert.equal(await gate('valid-fixture',action,A),false);
});
test('RP-190 revoked claim reviewer and expired grant deny scope',async t=>{
 const {gate,claim,run}=await fixture(t);claim('expired','2001-01-01');
 assert.equal(await gate('valid-fixture',action,A),false);
 claim();assert.equal(await gate('valid-fixture',action,A),true);
 run('UPDATE mosque_platform_reviewer SET revoked_at=? WHERE subject_id=?','2000-01-03','reviewer');
 assert.equal(await gate('valid-fixture',action,A),false);
});
test('RP-190 revoked identity reviewer blocks previously active scope',async t=>{
 const {gate,claim,run}=await fixture(t);claim();
 assert.equal(await gate('valid-fixture',action,A),true);
 run('UPDATE mosque_platform_reviewer SET revoked_at=? WHERE subject_id=?','2000-01-03','identity-reviewer');
 assert.equal(await gate('valid-fixture',action,A),false);
});
test('RP-190 synthetic mode and issuer enforced; failed verifier or D1-shaped result fail closed',async t=>{
 const {mod,config,claim}=await fixture(t);claim();
 assert.throws(()=>mod.createSyntheticStagingDraftGate({...config,mode:'production'}));
 assert.throws(()=>mod.createSyntheticStagingDraftGate({...config,issuer:'https://example.com/'}));
 assert.notEqual(mod.syntheticSubjectKey(issuer,'editor'),mod.syntheticSubjectKey('https://other.invalid/','editor'));
 assert.equal(mod.syntheticSubjectKey(issuer,'editor\u0000'),null);
 const fail=mod.createSyntheticStagingDraftGate({...config,verifySession:async()=>{throw Error('private error')}});
 assert.equal(await fail('valid-fixture',action,A),false);
 for(const result of [{success:false,results:[]},{success:true,results:null},null]){
  const gate=mod.createSyntheticStagingDraftGate({...config,db:{prepare:()=>({bind:()=>({all:async()=>result})})}});
  assert.equal(await gate('valid-fixture',action,A),false);
 }
 const broken=mod.createSyntheticStagingDraftGate({...config,db:{prepare:()=>{throw Error('unavailable')}}});
 assert.equal(await broken('valid-fixture',action,A),false);
});
