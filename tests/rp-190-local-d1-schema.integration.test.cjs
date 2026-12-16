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
async function main(){
 assert.ok(fs.existsSync(CLI),'install Cloudflare dev dependencies before local D1 compatibility probe');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ummahsalah-rp190-'));
 const config=path.join(dir,'wrangler.toml');
 try{
  fs.writeFileSync(path.join(dir,'stub.mjs'),'export default {fetch(){return new Response("Not an application",{status:404})}};\n');
  fs.writeFileSync(config,[
   'name = "rp190-synthetic-local-only"','main = "stub.mjs"','compatibility_date = "2026-01-01"',
   '[[d1_databases]]','binding = "FIXTURE_DB"','database_name = "rp190-synthetic-local-only"',
   'database_id = "00000000-0000-4000-8000-000000000190"',''
  ].join('\n'));
  const execute=async(args)=>run(CLI,['d1','execute','rp190-synthetic-local-only','--local',
    '--persist-to',path.join(dir,'data'),'--config',config,...args],
    {cwd:dir,env:{PATH:process.env.PATH,HOME:dir,CI:'true',WRANGLER_SEND_METRICS:'false'},timeout:120000,maxBuffer:4*1024*1024});
  for(const file of ['rp-182-mosque-identity.sql','rp-184-onboarding.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql','rp-191-atomic-draft-write.sql']){
   await execute(['--file',path.join(ROOT,'cloudflare/design',file)]);
   console.log('PASS local D1 schema: '+file);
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
  console.log('PASS local D1 reference views installed in temporary synthetic store');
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
INSERT INTO mosque_timetable_revision VALUES('synthetic-revision','synthetic-series',1,NULL,'Europe/Copenhagen','2026-12-18','2026-12-18','[]','2000-01-01');
`);
  await execute(['--file',seed]);
  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_draft_write_scope_rp191'),[{total:1}]);
  await execute(['--command',"UPDATE mosque_platform_reviewer SET revoked_at='2000-01-03' WHERE subject_id='identity-reviewer'"]);
  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_draft_write_scope_rp191'),[{total:0}]);
  await assert.rejects(execute(['--command',"INSERT INTO mosque_timetable_submission VALUES('synthetic-revision','synthetic-editor','2000-01-03')"]),
   error=>/eligible scope and latest owner revision required/.test(String(error.stderr)+' '+String(error.stdout)));
  assert.deepEqual(await query('SELECT COUNT(*) AS total FROM mosque_timetable_submission'),[{total:0}]);
  console.log('PASS local D1 overlay revocation and direct insert guard');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1});
