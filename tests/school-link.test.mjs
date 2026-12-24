/* A school's list of forms as a link: how it is written and read, what a hostile or damaged link can do, and the page that shows
   one (the REAL js/pages/school-planner.js on the REAL school-forms.html markup in the test DOM). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LESSON_CODES,MAX_LINK,listHash,listLink,readListHash} from '../js/lib/school-link.js';
import {LIMITS,STORAGE_KEY,validateLevels} from '../js/lib/school-planner.js';
import {FORM_IDS} from '../js/lib/learning-model.js';
import {qrCode} from '../js/lib/qr.js';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ORIGIN='https://tkdflow.com';
/** A list from [name, form, form…]; a known lesson id is a lesson, everything else a name. */
const make=(...levels)=>{const r=validateLevels(levels.map(([label,...forms])=>({label,forms:forms.map(f=>FORM_IDS.includes(f)?{lesson:f}:{name:f})})));assert.equal(r.error,undefined);return r.list;};
const plain=list=>list.levels.map(l=>[l.label,...l.forms.map(f=>f.lesson||f.name)]);
/** A link with bytes of our choice and a correct check: what somebody who has read the code can write. */
const crc=bytes=>{let c=0xffff;for(const b of bytes){c^=b<<8;for(let i=0;i<8;i++)c=(c&0x8000?(c<<1)^0x1021:c<<1)&0xffff;}return c.toString(16).padStart(4,'0');};
const forge=(bytes,version=1)=>`#list=${version}.${Buffer.from(bytes).toString('base64url')}.${crc(bytes)}`;
const name=text=>{const b=Buffer.from(text);return [b.length,...b];};
const SCHOOL=make(['White belt','taegeuk-1','Basic form 1'],['Yellow belt','taegeuk-2'],['Orange belt','taegeuk-3'],['Blue belt · 파란띠','taegeuk-5','taegeuk-6'],['Little Dragons']);

/* ---------- writing and reading ---------- */

test('many lists come back as they were: Korean, emoji, right-to-left names, all lessons, one level and thirty',()=>{
 const lists=[SCHOOL,make(['흰띠','태극 1장'],['노란띠','taegeuk-2']),make(['حزام أصفر','نموذج ١'],['חגורה צהובה']),make(['👨‍👩‍👧‍👦 Family 🥋','chon-ji']),
  make(['é ß ø Ł 帯','x']),make(['"quotes" <b>&amp;</b> \\ % # ?','a.b/c']),make(['A']),make(...Array.from({length:LIMITS.levels},(_,i)=>[`L${i}`,FORM_IDS[i%23]])),
  make(['All',...FORM_IDS.slice(0,12)],['More',...FORM_IDS.slice(12)]),make(['😀'.repeat(60),'한'.repeat(60)])];
 for(const list of lists){
  const hash=listHash(list);assert.match(hash,/^#list=1\.[\w-]+\.[0-9a-f]{4}$/,'only signs that need no escaping, and a letter or digit at the end');
  const back=readListHash(hash);assert.deepEqual(plain(back.list),plain(list));
  assert.ok(back.list.levels.every((l,i)=>l.id!==list.levels[i].id),'new local ids');
 }
 let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)%2147483648)%n,signs=[...'abc XYZ 09-띠품é😀ح'];
 for(let i=0;i<200;i++){
  const word=()=>`w${Array.from({length:rnd(20)},()=>signs[rnd(signs.length)]).join('')}`;
  const list=make(...Array.from({length:1+rnd(12)},()=>[word(),...Array.from({length:rnd(5)},()=>rnd(2)?FORM_IDS[rnd(23)]:word())]));
  assert.deepEqual(plain(readListHash(listHash(list)).list),plain(list));
 }
});

