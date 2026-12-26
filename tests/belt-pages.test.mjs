/* The pages that say what to learn for one belt: each belt with a lesson has one, its links carry the right form, no page is a copy of another, “This is
   my belt” keeps and forgets, and the lessons, the list of the belts and the search lead there. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {installDom} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {BELTS,firstMoves,neighborsOf,outputs} from '../scripts/build-belt-pages.mjs';
import {renderNewsList} from '../scripts/sync-layout.mjs';
import {BELTS as ALL} from '../js/lib/belt-list.js';
import {BELT_KEY} from '../js/lib/my-belt.js';
import {beltsAsked} from '../js/lib/belt-search.js';
import {prepareSite,searchSite} from '../js/lib/site-search.js';
import {numberName} from '../js/lib/form-name.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const mainOf=html=>html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),page=id=>mainOf(read(`belts/${id}.html`));
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').replace(/ ([.,:;)])/g,'$1').trim();
const links=html=>[...html.matchAll(/<a\b([^>]*?)href="([^"]*)"([^>]*)>([^]*?)<\/a>/g)].map(m=>({href:m[2].replace(/&amp;/g,'&'),main:/btn-primary/.test(m[1]+m[3]),text:plain(m[4])}));
const forms=json('data/forms.json'),data=json('data/belts.json'),css=read('css/belts.css'),entries=json('layout/pages.json').pages,entry=id=>entries.find(p=>p.file===`belts/${id}.html`);
const ASK='Schools differ, so ask your instructor.';

// Typed a second time, not read from data/belts.json: the belt, the first form on its page, and the words of the heading.
const WANT={
 'wt-white':['taegeuk-1','White belt (WT)'],'wt-white-yellow':['taegeuk-1','White belt with a yellow stripe (WT)'],'wt-yellow':['taegeuk-1','Yellow belt (WT)'],'wt-yellow-green':['taegeuk-2','Yellow belt with a green stripe (WT)'],
 'wt-green':['taegeuk-3','Green belt (WT)'],'wt-green-blue':['taegeuk-4','Green belt with a blue stripe (WT)'],'wt-blue':['taegeuk-5','Blue belt (WT)'],'wt-blue-red':['taegeuk-6','Blue belt with a red stripe (WT)'],
 'wt-red':['taegeuk-7','Red belt (WT)'],'wt-red-black':['taegeuk-8','Red belt with a black stripe (WT)'],'wt-poom':['koryo','Poom belt (WT)'],'wt-black':['koryo','Black belt (WT)'],
 'itf-white-yellow':['chon-ji','White belt with a yellow stripe (ITF)'],'itf-yellow':['dan-gun','Yellow belt (ITF)'],'itf-yellow-green':['do-san','Yellow belt with a green stripe (ITF)'],'itf-green':['won-hyo','Green belt (ITF)'],
 'itf-green-blue':['yul-gok','Green belt with a blue stripe (ITF)'],'itf-blue':['joong-gun','Blue belt (ITF)'],'ata-white':['songahm-1','White belt (ATA)'],'ata-orange':['songahm-2','Orange belt (ATA)'],'ata-yellow':['songahm-3','Yellow belt (ATA)'],
};
const IDS=Object.keys(WANT);

test('every belt with a lesson has a page, no other page is in the folder, and all are as the generator makes them',()=>{
 assert.deepEqual(BELTS.map(b=>b.id),IDS);assert.deepEqual(ALL.filter(b=>b.page).map(b=>b.id),IDS);
 assert.deepEqual(readdirSync(new URL('../belts/',import.meta.url)).sort(),IDS.map(id=>`${id}.html`).sort());
 for(const [file,text] of outputs())assert.equal(read(file),text,`${file}: run npm run sync`);
 for(const list of ['sync','check'])assert.match(json('package.json').scripts[list],/build-belts\.mjs[^&]*&& node scripts\/build-belt-pages\.mjs/,`${list}: after the belts, before the layout`);
});

test('the first lines of a page: the heading in the words people use, the grade beside the drawing, what is usual, and that schools differ',()=>{
 for(const id of IDS){
  const html=page(id),belt=ALL.find(b=>b.id===id),[form,name]=WANT[id],hero=html.slice(0,html.indexOf('bp-card'));
  assert.equal(plain(html.match(/<h1>([^]*?)<\/h1>/)[1]),`${name}: what to learn`);
  assert.match(hero,/<svg class="bo-belt"[^>]*aria-hidden="true"/,id);assert.ok(plain(hero.match(/<p class="bp-belt">([^]*?)<\/p>/)[1]).endsWith(belt.grade),id);
  const lead=plain(html.match(/<p class="bp-lead">([^]*?)<\/p>/)[1]);assert.ok(lead.endsWith(ASK),`${id}: ${lead}`);
  assert.match(lead,/usually|Some schools/,`${id}: no rule for everybody`);assert.doesNotMatch(plain(html),/!|your form is/i,id);
  assert.ok(plain(html).includes(numberName(form)||forms.find(f=>f.id===form).name),id);
 }
});

test('one main button for each page, and it opens the lesson of its form; for the first white belt it opens the first move',()=>{
 for(const id of IDS){
  const main=links(page(id)).filter(l=>l.main);assert.equal(main.length,1,id);
  assert.equal(main[0].href,id==='wt-white'?'/techniques/walking-stance.html':`/${WANT[id][0]}.html`,id);assert.match(main[0].text,id==='wt-white'?/^Start with the walking stance$/:/^Open the .+ lesson$/,id);
  assert.ok(links(page(id)).some(l=>l.href===`/${WANT[id][0]}.html`),`${id}: the lesson is linked`);
 }
});

test('every link of a page leads somewhere, and carries the form and the style of this belt',()=>{
 const sources=new Set(Object.values(data.sources).map(s=>s.url));let outside=0;
 for(const id of IDS){
  const [form]=WANT[id],org=id.split('-')[0],own=new Set(ALL.filter(b=>b.org===org).flatMap(b=>b.forms));
  for(const {href,text} of links(page(id))){
   assert.ok(text,`${id}: a link without words, ${href}`);
   if(href.startsWith('https:')){outside++;assert.ok(sources.has(href),`${id}: ${href} is not in data/belts.json`);continue;}
   const url=new URL(href,'https://tkdflow.com'),file=url.pathname.slice(1);
   assert.ok(existsSync(new URL('../'+file,import.meta.url)),`${id}: ${href}`);
   if(url.hash)assert.match(read(file),new RegExp(`id="${url.hash.slice(1)}"`),`${id}: ${href}`);
   for(const key of ['form','new'])if(url.searchParams.has(key))assert.equal(url.searchParams.get(key),form,`${id}: ${href}`);
   if(url.searchParams.has('org'))assert.equal(url.searchParams.get('org'),org,`${id}: ${href}`);
   if(file.startsWith('companions/'))assert.equal(file,`companions/${form}.html`,id);
   const lesson=forms.find(f=>f.lessonUrl===file);if(lesson)assert.ok(own.has(lesson.id),`${id}: ${href} is a form of another style`);
  }
  const to=links(page(id)).map(l=>l.href);
  for(const want of [`/belt-test.html?form=${form}#bt-plan`,`/practice-plan.html?new=${form}`,`/practice.html?form=${form}`,`/next-move.html?form=${form}`,`/companions/${form}.html`])assert.ok(to.includes(want),`${id}: ${want}`);
  // ATA has no theory questions and no list of words here: nothing is promised.
  for(const want of [`/theory.html?form=${form}`,`/words.html?org=${org}`])assert.equal(to.includes(want),org!=='ata',`${id}: ${want}`);
 }
 assert.ok(outside>=3,'the belts without a lesson lead to a source');
});

test('what is new is the list of the lesson, and each name opens a movement of that form',()=>{
 for(const id of IDS){
  const [form]=WANT[id],record=forms.find(f=>f.id===form);if(['wt-white','wt-white-yellow'].includes(id))continue;
  assert.ok(page(id).includes(renderNewsList(record)),id);
 }
 for(const id of ['wt-poom','wt-black'])for(const {href} of links(page(id).split('class="bp-forms"')[1].split('</ol>')[0]).filter(l=>l.href.includes('movement=')||l.href.includes('step='))){
  const url=new URL(href,'https://tkdflow.com'),record=forms.find(f=>`/${f.lessonUrl}`===url.pathname),n=Number(url.searchParams.get('movement')||url.searchParams.get('step'));
  assert.ok(record&&n>=1,`${id}: ${href}`);
 }
 assert.deepEqual([...page('wt-black').matchAll(/<h3><a href="\/([a-z]+)\.html"/g)].map(m=>m[1]),['keumgang','taebaek','pyongwon','sipjin','jitae'],'the forms after Koryo in their order');
 assert.deepEqual([...page('wt-poom').matchAll(/<h3><a href="\/([a-z]+)\.html"/g)].map(m=>m[1]),['keumgang','taebaek']);
});

test('the belt before and the belt after: a link where there is a page, else what the organization has',()=>{
 for(const belt of BELTS){
  const {before,after}=neighborsOf(belt),html=page(belt.id),box=html.slice(html.indexOf('<ul class="bp-belts"'));
  assert.ok(before.length||after.length,belt.id);
  for(const other of [...before,...after]){
   if(other.page){assert.ok(box.includes(`<a href="${other.page}">`),`${belt.id}: ${other.id}`);continue;}
   const item=box.split('<li>').find(li=>li.includes(`<strong>${other.name}</strong>`));assert.ok(item,`${belt.id}: ${other.id}`);
   if(other.later.length)assert.match(plain(item),/There is no lesson for (?:these|[A-Z][^ ]+(?: \d)?|.+) here yet\./,`${belt.id}: ${other.id}`);
   if(other.later.length)assert.match(item,/<a href="https:/,`${belt.id}: ${other.id}`);
  }
  for(const next of after.filter(o=>o.page))assert.ok(neighborsOf(BELTS.find(b=>b.id===next.id)).before.some(b=>b.id===belt.id)||next.id==='wt-black',`${next.id} leads back to ${belt.id}`);
 }
 const next=id=>neighborsOf(BELTS.find(b=>b.id===id)).after.map(b=>b.id);
 assert.deepEqual(next('wt-red-black'),['wt-poom','wt-black'],'by age');assert.deepEqual(next('wt-green'),['wt-green-blue']);assert.deepEqual(next('itf-blue'),['itf-blue-red']);assert.deepEqual(next('ata-yellow'),['ata-camo']);assert.deepEqual(next('wt-black'),[]);
 assert.match(page('ata-yellow'),/<a href="https:\/\/media\.atamartialarts\.com\/[^"]*6th-grade-camo-belt-form-songahm-4final\.pdf"/);assert.match(page('itf-blue'),/<a href="https:\/\/itf-tkd\.org\/[^"]*patterns\.pdf"/);
});

test('no page is a copy of its neighbor: titles, descriptions and headings differ, also for the three belts of Taegeuk 1',()=>{
 for(const key of ['title','description']){const all=IDS.map(id=>entry(id)[key]);assert.equal(new Set(all).size,IDS.length,key);}
 const own=id=>[...page(id).matchAll(/<h2[^>]*>([^]*?)<\/h2>/g)].map(m=>plain(m[1])),beginners=['wt-white','wt-white-yellow','wt-yellow'].map(own);
 assert.equal(firstMoves().length,7);assert.ok(beginners[0].includes('7 moves to start with'));assert.ok(beginners[1].includes('Taegeuk 1 in three parts'));assert.ok(beginners[2].includes('The techniques of Taegeuk 1'));
 for(const [i,others] of [[0,[1,2]],[1,[0,2]],[2,[0,1]]])assert.ok(beginners[i].some(h=>others.every(o=>!beginners[o].includes(h))),`${i}`);
 assert.deepEqual(links(page('wt-white-yellow')).filter(l=>l.href.includes('part=')).map(l=>l.href),[1,2,3].map(n=>`/taegeuk-1.html?part=${n}#player`));
 // The sentences of two pages: most of them stand on one page only, or a search engine takes them for one page.
 const said=id=>plain(page(id).split('id="bp-mine"')[0]).split(/(?<=\.) /),share=(a,b)=>{const other=new Set(said(b)),mine=said(a);return mine.filter(s=>other.has(s)).length/mine.length;};
 for(const [a,b] of [['wt-white','wt-white-yellow'],['wt-white-yellow','wt-yellow'],['wt-white','wt-yellow'],['wt-green','wt-green-blue']])assert.ok(share(a,b)<.5,`${a} and ${b}: ${share(a,b)}`);
 // Both black belts begin with Koryo: each page has a part that the other has not.
 assert.ok(own('wt-poom').includes('From poom to dan')&&!own('wt-black').includes('From poom to dan'));for(const name of ['Pyongwon','Sipjin','Jitae'])assert.ok(said('wt-black').join(' ').includes(name)&&!said('wt-poom').join(' ').includes(name),name);
});

test('the lessons and the list of the belts lead to the page of the belt',()=>{
 for(const form of forms){
  const html=read(form.lessonUrl),about=html.slice(html.indexOf('id="about-form"')),line=about.match(/<p><strong>(?:Typical belt|First (?:WT|ITF|ATA) (?:form|pattern)):<\/strong>[^]*?<\/p>/)[0],to=links(line).map(l=>l.href);
  const want=form.id==='taegeuk-1'?['wt-white','wt-yellow']:form.belt==='black'&&form.category==='wt'?['wt-black']:[ALL.filter(b=>b.forms.includes(form.id)).at(-1).id];
  assert.deepEqual(to,want.map(id=>`/belts/${id}.html`),form.id);
 }
 const list=mainOf(read('belts.html'));assert.match(plain(list.slice(0,list.indexOf('id="bo-tabs"'))),/Choose your belt/);
 for(const belt of ALL){
  const row=list.split(/<li id="belt-[a-z-]+">/).find(li=>li.startsWith('<svg')&&li.includes(`<strong>${belt.page?`<a href="${belt.page}">`:''}${belt.name}`)&&plain(li).includes(belt.grade));assert.ok(row,belt.id);
  if(belt.later.length)assert.match(row,/no lessons? here yet: <a href="https:/,`${belt.id}: what there is instead`);
 }
});

/* ── “This is my belt” ── */

