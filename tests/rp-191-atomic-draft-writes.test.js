'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const SERIES='00000000-0000-4000-8000-000000000003',FIRST='00000000-0000-4000-8000-000000000004';
const issuer='https://auth.example.invalid/';
const timetable=()=>({timezone:'Europe/Copenhagen',validFrom:'2026-12-18',validThrough:'2026-12-18',days:[{
 date:'2026-12-18',sunrise:'08:20',prayers:{fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},
 asr:{adhan:'14:00',iqamah:'14:15'},maghrib:{adhan:'15:45',iqamah:null},isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null}]});
const body=()=>({mosqueId:A,seriesId:SERIES,predecessorId:FIRST,timetable:timetable()});
const submit=(revisionId=FIRST,mosqueId=A)=>({mosqueId,revisionId});
async function fixture(t){
 const {createSyntheticAtomicDraftWrites}=await import('../cloudflare/design/rp-191-atomic-draft-writes.mjs');
 const {syntheticSubjectKey}=await import('../cloudflare/design/rp-190-staging-draft-scope.mjs');
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const f of ['rp-182-mosque-identity.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql','rp-191-atomic-draft-write.sql'])
  db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design',f),'utf8'));
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const key=syntheticSubjectKey(issuer,'editor');
 for(const id of [A,B])run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Synthetic','Synthetic','Synthetic','DK',55,12,'Europe/Copenhagen');
 for(const id of ['reviewer','identity-reviewer'])run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)',id);
 for(const id of [A,B])run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',id,'identity-reviewer','synthetic','2000-01-01');
 const claim=(id,mosque=A,subject=key,expires='2099-01-01')=>{
  run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',id,mosque,subject,'schedule-editor','synthetic','2000-01-01');
  run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',id,'reviewer','approved','synthetic','synthetic','2000-01-02',expires);
 };
 claim('claim');claim('other',B);claim('other-editor',A,syntheticSubjectKey(issuer,'other'));
 run('INSERT INTO mosque_timetable_series VALUES(?,?,?,?)',SERIES,A,key,'2000-01-01');
 const tt=timetable();
 run('INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',FIRST,SERIES,1,null,tt.timezone,tt.validFrom,tt.validThrough,JSON.stringify(tt.days),'2000-01-01');
 let writes=0,beforeWrite=null;
 // Async D1-shaped wrapper, actual in-memory SQLite enforces every statement.
 const binding={prepare(sql){return {bind(...args){return {async run(){
  assert.match(sql,/^INSERT INTO /);writes++;
  if(beforeWrite){const f=beforeWrite;beforeWrite=null;f();}
  return {success:true,meta:{changes:Number(db.prepare(sql).run(...args).changes)}};
 }}}}}};
 const verifySession=async req=>req==='editor'?{issuer,subject:'editor'}:req==='other'?{issuer,subject:'other'}:null;
 const config={mode:'synthetic-local-reference',db:binding,issuer,verifySession};
 return {db,run,key,claim,config,createSyntheticAtomicDraftWrites,api:createSyntheticAtomicDraftWrites(config),
  writes:()=>writes,beforeWrite:f=>{beforeWrite=f;},count:table=>db.prepare('SELECT COUNT(*) AS total FROM '+table).get().total};
}
test('RP-191 append creates immutable next revision and only latest draft can be submitted once',async t=>{
 const {api,db,count}=await fixture(t);
 const next=await api.appendDraft('editor',body());
 assert.equal(next.ok,true);assert.equal(next.status,'draft');assert.equal(count('mosque_timetable_revision'),2);
 const row=db.prepare('SELECT * FROM mosque_timetable_revision WHERE revision_id=?').get(next.revisionId);
 assert.equal(row.predecessor_id,FIRST);assert.equal(row.revision_no,2);
 assert.equal(JSON.parse(row.schedule_json)[0].prayers.dhuhr.iqamah,null);
 assert.equal((await api.appendDraft('editor',body())).ok,false);
 assert.equal((await api.submitDraft('editor',submit())).ok,false);
 assert.deepEqual(await api.submitDraft('editor',submit(next.revisionId)),{ok:true,revisionId:next.revisionId,status:'pending-review'});
 assert.equal((await api.submitDraft('editor',submit(next.revisionId))).ok,false);
 assert.equal(count('mosque_timetable_submission'),1);assert.equal(count('mosque_timetable_review'),0);
 assert.equal(count('mosque_delivery_release_fixture'),0);
});
test('RP-191 concurrent competing appends to same predecessor and duplicate submits have one winner',async t=>{
 const {api,count}=await fixture(t);
 const results=await Promise.all([api.appendDraft('editor',body()),api.appendDraft('editor',body())]);
 assert.equal(results.filter(r=>r.ok).length,1);assert.equal(count('mosque_timetable_revision'),2);
 const winner=results.find(r=>r.ok);
 const submissions=await Promise.all([api.submitDraft('editor',submit(winner.revisionId)),api.submitDraft('editor',submit(winner.revisionId))]);
 assert.equal(submissions.filter(r=>r.ok).length,1);assert.equal(count('mosque_timetable_submission'),1);
});
test('RP-191 rejects wrong mosque, different owner, timezone, invalid fields and untrusted identity',async t=>{
 const {api,count,writes}=await fixture(t);
 assert.equal((await api.appendDraft('editor',{...body(),mosqueId:B})).ok,false);
 assert.equal((await api.appendDraft('other',body())).ok,false);
 assert.equal((await api.submitDraft('editor',submit(FIRST,B))).ok,false);
 assert.equal((await api.submitDraft('other',submit())).ok,false);
 const wrong=body();wrong.timetable.timezone='Europe/London';
 assert.equal((await api.appendDraft('editor',wrong)).ok,false);
 const before=writes();
 assert.equal((await api.appendDraft({verified:true,subject:'editor'},body())).code,'authentication-required');
 assert.equal((await api.submitDraft('editor',{...submit(),role:'mosque-admin'})).code,'invalid-request');
 const invalid=body();delete invalid.timetable.days[0].prayers.fajr.iqamah;
 assert.equal((await api.appendDraft('editor',invalid)).code,'invalid-timetable');
 assert.equal(writes(),before);assert.equal(count('mosque_timetable_revision'),1);assert.equal(count('mosque_timetable_submission'),0);
});
test('RP-191 revocation immediately before statement execution prevents append even after valid fixture authentication',async t=>{
 const {api,beforeWrite,run,count}=await fixture(t);
 beforeWrite(()=>run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','claim','reviewer','synthetic','2000-01-03'));
 assert.equal((await api.appendDraft('editor',body())).code,'not-eligible-or-conflict');
 assert.equal(count('mosque_timetable_revision'),1);
 assert.equal((await api.submitDraft('editor',submit())).ok,false);
});
test('RP-191 reviewer revocation just before submission blocks stale scope and direct SQL trigger enforces scope',async t=>{
 const {api,beforeWrite,run,count,key}=await fixture(t);
 beforeWrite(()=>run('UPDATE mosque_platform_reviewer SET revoked_at=? WHERE subject_id=?','2000-01-03','identity-reviewer'));
 assert.equal((await api.submitDraft('editor',submit())).code,'not-eligible-or-conflict');
 assert.throws(()=>run('INSERT INTO mosque_timetable_submission VALUES(?,?,?)',FIRST,key,'2000-01-03'));
 assert.equal(count('mosque_timetable_submission'),0);
});
test('RP-191 protected mosque and duplicate eligible grant refuse writes, including direct scope check',async t=>{
 const {api,run,claim,count,key}=await fixture(t);
 claim('duplicate');
 assert.equal((await api.appendDraft('editor',body())).ok,false);
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','duplicate','reviewer','synthetic','2000-01-03');
 run('INSERT INTO mosque_delivery_protected_identity VALUES(?,?)',A,'synthetic protected local authority');
 assert.equal((await api.submitDraft('editor',submit())).ok,false);
 assert.throws(()=>run('INSERT INTO mosque_timetable_submission VALUES(?,?,?)',FIRST,key,'2000-01-03'));
 assert.equal(count('mosque_timetable_submission'),0);assert.equal(count('mosque_timetable_revision'),1);
});
test('RP-191 invalid synthetic mode and unavailable D1-shaped write result cannot report success',async t=>{
 const {createSyntheticAtomicDraftWrites,config}=await fixture(t);
 assert.throws(()=>createSyntheticAtomicDraftWrites({...config,mode:'production'}));
 assert.throws(()=>createSyntheticAtomicDraftWrites({...config,issuer:'https://real.example/'}));
 for(const result of [null,{success:false},{success:true,meta:{changes:2}},{success:true,meta:{changes:'1'}}]){
  const api=createSyntheticAtomicDraftWrites({...config,db:{prepare:()=>({bind:()=>({run:async()=>result})})}});
  assert.equal((await api.submitDraft('editor',submit())).code,'unavailable');
 }
 const api=createSyntheticAtomicDraftWrites({...config,db:{prepare(){throw Error('private database error')}}});
 assert.deepEqual(await api.submitDraft('editor',submit()),{ok:false,code:'unavailable'});
});
