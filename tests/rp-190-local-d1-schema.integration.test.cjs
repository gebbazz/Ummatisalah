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
  for(const file of ['rp-182-mosque-identity.sql','rp-184-onboarding.sql','rp-185-timetable-revisions.sql','rp-186-schedule-delivery.sql']){
   await execute(['--file',path.join(ROOT,'cloudflare/design',file)]);
   console.log('PASS local D1 schema: '+file);
  }
  const {stdout}=await execute(['--command',"SELECT name FROM sqlite_master WHERE type='view' AND name IN ('mosque_active_admin_scope','mosque_delivery_release_candidate') ORDER BY name",'--json']);
  let parsed;
  for(let i=stdout.indexOf('[');i>=0;i=stdout.indexOf('[',i+1)){
   try{parsed=JSON.parse(stdout.slice(i));break;}catch{}
  }
  assert.ok(Array.isArray(parsed),'local D1 JSON response');
  const rows=parsed.flatMap(v=>v.results||[]);
  assert.deepEqual(rows.map(r=>r.name),['mosque_active_admin_scope','mosque_delivery_release_candidate']);
  console.log('PASS local D1 reference views installed in temporary synthetic store');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1});
