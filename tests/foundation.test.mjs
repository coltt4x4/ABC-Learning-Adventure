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

test('language manager loads all four actual alphabet packs and falls back from unsupported language', async () => {
  const previousFetch=globalThis.fetch;
  globalThis.document={documentElement:{}};
  globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(fileURLToPath(url),'utf8'))});
  try {
    const l=await new LanguageManager().init('es');
    assert.equal(l.getCurrentLanguage(),'es');
    assert.deepEqual(l.getSupportedLanguages(),['en','es','fr','de']);
    assert.equal(l.getAlphabet().map(x=>x.uppercase).join(''),'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ');
    assert.equal(l.getAlphabet()[14].exampleWord,'ñandú');
    assert.equal(l.getLocale(),'es-ES');
    assert(l.setLanguage('fr'));
    assert.equal(l.getAlphabet()[4].exampleWord,'éléphant');
    assert(l.setLanguage('de'));
    assert.equal(l.getAlphabet()[2].exampleWord,'Chamäleon');
    assert(l.setLanguage('en'));
    assert.equal(l.getAlphabet().map(x=>x.uppercase).join(''),'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    assert.equal(l.getAlphabet()[25].exampleWord,'Zebra');
    assert.equal(l.getAlphabet()[24].exampleWord,'Yo-yo');
    assert.equal(l.getAlphabet()[24].illustrationId,'yo-yo');
    assert.equal(l.setLanguage('it'),false);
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
  const currentCache = 'leo-interactive-abc-/abc/-' + source.match(/const CACHE = PREFIX \+ '([^']+)'/)[1];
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
    caches:{open:async()=>cache,keys:async()=>['leo-interactive-other','leo-interactive-abc-/abc/-old','leo-interactive-abc-/another/abc/-old','leo-interactive-abc-/abc/-v0.1.3','leo-interactive-abc-/abc/-v0.1.4','leo-interactive-abc-/abc/-v0.1.5',currentCache],delete:async k=>removed.push(k)}
  });
  let tasks=[];
  callbacks.install({waitUntil:p=>tasks.push(p)});
  await Promise.all(tasks);
  assert.equal(cacheMap.size,68);
  tasks=[];
  callbacks.activate({waitUntil:p=>tasks.push(p)});
  await Promise.all(tasks);
  assert.deepEqual(removed,['leo-interactive-abc-/abc/-old','leo-interactive-abc-/abc/-v0.1.3','leo-interactive-abc-/abc/-v0.1.4','leo-interactive-abc-/abc/-v0.1.5']);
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

