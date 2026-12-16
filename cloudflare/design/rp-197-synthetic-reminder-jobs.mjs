// Local fixture-only lifecycle. No real account/auth/device registration, lease,
// scheduler, delivery, push subscription or network route. Claims are rehearsal
// transitions (not due-time dispatch or permission to send).
import { randomUUID } from 'node:crypto';
import { createSyntheticCandidateRevalidation } from './rp-196-candidate-revalidation.mjs';
import { syntheticSubjectKey } from './rp-190-staging-draft-scope.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const output=(ok,value)=>Object.freeze({ok,...value,queueAuthorized:false,dispatchAuthorized:false,publicationAuthorized:false});
const deny=code=>output(false,{code});
const ADMIT=`WITH c AS (SELECT ? AS installation_id,? AS owner_subject,? AS job_id,? AS event_key,
 ? AS mosque_id,? AS local_date,? AS timezone,? AS release_id,? AS revision_id,? AS revision_no,? AS revision_digest,
 ? AS release_expires_at,? AS prayer,? AS kind,? AS local_time,? AS utc_instant)
 INSERT INTO mosque_reminder_job_fixture_rp197
 (job_id,installation_id,permission_epoch,event_key,mosque_id,local_date,timezone,release_id,revision_id,revision_no,revision_digest,release_expires_at,prayer,kind,local_time,utc_instant,state,created_at)
 SELECT c.job_id,c.installation_id,p.epoch,c.event_key,c.mosque_id,c.local_date,c.timezone,c.release_id,c.revision_id,c.revision_no,c.revision_digest,c.release_expires_at,c.prayer,c.kind,c.local_time,c.utc_instant,'pending',strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM c JOIN mosque_reminder_current_preference_rp197 p ON p.installation_id=c.installation_id AND p.owner_subject=c.owner_subject AND p.mosque_id=c.mosque_id AND p.prayer=c.prayer AND p.kind=c.kind
 JOIN mosque_release_fixture_gate_rp194 g ON g.mosque_id=c.mosque_id AND g.release_id=c.release_id AND g.revision_id=c.revision_id AND g.revision_no=c.revision_no
 AND g.revision_digest=c.revision_digest AND g.timezone=c.timezone AND g.expires_at=c.release_expires_at AND g.release_from<=c.local_date AND g.release_through>=c.local_date
 WHERE julianday(c.utc_instant)>julianday('now') AND julianday(c.utc_instant)<=julianday('now')+2
 AND julianday(c.utc_instant)<julianday(c.release_expires_at) AND julianday(c.utc_instant)<julianday(p.permission_expires_at)
 AND (SELECT COUNT(*) FROM mosque_release_fixture_gate_rp194 q WHERE q.mosque_id=c.mosque_id AND q.release_from<=c.local_date AND q.release_through>=c.local_date)=1
 AND NOT EXISTS(SELECT 1 FROM mosque_reminder_job_fixture_rp197 j WHERE j.installation_id=c.installation_id AND (j.event_key=c.event_key OR
 (j.mosque_id=c.mosque_id AND j.local_date=c.local_date AND j.prayer=c.prayer AND j.kind=c.kind AND j.state IN ('pending','rehearsal-claimed'))))`;
const RECEIPT=`SELECT j.job_id,j.state,j.event_key FROM mosque_reminder_eligible_job_rp197 j
 JOIN mosque_reminder_installation_rp197 i ON i.installation_id=j.installation_id
 WHERE j.installation_id=? AND i.owner_subject=? AND j.event_key=? LIMIT 2`;
const READ_JOB=`SELECT * FROM mosque_reminder_eligible_job_rp197 WHERE installation_id=? AND job_id=? AND state='pending' LIMIT 2`;
const CLAIM=`UPDATE mosque_reminder_job_fixture_rp197 SET state='rehearsal-claimed',claimed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE installation_id=? AND job_id=? AND state='pending' AND event_key=?
 AND EXISTS(SELECT 1 FROM mosque_reminder_eligible_job_rp197 e WHERE e.job_id=mosque_reminder_job_fixture_rp197.job_id)`;
const CANCEL_WITHDRAWN=`UPDATE mosque_reminder_job_fixture_rp197 SET state='cancelled',cancelled_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE installation_id=? AND job_id=? AND state IN ('pending','rehearsal-claimed')
 AND NOT EXISTS(SELECT 1 FROM mosque_reminder_eligible_job_rp197 e WHERE e.job_id=mosque_reminder_job_fixture_rp197.job_id)`;
const CANCEL_OWN=`UPDATE mosque_reminder_job_fixture_rp197 SET state='cancelled',cancelled_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE installation_id=? AND job_id=? AND state IN ('pending','rehearsal-claimed')
 AND EXISTS(SELECT 1 FROM mosque_reminder_installation_rp197 i WHERE i.installation_id=mosque_reminder_job_fixture_rp197.installation_id AND i.owner_subject=?)`;
