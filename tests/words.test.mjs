/* Practice the words: fair answers, words that come again, the list this browser keeps, and the real page with its focus.
   The page runs the real words.js on the real words.html in the mini DOM. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {STORE_KEY,choicesFor,createList,createRound,groupWords,tooClose} from '../js/lib/word-practice.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=JSON.parse(read('data/glossary.json')),groups=groupWords(data,'wt'),all=groups.flatMap(g=>g.terms),byId=new Map(all.map(t=>[t.id,t]));
/** A repeatable stand-in for Math.random. */
const seeded=n=>()=>{n=(n*16807)%2147483647;return n/2147483647;};
const memory=(init={})=>{const m=new Map(Object.entries(init));return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,String(v));},removeItem:k=>{m.delete(k);}};};

test('every word is in one group, and a word that no group names still gets a place',()=>{
 assert.equal(groupWords(data).flatMap(g=>g.terms).length,data.terms.length);assert.equal(new Set(all).size,all.length,'no word twice');
 for(const g of data.groups)for(const id of g.words)assert.ok(data.terms.some(t=>t.id===id),`${g.id}: ${id} exists`);
 const extra={id:'new-word',term:'New',hangul:null,english:'New word',plain:null,pages:[1],example:null};
 const more=groupWords({...data,terms:[...data.terms,extra]});
 assert.deepEqual([more.at(-1).id,more.at(-1).terms.at(-1).id],['more','new-word']);
});

test('four answers: the right one once, wrong ones from the same group, never a second right one',()=>{
 for(const g of groups)for(const t of g.terms)for(let s=1;s<=12;s++){
  const four=choicesFor(t,groups,seeded(s*7919));
  assert.equal(four.length,4,t.id);assert.equal(four.filter(c=>c===t).length,1,`${t.id}: the right answer is there once`);
  assert.equal(new Set(four.map(c=>c.english)).size,4,`${t.id}: four different English answers`);
  assert.equal(new Set(four.map(c=>`${c.term} ${c.hangul}`)).size,4,`${t.id}: four different Korean answers`);
  // The English name of “Geumgang block” has the Korean word in it: with that word in one answer only, nobody has to know anything.
  if(/geumgang/i.test(t.term))assert.ok(four.filter(c=>/geumgang/i.test(c.term)).length>1,`${t.id}: another answer has the word too`);
  else if(g.id!=='more')assert.ok(four.every(c=>g.terms.includes(c)),`${t.id}: all from the same group`);
  for(const c of four)if(c!==t)assert.equal(tooClose(c,t),false,`${t.id} / ${c.id}`);
 }
 const close=(a,b)=>tooClose(byId.get(a),byId.get(b))&&tooClose(byId.get(b),byId.get(a));
 for(const [a,b] of [['hana','il'],['jumeok','deungjumeok'],['sonnal','sonnal-an-chigi'],['bakkat-makgi','sonnal-bakkat-makgi'],['dan','poom'],['kal-yeo','keu-man'],['kye-sok','shi-jak'],['jireugi','chigi'],['jireugi','jjireugi'],['chigi','jjireugi'],['ap-seogi','apgubi']])
  assert.ok(close(a,b),`${a} and ${b} are never offered together`);
 // A group with too few words takes the missing answers from the others.
 const small=[{id:'a',terms:[byId.get('dan'),byId.get('poom')]},{id:'b',terms:groups.find(g=>g.id==='kicks').terms}];
 assert.equal(choicesFor(byId.get('dan'),small,seeded(5)).length,4);
});