test('links that were sent stay readable: version 1 is fixed to the letter, and so is the number of every lesson',()=>{
 // Never change this line: people have such links in their messages.
 assert.equal(listHash(make(['White belt','taegeuk-1','Basic 1'],['띠'])),'#list=1.AgpXaGl0ZSBiZWx0AgEAB0Jhc2ljIDED652gAA.6329');
 assert.deepEqual(LESSON_CODES.slice(0,23),['taegeuk-1','taegeuk-2','taegeuk-3','taegeuk-4','taegeuk-5','taegeuk-6','taegeuk-7','taegeuk-8','koryo','keumgang','taebaek','pyongwon','sipjin','jitae','chon-ji','dan-gun','do-san','won-hyo','yul-gok','joong-gun','songahm-1','songahm-2','songahm-3']);
 assert.deepEqual([...LESSON_CODES].sort(),[...FORM_IDS].sort(),'a new lesson needs a number: add it at the END of LESSON_CODES');
});

test('a later version and a lesson that came later say so; anything that is no list link is left alone',()=>{
 for(const hash of ['#list=2.AAAA.0000','#list=17.some~other|layout','#list=2.'])assert.deepEqual(readListHash(hash),{problem:'newer'},hash);
 assert.deepEqual(readListHash(forge([1,...name('A'),1,LESSON_CODES.length+1])),{problem:'newer'});
 for(const hash of ['','#','#main','#sp-tools-title','#lists=1.A.0000',null,undefined])assert.equal(readListHash(hash),null);
});

test('a damaged link is noticed: cut anywhere, any one sign changed, small letters',()=>{
 const hash=listHash(SCHOOL);
 for(let n='#list='.length;n<hash.length;n++)assert.deepEqual(readListHash(hash.slice(0,n)),{problem:'broken'},`cut to ${n}`);
 for(let i='#list=1.'.length;i<hash.length;i++)if(hash[i]!=='.')assert.deepEqual(readListHash(hash.slice(0,i)+(hash[i]==='7'?'3':'7')+hash.slice(i+1)),{problem:'broken'},`changed at ${i}`);
 assert.deepEqual(readListHash('#list=1.'+hash.slice(8).toLowerCase()),{problem:'broken'},'written in small letters by an app');
});

test('what mail programs and sentences add to a link does no harm',()=>{
 const hash=listHash(SCHOOL),same=text=>assert.deepEqual(plain(readListHash(text).list),plain(SCHOOL),text);
 for(const end of ['.',',',')',').','%20','_','*','"','>','…'])same(hash+end);
 same(hash.slice(0,40)+'%0D%0A'+hash.slice(40));same(hash.slice(0,40)+' '+hash.slice(40));
});

test('hostile links: only known lessons, limits as in the import, no control or direction signs, names cut, nothing thrown',()=>{
 const broken=(bytes,why)=>assert.deepEqual(readListHash(forge(bytes)),{problem:'broken'},why);
 broken([],'nothing');broken([0],'no levels');broken([31,...Array(31).fill([...name('A'),0]).flat()],'31 levels');
 broken([1,...name('A'),13,...Array(13).fill(1)],'13 forms');broken([1,0,0],'a level without a name');broken([1,...name('A'),1,0,0],'a form without a name');
 broken([1,...name('\u202e\u0007'),0],'a name of nothing but hidden signs');
 for(const empty of ['\u200b\u200b\u200b','\u3164\u2800','\u2060\ufeff\u00ad\u115f\u1160\uffa0 \u200d\ufe0f']){broken([1,...name(empty),0],'a level name that shows nothing');broken([1,...name('A'),1,0,...name(empty)],'a form name that shows nothing');}broken([1,2,0xc3,0x28,0],'not UTF-8');broken([1,...name('A'),0,9],'something after the end');
 broken([1,200,65],'a name longer than the link');
 assert.deepEqual(readListHash('#list=1.'+'A'.repeat(1e6)+'.0000'),{problem:'broken'},'a million signs');
 assert.deepEqual(plain(readListHash(forge([1,...name('Yellow\u202e\u2066\u0000\n belt'),1,0,...name('x'.repeat(200))])).list),[['Yellow belt','x'.repeat(LIMITS.name)]]);
 for(const text of ['#list=__proto__','#list=1.%E0%A4%A.0000','#list=1.<script>.0000','#list=','#list=-1.A.0000','#list=1e9.A.0000'])assert.equal(readListHash(text).problem,'broken',text);
 let seed=3;for(let i=0;i<3000;i++){const bytes=Array.from({length:i%60},()=>(seed=(seed*1103515245+12345)%2147483648)%256);const r=readListHash(forge(bytes));if(r.list)for(const l of r.list.levels){assert.ok([...l.label].length<=60&&l.label);assert.ok(l.forms.every(f=>f.kind==='lesson'?FORM_IDS.includes(f.lesson):f.name));}}
});

