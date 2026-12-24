/* Find a technique, the way a beginner looks for one: by the kind, with pictures; entries that say under which name they were found; names that mean
   something else in another organization; and from a technique the way to practice just this one. The rules, and the real page in the small test DOM. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {buildTechniqueIndex,kindOfGroup} from '../scripts/build-technique-index.mjs';
import {basics,drillLink,pageFile} from '../scripts/build-basics.mjs';
import {mistakes} from '../scripts/mistake-pairs.mjs';
import {kindOf} from '../scripts/form-news.mjs';
import {DEFAULT_FINDER,KINDS,findView,finderQuery,parseFinderState,selectView,summaryText} from '../js/lib/technique-finder.js';
import {chosen,fromAddress,movesFor} from '../js/lib/drill.js';

const at=p=>new URL('../'+p,import.meta.url),read=p=>readFileSync(at(p),'utf8');
const html=read('techniques.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
const index=buildTechniqueIndex(),drill=JSON.parse(read('data/drill.json')),{techniques}=basics();
const state=over=>({...DEFAULT_FINDER,...over}),find=(q,over={})=>findView(index,state({q,...over}));

let run=0;
async function page(t,search=''){
 const env=installDom({url:`https://tkdflow.com/techniques.html${search}`,fetch:async()=>{throw new TypeError('offline');}}),{doc}=env;
 t.after(()=>env.restore());parseInto(doc,doc.body,main);
 const $=id=>doc.getElementById(id);
 await import(`../js/pages/techniques.js?kinds=${++run}`);await settle(6);
 return {...env,$,
  type:async words=>{$('tf-q').value=words;$('tf-q').dispatchEvent(env.event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,230));await settle(4);},
  choose:(id,value)=>{$(id).value=value;$(id).dispatchEvent(env.event('change',{bubbles:true}));},
  kind:name=>doc.querySelectorAll('.tf-kinds a').find(a=>a.dataset.kind===name),
  cards:()=>$('tf-cards').hidden?null:$('tf-cards').querySelectorAll('li').map(li=>({name:li.querySelector('strong').textContent,href:li.querySelector('a').getAttribute('href'),src:li.querySelector('img').getAttribute('src'),text:li.textContent,a:li.querySelector('a')})),
  groups:()=>$('tf-groups').hidden?[]:doc.querySelectorAll('.tf-group').filter(g=>!g.hidden)};
}
const press=(env,el)=>el.dispatchEvent(env.event('click',{bubbles:true,cancelable:true}));

test('every technique has the kind that the lists of the lessons give it, and only moves that are none of the four have no kind',()=>{
 const names={kicks:'Kicks',blocks:'Blocks',hands:'Punches and strikes','':'Other moves'};
 for(const g of index.groups){assert.equal(g.kind,kindOfGroup(g.key));assert.equal(names[g.kind],kindOf(g.key),g.key);}
 assert.deepEqual(index.groups.filter(g=>!g.kind).map(g=>g.key),['bending ready','covered ready','diamond ready','grasp chamber','knee break','knifehand turnover grab','large hinge','rock pushing','small hinge','target grab','tongmilgi','wrist release','wrist turn']);
 for(const kind of ['kicks','blocks','hands','stances'])assert.deepEqual(parseFinderState(finderQuery(state({kind,style:'itf'})),index.forms),state({kind,style:'itf'}));
 assert.equal(parseFinderState('?kind=toString',index.forms).kind,'');
});

test('a kind shows its techniques as pictures, those with a page of steps first, each once; the choice is in the address, and Back takes it away',async t=>{
 const p=await page(t);assert.equal(p.cards(),null);
 press(p,p.kind('kicks'));
 assert.equal(p.location.search,'?kind=kicks');assert.equal(p.kind('kicks').getAttribute('aria-current'),'true');assert.equal(p.$('tf-results-title').textContent,'Kicks');
 const cards=p.cards(),pages=techniques.filter(x=>x.group==='kicks').map(x=>`/${pageFile(x)}`);
 assert.deepEqual(cards.slice(0,pages.length).map(c=>c.href),pages);assert.deepEqual(cards.slice(pages.length).map(c=>c.name),['Turning side kick']);
 for(const c of cards)assert.ok(existsSync(at(c.src.slice(1))),c.src);
 assert.equal(p.$('tf-summary').textContent,'8 kicks. The first 7 have a page that shows the steps.');assert.equal(p.$('basics').hidden,true,'the same cards do not stand there twice');
 p.history.back();await settle(4);
 assert.equal(p.location.search,'');assert.equal(p.cards(),null);assert.ok(p.groups().length>80);assert.equal(p.$('basics').hidden,false);
});

test('the kicks for sparring are in no form: they have a picture among the kicks, and a search says where they are instead of “No movements match”',async t=>{
 const p=await page(t);press(p,p.kind('kicks'));
 const own=techniques.filter(x=>x.figure.move);assert.equal(own.length,2);
 for(const x of own)assert.equal(p.cards().find(c=>c.href===`/${pageFile(x)}`).src,`/assets/techniques/${x.slug}.webp`);
 for(const [words,slug,name] of [['back kick','back-kick','a back kick'],['axe','axe-kick','an axe kick'],['spinning back','back-kick','a back kick'],['naeryeo chagi','axe-kick','an axe kick']]){
  await p.type(words);
  assert.equal(p.$('tf-summary').textContent,`No form in our lessons has ${name}. We have a page that shows it.`,words);assert.equal(p.$('tf-empty').hidden,true);
  assert.equal(p.$('tf-how').querySelector('a').getAttribute('href'),`/techniques/${slug}.html`);
 }
 await p.type('zzz');assert.equal(p.$('tf-summary').textContent,'No movements match.');assert.equal(p.$('tf-empty').hidden,false);assert.equal(p.$('tf-how').hidden,true);
 await p.type('side kick');assert.match(p.$('tf-summary').textContent,/^Found /);
});

test('every technique and every stance of the lessons is in its kind, in each style',async t=>{
 const p=await page(t);
 for(const kind of ['kicks','blocks','hands'])for(const style of ['itf','ata']){
  press(p,p.kind(kind));if(p.location.search.includes('kind')===false)press(p,p.kind(kind));p.choose('tf-style',style);
  const want=index.groups.filter(g=>g.kind===kind&&g.forms.some(f=>index.forms.find(x=>x.id===f.id).style===style)).map(g=>g.key).sort();
  assert.deepEqual(p.cards().map(c=>c.name.toLowerCase()).sort(),want,`${kind} ${style}`);
  assert.ok(p.cards().every(c=>c.href.startsWith('/techniques.html?')&&c.href.includes(`style=${style}`)),'the pages of steps show the WT way');
  for(const c of p.cards())assert.equal(index.forms.find(f=>f.id===c.src.split('/')[3]).style,style,'a picture from a form of this style');
  p.$('tf-clear').click();
 }
 press(p,p.kind('stances'));const names=p.cards().map(c=>c.name);
 assert.ok(names.includes('Walking stance (WT)')&&names.includes('Walking stance (ITF)'));assert.equal(new Set(names).size,names.length);
 assert.match(p.cards().find(c=>c.name==='Walking stance (ITF)').href,/\?q=walking\+stance&style=itf$/);
});

test('a card without a page of steps opens its entry here; the card is a real address too',async t=>{
 const p=await page(t,'?kind=blocks'),card=p.cards().find(c=>c.name==='Mountain block');
 assert.equal(card.href,'/techniques.html?q=mountain+block#t-mountain-block');press(p,card.a);
 assert.equal(p.location.search,'?q=mountain+block');assert.deepEqual(p.groups().filter(g=>g.open).map(g=>g.id),['t-mountain-block'],'also beside others with these words');
 const q=await page(t,'?q=mountain+block#t-mountain-block');assert.deepEqual(q.groups().filter(g=>g.open).map(g=>g.id),['t-mountain-block']);
});

test('several entries are closed, with picture, name and number of forms; one alone is open, and an opened one stays open while somebody types',async t=>{
 const p=await page(t,'?q=block'),block=p.groups();assert.ok(block.length>20);
 for(const g of block){assert.equal(g.open,false,g.id);assert.match(g.querySelector('summary').textContent,/form/);assert.ok(existsSync(at(g.querySelector('.tf-picture').getAttribute('src').slice(1))));}
 const low=p.$('t-low-block');low.open=true;await p.type('low bloc');assert.equal(low.open,true);await p.type('low block');assert.equal(low.open,true);
 await p.type('swallow');assert.deepEqual(p.groups().map(g=>[g.id,g.open]),[['t-swallow-strike',true]]);
 await p.type('');assert.equal(p.groups().find(g=>g.id==='t-swallow-strike').open,false);assert.ok(p.groups().every(g=>!g.querySelector('.tf-picture')||g.querySelector('.tf-picture').hidden),'the whole list asks for no pictures');
});

test('words with a kind stay in the kind, and where it has none of them, all kinds are searched and the line says so',()=>{
 const low=find('low',{kind:'blocks'}).groups;assert.ok(low.length>8&&low.every(g=>kindOfGroup(g.key)==='blocks'));
 const punch=find('punch',{kind:'kicks'});assert.equal(punch.elsewhere,'kicks');assert.ok(punch.groups.length>4);
 assert.match(summaryText(punch,state({q:'punch',kind:'kicks'}),{}),/^Not among the kicks\. Found \d+ times/);
 assert.match(summaryText(find('low',{kind:'blocks'}),state({q:'low',kind:'blocks'}),{}),/matching “low” among the blocks\.$/);
 assert.equal(find('axe',{kind:'kicks'}).groups.length,0);
 const back=find('back',{kind:'stances'});assert.ok(back.poses>20&&back.groups.every(g=>g.forms.every(f=>f.rows.every(r=>r.stance==='back'))),'“back” among the stances is the back stance');
});

test('a name inside an entry is shown as what was found, with the name under which it stands',async t=>{
 const names=(q,over)=>Object.fromEntries(find(q,over).groups.map(g=>[g.key,g.found]));
 assert.deepEqual(names('high punch'),{'high punch':''});
 for(const [q,want,over] of [['reverse punch',{'high punch':'reverse punch','middle punch':'reverse punch'}],['obverse punch',{'high punch':'obverse punch','middle punch':'obverse punch'}],['round kick',{'roundhouse kick':'round kick'}],
  ['fingertip',{spearhand:'fingertip thrust'}],['guarding block',{'forearm guarding block':'','knifehand block':'guarding block'}],['rising block',{'high block':'rising block','x rising block':''}],['karate chop',{'knifehand strike':'karate chop'}],['rising elbow',{'elbow strike':'rising elbow strike'}]])
  for(const [key,found] of Object.entries(want))assert.equal(names(q,over)[key],found,`${q}: ${key}`);
 // What people call a technique comes before those that only have the words.
 const turning=find('turning kick');assert.deepEqual(turning.groups.map(g=>[g.key,g.found]),[['roundhouse kick','turning kick'],['turning side kick','']]);assert.equal(turning.poses,10);assert.equal(turning.meant,'roundhouse kick');
 const p=await page(t,'?q=reverse+punch'),entry=p.$('t-middle-punch').querySelector('summary');
 assert.equal(entry.querySelector('.tf-name').textContent,'Reverse punch');assert.match(entry.textContent,/Listed under “Middle punch”/);
 await p.type('middle punch');assert.equal(entry.querySelector('.tf-name').textContent,'Middle punch');assert.equal(entry.querySelector('.tf-under').hidden,true);
});

test('a reverse punch is also found in WT: there it is called Baro, the name that ITF has for the other one',()=>{
 const wt=find('reverse punch',{style:'wt'}),rows=wt.groups.flatMap(g=>g.forms.flatMap(f=>f.rows));assert.ok(wt.poses>=4&&rows.every(r=>/baro-jireugi/.test(r.roman)));assert.equal(find('obverse punch',{style:'wt'}).poses,0);
 const says=style=>summaryText(find('reverse punch',{style}),state({q:'reverse punch',style}),{groups:0,forms:0});
 assert.match(says('wt'),/Most WT lessons just say “middle punch\.”$/);assert.match(says(''),/Most WT lessons/);assert.doesNotMatch(says('itf'),/WT/);
});

test('the ITF’s two punches: the arm on the side of the leg that is bent more, or the other one, as its Korean names say',()=>{
 for(const [q,word] of [['obverse punch',/\bBaro Jirugi\b/],['reverse punch',/\bBandae Jirugi\b/]]){
  const got=selectView(index,state({q,style:'itf'})).groups.flatMap(g=>g.forms.flatMap(f=>f.rows));assert.ok(got.length>4,q);assert.ok(got.every(r=>word.test(r.roman)),q);
 }
 const glossary=JSON.parse(read('data/glossary.json')).terms,english=id=>glossary.find(x=>x.id===id).english;assert.deepEqual([english('baro-jirugi'),english('bandae-jirugi')],['Obverse punch','Reverse punch']);
});

test('two moves in one picture are no third one: there is no low punch in “Low block + middle punch”',()=>{
 assert.equal(find('low punch').groups.length,0);assert.equal(find('low block middle punch').poses,2);
 assert.ok(find('middle block').groups.every(g=>/block/.test(g.key)));
});

test('names that mean something else elsewhere say so first: the step page, its card, the entry, and the movements in a walking stance',async t=>{
 const walk=read('techniques/walking-stance.html'),top=walk.slice(walk.indexOf('<h1>'),walk.indexOf('class="bt-care"'));
 assert.match(top,/<h1>Walking stance \(WT\)<\/h1>/);assert.match(top,/In ITF, “walking stance” is another, longer stance\. <a href="\/techniques\.html\?q=walking\+stance&amp;style=itf">/);assert.match(walk,/<title>How to do a walking stance \(WT\) in taekwondo/);
 assert.match(read('techniques/target-kick.html').split('class="bt-care"')[0],/Kukkiwon uses that name for another kick\./);
 const entry=id=>main.split(`id="t-${id}"`)[1].split('</details>')[0];
 assert.match(entry('knifehand-block'),/In the ITF patterns this is a <a href="\/glossary\.html#daebi-makgi">guarding block<\/a>/);assert.ok(index.groups.find(g=>g.key==='knifehand block').forms.filter(f=>index.forms.find(x=>x.id===f.id).style==='itf').every(f=>f.rows.every(r=>/^guarding block/.test(r.itf))));
 assert.match(entry('crescent-kick'),/Kukkiwon uses “crescent kick” for another kick/);
 const p=await page(t,'?q=walking+stance'),held=id=>p.$('tf-groups').querySelectorAll('.tf-form').find(b=>b.dataset.form===id&&b.querySelectorAll('.tf-held').some(e=>!e.hidden)).querySelector('.tf-held').textContent;
 assert.equal(held('taegeuk-1'),'in a walking stance, WT’s short one');assert.equal(held('chon-ji'),'in a walking stance, ITF’s long one');assert.match(p.$('tf-summary').textContent,/WT’s walking stance is short, and ITF’s is long\.$/);
 assert.equal(p.$('tf-how').textContent,'Step by step: How to do a walking stance (WT)');p.choose('tf-style','itf');assert.equal(p.$('tf-how').hidden,true,'the page shows the other stance');
});

test('from an entry and from a page of steps, “Call the moves” is set to just this move, in the right style',async t=>{
 const calls=address=>{const choice=fromAddress(address.split('.html')[1],drill),moves=movesFor(drill,choice);return {style:moves.style,moves:chosen(moves,choice)};};
 for(const x of techniques){
  const link=read(pageFile(x)).match(/<p class="bt-drill"><a href="([^"]+)">/)?.[1];
  if(['cross-stance','crane-stance'].includes(x.slug)){assert.equal(link,undefined);continue;}   // the drill does not call them
  assert.equal(link,drillLink(x));assert.deepEqual(calls(link).moves.map(m=>m.ko).length,1,x.slug);
 }
 const p=await page(t);let links=0;
 for(const g of p.doc.querySelectorAll('.tf-group')){
  g.open=true;g.dispatchEvent(p.event('toggle'));
  for(const a of g.querySelectorAll('.tf-practice a')){
   const href=a.getAttribute('href');if(!href.startsWith('/drill.html')){assert.ok(mistakes().pairs.some(x=>href.endsWith(`?move=${x.technique}`)),href);continue;}
   links++;const {style,moves}=calls(href);assert.equal(moves.length,1,`${g.id} ${href}`);if(/^(WT|ITF|ATA)$/.test(a.textContent))assert.equal(style,a.textContent.toLowerCase());
   assert.ok(index.groups.find(x=>`t-${x.key.replace(/[^a-z0-9]+/g,'-')}`===g.id).forms.some(f=>index.forms.find(x=>x.id===f.id).style===style),`${g.id}: ${style}`);
  }
 }
 assert.ok(links>90);
 p.choose('tf-style','itf');const side=p.$('t-side-kick').querySelectorAll('.tf-practice a');assert.deepEqual(side.map(a=>a.getAttribute('href')),['/drill.html?set=form&form=won-hyo&only=side-kick']);
 assert.equal(fromAddress('?only=nothing',drill).without.length,0,'an unknown move leaves the usual drill');
});

test('a search without a result leads to the glossary with the same words',async t=>{
 const p=await page(t,'?q=hook+kick');assert.equal(p.$('tf-empty').hidden,false);assert.equal(p.$('tf-glossary').getAttribute('href')||p.$('tf-glossary').href,'/glossary.html?q=hook%20kick');
});
