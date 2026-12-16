// Synthetic-only asynchronous D1-shaped read boundary, NOT a live auth implementation.
// The injected verifier must be server-owned. In this reference it accepts only
// a synthetic issuer under .invalid. Never mount in a deployed Worker.
import { authorizeMosqueDraft } from './rp-183-admin-authorization.mjs';
const QUERY = `SELECT a.subject_id,a.mosque_id,a.role,a.expires_at
 FROM mosque_active_admin_scope a
 JOIN mosque_admin_decision d ON d.claim_id=a.claim_id
 JOIN mosque_platform_reviewer p ON p.subject_id=d.reviewer_id
 JOIN mosque_identity_review i ON i.mosque_id=a.mosque_id
 JOIN mosque_platform_reviewer q ON q.subject_id=i.reviewer_id
 WHERE a.subject_id=? AND a.mosque_id=? AND p.revoked_at IS NULL
 AND q.revoked_at IS NULL LIMIT 2`;
const subjectOk = s => typeof s==='string' && s.length>0 && s.length<=255 &&
  s.trim()===s && !/[\u0000-\u001f\u007f]/.test(s);

// Issuer+subject encoding does not depend on email, display name or a delimiter.
export function syntheticSubjectKey(issuer,subject) {
  if(typeof issuer!=='string'||!subjectOk(subject))return null;
  try{
    const u=new URL(issuer);
    if(u.protocol!=='https:'||!u.hostname.endsWith('.invalid')||u.username||u.password||
       u.search||u.hash||u.port||u.href!==issuer)return null;
    return JSON.stringify([issuer,subject]);
  }catch{return null;}
}
export function createSyntheticStagingDraftGate({mode,db,issuer,verifySession}={}) {
  if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function'||
     !syntheticSubjectKey(issuer,'probe')||typeof verifySession!=='function')
    throw new Error('Synthetic issuer, local fixture binding and verifier required');
  // The verifier dependency is a trusted fixture, not a header parser or JWT
  // implementation. Production must verify signature, issuer, audience,
  // expiry, session status, MFA, and appropriate authorization on every write.
  const authenticate=async request=>{
    const p=await verifySession(request);
    if(!p||p.issuer!==issuer)return null;
    const subjectId=syntheticSubjectKey(p.issuer,p.subject);
    return subjectId?{subjectId}:null;
  };
  const lookupActiveScope=async (subjectId,mosqueId)=>{
    const result=await db.prepare(QUERY).bind(subjectId,mosqueId).all();
    if(result?.success!==true||!Array.isArray(result.results)||result.results.length!==1)return null;
    return result.results[0];
  };
  return (request,action,mosqueId)=>authorizeMosqueDraft(request,action,mosqueId,{authenticate,lookupActiveScope});
}
