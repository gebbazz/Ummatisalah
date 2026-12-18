// Synthetic local reference only. No queue, scheduler, push sender, real
// account/device/installation access, publication or runtime route.
import { createStrictSyntheticDelivery } from './rp-195-strict-synthetic-delivery.mjs';
import { createHash } from 'node:crypto';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const dateOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const utcOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===(v.includes('.')?v:v.replace('Z','.000Z'));
const digestOk=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const IDENTITY=['mosqueId','date','timezone','releaseId','revisionId','revisionNo','releaseExpiresAt','revisionDigest'];
const EVENT=[...IDENTITY,'prayer','kind','localTime','utcInstant'];
const DAILY=new Set(['fajr','dhuhr','asr','maghrib','isha']);
const matches=(a,b,keys)=>keys.every(k=>a[k]===b[k]);
const validIdentity=v=>id(v.mosqueId)&&dateOk(v.date)&&id(v.releaseId)&&id(v.revisionId)&&
 Number.isInteger(v.revisionNo)&&v.revisionNo>0&&typeof v.timezone==='string'&&v.timezone.length>0&&v.timezone.length<=80&&
 utcOk(v.releaseExpiresAt)&&digestOk(v.revisionDigest);
const validCandidate=v=>exact(v,EVENT)&&validIdentity(v)&&
 (DAILY.has(v.prayer)&&['adhan','iqamah'].includes(v.kind)||v.prayer==='jumuah'&&['khutbah','iqamah'].includes(v.kind))&&
 typeof v.localTime==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v.localTime)&&utcOk(v.utcInstant);
const deny=code=>Object.freeze({ok:false,code,queueAuthorized:false,dispatchAuthorized:false,publicationAuthorized:false});
const discard=code=>Object.freeze({ok:false,code,disposition:'discard-and-withhold',useCachedTimings:false,publicationAuthorized:false,cachePolicy:'no-store'});
// Conservative synthetic test windows, not approved operational reminder policy.
// Real scheduler must separately implement an authorized installation, lead time,
// due/late delivery window, deduplication, preferences, and current consent.
const WINDOWS=Object.freeze({queue:48*60*60*1000,'pre-dispatch':2*60*1000});
export function evaluateSyntheticCandidateWindow({stage,utcInstant,releaseExpiresAt,now}){
 if(typeof stage!=='string'||!Object.hasOwn(WINDOWS,stage)||!utcOk(utcInstant)||!utcOk(releaseExpiresAt)||!Number.isFinite(now))return 'invalid-window';
 const event=Date.parse(utcInstant),expiry=Date.parse(releaseExpiresAt);
 if(now>=expiry||event>=expiry)return 'expired-or-outside-authority';
 if(event<=now)return 'event-no-longer-future';
 if(event-now>WINDOWS[stage])return 'outside-reference-window';
 return 'within-reference-window';
}

export function createSyntheticCandidateRevalidation(config){
 const readDay=createStrictSyntheticDelivery(config); // synthetic-only config guard
 return Object.freeze({
  async revalidateCandidate(stage,candidate){
   if(typeof stage!=='string'||!Object.hasOwn(WINDOWS,stage)||!validCandidate(candidate))return deny('invalid-request');
   // Copy only validated scalar fields; do not trust later caller mutations.
   const selector=Object.fromEntries(EVENT.map(key=>[key,candidate[key]]));
   // A prior issued candidate is a selector, never authorization. Always
   // re-read the current gated snapshot; no cached timings or legacy fallback.
   const snapshot=await readDay(selector.mosqueId,selector.date);
   if(!snapshot.ok)return deny(snapshot.code);
   const matched=snapshot.unsentPushCandidates.filter(row=>matches(row,selector,EVENT));
   if(matched.length!==1)return deny('stale-or-mismatched-candidate');
   const current=matched[0];
   const now=Date.now();
   const window=evaluateSyntheticCandidateWindow({stage,utcInstant:current.utcInstant,releaseExpiresAt:current.releaseExpiresAt,now});
   if(window!=='within-reference-window')return deny(window);
   // Stable event key helps future deduplication; not a job or durable receipt,
   // and must later be scoped to an authenticated installation + preferences.
   const eventKey=createHash('sha256').update(JSON.stringify(['rp196-synthetic-event',...EVENT.map(k=>current[k])])).digest('hex');
   return Object.freeze({ok:true,status:'synthetic-event-revalidated',stage,eventKey,
    releaseId:current.releaseId,revisionId:current.revisionId,revisionDigest:current.revisionDigest,
    observedAt:new Date(now).toISOString(),queueAuthorized:false,dispatchAuthorized:false,publicationAuthorized:false});
  },
  // The strict synthetic schedule response is no-store. A previously held
  // identity marker may only select a fresh read; old timings never accepted.
  // Connectivity is a hint to withhold, not proof of trust.
  async assessHeldSnapshot(marker,connectivity){
   if(!exact(marker,IDENTITY)||!validIdentity(marker)||!['online','offline'].includes(connectivity))return discard('invalid-request');
   if(connectivity==='offline')return discard('online-verification-required');
   const selector=Object.fromEntries(IDENTITY.map(k=>[k,marker[k]]));
   if(Date.parse(selector.releaseExpiresAt)<=Date.now())return discard('expired-fixture');
   const current=await readDay(selector.mosqueId,selector.date);
   if(!current.ok)return discard(current.code);
   if(!matches(current.canonical,selector,IDENTITY))return discard('stale-snapshot');
   if(Date.parse(current.canonical.releaseExpiresAt)<=Date.now())return discard('expired-fixture');
   return Object.freeze({ok:true,status:'same-current-synthetic-snapshot',disposition:'refresh-from-strict-source',
    useCachedTimings:false,publicationAuthorized:false,cachePolicy:'no-store',releaseId:selector.releaseId,
    revisionId:selector.revisionId,revisionDigest:selector.revisionDigest});
  }
 });
}