const candidateFromJob=j=>({mosqueId:j.mosque_id,date:j.local_date,timezone:j.timezone,releaseId:j.release_id,revisionId:j.revision_id,revisionNo:j.revision_no,
 releaseExpiresAt:j.release_expires_at,revisionDigest:j.revision_digest,prayer:j.prayer,kind:j.kind,localTime:j.local_time,utcInstant:j.utc_instant});

export function createSyntheticReminderJobs({mode,db,issuer,verifySession,verifyRunner,runnerSubject}={}){
 const guard=createSyntheticCandidateRevalidation({mode,db});
 const runnerKey=syntheticSubjectKey(issuer,runnerSubject);
 if(!runnerKey||typeof verifySession!=='function'||typeof verifyRunner!=='function')throw Error('Synthetic session and separate runner fixture required');
 const actor=async(request,verifier)=>{try{const p=await verifier(request);return p?.issuer===issuer?syntheticSubjectKey(issuer,p.subject):null;}catch{return null;}};
 const runner=async request=>(await actor(request,verifyRunner))===runnerKey;
 const query=async(sql,args)=>{
  const r=await db.prepare(sql).bind(...args).all();
  if(r?.success!==true||!Array.isArray(r.results)||r.results.length>2)throw Error('unavailable');
  return r.results;
 };
 const write=async(sql,args)=>{
  const r=await db.prepare(sql).bind(...args).run();
  if(r?.success!==true||![0,1].includes(r.meta?.changes))throw Error('unavailable');
  return r.meta.changes;
 };
 return Object.freeze({
  async admit(request,body){
   if(!exact(body,['installationId','candidate'])||!id(body.installationId)||!body.candidate||typeof body.candidate!=='object'||Array.isArray(body.candidate))return deny('invalid-request');
   const installationId=body.installationId,candidate={...body.candidate};
   const subject=await actor(request,verifySession);if(!subject)return deny('authentication-required');
   const checked=await guard.revalidateCandidate('queue',candidate);if(!checked.ok)return deny(checked.code);
   let acknowledged=false;
   try{await write(ADMIT,[installationId,subject,randomUUID(),checked.eventKey,candidate.mosqueId,candidate.date,candidate.timezone,candidate.releaseId,candidate.revisionId,candidate.revisionNo,candidate.revisionDigest,candidate.releaseExpiresAt,candidate.prayer,candidate.kind,candidate.localTime,candidate.utcInstant]);acknowledged=true;}catch{}
   // Stable receipt only while exact event remains eligible under current owner
   // + permission. An ambiguous write may be recovered; cancelled jobs do not
   // revive on retry. No live enqueue authorization.
   try{
    const rows=await query(RECEIPT,[installationId,subject,checked.eventKey]);
    if(rows.length!==1)return deny(rows.length===0&&acknowledged?'not-eligible-or-conflict':'unavailable');
    const j=rows[0];
    if(!id(j.job_id)||j.event_key!==checked.eventKey||!['pending','rehearsal-claimed'].includes(j.state))return deny('unavailable');
    return output(true,{status:'synthetic-job-recorded',jobId:j.job_id,eventKey:j.event_key,state:j.state});
   }catch{return deny('unavailable');}
  },
  async claimForRehearsal(request,body){
   if(!exact(body,['installationId','jobId'])||!id(body.installationId)||!id(body.jobId))return deny('invalid-request');
   const {installationId,jobId}=body;if(!await runner(request))return deny('runner-required');
   try{
    const rows=await query(READ_JOB,[installationId,jobId]);if(rows.length!==1)return deny('not-eligible-or-conflict');
    const j=rows[0];
    // Rehearsal only, NOT due-time. RP196 queue window is reused; production
    // claim/dispatch needs actual due policy and separate worker identity.
    const checked=await guard.revalidateCandidate('queue',candidateFromJob(j));
    if(!checked.ok||checked.eventKey!==j.event_key)return deny('stale-or-mismatched-candidate');
    const n=await write(CLAIM,[installationId,jobId,j.event_key]);
    return n===1?output(true,{status:'synthetic-rehearsal-claimed',jobId}):deny('not-eligible-or-conflict');
   }catch{return deny('unavailable');}
  },
  async cancelWithdrawn(request,body){
   if(!exact(body,['installationId','jobId'])||!id(body.installationId)||!id(body.jobId))return deny('invalid-request');
   const {installationId,jobId}=body;if(!await runner(request))return deny('runner-required');
   try{
    const n=await write(CANCEL_WITHDRAWN,[installationId,jobId]);
    return n===1?output(true,{status:'synthetic-job-cancelled',jobId}):deny('not-withdrawn-or-not-found');
   }catch{return deny('unavailable');}
  },
  async cancelOwn(request,body){
   if(!exact(body,['installationId','jobId'])||!id(body.installationId)||!id(body.jobId))return deny('invalid-request');
   const {installationId,jobId}=body,subject=await actor(request,verifySession);
   if(!subject)return deny('authentication-required');
   try{
    const n=await write(CANCEL_OWN,[installationId,jobId,subject]);
    return n===1?output(true,{status:'synthetic-job-cancelled',jobId}):deny('not-eligible-or-conflict');
   }catch{return deny('unavailable');}
  }
 });
}
