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
const timetable=(date=DATE)=>({timezone:'Europe/Copenhagen',validFrom:date,validThrough:date,days:[{
 date,sunrise:'08:20',prayers:{fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},
 asr:{adhan:'14:00',iqamah:'14:15'},maghrib:{adhan:'15:45',iqamah:null},isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null}]});
async function fixture(t,date=DATE){
 const DATE=date;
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
 const tt=timetable(date),digest=scheduleRevisionDigest(A,REV,tt);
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
 return {db,run,claim,evidence,review,provenance:addProvenance,release,attest,api,digest,binding,createSyntheticReleaseReadiness,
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

const FUTURE='2096-12-18';
async function strictFixture(t,date=FUTURE){
 const f=await fixture(t,date);
 const {createStrictSyntheticDelivery,createStrictSyntheticScheduleHandler}=await import('../cloudflare/design/rp-195-strict-synthetic-delivery.mjs');
 let reads=0;
 const binding={prepare(sql){
  assert.match(sql,/^SELECT \* FROM mosque_release_fixture_gate_rp194/);
  reads++;return f.binding.prepare(sql);
 }};
 const config={mode:'synthetic-local-reference',db:binding};
 return {...f,read:createStrictSyntheticDelivery(config),handle:createStrictSyntheticScheduleHandler(config),reads:()=>reads,createStrictSyntheticDelivery};
}
test('RP-195 strict single snapshot derives immutable identical revision, digest and prayer values across all channels',async t=>{
 const {review,provenance,release,attest,read,reads,digest}=await strictFixture(t);
 review();provenance();const r=release();attest(r);
 const result=await read(A,FUTURE);
 assert.equal(reads(),1);assert.equal(result.ok,true);assert.equal(result.publicationAuthorized,false);
 assert.equal(result.cachePolicy,'no-store');assert.equal(result.canonical.releaseId,r.releaseId);
 for(const row of [result.canonical,result.display,...result.exportRows,...result.unsentPushCandidates]){
  assert.equal(row.revisionId,REV);assert.equal(row.releaseId,r.releaseId);assert.equal(row.revisionDigest,digest);assert.equal(row.timezone,'Europe/Copenhagen');
 }
 assert.equal(result.canonical.prayers.fajr.adhan.utcInstant,FUTURE+'T05:00:00.000Z');
 assert.equal(result.display.prayers.dhuhr.iqamah,null);
 assert.deepEqual(result.exportRows.find(x=>x.prayer==='fajr').adhan,result.display.prayers.fajr.adhan);
 assert.equal(result.unsentPushCandidates.find(x=>x.prayer==='fajr'&&x.kind==='adhan').utcInstant,result.display.prayers.fajr.adhan.utcInstant);
 assert.equal(result.unsentPushCandidates.some(x=>x.prayer==='dhuhr'&&x.kind==='iqamah'),false);
 assert.equal(result.unsentPushCandidates.some(x=>x.prayer==='sunrise'),false);
 assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.display.prayers.fajr)&&Object.isFrozen(result.unsentPushCandidates));
});
test('RP-195 legacy release alone, readiness without attestation, wrong date and exact mosque never yield times',async t=>{
 const {review,provenance,release,attest,read,reads}=await strictFixture(t);
 review();provenance();const r=release();
 assert.deepEqual(await read(A,FUTURE),{ok:false,code:'no-eligible-fixture',publicationAuthorized:false,cachePolicy:'no-store'});
 attest(r);
 assert.equal((await read(B,FUTURE)).ok,false);
 assert.equal((await read(A,'2096-12-19')).ok,false);
 assert.equal(reads(),3);
});
test('RP-195 evidence and source revocation re-resolved on each read; no cached projection returned',async t=>{
 const {review,provenance,release,attest,read,run,reads}=await strictFixture(t);
 review();provenance();const r=release();attest(r);
 assert.equal((await read(A,FUTURE)).ok,true);
 run('INSERT INTO mosque_release_provenance_revocation_rp194 VALUES(?,?,?)','provenance','synthetic consent withdrawn','2000-01-03');
 assert.equal((await read(A,FUTURE)).ok,false);
 provenance({ref:'replacement'});const n=release();attest(n,{prov:'replacement'});
 assert.equal((await read(A,FUTURE)).ok,true);
 run('INSERT INTO mosque_review_evidence_revocation_rp193 VALUES(?,?)','case','2000-01-03');
 assert.deepEqual(await read(A,FUTURE),{ok:false,code:'no-eligible-fixture',publicationAuthorized:false,cachePolicy:'no-store'});
 assert.equal(reads(),4);
});
test('RP-195 overlapping eligible releases, protected local authority and malformed binding do not fall back',async t=>{
 const {review,provenance,release,attest,read,run,createStrictSyntheticDelivery}=await strictFixture(t);
 review();provenance();let r=release();attest(r);r=release();attest(r);
 assert.equal((await read(A,FUTURE)).code,'conflicting-fixtures');
 run('INSERT INTO mosque_delivery_protected_identity VALUES(?,?)',A,'synthetic official local timetable');
 assert.equal((await read(A,FUTURE)).code,'no-eligible-fixture');
 const broken=createStrictSyntheticDelivery({mode:'synthetic-local-reference',db:{prepare(){throw Error('private database error')}}});
 assert.deepEqual(await broken(A,FUTURE),{ok:false,code:'unavailable',publicationAuthorized:false,cachePolicy:'no-store'});
});
test('RP-195 candidates cannot exceed release expiry; display/export still derive from same verified timetable',async t=>{
 const {review,provenance,release,attest,read}=await strictFixture(t);
 review();provenance();const r=release({expires:FUTURE+'T06:00:00Z'});attest(r);
 const result=await read(A,FUTURE);assert.equal(result.ok,true);
 assert.deepEqual(result.unsentPushCandidates.map(p=>[p.prayer,p.kind]),[['fajr','adhan'],['fajr','iqamah']]);
 assert.equal(result.display.prayers.isha.adhan.localTime,'17:30');
});
test('RP-195 invalid digest or expired snapshot after read never yields a schedule',async t=>{
 const {review,provenance,release,attest,db,createStrictSyntheticDelivery}=await strictFixture(t);
 review();provenance();const r=release();attest(r);
 const row=db.prepare('SELECT * FROM mosque_release_fixture_gate_rp194').get();
 for(const invalid of [{...row,revision_digest:'0'.repeat(64)},{...row,expires_at:'2000-01-01T00:00:00Z'},{...row,mosque_id:B}]){
  const read=createStrictSyntheticDelivery({mode:'synthetic-local-reference',db:{prepare:()=>({bind:()=>({all:async()=>({success:true,results:[invalid]})})})}});
  const out=await read(A,FUTURE);assert.equal(out.ok,false);assert.equal(Object.hasOwn(out,'display'),false);
 }
});
test('RP-195 in-process strict handler is read-only, rejects client overrides and returns cache no-store even when denied',async t=>{
 const {review,provenance,release,attest,handle,reads,run,createStrictSyntheticDelivery}=await strictFixture(t);
 assert.throws(()=>createStrictSyntheticDelivery({mode:'production',db:{prepare(){}}}));
 review();provenance();const r=release();attest(r);
 const url='http://localhost/reference/strict-schedule?mosqueId='+A+'&date='+FUTURE;
 assert.equal((await handle(new Request(url+'&date='+FUTURE))).status,400);
 assert.equal((await handle(new Request(url+'&verified=true'))).status,400);
 assert.equal((await handle(new Request(url,{method:'POST'}))).status,405);
 assert.equal((await handle(new Request(url.replace('localhost','remote.invalid')))).status,404);
 assert.equal(reads(),0);
 let response=await handle(new Request(url));assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
 const x=await response.json();assert.equal(x.mode,'synthetic-local-reference');assert.equal(x.publicationAuthorized,false);
 run('INSERT INTO mosque_release_attestation_revocation_rp194 VALUES(?,?)',r.releaseId,'2000-01-03');
 response=await handle(new Request(url));assert.equal(response.status,422);assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(Object.hasOwn(await response.json(),'display'),false);
});

