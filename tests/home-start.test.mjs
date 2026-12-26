/* The first screen of the home page: a stranger is led to the first form of each style, somebody who has started a lesson in this browser back to it.
   js/home-early.js runs while the page is still being read, so it is given the page piece by piece here. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {renderHomeEarly} from '../scripts/sync-layout.mjs';
import {lessonPoses} from '../scripts/build-technique-index.mjs';
import {GUEST_KEY,learningRecord} from '../js/lib/learning-model.js';
import {STORAGE_KEY,MORE_KEY,localDay,addDays,newPlan} from '../js/lib/practice-plan.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')),HOME=read('index.html'),MAIN=HOME.slice(HOME.indexOf('<main'),HOME.indexOf('</main>')+7).replace(/<noscript>[^]*?<\/noscript>/g,'');
const DATA=HOME.match(/<script src="\/js\/home-early\.js" data-forms="([^"]+)"><\/script>/)[1];
const counts=new Map(forms.map(f=>[f.id,lessonPoses(f).length]));
const row=(id,pose,more={})=>{const r={form_id:id,saved:false,last_pose:pose,pose_count:counts.get(id),practised:false,studied_at:'2026-12-20T10:00:00Z',updated_at:'2026-12-20T10:00:00Z',...more};assert.ok(learningRecord(r),id);return r;};
const kept=(...records)=>({[GUEST_KEY]:JSON.stringify({version:1,records})});
/** The browser's storage: its keys are its own properties, as in a browser. */
function storage(content){const s={...content};for(const [name,value] of Object.entries({getItem:k=>Object.hasOwn(s,k)?s[k]:null,setItem:(k,v)=>{s[k]=String(v);}}))Object.defineProperty(s,name,{value});return s;}
const refused=new Proxy({},{get(){throw new DOMException('no','SecurityError');},ownKeys(){throw new DOMException('no','SecurityError');}});

function open(store,main=MAIN){
 const env=installDom({url:'https://tkdflow.com/'}),{doc}=env,on={};let watch=null;
 doc.currentScript={dataset:{forms:DATA}};
 class Observer{constructor(f){this.f=f;}observe(){watch=this;}disconnect(){watch=null;}}
 new Function('document','localStorage','MutationObserver','addEventListener',read('js/home-early.js'))(doc,store,Observer,(type,f)=>{on[type]=f;});
 const waiting=doc.documentElement.classList.contains('continuing');
 watch?.f();parseInto(doc,doc.body,main);watch?.f();
 const $=id=>doc.getElementById(id),button=()=>[$('hero-main').textContent,$('hero-main').getAttribute('href')];
 return {...env,$,on,waiting,button,waitsStill:()=>doc.documentElement.classList.contains('continuing'),watching:()=>Boolean(watch)};
}
const STRANGER=['Start with the first WT form: Taegeuk\u00a01','/taegeuk-1.html'];   // (the number is never alone on the second line)

test('a stranger finds the first form of each style on the first screen, and the forms of every belt; the library comes below',()=>{
 const p=open(storage({}));
 try{
  assert.deepEqual(p.button(),STRANGER);assert.equal(p.waiting,false,'nothing waits');
  const links=p.doc.querySelector('.hero').querySelectorAll('a').map(a=>a.getAttribute('href'));
  for(const f of forms.filter(x=>x.first))assert.ok(links.includes(`/${f.lessonUrl}`),f.id);
  for(const f of forms.filter(x=>x.first))assert.ok(links.lastIndexOf(`/${f.lessonUrl}`)<links.lastIndexOf('/belts.html'),`${f.id}: right under the button, where a phone shows it without scrolling`);
  assert.ok(p.button()[0].includes(forms.find(f=>`/${f.lessonUrl}`===p.button()[1]).first.title.replace('First','first')),'the button says of which style it is the first form');
  assert.equal(p.$('hero-by-belt').getAttribute('href'),'/belts.html','the library names no belt on its first screen');assert.ok(links.includes('/start-here.html')&&MAIN.includes('href="/forms.html"'));assert.equal(p.$('home-learning').hidden,true);
 }finally{p.restore();}
});

test('somebody who has started a lesson goes on where the lesson stopped, with the number of the movement and not of the pose',()=>{
 for(const [records,text,href] of [
  [[row('won-hyo',7)],'Continue Won-Hyo, movement 7','/won-hyo.html?resume=1#player'],
  [[row('taegeuk-1',6)],'Continue Taegeuk 1, movement 7','/taegeuk-1.html?resume=1#player'],
  [[row('taegeuk-1',0)],'Continue Taegeuk 1','/taegeuk-1.html?resume=1#player'],
  [[row('chon-ji',counts.get('chon-ji')-1)],'Practice Chon-Ji again','/chon-ji.html'],
  [[row('chon-ji',3),row('koryo',5,{studied_at:'2026-12-23T10:00:00Z'})],'Continue Koryo, movement 3','/koryo.html?resume=1#player'],
  [[row('chon-ji',3),row('koryo',5,{studied_at:'2026-12-23T10:00:00Z',practised:true})],'Continue Chon-Ji, movement 3','/chon-ji.html?resume=1#player'],
 ]){
  const p=open(storage(kept(...records)));
  try{assert.deepEqual(p.button(),[text,href]);assert.equal(p.waiting,true,'the button is not seen with other words before');assert.equal(p.waitsStill(),false,'but it is shown');assert.equal(p.watching(),false);}finally{p.restore();}
 }
});

