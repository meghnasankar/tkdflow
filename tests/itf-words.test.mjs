/* The words of ITF schools beside those of WT / Kukkiwon: each with its sources, never one of the other style without being told, in the word list and
   in the practice, and the ways that lead there. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {choicesFor,groupWords,inStyle} from '../js/lib/word-practice.js';
import {BELT_KEY} from '../js/lib/my-belt.js';
import {normalize} from '../js/lib/catalog.js';
import {prepareSite,searchSite} from '../js/lib/site-search.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),data=JSON.parse(read('data/glossary.json')),byId=new Map(data.terms.map(t=>[t.id,t]));
const KEY='tkdflow.wordStyle.v1',LIST='tkdflow.wordPractice.v1',ITF=data.terms.filter(t=>t.org==='itf'||t.itf),WT=data.terms.filter(t=>t.org!=='itf');
const memory=(init={})=>{const m=new Map(Object.entries(init));return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,String(v));},removeItem:k=>{m.delete(k);}};};
const mainOf=file=>{const html=read(file);return html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);};
let run=0;
async function open(file,{search='',storage=memory(),refuse=false,state}={}){
 const env=installDom({url:`https://tkdflow.com/${file}${search}`,fetch:async()=>({ok:true,status:200,headers:{get:()=>null},text:async()=>JSON.stringify(data)})});
 if(refuse)Object.defineProperty(env.win,'localStorage',{get(){throw new Error('refused');}});else env.win.localStorage=storage;
 if(state)env.win.history.replaceState(state,'',env.win.location.href);
 parseInto(env.doc,env.doc.body,mainOf(file));
 await import(`../js/pages/${file.replace('.html','.js')}?itf=${++run}`);await settle(6);
 const $=id=>env.doc.getElementById(id),choose=id=>{for(const r of env.doc.querySelectorAll(`#${id.replace(/-[a-z]+$/,'')}-wt, #${id}`))r.checked=false;$(id).checked=true;$(id).dispatchEvent(env.event('change',{bubbles:true}));};
 const shown=()=>env.doc.querySelectorAll('.gl-entry').filter(e=>!e.hidden).map(e=>e.id);
 const name=id=>$(id).querySelectorAll('.gl-term').find(x=>!x.closest('[hidden]'))?.textContent;
 const press=text=>{const b=env.doc.querySelectorAll('button').find(x=>x.textContent===text&&!x.closest('[hidden]'));assert.ok(b,`a button “${text}”`);b.click();};
 return {...env,$,choose,shown,name,press,storage,type:v=>{$('gl-q').value=v;$('gl-q').dispatchEvent(env.event('input',{bubbles:true}));}};
}

test('every ITF word has sources of at least two organizations, with their pages, and none of the Kukkiwon’s',()=>{
 assert.ok(ITF.length>100);
 for(const t of ITF){
  const word=inStyle(t,'itf'),from=new Set(word.refs.map(r=>data.sources[r.source].publisher));
  assert.ok(from.size>=2,`${t.id}: ${[...from]}`);assert.deepEqual(word.pages,[],t.id);
  for(const r of word.refs){assert.match(r.source,/^itf-/,t.id);if(!/^itf-(?:nz-tenets|oxford|d-)/.test(r.source))assert.ok(Number.isInteger(r.page)&&r.page>0,`${t.id}: ${r.source}, a page`);}
  if(t.org==='itf')assert.equal(t.techniques,undefined,`${t.id}: the technique finder names the Kukkiwon’s words`);
 }
 for(const t of WT)for(const r of t.refs||[])assert.doesNotMatch(r.source,/^itf-/,t.id);
});

test('a name that both styles use for different words is explained in both entries, and they lead to each other',()=>{
 const names=t=>[t.english,t.lesson].filter(Boolean).map(normalize),only=data.terms.filter(t=>t.org==='itf'),pairs=[];
 for(const a of WT.filter(t=>!t.hand))for(const b of only)if(names(a).some(n=>names(b).includes(n)))pairs.push([a.id,b.id]);
 for(const pair of [['ap-seogi','gunnun-sogi'],['ollyeo-makgi','chukyo-makgi'],['bakkat-makgi','yop-makgi'],['dwitgubi','niunja-sogi'],['naeryeo-makgi','najunde-makgi']])assert.ok(pairs.some(p=>String(p)===String(pair)),String(pair));
 for(const [a,b] of pairs){assert.ok(byId.get(a).elsewhere,`${a} says that ${b} is another word`);assert.ok(byId.get(b).elsewhere,`${b}, ${a}`);}
 for(const t of data.terms.filter(x=>x.elsewhere))assert.notEqual(byId.get(t.elsewhere.word).org==='itf',t.org==='itf',`${t.id} leads to the other style`);
 const page=read('glossary.html');assert.match(page,/In ITF schools “walking stance” is another, longer stance: <a href="#gunnun-sogi">Gunnun Sogi<\/a>/);assert.match(page,/In WT schools “walking stance” is another stance, only one normal step long: <a href="#ap-seogi">Ap-seogi<\/a>/);
});

test('a word that ITF lists have too is not said to be WT’s alone, and an ITF face leads to a real pose',()=>{
 // Each stands in the ITF word index and in the Czech list, with the same Korean letters (jirugi: 찌르기 for 지르기).
 const shared={il:'Il',i:'I',sam:'Sam',sa:'Sa',o:'Oh',yuk:'Yuk',chil:'Chil',pal:'Pal',gu:'Ku',sip:'Sip',chung:'Chong',hong:'Hong','gam-jeom':'Kamjom','naeryeo-makgi':'Naeryo Makgi','ollyeo-makgi':'Ollyo Makgi','an-makgi':'An Makgi','bakkat-makgi':'Bakat Makgi','yeop-jireugi':'Yop Jirugi'};
 for(const [id,name] of Object.entries(shared)){const t=inStyle(byId.get(id),'itf');assert.equal(t?.term,name,id);for(const s of ['itf-index','itf-cz'])assert.ok(t.refs.some(r=>r.source===s),`${id}: ${s}`);}
 // The same name, another block: the ITF face does not repeat what the WT lessons call it, and says which word the other block has.
 for(const [id,other] of [['naeryeo-makgi','Najunde Makgi'],['ollyeo-makgi','Chukyo Makgi']]){const t=inStyle(byId.get(id),'itf');assert.equal(t.lesson,null,id);assert.ok(t.plain.includes(other),id);assert.equal(byId.get(byId.get(id).elsewhere.word).term,other);}
 for(const [id,word] of [['an-makgi','anuro'],['bakkat-makgi','yop-makgi']])assert.equal(byId.get(id).elsewhere?.word,word,id);
 for(const t of WT.filter(x=>x.itf?.example)){
  const [,form,n]=t.itf.example.href.match(/^\/((?:chon-ji|dan-gun|do-san|won-hyo|yul-gok|joong-gun))\.html\?pose=(\d+)$/),name=read(`companions/${form}.html`).match(new RegExp(`<li id="pose-${n}">[^]*?<span class="cp-name"[^>]*>([^<]+)`))[1];
  assert.ok(t.itf.example.label.endsWith(`pose ${n}: ${name.trim()}`),`${t.id}: ${name}`);
 }
});

test('no group and no answer of a practice mixes the styles',()=>{
 for(const [org,own] of [['wt',WT],['itf',ITF]]){
  const groups=groupWords(data,org),words=groups.flatMap(g=>g.terms);
  assert.deepEqual(new Set(words.map(t=>t.id)),new Set(own.map(t=>t.id)));
  for(const g of groups)for(const t of g.terms)for(let i=0;i<8;i++){
   const four=choicesFor(t,groups);assert.equal(four.length,4,t.id);
   for(const c of four){assert.ok(words.includes(c),`${org}: ${c.id}`);assert.equal(c.org==='itf',org==='itf'&&!byId.get(c.id).itf);}
   assert.equal(new Set(four.map(c=>c.english)).size,4,t.id);
  }
 }
 assert.deepEqual(['charyeot','dollyeo-chagi','jireugi'].map(id=>{const t=inStyle(byId.get(id),'itf');return [t.term,t.hangul,t.english];}),[['Charyot','차렷','Attention'],['Dollyo Chagi','돌려차기','Turning kick'],['Jirugi','찌르기','Punching']]);
 assert.equal(inStyle(byId.get('poom'),'itf'),null);assert.equal(inStyle(byId.get('tul'),'wt'),null);
});

test('practice: “I don’t know” opens the words of both styles, says which it uses, and is no answer that is kept',async()=>{
 // What the page says: the numbers, and most commands, are the same words in Korean letters.
 const same=id=>{const [wt,itf]=['wt','itf'].map(org=>groupWords(data,org).find(g=>g.id===id).terms.map(t=>t.hangul));return [wt.filter(w=>itf.includes(w)).length,wt.length];};
 assert.deepEqual(same('counting'),[10,10]);const [both,all]=same('commands');assert.ok(both>all*.7,`${both} of ${all}`);
 const p=await open('words.html');
 try{
  p.choose('wp-org-any');
  assert.equal(p.$('wp-with').textContent,'WT / Kukkiwon words');assert.equal(p.$('wp-any').hidden,false);assert.equal(p.$('wp-org-any').checked,true);assert.equal(p.storage.getItem('tkdflow.wordStyle.v1'),null,'the question comes again next time');assert.equal(p.$('wp-group').value,'counting');
  assert.equal(p.doc.scrolls.length,1,'what the choice brings comes into view');assert.equal(p.doc.scrolls[0].element,p.$('wp-any'));assert.equal(p.doc.scrolls[0].options.block,'nearest','and the pressed choice, right above it, stays there');
  // Before the first question: the words themselves.
  const first=p.$('wp-first');assert.equal(first.hidden,false);assert.match(first.querySelector('summary').textContent,/first: count to ten$/);
  first.open=true;first.dispatchEvent(p.event('toggle'));assert.equal(first.querySelectorAll('li').length,10);assert.match(first.querySelector('li').textContent,/Hana 하나.*One/);
  p.choose('wp-org-itf');assert.equal(p.$('wp-any').hidden,true);assert.match(first.querySelectorAll('li')[1].textContent,/Dool/,'the list goes with the style');
 }finally{p.restore();}
});

test('practice: until the question about the style is answered, the page has the numbers, which are the same words in both, and says whose spelling it is; the choice is in the address and is remembered',async()=>{
 const p=await open('words.html');
 try{
  assert.equal(p.$('wp-app').hidden,false);assert.equal(p.$('wp-group').value,'counting');assert.equal(p.$('wp-with').textContent,'WT / Kukkiwon words','beside “Start”');
  assert.ok(!p.$('wp-org-wt').checked&&!p.$('wp-org-itf').checked);assert.match(p.$('wp-setup').textContent,/There is no ATA list here/);
  p.choose('wp-org-itf');
  assert.equal(p.$('wp-with').textContent,'ITF words');assert.equal(p.$('wp-which').textContent,'Words of ITF schools.');assert.match(p.$('wp-spelling').textContent,/more than one ITF federation.*your own school decides/);
  assert.equal(p.$('wp-group').options.at(-1).textContent,`All ITF words (${ITF.length})`);assert.equal(p.location.search,'?group=counting&org=itf');assert.equal(p.storage.getItem(KEY),'itf');
  p.$('wp-group').value='tenets';p.$('wp-group').dispatchEvent(p.event('change',{bubbles:true}));assert.equal(p.location.search,'?group=tenets&org=itf');
  p.press('Start');assert.match(p.$('wp-word').textContent,/^Word 1 of 5 · The five tenets: /);
 }finally{p.restore();}
 const again=await open('words.html',{storage:p.storage});
 try{assert.equal(again.$('wp-org-itf').checked,true);assert.equal(again.$('wp-with').textContent,'ITF words');again.choose('wp-org-wt');assert.equal(again.$('wp-which').textContent,'Words of WT / Kukkiwon schools.');assert.ok(!again.$('wp-group').options.some(o=>o.value==='tenets'));}
 finally{again.restore();}
});

test('practice: the ITF words that are new for one belt, as the grading sheets have them; none for WT',async()=>{
 const belts=JSON.parse(read('data/belts.json')).styles.find(s=>s.id==='itf').belts,all=data.grades.list.flatMap(g=>g.words);
 assert.equal(new Set(all).size,all.length,'a word is new once');assert.ok(data.sources[data.grades.source]);
 for(const g of data.grades.list){
  const belt=belts.find(b=>b.grade===g.id.replace(/gup-(\d+)/,'$1th gup'));
  assert.equal(g.title,`${belt.grade}: ${belt.color}${belt.stripe?`, ${belt.stripe} stripe`:' belt'}`);assert.equal(g.page,Number(g.id.slice(4))-1);
  for(const id of g.words)assert.ok(inStyle(byId.get(id),'itf'),`${id} is an ITF word`);
 }
 // No word stands later than the sheet that its own entry names.
 for(const t of ITF)for(const r of (byId.get(t.id).itf||byId.get(t.id)).refs)if(r.source==='itf-nz-sheets'&&all.includes(t.id))assert.ok(data.grades.list.find(g=>g.words.includes(t.id)).page>=r.page,t.id);
 const p=await open('words.html',{search:'?group=gup-8'});
 try{
  assert.equal(p.$('wp-org-itf').checked,true,'only ITF has it');assert.equal(p.$('wp-group').value,'gup-8');assert.equal(p.$('wp-belts').hidden,false);
  assert.equal(p.$('wp-group').querySelectorAll('optgroup option').length,7);assert.equal(p.$('wp-group').options.at(-1).value,'all');
  p.press('Start');assert.match(p.$('wp-word').textContent,/^Word 1 of 6 · \S/);assert.equal(p.$('wp-answers').querySelectorAll('.wp-choice').length,4);
 }finally{p.restore();}
 const wt=await open('words.html',{search:'?group=counting&org=wt'});
 try{assert.equal(wt.$('wp-belts').hidden,true);assert.equal(wt.$('wp-group').querySelectorAll('optgroup').length,0);}finally{wt.restore();}
});

test('practice: an old link names only a group and still opens it; a link changes nothing that is kept',async()=>{
 for(const [search,kept,org,group] of [['?group=kicks',null,'wt','kicks'],['?group=kicks','itf','itf','kicks'],['?group=form-strikes','itf','wt','form-strikes'],['?group=tenets','wt','itf','tenets'],['?group=all',null,'wt','all'],['?group=kicks&org=itf','wt','itf','kicks'],['?org=ata&group=kicks',null,'wt','kicks'],['?group=nothing',null,'','']]){
  const storage=memory(kept?{[KEY]:kept}:{}),p=await open('words.html',{search,storage});
  try{
   assert.deepEqual(['wt','itf'].filter(id=>p.$(`wp-org-${id}`).checked),org?[org]:[],`${search}, ${kept}`);assert.equal(p.$('wp-group').value,group||'counting',search);
   assert.equal(storage.getItem(KEY),kept,search);
  }finally{p.restore();}
 }
});

test('practice: the list of words not known is that of the chosen style, and clearing it leaves the other’s',async()=>{
 const storage=memory({[LIST]:'["poom","tul"]'}),p=await open('words.html',{search:'?org=itf',storage});
 try{
  assert.match(p.$('wp-saved-words').textContent,/^Tul\. /);p.press('Clear this list');assert.equal(p.$('wp-saved').hidden,true);assert.deepEqual(JSON.parse(storage.getItem(LIST)),['poom']);
  p.choose('wp-org-wt');assert.match(p.$('wp-saved-words').textContent,/^Poom\. /);assert.equal(p.$('wp-cleared').hidden,true);
 }finally{p.restore();}
});

test('practice and word list: a browser that keeps nothing still shows the chosen style',async()=>{
 const p=await open('words.html',{refuse:true});
 try{p.choose('wp-org-itf');assert.equal(p.$('wp-with').textContent,'ITF words');assert.equal(p.location.search,'?group=counting&org=itf');}finally{p.restore();}
 const g=await open('glossary.html',{refuse:true});
 try{assert.equal(g.shown().length,data.terms.length);g.choose('gl-org-itf');assert.equal(g.shown().length,ITF.length);assert.equal(g.location.search,'?org=itf');}finally{g.restore();}
});

test('word list: complete without JavaScript, and each word says whose it is',()=>{
 const page=read('glossary.html'),entry=id=>{const at=page.indexOf(`<article class="gl-entry" id="${id}"`);return page.slice(at,page.indexOf('</article>',at));};
 for(const t of data.terms)assert.ok(entry(t.id).includes(`<span class="gl-org">${t.itf?'WT and ITF':t.org==='itf'?'ITF':'WT'}</span>`),t.id);
 assert.match(entry('charyeot'),/<div class="gl-face" data-face="wt">[^]*In ITF schools: Charyot<[^]*<div class="gl-face" data-face="itf" hidden>[^]*Charyot[^]*In WT schools: Cha-ryeot</);
 assert.match(page,/There is no ATA list here: we found none that is open to everyone\. The commands and numbers are ordinary Korean words, so you may hear the same ones in an ATA class, perhaps spelled differently\. Ask your school\./);
 assert.match(page,/<fieldset class="gl-style" id="gl-style" hidden>/,'the choice appears only with JavaScript');
 for(const org of ['wt','itf'])for(const g of groupWords(data,org))assert.ok(page.includes(`href="/words.html?group=${g.id}&amp;org=${org}">Practice these ${g.terms.length} `),`${org}, ${g.id}`);
});

test('word list: one style, its spellings, the address, and what the browser remembers',async()=>{
 const p=await open('glossary.html');
 try{
  assert.equal(p.shown().length,data.terms.length);assert.equal(p.$('gl-summary').textContent,`${data.terms.length} words.`);assert.equal(p.name('charyeot'),'Cha-ryeot');
  p.choose('gl-org-itf');
  assert.deepEqual(p.shown(),ITF.map(t=>t.id));assert.equal(p.$('gl-summary').textContent,`${ITF.length} ITF words.`);assert.equal(p.name('charyeot'),'Charyot');assert.equal(p.name('gunnun-sogi'),'Gunnun Sogi');
  assert.equal(p.$('g-form-strikes').hidden,true);assert.ok(p.doc.querySelectorAll('.gl-note [data-org="wt"]').every(x=>x.hidden));
  assert.equal(p.location.search,'?org=itf');assert.equal(p.storage.getItem(KEY),'itf');
  // A word of the other style is not said to be missing.
  p.type('poomsae');assert.deepEqual(p.shown(),[]);assert.equal(p.$('gl-summary').textContent,`0 of ${ITF.length} ITF words match “poomsae”. The other style has 1 word more.`);assert.equal(p.$('gl-empty').hidden,true);
  p.press('Show both styles');assert.deepEqual(p.shown(),['poomsae']);assert.equal(p.location.search,'?q=poomsae');assert.equal(p.storage.getItem(KEY),'itf','a look at both changes nothing that is kept');assert.equal(p.doc.activeElement,p.$('gl-org-all'));
  p.type('');p.choose('gl-org-all');assert.equal(p.storage.getItem(KEY),'both','a choice like the others');assert.equal(p.location.search,'');
 }finally{p.restore();}
 const again=await open('glossary.html',{storage:memory({[KEY]:'itf'})});
 try{assert.equal(again.shown().length,ITF.length);assert.equal(again.$('gl-org-itf').checked,true);}finally{again.restore();}
 for(const bad of ['ata','constructor','']){const q=await open('glossary.html',{search:`?org=${bad}`,storage:memory({[KEY]:'toString'})});try{assert.equal(q.shown().length,data.terms.length,bad);}finally{q.restore();}}
});

test('both word pages begin with the style of the visitor’s belt; what the address names or somebody chose there goes before it, and ATA changes nothing',async()=>{
 const belt=id=>({[BELT_KEY]:JSON.stringify({belt:id})}),styles=async(file,search,kept)=>{const storage=memory(kept),p=await open(file,{search,storage}),pre=file==='words.html'?'wp':'gl';
  try{assert.equal(storage.getItem(KEY),kept[KEY]??null,'a first guess is not kept');return ['wt','itf'].filter(id=>p.$(`${pre}-org-${id}`).checked).join()||(pre==='gl'?(p.$('gl-org-all').checked?'both':'?'):p.$('wp-with').textContent==='WT / Kukkiwon words'&&p.$('wp-group').value==='counting'?'asks':'?');}finally{p.restore();}};
 for(const [search,kept,practice,list] of [['',{},'asks','both'],['',belt('itf-green'),'itf','itf'],['',belt('wt-yellow'),'wt','wt'],['',belt('ata-camo'),'asks','both'],['',belt('nothing'),'asks','both'],
  ['?org=wt',belt('itf-green'),'wt','wt'],['',{...belt('itf-green'),[KEY]:'wt'},'wt','wt'],['',{...belt('itf-green'),[KEY]:'both'},'itf','both'],['?group=kicks',belt('itf-green'),'itf','itf'],['?group=form-strikes',belt('itf-green'),'wt','itf'],['?group=kicks',belt('ata-camo'),'wt','both']]){
  assert.deepEqual([await styles('words.html',search,kept),await styles('glossary.html',search,kept)],[practice,list],`${search} ${JSON.stringify(kept)}`);
 }
 // “Both”, once chosen, is still there at the next visit, although the belt is known.
 const storage=memory(belt('wt-red')),p=await open('glossary.html',{storage});
 try{assert.ok(p.shown().length<data.terms.length);p.choose('gl-org-all');}finally{p.restore();}
 const again=await open('glossary.html',{storage});try{assert.equal(again.shown().length,data.terms.length);assert.ok(again.$('gl-org-all').checked);}finally{again.restore();}
 const refused=await open('glossary.html',{refuse:true});try{assert.ok(refused.$('gl-org-all').checked);}finally{refused.restore();}
});

test('word list: with a style chosen, the words that have the name there come alone; the other style’s name still leads to its word',async()=>{
 const p=await open('glossary.html',{search:'?org=itf'});
 try{
  for(const [q,...ids] of [['naeryo makgi','naeryeo-makgi'],['downward block','naeryeo-makgi'],['ollyo makgi','ollyeo-makgi'],['hong','hong'],['low block','najunde-makgi'],['high block','chukyo-makgi'],['rising block','chukyo-makgi'],['knife hand','daebi-makgi','sang-sonkal-makgi','sonkal-taerigi','sonkal','sonkal-dung'],
   ['inside block','an-makgi'],['inward block','anuro'],['outward block','bakuro'],['obverse punch','baro-jirugi'],['baro jirugi','baro-jirugi'],['inner forearm block','yop-makgi'],['middle block','yop-makgi'],['ready stance','junbi-sogi','guburyo-sogi'],
   ['roundhouse kick','dollyeo-chagi'],['axe kick','naeryeo-chagi'],['charyuht','charyeot']]){p.type(q);assert.deepEqual(p.shown(),ids,q);}
  // What is left out is counted, and the button shows it.
  p.type('low block');const rest=Number(p.$('gl-summary').textContent.match(/The other style has (\d+) words more\./)[1]);p.press('Show both styles');
  assert.equal(p.shown().length,1+rest);assert.ok(['naeryeo-makgi','hecheo-makgi','najunde-makgi'].every(id=>p.shown().includes(id)));
  p.choose('gl-org-wt');p.type('low block');assert.equal(p.shown()[0],'naeryeo-makgi');p.type('turning kick');assert.deepEqual(p.shown(),['dollyeo-chagi']);
 }finally{p.restore();}
});

test('word list: “Both” stays chosen when the page loads again, although the browser had remembered a style',async()=>{
 const storage=memory({[KEY]:'itf'}),p=await open('glossary.html',{storage});let state;
 try{assert.equal(p.$('gl-org-itf').checked,true);p.choose('gl-org-all');state=p.history.state;assert.equal(p.location.search,'');}finally{p.restore();}
 assert.deepEqual(state,{org:''},'a page that loads again gets this state back, and it goes before everything else');
});

test('word list: a style that came from the belt does not outlive it, when the page loads again after Back',async()=>{
 const belt=id=>memory({[BELT_KEY]:JSON.stringify({belt:id})}),look=async(storage,state,work=()=>{})=>{const p=await open('glossary.html',{storage,state});try{work(p);return [['wt','itf','all'].find(id=>p.$(`gl-org-${id}`).checked),p.history.state];}finally{p.restore();}};
 const [first,left]=await look(belt('wt-green'));assert.equal(first,'wt');assert.deepEqual(left,{org:'wt',belt:'wt'});
 assert.deepEqual(await look(belt('itf-green'),left),['itf',{org:'itf',belt:'itf'}],'another belt, another style');assert.equal((await look(belt('ata-camo'),left))[0],'all');assert.equal((await look(memory(),left))[0],'all','the belt is forgotten');
 // With the same belt, or one of the same style, what was shown stays, also both styles for a moment.
 const [,both]=await look(belt('wt-green'),left,p=>{p.type('low block');p.press('Show both styles');});assert.deepEqual(both,{org:'',belt:'wt'});assert.equal((await look(belt('wt-blue'),both))[0],'all');
 // What somebody has chosen here is kept in the browser, and that goes before every belt.
 const storage=belt('wt-green'),[,chosen]=await look(storage,left,p=>p.choose('gl-org-all'));storage.setItem(BELT_KEY,'{"belt":"itf-green"}');assert.equal((await look(storage,chosen))[0],'all');
});

test('word list: Back brings the style back that was shown, also one that only the browser remembers',async()=>{
 for(const search of ['?org=itf','']){
  const p=await open('glossary.html',{search,storage:memory({[KEY]:'itf'})});
  // What a browser does: a pressed link makes a new step without a state, Back returns the address and the state of the old one.
  const go=(address,state)=>{p.history.pushState(state,'',address);p.win.dispatchEvent(p.event('popstate',{}));},first={address:p.location.href,state:p.history.state};
  try{
   assert.equal(p.shown().length,ITF.length);
   go('#g-stances',null);assert.equal(p.shown().length,ITF.length,'a link to words that are shown changes no style');
   const stances={address:p.location.href,state:p.history.state};
   go('#poomsae',null);assert.equal(p.shown().length,data.terms.length);assert.equal(p.$('gl-org-all').checked,true);
   const both={address:p.location.href,state:p.history.state};
   go('#g-kicks',null);assert.equal(p.shown().length,data.terms.length,'nor does one while both are shown');
   go(stances.address,stances.state);assert.equal(p.shown().length,ITF.length,`Back to the stances, ${search}`);
   go(both.address,both.state);go(first.address,first.state);assert.equal(p.$('gl-org-itf').checked,true,`Back, ${search}`);assert.equal(p.shown().length,ITF.length);assert.equal(p.name('charyeot'),'Charyot');assert.equal(p.$('gl-summary').textContent,`${ITF.length} ITF words.`);
   go(both.address,both.state);assert.equal(p.$('gl-org-all').checked,true,'Forward');assert.equal(p.storage.getItem(KEY),'itf');
  }finally{p.restore();}
 }
});

test('the two word pages hand the style on to each other',async()=>{
 const g=await open('glossary.html',{search:'?org=itf',storage:memory({[KEY]:'wt'})}),practice=()=>g.$('gl-practice').getAttribute('href')||g.$('gl-practice').href;
 try{assert.equal(practice(),'/words.html?org=itf');g.choose('gl-org-wt');assert.equal(practice(),'/words.html?org=wt');g.choose('gl-org-all');assert.equal(practice(),'/words.html');}finally{g.restore();}
 const w=await open('words.html',{search:'?group=stances&org=itf',storage:memory({[KEY]:'wt'})}),list=()=>{const a=w.doc.querySelector('.wp-back a');return a.getAttribute('href');};
 try{assert.equal(list(),'/glossary.html?org=itf');w.choose('wp-org-wt');assert.equal(list(),'/glossary.html?org=wt');}finally{w.restore();}
});

test('word list: a link to a word that the chosen style does not have shows it all the same',async()=>{
 const p=await open('glossary.html',{search:'#poomsae',storage:memory({[KEY]:'itf'})});
 try{
  assert.equal(p.shown().length,data.terms.length);assert.equal(p.doc.scrolls.at(-1).element,p.$('poomsae'));assert.equal(p.storage.getItem(KEY),'itf');
  p.choose('gl-org-wt');p.location.hash='#g-tenets';p.win.dispatchEvent(p.event('popstate',{}));assert.equal(p.$('g-tenets').hidden,false);assert.equal(p.doc.scrolls.at(-1).element,p.$('g-tenets'));
 }finally{p.restore();}
 const own=await open('glossary.html',{search:'?org=itf#g-tenets'});
 try{assert.equal(own.shown().length,ITF.length,'the style stays');assert.equal(own.doc.scrolls.at(-1).element,own.$('g-tenets'),'the words above are fewer now');}finally{own.restore();}
});

test('word list: a letter before another word is a word: “L-stance” is not “low stance”',async()=>{
 const p=await open('glossary.html');
 try{
  for(const q of ['L-stance','l stance']){p.type(q);assert.deepEqual(p.shown(),['dwitgubi','niunja-sogi'],q);}
  p.type('x stance');assert.deepEqual(p.shown(),['kyocha-sogi']);
  for(const [q,id] of [['niunja sogi','niunja-sogi'],['gunnun so','gunnun-sogi'],['sitting stance','annun-sogi'],['jumbi','joon-bi'],['kyong-ye','kyeong-rye'],['tenets','ye-ui'],['낮은데막기','najunde-makgi'],['noollo makgi','nullo-makgi'],['du','dul']]){p.type(q);assert.equal(p.shown()[0],id,q);}
 }finally{p.restore();}
});

test('the search of the site finds ITF’s words, the theory and the belt meanings, and says which words are ITF’s',()=>{
 const site=prepareSite(JSON.parse(read('data/search-index.json'))),first=q=>{const i=searchSite(site,q).groups[0]?.items[0];return i&&`${i.href} ${i.title}`;};
 for(const [q,want] of Object.entries({'niunja sogi':'/glossary.html#niunja-sogi',niunja:'/glossary.html#niunja-sogi','gunnun sogi':'/glossary.html#gunnun-sogi',gunnun:'/glossary.html#gunnun-sogi','sitting stance':'/glossary.html#annun-sogi',courtesy:'/glossary.html#ye-ui','indomitable spirit':'/glossary.html#baekjul-boolgool',
  jumbi:'/glossary.html#joon-bi',charyot:'/glossary.html#charyeot','kyong-ye':'/glossary.html#kyeong-rye','L-stance':'/glossary.html#dwitgubi','student oath':'/belt-test.html#bt-itf-theory','itf theory':'/theory.html','itf terminology':'/glossary.html','green belt meaning':'/belt-test.html#bt-itf-colors','blue belt meaning':'/belt-test.html#bt-itf-colors'}))
  assert.equal(first(q)?.split(' ')[0],want,q);
 const words=q=>searchSite(site,q).groups.find(g=>g.id==='words').items;
 assert.ok(searchSite(site,'itf theory').groups[0].items.some(i=>i.href==='/belt-test.html#bt-itf-theory'),'what ITF tests ask stands there too');
 assert.ok(searchSite(site,'tenets').groups.some(g=>g.items.some(i=>i.href==='/glossary.html#g-tenets')));
 for(const [q,id] of [['naeryo makgi','naeryeo-makgi'],['obverse punch','baro-jirugi'],['baro jirugi','baro-jirugi'],['inner forearm block','yop-makgi'],['junbi sogi','junbi-sogi']])assert.equal(words(q)[0].href,`/glossary.html#${id}`,q);
 assert.equal(words('hong')[0].note,'Red','a word of both has no label');assert.ok(words('ready stance').every(i=>/\((?:WT|ITF)\)$/.test(i.note)),'a word of one style says so');
 assert.deepEqual(words('walking stance').map(i=>i.note),['Walking stance (WT)','Walking stance (ITF)']);assert.equal(words('charyot')[0].note,'Attention. ITF: Charyot');
});

test('the belt test page has the theory in its own words, with the official oath behind a link, and the plan leads to the words',()=>{
 const page=read('belt-test.html'),theory=page.slice(page.indexOf('id="bt-itf-theory"'),page.indexOf('id="bt-itf-colors"'));
 for(const tenet of groupWords(data,'itf').find(g=>g.id==='tenets').terms)assert.ok(theory.toLowerCase().includes(tenet.english.toLowerCase()),tenet.english);
 assert.match(theory,/href="\/glossary\.html\?org=itf#g-tenets"/);assert.match(theory,/href="https:\/\/itftkd\.sport\/[^"]+Official-Protocol-ITF\.pdf"/);assert.doesNotMatch(theory,/I shall|I will/i,'the oath itself is not copied');
 const step=page.match(/<li data-item="words-itf" data-org="itf"[^>]*>[^]*?<\/li>/)[0];
 assert.deepEqual([...step.matchAll(/words\.html\?group=([a-z-]+)&amp;org=itf"/g)].map(m=>m[1]),['counting','commands','tenets','stances','blocks']);assert.match(step,/href="\/words\.html\?org=itf">/);assert.match(step,/We have few words for matches and none for higher grades/);
 assert.match(page,/<li data-item="words-list" data-org="ata"[ >]/);
});

test('a reader who chose one style does not see the whole list first',()=>{
 const belt=id=>memory({[BELT_KEY]:JSON.stringify({belt:id})});
 for(const [search,storage,wait] of [['?org=itf',memory(),true],['',memory({[KEY]:'wt'}),true],['',memory(),false],['',memory({[KEY]:'both'}),false],['',belt('itf-white'),true],['',belt('wt-black'),true],['',belt('ata-white'),false]]){
  const env=installDom({url:`https://tkdflow.com/glossary.html${search}`});
  try{new Function('document','location','localStorage',read('js/search-early.js'))(env.doc,env.location,storage);assert.equal(env.doc.documentElement.classList.contains('one-style'),wait,search);}finally{env.restore();}
 }
 assert.match(read('css/glossary.css'),/\.one-style:not\(\.gl-ready\) \.gl-groups, \.one-style:not\(\.gl-ready\) \.gl-group \{ visibility: hidden; animation: gl-show 0s 4s forwards; \}/);
});
