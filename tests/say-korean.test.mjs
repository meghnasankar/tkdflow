/* The buttons that let the visitor's own device read a Korean word: which voice reads, what it gets to read, what a press does, what happens
   when a voice fails, and the five kinds of pages that have such a button. The voice here is a stand-in that says nothing. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {englishVoice,hearButton,hush,koreanVoice,onKoreanVoice,reading,say} from '../js/lib/say-korean.js';
import {questionsFor} from '../js/lib/theory.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const glossary=json('data/glossary.json'),theory=json('data/theory.json');
const voice=(name,lang='ko-KR',more={})=>({name,lang,voiceURI:name,localService:true,default:false,...more});
const YUNA=voice('Yuna'),ENGLISH=voice('Samantha','en-US',{default:true}),ONLINE=voice('Google 한국의','ko-KR',{localService:false});

/** Puts a stand-in for the browser's voice in place. It keeps what it is asked to say; the test decides when a word begins and ends. */
function speech(t,voices=[YUNA]){
 const synth={list:voices,said:[],canceled:0,speaking:false,pending:false,paused:false,listeners:[],getVoices(){return this.list;},addEventListener(type,fn){this.listeners.push(fn);},
  speak(u){this.said.push(u);this.speaking=true;},cancel(){this.canceled++;this.speaking=false;const u=this.said.at(-1);queueMicrotask(()=>u?.onerror?.({error:'interrupted'}));},
  get last(){return this.said.at(-1);},begin(){this.last.onstart();},end(){this.speaking=false;this.last.onend();},whole(){this.begin();this.end();},get texts(){return this.said.map(u=>u.text);}};
 const put={speechSynthesis:synth,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}};
 for(const [k,value] of Object.entries(put))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 t.after(()=>{hush();for(const k of Object.keys(put))delete globalThis[k];});
 return synth;
}
const dom=(t,url='https://tkdflow.com/')=>{const env=installDom({url});t.after(()=>{hush();env.restore();});return env;};
/** A word that cuts another one off waits a moment. */
const gap=()=>new Promise(r=>setTimeout(r,130));
const says=b=>b.classList.contains('is-saying');

test('the voice: Korean, on the device, and the best of several; never one that sends the words away',()=>{
 assert.equal(koreanVoice([ENGLISH,ONLINE]),null);assert.equal(koreanVoice([]),null);assert.equal(koreanVoice(undefined),null);
 assert.equal(koreanVoice([voice('unclear','ko-KR',{localService:undefined})]),null,'a voice that does not say where it lives is not used');
 assert.equal(koreanVoice([ONLINE,ENGLISH,YUNA]),YUNA);
 for(const lang of ['ko','ko-KR','ko_KR','kor-KR','KO-kr'])assert.ok(koreanVoice([voice('x',lang)]),lang);
 for(const lang of ['kok-IN','en-KR','',undefined])assert.equal(koreanVoice([{...voice('x'),lang}]),null,String(lang));
 const robot=voice('Eddy (Korean (South Korea))','ko-KR',{default:true}),phone=voice('Grandma','ko-KR',{voiceURI:'com.apple.eloquence.ko-KR.Grandma'}),better=voice('Yuna (Enhanced)'),best=voice('Yuna','ko-KR',{voiceURI:'com.apple.voice.premium.ko-KR.Yuna'});
 assert.equal(koreanVoice([robot,phone,YUNA]),YUNA);assert.equal(koreanVoice([robot,YUNA,better]),better);assert.equal(koreanVoice([better,best,YUNA]),best);
 assert.equal(koreanVoice([robot]),robot,'a robot is better than none');
});