test('HTML and manifest assets are local with an explicit site navigation link',async()=>{
  const html=await readFile(new URL('../abc/index.html',import.meta.url),'utf8');
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if(match[1].startsWith('#') || match[0]==='href="https://leo-interactive.coltt4x4.workers.dev/#games"') continue;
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
    const spoken=[];
    let cancelled=0;
    const mockSpeech={cancel(){cancelled++;},play(letter,kind,locale,prefs){spoken.push([letter.id,kind,locale,prefs.speechRate]);}};
    const r=new Router(root,mockSpeech).init();
    assert.equal(r.currentRoute,'home');
    assert.equal(root.queryAll(n=>n.disabled===true).length,0);
    assert(root.find(n=>n.textContent==='Start matching'));
    root.find(n=>n.tagName==='button'&&n.textContent==='Start flashcards').click();
    assert.equal(r.currentRoute,'learn'); assert.equal(root.queryAll(n=>n.className==='letter-card').length,26);
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/apple.webp');
    root.find(n=>n['aria-label']==='Hear letter A').click();
    root.find(n=>n['aria-label']==='Hear word Apple').click();
    assert.deepEqual(spoken,[['a','letter','en-US',.8],['a','word','en-US',.8]]);
    const stopped=cancelled;
    root.find(n=>n.textContent==='Next →').click();
    assert(cancelled>stopped);
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/ball.webp');
    root.find(n=>n['aria-label']==='Hear word Ball').click();
    assert.deepEqual(spoken.at(-1),['b','word','en-US',.8]);
    root.find(n=>n['aria-label']==='Z z, Zebra').click();
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/zebra.webp');
    assert.equal(root.find(n=>n.textContent==='Next →').disabled,true);
    root.find(n=>n['aria-label']==='A a, Apple').click();
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/apple.webp');
    root.find(n=>n.textContent==='Try Level 2: Match pictures').click();
    assert.equal(r.currentRoute,'match-picture');
    let choose=(side,id)=>root.find(n=>n.dataset.side===side&&n.dataset.id===id);
    choose('letter','a').click(); choose('picture','b').click();
    assert.equal(root.find(n=>n.className==='match-feedback').textContent,'Not quite. Try another pair!');
    assert.equal(storageManager.getProgress('en').lettersPracticed.length,0);
    assert.equal(spoken.length,3);
    choose('picture','a').click(); choose('letter','a').click();
    assert.deepEqual(spoken.at(-1),['a','word','en-US',.8]);
    assert.equal(choose('letter','a').disabled,true);
    assert.equal(choose('picture','a').disabled,true);
    choose('letter','b').click(); choose('picture','b').click();
    choose('picture','c').click(); choose('letter','c').click();
    assert.equal(root.find(n=>n.textContent==='Next round →').hidden,false);
    root.find(n=>n.textContent==='Next round →').click();
    assert(choose('letter','d'));
    assert.equal(root.find(n=>n.className==='match-score').textContent,'3 / 26 matched');
    assert.deepEqual(storageManager.getProgress('en').lettersPracticed,['a','b','c']);
    root.find(n=>n.tagName==='button'&&n.textContent==='Back to Home').click();
    root.find(n=>n.textContent==='My Achievements').click();
    assert.equal(r.currentRoute,'achievements');
    assert(root.find(n=>n.textContent==='3 / 26'));
    root.find(n=>n.textContent==='Back to Home').click();
    root.find(n=>n.tagName==='button'&&n.textContent==='Settings').click();
    const d=root.querySelector('#difficulty-select');d.value='3';d.change();
    const h=root.querySelector('#high-contrast-toggle');h.checked=true;h.change();
    assert.equal(storageManager.getPreferences().difficulty,3);
    assert(classes.has('high-contrast'));
    assert.equal(root.querySelector('#language-select').children.length,4);
    const voice=root.querySelector('#voice-select');
    assert(voice.children.length>=1);
    assert(voice.children.some(option=>option.value==='basic'));
    voice.value='basic';voice.change();
    assert.equal(storageManager.getPreferences().voice,'basic');
    root.find(n=>n.textContent==='Hear voice preview').click();
    assert.deepEqual(spoken.at(-1),['a','word','en-US',.8]);
    const before=writes;
    hash='#home';events.hashchange();
    assert.equal(r.currentRoute,'home');assert.equal(writes,before);
    hash='#settings';events.hashchange();
    assert.equal(root.querySelector('#difficulty-select').value,'3');
    hash='#invalid';events.hashchange();
    assert.equal(hash,'#home');assert.equal(writes,before);
    const originalEnglish=storageManager.getProgress('en');
    r.navigateTo('settings');
    root.querySelector('#language-select').value='es';
    root.querySelector('#language-select').change();
    assert.equal(storageManager.getPreferences().language,'es');
    assert.equal(storageManager.getPreferences().voice,'basic');
    assert.equal(root.querySelector('#voice-select').children.length,1);
    r.navigateTo('learn');
    assert.equal(root.queryAll(n=>n.className==='letter-card').length,27);
    root.find(n=>n['aria-label']==='Ñ ñ, ñandú').click();
    assert.equal(root.find(n=>n.className==='study-picture').src,'./assets/illustrations/rhea.webp');
    assert.equal(root.find(n=>n.className==='study-word').lang,'es-ES');
    root.find(n=>n['aria-label']==='Hear word ñandú').click();
    assert.deepEqual(spoken.at(-1),['ñ','word','es-ES',.8]);
    assert(storageManager.getProgress('es').lettersEncountered.includes('ñ'));
    assert.deepEqual(storageManager.getProgress('en'), originalEnglish);
    r.navigateTo('match-picture');
    choose('letter','a').click();choose('picture','a').click();
    assert(storageManager.getProgress('es').lettersPracticed.includes('a'));
    assert.deepEqual(spoken.at(-1),['a','word','es-ES',.8]);
    for(const code of ['fr','de','en']) {
      r.navigateTo('settings');
      root.querySelector('#language-select').value=code;
      root.querySelector('#language-select').change();
      r.navigateTo('learn');
      assert.equal(root.queryAll(n=>n.className==='letter-card').length,26);
    }
    assert.equal(storageManager.getPreferences().voice,'basic');
    assert.deepEqual(storageManager.getProgress('en'),originalEnglish);
  } finally {globalThis.fetch=previousFetch;}
});

