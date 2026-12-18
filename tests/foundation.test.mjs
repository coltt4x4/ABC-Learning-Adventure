import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {StorageManager, SAVE_KEY} from '../abc/js/storage.js';
import {LanguageManager} from '../abc/js/language.js';

function localStore(initial = {}) {
  const data = new Map(Object.entries(initial));
  globalThis.localStorage = {
    getItem: k => data.get(k) ?? null,
    setItem: (k,v) => data.set(k, String(v)),
    removeItem: k => data.delete(k)
  };
  return data;
}

test('preferences persist and validated types are retained', () => {
  localStore();
  const s = new StorageManager().init();
  assert(s.setPreferences({difficulty:3, highContrast:true, reducedMotion:true, musicEnabled:true, speechRate:1.1}));
  const p = new StorageManager().init().getPreferences();
  assert.equal(p.difficulty,3); assert.equal(p.highContrast,true);
  assert.equal(p.reducedMotion,true); assert.equal(p.musicEnabled,true);
  assert.equal(p.speechRate,1.1);
  assert(s.setPreferences({difficulty:99, speechRate:0, speechEnabled:'yes', unknown:'ignored'}));
  assert.equal(s.getPreferences().difficulty,1);
  assert.equal(s.getPreferences().speechEnabled,true);
  assert.equal(s.getPreferences().unknown,undefined);
});

test('language progress is independent and reset never clears other game keys', () => {
  const data=localStore({'other-game.save':'keep'});
  const s=new StorageManager().init();
  s.setPreferences({difficulty:2});
  s.setProgress('en',{lettersPracticed:['a','a'],correctAnswers:{a:2,b:-1}});
  s.setProgress('es',{lettersPracticed:['b']});
  assert.deepEqual(s.getProgress('en').lettersPracticed,['a']);
  assert.deepEqual(s.getProgress('en').correctAnswers,{a:2});
  assert.deepEqual(s.getProgress('es').lettersPracticed,['b']);
  assert.equal(s.setProgress('__proto__',{}),false);
  assert(s.resetProgress());
  assert.deepEqual(s.getProgress('en').lettersPracticed,[]);
  assert.equal(s.getPreferences().difficulty,2);
  assert.equal(data.get('other-game.save'),'keep');
});

test('corrupt data recovered with original retained', () => {
  const data=localStore({[SAVE_KEY]:'{malformed'});
  const s=new StorageManager().init();
  assert.equal(s.getPreferences().language,'en');
  assert.equal(data.get(SAVE_KEY+'.recovery'),'{malformed');
  assert.equal(JSON.parse(data.get(SAVE_KEY)).schemaVersion,1);
  assert.match(s.warning,/repaired/);
});

test('malformed same-version records validated and valid language records preserved', () => {
  localStore({[SAVE_KEY]:JSON.stringify({schemaVersion:1,preferences:{difficulty:99},progressByLanguage:{en:{lettersPracticed:['a',5]},es:{lettersPracticed:['b']}},globalAchievements:7})});
  const s=new StorageManager().init();
  assert.equal(s.getPreferences().difficulty,1);
  assert.deepEqual(s.getProgress('en').lettersPracticed,['a']);
  assert.deepEqual(s.getProgress('es').lettersPracticed,['b']);
  assert.deepEqual(s.getGlobalAchievements(),[]);
});

test('legacy migration and future schema protection', () => {
  localStore({[SAVE_KEY]:JSON.stringify({schemaVersion:0,preferences:{language:'en',difficulty:2},progress:{lettersPracticed:['a']}})});
  let s=new StorageManager().init();
  assert.equal(s.getPreferences().difficulty,2);
  assert.deepEqual(s.getProgress('en').lettersPracticed,['a']);
  const raw='{"schemaVersion":999,"preferences":{"difficulty":2}}';
  const data=localStore({[SAVE_KEY]:raw});
  s=new StorageManager().init();
  assert.equal(s.setPreferences({difficulty:3}),false);
  assert.equal(s.getPreferences().difficulty,3);
  assert.equal(data.get(SAVE_KEY),raw);
  assert.equal(s.resetProgress(),false);
});

test('blocked local storage falls back to temporary preferences', () => {
  globalThis.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
  const s=new StorageManager().init();
  assert.equal(s.setPreferences({difficulty:3}),false);
  assert.equal(s.getPreferences().difficulty,3);
  assert.match(s.warning,/temporary/);
});

