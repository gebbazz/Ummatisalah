'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const modPromise=import('../cloudflare/design/rp-185-timetable-revisions.mjs');
const day=(date='2026-12-18')=>({date,sunrise:'08:20',prayers:{
 fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},asr:{adhan:'14:00',iqamah:'14:15'},
 maghrib:{adhan:'15:45',iqamah:null},isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null});
const timetable=(days=[day()])=>({timezone:'Europe/Copenhagen',validFrom:days[0].date,validThrough:days.at(-1).date,days});
async function fixture(t){
 const mod=await modPromise,db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const filename of ['rp-182-mosque-identity.sql','rp-185-timetable-revisions.sql'])db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design',filename),'utf8'));
 const run=(q,...a)=>db.prepare(q).run(...a),rows=(q,...a)=>db.prepare(q).all(...a);
 for(const id of [A,B])run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Synthetic Mosque','Synthetic address','Example City','DK',55,12,'Europe/Copenhagen');
 for(const subject of ['reviewer','alice'])run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)',subject);
 for(const id of [A,B])run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',id,'reviewer','synthetic-id-case','2026-01-01');
 const grant=(subject,mosque,claim)=>{run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',claim,mosque,subject,'schedule-editor','synthetic-case','2026-01-01');
   run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',claim,'reviewer','approved','synthetic-review','synthetic reason','2000-01-01','2099-01-01');};
 grant('alice',A,'claim-a');grant('bob',A,'claim-b');grant('charlie',B,'claim-c');
 const deps={db,authenticate:async request=>typeof request==='string'&&['alice','bob','charlie','reviewer'].includes(request)?{subjectId:request}:null,
    resolveReviewEvidence:async(reviewerSubject,revisionId,outcome)=>({reviewerSubject,revisionId,outcome,caseRef:'synthetic-private-case-'+revisionId})};
 const body=(overrides={})=>({mosqueId:A,seriesId:null,predecessorId:null,timetable:timetable(),...overrides});
 return {mod,db,run,rows,deps,body};
}
test('RP-185 normalizes full consecutive calendar coverage and preserves explicitly missing Iqamah',async()=>{
 const {normalizeTimetable}=await modPromise;
 const fri=day();fri.jumuah={khutbah:'12:30',iqamah:null};
 const valid=normalizeTimetable(timetable([fri,day('2026-12-19')]));
 assert.equal(valid.days[0].prayers.dhuhr.iqamah,null);
 assert.equal(valid.days[0].jumuah.iqamah,null);
 assert.equal(valid.days[1].jumuah,null);
 const leap=normalizeTimetable(timetable([day('2028-02-28'),day('2028-02-29'),day('2028-03-01')]));
 assert.equal(leap.days.length,3);
 assert.equal(normalizeTimetable(timetable([day('2026-12-18'),day('2026-12-20')])),null);
 assert.equal(normalizeTimetable(timetable([day('2026-02-30')])),null);
 const duplicate=timetable([day(),day()]);assert.equal(normalizeTimetable(duplicate),null);
});
test('RP-185 rejects malformed time, absent/estimated Iqamah, sunrise Iqamah, ambiguous chronology and unsupported fields',async()=>{
 const {normalizeTimetable}=await modPromise;
 for(const mutate of [
  d=>d.prayers.fajr.adhan='25:00',d=>delete d.prayers.isha.iqamah,d=>d.prayers.asr.iqamah='13:59',
  d=>d.prayers.fajr.adhan='09:00',d=>d.sunrise={adhan:'08:20',iqamah:'08:30'},
  d=>d.prayers.dhuhr.estimatedIqamah='12:20',d=>d.iftar='15:45',
  d=>d.jumuah={khutbah:'12:30',iqamah:'12:20'}
 ]){
  const d=day();mutate(d);assert.equal(normalizeTimetable(timetable([d])),null);
 }
 const saturday=day('2026-12-19');saturday.jumuah={khutbah:'12:30',iqamah:null};
 assert.equal(normalizeTimetable(timetable([saturday])),null);
 assert.equal(normalizeTimetable({...timetable(),timezone:'Not/A_Zone'}),null);
});
test('RP-185 draft requires verified server principal, active exact mosque scope and canonical timezone',async t=>{
 const {mod,rows,deps,body}=await fixture(t);
 assert.equal((await mod.saveTimetableDraft({subjectId:'alice',verified:true},body(),deps)).code,'authentication-required');
 assert.equal((await mod.saveTimetableDraft('charlie',body(),deps)).code,'scope-required');
 assert.equal((await mod.saveTimetableDraft('alice',body({timetable:{...timetable(),timezone:'Europe/London'}}),deps)).code,'timezone-mismatch');
 assert.equal((await mod.saveTimetableDraft('alice',{...body(),verified:true},deps)).code,'invalid-request');
 assert.equal(rows('SELECT * FROM mosque_timetable_revision').length,0);
 const r=await mod.saveTimetableDraft('alice',body(),deps);
 assert.equal(r.ok,true);assert.equal(r.status,'draft');
 assert.equal(JSON.parse(rows('SELECT schedule_json FROM mosque_timetable_revision')[0].schedule_json)[0].prayers.dhuhr.iqamah,null);
 assert.equal(rows('SELECT * FROM mosque_timetable_submission').length,0);
});
test('RP-185 immutable revisions enforce ownership, predecessor, and latest-only submission/review',async t=>{
 const {mod,run,rows,deps,body}=await fixture(t);
 const first=await mod.saveTimetableDraft('alice',body(),deps);
 const nextBody=body({seriesId:first.seriesId,predecessorId:first.revisionId});
 assert.equal((await mod.saveTimetableDraft('bob',nextBody,deps)).code,'not-found');
 assert.equal((await mod.submitTimetableDraft('bob',first.revisionId,deps)).code,'not-found');
 assert.equal((await mod.submitTimetableDraft('alice',first.revisionId,deps)).status,'pending-review');
 const second=await mod.saveTimetableDraft('alice',nextBody,deps);
 assert.equal(second.revisionNo,2);
 assert.equal((await mod.saveTimetableDraft('alice',nextBody,deps)).code,'revision-conflict');
 assert.equal((await mod.submitTimetableDraft('alice',first.revisionId,deps)).code,'revision-not-draft');
 assert.equal((await mod.reviewTimetableDraft('reviewer',{revisionId:first.revisionId,outcome:'approved',reason:'test'},deps)).code,'revision-not-pending');
 assert.equal(rows('SELECT status FROM mosque_timetable_revision_status WHERE revision_id=?',first.revisionId)[0].status,'superseded');
 assert.throws(()=>run('UPDATE mosque_timetable_revision SET schedule_json=? WHERE revision_id=?','[]',first.revisionId));
});
test('RP-185 independent review needs trusted exact evidence; approval remains explicitly unpublished',async t=>{
 const {mod,rows,deps,body}=await fixture(t);
 const r=await mod.saveTimetableDraft('alice',body(),deps),approve={revisionId:r.revisionId,outcome:'approved',reason:'Synthetic check'};
 assert.equal((await mod.reviewTimetableDraft('reviewer',approve,deps)).code,'revision-not-pending');
 await mod.submitTimetableDraft('alice',r.revisionId,deps);
 assert.equal((await mod.reviewTimetableDraft('alice',approve,deps)).code,'reviewer-required');
 assert.equal((await mod.reviewTimetableDraft('bob',approve,deps)).code,'reviewer-required');
 assert.equal((await mod.reviewTimetableDraft('reviewer',{...approve,evidenceRef:'caller-proof'},deps)).code,'invalid-request');
 const mismatched={...deps,resolveReviewEvidence:async()=>({reviewerSubject:'reviewer',revisionId:r.revisionId,outcome:'rejected',caseRef:'wrong'})};
 assert.equal((await mod.reviewTimetableDraft('reviewer',approve,mismatched)).code,'review-evidence-required');
 const approved=await mod.reviewTimetableDraft('reviewer',approve,deps);
 assert.equal(approved.status,'review-approved-unpublished');
 assert.equal(rows('SELECT status FROM mosque_timetable_revision_status')[0].status,'review-approved-unpublished');
 assert.equal((await mod.reviewTimetableDraft('reviewer',approve,deps)).code,'revision-not-pending');
 assert.equal(typeof mod.publishTimetable,'undefined');
});
test('RP-185 reviewer rejection and revocation prevent active decisions; errors are atomic',async t=>{
 const {mod,run,rows,deps,body}=await fixture(t);
 const first=await mod.saveTimetableDraft('alice',body(),deps);
 await mod.submitTimetableDraft('alice',first.revisionId,deps);
 assert.equal((await mod.reviewTimetableDraft('reviewer',{revisionId:first.revisionId,outcome:'rejected',reason:'Synthetic reason'},deps)).status,'review-rejected');
 const second=await mod.saveTimetableDraft('alice',body({seriesId:first.seriesId,predecessorId:first.revisionId}),deps);
 await mod.submitTimetableDraft('alice',second.revisionId,deps);
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','claim-a','reviewer','synthetic reason','2026-01-01');
 assert.equal((await mod.reviewTimetableDraft('reviewer',{revisionId:second.revisionId,outcome:'approved',reason:'Synthetic reason'},deps)).code,'scope-required');
 assert.equal((await mod.saveTimetableDraft('alice',body(),deps)).code,'scope-required');
 run("CREATE TRIGGER synthetic_write_failure BEFORE INSERT ON mosque_timetable_revision BEGIN SELECT RAISE(ABORT,'test'); END;");
 const before=rows('SELECT * FROM mosque_timetable_series').length;
 assert.equal((await mod.saveTimetableDraft('bob',body(),deps)).code,'unavailable');
 assert.equal(rows('SELECT * FROM mosque_timetable_series').length,before);
});
test('RP-185 reviewer and scope are rechecked after asynchronous evidence lookup',async t=>{
 const {mod,run,rows,deps,body}=await fixture(t);
 const r=await mod.saveTimetableDraft('alice',body(),deps);
 await mod.submitTimetableDraft('alice',r.revisionId,deps);
 const changesDuringReview={...deps,resolveReviewEvidence:async(subject,revisionId,outcome)=>{
   run('UPDATE mosque_platform_reviewer SET revoked_at=? WHERE subject_id=?','2026-01-01','reviewer');
   return {reviewerSubject:subject,revisionId,outcome,caseRef:'synthetic'};
 }};
 assert.equal((await mod.reviewTimetableDraft('reviewer',{revisionId:r.revisionId,outcome:'approved',reason:'test'},changesDuringReview)).code,'reviewer-required');
 assert.equal(rows('SELECT * FROM mosque_timetable_review').length,0);
});
