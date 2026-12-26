/* The belt that a visitor has told once (js/lib/my-belt.js), on the pages that begin with it: home page, My learning, belt test, theory questions and
   forms library. On each of them the order is: the address, today's form of a practice plan, the belt, and only then what was chosen or studied there last.
   So the sentence of a belt page, "The practice pages now begin with Taegeuk 4", is true everywhere. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {renderBeltOptions} from '../scripts/sync-layout.mjs';
import {BELTS} from '../js/lib/belt-list.js';
import {BELT_KEY,createBeltStore} from '../js/lib/my-belt.js';
import {beltGroups,beltLabel,beltPage,beltWords,formWords,sayOtherForm} from '../js/lib/belt-choice.js';
import {beltNote,firstForm} from '../js/lib/belt-test.js';
import {titleOf,numberName} from '../js/lib/form-name.js';
import {getLearningService} from '../js/lib/learning-service.js';
import {STORAGE_KEY as PLAN_KEY,addDays,localDay,newPlan} from '../js/lib/practice-plan.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),mainOf=p=>{const s=read(p);return s.slice(s.indexOf('<main'),s.indexOf('</main>')+7);};
const forms=JSON.parse(read('data/forms.json')),HOME=read('index.html'),formOf=id=>forms.find(f=>f.id===id),short=id=>numberName(id)||formOf(id).name;
const STYLE_KEY='tkdflow.wordStyle.v1',TICKS='tkdflow.beltTestPlan.v1',LESSONS='tkdflow.learning.browser.v1';
/** The browser's storage: its keys are its own properties, as in a browser. */
function storage(content={}){const s={...content};for(const [name,value] of Object.entries({getItem:k=>Object.hasOwn(s,k)?s[k]:null,setItem:(k,v)=>{s[k]=String(v);},removeItem:k=>{delete s[k];}}))Object.defineProperty(s,name,{value});return s;}
const refused=new Proxy({},{get(){throw new DOMException('no','SecurityError');},ownKeys(){throw new DOMException('no','SecurityError');}});
const belt=(id,form)=>({[BELT_KEY]:JSON.stringify(form?{belt:id,form}:{belt:id})}),kept=s=>s[BELT_KEY]??null;
const started=(...list)=>({[LESSONS]:JSON.stringify({version:1,records:list.map(([form_id,more],i)=>({form_id,saved:false,last_pose:6,pose_count:20,practised:false,studied_at:`2026-12-${20-i}T10:00:00Z`,updated_at:'2026-12-20T10:00:00Z',...more}))})});
const plan=(...ids)=>({[PLAN_KEY]:JSON.stringify({version:1,id:1,...newPlan({forms:Object.fromEntries(ids.map(id=>[id,'new'])),aim:'test',date:addDays(localDay(),30),days:[1,4],minutes:20,from:localDay(),name:''})})});

/* ── Home page ── */
const DATA=HOME.match(/<script src="\/js\/home-early\.js" data-forms="([^"]+)"><\/script>/)[1];
/** The page as the browser reads it: js/home-early.js runs first, then the rest of the page comes. */
function home(store,main=mainOf('index.html').replace(/<noscript>[^]*?<\/noscript>/g,'')){
 const env=installDom({url:'https://tkdflow.com/'}),{doc}=env,on={},went=[];let watch=null;
 doc.currentScript={dataset:{forms:DATA}};
 class Observer{constructor(f){this.f=f;}observe(){watch=this;}disconnect(){watch=null;}}
 new Function('document','localStorage','MutationObserver','addEventListener','location',read('js/home-early.js'))(doc,store,Observer,(type,f)=>{assert.ok(!on[type],type);on[type]=f;},{assign:to=>went.push(to)});
 const before=doc.documentElement.className;watch?.f();parseInto(doc,doc.body,main);watch?.f();
 const $=id=>doc.getElementById(id),shown=id=>!$(id).hidden,root=()=>doc.documentElement.classList;
 return {...env,$,on,went,before,root,shown,button:()=>[$('hero-main').textContent,$('hero-main').getAttribute('href')],
  choose:id=>{$('hero-belt-list').value=id;$('hero-belt-list').dispatchEvent(env.event('change',{bubbles:true}));},go:()=>$('hero-belt-ask').querySelector('button').click()};
}
const STRANGER=['Start with the first WT form: Taegeuk\u00a01','/taegeuk-1.html'];

