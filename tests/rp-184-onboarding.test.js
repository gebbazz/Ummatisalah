'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const { DatabaseSync }=require('node:sqlite');
const { randomUUID }=require('node:crypto');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const listing={officialName:'Independent synthetic mosque',address:'Example Street 1',city:'Example City',countryCode:'DK',latitude:55.1,longitude:12.2,timezone:'Europe/Copenhagen'};
const modulePromise=import('../cloudflare/design/rp-184-onboarding.mjs');

async function fixture(t){
 const mod=await modulePromise, db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const name of ['rp-182-mosque-identity.sql','rp-184-onboarding.sql'])db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design',name),'utf8'));
 const run=(q,...a)=>db.prepare(q).run(...a), rows=(q,...a)=>db.prepare(q).all(...a);
 for(const id of [A,B])run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Synthetic Mosque','Example Address','Test city','DK',55,12,'Europe/Copenhagen');
 run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)','issuer:reviewer');
 run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',A,'issuer:reviewer','identity-case','2026-01-01');
 const deps={db,acceptedConsentVersion:'test-consent-v1',authenticate:async token=>token==='session-alice'?{subjectId:'issuer:alice'}:token==='session-bob'?{subjectId:'issuer:bob'}:null};
 const makeEvidence=(purpose,target,role='schedule-editor',subject='issuer:alice',until='2099-01-01',consent='test-consent-v1')=>{
   const id=randomUUID();run('INSERT INTO mosque_onboarding_evidence VALUES(?,?,?,?,?,?,?)',id,subject,purpose,mod.evidenceTarget(purpose,target,role),'private-case-'+id,consent,until);return id;
 };
 const existing=(evidenceId,mosqueId=A,requestedRole='schedule-editor')=>({purpose:'existing-mosque',requestedRole,evidenceId,mosqueId});
 const proposed=(evidenceId,value=listing)=>({purpose:'new-listing',requestedRole:'mosque-admin',evidenceId,listing:value});
 return {mod,run,rows,deps,makeEvidence,existing,proposed};
}
test('RP-184 authenticates applicant, binds exact evidence, creates pending claim without scope',async t=>{
 const {mod,rows,deps,makeEvidence,existing}=await fixture(t);
 const id=makeEvidence('existing-mosque',A);
 assert.equal((await mod.submitOnboarding(null,existing(id),deps)).code,'authentication-required');
 assert.equal((await mod.submitOnboarding('session-bob',existing(id),deps)).code,'evidence-required');
 assert.equal((await mod.submitOnboarding('session-alice',existing(id,B),deps)).code,'evidence-required');
 assert.equal((await mod.submitOnboarding('session-alice',existing(id,A,'mosque-admin'),deps)).code,'evidence-required');
 assert.equal((await mod.submitOnboarding('session-alice',{...existing(id),verified:true},deps)).code,'invalid-request');
 assert.equal((await mod.submitOnboarding('session-alice',{...existing(id),applicant_subject:'issuer:bob'},deps)).code,'invalid-request');
 assert.equal(rows('SELECT * FROM mosque_admin_claim').length,0);
 const r=await mod.submitOnboarding('session-alice',existing(id),deps);
 assert.equal(r.ok,true);assert.equal(r.status,'pending-review');
 assert.equal(rows('SELECT * FROM mosque_admin_claim')[0].applicant_subject,'issuer:alice');
 assert.equal(rows('SELECT * FROM mosque_active_admin_scope').length,0);
 assert.equal((await mod.submitOnboarding('session-alice',existing(id),deps)).code,'already-submitted');
 const fresh=makeEvidence('existing-mosque',A);
 assert.equal((await mod.submitOnboarding('session-alice',existing(fresh),deps)).code,'existing-request');
 assert.equal(rows('SELECT * FROM mosque_admin_claim').length,1);
 assert.equal((await mod.readOwnOnboardingStatus('session-bob',r.requestId,deps)).code,'not-found');
 assert.equal((await mod.readOwnOnboardingStatus('session-alice',r.requestId,deps)).status,'pending-review');
 assert.deepEqual(Object.keys(await mod.readOwnOnboardingStatus('session-alice',r.requestId,deps)).sort(),['ok','purpose','requestId','status']);
});
test('RP-184 expired evidence, stale consent, invalid roles and missing canonical mosque fail closed',async t=>{
 const {mod,rows,deps,makeEvidence,existing}=await fixture(t);
 const exp=makeEvidence('existing-mosque',A,'schedule-editor','issuer:alice','2000-01-01');
 assert.equal((await mod.submitOnboarding('session-alice',existing(exp),deps)).code,'evidence-required');
 const stale=makeEvidence('existing-mosque',A,'schedule-editor','issuer:alice','2099-01-01','old-consent');
 assert.equal((await mod.submitOnboarding('session-alice',existing(stale),deps)).code,'evidence-required');
 assert.equal((await mod.submitOnboarding('session-alice',existing(exp,A,'platform-reviewer'),deps)).code,'invalid-request');
 const missing=randomUUID(), missingTicket=makeEvidence('existing-mosque',missing);
 assert.equal((await mod.submitOnboarding('session-alice',existing(missingTicket,missing),deps)).code,'mosque-not-found');
 assert.equal(rows('SELECT * FROM mosque_admin_claim').length,0);
});
test('RP-184 independent listing proposal is private and pending; no automatic identity or alias creation',async t=>{
 const {mod,rows,deps,makeEvidence,proposed}=await fixture(t);
 const ticket=makeEvidence('new-listing',listing,'mosque-admin');
 assert.equal((await mod.submitOnboarding('session-alice',proposed(ticket,{...listing,address:'Different Street 2'}),deps)).code,'evidence-required');
 for(const invalid of [{...listing,latitude:999},{...listing,timezone:'Not/A_Zone'},{...listing,countryCode:'DKK'},{...listing,providerId:'123'}]){
  assert.equal((await mod.submitOnboarding('session-alice',proposed(ticket,invalid),deps)).code,'invalid-request');
 }
 const r=await mod.submitOnboarding('session-alice',proposed(ticket),deps);
 assert.equal(r.ok,true);assert.equal(r.status,'pending-review');
 assert.equal(rows('SELECT * FROM mosque_identity').length,2);
 assert.equal(rows('SELECT * FROM mosque_provider_alias').length,0);
 assert.equal(rows('SELECT * FROM mosque_admin_claim').length,0);
 assert.equal(rows('SELECT * FROM mosque_active_admin_scope').length,0);
 assert.equal((await mod.readOwnOnboardingStatus('session-bob',r.requestId,deps)).code,'not-found');
 assert.equal((await mod.readOwnOnboardingStatus('session-alice',r.requestId,deps)).status,'pending-review');
});
test('RP-184 approved status derives from independent decision and active scope; revocation removes it',async t=>{
 const {mod,rows,run,deps,makeEvidence,existing}=await fixture(t);
 const r=await mod.submitOnboarding('session-alice',existing(makeEvidence('existing-mosque',A)),deps);
 const claim=rows('SELECT * FROM mosque_admin_claim')[0].claim_id;
 assert.throws(()=>run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',claim,'issuer:alice','approved','review-ref','test','2026-01-01','2099-01-01'));
 run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',claim,'issuer:reviewer','approved','review-ref','test','2026-01-01','2099-01-01');
 assert.equal((await mod.readOwnOnboardingStatus('session-alice',r.requestId,deps)).status,'approved');
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)',claim,'issuer:reviewer','test','2026-01-02');
 assert.equal((await mod.readOwnOnboardingStatus('session-alice',r.requestId,deps)).status,'inactive');
});
test('RP-184 failure rolls back claim and request together instead of leaving orphan permission records',async t=>{
 const {mod,rows,deps,run,makeEvidence,existing}=await fixture(t);
 const ticket=makeEvidence('existing-mosque',A);
 run("CREATE TRIGGER synthetic_request_failure BEFORE INSERT ON mosque_onboarding_request BEGIN SELECT RAISE(ABORT,'synthetic failure'); END;");
 const r=await mod.submitOnboarding('session-alice',existing(ticket),deps);
 assert.equal(r.code,'unavailable');
 assert.equal(rows('SELECT * FROM mosque_admin_claim').length,0);
 assert.equal(rows('SELECT * FROM mosque_onboarding_request').length,0);
 assert.equal((await mod.submitOnboarding('session-alice',existing(ticket),{...deps,authenticate:async()=>{throw Error('outage')}})).code,'unavailable');
});
test('RP-184 rejected claims cannot activate scope and status does not expose decision evidence',async t=>{
 const {mod,rows,run,deps,makeEvidence,existing}=await fixture(t);
 const r=await mod.submitOnboarding('session-alice',existing(makeEvidence('existing-mosque',A)),deps);
 const claim=rows('SELECT * FROM mosque_admin_claim')[0].claim_id;
 run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',claim,'issuer:reviewer','rejected','private-review-ref','private reason','2026-01-01',null);
 assert.equal(rows('SELECT * FROM mosque_active_admin_scope').length,0);
 const status=await mod.readOwnOnboardingStatus('session-alice',r.requestId,deps);
 assert.equal(status.status,'rejected');
 assert.equal(JSON.stringify(status).includes('private-review-ref'),false);
 assert.equal(JSON.stringify(status).includes('private reason'),false);
});