test('what is read: no single letter, figure or Latin letter is left in any word that has a button',()=>{
 const pairs={'ㄴ자서기':'니은자서기','ㄱ자찌르기':'기역자찌르기','ㄷ자막기':'디귿자막기','1보맞서기':'일보맞서기','2보맞서기':'이보맞서기','3보맞서기':'삼보맞서기','태극 1장':'태극 일장','태극 8장':'태극 팔장','앞차기':'앞차기','10단':'십단','23':'이십삼'};
 for(const [written,full] of Object.entries(pairs))assert.equal(reading(written),full);
 const words=new Set(glossary.terms.flatMap(t=>[t.hangul,t.itf?.hangul,t.alias?.hangul]).filter(Boolean));
 for(const f of theory.forms)for(const q of questionsFor(theory,glossary,f.org,f.id))for(const {ko} of q.say||[])[].concat(ko).forEach(w=>words.add(w));
 for(const b of json('layout/basics.json').techniques)words.add(b.hangul);
 assert.ok(words.size>190);for(const w of words)assert.match(reading(w),/^[가-힣 ]+$/,w);
});

test('a press reads the word, the next one slowly, then as before; a press while it speaks stops it',t=>{
 dom(t);const s=speech(t),b=hearButton('3보맞서기',{name:'Sambo Matsogi'});
 assert.equal(b.getAttribute('aria-label'),'Hear Sambo Matsogi');assert.equal(b.getAttribute('type'),'button');
 b.click();assert.deepEqual([s.last.text,s.last.lang,s.last.voice],['삼보맞서기','ko-KR',YUNA]);assert.ok(says(b));
 const normal=s.last.rate;s.whole();assert.equal(says(b),false);
 b.click();assert.ok(s.last.rate<normal*.75,`${s.last.rate} is clearly slower than ${normal}`);s.whole();
 b.click();assert.equal(s.last.rate,normal);s.begin();
 b.click();assert.equal(s.said.length,3,'nothing new');assert.equal(s.canceled,1);assert.equal(says(b),false);
 b.click();assert.equal(s.last.rate,normal,'a word that was stopped was not heard yet');
 assert.equal(b.getAttribute('aria-label'),'Hear Sambo Matsogi','the name stays: a screen reader would talk over the voice');
});

test('another word stops the one before, and what the browser says late about that one changes nothing',async t=>{
 dom(t);const s=speech(t),a=hearButton('하나',{name:'Hana'}),b=hearButton('둘',{name:'Dul'});
 a.click();s.begin();const old=s.last;b.click();assert.ok(!says(a)&&says(b));
 assert.equal(s.said.length,1,'Safari tells the late end of a word that was cut off to a word that is asked for at once');await gap();assert.equal(s.last.text,'둘');
 old.onend();old.onerror({});assert.ok(says(b),'still reading');s.whole();assert.ok(!says(b));
 a.click();assert.equal(s.last.rate,s.said[0].rate,'after another word it is the first press again');s.whole();
 b.click();s.begin();a.click();await gap();assert.equal(s.last.text,'하나');assert.equal(s.last.rate,s.said[0].rate,'also when the other word was stopped');s.whole();
 const all=hearButton(['하나','둘'],{name:'both'});all.click();s.begin();const first=s.last,count=s.said.length;all.click();first.onend();assert.equal(s.said.length,count,'counting that was stopped does not go on');assert.ok(!says(all));
 a.click();s.begin();b.click();b.click();await gap();assert.equal(s.last.text,'하나','stopped before it began: it does not come after all');assert.ok(!says(b));
});

test('a word that “ends” before it begins was not heard: it is asked for once more, and then the page says so',t=>{
 const env=dom(t),s=speech(t),b=hearButton('옆차기',{name:'Yeop-chagi'}),said=()=>env.doc.querySelectorAll('.hear-failed').length;env.doc.body.append(b);
 b.click();s.end();assert.deepEqual(s.texts,['옆차기','옆차기']);assert.ok(says(b),'the second try');s.whole();assert.deepEqual([says(b),said()],[false,0]);
 b.click();assert.ok(s.last.rate<s.said[0].rate,'it was heard, so the next press is the slow one');s.whole();
 b.click();s.end();s.end();assert.equal(s.said.length,5,'not again and again');assert.deepEqual([says(b),said()],[false,1]);
 b.click();assert.equal(s.last.rate,s.said[0].rate,'it was not heard: the next press is not the slow one');s.whole();
 const all=hearButton(['하나','둘'],{name:'both'});all.click();s.whole();s.end();assert.equal(s.last.text,'둘');s.whole();assert.ok(!says(all));
});