test('matching rules accept either order, allow re-selection, and reject duplicate scoring', async () => {
  const {MatchingGame} = await import('../abc/js/matching.js');
  const alphabet = ['a','b','c'].map(id=>({id}));
  const g = new MatchingGame(alphabet, 3, ()=>0.99);
  assert.notDeepEqual(g.pictures.map(x=>x.id),g.letters.map(x=>x.id));
  assert.equal(g.choose('letter','a').kind,'selected');
  assert.equal(g.choose('letter','a').kind,'cleared');
  assert.equal(g.choose('picture','b').kind,'selected');
  assert.equal(g.choose('picture','a').kind,'selected');
  assert.deepEqual(g.choose('letter','b'),{kind:'incorrect',letterId:'b',pictureId:'a'});
  assert.equal(g.totalMatched,0);
  assert.equal(g.selected,null);
  assert.equal(g.choose('bad','a').kind,'ignored');
  assert.equal(g.choose('letter','unknown').kind,'ignored');
  assert.equal(g.choose('picture','a').kind,'selected');
  assert.equal(g.choose('letter','a').kind,'correct');
  assert.equal(g.choose('picture','a').kind,'ignored');
  assert.equal(g.totalMatched,1);
  assert.equal(g.nextRound(),false);
  assert.equal(g.choose('letter','b').kind,'selected');
  assert.equal(g.choose('picture','b').kind,'correct');
  g.choose('picture','c');
  assert.equal(g.choose('letter','c').complete,true);
  assert.equal(g.nextRound(),false);
});

test('every difficulty reaches all 26 letters exactly once without a single-choice final round', async () => {
  const {MatchingGame} = await import('../abc/js/matching.js');
  const alphabet=JSON.parse(await readFile(new URL('../abc/languages/en.json',import.meta.url),'utf8')).alphabet;
  for(const difficulty of [3,4,5]) {
    const g=new MatchingGame(alphabet,difficulty,()=>.99);
    const ids=[];
    while(!g.complete) {
      assert(g.letters.length>=2 && g.letters.length<=difficulty);
      assert.deepEqual(g.letters.map(x=>x.id).sort(),g.pictures.map(x=>x.id).sort());
      assert.notDeepEqual(g.letters.map(x=>x.id),g.pictures.map(x=>x.id));
      for(const letter of g.letters) {
        assert.equal(g.choose('picture',letter.id).kind,'selected');
        assert.equal(g.choose('letter',letter.id).kind,'correct');
        ids.push(letter.id);
      }
      assert.equal(g.roundComplete,true);
      if(!g.complete) assert(g.nextRound());
    }
    assert.equal(g.totalMatched,26);
    assert.equal(new Set(ids).size,26);
    assert.deepEqual(ids,alphabet.map(x=>x.id));
  }
});

