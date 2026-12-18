'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { webcrypto } = require('node:crypto');
const app = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const tokenKey = 'ummahsalah_push_installation_token_v1';
const optOutKey = 'ummahsalah_push_opt_out_v1';
const token = 'A'.repeat(43);
const source = app.slice(app.indexOf('    const PUSH_BACKEND_BASE_URL'), app.indexOf('    function updateBrowserNotificationStatus()'));
function fixture({ retained = true, subscribed = true, permission = 'granted', optedOut = false, configFailure = false, scheduleMissing = false, subscribeFailure = false, unsubscribeFailure = false, registrationGate = null } = {}) {
  const data = new Map();
  if (retained) data.set(tokenKey, token);
  if (optedOut) data.set(optOutKey, '1');
  const calls = [];
  const dom = new Map(['background-push-status','enable-background-push-btn','disable-background-push-btn'].map(id=>[id,{textContent:'',disabled:false}]));
  const counts = { subscribe:0, unsubscribe:0, permission:0 };
  const notification = { permission, requestPermission: async () => { counts.permission++; notification.permission='granted'; return 'granted'; } };
  let current = null, serial = 0;
  const createSub = () => ({ toJSON: () => ({ endpoint: 'https://example.invalid/push/'+serial, keys:{p256dh:'fake',auth:'fake'} }), unsubscribe:async()=>{counts.unsubscribe++;current=null;return true;} });
  if (subscribed) current=createSub();
  const api = async (url, opts) => {
    const route = new URL(url).pathname.split('/').pop();
    const body = opts.body ? JSON.parse(opts.body):null;
    calls.push({route,body});
    const response=(obj,status=200)=>({ok:status<300,status,json:async()=>obj});
    if (route==='push-config') return configFailure?response({error:'offline'},503):response({vapidPublicKey:'AA'});
    if (route==='push-subscriptions') {
      if (body.action==='subscribe' && registrationGate) await registrationGate;
      if (body.action==='unsubscribe' && unsubscribeFailure) return response({error:'offline'},503);
      return response({ok:true,subscribed:body.action==='subscribe'});
    }
    if (route==='schedule-prayer-reminders') {
      if (scheduleMissing) {scheduleMissing=false;return response({error:'Installation is not subscribed'},404);}
      return response({ok:true,scheduled:body.reminders.length});
    }
    throw new Error('Unexpected mocked route');
  };
  const mosque={id:'official-iman',name:'Masjid Al-Iman',tz:'Europe/Copenhagen',scheduleVerified:true};
  const c={URL, AbortController, Date, Intl, JSON, Number, Math, Array, Uint8Array, crypto:webcrypto,btoa,atob,Notification:notification,
    window:{Notification:notification,PushManager:function(){},isSecureContext:true},
    navigator:{serviceWorker:{ready:Promise.resolve({pushManager:{getSubscription:async()=>current,subscribe:async()=>{counts.subscribe++;if(subscribeFailure) throw new Error('user gesture required');serial++;current=createSub();return current;}}})}},
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
    document:{getElementById:id=>dom.get(id)},fetch:api,setTimeout,clearTimeout,showToast:()=>{},
    state:{prayerAlerts:{Fajr:true,Dhuhr:true,Asr:true,Maghrib:true,Isha:true,Jumuah:false},alertLead:'0'},
    getSelectedMosque:()=>mosque,getDenmarkNowParts:()=>({iso:new Date().toISOString().slice(0,10)}),
    addDaysIso:(iso,n)=>new Date(Date.parse(iso+'T12:00:00Z')+n*86400000).toISOString().slice(0,10),
    getPrayerScheduleForDate:()=>({adhan:{Fajr:360,Dhuhr:720,Asr:900,Maghrib:1080,Isha:1200},iqamah:{}}),hhmmToMins:()=>0
  };
  vm.createContext(c);vm.runInContext(source,c);
  return {c,data,calls,counts,dom,notification,lose:()=>{current=null;},restoreNetwork:()=>{unsubscribeFailure=false;},status:()=>dom.get('background-push-status').textContent};
}
const routeCount=(f,name)=>f.calls.filter(x=>x.route===name).length;
test('valid retained subscription is registered and scheduled once across repeated or concurrent refreshes',async()=>{
 const f=fixture();await Promise.all([f.c.refreshPushReminderScheduleIfSubscribed(),f.c.refreshPushReminderScheduleIfSubscribed()]);await f.c.refreshPushReminderScheduleIfSubscribed();
 assert.equal(f.counts.subscribe,0);assert.equal(routeCount(f,'push-subscriptions'),1);assert.equal(routeCount(f,'schedule-prayer-reminders'),1);assert.match(f.status(),/accepted for scheduling for Masjid Al-Iman.*delivery are not verified/);
});
test('missing subscription with retained consent is recovered without requesting permission',async()=>{
 const f=fixture({subscribed:false});assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),true);assert.equal(f.counts.subscribe,1);assert.equal(f.counts.permission,0);assert.equal(f.data.get(tokenKey),token);assert.equal(routeCount(f,'schedule-prayer-reminders'),1);
});
test('no automatic subscription without retained consent, even with granted OS permission',async()=>{
 const f=fixture({retained:false,subscribed:false});assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),false);assert.equal(f.calls.length,0);assert.equal(f.counts.subscribe,0);
});
test('explicit opt-out marker blocks recovery even when the previous token survives',async()=>{
 const f=fixture({optedOut:true,subscribed:false});assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),false);assert.equal(f.calls.length,0);assert.equal(f.counts.subscribe,0);
});
test('revoked or default notification permission never triggers automatic recovery',async()=>{
 for(const permission of ['denied','default']){const f=fixture({permission,subscribed:false});assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),false);assert.equal(f.calls.length,0);assert.equal(f.counts.permission,0);}
});
test('missing backend installation retries registration and schedule exactly once',async()=>{
 const f=fixture({scheduleMissing:true});assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),true);assert.equal(routeCount(f,'push-subscriptions'),2);assert.equal(routeCount(f,'schedule-prayer-reminders'),2);assert.equal(f.counts.subscribe,0);
});
test('browser requiring a user gesture remains recoverable and automatic retries are bounded',async()=>{
 const f=fixture({subscribed:false,subscribeFailure:true});await assert.rejects(f.c.refreshPushReminderScheduleIfSubscribed());assert.match(f.status(),/Tap Enable Background Push to retry/);assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),false);assert.equal(f.counts.subscribe,1);assert.equal(f.counts.permission,0);
});
test('subscription rotation after a successful refresh bypasses schedule deduplication',async()=>{
 const f=fixture();await f.c.refreshPushReminderScheduleIfSubscribed();f.lose();await f.c.refreshPushReminderScheduleIfSubscribed();assert.equal(f.counts.subscribe,1);assert.equal(routeCount(f,'schedule-prayer-reminders'),2);
});
test('failed backend opt-out persists tombstone, removes browser subscription, and allows explicit cleanup retry',async()=>{
 const f=fixture({unsubscribeFailure:true});await assert.rejects(f.c.disableBackgroundPushAlerts(),/Opt-out saved locally/);assert.equal(f.data.get(optOutKey),'1');assert.equal(f.data.get(tokenKey),token);assert.equal(f.counts.unsubscribe,1);const before=f.calls.length;assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),false);assert.equal(f.calls.length,before);f.restoreNetwork();await f.c.disableBackgroundPushAlerts();assert.equal(f.data.has(tokenKey),false);assert.equal(f.data.get(optOutKey),'1');
});
test('opt-out racing a local refresh cannot leave a recovered subscription active',async()=>{
 const f=fixture({subscribed:false});const recovering=f.c.refreshPushReminderScheduleIfSubscribed();const disabling=f.c.disableBackgroundPushAlerts();await Promise.allSettled([recovering,disabling]);assert.equal(f.data.has(tokenKey),false);assert.equal(f.data.get(optOutKey),'1');assert.equal(await f.c.refreshPushReminderScheduleIfSubscribed(),false);assert.equal(routeCount(f,'schedule-prayer-reminders'),0);
});
test('explicit re-enable can clear an opt-out marker only after granted permission',async()=>{
 const f=fixture({retained:false,subscribed:false,optedOut:true,permission:'default'});await f.c.enableBackgroundPushAlerts();assert.equal(f.counts.permission,1);assert.equal(f.counts.subscribe,1);assert.equal(f.data.has(optOutKey),false);assert.match(f.data.get(tokenKey),/^[A-Za-z0-9_-]{40,100}$/);
});

test('opt-out during a delayed server registration waits for it then cleans up without scheduling',async()=>{
 let release; const gate=new Promise(resolve=>{release=resolve;}); const f=fixture({registrationGate:gate});
 const recovering=f.c.refreshPushReminderScheduleIfSubscribed();
 while(!f.calls.some(c=>c.body?.action==='subscribe')) await new Promise(resolve=>setImmediate(resolve));
 const disabling=f.c.disableBackgroundPushAlerts();assert.equal(f.data.get(optOutKey),'1');release();
 await Promise.all([recovering,disabling]);assert.equal(f.calls.filter(c=>c.body?.action==='unsubscribe').length,1);assert.equal(routeCount(f,'schedule-prayer-reminders'),0);assert.equal(f.data.has(tokenKey),false);
});
