/* Belt test page: complete without scripts, the plan for a chosen form, ticks that stay in the browser, paper, sources and the ways to the page. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {ANY,BLACK_BELT_TEST,STORAGE_KEY,createPlanStore,forTournament,formFromSearch,formQuery,ownForms,planKey,planLink,planOf,printedAddress,readOwn,styleFromSearch} from '../js/lib/belt-test.js';
import {readAddress} from '../js/lib/form-draw.js';
import {STORAGE_KEY as TOURNAMENT_KEY} from '../js/lib/tournament-guide.js';
import {prepareSite,searchSite} from '../js/lib/site-search.js';
import {titleOf} from '../js/lib/form-name.js';
import {validateCommunity} from '../js/lib/validators.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('belt-test.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
const forms=JSON.parse(read('data/forms.json')),ids=forms.map(f=>f.id);
const all=[...main.matchAll(/<li data-item="([^"]+)"(?: data-org="([^"]+)")?(?: data-for="(test|tournament)"( hidden)?)?(?: data-lesson)?><input type="checkbox" id="([^"]+)"><label for="([^"]+)" class="ft-item-label">([^<]+)<\/label>/g)].map(m=>({id:m[1],org:m[2]||'',only:m[3]||'',hidden:Boolean(m[4]),input:m[5],label:m[6],text:m[7]}));
const items=all.filter(i=>i.only!=='tournament');   // the plan for a belt test
const text=main.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
function memory(init={}){const data=new Map(Object.entries(init));return {data,getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>{data.set(k,String(v));},removeItem:k=>{data.delete(k);}};}

let run=0;
async function open(query='',{storage=memory(),confirm=()=>true,clipboard}={}){
 const env=installDom({url:`https://tkdflow.com/belt-test.html${query}`}),before=['localStorage','confirm','navigator'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get:()=>{if(storage)return storage;throw new DOMException('refused','SecurityError');}});
 globalThis.confirm=confirm;Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard}});
 parseInto(env.doc,env.doc.body,main);
 await import(`../js/pages/belt-test.js?run=${++run}`);await settle(4);
 const $=id=>env.doc.getElementById(id);
 return {...env,$,links:()=>Object.fromEntries(env.doc.querySelectorAll('.ft-source[data-to]').map(a=>[a.dataset.to,[a.getAttribute('href'),a.textContent]])),
  shown:()=>env.doc.querySelectorAll('#bt-plan li[data-item]').filter(li=>!li.hidden).map(li=>li.dataset.item),
  check:id=>{const box=$(`bt-i-${id}`);box.checked=!box.checked;box.dispatchEvent(env.event('change',{bubbles:true}));},
  choose:id=>{$('bt-form').value=id;$('bt-form').dispatchEvent(env.event('change',{bubbles:true}));},
  done:()=>{env.restore();for(const [k,d] of before)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}};
}

test('the list has every form of the library, by style, and every link of every plan exists',()=>{
 const options=[...main.matchAll(/<option value="([^"]+)" data-org="([^"]+)">([^<]+)<\/option>/g)].map(m=>[m[1],m[2],m[3]]);
 assert.deepEqual(options,forms.map(f=>[f.id,f.category,titleOf(f)]),'as in data/forms.json');
 for(const f of forms)for(const kind of ['lesson','text','meaning','mistakes','test','theory']){
  const {href,text:words}=planLink(kind,{...f,name:titleOf(f)}),[file,place]=href.slice(1).split(/\?[^#]*|#/);
  if(place)assert.ok(existsSync(new URL('../'+file,import.meta.url))&&read(file).includes(`id="${place}"`),href);
  assert.ok(existsSync(new URL('../'+file,import.meta.url)),href);assert.ok(words.includes(titleOf(f)),words);
  if(kind==='lesson')assert.match(read(file),/id="player"/);
 }
 assert.equal(planLink('other',forms[0]),null);
 // The practice plan for several forms opens for the same day: a test or a tournament.
 for(const [form,tournament,href] of [[{},false,''],[{},true,'?for=tournament'],[forms[0],false,`?new=${forms[0].id}`],[forms[0],true,`?for=tournament&new=${forms[0].id}`]])assert.equal(planLink('weeks',form,[],tournament).href,`/practice-plan.html${href}`);
 // "Draw a form" opens with the black belt test that always has the form, else with the visitor's forms up to this one; with one form there is nothing to draw.
 const draws=JSON.parse(read('data/form-draws.json')),tests=draws.groups.find(g=>g.id==='kukkiwon').lists,list=forms.map(f=>({id:f.id,name:f.name,org:f.category}));
 assert.deepEqual(BLACK_BELT_TEST,Object.fromEntries(tests.filter(l=>l.always&&l.always!=='taegeuk-8'&&ids.includes(l.always)).map(l=>[l.always,l.id])));
 for(const f of list){
  const link=planLink('draw',f,list);if(['taegeuk-1','chon-ji','songahm-1'].includes(f.id)){assert.equal(link,null,f.id);continue;}
  const asked=readAddress(link.href.split('.html')[1],draws,ids);assert.ok(link.text.includes(f.name));
  if(BLACK_BELT_TEST[f.id])assert.equal(asked.list,BLACK_BELT_TEST[f.id]);else{assert.equal(asked.list,'own');assert.equal(asked.forms.at(-1),f.id);assert.ok(asked.forms.length>1&&asked.forms.every(id=>list.find(x=>x.id===id).org===f.org),f.id);}
 }
 // A tournament has its own list of forms, so its plan never leads to the draw of a belt test.
 for(const f of list.slice(1)){const link=planLink('draw',f,list,true);if(link){const asked=readAddress(link.href.split('.html')[1],draws,ids);assert.equal(asked.list,'own',f.id);assert.equal(asked.forms.at(-1),f.id);}}
 assert.match(planLink('draw',list.find(f=>f.id==='koryo'),list,true).text,/one of your forms up to Koryo/);
 for(const f of forms.filter(x=>x.category==='itf'))assert.match(read(f.lessonUrl),/<section class="info-section" id="about-form"/,`${f.id}: the meaning stands in the lesson`);
});

test('the form comes from the address; anything else gives the plan for any form',()=>{
 assert.equal(formFromSearch('?form=yul-gok',ids),'yul-gok');assert.equal(formFromSearch('?form=%20Yul-Gok',ids),'yul-gok');
 for(const q of ['','?form=','?form=nonsense','?form=constructor','?form=<b>'])assert.equal(formFromSearch(q,ids),'',q);
 assert.equal(formQuery('koryo'),'?form=koryo');assert.equal(formQuery(''),'');assert.equal(formQuery(undefined),'');
});

test('without JavaScript the whole plan is there, in general words',()=>{
 for(const id of ['bt-parts','bt-plan','bt-day','bt-styles','bt-parents','bt-sources']){assert.match(main,new RegExp(`<section class="[^"]*" id="${id}" aria-labelledby="${id}-title">`));assert.match(main,new RegExp(`<li><a href="#${id}">`));}
 assert.ok(items.length>=20);assert.equal(all.length,(main.match(/type="checkbox"/g)||[]).length,'every step has a box with its own label');
 for(const i of all){assert.equal(i.input,`bt-i-${i.id}`);assert.equal(i.label,i.input);}
 assert.equal(new Set(all.map(i=>i.id)).size,all.length);
 assert.equal((main.match(/<li data-item[^>]* hidden/g)||[]).length,all.filter(i=>i.hidden).length);
 for(const i of all)assert.equal(i.hidden,i.only==='tournament',`${i.id}: only the steps for a tournament wait for the script`);
 assert.match(main,/<form class="ft-context" id="bt-choose"[^>]* hidden>/,'a list that does nothing is not shown');assert.match(main,/id="bt-tools" hidden>/);
 assert.match(main,/<noscript>[^]*?Turn on JavaScript to choose your form/);
 assert.match(main,/id="bt-for">This checklist is for any form\./);
 for(const [,href] of main.matchAll(/href="\/([a-z0-9-]+\.html)[^"]*"/g))assert.ok(existsSync(new URL('../'+href,import.meta.url)),href);
 for(const [,page,id] of main.matchAll(/href="\/([a-z0-9-]+\.html)#([^"]+)"/g))assert.match(read(page),new RegExp(`id="${id}"`),`${page}#${id}`);
 for(const [,group] of main.matchAll(/words\.html\?group=([a-z-]+)/g))assert.ok(JSON.parse(read('data/glossary.json')).groups.some(g=>g.id===group),group);
});

test('a chosen form: its name, its links, and only the steps for its style',async()=>{
 const p=await open('?form=yul-gok');
 try{
  assert.equal(p.$('bt-choose').hidden,false);assert.equal(p.$('bt-form').value,'yul-gok');
  assert.equal(p.$('bt-for').textContent,'This checklist is for Yul-Gok (ITF).');
  assert.deepEqual(p.links(),{lesson:['/yul-gok.html#player','Yul-Gok lesson'],ring:['/first-tournament.html#ft-ring-itf','What you do in the ring'],parts:['/yul-gok.html#learn-days','Yul-Gok part by part'],text:['/companions/yul-gok.html','Yul-Gok as text'],meaning:['/yul-gok.html#about-form','What Yul-Gok means'],mistakes:['/yul-gok.html#judged','Mistakes to look for in Yul-Gok'],test:['/companions/yul-gok.html#test','Test yourself on Yul-Gok'],theory:['/theory.html?form=yul-gok','Theory questions for Yul-Gok'],draw:['/form-draw.html?list=own&forms=chon-ji.dan-gun.do-san.won-hyo.yul-gok','Let the page draw one of your forms up to Yul-Gok']});
  assert.ok(p.shown().includes('meaning')&&p.shown().includes('words-itf')&&!p.shown().includes('words')&&!p.shown().includes('words-list'));
  p.choose('koryo');assert.deepEqual(p.links().draw,['/form-draw.html?list=kukkiwon-2','Draw the forms of a test with Koryo']);
  assert.equal(p.location.search,'?form=koryo');assert.ok(!p.shown().includes('meaning')&&p.shown().includes('words')&&!p.shown().includes('words-itf'));
  p.choose('songahm-1');assert.deepEqual(p.links().draw,['/form-draw.html?list=own','Let the page draw one of your forms']);assert.ok(p.shown().includes('words-list')&&!p.shown().includes('words')&&!p.shown().includes('words-itf'));p.choose('koryo');
  assert.equal(p.$('bt-progress').textContent,`0 of ${p.shown().length} steps checked · Koryo`);
  p.choose('');
  assert.equal(p.location.search,'');assert.equal(p.shown().length,items.length);
  assert.deepEqual(p.links().lesson,['/forms.html','Find your form'],'the general words are back');
 }finally{p.done();}
});

test('checkmarks stay in this browser, one list for each form, apart from the tournament checklists',async()=>{
 const storage=memory({[TOURNAMENT_KEY]:'kept'});
 let p=await open('?form=koryo',{storage});
 try{
  p.check('watch');p.check('eat');assert.match(p.$('bt-progress').textContent,/^2 of /);
  p.choose('taegeuk-1');assert.match(p.$('bt-progress').textContent,/^0 of /);p.check('bow');
 }finally{p.done();}
 assert.deepEqual(JSON.parse(storage.data.get(STORAGE_KEY)),{version:1,contexts:{koryo:['watch','eat'],'taegeuk-1':['bow']}});
 assert.equal(storage.data.get(TOURNAMENT_KEY),'kept');
 p=await open('?form=koryo',{storage});
 try{
  assert.ok(p.$('bt-i-watch').checked&&p.$('bt-i-eat').checked&&!p.$('bt-i-bow').checked,'back after a reload');
  p.$('bt-reset').click();assert.match(p.$('bt-progress').textContent,/^0 of /);
 }finally{p.done();}
 assert.deepEqual(JSON.parse(storage.data.get(STORAGE_KEY)).contexts,{'taegeuk-1':['bow']},'only this form’s checkmarks are cleared');
 const store=createPlanStore(memory(),{known:new Set(['watch']),ids});
 assert.equal(store.set('nonsense',['watch']),false);assert.equal(store.set(ANY,['watch','other']),true);assert.deepEqual([...store.get(ANY)],['watch']);
});

test('back without the link: the page leads to the plan that has checkmarks, the last one that was changed',async()=>{
 const storage=memory();
 let p=await open('?form=koryo',{storage});
 try{assert.ok(p.$('bt-elsewhere').hidden,'nothing to offer yet');p.check('watch');p.choose('taegeuk-3');assert.ok(!p.$('bt-elsewhere').hidden);p.check('bow');assert.ok(p.$('bt-elsewhere').hidden,'this plan has checkmarks of its own');p.choose('koryo');p.check('eat');}finally{p.done();}
 p=await open('',{storage});
 try{
  assert.match(p.$('bt-progress').textContent,/^0 of .*Any form$/);assert.equal(p.$('bt-elsewhere-text').textContent,'You have checkmarks for Koryo.');
  p.$('bt-elsewhere-open').click();
  assert.match(p.$('bt-progress').textContent,/^2 of .*Koryo$/);assert.ok(p.$('bt-elsewhere').hidden);assert.equal(globalThis.location.search,'?form=koryo');
  assert.ok(p.$('bt-form')===globalThis.document.activeElement,'the button is gone: the focus stands on the choice of the form');
  p.$('bt-reset').click();assert.equal(p.$('bt-elsewhere-text').textContent,'You have checkmarks for Taegeuk 3 (Sam Jang).');
  p.choose('');p.check('watch');p.choose('taegeuk-8');assert.equal(p.$('bt-elsewhere-text').textContent,'You have checkmarks in the checklist for any form.');
 }finally{p.done();}
});

test('a tick that another tab has stored is taken over; news about other data changes nothing',async()=>{
 const storage=memory(),p=await open('?form=koryo',{storage});
 try{
  const other=JSON.stringify({version:1,contexts:{koryo:['eat'],'taegeuk-1':['bow']}});
  const tell=key=>p.win.dispatchEvent(p.event('storage',{key,newValue:other}));
  tell(TOURNAMENT_KEY);assert.equal(p.$('bt-i-eat').checked,false);
  storage.setItem(STORAGE_KEY,other);tell(STORAGE_KEY);
  assert.equal(p.$('bt-i-eat').checked,true);assert.equal(p.$('bt-i-bow').checked,false,'that one belongs to another form');
  assert.match(p.$('bt-progress').textContent,/^1 of /);
 }finally{p.done();}
});

test('the copied link opens the plan for the chosen form; when copying is refused, the link stands there',async()=>{
 const copied=[],clipboard={writeText:async t=>{copied.push(t);}};
 let p=await open('?form=koryo',{clipboard});
 try{
  p.$('bt-copy').click();await settle(2);assert.match(p.$('bt-copy-status').textContent,/^Link copied\. It opens the checklist for Koryo;/);
  p.choose('yul-gok');assert.equal(p.$('bt-copy-status').textContent,'','the note about the other form is gone');
  p.$('bt-copy').click();await settle(2);p.choose('');p.$('bt-copy').click();await settle(2);
  assert.deepEqual(copied,['?form=koryo','?form=yul-gok',''].map(q=>`https://tkdflow.com/belt-test.html${q}#bt-plan`));
 }finally{p.done();}
 p=await open('?form=koryo',{clipboard:{writeText:async()=>{throw new Error('denied');}}});
 try{p.$('bt-copy').click();await settle(2);assert.equal(p.$('bt-copy-status').textContent,'Copy this link: https://tkdflow.com/belt-test.html?form=koryo#bt-plan');}finally{p.done();}
});

test('a tick writes only the count: the unchanged line about storage is not written again',async()=>{
 let p=await open('?form=koryo',{storage:null});
 try{
  p.check('ask-form');const line=p.$('bt-storage'),was=line.firstChild,count=p.$('bt-progress').firstChild;assert.ok(was,'what goes wrong is told');
  p.check('watch');
  assert.ok(line.firstChild===was,'the same text is still there');assert.ok(p.$('bt-progress').firstChild!==count);
 }finally{p.done();}
 p=await open('?form=koryo');
 try{p.check('watch');assert.equal(p.$('bt-storage').textContent,'','nothing to say as long as all is well: where checkmarks are kept stands below the buttons');}finally{p.done();}
});

test('a browser that refuses to store says so, and the plan still works',async()=>{
 const p=await open('?form=chon-ji',{storage:null});
 try{p.check('watch');assert.match(p.$('bt-progress').textContent,/^1 of /);assert.match(p.$('bt-storage').textContent,/isn’t letting the page use its storage/);}finally{p.done();}
});

test('no account, no network, no text field',()=>{
 for(const f of ['js/pages/belt-test.js','js/lib/belt-test.js'])assert.doesNotMatch(read(f),/account-service|supabase|fetch\(|XMLHttpRequest|sendBeacon|innerHTML|sessionStorage/,f);
 assert.doesNotMatch(main,/<input(?![^>]*type="checkbox")|<textarea/);
 assert.match(main,/Checkmarks are saved only in this browser, separately for each form\./);
 assert.match(read('about.html'),/<section id="privacy"[^]*Checkmarks in the <a href="\/belt-test\.html">belt test checklist<\/a>[^]*?stay in this browser/,'the privacy notes say it too');
});

test('on paper only the plan remains',()=>{
 const css=read('css/belt-test.css'),print=css.slice(css.indexOf('@media print'));
 assert.match(print,/#main \.ft-main > :not\(#bt-plan\)/);
 for(const part of ['#bt-choose','#bt-tools > .field-help','.ft-items .ft-source'])assert.ok(print.includes(part),part);
 assert.ok(html.indexOf('/css/tournament.css')<html.indexOf('/css/belt-test.css'),'after the styles it builds on');
 assert.match(read('js/pages/belt-test.js'),/\$\('bt-print'\)\.addEventListener\('click',\(\)=>window\.print\(\)\)/);
});

test('the printed plan says where it is on the site, with the chosen form',async()=>{
 const css=read('css/belt-test.css'),at=css.indexOf('@media print');
 assert.match(css.slice(0,at),/\.bt-address \{ display: none; \}/);assert.match(css.slice(at),/\.bt-address \{ display: block;/);
 assert.match(main,/<p class="bt-address">[^<]*<span id="bt-address">https:\/\/tkdflow\.com\/belt-test\.html<\/span><\/p>/,'without JavaScript too');
 const p=await open('?form=do-san');
 try{
  assert.equal(p.$('bt-address').textContent,'https://tkdflow.com/belt-test.html?form=do-san');
  p.choose('');assert.equal(p.$('bt-address').textContent,printedAddress(''));assert.equal(printedAddress(''),'https://tkdflow.com/belt-test.html');
 }finally{p.done();}
});

test('the step about words leads to every group that it names',()=>{
 const step=main.match(/<li data-item="words" [^]*?<\/li>/)[0],groups=JSON.parse(read('data/glossary.json')).groups;
 const linked=[...step.matchAll(/words\.html\?group=([a-z-]+)&amp;org=wt">([^<]+)</g)];
 assert.deepEqual(linked.map(m=>m[1]),['counting','commands','dojang-words']);
 for(const [,id] of linked)assert.ok(groups.some(g=>g.id===id),id);
});

test('what is general, only for black belts or an example is marked as that',()=>{
 const part=id=>{const from=main.indexOf(`id="${id}"`);return main.slice(from,main.indexOf('</article>',from)).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');};
 const ata=part('bt-ata');
 assert.match(ata,/First black belt: we found no open ATA list/);assert.match(ata,/For people who already have a black belt: a rank test at a national/);
 const see=main.slice(main.indexOf('id="bt-parents-see"'),main.indexOf('id="bt-parents-help"'));
 assert.match(see,/Every school does this in its own way\./);assert.match(see,/National-Dan-Grading-Entry-Pack[^"]*">British Taekwondo, pages 19 and 20</,'the rule about visitors and pictures has its source');
 assert.doesNotMatch(text,/Few have all/,'nobody has counted');
});

test('a parent who comes from “A belt test is coming” lands on a part whose first line leads to what stands above it; whoever knows the date gets a practice plan, with the chosen form',async()=>{
 const part=main.slice(main.indexOf('id="bt-parents"'),main.indexOf('id="bt-sources"')),line=part.match(/<h2 id="bt-parents-title">For parents<\/h2>\s*<nav class="ft-to-parents"[^>]*>([^]*?)<\/nav>/)[1];
 assert.equal(line.replace(/<[^>]+>/g,''),'Also on this page: what a test has, the checklist to print, the day before, the test day.');
 const to=[...line.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(to,['bt-parts','bt-plan','bt-s4','bt-day']);for(const id of to)assert.ok(main.includes(` id="${id}"`),id);
 const often=part.slice(part.indexOf('id="bt-parents-often"'),part.indexOf('id="bt-parents-what"'));assert.match(often,/You know the date\? <a data-to="weeks" href="\/practice-plan\.html">Make a practice plan<\/a>\./);
 const p=await open('?form=do-san'),plan=()=>p.$('bt-parents').querySelectorAll('a[data-to="weeks"]').map(a=>[a.getAttribute('href'),a.textContent]);
 try{assert.deepEqual(plan(),[['/practice-plan.html?new=do-san','Make a practice plan']]);p.choose('');assert.deepEqual(plan(),[['/practice-plan.html','Make a practice plan']]);}finally{p.done();}
});

test('rules have their source, schools decide, and nothing is promised',()=>{
 const sources=main.slice(main.indexOf('id="bt-sources"')),listed=new Set([...sources.matchAll(/href="(https:[^"]+)"/g)].map(m=>m[1]));
 for(const [,url] of main.slice(0,main.indexOf('id="bt-sources"')).matchAll(/href="(https:[^"]+)"/g))assert.ok(listed.has(url),`${url} is in the list of sources`);
 assert.ok(listed.size>=10);
 assert.match(text,/Your school decides what is on your test\./);assert.match(text,/The steps are our advice\./);assert.match(text,/None of these organizations has checked this page\./);
 assert.doesNotMatch(text,/[$£€]\s?\d|!|guarantee|lose weight/i,'no prices, no promises');
 assert.equal((text.match(/hurts/g)||[]).length,1);
});

/* Two steps use the study tools of the lessons: the switch “One move at a time”, and #test, which opens a text version with the test on. Where the
   lessons have it, both tests below run and must pass. While they are skipped, the page must not go live. */