test('the second tap of a double tap does not stop the word; a later one and a key do',async t=>{
 const env=dom(t),s=speech(t),b=hearButton('하나',{name:'Hana'}),tap=(detail=1)=>b.dispatchEvent(env.event('click',{bubbles:true,detail}));
 tap();s.begin();tap(2);assert.ok(says(b));assert.deepEqual([s.said.length,s.canceled],[1,0]);
 await rest();tap();assert.ok(!says(b));tap(2);assert.ok(!says(b),'nor does a double tap that stops it start it again');
 await rest();tap();s.begin();tap(0);assert.ok(!says(b),'a key is never pressed twice by accident');
});

test('the line about a voice that did not start goes with the next press on any word',t=>{
 const env=dom(t),s=speech(t),a=hearButton('하나',{name:'Hana'}),b=hearButton('둘',{name:'Dul'}),lines=()=>env.doc.querySelectorAll('.hear-failed');env.doc.body.append(a,b);
 a.click();s.last.onerror({error:'synthesis-failed'});assert.equal(lines().length,1);
 b.click();assert.equal(lines().length,0);s.last.onerror({error:'synthesis-failed'});assert.equal(lines().length,1);assert.equal(b.nextElementSibling,lines()[0]);
});

test('leaving or hiding the page stops the voice',t=>{
 const env=dom(t),s=speech(t),b=hearButton('하나',{name:'Hana'});
 b.click();s.begin();env.win.dispatchEvent(env.event('pagehide'));assert.ok(!says(b)&&s.canceled===1);
 b.click();s.begin();env.doc.visibilityState='hidden';env.doc.dispatchEvent(env.event('visibilitychange'));assert.ok(!says(b)&&s.canceled===2);
});

test('no button looks as if it plays when nothing comes: no start, an error, no end, no voice any more',async t=>{
 const env=dom(t),s=speech(t),b=hearButton('앞차기',{name:'Ap-chagi'}),said=()=>env.doc.querySelectorAll('.hear-failed').length;env.doc.body.append(b);
 t.mock.timers.enable({apis:['setTimeout']});
 b.click();t.mock.timers.tick(1900);assert.ok(says(b));t.mock.timers.tick(200);assert.ok(!says(b));assert.equal(said(),1);assert.equal(env.doc.querySelector('.hear-failed').getAttribute('role'),'alert');
 b.click();assert.equal(said(),0,'the line goes with the next press');s.last.onerror({error:'synthesis-failed'});assert.ok(!says(b));assert.equal(said(),1);
 b.click();s.begin();t.mock.timers.tick(20000);assert.ok(!says(b));assert.equal(said(),0,'it was read; only its end was never told');
 s.list=[ONLINE];const before=s.said.length;b.click();assert.equal(s.said.length,before,'the online voice does not step in');assert.ok(!says(b));assert.equal(said(),1);
 s.list=[YUNA];s.speak=()=>{throw new Error('refused');};b.click();assert.ok(!says(b));assert.equal(said(),1);
});

test('voices that arrive late are found; an online voice, no voice and a browser that cannot speak are “none”',t=>{
 dom(t);t.mock.timers.enable({apis:['setTimeout']});
 const s=speech(t,[]),told=[];onKoreanVoice(f=>told.push(f));t.mock.timers.tick(400);assert.deepEqual(told,[],'an empty list says nothing yet');
 s.list=[YUNA];s.listeners[0]();assert.deepEqual(told,[true]);t.mock.timers.tick(5000);assert.deepEqual(told,[true],'told once');
 const ask=list=>{const out=[];s.list=list;s.listeners=[];onKoreanVoice(f=>out.push(f));return out;};
 let out=ask([ENGLISH,ONLINE]);t.mock.timers.tick(50);assert.deepEqual(out,[false]);s.list=[ENGLISH,YUNA];s.listeners[0]();assert.deepEqual(out,[false,true]);
 out=ask([]);t.mock.timers.tick(5000);assert.deepEqual(out,[false]);
 s.addEventListener=undefined;out=ask([]);t.mock.timers.tick(200);s.list=[YUNA];t.mock.timers.tick(200);assert.deepEqual(out,[true],'an older Safari does not tell; the page looks again');
 delete globalThis.speechSynthesis;out=[];onKoreanVoice(f=>out.push(f));assert.deepEqual(out,[false]);
});

