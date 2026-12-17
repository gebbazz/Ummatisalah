'use strict';
// Local Wrangler compatibility probe only. Temporary synthetic config and data;
// no production configuration, account credentials, --remote, deploy or listener.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const run=promisify(execFile);
const ROOT=path.resolve(__dirname,'..');
const CLI=path.join(ROOT,'cloudflare/node_modules/.bin/wrangler');
const depthProbe=process.argv.includes('--sqlite-depth-probe');
const label=depthProbe?'depth-limited SQLite (not D1)':'local D1';
async function main(){
 if(!depthProbe)assert.ok(fs.existsSync(CLI),'install Cloudflare dev dependencies before local D1 compatibility probe');
 const fixtureDate=new Date(Date.now()+86400000).toISOString().slice(0,10);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ummahsalah-rp190-'));
 const config=path.join(dir,'wrangler.toml');
 try{
  fs.writeFileSync(path.join(dir,'stub.mjs'),'export default {fetch(){return new Response("Not an application",{status:404})}};\n');
  fs.writeFileSync(config,[
   'name = "rp190-synthetic-local-only"','main = "stub.mjs"','compatibility_date = "2026-01-01"',
   '[[d1_databases]]','binding = "FIXTURE_DB"','database_name = "rp190-synthetic-local-only"',
   'database_id = "00000000-0000-4000-8000-000000000190"',''
  ].join('\n'));
  const execute=async(args)=>run(depthProbe?'python3':CLI,[...(depthProbe?[path.join(__dirname,'rp-199-sqlite-depth-probe.py')]:[]),'d1','execute','rp190-synthetic-local-only','--local',
    '--persist-to',path.join(dir,'data'),'--config',config,...args],
    {cwd:dir,env:{PATH:process.env.PATH,HOME:dir,CI:'true',WRANGLER_SEND_METRICS:'false'},timeout:120000,maxBuffer:4*1024*1024});
  for(const file of ['rp-182-mosque-identity.sql','rp-184-onboarding.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql','rp-191-atomic-draft-write.sql','rp-192-draft-request-receipts.sql','rp-193-independent-review.sql','rp-194-release-readiness.sql','rp-197-synthetic-reminder-jobs.sql','rp-198-synthetic-reminder-leases.sql','rp-199-synthetic-reminder-receipts.sql','rp-200-synthetic-consent-commands.sql']){
   await execute(['--file',path.join(ROOT,'cloudflare/design',file)]);
   console.log('PASS '+label+' schema: '+file);
  }
  const query=async command=>{
   const {stdout}=await execute(['--command',command,'--json']);
   let parsed;
   for(let i=stdout.indexOf('[');i>=0;i=stdout.indexOf('[',i+1)){
    try{parsed=JSON.parse(stdout.slice(i));break;}catch{}
   }
   assert.ok(Array.isArray(parsed),'local D1 JSON response');
   return parsed.flatMap(v=>v.results||[]);
  };
  const rows=await query("SELECT name FROM sqlite_master WHERE type='view' AND name IN ('mosque_active_admin_scope','mosque_delivery_release_candidate','mosque_draft_write_scope_rp191') ORDER BY name");
  assert.deepEqual(rows.map(r=>r.name),['mosque_active_admin_scope','mosque_delivery_release_candidate','mosque_draft_write_scope_rp191']);
  console.log('PASS '+label+' reference views installed in temporary synthetic store');
  // Seed only synthetic identities into the same temporary, local DB. Verify
  // the actual D1 SQL overlay detects a revoked identity reviewer and rejects
  // a direct submission that the older scope view alone would allow.
  const seed=path.join(dir,'seed.sql');
  fs.writeFileSync(seed,`
INSERT INTO mosque_platform_reviewer VALUES('decision-reviewer',NULL);
INSERT INTO mosque_platform_reviewer VALUES('identity-reviewer',NULL);
INSERT INTO mosque_identity VALUES('00000000-0000-4000-8000-000000000001','Synthetic','Synthetic','Synthetic','DK',55,12,'Europe/Copenhagen');
INSERT INTO mosque_identity_review VALUES('00000000-0000-4000-8000-000000000001','identity-reviewer','synthetic','2000-01-01',NULL);
INSERT INTO mosque_admin_claim VALUES('synthetic-claim','00000000-0000-4000-8000-000000000001','synthetic-editor','schedule-editor','synthetic','2000-01-01');
INSERT INTO mosque_admin_decision VALUES('synthetic-claim','decision-reviewer','approved','synthetic','synthetic','2000-01-02','2099-01-01');
INSERT INTO mosque_timetable_series VALUES('synthetic-series','00000000-0000-4000-8000-000000000001','synthetic-editor','2000-01-01');
INSERT INTO mosque_timetable_revision VALUES('synthetic-revision','synthetic-series',1,NULL,'Europe/Copenhagen','${fixtureDate}','${fixtureDate}','[]','2000-01-01');
`);
  await execute(['--file',seed]);
  await execute(['--command',"INSERT INTO mosque_reminder_installation_rp197 VALUES('synthetic-installation','synthetic-owner','00000000-0000-4000-8000-000000000001')"]);
  await execute(['--command',"INSERT INTO mosque_reminder_permission_rp197 VALUES('synthetic-installation',1,1,'2000-01-01','2098-01-01')"]);
  await execute(['--command',"INSERT INTO mosque_reminder_preference_rp197 VALUES('synthetic-installation',1,'fajr','adhan')"]);
  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_reminder_current_preference_rp197'),[{total:1}]);
  await execute(['--command',"INSERT INTO mosque_reminder_permission_rp197 VALUES('synthetic-installation',2,0,'2000-01-01','2098-01-01')"]);
  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_reminder_current_preference_rp197'),[{total:0}]);
  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_reminder_eligible_job_rp197'),[{total:0}]);
  console.log('PASS '+label+' synthetic permission epoch and job view; latest opt-out suppresses old preference');

  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_draft_write_scope_rp191'),[{total:1}]);
  const createCommand="INSERT INTO mosque_draft_command_rp192 VALUES('synthetic-editor','create-key','00000000-0000-4000-8000-000000000001','create','" + 'a'.repeat(64) + "','receipt-series','receipt-revision','Europe/Copenhagen','" + fixtureDate + "','" + fixtureDate + "','[]')";
  await execute(['--command',createCommand]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_timetable_revision WHERE revision_id='receipt-revision' AND revision_no=1"),[{total:1}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_draft_receipt_rp192 WHERE request_id='create-key'"),[{total:1}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_draft_command_rp192"),[{total:0}]);
  await assert.rejects(execute(['--command',createCommand]),
   error=>/eligible request and unused receipt key required/.test(String(error.stderr)+' '+String(error.stdout)));
  const failCommand=createCommand.replace('create-key','rollback-key').replace('receipt-series','rollback-series').replace('receipt-revision','synthetic-revision');
  await assert.rejects(execute(['--command',failCommand]),
   error=>/UNIQUE constraint failed/i.test(String(error.stderr)+' '+String(error.stdout)));
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_timetable_series WHERE series_id='rollback-series'"),[{total:0}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_draft_receipt_rp192 WHERE request_id='rollback-key'"),[{total:0}]);
  await execute(['--command',"INSERT INTO mosque_draft_command_rp192(subject_id,request_id,mosque_id,operation,request_digest,series_id,revision_id) VALUES('synthetic-editor','submit-key','00000000-0000-4000-8000-000000000001','submit','" + 'b'.repeat(64) + "','receipt-series','receipt-revision')"]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_timetable_submission WHERE revision_id='receipt-revision'"),[{total:1}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_draft_receipt_rp192"),[{total:2}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_draft_command_rp192"),[{total:0}]);
  console.log('PASS '+label+' atomic creation/submission receipt and constraint rollback');
  // Synthetic case assignment only; exercise independent reviewer command and
  // no direct review bypass in real local D1. Content-digest checking is
  // exercised by RP193's adapter tests, not this direct fixture seed.
  await execute(['--command',"INSERT INTO mosque_platform_reviewer VALUES('independent-reviewer',NULL)"]);
  await execute(['--command',"INSERT INTO mosque_review_evidence_rp193 VALUES('synthetic-case','00000000-0000-4000-8000-000000000001','receipt-revision','independent-reviewer','approved','" + 'c'.repeat(64) + "','2000-01-03','2099-01-01')"]);
  await assert.rejects(execute(['--command',"INSERT INTO mosque_timetable_review VALUES('receipt-revision','independent-reviewer','approved','synthetic-case','synthetic','2000-01-03')"]),
   error=>/eligible review command required/.test(String(error.stderr)+' '+String(error.stdout)));
  const reviewCommand="INSERT INTO mosque_review_command_rp193 VALUES('independent-reviewer','review-key','00000000-0000-4000-8000-000000000001','receipt-revision','synthetic-case','approved','" + 'c'.repeat(64) + "','" + 'd'.repeat(64) + "','synthetic')";
  await execute(['--command',reviewCommand]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_timetable_review WHERE revision_id='receipt-revision' AND outcome='approved'"),[{total:1}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_review_receipt_rp193 WHERE request_id='review-key'"),[{total:1}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_review_command_rp193"),[{total:0}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_delivery_release_fixture"),[{total:0}]);
  await assert.rejects(execute(['--command',reviewCommand]),
   error=>/eligible independent evidence and latest pending revision required/.test(String(error.stderr)+' '+String(error.stdout)));
  // Trusted synthetic provenance and independent attestation fixtures only.
  // The CLI probe checks actual view joins and quarantine on evidence revoke;
  // normalized digest/coverage and app semantics are tested in RP194 adapter.
  await execute(['--command',"INSERT INTO mosque_platform_reviewer VALUES('provenance-verifier',NULL)"]);
  await execute(['--command',"INSERT INTO mosque_platform_reviewer VALUES('release-authorizer',NULL)"]);
  await execute(['--command',"INSERT INTO mosque_release_provenance_rp194 VALUES('provenance','00000000-0000-4000-8000-000000000001','receipt-revision','synthetic-editor','provenance-verifier','synthetic-source','synthetic-consent','" + 'c'.repeat(64) + "','" + fixtureDate + "','" + fixtureDate + "',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'2098-01-01')"]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_release_readiness_rp194"),[{total:1}]);
  await execute(['--command',"INSERT INTO mosque_delivery_release_fixture VALUES('synthetic-release','receipt-revision','synthetic-attestation','synthetic-source','" + 'c'.repeat(64) + "','" + fixtureDate + "','" + fixtureDate + "',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'2097-01-01')"]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_release_fixture_gate_rp194"),[{total:0}]);
  await execute(['--command',"INSERT INTO mosque_release_attestation_fixture_rp194 SELECT 'synthetic-release','synthetic-attestation','00000000-0000-4000-8000-000000000001','receipt-revision','synthetic-case','provenance','" + 'c'.repeat(64) + "','release-authorizer',released_at,'2098-01-01' FROM mosque_delivery_release_fixture WHERE release_id='synthetic-release'"]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_release_fixture_gate_rp194"),[{total:1}]);
  // Read exactly the gated snapshot query shape used by RP195. This SQL-only
  // fixture intentionally uses placeholder timetable contents; the adapter's
  // normalized digest and projection tests use valid synthetic timetables.
  const snapshotQuery="SELECT * FROM mosque_release_fixture_gate_rp194 WHERE mosque_id='00000000-0000-4000-8000-000000000001' AND release_from<='" + fixtureDate + "' AND release_through>='" + fixtureDate + "' LIMIT 2";
  const snapshot=await query(snapshotQuery);
  assert.equal(snapshot.length,1);
  assert.equal(snapshot[0].release_id,'synthetic-release');
  assert.equal(snapshot[0].revision_id,'receipt-revision');
  assert.equal(snapshot[0].source_from,fixtureDate);
  assert.equal(snapshot[0].revision_digest,'c'.repeat(64));

  // SQL-only lifecycle with placeholder timetable digest/content: normalized
  // projection and runner verification are separately covered by adapter tests.
  const leaseSeed=path.join(dir,'lease-seed.sql');
  fs.writeFileSync(leaseSeed,`
INSERT INTO mosque_reminder_permission_rp197 VALUES('synthetic-installation',3,1,'2000-01-01','2098-01-01');
INSERT INTO mosque_reminder_preference_rp197 VALUES('synthetic-installation',3,'fajr','adhan');
INSERT INTO mosque_reminder_job_fixture_rp197(job_id,installation_id,permission_epoch,event_key,mosque_id,local_date,timezone,release_id,revision_id,revision_no,revision_digest,release_expires_at,prayer,kind,local_time,utc_instant,state,created_at)
SELECT 'synthetic-job',p.installation_id,p.epoch,'${'e'.repeat(64)}',p.mosque_id,'${fixtureDate}','Europe/Copenhagen','synthetic-release','receipt-revision',1,'${'c'.repeat(64)}','2097-01-01',p.prayer,p.kind,'06:00','${fixtureDate}T05:00:00Z','pending',strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM mosque_reminder_current_preference_rp197 p WHERE p.installation_id='synthetic-installation' AND p.owner_subject='synthetic-owner' AND p.prayer='fajr' AND p.kind='adhan';
INSERT INTO mosque_reminder_clock_rp198 SELECT 1,CAST(strftime('%s',utc_instant) AS INTEGER)-120 FROM mosque_reminder_job_fixture_rp197 WHERE job_id='synthetic-job';
INSERT INTO mosque_reminder_attempt_rp198 SELECT job_id,next_attempt,'lease-one','runner-one',now_s,MIN(now_s+30,event_s) FROM mosque_reminder_claimable_rp198;
`);
  await execute(['--file',leaseSeed]);
  assert.deepEqual(await query("SELECT attempt_no FROM mosque_reminder_active_attempt_rp198"),[{attempt_no:1}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_reminder_claimable_rp198"),[{total:0}]);
  await execute(['--command',"UPDATE mosque_reminder_clock_rp198 SET now_s=now_s+30"]);
  await execute(['--command',"INSERT INTO mosque_reminder_attempt_rp198 SELECT job_id,next_attempt,'lease-two','runner-two',now_s,MIN(now_s+30,event_s) FROM mosque_reminder_claimable_rp198"]);
  assert.deepEqual(await query("SELECT attempt_no FROM mosque_reminder_active_attempt_rp198"),[{attempt_no:2}]);
  await assert.rejects(execute(['--command',"INSERT INTO mosque_reminder_rehearsal_completion_rp198 SELECT 'synthetic-job',1,'lease-one','runner-one',now_s FROM mosque_reminder_clock_rp198"]),
    error=>/current active synthetic attempt required/.test(String(error.stderr)+' '+String(error.stdout)));
  await execute(['--command',"INSERT INTO mosque_reminder_rehearsal_completion_rp198 SELECT a.job_id,a.attempt_no,a.lease_id,a.runner_key,a.now_s FROM mosque_reminder_active_attempt_rp198 a JOIN mosque_reminder_due_rp198 d USING(job_id) WHERE d.installation_id='synthetic-installation' AND a.job_id='synthetic-job' AND a.lease_id='lease-two' AND a.runner_key='runner-two'"]);
  assert.deepEqual(await query("SELECT attempt_no FROM mosque_reminder_rehearsal_completion_rp198"),[{attempt_no:2}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_reminder_claimable_rp198"),[{total:0}]);
  console.log('PASS '+label+' synthetic job admission, lease recovery, stale lease fencing, terminal completion');
  assert.deepEqual(await query("SELECT state FROM mosque_reminder_job_fixture_rp197 WHERE job_id='synthetic-job'"),[{state:'rehearsal-claimed'}]);
  assert.deepEqual(await query("SELECT attempt_no FROM mosque_reminder_completion_receipt_rp199 WHERE job_id='synthetic-job' AND installation_id='synthetic-installation' AND lease_id='lease-two' AND runner_key='runner-two'"),[{attempt_no:2}]);
  assert.deepEqual(await query("SELECT lifecycle FROM mosque_reminder_lifecycle_rp199 WHERE job_id='synthetic-job'"),[{lifecycle:'rehearsal-completed'}]);
  await assert.rejects(execute(['--command',"UPDATE mosque_reminder_job_fixture_rp197 SET state='cancelled',cancelled_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE job_id='synthetic-job'"]),
    error=>/completed synthetic job is terminal/.test(String(error.stderr)+' '+String(error.stdout)));
  console.log('PASS '+label+' atomic reconciliation, historical receipt and terminal guard');
  // Explicit full-set consent command, atomic receipt and stale-epoch guard.
  const disableCommand="INSERT INTO mosque_reminder_consent_command_rp200 VALUES('synthetic-owner','disable-consent','synthetic-installation','" + 'f'.repeat(64) + "',3,0,'[]')";
  await execute(['--command',disableCommand]);
  assert.deepEqual(await query("SELECT epoch,consent_state FROM mosque_reminder_consent_current_rp200 WHERE installation_id='synthetic-installation'"),[{epoch:4,consent_state:'disabled'}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_reminder_current_preference_rp197"),[{total:0}]);
  assert.deepEqual(await query("SELECT epoch,enabled FROM mosque_reminder_consent_receipt_rp200 WHERE request_id='disable-consent'"),[{epoch:4,enabled:0}]);
  await assert.rejects(execute(['--command',disableCommand]),
   error=>/unused receipt key required/.test(String(error.stderr)+' '+String(error.stdout)));
  const enableCommand="INSERT INTO mosque_reminder_consent_command_rp200 VALUES('synthetic-owner','enable-consent','synthetic-installation','" + 'a'.repeat(64) + "',4,1,'[{" + '"prayer":"isha","kind":"iqamah"' + "}]')";
  await execute(['--command',enableCommand]);
  assert.deepEqual(await query("SELECT epoch,consent_state FROM mosque_reminder_consent_current_rp200 WHERE installation_id='synthetic-installation'"),[{epoch:5,consent_state:'enabled'}]);
  assert.deepEqual(await query("SELECT epoch,prayer,kind FROM mosque_reminder_current_preference_rp197"),[{epoch:5,prayer:'isha',kind:'iqamah'}]);
  await assert.rejects(execute(['--command',"INSERT INTO mosque_reminder_preference_rp197 VALUES('synthetic-installation',5,'fajr','adhan')"]),
   error=>/preference set sealed/.test(String(error.stderr)+' '+String(error.stdout)));
  await assert.rejects(execute(['--command',disableCommand.replace('disable-consent','stale-consent')]),
   error=>/stale synthetic consent epoch/.test(String(error.stderr)+' '+String(error.stdout)));
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_reminder_consent_command_rp200"),[{total:0}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_reminder_consent_receipt_rp200"),[{total:2}]);
  assert.deepEqual(await query("SELECT lifecycle FROM mosque_reminder_lifecycle_rp199 WHERE job_id='synthetic-job'"),[{lifecycle:'rehearsal-completed'}]);
  console.log('PASS '+label+' atomic consent epochs, immutable receipts, stale and sealed preference guards');


  await execute(['--command',"INSERT INTO mosque_review_evidence_revocation_rp193 VALUES('synthetic-case','2000-01-04')"]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_release_fixture_gate_rp194"),[{total:0}]);
  assert.deepEqual(await query(snapshotQuery),[]);
  assert.deepEqual(await query("SELECT lifecycle FROM mosque_reminder_lifecycle_rp199 WHERE job_id='synthetic-job'"),[{lifecycle:'rehearsal-completed'}]);
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_reminder_completion_receipt_rp199 WHERE job_id='synthetic-job'"),[{total:1}]);

  console.log('PASS '+label+' strict snapshot returns no row after evidence revocation');
  console.log('PASS '+label+' release fixture requires provenance and attestation and quarantines revoked evidence');

  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_review_case_rp193"),[{total:0}]);
  console.log('PASS '+label+' independent review guard and immutable decision receipt; synthetic fixture only');

  await execute(['--command',"UPDATE mosque_platform_reviewer SET revoked_at='2000-01-03' WHERE subject_id='identity-reviewer'"]);
  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_draft_write_scope_rp191'),[{total:0}]);
  await assert.rejects(execute(['--command',"INSERT INTO mosque_timetable_submission VALUES('synthetic-revision','synthetic-editor','2000-01-03')"]),
   error=>/eligible scope and latest owner revision required/.test(String(error.stderr)+' '+String(error.stdout)));
  assert.deepEqual(await query("SELECT COUNT(*) AS total FROM mosque_timetable_submission WHERE revision_id='synthetic-revision'"),[{total:0}]);
  console.log('PASS '+label+' overlay revocation and direct insert guard');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1});
