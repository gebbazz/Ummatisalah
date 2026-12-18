// Synthetic local reference, no real login, evidence issuance, network route,
// publication or permission to access a real database.
import { createHash } from 'node:crypto';
import { scheduleRevisionDigest } from './rp-186-schedule-delivery.mjs';
import { syntheticSubjectKey } from './rp-190-staging-draft-scope.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const only=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const deny=code=>({ok:false,code});
const CASE=`SELECT case_ref,revision_digest,timezone,valid_from,valid_through,schedule_json
 FROM mosque_review_case_rp193 WHERE reviewer_subject=? AND mosque_id=? AND revision_id=? AND outcome=? LIMIT 2`;
const COMMAND=`INSERT INTO mosque_review_command_rp193
 (reviewer_subject,request_id,mosque_id,revision_id,case_ref,outcome,revision_digest,request_digest,reason)
 SELECT c.reviewer_subject,?,c.mosque_id,c.revision_id,c.case_ref,c.outcome,c.revision_digest,?,?
 FROM mosque_review_case_rp193 c
 JOIN mosque_timetable_revision r ON r.revision_id=c.revision_id
 WHERE c.reviewer_subject=? AND c.mosque_id=? AND c.revision_id=? AND c.outcome=? AND c.case_ref=? AND c.revision_digest=?
 AND NOT EXISTS(SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=r.series_id AND n.revision_no>r.revision_no)
 AND NOT EXISTS(SELECT 1 FROM mosque_timetable_review d WHERE d.revision_id=c.revision_id)
 AND NOT EXISTS(SELECT 1 FROM mosque_review_receipt_rp193 p WHERE p.reviewer_subject=c.reviewer_subject AND p.request_id=?)`;
const RECEIPT=`SELECT p.revision_id,p.case_ref,p.outcome,p.request_digest,p.created_at
 FROM mosque_review_receipt_rp193 p JOIN mosque_review_case_rp193 c
 ON c.case_ref=p.case_ref AND c.reviewer_subject=p.reviewer_subject AND c.mosque_id=p.mosque_id AND c.revision_id=p.revision_id AND c.outcome=p.outcome
 WHERE p.reviewer_subject=? AND p.request_id=? AND p.mosque_id=?
 AND (SELECT COUNT(*) FROM mosque_review_case_rp193 q WHERE q.reviewer_subject=p.reviewer_subject AND q.mosque_id=p.mosque_id AND q.revision_id=p.revision_id AND q.outcome=p.outcome)=1 LIMIT 2`;

export function createSyntheticIndependentReview({mode,db,issuer,verifySession}={}){
 if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function'||!syntheticSubjectKey(issuer,'probe')||typeof verifySession!=='function')
  throw new Error('Synthetic issuer, fixture binding and verifier required');
 const query=async(sql,args)=>{
  const result=await db.prepare(sql).bind(...args).all();
  if(result?.success!==true||!Array.isArray(result.results)||result.results.length>2)throw Error('unavailable');
  return result.results;
 };
 return async function reviewDraft(request,body){
  if(!only(body,['requestId','mosqueId','revisionId','outcome','reason'])||!id(body.requestId)||!id(body.mosqueId)||!id(body.revisionId)||
   !['approved','rejected'].includes(body.outcome)||typeof body.reason!=='string'||body.reason.trim().length<1||body.reason.trim().length>500||/[\u0000-\u001f\u007f]/.test(body.reason))return deny('invalid-request');
  const {requestId,mosqueId,revisionId,outcome}=body,reason=body.reason.trim();
  let subject;
  try{const p=await verifySession(request);subject=p?.issuer===issuer?syntheticSubjectKey(issuer,p.subject):null;}catch{}
  if(!subject)return deny('authentication-required');
  const requestDigest=createHash('sha256').update(JSON.stringify(['rp193-review',mosqueId,revisionId,outcome,reason])).digest('hex');
  try{
   const cases=await query(CASE,[subject,mosqueId,revisionId,outcome]);
   if(cases.length!==1)return deny('not-eligible-or-conflict');
   const c=cases[0];
   const actual=scheduleRevisionDigest(mosqueId,revisionId,{timezone:c.timezone,validFrom:c.valid_from,validThrough:c.valid_through,days:JSON.parse(c.schedule_json)});
   if(!actual||actual!==c.revision_digest)return deny('evidence-mismatch');
   // Statement also rechecks case scope, expiry/revocation, latest and unique
   // review. Immutable revision avoids TOCTOU of the digest's source content.
   let acknowledged=false;
   try{const result=await db.prepare(COMMAND).bind(requestId,requestDigest,reason,subject,mosqueId,revisionId,outcome,c.case_ref,actual,requestId).run();acknowledged=result?.success===true;}catch{}
   const rows=await query(RECEIPT,[subject,requestId,mosqueId]);
   if(rows.length!==1)return deny(rows.length===0&&acknowledged?'not-eligible-or-conflict':'unavailable');
   const receipt=rows[0];
   if(receipt.request_digest!==requestDigest||receipt.case_ref!==c.case_ref||receipt.revision_id!==revisionId||receipt.outcome!==outcome)return deny('request-conflict');
   if(typeof receipt.created_at!=='string'||!Number.isFinite(Date.parse(receipt.created_at)))return deny('unavailable');
   return {ok:true,requestId,revisionId,outcome,recordedAt:receipt.created_at,
    status:outcome==='approved'?'review-approved-unpublished':'review-rejected'};
  }catch{return deny('unavailable');}
 };
}