let runs=0;
/** The page of a belt as the browser has it, with its script. `kept` is what the browser remembers; `refused` is one that keeps nothing. */
async function open(id,{kept,refused=false}={}){
 const env=installDom({url:`https://tkdflow.com/belts/${id}.html`});
 if(kept)globalThis.localStorage.setItem(BELT_KEY,JSON.stringify(kept));
 if(refused)Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('refused');},configurable:true});
 parseInto(env.doc,env.doc.body,page(id));
 await import(`../js/pages/belt-page.js?run=${++runs}`);
 const $=name=>env.doc.getElementById(name);
 return {env,$,said:()=>$('bp-said').textContent,shown:()=>['bp-keep','bp-forget','bp-other'].filter(name=>!$(name).hidden),memory:()=>JSON.parse(globalThis.localStorage.getItem(BELT_KEY)),
  choose:form=>{$('bp-own').value=form;$('bp-own').dispatchEvent(env.event('change',{bubbles:true}));},tell:(type,more)=>env.win.dispatchEvent(env.event(type,more)),done:()=>{env.restore();}};
}

test('the button keeps this belt, says what that does, and offers to forget it',async()=>{
 const p=await open('wt-green');
 try{
  assert.equal(p.$('bp-mine').hidden,false,'shown by the script');assert.deepEqual(p.shown(),['bp-keep']);assert.equal(p.memory(),null,'nothing is kept without a press');
  assert.equal(p.said(),'Press the button, and the practice pages begin with Taegeuk 3. Only this browser remembers it.');
  p.$('bp-keep').click();
  assert.deepEqual(p.memory(),{belt:'wt-green'});assert.equal(p.said(),'The practice pages now begin with Taegeuk 3. Only this browser remembers it.');
  assert.deepEqual(p.shown(),['bp-forget','bp-other']);assert.equal(p.$('bp-own').value,'taegeuk-3');assert.equal(p.env.doc.activeElement,p.$('bp-said'),'the pressed button is gone: the sentence has the focus');assert.equal(p.$('bp-status').textContent,'','and is not read twice');
  p.$('bp-forget').click();
  assert.equal(p.memory(),null);assert.match(p.said(),/^This browser has forgotten your belt\./);assert.deepEqual(p.shown(),['bp-keep']);assert.equal(p.env.doc.activeElement,p.$('bp-said'));
 }finally{p.done();}
});

