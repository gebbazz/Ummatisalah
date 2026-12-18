// Isolated, local SQLite reference implementation — NOT a Cloudflare Worker route.
// authenticate is server-owned and must return a verified issuer-bound subject.
// db is a trusted SQLite DatabaseSync test adapter; D1 integration is a later gate.
import { createHash, randomUUID } from 'node:crypto';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ROLES = new Set(['schedule-editor','mosque-admin']);
const PURPOSES = new Set(['existing-mosque','new-listing']);
const only = (value, fields) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value,key));
const bounded = (value,max) => typeof value === 'string' && value.trim().length>0 && value.trim().length<=max &&
  !/[\u0000-\u001f\u007f]/.test(value) ? value.trim().normalize('NFC') : null;

export function normalizeListing(value) {
  if (!only(value,['officialName','address','city','countryCode','latitude','longitude','timezone'])) return null;
  const officialName=bounded(value.officialName,160), address=bounded(value.address,240), city=bounded(value.city,120);
  const timezone=bounded(value.timezone,80), countryCode=bounded(value.countryCode,2);
  if (!officialName || !address || !city || !timezone || !countryCode || !/^[A-Z]{2}$/.test(countryCode) ||
      typeof value.latitude!=='number' || !Number.isFinite(value.latitude) || Math.abs(value.latitude)>90 ||
      typeof value.longitude!=='number' || !Number.isFinite(value.longitude) || Math.abs(value.longitude)>180) return null;
  try { new Intl.DateTimeFormat('en',{timeZone:timezone}); } catch { return null; }
  return {officialName,address,city,countryCode,latitude:value.latitude,longitude:value.longitude,timezone};
}

// Stable evidence target binding, not a duplicate-identity detector or proof of authority.
// Include the requested role: authorizing an editor claim cannot become an admin claim.
export function evidenceTarget(purpose,target,role) {
  if (!PURPOSES.has(purpose) || !ROLES.has(role)) return null;
  if (purpose==='existing-mosque') {
    if (typeof target!=='string' || !UUID.test(target)) return null;
    return createHash('sha256').update(JSON.stringify([purpose,target,role])).digest('hex');
  }
  const listing=normalizeListing(target);
  if (!listing) return null;
  return createHash('sha256').update(JSON.stringify([purpose,listing,role])).digest('hex');
}

function validate(body) {
  if (!body || !PURPOSES.has(body.purpose) || !ROLES.has(body.requestedRole) ||
      typeof body.evidenceId!=='string' || !UUID.test(body.evidenceId)) return null;
  const isExisting=body.purpose==='existing-mosque';
  if (!only(body,['purpose','requestedRole','evidenceId',isExisting?'mosqueId':'listing'])) return null;
  const target=isExisting?body.mosqueId:normalizeListing(body.listing);
  const targetKey=evidenceTarget(body.purpose,target,body.requestedRole);
  return targetKey?{...body,target,targetKey}:null;
}

export async function submitOnboarding(request, body, dependencies) {
  const input=validate(body);
  if (!input) return {ok:false,code:'invalid-request'};
  let principal;
  try { principal=await dependencies.authenticate(request); }
  catch { return {ok:false,code:'unavailable'}; }
  if (!principal || !bounded(principal.subjectId,512) || principal.subjectId!==principal.subjectId.trim())
    return {ok:false,code:'authentication-required'};

  const db=dependencies.db, subject=principal.subjectId;
  let transaction=false;
  try {
    db.exec('BEGIN IMMEDIATE'); transaction=true;
    const get=(q,...a)=>db.prepare(q).get(...a), run=(q,...a)=>db.prepare(q).run(...a);
    const fail=code=>{db.exec('ROLLBACK'); transaction=false; return {ok:false,code};};
    const evidence=get('SELECT * FROM mosque_onboarding_evidence WHERE evidence_id=? AND subject_id=? AND purpose=? AND target_key=? AND datetime(expires_at)>datetime(\'now\')',
      input.evidenceId,subject,input.purpose,input.targetKey);
    if (!evidence || evidence.consent_version!==dependencies.acceptedConsentVersion) return fail('evidence-required');
    const previous=get('SELECT request_id,evidence_id FROM mosque_onboarding_request WHERE subject_id=? AND purpose=? AND target_key=?',subject,input.purpose,input.targetKey);
    if (previous) return fail(previous.evidence_id===input.evidenceId?'already-submitted':'existing-request');
    const existing=input.purpose==='existing-mosque';
    if (existing && !get('SELECT id FROM mosque_identity WHERE id=?',input.target)) return fail('mosque-not-found');
    const requestId=randomUUID(), claimId=existing?randomUUID():null, now=new Date().toISOString();
    if (existing) run('INSERT INTO mosque_admin_claim VALUES(?,?,?,?,?,?)',claimId,input.target,subject,input.requestedRole,evidence.case_ref,now);
    run('INSERT INTO mosque_onboarding_request VALUES(?,?,?,?,?,?,?,?,?,?)',requestId,subject,input.purpose,input.targetKey,
      existing?input.target:null,existing?null:JSON.stringify(input.target),input.requestedRole,input.evidenceId,now,claimId);
    db.exec('COMMIT'); transaction=false;
    // Never return private case refs, reviewer info, roles as grants or permission tokens.
    return {ok:true,requestId,status:'pending-review'};
  } catch {
    if (transaction) { try { db.exec('ROLLBACK'); } catch {} }
    return {ok:false,code:'unavailable'};
  }
}

// Owner-only status lookup. A pending listing has no canonical identity or permissions.
export async function readOwnOnboardingStatus(request, requestId, dependencies) {
  if (typeof requestId!=='string' || !UUID.test(requestId)) return {ok:false,code:'not-found'};
  try {
    const principal=await dependencies.authenticate(request);
    if (!principal || !bounded(principal.subjectId,512)) return {ok:false,code:'authentication-required'};
    const row=dependencies.db.prepare(`SELECT r.request_id,r.purpose,d.outcome,
      CASE WHEN s.claim_id IS NOT NULL THEN 1 ELSE 0 END AS active
      FROM mosque_onboarding_request r LEFT JOIN mosque_admin_decision d ON d.claim_id=r.claim_id
      LEFT JOIN mosque_active_admin_scope s ON s.claim_id=r.claim_id
      WHERE r.request_id=? AND r.subject_id=?`).get(requestId,principal.subjectId);
    if (!row) return {ok:false,code:'not-found'};
    const status=row.outcome==='rejected'?'rejected':row.outcome==='approved'?(row.active?'approved':'inactive'):'pending-review';
    return {ok:true,requestId:row.request_id,purpose:row.purpose,status};
  } catch { return {ok:false,code:'unavailable'}; }
}