test('flashcard exploration and matching awards persist separately; replay increments only correct matches', async () => {
  const {recordFlashcard, recordMatch}=await import('../abc/js/matching.js');
  const alphabet = ['a','b','c'].map(id=>({id}));
  localStore();
  let s=new StorageManager().init();
  for(const {id} of alphabet) assert(recordFlashcard(s,'en',alphabet,id));
  assert(recordFlashcard(s,'en',alphabet,'a'));
  let p=s.getProgress('en');
  assert.deepEqual(p.completedActivities,['flashcards']);
  assert.deepEqual(p.achievements,['flashcard-explorer']);
  assert.deepEqual(p.lettersPracticed,[]);
  assert.deepEqual(p.correctAnswers,{});
  for(const {id} of alphabet) assert(recordMatch(s,'en',alphabet,id));
  assert(recordMatch(s,'en',alphabet,'a'));
  assert.equal(recordMatch(s,'en',alphabet,'unknown'),false);
  s=new StorageManager().init();
  p=s.getProgress('en');
  assert.deepEqual(p.achievements,['flashcard-explorer','matching-champion']);
  assert.deepEqual(p.completedActivities,['flashcards','letter-picture-match']);
  assert.deepEqual(p.lettersPracticed,['a','b','c']);
  assert.deepEqual(p.correctAnswers,{a:2,b:1,c:1});
  assert.deepEqual(s.getProgress('es').achievements,[]);
});

test('local speech selects the exact locale without sending words to remote services', async () => {
  const {Pronunciation, localVoice}=await import('../abc/js/speech.js');
  const remote={lang:'en-US',localService:false,default:true};
  const wrong={lang:'es-US',localService:true,default:true};
  const gb={lang:'en-GB',localService:true,default:true};
  const us={lang:'en-US',localService:true};
  const synth={ getVoices:()=>[remote,wrong,gb,us], spoken:[],cancelled:0,
    speak(u){this.spoken.push(u);u.onstart();}, cancel(){this.cancelled++;} };
  class Utterance { constructor(text){this.text=text;} }
  const speech=new Pronunciation({synth,Utterance,Audio:null,recordings:{}});
  const prefs={speechEnabled:true,speechRate:.9};
  const letter={id:'a',letterName:'A',spokenName:'ay',exampleWord:'Apple'};
  const messages=[];
  assert.equal(localVoice(synth,'en-US'),us);
  assert.equal(localVoice(synth,'en-AU'),gb);
  assert.equal(localVoice(synth,'fr-FR'),null);
  assert(speech.play(letter,'letter','en-US',prefs,m=>messages.push(m)));
  assert.equal(synth.spoken[0].text,'ay');
  assert.equal(synth.spoken[0].voice,us);
  assert.equal(synth.spoken[0].rate,.9);
  assert(speech.play(letter,'word','en-US',prefs,m=>messages.push(m)));
  assert.equal(synth.spoken[1].text,'Apple');
  assert.equal(synth.cancelled,1);
  synth.spoken[0].onend(); // stale event cannot change the current status
  assert.equal(messages.at(-1),'Playing pronunciation…');
  synth.spoken[1].onend();
  assert.equal(messages.at(-1),'');
  assert.equal(speech.play(letter,'word','en-US',{...prefs,speechEnabled:false},m=>messages.push(m)),false);
  assert.match(messages.at(-1),/turned off/);
  assert.equal(synth.spoken.length,2);
});