const MARKER_KEYS=['mosqueId','date','timezone','releaseId','revisionId','revisionNo','releaseExpiresAt','revisionDigest'];
const marker=snapshot=>Object.fromEntries(MARKER_KEYS.map(k=>[k,snapshot.canonical[k]]));
function localTomorrow(){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Copenhagen',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(Date.now()+86400000)).map(p=>[p.type,p.value]));
 return [parts.year,parts.month,parts.day].join('-');
}
async function revalidationFixture(t,date=localTomorrow()){
 const f=await strictFixture(t,date);
 const {createSyntheticCandidateRevalidation,evaluateSyntheticCandidateWindow}=await import('../cloudflare/design/rp-196-candidate-revalidation.mjs');
 let checks=0;
 const guard=createSyntheticCandidateRevalidation({mode:'synthetic-local-reference',db:{prepare(sql){
  assert.match(sql,/^SELECT \* FROM mosque_release_fixture_gate_rp194/);checks++;return f.binding.prepare(sql);
 }}});
 f.review();f.provenance();const release=f.release();f.attest(release);
 const snapshot=await f.read(A,date);assert.equal(snapshot.ok,true);
 const candidate=snapshot.unsentPushCandidates.find(c=>c.prayer==='fajr'&&c.kind==='adhan');
 assert.ok(candidate);
 return {...f,date,guard,releaseSeed:release,snapshot,candidate,checks:()=>checks,createSyntheticCandidateRevalidation,evaluateSyntheticCandidateWindow};
}
test('RP-196 exact candidate revalidates against one current strict snapshot, stable event key but no queue/send authorization',async t=>{
 const {guard,candidate,checks}=await revalidationFixture(t);
 const one=await guard.revalidateCandidate('queue',candidate);
 assert.equal(one.ok,true);assert.equal(one.queueAuthorized,false);assert.equal(one.dispatchAuthorized,false);assert.equal(one.publicationAuthorized,false);
 const two=await guard.revalidateCandidate('queue',candidate);
 assert.equal(two.eventKey,one.eventKey);assert.match(one.eventKey,/^[a-f0-9]{64}$/);assert.equal(checks(),2);
 assert.equal(one.releaseId,candidate.releaseId);assert.equal(one.revisionDigest,candidate.revisionDigest);
 assert.equal(Object.hasOwn(one,'utcInstant'),false);
});
test('RP-196 changed event/time/digest, client override and missing Iqamah cannot become notification candidates',async t=>{
 const {guard,candidate,checks}=await revalidationFixture(t);
 for(const v of [{...candidate,localTime:'06:02'},{...candidate,revisionDigest:'0'.repeat(64)},{...candidate,utcInstant:candidate.date+'T05:02:00.000Z'},
   {...candidate,prayer:'dhuhr',kind:'iqamah'},{...candidate,releaseId:randomUUID()}]){
  const result=await guard.revalidateCandidate('queue',v);assert.equal(result.ok,false);assert.equal(result.dispatchAuthorized,false);
 }
 const before=checks();
 assert.equal((await guard.revalidateCandidate('queue',{...candidate,verified:true})).code,'invalid-request');
 assert.equal((await guard.revalidateCandidate('dispatch',candidate)).code,'invalid-request');
 assert.equal(checks(),before);
});
test('RP-196 provenance withdrawal withholds both previously prepared candidates and held snapshot',async t=>{
 const {guard,candidate,snapshot,run,checks}=await revalidationFixture(t);
 assert.equal((await guard.revalidateCandidate('queue',candidate)).ok,true);
 run('INSERT INTO mosque_release_provenance_revocation_rp194 VALUES(?,?,?)','provenance','synthetic withdrawal','2000-01-04');
 assert.equal((await guard.revalidateCandidate('queue',candidate)).code,'no-eligible-fixture');
 const held=await guard.assessHeldSnapshot(marker(snapshot),'online');
 assert.equal(held.disposition,'discard-and-withhold');assert.equal(held.useCachedTimings,false);
 assert.equal(checks(),3);
 assert.equal((await guard.revalidateCandidate('pre-dispatch',candidate)).ok,false);
});
test('RP-196 replacement explicit release with identical timetable digest is not the same event authorization',async t=>{
 const {guard,candidate,snapshot,releaseSeed,run,release,attest,read,date}=await revalidationFixture(t);
 run('INSERT INTO mosque_delivery_release_revocation VALUES(?,?,?)',releaseSeed.releaseId,'synthetic replacement','2000-01-03');
 const next=release();attest(next);
 assert.equal((await guard.revalidateCandidate('queue',candidate)).code,'stale-or-mismatched-candidate');
 assert.equal((await guard.assessHeldSnapshot(marker(snapshot),'online')).code,'stale-snapshot');
 const fresh=await read(A,date),newCandidate=fresh.unsentPushCandidates.find(x=>x.prayer==='fajr'&&x.kind==='adhan');
 assert.equal(newCandidate.revisionDigest,candidate.revisionDigest);assert.notEqual(newCandidate.releaseId,candidate.releaseId);
 assert.equal((await guard.revalidateCandidate('queue',newCandidate)).ok,true);
});
test('RP-196 offline held snapshot never authorizes cached timings, online exact match requests fresh no-store read',async t=>{
 const {guard,snapshot,checks}=await revalidationFixture(t);
 const m=marker(snapshot);
 const offline=await guard.assessHeldSnapshot(m,'offline');
 assert.equal(offline.code,'online-verification-required');assert.equal(offline.useCachedTimings,false);assert.equal(checks(),0);
 const online=await guard.assessHeldSnapshot(m,'online');
 assert.equal(online.ok,true);assert.equal(online.disposition,'refresh-from-strict-source');assert.equal(online.useCachedTimings,false);assert.equal(checks(),1);
 assert.equal(Object.hasOwn(online,'canonical'),false);
 assert.equal((await guard.assessHeldSnapshot({...m,releaseExpiresAt:'2000-01-01T00:00:00Z'},'online')).code,'expired-fixture');
 assert.equal(checks(),1);
 assert.equal((await guard.assessHeldSnapshot({...m,prayers:snapshot.canonical.prayers},'online')).code,'invalid-request');
});
test('RP-196 fixed synthetic queue/pre-dispatch horizons and exact expiry/future boundaries',async t=>{
 const {evaluateSyntheticCandidateWindow,guard,candidate}=await revalidationFixture(t);
 const utcInstant='2096-12-18T05:00:00.000Z',releaseExpiresAt='2096-12-18T06:00:00.000Z';
 const event=Date.parse(utcInstant);
 const testWindow=(stage,now,expires=releaseExpiresAt)=>evaluateSyntheticCandidateWindow({stage,now,utcInstant,releaseExpiresAt:expires});
 assert.equal(testWindow('queue',event-48*3600000),'within-reference-window');
 assert.equal(testWindow('queue',event-48*3600000-1),'outside-reference-window');
 assert.equal(testWindow('pre-dispatch',event-120000),'within-reference-window');
 assert.equal(testWindow('pre-dispatch',event-120001),'outside-reference-window');
 assert.equal(testWindow('pre-dispatch',event),'event-no-longer-future');
 assert.equal(testWindow('queue',event-1,utcInstant),'expired-or-outside-authority');
 assert.equal((await guard.revalidateCandidate('pre-dispatch',candidate)).code,'outside-reference-window');
});
test('RP-196 DB outage, overlapping eligible releases and protected local authority deny candidates without fallback',async t=>{
 const {guard,candidate,release,attest,run,createSyntheticCandidateRevalidation}=await revalidationFixture(t);
 const next=release();attest(next);
 assert.equal((await guard.revalidateCandidate('queue',candidate)).code,'conflicting-fixtures');
 run('INSERT INTO mosque_delivery_protected_identity VALUES(?,?)',A,'synthetic local authority');
 assert.equal((await guard.revalidateCandidate('queue',candidate)).code,'no-eligible-fixture');
 assert.throws(()=>createSyntheticCandidateRevalidation({mode:'production',db:{prepare(){}}}));
 const broken=createSyntheticCandidateRevalidation({mode:'synthetic-local-reference',db:{prepare(){throw Error('private store failure')}}});
 assert.deepEqual(await broken.revalidateCandidate('queue',candidate),{ok:false,code:'unavailable',queueAuthorized:false,dispatchAuthorized:false,publicationAuthorized:false});
});

test('RP-196 exact previously valid candidate is withdrawn after independent attestation revocation, then review evidence revocation',async t=>{
 const {guard,candidate,releaseSeed,run,release,attest,read,date}=await revalidationFixture(t);
 assert.equal((await guard.revalidateCandidate('queue',candidate)).ok,true);
 run('INSERT INTO mosque_release_attestation_revocation_rp194 VALUES(?,?)',releaseSeed.releaseId,'2000-01-04');
 assert.equal((await guard.revalidateCandidate('queue',candidate)).code,'no-eligible-fixture');
 const next=release();attest(next);
 const fresh=await read(A,date),current=fresh.unsentPushCandidates.find(x=>x.prayer==='fajr'&&x.kind==='adhan');
 assert.equal((await guard.revalidateCandidate('queue',current)).ok,true);
 run('INSERT INTO mosque_review_evidence_revocation_rp193 VALUES(?,?)','case','2000-01-04');
 assert.equal((await guard.revalidateCandidate('queue',current)).code,'no-eligible-fixture');
 assert.equal((await guard.assessHeldSnapshot(marker(fresh),'online')).disposition,'discard-and-withhold');
});