test('valid backup imports; invalid backup cannot erase existing progress', () => {
  localStore();
  const s=new StorageManager().init();
  s.setProgress('es',{lettersPracticed:['b']});
  const backup=s.exportProgress();
  s.resetProgress();
  assert(s.importProgress(backup));
  const before=s.exportProgress();
  assert.equal(s.importProgress('{"schemaVersion":1,"preferences":{},"progressByLanguage":{},"globalAchievements":[]}'),false);
  assert.equal(s.importProgress('not json'),false);
  assert.equal(s.exportProgress(),before);
});

test('failed import write preserves current memory', () => {
  localStore();
  const s=new StorageManager().init();
  s.setProgress('en',{lettersPracticed:['a']});
  const current=s.exportProgress();
  const backup=JSON.parse(current); backup.preferences.difficulty=3;
  globalThis.localStorage.setItem=()=>{throw Error('quota')};
  assert.equal(s.importProgress(JSON.stringify(backup)),false);
  assert.equal(s.exportProgress(),current);
});

test('language manager loads actual 26-letter pack, falls back from unsupported language', async () => {
  const previousFetch=globalThis.fetch;
  globalThis.document={documentElement:{}};
  globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(fileURLToPath(url),'utf8'))});
  try {
    const l=await new LanguageManager().init('es');
    assert.equal(l.getCurrentLanguage(),'en');
    assert.deepEqual(l.getSupportedLanguages(),['en']);
    assert.equal(l.getAlphabet().map(x=>x.uppercase).join(''),'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    assert.equal(l.getAlphabet()[25].exampleWord,'Zebra');
    assert.equal(l.setLanguage('es'),false);
    await assert.rejects(l.loadLanguageData('../unknown'),/Unsupported/);
    assert.equal(document.documentElement.lang,'en');
  } finally { globalThis.fetch=previousFetch; }
});

test('missing or incomplete English data rejects initialization', async () => {
  const previousFetch=globalThis.fetch;
  try {
    globalThis.fetch=async()=>({ok:false});
    await assert.rejects(new LanguageManager().init(),/could not be loaded/);
    const data=JSON.parse(await readFile(new URL('../abc/languages/en.json',import.meta.url),'utf8'));
    data.alphabet=data.alphabet.slice(0,3);
    globalThis.fetch=async()=>({ok:true,json:async()=>data});
    await assert.rejects(new LanguageManager().init(),/Invalid language data/);
  } finally { globalThis.fetch=previousFetch; }
});

test('service worker precaches real files and isolates cache deletion and requests', async () => {
  const source=await readFile(new URL('../abc/sw.js',import.meta.url),'utf8');
  const scope='https://example.test/abc/';
  const callbacks={}, cacheMap=new Map(), removed=[];
  const cache={
    async addAll(files) {
      for(const file of files) {
        const path=new URL(file).pathname;
        await stat(new URL('../'+path.slice(1),import.meta.url));
        cacheMap.set(file,'cached:'+path);
      }
    },
    async match(key) {return cacheMap.get(typeof key==='string'?key:key.url);}
  };
  vm.runInNewContext(source,{
    URL, fetch:async request=>'network:'+request.url,
    self:{registration:{scope},addEventListener:(name,fn)=>callbacks[name]=fn,clients:{claim:async()=>{}},skipWaiting:async()=>{}},
    caches:{open:async()=>cache,keys:async()=>['leo-interactive-other','leo-interactive-abc-/abc/-old','leo-interactive-abc-/another/abc/-old','leo-interactive-abc-/abc/-v0.1.2'],delete:async k=>removed.push(k)}
  });
  let tasks=[];
  callbacks.install({waitUntil:p=>tasks.push(p)});
  await Promise.all(tasks);
  assert.equal(cacheMap.size,39);
  tasks=[];
  callbacks.activate({waitUntil:p=>tasks.push(p)});
  await Promise.all(tasks);
  assert.deepEqual(removed,['leo-interactive-abc-/abc/-old']);
  const request=async(url,mode='navigate')=>{
    let answer;
    callbacks.fetch({request:{url,mode,method:'GET'},respondWith:p=>answer=p});
    return answer;
  };
  assert.equal(await request(scope),'cached:/abc/index.html');
  assert.equal(await request(scope+'languages/en.json','cors'),'cached:/abc/languages/en.json');
  assert.equal(await request('https://example.test/other/index.html'),undefined);
  assert.equal(await request('https://unrelated.test/abc/index.html'),undefined);
});