test('bundled audio covers both sounds for every English letter and works without installed voices', async () => {
  const {Pronunciation}=await import('../abc/js/speech.js');
  const {ENGLISH_AUDIO}=await import('../abc/js/en-pronunciation.js');
  const pack=JSON.parse(await readFile(new URL('../abc/languages/en.json', import.meta.url),'utf8'));
  assert.equal(Object.keys(ENGLISH_AUDIO).length,26);
  for(const letter of pack.alphabet) {
    assert.equal(typeof letter.spokenName,'string');
    for(const kind of ['letter','word']) {
      const bytes=Buffer.from(ENGLISH_AUDIO[letter.id][kind],'base64');
      assert(bytes.length>500);
      assert(bytes.subarray(0,3).toString()==='ID3' || bytes[0]===0xff);
    }
  }
  assert.equal(pack.alphabet.at(-1).spokenName,'zee');
  const players=[];
  class Audio {
    constructor(src){this.src=src;this.preservesPitch=false;players.push(this);}
    play(){this.started=true;return Promise.resolve();}
    pause(){this.paused=true;}
  }
  const speech=new Pronunciation({synth:{getVoices:()=>[{localService:false,lang:'en-US'}]},Audio,recordings:{},multilingualRecordings:{}});
  const prefs={speechEnabled:true,speechRate:.8};
  const messages=[];
  assert(speech.play(pack.alphabet[0],'letter','en-US',prefs,m=>messages.push(m)));
  assert.equal(players[0].src,'data:audio/mpeg;base64,'+ENGLISH_AUDIO.a.letter);
  assert.equal(players[0].playbackRate,.8);
  assert.equal(players[0].preservesPitch,true);
  assert(speech.play(pack.alphabet[0],'word','en-US',prefs,m=>messages.push(m)));
  assert(players[0].paused);
  assert.equal(players[1].src,'data:audio/mpeg;base64,'+ENGLISH_AUDIO.a.word);
  players[0].onended();
  await Promise.resolve();
  assert.equal(messages.at(-1),'Playing pronunciation…');
  speech.cancel();
  assert(players[1].paused);
  assert.equal(speech.play(pack.alphabet[0],'word','es-ES',prefs,m=>messages.push(m)),false);
  assert.match(messages.at(-1),/unavailable/);
  assert.equal(players.length,2);
});

test('English playback uses browser media audio even when a system voice is installed', async () => {
  const {Pronunciation}=await import('../abc/js/speech.js');
  const played=[];
  class Audio { constructor(src){played.push(src);} play(){return Promise.resolve();} pause(){} }
  class Utterance { constructor(text){this.text=text;} }
  let nativeCalls=0;
  const synth={getVoices:()=>[{lang:'en-US',localService:true}],speak(){nativeCalls++;},cancel(){}};
  const speech=new Pronunciation({synth,Utterance,Audio,recordings:{},multilingualRecordings:{}});
  assert(speech.play({id:'a',spokenName:'ay',exampleWord:'Apple'},'word','en-US',{speechEnabled:true,speechRate:.8}));
  assert.equal(played.length,1);
  assert.equal(nativeCalls,0);
  assert(played[0].startsWith('data:audio/mpeg;base64,'));
  speech.cancel();
});

test('new voice preference preserves old saves and backups and rejects unknown voice IDs', () => {
  localStore();
  const original=new StorageManager().init();
  original.setProgress('en',{lettersPracticed:['a']});
  const old=JSON.parse(original.exportProgress());
  delete old.preferences.voice;
  const data=localStore({[SAVE_KEY]:JSON.stringify(old)});
  const s=new StorageManager().init();
  assert.equal(s.getPreferences().voice,'auto');
  assert.deepEqual(s.getProgress('en').lettersPracticed,['a']);
  assert(!data.has(SAVE_KEY+'.recovery'));
  assert(s.setPreferences({voice:'kristin'}));
  assert.equal(new StorageManager().init().getPreferences().voice,'kristin');
  assert(s.importProgress(JSON.stringify(old)));
  assert.equal(s.getPreferences().voice,'auto');
  const invalid=JSON.parse(s.exportProgress());
  invalid.preferences.voice='unknown';
  assert.equal(s.importProgress(JSON.stringify(invalid)),false);
});

