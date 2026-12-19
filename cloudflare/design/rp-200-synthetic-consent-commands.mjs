// Trusted synthetic fixture session only. No production consent/registration,
// device subscription, account recovery or operational reminder authorization.
import {createHash} from 'node:crypto';
import {syntheticSubjectKey} from './rp-190-staging-draft-scope.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const id=v=>typeof v==='string'&&UUID.test(v);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const states=new Set(['not-configured','disabled','not-yet-active','expired','enabled']);
const result=(ok,fields)=>Object.freeze({ok,...fields,queueAuthorized:false,dispatchAuthorized:false,publicationAuthorized:false});
const deny=code=>result(false,{code});
function preferences(v){
 if(!Array.isArray(v)||v.length>12)return null;
 const out=[];
 for(const x of v){
  if(!exact(x,['prayer','kind']))return null;
  const {prayer,kind}=x;
  if(!(['fajr','dhuhr','asr','maghrib','isha'].includes(prayer)&&['adhan','iqamah'].includes(kind)||prayer==='jumuah'&&['khutbah','iqamah'].includes(kind)))return null;
  out.push({prayer,kind});
 }
 out.sort((a,b)=>a.prayer<b.prayer?-1:a.prayer>b.prayer?1:a.kind<b.kind?-1:a.kind>b.kind?1:0);
 if(out.some((x,i)=>i>0&&x.prayer===out[i-1].prayer&&x.kind===out[i-1].kind))return null;
 return out;
}
const READ='SELECT * FROM mosque_reminder_consent_receipt_rp200 WHERE owner_subject=? AND request_id=? LIMIT 2';
const WRITE='INSERT INTO mosque_reminder_consent_command_rp200(owner_subject,request_id,installation_id,request_digest,expected_epoch,enabled,preferences_json) VALUES(?,?,?,?,?,?,?)';
const CURRENT='SELECT * FROM mosque_reminder_consent_current_rp200 WHERE installation_id=? AND owner_subject=? LIMIT 2';
export function createSyntheticConsentCommands({mode,db,issuer,verifySession}={}){
 if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function'||!syntheticSubjectKey(issuer,'probe')||typeof verifySession!=='function')throw Error('Synthetic consent fixture required');
 const actor=async req=>{try{const p=await verifySession(req);return p?.issuer===issuer?syntheticSubjectKey(issuer,p.subject):null;}catch{return null;}};
 const read=async(sql,args)=>{
  const r=await db.prepare(sql).bind(...args).all();
  if(r?.success!==true||!Array.isArray(r.results)||r.results.length>1)throw Error('unavailable');
  return r.results[0]??null;
 };
 const receipt=(row,b,digest)=>{
  if(!row)return null;
  if(row.installation_id!==b.installationId||row.request_digest!==digest)return deny('request-key-conflict');
  const p=preferences(JSON.parse(row.preferences_json));
  if(!p||row.epoch!==b.expectedEpoch+1||row.enabled!==(b.enabled?1:0)||JSON.stringify(p)!==JSON.stringify(b.preferences))throw Error('invalid receipt');
  return result(true,{status:'synthetic-consent-recorded',historical:true,installationId:b.installationId,requestId:b.requestId,epoch:row.epoch,enabled:!!row.enabled,preferences:p,issuedAt:row.issued_at,expiresAt:row.expires_at});
 };
 return Object.freeze({
  async change(request,body){
   if(!exact(body,['installationId','requestId','expectedEpoch','enabled','preferences'])||!id(body.installationId)||!id(body.requestId)||
     !Number.isInteger(body.expectedEpoch)||body.expectedEpoch<0||body.expectedEpoch>=2147483647||typeof body.enabled!=='boolean')return deny('invalid-request');
   const p=preferences(body.preferences);
   if(!p||(body.enabled?p.length===0:p.length!==0))return deny('invalid-request');
   const b={installationId:body.installationId,requestId:body.requestId,expectedEpoch:body.expectedEpoch,enabled:body.enabled,preferences:p};
   const owner=await actor(request);if(!owner)return deny('authentication-required');
   const digest=createHash('sha256').update(JSON.stringify(['rp200-consent',b.installationId,b.expectedEpoch,b.enabled,b.preferences])).digest('hex');
   try{
    const prior=receipt(await read(READ,[owner,b.requestId]),b,digest);if(prior)return prior;
    // Do not interpret a lost acknowledgement or constraint failure as success.
    // Atomic command inserts a durable receipt; exact readback is authoritative.
    let acknowledged=false;
    try{const r=await db.prepare(WRITE).bind(owner,b.requestId,b.installationId,digest,b.expectedEpoch,b.enabled?1:0,JSON.stringify(b.preferences)).run();acknowledged=r?.success===true;}catch{}
    const committed=receipt(await read(READ,[owner,b.requestId]),b,digest);
    return committed??deny(acknowledged?'unavailable':'not-eligible-or-conflict');
   }catch{return deny('unavailable');}
  },
  async inspectOwn(request,body){
   if(!exact(body,['installationId'])||!id(body.installationId))return deny('invalid-request');
   const installationId=body.installationId,owner=await actor(request);if(!owner)return deny('authentication-required');
   try{
    const row=await read(CURRENT,[installationId,owner]);if(!row)return deny('installation-not-found');
    const p=preferences(JSON.parse(row.preferences_json));
    if(!p||!states.has(row.consent_state)||!Number.isSafeInteger(row.epoch)||row.epoch<0)throw Error('invalid state');
    return result(true,{status:'synthetic-consent-state',installationId,epoch:row.epoch,consentState:row.consent_state,preferences:p,issuedAt:row.issued_at,expiresAt:row.expires_at});
   }catch{return deny('unavailable');}
  }
 });
}