test('the source’s name and the lessons’ name of a word are both right: no other answer has either of them',()=>{
 const words=x=>x.toLowerCase().split(/[^a-z]+/).filter(Boolean),within=(a,b)=>words(a).every(w=>words(b).includes(w)),named=t=>[t.english,t.lesson].filter(Boolean);
 for(const g of groups)for(const t of g.terms)for(let s=1;s<=12;s++)for(const c of choicesFor(t,groups,seeded(s*7919)))if(c!==t)
  for(const x of named(t))for(const y of named(c))assert.ok(!within(x,y)&&!within(y,x),`${t.id}: “${y}” (${c.id}) could be “${x}” too`);
 const close=(a,b)=>tooClose(byId.get(a),byId.get(b))&&tooClose(byId.get(b),byId.get(a));
 assert.ok(close('santeul-makgi','oesanteul-makgi'),'the lessons call both “Mountain block”');
 assert.ok(close('ap-chagi','an-chagi')===false&&close('naeryeo-makgi','eotgeoreo-makgi'),'“Low block” is in “Cross low block”, which only the lessons’ names show');
 assert.ok(close('danggyeo-jireugi','jeocheo-jireugi'),'both are an uppercut in the lessons');assert.ok(close('junbi-jase','bojumeok-junbi'));
});

test('a round shows each word once; the ones not known come again until they are known',()=>{
 const terms=groups[0].terms.slice(0,4),r=createRound(terms,seeded(11)),seen=[];
 const wrongOnce=new Set([1,3]);
 for(let i=0;r.term;i++){
  seen.push(r.term.id);
  if(i<4)assert.equal(r.place,`Word ${i+1} of 4`);
  const knew=!(i<4?wrongOnce.has(i):i===4);   // two not known at first, and one of them not the second time either
  assert.equal(r.answer(knew),i<4,'only the first time counts');
  assert.equal(r.more,i<6);r.next();
 }
 assert.equal(new Set(seen.slice(0,4)).size,4);
 assert.deepEqual(seen.slice(4),[seen[1],seen[3],seen[1]]);
 assert.deepEqual(r.again.map(t=>t.id),[seen[1],seen[3]]);assert.equal(r.tried,4);
 const one=createRound(terms.slice(0,1));one.answer(false);one.next();assert.equal(one.place,'Again: 1 word left');
});

test('the list: known ids only, a known word leaves it, and it works when the browser keeps nothing',()=>{
 const ids=['a','b','c'],store=memory({[STORE_KEY]:'["c","x",5,"a"]'}),list=createList(store,ids);
 assert.deepEqual(list.ids,['a','c']);assert.equal(list.kept,true);
 list.mark('b',false);list.mark('a',true);assert.deepEqual(JSON.parse(store.getItem(STORE_KEY)),['b','c']);
 store.setItem(STORE_KEY,'["a","b","c"]');list.mark('b',true);assert.deepEqual(list.ids,['a','c'],'a change made in another tab is kept');
 list.clear();assert.equal(store.m.size,0,'nothing is left behind');
 for(const bad of ['','{','null','{"a":1}','7'])assert.deepEqual(createList(memory({[STORE_KEY]:bad}),ids).ids,[],bad);
 const refuse=()=>{throw new Error('refused');};
 for(const none of [null,{getItem:refuse,setItem:refuse,removeItem:refuse},{getItem:()=>null,setItem:refuse,removeItem(){}}]){
  const l=createList(none,ids);l.mark('b',false);l.mark('c',false);l.mark('b',true);
  assert.deepEqual(l.ids,['c']);assert.equal(l.kept,false);l.clear();assert.deepEqual(l.ids,[]);
 }
});