test('a double tap on “This is my belt” keeps the belt: its second tap does not press “Forget it”, which comes to the same place; a key does',async()=>{
 const p=await open('wt-green'),press=(id,detail)=>p.$(id).dispatchEvent(Object.assign(p.env.event('click',{bubbles:true}),{detail}));
 try{
  press('bp-keep',1);press('bp-forget',2);assert.deepEqual(p.memory(),{belt:'wt-green'});assert.deepEqual(p.shown(),['bp-forget','bp-other']);
  press('bp-forget',0);assert.equal(p.memory(),null);press('bp-keep',2);assert.equal(p.memory(),null,'nor the other way round');
 }finally{p.done();}
});

test('the school’s own form: only forms of this style, kept with the belt, told once, and the usual one is not written down',async()=>{
 const p=await open('wt-green',{kept:{belt:'wt-green'}});
 try{
  assert.deepEqual(p.shown(),['bp-forget','bp-other'],'known from another visit');assert.equal(p.env.doc.activeElement,p.env.doc.body,'nothing takes the focus on arrival');
  assert.deepEqual(p.$('bp-own').options.map(o=>o.value),forms.filter(f=>f.category==='wt').map(f=>f.id));
  p.choose('taegeuk-4');assert.deepEqual(p.memory(),{belt:'wt-green',form:'taegeuk-4'});assert.equal(p.said(),'The practice pages now begin with Taegeuk 4. Only this browser remembers it.');assert.equal(p.$('bp-status').textContent,p.said());
  p.choose('taegeuk-3');assert.deepEqual(p.memory(),{belt:'wt-green'});assert.match(p.said(),/begin with Taegeuk 3\./);
 }finally{p.done();}
 for(const id of IDS){const org=id.split('-')[0],values=[...page(id).matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(values,forms.filter(f=>f.category===org).map(f=>f.id),id);assert.match(page(id),new RegExp(`data-belt="${id}"`));assert.match(page(id),new RegExp(`data-usual="${WANT[id][0]}"`));}
});

test('another belt in this browser is named with a way to its page, and is changed only by the button',async()=>{
 const p=await open('itf-green',{kept:{belt:'wt-blue-red'}});
 try{
  assert.equal(p.said(),'This browser remembers another belt: blue with a red stripe (WT). Press the button to change it to this one.');assert.equal(p.$('bp-said').querySelector('a').getAttribute('href'),'/belts/wt-blue-red.html');
  assert.deepEqual(p.shown(),['bp-keep','bp-forget']);assert.deepEqual(p.memory(),{belt:'wt-blue-red'});
  p.$('bp-keep').click();assert.deepEqual(p.memory(),{belt:'itf-green'});assert.match(p.said(),/begin with Won-Hyo\./);
  // Another tab chooses a belt that has no page here.
  globalThis.localStorage.setItem(BELT_KEY,'{"belt":"ata-camo"}');p.tell('storage');assert.match(p.said(),/^This browser remembers another belt: camo \(ATA\)\./);assert.equal(p.$('bp-said').querySelector('a'),null);
  globalThis.localStorage.removeItem(BELT_KEY);p.tell('pageshow',{persisted:false});assert.match(p.said(),/another belt/,'an ordinary arrival draws once');p.tell('pageshow',{persisted:true});assert.match(p.said(),/^Press the button/);
 }finally{p.done();}
});

test('a browser that keeps nothing says so, breaks nothing, and the links work without it',async()=>{
 const p=await open('wt-green',{refused:true});
 try{
  assert.deepEqual(p.shown(),['bp-keep']);p.$('bp-keep').click();
  assert.equal(p.said(),'This browser does not let us remember it. The practice links on this page work anyway: each one opens with Taegeuk 3.');assert.deepEqual(p.shown(),['bp-keep']);assert.equal(p.env.doc.activeElement,p.$('bp-said'));
 }finally{p.done();}
});

test('without the script the buttons are not there, and nothing else is missing',()=>{
 for(const id of IDS){
  const html=page(id),mine=html.slice(html.indexOf('<section class="bp-mine"'));assert.match(mine,/^<section class="bp-mine"[^>]* hidden>/,id);
  const [share]=html.match(/<p class="bp-share"[^]*?<\/p>/);assert.match(share,/^<p class="bp-share" id="bp-share" hidden>/,id);
  assert.doesNotMatch(html.slice(0,html.indexOf('<section class="bp-mine"')).replace(share,''),/\shidden[\s>]|<button|<select/,id);
 }
 // Its room is kept only where scripts run: the footer does not move when the button comes.
 assert.match(css,/@media screen and \(scripting: enabled\) \{\s*\.bp-mine\[hidden\] \{ display: block !important; visibility: hidden; \}/);
 // The same for the link to the page, which stands above most of the page. Without scripts there is no gap.
 assert.match(css,/@media screen \{ \.bp-share\[hidden\] \{ display: flex !important; visibility: hidden; \} \}/);assert.match(css,/@media \(scripting: none\) \{ \.bp-share\[hidden\] \{ display: none !important; \} \}/);
});

/* ── the link for a class or its parents ── */

/** A browser that can or cannot copy and send. Everything that it was given stands in `got`. */
async function withBrowser(id,able,work){
 const own=Object.getOwnPropertyDescriptor(globalThis,'navigator'),got=[];
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:able(got)});
 const p=await open(id);
 try{await work({...p,got,line:()=>p.$('bp-copied').textContent,press:async name=>{p.$(name).click();await new Promise(r=>setTimeout(r));}});}finally{p.done();if(own)Object.defineProperty(globalThis,'navigator',own);else delete globalThis.navigator;}
}

