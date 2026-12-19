// Read-only synthetic reference. No publication, actual release, network
// endpoints, live login or real authority. No timing output even on success.
import { normalizeTimetable } from './rp-185-timetable-revisions.mjs';
import { scheduleRevisionDigest } from './rp-186-schedule-delivery.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const dateOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const deny=code=>({ok:false,code,publicationAuthorized:false});
const validRow=(row,mosqueId,revisionId,date)=>{
 if(row.mosque_id!==mosqueId||row.revision_id!==revisionId)return false;
 const timetable=normalizeTimetable({timezone:row.timezone,validFrom:row.valid_from,validThrough:row.valid_through,days:JSON.parse(row.schedule_json)});
 return !!timetable&&timetable.days.some(d=>d.date===date)&&scheduleRevisionDigest(mosqueId,revisionId,timetable)===row.revision_digest;
};
export function createSyntheticReleaseReadiness({mode,db}={}){
 if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function')throw new Error('Synthetic local fixture binding required');
 const rows=async(sql,args)=>{
  const result=await db.prepare(sql).bind(...args).all();
  if(result?.success!==true||!Array.isArray(result.results)||result.results.length>2)throw Error('unavailable');
  return result.results;
 };
 return Object.freeze({
  async inspectReadiness(mosqueId,revisionId,date){
   if(!id(mosqueId)||!id(revisionId)||!dateOk(date))return deny('invalid-request');
   try{
    const result=await rows(`SELECT * FROM mosque_release_readiness_rp194 WHERE mosque_id=? AND revision_id=? LIMIT 2`,[mosqueId,revisionId]);
    if(result.length!==1)return deny(result.length?'ambiguous-evidence':'not-ready');
    const r=result[0];
    if(!dateOk(r.source_from)||!dateOk(r.source_through)||date<r.source_from||date>r.source_through||!validRow(r,mosqueId,revisionId,date))return deny('invalid-evidence-or-coverage');
    return {ok:true,mosqueId,revisionId,date,status:'ready-for-separate-release-review',publicationAuthorized:false};
   }catch{return deny('unavailable');}
  },
  async inspectFixture(mosqueId,date){
   if(!id(mosqueId)||!dateOk(date))return deny('invalid-request');
   try{
    const result=await rows(`SELECT * FROM mosque_release_fixture_gate_rp194 WHERE mosque_id=? AND release_from<=? AND release_through>=? LIMIT 2`,[mosqueId,date,date]);
    if(result.length!==1)return deny(result.length?'conflicting-fixtures':'no-eligible-fixture');
    const r=result[0];
    if(!id(r.release_id)||!id(r.revision_id)||!dateOk(r.release_from)||!dateOk(r.release_through)||date<r.release_from||date>r.release_through||
      !dateOk(r.source_from)||!dateOk(r.source_through)||r.release_from<r.source_from||r.release_through>r.source_through||
      r.timezone!==r.canonical_timezone||!validRow(r,mosqueId,r.revision_id,date))return deny('invalid-fixture');
    return {ok:true,mosqueId,revisionId:r.revision_id,releaseId:r.release_id,date,status:'synthetic-fixture-eligible-not-published',publicationAuthorized:false};
   }catch{return deny('unavailable');}
  }
 });
}