const practice=read('yul-gok.html').match(/<button[^>]* id="btn-step"[^]*?<\/button>/)?.[0],waiting=practice?false:'the study tools are not in the lessons here yet';

test('the plan names the lesson’s switch and its button as the lessons do',{skip:waiting},()=>{
 assert.match(text,/turn on “One move at a time”[^]*?press “Next move”/);
 assert.match(practice,/>One move at a time</);assert.match(read('js/pages/lesson-player.js'),/'Next move'/);
});

test('“Test yourself” in the plan opens the text version with the test already on',{skip:waiting},async()=>{
 for(const id of ['taegeuk-3','do-san','songahm-1']){
  const href=planLink('test',{id,name:id}).href,env=installDom({url:`https://tkdflow.com${href}`}),page=read(`companions/${id}.html`);
  try{
   env.doc.referrer=`https://tkdflow.com/belt-test.html?form=${id}`;Object.assign(env.win,{innerHeight:660,scrollBy(){}});
   parseInto(env.doc,env.doc.body,page.slice(page.indexOf('<main'),page.indexOf('</main>')+7));
   await import(`../js/pages/companion.js?plan=${++run}`);await settle(2);
   assert.equal(env.doc.querySelector('[data-test-yourself]').textContent,'Stop the test',href);assert.equal(env.doc.getElementById('cp-test').hidden,false);
  }finally{env.restore();}
 }
});