test('a link leaves room for a few words in a message of 2,000 characters',()=>{
 assert.ok(MAX_LINK<2000);
 const link=listLink(SCHOOL,ORIGIN).link;assert.ok(link.startsWith('https://tkdflow.com/school-forms.html#list=1.')&&link.length<250,`${link.length}`);
 const wide=n=>make(...Array.from({length:n},(_,i)=>[`${i} ${'n'.repeat(55)}`]));let n=1;while(listLink(wide(n+1),ORIGIN).link)n++;
 assert.ok(listLink(wide(n),ORIGIN).link.length<=MAX_LINK);assert.deepEqual(listLink(wide(n+1),ORIGIN),{tooLong:true});assert.ok(n>=20&&n<30);
});

/* ---------- the page ---------- */

const html=read('school-forms.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),formsJson=read('data/forms.json');
const saved=(...levels)=>JSON.stringify({version:1,rev:1,levels:levels.map(([label,...forms],i)=>({id:`l${i}`,label,forms:forms.map((f,j)=>({id:`l${i}f${j}`,...(FORM_IDS.includes(f)?{lesson:f}:{name:f})}))}))});
let run=0;
async function page({hash='',stored=null,refused=false,share,clipboard={writeText:async()=>{}}}={}){
 const env=installDom({url:`${ORIGIN}/school-forms.html${hash}`,fetch:async()=>({ok:true,status:200,headers:{get:()=>null},text:async()=>formsJson})});
 const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard,...(share?{share}:{})}});
 const writes=[],store=globalThis.localStorage,set=store.setItem;store.setItem=(k,v)=>{writes.push(k);set(k,v);};if(stored)set(STORAGE_KEY,stored);
 const refuse={on:refused};store.setItem=(k,v)=>{if(refuse.on)throw new DOMException('full','QuotaExceededError');writes.push(k);set(k,v);};
 env.win.scrollTo=()=>{};env.win.print=()=>{};env.doc.title='My school’s forms — TKDflow';
 parseInto(env.doc,env.doc.body,mainHtml);
 await import(`../js/pages/school-planner.js?link=${++run}`);await settle(4);
 const $=id=>env.doc.getElementById(id),shown=id=>{for(let x=$(id);x&&x!==env.doc.body;x=x.parentNode)if(x.hidden)return false;return true;};
 return {...env,$,shown,writes,refuse,seen:()=>env.doc.scrolls.at(-1)?.element.id,text:id=>$(id).textContent,view:()=>['sp-app','sp-got','sp-broken'].filter(shown).join(),
  go:h=>{env.location.hash=h;env.win.dispatchEvent(env.event('popstate'));env.win.dispatchEvent(env.event('hashchange'));},
  raw:()=>store.getItem(STORAGE_KEY),mine:()=>JSON.parse(store.getItem(STORAGE_KEY)).levels.map(l=>l.label),
  done(){env.restore();Object.defineProperty(globalThis,'navigator',nav);}};
}

