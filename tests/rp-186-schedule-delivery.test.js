'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const modPromise=import('../cloudflare/design/rp-186-schedule-delivery.mjs');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const day=(date='2026-12-18')=>({date,sunrise:'08:20',prayers:{
 fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},
 asr:{adhan:'14:00',iqamah:'14:15'},maghrib:{adhan:'15:45',iqamah:null},
 isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null});
const timetable=d=>({timezone:'Europe/Copenhagen',validFrom:d.date,validThrough:d.date,days:[d]});
async function fixture(t){
 const mod=await modPromise,db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const file of ['rp-182-mosque-identity.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql'])db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design',file),'utf8'));
 const run=(q,...a)=>db.prepare(q).run(...a);
 run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)','reviewer');
 for(const mosque of [A,B]){
  run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',mosque,'Synthetic Mosque','Synthetic address','Synthetic city','DK',55,12,'Europe/Copenhagen');
  run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',mosque,'reviewer','synthetic identity proof','2000-01-01');
  const claim='claim-'+mosque;
  run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',claim,mosque,'editor','schedule-editor','synthetic claim proof','2000-01-01');
  run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',claim,'reviewer','approved','synthetic approved proof','test','2000-01-01','2099-12-31');
 }
 const createRevision=(d=day(),mosqueId=A,outcome='approved',previous=null)=>{
  const t=timetable(d),seriesId=previous?previous.seriesId:randomUUID(),revisionId=randomUUID(),revNo=previous?previous.revNo+1:1;
  if(!previous)run('INSERT INTO mosque_timetable_series VALUES(?,?,?,?)',seriesId,mosqueId,'editor','2000-01-01');
  run('INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',revisionId,seriesId,revNo,previous?previous.revisionId:null,
    t.timezone,t.validFrom,t.validThrough,JSON.stringify(t.days),'2000-01-01');
  if(outcome!==null){
    run('INSERT INTO mosque_timetable_submission VALUES(?,?,?)',revisionId,'editor','2000-01-01');
    run('INSERT INTO mosque_timetable_review VALUES(?,?,?,?,?,?)',revisionId,'reviewer',outcome,'synthetic review proof','test','2000-01-01');
  }
  return {seriesId,revisionId,revNo,mosqueId,t};
 };
 // Synthetic fixture-only release authority, never an application publication API.
 const seedRelease=(rev,overrides={})=>{
  const releaseId=randomUUID();
  run('INSERT INTO mosque_delivery_release_fixture VALUES(?,?,?,?,?,?,?,?,?)',releaseId,rev.revisionId,'synthetic approval '+releaseId,
    'synthetic official source',overrides.digest??mod.scheduleRevisionDigest(rev.mosqueId,rev.revisionId,rev.t),
    overrides.from??rev.t.validFrom,overrides.through??rev.t.validThrough,
    overrides.releasedAt??'2000-01-02T00:00:00Z',overrides.expiresAt??'2099-12-31T00:00:00Z');
  return releaseId;
 };
 return {mod,db,run,createRevision,seedRelease};
}
test('RP-186 exact release generates identical revision/time values across display, export and unsent push candidates',async t=>{
 const {mod,db,createRevision,seedRelease}=await fixture(t);
 const d=day();d.jumuah={khutbah:'12:30',iqamah:null};
 const rev=createRevision(d),releaseId=seedRelease(rev);
 const answer=mod.readCanonicalDay(db,A,d.date);
 assert.equal(answer.ok,true);
 for(const result of [answer.canonical,answer.display,...answer.exportRows,...answer.pushCandidates]){
  assert.equal(result.mosqueId,A);assert.equal(result.date,d.date);assert.equal(result.releaseId,releaseId);
  assert.equal(result.revisionId,rev.revisionId);assert.equal(result.timezone,'Europe/Copenhagen');
 }
 assert.equal(answer.display.prayers.fajr.adhan.localTime,'06:00');
 assert.equal(answer.canonical.prayers.fajr.adhan.utcInstant,'2026-12-18T05:00:00.000Z');
 assert.equal(answer.canonical.prayers.fajr.iqamah.utcInstant,'2026-12-18T05:10:00.000Z');
 assert.equal(answer.display.prayers.dhuhr.iqamah,null);
 const fajr=answer.exportRows.find(r=>r.prayer==='fajr');
 assert.deepEqual(fajr.adhan,answer.display.prayers.fajr.adhan);
 assert.equal(answer.pushCandidates.find(r=>r.prayer==='fajr'&&r.kind==='adhan').utcInstant,fajr.adhan.utcInstant);
 assert.equal(answer.pushCandidates.some(r=>r.prayer==='dhuhr'&&r.kind==='iqamah'),false);
 assert.equal(answer.pushCandidates.some(r=>r.prayer==='sunrise'),false);
 assert.equal(answer.pushCandidates.find(r=>r.prayer==='jumuah'&&r.kind==='khutbah').utcInstant,answer.canonical.jumuah.khutbah.utcInstant);
 assert.equal(answer.pushCandidates.some(r=>r.prayer==='jumuah'&&r.kind==='iqamah'),false);
 assert.equal(answer.exportRows.find(r=>r.prayer==='jumuah').iqamah,null);
 assert.ok(Object.isFrozen(answer.display.prayers.fajr));
});
test('RP-186 reviewed draft without separate release is inactive, rejected revision cannot activate and exact mosque/date is required',async t=>{
 const {mod,db,createRevision,seedRelease}=await fixture(t);
 const approved=createRevision(),rejected=createRevision(day(),A,'rejected');
 seedRelease(rejected);
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-18').code,'no-authoritative-release');
 seedRelease(approved);
 assert.equal(mod.readCanonicalDay(db,B,'2026-12-18').code,'no-authoritative-release');
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-19').code,'no-authoritative-release');
 assert.equal(mod.readCanonicalDay(db,'al-iman-cphs','2026-12-18').code,'invalid-request');
 assert.equal(mod.readCanonicalDay(db,A,'2026-02-30').code,'invalid-request');
});
test('RP-186 newer draft never displaces explicit release; overlap requires a human resolution',async t=>{
 const {mod,db,createRevision,seedRelease}=await fixture(t);
 const first=createRevision();seedRelease(first);
 const next=day();next.prayers.fajr.adhan='06:05';
 const draft=createRevision(next,A,null,first);
 assert.equal(mod.readCanonicalDay(db,A,next.date).canonical.revisionId,first.revisionId);
 assert.notEqual(draft.revisionId,first.revisionId);
 seedRelease(createRevision(next));
 assert.equal(mod.readCanonicalDay(db,A,next.date).code,'conflicting-releases');
});
test('RP-186 invalid digest, out-of-bounds release, expiry and revocation fail closed',async t=>{
 const {mod,db,run,createRevision,seedRelease}=await fixture(t);
 const rev=createRevision();
 const bad=seedRelease(rev,{digest:'0'.repeat(64)});
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-18').code,'invalid-release');
 run('INSERT INTO mosque_delivery_release_revocation VALUES(?,?,?)',bad,'synthetic revoke','2000-01-03');
 seedRelease(rev,{from:'2026-12-17'});
 seedRelease(rev,{expiresAt:'2001-01-01'});
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-18').code,'no-authoritative-release');
 const valid=seedRelease(rev);
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-18').ok,true);
 run('INSERT INTO mosque_delivery_release_revocation VALUES(?,?,?)',valid,'synthetic revoke','2000-01-03');
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-18').code,'no-authoritative-release');
});
test('RP-186 protected local authority and revoked mosque/editor/reviewer cannot be displaced',async t=>{
 const {mod,db,run,createRevision,seedRelease}=await fixture(t);
 seedRelease(createRevision(day(),A));seedRelease(createRevision(day(),B));
 run('INSERT INTO mosque_delivery_protected_identity VALUES(?,?)',A,'synthetic protected timetable');
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-18').code,'protected-local-timetable');
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','claim-'+B,'reviewer','test','2000-01-03');
 assert.equal(mod.readCanonicalDay(db,B,'2026-12-18').code,'no-authoritative-release');
});
test('RP-186 daylight-saving conversion agrees for summer and rejects gap or fold rather than guessing',async t=>{
 const {mod,db,createRevision,seedRelease}=await fixture(t);
 const summer=day('2026-06-19');seedRelease(createRevision(summer));
 assert.equal(mod.readCanonicalDay(db,A,summer.date).canonical.prayers.fajr.adhan.utcInstant,'2026-06-19T04:00:00.000Z');
 // Synthetic prayers deliberately placed inside Copenhagen transition hour.
 for(const date of ['2026-03-29','2026-10-25']){
  const d=day(date);d.prayers.fajr={adhan:'02:30',iqamah:'02:45'};
  seedRelease(createRevision(d));
  assert.equal(mod.readCanonicalDay(db,A,date).code,'requires-time-review');
 }
});
test('RP-186 revoked reviewer or canonical identity blocks release, absent authority and database failure do not fall back to browser values',async t=>{
 const {mod,db,run,createRevision,seedRelease}=await fixture(t);
 seedRelease(createRevision(day(),A));seedRelease(createRevision(day(),B));
 run('UPDATE mosque_identity_review SET revoked_at=? WHERE mosque_id=?','2000-01-03',A);
 assert.equal(mod.readCanonicalDay(db,A,'2026-12-18').code,'no-authoritative-release');
 run('UPDATE mosque_platform_reviewer SET revoked_at=? WHERE subject_id=?','2000-01-03','reviewer');
 assert.equal(mod.readCanonicalDay(db,B,'2026-12-18').code,'no-authoritative-release');
 assert.equal(mod.readCanonicalDay({prepare(){throw Error('unavailable')}},A,'2026-12-18').code,'unavailable');
 assert.equal(typeof mod.publishTimetable,'undefined');
});
test('RP-186 does not project push candidates beyond explicit release expiry',async t=>{
 const {mod,db,createRevision,seedRelease}=await fixture(t);
 const d=day('2098-01-02');
 seedRelease(createRevision(d),{expiresAt:'2098-01-02T06:00:00Z'});
 const answer=mod.readCanonicalDay(db,A,d.date);
 assert.equal(answer.ok,true);
 assert.deepEqual(answer.pushCandidates.map(p=>[p.prayer,p.kind]),[['fajr','adhan'],['fajr','iqamah']]);
 assert.equal(answer.display.prayers.isha.adhan.localTime,'17:30');
});

