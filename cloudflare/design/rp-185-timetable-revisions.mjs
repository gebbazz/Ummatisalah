// Isolated Node/SQLite reference, not imported by Worker or frontend.
// The authentication adapter must be server-owned, cryptographically verified,
// issuer-bound, and enforce current session/MFA policy. No public route exists.
import { randomUUID } from 'node:crypto';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const PRAYERS=['fajr','dhuhr','asr','maghrib','isha'];
const id=value=>typeof value==='string'&&UUID.test(value);
const time=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const only=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const shortText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max&&!/[\u0000-\u001f\u007f]/.test(v)?v.trim():null;
function dateMs(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN;
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date.getTime():NaN;
}
const iso=ms=>new Date(ms).toISOString().slice(0,10);
const dayMs=86400000;

// Deliberately same-local-calendar-day contract, not a universal polar/overnight model.
// No inference: a missing Iqamah must be explicit null. Never compute times here.
export function normalizeTimetable(value){
  if(!only(value,['timezone','validFrom','validThrough','days'])||typeof value.timezone!=='string'||value.timezone.length>80)return null;
  try { new Intl.DateTimeFormat('en',{timeZone:value.timezone}); } catch { return null; }
  const start=dateMs(value.validFrom),end=dateMs(value.validThrough);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||(end-start)/dayMs>=366||!Array.isArray(value.days)||value.days.length!==(end-start)/dayMs+1)return null;
  const days=[];
  for(let i=0;i<value.days.length;i++){
    const d=value.days[i],date=iso(start+i*dayMs);
    if(!only(d,['date','sunrise','prayers','jumuah'])||d.date!==date||!time(d.sunrise)||!only(d.prayers,PRAYERS))return null;
    const prayers={};
    for(const p of PRAYERS){
      const slot=d.prayers[p];
      if(!only(slot,['adhan','iqamah'])||!time(slot.adhan)||(slot.iqamah!==null&&(!time(slot.iqamah)||slot.iqamah<slot.adhan)))return null;
      prayers[p]={adhan:slot.adhan,iqamah:slot.iqamah};
    }
    // Strict same-day chronology. Cross-midnight/high-latitude special cases need explicit future day offsets and review.
    const order=[prayers.fajr.adhan,d.sunrise,prayers.dhuhr.adhan,prayers.asr.adhan,prayers.maghrib.adhan,prayers.isha.adhan];
    if(order.some((v,j)=>j>0&&v<order[j-1]))return null;
    let jumuah=null;
    if(d.jumuah!==null){
      if(new Date(start+i*dayMs).getUTCDay()!==5||!only(d.jumuah,['khutbah','iqamah'])||!time(d.jumuah.khutbah)||
          (d.jumuah.iqamah!==null&&(!time(d.jumuah.iqamah)||d.jumuah.iqamah<d.jumuah.khutbah)))return null;
      jumuah={khutbah:d.jumuah.khutbah,iqamah:d.jumuah.iqamah};
    }
    days.push({date,sunrise:d.sunrise,prayers,jumuah});
  }
  return {timezone:value.timezone,validFrom:value.validFrom,validThrough:value.validThrough,days};
}

async function actor(request,deps){
  try{
    const p=await deps.authenticate(request);
    return p&&shortText(p.subjectId,512)===p.subjectId?p.subjectId:null;
  }catch{return null;}
}
const deny=code=>({ok:false,code});
const get=(db,q,...a)=>db.prepare(q).get(...a);
const run=(db,q,...a)=>db.prepare(q).run(...a);
const now=()=>new Date().toISOString();
function atomic(db,operation){
  let tx=false;
  try{
    db.exec('BEGIN IMMEDIATE');tx=true;
    const r=operation();
    db.exec(r.ok?'COMMIT':'ROLLBACK');tx=false;return r;
  }catch{
    if(tx)try{db.exec('ROLLBACK');}catch{}
    return deny('unavailable');
  }
}
function active(db,subject,mosque){
  return Boolean(get(db,"SELECT 1 FROM mosque_active_admin_scope WHERE subject_id=? AND mosque_id=? AND role IN ('schedule-editor','mosque-admin')",subject,mosque));
}
function latest(db,series){
  return get(db,'SELECT * FROM mosque_timetable_revision WHERE series_id=? ORDER BY revision_no DESC LIMIT 1',series);
}