test('page: a link shows the list to read, says whose words they are, and leaves the visitor’s own list alone',async()=>{
 const own=saved(['Mine','koryo']),p=await page({hash:listHash(SCHOOL),stored:own});
 try{
  assert.equal(p.view(),'sp-got');assert.equal(p.text('sp-head'),'A list of forms for you');assert.match(p.text('sp-head-text'),/^Someone sent you this list as a link\. The names in it are the sender’s own words: TKDflow did not write or check them\./);
  const said=p.text('sp-got'),at=words=>said.indexOf(words);
  assert.ok(at('If you don’t know who sent you this link, close the page.')>at('White belt')&&at('White belt')>0,'the list comes first: a parent took the warning above it for the page itself');
  assert.match(said,/The names in this list are the sender’s own words: TKDflow did not write or check them\./,'on paper, where the head of the page is missing');
  assert.equal(p.doc.title,'A list of forms sent to you — TKDflow','no title made from the list');
  const levels=p.$('sp-got-levels').children;
  assert.deepEqual(levels.map(l=>l.querySelector('h3').textContent),SCHOOL.levels.map(l=>l.label));
  assert.deepEqual(levels[3].querySelectorAll('a').map(a=>a.getAttribute('href')),['/taegeuk-5.html','/companions/taegeuk-5.html','/taegeuk-6.html','/companions/taegeuk-6.html']);
  const free=levels[0].querySelectorAll('li')[1];assert.equal(free.querySelector('a'),null,'the sender’s own form name is no link');assert.match(free.textContent,/^Basic form 1The sender’s words/);
  assert.equal(p.$('sp-got').querySelectorAll('input,select,form').length,0,'nothing to edit');
  assert.ok(levels.every(l=>!l.querySelector('details').open));p.$('sp-got-all').click();assert.ok(levels.every(l=>l.querySelector('details').open));assert.equal(p.text('sp-got-all'),'Close all levels');
  p.$('sp-got-all').click();p.win.dispatchEvent(p.event('beforeprint'));assert.ok(levels.every(l=>l.querySelector('details').open),'all levels are on paper');
  p.win.dispatchEvent(p.event('afterprint'));assert.ok(levels.every(l=>!l.querySelector('details').open));
  assert.equal(p.raw(),own);assert.deepEqual(p.writes,[],'opening writes nothing');
 }finally{p.done();}
});

test('page: hostile names stay plain text and make no links',async()=>{
 const p=await page({hash:listHash(make(['<img src=x onerror=alert(1)>','https://example.com','<a href="javascript:1">x</a>','koryo']))});
 try{
  assert.equal(p.$('sp-got-levels').querySelector('img'),null);assert.equal(p.$('sp-got-levels').querySelector('h3').textContent,'<img src=x onerror=alert(1)>');
  assert.deepEqual(p.$('sp-got-levels').querySelectorAll('a').map(a=>a.getAttribute('href')),['/koryo.html','/companions/koryo.html']);
  assert.match(html,/<meta name="format-detection" content="telephone=no">/,'an iPhone makes no telephone link of a name either');
  assert.match(read('css/planner.css'),/\.sp-got-levels summary, \.sp-got-forms > li \{ contain: paint; \}/,'marks piled on a letter end at the edge of their row');
 }finally{p.done();}
});

test('page: “Keep this list” asks before it replaces an own list; Cancel keeps it; an empty browser is not asked',async()=>{
 const own=saved(['Mine','koryo']),p=await page({hash:listHash(SCHOOL),stored:own});
 try{
  p.$('sp-keep').click();assert.equal(p.shown('sp-keep-confirm'),true);assert.match(p.text('sp-keep-text'),/^Replace your list \(1 level, 1 form\) with the list in this link \(5 levels, 6 forms\)\? This can’t be undone\./);
  assert.ok(p.doc.activeElement===p.$('sp-keep-text'));assert.equal(p.raw(),own);
  p.$('sp-keep-no').click();assert.equal(p.shown('sp-keep-confirm'),false);assert.equal(p.raw(),own);assert.ok(p.doc.activeElement===p.$('sp-keep'));
  p.$('sp-keep').click();p.$('sp-keep-yes').click();
  assert.deepEqual(p.mine(),SCHOOL.levels.map(l=>l.label));assert.equal(p.view(),'sp-app');assert.equal(p.location.hash,'');assert.equal(p.text('sp-head'),'My school’s forms');
  assert.equal(p.text('sp-status'),'This is your list now: 5 levels, 6 forms.');
  p.go(listHash(SCHOOL));const before=p.raw();p.$('sp-keep').click();assert.equal(p.text('sp-status'),'You already have this list in your browser.');assert.equal(p.raw(),before);
 }finally{p.done();}
 const q=await page({hash:listHash(SCHOOL)});
 try{assert.equal(q.text('sp-got-own'),'Make my own list');q.$('sp-keep').click();assert.equal(q.view(),'sp-app');assert.equal(q.mine().length,5);}finally{q.done();}
});