test('complete natural voice banks are selectable; incomplete banks fall back safely', async () => {
  const {ENGLISH_AUDIO}=await import('../abc/js/en-pronunciation.js');
  const {Pronunciation, availableVoices,resolveVoiceId}=await import('../abc/js/speech.js');
  // Test routing with unique mock bank data, not with actual synthesized Piper audio.
  const recordings={
    ljspeech:{...ENGLISH_AUDIO,a:{letter:'lj-letter',word:'lj-word'}},
    kristin:{...ENGLISH_AUDIO,a:{letter:'k-letter',word:'k-word'}},
    norman:{...ENGLISH_AUDIO,a:{letter:'n-letter',word:'n-word'}}
  };
  assert.deepEqual(availableVoices(recordings).map(v=>v.id),['ljspeech','kristin','norman','basic']);
  assert.equal(resolveVoiceId('auto',recordings),'ljspeech');
  assert.equal(resolveVoiceId('norman',recordings),'norman');
  assert.equal(resolveVoiceId('norman',{kristin:recordings.kristin,norman:{a:{word:'x'}}}),'kristin');
  assert.equal(resolveVoiceId('auto',{}),'basic');
  const output=[];
  class Audio {
    constructor(src){output.push(src);}
    play(){return Promise.resolve();}
    pause(){}
  }
  const speech=new Pronunciation({Audio,recordings});
  const letter={id:'a',spokenName:'ay',exampleWord:'Apple'};
  const prefs={speechEnabled:true,speechRate:1};
  speech.play(letter,'word','en-US',{...prefs,voice:'auto'});
  speech.play(letter,'word','en-US',{...prefs,voice:'kristin'});
  speech.play(letter,'letter','en-US',{...prefs,voice:'norman'});
  speech.play(letter,'word','en-US',{...prefs,voice:'basic'});
  assert.deepEqual(output,['lj-word','k-word','n-letter',ENGLISH_AUDIO.a.word].map(clip=>'data:audio/mpeg;base64,'+clip));
  speech.cancel();
});

test('bundled neural bank contains all 156 clips and matches the offline cache version', async () => {
  const {PIPER_AUDIO}=await import('../abc/js/piper-recordings.js');
  const {availableVoices}=await import('../abc/js/speech.js');
  const {createHash}=await import('node:crypto');
  assert.deepEqual(availableVoices().map(v=>v.id),['ljspeech','kristin','norman','basic']);
  let count=0;
  for (const voice of ['ljspeech','kristin','norman']) {
    assert.deepEqual(Object.keys(PIPER_AUDIO[voice]).sort(),Array.from('abcdefghijklmnopqrstuvwxyz'));
    for(const letter of Object.values(PIPER_AUDIO[voice])) {
      assert.deepEqual(Object.keys(letter).sort(),['letter','word']);
      for(const clip of Object.values(letter)) {
        const data=Buffer.from(clip,'base64');
        assert(data.length>500);
        assert(data.subarray(0,3).toString()==='ID3' || data[0]===0xff);
        count++;
      }
    }
  }
  assert.equal(count,156);
  const source=await readFile(new URL('../abc/js/piper-recordings.js',import.meta.url));
  const extra=await readFile(new URL('../abc/js/multilingual-recordings.js',import.meta.url));
  const suffix=createHash('sha256').update(source).update(extra).digest('hex').slice(0,12);
  const worker=await readFile(new URL('../abc/sw.js',import.meta.url),'utf8');
  assert(worker.includes("const CACHE = PREFIX + 'v0.1.9-"+suffix+"';"));
});

test('every language has unique real picture assets and every matching difficulty reaches its entire alphabet', async () => {
  const {MatchingGame}=await import('../abc/js/matching.js');
  for(const code of ['en','es','fr','de']) {
    const pack=JSON.parse(await readFile(new URL('../abc/languages/'+code+'.json',import.meta.url),'utf8'));
    const alphabet=pack.alphabet;
    assert.equal(alphabet.length,code==='es'?27:26);
    assert.equal(new Set(alphabet.map(letter=>letter.illustrationId)).size,alphabet.length);
    for(const letter of alphabet) {
      const image=await stat(new URL('../abc/assets/illustrations/'+letter.illustrationId+'.webp',import.meta.url));
      assert(image.size>1000);
    }
    for(const size of [3,4,5]) {
      const g=new MatchingGame(alphabet,size,()=>.45);
      const ids=[];
      do {
        assert(g.letters.length>=2);
        for(const letter of g.letters) {
          ids.push(letter.id);
          assert.equal(g.choose('picture',letter.id).kind,'selected');
          assert.equal(g.choose('letter',letter.id).kind,'correct');
        }
      } while(g.nextRound());
      assert(g.complete);
      assert.equal(g.totalMatched,alphabet.length);
      assert.deepEqual(ids,alphabet.map(letter=>letter.id));
    }
  }
});