const localHandler=import('../cloudflare/design/rp-189-local-schedule-handler.mjs');
const request=(mosqueId=A,date='2026-12-18',options={})=>
 new Request('http://localhost/reference/schedule?'+new URLSearchParams({mosqueId,date}),options);

test('RP-189 local synthetic request returns matching canonical, display, export and unsent projections',async t=>{
 const {db,createRevision,seedRelease}=await fixture(t);
 const rev=createRevision(),releaseId=seedRelease(rev);
 const {createLocalScheduleHandler}=await localHandler;
 const handle=createLocalScheduleHandler({mode:'synthetic-local-reference',db});
 const res=handle(request());
 assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
 const result=await res.json();
 assert.equal(result.mode,'synthetic-local-reference');
 assert.equal(result.canonical.releaseId,releaseId);
 assert.equal(result.display.prayers.dhuhr.iqamah,null);
 for(const projection of [result.display,...result.exportRows,...result.unsentPushCandidates]){
  assert.equal(projection.revisionId,rev.revisionId);assert.equal(projection.releaseId,releaseId);
 }
 assert.equal(result.unsentPushCandidates.some(p=>p.prayer==='dhuhr'&&p.kind==='iqamah'),false);
});

test('RP-189 request boundary denies writes, duplicate and unknown inputs, and nonlocal routes',async t=>{
 const {db,createRevision,seedRelease}=await fixture(t);
 const {createLocalScheduleHandler}=await localHandler;
 assert.throws(()=>createLocalScheduleHandler({db}),/Synthetic local reference/);
 assert.throws(()=>createLocalScheduleHandler({mode:'production',db}),/Synthetic local reference/);
 const rev=createRevision();seedRelease(rev);
 const handle=createLocalScheduleHandler({mode:'synthetic-local-reference',db});
 assert.equal(handle(request(A,'2026-12-18',{method:'POST'})).status,405);
 assert.equal(handle(new Request(request().url+'&date=2026-12-19')).status,400);
 assert.equal(handle(new Request(request().url+'&verified=true')).status,400);
 assert.equal(handle(new Request(request().url.replace('localhost','remote.invalid'))).status,404);
 assert.equal(handle(request(A,'2026-02-30')).status,400);
 assert.equal(handle(request(B)).status,422);
});

test('RP-189 re-resolves release on every request and never falls back to cached values',async t=>{
 const {db,run,createRevision,seedRelease}=await fixture(t);
 const {createLocalScheduleHandler}=await localHandler;
 const releaseId=seedRelease(createRevision());
 const handle=createLocalScheduleHandler({mode:'synthetic-local-reference',db});
 assert.equal(handle(request()).status,200);
 run('INSERT INTO mosque_delivery_release_revocation VALUES(?,?,?)',releaseId,'synthetic revoke','2000-01-03');
 const unavailable=handle(request());
 assert.equal(unavailable.status,422);
 assert.deepEqual(await unavailable.json(),{mode:'synthetic-local-reference',ok:false,code:'no-authoritative-release'});
 const broken=createLocalScheduleHandler({mode:'synthetic-local-reference',db:{prepare(){throw Error('private store failure')}}});
 const error=broken(request());
 assert.equal(error.status,503);
 assert.deepEqual(await error.json(),{mode:'synthetic-local-reference',ok:false,code:'unavailable'});
});
