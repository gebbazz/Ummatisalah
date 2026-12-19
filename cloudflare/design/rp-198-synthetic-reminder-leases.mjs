// Local synthetic rehearsal ONLY. Virtual due clock from trusted fixture DB;
// never accept clock, lease duration, or event metadata from request body.
// Real RP196 queue revalidation still required at each claim and completion.
// Virtual time is not real pre-dispatch authorization. No outbound transport.
import {randomUUID} from 'node:crypto';
import {createSyntheticCandidateRevalidation} from './rp-196-candidate-revalidation.mjs';
import {syntheticSubjectKey} from './rp-190-staging-draft-scope.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x)&&id(v[x]));
const result=(ok,fields)=>Object.freeze({ok,...fields,queueAuthorized:false,dispatchAuthorized:false,publicationAuthorized:false});
const deny=code=>result(false,{code});
const candidate=j=>({mosqueId:j.mosque_id,date:j.local_date,timezone:j.timezone,releaseId:j.release_id,revisionId:j.revision_id,revisionNo:j.revision_no,revisionDigest:j.revision_digest,releaseExpiresAt:j.release_expires_at,prayer:j.prayer,kind:j.kind,localTime:j.local_time,utcInstant:j.utc_instant});
const CLAIMABLE='SELECT * FROM mosque_reminder_claimable_rp198 WHERE installation_id=? AND job_id=? LIMIT 2';
const CLAIM=`INSERT INTO mosque_reminder_attempt_rp198(job_id,attempt_no,lease_id,runner_key,leased_at_s,expires_at_s)
 SELECT job_id,next_attempt,?,?,now_s,MIN(now_s+30,event_s)
 FROM mosque_reminder_claimable_rp198 WHERE installation_id=? AND job_id=? AND event_key=?`;
const LEASE=`SELECT a.job_id,a.lease_id,a.attempt_no,a.expires_at_s FROM mosque_reminder_active_attempt_rp198 a
 JOIN mosque_reminder_due_rp198 d USING(job_id) WHERE d.installation_id=? AND a.job_id=? AND a.lease_id=? AND a.runner_key=? LIMIT 2`;
const ACTIVE=`SELECT d.*,a.attempt_no,a.lease_id,a.runner_key FROM mosque_reminder_active_attempt_rp198 a
 JOIN mosque_reminder_due_rp198 d USING(job_id) WHERE d.installation_id=? AND a.job_id=? AND a.lease_id=? AND a.runner_key=? LIMIT 2`;
const COMPLETE=`INSERT INTO mosque_reminder_rehearsal_completion_rp198(job_id,attempt_no,lease_id,runner_key,completed_at_s)
 SELECT a.job_id,a.attempt_no,a.lease_id,a.runner_key,a.now_s FROM mosque_reminder_active_attempt_rp198 a
 JOIN mosque_reminder_due_rp198 d USING(job_id) WHERE d.installation_id=? AND a.job_id=? AND a.lease_id=? AND a.runner_key=? AND d.event_key=?`;
export function createSyntheticReminderLeases({mode,db,issuer,verifyRunner,runnerSubject}={}){
 const guard=createSyntheticCandidateRevalidation({mode,db});
 const runnerKey=syntheticSubjectKey(issuer,runnerSubject);
 if(!runnerKey||typeof verifyRunner!=='function')throw Error('Synthetic runner fixture required');
 const allowed=async req=>{try{const p=await verifyRunner(req);return p?.issuer===issuer&&syntheticSubjectKey(issuer,p.subject)===runnerKey;}catch{return false;}};
 const read=async(sql,args)=>{
  const r=await db.prepare(sql).bind(...args).all();
  if(r?.success!==true||!Array.isArray(r.results)||r.results.length>2)throw Error('unavailable');
  return r.results.length===1?r.results[0]:null;
 };
 const write=async(sql,args)=>{
  const r=await db.prepare(sql).bind(...args).run();
  if(r?.success!==true||![0,1].includes(r.meta?.changes))throw Error('unavailable');
  return r.meta.changes;
 };
 const check=async j=>{const r=await guard.revalidateCandidate('queue',candidate(j));return r.ok&&r.eventKey===j.event_key;};
 return Object.freeze({
  async claim(request,body){
   if(!exact(body,['installationId','jobId']))return deny('invalid-request');
   const {installationId,jobId}=body;
   if(!await allowed(request))return deny('runner-required');
   try{
    const j=await read(CLAIMABLE,[installationId,jobId]);
    if(!j||!await check(j))return deny('not-due-or-ineligible');
    const leaseId=randomUUID();
    let uncertain=false;
    try{if(await write(CLAIM,[leaseId,runnerKey,installationId,jobId,j.event_key])!==1)return deny('not-due-or-ineligible');}catch{uncertain=true;}
    // A lost acknowledgement is recoverable only with the generated token and
    // a still-current lease; never infer success from another worker's lease.
    const lease=await read(LEASE,[installationId,jobId,leaseId,runnerKey]);
    if(!lease)return deny(uncertain?'unavailable':'not-due-or-ineligible');
    return result(true,{status:'synthetic-lease-acquired',jobId,leaseId,attemptNo:lease.attempt_no,virtualExpiresAt:new Date(lease.expires_at_s*1000).toISOString()});
   }catch{return deny('unavailable');}
  },
  async completeRehearsal(request,body){
   if(!exact(body,['installationId','jobId','leaseId']))return deny('invalid-request');
   const {installationId,jobId,leaseId}=body;
   if(!await allowed(request))return deny('runner-required');
   try{
    const j=await read(ACTIVE,[installationId,jobId,leaseId,runnerKey]);
    if(!j||!await check(j))return deny('not-active-or-ineligible');
    const count=await write(COMPLETE,[installationId,jobId,leaseId,runnerKey,j.event_key]);
    return count===1?result(true,{status:'synthetic-rehearsal-completed',jobId,leaseId}):deny('not-active-or-ineligible');
   }catch{return deny('unavailable');}
  }
 });
}