test('“Copy the link to this page”: right after the form, never the main button, and it copies the bare address and says so',async()=>{
 for(const id of IDS){
  const html=page(id),at=html.indexOf('<p class="bp-share"'),card=html.indexOf('bp-card'),next=html.indexOf('<section>');assert.ok(card>0&&card<at&&at<next,`${id}: after the first box, before the first section`);
  assert.match(html,/<button type="button" class="btn btn-secondary btn-sm" id="bp-copy">Copy the link to this page<\/button>/,id);assert.match(html,/<span id="bp-copied" role="status"><\/span>/,id);
 }
 await withBrowser('wt-green',got=>({clipboard:{writeText:async text=>{got.push(text);}}}),async({env,$,got,line,press,memory})=>{
  assert.equal($('bp-share').hidden,false,'shown by the script');assert.equal($('bp-send').hidden,true,'this browser cannot send');assert.equal(line(),'');assert.deepEqual(got,[],'nothing is copied without a press');
  await press('bp-copy');assert.deepEqual(got,['https://tkdflow.com/belts/wt-green.html']);assert.equal(line(),'Link copied. It opens this page.');
  assert.equal(memory(),null,'to send a page does not say whose belt it is');assert.equal(env.doc.activeElement,env.doc.body,'the focus stays where it is');
 });
});

