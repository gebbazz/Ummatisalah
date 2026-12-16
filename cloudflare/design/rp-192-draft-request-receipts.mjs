// Synthetic-only reference: no live auth, HTTP endpoint, deploy or real data.
// One conditional command statement performs both the effect and receipt via
// RP192 SQL triggers. A receipt acknowledges a historical write, not current
// publication/revision state. Authentication and active scope are rechecked.
import { randomUUID, createHash } from 'node:crypto';
import { normalizeTimetable } from './rp-185-timetable-revisions.mjs';
import { syntheticSubjectKey } from './rp-190-staging-draft-scope.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const only=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const deny=code=>({ok:false,code});
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const CREATE=`INSERT INTO mosque_draft_command_rp192
(subject_id,request_id,mosque_id,operation,request_digest,series_id,revision_id,timezone,valid_from,valid_through,schedule_json)
SELECT ?,?,i.id,'create',?,?,?,?,?,?,?
FROM mosque_identity i JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=i.id
WHERE i.id=? AND a.subject_id=? AND i.timezone=?
AND NOT EXISTS(SELECT 1 FROM mosque_draft_receipt_rp192 p WHERE p.subject_id=a.subject_id AND p.request_id=?)`;
const SUBMIT=`INSERT INTO mosque_draft_command_rp192
(subject_id,request_id,mosque_id,operation,request_digest,series_id,revision_id)
SELECT ?,?,s.mosque_id,'submit',?,s.series_id,r.revision_id
FROM mosque_timetable_revision r JOIN mosque_timetable_series s USING(series_id)
JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
WHERE r.revision_id=? AND s.mosque_id=? AND s.owner_subject=?
AND NOT EXISTS(SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=s.series_id AND n.revision_no>r.revision_no)
AND NOT EXISTS(SELECT 1 FROM mosque_timetable_submission u WHERE u.revision_id=r.revision_id)
AND NOT EXISTS(SELECT 1 FROM mosque_draft_receipt_rp192 p WHERE p.subject_id=a.subject_id AND p.request_id=?)`;
const RECEIPT=`SELECT p.operation,p.request_digest,p.series_id,p.revision_id,p.created_at
FROM mosque_draft_receipt_rp192 p
JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=p.mosque_id AND a.subject_id=p.subject_id
WHERE p.subject_id=? AND p.request_id=? AND p.mosque_id=? LIMIT 2`;

export function createSyntheticReceiptDraftWrites({mode,db,issuer,verifySession}={}){
 if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function'||
   !syntheticSubjectKey(issuer,'probe')||typeof verifySession!=='function')
  throw new Error('Synthetic issuer, fixture binding and verifier required');
 const actor=async request=>{
  try{const p=await verifySession(request);return p?.issuer===issuer?syntheticSubjectKey(issuer,p.subject):null;}
  catch{return null;}
 };
 const execute=async(sql,args,context)=>{
  // No pre-read authorization or receipt shortcut. The command itself is
  // conditional on current eligible scope and an unused subject/request key.
  let acknowledged=false;
  try{
   const result=await db.prepare(sql).bind(...args).run();
   // Trigger writes may affect engine-specific change metadata. Treat only
   // successful query acknowledgment as a hint; receipt is definitive.
   acknowledged=result?.success===true;
  }catch{}
  try{
   const result=await db.prepare(RECEIPT).bind(context.subject,context.requestId,context.mosqueId).all();
   if(result?.success!==true||!Array.isArray(result.results)||result.results.length>1)return deny('unavailable');
   if(result.results.length===0)return deny(acknowledged?'not-eligible-or-conflict':'unavailable');
   const r=result.results[0];
   if(r.operation!==context.operation||r.request_digest!==context.digest)return deny('request-conflict');
   if(!id(r.series_id)||!id(r.revision_id)||typeof r.created_at!=='string'||!Number.isFinite(Date.parse(r.created_at)))return deny('unavailable');
   if(context.operation==='submit'&&r.revision_id!==context.revisionId)return deny('unavailable');
   return {ok:true,requestId:context.requestId,operation:r.operation,seriesId:r.series_id,
    revisionId:r.revision_id,recordedAt:r.created_at,status:r.operation==='create'?'draft-created':'submitted-for-review'};
  }catch{return deny('unavailable');}
 };
 return Object.freeze({
  async createDraft(request,body){
   if(!only(body,['requestId','mosqueId','timetable'])||!id(body.requestId)||!id(body.mosqueId))return deny('invalid-request');
   const {requestId,mosqueId}=body,timetable=normalizeTimetable(body.timetable);
   if(!timetable)return deny('invalid-timetable');
   const subject=await actor(request);if(!subject)return deny('authentication-required');
   const requestDigest=digest(['rp192-create',mosqueId,timetable]);
   return execute(CREATE,[subject,requestId,requestDigest,randomUUID(),randomUUID(),timetable.timezone,
    timetable.validFrom,timetable.validThrough,JSON.stringify(timetable.days),mosqueId,subject,timetable.timezone,requestId],
    {subject,requestId,mosqueId,operation:'create',digest:requestDigest});
  },
  async submitDraft(request,body){
   if(!only(body,['requestId','mosqueId','revisionId'])||!id(body.requestId)||!id(body.mosqueId)||!id(body.revisionId))return deny('invalid-request');
   const {requestId,mosqueId,revisionId}=body;
   const subject=await actor(request);if(!subject)return deny('authentication-required');
   const requestDigest=digest(['rp192-submit',mosqueId,revisionId]);
   return execute(SUBMIT,[subject,requestId,requestDigest,revisionId,mosqueId,subject,requestId],
    {subject,requestId,mosqueId,revisionId,operation:'submit',digest:requestDigest});
  }
 });
}