test('HTML and manifest dependencies exist and are local',async()=>{
  const html=await readFile(new URL('../abc/index.html',import.meta.url),'utf8');
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if(match[1].startsWith('#')) continue;
    assert(match[1].startsWith('./'));
    await stat(new URL('../abc/'+match[1],import.meta.url));
  }
  const manifest=JSON.parse(await readFile(new URL('../abc/manifest.webmanifest',import.meta.url),'utf8'));
  assert.equal(manifest.scope,'./'); assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) await stat(new URL('../abc/'+icon.src,import.meta.url));
});

test('router renders actual alphabet, navigates without changing history during Back, and saves settings (DOM mock)', async () => {
  // This small DOM double tests control wiring, not real-browser layout or accessibility.
  class Node {
    constructor(tag) { this.tagName=tag; this.children=[]; this.events={}; this.textContent=''; this.className=''; this.dataset={}; this.value=''; this.checked=false; }
    append(...nodes) { this.children.push(...nodes); }
    prepend(...nodes) { this.children.unshift(...nodes); }
    replaceChildren(...nodes) { this.children=nodes; }
    addEventListener(name,fn) { (this.events[name]??=[]).push(fn); }
    setAttribute(name,value) { this[name]=value; }
    focus(){ this.focused=true; }
    click(){ for(const fn of this.events.click||[]) fn({target:this}); }
    change(){ for(const fn of this.events.change||[]) fn({target:this}); }
    find(fn) { if(fn(this)) return this; for(const child of this.children){const found=child.find?.(fn); if(found) return found;} }
    querySelector(selector){return this.find(x=>selector==='h2'?x.tagName==='h2':selector==='[role="status"]'?x.role==='status':x.id===selector.slice(1));}
    queryAll(fn){return [ ...(fn(this)?[this]:[]), ...this.children.flatMap(x=>x.queryAll?.(fn)||[]) ];}
  }
  localStore();
  const {storageManager}=await import('../abc/js/storage.js');
  const {languageManager}=await import('../abc/js/language.js');
  const previousFetch=globalThis.fetch;
  const classes=new Set();
  const root=new Node('div');
  globalThis.document={documentElement:{classList:{toggle:(key,on)=>on?classes.add(key):classes.delete(key)}},createElement:tag=>new Node(tag),getElementById:()=>root};
  const events={};
  globalThis.window={addEventListener:(name,fn)=>events[name]=fn};
  let hash='',writes=0;
  globalThis.location={get hash(){return hash;},set hash(v){hash='#'+v.replace(/^#/,'');writes++;events.hashchange?.();}};
  globalThis.history={replaceState:(_,__,v)=>{hash=v;}};
  globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(fileURLToPath(url),'utf8'))});
  try{
    await languageManager.init();
    storageManager.init();
    const {Router}=await import('../abc/js/router.js');
    const r=new Router(root).init();
    assert.equal(r.currentRoute,'home');
    assert.equal(root.queryAll(n=>n.disabled===true).length,7);
    root.find(n=>n.tagName==='button'&&n.textContent==='Learn the Alphabet').click();
    assert.equal(r.currentRoute,'learn'); assert.equal(root.queryAll(n=>n.className==='letter-card').length,26);
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/apple.webp');
    root.find(n=>n.textContent==='Next →').click();
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/ball.webp');
    root.find(n=>n['aria-label']==='Z z, Zebra').click();
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/zebra.webp');
    assert.equal(root.find(n=>n.textContent==='Next →').disabled,true);
    root.find(n=>n['aria-label']==='A a, Apple').click();
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/apple.webp');
    root.find(n=>n.tagName==='button'&&n.textContent==='Back to Home').click();
    root.find(n=>n.tagName==='button'&&n.textContent==='Settings').click();
    const d=root.querySelector('#difficulty-select');d.value='3';d.change();
    const h=root.querySelector('#high-contrast-toggle');h.checked=true;h.change();
    assert.equal(storageManager.getPreferences().difficulty,3);
    assert(classes.has('high-contrast'));
    assert.equal(root.querySelector('#language-select').children.length,1);
    const before=writes;
    hash='#home';events.hashchange();
    assert.equal(r.currentRoute,'home');assert.equal(writes,before);
    hash='#settings';events.hashchange();
    assert.equal(root.querySelector('#difficulty-select').value,'3');
    hash='#invalid';events.hashchange();
    assert.equal(hash,'#home');assert.equal(writes,before);
  } finally {globalThis.fetch=previousFetch;}
});
