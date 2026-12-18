'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002';
const K='00000000-0000-4000-8000-000000000010',K2='00000000-0000-4000-8000-000000000011',K3='00000000-0000-4000-8000-000000000012';
const issuer='https://auth.example.invalid/';
const timetable=()=>({timezone:'Europe/Copenhagen',validFrom:'2026-12-18',validThrough:'2026-12-18',days:[{
 date:'2026-12-18',sunrise:'08:20',prayers:{fajr:{adhan:'06:00',iqamah:'06:10'},dhuhr:{adhan:'12:10',iqamah:null},
 asr:{adhan:'14:00',iqamah:'14:15'},maghrib:{adhan:'15:45',iqamah:null},isha:{adhan:'17:30',iqamah:'17:45'}},jumuah:null}]});
const body=(key=K,mosqueId=A)=>({requestId:key,mosqueId,timetable:timetable()});
const submit=(revisionId,key=K2,mosqueId=A)=>({requestId:key,mosqueId,revisionId});
async function fixture(t){
 const {createSyntheticReceiptDraftWrites}=await import('../cloudflare/design/rp-192-draft-request-receipts.mjs');
 const {syntheticSubjectKey}=await import('../cloudflare/design/rp-190-staging-draft-scope.mjs');
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 for(const f of ['rp-182-mosque-identity.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql','rp-191-atomic-draft-write.sql','rp-192-draft-request-receipts.sql'])
  db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design',f),'utf8'));
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const key=syntheticSubjectKey(issuer,'editor');
 for(const id of [A,B])run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Synthetic','Synthetic','Synthetic','DK',55,12,'Europe/Copenhagen');
 for(const id of ['reviewer','identity-reviewer'])run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)',id);
 for(const id of [A,B])run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',id,'identity-reviewer','synthetic','2000-01-01');
 const claim=(id,mosque=A,subject=key)=>{
  run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',id,mosque,subject,'schedule-editor','synthetic','2000-01-01');
  run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',id,'reviewer','approved','synthetic','synthetic','2000-01-02','2099-01-01');
 };
 claim('claim');claim('claim-b',B);claim('other',A,syntheticSubjectKey(issuer,'other'));
 let before=null,lose=false,failRead=false;
 const binding={prepare(sql){return {bind(...args){return {
  async run(){assert.match(sql,/^INSERT INTO mosque_draft_command_rp192/);
   if(before){const fn=before;before=null;fn();}
   const changes=db.prepare(sql).run(...args).changes;
   if(lose){lose=false;throw Error('simulated lost response after commit');}
   return {success:true,meta:{changes:Number(changes)}};
  },
  async all(){if(failRead)throw Error('simulated unavailable receipt read');return {success:true,results:db.prepare(sql).all(...args)};}
 }}}}};
 const verifySession=async req=>req==='editor'?{issuer,subject:'editor'}:req==='other'?{issuer,subject:'other'}:null;
 const config={mode:'synthetic-local-reference',db:binding,issuer,verifySession};
 return {db,run,key,claim,config,createSyntheticReceiptDraftWrites,api:createSyntheticReceiptDraftWrites(config),
  lose:()=>{lose=true;},failRead:v=>{failRead=v;},before:f=>{before=f;},
  count:table=>db.prepare('SELECT COUNT(*) AS total FROM '+table).get().total};
}
test('RP-192 initial creation atomically writes first draft and receipt; exact retry returns historical IDs',async t=>{
 const {api,db,count}=await fixture(t);
 const first=await api.createDraft('editor',body());
 assert.equal(first.ok,true);assert.equal(first.status,'draft-created');
 assert.deepEqual(await api.createDraft('editor',body()),first);
 const row=db.prepare('SELECT * FROM mosque_timetable_revision WHERE revision_id=?').get(first.revisionId);
 assert.equal(row.revision_no,1);assert.equal(row.predecessor_id,null);assert.equal(row.series_id,first.seriesId);
 assert.equal(JSON.parse(row.schedule_json)[0].prayers.dhuhr.iqamah,null);
 assert.equal(count('mosque_timetable_series'),1);assert.equal(count('mosque_timetable_revision'),1);
 assert.equal(count('mosque_draft_receipt_rp192'),1);assert.equal(count('mosque_draft_command_rp192'),0);
 assert.equal(count('mosque_delivery_release_fixture'),0);
});
test('RP-192 lost acknowledgment and unavailable receipt lookup recover on retry without duplicate series',async t=>{
 const {api,lose,failRead,count}=await fixture(t);
 lose();failRead(true);assert.equal((await api.createDraft('editor',body())).code,'unavailable');
 assert.equal(count('mosque_timetable_series'),1);assert.equal(count('mosque_draft_receipt_rp192'),1);
 failRead(false);const recovered=await api.createDraft('editor',body());assert.equal(recovered.ok,true);
 assert.equal(count('mosque_timetable_series'),1);assert.equal(count('mosque_draft_command_rp192'),0);
 lose();const second=await api.submitDraft('editor',submit(recovered.revisionId));
 assert.equal(second.ok,true);assert.deepEqual(await api.submitDraft('editor',submit(recovered.revisionId)),second);
 assert.equal(count('mosque_timetable_submission'),1);assert.equal(count('mosque_draft_receipt_rp192'),2);
});
test('RP-192 payload or operation changes cannot reuse request ID, and mosque mismatch cannot expose receipt',async t=>{
 const {api,count}=await fixture(t);
 const first=await api.createDraft('editor',body());assert.equal(first.ok,true);
 const changed=body();changed.timetable.days[0].prayers.fajr.adhan='06:01';
 assert.equal((await api.createDraft('editor',changed)).code,'request-conflict');
 assert.equal((await api.submitDraft('editor',submit(first.revisionId,K))).code,'request-conflict');
 assert.equal((await api.createDraft('editor',body(K,B))).ok,false);
 assert.equal((await api.submitDraft('other',submit(first.revisionId))).ok,false);
 assert.equal(count('mosque_timetable_series'),1);assert.equal(count('mosque_timetable_submission'),0);
});
test('RP-192 competing same-key creates return same receipt; different keys cannot duplicate submission',async t=>{
 const {api,count}=await fixture(t);
 const x=await Promise.all([api.createDraft('editor',body()),api.createDraft('editor',body())]);
 assert.equal(x[0].ok,true);assert.deepEqual(x[0],x[1]);assert.equal(count('mosque_timetable_series'),1);
 const y=await Promise.all([api.submitDraft('editor',submit(x[0].revisionId,K2)),api.submitDraft('editor',submit(x[0].revisionId,K3))]);
 assert.equal(y.filter(v=>v.ok).length,1);assert.equal(count('mosque_timetable_submission'),1);assert.equal(count('mosque_draft_receipt_rp192'),2);
});
test('RP-192 revocation immediately before write blocks mutation and historical receipt visibility',async t=>{
 const {api,before,run,count}=await fixture(t);
 const first=await api.createDraft('editor',body());assert.equal(first.ok,true);
 before(()=>run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','claim','reviewer','synthetic','2000-01-03'));
 assert.equal((await api.submitDraft('editor',submit(first.revisionId))).ok,false);
 assert.equal((await api.createDraft('editor',body())).ok,false);
 assert.equal((await api.createDraft('editor',body(K3))).ok,false);
 assert.equal(count('mosque_timetable_submission'),0);assert.equal(count('mosque_timetable_series'),1);
});
test('RP-192 forced receipt failure rolls back series and revision, leaving retry available',async t=>{
 const {api,db,count}=await fixture(t);
 db.exec("CREATE TRIGGER test_fail_receipt BEFORE INSERT ON mosque_draft_receipt_rp192 BEGIN SELECT RAISE(ABORT,'synthetic failure'); END;");
 assert.equal((await api.createDraft('editor',body())).ok,false);
 for(const table of ['mosque_timetable_series','mosque_timetable_revision','mosque_draft_receipt_rp192','mosque_draft_command_rp192'])assert.equal(count(table),0);
 db.exec('DROP TRIGGER test_fail_receipt');
 assert.equal((await api.createDraft('editor',body())).ok,true);assert.equal(count('mosque_timetable_series'),1);
});
test('RP-192 stale revision, protected mosque, invalid request and unauthenticated caller do not submit or create',async t=>{
 const {api,db,run,count}=await fixture(t);
 assert.equal((await api.createDraft({verified:true,subject:'editor'},body())).code,'authentication-required');
 assert.equal((await api.createDraft('editor',{...body(),verified:true})).code,'invalid-request');
 const wrong=body();wrong.timetable.timezone='Europe/London';assert.equal((await api.createDraft('editor',wrong)).ok,false);
 const first=await api.createDraft('editor',body());assert.equal(first.ok,true);
 const row=db.prepare('SELECT * FROM mosque_timetable_revision WHERE revision_id=?').get(first.revisionId);
 run('INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',K3,row.series_id,2,row.revision_id,row.timezone,row.valid_from,row.valid_through,row.schedule_json,'2000-01-01');
 assert.equal((await api.submitDraft('editor',submit(first.revisionId))).ok,false);
 run('INSERT INTO mosque_delivery_protected_identity VALUES(?,?)',A,'protected synthetic timetable');
 assert.equal((await api.createDraft('editor',body(K3))).ok,false);
 assert.equal((await api.createDraft('editor',body())).ok,false);
 assert.equal(count('mosque_timetable_submission'),0);assert.equal(count('mosque_timetable_series'),1);
});
test('RP-192 receipt immutable and synthetic issuer enforcement',async t=>{
 const {api,config,createSyntheticReceiptDraftWrites,run}=await fixture(t);
 assert.throws(()=>createSyntheticReceiptDraftWrites({...config,mode:'production'}));
 assert.throws(()=>createSyntheticReceiptDraftWrites({...config,issuer:'https://real.example/'}));
 assert.equal((await api.createDraft('editor',body())).ok,true);
 assert.throws(()=>run("UPDATE mosque_draft_receipt_rp192 SET request_digest=?", '0'.repeat(64)),/receipt immutable/);
 assert.throws(()=>run('DELETE FROM mosque_draft_receipt_rp192'),/receipt immutable/);
});