test('new-language pronunciation uses its own bank and never English recordings as a fallback', async () => {
  const {Pronunciation,availableLanguageVoices}=await import('../abc/js/speech.js');
  const spanish=JSON.parse(await readFile(new URL('../abc/languages/es.json',import.meta.url),'utf8')).alphabet;
  const recordings={es:{carlfm:Object.fromEntries(spanish.map(letter=>[letter.id,{letter:'es-letter-'+letter.id,word:'es-word-'+letter.id}]))}};
  assert.deepEqual(availableLanguageVoices('es-ES',spanish,recordings).map(v=>v.id),['carlfm']);
  assert.deepEqual(availableLanguageVoices('fr-FR',spanish,recordings).map(v=>v.id),['device']);
  assert.deepEqual(availableLanguageVoices('es-ES',spanish,{es:{ald:recordings.es.carlfm}}).map(v=>v.id),['device']);
  const played=[];
  class Audio {constructor(src){played.push(src);} play(){return Promise.resolve();} pause(){}}
  const speech=new Pronunciation({Audio,synth:null,Utterance:null,multilingualRecordings:recordings});
  const prefs={speechEnabled:true,speechRate:.8,voice:'norman'};
  const enye=spanish.find(letter=>letter.id==='ñ');
  assert(speech.play(enye,'word','es-ES',prefs));
  assert.equal(played[0],'data:audio/mpeg;base64,es-word-ñ');
  assert.equal(speech.play(spanish[0],'word','fr-FR',prefs),false);
  assert.equal(played.length,1);
  speech.cancel();
});

test('review build contains complete distinct bundled audio for all additional languages', async () => {
  const {MULTILINGUAL_AUDIO}=await import('../abc/js/multilingual-recordings.js');
  const {availableLanguageVoices}=await import('../abc/js/speech.js');
  let total=0;
  for(const [code,voice] of Object.entries({es:'carlfm',fr:'siwis',de:'thorsten'})) {
    const {alphabet,locale}=JSON.parse(await readFile(new URL('../abc/languages/'+code+'.json',import.meta.url),'utf8'));
    const bank=MULTILINGUAL_AUDIO[code][voice];
    assert.deepEqual(Object.keys(bank).sort(),alphabet.map(letter=>letter.id).sort());
    assert.deepEqual(availableLanguageVoices(locale,alphabet).map(v=>v.id),[voice]);
    const distinct=new Set();
    for(const {id} of alphabet) {
      assert.deepEqual(Object.keys(bank[id]).sort(),['letter','word']);
      for(const clip of Object.values(bank[id])) {
        const data=Buffer.from(clip,'base64');
        assert(data.length>500);
        assert(data.subarray(0,3).toString()==='ID3' || data[0]===0xff);
        total++;
      }
      distinct.add(bank[id].letter);
    }
    assert.equal(distinct.size,alphabet.length);
  }
  assert.equal(total,158);
});

test('site-wide All Games link is present outside the hash-routed game container', async () => {
  const html=await readFile(new URL('../abc/index.html',import.meta.url),'utf8');
  const header=html.match(/<header class="app-header">([\s\S]*?)<\/header>/)[1];
  assert.match(header,/href="https:\/\/leo-interactive\.coltt4x4\.workers\.dev\/#games">← All Games<\/a>/);
});
