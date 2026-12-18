'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {profileConfig,launchProfile}=require('./browser/rp187-browser-profile.cjs');
test('RP-187 profiles use explicit supported browser engines and small/desktop viewports',()=>{
 const expected={
  'chromium-mobile':['chromium',390,844],
  'chromium-desktop':['chromium',1440,900],
  'firefox-desktop':['firefox',1440,900],
  'webkit-mobile':['webkit',390,844],
  'webkit-desktop':['webkit',1440,900]
 };
 for(const [name,[engine,width,height]] of Object.entries(expected)){
  const c=profileConfig(name);
  assert.equal(c.engine,engine);
  assert.deepEqual(c.viewport,{width,height});
  assert.equal(c.launchOptions.headless,true);
  if(engine!=='chromium')assert.equal(Object.hasOwn(c.launchOptions,'args'),false);
 }
});
test('RP-187 unknown and prototype property profiles cannot silently fall back to Chromium',()=>{
 for(const invalid of ['safari','edge','__proto__','constructor','toString',''])assert.throws(()=>profileConfig(invalid),/Unsupported/);
});
test('RP-187 unavailable browser engine fails rather than claiming a pass',async()=>{
 await assert.rejects(()=>launchProfile({},'webkit-mobile'),/Browser engine unavailable/);
 let invocation;
 const browser={};
 const launched=await launchProfile({webkit:{launch:async args=>{invocation=args;return browser;}}},'webkit-mobile');
 assert.deepEqual(invocation,{headless:true});
 assert.equal(launched.browser,browser);
 assert.equal(launched.config.name,'webkit-mobile');
});
