'use strict';
// Linux Playwright engine/viewport profiles — not real mobile devices, Safari,
// Edge or OS notification delivery. No user-agent spoofing or live endpoints.
const profiles=Object.freeze({
  'chromium-mobile':Object.freeze({engine:'chromium',width:390,height:844}),
  'chromium-desktop':Object.freeze({engine:'chromium',width:1440,height:900}),
  'firefox-desktop':Object.freeze({engine:'firefox',width:1440,height:900}),
  'webkit-mobile':Object.freeze({engine:'webkit',width:390,height:844}),
  'webkit-desktop':Object.freeze({engine:'webkit',width:1440,height:900})
});
function profileConfig(name=process.env.RP187_BROWSER_PROFILE||'chromium-mobile'){
  if(!Object.hasOwn(profiles,name))throw new Error('Unsupported RP-187 browser profile');
  const profile=profiles[name];
  return {name,engine:profile.engine,viewport:{width:profile.width,height:profile.height},
    launchOptions:profile.engine==='chromium'?{headless:true,args:['--no-sandbox']}:{headless:true}};
}
async function launchProfile(playwright,name){
  const config=profileConfig(name);
  if(!playwright[config.engine]||typeof playwright[config.engine].launch!=='function')throw new Error('Browser engine unavailable');
  console.log('RP-187 profile: '+config.name+' ('+config.viewport.width+'x'+config.viewport.height+', Linux engine fixture)');
  return {browser:await playwright[config.engine].launch(config.launchOptions),config};
}
module.exports={profileConfig,launchProfile};
