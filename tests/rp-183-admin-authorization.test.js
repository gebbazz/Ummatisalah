'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const A='00000000-0000-4000-8000-000000000001', B='00000000-0000-4000-8000-000000000002';
const load = () => import('../cloudflare/design/rp-183-admin-authorization.mjs');
function fixture(t) {
  const db = new DatabaseSync(':memory:'); t.after(()=>db.close());
  db.exec(fs.readFileSync(path.join(__dirname,'../cloudflare/design/rp-182-mosque-identity.sql'),'utf8'));
  const run = (sql,...args)=>db.prepare(sql).run(...args);
  for(const id of [A,B]) run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Test mosque','Test address','Test city','DK',55,12,'Europe/Copenhagen');
  run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)','reviewer');
  run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',A,'reviewer','evidence','2026-01-01');
  run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)','claim',A,'issuer:subject','schedule-editor','candidate','2026-01-01');
  const approve=()=>run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)','claim','reviewer','approved','review-evidence','test','2000-01-01','2099-01-01');
  const deps = {
    // Test-only identity adapter; real cryptographic authentication is not implemented.
    authenticate: async req => req === 'trusted-test-session' ? {subjectId:'issuer:subject'} : null,
    lookupActiveScope: async (subject,mosque)=>db.prepare('SELECT * FROM mosque_active_admin_scope WHERE subject_id=? AND mosque_id=?').get(subject,mosque)
  };
  return {run,approve,deps};
}
test('RP-183 draft permission requires verified server principal and exact active mosque scope',async t=>{
  const {authorizeMosqueDraft}=await load(); const {approve,deps}=fixture(t);
  assert.equal(await authorizeMosqueDraft('trusted-test-session','submit-schedule-draft',A,deps),false);
  approve();
  assert.equal(await authorizeMosqueDraft('trusted-test-session','submit-schedule-draft',A,deps),true);
  assert.equal(await authorizeMosqueDraft('trusted-test-session','edit-schedule-draft',B,deps),false);
  assert.equal(await authorizeMosqueDraft({subjectId:'issuer:subject',verified:true,role:'mosque-admin'},'submit-schedule-draft',A,deps),false);
  assert.equal(await authorizeMosqueDraft('trusted-test-session','publish-schedule',A,deps),false);
  assert.equal(await authorizeMosqueDraft('trusted-test-session','grant-reviewer',A,deps),false);
});
test('RP-183 revocation is checked again and errors fail closed',async t=>{
  const {authorizeMosqueDraft}=await load(); const {approve,run,deps}=fixture(t); approve();
  assert.equal(await authorizeMosqueDraft('trusted-test-session','edit-schedule-draft',A,deps),true);
  run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','claim','reviewer','test','2026-01-01');
  assert.equal(await authorizeMosqueDraft('trusted-test-session','edit-schedule-draft',A,deps),false);
  assert.equal(await authorizeMosqueDraft('trusted-test-session','edit-schedule-draft',A,{...deps,lookupActiveScope:async()=>{throw Error('DB unavailable')}}),false);
  assert.equal(await authorizeMosqueDraft('trusted-test-session','edit-schedule-draft',A,{...deps,authenticate:async()=>{throw Error('identity unavailable')}}),false);
  assert.equal(await authorizeMosqueDraft('trusted-test-session','edit-schedule-draft',A,null),false);
});
