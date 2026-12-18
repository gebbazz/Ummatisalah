'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const app = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const layer = require('../assets/js/mosque-data-layer.js');
const marker='window.__UMMAHSALAH_OFFICIAL_TIMETABLES__ = ';
const start=app.indexOf(marker)+marker.length;
const official=JSON.parse(app.slice(start,app.indexOf(';',start)));
const block=app.slice(app.indexOf('    function readCachedPrayerSchedule('),app.indexOf('    // =========================================================================\n    // 4. HIJRI'));
const mosque={id:'fixture-mosque',tz:'Europe/London',lat:52.5,lng:-1.9,offsets:{Fajr:10,Dhuhr:10,Asr:10,Maghrib:5,Isha:10},jumuah:'12:30'};
const date='2026-12-13';
function fixture(input,offline=false) {
  const store=new Map();
  const storage={getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)};
  if(input) layer.saveScheduleSnapshot(storage,input,'2026-12-13T00:00:00Z');
  const env={OFFICIAL_MOSQUE_TIMETABLES:official,MOSQUE_DATA_LAYER:layer,
    window:{localStorage:storage},navigator:{onLine:!offline},state:{asrMethod:'Standard',calcMethod:'MWL'},
    apiTimesCache:{},computePrayerTimes:()=>({Fajr:360,Sunrise:480,Dhuhr:720,Asr:840,Maghrib:960,Isha:1080}),
    getMosqueOffsets:m=>m.offsets,getMosqueAdhanAdj:()=>({}),isDstActiveInZone:()=>false,getZoneUtcOffsetHours:()=>0,
    hhmmToMins:s=>{const [h,m]=s.split(':').map(Number);return h*60+m}};
  vm.createContext(env);vm.runInContext(block,env);
  return env;
}
const snapshot=(verified,sourceType='provider',id=mosque.id,timezone=mosque.tz)=>({
  mosqueId:id,date,timezone,times:{fajr:{adhan:'04:50',iqamah:'05:10'},jumuah:{khutbah:'13:00',iqamah:'13:30'}},
  provenance:{sourceType,sourceId:'fixture',sourceLabel:'Synthetic claimed source',verified,verifiedBy:'Fabricated verifier',verifiedAt:date}
});
test('RP-183 actual schedule function never takes candidate Adhan, Iqamah or Jumuah even with verification flags',()=>{
  for(const online of [true,false]) for(const verified of [true,false]) for(const type of ['local-official','mosque-authorized','provider']){
    const env=fixture(snapshot(verified,type),!online);
    const result=env.getPrayerScheduleForDate(mosque,date);
    assert.equal(result.scheduleMeta.kind,'calculated');
    assert.equal(result.scheduleMeta.cacheNotice.reason,'server-verification-required');
    assert.equal(result.adhan.Fajr,360);
    assert.equal(result.iqamah.Fajr,370);
    assert.equal(result.jumuah,'12:30');
  }
});
test('RP-183 wrong mosque or timezone has no influence; official Al-Iman takes precedence even offline',()=>{
  for(const input of [snapshot(true,'provider','other'),snapshot(true,'provider',mosque.id,'UTC')]){
    const result=fixture(input).getPrayerScheduleForDate(mosque,date);
    assert.equal(result.scheduleMeta.cacheNotice,null);
    assert.equal(result.adhan.Fajr,360);
  }
  const alIman={...mosque,id:'al-iman-cphs',tz:'Europe/Copenhagen'};
  const env=fixture(snapshot(true,'local-official',alIman.id,alIman.tz),true);
  const result=env.getPrayerScheduleForDate(alIman,date);
  assert.equal(result.scheduleMeta.kind,'embedded-official');
  assert.equal(result.adhan.Fajr,370);
  assert.equal(result.iqamah.Fajr,380);
});