test('a kept practice plan has its line from the beginning, and nobody else sees one',()=>{
 const css=read('css/home.css'),plan=MAIN.match(/<p class="hero-plan"><a href="\/practice-plan\.html" id="hero-plan">([^<]+)<\/a><\/p>/);assert.ok(plan);
 assert.match(css,/\.hero-plan \{ display: none;/);assert.match(css,/\.has-plan \.hero-plan \{ display: block; \}/);assert.ok(MAIN.indexOf('hero-plan')<MAIN.indexOf('hero-firsts'));
 for(const [store,has] of [[storage({}),false],[storage({'tkdflow.practicePlan.v1':'{}'}),true],[refused,false]]){
  const p=open(store);try{assert.equal(p.doc.documentElement.classList.contains('has-plan'),has);assert.deepEqual(p.button(),STRANGER);}finally{p.restore();}
 }
 assert.equal(STORAGE_KEY,'tkdflow.practicePlan.v1');assert.match(read('js/pages/home.js'),/if \(!document\.documentElement\.classList\.contains\('has-plan'\)\) return;/,'nobody else loads its code');
});

test('without a place to go on from, or when the browser does not say, the page is the one for a stranger',()=>{
 const cases={refused,'not JSON':storage({[GUEST_KEY]:'{'}),'another version':storage({[GUEST_KEY]:'{"version":2,"records":[]}'}),'no records':storage({[GUEST_KEY]:'{"version":1}'}),
  'only saved':storage(kept(row('koryo',null,{saved:true,pose_count:null}))),practiced:storage(kept(row('koryo',5,{practised:true}))),'a pose that is not there':storage({[GUEST_KEY]:JSON.stringify({version:1,records:[{...row('koryo',5),last_pose:900}]})}),
  'signed in, the places are in the account':storage({...kept(row('koryo',5)),'sb-abc-auth-token':'{}'})};
 for(const [name,store] of Object.entries(cases)){const p=open(store);try{assert.deepEqual(p.button(),STRANGER,name);assert.equal(p.waiting||p.waitsStill(),false,name);assert.equal(p.$('home-learning').hidden,true,name);}finally{p.restore();}}
});

test('back from a lesson the button follows, also to the words for a stranger',()=>{
 const store=storage({}),p=open(store);
 try{
  store.setItem(GUEST_KEY,kept(row('dan-gun',4))[GUEST_KEY]);p.on.pageshow({persisted:false});assert.deepEqual(p.button(),STRANGER,'a new page has read it already');
  p.on.pageshow({persisted:true});assert.equal(p.button()[0],'Continue Dan-Gun, movement 4');assert.equal(p.$('hero-main').dataset.form,'dan-gun');
  store.setItem(GUEST_KEY,'{"version":1,"records":[]}');p.on.storage({key:GUEST_KEY});assert.deepEqual(p.button(),STRANGER);assert.equal(p.$('hero-main').dataset.form,undefined);
 }finally{p.restore();}
});

test('“Continue learning” further down does not name that form again; its cards have their place before they come',async()=>{
 const web=globalThis.fetch,rows=[row('won-hyo',7,{studied_at:'2026-12-22T10:00:00Z'}),row('koryo',5),row('taegeuk-7',3,{studied_at:'2026-12-21T10:00:00Z'})];
 const store=storage(kept(...rows)),p=open(store),cards=()=>p.$('home-learning-cards').children.map(c=>c.dataset.form);
 globalThis.localStorage=store;globalThis.fetch=async url=>new Response(read(String(url).replace(/^\//,'')));
 try{
  assert.equal(p.$('home-learning').hidden,false);assert.equal(cards().length,2,'the room for them');
  await import('../js/pages/home.js');await settle(15);
  assert.equal(p.$('hero-main').dataset.form,'won-hyo');assert.deepEqual(cards(),['taegeuk-7','koryo']);assert.equal(p.$('home-learning').hidden,false);
  // In another tab, everything but one form is cleared: the button has it, and there is nothing more to say below.
  store.setItem(GUEST_KEY,kept(rows[1])[GUEST_KEY]);const said=Object.assign(p.event('storage'),{key:GUEST_KEY});p.on.storage(said);p.win.dispatchEvent(said);await settle();
  assert.equal(p.$('hero-main').dataset.form,'koryo');assert.deepEqual(cards(),[]);assert.equal(p.$('home-learning').hidden,true);
 }finally{globalThis.fetch=web;p.restore();}
});

test('the empty cards stand there as soon as the section after them begins, before anything below can be drawn',()=>{
 const store=storage(kept(row('won-hyo',7,{studied_at:'2026-12-22T10:00:00Z'}),row('koryo',5)));
 const from=MAIN.indexOf('id="home-learning"'),next=MAIN.indexOf('<section',from),cards=p=>p.$('home-learning-cards')?.children.length;
 // The page as far as the browser has read it: with the opening tag of the next section, and nothing of what is in it or below it.
 const p=open(store,MAIN.slice(0,MAIN.indexOf('>',next)+1)+'</section></main>');
 try{assert.equal(cards(p),1);assert.equal(p.$('home-learning').hidden,false);assert.equal(p.watching(),false);}finally{p.restore();}
 // Before that, the list itself may not be complete yet.
 const q=open(store,MAIN.slice(0,next)+'</main>');try{assert.equal(cards(q),0);assert.equal(q.watching(),true);}finally{q.restore();}
});

test('what the script knows about each lesson is what the lesson has: every pose leads to its own movement',()=>{
 assert.ok(HOME.includes(renderHomeEarly()),'run: npm run sync');
 const entries=DATA.split(';').map(x=>x.split('|'));assert.deepEqual(entries.map(e=>e[0]),forms.map(f=>f.id));
 for(const f of forms)lessonPoses(f).forEach(({pose},i)=>{
  if(i===counts.get(f.id)-1)return;
  const p=open(storage(kept(row(f.id,i))));
  try{assert.equal(/movement (\d+)$/.exec(p.button()[0])?.[1],pose.official?String(pose.official[0]):undefined,`${f.id}, pose ${i+1}`);}finally{p.restore();}
 });
});

test('the first sentence says what a form is; with large letters on a phone the first button stands before it, at the usual size after it',()=>{
 const hero=HOME.slice(HOME.indexOf('class="hero-sub"'),HOME.indexOf('id="hero-main"'));assert.match(hero,/^class="hero-sub">A form is a set order of [^.]*alone\./);
 const css=read('css/home.css'),[,em,rules]=/@media \(max-width: ([\d.]+)em\) \{([^]*?)\n\}/.exec(css);
 // In a query 1em is the size of the letters that the visitor chose: 16 px, or 24 px at 150 %.
 assert.ok(em*16<320,'a small phone with the usual letters keeps the usual order');assert.ok(em*24>=430,'every phone at 150 % has the other one');
 const order=s=>Number(new RegExp(`${s}[^{}]*\\{[^}]*order: (\\d)`).exec(rules)?.[1]);
 assert.match(rules,/\.hero-content \{ display: flex; flex-direction: column;/);assert.equal(order('\\.hero-sub \\+ \\.hero-actions'),1);assert.equal(order('\\.hero-content > \\*'),2);
 assert.match(HOME,/<p class="hero-sub">[^\n]*<\/p>\s*<div class="hero-actions">\s*<a [^>]*id="hero-main"/,'the button is the one right after the sentence');
});

test('with several plans the line names the one that is still open and leads to it; a long name is cut, so that the line stays one line',async()=>{
 const web=globalThis.fetch,today=localDay(),plan=name=>newPlan({forms:{'taegeuk-2':'new'},aim:'test',date:addDays(today,40),days:[new Date(`${today}T12:00:00Z`).getUTCDay(),(new Date(`${today}T12:00:00Z`).getUTCDay()+3)%7].sort(),minutes:20,from:today,name});
 const store=storage({[STORAGE_KEY]:JSON.stringify({version:1,id:1,...plan('Mia'),done:[today]}),[MORE_KEY]:JSON.stringify({version:1,more:[{id:2,...plan('Ben')}]})}),p=open(store);
 globalThis.localStorage=store;globalThis.fetch=async url=>new Response(read(String(url).replace(/^\//,'')));
 try{
  await import('../js/pages/home.js?several');await settle(25);const line=p.$('hero-plan');
  assert.match(line.textContent,/^Practice today: Ben, about \d+ minutes$/);assert.equal(line.getAttribute('href'),'/practice-plan.html?plan=2');assert.equal(line.querySelector('.hero-plan-name').textContent,'Ben');
 }finally{globalThis.fetch=web;p.restore();}
 const css=read('css/home.css');assert.match(css,/\.hero-plan a \{[^}]*white-space: pre;/);assert.match(css,/\.hero-plan-name \{[^}]*text-overflow: ellipsis;/);assert.match(css,/\.hero-plan \{ width: 0; min-width: 100%; \}/);
});

test('one line says what WT is, before the other ways in; who comes back and who asks about sparring have a way',()=>{
 const at=s=>{const i=MAIN.indexOf(s);assert.ok(i>0,s);return i;};
 assert.ok(at('id="hero-main"')<at('class="hero-wt"')&&at('class="hero-wt"')<at('class="hero-ways"')&&at('class="hero-ways"')<at('Back after years? <a href="/coming-back.html">'));
 assert.match(MAIN,/class="hero-wt">WT has Olympic sparring\. Not sure\? Ask your teacher\.</);
 assert.ok(MAIN.slice(at('id="explore"')).includes('href="/first-tournament.html#ft-match-olympic-points"'));assert.match(read('first-tournament.html'),/id="ft-match-olympic-points">What gives points</);
});
