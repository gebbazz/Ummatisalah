'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {validate, required} = require('../scripts/check-continuity.cjs');
const root = path.resolve(__dirname, '..');
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'continuity-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  for (const name of required) fs.copyFileSync(path.join(root,name),path.join(dir,name));
  return dir;
}
function edit(dir, fn) {
  const p = path.join(dir,'CURRENT_STATUS.json');
  const s = JSON.parse(fs.readFileSync(p,'utf8')); fn(s); fs.writeFileSync(p,JSON.stringify(s));
}
test('real repository continuity records agree', () => assert.deepEqual(validate(root),[]));
test('missing handoff fails closed', t => {
  const d=fixture(t); fs.unlinkSync(path.join(d,'NEXT_ACTION.md')); assert.ok(validate(d).some(x=>x.includes('NEXT_ACTION.md')));
});
test('bad status JSON fails closed', t => {
  const d=fixture(t); fs.writeFileSync(path.join(d,'CURRENT_STATUS.json'),'{'); assert.ok(validate(d).includes('CURRENT_STATUS.json: invalid JSON'));
});
test('unapproved branch change is rejected', t => {
  const d=fixture(t); edit(d,s=>s.development_branch='main'); assert.ok(validate(d).some(x=>x.includes('unexpected development target')));
});
test('next action divergence is rejected', t => {
  const d=fixture(t); edit(d,s=>s.next_action.id='RP-999'); assert.ok(validate(d).some(x=>x.includes('next action mismatch')));
});
test('production and deployment authorization cannot be silently enabled', t => {
  const d=fixture(t); edit(d,s=>s.deployment_authorized=true); assert.ok(validate(d).some(x=>x.includes('deployment_authorized')));
});
test('invalid SHA and inconsistent pending list rejected', t => {
  const d=fixture(t); edit(d,s=>{s.source_baseline.sha='bad';s.pending_milestones.push(s.checkpoint);}); const e=validate(d); assert.ok(e.some(x=>x.includes('baseline invalid')));assert.ok(e.some(x=>x.includes('pending milestone mismatch')));
});
test('missing record from inventory rejected', t => {
  const d=fixture(t); edit(d,s=>s.required_records.pop()); assert.ok(validate(d).some(x=>x.includes('record list mismatch')));
});