/* ---------- the pages ---------- */
let run=0;
async function open(t,file,script,{voices=[YUNA],query='',more={},before}={}){
 const env=dom(t,`https://tkdflow.com/${file}${query}`),s=speech(t,voices),html=read(file);
 const put={fetch:async url=>({ok:true,status:200,headers:{get:()=>null},text:async()=>read(String(url).slice(1))}),scrollTo(){},scrollBy(){},getComputedStyle:()=>({display:'flex'}),...more};
 for(const [k,value] of Object.entries(put)){const old=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});t.after(()=>old?Object.defineProperty(globalThis,k,old):delete globalThis[k]);}
 parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));
 before?.(env);await import(`../js/pages/${script}.js?hear=${++run}`);await settle(30);
 return Object.assign(env,{s,$:id=>env.doc.getElementById(id),hear:(root=env.doc)=>root.querySelectorAll('.hear')});
}
/** Each press waits: a page that has just changed ignores a second tap. */
const rest=()=>new Promise(r=>setTimeout(r,420));

test('word list: a button right after each name, one that counts to ten and marks the word, and a line that is true',async t=>{
 const p=await open(t,'glossary.html','glossary');
 for(const h of p.doc.querySelectorAll('.gl-entry h3')){const b=h.nextElementSibling;assert.ok(b.classList.contains('hear'));assert.equal(b.getAttribute('aria-label'),`Hear ${h.querySelector('.gl-term').textContent}`);}
 const low=p.$('arae-makgi')||p.$('naeryeo-makgi');low.querySelector('.hear').click();assert.equal(p.s.last.text,low.querySelector('.gl-ko').textContent);p.s.whole();
 assert.ok(!p.$('gl-hear').hidden&&!p.$('gl-hear-yes').hidden&&p.$('gl-hear-no').hidden);
 for(const w of glossary.terms.filter(x=>x.alias)){const line=p.$(w.id).querySelectorAll('.gl-also').find(e=>e.textContent.startsWith('Also called: ')),[b]=p.hear(line);
  assert.equal(b?.getAttribute('aria-label'),`Hear ${w.alias.term}`);assert.equal(line.querySelector('[lang="ko"]').nextElementSibling,b);b.click();assert.equal(p.s.last.text,w.alias.hangul);p.s.whole();}
 const all=p.doc.querySelector('#g-counting .hear-text'),marked=()=>p.doc.querySelectorAll('.is-said').map(e=>e.id);assert.equal(all.textContent,'Hear all ten');
 const from=p.s.said.length;all.click();p.s.begin();assert.deepEqual(marked(),['hana']);p.s.end();p.s.begin();assert.deepEqual(marked(),['dul']);
 for(let i=2;i<10;i++){p.s.end();p.s.begin();}p.s.end();assert.deepEqual(p.s.texts.slice(from),['하나','둘','셋','넷','다섯','여섯','일곱','여덟','아홉','열']);assert.deepEqual([marked(),says(all)],[[],false]);
 all.click();p.s.begin();p.$('gl-q').value='kick';p.$('gl-q').dispatchEvent(p.event('input',{bubbles:true}));assert.ok(!says(all)&&!marked().length,'a search that may hide the word stops it');
});