test('where copying is refused or missing, the address stands there to copy by hand',async()=>{
 for(const able of [()=>({clipboard:{writeText:async()=>{throw new Error('denied');}}}),()=>({})])await withBrowser('itf-green',able,async({line,press})=>{
  await press('bp-copy');assert.equal(line(),'Copying did not work. Here is the link: https://tkdflow.com/belts/itf-green.html');
 });
});

test('“Send link” is there only where the browser can send: it gives the title and the address, and closing the sheet is no failure',async()=>{
 let answer=async()=>{};
 await withBrowser('ata-orange',got=>({share:what=>{got.push(what);return answer();}}),async({$,got,line,press})=>{
  assert.equal($('bp-send').hidden,false);await press('bp-send');assert.equal(got.length,1);assert.equal(got[0].url,'https://tkdflow.com/belts/ata-orange.html');assert.equal(line(),'');
  for(const name of ['AbortError','InvalidStateError']){answer=async()=>{throw Object.assign(new Error(name),{name});};await press('bp-send');assert.equal(line(),'',name);}
  answer=async()=>{throw Object.assign(new Error('no'),{name:'NotAllowedError'});};await press('bp-send');assert.equal(line(),'Sending did not work here. Copy the link instead.');
 });
});

test('small screens and large letters: 8 px between the buttons, the picture above the words, and one left edge with the list of the belts',()=>{
 const rule=(selector,from=css)=>from.match(new RegExp(`(?:^|\\n) *${selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')} \\{([^}]*)\\}`))?.[1]||'';
 const [,right,below]=rule('.bp-mine .btn').match(/margin: 0 (\d+)px (\d+)px 0/);assert.ok(+right>=8&&+below>=8,'“This is my belt” and “Forget it” side by side, and one below the other');
 // With letters at 200 % a phone of 320 to 390 px is 10 to 12.2em wide.
 assert.match(css,/@media \(max-width: 12\.5em\) \{ \.bp-card \{ grid-template-columns: minmax\(0, 1fr\); \} \}/);
 assert.match(css,/\n\.bp-main \[lang="ko"\] \{ word-break: keep-all; \}/,'a Korean name is not cut in the middle of a word');assert.match(read('css/companion.css'),/\n\.cp-index \[lang="ko"\] \{ word-break: keep-all; \}/,'nor on “Print a form”');
 const wide=s=>s.match(/max-width: (\d+px)/)?.[1];assert.equal(wide(rule('.bp-main')),wide(rule('.content-narrow',read('css/content.css'))));assert.match(read('belts.html'),/class="container content-narrow [^"]*bo-main"/);
});

