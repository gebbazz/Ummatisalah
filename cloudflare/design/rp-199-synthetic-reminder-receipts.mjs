// Synthetic historical receipt and owner lifecycle projection. No real send,
// no public route, no enrollment, and no permission implied by a receipt.
import {createSyntheticReminderLeases} from './rp-198-synthetic-reminder-leases.mjs';
import {syntheticSubjectKey} from './rp-190-staging-draft-scope.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x)&&id(v[x]));
const result=(ok,fields)=>Object.freeze({ok,...fields,queueAuthorized:false,dispatchAuthorized:false,publicationAuthorized:false});
const deny=code=>result(false,{code});
const RECEIPT='SELECT job_id,lease_id,attempt_no FROM mosque_reminder_completion_receipt_rp199 WHERE installation_id=? AND job_id=? AND lease_id=? AND runner_key=? LIMIT 2';
const LIFECYCLE='SELECT lifecycle FROM mosque_reminder_lifecycle_rp199 WHERE installation_id=? AND job_id=? AND owner_subject=? LIMIT 2';
const STATES=new Set(['rehearsal-completed','cancelled','legacy-rehearsal-claimed','ineligible','clock-unavailable','virtual-window-closed','leased','recoverable','due','awaiting-due']);
export function createSyntheticReminderReceipts({mode,db,issuer,verifyRunner,runnerSubject,verifySession}={}){
 const leases=createSyntheticReminderLeases({mode,db,issuer,verifyRunner,runnerSubject});
 const runnerKey=syntheticSubjectKey(issuer,runnerSubject);
 if(typeof verifySession!=='function')throw Error('Synthetic owner verifier required');
 const actor=async(req,verifier)=>{try{const p=await verifier(req);return p?.issuer===issuer?syntheticSubjectKey(issuer,p.subject):null;}catch{return null;}};
 const read=async(sql,args)=>{
  const r=await db.prepare(sql).bind(...args).all();
  if(r?.success!==true||!Array.isArray(r.results)||r.results.length>1)throw Error('unavailable or ambiguous');
  return r.results[0]??null;
 };
 const receipt=async b=>{
  const row=await read(RECEIPT,[b.installationId,b.jobId,b.leaseId,runnerKey]);
  if(!row)return null;
  if(row.job_id!==b.jobId||row.lease_id!==b.leaseId||!Number.isSafeInteger(row.attempt_no)||row.attempt_no<1)throw Error('invalid receipt');
  return result(true,{status:'synthetic-rehearsal-completed',jobId:row.job_id,leaseId:row.lease_id,attemptNo:row.attempt_no,historical:true});
 };
 return Object.freeze({
  async completeRehearsal(request,body){
   if(!exact(body,['installationId','jobId','leaseId']))return deny('invalid-request');
   const b={...body};
   if(await actor(request,verifyRunner)!==runnerKey)return deny('runner-required');
   try{
    const existing=await receipt(b);
    if(existing)return existing; // exact authorized retry, no second write.
    const attempt=await leases.completeRehearsal(request,b);
    // Even if the write acknowledgement was lost or a concurrent identical
    // completion won, return only a durable, exact, reconciled history record.
    const committed=await receipt(b);
    return committed??deny(attempt.ok?'unavailable':attempt.code);
   }catch{return deny('unavailable');}
  },
  async getReceipt(request,body){
   if(!exact(body,['installationId','jobId','leaseId']))return deny('invalid-request');
   const b={...body};
   if(await actor(request,verifyRunner)!==runnerKey)return deny('runner-required');
   try{return await receipt(b)??deny('receipt-not-found');}catch{return deny('unavailable');}
  },
  async inspectOwn(request,body){
   if(!exact(body,['installationId','jobId']))return deny('invalid-request');
   const b={...body},owner=await actor(request,verifySession);
   if(!owner)return deny('authentication-required');
   try{
    const row=await read(LIFECYCLE,[b.installationId,b.jobId,owner]);
    if(!row)return deny('job-not-found');
    if(!STATES.has(row.lifecycle))return deny('unavailable');
    return result(true,{status:'synthetic-lifecycle',jobId:b.jobId,lifecycle:row.lifecycle});
   }catch{return deny('unavailable');}
  }
 });
}