test('page: another tab’s save while “Replace my list” is asked is not overwritten without a choice',async()=>{
 const p=await page({hash:listHash(SCHOOL),stored:saved(['Mine'])});
 try{
  p.$('sp-keep').click();
  const other=JSON.stringify({...JSON.parse(saved(['Mine'],['New'])),rev:2});globalThis.localStorage.setItem(STORAGE_KEY,other);p.win.dispatchEvent(p.event('storage',{key:STORAGE_KEY,newValue:other}));
  p.$('sp-keep-yes').click();
  assert.equal(p.raw(),other);assert.equal(p.view(),'sp-app');assert.equal(p.shown('sp-conflict'),true);assert.match(p.text('sp-status'),/Not saved yet: choose which version to keep above/);
 }finally{p.done();}
});

test('page: after “Keep this list” the page moves to what must be read: the choice, the notice that it is not saved, or the line that says it is kept',async()=>{
 const p=await page({hash:listHash(SCHOOL)});
 try{
  p.$('sp-keep').click();assert.equal(p.seen(),'sp-status');assert.ok(p.doc.activeElement===p.$('sp-list-title'));
  p.go(listHash(SCHOOL));p.doc.scrolls.length=0;p.$('sp-keep').click();assert.equal(p.text('sp-status'),'You already have this list in your browser.');assert.equal(p.seen(),'sp-status','kept before');
 }finally{p.done();}
 const q=await page({hash:listHash(SCHOOL),refused:true});
 try{
  q.$('sp-keep').click();assert.equal(q.seen(),'sp-storage');assert.ok(q.doc.activeElement===q.$('sp-storage'));assert.match(q.text('sp-storage'),/couldn’t be saved/);assert.equal(q.raw(),null);
  q.go(listHash(SCHOOL));q.$('sp-keep').click();assert.doesNotMatch(q.text('sp-status'),/already have/,'it is on the page, but not in the browser');assert.equal(q.seen(),'sp-storage');assert.equal(q.raw(),null);
  q.refuse.on=false;q.go(listHash(SCHOOL));q.$('sp-keep').click();assert.equal(q.mine().length,5,'pressing again tries again');assert.equal(q.seen(),'sp-status');
 }finally{q.done();}
 const r=await page({hash:listHash(SCHOOL),stored:saved(['Mine'])});
 try{
  r.$('sp-keep').click();globalThis.localStorage.setItem(STORAGE_KEY,JSON.stringify({...JSON.parse(saved(['Other tab'])),rev:2}));r.$('sp-keep-yes').click();
  assert.equal(r.seen(),'sp-conflict');assert.ok(r.doc.activeElement===r.$('sp-conflict-text'));assert.deepEqual(r.mine(),['Other tab']);
 }finally{r.done();}
});

test('page: a saved list that cannot be read is not replaced without a question',async()=>{
 const p=await page({hash:listHash(SCHOOL),stored:'{damaged'});
 try{
  p.$('sp-keep').click();assert.equal(p.view(),'sp-got');assert.equal(p.shown('sp-keep-confirm'),true);assert.match(p.text('sp-keep-text'),/couldn’t be read\. Replace it/);assert.equal(p.raw(),'{damaged');
  p.$('sp-keep-yes').click();assert.deepEqual(p.mine(),SCHOOL.levels.map(l=>l.label));
 }finally{p.done();}
});

