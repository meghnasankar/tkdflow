/* The technique finder on a phone: js/pages/techniques.js on the markup of techniques.html. The test DOM has no layout, so each test says where
   the count is on the screen; the styles are checked as text. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('techniques.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),css=read('css/techniques.css');
const rect=(top,tall)=>({top,bottom:top+tall});

/** The page in a window of 390 by 664, held in the hand (`phone`) or beside a mouse. `count`: where the count is in it. */
let run=0;
async function page(search='',{phone=true,count=300}={}){
 const env=installDom({url:`https://tkdflow.com/techniques.html${search}`,fetch:async()=>{throw new TypeError('offline');}});
 Object.assign(env.win,{innerHeight:664,matchMedia:q=>({matches:phone&&/coarse|max-width: 860px/.test(q)})});
 // followTyping and showCount look at the global object, which in a browser is the window.
 const kept=['matchMedia','innerHeight'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 for(const [k] of kept)Object.defineProperty(globalThis,k,{value:env.win[k],configurable:true,writable:true});
 parseInto(env.doc,env.doc.body,mainHtml);
 const $=id=>env.doc.getElementById(id);
 $('tf-controls').rect=rect(count-100,72);$('tf-summary').rect=rect(count,46);
 await import(`../js/pages/techniques.js?run=${++run}`);await settle(6);
 const type=async words=>{$('tf-q').focus();$('tf-q').value=words;$('tf-q').dispatchEvent(env.event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,230));await settle(4);};
 const choose=(id,value)=>{$(id).value=value;$(id).dispatchEvent(env.event('change',{bubbles:true}));};
 return {...env,$,type,choose,searching:()=>env.doc.documentElement.classList.contains('searching'),open:()=>$('tf-filters-toggle').getAttribute('aria-expanded'),
  done:()=>{for(const [k,d] of kept)d?Object.defineProperty(globalThis,k,d):delete globalThis[k];env.restore();}};
}

test('the box comes first, the other fields stand behind one button, and the message about a failed file stands outside of them',()=>{
 const at=s=>{const i=html.indexOf(s);assert.ok(i>0,s);return i;};
 const box=at('id="tf-q"'),button=at('id="tf-filters-toggle" aria-expanded="false" aria-controls="tf-fields">Filters</button>\n   <div class="tf-fields" id="tf-fields">');
 assert.ok(at('<h1>')<box&&box<button&&button<at('id="tf-style"')&&at('id="tf-style"')<at('id="tf-form"')&&at('id="tf-cues"')<at('id="tf-cues-status"')&&at('id="tf-cues-status"')<at('<div class="tf-intro">'));
 const between=html.slice(at('id="tf-fields"'),at('id="tf-cues-status"'));
 assert.equal((between.match(/<div/g)||[]).length+1,(between.match(/<\/div>/g)||[]).length,'the fields end before the message');
 const phone=css.slice(css.indexOf('@media (max-width: 860px)'));
 assert.match(css,/^\.tf-fields \{ display: contents; \}/m,'on a wide screen the fields are parts of the row');
 assert.match(phone,/\.filters-toggle\[aria-expanded="false"\] \+ \.tf-fields \{ display: none; \}/);
 assert.match(phone,/\.searching \.page-hero h1 \+ p, \.searching \.tf-intro, \.searching \.tf-about \{ display: none; \}/,'the count and the first result follow the box');
 assert.match(css,/^\.tf-controls \{[^}]*scroll-margin-top: 80px;/m,'followTyping reckons with it');
});

test('a search in the address: the page is in its search view from the start, and is not after Clear',async()=>{
 const p=await page('?q=low%20block');
 try{assert.equal(p.searching(),true);p.$('tf-clear').click();assert.equal(p.searching(),false);assert.deepEqual([p.$('tf-q').value,p.$('tf-q').defaultValue],['','']);}finally{p.done();}
 const q=await page();try{assert.equal(q.searching(),false);}finally{q.done();}
});

