// Synthetic-local reference only. Async D1-shaped binding, no live route or
// actual token verification. Each mutation uses one conditional SQL statement,
// with RP191 overlay triggers for defense in depth. No pre-read grant shortcut.
import { randomUUID } from 'node:crypto';
import { normalizeTimetable } from './rp-185-timetable-revisions.mjs';
import { syntheticSubjectKey } from './rp-190-staging-draft-scope.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const only=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const deny=code=>({ok:false,code});
const APPEND=`INSERT INTO mosque_timetable_revision
 (revision_id,series_id,revision_no,predecessor_id,timezone,valid_from,valid_through,schedule_json,created_at)
 SELECT ?,s.series_id,p.revision_no+1,p.revision_id,i.timezone,?,?,?,strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM mosque_timetable_series s JOIN mosque_identity i ON i.id=s.mosque_id
 JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
 JOIN mosque_timetable_revision p ON p.series_id=s.series_id
 WHERE s.series_id=? AND s.mosque_id=? AND s.owner_subject=? AND i.timezone=?
 AND p.revision_id=? AND NOT EXISTS (SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=s.series_id AND n.revision_no>p.revision_no)`;
const SUBMIT=`INSERT INTO mosque_timetable_submission (revision_id,submitter_subject,submitted_at)
 SELECT r.revision_id,s.owner_subject,strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM mosque_timetable_revision r JOIN mosque_timetable_series s USING(series_id)
 JOIN mosque_draft_write_scope_rp191 a ON a.mosque_id=s.mosque_id AND a.subject_id=s.owner_subject
 WHERE r.revision_id=? AND s.mosque_id=? AND s.owner_subject=?
 AND NOT EXISTS (SELECT 1 FROM mosque_timetable_revision n WHERE n.series_id=s.series_id AND n.revision_no>r.revision_no)
 AND NOT EXISTS (SELECT 1 FROM mosque_timetable_submission u WHERE u.revision_id=r.revision_id)`;

export function createSyntheticAtomicDraftWrites({mode,db,issuer,verifySession}={}){
 if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function'||
    !syntheticSubjectKey(issuer,'probe')||typeof verifySession!=='function')
  throw new Error('Synthetic issuer, local fixture binding and verifier required');
 const actor=async request=>{
  try{const p=await verifySession(request);return p?.issuer===issuer?syntheticSubjectKey(issuer,p.subject):null;}
  catch{return null;}
 };
 const write=async(sql,args)=>{
  try{
   const result=await db.prepare(sql).bind(...args).run();
   if(result?.success!==true||!Number.isInteger(result.meta?.changes))return deny('unavailable');
   if(result.meta.changes===0)return deny('not-eligible-or-conflict');
   if(result.meta.changes!==1)return deny('unavailable');
   return {ok:true};
  }catch{return deny('unavailable');}
 };
 return Object.freeze({
  // Existing exact series only: initial series/first revision creation remains
  // a separate future atomic multi-write design for this async adapter.
  async appendDraft(request,body){
   if(!only(body,['mosqueId','seriesId','predecessorId','timetable'])||!id(body.mosqueId)||!id(body.seriesId)||!id(body.predecessorId))return deny('invalid-request');
   const {mosqueId,seriesId,predecessorId}=body;
   const timetable=normalizeTimetable(body.timetable);
   if(!timetable)return deny('invalid-timetable');
   const subject=await actor(request);if(!subject)return deny('authentication-required');
   const revisionId=randomUUID();
   const result=await write(APPEND,[revisionId,timetable.validFrom,timetable.validThrough,JSON.stringify(timetable.days),
     seriesId,mosqueId,subject,timetable.timezone,predecessorId]);
   return result.ok?{ok:true,revisionId,seriesId,status:'draft'}:result;
  },
  async submitDraft(request,body){
   if(!only(body,['mosqueId','revisionId'])||!id(body.mosqueId)||!id(body.revisionId))return deny('invalid-request');
   const {mosqueId,revisionId}=body;
   const subject=await actor(request);if(!subject)return deny('authentication-required');
   const result=await write(SUBMIT,[revisionId,mosqueId,subject]);
   return result.ok?{ok:true,revisionId,status:'pending-review'}:result;
  }
 });
}