test('page: a new address in an open page, Back and Forward, and the skip link',async()=>{
 const own=saved(['Mine','koryo']),p=await page({stored:own}),second=make(['Other school','chon-ji']);
 try{
  assert.equal(p.view(),'sp-app');p.go(listHash(SCHOOL));assert.equal(p.view(),'sp-got');assert.ok(p.doc.activeElement===p.$('sp-head'),'a screen reader hears the new heading');
  p.go(listHash(second));assert.equal(p.$('sp-got-levels').children.length,1);assert.equal(p.$('sp-got-levels').querySelector('h3').textContent,'Other school');assert.equal(p.$('sp-got-levels').querySelector('details').open,true,'a short list is open');
  p.$('sp-keep').click();assert.equal(p.shown('sp-keep-confirm'),true);
  p.go(listHash(SCHOOL));assert.equal(p.$('sp-got-levels').children.length,5,'Back');assert.equal(p.shown('sp-keep-confirm'),false,'the question was about the other list');
  p.go('#main');assert.equal(p.view(),'sp-got','the skip link does not close the list');assert.equal(p.location.hash,listHash(SCHOOL),'and a reload still finds it');
  p.go('');assert.equal(p.view(),'sp-app');assert.equal(p.text('sp-head'),'My school’s forms');assert.equal(p.doc.title,'My school’s forms — TKDflow');assert.equal(p.$('sp-levels').querySelector('h3').textContent,'Mine');
  p.go('#main');assert.equal(p.view(),'sp-app');assert.equal(p.location.hash,'#main');
  p.go('#list=1.AAAA.ffff');assert.equal(p.view(),'sp-broken');assert.match(p.text('sp-broken'),/^\s*The link is not complete, or something in it was changed/);assert.equal(p.$('sp-broken').querySelector('a').getAttribute('href'),'/school-forms.html');
  p.go('#list=9.x');assert.match(p.text('sp-broken'),/newer version of this page/);
  assert.equal(p.raw(),own);assert.deepEqual(p.writes,[]);
 }finally{p.done();}
});

test('page: “Share this list” gives a link and a code of the list as it is now, also after a change',async()=>{
 const copied=[],p=await page({clipboard:{writeText:async t=>{copied.push(t);}}});
 try{
  p.$('sp-share-open').click();assert.equal(p.shown('sp-share'),false);assert.equal(p.text('sp-share-none'),'Nothing to share yet: add a level first.');
  const add=label=>{p.$('sp-level-name').value=label;p.$('sp-add-level').dispatchEvent(p.event('submit',{bubbles:true}));};
  add('White');p.$('sp-share-open').click();
  assert.equal(p.doc.scrolls.length,0,'the panel is in view: nothing moves');p.$('sp-share-open').click();
  p.win.innerHeight=600;p.$('sp-share').rect={top:560,bottom:1100,left:0,right:300,width:300,height:540};p.$('sp-share-open').click();assert.equal(p.doc.scrolls.at(-1)?.element,p.$('sp-share-title'),'it opened below the edge of the screen');
  assert.equal(p.shown('sp-share'),true);assert.equal(p.$('sp-share-open').getAttribute('aria-expanded'),'true');assert.equal(p.text('sp-share-none'),'');assert.equal(p.$('sp-share-send').hidden,true,'no share sheet in this browser');
  assert.match(p.text('sp-share'),/Everyone who has the link can read the list/);
  const labels=()=>readListHash(new URL(p.$('sp-share-link').value).hash).list.levels.map(l=>l.label),view=()=>p.$('sp-code-picture').querySelector('svg').getAttribute('viewBox');
  assert.deepEqual(labels(),['White']);const size=qrCode(p.$('sp-share-link').value).length+8;assert.equal(view(),`0 0 ${size} ${size}`);
  p.$('sp-share-copy').click();await settle(2);assert.deepEqual(copied,[p.$('sp-share-link').value]);assert.equal(p.text('sp-share-status'),'Link copied.');
  add('Yellow');assert.deepEqual(labels(),['White','Yellow']);assert.equal(p.text('sp-share-status'),'','“copied” was about the list before');assert.equal(p.$('sp-share-see').getAttribute('href'),p.$('sp-share-link').value);
  assert.equal(p.$('sp-print-code').children.length,0,'on paper only if wanted');
  p.$('sp-share-print').checked=true;p.$('sp-share-print').dispatchEvent(p.event('change',{bubbles:true}));assert.ok(p.$('sp-print-code').querySelector('svg'));
  const drawn=()=>p.$('sp-print-code').querySelectorAll('path')[1].getAttribute('d'),before=drawn();
  p.$('sp-share-open').click();assert.equal(p.shown('sp-share'),false);assert.equal(drawn(),before,'the code that was asked for is still printed when the box is closed');
  add('Green');assert.notEqual(drawn(),before,'and it follows the list');
  p.$('sp-share-open').click();assert.equal(p.$('sp-share-print').checked,true);assert.deepEqual(labels(),['White','Yellow','Green']);assert.equal(drawn(),p.$('sp-code-picture').querySelectorAll('path')[1].getAttribute('d'));
  p.$('sp-share-print').checked=false;p.$('sp-share-print').dispatchEvent(p.event('change',{bubbles:true}));assert.equal(p.$('sp-print-code').children.length,0);
  p.$('sp-share-print').checked=true;p.$('sp-clear').click();p.$('sp-clear-yes').click();assert.equal(p.shown('sp-share'),false,'an empty list has no link');assert.equal(p.$('sp-print-code').children.length,0);
  assert.equal(p.$('sp-share-print').getAttribute('autocomplete'),'off','a page that is loaded again does not show an old tick without its code');
 }finally{p.done();}
});

