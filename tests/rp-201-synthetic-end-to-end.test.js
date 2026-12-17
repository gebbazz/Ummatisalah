'use strict';
// One isolated DB; real reference adapters compose end-to-end. Identity,
// reviewer assignment, evidence, provenance, attestation and installation
// rows are trusted fictional seeds, NOT actual evidence/registration.
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const I='00000000-0000-4000-8000-000000000020',J='00000000-0000-4000-8000-000000000021',K='00000000-0000-4000-8000-000000000022';
const issuer='https://auth.example.invalid/';
const dir=path.join(__dirname,'../cloudflare/design');
const futureDay=()=>{
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Copenhagen',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(Date.now()+86400000)).map(v=>[v.type,v.value]));
 return [p.year,p.month,p.day].join('-');
};
const tableFor=date=>({timezone:'Europe/Copenhagen',validFrom:date,validThrough:date,days:[{
 date,sunrise:'08:20',prayers:{fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},
 asr:{adhan:'14:00',iqamah:'14:15'},maghrib:{adhan:'15:45',iqamah:null},isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null}]});
const noAuthority=r=>{for(const k of ['queueAuthorized','dispatchAuthorized','publicationAuthorized'])if(Object.hasOwn(r,k))assert.equal(r[k],false);return r;};
async function fixture(t){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const file of ['rp-182-mosque-identity.sql','rp-184-onboarding.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql',
 'rp-191-atomic-draft-write.sql','rp-192-draft-request-receipts.sql','rp-193-independent-review.sql','rp-194-release-readiness.sql',
 'rp-197-synthetic-reminder-jobs.sql','rp-198-synthetic-reminder-leases.sql','rp-199-synthetic-reminder-receipts.sql','rp-200-synthetic-consent-commands.sql'])
 db.exec(fs.readFileSync(path.join(dir,file),'utf8'));
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const count=table=>db.prepare('SELECT COUNT(*) AS total FROM '+table).get().total;
 const {syntheticSubjectKey}=await import('../cloudflare/design/rp-190-staging-draft-scope.mjs');
 const key=s=>syntheticSubjectKey(issuer,s);
 const {createSyntheticReceiptDraftWrites}=await import('../cloudflare/design/rp-192-draft-request-receipts.mjs');
 const {createSyntheticIndependentReview}=await import('../cloudflare/design/rp-193-independent-review.mjs');
 const {scheduleRevisionDigest}=await import('../cloudflare/design/rp-186-schedule-delivery.mjs');
 const {createSyntheticReleaseReadiness}=await import('../cloudflare/design/rp-194-release-readiness.mjs');
 const {createStrictSyntheticDelivery,createStrictSyntheticScheduleHandler}=await import('../cloudflare/design/rp-195-strict-synthetic-delivery.mjs');
 const {createSyntheticCandidateRevalidation}=await import('../cloudflare/design/rp-196-candidate-revalidation.mjs');
 const {createSyntheticReminderJobs}=await import('../cloudflare/design/rp-197-synthetic-reminder-jobs.mjs');
 const {createSyntheticReminderLeases}=await import('../cloudflare/design/rp-198-synthetic-reminder-leases.mjs');
 const {createSyntheticReminderReceipts}=await import('../cloudflare/design/rp-199-synthetic-reminder-receipts.mjs');
 const {createSyntheticConsentCommands}=await import('../cloudflare/design/rp-200-synthetic-consent-commands.mjs');
 for(const m of [A,B])run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',m,'Synthetic','Synthetic','Synthetic','DK',55,12,'Europe/Copenhagen');
 for(const p of ['identity','decision','reviewer','verifier','authorizer'])run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)',key(p));
 for(const m of [A,B])run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',m,key('identity'),'synthetic','2000-01-01');
 run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)','owner-claim',A,key('editor'),'schedule-editor','synthetic','2000-01-01');
 run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)','owner-claim',key('decision'),'approved','synthetic','synthetic','2000-01-02','2099-01-01');
 for(const [i,m,s] of [[I,A,'viewer'],[J,B,'viewer'],[K,A,'other']])run('INSERT INTO mosque_reminder_installation_rp197 VALUES(?,?,?)',i,key(s),m);
 let lose=false,hook=null,broken=false;
 const binding={prepare(sql){return {bind(...args){return {
  async all(){if(broken)throw Error('synthetic outage');return {success:true,results:db.prepare(sql).all(...args)}},
  async run(){if(broken)throw Error('synthetic outage');if(hook){const f=hook;hook=null;f()}const changes=Number(db.prepare(sql).run(...args).changes);if(lose){lose=false;throw Error('synthetic lost acknowledgement')}return {success:true,meta:{changes}}}
 }}}}};
 const verifySession=async s=>['editor','reviewer','viewer','other'].includes(s)?{issuer,subject:s}:null;
 const verifyRunner=async s=>['runner','runner2'].includes(s)?{issuer,subject:s}:null;
 const cfg={mode:'synthetic-local-reference',db:binding,issuer,verifySession,verifyRunner,runnerSubject:'runner'};
 const draft=createSyntheticReceiptDraftWrites(cfg),review=createSyntheticIndependentReview(cfg),readiness=createSyntheticReleaseReadiness(cfg);
 const delivery=createStrictSyntheticDelivery(cfg),handler=createStrictSyntheticScheduleHandler(cfg),guard=createSyntheticCandidateRevalidation(cfg);
 const jobs=createSyntheticReminderJobs(cfg),leases=createSyntheticReminderLeases(cfg),leases2=createSyntheticReminderLeases({...cfg,runnerSubject:'runner2'});
 const receipts=createSyntheticReminderReceipts(cfg),receipts2=createSyntheticReminderReceipts({...cfg,runnerSubject:'runner2'}),consent=createSyntheticConsentCommands(cfg);
 const date=futureDay(),tt=tableFor(date);
 const createBody={requestId:randomUUID(),mosqueId:A,timetable:tt};
 const create=async()=>{
  const created=noAuthority(await draft.createDraft('editor',createBody));assert.equal(created.ok,true);
  const submitBody={requestId:randomUUID(),mosqueId:A,revisionId:created.revisionId};
  const submitted=noAuthority(await draft.submitDraft('editor',submitBody));assert.equal(submitted.ok,true);
  const digest=scheduleRevisionDigest(A,created.revisionId,tt);
  return {...created,digest,submitBody,createdReceipt:created,submittedReceipt:submitted};
 };
 const approve=async c=>{
  run('INSERT INTO mosque_review_evidence_rp193 VALUES(?,?,?,?,?,?,?,?)','case',A,c.revisionId,key('reviewer'),'approved',c.digest,'2000-01-02','2099-01-01');
  const b={requestId:randomUUID(),mosqueId:A,revisionId:c.revisionId,outcome:'approved',reason:'Synthetic independent comparison'};
  const r=noAuthority(await review('reviewer',b));assert.equal(r.ok,true);return b;
 };
 const provenance=c=>run('INSERT INTO mosque_release_provenance_rp194 VALUES(?,?,?,?,?,?,?,?,?,?,?,?)','provenance',A,c.revisionId,key('editor'),key('verifier'),'source','fictional-consent',c.digest,date,date,new Date().toISOString(),'2098-01-01T00:00:00Z');
 const release=c=>{
  const id=randomUUID(),attestation='attestation-'+id,at=new Date().toISOString();
  run('INSERT INTO mosque_delivery_release_fixture VALUES(?,?,?,?,?,?,?,?,?)',id,c.revisionId,attestation,'source',c.digest,date,date,at,'2097-01-01T00:00:00Z');
  return {id,attestation,at};
 };
 const attest=(c,r)=>run('INSERT INTO mosque_release_attestation_fixture_rp194 VALUES(?,?,?,?,?,?,?,?,?,?)',r.id,r.attestation,A,c.revisionId,'case','provenance',c.digest,key('authorizer'),r.at,'2098-01-01T00:00:00Z');
 const current=async()=>{const s=noAuthority(await delivery(A,date));assert.equal(s.ok,true);const candidate=s.unsentPushCandidates.find(x=>x.prayer==='fajr'&&x.kind==='adhan');assert.ok(candidate);return {s,candidate};};
 const prepare=async()=>{const c=await create();await approve(c);provenance(c);const r=release(c);attest(c,r);return {...await current(),c,r};};
 const change=(expectedEpoch=0,enabled=true,installationId=I,requestId=randomUUID())=>({installationId,requestId,expectedEpoch,enabled,preferences:enabled?[{prayer:'fajr',kind:'adhan'}]:[]});
 const enable=async(i=I,owner='viewer',epoch=0)=>{const b=change(epoch,true,i);const r=noAuthority(await consent.change(owner,b));assert.equal(r.ok,true);return b;};
 const admit=async(candidate,i=I,owner='viewer')=>{const j=noAuthority(await jobs.admit(owner,{installationId:i,candidate}));assert.equal(j.ok,true);return j;};
 const clock=(candidate,offset,initial=true)=>{const event=Math.floor(Date.parse(candidate.utcInstant)/1000);return initial?run('INSERT INTO mosque_reminder_clock_rp198 VALUES(1,?)',event+offset):run('UPDATE mosque_reminder_clock_rp198 SET now_s=?',event+offset);};
 return {db,run,count,date,tt,draft,review,readiness,delivery,handler,guard,jobs,leases,leases2,receipts,receipts2,consent,createBody,create,approve,provenance,release,attest,current,prepare,change,enable,admit,clock,lose:()=>{lose=true},hook:h=>{hook=h},outage:v=>{broken=v}};
}
const body=(j,i=I)=>({installationId:i,jobId:j.jobId});
const token=(j,l,i=I)=>({...body(j,i),leaseId:l.leaseId});
const marker=s=>Object.fromEntries(['mosqueId','date','timezone','releaseId','revisionId','revisionNo','releaseExpiresAt','revisionDigest'].map(k=>[k,s.canonical[k]]));
test('RP-201 end-to-end: create/submit/review/source/attestation -> strict read -> consent -> lease -> immutable completion',async t=>{
 const f=await fixture(t);
 assert.equal((await f.delivery(A,f.date)).ok,false);
 const c=await f.create();assert.equal((await f.delivery(A,f.date)).ok,false);
 assert.deepEqual(await f.draft.createDraft('editor',f.createBody),c.createdReceipt);
 assert.deepEqual(await f.draft.submitDraft('editor',c.submitBody),c.submittedReceipt);
 const reviewBody=await f.approve(c);assert.equal((await f.review('reviewer',reviewBody)).status,'review-approved-unpublished');assert.equal((await f.readiness.inspectReadiness(A,c.revisionId,f.date)).ok,false);
 f.provenance(c);assert.equal((await f.readiness.inspectReadiness(A,c.revisionId,f.date)).ok,true);
 const r=f.release(c);assert.equal((await f.delivery(A,f.date)).ok,false);f.attest(c,r);
 const {s,candidate}=await f.current();assert.equal(s.canonical.revisionDigest,c.digest);
 const response=await f.handler(new Request('http://localhost/reference/strict-schedule?mosqueId='+A+'&date='+f.date));
 assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
 const projected=noAuthority(await response.json());assert.deepEqual(projected.canonical,s.canonical);
 assert.equal((await f.guard.assessHeldSnapshot(marker(s),'online')).useCachedTimings,false);
 assert.equal((await f.guard.assessHeldSnapshot(marker(s),'offline')).ok,false);
 assert.equal((await f.delivery(B,f.date)).ok,false);
 assert.equal((await f.jobs.admit('viewer',{installationId:I,candidate})).ok,false);
 const change=await f.enable();
 assert.equal((await f.consent.change('viewer',change)).historical,true);
 const j=await f.admit(candidate);assert.equal((await f.jobs.admit('viewer',{installationId:I,candidate})).jobId,j.jobId);
 f.clock(candidate,-120);
 const l=noAuthority(await f.leases.claim('runner',body(j)));assert.equal(l.ok,true);
 f.lose();const receipt=noAuthority(await f.receipts.completeRehearsal('runner',token(j,l)));assert.equal(receipt.ok,true);
 assert.deepEqual(await f.receipts.getReceipt('runner',token(j,l)),receipt);
 assert.equal((await f.receipts.inspectOwn('viewer',body(j))).lifecycle,'rehearsal-completed');
 assert.equal(f.count('mosque_reminder_rehearsal_completion_rp198'),1);
 assert.equal(f.count('mosque_reminder_consent_receipt_rp200'),1);
});
test('RP-201 consent withdrawal and independent installation scope survive regrant, lost writes and lease recovery',async t=>{
 const f=await fixture(t),{candidate}=await f.prepare();
 await f.enable();await f.enable(J);await f.enable(K,'other');
 assert.equal((await f.jobs.admit('viewer',{installationId:J,candidate})).ok,false);
 assert.equal((await f.jobs.admit('viewer',{installationId:K,candidate})).ok,false);
 const j=await f.admit(candidate),other=await f.admit(candidate,K,'other');assert.notEqual(j.jobId,other.jobId);
 f.clock(candidate,-120);
 const l=await f.leases.claim('runner',body(j));assert.equal(l.ok,true);
 f.lose();const off=f.change(1,false);assert.equal((await f.consent.change('viewer',off)).ok,true);
 assert.equal((await f.receipts.completeRehearsal('runner',token(j,l))).ok,false);
 assert.equal((await f.receipts.inspectOwn('viewer',body(j))).lifecycle,'ineligible');
 await f.enable(I,'viewer',2);
 assert.equal((await f.jobs.admit('viewer',{installationId:I,candidate})).ok,false);
 assert.equal((await f.jobs.cancelOwn('viewer',body(j))).ok,true);
 const old=await f.leases.claim('runner',body(other,K));assert.equal(old.ok,true);
 f.clock(candidate,-90,false);
 const newer=await f.leases2.claim('runner2',body(other,K));assert.equal(newer.attemptNo,2);
 assert.equal((await f.receipts.completeRehearsal('runner',token(other,old,K))).ok,false);
 assert.equal((await f.receipts2.completeRehearsal('runner2',token(other,newer,K))).ok,true);
 assert.equal((await f.receipts.inspectOwn('viewer',body(other,K))).ok,false);
});
test('RP-201 replacement release displaces stale candidate, not completed history or existing slot',async t=>{
 const f=await fixture(t),{candidate,c,r,s}=await f.prepare();await f.enable();
 const j=await f.admit(candidate);f.clock(candidate,-120);
 const l=await f.leases.claim('runner',body(j));assert.equal(l.ok,true);
 f.run('INSERT INTO mosque_delivery_release_revocation VALUES(?,?,?)',r.id,'synthetic replacement','2000-01-03');
 f.attest(c,f.release(c));
 assert.equal((await f.guard.assessHeldSnapshot(marker(s),'online')).useCachedTimings,false);
 assert.equal((await f.receipts.completeRehearsal('runner',token(j,l))).ok,false);
 const fresh=(await f.current()).candidate;assert.notEqual(fresh.releaseId,candidate.releaseId);
 assert.equal((await f.jobs.admit('viewer',{installationId:I,candidate:fresh})).ok,false);
 assert.equal((await f.jobs.cancelWithdrawn('runner',body(j))).ok,true);
 const next=await f.admit(fresh);
 const nextLease=await f.leases.claim('runner',body(next));assert.equal(nextLease.ok,true);
 const receipt=await f.receipts.completeRehearsal('runner',token(next,nextLease));assert.equal(receipt.ok,true);
 f.run('INSERT INTO mosque_release_provenance_revocation_rp194 VALUES(?,?,?)','provenance','synthetic withdrawal','2000-01-04');
 assert.equal((await f.delivery(A,f.date)).ok,false);
 assert.deepEqual(await f.receipts.getReceipt('runner',token(next,nextLease)),receipt);
 assert.equal((await f.receipts.inspectOwn('viewer',body(next))).lifecycle,'rehearsal-completed');
});
for(const [name,withdraw] of [
 ['independent evidence',f=>f.run('INSERT INTO mosque_review_evidence_revocation_rp193 VALUES(?,?)','case','2000-01-04')],
 ['editor grant',f=>f.run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','owner-claim',JSON.stringify([issuer,'decision']),'synthetic','2000-01-04')],
 ['protected identity',f=>f.run('INSERT INTO mosque_delivery_protected_identity VALUES(?,?)',A,'synthetic protected authority')]
])test('RP-201 '+name+' withdrawal denies all fresh views, claims and completion',async t=>{
 const f=await fixture(t),{candidate,s}=await f.prepare();await f.enable();
 const j=await f.admit(candidate);f.clock(candidate,-120);
 const l=await f.leases.claim('runner',body(j));assert.equal(l.ok,true);
 withdraw(f);
 const held=await f.guard.assessHeldSnapshot(marker(s),'online');assert.equal(held.useCachedTimings,false);assert.equal(held.ok,false);
 assert.equal((await f.delivery(A,f.date)).ok,false);
 const response=await f.handler(new Request('http://localhost/reference/strict-schedule?mosqueId='+A+'&date='+f.date));
 assert.equal(response.status,422);assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(Object.hasOwn(await response.json(),'canonical'),false);
 assert.equal((await f.jobs.admit('viewer',{installationId:I,candidate})).ok,false);
 assert.equal((await f.receipts.completeRehearsal('runner',token(j,l))).ok,false);
 assert.equal((await f.jobs.cancelWithdrawn('runner',body(j))).ok,true);
 assert.equal(f.count('mosque_reminder_rehearsal_completion_rp198'),0);
});
test('RP-201 outage fails closed at strict read, consent, lease and completion, recovery requires fresh boundary checks',async t=>{
 const f=await fixture(t),{candidate,s}=await f.prepare();await f.enable();
 const j=await f.admit(candidate);f.clock(candidate,-120);
 const l=await f.leases.claim('runner',body(j));assert.equal(l.ok,true);
 f.outage(true);
 assert.equal((await f.delivery(A,f.date)).ok,false);
 assert.equal((await f.guard.assessHeldSnapshot(marker(s),'online')).useCachedTimings,false);
 assert.equal((await f.consent.change('viewer',f.change(1,false))).ok,false);
 assert.equal((await f.receipts.completeRehearsal('runner',token(j,l))).ok,false);
 f.outage(false);
 assert.equal((await f.receipts.completeRehearsal('runner',token(j,l))).ok,true);
});
