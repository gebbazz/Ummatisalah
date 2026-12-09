const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const serviceWorkerSource = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

function createHarness({ cacheNames = [], fetchImpl = async () => { throw new Error('offline'); }, cachedResponses = {} } = {}) {
  const handlers = {};
  const deletedCaches = [];
  const caches = {
    async keys() { return [...cacheNames]; },
    async delete(name) { deletedCaches.push(name); return true; },
    async open() { return { async add() {}, async put() {} }; },
    async match(request) {
      const key = typeof request === 'string' ? request : request.url;
      return cachedResponses[key] ?? null;
    }
  };
  const self = {
    location: { origin: 'https://app.example' },
    clients: { async claim() {} },
    skipWaiting() {},
    addEventListener(type, handler) { handlers[type] = handler; }
  };
  vm.runInNewContext(serviceWorkerSource, {
    self, caches, fetch: fetchImpl, URL, Request, Response, Promise
  });
  return { handlers, deletedCaches, caches };
}

test('activation deletes only previous UmmahSalah app-shell caches', async () => {
  const names = [
    'ummahsalah-v95-20261203',
    'ummahsalah-v15-20261126-0705',
    'quran-audio-v2',
    'user-data-cache',
    'other-app-cache',
    'ummahsalah-v96-20261203',
    'ummahsalah-v97-20261203'
  ];
  const harness = createHarness({ cacheNames: names });
  let activation;
  harness.handlers.activate({ waitUntil(promise) { activation = promise; } });
  await activation;

  assert.deepEqual(harness.deletedCaches, [
    'ummahsalah-v95-20261203',
    'ummahsalah-v15-20261126-0705',
    'ummahsalah-v96-20261203',
    'ummahsalah-v97-20261203'
  ]);
  assert.ok(names.includes('quran-audio-v2'));
  assert.ok(names.includes('user-data-cache'));
  assert.ok(names.includes('other-app-cache'));
});

test('offline navigation falls back to the cached app shell', async () => {
  const cachedIndex = new Response('<main>cached app</main>', { status: 200 });
  const harness = createHarness({ cachedResponses: { './index.html': cachedIndex } });
  let responsePromise;
  const request = { url: 'https://app.example/index.html', method: 'GET', mode: 'navigate' };
  harness.handlers.fetch({ request, respondWith(promise) { responsePromise = promise; } });
  const response = await responsePromise;
  assert.equal(await response.text(), '<main>cached app</main>');
});

test('uncached offline app-shell assets return an explicit 503 response', async () => {
  const harness = createHarness();
  let responsePromise;
  const request = new Request('https://app.example/icon-512.jpg', { method: 'GET' });
  harness.handlers.fetch({ request, respondWith(promise) { responsePromise = promise; } });
  const response = await responsePromise;
  assert.equal(response.status, 503);
  assert.equal(response.statusText, 'Offline');
});

test('non-app-shell and cross-origin requests are not intercepted', () => {
  const harness = createHarness();
  let intercepted = false;
  const localAsset = new Request('https://app.example/quran/audio/001.mp3');
  harness.handlers.fetch({ request: localAsset, respondWith() { intercepted = true; } });
  const remoteAsset = new Request('https://cdn.example/audio.mp3');
  harness.handlers.fetch({ request: remoteAsset, respondWith() { intercepted = true; } });
  assert.equal(intercepted, false);
});

const appSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('unverified congregation schedules cannot trigger Iqamah alerts or windows', () => {
  assert.match(appSource, /const congregationVerified = mosque\.scheduleVerified !== false;/);
  assert.match(appSource, /if \(dow === 5 && congregationVerified\)/);
  assert.match(appSource, /if \(congregationVerified\) for \(const k of order\)/);
  assert.match(appSource, /if \(!congregationVerified\) nextIqamahMins = null;/);
  assert.match(appSource, /next-prayer-iqamah[\s\S]{0,180}tr\('scheduleUnverified'\)/);
  assert.match(appSource, /if \(wIqamah\)[\s\S]{0,180}tr\('scheduleUnverified'\)/);
});

test('Rafiki does not report unverified Jumuah or derived Iqamah times', () => {
  assert.match(appSource, /if \(targetM\.scheduleVerified === false\) \{[\s\S]{0,180}tr\('scheduleUnverified'\)/);
  assert.match(appSource, /const jIq = ts\.jumuahIqamah \|\| null;/);
  assert.match(appSource, /const jumuahSummary = top\.mosque\.scheduleVerified === false/);
  assert.match(appSource, /const summary = targetM\.scheduleVerified !== false[\s\S]{0,600}scheduleUnverified/);
  assert.doesNotMatch(appSource, /jumuahIqamah \|\| minsToHHMM\([^)]*\+ 25\)/);
});

test('downloadable service worker stays on the current safe cache policy', () => {
  const generatedWorker = appSource.match(/const sw = String\.raw`([\s\S]*?)`;/);
  assert.ok(generatedWorker, 'downloadable service-worker source is present');
  assert.match(generatedWorker[1], /ummahsalah-v149-20261209/);
  assert.match(generatedWorker[1], /isAppShellCache/);
  assert.match(generatedWorker[1], /status: 503/);
  assert.equal(generatedWorker[1], serviceWorkerSource.trimEnd());
  assert.doesNotMatch(generatedWorker[1], /ummahsalah-v97-20261203/);
});