test('page: “Link copied.” is not said about a link that is old by then',async()=>{
 let finish;const p=await page({stored:saved(['White']),clipboard:{writeText:()=>new Promise(r=>{finish=r;})}});
 try{
  p.$('sp-share-open').click();p.$('sp-share-copy').click();await settle(1);
  p.$('sp-level-name').value='Yellow';p.$('sp-add-level').dispatchEvent(p.event('submit',{bubbles:true}));finish();await settle(2);
  assert.equal(p.text('sp-share-status'),'');
  p.$('sp-share-copy').click();await settle(1);finish();await settle(2);assert.equal(p.text('sp-share-status'),'Link copied.');
 }finally{p.done();}
});

test('page: copying that fails selects the link; the share sheet gets the link, and closing it is no error',async()=>{
 const sent=[];let answer=async d=>{sent.push(d);};
 const p=await page({stored:saved(['White']),clipboard:null,share:d=>answer(d)});
 try{
  p.$('sp-share-open').click();p.$('sp-share-link').select=()=>{};p.$('sp-share-copy').click();await settle(2);
  assert.ok(p.doc.activeElement===p.$('sp-share-link'));assert.equal(p.text('sp-share-status'),'Copying did not work. The link is selected: copy it from there.');
  assert.equal(p.$('sp-share-send').hidden,false);p.$('sp-share-send').click();await settle(2);assert.equal(sent[0].url,p.$('sp-share-link').value);assert.equal(p.text('sp-share-status'),'');
  answer=async()=>{throw Object.assign(new Error('x'),{name:'AbortError'});};p.$('sp-share-send').click();await settle(2);assert.equal(p.text('sp-share-status'),'');
  answer=async()=>{throw Object.assign(new Error('x'),{name:'NotAllowedError'});};p.$('sp-share-send').click();await settle(2);assert.equal(p.text('sp-share-status'),'Sending did not work here. Copy the link instead.');
 }finally{p.done();}
});

test('page: a list too long for a code still has its link; one too long for a link says what to do',async()=>{
 const wide=n=>saved(...Array.from({length:n},(_,i)=>[`${i} ${'n'.repeat(55)}`]));
 const p=await page({stored:wide(12)});
 try{p.$('sp-share-open').click();assert.equal(p.shown('sp-share-link'),true);assert.equal(p.shown('sp-code'),false);assert.equal(p.shown('sp-share-print-row'),false);assert.match(p.text('sp-share-why'),/no QR code for this list.*The link works/);}finally{p.done();}
 const q=await page({stored:wide(30)});
 try{q.$('sp-share-open').click();assert.equal(q.shown('sp-share-link'),false);assert.equal(q.$('sp-share-link').value,'');assert.match(q.text('sp-share-why'),/too long for a link.*export the list and send the file/);assert.doesNotMatch(q.text('sp-share-why'),/\d|\bcut\b/,'no limit of an app that nobody has confirmed');}finally{q.done();}
});