test('before the page is drawn, a small script keeps the place of the search box free and knows whether something is searched for',()=>{
 const early=read('js/search-early.js');
 const classes=search=>{const env=installDom({url:`https://tkdflow.com/techniques.html${search}`});try{new Function('document','location',early)(env.doc,env.location);return env.doc.documentElement.className;}finally{env.restore();}};
 for(const search of ['','?q=','?q=%20','?cues=1','?pose=3'])assert.equal(classes(search),'script-on',search);
 for(const search of ['?q=low+block','?style=itf','?form=koryo&cues=1'])assert.equal(classes(search),'script-on searching',search);
 assert.equal(classes('?kind=kicks'),'script-on by-kind','a kind alone keeps what stands above the kinds, so that nothing moves under the finger');
 for(const file of ['techniques.html','glossary.html']){   // not as a module and not deferred: those run after the page has been drawn
  const head=read(file).split('</head>')[0];assert.ok(head.includes('<script src="/js/search-early.js"></script>'),file);
 }
 assert.match(css,/\.script-on \.tf-controls\[hidden\] \{ display: grid !important; visibility: hidden; \}/);
 assert.match(css.slice(css.indexOf('@media (max-width: 860px)')),/\.script-on \.tf-controls\[hidden\] \{ display: flex !important; \}/);
});

test('typing brings a count that is out of sight onto the screen, folds the fields away and leaves the focus in the box',async()=>{
 const p=await page('',{count:900});
 try{
  p.$('tf-filters-toggle').click();assert.equal(p.open(),'true');
  await p.type('side kick');
  assert.equal(p.searching(),true);assert.equal(p.open(),'false');assert.ok(p.doc.activeElement===p.$('tf-q'));
  assert.deepEqual(p.doc.scrolls.map(s=>[s.element.id,s.options.block]),[['tf-controls','start']]);
  assert.equal(p.$('tf-q').defaultValue,'side kick','Safari resets the box to this after Back');
 }finally{p.done();}
 const seen=await page('',{count:300});
 try{await seen.type('side kick');assert.equal(seen.doc.scrolls.length,0,'nothing moves when the count is in sight');}finally{seen.done();}
});

test('choosing a field right after typing does not fold the fields away under the finger',async()=>{
 const p=await page('',{count:900});
 try{
  p.$('tf-filters-toggle').click();
  p.$('tf-q').value='kick';p.$('tf-q').dispatchEvent(p.event('input',{bubbles:true}));p.choose('tf-style','itf');await new Promise(r=>setTimeout(r,230));
  assert.equal(p.location.search,'?q=kick&style=itf');assert.equal(p.open(),'true');assert.equal(p.doc.scrolls.length,0);
 }finally{p.done();}
});

test('the Search key moves to the count on a phone; beside a mouse the words can be typed on',async()=>{
 for(const phone of [true,false]){
  const p=await page('',{phone});
  try{
   p.$('tf-q').focus();p.$('tf-q').value='low block';p.$('tf-controls').dispatchEvent(p.event('submit',{bubbles:true}));
   assert.equal(p.doc.activeElement.id,phone?'tf-summary':'tf-q');assert.equal(p.location.search,'?q=low+block');
  }finally{p.done();}
 }
});

test('the button says how many of the folded fields are in use',async()=>{
 const p=await page('?q=block&style=itf');
 try{
  const label=()=>p.$('tf-filters-toggle').textContent;
  assert.equal(label(),'Filters (1 on)');p.choose('tf-form','do-san');assert.equal(label(),'Filters (2 on)');p.$('tf-clear').click();assert.equal(label(),'Filters');
 }finally{p.done();}
});

