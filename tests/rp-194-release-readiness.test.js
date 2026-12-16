'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const SERIES='00000000-0000-4000-8000-000000000003',REV='00000000-0000-4000-8000-000000000004';
const DATE='2026-12-18';
const timetable=()=>({timezone:'Europe/Copenhagen',validFrom:DATE,validThrough:DATE,days:[{
 date:DATE,sunrise:'08:20',prayers:{fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},
 asr:{adhan:'14:00',iqamah:'14:15'},maghrib:{adhan:'15:45',iqamah:null},isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null}]});
async function fixture(t){
 const {createSyntheticReleaseReadiness}=await import('../cloudflare/design/rp-194-release-readiness.mjs');
 const {scheduleRevisionDigest}=await import('../cloudflare/design/rp-186-schedule-delivery.mjs');
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const f of ['rp-182-mosque-identity.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql','rp-191-atomic-draft-write.sql','rp-192-draft-request-receipts.sql','rp-193-independent-review.sql','rp-194-release-readiness.sql'])
  db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design',f),'utf8'));
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 for(const id of [A,B])run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Synthetic','Synthetic','Synthetic','DK',55,12,'Europe/Copenhagen');
 for(const subject of ['decision-reviewer','identity-reviewer','reviewer','verifier','authorizer','other-verifier'])run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)',subject);
 for(const id of [A,B])run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',id,'identity-reviewer','synthetic','2000-01-01');
 const claim=(claimId,subject='owner',mosque=A)=>{
  run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',claimId,mosque,subject,'schedule-editor','synthetic','2000-01-01');
  run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',claimId,'decision-reviewer','approved','synthetic','synthetic','2000-01-02','2099-01-01');
 };
 claim('owner-claim');
 const tt=timetable(),digest=scheduleRevisionDigest(A,REV,tt);
 run('INSERT INTO mosque_timetable_series VALUES(?,?,?,?)',SERIES,A,'owner','2000-01-02');
 run('INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',REV,SERIES,1,null,tt.timezone,tt.validFrom,tt.validThrough,JSON.stringify(tt.days),'2000-01-02');
 run('INSERT INTO mosque_timetable_submission VALUES(?,?,?)',REV,'owner','2000-01-02');
 const evidence=(ref='case',hash=digest,expires='2099-01-01')=>run('INSERT INTO mosque_review_evidence_rp193 VALUES(?,?,?,?,?,?,?,?)',ref,A,REV,'reviewer','approved',hash,'2000-01-02',expires);
 const review=()=>{
  evidence();
  run('INSERT INTO mosque_review_command_rp193 VALUES(?,?,?,?,?,?,?,?,?)','reviewer','review-key',A,REV,'case','approved',digest,'a'.repeat(64),'synthetic review');
 };
 const provenance=(overrides={})=>{
  const ref=overrides.ref??'provenance';
  run('INSERT INTO mosque_release_provenance_rp194 VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',ref,overrides.mosque??A,REV,'owner',overrides.verifier??'verifier',overrides.source??'source','consent',
   overrides.digest??digest,overrides.from??DATE,overrides.through??DATE,overrides.verifiedAt??new Date(Date.now()-1000).toISOString(),overrides.expires??'2098-01-01T00:00:00Z');
  return ref;
 };
 // SQLite command timestamp is current. Keep synthetic chronologies explicitly
 // ordered, independent of millisecond scheduling between fixture statements.
 const verifiedAt=()=>new Date().toISOString();
 const addProvenance=(overrides={})=>provenance({verifiedAt:verifiedAt(),...overrides});
 const release=(overrides={})=>{
  const releaseId=randomUUID(),approval='attestation-'+releaseId,releasedAt=verifiedAt();
  run('INSERT INTO mosque_delivery_release_fixture VALUES(?,?,?,?,?,?,?,?,?)',releaseId,REV,approval,overrides.source??'source',overrides.digest??digest,DATE,DATE,releasedAt,overrides.expires??'2097-01-01T00:00:00Z');
  return {releaseId,approval,releasedAt};
 };
 const attest=(r,overrides={})=>run('INSERT INTO mosque_release_attestation_fixture_rp194 VALUES(?,?,?,?,?,?,?,?,?,?)',
  r.releaseId,overrides.approval??r.approval,overrides.mosque??A,REV,overrides.caseRef??'case',overrides.prov??'provenance',overrides.digest??digest,
  overrides.authorizer??'authorizer',overrides.approvedAt??r.releasedAt,overrides.expires??'2098-01-01T00:00:00Z');
 const binding={prepare(sql){return {bind(...args){return {async all(){assert.match(sql,/^SELECT /);return {success:true,results:db.prepare(sql).all(...args)};}}}}}};
 const api=createSyntheticReleaseReadiness({mode:'synthetic-local-reference',db:binding});
 return {db,run,claim,evidence,review,provenance:addProvenance,release,attest,api,digest,createSyntheticReleaseReadiness,
  count:table=>db.prepare('SELECT COUNT(*) AS total FROM '+table).get().total};
}
test('RP-194 exact approved review alone not ready; valid independent provenance only allows separate release review',async t=>{
 const {api,review,provenance,count}=await fixture(t);
 assert.equal((await api.inspectReadiness(A,REV,DATE)).ok,false);review();
 assert.equal((await api.inspectReadiness(A,REV,DATE)).ok,false);provenance();
 assert.deepEqual(await api.inspectReadiness(A,REV,DATE),{ok:true,mosqueId:A,revisionId:REV,date:DATE,status:'ready-for-separate-release-review',publicationAuthorized:false});
 assert.equal((await api.inspectReadiness(B,REV,DATE)).ok,false);
 assert.equal((await api.inspectReadiness(A,REV,'2026-12-19')).ok,false);
 assert.equal(count('mosque_delivery_release_fixture'),0);
});
test('RP-194 legacy release alone quarantined; exact separate independent attestation yields nonpublished synthetic eligibility',async t=>{
 const {api,review,provenance,release,attest}=await fixture(t);review();provenance();
 const r=release();assert.equal((await api.inspectFixture(A,DATE)).ok,false);
 attest(r);
 assert.deepEqual(await api.inspectFixture(A,DATE),{ok:true,mosqueId:A,revisionId:REV,releaseId:r.releaseId,date:DATE,status:'synthetic-fixture-eligible-not-published',publicationAuthorized:false});
 assert.equal((await api.inspectFixture(B,DATE)).ok,false);
});
test('RP-194 wrong digest, wrong mosque provenance, wrong source and nonindependent attestation cannot pass',async t=>{
 const {api,review,provenance,release,attest}=await fixture(t);review();
 provenance({ref:'wrong',digest:'0'.repeat(64)});
 provenance({ref:'other-mosque',mosque:B});
 assert.equal((await api.inspectReadiness(A,REV,DATE)).ok,false);
 provenance();const a=release({source:'different-source'});attest(a);
 const b=release();attest(b,{authorizer:'reviewer'});
 assert.equal((await api.inspectFixture(A,DATE)).ok,false);
});
test('RP-194 ambiguous provenance blocks readiness and previously eligible release fixture',async t=>{
 const {api,review,provenance,release,attest}=await fixture(t);review();provenance();const r=release();attest(r);
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 provenance({ref:'duplicate',verifier:'other-verifier'});
 assert.equal((await api.inspectReadiness(A,REV,DATE)).code,'ambiguous-evidence');
 assert.equal((await api.inspectFixture(A,DATE)).ok,false);
});
test('RP-194 source/consent revocation, current evidence revocation and authorizer revocation quarantine exact release',async t=>{
 const {api,review,provenance,release,attest,run}=await fixture(t);review();provenance();const r=release();attest(r);
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 run('INSERT INTO mosque_release_attestation_revocation_rp194 VALUES(?,?)',r.releaseId,'2000-01-03');
 assert.equal((await api.inspectFixture(A,DATE)).ok,false);
 const second=release();attest(second);
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 run('INSERT INTO mosque_release_provenance_revocation_rp194 VALUES(?,?,?)','provenance','synthetic withdrawal','2000-01-03');
 assert.equal((await api.inspectReadiness(A,REV,DATE)).ok,false);assert.equal((await api.inspectFixture(A,DATE)).ok,false);
 provenance({ref:'replacement'});const third=release();attest(third,{prov:'replacement'});
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 run('INSERT INTO mosque_review_evidence_revocation_rp193 VALUES(?,?)','case','2000-01-03');
 assert.equal((await api.inspectFixture(A,DATE)).ok,false);
});
test('RP-194 expired, too-short authority or conflicting valid fixtures deny, no fallback release',async t=>{
 const {api,review,provenance,release,attest}=await fixture(t);review();provenance({expires:'2090-01-01T00:00:00Z'});
 const a=release();attest(a);
 assert.equal((await api.inspectFixture(A,DATE)).ok,false,'release outlasts provenance');
 const b=release({expires:'2089-01-01T00:00:00Z'});attest(b);
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 const c=release({expires:'2089-01-01T00:00:00Z'});attest(c);
 assert.equal((await api.inspectFixture(A,DATE)).code,'conflicting-fixtures');
});
test('RP-194 new private draft blocks new release readiness but not already-attested eligible fixture',async t=>{
 const {api,review,provenance,release,attest,run}=await fixture(t);review();provenance();const r=release();attest(r);
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 const tt=timetable();await new Promise(resolve=>setTimeout(resolve,20));
 run('INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',randomUUID(),SERIES,2,REV,tt.timezone,tt.validFrom,tt.validThrough,JSON.stringify(tt.days),new Date().toISOString());
 assert.equal((await api.inspectReadiness(A,REV,DATE)).ok,false);
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 const later=release();attest(later);
 assert.equal((await api.inspectFixture(A,DATE)).releaseId,r.releaseId,'stale new fixture does not replace existing explicit fixture');
});
test('RP-194 reviewer or authorizer revocation, same-mosque admin and preserved local authority block eligibility',async t=>{
 const {api,review,provenance,release,attest,run,claim}=await fixture(t);review();provenance();const r=release();attest(r);
 claim('authorizer-admin','authorizer');
 assert.equal((await api.inspectFixture(A,DATE)).ok,false);
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','authorizer-admin','decision-reviewer','synthetic','2000-01-03');
 assert.equal((await api.inspectFixture(A,DATE)).ok,true);
 run('UPDATE mosque_platform_reviewer SET revoked_at=? WHERE subject_id=?','2000-01-03','authorizer');
 assert.equal((await api.inspectFixture(A,DATE)).ok,false);
 run('INSERT INTO mosque_delivery_protected_identity VALUES(?,?)',A,'synthetic protected local timetable');
 assert.equal((await api.inspectReadiness(A,REV,DATE)).ok,false);
});
test('RP-194 invalid date, non-synthetic binding, and DB failure deny publication',async t=>{
 const {api,createSyntheticReleaseReadiness}=await fixture(t);
 assert.equal((await api.inspectFixture(A,'2026-02-30')).code,'invalid-request');
 assert.throws(()=>createSyntheticReleaseReadiness({mode:'production',db:{prepare(){}}}));
 const broken=createSyntheticReleaseReadiness({mode:'synthetic-local-reference',db:{prepare(){throw Error('private store error')}}});
 assert.deepEqual(await broken.inspectFixture(A,DATE),{ok:false,code:'unavailable',publicationAuthorized:false});
});