const html=read('words.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
let run=0;
async function page({search='?org=wt',storage=memory(),fail=false,refuse=false}={}){
 const fetch=async url=>{assert.equal(String(url),'/data/glossary.json');return {ok:!fail,status:fail?500:200,headers:{get:()=>null},text:async()=>JSON.stringify(data)};};
 const env=installDom({url:`https://tkdflow.com/words.html${search}`,fetch});
 if(refuse)Object.defineProperty(env.win,'localStorage',{get(){throw new Error('refused');}});else env.win.localStorage=storage;
 parseInto(env.doc,env.doc.body,mainHtml);
 await import(`../js/pages/words.js?run=${++run}`);await settle(6);
 const $=id=>env.doc.getElementById(id),texts=(el,sel)=>el.querySelectorAll(sel).map(x=>x.textContent);
 const press=text=>{const b=env.doc.querySelectorAll('button').find(x=>x.textContent===text&&!x.closest('[hidden]'));assert.ok(b,`a button “${text}”`);assert.equal(b.disabled,false);b.click();};
 const start=(group,{way='ko',how='pick'}={})=>{$('wp-group').value=group;$('wp-way-en').checked=way==='en';$('wp-how-card').checked=how==='card';press('Start');};
 const current=()=>all.find(t=>$('wp-word').querySelector('.wp-term').textContent===`${t.term} ${t.hangul}`);
 const choice=id=>$('wp-answers').querySelectorAll('.wp-choice').find(b=>b.dataset.word===id);
 const wrong=t=>$('wp-answers').querySelectorAll('.wp-choice').find(b=>b.dataset.word!==t.id);
 return {...env,$,texts,press,start,current,choice,wrong,storage,active:()=>env.doc.activeElement};
}

test('page: a whole round with four answers; the focus is on the new text and the words not known come again',async()=>{
 const p=await page({search:'?group=kicks'}),kicks=groups.find(g=>g.id==='kicks').terms;
 try{
  assert.equal(p.$('wp-nojs').hidden,true);assert.equal(p.$('wp-app').hidden,false);assert.equal(p.$('wp-group').value,'kicks','the address chooses the group');
  assert.deepEqual(p.$('wp-group').options.at(-1).textContent,`All WT / Kukkiwon words (${all.length})`);
  p.start('kicks');
  assert.equal(p.active(),p.$('wp-word'));assert.equal(p.$('wp-ask').textContent,'What does it mean?');
  const first=p.current();
  assert.match(p.$('wp-word').textContent,/^Word 1 of 7 · Kicks: /);
  assert.equal(p.$('wp-word').querySelector('.wp-ko').getAttribute('lang'),'ko');
  p.wrong(first).click();
  assert.equal(p.active().className,'wp-verdict');
  assert.ok(p.active().textContent.startsWith(`Not this one. ${first.term} means “${first.english}.”`),p.active().textContent);
  assert.ok(p.$('wp-answers').querySelectorAll('.wp-choice').every(b=>b.disabled),'one answer only');
  assert.match(p.choice(first.id).className,/is-correct/);assert.match(p.choice(first.id).textContent,/\(correct answer\)$/);
  assert.equal(p.$('wp-answers').querySelectorAll('.is-wrong').length,1);assert.match(p.$('wp-answers').querySelector('.is-wrong').textContent,/\(your answer\)$/);
  assert.deepEqual(JSON.parse(p.storage.getItem(STORE_KEY)),[first.id],'kept at once, not only at the end');
  for(let i=1;i<7;i++){p.press('Next word');assert.equal(p.active(),p.$('wp-word'));const t=p.current();assert.ok(kicks.includes(t));p.choice(t.id).click();assert.match(p.active().textContent,/^Correct\. /);}
  p.press('Next word');assert.equal(p.current(),first,'the word not known comes again');assert.match(p.$('wp-word').textContent,/^Again: 1 word left/);
  p.choice(first.id).click();p.press('Finish');
  assert.equal(p.$('wp-round').hidden,true);assert.equal(p.active().tagName,'H2');assert.equal(p.active().textContent,'That was the last word');
  assert.deepEqual(p.$('wp-done').querySelectorAll('.wp-again a').map(a=>a.getAttribute('href')),[`/glossary.html?org=wt#${first.id}`]);
  assert.doesNotMatch(p.$('wp-done').textContent,/%|score|great|well done|good job/i);
  p.press('Practice only these');assert.equal(p.current(),first);p.choice(first.id).click();p.press('Finish');
  assert.match(p.$('wp-done').textContent,/You knew it the first time/);assert.equal(p.storage.getItem(STORE_KEY),null,'known the first time: off the list');
 }finally{p.restore();}
});

test('page: cards from English to Korean, ending early, and the list on the next visit',async()=>{
 const storage=memory(),p=await page({storage});let missed;
 try{
  p.start('counting',{way:'en',how:'card'});
  assert.equal(p.$('wp-ask').textContent,'What is it in Korean?');assert.equal(p.$('wp-answers').querySelectorAll('.wp-choice').length,0);
  const english=p.$('wp-word').querySelector('.wp-term').textContent;missed=groups[0].terms.find(t=>t.english===english);
  p.press('Show the answer');
  assert.equal(p.active().className,'wp-back-side');assert.match(p.active().textContent,new RegExp(`${missed.term} ${missed.hangul}`));
  p.press('Not yet');assert.match(p.$('wp-word').textContent,/^Word 2 of 10/);assert.equal(p.active(),p.$('wp-word'));
  p.press('Show the answer');p.press('I knew it');p.press('End practice');
  assert.equal(p.active().textContent,'Practice ended');assert.match(p.$('wp-done').textContent,/You answered 2 of 10 words\. Look at this word again:/);
  p.press('Choose other words');assert.equal(p.$('wp-setup').hidden,false);assert.equal(p.active(),p.$('wp-group'));
 }finally{p.restore();}
 const q=await page({storage});
 try{
  assert.equal(q.$('wp-saved').hidden,false);assert.ok(q.$('wp-saved-words').textContent.startsWith(`${missed.term}. `));
  q.press('Practice only these');assert.equal(q.current(),missed);assert.match(q.$('wp-word').textContent,/^Word 1 of 1/);
  assert.equal(q.$('wp-answers').querySelectorAll('.wp-choice').length,4,'the other answers still come from its group');
  q.press('End practice');q.press('Choose other words');q.press('Clear this list');
  assert.equal(q.$('wp-saved').hidden,true);assert.equal(q.active(),q.$('wp-cleared'));assert.equal(storage.m.size,0);
 }finally{q.restore();}
});

test('page: where the lessons use another name, the question, the answers and the explanation show both',async()=>{
 const blocks=groups.find(g=>g.id==='blocks').terms,shown=t=>`${t.english}${t.lesson?` (in the lessons: ${t.lesson})`:''}`;
 const p=await page();
 try{
  p.start('blocks');
  for(let i=0;i<blocks.length;i++){
   const t=p.current();
   for(const b of p.$('wp-answers').querySelectorAll('.wp-choice'))assert.equal(b.textContent,shown(byId.get(b.dataset.word)));
   p.choice(t.id).click();assert.equal(p.active().textContent.includes(`In the lessons: “${t.lesson}.”`),Boolean(t.lesson),t.id);
   p.press(i<blocks.length-1?'Next word':'Finish');
  }
  p.press('Choose other words');p.start('blocks',{way:'en',how:'card'});
  assert.ok(blocks.some(t=>p.$('wp-word').querySelector('.wp-term').textContent===shown(t)));
 }finally{p.restore();}
});

test('page: a figure in the Hangul (“태극 4장”) does not give the answer away: it is there with the answer, not before',async()=>{
 const g=groups.find(x=>x.id==='taegeuk-forms'),figured=g.terms.filter(t=>/\d/.test(t.hangul));assert.equal(figured.length,8);
 const p=await page(),round=()=>p.$('wp-word').querySelector('.wp-term').textContent;
 try{
  p.start(g.id);
  for(let i=0;i<g.terms.length;i++){
   const said=round(),t=g.terms.find(x=>said===(figured.includes(x)?x.term:`${x.term} ${x.hangul}`));assert.ok(t,said);
   p.choice(t.id).click();p.press(i<g.terms.length-1?'Next word':'Finish');
  }
  p.press('Choose other words');p.start(g.id,{way:'en'});
  for(const b of p.$('wp-answers').querySelectorAll('.wp-choice'))assert.doesNotMatch(b.textContent,/\d/);
  p.press('End practice');p.press('Choose other words');p.start(g.id,{way:'en',how:'card'});
  const t=g.terms.find(x=>x.english===round());p.press('Show the answer');assert.ok(p.active().textContent.includes(t.hangul),'the answer has it');
 }finally{p.restore();}
});

test('page: the second tap of a double tap never presses what has just appeared under it',async()=>{
 const p=await page({search:'?group=kicks'}),real=performance.now;let now=1000;
 const tap=el=>el.dispatchEvent(p.event('click',{bubbles:true,detail:1})),button=text=>p.doc.querySelectorAll('button').find(b=>b.textContent===text&&!b.closest('[hidden]'));
 performance.now=()=>now;
 try{
  p.start('kicks');now+=1000;
  tap(p.choice(p.current().id));now+=150;tap(button('Next word'));assert.match(p.$('wp-word').textContent,/^Word 1 of 7/,'the explanation stays');
  now+=500;tap(button('Next word'));assert.match(p.$('wp-word').textContent,/^Word 2 of 7/);
  now+=150;tap(p.$('wp-end'));assert.equal(p.$('wp-round').hidden,false,'the practice goes on');
  tap(p.wrong(p.current()));assert.equal(p.$('wp-result').textContent,'','no answer by accident');assert.equal(p.storage.getItem(STORE_KEY),null);
  p.choice(p.current().id).click();assert.match(p.active().textContent,/^Correct\. /,'a key is never held back');
  now+=500;tap(p.$('wp-end'));assert.equal(p.$('wp-done').hidden,false,'a press on purpose ends it');
 }finally{performance.now=real;p.restore();}
});

test('page: a part that is scrolled to keeps clear of the header, however tall it is, with room for the focus frame',async()=>{
 const p=await page();
 try{
  const bar=p.doc.createElement('header');bar.className='navbar';bar.offsetHeight=109;p.doc.body.append(bar);
  p.start('kicks');assert.equal(p.$('wp-round').style.scrollMarginTop,'121px');assert.equal(p.doc.scrolls.at(-1).element,p.$('wp-round'));
  p.wrong(p.current()).click();const seen=p.doc.scrolls.at(-1);assert.equal(seen.element,p.$('wp-result'));assert.equal(seen.options.block,'nearest');assert.equal(p.$('wp-result').style.scrollMarginTop,'121px');
  p.press('Next word');globalThis.window.innerHeight=600;p.$('wp-result').offsetHeight=540;p.wrong(p.current()).click();
  assert.equal(p.doc.scrolls.at(-1).options.block,'start','with very large letters “Not this one” comes first, not the button after it');
  p.press('End practice');assert.equal(p.$('wp-done').style.scrollMarginTop,'121px');
  // A card on a phone held sideways: the answer stands above the buttons, and both do not fit.
  globalThis.window.innerHeight=292;p.press('Choose other words');p.start('kicks',{how:'card'});p.$('wp-result').offsetHeight=152;p.$('wp-result').rect={top:140,bottom:292,left:0,right:300,width:300,height:152};p.press('Show the answer');
  assert.equal(p.doc.scrolls.at(-1).element,p.active(),'the answer comes first here too');assert.equal(p.doc.scrolls.at(-1).options.block,'start');assert.equal(p.active().style.scrollMarginTop,'121px');
 }finally{p.restore();}
});

test('page: works when the browser refuses storage, and says so when the words can’t load',async()=>{
 const p=await page({refuse:true});
 try{
  p.start('levels');p.wrong(p.current()).click();p.press('End practice');
  assert.match(p.$('wp-done').textContent,/doesn’t let the page keep anything/);
  p.press('Choose other words');assert.equal(p.$('wp-saved').hidden,false);p.press('Clear this list');assert.equal(p.$('wp-saved').hidden,true);
 }finally{p.restore();}
 const bad=await page({fail:true});
 try{assert.equal(bad.$('wp-load-error').hidden,false);assert.equal(bad.$('wp-app').hidden,true);}
 finally{bad.restore();}
});

test('the practice and the glossary lead to each other, and the privacy text names what is kept',()=>{
 assert.match(html,/<a href="\/glossary\.html">/);
 const glossary=read('glossary.html');assert.match(glossary,/<a [^>]*href="\/words\.html">Practice the words<\/a>/);
 for(const g of groups)assert.ok(glossary.includes(`/words.html?group=${g.id}&amp;org=wt"`),g.id);
 assert.match(read('about.html'),/Word practice keeps the list of words you did not know in this browser\./);
 assert.equal(JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='words.html').sitemap,true);
 assert.ok(read('sitemap.xml').includes('https://tkdflow.com/words.html'));
});