test('spoken instructions that could not load say so beside the folded fields; when the message leaves, the focus goes to something that is seen',async()=>{
 const p=await page('?q=block&cues=1');
 try{
  assert.equal(p.open(),'false');assert.equal(p.$('tf-cues-status').hidden,false);assert.equal(p.$('tf-cues-retry').hidden,false);
  p.$('tf-cues-retry').focus();p.history.replaceState(null,'','/techniques.html?q=block');p.win.dispatchEvent(p.event('popstate',{}));
  assert.equal(p.$('tf-cues-status').hidden,true);assert.equal(p.doc.activeElement.id,'tf-summary');
 }finally{p.done();}
});

test('a stance or technique with its own page: the link to it stands above the results, once, and goes with the words',async()=>{
 const p=await page('?q=front+stance'),how=()=>p.$('tf-how').hidden?null:p.$('tf-how').querySelector('a').getAttribute('href');
 try{
  assert.equal(how(),'/techniques/front-stance.html');assert.equal(p.$('tf-how').textContent,'Step by step: How to do a front stance');
  for(const [q,want] of [['ap gubi','front-stance'],['뒷굽이','back-stance'],['how to do a horse stance','horse-stance'],['walking stances','walking-stance']]){await p.type(q);assert.equal(how(),`/techniques/${want}.html`,q);}
  // Found by another name, so that its own group doesn't come first: “an” before a vowel, as in the built files.
  for(const [q,want] of [['wedging block','How to do an opening block'],['front stance','How to do a front stance']]){await p.type(q);assert.equal(p.$('tf-how').textContent,`Step by step: ${want}`);}
  // A technique has the link in its own group. That one is the first, but closed beside others: the link stands above it until it is opened alone.
  await p.type('low block');assert.equal(how(),'/techniques/low-block.html');await p.type('double uppercut');assert.equal(how(),null);await p.type('low block');assert.ok(p.$('tf-groups').children[0].querySelector('.tf-word a[href="/techniques/low-block.html"]'));
  for(const q of ['stance','front','front stance koryo','punch','kick','']){await p.type(q);assert.equal(how(),null,q);}
 }finally{p.done();}
 assert.ok(html.indexOf('id="tf-summary"')<html.indexOf('id="tf-how" hidden')&&html.indexOf('id="tf-how"')<html.indexOf('id="tf-groups"'));
});

test('the number of the movement is no part of a pose’s name: “movement” finds nothing, and a number finds no row by its label',async()=>{
 const p=await page('?q=movement'),shown=()=>p.doc.querySelectorAll('.tf-group').filter(g=>!g.hidden).length;
 try{
  assert.ok(html.includes('>Movements 5–6 · Low block + middle punch</a>'),'two movements can share a pose');
  for(const q of ['movement','movements','move','low block 5']){await p.type(q);assert.equal(p.$('tf-groups').textContent.includes('Movements 5–6'),true);
   if(q!=='low block 5')assert.equal(shown(),0,q);else assert.ok(p.doc.querySelectorAll('.tf-group').filter(g=>!g.hidden).every(g=>!/^Middle punch/.test(g.textContent)),q);}
 }finally{p.done();}
});

test('while browsing, kihap is explained at the first one that is seen: in an open group, and nowhere while all are closed',async()=>{
 const p=await page(),said=()=>p.doc.querySelectorAll('.tf-meaning');
 const group=id=>p.$(id),turn=(id,open)=>{group(id).open=open;group(id).dispatchEvent(p.event('toggle'));};
 try{
  const [first,second]=p.doc.querySelectorAll('.tf-group').filter(g=>g.querySelector('.tf-kihap')).map(g=>g.id);
  assert.equal(said().length,0,'all groups are closed');
  turn(second,true);assert.deepEqual(said().map(e=>e.closest('.tf-group').id),[second]);
  turn(first,true);assert.deepEqual(said().map(e=>e.closest('.tf-group').id),[first],'once, at the first');
  turn(first,false);assert.deepEqual(said().map(e=>e.closest('.tf-group').id),[second]);
  await p.type('roundhouse');assert.equal(said().length,1);assert.equal(said()[0].closest('[hidden]'),null);assert.equal(said()[0].closest('.tf-group').open,true);
 }finally{p.done();}
});