// New series: null seriesId and predecessorId. New revision: both exact current IDs.
// The owner has to possess active exact mosque scope at every mutation.
export async function saveTimetableDraft(request,body,deps){
  if(!only(body,['mosqueId','seriesId','predecessorId','timetable'])||!id(body.mosqueId)||
    !((body.seriesId===null&&body.predecessorId===null)||(id(body.seriesId)&&id(body.predecessorId))))return deny('invalid-request');
  const timetable=normalizeTimetable(body.timetable);
  if(!timetable)return deny('invalid-timetable');
  const subject=await actor(request,deps);if(!subject)return deny('authentication-required');
  const db=deps.db;
  return atomic(db,()=>{
    if(!active(db,subject,body.mosqueId))return deny('scope-required');
    const mosque=get(db,'SELECT timezone FROM mosque_identity WHERE id=?',body.mosqueId);
    if(!mosque||mosque.timezone!==timetable.timezone)return deny('timezone-mismatch');
    let seriesId=body.seriesId,revisionNo=1;
    if(seriesId){
      const series=get(db,'SELECT * FROM mosque_timetable_series WHERE series_id=? AND mosque_id=? AND owner_subject=?',seriesId,body.mosqueId,subject);
      if(!series)return deny('not-found');
      const previous=latest(db,seriesId);
      if(!previous||previous.revision_id!==body.predecessorId)return deny('revision-conflict');
      revisionNo=previous.revision_no+1;
    }else{
      seriesId=randomUUID();
      run(db,'INSERT INTO mosque_timetable_series VALUES(?,?,?,?)',seriesId,body.mosqueId,subject,now());
    }
    const revisionId=randomUUID();
    run(db,'INSERT INTO mosque_timetable_revision VALUES(?,?,?,?,?,?,?,?,?)',revisionId,seriesId,revisionNo,body.predecessorId,
      timetable.timezone,timetable.validFrom,timetable.validThrough,JSON.stringify(timetable.days),now());
    return {ok:true,seriesId,revisionId,revisionNo,status:'draft'};
  });
}
export async function submitTimetableDraft(request,revisionId,deps){
  if(!id(revisionId))return deny('invalid-request');
  const subject=await actor(request,deps);if(!subject)return deny('authentication-required');
  const db=deps.db;
  return atomic(db,()=>{
    const status=get(db,'SELECT * FROM mosque_timetable_revision_status WHERE revision_id=? AND owner_subject=?',revisionId,subject);
    if(!status)return deny('not-found');
    if(!active(db,subject,status.mosque_id))return deny('scope-required');
    if(status.status!=='draft')return deny('revision-not-draft');
    run(db,'INSERT INTO mosque_timetable_submission VALUES(?,?,?)',revisionId,subject,now());
    return {ok:true,revisionId,status:'pending-review'};
  });
}

// Reviewer is independently provisioned; evidence reference must be resolved by a
// separate trusted review service. No client-provided evidence verdict is trusted.
// Review approval records a decision only. There is no publication API.
export async function reviewTimetableDraft(request,body,deps){
  if(!only(body,['revisionId','outcome','reason'])||!id(body.revisionId)||!['approved','rejected'].includes(body.outcome)||!shortText(body.reason,500))return deny('invalid-request');
  const subject=await actor(request,deps);if(!subject)return deny('authentication-required');
  // Pre-check reviewer before resolving private case evidence; recheck in transaction.
  const db=deps.db;
  let evidence;
  try{
    const reviewer=get(db,'SELECT 1 FROM mosque_platform_reviewer WHERE subject_id=? AND revoked_at IS NULL',subject);
    const target=get(db,'SELECT * FROM mosque_timetable_revision_status WHERE revision_id=?',body.revisionId);
    if(!reviewer||!target||target.owner_subject===subject)return deny('reviewer-required');
    if(target.status!=='pending-review')return deny('revision-not-pending');
    if(!active(db,target.owner_subject,target.mosque_id))return deny('scope-required');
    // Resolver must be trusted, outcome-specific and bind exact immutable revision.
    evidence=await deps.resolveReviewEvidence(subject,body.revisionId,body.outcome);
    if(!evidence||evidence.reviewerSubject!==subject||evidence.revisionId!==body.revisionId||
      evidence.outcome!==body.outcome||!shortText(evidence.caseRef,512))return deny('review-evidence-required');
  }catch{return deny('unavailable');}
  return atomic(db,()=>{
    const reviewer=get(db,'SELECT 1 FROM mosque_platform_reviewer WHERE subject_id=? AND revoked_at IS NULL',subject);
    const target=get(db,'SELECT * FROM mosque_timetable_revision_status WHERE revision_id=?',body.revisionId);
    if(!reviewer||!target||target.owner_subject===subject)return deny('reviewer-required');
    if(target.status!=='pending-review')return deny('revision-not-pending');
    if(!active(db,target.owner_subject,target.mosque_id))return deny('scope-required');
    run(db,'INSERT INTO mosque_timetable_review VALUES(?,?,?,?,?,?)',body.revisionId,subject,body.outcome,evidence.caseRef,body.reason.trim(),now());
    return {ok:true,revisionId:body.revisionId,status:body.outcome==='approved'?'review-approved-unpublished':'review-rejected'};
  });
}