test('the ways to the page: guides, footer, Community, text versions, sitemap and search',()=>{
 const page=JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='belt-test.html');
 assert.ok(page.sitemap&&/belt test/.test(page.title)&&page.description.length>=120&&page.description.length<=160);
 assert.match(read('sitemap.xml'),/\/belt-test\.html</);assert.match(read('layout/footer.html'),/<h2>Learn<\/h2>[^]*?href="\/belt-test\.html"[^]*?<h2>Community<\/h2>/);
 for(const f of ['start-here.html','first-tournament.html']){const s=read(f);assert.match(s.slice(s.indexOf('<main'),s.indexOf('</main>')),/href="\/belt-test\.html/,f);}
 for(const id of ids)assert.match(read(`companions/${id}.html`),new RegExp(`<a href="/belt-test\\.html\\?form=${id}#bt-plan">`));
 const community=JSON.parse(read('data/community.json'));assert.equal(validateCommunity(community),null);assert.equal(community.posts.find(p=>p.id==='belt-test').url,'belt-test.html');
 const site=prepareSite(JSON.parse(read('data/search-index.json')));
 for(const q of ['belt test','grading','promotion test','black belt test','what to know for a belt test']){const g=searchSite(site,q).groups[0];assert.match(g?.items[0].href||'',/^\/belt-test\.html/,q);}
});

/* ── the same plan before a tournament ──────────────────────────────── */
test('?for=tournament: the same plan with the steps for the ring, without the other parts of a belt test',async()=>{
 const belt=await open('?form=koryo');let usual;try{usual=belt.shown();assert.equal(belt.$('bt-title').textContent,'Get ready for a belt test');assert.ok(!belt.$('bt-day').hidden);}finally{belt.done();}
 const p=await open('?for=tournament&form=koryo'),words=el=>el.hidden?'':el.childNodes.map(n=>n.childNodes?.length?words(n):n.textContent||'').join('').replace(/\s+/g,' ');
 try{
  assert.equal(p.$('bt-title').textContent,'Get your form ready for a tournament');assert.equal(p.doc.title,'Get your form ready for a tournament — TKDflow');
  for(const id of ['bt-parts','bt-day','bt-styles','bt-parents','bt-sources'])assert.ok(p.$(id).hidden,`${id} is about belt tests`);
  const plan=words(p.$('bt-plan'));assert.match(plan,/Start a few weeks before the tournament if you can/);assert.match(plan,/The tournament day/);assert.match(plan.replace('Is it a belt test? Open the checklist for a belt test',''),/^(?:(?!belt test|the test\b|test day|you will pass).)*$/i,'no word about a belt test');
  assert.deepEqual(p.shown().filter(id=>!usual.includes(id)),['ask-choice','ask-ring','whole-way','commands']);assert.deepEqual(usual.filter(id=>!p.shown().includes(id)),['ask-parts','meaning-wt','words','others']);
  assert.deepEqual(p.links().test,['/companions/koryo.html#test','Test yourself on Koryo']);assert.deepEqual(p.links().ring,['/first-tournament.html#ft-ring','What you do in the ring']);assert.match(plan,/Practice the draw/);
  p.choose('songahm-1');assert.equal(p.location.search,'?for=tournament&form=songahm-1');assert.equal(p.links().ring[0],'/first-tournament.html?org=ata#ft-ring','to the steps of ATA');assert.ok(!p.shown().includes('ask-choice')&&!p.shown().includes('words-list'));
  assert.equal(p.$('bt-address').textContent,'https://tkdflow.com/belt-test.html?for=tournament&form=songahm-1','on paper too');
 }finally{p.done();}
});

test('a form has one list of checkmarks for a belt test and one for a tournament, and each page finds the other',async()=>{
 const storage=memory();
 let p=await open('?form=koryo',{storage});try{p.check('words');p.check('watch');}finally{p.done();}
 p=await open('?for=tournament&form=koryo',{storage});
 try{
  assert.match(p.$('bt-progress').textContent,/^0 of /);assert.equal(p.$('bt-elsewhere-text').textContent,'You have checkmarks for Koryo, for a belt test.');
  p.check('ask-ring');assert.ok(p.$('bt-elsewhere').hidden);
 }finally{p.done();}
 assert.deepEqual(JSON.parse(storage.data.get(STORAGE_KEY)).contexts,{koryo:['watch','words'],'tournament:koryo':['ask-ring']},'and a step that is not on this page is kept');
 p=await open('',{storage});
 try{assert.equal(p.$('bt-elsewhere-text').textContent,'You have checkmarks for Koryo, for a tournament.');let to='';p.location.assign=url=>{to=url;};p.$('bt-elsewhere-open').click();assert.equal(to,'/belt-test.html?for=tournament&form=koryo#bt-plan');}finally{p.done();}
});

test('addresses and names of the two plans',()=>{
 assert.equal(forTournament('?for=tournament'),true);for(const q of ['','?for=test','?for=','?form=koryo'])assert.equal(forTournament(q),false,q);
 assert.equal(formQuery('koryo',true),'?for=tournament&form=koryo');assert.equal(formQuery('',true),'?for=tournament');
 for(const id of ['',...ids])for(const tournament of [false,true])assert.deepEqual(planOf(planKey(id,tournament)),{id,tournament});
 const store=createPlanStore(memory(),{known:new Set(['watch']),ids});
 for(const name of ['','tournament:','tournament:nonsense','test:koryo'])assert.equal(store.set(name,['watch']),false,name);assert.equal(store.set('tournament:any',['watch']),true);
});

test('?for=tournament&org=ata, from the tournament guide: only the steps for everybody, the Songahm forms first, and the way back keeps ATA',async()=>{
 const storage=memory({[STORAGE_KEY]:JSON.stringify({version:1,contexts:{'tournament:any':['commands','watch']}})}),p=await open('?for=tournament&org=ata',{storage});
 const guide=()=>p.doc.querySelector('a[data-to="guide"]'),groups=()=>p.$('bt-form').querySelectorAll('optgroup').map(g=>g.getAttribute('label'));
 try{
  for(const id of ['ask-choice','commands','meaning'])assert.ok(!p.shown().includes(id),id);assert.ok(p.shown().includes('ask-ring')&&p.shown().includes('watch'));
  assert.deepEqual(groups(),['ATA / Songahm','WT / Kukkiwon','ITF']);assert.equal(p.$('bt-form').querySelector('option').getAttribute('value'),'','no form is still the first line');
  assert.equal(p.$('bt-for').textContent,'This checklist is for any ATA / Songahm form.');assert.equal(p.$('bt-address').textContent,'https://tkdflow.com/belt-test.html?for=tournament&org=ata');
  assert.equal(guide().getAttribute('href'),'/first-tournament.html?org=ata');assert.equal(p.links().ring[0],'/first-tournament.html?org=ata#ft-ring');assert.equal(p.links().lesson[0],'/forms.html','no form, so the general way');
  p.check('watch');p.check('ask-ring');assert.deepEqual(JSON.parse(storage.data.get(STORAGE_KEY)).contexts,{'tournament:any':['ask-ring','commands']},'a checkmark of a hidden step stays');
  p.choose('songahm-2');assert.equal(p.location.search,'?for=tournament&form=songahm-2');assert.equal(guide().getAttribute('href'),'/first-tournament.html?org=ata');assert.equal(guide().textContent,'first tournament guide');
  p.choose('koryo');assert.equal(guide().getAttribute('href'),'/first-tournament.html');assert.ok(p.shown().includes('commands'));
  p.choose('');assert.equal(p.location.search,'?for=tournament&org=ata');assert.ok(!p.shown().includes('commands'));
 }finally{p.done();}
 const any=await open('?for=tournament');
 try{assert.equal(any.doc.querySelector('a[data-to="guide"]').getAttribute('href'),'/first-tournament.html');assert.deepEqual(any.$('bt-form').querySelectorAll('optgroup').map(g=>g.getAttribute('label')),['WT / Kukkiwon','ITF','ATA / Songahm']);assert.ok(any.shown().includes('commands'));}finally{any.done();}
 for(const q of ['','?org=','?org=wt','?org=usatkd','?org=constructor'])assert.equal(styleFromSearch(q),'',q);assert.equal(formQuery('koryo',true,'ata'),'?for=tournament&form=koryo','a form says its style itself');
});

/* ── the form that this browser knows already ───────────────────────── */
const PLAN='tkdflow.practicePlan.v1',LESSONS='tkdflow.learning.browser.v1';
const planFor=(list,aim='test',date='2099-01-14',name)=>({choice:{forms:list,aim,date:aim==='none'?'':date,days:[1,3,5],minutes:20,from:'2026-12-24',...(name&&{name})},start:'2026-12-24',kept:[],done:[]});
const kept=(...plans)=>{const [first,...more]=plans.map((p,i)=>({id:i+1,...p}));return {plan:JSON.stringify({version:1,...first}),more:more.length?JSON.stringify({version:1,more}):null};};
const lessons=(...records)=>JSON.stringify({version:1,records:records.map(([form_id,studied_at,practised=false])=>({form_id,last_pose:4,pose_count:30,practised,studied_at}))});

test('the forms offered: the plan for the same occasion, the hardest first and at most three; without a plan the lesson started last',()=>{
 const own=(what,tournament)=>ownForms(what,ids,tournament,'2026-12-24');
 assert.deepEqual(own(kept(planFor({'taegeuk-2':'known','taegeuk-3':'new'}))),{from:'From your practice plan:',forms:['taegeuk-3','taegeuk-2']});
 assert.deepEqual(own(kept(planFor({'taegeuk-1':'known','taegeuk-2':'known','taegeuk-3':'gaps','taegeuk-4':'new'}))).forms,['taegeuk-4','taegeuk-3','taegeuk-2']);
 const two=kept(planFor({koryo:'new'},'tournament'),planFor({'taegeuk-3':'new'},'test','2099-01-14','Mia'));
 assert.deepEqual(own(two),{from:'From your practice plan “Mia”:',forms:['taegeuk-3']});assert.deepEqual(own(two,true).forms,['koryo']);
 assert.deepEqual(own(kept(planFor({koryo:'new'},'none'))).forms,['koryo'],'a plan without a date counts too');
 const past={...kept(planFor({koryo:'new'},'test','2026-12-23')),lessons:lessons(['do-san','2026-12-20'],['won-hyo','2026-12-22'],['yul-gok','2026-12-23',true])};
 assert.deepEqual(own(past),{from:'From the lesson that you started:',forms:['won-hyo']},'a test that is over is no reason, and neither is a form that is done');
 for(const nothing of [{},{plan:'{',lessons:'{'},{lessons:'{"version":1}'},{lessons:lessons(['constructor','2026-12-20'])}])assert.equal(own(nothing),null);
});

test('the offer on the page: nothing is chosen until it is pressed, then the list has the form and the focus; a form in the address needs no offer',async()=>{
 const storage=memory({[PLAN]:kept(planFor({'taegeuk-2':'known','taegeuk-3':'new'})).plan});let p=await open('',{storage});
 try{
  const line=p.$('bt-mine');assert.equal(line.hidden,false);assert.match(line.textContent,/^From your practice plan: Taegeuk 3 \(Sam Jang\) Taegeuk 2/);assert.equal(p.$('bt-form').value,'');assert.equal(p.location.search,'');
  line.querySelector('button').click();
  assert.equal(p.$('bt-form').value,'taegeuk-3');assert.equal(line.hidden,true);assert.equal(p.doc.activeElement,p.$('bt-form'));assert.equal(p.location.search,'?form=taegeuk-3');assert.equal(p.links().mistakes[0],'/taegeuk-3.html#judged');
  p.choose('');assert.equal(line.hidden,false);assert.equal(line.querySelectorAll('button').length,2,'once, not twice');
 }finally{p.done();}
 for(const [query,options] of [['?form=koryo',{storage}],['',{}],['',{storage:null}],['?for=tournament&org=ata',{storage}]]){p=await open(query,options);try{assert.equal(p.$('bt-mine').hidden,true,query);}finally{p.done();}}
 assert.match(main,/<p class="bt-mine" id="bt-mine" hidden><\/p>/);
});

test('with an account the lessons in this browser can be somebody else’s, so only the plan is read; a refused storage gives nothing',()=>{
 const box=(extra)=>Object.assign(Object.create({getItem(k){return Object.hasOwn(this,k)?this[k]:null;}}),{[LESSONS]:'x',[PLAN]:'y',...extra});
 assert.deepEqual(readOwn(()=>box({})),{plan:'y',more:null,lessons:'x'});assert.equal(readOwn(()=>box({'sb-abc-auth-token':'1'})).lessons,null);
 assert.deepEqual(readOwn(()=>{throw new Error('refused');}),{});
});
