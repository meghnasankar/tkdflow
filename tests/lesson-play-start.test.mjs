/* The first-play "Play lesson" button and the playback bar under the view, on all 23 lesson pages.
   Behaviour runs the real lesson page module (Taegeuk Il Jang's own path and a general form lesson) with only
   the WebGL view and the account widgets substituted, as in lesson-camera.test.mjs. The view's readiness is
   driven by the test, so loading, failure, first play and first manual navigation are checked in order.
   No browser is involved: layout is checked from the markup order and the stylesheet's rules and numbers,
   not from rendered pixels. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import * as T1 from '../js/animation/taegeuk-1-motion.js';
import {POSES,LESSON} from '../js/lessons/taegeuk-1-data.js';
import {SETTINGS_KEY} from '../js/lib/player-settings.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json'));
const tiny={whole:{points:[[0,0,0],[.6,1.8,.4],[-.6,.4,-.5]],targetY:.9},arms:{points:[[0,1,0],[.3,1.8,.3]],targetY:1.35},feet:{points:[[0,0,0],[.4,.5,.3]],targetY:.3}};

const FAKE_VIEW=`import {createCameraRig} from ${JSON.stringify(new URL('../js/animation/camera-rig.js',import.meta.url).href)};
export function createLessonView(canvas,opts){const t=globalThis.__playTest;t.views++;const rig=createCameraRig({framing:t.framing});
 const view={draw(time){t.draws.push(time);},camera:{rig,changed(reason){opts.requestFrame();opts.onCamera(rig.state,reason);}},setView(){},get ready(){return t.ready;},destroy(){t.destroyed++;}};
 t.opts=opts;t.view=view;return view;}`;
// The study-progress widget is replaced by one that only records the player it is given (to restore a saved pose as it would).
const FAKE_WIDGETS='export function mountLessonLearning(o){globalThis.__playTest.player=o.player;} export function mountLessonHelp(){}';
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 if(/animation\\/lesson-view\\.js$/.test(s))return {url:'data:text/javascript,'+encodeURIComponent(${JSON.stringify(FAKE_VIEW)}),shortCircuit:true};
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return {url:'data:text/javascript,'+encodeURIComponent(${JSON.stringify(FAKE_WIDGETS)}),shortCircuit:true};
 return next(s,c);}`));

const general=(()=>{const id='koryo',m=createFormMotion(JSON.parse(read(`data/lessons/${id}.json`)))   /* (clean-main port: main's lessons are unbaked; there is no clearance bake / helpers/baked.mjs on main) */;return {id,POSES:m.POSES,LESSON:m.LESSON,MOTION:m};})();
const PATHS={'taegeuk-1':{POSES,LESSON,MOTION:T1},koryo:general};

/** Mount a real lesson page. `ready` is the character's state when the page wires up (normally still loading). With `sound` the page
    finds its narration data and two sound elements that play at once, in real time. */