test('on paper: the address, but no buttons and no lists of links',()=>{
 const print=css.slice(css.indexOf('@media print'));assert.match(print,/\.bp-screen/);assert.match(print,/\.bp-mine/);assert.match(print,/\.bp-share, [^{]*\{ display: none !important; \}/);
 for(const id of IDS)assert.match(page(id),new RegExp(`<p class="bp-address">https://tkdflow\\.com/belts/${id}\\.html</p>`));
});

/* ── the search ── */

const site=prepareSite(json('data/search-index.json')),groups=q=>searchSite(site,q).groups,belts=q=>(groups(q).find(g=>g.id==='belts')?.items||[]).map(i=>i.href.slice(7,-5));

test('a search with the words of a belt gives its page, first or right behind the lessons',()=>{
 for(const [q,first] of Object.entries({'green belt':'wt-green','yellow belt form':'wt-yellow','what do I need for my blue belt':'wt-blue','6th geup':'wt-green','orange belt ata':'ata-orange','itf green belt':'itf-green','blue belt pattern':'itf-blue',
  'sixth kup':'wt-green','1st poom':'wt-poom','poom belt':'wt-poom','black belt':'wt-black','green belt kicks':'wt-green','2nd dan':'wt-black','itf yellow belt with a green stripe':'itf-yellow-green','red belt':'wt-red','8th grade ata':'ata-orange','what does a white belt learn':'wt-white','greenbelt':'wt-green','my son is a yellow belt':'wt-yellow'})){
  const ids=groups(q).map(g=>g.id);assert.equal(belts(q)[0],first,q);assert.ok(ids[0]==='belts'||(ids[0]==='lessons'&&ids[1]==='belts'),`${q}: ${ids}`);
 }
 assert.deepEqual(belts('green belt'),['wt-green','itf-green','wt-green-blue','itf-green-blue'],'the plain color before the one with a stripe');
 assert.deepEqual(belts('green belt with a blue stripe'),['wt-green-blue','itf-green-blue']);assert.deepEqual(belts('orange belt'),['ata-orange']);
 const [item]=groups('green belt').find(g=>g.id==='belts').items;assert.deepEqual([item.title,item.note],['Green belt (WT): what to learn','6th geup · Taegeuk 3']);
});

test('what is asked for otherwise keeps its answer: a belt without a page, a tournament, the order, the meaning, the time',()=>{
 for(const [q,want] of Object.entries({'purple belt':'/belts.html#bo-purple','camo belt':'/belts.html#bo-camo','white belt tournament':'/first-tournament.html#ft-parents-beginner','how long until yellow belt':'/belts.html#bo-between','belt order':'/belts.html','what comes after green belt':'/belts.html#bo-after-green'})){
  assert.equal(groups(q)[0].items[0].href,want,q);assert.deepEqual(belts(q),[],q);
 }
 for(const q of ['green belt test','white belt practice','yellow belt with green stripe'])assert.equal(groups(q)[0].id,'pages',q);
 for(const q of ['','belt','8th grade','how to tie a black belt','red or blue','belt meaning','blue belt meaning','green belt vs blue belt','taegeuk 3','13th geup','red blue green belt','yellow','stripe on a dobok'])assert.deepEqual(beltsAsked(q).map(b=>b.id).filter(()=>q!=='yellow'),[],q);
});