test('home page: the list has every belt once, in three groups, and says where each one leads',()=>{
 assert.ok(HOME.includes(renderBeltOptions()),'run: npm run sync');
 const p=home(storage());
 try{
  const list=p.$('hero-belt-list'),groups=list.querySelectorAll('optgroup'),options=list.querySelectorAll('option');
  assert.deepEqual(groups.map(g=>g.getAttribute('label')),['WT / Kukkiwon','ITF','ATA']);assert.deepEqual([options[0].getAttribute('value'),options[0].textContent],['','Which belt do you wear?']);
  assert.deepEqual(options.slice(1).map(o=>[o.getAttribute('value'),o.textContent,o.dataset.page,o.dataset.forms]),BELTS.map(b=>[b.id,beltLabel(b),beltPage(b),b.forms.join(' ')]));
  for(const b of BELTS){assert.equal(beltPage(b),b.page||`/belts.html?org=${b.org}#belt-${b.id}`);if(!b.page)assert.ok(read('belts.html').includes(`id="belt-${b.id}"`),b.id);}
  assert.equal(new Set(options.map(o=>o.textContent)).size,options.length,'no two lines are the same: a closed list does not show the group');
  assert.ok(p.doc.querySelectorAll('label').some(l=>l.getAttribute('for')==='hero-belt-list'));assert.equal(list.hasAttribute('name'),false,'a browser without the script would put the belt into the address');
  assert.equal(p.before.includes('has-belt'),false);assert.equal(p.shown('hero-belt-known'),false);assert.deepEqual(p.button(),STRANGER);
 }finally{p.restore();}
 assert.match(HOME,/<p class="hero-belt-note">Only this browser remembers your belt\.<\/p>/);assert.match(read('css/noscript.css'),/\.hero-belt \{ display: none; \}/);
});
test('home page: a chosen belt is kept at once and the red button follows; the list stays, and its button leads to the page of the belt',()=>{
 for(const [id,to,button] of [['wt-green','/belts/wt-green.html',['Learn Taegeuk 3','/taegeuk-3.html']],['itf-red','/belts.html?org=itf#belt-itf-red',['See the ITF forms with a lesson','/forms.html?org=itf']],['ata-camo','/belts.html?org=ata#belt-ata-camo',['See the ATA forms with a lesson','/forms.html?org=ata']]]){
  const store=storage(),p=home(store);
  try{
   for(const other of ['wt-white','ata-black',id])p.choose(other);assert.deepEqual(p.went,[],'every arrow key is a choice');assert.equal(createBeltStore(()=>store).read()?.id,id,'who presses the red button now has told the belt too');
   assert.deepEqual(p.button(),button);assert.ok(p.$('hero-belt-ask').classList.contains('is-chosen')&&!p.shown('hero-belt-known'),'the list is not taken away from under the finger');
   p.go();assert.deepEqual(p.went,[to]);assert.deepEqual(createBeltStore(()=>store).read()?.id,id);
  }finally{p.restore();}
 }
 // With the arrow keys through the list and back: the form that the school uses for this belt is still there. A started lesson keeps the red button.
 {const store=storage(belt('wt-green','taegeuk-4')),p=home(store);try{p.$('hero-belt-change').click();for(const id of ['wt-yellow-green','wt-yellow','wt-yellow-green'])p.choose(id);assert.equal(kept(store),'{"belt":"wt-yellow-green"}');p.choose('wt-green');assert.equal(kept(store),'{"belt":"wt-green","form":"taegeuk-4"}');assert.deepEqual(p.button(),['Learn Taegeuk 4','/taegeuk-4.html']);p.choose('');assert.equal(kept(store),null);assert.deepEqual(p.button(),STRANGER);}finally{p.restore();}}
 {const p=home(storage(started(['koryo'])));try{const before=p.button();p.choose('wt-green');assert.match(before[0],/^Continue Koryo/);assert.deepEqual(p.button(),before);}finally{p.restore();}}
 let store=storage(),p=home(store);try{p.go();assert.deepEqual(p.went,['/belts.html'],'without a choice: the list of all belts');assert.equal(kept(store),null);}finally{p.restore();}
 store=storage(belt('wt-green'));p=home(store);try{p.$('hero-belt-change').click();p.choose('');p.go();assert.deepEqual([p.went[0],kept(store)],['/belts.html',null],'the first line takes the belt back');}finally{p.restore();}
 store=storage(belt('wt-green','taegeuk-4'));p=home(store);try{p.$('hero-belt-change').click();p.go();assert.deepEqual([p.went[0],kept(store)],['/belts/wt-green.html','{"belt":"wt-green","form":"taegeuk-4"}'],'the same belt again keeps the form of the school');}finally{p.restore();}
 p=home(refused);try{p.choose('wt-green');assert.deepEqual(p.button(),['Learn Taegeuk 3','/taegeuk-3.html'],'for this visit');p.go();assert.deepEqual(p.went,['/belts/wt-green.html'],'a browser that keeps nothing leads on too');}finally{p.restore();}
});
test('home page: with a practice plan, and neither a started lesson nor a belt, the red button has the form of the plan',()=>{
 for(const [content,want] of [
  [plan('taegeuk-3'),['Learn Taegeuk 3','/taegeuk-3.html']],[plan('taegeuk-2','taegeuk-3'),['Learn Taegeuk 2','/taegeuk-2.html']],
  [{[PLAN_KEY]:JSON.stringify({version:1,id:1,choice:{forms:{'taegeuk-1':'known','taegeuk-2':'gaps'}}})},['Learn Taegeuk 2','/taegeuk-2.html']],[{[PLAN_KEY]:JSON.stringify({version:1,id:1,choice:{forms:{'taegeuk-1':'known','taegeuk-2':'known'}}})},['Practice Taegeuk 2 again','/taegeuk-2.html']],
  // Its day has come: the line of the plan says that it is over, and the button must not go on with it.
  ...[[0,STRANGER],[-3,STRANGER],[1,['Learn Taegeuk 2','/taegeuk-2.html']]].map(([days,button])=>[{[PLAN_KEY]:JSON.stringify({version:1,id:1,choice:{forms:{'taegeuk-2':'new'},aim:'test',date:addDays(localDay(),days)}})},button]),
  [{...plan('taegeuk-2'),...belt('wt-green')},['Learn Taegeuk 3','/taegeuk-3.html']],[{...plan('taegeuk-2'),...started(['koryo'])},null],
  ...['{','null','7','{"choice":7}','{"choice":{"forms":{"evil":"new"}}}','{"choice":{"forms":["koryo"]}}'].map(text=>[{[PLAN_KEY]:text},STRANGER]),
 ]){const p=home(storage(content));try{if(want)assert.deepEqual(p.button(),want,JSON.stringify(content));else assert.match(p.button()[0],/^Continue Koryo/);assert.equal(p.root().contains('continuing'),false,'the button never waits for ever');}finally{p.restore();}}
});
test('home page: a remembered belt stands there from the beginning, with the form that the other pages take too',()=>{
 for(const b of BELTS){
  const store=storage(belt(b.id)),p=home(store),{form}=createBeltStore(()=>store).read(),org=b.org.toUpperCase();
  try{
   assert.ok(/\bhas-belt\b/.test(p.before)&&/\bcontinuing\b/.test(p.before),'before anything is drawn');assert.equal(p.root().contains('continuing'),false);assert.ok(p.root().contains('has-belt')&&p.shown('hero-belt-known'));
   assert.equal(p.$('hero-belt-name').textContent,`Your belt: ${beltWords(b)}`);assert.equal(p.$('hero-belt-page').getAttribute('href'),beltPage(b));assert.equal(p.$('hero-by-belt').getAttribute('href'),`/belts.html?org=${b.org}`);
   const want=form?[`Learn ${short(form)}`,`/${form}.html`]:b.id==='itf-white'?['Start with the first ITF form: Chon-Ji','/chon-ji.html']:[`See the ${org} forms with a lesson`,`/forms.html?org=${b.org}`];
   assert.deepEqual(p.button(),want,b.id);assert.equal(p.$('hero-main').dataset.form,form||(b.id==='itf-white'?'chon-ji':undefined),'“Continue learning” does not name it again');
   assert.equal(p.shown('hero-belt-later'),!form&&b.later.length>0,b.id);if(!form&&b.later.length)assert.equal(p.$('hero-belt-later').textContent,`${b.later.join(', ')}: no lesson here yet.`);
   assert.equal(p.shown('hero-belt-lesson'),false,'the button leads there already');
  }finally{p.restore();}
 }
});
test('home page: what is kept is read as js/lib/my-belt.js reads it; nonsense is no belt',()=>{
 const values=['','{','null','7','"wt-green"','{"belt":7}','{"belt":"wt-gold"}','{"belt":"__proto__"}','{"belt":""}','[]','{"belt":"wt-red","form":"taegeuk-2"}','{"belt":"wt-red","form":"chon-ji"}','{"belt":"wt-red","form":"../x"}','{"belt":"wt-red","form":7}','{"belt":"itf-red","form":"do-san"}'];
 for(const text of values){
  const store=storage({[BELT_KEY]:text}),want=createBeltStore(()=>store).read(),p=home(store);
  try{assert.equal(p.root().contains('has-belt'),Boolean(want),text);assert.equal(p.root().contains('continuing'),false,text);assert.deepEqual(p.button(),want?[`Learn ${short(want.form)}`,`/${want.form}.html`]:STRANGER,text);}finally{p.restore();}
 }
 const p=home(refused);try{assert.deepEqual(p.button(),STRANGER);assert.equal(p.before.includes('has-belt'),false);}finally{p.restore();}
});
test('home page: a started lesson comes before the belt, and no form stands there twice',()=>{
 for(const [list,button,way] of [
  [[['taegeuk-2']],'Continue Taegeuk 2',true],[[['taegeuk-3']],'Continue Taegeuk 3',false],[[['taegeuk-2'],['taegeuk-3']],'Continue Taegeuk 2',false],
  [[['koryo'],['chon-ji'],['dan-gun'],['taegeuk-3']],'Continue Koryo',false],[[['koryo'],['chon-ji'],['dan-gun'],['do-san'],['taegeuk-3']],'Continue Koryo',true],   // three cards come below, not four
  [[['taegeuk-3',{practised:true}]],'Practice Taegeuk 3 again',false],[[['taegeuk-2',{practised:true}]],'Learn Taegeuk 3',false],
 ]){
  const p=home(storage({...started(...list),...belt('wt-green')}));
  try{
   assert.ok(p.button()[0].startsWith(button),`${JSON.stringify(list)}: ${p.button()[0]}`);assert.equal(p.shown('hero-belt-lesson'),way,JSON.stringify(list));
   if(way)assert.deepEqual([p.$('hero-belt-lesson').textContent,p.$('hero-belt-lesson').querySelector('a').getAttribute('href')],['Learn Taegeuk\u00a03','/taegeuk-3.html']);
  }finally{p.restore();}
 }
 // With an account the places are kept there: what this browser has can be somebody else's, but the belt was told here.
 const p=home(storage({...started(['taegeuk-2']),...belt('wt-green'),'sb-abc-auth-token':'{}'}));try{assert.deepEqual(p.button(),['Learn Taegeuk 3','/taegeuk-3.html']);}finally{p.restore();}
});
test('home page: “Change” shows the list with the belt; a belt that is forgotten or changed elsewhere is followed',()=>{
 const store=storage(belt('wt-green')),p=home(store);
 try{
  p.$('hero-belt-change').click();assert.ok(p.$('hero-belt-ask').classList.contains('is-open')&&!p.shown('hero-belt-known'));assert.equal(p.$('hero-belt-list').value,'wt-green');assert.equal(p.doc.activeElement,p.$('hero-belt-list'));
  store.setItem(BELT_KEY,'{"belt":"itf-green"}');p.on.storage({key:BELT_KEY});assert.deepEqual(p.button(),['Learn Won-Hyo','/won-hyo.html']);assert.ok(p.shown('hero-belt-known')&&!p.$('hero-belt-ask').classList.contains('is-open'));
  store.removeItem(BELT_KEY);p.on.pageshow({persisted:true});assert.deepEqual(p.button(),STRANGER);assert.equal(p.root().contains('has-belt'),false);assert.equal(p.shown('hero-belt-known'),false);assert.equal(p.$('hero-by-belt').getAttribute('href'),'/belts.html');assert.equal(p.$('hero-main').dataset.form,undefined);
 }finally{p.restore();}
});
test('home page: the question folds on a phone, and the place of a known belt is kept while the page comes',()=>{
 const css=read('css/home.css'),phone=css.slice(css.indexOf('@media (max-width: 480px)'),css.indexOf('@media (max-width: 19em)'));
 assert.ok(phone.includes('.folds-belt #hero-belt-ask:not(.is-chosen):not(.is-open) :is(.hero-quiet, .hero-belt-note) { display: none; }'),'only a phone has no room for the button before a choice');
 assert.match(css,/\.has-belt :is\(\.hero-firsts, #hero-belt-ask:not\(\.is-open\)\) \{ display: none; \}/);assert.match(css,/\.continuing\.has-belt \.hero-belt-known\[hidden\] \{ display: flex !important; visibility: hidden; \}/);
 const at=s=>{const i=HOME.indexOf(s);assert.ok(i>0,s);return i;};assert.ok(at('id="hero-main"')<at('id="hero-belt-ask"')&&at('id="hero-belt-ask"')<at('id="hero-belt-known" hidden')&&at('id="hero-belt-known"')<at('class="hero-firsts"'));
 // The page as far as the browser has read it: everything that the script fills is there before it does so.
 const main=mainOf('index.html'),p=home(storage(belt('wt-green')),main.slice(0,main.indexOf('<p class="hero-start">'))+'</div></section></main>');try{assert.ok(p.root().contains('continuing')&&p.root().contains('has-belt'));assert.equal(p.shown('hero-belt-known'),false);}finally{p.restore();}
});

/* ── The other pages, with their own scripts ── */
let run=0;
/** Opens a page of the site with what the browser has kept. The list of studied forms is one object for all the pages opened here: it reads again each time. */
async function open(page,{store=storage(),query='',before,ready=()=>{}}={}){   // ready: what the browser does before the script runs
 const env=installDom({url:`https://tkdflow.com/${page}.html${query}`,fetch:async url=>await before||new Response(read(String(url).replace('https://tkdflow.com','').replace(/^\//,'')))}),{doc}=env;
 const own=['localStorage','scrollTo','innerHeight','getComputedStyle'].map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)]);
 for(const target of [globalThis,env.win]){Object.defineProperty(target,'localStorage',{configurable:true,get(){if(store===refused)throw new DOMException('no','SecurityError');return store;}});target.scrollTo=()=>{};}
 globalThis.innerHeight=700;globalThis.getComputedStyle=()=>({display:'flex'});
 parseInto(doc,doc.body,mainOf(`${page}.html`).replace(/<noscript>[^]*?<\/noscript>/g,''));
 // One of a group at a time, as a browser keeps it.
 const on={};for(const radio of doc.querySelectorAll('input').filter(i=>i.getAttribute('type')==='radio')){const group=radio.getAttribute('name');if(radio.hasAttribute('checked'))on[group]=radio;Object.defineProperty(radio,'checked',{configurable:true,get:()=>on[group]===radio,set(v){if(v)on[group]=radio;else if(on[group]===radio)delete on[group];}});}
 ready(doc);
 const learning=getLearningService();await learning.reread();
 await import(`../js/pages/${page}.js?belt=${++run}`);await settle(30);
 const $=id=>doc.getElementById(id),key=k=>doc.querySelector(`[data-fk="${k}"]`);
 return {...env,$,key,store,change:(id,value)=>{$(id).value=value;$(id).dispatchEvent(env.event('change',{bubbles:true}));},
  tell:async(type,more)=>{env.win.dispatchEvent(Object.assign(env.event(type),more));await settle(5);},
  close(){learning.listeners.clear();env.restore();for(const [name,d] of own)if(d)Object.defineProperty(globalThis,name,d);else delete globalThis[name];}};
}
const using=async(page,options,work)=>{const p=await open(page,options);try{return await work(p);}finally{p.close();}};

test('My learning: without a belt there is only a way to choose one; a chosen belt can be changed and forgotten',()=>using('learning',{},async p=>{
 const line=()=>p.$('learning-belt').querySelector('.belt-line').textContent,said=()=>p.$('learning-belt').children.at(-1);
 assert.equal(line(),'Choose your belt');assert.equal(p.$('learning-belt-list'),null,'nobody is asked before that');
 p.key('belt:choose').click();const list=p.$('learning-belt-list');assert.equal(p.doc.activeElement,list);assert.equal(list.required,true);assert.equal(list.querySelectorAll('option').length,BELTS.length+1);
 assert.match(p.$('learning-belt-help').textContent,/Only this browser remembers your belt\.$/);p.change('learning-belt-list','itf-green');assert.equal(kept(p.store),null,'choosing alone keeps nothing');
 list.closest('form').querySelector('button').click();assert.equal(kept(p.store),'{"belt":"itf-green"}');
 assert.equal(line(),'Your belt: green (ITF)Change your beltForget it: your belt');assert.equal(p.$('learning-belt').querySelector('a').getAttribute('href'),'/belts/itf-green.html');
 assert.equal(p.doc.activeElement,p.key('belt:change'),'the button that was pressed is gone');assert.equal(said().getAttribute('role'),'status');assert.equal(said().textContent,'Your belt: green (ITF).');
 p.key('belt:change').click();assert.equal(p.$('learning-belt-list').value,'itf-green');p.key('belt:cancel').click();assert.equal(kept(p.store),'{"belt":"itf-green"}');
 p.key('belt:forget').click();assert.equal(kept(p.store),null);assert.equal(line(),'Choose your belt');assert.equal(p.doc.activeElement,p.key('belt:choose'));assert.equal(said().textContent,'This browser has forgotten your belt.');
}));
test('My learning: whoever has told the belt finds its form in an empty list; the same belt again keeps the form of the school',()=>using('learning',{store:storage(belt('wt-green','taegeuk-4'))},async p=>{
 const offer=()=>p.key('learning:belt')&&[p.key('learning:belt').textContent,p.key('learning:belt').getAttribute('href')];
 assert.deepEqual(offer(),['Learn Taegeuk 4 (Sa Jang)','/taegeuk-4.html']);assert.equal(p.key('learning:explore').textContent,'Find a form');
 p.key('belt:change').click();p.$('learning-belt-list').closest('form').querySelector('button').click();assert.equal(kept(p.store),'{"belt":"wt-green","form":"taegeuk-4"}');
 p.store.setItem(BELT_KEY,'{"belt":"ata-orange"}');await p.tell('storage',{key:BELT_KEY});assert.match(p.$('learning-belt').textContent,/^Your belt: orange \(ATA\)/,'another tab is followed');assert.deepEqual(offer(),['Learn Songahm 2','/songahm-2.html']);
 p.store.setItem(BELT_KEY,'{"belt":"itf-red"}');await p.tell('pageshow',{persisted:true});assert.equal(p.$('learning-belt').querySelector('a').getAttribute('href'),'/belts.html?org=itf#belt-itf-red');assert.equal(offer(),null,'no lesson for Hwa-Rang: nothing is offered');assert.ok(p.key('learning:explore'));
}));
test('My learning: the open link for another phone follows the belt; with another belt from another tab the list still counts',()=>using('learning',{store:storage(belt('wt-green'))},async p=>{
 const box=()=>p.$('learning-carry-box').textContent,list=()=>p.$('learning-belt-list'),remember=async id=>{list().value=id;list().closest('form').querySelector('button').click();await settle(5);};
 p.$('learning-carry-open').click();await settle(60);assert.match(box(),/Belt: green \(WT\)/);const link=()=>p.$('learning-carry-box').querySelector('#carry-link').value,first=link();
 p.key('belt:change').click();await remember('wt-blue');assert.match(box(),/Belt: blue \(WT\)/);assert.notEqual(link(),first);
 p.key('belt:change').click();p.store.setItem(BELT_KEY,'{"belt":"itf-green"}');await p.tell('storage',{key:BELT_KEY});assert.ok(list(),'the question stays open');await remember('wt-blue');
 assert.equal(kept(p.store),'{"belt":"wt-blue"}','what stands in the list when the button is pressed');assert.match(p.$('learning-belt').textContent,/^Your belt: blue \(WT\)/);
 p.key('belt:forget').click();await settle(5);assert.match(box(),/^Nothing to take along yet/);
}));
test('My learning: a browser that keeps nothing says so where the button is, and with forms in the list none is offered',async()=>{
 await using('learning',{store:refused},p=>{p.key('belt:choose').click();const list=p.$('learning-belt-list');list.value='wt-green';list.closest('form').querySelector('button').click();assert.equal(p.$('learning-belt-help').textContent,'This browser does not let us remember it.');assert.equal(p.$('learning-belt-help').getAttribute('role'),'status');assert.equal(p.$('learning-belt-list'),list,'the question stays');assert.equal(p.doc.scrolls.at(-1)?.element,p.$('learning-belt-help'),'and the answer is on the screen');});
 await using('learning',{store:storage({...belt('wt-green'),...started(['koryo'])})},p=>{assert.match(p.$('learning-cards').textContent,/Koryo/);assert.equal(p.key('learning:belt'),null);
  p.key('view:saved').click();assert.match(p.$('learning-cards').textContent,/^Nothing here yet\./);assert.equal(p.key('learning:belt'),null,'one empty list of several');assert.match(p.$('learning-belt').textContent,/^Your belt: green \(WT\)/);});
 const css=read('css/learning.css');assert.match(css,/\.learning-belt \{ min-height: 44px;/,'its place is there before the script');assert.match(css,/\.learning-main\.is-coming:not\(\.is-asked\) > #learning-belt\.learning-belt \{ display: block; \}/);
 assert.match(read('about.html'),/You can forget it in <a href="\/learning\.html">My learning<\/a>/);
});

const ticks=(...keys)=>({[TICKS]:JSON.stringify({version:1,contexts:Object.fromEntries(keys.map(k=>[k,['ask-form']]))})});
test('belt test: the address, then the practice plan, then the belt; without a belt nothing is chosen, and a checklist used before does not take the place of the belt',async()=>{
 const green=belt('wt-green');
 for(const [name,query,content,form,why] of [
  ['nothing','',{},'',''],['the belt','',green,'taegeuk-3',''],['the form of the school','',belt('wt-green','taegeuk-4'),'taegeuk-4',''],
  ['the plan before the belt','',{...green,...plan('koryo','taegeuk-2')},'koryo','This form is in your practice plan.'],['a started lesson does not come before the belt','',{...green,...started(['koryo'])},'taegeuk-3',''],
  ['the plan before the last checklist','',{...green,...plan('koryo'),...ticks('taegeuk-1','won-hyo')},'koryo','This form is in your practice plan.'],
  ['the belt before the last checklist','',{...green,...ticks('taegeuk-1','won-hyo')},'taegeuk-3',''],['for a tournament too','?for=tournament',{...green,...ticks('taegeuk-1','tournament:koryo')},'taegeuk-3',''],
  ['the address before everything','?form=chon-ji',{...green,...plan('koryo'),...ticks('won-hyo')},'chon-ji',''],
  ['without a belt a plan and checkmarks choose nothing','',{...plan('koryo'),...ticks('won-hyo')},'',''],['for ATA a belt of WT chooses nothing','?for=tournament&org=ata',green,'',''],['for ATA a belt of ATA does','?for=tournament&org=ata',belt('ata-orange'),'songahm-2',''],
  ['a belt without a lesson','',belt('itf-red'),'',''],
 ])await using('belt-test',{query,store:storage(content)},p=>{
  assert.equal(p.$('bt-form').value,form,name);assert.equal(p.$('bt-why').hidden?'':p.$('bt-why').textContent,why,name);assert.equal(p.location.search,query,`${name}: the address stays`);
  if(form)assert.equal(p.doc.querySelector('.ft-source[data-to="lesson"]').getAttribute('href'),`/${form}.html#player`,name);
 });
 await using('belt-test',{query:'?for=tournament&org=ata',store:storage(green)},p=>{assert.equal(p.$('bt-belt').value,'','a belt of WT is not the one for a tournament of ATA');assert.equal(p.$('bt-belt-note').textContent,'');assert.equal(p.$('bt-belt').querySelector('optgroup').getAttribute('label'),'ATA');assert.equal(kept(p.store),'{"belt":"wt-green"}');});
 await using('belt-test',{store:refused},p=>{assert.equal(p.$('bt-form').value,'');p.change('bt-belt','wt-green');assert.equal(p.$('bt-form').value,'taegeuk-3');assert.match(p.$('bt-belt-note').textContent,/ This browser does not let us remember your belt\.$/);});
});
test('belt test: “Do you know only your belt?” sets the form and keeps the belt; the checkmarks of each form stay',()=>using('belt-test',{store:storage(ticks('taegeuk-3'))},async p=>{
 const checked=()=>p.doc.querySelectorAll('#bt-plan input').filter(i=>i.checked).length,note=()=>p.$('bt-belt-note').textContent;
 assert.equal(p.$('bt-belt-note').getAttribute('role'),'status');assert.equal(p.$('bt-belt-note').hidden,false,'a line that is there from the beginning, so that a screen reader reads what comes into it');
 assert.deepEqual(p.$('bt-belt').querySelectorAll('option').map(o=>o.getAttribute('value')),['',...BELTS.map(b=>b.id)]);assert.equal(note(),'');assert.equal(checked(),0);
 p.change('bt-belt','wt-green');assert.equal(p.$('bt-form').value,'taegeuk-3');assert.equal(p.location.search,'?form=taegeuk-3');assert.equal(kept(p.store),'{"belt":"wt-green"}');assert.equal(checked(),1,'the checkmarks of Taegeuk 3');
 assert.equal(note(),'Taegeuk 3 (Sam Jang) is usually learned with this belt. If your school uses another form, choose it above. Only this browser remembers your belt.');
 p.change('bt-belt','itf-red');assert.equal(p.$('bt-form').value,'');assert.equal(p.location.search,'');assert.equal(note(),'Hwa-Rang: no lesson here yet. Learn the moves in class. This list has the other steps. Only this browser remembers your belt.');assert.equal(checked(),0);assert.deepEqual(Object.keys(JSON.parse(p.store[TICKS]).contexts),['taegeuk-3'],'nothing is lost');
 p.change('bt-belt','itf-white');assert.equal(note(),'There is no form in the list for this belt yet. Only this browser remembers your belt.');
 p.change('bt-form','koryo');assert.equal(kept(p.store),'{"belt":"itf-white"}','another form does not change the belt');p.change('bt-belt','');assert.equal(kept(p.store),null);assert.equal(note(),'This browser has forgotten your belt.');assert.equal(p.$('bt-form').value,'koryo','the form stays');
}));
test('belt test: a belt whose form has no lesson has the steps for its style, without those that need a lesson; a chosen form brings them back',()=>using('belt-test',{store:storage(belt('ata-camo'))},async p=>{
 const steps=()=>p.doc.querySelectorAll('#bt-plan li[data-item]').filter(li=>!li.hidden).map(li=>li.dataset.item),LESSON=['watch','stop','parts','turns','test'];
 assert.deepEqual(p.doc.querySelectorAll('#bt-plan li').filter(li=>li.hasAttribute('data-lesson')).map(li=>li.dataset.item),LESSON);
 assert.equal(p.$('bt-for').textContent,'This checklist is for this belt: camo (ATA).');assert.equal(p.$('bt-belt-note').textContent,'Songahm 4: no lesson here yet. Learn the moves in class. This list has the other steps. Only this browser remembers your belt.');
 const camo=steps();assert.ok(!camo.some(id=>LESSON.includes(id))&&camo.includes('words-list')&&!camo.includes('words')&&!camo.includes('words-itf'));assert.ok(p.$('bt-progress').textContent.startsWith(`0 of ${camo.length} steps checked`));
 p.change('bt-form','songahm-3');assert.ok(LESSON.every(id=>steps().includes(id)),'the form before it, to learn from');p.change('bt-form','');assert.deepEqual(steps(),camo);
 p.change('bt-belt','ata-orange');assert.equal(p.$('bt-form').value,'songahm-2');p.change('bt-form','');assert.ok(LESSON.every(id=>steps().includes(id)),'this belt has a lesson');
 p.change('bt-belt','');assert.equal(p.$('bt-for').textContent,'This checklist is for any form.');assert.ok(LESSON.every(id=>steps().includes(id))&&steps().includes('words-itf'));
}));
test('belt test: a belt whose form has no lesson has checkmarks of its own, says so in part 2, and offers no link that leads nowhere',async()=>{
 const store=storage(belt('ata-camo')),tick=(p,id)=>{const box=p.doc.querySelector(`#bt-plan li[data-item="${id}"] input`);box.checked=true;box.dispatchEvent(p.event('change',{bubbles:true}));},checked=p=>p.doc.querySelectorAll('#bt-plan input').filter(i=>i.checked).length;
 await using('belt-test',{store},p=>{
  const none=p.$('bt-none'),links=p.$('bt-links'),note=()=>p.$('bt-belt-note').textContent;
  assert.equal(none.hidden,false);assert.equal(none.textContent,'Learn the moves of your form in class. There is no lesson for it here yet.');assert.equal(p.$('bt-s2').nextElementSibling,none,'right below its heading, also on paper');assert.equal(links.hidden,true);
  assert.match(p.$('bt-progress').textContent,/ steps checked · Camo \(ATA\)$/);tick(p,'ask-form');assert.deepEqual(Object.keys(JSON.parse(store[TICKS]).contexts),['ata-camo']);
  p.change('bt-belt','itf-red');assert.equal(checked(p),0,'another child, another list');assert.match(p.$('bt-progress').textContent,/ · Red \(ITF\)$/);assert.match(note(),/^Hwa-Rang: no lesson here yet\. Learn the moves in class\. This list has the other steps\./);tick(p,'ask-form');
  p.change('bt-form','joong-gun');assert.equal(none.hidden,true);assert.equal(links.hidden,false);assert.equal(note(),'Hwa-Rang: no lesson here yet. Only this browser remembers your belt.','the list is for a form now');
  p.change('bt-form','');assert.equal(checked(p),1);assert.equal(none.hidden,false);p.change('bt-belt','ata-camo');assert.equal(checked(p),1);
  p.change('bt-belt','wt-green');assert.equal(none.hidden,true);assert.equal(links.hidden,false);
 });
 // Another list has checkmarks: the page names the belt and leads to it. A told belt without a lesson has no way to “any form”, so nothing offers it.
 const other=storage({...belt('wt-green'),[TICKS]:JSON.stringify({version:1,contexts:{'itf-red':['ask-form']}})});
 await using('belt-test',{store:other},p=>{assert.equal(p.$('bt-elsewhere').hidden,false);assert.match(p.$('bt-elsewhere').textContent,/^You have checkmarks for red \(ITF\)\./);p.$('bt-elsewhere').querySelector('button').click();assert.equal(kept(other),'{"belt":"itf-red"}');assert.equal(p.$('bt-belt').value,'itf-red');assert.equal(checked(p),1);assert.equal(p.$('bt-elsewhere').hidden,true);});
 await using('belt-test',{store:storage({...belt('itf-red'),[TICKS]:JSON.stringify({version:1,contexts:{any:['ask-form']}})})},p=>assert.equal(p.$('bt-elsewhere').hidden,true));
 assert.match(read('js/lib/carry.js'),/BELT_IDS/,'the link for another phone takes these lists along');
});
test('belt test: what the page began with stays after a link inside it, and so does “I don’t know yet”',()=>using('belt-test',{store:storage(belt('wt-green'))},async p=>{
 await p.tell('popstate');assert.equal(p.$('bt-form').value,'taegeuk-3');p.change('bt-form','');await p.tell('popstate');assert.equal(p.$('bt-form').value,'','chosen by hand');
 p.store.setItem(BELT_KEY,'{"belt":"wt-blue"}');await p.tell('storage',{key:BELT_KEY});assert.equal(p.$('bt-form').value,'','and it stays when the belt changes in another tab');assert.equal(p.$('bt-belt').value,'wt-blue');
}));
test('belt test: for every belt the form is one of the list, and the words never say that it is the form of the test',()=>{
 const ids=forms.map(f=>f.id),name=id=>titleOf(formOf(id));
 for(const b of BELTS){const known={...b,form:b.forms[0]||''};assert.equal(firstForm({belt:known},ids).id,known.form,b.id);const note=beltNote(known,name);assert.doesNotMatch(note,/your form is|you will show/i);assert.match(note,/^wt-white/.test(b.id)?/^Some schools already start Taegeuk 1 \(Il Jang\) with this belt\. If your school uses another form/:known.form?/is usually learned with this belt\. If your school uses another form/:/no lesson here yet|no form in the list/,b.id);}
 assert.equal(beltNote({...BELTS.find(b=>b.id==='wt-green'),form:'taegeuk-4'},name),'You chose Taegeuk 4 (Sa Jang) for this belt. Only this browser remembers your belt.');assert.equal(firstForm({belt:null},ids),null);
});

test('theory questions: the address, then the belt, then the style chosen before; ATA has none, and a guess is not kept as a choice',async()=>{
 const itf=belt('itf-green');
 for(const [name,query,content,style,form] of [
  ['nothing','',{},'',''],['the belt','',itf,'itf','won-hyo'],['the form of the school','',belt('itf-green','do-san'),'itf','do-san'],['the belt before a style chosen before','',{...itf,[STYLE_KEY]:'wt'},'itf','won-hyo'],['the same style chosen before','',{...itf,[STYLE_KEY]:'itf'},'itf','won-hyo'],['the style chosen before, without a belt','',{[STYLE_KEY]:'itf'},'itf','chon-ji'],['but not for a belt of ATA','',{...belt('ata-orange'),[STYLE_KEY]:'wt'},'',''],
  ['a style in the address','?org=wt',itf,'wt','taegeuk-1'],['its own style in the address','?org=itf',{...itf,[STYLE_KEY]:'wt'},'itf','won-hyo'],['a form in the address','?form=koryo',itf,'wt','koryo'],
  ['a belt without a lesson: the last pattern before it','',belt('itf-red'),'itf','joong-gun'],['a belt of ATA','',belt('ata-orange'),'',''],
 ])await using('theory',{query,store:storage(content)},p=>{
  assert.equal(p.doc.querySelectorAll('input').find(i=>i.getAttribute('name')==='th-org'&&i.checked)?.getAttribute('value')||'',style,name);assert.equal(p.$('th-rest').hidden,!style,name);if(style)assert.equal(p.$('th-form').value,form,name);
  assert.equal(p.location.search,query,name);assert.equal(p.store[STYLE_KEY],content[STYLE_KEY],name);
 });
 await using('theory',{store:refused},p=>assert.equal(p.$('th-rest').hidden,true));
 await using('theory',{store:storage(itf)},p=>{for(const [style,form] of [['wt','taegeuk-1'],['itf','won-hyo']]){p.$(`th-org-${style}`).checked=true;p.$(`th-org-${style}`).dispatchEvent(p.event('change',{bubbles:true}));assert.equal(p.$('th-form').value,form);}});
});

test('theory and words: a style that the browser marks again after Back is taken away, so that a press on it counts; a belt of ATA reads that there are no questions for it',async()=>{
 const marks=(p,name)=>p.doc.querySelectorAll('input').filter(i=>i.getAttribute('name')===name),before=name=>doc=>{for(const i of doc.querySelectorAll('input'))if(i.getAttribute('name')===name)i.checked=i.id.endsWith('-itf');};
 await using('theory',{store:storage(belt('ata-orange')),ready:before('th-org')},p=>{assert.deepEqual(marks(p,'th-org').map(i=>i.checked),[false,false]);assert.equal(p.$('th-rest').hidden,true);assert.equal(p.$('th-first').textContent,'There are no ATA questions here, only those of WT and ITF.');});
 await using('theory',{store:storage(),ready:before('th-org')},p=>{assert.deepEqual(marks(p,'th-org').map(i=>i.checked),[false,false]);assert.match(p.$('th-first').textContent,/^Choose the style and the form\./);});
 for(const [file,name] of [['theory.html','th-org'],['words.html','wp-org']])for(const [input] of read(file).matchAll(new RegExp(`<input type="radio" name="${name}"[^>]*>`,'g')))assert.match(input,/ autocomplete="off"/,'Firefox marks it again at every reload');
 assert.match(read('js/pages/words.js'),/if \(style\) sayStyle\(\); else for \(const id of \['wt', 'itf', 'any'\]\) \$\(`wp-org-\$\{id\}`\)\.checked = false;/);
});
test('a list that begins with an earlier form says why, as long as that form is chosen',()=>{
 const place={},has=id=>createBeltStore(()=>storage(belt(id))).read(),say=(form,id)=>{sayOtherForm(place,form,id?has(id):null);return place.textContent;};
 assert.equal(say('joong-gun','itf-red'),'Hwa-Rang has no lesson here yet. The last ITF form with a lesson is Joong-Gun.');assert.equal(say('songahm-3','ata-camo'),'Songahm 4 has no lesson here yet. The last ATA form with a lesson is Songahm\u00a03.'.replace('Songahm 4','Songahm\u00a04'));
 for(const [form,id] of [['yul-gok','itf-red'],['','itf-red'],['joong-gun',''],['taegeuk-3','wt-green'],['chon-ji','itf-white']])assert.equal(say(form,id),'',`${form} ${id}`);
 for(const [file,list,line] of [['next-move','nm-form','nm-form-say'],['move-quiz','mq-forms','mq-form-say'],['theory','th-form','th-form-say'],['drill','dr-form','dr-form-say'],['practice','pt-form','pt-form-say']]){
  assert.match(read(`${file}.html`),new RegExp(`<select id="${list}" aria-describedby="${line}">`));assert.match(read(`${file}.html`),new RegExp(`id="${line}"></p>`));assert.ok(read(`js/pages/${file}.js`).includes(`sayOtherForm($('${line}'), `),file);
 }
});

test('forms library: the form of the belt stands above the list and is marked in it; the order is the old one',async()=>{
 const cards=p=>p.$('forms-grid').querySelectorAll('.form-card'),order=p=>cards(p).map(c=>c.querySelector('.btn').getAttribute('href')),marked=p=>cards(p).filter(c=>c.querySelectorAll('.badge').some(b=>b.textContent==='Your belt')).map(c=>c.querySelector('.btn').getAttribute('href'));
 const before=await using('forms',{},p=>{assert.equal(p.$('belt-line').hidden,true);assert.deepEqual(marked(p),[]);return order(p);});assert.equal(before.length,forms.length);
 await using('forms',{store:storage(belt('wt-green'))},async p=>{
  assert.deepEqual(order(p),before);assert.deepEqual(marked(p),['taegeuk-3.html']);assert.equal(p.$('belt-line').hidden,false);assert.equal(p.$('belt-line').textContent,'Your belt, green (WT): Taegeuk 3');assert.equal(p.$('belt-line').querySelector('a').getAttribute('href'),'/taegeuk-3.html');
  p.key('org:itf').click();assert.equal(p.$('belt-line').hidden,true,'not in this list');p.key('org:all').click();assert.equal(p.$('belt-line').hidden,false);
  p.store.removeItem(BELT_KEY);await p.tell('storage',{key:BELT_KEY});assert.equal(p.$('belt-line').hidden,true);assert.deepEqual(marked(p),[]);
 });
 await using('forms',{query:'?q=pre-dan'},p=>{const [card,...more]=cards(p);assert.equal(more.length,0);assert.equal(card.querySelector('.btn').getAttribute('href'),'taegeuk-8.html');assert.deepEqual(card.querySelector('.form-tag-row').querySelectorAll('.badge').map(b=>b.textContent),['WT','Color Belt'],'found by the word, and shown like the seven before it');});
 await using('forms',{query:'?q=taegeuk',store:storage(belt('wt-green'))},p=>{assert.equal(p.$('belt-line').hidden,true,'who searches wants something else');assert.deepEqual(marked(p),['taegeuk-3.html']);});
 for(const store of [storage(belt('itf-white')),refused])await using('forms',{store},p=>{assert.equal(p.$('belt-line').hidden,true);assert.deepEqual(marked(p),[]);assert.deepEqual(order(p),before);});
 // A belt whose form has no lesson: the line says so, names the last form that has one, and leads to the row of the belt with the sheet for its form.
 await using('forms',{store:storage(belt('itf-red'))},p=>{
  const line=p.$('belt-line');assert.equal(line.hidden,false);assert.equal(line.textContent,'Your belt, red (ITF): Hwa-Rang has no lesson here yet. The last ITF form with a lesson is Joong-Gun. What this belt learns');assert.equal(line.querySelector('a').getAttribute('href'),'/belts.html?org=itf#belt-itf-red');assert.deepEqual(marked(p),[]);assert.deepEqual(order(p),before);
  p.key('org:wt').click();assert.equal(line.hidden,true,'not about this list');p.key('org:itf').click();assert.equal(line.hidden,false);
 });
});
test('forms library: the line is there before the forms come, so that nothing is pushed down; a filter in the address waits for them',async()=>{
 for(const f of forms)assert.deepEqual([formWords(f.id),`${f.id}.html`],[short(f.id),f.lessonUrl]);
 for(const [query,early] of [['',true],['?org=wt',true],['?sort=name',true],['?org=itf',false],['?belt=blue',false],['?q=koryo',false]]){
  let come;const wait=new Promise(resolve=>{come=resolve;}),p=await open('forms',{query,store:storage(belt('wt-green')),before:wait});
  try{assert.equal(p.$('forms-grid').querySelectorAll('.form-card').length,0,query);assert.equal(p.$('belt-line').hidden,!early,`${query}: before the forms`);come();await settle(30);assert.ok(p.$('forms-grid').querySelectorAll('.form-card').length,query);assert.equal(p.$('belt-line').hidden,!early,`${query}: with them`);}finally{p.close();}
 }
});
