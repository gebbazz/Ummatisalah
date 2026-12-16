'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const SERIES='00000000-0000-4000-8000-000000000003',REV='00000000-0000-4000-8000-000000000004';
const K='00000000-0000-4000-8000-000000000010',K2='00000000-0000-4000-8000-000000000011';
const issuer='https://auth.example.invalid/';
const timetable=()=>({timezone:'Europe/Copenhagen',validFrom:'2026-12-18',validThrough:'2026-12-18',days:[{
 date:'2026-12-18',sunrise:'08:20',prayers:{fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},
 asr:{adhan:'14:00',iqamah:'14:15'},maghrib:{adhan:'15:45',iqamah:null},isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null}]});
const body=(requestId=K,outcome='approved')=>({requestId,mosqueId:A,revisionId:REV,outcome,reason:'Synthetic independent timetable comparison'});
async function fixture(t){
 const {createSyntheticIndependentReview}=await import('../cloudflare/design/rp-193-independent-review.mjs');
 const {syntheticSubjectKey}=await import('../cloudflare/design/rp-190-staging-draft-scope.mjs');
 const {scheduleRevisionDigest}=await import('../cloudflare/design/rp-186-schedule-delivery.mjs');
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const f of ['rp-182-mosque-identity.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql','rp-191-atomic-draft-write.sql','rp-192-draft-request-receipts.sql','rp-193-independent-review.sql'])
  db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design',f),'utf8'));
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const owner=syntheticSubjectKey(issuer,'owner'), reviewer=syntheticSubjectKey(issuer,'reviewer'), other=syntheticSubjectKey(issuer,'other');
 for(const id of [A,B])run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Synthetic','Synthetic','Synthetic','DK',55,12,'Europe/Copenhagen');
 for(const id of ['decision-reviewer','identity-reviewer',owner,reviewer,other])run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)',id);
 for(const id of [A,B])run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',id,'identity-reviewer','synthetic','2000-01-01');
 const claim=(id,subject=owner,mosque=A)=>{
  run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',id,mosque,subject,'schedule-editor','synthetic','2000-01-01');
  run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',id,'decision-reviewer','approved','synthetic','synthetic','2000-01-02','2099-01-01');
 };
 claim('owner');
 const tt=timetable();
 run('INSERT INTO mosque_timetable_series VALUES(?,?,?,?)',SERIES,A,owner,'2000-01-01');
 run('INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',REV,SERIES,1,null,tt.timezone,tt.validFrom,tt.validThrough,JSON.stringify(tt.days),'2000-01-01');
 run('INSERT INTO mosque_timetable_submission VALUES(?,?,?)',REV,owner,'2000-01-01');
 const digest=scheduleRevisionDigest(A,REV,tt);
 const evidence=(ref='case',subject=reviewer,outcome='approved',hash=digest,expires='2099-01-01')=>
  run('INSERT INTO mosque_review_evidence_rp193 VALUES(?,?,?,?,?,?,?,?)',ref,A,REV,subject,outcome,hash,'2000-01-02',expires);
 let before=null,lose=false,failReceipt=false;
 const binding={prepare(sql){return {bind(...args){return {
  async run(){assert.match(sql,/^INSERT INTO mosque_review_command_rp193/);
   if(before){const f=before;before=null;f();}
   const changes=db.prepare(sql).run(...args).changes;
   if(lose){lose=false;throw Error('lost after commit');}
   return {success:true,meta:{changes:Number(changes)}};
  },
  async all(){if(failReceipt&&sql.includes('FROM mosque_review_receipt_rp193'))throw Error('receipt read unavailable');return {success:true,results:db.prepare(sql).all(...args)};}
 }}}}};
 const verifySession=async req=>['owner','reviewer','other'].includes(req)?{issuer,subject:req}:null;
 const config={mode:'synthetic-local-reference',db:binding,issuer,verifySession};
 return {db,run,owner,reviewer,other,digest,evidence,claim,config,createSyntheticIndependentReview,api:createSyntheticIndependentReview(config),
  before:f=>{before=f;},lose:()=>{lose=true;},failReceipt:v=>{failReceipt=v;},
  count:table=>db.prepare('SELECT COUNT(*) AS total FROM '+table).get().total};
}
test('RP-193 independent assigned reviewer approves exact evidence-bound revision; retry is historical and unpublished',async t=>{
 const {api,evidence,count,db}=await fixture(t);evidence();
 const x=await api('reviewer',body());assert.equal(x.ok,true);assert.equal(x.status,'review-approved-unpublished');
 assert.deepEqual(await api('reviewer',body()),x);
 const row=db.prepare('SELECT * FROM mosque_timetable_review WHERE revision_id=?').get(REV);
 assert.equal(row.evidence_ref,'case');assert.equal(row.outcome,'approved');
 assert.equal(count('mosque_timetable_review'),1);assert.equal(count('mosque_review_receipt_rp193'),1);
 assert.equal(count('mosque_review_command_rp193'),0);assert.equal(count('mosque_delivery_release_fixture'),0);
});
test('RP-193 owner or active same-mosque administrator cannot review even with provisioned reviewer and evidence',async t=>{
 const {api,evidence,owner,other,claim,count}=await fixture(t);
 evidence('owner-case',owner);evidence('other-case',other);claim('admin',other);
 assert.equal((await api('owner',body())).ok,false);
 assert.equal((await api('other',body())).ok,false);
 assert.equal((await api({subject:'reviewer',verified:true},body())).code,'authentication-required');
 assert.equal(count('mosque_timetable_review'),0);
});
test('RP-193 wrong mosque, absent, mismatching, expired or duplicate evidence fail closed',async t=>{
 const {api,evidence,reviewer,digest,count}=await fixture(t);
 assert.equal((await api('reviewer',body())).ok,false);
 evidence('bad',reviewer,'approved','0'.repeat(64));
 assert.equal((await api('reviewer',body())).code,'evidence-mismatch');
 evidence('expired',reviewer,'rejected',digest,'2001-01-01');
 assert.equal((await api('reviewer',body(K,'rejected'))).ok,false);
 evidence('duplicate');
 assert.equal((await api('reviewer',body())).ok,false);
 assert.equal((await api('reviewer',{...body(),mosqueId:B})).ok,false);
 assert.equal(count('mosque_timetable_review'),0);
});
test('RP-193 evidence revoked just before write, reviewer revoked, and owner scope revoked deny decisions',async t=>{
 const {api,evidence,before,run,reviewer,count}=await fixture(t);evidence();
 before(()=>run('INSERT INTO mosque_review_evidence_revocation_rp193 VALUES(?,?)','case','2000-01-03'));
 assert.equal((await api('reviewer',body())).ok,false);assert.equal(count('mosque_timetable_review'),0);
 evidence('replacement');
 run('UPDATE mosque_platform_reviewer SET revoked_at=? WHERE subject_id=?','2000-01-03',reviewer);
 assert.equal((await api('reviewer',body())).ok,false);
 run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','owner','decision-reviewer','synthetic','2000-01-03');
 assert.equal((await api('reviewer',body())).ok,false);assert.equal(count('mosque_review_receipt_rp193'),0);
});
test('RP-193 lost review receipt read recovers exact outcome, changed request conflicts, and later revoke hides receipt',async t=>{
 const {api,evidence,lose,failReceipt,count,run}=await fixture(t);evidence();
 lose();failReceipt(true);assert.equal((await api('reviewer',body())).code,'unavailable');
 assert.equal(count('mosque_timetable_review'),1);assert.equal(count('mosque_review_receipt_rp193'),1);
 failReceipt(false);const x=await api('reviewer',body());assert.equal(x.ok,true);
 assert.equal((await api('reviewer',{...body(),reason:'Changed'})).code,'request-conflict');
 assert.equal((await api('reviewer',body(K2))).ok,false);
 run('INSERT INTO mosque_review_evidence_revocation_rp193 VALUES(?,?)','case','2000-01-03');
 assert.equal((await api('reviewer',body())).ok,false);
});
test('RP-193 rejected review is recorded without publication and competing decisions cannot both win',async t=>{
 const {api,evidence,reviewer,digest,count}=await fixture(t);
 evidence('reject',reviewer,'rejected',digest);evidence('approve');
 const results=await Promise.all([api('reviewer',body(K,'rejected')),api('reviewer',body(K2,'approved'))]);
 assert.equal(results.filter(x=>x.ok).length,1);assert.equal(count('mosque_timetable_review'),1);
 assert.equal(count('mosque_delivery_release_fixture'),0);
});
test('RP-193 direct old review write denied; receipt failure rolls back decision and retry succeeds',async t=>{
 const {api,evidence,reviewer,db,run,count}=await fixture(t);evidence();
 assert.throws(()=>run('INSERT INTO mosque_timetable_review VALUES(?,?,?,?,?,?)',REV,reviewer,'approved','case','synthetic','2000-01-03'),/eligible review command required/);
 db.exec("CREATE TRIGGER fail_receipt BEFORE INSERT ON mosque_review_receipt_rp193 BEGIN SELECT RAISE(ABORT,'synthetic failure'); END;");
 assert.equal((await api('reviewer',body())).ok,false);
 assert.equal(count('mosque_timetable_review'),0);assert.equal(count('mosque_review_command_rp193'),0);
 db.exec('DROP TRIGGER fail_receipt');
 assert.equal((await api('reviewer',body())).ok,true);
});
test('RP-193 stale revision cannot be approved and receipt/evidence immutable',async t=>{
 const {api,evidence,db,run,count}=await fixture(t);evidence();
 const row=db.prepare('SELECT * FROM mosque_timetable_revision WHERE revision_id=?').get(REV);
 run('INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',K2,SERIES,2,REV,row.timezone,row.valid_from,row.valid_through,row.schedule_json,'2000-01-03');
 assert.equal((await api('reviewer',body())).ok,false);
 assert.throws(()=>run("UPDATE mosque_review_evidence_rp193 SET outcome='rejected'"),/evidence immutable/);
 assert.equal(count('mosque_timetable_review'),0);
});
