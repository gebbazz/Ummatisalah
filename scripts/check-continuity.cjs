'use strict';
// Local-only structural integrity check. Not a GitHub access, authorization,
// backup-delivery or CI attestation; those are independently verified.
const fs = require('node:fs');
const path = require('node:path');
const required = [
  'MASTER_CONTINUATION.md', 'OWNER_INSTRUCTIONS.md', 'CURRENT_STATUS.json',
  'NEXT_ACTION.md', 'DEVELOPMENT_ROADMAP.md', 'PROMPT_CHRONOLOGY.md',
  'RESTORE_POINT_INDEX.md', 'KNOWN_ISSUES.md', 'DECISION_LOG.md',
  'DEPLOYMENT_STATUS.md', 'AUTOMATION_CONFIG.md'
];
function validate(root) {
  const issues = [];
  const files = Object.create(null);
  for (const name of required) {
    try {
      const file = path.join(root, name);
      if (!fs.lstatSync(file).isFile()) throw new Error('not a regular file');
      files[name] = fs.readFileSync(file, 'utf8');
      if (!files[name].trim()) issues.push(name + ': empty');
    } catch { issues.push(name + ': missing or unreadable regular file'); }
  }
  let s;
  try { s = JSON.parse(files['CURRENT_STATUS.json']); } catch {
    return [...issues, 'CURRENT_STATUS.json: invalid JSON'];
  }
  if (!s || typeof s !== 'object' || Array.isArray(s)) return [...issues, 'invalid status object'];
  if (s.schema_version !== 1) issues.push('unsupported schema version');
  if (s.repository !== 'gebbazz/Ummatisalah' || s.development_branch !== 'rp-172-cross-device-sync-and-layout-fix' || s.pull_request !== 67) issues.push('unexpected development target; owner review required');
  if (!/^RP-\d+$/.test(s.checkpoint || '') || !/^RP-\d+$/.test(s.source_baseline?.checkpoint || '') || !/^[0-9a-f]{40}$/.test(s.source_baseline?.sha || '')) issues.push('checkpoint/source baseline invalid');
  if (!Number.isSafeInteger(s.source_baseline?.ci_run) || !['success','failure','pending','unknown'].includes(s.source_baseline?.ci_result)) issues.push('CI evidence invalid');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.updated_date || '')) issues.push('date invalid');
  if (!Array.isArray(s.required_records) || s.required_records.length !== required.length || required.some(n => !s.required_records.includes(n))) issues.push('required record list mismatch');
  if (s.next_action?.file !== 'NEXT_ACTION.md' || !/^RP-\d+$/.test(s.next_action?.id || '') || !s.next_action?.title || !files['NEXT_ACTION.md']?.includes(s.next_action.id) || !files['NEXT_ACTION.md']?.includes(s.next_action.title)) issues.push('next action mismatch');
  if (!Array.isArray(s.pending_milestones) || !s.pending_milestones.includes(s.next_action?.id) || s.pending_milestones.includes(s.checkpoint)) issues.push('pending milestone mismatch');
  for (const name of ['production_change_authorized','merge_authorized','deployment_authorized','real_push_authorized']) {
    if (s[name] !== false) issues.push(name + ': explicit separate approval required');
  }
  for (const name of ['transfer_verified','notification_delivery_verified','provider_authorized','staging_runtime_verified']) {
    if (typeof s[name] !== 'boolean') issues.push(name + ': must be boolean');
  }
  for (const name of ['DEVELOPMENT_ROADMAP.md','RESTORE_POINT_INDEX.md']) {
    if (!files[name]?.includes(s.checkpoint) || !files[name]?.includes(s.source_baseline?.checkpoint)) issues.push(name + ': missing checkpoint references');
  }
  if (!files['MASTER_CONTINUATION.md']?.includes('NEXT_ACTION.md')) issues.push('master lacks next-action reference');
  return issues;
}
module.exports = {validate, required};
if (require.main === module) {
  const issues = validate(path.resolve(__dirname, '..'));
  if (issues.length) { console.error(issues.join('\n')); process.exitCode = 1; }
  else console.log('Continuity records structurally consistent; live GitHub/CI/backup/authorization still require independent verification.');
}