test('without a Korean voice on the device no page has a button, and the word list says why; without JavaScript nothing is promised',async t=>{
 const p=await open(t,'glossary.html','glossary',{voices:[ENGLISH,ONLINE]});
 assert.equal(p.hear().length,0);assert.ok(p.$('gl-hear-yes').hidden&&!p.$('gl-hear-no').hidden);assert.match(p.$('gl-hear-no').textContent,/no Korean voice/);
 const w=await open(t,'words.html','words',{voices:[ENGLISH],query:'?org=wt'});assert.ok(w.$('wp-hear').hidden&&w.$('wp-hear-note').hidden&&!w.$('wp-app').hidden);
 const f=await open(t,'first-class.html','first-class',{voices:[ENGLISH]});assert.equal(f.hear().length,0);assert.ok(f.$('fc-hear-note').hidden);
 const pages=['glossary.html','words.html','theory.html','first-class.html',...readdirSync(new URL('../techniques',import.meta.url)).map(x=>`techniques/${x}`)];
 for(const file of pages){const html=read(file);assert.doesNotMatch(html,/class="hear[ "]/,file);assert.equal(html.match(/Your device reads/g).length,1,`${file}: said once`);assert.match(html,/id="[\w-]*hear[\w-]*" hidden>\s*(?:<p id="gl-hear-yes" hidden>)?Your device reads[^<]*Your instructor may say it a little differently\./,file);}
});

test('practice: a Korean question has the button, one that asks for the Korean word only its answer, and “Hear it” asks by the sound alone',async t=>{
 const p=await open(t,'words.html','words',{query:'?org=wt&group=kicks'}),word=()=>p.$('wp-word').querySelector('.wp-term').textContent;
 const start=async way=>{for(const id of ['ko','en','hear'])p.$(`wp-way-${id}`).checked=id===way;await rest();p.$('wp-setup').dispatchEvent(p.event('submit',{bubbles:true}));await rest();};
 await start('en');assert.equal(p.hear(p.$('wp-round')).length,0,'the Korean word is what the question asks for: not before the answer');assert.ok(p.$('wp-hear-note').hidden,'no line about pressing again while there is nothing to press');
 p.$('wp-answers').querySelector('.wp-choice').click();assert.equal(p.hear(p.$('wp-round')).length,1);assert.ok(p.$('wp-result').contains(p.hear(p.$('wp-round'))[0]));await rest();p.$('wp-end').click();
 await start('ko');const shown=word(),[loud,...more]=p.hear(p.$('wp-round'));assert.ok(loud&&!more.length);assert.ok(p.$('wp-word').nextElementSibling.contains(loud),'right after the word');assert.ok(!p.$('wp-word').contains(loud),'not in the heading, which is read out');
 assert.ok(!p.$('wp-hear-note').hidden);loud.click();assert.ok(shown.endsWith(p.s.last.text),shown);assert.ok(shown.startsWith(loud.getAttribute('aria-label').replace('Hear ','')));assert.equal(loud.textContent,'','it says nothing more than the question');
 p.$('wp-answers').querySelector('.wp-choice').click();assert.ok(!says(loud),'the answer stops the voice');assert.ok(!p.$('wp-hear-note').hidden);assert.equal(word(),shown);const [b]=p.hear(p.$('wp-result'));b.click();assert.ok(shown.endsWith(p.s.last.text),shown);assert.ok(shown.startsWith(b.getAttribute('aria-label').replace('Hear ','')));
 await rest();p.$('wp-end').click();assert.ok(!says(b),'the next part stops the voice');
 await start('hear');assert.ok(!p.$('wp-hear-note').hidden);const [ask]=p.hear(p.$('wp-round'));ask.click();const heard=p.s.last.text,t2=glossary.terms.find(x=>x.hangul===heard);
 assert.ok(t2);assert.ok(!p.$('wp-word').textContent.includes(heard)&&!p.$('wp-word').textContent.includes(t2.term)&&!p.$('wp-word').textContent.includes(t2.english),'neither the word nor its meaning is written');assert.equal(p.$('wp-ask').textContent,'What does it mean?');
 p.$('wp-answers').querySelectorAll('.wp-choice').find(c=>c.dataset.word===t2.id).click();
 assert.equal(word(),`${t2.term} ${heard}`,'with the answer it is');assert.ok(p.$('wp-result').textContent.startsWith(`Correct. ${t2.term} ${heard} means `),'and in the explanation, which is in view on a phone');assert.ok(!says(ask));
 const after=p.hear(p.$('wp-round'));assert.equal(after.length,1);assert.ok(p.$('wp-result').contains(after[0]),'the button stands beside “Next word” now');after[0].click();assert.equal(p.s.last.text,heard);
 await rest();p.$('wp-end').click();p.$('wp-how-pick').checked=false;p.$('wp-how-card').checked=true;await start('hear');p.hear(p.$('wp-round'))[0].click();const card=p.s.last.text;p.$('wp-answers').querySelector('button').click();
 assert.ok(p.$('wp-answers').textContent.includes(card),'a card has the word on its back too');assert.ok(p.$('wp-result').contains(p.hear(p.$('wp-round'))[0]));
});

