'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const sql = readFileSync(path.join(__dirname, '../cloudflare/design/rp-182-mosque-identity.sql'), 'utf8');
const A='00000000-0000-4000-8000-000000000001', B='00000000-0000-4000-8000-000000000002';
function fixture(t) {
  const db=new DatabaseSync(':memory:'); t.after(()=>db.close()); db.exec(sql);
  const run=(q,...a)=>db.prepare(q).run(...a), rows=(q,...a)=>db.prepare(q).all(...a);
  for(const [id,addr] of [[A,'Synthetic Street 1'],[B,'Synthetic Street 2']]) run('INSERT INTO mosque_identity VALUES(?,?,?,?,?,?,?,?)',id,'Example Mosque',addr,'Example City','DK',55,12,'Europe/Copenhagen');
  run('INSERT INTO mosque_platform_reviewer VALUES(?,NULL)','reviewer');
  run('INSERT INTO mosque_platform_reviewer VALUES(?,?)','revoked','2000-01-01');
  const review=id=>run('INSERT INTO mosque_identity_review VALUES(?,?,?,?,NULL)',id,'reviewer','case-test','2026-01-01');
  const claim=(id,mosque=A,subject='applicant',role='schedule-editor')=>run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',id,mosque,subject,role,'draft-test','2026-01-01');
  const decide=(id,reviewer='reviewer',outcome='approved',until='2099-01-01')=>run('INSERT INTO mosque_admin_decision VALUES(?,?,?,?,?,?,?)',id,reviewer,outcome,'review-case-test','Synthetic reason','2000-01-01',until);
  return {run,rows,review,claim,decide};
}
test('same names are separate identities; exact provider aliases require independent review',t=>{
  const {run,rows,review}=fixture(t);
  run('INSERT INTO mosque_provider_alias VALUES(?,?,?)','masjidi','123',A);
  assert.equal(rows('SELECT * FROM mosque_reviewed_alias').length,0);
  assert.throws(()=>run('INSERT INTO mosque_provider_alias VALUES(?,?,?)','masjidi','123',B));
  assert.throws(()=>run('INSERT INTO mosque_provider_alias VALUES(?,?,?)','masjidi','0123',B));
  assert.throws(()=>run('INSERT INTO mosque_alias_review VALUES(?,?,?,?,?,NULL)','masjidi','123','reviewer','case','2026-01-01'));
  review(A);
  run('INSERT INTO mosque_alias_review VALUES(?,?,?,?,?,NULL)','masjidi','123','reviewer','case','2026-01-01');
  run('INSERT INTO mosque_provider_alias VALUES(?,?,?)','openstreetmap','node:456',A);
  run('INSERT INTO mosque_alias_review VALUES(?,?,?,?,?,NULL)','openstreetmap','node:456','reviewer','case','2026-01-01');
  assert.deepEqual(rows('SELECT mosque_id FROM mosque_reviewed_alias').map(r=>r.mosque_id),[A,A]);
  assert.throws(()=>run('UPDATE mosque_provider_alias SET mosque_id=? WHERE provider=?',B,'masjidi'));
  run('UPDATE mosque_identity_review SET revoked_at=? WHERE mosque_id=?','2026-01-02',A);
  assert.equal(rows('SELECT * FROM mosque_reviewed_alias').length,0);
});
test('pending claims, unreviewed mosques and unauthorized reviewers cannot grant a scope',t=>{
  const {run,rows,review,claim,decide}=fixture(t);
  claim('pending'); assert.equal(rows('SELECT * FROM mosque_active_admin_scope').length,0);
  assert.throws(()=>decide('pending')); review(A);
  assert.throws(()=>decide('pending','applicant')); assert.throws(()=>decide('pending','revoked'));
  claim('self',A,'reviewer'); assert.throws(()=>decide('self'));
  assert.throws(()=>claim('platform',A,'applicant','platform-reviewer'));
  decide('pending');
  assert.equal(rows('SELECT * FROM mosque_active_admin_scope WHERE subject_id=? AND mosque_id=?','applicant',A).length,1);
  assert.equal(rows('SELECT * FROM mosque_active_admin_scope WHERE subject_id=? AND mosque_id=?','applicant',B).length,0);
  assert.throws(()=>run('UPDATE mosque_admin_claim SET mosque_id=? WHERE claim_id=?',B,'pending'));
});
test('independent mosque needs no provider; rejection, expiration and revocation prevent access',t=>{
  const {run,rows,review,claim,decide}=fixture(t); review(B);
  claim('rejected',B); decide('rejected','reviewer','rejected',null);
  claim('expired',B); decide('expired','reviewer','approved','2001-01-01');
  claim('valid',B); decide('valid'); assert.deepEqual(rows('SELECT claim_id FROM mosque_active_admin_scope').map(r=>r.claim_id),['valid']);
  assert.throws(()=>run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','valid','revoked','reason','2026-01-01'));
  run('INSERT INTO mosque_admin_revocation VALUES(?,?,?,?)','valid','reviewer','reason','2026-01-01');
  assert.equal(rows('SELECT * FROM mosque_active_admin_scope').length,0);
  assert.throws(()=>run('DELETE FROM mosque_admin_revocation WHERE claim_id=?','valid'));
});
test('review cannot be silently transferred or reinstated; identity edits require a revision',t=>{
  const {run,rows,review,claim,decide}=fixture(t); review(A); claim('one'); decide('one');
  assert.throws(()=>run('UPDATE mosque_identity SET address=? WHERE id=?','Different Street',A));
  assert.throws(()=>run('UPDATE mosque_identity_review SET evidence_ref=? WHERE mosque_id=?','other',A));
  assert.throws(()=>run('DELETE FROM mosque_admin_decision WHERE claim_id=?','one'));
  run('UPDATE mosque_identity_review SET revoked_at=? WHERE mosque_id=?','2026-01-02',A);
  assert.equal(rows('SELECT * FROM mosque_active_admin_scope').length,0);
  assert.throws(()=>run('UPDATE mosque_identity_review SET revoked_at=NULL WHERE mosque_id=?',A));
});
