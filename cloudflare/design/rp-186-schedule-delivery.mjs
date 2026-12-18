// Isolated Node/SQLite READ reference. No publication function or network route.
// Server owns db, verified release registry, clock and timezone data. A fixture
// release reference is not evidence of real owner approval. Do not deploy.
import { createHash } from 'node:crypto';
import { normalizeTimetable } from './rp-185-timetable-revisions.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const PRAYERS=['fajr','dhuhr','asr','maghrib','isha'];
const minute=60000,dayMs=86400000;
const deny=code=>({ok:false,code});
function utcTimestamp(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value))return false;
  const ms=Date.parse(value);
  return Number.isFinite(ms)&&new Date(ms).toISOString()===(value.includes('.')?value:value.replace('Z','.000Z'));
}
function dateMs(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return NaN;
  const d=new Date(date+'T00:00:00Z');
  return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===date?d.getTime():NaN;
}
// Bind canonical mosque, exact revision, timezone, full coverage and all times.
// Digest detects mismatch in the trusted reference store; it is not a signature
// or proof of approval and must never be trusted from a browser.
export function scheduleRevisionDigest(mosqueId,revisionId,timetable){
  const normalized=normalizeTimetable(timetable);
  if(!UUID.test(mosqueId)||!UUID.test(revisionId)||!normalized)return null;
  return createHash('sha256').update(JSON.stringify([mosqueId,revisionId,normalized])).digest('hex');
}
function localInstants(date,timezone,wallTimes){
  const base=dateMs(date);
  // Reference supports modern, minute-resolution times only. Scan UTC minute
  // candidates across a conservative +/-24h bound for the target local date.
  // Every requested wall time must map to exactly one instant. Never guess a
  // DST fold, shift a nonexistent time, or apply a generic midnight rollover.
  if(!Number.isFinite(base)||date<'2000-01-01'||date>'2099-12-31')return null;
  const format=new Intl.DateTimeFormat('en-GB',{timeZone:timezone,calendar:'gregory',numberingSystem:'latn',
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const matches=new Map([...new Set(wallTimes)].map(w=>[w,[]]));
  for(let ms=base-dayMs;ms<base+2*dayMs;ms+=minute){
    const parts=Object.fromEntries(format.formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
    if(`${parts.year}-${parts.month}-${parts.day}`!==date||parts.second!=='00')continue;
    const wall=`${parts.hour}:${parts.minute}`;
    if(matches.has(wall))matches.get(wall).push(ms);
  }
  if([...matches.values()].some(list=>list.length!==1))return null;
  return new Map([...matches].map(([wall,list])=>[wall,new Date(list[0]).toISOString()]));
}
function deepFreeze(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const v of Object.values(value))deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

// Return one exact authorized, non-conflicting revision/day or no source.
// This fixture adapter has no write path. The production embedded Al-Iman
// schedule and existing calculated fallback are not altered or called here.
export function readCanonicalDay(db,mosqueId,date){
  if(typeof mosqueId!=='string'||!UUID.test(mosqueId)||!Number.isFinite(dateMs(date)))return deny('invalid-request');
  try{
    if(db.prepare('SELECT 1 FROM mosque_delivery_protected_identity WHERE mosque_id=?').get(mosqueId))return deny('protected-local-timetable');
    const rows=db.prepare(`SELECT * FROM mosque_delivery_release_candidate
      WHERE mosque_id=? AND release_from<=? AND release_through>=? ORDER BY release_id`).all(mosqueId,date,date);
    if(rows.length===0)return deny('no-authoritative-release');
    if(rows.length!==1)return deny('conflicting-releases');
    return projectCanonicalDayFromFixtureRow(rows[0],mosqueId,date);
  }catch{return deny('unavailable');}
}

// Pure projection of one already-selected trusted fixture row. This is NOT a
// release authority. The strict RP195 reader calls it only after one gated
// snapshot. Keep the legacy RP186 read isolated, never use as fallback.
export function projectCanonicalDayFromFixtureRow(r,mosqueId,date){
  if(!r||typeof mosqueId!=='string'||!UUID.test(mosqueId)||!Number.isFinite(dateMs(date))||
    r.mosque_id!==mosqueId||typeof r.revision_id!=='string'||!UUID.test(r.revision_id))return deny('invalid-release');
  try{
    if(!UUID.test(r.release_id)||!Number.isInteger(r.revision_no)||r.revision_no<1||
       !Number.isFinite(dateMs(r.release_from))||!Number.isFinite(dateMs(r.release_through))||r.release_from>r.release_through||
       r.timezone!==r.canonical_timezone||!utcTimestamp(r.released_at)||!utcTimestamp(r.expires_at))return deny('invalid-release');
    const timetable=normalizeTimetable({timezone:r.timezone,validFrom:r.valid_from,validThrough:r.valid_through,days:JSON.parse(r.schedule_json)});
    if(!timetable||scheduleRevisionDigest(mosqueId,r.revision_id,timetable)!==r.revision_digest)return deny('invalid-release');
    const day=timetable.days.find(d=>d.date===date);
    if(!day)return deny('invalid-release');
    const wall=[day.sunrise,...PRAYERS.flatMap(p=>[day.prayers[p].adhan,day.prayers[p].iqamah]).filter(v=>v!==null)];
    if(day.jumuah)wall.push(day.jumuah.khutbah,...(day.jumuah.iqamah!==null?[day.jumuah.iqamah]:[]));
    const instants=localInstants(date,timetable.timezone,wall);
    if(!instants)return deny('requires-time-review');
    const slot=v=>v===null?null:{localTime:v,utcInstant:instants.get(v)};
    const prayers=Object.fromEntries(PRAYERS.map(p=>[p,{adhan:slot(day.prayers[p].adhan),iqamah:slot(day.prayers[p].iqamah)}]));
    const jumuah=day.jumuah?{khutbah:slot(day.jumuah.khutbah),iqamah:slot(day.jumuah.iqamah)}:null;
    const canonical={mosqueId,date,timezone:r.timezone,releaseId:r.release_id,revisionId:r.revision_id,revisionNo:r.revision_no,
      releaseExpiresAt:r.expires_at,prayers,sunrise:slot(day.sunrise),jumuah};
    // Derivations share one immutable result, not separate DB calls/caches.
    const identity={mosqueId,date,timezone:r.timezone,releaseId:r.release_id,revisionId:r.revision_id,revisionNo:r.revision_no,releaseExpiresAt:r.expires_at};
    const display={...identity,prayers,sunrise:canonical.sunrise,jumuah};
    const exportRows=PRAYERS.map(p=>({...identity,prayer:p,adhan:prayers[p].adhan,iqamah:prayers[p].iqamah}));
    exportRows.push({...identity,prayer:'sunrise',adhan:null,iqamah:null,sunrise:canonical.sunrise});
    if(jumuah)exportRows.push({...identity,prayer:'jumuah',adhan:null,khutbah:jumuah.khutbah,iqamah:jumuah.iqamah});
    const candidate=(prayer,kind,event)=>event!==null&&Date.parse(event.utcInstant)<Date.parse(r.expires_at)
      ? {...identity,prayer,kind,...event}:null;
    const pushCandidates=PRAYERS.flatMap(p=>['adhan','iqamah'].map(k=>candidate(p,k,prayers[p][k]))).filter(Boolean);
    if(jumuah)pushCandidates.push(...['khutbah','iqamah'].map(k=>candidate('jumuah',k,jumuah[k])).filter(Boolean));
    // Candidates only. No job/notification send. Scheduler must re-resolve
    // authoritative release immediately before queueing/dispatch, enforce
    // preferences, expiry/time horizon and cancellation/revision idempotency.
    return deepFreeze({ok:true,status:'reference-authoritative-release',canonical,display,exportRows,pushCandidates});
  }catch{return deny('unavailable');}
}