test('theory questions: the words of a question can be heard with its answer, and the keys 1 and 2 still answer',async t=>{
 const p=await open(t,'theory.html','theory',{query:'?org=wt&form=taegeuk-1'});let found=0;
 p.$('th-setup').dispatchEvent(p.event('submit',{bubbles:true,cancelable:true}));
 for(let i=0;i<9;i++){
  assert.equal(p.hear(p.$('th-round')).length,0,'not before the answer');assert.ok(p.$('th-hear-note').hidden);await rest();p.$('th-answers').querySelector('button').click();
  const b=p.hear(p.$('th-after'))[0],place=p.$('th-place').textContent;
  assert.equal(p.$('th-hear-note').hidden,!b,'the line about the voice comes and goes with the button');
  if(b){found++;b.click();assert.match(p.s.last.text,/^[가-힣 ]+$/);assert.match(b.textContent,/^Hear \w/);}
  await rest();const said=p.s.said.length;p.doc.body.dispatchEvent(p.event('keydown',{bubbles:true,key:'1',target:p.doc.body}));
  assert.notEqual(p.$('th-place').textContent,place,'1 is “I knew it”');assert.equal(p.s.said.length,said);if(b)assert.ok(!says(b));
 }
 assert.ok(found>=2);
});

test('a page about a technique has the button beside the Korean name, and “Your first taekwondo class” beside its ten words',async t=>{
 const more={IntersectionObserver:class{observe(){}}};
 const p=await open(t,'techniques/front-kick.html','basic',{more}),[b]=p.hear(p.doc.querySelector('.bt-names'));
 assert.equal(b.getAttribute('aria-label'),'Hear Ap-chagi');b.click();assert.equal(p.s.last.text,'앞차기');p.s.whole();assert.equal(p.$('bt-hear-note').hidden,false);
 const f=await open(t,'first-class.html','first-class'),rows=f.doc.querySelectorAll('.fc-words dt');assert.equal(rows.length,10);
 for(const row of rows){const [h]=f.hear(row);assert.equal(h.getAttribute('aria-label'),`Hear ${row.querySelector('a').textContent}`);h.click();assert.equal(f.s.last.text,row.querySelector('span').textContent);f.s.whole();}
 assert.equal(f.$('fc-hear-note').hidden,false);
});

test('a page about a technique: a voice that is found late still brings the button and the line about it',async t=>{
 for(const top of [100,2000]){   // the line is on the screen, or further down, where its empty place goes
  const p=await open(t,'techniques/front-kick.html','basic',{voices:[ENGLISH],more:{IntersectionObserver:class{observe(){}}},before(env){globalThis.window.innerHeight=664;env.doc.getElementById('bt-hear-note').rect={top,bottom:top+40,left:0,right:300,width:300,height:40};}}),note=p.$('bt-hear-note');
  assert.equal(p.hear().length,0);assert.ok(note.hidden);assert.equal(note.classList.contains('is-gone'),top>664);
  p.s.list=[ENGLISH,YUNA];p.s.listeners.forEach(f=>f());assert.equal(p.hear().length,1);assert.ok(note.isConnected&&!note.hidden&&!note.classList.contains('is-gone'));
 }
});