async function page(id='taegeuk-1',{search='',ready=false,sound=false,kept=null}={}){
 const env=installDom({url:`https://tkdflow.com/${id}.html${search}`}),html=read(`${id}.html`);
 if(kept)localStorage.setItem(SETTINGS_KEY,JSON.stringify(kept));
 parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));
 Object.assign(globalThis,{requestAnimationFrame:fn=>setTimeout(()=>{fn(performance.now());globalThis.__playTest?.afterFrame?.();},0),cancelAnimationFrame:clearTimeout,HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});
 env.win.scrollTo=()=>{};
 const web=globalThis.fetch;
 if(sound){
  globalThis.fetch=async url=>({ok:true,status:200,text:async()=>read(String(url).replace(/^\//,''))});
  for(const name of ['lesson-audio','lesson-effects']){const el=env.doc.getElementById(name);let from=0,since=0;const now=()=>from+(el.paused?0:(performance.now()-since)/1000);
   Object.defineProperty(el,'currentTime',{configurable:true,get:now,set(v){from=v;since=performance.now();}});
   Object.assign(el,{readyState:4,playbackRate:1,paused:true,ended:false,seeking:false,muted:false,duration:NaN,load(){},play(){since=performance.now();el.paused=false;el.dispatchEvent(env.event('play'));return Promise.resolve();},pause(){if(el.paused)return;from=now();el.paused=true;el.dispatchEvent(env.event('pause'));}});}
 }
 const t=globalThis.__playTest={framing:tiny,ready,views:0,destroyed:0,draws:[]};
 const {mountLesson}=await import(`../js/pages/lesson-player.js?run=${Math.random()}`);
 await mountLesson(PATHS[id]);assert.ok(await until(()=>t.views===1),'the view is made a moment after the page (what the page does until then: tests/lesson-early.test.mjs)');
 const $=i=>env.doc.getElementById(i),region=$('player-region');
 const press=(k,o={})=>{const target=o.target||region,e=env.event('keydown',{key:k,bubbles:true,...o});e.target=target;target.dispatchEvent(e);return e;};
 const click=el=>el.dispatchEvent(env.event('click',{bubbles:true}));
 const load=()=>{t.ready=true;t.opts.onReady();};
 const playing=()=>$('lesson-canvas').dataset.playing==='true';
 const offered=()=>!$('lesson-start').hidden;
 const time=()=>Number($('lesson-progress').value);
 const pose=()=>env.doc.querySelectorAll('.move-row').findIndex(row=>row.getAttribute('aria-current')==='step')+1;
 const camera=()=>({...t.view.camera.rig.state});
 const stop=async()=>{if(playing())click($('btn-play'));await new Promise(r=>setTimeout(r,400));await settle(2);globalThis.fetch=web;env.restore();};   // (lets the camera announcement settle)
 return {env,t,$,region,press,click,load,playing,offered,time,pose,camera,stop};
}
const until=async(ok,ms=3000)=>{const end=Date.now()+ms;while(!ok()){if(Date.now()>end)return false;await new Promise(r=>setTimeout(r,5));}return true;};

for(const id of Object.keys(PATHS)){
 test(`${id}: "Play lesson" appears only once the character is ready, never plays by itself, and the first play removes it for good`,async()=>{
  const p=await page(id);
  try{
   assert.equal(p.offered(),false,'not offered while the character loads');
   assert.equal(p.$('character-loading').hidden,false);
   p.load();
   assert.equal(p.offered(),true,'offered once ready');assert.equal(p.$('character-loading').hidden,true);
   const start=p.$('btn-start');
   assert.equal(start.disabled,false);assert.equal(start.getAttribute('type'),'button');
   assert.equal(start.getAttribute('aria-label'),'Play lesson');assert.match(start.textContent,/Play lesson/);
   await settle(3);assert.equal(p.playing(),false,'no autoplay');assert.equal(p.time(),0);
   start.focus();p.click(start);
   assert.equal(p.playing(),true,'the button starts the lesson');assert.equal(p.offered(),false,'and goes away');
   assert.equal(p.env.doc.activeElement,p.$('btn-play'),'keyboard focus moves to the bar’s Play/Pause, not to the page');
   assert.equal(p.$('btn-play').getAttribute('aria-label'),'Pause');
   assert.ok(await until(()=>p.time()>0),'the clock runs');
   p.click(p.$('btn-play'));const paused=p.time();
   assert.equal(p.playing(),false);assert.equal(p.offered(),false,'pausing to study leaves the view uncovered');
   await settle(3);assert.equal(p.time(),paused,'the paused pose holds');
   p.click(p.$('btn-play'));assert.equal(p.playing(),true,'the bar resumes');assert.ok(await until(()=>p.time()>paused),'from where it paused');
   p.click(p.$('btn-play'));
   assert.equal(p.t.views,1,'one view for the whole visit');assert.equal(p.t.destroyed,0);
   assert.equal(p.env.doc.querySelectorAll('audio').length,2,'no extra audio engines');
  }finally{await p.stop();}
 });
}

test('the voice, a file of up to 3.5 MB: only its beginning until the lesson is used, then all of it; with the voice off nothing until it is turned on',async()=>{
 const p=await page('taegeuk-1',{sound:true});
 try{
  const voice=p.$('lesson-audio'),list=p.env.doc.querySelector('.lesson-layout');
  assert.ok(!voice.src,'not before the figure is there');p.load();
  assert.match(voice.src,/taegeuk-1\.mp3$/);assert.equal(voice.preload,'metadata');
  for(const type of ['scroll','pointerdown','touchstart'])list.dispatchEvent(p.env.event(type,{bubbles:true}));
  assert.equal(voice.preload,'metadata','a scroll is no use of the player');
  p.click(p.$('move-list').querySelector('button'));assert.equal(voice.preload,'auto','a pose was chosen: Play may come next');
 }finally{await p.stop();}
 const q=await page('taegeuk-1',{sound:true});
 try{q.load();q.click(q.$('btn-start'));assert.equal(q.$('lesson-audio').preload,'auto','Play');}finally{await q.stop();}
 const quiet=await page('taegeuk-1',{sound:true,kept:{voice:false}});
 try{
  quiet.load();assert.equal(quiet.$('voice-word').textContent,'Voice: off');assert.ok(!quiet.$('lesson-audio').src,'nobody hears it: it is not fetched');
  quiet.click(quiet.$('btn-start'));assert.ok(!quiet.$('lesson-audio').src);
  quiet.click(quiet.$('voice-toggle'));assert.match(quiet.$('lesson-audio').src,/taegeuk-1\.mp3$/);assert.equal(quiet.$('voice-word').textContent,'Voice: on');
  assert.ok(await until(()=>!quiet.$('lesson-audio').paused),'and it speaks');
 }finally{await quiet.stop();}
});

test('at the end of the form the overlay stays away: the bar offers Replay from the start, which restarts from pose 1',async()=>{
 const p=await page('taegeuk-1');
 try{
  p.load();p.click(p.$('btn-start'));p.click(p.$('btn-play'));
  const end=T1.DURATION,slider=p.$('lesson-progress');slider.value=String(end-.05);slider.dispatchEvent(p.env.event('input',{bubbles:true}));
  p.click(p.$('btn-play'));
  assert.ok(await until(()=>!p.playing()),'plays to the end and stops');
  assert.equal(p.time(),end);assert.equal(p.offered(),false);
  assert.equal(p.$('btn-play').getAttribute('aria-label'),'Replay from the start');
  p.click(p.$('btn-play'));assert.equal(p.playing(),true);assert.ok(p.time()<1,'restarted from the beginning');assert.equal(p.offered(),false);
 }finally{await p.stop();}
});

test('starting by any other control (bar Play, K, Space on the player, R replay) also removes the overlay; the start button can only start',async()=>{
 const starts={
  'bar Play':p=>p.click(p.$('btn-play')),
  'K key':p=>p.press('k'),
  'Space on the player':p=>p.press(' '),
  'R replay':p=>p.press('r')};
 for(const [how,go] of Object.entries(starts)){
  const p=await page('koryo');
  try{
   p.load();assert.equal(p.offered(),true,how);
   go(p);assert.equal(p.playing(),true,how);assert.equal(p.offered(),false,`${how}: the overlay is gone`);
   p.click(p.$('btn-start'));assert.equal(p.playing(),true,`${how}: a stray start-button click never pauses`);
  }finally{await p.stop();}
 }
});

test('picking a pose, frame or moment yourself removes the overlay for good, without playing, moving the camera or touching anything else',async()=>{
 const routes={
  'Next pose button':p=>p.click(p.$('btn-next')),
  'Last pose button':p=>p.click(p.$('btn-last')),
  'next frame button':p=>p.click(p.$('frame-next')),
  'time slider':p=>{const s=p.$('lesson-progress');s.value='3';s.dispatchEvent(p.env.event('input',{bubbles:true}));},
  'movement list':p=>p.click(p.env.doc.querySelectorAll('.move-row')[5]),
  '→ (frame)':p=>p.press('ArrowRight'),
  'Shift+→ (pose)':p=>p.press('ArrowRight',{shiftKey:true}),
  'End (last pose)':p=>p.press('End')};
 for(const [how,go] of Object.entries(routes)){
  const p=await page('koryo');
  try{
   p.load();assert.equal(p.offered(),true,how);
   const before=p.camera(),speed=p.$('speed').value;
   go(p);
   assert.equal(p.offered(),false,`${how}: removed`);assert.equal(p.playing(),false,`${how}: nothing starts`);
   assert.ok(p.time()>0,`${how}: the chosen moment is shown`);
   assert.deepEqual(p.camera(),before,`${how}: camera unchanged`);assert.equal(p.$('speed').value,speed);
   p.click(p.$('btn-play'));p.click(p.$('btn-play'));assert.equal(p.offered(),false,`${how}: still away after a later pause`);
   assert.equal(p.t.views,1);
  }finally{await p.stop();}
 }
});

test('the idle first pose keeps the overlay: speed, camera, focus and a restored study position do not remove it',async()=>{
 const p=await page('koryo');
 try{
  p.load();
  const speed=p.$('speed');speed.value='0.5';speed.dispatchEvent(p.env.event('change',{bubbles:true}));
  p.press('d');p.env.doc.querySelector('[data-lesson-focus="feet"]').dispatchEvent(p.env.event('click'));
  p.t.player.select(3,'resume');   // what the study-progress widget does on arrival with a saved position
  assert.equal(p.offered(),true,'still offered');assert.equal(p.pose(),4,'on the restored pose');assert.equal(p.playing(),false);
  const cam=p.camera();p.click(p.$('btn-start'));
  assert.equal(p.playing(),true);assert.equal(p.pose(),4,'plays on from it');
  assert.deepEqual({az:p.camera().azimuth,focus:p.camera().focus},{az:cam.azimuth,focus:'feet'},'camera and Footwork kept');
  assert.equal(speed.value,'0.5','speed kept');assert.equal(p.t.views,1,'the view was not rebuilt');
 }finally{await p.stop();}
});

test('a link to a pose after the first never shows the overlay; a link to pose 1 is the idle first pose and keeps it',async()=>{
 const p=await page('koryo',{search:'?pose=4'});
 try{
  p.load();assert.equal(p.offered(),false,'never offered on ?pose=4');assert.equal(p.pose(),4);assert.equal(p.playing(),false,'no autoplay');
 }finally{await p.stop();}
 const q=await page('taegeuk-1',{search:'?pose=1'});
 try{q.load();assert.equal(q.offered(),true,'?pose=1');}finally{await q.stop();}
});

test('keyboard: a key that picks a pose while the start button has focus moves focus to the bar’s Play, never to the page',async()=>{
 for(const [key,o] of [['ArrowRight',{}],['Home',{}],['ArrowRight',{shiftKey:true}]]){
  const p=await page('taegeuk-1');
  try{
   p.load();const start=p.$('btn-start');start.focus();
   p.press(key,{...o,target:start});
   assert.equal(p.offered(),false,`${key}: removed`);assert.equal(p.playing(),false);
   assert.equal(p.env.doc.activeElement,p.$('btn-play'),`${key}: focus on Play/Pause`);
  }finally{await p.stop();}
 }
});

test('Space and Enter on the start button are left to the browser (one activation, no double toggle); fields keep their keys; on the time slider Space plays and the arrows move a second',async()=>{
 const p=await page('taegeuk-1');
 try{
  p.load();const start=p.$('btn-start');start.focus();
  for(const key of [' ','Enter']){const e=p.press(key,{target:start});assert.equal(e.defaultPrevented,false,`${JSON.stringify(key)} not taken by the player`);}
  assert.equal(p.playing(),false,'the key itself did not toggle playback');
  p.click(start);assert.equal(p.playing(),true,'the native activation plays once');
  p.click(p.$('btn-play'));
  for(const target of [p.$('pose-url'),p.$('speed')]){
   for(const key of [' ','k']){const e=p.press(key,{target});assert.equal(e.defaultPrevented,false,`${target.id} keeps ${JSON.stringify(key)}`);}
  }
  assert.equal(p.playing(),false,'typing never toggles playback');
  const slider=p.$('lesson-progress'),at=()=>Number(slider.value),from=at();
  for(const [key,by] of [['ArrowRight',1],['ArrowUp',1],['PageUp',5],['ArrowLeft',-1],['PageDown',-5],['ArrowDown',-1]]){const was=at(),e=p.press(key,{target:slider});assert.equal(e.defaultPrevented,true);assert.ok(Math.abs(at()-was-by)<.011,`${key} moves the slider ${(at()-was).toFixed(2)} s`);}
  assert.ok(Math.abs(at()-from)<.011,'and back again');
  for(const key of ['Home','End','Tab'])assert.equal(p.press(key,{target:slider}).defaultPrevented,false,`${key} is the slider's own`);
  assert.equal(p.press(' ',{target:slider}).defaultPrevented,true);assert.equal(p.playing(),true,'Space on the slider plays');
  p.press(' ',{target:slider});assert.equal(p.playing(),false,'and pauses');
 }finally{await p.stop();}
});

test('only one red button: Play below the picture is plain as long as “Play lesson” is there or still to come, and red as soon as it is the only one',async()=>{
 const plain=p=>p.region.classList.contains('has-start');
 for(const [how,go,after] of [['Play lesson',p=>p.click(p.$('btn-start')),false],['Play',p=>p.click(p.$('btn-play')),false],['another movement',p=>p.click(p.$('btn-next')),false],['the speed',p=>p.click(p.$('btn-step')),true]]){
  const p=await page('taegeuk-1');try{assert.equal(plain(p),true,'from the start, so that it does not change its color when she is there');p.load();assert.equal(plain(p),true);go(p);assert.equal(plain(p),after,how);assert.equal(plain(p),p.offered(),how);}finally{await p.stop();}
 }
 const q=await page('taegeuk-1');try{q.t.opts.onError();assert.equal(plain(q),false,'without the 3D view');}finally{await q.stop();}
 const linked=await page('koryo',{search:'?pose=4'});try{linked.load();assert.equal(plain(linked),false,'on a link to a movement');}finally{await linked.stop();}
 for(const f of JSON.parse(read('data/forms.json')).filter(f=>f.lessonUrl))assert.match(read(f.lessonUrl),/<div class="player-region has-start" id="player-region"/,f.id);
 const rule=RULES.find(r=>r.selector==='.has-start .lesson-play'&&!r.media).body;assert.match(rule,/background: var\(--white\)/);assert.doesNotMatch(rule,/width|height|padding|margin|font|border:/,'the same place and size');
});

test('if the character or the 3D view fails, "Play lesson" is never offered, even after a late ready signal',async()=>{
 for(const order of [['error'],['ready','error'],['error','ready']]){
  const p=await page('taegeuk-1');
  try{
   for(const step of order){if(step==='ready')p.load();else p.t.opts.onError();}
   assert.equal(p.offered(),false,order.join(' then '));
   assert.equal(p.$('btn-start').disabled,true,`${order}: disabled as well as hidden`);
   assert.equal(p.$('lesson-fallback').hidden,false,'the written lesson and Try again are shown instead');
  }finally{await p.stop();}
 }
 const q=await page('koryo',{ready:true});
 try{assert.equal(q.offered(),true,'a character already ready when the page wires up is offered at once');}finally{await q.stop();}
});

test('Play and Replay move wait for the performer: nothing starts over an empty view, by button or key; with no 3D view the voice and captions still play',async()=>{
 for(const id of Object.keys(PATHS)){
  const p=await page(id);
  try{
   for(const b of ['btn-play','btn-replay-move'])assert.equal(p.$(b).disabled,true,`${id}: ${b} while the performer loads`);
   for(const go of [()=>p.press('k'),()=>p.press(' '),()=>p.press('r'),()=>p.click(p.$('btn-play')),()=>p.click(p.$('btn-replay-move'))]){go();assert.equal(p.playing(),false,id);}
   p.load();for(const b of ['btn-play','btn-replay-move'])assert.equal(p.$(b).disabled,false,`${id}: ${b} once she is there`);
   p.press('k');assert.equal(p.playing(),true);
  }finally{await p.stop();}
 }
 const q=await page('koryo');
 try{q.t.opts.onError();assert.equal(q.$('btn-play').disabled,false);q.click(q.$('btn-play'));assert.equal(q.playing(),true,'without the 3D view');}finally{await q.stop();}
});

test('the line over the view gives one number, that of the movement, as the text version and Find a technique do',async()=>{
 const p=await page('koryo');
 try{
  p.load();
  const line=n=>{p.click(p.env.doc.querySelectorAll('.move-row')[n-1]);return p.$('move-counter').textContent;};
  assert.match(line(21),/^Movement 11 of 30 \(strike\)/);
  assert.match(line(1),/^Ready\b/,'the ready position has no number');
 }finally{await p.stop();}
});

test('a slow movement says so, and for how long, in the line every view shows; the others do not',async()=>{
 const p=await page('koryo');let slow=0;
 try{
  p.load();
  general.POSES.forEach((pose,i)=>{
   p.click(p.env.doc.querySelectorAll('.move-row')[i]);const line=p.$('move-counter').textContent,said=/Slow: (about \d+ seconds)/.exec(pose.desc)?.[1];if(said)slow++;
   assert.equal(/ · Slow, (about \d+ seconds)$/.exec(line)?.[1],said,`pose ${i+1}: ${line}`);
  });
  assert.equal(slow,1,'the large circle down to the low target');
 }finally{await p.stop();}
});

test('with no voice data the line over the view still names every turn, as the voice data has them',async()=>{
 const p=await page('koryo'),cues=JSON.parse(read('data/narration/koryo.json')).cues;let turns=0;
 try{
  p.load();
  general.POSES.forEach((pose,i)=>{
   p.click(p.env.doc.querySelectorAll('.move-row')[i]);const line=p.$('move-counter').textContent,{turn}=cues[i];if(turn)turns++;
   assert.equal(/ · (Turn (?:left|right) \d+°)/.exec(line)?.[1],turn?`Turn ${turn.side} ${turn.degrees}°`:undefined,`pose ${i+1}: ${line}`);
  });
  assert.equal(p.$('voice-instruction').textContent,'','the voice data did not load');assert.ok(turns>10,`${turns} turns`);
 }finally{await p.stop();}
});

test('sound on the page: the voice is the clock, a stop from outside stops the lesson, and with the voice off the page passes over the waiting',async()=>{
 const p=await page('koryo',{sound:true});
 try{
  p.load();const voice=p.$('lesson-audio'),slider=p.$('lesson-progress'),data=JSON.parse(read('data/narration/koryo.json')),i=34,c=data.chapters[i],seek=v=>{slider.value=String(v);slider.dispatchEvent(p.env.event('input',{bubbles:true}));};
  assert.equal(p.$('voice-toggle').textContent,'Voice: on');assert.match(voice.src,/koryo\.mp3$/);
  // Compared right after each frame: between two frames a busy computer may let the voice run on for a while.
  const apart=[];p.t.afterFrame=()=>{if(!voice.paused)apart.push(Math.abs(voice.currentTime-p.time()));};
  seek(c.start+.1);p.click(p.$('btn-play'));assert.ok(await until(()=>p.time()>c.start+.2));assert.equal(voice.paused,false);
  p.t.afterFrame=null;apart.sort((x,y)=>x-y);assert.ok(apart[apart.length>>1]<.03,`the voice and the picture together (${apart[apart.length>>1]} s apart, ${apart.length} frames)`);assert.equal(p.$('voice-instruction').textContent,data.cues[i].text);
  voice.pause();assert.equal(p.playing(),false,'a headset key stops both');voice.play();assert.equal(p.playing(),true,'and starts both');
  p.click(p.$('btn-play'));assert.equal(voice.paused,true,'Pause stops the voice');
  // Voice off: from the start of the sentence the page is at the movement at once, well before that much time has gone by.
  p.click(p.$('voice-toggle'));assert.equal(p.$('voice-toggle').textContent,'Voice: off');
  const wait=c.duration-general.MOTION.CHAPTERS[i].duration*1.4;assert.ok(wait>1.5,`pose ${i+1}: a sentence ${wait.toFixed(2)} s longer than its movement`);
  seek(c.start+.01);const began=performance.now();p.click(p.$('btn-play'));assert.ok(await until(()=>p.time()>c.start+wait*.6));
  assert.ok((performance.now()-began)/1000<wait*.5,`${((performance.now()-began)/1000).toFixed(2)} s for a wait of ${wait.toFixed(2)} s`);assert.equal(p.pose(),i+1);assert.equal(voice.paused,true);
 }finally{await p.stop();}
});

test('choosing a pose in the list brings the view back when it is out of sight, and moves nothing when it can be seen',async()=>{
 const p=await page('koryo',{ready:true}),{doc,win}=p.env;
 try{
  const wrap=doc.querySelector('.canvas-wrap'),bar=doc.createElement('nav');bar.className='navbar';bar.rect={top:0,bottom:69};doc.body.append(bar);win.innerHeight=844;
  const later=ms=>new Promise(r=>setTimeout(r,ms)),tap=row=>{p.click(doc.querySelectorAll('.move-row')[row]);assert.equal(p.pose(),row+1,'the pose is chosen at once');};
  const from=async(top,row)=>{wrap.rect={top,bottom:top+360,height:360};doc.scrolls.length=0;tap(row);await later(400);return doc.scrolls.map(s=>s.element===wrap.parentNode&&s.options.block);};   // (to the box of the player: the picture itself stays below the header while its box is passed)
  assert.deepEqual(await from(-1029,9),['start'],'a phone: the view is far above the list');
  assert.deepEqual(await from(-120,10),['start'],'only 171 of its 360 px show below the header');
  assert.deepEqual(await from(-90,11),[],'more than half can be seen');
  assert.deepEqual(await from(106,12),[],'a wide screen: the view is beside the list');
  assert.deepEqual(await from(700,13),['start'],'below the screen');
  // A quick double tap: the page is still where it was when the second tap comes, and moves once.
  wrap.rect={top:-1029,bottom:-669,height:360};doc.scrolls.length=0;tap(14);await later(200);assert.equal(doc.scrolls.length,0);tap(14);await later(200);assert.equal(doc.scrolls.length,0,'the wait starts again');await later(250);assert.equal(doc.scrolls.length,1);
  doc.scrolls.length=0;wrap.rect={top:-1029,bottom:-669,height:360};for(const id of ['btn-next','btn-prev'])p.click(p.$(id));await later(400);assert.equal(doc.scrolls.length,0,'the buttons beside the view leave the page where it is');
  // The second row can stand on a low screen without the picture: what a button does is shown, and a press for one frame leaves time for the next.
  for(const id of ['btn-last','btn-first','btn-replay-move']){
   doc.scrolls.length=0;wrap.rect={top:-308,bottom:-108,height:200};p.click(p.$(id));await later(400);assert.deepEqual(doc.scrolls.map(x=>x.element===wrap.parentNode),[true],id);
   doc.scrolls.length=0;wrap.rect={top:69,bottom:315,height:246};p.click(p.$(id));await later(400);assert.equal(doc.scrolls.length,0,`${id}: the picture is in sight`);
  }
  doc.scrolls.length=0;wrap.rect={top:-308,bottom:-108,height:200};for(let i=0;i<3;i++){p.click(p.$('frame-next'));await later(400);}assert.equal(doc.scrolls.length,0,'the page waits while frames are stepped');await later(1300);assert.equal(doc.scrolls.length,1);
  // A phone held sideways, where the picture cannot stay on the screen: a press on a camera button shows what it did.
  for(const s of ['[data-lesson-focus="arms"]','[data-camera="behind"]']){
   doc.scrolls.length=0;wrap.rect={top:-308,bottom:-108,height:200};p.click(doc.querySelector(s));await later(400);assert.deepEqual(doc.scrolls.map(x=>x.element===wrap.parentNode),[true],s);
   doc.scrolls.length=0;wrap.rect={top:69,bottom:315,height:246};p.click(doc.querySelector(s));await later(400);assert.equal(doc.scrolls.length,0,`${s}: the picture is in sight`);
  }
 }finally{await p.stop();}
 const header=parseFloat(read('styles.css').match(/\.navbar \.container \{ min-height: (\d+)px/)[1]);
 assert.ok(parseFloat(css.match(/\nmain :is\([^)]*\[tabindex\]\)[^{]*\{ scroll-margin-top: (\d+)px/)[1])>header,'the view stops below the header');
});

/* ── markup and stylesheet ── */
const PRIMARY=['btn-prev','btn-play','btn-next','btn-step'],SECONDARY=['practice','range-from','range-to','speed','next-move','btn-count','btn-first','btn-last','frame-prev','frame-next','btn-replay-move','effects-toggle','btn-play-part'];
const groupOf=(html,name)=>html.match(new RegExp(`<div class="lesson-${name}"[^]*?\\n {8}</div>`))[0];
test('all 23 lesson pages: start button over the view; time and Play follow the view, then the current move, then the tools; DOM order is the visual order',async()=>{
 assert.equal(forms.length,23);
 for(const {lessonUrl:url} of forms){
  const html=read(url),region=html.slice(html.indexOf('id="player-region"'),html.indexOf('<audio'));
  const wrap=region.slice(region.indexOf('<div class="canvas-wrap">'),region.indexOf('<div class="progress-wrap">'));
  assert.match(wrap,/<div class="lesson-start" id="lesson-start" hidden>\s*<button type="button" class="lesson-start-button" id="btn-start" aria-label="Play lesson"><svg class="lesson-start-icon"[^>]*aria-hidden="true" focusable="false">[^]*?<\/svg><span class="lesson-start-label">Play lesson<\/span><\/button>\s*<\/div>/,`${url}: overlay inside the view`);
  const at=s=>{const i=region.indexOf(s);assert.ok(i>0,`${url}: ${s}`);return i;};
  const order=['<canvas id="lesson-canvas"','id="lesson-start"','<div class="progress-wrap">','<div class="lesson-controls"','<div class="move-info','<div class="lesson-more"','<div class="lesson-view-toolbar"','<div class="lesson-view-note"','<p class="player-keys"'].map(at);
  assert.deepEqual([...order].sort((a,b)=>a-b),order,`${url}: view, Play lesson, time, Play, current move, more playback, sound and camera, tips, key help`);
  assert.equal((html.match(/id="btn-start"/g)||[]).length,1);assert.equal((html.match(/lesson-play"/g)||[]).length,1,`${url}: one Play/Pause in the bar`);
  assert.doesNotMatch(html,/\bautoplay\b/,`${url}: nothing autoplays`);
  const ids=name=>[...groupOf(html,name).matchAll(/<(?:button|select) [^>]*id="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual([ids('controls'),ids('more')],[PRIMARY,SECONDARY],`${url}: the large ones and the switch first, the others below the instruction`);
  assert.match(wrap,/<button type="button" id="voice-toggle"|<button [^>]*id="voice-toggle"/,`${url}: the voice can be switched off on the picture`);
  assert.match(groupOf(html,'controls'),/id="btn-play" aria-label="Play" disabled><svg class="ctrl-sign sign-play"[^>]*aria-hidden="true"[^]*?<\/svg><svg class="ctrl-sign sign-pause"[^>]*aria-hidden="true"[^]*?<\/svg><span id="play-label">Play<\/span>/,`${url}: Play keeps its visible label, and is off until the performer is there`);
 }
 // Keyboard order on a real page: Tab reaches the voice, full screen, the start button, “Do it with me”, the time slider, then the buttons in the order they are seen.
 const env=installDom({url:'https://tkdflow.com/koryo.html'}),html=read('koryo.html');
 try{
  parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));
  const region=env.doc.getElementById('player-region');
  const tab=region.querySelectorAll('button,select,input,a').filter(e=>!e.closest('.lesson-view-toolbar, #character-loading, #voice-waiting, #voice-off, #lesson-offer, .pose-line')).map(e=>e.id);   // (From and To only show with “From … to …”, the eight of “More” when it is open; a reload link shows only while loading, and the other three only while the voice loads, while it is off from the last visit, and at the end)
  assert.deepEqual(tab.slice(0,5+PRIMARY.length+SECONDARY.length),['voice-toggle','study-view','btn-start','btn-with-me','lesson-progress',...PRIMARY,...SECONDARY]);
 }finally{env.restore();}
});

/* A small reader for this stylesheet: every rule with the media query it sits in. */
const css=read('css/lesson.css');
function rules(text){
 const out=[],stack=[];let sel='',i=0;
 for(const m of text.replace(/\/\*[^]*?\*\//g,'').matchAll(/([^{}]*)([{}])/g)){
  i++;if(m[2]==='{'){const s=m[1].trim();if(s.startsWith('@'))stack.push(s);else{sel=s;stack.push(null);}continue;}
  const top=stack.pop();if(top===null)out.push({media:stack.filter(Boolean).join(' '),selector:sel,body:m[1].trim()});
 }
 return out;
}
const RULES=rules(css),WIDE='@media(min-width:960px) and (min-height:561px) and (orientation:landscape)',SHORT='@media(min-width:560px) and (max-height:560px)',PHONE='@media(max-width:400px)';
/* On a wide screen Study view counts in --u, which is never less than 1 px: “calc(44*var(--u))” is at least 44 px. */
const atLeast=v=>parseFloat(/^calc\(([\d.]+)\*var\(--u\)\)$/.exec(v)?.[1]??v);
const prop=(r,name)=>r.body.match(new RegExp(`(?:^|;)\\s*${name}:\\s*([^;]+)`))?.[1]?.trim();

test('stylesheet: Play/Pause stays labeled and large in every layout, Study view included; nothing in the bar is visually hidden',()=>{
 const HIDES=/clip-path|clip:|width: 1px|display: none|visibility: hidden|font-size: 0|opacity: 0\b/;
 // (of Play's two signs only the one that fits is drawn)
 const signs='.lesson-play:not([aria-pressed="true"]) .sign-pause, .lesson-play[aria-pressed="true"] .sign-play';assert.equal(prop(RULES.find(r=>r.selector===signs),'display'),'none');
 // (the second Play, beside “From … to …”, is for the page alone: full screen has one that is never far)
 const second='.lesson-play-part[hidden], .lesson-study .lesson-play-part';
 for(const r of RULES.filter(r=>r.selector!==signs&&r.selector!==second&&!/\[hidden\]$/.test(r.selector)&&/play-label|lesson-play|replay-label|speed-label|#btn-|#frame-/.test(r.selector)))
  assert.doesNotMatch(r.body,HIDES,`${r.media||'all'} ${r.selector}: never visually hidden`);
 const playHeights=RULES.filter(r=>/(^|[ ,])\.lesson-play( |,|$)/.test(r.selector)&&prop(r,'height')).map(r=>[r.media||'all',atLeast(prop(r,'height'))]);
 assert.ok(playHeights.some(([m])=>m===SHORT),'short landscape Study sets its own Play height');
 for(const [m,h] of playHeights)assert.ok(h>=44,`${m}: Play is ${h}px tall`);
 assert.match(css,/\.lesson-play \{ border-radius: 999px; width: auto; min-width: 132px; height: 52px;/,'the shared large Play');
});

test('stylesheet: every playback target is at least 44 × 44 px; only short landscape Study compacts the secondary controls',()=>{
 const target=/\.lesson-ctrl|\.lesson-play|\.speed-select|#btn-|#frame-/;
 const primary=/\.lesson-play|#btn-prev|#btn-next|#btn-play/;
 let checked=0;
 for(const r of RULES.filter(r=>target.test(r.selector)&&!/:hover|:disabled/.test(r.selector))){
  for(const name of ['width','height','min-width','min-height']){
   const v=prop(r,name);if(!v||!/^\d+(\.\d+)?px$|var\(--u\)/.test(v))continue;checked++;
   const px=atLeast(v),secondaryOnly=!primary.test(r.selector)&&!/(^|[ ,])\.lesson-ctrl( |,|$)/.test(r.selector);
   const min=r.media===SHORT&&secondaryOnly?36:44;
   assert.ok(px>=min,`${r.media||'all'} ${r.selector} ${name}: ${px}px (at least ${min})`);
  }
 }
 assert.ok(checked>=8,'the sizes were actually read');
 assert.doesNotMatch(css,/\.lesson-ctrl:not\(\.lesson-play\)[^{]*\{[^}]*width: 40px/,'no 40 px phone squeeze');
});

test('stylesheet: two groups of buttons; their rows fit a 320 px phone with 44 px targets, in the page and in Study view',()=>{
 const styles=read('styles.css'),phonePad=parseFloat(styles.match(/@media \(max-width: 480px\) \{[^]*?\.container \{ padding: 0 (\d+)px; \}/)[1]);
 const bar=RULES.find(r=>r.selector==='.lesson-controls, .lesson-more'),pad=s=>parseFloat(prop(RULES.find(r=>r.selector===s&&!r.media),'padding').split(' ')[1]),barPad=12,gap=parseFloat(prop(bar,'gap').split(' ')[1]);
 assert.deepEqual([pad('.lesson-controls'),pad('.lesson-more')],[barPad,barPad]);assert.match(css,/\.lesson-controls, \.lesson-more \{ display: flex; align-items: center; justify-content: center; flex-wrap: wrap;/,'a wrapping, centered flex row');
 // The order of Tab is the order on the screen: only a low window moves something, and only the instruction, which holds no button.
 const onItsSide='@media (max-height: 33.74em) and (max-height: 539px) and (min-width: 20em), (max-height: 33.74em) and (max-height: 539px) and (orientation: landscape)',inPage='body:not(.lesson-study) .player-region >';
 assert.deepEqual(RULES.filter(r=>/(^|[;\s])order:|-reverse/.test(r.body)).map(r=>[r.media,r.selector]),[[onItsSide,`${inPage} .move-info`],[onItsSide,`${inPage} .lesson-more ~ *`]]);
 assert.doesNotMatch(read('layout/lesson-player.html').split('id="move-info"')[1].split('</div>')[0],/<(a|button|input|select)\b/);
 const ctrl=44,at=(s,media)=>RULES.find(r=>r.selector===s&&(media?r.media===media:!r.media)),W=(r,name)=>parseFloat(prop(r,name));
 const pageWidth=w=>w-2*phonePad-2-2*barPad;               // container padding, card border, bar padding
 const studyWidth=w=>w-2*8-2-2*10;                          // Study card inset 8 px on phones, bar padding 10 px
 // Previous | Play | Next | One move at a time stand in one row on every phone. “Next move” is 82 px of letters, beside a sign, a gap and the padding; at 320 px it stands on two lines (39 px).
 const play=RULES.find(r=>r.selector==='.lesson-play'&&!r.media&&prop(r,'min-width')),small=at('.lesson-controls > .lesson-play','@media (max-width: 359px)'),step=W(at('.lesson-step'),'min-width'),near=W(at('.lesson-controls','@media (max-width: 389px)'),'column-gap');
 assert.ok(W(play,'min-width')>=82+14+W(play,'gap')+2*9+3,'room for the longest word on Play, so that nothing beside it moves when it changes');assert.ok(W(small,'min-width')>=39+14+W(small,'gap')+2*6+3);
 assert.match(at('#play-label','@media (max-width: 359px)').body,/max-width: 3\.1rem/);
 for(const [w,size,space] of [[320,W(small,'min-width'),near],[360,W(play,'min-width'),near],[390,W(play,'min-width'),gap]])
  for(const room of [pageWidth(w),studyWidth(w)])assert.ok(2*ctrl+size+step+3*space<=room,`${w} px: ${2*ctrl+size+step+3*space} px in ${room} px`);
 assert.match(css,/\.lesson-study \.player-card \{ inset: 8px;/);assert.match(css,/\.lesson-study \.lesson-controls \{ padding: 4px 10px; \}/);assert.match(css,/\.lesson-study \.lesson-more \{ padding: 4px 10px 3px;/);
 assert.ok(!RULES.some(r=>/\.lesson-(controls|more)( >|$)/.test(r.selector)&&/display: grid/.test(r.body)),'no fixed grid that would clip or squeeze controls');
 // Practice takes the room that Speed and More leave (74 and 70 px as drawn), in one row; only on a page of 320 px More has a row of its own.
 const pace=RULES.filter(r=>r.media==='@media (max-width: 480px)'),basis=16*Number(/flex: 1 1 (\d+)rem/.exec(pace.find(r=>r.selector==='.lesson-pace > .practice-label').body)[1]);
 assert.equal(prop(at('.lesson-more .speed-select'),'min-width'),'70px');assert.match(pace.find(r=>r.selector==='body:not(.lesson-study) .speed-label').body,/flex-direction: column;/);
 // “More” opens over what is below it: nothing moves while a lesson plays. Its buttons keep their full size and their names.
 assert.match(at('.lesson-tools-box').body,/position: absolute; z-index: 1; top: calc\(100% - 6px\)/);assert.ok(RULES.some(r=>r.selector==='.lesson-more'&&/position: relative/.test(r.body)));
 assert.ok(W(at('.lesson-ctrl.lesson-tool'),'min-height')>=44&&W(at('.lesson-tools summary'),'min-height')>=44);
 for(const room of [studyWidth(320),pageWidth(360),studyWidth(360),pageWidth(390)])assert.ok(basis+74+70+2*6<=room,`Practice, Speed and More in ${room} px`);
 const note=RULES.filter(r=>/\.speed-note$/.test(r.selector)||r.selector.includes('.speed-note,'));assert.equal(prop(RULES.find(r=>r.selector==='.speed-note'&&!r.media),'flex'),'1 0 100%','a line of its own on wider screens');
 assert.match(RULES.find(r=>r.selector==='.speed-note'&&!r.media).body,/-webkit-text-size-adjust: 100%; text-size-adjust: 100%;/,'an iPhone held sideways leaves its size alone');
 assert.deepEqual(note.filter(r=>/display: none/.test(r.body)).map(r=>[r.media,/^\.lesson-study .*\.lesson-study \.lesson-pace > \.speed-note$/s.test(r.selector)]),[['',true]],'the line that says what is practiced is left out in Study view only; the one about the pace stays under “More”');
 assert.match(RULES.find(r=>r.media===WIDE&&r.selector==='.lesson-study .lesson-pace > .speed-note:not([hidden])').body,/display: block/,'and there it is back on a wide screen, which has the room');
 const phone=RULES.filter(r=>r.media===PHONE&&/lesson-play|lesson-ctrl|lesson-controls|lesson-more/.test(r.selector));
 assert.deepEqual(phone.map(r=>r.selector),['.lesson-study .lesson-play'],'phone Study only makes Play a little shorter');
 assert.equal(prop(phone[0],'height'),'48px');
 // The name of the move stays on a small screen: in Study view the names of Speed and Practice take no line of their own (each box begins where its name does) …
 const inPhone=s=>RULES.find(r=>r.media==='@media(max-width:480px)'&&r.selector===s),name=inPhone('.lesson-study .speed-label'),box=inPhone('.lesson-study .speed-select');   // (an iPhone 17 is 402 px wide)
 assert.equal(prop(name,'line-height'),'1');assert.ok(Math.abs(parseFloat(prop(name,'padding-top'))+parseFloat(prop(name,'font-size'))+parseFloat(prop(box,'margin-top')))<1e-9,'the box reaches up to the top of its name');
 assert.equal(prop(box,'background'),'none','and does not cover it');assert.ok(parseFloat(prop(box,'padding'))>=parseFloat(prop(name,'padding-top'))+parseFloat(prop(name,'font-size')),'the value stands below the name');
 // A phone held sideways, with the bars of Safari around the page: the same names inside the boxes and lower rows, so that all controls fit in about 280 px.
 const LOW='@media(orientation:landscape) and (min-width:560px) and (max-height:345px)',low=s=>RULES.find(r=>r.media===LOW&&r.selector===s).body;
 assert.match(low('.lesson-study .speed-label'),/flex-direction: column;[^}]*line-height: 1;/);assert.match(low('.lesson-study .lesson-more .speed-select'),/margin-top: -\.98rem;[^}]*background-color: transparent;/);
 assert.match(low('.lesson-study #lesson-progress'),/min-height: 26px;/);assert.ok(RULES.findIndex(r=>r.media===LOW)>RULES.findLastIndex(r=>/max-width:799px/.test(r.media)),'after the rules for the narrower phones, which it changes');
});

test('“Play lesson” and the line about a voice that is off share the view: the button lies at its foot, over the legs, the line in the corner beside her head',()=>{
 for(const {lessonUrl} of forms){
  const html=read(lessonUrl),box=html.slice(html.indexOf('<div class="lesson-over">'),html.indexOf('id="lesson-offer"'));
  assert.ok(html.includes('<div class="lesson-over">')&&box.indexOf('id="lesson-start"')>0&&box.indexOf('id="voice-off"')>box.indexOf('id="lesson-start"'),lessonUrl);
 }
 const at=s=>RULES.find(r=>r.selector===s&&!r.media);
 assert.match(at('.lesson-over').body,/grid-template: minmax\(0,1fr\) auto \//);assert.equal(prop(at('.lesson-start'),'grid-row'),'2');
 const line=at('.lesson-over > .lesson-waiting'),offer=at('.lesson-offer');
 for(const name of ['right','max-width'])assert.equal(prop(line,name),prop(offer,name),`${name}: where the link to the next form stands at the end, so she is not covered`);
 const button=at('.lesson-with-me');assert.ok(parseFloat(prop(line,'top'))>=parseFloat(prop(button,'top'))+parseFloat(prop(button,'min-height')),'below “Do it with me”, which has the corner');
 assert.equal(prop(line,'bottom'),'auto');assert.equal(prop(line,'left'),'auto');
 assert.match(prop(at('.lesson-over > .lesson-waiting'),'font-size'),/^min\(.+, 19px\)$/,'with letters at 200 % both still fit the lowest view');
});

test('stylesheet: short landscape Study keeps Previous | labeled Play | Next at 44 px; only the others are compact',()=>{
 const short=RULES.filter(r=>r.media===SHORT);
 const playRule=short.find(r=>r.selector==='.lesson-study .lesson-play');assert.equal(prop(playRule,'height'),'44px');
 assert.ok(!short.some(r=>/#play-label|replay-label/.test(r.selector)&&/clip|width: 1px/.test(r.body)),'labels stay visible');
 assert.match(css,/grid-template-rows: minmax\(min\(140px, 25svh\), 1fr\) repeat\(5,auto\);/,'the canvas keeps its minimum row; the card scrolls only if text is very large');
});

test('stylesheet: only the start button takes pointer events, the target is large, contrast holds, and motion respects the user setting',()=>{
 const rule=sel=>RULES.find(r=>r.selector===sel&&!r.media);
 assert.match(rule('.lesson-over').body,/position: absolute; inset: 0;[^]*pointer-events: none;/,'the layer lets drags through to the canvas');
 assert.match(rule('.lesson-start-button').body,/pointer-events: auto;/);
 assert.match(css,/\.lesson-start\[hidden\] \{ display: none; \}/);
 const heights=RULES.filter(r=>r.selector==='.lesson-start-button'&&prop(r,'min-height')).map(r=>parseFloat(prop(r,'min-height')));
 assert.ok(heights.length>=2&&heights.every(h=>h>=44),`touch target at least 44 px in every layout (${heights})`);
 assert.match(rule('.lesson-start-button:focus-visible').body,/outline: 3px solid var\(--focus\);[^]*var\(--focus-halo\)/,'two-tone focus ring kept despite the shadow');
 assert.ok(!RULES.some(r=>r.selector.includes('lesson-start')&&/animation/.test(r.body)),'no looping animation');
 assert.ok(RULES.some(r=>r.media==='@media (prefers-reduced-motion: no-preference)'&&r.selector==='.lesson-start-button'&&/transition/.test(r.body)),'the hover transition is only for users who allow motion');
 assert.doesNotMatch(rule('.lesson-start-button').body,/transition|transform/);
 const styles=read('styles.css'),hex=n=>styles.match(new RegExp(`--${n}:\\s*(#[0-9A-Fa-f]{6})`))[1];
 const lum=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
 const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05);};
 assert.match(rule('.lesson-start-button').body,/background: var\(--red\); color: var\(--white\);/);
 assert.ok(ratio(hex('white'),hex('red'))>=4.5,'label text on the button');
 assert.ok(ratio(hex('red'),'#e8edf1')>=3,'button against the view’s background');
 assert.ok(ratio(hex('white'),hex('red-dark'))>=4.5,'hover');
});

test('Study view: its six rows give the view, the first of them, all the room that is left',()=>{
 assert.match(css,/\.lesson-study \.player-region \{[^}]*grid-template-rows: minmax\(min\(140px, 25svh\), 1fr\) repeat\(5,auto\);/);
 const html=read('koryo.html'),region=html.slice(html.indexOf('id="player-region"'),html.indexOf('<div class="lesson-learn">'));
 const children=[...region.matchAll(/\n {8}<(div|p|h2) class="([^"]+)"/g)].map(m=>m[2].split(' ')[0]).filter(c=>!/sr-only|pose-line/.test(c));   // (the last one is not shown there; the plan, the tips and the keys stand below the region)
 assert.deepEqual(children,['canvas-wrap','progress-wrap','lesson-controls','move-info','lesson-more','lesson-view-toolbar'],'the view is the first (flexible) row');
});
