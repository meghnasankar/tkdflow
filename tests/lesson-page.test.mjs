/* The 23 lesson pages around the animation: the parts they share, the way on to the next form, and what a visitor is told when
   something is missing (JavaScript, a file, the voice, 3D). The real page modules run in the small DOM of the other tests; only the
   WebGL view, the referee arena and the account widgets are replaced. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {manifest,neighbors,renderPage} from '../scripts/sync-layout.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {titleOf} from '../js/lib/form-name.js';
import {createScreenLock} from '../js/lib/screen-lock.js';
import {createAvatar} from '../js/animation/avatar.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')),css=read('css/lesson.css'),styles=read('styles.css');
const main=html=>html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);

const FAKE_VIEW=`export function createLessonView(canvas,opts){const t=globalThis.__pageTest;t.opts=opts;return {draw(){},camera:null,get ready(){return false;},destroy(){}};}`;
const FAKE_ARENA=`export function createArena(canvas,opts){globalThis.__pageTest.arena=opts;return {state:{},load(){},setRate(){},pause(){},play(){},replay(){},seek(){},setView(){}};}`;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake(${JSON.stringify(FAKE_VIEW)});
 if(/referee\\/arena\\.js$/.test(s))return fake(${JSON.stringify(FAKE_ARENA)});
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(){} export function mountLessonHelp(){}');
 return next(s,c);}`));

const koryo=createFormMotion(JSON.parse(read('data/lessons/koryo.json')));
/** A mounted lesson. The voice is a sound element that has nothing to play until `arrive()`. */
async function lesson({id='koryo',wide=false}={}){
 const env=installDom({url:`https://tkdflow.com/${id}.html`});if(wide)env.win.matchMedia=q=>({matches:/min-width: 1200px/.test(q),addEventListener(){}});parseInto(env.doc,env.doc.body,main(read(`${id}.html`)));
 const web=globalThis.fetch;globalThis.fetch=async url=>({ok:true,status:200,text:async()=>read(String(url).slice(1))});
 // What the page still wants to do later ends with it, as when a tab is closed: showView() looks at the page a third of a second after a press.
 const clock=globalThis.setTimeout,later=new Set();globalThis.setTimeout=(work,ms,...rest)=>{const id=clock((...now)=>{later.delete(id);work(...now);},ms,...rest);later.add(id);return id;};
 Object.assign(globalThis,{requestAnimationFrame:fn=>setTimeout(()=>fn(performance.now()),4),cancelAnimationFrame:clearTimeout,HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});env.win.scrollTo=()=>{};
 for(const name of ['lesson-audio','lesson-effects']){const el=env.doc.getElementById(name);let from=0,since=0;
  Object.defineProperty(el,'currentTime',{configurable:true,get:()=>from+(el.paused||el.readyState<3?0:(performance.now()-since)/1000),set(v){from=v;since=performance.now();}});
  Object.assign(el,{readyState:0,playbackRate:1,paused:true,ended:false,seeking:false,muted:false,duration:NaN,load(){},play(){since=performance.now();el.paused=false;return Promise.resolve();},pause(){el.paused=true;}});}
 const t=globalThis.__pageTest={},{mountLesson}=await import(`../js/pages/lesson-player.js?page=${Math.random()}`);
 await mountLesson({POSES:koryo.POSES,LESSON:koryo.LESSON,MOTION:koryo});assert.ok(await until(()=>Boolean(t.opts)),'the view is made a moment after the page');
 const $=i=>env.doc.getElementById(i),click=el=>el.dispatchEvent(env.event('click',{bubbles:true})),time=()=>Number($('lesson-progress').value);
 return {env,t,$,click,time,playing:()=>$('lesson-canvas').dataset.playing==='true',
  seek(v){const s=$('lesson-progress');s.value=String(v);s.dispatchEvent(env.event('input',{bubbles:true}));},
  arrive(){const a=$('lesson-audio');a.currentTime=a.currentTime;a.readyState=4;},
  async stop(){if($('lesson-canvas').dataset.playing==='true')click($('btn-play'));await new Promise(r=>setTimeout(r,30));await settle(2);globalThis.setTimeout=clock;later.forEach(clearTimeout);globalThis.fetch=web;env.restore();}};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(ok,ms=4000)=>{const end=Date.now()+ms;while(!ok()){if(Date.now()>end)return false;await wait(5);}return true;};

/* ── shared parts ── */
test('the player, the pose list’s top, the help section and the links to other forms come from layout/, and a page that is out of date is noticed',()=>{
 for(const f of forms){
  const page=manifest.pages.find(p=>p.file===f.lessonUrl),html=read(f.lessonUrl);
  assert.equal(renderPage(page,html),html,`${f.lessonUrl} is in sync`);
  for(const [part,text] of [['player','Zoom in'],['poses','All movements'],['more','Choose another form'],['help','Help with this lesson']]){
   const from=html.indexOf(`<!-- layout:lesson-${part} -->`),to=html.indexOf(`<!-- /layout:lesson-${part} -->`);assert.ok(from>0&&to>from,`${f.lessonUrl}: ${part}`);
   const old=html.slice(0,from)+html.slice(from,to).replace(text,'Old text')+html.slice(to);
   assert.notEqual(old,html);assert.equal(renderPage(page,old),html,`${f.lessonUrl}: an old ${part} is replaced`);
  }
  assert.doesNotMatch(html,/\{\{/);assert.ok(html.includes(`href="/${f.lessonUrl}?pose=1#player"`));
 }
 assert.throws(()=>renderPage(manifest.pages.find(p=>p.file==='koryo.html'),read('koryo.html').replace('<!-- layout:lesson-player -->','')),/lesson-player/);
});

/* ── the floor pattern ── */
test('the floor pattern is drawn when it is opened, follows the lesson, and a press on a number goes to its pose',async()=>{
 const l=await lesson(),box=l.$('lesson-floor'),map=()=>l.$('lesson-floor-map').querySelector('.floor-map'),now=()=>[...map().querySelectorAll('[aria-current="step"]')].map(g=>g.getAttribute('aria-label'));
 assert.equal(box.tagName,'DETAILS');assert.ok(!box.hasAttribute('open'),'closed at first');
 l.click(l.$('btn-next'));await settle(4);assert.equal(map(),null,'nothing is drawn for a visitor who does not open it');
 box.open=true;box.dispatchEvent(l.env.event('toggle'));assert.ok(await until(()=>map()));assert.deepEqual(now(),['Movement 1'],'at the pose the lesson is on');
 l.click(l.$('btn-last'));assert.deepEqual(now(),[]);
 l.click([...map().querySelectorAll('[role="button"]')].find(g=>g.getAttribute('aria-label')==='Movement 15'));assert.match(l.$('move-counter').textContent,/^Movement 15 of 30\b/);assert.deepEqual(now(),['Movement 15']);
 for(const part of [.3,.55,.8]){l.seek(Number(l.$('lesson-progress').max)*part);assert.ok(now().length);assert.match(l.$('move-counter').textContent,new RegExp(`^${now()[0]} of 30\\b`),'also when the time moves');}
 await l.stop();
});

test('Study view leaves the floor pattern as it is, and gives it room of its own only on a big screen',async()=>{
 const l=await lesson(),box=l.$('lesson-floor'),study=()=>l.click(l.$('study-view'));
 for(const open of [false,true]){box.open=open;study();assert.equal(box.open,open);study();assert.equal(box.open,open);}
 await l.stop();
 const css=read('css/lesson.css').replace(/\/\*[^]*?\*\//g,'');assert.match(css,/\n\.lesson-study \.lesson-floor \{ display: none; \}/);
 const big=css.slice(css.indexOf('@media (min-width: 960px) and (min-height: 561px) and (orientation: landscape) {\n  .lesson-study .lesson-floor'));
 assert.match(big,/^[^}]*\{ display: block; position: absolute;/,'closed, a sign over the corner of the picture');
 assert.match(big,/:has\(> \.lesson-floor\[open\]\) \{ display: grid; grid-template-columns: max\(300px, 23vw\) minmax\(0, 1fr\);/);
 assert.match(big,/> \.player-region \{ grid-area: 1 \/ 2; --u: 1px; --u: clamp\(1px, min\(\.0563vw, \.13vh\), 3px\); \}/,'the letters go by what is left: .0732 of 77 %');
});

/* ── the next form ── */
test('every lesson leads to the form before and after it in its own style, in the page itself, twice',()=>{
 const chains={wt:[],itf:[],ata:[]};for(const f of forms)chains[f.category].push(f);
 for(const [style,chain] of Object.entries(chains))chain.forEach((f,i)=>{
  assert.deepEqual(neighbors(f),{previous:chain[i-1]||null,next:chain[i+1]||null});
  const html=main(read(f.lessonUrl)),lists=[...html.matchAll(/<ul class="lesson-neighbors">([^]*?)<\/ul>/g)].map(m=>m[1]);
  assert.equal(lists.length,2,f.id);assert.ok(html.indexOf('lesson-neighbors')<html.indexOf('id="lesson-help"')&&html.lastIndexOf('lesson-neighbors')>html.indexOf('id="lesson-help"'),'in the references box and at the end');
  for(const list of lists){
   const links=[...list.matchAll(/<a (?:rel="(\w+)" )?href="([^"]+)">(?:<span>([^<]+)<\/span> )?([^<]+)<\/a>/g)].map(m=>[m[1],m[2],m[3],m[4]]);
   assert.deepEqual(links,[chain[i-1]&&['prev','/'+chain[i-1].lessonUrl,'Previous form:',titleOf(chain[i-1])],chain[i+1]&&['next','/'+chain[i+1].lessonUrl,'Next form:',titleOf(chain[i+1])],[undefined,`/forms.html?org=${style}`,undefined,'Choose another form']].filter(Boolean),f.id);
  }
  assert.ok(html.includes(`id="lesson-offer" href="${chain[i+1]?`/${chain[i+1].lessonUrl}#player`:`/forms.html?org=${style}`}" hidden`),`${f.id}: the offer in the player`);
  assert.doesNotMatch(html,/href="\/forms\.html">Choose/);
 });
 assert.match(css,/@media \(max-width: 900px\) \{ \.lesson-end \.lesson-neighbors a \{ padding-left: 11px; padding-right: 11px; \} \}/,'on a phone held sideways the longest names fit into one row');
 assert.match(css,/\.info-section a, \.lesson-neighbors a \{ color: var\(--red-dark\); font-weight: 600; text-decoration: underline;/,'links look like links');
});

test('when the lesson has played to its end the next form is offered, said once, and taken away by whatever comes next',async()=>{
 const p=await lesson();
 try{
  p.t.opts.onReady();p.click(p.$('voice-toggle'));const offer=p.$('lesson-offer'),said=[];const status=p.$('replay-status');
  assert.equal(offer.hidden,true);p.click(p.$('btn-last'));assert.equal(offer.hidden,true,'jumping to the last pose is not finishing');
  const finish=async()=>{p.seek(koryo.DURATION);p.seek(Number(p.$('lesson-progress').max)-.05);p.click(p.$('btn-play'));assert.equal(offer.hidden,true,'not while it plays');assert.ok(await until(()=>!p.playing()));};
  await finish();assert.equal(offer.hidden,false);said.push(status.textContent);assert.equal(said[0],'End of the form. Next form: Keumgang.');assert.equal(offer.getAttribute('href'),'/keumgang.html#player');
  const speed=p.$('speed');speed.value='0.5';speed.dispatchEvent(p.env.event('change',{bubbles:true}));assert.equal(offer.hidden,false,'another speed changes nothing');
  offer.focus();p.click(p.$('btn-play'));assert.equal(offer.hidden,true);assert.equal(p.env.doc.activeElement,p.$('btn-play'),'the keyboard goes on to Play/Pause');
  speed.value='2';speed.dispatchEvent(p.env.event('change',{bubbles:true}));await finish();assert.equal(offer.hidden,false);p.click(p.$('btn-prev'));assert.equal(offer.hidden,true);assert.equal(status.textContent,'');
 }finally{await p.stop();}
 const rule=css.match(/\n\.lesson-offer \{([^]*?)\}/)[1];assert.match(rule,/position: absolute; top: 8px; right: 8px; max-width: calc\(50% - 38px\); min-height: 44px;/,'in a corner of the view: nothing moves, and the middle stays free');
});

test('without the performer nothing is laid over the message that says so, and nothing is announced that is not there',async()=>{
 const p=await lesson();
 try{
  p.t.opts.onError({lost:true});p.click(p.$('voice-toggle'));p.seek(Number(p.$('lesson-progress').max)-.05);p.click(p.$('btn-play'));
  assert.ok(await until(()=>/^End of the form/.test(p.$('replay-status').textContent)));
  assert.equal(p.$('character-loading').hidden,false);assert.equal(p.$('lesson-offer').hidden,true);assert.equal(p.$('replay-status').textContent,'End of the form.');
 }finally{await p.stop();}
});

test('with letters at 200 % a form’s name in the player stays in whole words, and "Go on without it" grows with its line',()=>{
 const size=(selector,root,parent,narrow)=>{   // px, for the letter sizes used in these rules; the last matching rule wins
  const all=[...css.matchAll(/(?:@media \(max-width: (\d+)px\) \{ )?(\.lesson-(?:offer|waiting)[\w -]*) \{([^}]*)\}/g)].filter(m=>m[2]===selector&&(!m[1]||narrow<=m[1])&&/font-size:/.test(m[3]));
  const value=all.at(-1)?.[3].match(/font-size: ([^;]+);/)[1]??'13.33px';
  return Math.min(...value.replace(/^min\(|\)$/g,'').split(', ').map(v=>parseFloat(v)*(v.endsWith('rem')?root:v.endsWith('em')?parent:1)));
 };
 const name=root=>size('.lesson-offer-name',root,size('.lesson-offer',root,root,320),320);
 // On a 320 px phone the view is 286 px wide, the link half of that less 38 px, with 10 px of padding on each side.
 // "Keumgang", the longest word of all names, is just under 5 times as wide as its letters are high.
 const room=286/2-38-20;
 assert.ok(5*name(32)<=room,`${(5*name(32)).toFixed(0)} px of letters in ${room} px`);
 assert.ok(name(32)>=name(16)*1.15,'they do grow');assert.ok(Math.abs(name(16)-.86*16)<.01,'and are as large as before at the normal size');
 assert.equal(size('.lesson-waiting button',32,32,320),2*size('.lesson-waiting button',16,16,320));
});

test('with large letters the player’s buttons keep their words whole, and none runs out of the card',()=>{
 // Looked at in the browser at 320, 390, 430 and 1024 px with letters at 200 %; here: the rules that do it. A button may shrink to its longest word, not further, and what no longer fits goes on to the next row.
 const rule=s=>css.split('\n').filter(l=>l.startsWith(s+' {')).join(' ');
 for(const row of ['.lesson-actions','.lesson-focus-switch'])assert.match(rule(row),/flex-wrap: wrap/,row);
 for(const word of ['.lesson-actions button','.lesson-focus-switch button'])assert.match(rule(word),/min-width: min-content/,word);
 assert.match(rule('.lesson-camera-pad'),/minmax\(min-content,1\.5fr\)/,'Reset');
 assert.match(rule('.lesson-camera-pad button'),/font-size: min\(1\.05rem, 22px\)/,'a sign does not outgrow its button');
 const phone=css.slice(css.indexOf('@media (max-width: 480px) {\n  body:not(.lesson-study) .lesson-camera-pad {'));
 assert.match(phone,/^@media \(max-width: 480px\) \{\n[^\n]*\.lesson-camera-pad \{ grid-template-columns: repeat\(6,minmax\(0,1fr\)\); \}\n[^\n]*button:nth-child\(n\+7\) \{ grid-column: span 2; \}\n\}/,'on a phone the six signs stand in a row, and “Always behind her” has twice the room of a sign');
 assert.deepEqual([...read('layout/lesson-player.html').matchAll(/<button type="button" data-camera="([^"]+)"/g)].map(m=>m[1]).slice(6),['reset','behind','behind-her'],'the last three are the ones with words');
 // Full screen has the same row, with “Voice” in it: a grid of three there cut “Leave full screen” off at 320 px.
 for(const own of css.split('\n').filter(l=>/\.lesson-study \.lesson-actions(?: button)? \{/.test(l)))assert.doesNotMatch(own,/display: grid|nowrap|min-width: 0/,own);
 // The time line: 54 px were left of it at 320 px. It keeps 7 rem, or the time goes below it; the time has room for “289.99 / 290.12 s” (13.54 ch as drawn) from the start, so that the line keeps its length while it plays.
 assert.match(rule('body:not(.lesson-study) .progress-wrap'),/flex-wrap: wrap/);assert.match(rule('body:not(.lesson-study) .progress-line'),/flex-basis: 7rem/);
 assert.ok(Number(/min-width: ([\d.]+)ch/.exec(rule('.lesson-clock'))?.[1])>=13.54);
});
test('the links above and below the poses stand one to a line, with no dot left hanging',async()=>{
 const p=await lesson();try{const lines=p.env.doc.querySelectorAll('.move-panel-link');assert.equal(lines.length,6);for(const line of lines){assert.equal(line.querySelectorAll('a').length,1);assert.equal(line.textContent,line.querySelector('a').textContent);}}finally{await p.stop();}
});

/* ── without JavaScript ── */
test('without JavaScript a lesson says so, leads to its text version and says nothing about loading',()=>{
 for(const f of forms){
  const note=read(f.lessonUrl).match(/<noscript>([^]*?)<\/noscript>/)[1];
  assert.match(note,/JavaScript is off in this browser/);assert.ok(note.includes(`href="/companions/${f.id}.html"`)&&existsSync(new URL(`../companions/${f.id}.html`,import.meta.url)),f.id);
  assert.ok(note.includes('<link rel="stylesheet" href="/css/lesson-noscript.css">'));assert.doesNotMatch(note,/style=|<style/,'the security policy allows no inline style');
 }
 const env=installDom({url:'https://tkdflow.com/koryo.html'});
 try{
  parseInto(env.doc,env.doc.body,main(read('koryo.html')));
  const gone=read('css/lesson-noscript.css').match(/\n([^\n{]+)\{ display: none; \}/)[1].trim();
  const loading=env.doc.querySelectorAll('#main p, #main output').filter(e=>/^\s*Loading/.test(e.textContent));assert.ok(loading.length>=2);
  for(const e of loading)assert.ok(gone.split(', ').some(s=>e.closest(s)),`${e.id} is hidden`);
  assert.ok(!gone.split(', ').some(s=>env.doc.querySelector('.lesson-noscript').closest(s)),'the note itself is not');
  // In a low window css/lesson.css gives the player a display of its own, with more in its selector: the dead buttons came back there.
  const shown=[...read('css/lesson.css').matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([,names,body])=>/(^|;)\s*display:/.test(body)&&names.split(',').some(name=>/\.player-region\s*$/.test(name)));
  assert.ok(shown.length>=1);for(const [,names,body] of shown)assert.doesNotMatch(body,/!important/,names.trim());
  assert.match(read('css/lesson-noscript.css'),/\n\.player-region \{ display: none !important; \}/);
 }finally{env.restore();}
});

/* ── files that did not arrive, and browsers without 3D ── */
test('the performer reports a lost file as lost, and any other failure as something else',async()=>{
 const image=globalThis.Image,doc=globalThis.document;
 const reason=()=>new Promise((resolve,reject)=>createAvatar({onReady:()=>reject(Error('ready')),onError:resolve,load:async()=>({ok:false,status:504})}));
 try{
  globalThis.Image=class{set src(v){setTimeout(()=>this.onerror({type:'error'}));}};assert.equal((await reason()).lost,true);
  globalThis.Image=class{set src(v){setTimeout(()=>this.onload());}};globalThis.document={createElement(){throw Error('no canvas');}};assert.notEqual((await reason()).lost,true,'the pictures came, the browser could not use them');
 }finally{globalThis.Image=image;globalThis.document=doc;}
});

test('a lesson whose performer was lost says so and offers a reload; a browser without 3D keeps its own words',async()=>{
 for(const [what,reason] of [['lost',{lost:true}],['no 3D',undefined],['no 3D',Error('Error creating WebGL context.')]]){
  const p=await lesson();
  try{
   p.t.opts.onError(reason);const line=p.$('character-loading'),fallback=p.$('lesson-fallback');
   assert.equal(p.$('lesson-canvas').hidden,true);assert.equal(p.$('btn-play').disabled,false,'the captions still play');assert.equal(p.$('lesson-start').hidden,true);
   if(what==='lost'){assert.equal(line.hidden,false);assert.equal(line.textContent,'The performer did not download. You can still read every movement below.Reload the page');assert.ok(line.classList.contains('load-failed'),'which shows the link');assert.equal(line.getAttribute('role'),'status');assert.equal(fallback.hidden,true);}
   else{assert.equal(line.hidden,true);assert.equal(fallback.hidden,false);assert.equal(fallback.textContent,'The 3D view could not load in this browser. The descriptions, the list of movements and their links are still available.');}
  }finally{await p.stop();}
 }
});

test('a lesson whose own data was lost offers a reload as well',async()=>{
 const env=installDom({url:'https://tkdflow.com/koryo.html'}),web=globalThis.fetch;parseInto(env.doc,env.doc.body,main(read('koryo.html')));env.doc.body.dataset.formId='koryo';
 try{
  const floor=()=>env.doc.getElementById('lesson-floor-map').textContent;assert.match(floor(),/^Loading the floor pattern…/);
  globalThis.fetch=async()=>{throw new TypeError('Failed to fetch');};await import(`../js/pages/form-lesson.js?page=${Math.random()}`);await settle(5);
  const line=env.doc.getElementById('character-loading');assert.equal(line.textContent,'Part of this lesson did not download.Reload the page');assert.ok(env.doc.getElementById('player-region').classList.contains('no-view'),'the box grows with the message');assert.ok(line.classList.contains('load-failed'));
  assert.equal(env.doc.getElementById('lesson-fallback').hidden,true);assert.deepEqual(env.doc.querySelectorAll('.lesson-controls button, .lesson-more button, .lesson-more select').filter(e=>!e.disabled).map(e=>e.id),[],'every playback button is off');
  assert.equal(floor(),'The floor pattern did not load. See it in the text version');assert.equal(env.doc.querySelector('#lesson-floor-map a').getAttribute('href'),'/companions/koryo.html#cp-floor-title');
 }finally{globalThis.fetch=web;env.restore();}
});

test('referee practice: lost fighters offer a reload, any other failure keeps its words, and the text to answer from opens',async()=>{
 for(const lost of [true,false]){
  const env=installDom({url:'https://tkdflow.com/referee.html'});
  try{
   parseInto(env.doc,env.doc.body,main(read('referee.html')));const t=globalThis.__pageTest={};globalThis.history??=env.win.history;
   await import(`../js/pages/referee.js?page=${Math.random()}`);
   const reason=lost?{lost:true}:Error('no');t.arena.onError(reason);t.arena.onError(reason);   // once for each fighter
   const line=env.doc.getElementById('rf-status');
   assert.equal(line.textContent,lost?'The 3D fighters did not download. The text below is enough to answer.Reload the page':'The 3D fighters could not load. The description below has everything needed to answer.');
   assert.equal(line.classList.contains('load-failed'),lost);assert.equal(!!line.querySelector('.load-late a'),lost);assert.equal(env.doc.getElementById('rf-steps-box').open,true);
  }finally{env.restore();}
 }
});

/* ── the voice is late ── */
test('while the voice loads, a line says so after a second, once, and the lesson can go on without it',async()=>{
 const p=await lesson();let watch;
 try{
  p.t.opts.onReady();const note=p.$('voice-waiting'),status=p.$('voice-status'),shown=[],from=performance.now();let said=0,last='';
  watch=setInterval(()=>{shown.push([performance.now()-from,!note.hidden]);if(status.textContent!==last){last=status.textContent;if(last)said++;}},5);
  p.click(p.$('btn-start'));assert.ok(await until(()=>!note.hidden));await wait(300);
  assert.ok(shown.find(s=>s[1])[0]>=950,`shown after ${shown.find(s=>s[1])[0].toFixed(0)} ms`);assert.equal(p.time(),0,'the figure waits');assert.equal(status.textContent,'Loading the voice. You can go on without it.');
  const go=p.$('btn-without-voice');go.focus();p.click(go);assert.ok(await until(()=>p.time()>0),'it goes on');
  assert.equal(note.hidden,true);assert.equal(p.playing(),true);assert.equal(said,1,'heard once');assert.equal(status.textContent,'');
  assert.equal(p.$('voice-toggle').textContent,'Voice: off');assert.equal(p.$('voice-toggle').disabled,false,'and can be switched on again');assert.equal(p.env.doc.activeElement,p.$('btn-play'));
  p.arrive();p.click(p.$('voice-toggle'));assert.equal(p.$('voice-toggle').textContent,'Voice: on');await wait(1200);assert.equal(note.hidden,true);
 }finally{clearInterval(watch);await p.stop();}
});

test('the line goes away when the voice arrives or the lesson is paused, and never shows on a normal start',async()=>{
 const p=await lesson();let watch;
 try{
  p.t.opts.onReady();const note=p.$('voice-waiting');let seen=0;watch=setInterval(()=>{if(!note.hidden)seen++;},4);
  p.click(p.$('btn-start'));await wait(500);p.arrive();await wait(900);assert.equal(seen,0,'half a second is no reason to say anything');assert.ok(p.time()>0);
  p.$('lesson-audio').readyState=1;assert.ok(await until(()=>!note.hidden),'it ran dry on the way');p.click(p.$('btn-play'));assert.ok(await until(()=>note.hidden),'paused');
  p.click(p.$('btn-play'));assert.ok(await until(()=>!note.hidden));p.arrive();assert.ok(await until(()=>note.hidden),'arrived');assert.equal(p.$('voice-status').textContent,'');
 }finally{clearInterval(watch);await p.stop();}
});

/* ── the phone's screen stays on ── */
function fakeLocks({refuse=false,slow=0}={}){
 const log=[];return {log,async request(kind){log.push(`ask ${kind}`);if(slow)await wait(slow);if(refuse)throw new DOMException('no','NotAllowedError');
  const heard=[],lock={addEventListener:(type,fn)=>heard.push(fn),async release(){log.push('back');heard.forEach(fn=>fn());},lost(){heard.forEach(fn=>fn());}};this.last=lock;return lock;}};
}
test('the screen lock is asked for on play and given back on pause; a refusal or an old browser changes nothing',async()=>{
 const w=fakeLocks(),s=createScreenLock({wakeLock:w});
 s.hold(false);s.hold(true);s.hold(true);await wait(1);assert.deepEqual(w.log,['ask screen']);s.hold(false);s.hold(false);await wait(1);assert.deepEqual(w.log,['ask screen','back']);
 s.hold(true);await wait(1);w.last.lost();s.hold(true);assert.equal(w.log.length,3,'the browser took it back: no asking in a loop');s.hold(false);s.hold(true);await wait(1);assert.equal(w.log.length,4,'asked again when playing goes on');
 const late=fakeLocks({slow:20}),q=createScreenLock({wakeLock:late});q.hold(true);q.hold(false);await wait(40);assert.deepEqual(late.log,['ask screen','back'],'paused before the browser had answered');
 const no=fakeLocks({refuse:true}),r=createScreenLock({wakeLock:no});r.hold(true);await wait(1);r.hold(false);r.hold(true);await wait(1);assert.deepEqual(no.log,['ask screen','ask screen']);
 const none=createScreenLock({wakeLock:undefined});none.hold(true);none.hold(false);
 assert.doesNotMatch(read('vercel.json').match(/"Permissions-Policy", "value": "([^"]+)"/)[1],/screen-wake-lock/,'the site’s own policy leaves it to the page');
});

test('a lesson holds the lock while it plays: until pause, the end or a hidden page',async()=>{
 const own=Object.getOwnPropertyDescriptor(globalThis,'navigator'),w=fakeLocks(),p=await (async()=>{Object.defineProperty(globalThis,'navigator',{configurable:true,value:{wakeLock:w}});return lesson();})();
 try{
  p.t.opts.onReady();p.click(p.$('voice-toggle'));await wait(20);assert.deepEqual(w.log,[],'not before it plays');
  const turn=async(stop,what)=>{w.log.length=0;p.click(p.$('btn-play'));await wait(60);assert.deepEqual(w.log,['ask screen'],what);await stop();assert.equal(await until(()=>w.log.length>1),true,what);assert.deepEqual(w.log,['ask screen','back'],what);};
  await turn(()=>p.click(p.$('btn-play')),'pause');
  await turn(()=>{p.env.doc.visibilityState='hidden';p.env.doc.dispatchEvent(p.env.event('visibilitychange'));p.env.doc.visibilityState='visible';},'the page is hidden');
  p.seek(Number(p.$('lesson-progress').max)-.3);await turn(()=>{},'the end');
 }finally{await p.stop();if(own)Object.defineProperty(globalThis,'navigator',own);else delete globalThis.navigator;}
});

/* ── signs, focus and layout ── */
test('no sign of a lesson can turn into a colored picture on an iPhone',()=>{
 const picture=/\p{Extended_Pictographic}(?!\uFE0E)/u;
 for(const f of forms)assert.doesNotMatch(main(read(f.lessonUrl)),picture,f.id);
 assert.doesNotMatch(read('js/pages/lesson-player.js'),picture);
 assert.match('⏮⏸▶',picture,'the check knows the old signs');
});

test('the direction arrows of the pose list are drawn as text',async()=>{
 const p=await lesson();try{const arrows=p.env.doc.querySelectorAll('.move-row-dir').map(e=>e.textContent);assert.ok(arrows.length>40&&arrows.every(a=>/^.\uFE0E$/u.test(a)),arrows.join(' '));}finally{await p.stop();}
});

test('a finger that scrolls the page from the slider leaves the lesson where it was; a finger that moves the slider moves it',async()=>{
 const p=await lesson(),slider=p.$('lesson-progress'),touch=(type,pointerType='touch')=>slider.dispatchEvent(Object.assign(p.env.event(type,{bubbles:true}),{pointerType}));
 try{p.seek(40);const from=p.time();
 touch('pointerdown');p.seek(218);assert.equal(p.time(),218,'the slider jumps to the finger');
 touch('pointercancel');assert.equal(p.time(),from,'the browser scrolls instead');
 touch('pointerdown');p.seek(100);touch('pointerup');assert.equal(p.time(),100);
 touch('pointerdown','mouse');p.seek(120);touch('pointercancel','mouse');assert.equal(p.time(),120);
 }finally{await p.stop();}
});

test('focus stops below the sticky header, a tablet held upright has one column, and the links above the poses are indented',()=>{
 const header=parseFloat(styles.match(/\.navbar \.container \{ min-height: (\d+)px/)[1])+1,ring=6;
 const [,kinds,margin]=css.match(/\nmain :is\(([^)]+)\) \{ scroll-margin-top: (\d+)px; \}/);assert.match(styles,/:where\(footer\) :where\(a\) \{ scroll-margin-top: 84px; \}/,'and on every page in the footer');
 for(const kind of ['a','button','input','select','textarea','summary','[tabindex]'])assert.ok(kinds.split(', ').includes(kind),kind);
 assert.ok(Number(margin)>=header+ring,`${margin} px for a header of ${header} px and the focus ring`);
 const plain=css.replace(/\/\*[^]*?\*\//g,''),columns=[...plain.matchAll(/(?:@media\s*\(max-width:\s*(\d+)px\)\s*\{\s*)?\.lesson-layout \{[^}]*?grid-template-columns: ?([^;]+);/g)].map(m=>[m[1]?Number(m[1]):Infinity,m[2]]);
 const at=width=>columns.filter(([upTo])=>width<=upTo).at(-1)[1];   // the last rule that applies wins
 for(const width of [320,760,761,820,960])assert.equal(at(width),'minmax(0,1fr)',`${width} px`);
 assert.match(at(961),/1\.5fr/);
 const side=(rule)=>plain.match(rule)[1];assert.equal(side(/\.move-panel-link \{ margin: \d+px (\d+)px;/),side(/\.move-row \{[^}]*padding: \d+px (\d+)px;/));
});

test('“New in this form” chooses its pose on the page; a click for a new tab stays the browser’s',async()=>{
 const p=await lesson(),link=[...p.env.doc.querySelectorAll('.form-news a')].find(a=>/pose=15#player$/.test(a.href));assert.ok(link);
 const press=init=>{const e=p.env.event('click',{bubbles:true,cancelable:true,button:0,...init});link.dispatchEvent(e);return e.defaultPrevented;};
 assert.equal(press({metaKey:true}),false);assert.equal(p.time(),0);
 assert.equal(press({}),true);assert.ok(p.time()>0);assert.match(String(p.env.win.location.search),/pose=15/);
});