test('the privacy text says what happens to the word, and the sign of the button exists',()=>{
 const privacy=read('about.html').slice(read('about.html').indexOf('id="privacy-learning"'),read('about.html').indexOf('id="age-policy"'));
 assert.match(privacy,/hear a Korean word, a voice on your own device reads it/);assert.match(privacy,/does not send the word anywhere and stores nothing/);
 assert.doesNotMatch(read('js/lib/say-korean.js'),/localStorage|sessionStorage|fetch\(/);
 assert.match(read('assets/icons.svg'),/<symbol id="speaker"/);assert.match(read('js/lib/icons.js'),/'speaker'/);
 assert.match(read('css/first-class.css'),/\.fc-words dt span\[lang\] \{[^}]*--font-kr/,'only the Korean word is set in the Korean letters, not the line about a voice that did not start');
 assert.ok(Number(read('styles.css').match(/\.hear\.is-saying \{[^}]*radial-gradient\(circle, var\(--disc\) ([\d.]+)px/)[1])<=16,'the disc does not cover the end of the word beside it');
 assert.match(read('styles.css'),/\.hear \{[^}]*min-width: 44px; min-height: 44px/);
});

test('English words are read by an English voice of the device, never by an online or a joke voice',t=>{
 const en=(name,more={})=>({name,voiceURI:name,lang:'en-US',localService:true,default:false,...more});
 assert.equal(englishVoice([en('Bubbles'),en('Zarvox'),en('Samantha'),en('Daniel',{lang:'en-GB'})]).name,'Samantha');
 assert.equal(englishVoice([en('Cloud',{localService:false}),YUNA]),null);assert.equal(englishVoice([en('Bells'),en('Daniel',{lang:'en_GB'})]).name,'Daniel');
 dom(t);const s=speech(t,[YUNA,en('Samantha')]),ends=[];say([{lang:'en',text:'Low block',rate:.95},'아래막기'],{rate:.85,onEnd:how=>ends.push(how)});
 assert.deepEqual([s.last.text,s.last.lang,s.last.rate,s.last.voice.name],['Low block','en-US',.95,'Samantha']);s.whole();assert.deepEqual([s.last.text,s.last.lang,s.last.rate],['아래막기','ko-KR',.85]);s.whole();assert.deepEqual(ends,['done']);
});

test('a voice that never tells the end is given up after the time that the word can need: letters count less than syllables',t=>{
 dom(t);const s=speech(t,[YUNA,{name:'Samantha',voiceURI:'Samantha',lang:'en-US',localService:true,default:false}]),real=globalThis.setTimeout,waits=[];
 globalThis.setTimeout=(fn,ms)=>{waits.push([fn,ms]);return 0;};t.after(()=>{globalThis.setTimeout=real;});
 say([{lang:'en',text:'Roundhouse kick',rate:.95},'돌려차기'],{rate:.85,onEnd(){}});s.begin();assert.equal(Math.round(waits.at(-1)[1]),Math.round((1500+15*100)/.95));
 waits.at(-1)[0]();assert.equal(s.last.text,'돌려차기');s.begin();assert.equal(Math.round(waits.at(-1)[1]),Math.round((1500+4*400)/.85));
});

test('a word that begins after it was stopped is silenced',t=>{
 dom(t);const s=speech(t);say(['하나'],{rate:1,onEnd(){}});hush();const n=s.canceled;s.speaking=true;s.last.onstart();assert.equal(s.canceled,n+1);
 say(['둘'],{rate:1,onEnd(){}});const old=s.last;s.speaking=true;hush();say(['셋'],{rate:1,onEnd(){}});const m=s.canceled;old.onstart();assert.equal(s.canceled,m,'the next word is not cut off with it');
});

test('who asked is told which word failed: the first voice that does not start, or the second',t=>{
 dom(t);const s=speech(t,[YUNA,{name:'Samantha',voiceURI:'Samantha',lang:'en-US',localService:true,default:false}]),ends=[],words=[{lang:'en',text:'Low block',rate:.95},'아래막기'],go=()=>say(words,{rate:.85,onEnd:(how,at)=>ends.push([how,at])});
 go();s.last.onerror();go();s.whole();s.last.onerror();go();s.whole();s.whole();assert.deepEqual(ends,[['failed',0],['failed',1],['done',1]]);
});