test('changing reciters, translation edition or Tajweed preserves the numeric Surah loaded by the user', () => {
  const start = appSource.indexOf('const getCurrentQuranSurahNumber = () => {');
  const end = appSource.indexOf('\n      };', start) + '\n      };'.length;
  assert.ok(start >= 0 && end > start, 'current numeric Surah helper exists');
  const helper = appSource.slice(start, end) + '\nglobalThis.getCurrentQuranSurahNumber = getCurrentQuranSurahNumber;';
  const makeContext = (numeric, selected) => ({
    document: {
      getElementById(id) {
        if (id === 'quran-surah-num') return { value: numeric };
        if (id === 'quran-surah-select') return { value: selected };
        return null;
      }
    },
    parseInt, Number, Math
  });
  assert.equal(vm.runInNewContext(helper + '; globalThis.result = getCurrentQuranSurahNumber();', makeContext('98', '1')), 98);
  assert.equal(vm.runInNewContext(helper + '; globalThis.result = getCurrentQuranSurahNumber();', makeContext('', '103')), 103);
  assert.equal(vm.runInNewContext(helper + '; globalThis.result = getCurrentQuranSurahNumber();', makeContext('999', '1')), 114);
  assert.match(appSource, /qRecSel\.addEventListener\('change', \(\) => loadQuranSurah\(getCurrentQuranSurahNumber\(\)\)\)/);
  assert.match(appSource, /qEdSel\.addEventListener\('change', \(\) => \{\s*loadQuranSurah\(getCurrentQuranSurahNumber\(\)\)/);
});

test('Saad al-Ghamdi and Yasir al-Dawsari retain dedicated ayah audio sources', () => {
  assert.match(appSource, /<option value="everyayah\.saad-al-ghamdi">Saad al-Ghamdi<\/option>/);
  assert.match(appSource, /<option value="everyayah\.yasir-al-dawsari">Yasir al-Dawsari<\/option>/);
  assert.match(appSource, /'everyayah\.saad-al-ghamdi': Object\.freeze\(\{\s*name: 'Saad al-Ghamdi',\s*directory: 'Ghamadi_40kbps'/);
  assert.match(appSource, /'everyayah\.yasir-al-dawsari': Object\.freeze\(\{\s*name: 'Yasir al-Dawsari',\s*directory: 'Yasser_Ad-Dussary_128kbps'/);
  assert.match(appSource, /function getReciterAyahAudioUrl\(reciterId, surahNumber, ayahNumber\)/);
  assert.match(appSource, /https:\/\/everyayah\.com\/data\/\$\{source\.directory\}\/\$\{file\}/);
  assert.match(appSource, /getReciterAyahAudioUrl\(reciterEd, surahNum, verseNum\) \|\| audAyahs\[i\]\?\.audio/);
});

test('custom reciters bypass unsupported edition requests and mismatched Alafasy word timings', () => {
  assert.match(appSource, /const customReciterSource = RECITER_AUDIO_SOURCES\[reciterEd\];/);
  assert.match(appSource, /const apiReciterEd = customReciterSource \? 'ar\.alafasy' : reciterEd;/);
  assert.match(appSource, /if \(!customReciterSource\) \{\s*const segRes = await fetch/);
  assert.match(appSource, /ummahsalah_surah_v3_\$\{surahNum\}/);
});



test('dedicated reciter URL resolver builds valid Surah/Ayah MP3 paths', () => {
  const start = appSource.indexOf('const RECITER_AUDIO_SOURCES = Object.freeze({');
  const end = appSource.indexOf('    async function loadQuranSurah(surahNum, targetAyah = null)', start);
  assert.ok(start >= 0 && end > start, 'reciter source resolver is present before the Quran loader');
  const resolverSource = appSource.slice(start, end) + '\nglobalThis.resolveReciterAudio = getReciterAyahAudioUrl;';
  const context = {};
  vm.runInNewContext(resolverSource, context);
  assert.equal(context.resolveReciterAudio('everyayah.saad-al-ghamdi', 1, 1), 'https://everyayah.com/data/Ghamadi_40kbps/001001.mp3');
  assert.equal(context.resolveReciterAudio('everyayah.yasir-al-dawsari', 2, 255), 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/002255.mp3');
  assert.equal(context.resolveReciterAudio('everyayah.saad-al-ghamdi', 115, 1), '');
  assert.equal(context.resolveReciterAudio('unknown-reciter', 1, 1), '');
});


test('floating Quran player binds directly to every active audio element, including EveryAyah', () => {
  assert.match(appSource, /function createQuranAudio\(url\)[\s\S]{0,220}new Audio\(url\)[\s\S]{0,180}quran:audio-created/);
  assert.match(appSource, /createQuranAudio\(item\.url\)/);
  assert.match(appSource, /createQuranAudio\(btn\.dataset\.ayahAudio\)/);
  assert.match(appSource, /window\.addEventListener\('quran:audio-created',[\s\S]{0,100}bindQuranAudio\(window\.__quranAudio\)/);
  assert.match(appSource, /audio\.addEventListener\('play',[\s\S]{0,180}audio\.addEventListener\('pause'/);
  assert.match(appSource, /audio\.addEventListener\('ended'/);
  assert.match(appSource, /audio\.addEventListener\('error'/);
  assert.doesNotMatch(appSource, /HTMLMediaElement\.prototype\.play/);
  assert.match(appSource, /quranFloatingCtrl/);
  assert.match(appSource, /function stopFullSurah\(\)[\s\S]{0,420}quran:stop/);
});

test('Quran audio factory announces the newly assigned audio element before playback', () => {
  const start = appSource.indexOf('    function createQuranAudio(url) {');
  const end = appSource.indexOf('\n    }', start) + 6;
  assert.ok(start >= 0 && end > start, 'central audio factory exists');
  const factory = appSource.slice(start, end) + '\nglobalThis.testCreateQuranAudio = createQuranAudio;';
  const dispatched = [];
  class FakeAudio { constructor(url) { this.src = url; } }
  const context = {
    Audio: FakeAudio,
    Event: class { constructor(type) { this.type = type; } },
    window: { dispatchEvent(event) { dispatched.push(event.type); } }
  };
  vm.runInNewContext(factory, context);
  const audio = context.testCreateQuranAudio('https://everyayah.com/data/Ghamadi_40kbps/001001.mp3');
  assert.equal(audio.src, 'https://everyayah.com/data/Ghamadi_40kbps/001001.mp3');
  assert.deepEqual(dispatched, ['quran:audio-created']);
});


test('floating Quran player becomes visible for an EveryAyah audio element and hides on stop', () => {
  const start = appSource.indexOf('(function initQuranFloatingController() {');
  const end = appSource.indexOf('\n  })();', start) + '\n  })();'.length;
  assert.ok(start >= 0 && end > start, 'floating controller script is present');
  const controllerSource = appSource.slice(start, end);
  const listeners = {};
  const nodes = {};
  function node(id, initial = []) {
    const classes = new Set(initial);
    const events = {};
    const result = {
      id, events, textContent: '',
      classList: {
        add(...names) { names.forEach(n => classes.add(n)); },
        remove(...names) { names.forEach(n => classes.delete(n)); },
        contains(name) { return classes.has(name); }
      },
      addEventListener(type, fn) { events[type] = fn; },
      click() { events.click?.(); },
      scrollIntoView() {}
    };
    result.hasClass = name => classes.has(name);
    return result;
  }
  for (const id of ['quranFloatingCtrl','qFloatLabel','qFloatPulse','qFloatPlayPauseBtn','qFloatPlayIcon','qFloatPauseIcon','qFloatPrevBtn','qFloatNextBtn','qFloatStopBtn','qFloatScrollTopBtn']) {
    nodes[id] = node(id, id === 'quranFloatingCtrl' ? ['hidden','opacity-0','translate-y-4'] : []);
  }
  const document = {
    readyState: 'complete',
    getElementById(id) { return nodes[id] || null; },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  const window = {
    __quranAudio: null,
    __quranPlaylist: [],
    addEventListener(type, fn) { listeners[type] = fn; },
    dispatchEvent(event) { listeners[event.type]?.(event); }
  };
  const context = {
    document, window,
    requestAnimationFrame(fn) { fn(); return 1; },
    setTimeout(fn) { fn(); return 1; }
  };
  vm.runInNewContext(controllerSource, context);
  const audioEvents = {};
  const audio = {
    src: 'https://everyayah.com/data/Ghamadi_40kbps/001001.mp3',
    paused: true, ended: false,
    addEventListener(type, fn) { audioEvents[type] = fn; },
    play() { this.paused = false; audioEvents.play?.(); },
    pause() { this.paused = true; audioEvents.pause?.(); }
  };
  window.__quranAudio = audio;
  window.dispatchEvent({ type: 'quran:audio-created' });
  assert.equal(typeof audioEvents.play, 'function', 'controller subscribes to EveryAyah play event');
  audio.play();
  assert.equal(nodes.quranFloatingCtrl.hasClass('hidden'), false, 'floating player becomes visible on play');
  assert.equal(nodes.quranFloatingCtrl.hasClass('opacity-100'), true);
  audio.pause();
  assert.equal(nodes.qFloatPlayIcon.hasClass('hidden'), false, 'play icon is shown while paused');
  window.dispatchEvent({ type: 'quran:stop' });
  assert.equal(nodes.quranFloatingCtrl.hasClass('hidden'), true, 'floating player hides after stop');
});

test('Quran bookmark keys preserve legacy chapter records and distinguish verse bookmarks', () => {
  const start=appSource.indexOf('    function isQuranVerseBookmark(bookmark) {');
  const end=appSource.indexOf('    function setSelectedQuranVerse',start);
  assert.ok(start>=0&&end>start);
  const source=appSource.slice(start,end)+'\nglobalThis.bookmarkHelpers={isQuranVerseBookmark,getQuranBookmarkKey};';
  const context={};vm.runInNewContext(source,context);
  const h=context.bookmarkHelpers;
  assert.equal(h.getQuranBookmarkKey({num:'18',label:'18. Al-Kahf'}),'chapter:18');
  assert.equal(h.isQuranVerseBookmark({num:'18',label:'18. Al-Kahf'}),false);
  assert.equal(h.getQuranBookmarkKey({type:'verse',num:'18',ayah:10}),'verse:18:10');
  assert.notEqual(h.getQuranBookmarkKey({num:'18'}),h.getQuranBookmarkKey({type:'verse',num:'18',ayah:10}));
});

test('Quran verse rows expose a separate highlight control and preserve word audio seeking',()=>{
  assert.match(appSource,/data-highlight-ayah="\$\{surahNum\}:\$\{verseNum\}"/);
  assert.match(appSource,/box\.querySelectorAll\('\[data-highlight-ayah\]'\)/);
  assert.match(appSource,/setSelectedQuranVerse\(alreadySelected\?null:surah,alreadySelected\?null:ayah\)/);
  assert.match(appSource,/wEl\.addEventListener\('click',[\s\S]{0,180}playBtn\.click\(\)/);
  assert.match(appSource,/row\.classList\.toggle\('border-amber-400',\s*selected\)/);
});

test('Quran bookmark button selects verse or chapter based on current highlight',()=>{
  assert.match(appSource,/const verseSelected=!!__quranSelectedVerse&&String\(__quranSelectedVerse\.surah\)===num/);
  assert.match(appSource,/type:'verse',num,ayah:Number\(__quranSelectedVerse\.ayah\)/);
  assert.match(appSource,/:\{num,label:chapterLabel\}/);
  assert.match(appSource,/showToast\(verseSelected\?tr\('verseSaved'\):tr\('chapterSaved'\)/);
  assert.match(appSource,/state\.quranBookmarks\.some\(b=>getQuranBookmarkKey\(b\)===targetKey\)/);
});

test('Quran verse bookmarks reopen the correct Surah, restore highlight and scroll to Ayah',()=>{
  assert.match(appSource,/async function loadQuranSurah\(surahNum,\s*targetAyah\s*=\s*null\)/);
  assert.match(appSource,/loadQuranSurah\(Number\(bookmark\.num\),isQuranVerseBookmark\(bookmark\)\?Number\(bookmark\.ayah\):null\)/);
  assert.match(appSource,/const selectedRow=box\.querySelector\(\`\[data-verse-key=/);
  assert.match(appSource,/selectedRow\.scrollIntoView\(\{behavior:'smooth',block:'center'\}\)/);
});

test('mixed Quran bookmark list retains legacy chapters and supports individual removal and clear-all',()=>{
  assert.match(appSource,/isQuranVerseBookmark\(b\)\s*\?\s*\`verse:/);
  assert.match(appSource,/data-bm-open-index/);
  assert.match(appSource,/data-bm-del-index/);
  assert.match(appSource,/state\.quranBookmarks\.splice\(index,1\)/);
  assert.match(appSource,/state\.quranBookmarks\s*=\s*\[\]/);
});

test('RP-111 cache and app version metadata are aligned while retaining safe cache cleanup',()=>{
  const version=JSON.parse(fs.readFileSync(path.join(__dirname,'..','version.json'),'utf8'));
  const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'..','manifest.json'),'utf8'));
  assert.equal(version.version,'2026.12.06-RP125');
  assert.equal(version.restorePoint,'RP-125');
  assert.equal(version.cache,'ummahsalah-v149-20261209');
  assert.equal(manifest.version,version.version);
  assert.match(serviceWorkerSource,/const CACHE = 'ummahsalah-v149-20261209'/);
  assert.match(serviceWorkerSource,/\.filter\(\(name\) => name !== CACHE && isAppShellCache\(name\)\)/);
  assert.match(appSource,/const sw = String\.raw`const CACHE = 'ummahsalah-v149-20261209'/);
  assert.match(appSource,/restorePoint: 'RP-125'/);
});

test('Quran verse selection toggles the selected Ayah highlight independently',()=>{
  const start=appSource.indexOf('    function setSelectedQuranVerse(surah, ayah) {');
  const end=appSource.indexOf('    function renderQuranBookmarksBar()',start);
  assert.ok(start>=0&&end>start);
  const source='let __quranSelectedVerse=null;\n'+appSource.slice(start,end)+'\nglobalThis.selectVerse=setSelectedQuranVerse;';
  const classes=new Set(),button={textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;}};
  const row={dataset:{verseKey:'18:10'},classList:{toggle(n,on){if(on)classes.add(n);else classes.delete(n);}},querySelector(){return button;}};
  const context={document:{querySelectorAll(){return [row];}},renderQuranBookmarksBar(){},tr(key){return key;}};
  vm.runInNewContext(source,context);
  context.selectVerse(18,10);
  assert.equal(classes.has('border-amber-400'),true);
  assert.equal(button.textContent,'verseHighlighted');
  assert.equal(button.attrs['aria-pressed'],'true');
  context.selectVerse(null,null);
  assert.equal(classes.has('border-amber-400'),false);
  assert.equal(button.textContent,'highlightVerse');
  assert.equal(button.attrs['aria-pressed'],'false');
});

test('Quran highlight and bookmark controls have translations in all seven supported languages',()=>{
  for(const lang of ['en','da','ar','tr','ur','sw','so']){
    const start=appSource.indexOf('      '+lang+': {');
    assert.ok(start>=0,'locale '+lang+' exists');
    const next=appSource.indexOf('\n      },',start);
    const block=appSource.slice(start,next>start?next:appSource.indexOf('\n      }\n    };',start));
    for(const key of ['highlightVerse','verseHighlighted','bookmarkChapter','bookmarkVerse','chapterLabel','verseLabel','quranBookmarks','jumpBookmark','noQuranBookmarks','chapterSaved','verseSaved']){
      assert.match(block,new RegExp('\\b'+key+':'),lang+' missing '+key);
    }
  }
  assert.match(appSource,/setTxt\('quran-bookmarks-title', tr\('quranBookmarks'\)\)/);
  assert.match(appSource,/setTxt\('quran-bookmarks-title', tr\('quranBookmarks'\)\);\s*renderQuranBookmarksBar\(\);/);
});

test('floating Quran player uses a valid CSS selector for the active word highlight class',()=>{
  assert.ok(appSource.includes("document.querySelector('.quran-word[class~=\"bg-amber-300/75\"]')"));
});


test('RP-111 global updater is shared by browser tabs, bookmarks and installed PWAs',()=>{
  assert.match(appSource,/const APP_VERSION = '2026\.12\.06-RP125'/);
  assert.match(appSource,/function installAppUpdateManager\(\)/);
  assert.match(appSource,/navigator\.serviceWorker\.register\('\.\/sw\.js', \{ updateViaCache: 'none' \}\)/);
  assert.match(appSource,/registration\.update\(\)/);
  assert.match(appSource,/addEventListener\('visibilitychange', checkForUpdate\)/);
  assert.match(appSource,/addEventListener\('online', checkForUpdate\)/);
  assert.match(appSource,/setInterval\(checkForUpdate, 15 \* 60 \* 1000\)/);
  assert.match(appSource,/navigator\.serviceWorker\.addEventListener\('controllerchange', reloadForNewController\)/);
  assert.match(appSource,/ummahsalah_last_seen_app_version/);
  assert.match(appSource,/UmmahSalah has been updated/);
  assert.match(appSource,/Updated version: /);
  assert.match(appSource,/\n\s+installAppUpdateManager\(\);/);
  assert.equal((appSource.match(/serviceWorker\.register\('\.\/sw\.js'/g)||[]).length,1,'only one canonical service-worker registration');
  assert.doesNotMatch(appSource,/\\\\n\s+installAppUpdateManager\(\);/,'updater invocation must not be commented out');
  assert.doesNotMatch(appSource,/registerUniversalAutoUpdate|initGlobalAutoUpdate|Auto-Update Engine/);
});

test('RP-111 service worker activates updates and keeps cache cleanup scoped to app-shell caches',()=>{
  assert.match(serviceWorkerSource,/self\.skipWaiting\(\)/);
  assert.match(serviceWorkerSource,/self\.clients\.claim\(\)/);
  assert.match(serviceWorkerSource,/ummahsalah-v149-20261209/);
  assert.match(serviceWorkerSource,/\.filter\(\(name\) => name !== CACHE && isAppShellCache\(name\)\)/);
  assert.match(appSource,/const sw = String\.raw`const CACHE = 'ummahsalah-v149-20261209'/);
});


function createLifecycleHarness({ addAllFails = false, networkFetch = async () => new Response('network app shell'), cachePutGate = null, cachePutFails = false, onCachePutStart = () => {} } = {}) {
  const handlers = {};
  const stored = new Map();
  const openedCaches = [];
  const deleted = [];
  let skippedWaiting = false;
  let claimed = false;
  const normalize = (request) => new URL(typeof request === 'string' ? request : request.url, 'https://app.example').href;
  class TestRequest extends Request {
    constructor(input, init) {
      super(new URL(typeof input === 'string' ? input : input.url, 'https://app.example'), init);
    }
  }
  const cacheApi = {
    async open(name) {
      openedCaches.push(name);
      return {
        async addAll(requests) {
          if (addAllFails) throw new Error('required app shell fetch failed');
          for (const request of requests) stored.set(normalize(request), new Response('cached:' + normalize(request)));
        },
        async add(request) { stored.set(normalize(request), new Response('optional asset')); },
        async put(request, response) { onCachePutStart(); if (cachePutGate) await cachePutGate; if (cachePutFails) throw new Error('cache quota unavailable'); stored.set(normalize(request), response.clone()); }
      };
    },
    async keys() { return ['ummahsalah-v105-20261204', 'quran-audio-v2', 'user-data-cache']; },
    async delete(name) { deleted.push(name); return true; },
    async match(request) { return stored.get(normalize(request)) || null; }
  };
  const self = {
    location: { origin: 'https://app.example' },
    clients: { async claim() { claimed = true; } },
    skipWaiting() { skippedWaiting = true; },
    addEventListener(type, handler) { handlers[type] = handler; }
  };
  vm.runInNewContext(serviceWorkerSource, {
    self, caches: cacheApi, fetch: networkFetch, URL, Request: TestRequest, Response, Promise
  });
  return { handlers, stored, openedCaches, deleted, get skippedWaiting() { return skippedWaiting; }, get claimed() { return claimed; } };
}

test('RP-111 install waits for the required app shell before allowing the new worker to replace the old one', async () => {
  const harness = createLifecycleHarness();
  let installPromise;
  harness.handlers.install({ waitUntil(promise) { installPromise = promise; } });
  assert.equal(harness.skippedWaiting, true);
  await installPromise;
  assert.deepEqual(harness.openedCaches, ['ummahsalah-v149-20261209']);
  for (const path of ['./', './index.html', './manifest.json', './version.json']) {
    assert.ok(harness.stored.has(new URL(path, 'https://app.example').href), 'required shell asset cached: ' + path);
  }
});

test('RP-111 failed required-shell install rejects so the prior active worker and its cache remain available', async () => {
  const harness = createLifecycleHarness({ addAllFails: true });
  let installPromise;
  harness.handlers.install({ waitUntil(promise) { installPromise = promise; } });
  await assert.rejects(installPromise, /required app shell fetch failed/);
  assert.deepEqual(harness.deleted, [], 'activation cleanup must not run after a failed install');
  assert.ok(harness.handlers.activate, 'activation handler remains available only to a successfully installed worker');
});

test('RP-111 online app-shell responses are fully written to cache before fetch handling resolves', async () => {
  const harness = createLifecycleHarness({ networkFetch: async () => new Response('fresh RP-111 shell') });
  const request = { url: 'https://app.example/index.html', method: 'GET', mode: 'navigate' };
  let responsePromise;
  harness.handlers.fetch({ request, respondWith(promise) { responsePromise = promise; } });
  const response = await responsePromise;
  assert.equal(await response.text(), 'fresh RP-111 shell');
  assert.ok(harness.stored.has(request.url), 'successful network shell response persisted before respondWith resolves');
});

test('RP-111 offline navigation recovers from the cached app shell after a network failure', async () => {
  const harness = createLifecycleHarness({ networkFetch: async () => { throw new Error('offline'); } });
  harness.stored.set('https://app.example/index.html', new Response('last known good app shell'));
  const request = { url: 'https://app.example/index.html', method: 'GET', mode: 'navigate' };
  let responsePromise;
  harness.handlers.fetch({ request, respondWith(promise) { responsePromise = promise; } });
  const response = await responsePromise;
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'last known good app shell');
});

test('RP-111 update lifecycle still leaves Quran audio and user-owned caches outside app-shell cleanup', async () => {
  const harness = createLifecycleHarness();
  let activation;
  harness.handlers.activate({ waitUntil(promise) { activation = promise; } });
  await activation;
  assert.deepEqual(harness.deleted, ['ummahsalah-v105-20261204']);
  assert.ok(!harness.deleted.includes('quran-audio-v2'));
  assert.ok(!harness.deleted.includes('user-data-cache'));
});

test('RP-111 standalone and downloadable service workers remain behaviorally aligned', () => {
  const embedded = appSource.match(/const sw = String\.raw`([\s\S]*?)`;/);
  assert.ok(embedded, 'downloadable service-worker source exists');
  assert.match(embedded[1], /REQUIRED_CORE/);
  assert.match(embedded[1], /await cache\.addAll\(REQUIRED_CORE/);
  assert.match(embedded[1], /await cache\.put\(event\.request, response\.clone\(\)\)/);
  assert.match(embedded[1], /ummahsalah-v149-20261209/);
  assert.match(serviceWorkerSource, /await cache\.addAll\(REQUIRED_CORE/);
  assert.match(serviceWorkerSource, /await cache\.put\(event\.request, response\.clone\(\)\)/);
  assert.equal(embedded[1], serviceWorkerSource.trimEnd(), 'downloadable worker source exactly matches deployed sw.js');
});


test('RP-111 app metadata and user-owned state storage survive service-worker releases', () => {
  assert.match(appSource, /<meta name="app-version" content="2026\.12\.06-RP125"/);
  assert.match(appSource, /localStorage\.setItem\('salam_danmark_state_v1', json\)/);
  assert.match(appSource, /window\.name = 'SALAM_DK:' \+ json/);
  assert.doesNotMatch(serviceWorkerSource, /localStorage|sessionStorage|indexedDB/);
  assert.match(serviceWorkerSource, /names\s*\.filter\(\(name\) => name !== CACHE && isAppShellCache\(name\)\)/);
});


test('RP-111 update announcements are serialized across tabs with the Web Locks API', () => {
  assert.match(appSource, /navigator\.locks && typeof navigator\.locks\.request === 'function'/);
  assert.match(appSource, /navigator\.locks\.request\('ummahsalah-version-announcement', rememberAndAnnounceVersion\)/);
  assert.match(appSource, /\.catch\(rememberAndAnnounceVersion\)/);
  assert.match(appSource, /rememberAndAnnounceVersion\(\);/);
  assert.equal((appSource.match(/navigator\.serviceWorker\.register\('\.\/sw\.js'/g) || []).length, 1);
});

test('RP-111 slow network and slow cache writes cannot resolve app-shell fetch prematurely', async () => {
  let releaseNetwork;
  let releaseCache;
  let cachePutStarted;
  const networkGate = new Promise(resolve => { releaseNetwork = resolve; });
  const cacheGate = new Promise(resolve => { releaseCache = resolve; });
  const putStarted = new Promise(resolve => { cachePutStarted = resolve; });
  const harness = createLifecycleHarness({
    networkFetch: async () => { await networkGate; return new Response('slow fresh RP-111 shell'); },
    cachePutGate: cacheGate,
    onCachePutStart: cachePutStarted
  });
  const request = { url: 'https://app.example/index.html', method: 'GET', mode: 'navigate' };
  let settled = false;
  let responsePromise;
  harness.handlers.fetch({ request, respondWith(promise) { responsePromise = promise; } });
  responsePromise.then(() => { settled = true; });
  await Promise.resolve();
  assert.equal(settled, false, 'request remains pending while network is slow');
  releaseNetwork();
  await putStarted;
  await Promise.resolve();
  assert.equal(settled, false, 'request remains pending while successful response is being cached');
  releaseCache();
  const response = await responsePromise;
  assert.equal(await response.text(), 'slow fresh RP-111 shell');
  assert.equal(settled, true);
});

test('RP-111 cache quota/write failure still returns the successful network app shell', async () => {
  const harness = createLifecycleHarness({
    networkFetch: async () => new Response('network remains available'),
    cachePutFails: true
  });
  const request = { url: 'https://app.example/index.html', method: 'GET', mode: 'navigate' };
  let responsePromise;
  harness.handlers.fetch({ request, respondWith(promise) { responsePromise = promise; } });
  const response = await responsePromise;
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'network remains available');
});


test('RP-111 timezone offsets correctly handle UTC, fractional offsets and both DST hemispheres', () => {
  const zoneStart = appSource.indexOf('    function getZoneUtcOffsetHours(');
  const zoneEnd = appSource.indexOf('    function getDenmarkNowParts(', zoneStart);
  assert.ok(zoneStart >= 0 && zoneEnd > zoneStart, 'timezone offset and DST helpers are present');
  const helperSource = appSource.slice(zoneStart, zoneEnd) +
    '\nglobalThis.testZoneOffset = getZoneUtcOffsetHours;\nglobalThis.testZoneDst = isDstActiveInZone;';
  class DeviceDate extends Date {
    getTimezoneOffset() { return 300; } // Simulate a browser running in UTC-05:00.
  }
  const context = { Date: DeviceDate, Intl, Math };
  vm.runInNewContext(helperSource, context);
  const offset = context.testZoneOffset;
  assert.equal(offset('UTC', 2026, 1, 15), 0, 'bare GMT must mean UTC, not the device timezone');
  assert.equal(offset('Etc/UTC', 2026, 7, 15), 0);
  assert.equal(offset('Asia/Kathmandu', 2026, 1, 15), 5.75);
  assert.equal(offset('Asia/Kolkata', 2026, 7, 15), 5.5);
  assert.equal(offset('America/St_Johns', 2026, 1, 15), -3.5);
  assert.equal(offset('America/St_Johns', 2026, 7, 15), -2.5);
  assert.equal(offset('Europe/Copenhagen', 2026, 1, 15), 1);
  assert.equal(offset('Europe/Copenhagen', 2026, 7, 15), 2);
  assert.equal(offset('Australia/Sydney', 2026, 1, 15), 11);
  assert.equal(offset('Australia/Sydney', 2026, 7, 15), 10);
  assert.equal(context.testZoneDst('Europe/Copenhagen', 2026, 7, 15), true);
  assert.equal(context.testZoneDst('Europe/Copenhagen', 2026, 1, 15), false);
  assert.equal(context.testZoneDst('Australia/Sydney', 2026, 1, 15), true);
  assert.equal(context.testZoneDst('Australia/Sydney', 2026, 7, 15), false);
  assert.equal(context.testZoneDst('UTC', 2026, 7, 15), false);
});

test('RP-111 solar prayer cache is isolated by IANA timezone for the same coordinates and date', () => {
  const zoneStart = appSource.indexOf('    function getZoneUtcOffsetHours(');
  const zoneEnd = appSource.indexOf('    function getDenmarkNowParts(', zoneStart);
  const calcStart = appSource.indexOf('    function computePrayerTimes(');
  const calcEnd = appSource.indexOf('    function minsToHHMM(', calcStart);
  assert.ok(zoneStart >= 0 && zoneEnd > zoneStart && calcStart >= 0 && calcEnd > calcStart, 'timezone and solar calculation helpers are present');
  const helperSource = appSource.slice(zoneStart, zoneEnd) + appSource.slice(calcStart, calcEnd) +
    '\nglobalThis.testComputePrayerTimes = computePrayerTimes;';
  const context = { Date, Intl, Math, state: { highLatRule: 'OneSeventh' }, __solarCache: {} };
  vm.runInNewContext(helperSource, context);
  const calculate = context.testComputePrayerTimes;
  const utc = calculate('2026-06-21', 51.5074, -0.1278, 'MWL', 'Hanafi', 'UTC');
  const india = calculate('2026-06-21', 51.5074, -0.1278, 'MWL', 'Hanafi', 'Asia/Kolkata');
  const difference = ((india.Fajr - utc.Fajr) % 1440 + 1440) % 1440;
  assert.equal(difference, 330, 'UTC+05:30 must shift local prayer times by five hours and thirty minutes');
  assert.equal(Object.keys(context.__solarCache).length, 2, 'the solar cache must keep distinct timezone entries');
});

test('RP-111 app metadata, generated worker and canonical cache identifier are aligned', () => {
  const tick = String.fromCharCode(96);
  const marker = 'const sw = String.raw' + tick;
  const embeddedStart = appSource.indexOf(marker);
  const embeddedEnd = embeddedStart >= 0 ? appSource.indexOf(tick + ';', embeddedStart + marker.length) : -1;
  const generatedWorker = embeddedStart >= 0 && embeddedEnd > embeddedStart
    ? [null, appSource.slice(embeddedStart + marker.length, embeddedEnd)] : null;
  assert.ok(generatedWorker, 'embedded downloadable service worker is present');
  const standaloneWorker = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').trimEnd();
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  const version = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'version.json'), 'utf8'));
  assert.equal(generatedWorker[1], standaloneWorker);
  assert.match(standaloneWorker, /ummahsalah-v149-20261209/);
  assert.equal(version.version, '2026.12.06-RP125');
  assert.equal(version.restorePoint, 'RP-125');
  assert.equal(version.cache, 'ummahsalah-v149-20261209');
  assert.equal(manifest.version, version.version);
  assert.match(manifest.start_url, /v=2026\.12\.06-RP125/);
  assert.match(appSource, /2026\.12\.06-RP125/);
});


test('RP-111 prayer alert lead schedules one mosque-local Adhan reminder and suppresses duplicates', () => {
  const start = appSource.indexOf('    function checkPrayerAdhanAlerts(');
  const end = appSource.indexOf('    function tick()', start);
  assert.ok(start >= 0 && end > start, 'prayer alert scheduler is present before the live ticker');
  const helper = appSource.slice(start, end) + '\nglobalThis.testCheckPrayerAdhanAlerts = checkPrayerAdhanAlerts;';
  const today = '2026-12-04';
  const schedules = {
    [today]: { adhan: { Fajr: 420, Dhuhr: 720, Asr: 900, Maghrib: 1020, Isha: 1140 } },
    ['2026-12-05']: { adhan: { Fajr: 10, Dhuhr: 720, Asr: 900, Maghrib: 1020, Isha: 1140 } }
  };
  const toasts = [];
  const notifications = [];
  let saves = 0;
  class FakeNotification {
    static permission = 'granted';
    constructor(title, options) { notifications.push({ title, body: options.body }); }
  }
  const context = {
    state: {
      alertLead: '15',
      prayerAlerts: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true },
      lastPrayerAlertKeys: {}
    },
    window: { Notification: FakeNotification },
    Notification: FakeNotification,
    addDaysIso(iso, delta) {
      const date = new Date(iso + 'T12:00:00Z');
      date.setUTCDate(date.getUTCDate() + delta);
      return date.toISOString().slice(0, 10);
    },
    getPrayerScheduleForDate(mosque, iso) { return schedules[iso]; },
    saveState() { saves++; },
    showToast(title, message, type) { toasts.push({ title, message, type }); }
  };
  vm.runInNewContext(helper, context);
  const check = context.testCheckPrayerAdhanAlerts;
  const mosque = { id: 'test-mosque', name: 'Test Mosque' };
  check({ iso: today, hour: 6, minute: 45, second: 30 }, mosque, schedules[today]);
  check({ iso: today, hour: 6, minute: 45, second: 45 }, mosque, schedules[today]);
  assert.equal(toasts.length, 1, 'one alert is shown inside the scheduled minute');
  assert.equal(notifications.length, 1, 'one browser notification is created');
  assert.match(toasts[0].message, /Adhan in 15 minutes/);
  assert.equal(saves, 1, 'the delivered alert key is persisted once');

  // A tomorrow Fajr shortly after midnight is alerted on the previous local date.
  context.state.lastPrayerAlertKeys = {};
  toasts.length = 0;
  notifications.length = 0;
  check({ iso: today, hour: 23, minute: 55, second: 20 }, mosque, schedules[today]);
  assert.equal(toasts.length, 1, 'cross-midnight lead alert is delivered on the correct local date');
  assert.match(toasts[0].message, /Adhan in 15 minutes/);

  // The "At Mosque Iqamah time" option delegates to the existing Iqamah alert path.
  context.state.alertLead = 'iqamah';
  context.state.lastPrayerAlertKeys = {};
  toasts.length = 0;
  check({ iso: today, hour: 6, minute: 45, second: 30 }, mosque, schedules[today]);
  assert.equal(toasts.length, 0, 'Iqamah mode does not also emit an Adhan lead alert');
});

test('RP-111 disabled prayer alert toggles suppress the corresponding Adhan reminder', () => {
  const start = appSource.indexOf('    function checkPrayerAdhanAlerts(');
  const end = appSource.indexOf('    function tick()', start);
  const helper = appSource.slice(start, end) + '\nglobalThis.testCheckPrayerAdhanAlerts = checkPrayerAdhanAlerts;';
  const toasts = [];
  const context = {
    state: { alertLead: '0', prayerAlerts: { Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false }, lastPrayerAlertKeys: {} },
    window: {},
    addDaysIso(iso, delta) { return iso; },
    getPrayerScheduleForDate() { return { adhan: { Fajr: 420, Dhuhr: 720, Asr: 900, Maghrib: 1020, Isha: 1140 } }; },
    saveState() {},
    showToast(...args) { toasts.push(args); }
  };
  vm.runInNewContext(helper, context);
  context.testCheckPrayerAdhanAlerts({ iso: '2026-12-04', hour: 7, minute: 0, second: 10 }, { id: 'test', name: 'Test Mosque' }, { adhan: { Fajr: 420, Dhuhr: 720, Asr: 900, Maghrib: 1020, Isha: 1140 } });
  assert.equal(toasts.length, 0);
  assert.match(appSource, /checkPrayerAdhanAlerts\(dk, mosque, sched, \{ resume: __prayerResumeCatchup \}\)/, 'the live ticker invokes the scheduler with resume context');
});


test('RP-111 prayer alerts recover within a bounded five-minute window after foreground resume', () => {
  const start = appSource.indexOf('    function checkPrayerAdhanAlerts(');
  const end = appSource.indexOf('    function tick()', start);
  assert.ok(start >= 0 && end > start, 'prayer alert scheduler is present');
  const helper = appSource.slice(start, end) + '\nglobalThis.testCheckPrayerAdhanAlerts = checkPrayerAdhanAlerts;';
  const toasts = [];
  const context = {
    state: { alertLead: '0', prayerAlerts: { Fajr: true, Dhuhr: false, Asr: false, Maghrib: false, Isha: false }, lastPrayerAlertKeys: {} },
    window: {},
    addDaysIso(iso, delta) { return iso; },
    getPrayerScheduleForDate() { return { adhan: { Fajr: 420 } }; },
    saveState() {},
    showToast(title, message) { toasts.push({ title, message }); }
  };
  vm.runInNewContext(helper, context);
  const check = context.testCheckPrayerAdhanAlerts;
  const mosque = { id: 'resume-mosque', name: 'Resume Mosque' };
  const schedule = { adhan: { Fajr: 420 } };

  // Four minutes after Adhan: ordinary ticker must not deliver a stale alert.
  check({ iso: '2026-12-04', hour: 7, minute: 4, second: 0 }, mosque, schedule);
  assert.equal(toasts.length, 0);

  // The same bounded recovery is allowed only when the app explicitly resumes.
  check({ iso: '2026-12-04', hour: 7, minute: 4, second: 0 }, mosque, schedule, { resume: true });
  assert.equal(toasts.length, 1);
  assert.match(toasts[0].message, /Reminder recovered; Adhan was scheduled for 07:00/);

  // Repeated lifecycle events cannot replay an already delivered reminder.
  check({ iso: '2026-12-04', hour: 7, minute: 4, second: 30 }, mosque, schedule, { resume: true });
  assert.equal(toasts.length, 1);

  // Beyond the five-minute recovery boundary is deliberately not delivered.
  context.state.lastPrayerAlertKeys = {};
  toasts.length = 0;
  check({ iso: '2026-12-04', hour: 7, minute: 6, second: 0 }, mosque, schedule, { resume: true });
  assert.equal(toasts.length, 0);
});

test('RP-111 visibility, pageshow, focus and online events trigger one bounded resume tick', () => {
  const start = appSource.indexOf('    function installPrayerAlertResumeHandlers()');
  const end = appSource.indexOf("\n    window.addEventListener('DOMContentLoaded', init);", start);
  assert.ok(start >= 0 && end > start, 'resume lifecycle handler is present');
  const helper = 'let __prayerResumeCatchup = false;\n' +
    'function tick() { globalThis.recordedTicks.push({ resume: __prayerResumeCatchup }); }\n' +
    appSource.slice(start, end) + '\nglobalThis.testInstallPrayerAlertResumeHandlers = installPrayerAlertResumeHandlers;';
  const documentHandlers = {};
  const windowHandlers = {};
  let visibilityState = 'hidden';
  const ticks = [];
  const context = {
    recordedTicks: ticks,
    document: {
      get visibilityState() { return visibilityState; },
      addEventListener(name, fn) { documentHandlers[name] = fn; }
    },
    window: { addEventListener(name, fn) { windowHandlers[name] = fn; } }
  };
  vm.runInNewContext(helper, context);
  context.testInstallPrayerAlertResumeHandlers();
  assert.deepEqual(Object.keys(documentHandlers), ['visibilitychange']);
  assert.deepEqual(Object.keys(windowHandlers).sort(), ['focus', 'online', 'pageshow']);
  documentHandlers.visibilitychange();
  assert.equal(ticks.length, 0, 'hidden visibility does not run the recovery tick');
  visibilityState = 'visible';
  documentHandlers.visibilitychange();
  windowHandlers.pageshow();
  windowHandlers.focus();
  windowHandlers.online();
  assert.equal(ticks.length, 4);
  assert.ok(ticks.every(options => options.resume === true));
});

test('RP-111 app metadata, cache key and embedded worker remain aligned', () => {
  const tick = String.fromCharCode(96);
  const marker = 'const sw = String.raw' + tick;
  const embeddedStart = appSource.indexOf(marker);
  const embeddedEnd = embeddedStart >= 0 ? appSource.indexOf(tick + ';', embeddedStart + marker.length) : -1;
  const generatedWorker = embeddedStart >= 0 && embeddedEnd > embeddedStart
    ? [null, appSource.slice(embeddedStart + marker.length, embeddedEnd)] : null;
  assert.ok(generatedWorker, 'embedded downloadable service worker is present');
  const standaloneWorker = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').trimEnd();
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  const version = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'version.json'), 'utf8'));
  assert.equal(generatedWorker[1], standaloneWorker);
  assert.match(standaloneWorker, /ummahsalah-v149-20261209/);
  assert.equal(version.version, '2026.12.06-RP125');
  assert.equal(version.restorePoint, 'RP-125');
  assert.equal(version.cache, 'ummahsalah-v149-20261209');
  assert.equal(manifest.version, version.version);
  assert.match(manifest.start_url, /v=2026\.12\.06-RP125/);
  assert.match(appSource, /2026\.12\.06-RP125/);
});


test('RP-111 mosque discovery validates coordinates and accepts every Intl-valid IANA timezone', () => {
  const start = appSource.indexOf('    function haversineKm(');
  const end = appSource.indexOf('    function computeQiblah(', start);
  assert.ok(start >= 0 && end > start, 'mosque coordinate and timezone validators are present');
  const helper = appSource.slice(start, end) +
    '\nglobalThis.testValidCoordinates = isValidMosqueCoordinates;' +
    '\nglobalThis.testValidTimezone = isValidIanaTimezone;' +
    '\nglobalThis.testNormalizeMosqueName = normalizeMosqueName;';
  const context = { Intl, Date, Math };
  vm.runInNewContext(helper, context);
  assert.equal(context.testValidCoordinates(90, 180), true);
  assert.equal(context.testValidCoordinates(-90, -180), true);
  assert.equal(context.testValidCoordinates(90.01, 0), false);
  assert.equal(context.testValidCoordinates(0, -180.01), false);
  assert.equal(context.testValidCoordinates(NaN, 0), false);
  assert.equal(context.testValidTimezone('UTC'), true, 'UTC is a valid timezone even without a slash');
  assert.equal(context.testValidTimezone('Etc/UTC'), true);
  assert.equal(context.testValidTimezone('America/New_York'), true);
  assert.equal(context.testValidTimezone('Not/A_Real_Zone'), false);
  assert.equal(context.testValidTimezone(''), false);
  assert.equal(context.testNormalizeMosqueName('  MASJID—Al Noor  '), 'masjid al noor');
  assert.equal(context.testNormalizeMosqueName('مسجد النور'), 'مسجد النور');
});

test('RP-111 worldwide mosque candidates are ranked, geographically deduplicated and checked against saved mosques', () => {
  const start = appSource.indexOf('    function haversineKm(');
  const end = appSource.indexOf('    function computeQiblah(', start);
  const helper = appSource.slice(start, end) +
    '\nglobalThis.testDedupeMosqueCandidates = dedupeMosqueCandidates;';
  const context = { Intl, Date, Math };
  vm.runInNewContext(helper, context);
  const candidates = [
    { id: 'osm-node-1', name: 'Masjid Al-Noor', lat: 40.7128, lng: -74.0060 },
    { id: 'osm-way-2', name: 'MASJID AL NOOR', lat: 40.71281, lng: -74.00601 },
    { id: 'osm-node-3', name: 'Unnamed mosque', lat: 40.7130, lng: -74.0070 },
    { id: 'osm-way-4', name: '', lat: 40.7130001, lng: -74.0070001 },
    { id: 'osm-node-5', name: 'Masjid Al-Noor', lat: 40.9000, lng: -74.1000 },
    { id: 'osm-node-6', name: 'Masjid Near', lat: 40.7135, lng: -74.0075 },
    { id: 'osm-node-invalid', name: 'Bad Coordinates', lat: 91, lng: 0 }
  ];
  const existing = [{ id: 'saved-mosque', name: 'Masjid Near', lat: 40.7135, lng: -74.0075 }];
  const result = context.testDedupeMosqueCandidates(candidates, existing, 40.7127, -74.0061);
  assert.deepEqual([...result].map(item => item.id), ['osm-node-1', 'osm-node-5', 'osm-node-3']);
  assert.ok(result[0].distanceKm < result[1].distanceKm, 'named candidates are ranked by distance from the searched place');
  assert.ok(result.every(item => Number.isFinite(item.distanceKm)));
  assert.ok(result.every(item => !Object.hasOwn(item, 'normalizedName')), 'internal normalized-name keys are not leaked into stored results');
});

test('RP-112 worldwide search uses validated timezone identifiers and deduplicated nearest-first candidates', () => {
  assert.ok(appSource.includes('if (!isValidIanaTimezone(zone))'));
  assert.ok(appSource.includes('if (!isValidMosqueCoordinates(lat, lon))'));
  assert.ok(appSource.includes('dedupeMosqueCandidates(rawCandidates, MOSQUES, lat, lon).slice(0, 40)'));
  assert.equal(appSource.includes("!zone.includes('/')"), false, 'UTC and Etc timezone identifiers are not rejected merely because they lack a slash');
});

test('RP-112 malformed or unusable geocoder bounds safely fall back to a valid bounded search area', () => {
  const start = appSource.indexOf('    function haversineKm(');
  const end = appSource.indexOf('    function computeQiblah(', start);
  const helper = appSource.slice(start, end) + '\nglobalThis.testBuildMosqueSearchBounds = buildMosqueSearchBounds;';
  const context = { Intl, Date, Math, Number };
  vm.runInNewContext(helper, context);
  const fallback = context.testBuildMosqueSearchBounds({ boundingbox: ['bad', 'data'] }, 40.7, -74.0);
  assert.ok(Math.abs(fallback[0] - 40.52) < 1e-9 && Math.abs(fallback[1] + 74.22) < 1e-9 && Math.abs(fallback[2] - 40.88) < 1e-9 && Math.abs(fallback[3] + 73.78) < 1e-9);
  const inverted = context.testBuildMosqueSearchBounds({ boundingbox: ['41', '40', '-75', '-73'] }, 40.7, -74.0);
  assert.ok(inverted.every((value, index) => Math.abs(value - fallback[index]) < 1e-9));
  const edge = context.testBuildMosqueSearchBounds({ boundingbox: ['89.9', '90', '179.8', '180'] }, 89.95, 179.9);
  assert.ok(edge[0] >= -90 && edge[0] < edge[2] && edge[2] <= 90);
  assert.ok(edge[1] >= -180 && edge[1] < edge[3] && edge[3] <= 180);
  assert.equal(context.testBuildMosqueSearchBounds({}, 91, 0), null);
});

test('RP-112 timezone lookup retries transient failures but never accepts an invalid timezone', async () => {
  const start = appSource.indexOf('      async function lookupMosqueTimezone(');
  const end = appSource.indexOf('\n      async function searchWorldwideMosques()', start);
  assert.ok(start >= 0 && end > start, 'timezone lookup function exists');
  const fn = appSource.slice(start, end) + '\nglobalThis.testLookupMosqueTimezone = lookupMosqueTimezone;';
  let calls = 0;
  const context = {
    fetch: async () => {
      calls++;
      if (calls === 1) throw new Error('temporary network failure');
      return { ok: true, json: async () => ({ timeZone: 'UTC' }) };
    },
    isValidMosqueCoordinates: (lat, lng) => Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lng) && lng >= -180 && lng <= 180,
    isValidIanaTimezone: zone => { try { new Intl.DateTimeFormat('en', { timeZone: zone }); return true; } catch { return false; } },
    AbortSignal: { timeout: ms => ms },
    setTimeout: fn => { fn(); return 0; },
    Promise, encodeURIComponent
  };
  vm.runInNewContext(fn, context);
  assert.equal(await context.testLookupMosqueTimezone(0, 0), 'UTC');
  assert.equal(calls, 2);
  calls = 0;
  context.fetch = async () => { calls++; return { ok: true, json: async () => ({ timeZone: 'Not/A_Real_Zone' }) }; };
  await assert.rejects(context.testLookupMosqueTimezone(0, 0), /invalid IANA timezone/);
  assert.equal(calls, 2);
});

test('RP-114 browser notification permission state handles unsupported, insecure and iOS install requirements', () => {
  const start = appSource.indexOf('    function getBrowserNotificationState() {');
  const end = appSource.indexOf('\n    function updateBrowserNotificationStatus()', start);
  assert.ok(start >= 0 && end > start, 'browser notification state helper exists');
  const helper = appSource.slice(start, end) + '\nglobalThis.getBrowserNotificationState = getBrowserNotificationState;';
  const makeContext = ({ secure = true, available = true, permission = 'default', userAgent = 'Desktop Chrome', platform = 'Win32', maxTouchPoints = 0, standalone = false } = {}) => {
    const window = { isSecureContext: secure, matchMedia: () => ({ matches: standalone }) };
    if (available) window.Notification = { permission };
    return { window, navigator: { userAgent, platform, maxTouchPoints, standalone }, Notification: window.Notification };
  };
  let context = makeContext({ available: false });
  delete context.Notification;
  vm.runInNewContext(helper, context);
  assert.equal(context.getBrowserNotificationState(), 'unsupported');
  context = makeContext({ secure: false });
  vm.runInNewContext(helper, context);
  assert.equal(context.getBrowserNotificationState(), 'insecure');
  context = makeContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', permission: 'default' });
  vm.runInNewContext(helper, context);
  assert.equal(context.getBrowserNotificationState(), 'ios-install');
  context = makeContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', permission: 'granted', standalone: true });
  vm.runInNewContext(helper, context);
  assert.equal(context.getBrowserNotificationState(), 'granted');
  context = makeContext({ permission: 'denied' });
  vm.runInNewContext(helper, context);
  assert.equal(context.getBrowserNotificationState(), 'denied');
});

test('RP-114 local notification controls remain separate from opt-in background push and preserve in-app fallback', () => {
  assert.match(appSource, /id="browser-notif-status"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(appSource, /function updateBrowserNotificationStatus\(\)/);
  assert.match(appSource, /Notification\.requestPermission\(\)/);
  assert.match(appSource, /registration\.showNotification\(title/);
  assert.match(appSource, /browserNotifAppOpenOnly/);
  assert.match(appSource, /showToast\('In-App Alerts Active'/);
  assert.match(appSource, /navigator\.standalone === true/);
  assert.match(appSource, /display-mode: standalone/);
  const localStart = appSource.indexOf('    function updateBrowserNotificationStatus()');
  const localEnd = appSource.indexOf('\n    function renderNotificationsView()', localStart);
  assert.ok(localStart >= 0 && localEnd > localStart, 'local notification controls remain isolated');
  assert.doesNotMatch(appSource.slice(localStart, localEnd), /pushManager\.subscribe|new PushSubscription/);
  assert.match(appSource, /async function enableBackgroundPushAlerts\(\)/);
});


test('RP-114 keeps browser notification permission requests behind an explicit user action', () => {
  assert.match(appSource, /Notification\.requestPermission\(\)/);
  assert.match(appSource, /enable-browser-notif-btn/);
  assert.match(appSource, /permissionState === 'ios-install'/);
  assert.match(appSource, /permissionState === 'denied'/);
  assert.match(appSource, /registration\.showNotification\(title/);
  assert.match(appSource, /browserNotifAppOpenOnly/);
});



test('RP-115 explains denied notification permission without repeating the prompt and preserves unsupported fallback', () => {
  assert.match(appSource, /if \(permissionState === 'denied'\) \{[\s\S]{0,260}showToast\('Browser Alerts Blocked'/);
  assert.match(appSource, /permissionState === 'unsupported' \|\| permissionState === 'insecure'/);
  assert.match(appSource, /showToast\('In-App Alerts Active'/);
  assert.match(appSource, /browserNotifUnsupported/);
  assert.match(appSource, /browserNotifDenied/);
});


test('RP-116 keeps the in-app prayer reminder toast when browser notifications are denied or unsupported', () => {
  const start = appSource.indexOf('    function checkPrayerAdhanAlerts(');
  const end = appSource.indexOf('\n    function tick()', start);
  assert.ok(start >= 0 && end > start, 'prayer alert scheduler exists');
  const scheduler = appSource.slice(start, end) + '\nglobalThis.runPrayerAlertScheduler = checkPrayerAdhanAlerts;';

  const runCase = ({ supported, permission }) => {
    const toasts = [];
    const context = {
      state: {
        alertLead: 0,
        prayerAlerts: { Fajr: true, Dhuhr: false, Asr: false, Maghrib: false, Isha: false },
        lastPrayerAlertKeys: {}
      },
      saveState() {},
      showToast: (...args) => toasts.push(args),
      window: supported ? { Notification: {} } : {},
      Notification: { permission },
      navigator: {}
    };
    vm.runInNewContext(scheduler, context);
    const args = [
      { iso: '2026-12-05', hour: 5, minute: 0, second: 20 },
      { id: 'mosque-test', name: 'Test Mosque' },
      { adhan: { Fajr: 300 } },
      {}
    ];
    context.runPrayerAlertScheduler(...args);
    context.runPrayerAlertScheduler(...args);
    return toasts;
  };

  for (const state of [
    { supported: true, permission: 'denied' },
    { supported: false, permission: 'default' }
  ]) {
    const toasts = runCase(state);
    assert.equal(toasts.length, 1, 'one in-app reminder is shown for each unsupported/denied state');
    assert.match(toasts[0][0], /Prayer Reminder — Fajr/);
    assert.match(toasts[0][1], /Test Mosque/);
    assert.equal(toasts[0][2], 'alert');
  }
});


test('RP-125 renders Arabic and translation separately and scopes audio word-sync to Arabic spans', () => {
  assert.match(appSource, /<p class="quran-ar-text[^"]*"[^>]*>\$\{wrapQuranWords\(a\.text\)\}<\/p>/);
  assert.match(appSource, /<p class="quran-en-text[^"]*"[^>]*>\$\{enText\}<\/p>/);
  assert.match(appSource, /const wordSpans = Array\.from\(rowEl\.querySelectorAll\('\.quran-word'\)\)/);
  assert.match(appSource, /attachWordSync\(__quranAudio, rowEl\)/);
  assert.doesNotMatch(appSource, /quran-en-text[^\n]*quran-word/);
});
