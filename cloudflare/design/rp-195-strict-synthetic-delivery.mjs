// Synthetic local reference only: one strict gated DB snapshot, no publication,
// production route, actual evidence authentication, cache or notification send.
// No timing values returned if the strict gate or projection fails.
import { projectCanonicalDayFromFixtureRow } from './rp-186-schedule-delivery.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const dateOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const deny=code=>Object.freeze({ok:false,code,publicationAuthorized:false,cachePolicy:'no-store'});
function freeze(v){
 if(v&&typeof v==='object'&&!Object.isFrozen(v)){
  for(const child of Object.values(v))freeze(child);
  Object.freeze(v);
 }
 return v;
}
const SQL=`SELECT * FROM mosque_release_fixture_gate_rp194
 WHERE mosque_id=? AND release_from<=? AND release_through>=? LIMIT 2`;

export function createStrictSyntheticDelivery({mode,db}={}){
 if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function')throw new Error('Synthetic local fixture binding required');
 return async function readDay(mosqueId,date){
  if(!id(mosqueId)||!dateOk(date))return deny('invalid-request');
  try{
   // The RP194 view resolves current trust, protection, exact identity,
   // evidence/attestation, expiry and authority in this single SQL statement.
   // Never re-read via legacy RP186 reader or use cached/client-supplied row.
   const result=await db.prepare(SQL).bind(mosqueId,date,date).all();
   if(result?.success!==true||!Array.isArray(result.results)||result.results.length>2)return deny('unavailable');
   const rows=result.results;
   if(rows.length!==1)return deny(rows.length?'conflicting-fixtures':'no-eligible-fixture');
   const r=rows[0];
   if(!r||r.mosque_id!==mosqueId||!id(r.release_id)||!id(r.revision_id)||
    !dateOk(r.release_from)||!dateOk(r.release_through)||date<r.release_from||date>r.release_through||
    !dateOk(r.source_from)||!dateOk(r.source_through)||r.release_from<r.source_from||r.release_through>r.source_through||
    r.timezone!==r.canonical_timezone||typeof r.revision_digest!=='string'||!/^[0-9a-f]{64}$/.test(r.revision_digest)||
    !Number.isFinite(Date.parse(r.released_at))||!Number.isFinite(Date.parse(r.expires_at))||
    Date.parse(r.released_at)>Date.now()||Date.parse(r.expires_at)<=Date.now())return deny('invalid-fixture');
   const p=projectCanonicalDayFromFixtureRow(r,mosqueId,date);
   if(!p.ok)return deny(p.code);
   // Recheck trusted-clock expiry after the potentially expensive calculation.
   // This is a snapshot, not a guarantee against a revocation after the SELECT;
   // every consumer must re-resolve before future use/queue/dispatch.
   const now=Date.now();
   if(Date.parse(r.expires_at)<=now)return deny('expired-fixture');
   const identity={revisionDigest:r.revision_digest};
   return freeze({ok:true,status:'synthetic-strict-snapshot',publicationAuthorized:false,cachePolicy:'no-store',
    observedAt:new Date(now).toISOString(),canonical:{...p.canonical,...identity},display:{...p.display,...identity},
    exportRows:p.exportRows.map(row=>({...row,...identity})),
    unsentPushCandidates:p.pushCandidates.filter(row=>Date.parse(row.utcInstant)>now).map(row=>({...row,...identity}))});
  }catch{return deny('unavailable');}
 };
}

// In-process Request/Response only. Never mount as a deployed route.
export function createStrictSyntheticScheduleHandler(config){
 const readDay=createStrictSyntheticDelivery(config);
 const response=(status,value,extra={})=>new Response(JSON.stringify({mode:'synthetic-local-reference',...value}),{
  status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...extra}});
 return async request=>{
  if(!(request instanceof Request))return response(400,deny('invalid-request'));
  const url=new URL(request.url);
  if(url.origin!=='http://localhost'||url.pathname!=='/reference/strict-schedule')return response(404,deny('not-found'));
  if(request.method!=='GET')return response(405,deny('method-not-allowed'),{allow:'GET'});
  const params=url.searchParams;
  if([...params.keys()].length!==2||params.getAll('mosqueId').length!==1||params.getAll('date').length!==1)return response(400,deny('invalid-request'));
  const result=await readDay(params.get('mosqueId'),params.get('date'));
  return response(result.ok?200:result.code==='invalid-request'?400:result.code==='unavailable'?503:422,result);
 };
}
