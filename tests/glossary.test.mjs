/* Taekwondo words explained: data true to the one source, a small word budget,
   example links that really lead to matching poses, a page generated from the
   data (no drift), and search on the real page. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {expected,renderGlossary} from '../scripts/build-glossary.mjs';
import {buildTechniqueIndex,renderMeaning} from '../scripts/build-technique-index.mjs';
import {selectView} from '../js/lib/technique-finder.js';
import {normalize} from '../js/lib/catalog.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=JSON.parse(read('data/glossary.json'));

test('entries use the source’s spellings and Hangul, with page references inside the PDF',()=>{
 // Hangul exactly as Kukkiwon, Taekwondo Technical Terminology (English edition, 2011) prints it.
 const HANGUL={gyeokpa:'격파','junbi-jase':'준비자세',seogi:'서기',makgi:'막기',jireugi:'지르기',chigi:'치기',chagi:'차기','ap-chagi':'앞차기','dollyeo-chagi':'돌려차기','yeop-chagi':'옆차기',
  'naeryeo-makgi':'내려막기','ollyeo-makgi':'올려막기','an-makgi':'안막기','bakkat-makgi':'바깥막기',sonnal:'손날','hecheo-santeul-makgi':'헤쳐 산틀막기',
  'jageun-doljjeogwi':'작은 돌쩌귀','keun-doljjeogwi':'큰 돌쩌귀','bojumeok-junbi':'보주먹준비','bawi-milgi':'바위밀기','tong-milgi':'통밀기','hwangso-makgi':'황소막기','santeul-makgi':'산틀막기','oesanteul-makgi':'외산틀막기','geumgang-makgi':'금강막기','geumgang-bakkat-makgi':'금강 바깥막기','geumgang-ap-jireugi':'금강 앞지르기','gawi-makgi':'가위막기','hecheo-makgi':'헤쳐막기','eotgeoreo-makgi':'엇걸어막기','geodeureo-makgi':'거들어막기','kkeureo-olligi':'끌어올리기','pyojeok-jireugi':'표적지르기','danggyeo-jireugi':'당겨지르기','jeocheo-jireugi':'젖혀지르기','chetdari-jireugi':'쳇다리지르기','jebipum-chigi':'제비품치기','meonge-chigi':'멍에치기','ageumson-ap-chigi':'아금손 앞치기','mureup-nulleo-kkeokgi':'무릎 눌러꺾기','ppaegi':'빼기','sonnaldeung':'손날등','pyeonsonkkeut':'편손끝'};
 assert.equal(new Set(data.terms.map(t=>t.id)).size,data.terms.length);
 for(const t of data.terms){
  assert.match(t.id,/^[a-z]+(?:-[a-z]+)*$/);
  assert.equal(t.hangul??null,HANGUL[t.id]??null,`${t.id}: Hangul only where the source gives it`);
  assert.ok(t.pages.length&&t.pages.every(p=>Number.isInteger(p)&&p>=1&&p<=data.source.pdfPages),t.id);
 }
 assert.deepEqual(data.terms.filter(t=>t.alias).map(t=>[t.id,t.alias.term,t.alias.hangul]),[['naeryeo-makgi','Arae-makgi','아래막기'],['ollyeo-makgi','Eolgul-makgi','얼굴막기'],['an-makgi','Momtong-makgi','몸통막기']],'the other names the source gives');
 assert.match(data.source.edition,/2011/);assert.doesNotMatch(JSON.stringify(data.source),/latest/i,'labelled by its vintage');
 assert.equal(new URL(data.source.url).hostname,'research.kukkiwon.or.kr');
});

test('every entry stays short: at most 35 words with its names, in sentences of at most 20',()=>{
 for(const t of data.terms){
  const words=s=>s.split(/\s+/).length,all=words([t.term,t.hangul,t.english,t.plain].filter(Boolean).join(' '));
  assert.ok(all<=35,`${t.id}: ${all} words`);
  for(const s of (t.plain||'').split(/(?:\.) /))assert.ok(words(s)<=20,`${t.id}: ${s}`);
 }
});

test('the technique names in the lessons that a student would not find elsewhere are explained, and the technique finder links to the entry',()=>{
 const groups=new Map(buildTechniqueIndex().groups.map(g=>[g.key,g])),finder=read('techniques.html');
 for(const key of ['small hinge','large hinge','grasp chamber','covered ready','rock pushing','tongmilgi','bull block','mountain block','diamond block','diamond middle block','diamond front punch','scissor block','opening block','cross low block',
  'assisted block','lifting block','target punch','pulling uppercut','double uppercut','fork punch','swallow strike','double side elbow','arc hand strike','knee break','wrist release','ridgehand guard','spearhand'])assert.ok(data.terms.some(t=>t.groups?.includes(key)),key);
 const sentence=s=>s[0].toUpperCase()+s.slice(1);
 for(const t of data.terms.filter(t=>t.groups)){
  for(const key of t.groups){
   assert.ok(groups.has(key),`${t.id}: “${key}” is a technique of the lessons`);
   const at=finder.indexOf(`<span class="tf-name">${sentence(key)}</span>`),part=finder.slice(at,finder.indexOf('</details>',at));
   assert.ok(at>0&&part.includes(`href="/glossary.html#${t.id}"`),`${key} links to ${t.id}`);
  }
  // The lessons' own name is shown where it is another one, and a search for it finds the entry.
  const own=t.hand?sentence(t.groups[0].split(' ')[0]):sentence(t.groups[0]);
  if(own.toLowerCase().replace(/ /g,'')!==t.english.toLowerCase().replace(/ /g,''))assert.equal(t.also,own,t.id);else assert.equal(t.also,undefined,t.id);
 }
 for(const t of data.terms.filter(t=>t.note)){assert.match(t.note.href,/^https:\/\//,t.id);assert.ok(read('glossary.html').includes(`<a href="${t.note.href}" rel="noopener">${t.note.label}</a>`),`${t.id}: the note names its source`);}
});

test('the line in the technique finder: a part of the hand goes with the technique, two techniques are a choice, and other styles are not told what Kukkiwon’s name means',()=>{
 const line=(key,...styles)=>renderMeaning({key,forms:styles.map(id=>({id}))},data.terms,id=>id).replace(/<[^>]+>/g,'').trim();
 assert.equal(line('ridgehand opening block','wt'),'What it means: Hecheo-makgi (Scattered block) with Sonnaldeung (Reverse knife hand)');
 assert.equal(line('knifehand cross low block','wt'),'What it means: Eotgeoreo-makgi (Cross block) with Sonnal (Knife hand)');
 assert.equal(line('mountain block','wt'),'What it means: Santeul-makgi (Mountain block) or Oesanteul-makgi (Single mountain block)');
 assert.equal(line('assisted block','wt','itf'),'Kukkiwon’s name: Geodeureo-makgi (Supporting block)');
 assert.equal(line('assisted block','ata'),'Kukkiwon’s name: Geodeureo-makgi (Supporting block)');
 assert.equal(line('spearhand','wt','itf'),'Kukkiwon’s word for the hand: Pyeonsonkkeut (Spear hand)','a part of the hand is not the name of the technique');
 assert.equal(line('low side block','wt'),'');
 // On the page: no group with a lesson of another style says what the name “means”.
 for(const group of read('techniques.html').split('<details class="tf-group"').slice(1))if(/<span>(?:ITF|ATA)<\/span>/.test(group))assert.doesNotMatch(group,/What it means/);
});

test('every example leads to real matching poses; terms without a supported example have none',async()=>{
 const index=buildTechniqueIndex(),model={forms:index.forms,groups:index.groups.map(g=>({key:g.key,forms:g.forms.map(f=>({id:f.id,rows:f.rows}))}))};
 for(const t of data.terms.filter(x=>x.example)){
  const u=new URL(t.example.href,'https://tkdflow.com');
  assert.ok(existsSync(new URL('..'+u.pathname,import.meta.url)),`${t.id}: ${u.pathname} exists`);
  if(u.pathname==='/techniques.html'){
   const q=u.searchParams.get('q'),view=selectView(model,{q,style:'',form:''}),words=q.split(/\s+/).map(normalize);
   assert.ok(view.poses>0,`${t.id}: "${q}" returns poses`);
   // Every pose the link shows really is one: its group or its own name contains the words.
   for(const g of view.groups)for(const f of g.forms)for(const r of f.rows)
    assert.ok(words.every(w=>normalize(`${g.key} ${r.name}`).includes(w)),`${t.id}: ${f.id} pose ${r.n} "${r.name}" matches "${q}"`);
  }else if(u.searchParams.has('pose')){
   const id=u.pathname.replace(/^\/|\.html$/g,''),n=u.searchParams.get('pose');
   const name=read(`companions/${id}.html`).match(new RegExp(`<li id="pose-${n}">[^]*?<span class="cp-name">([^<]+)`))?.[1];
   assert.ok(name,`${t.id}: ${id} has pose ${n}`);
   assert.ok(t.example.label.endsWith(`pose ${n}: ${name.trim()}`),`${t.id}: the label names the real pose (${name})`);
  }
 }
 assert.deepEqual(data.terms.filter(t=>!t.example).map(t=>t.id).sort(),['gyeokpa','gyeorugi','seogi'],'no examples where the lessons have none');
});

test('the page is generated from the data, complete without JavaScript',()=>{
 assert.equal(read('glossary.html'),expected(),'glossary.html is in sync (npm run sync)');
 const html=renderGlossary(data);
 // Search results and shared links show the description: it names no number of words, which would soon be wrong.
 assert.doesNotMatch(JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='glossary.html').description,/\d/);
 assert.match(html,/Also called: Arae-makgi <span lang="ko">아래막기<\/span>/);
 assert.match(read('css/glossary.css'),/\.gl-ko \{[^}]*word-break: keep-all;/,'a Korean word is not split at the end of a line');
 for(const t of data.terms){
  assert.match(html,new RegExp(`<article class="gl-entry" id="${t.id}"`));
  for(const p of t.pages)assert.ok(html.includes(`${data.source.url}#page=${p}`),`${t.id} p.${p}`);
 }
 assert.match(read('glossary.html'),/<form class="toolbar gl-search" id="gl-search" role="search" hidden>/,'search appears only with JavaScript');
});

test('page: search by Korean, romanized or English words, shared in the address',async()=>{
 const html=read('glossary.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 let run=0;
 async function page(search=''){
  const env=installDom({url:`https://tkdflow.com/glossary.html${search}`});parseInto(env.doc,env.doc.body,main);
  await import(`../js/pages/glossary.js?run=${++run}`);await settle(2);
  const $=id=>env.doc.getElementById(id),shown=()=>env.doc.querySelectorAll('.gl-entry').filter(e=>!e.hidden).map(e=>e.id);
  const type=v=>{$('gl-q').value=v;$('gl-q').dispatchEvent(env.event('input',{bubbles:true}));};
  return {...env,$,shown,type};
 }
 const p=await page();
 try{
  assert.equal(p.$('gl-search').hidden,false);assert.equal(p.$('gl-summary').textContent,`${data.terms.length} words.`);
  for(const q of ['앞차기','front kick','ap chagi','KICK FRONT'])
   {p.type(q);assert.deepEqual(p.shown(),['ap-chagi'],q);}
  p.type('kick');assert.deepEqual(p.shown(),['chagi','ap-chagi','dollyeo-chagi','yeop-chagi']);
  assert.equal(p.location.search,'?q=kick');assert.equal(p.$('gl-summary').textContent,`4 of ${data.terms.length} words match “kick”.`);
  for(const [q,id] of [['grasp chamber','jageun-doljjeogwi'],['Large hinge','keun-doljjeogwi'],['large hinge','keun-doljjeogwi'],['돌쩌귀 큰','keun-doljjeogwi'],['knee break','mureup-nulleo-kkeokgi']]){p.type(q);assert.deepEqual(p.shown(),[id],q);}
  // A name comes before an explanation, and an English word is matched from its start: “low” is not in “swallow”.
  for(const [q,...ids] of [['low block','naeryeo-makgi','hecheo-makgi','eotgeoreo-makgi'],['high block','ollyeo-makgi','geodeureo-makgi'],['outside block','bakkat-makgi'],['아래막기','naeryeo-makgi'],['eolgul makgi','ollyeo-makgi'],
   ['opening mountain block','hecheo-santeul-makgi'],['low','naeryeo-makgi','hecheo-makgi','eotgeoreo-makgi','pyeonsonkkeut'],['temples','geumgang-makgi']]){p.type(q);assert.deepEqual(p.shown(),ids,q);}
  p.type('knifehand block');assert.equal(p.shown()[0],'sonnal');
  // Written in one word or in two.
  for(const q of ['knife hand','knifehand']){p.type(q);assert.equal(p.shown()[0],'sonnal',q);}
  for(const q of ['ridge hand','ridgehand']){p.type(q);assert.ok(p.shown().includes('sonnaldeung'),q);}
  for(const q of ['spear hand','spearhand']){p.type(q);assert.deepEqual(p.shown(),['pyeonsonkkeut'],q);}
  p.type('upper cut');assert.deepEqual(p.shown(),['danggyeo-jireugi','jeocheo-jireugi']);
  p.type('dollyeochagi');assert.deepEqual(p.shown(),['dollyeo-chagi']);
  p.type('low  opening block');assert.deepEqual(p.shown(),['hecheo-makgi'],'a name of the lessons');
  p.type('zzzz');assert.equal(p.$('gl-empty').hidden,false);
  p.$('gl-clear').click();assert.equal(p.shown().length,data.terms.length);assert.equal(p.location.search,'');assert.equal(p.doc.activeElement,p.$('gl-q'));
 }finally{p.restore();}
 const MAKGI=['makgi','naeryeo-makgi','ollyeo-makgi','an-makgi','bakkat-makgi','hwangso-makgi','santeul-makgi','hecheo-santeul-makgi','oesanteul-makgi','geumgang-makgi','geumgang-bakkat-makgi','gawi-makgi','hecheo-makgi','eotgeoreo-makgi','geodeureo-makgi'];
 const q=await page('?q=%EB%A7%89%EA%B8%B0');   // 막기
 try{assert.deepEqual(q.shown(),MAKGI);assert.equal(q.$('gl-q').value,'막기');assert.equal(q.$('gl-summary').textContent,`${MAKGI.length} of ${data.terms.length} words match “막기”.`);}
 finally{q.restore();}
 // What the box holds by default follows the search: Safari resets the box to that when it shows the page again after Back.
 const b=await page('?q=kick');
 try{
  assert.equal(b.$('gl-q').defaultValue,'kick');b.type('front kick');assert.equal(b.$('gl-q').defaultValue,'front kick');
  b.history.replaceState(null,'','/glossary.html?q=stance');b.win.dispatchEvent(b.event('popstate',{}));assert.deepEqual([b.$('gl-q').value,b.$('gl-q').defaultValue],['stance','stance']);
  b.$('gl-clear').click();assert.deepEqual([b.$('gl-q').value,b.$('gl-q').defaultValue],['','']);
 }finally{b.restore();}
});

test('a page opened with a search does not draw the whole list first, and shows it if the script does not come',async()=>{
 const html=read('glossary.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),css=read('css/glossary.css'),early=read('js/search-early.js');
 const env=installDom({url:'https://tkdflow.com/glossary.html?q=kick'});
 try{
  new Function('document','location',early)(env.doc,env.location);parseInto(env.doc,env.doc.body,main);
  const root=env.doc.documentElement.classList;assert.equal(root.contains('searching'),true);
  await import('../js/pages/glossary.js?run=early');await settle(2);
  assert.equal(root.contains('searching'),false,'the list is seen once it holds only the words found');
 }finally{env.restore();}
 assert.match(css,/\.searching \.gl-list \{ visibility: hidden; animation: gl-show 0s 4s forwards; \}\n@keyframes gl-show \{ to \{ visibility: visible; \} \}/);
 assert.match(css,/\.script-on \.gl-search\[hidden\] \{ display: block !important; visibility: hidden; \}/);
});

test('the glossary is reachable from Start here and Community, not the header',()=>{
 assert.match(read('start-here.html'),/<a href="\/glossary\.html">Taekwondo words explained<\/a>/);
 assert.equal(JSON.parse(read('data/community.json')).posts.find(p=>p.id==='glossary').url,'glossary.html');
 assert.doesNotMatch(read('layout/header.html'),/glossary/);
 assert.equal(JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='glossary.html').sitemap,true);
});
