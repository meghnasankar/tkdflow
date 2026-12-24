/* What the lesson player remembers in this browser (speed, voice, effects, one move at a time, the side of the camera), and that a wrong value, a browser
   that refuses storage or a second open lesson does no harm. The page part runs the real lesson page in the small test DOM. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {createCameraRig,directionName,SIDES} from '../js/animation/camera-rig.js';
import {cameraKeyAction,applyCameraAction,BUTTON_ACTIONS} from '../js/animation/camera-input.js';
import {createPlayerSettings,SETTINGS_KEY} from '../js/lib/player-settings.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const store=(start={})=>{const m=new Map(Object.entries(start));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};};
const framing={whole:{points:[[0,0,0],[.6,1.8,.4],[-.6,.4,-.5]],targetY:.9},arms:{points:[[0,1,0],[.3,1.8,.3]],targetY:1.35},feet:{points:[[0,0,0],[.4,.5,.3]],targetY:.3}};

test('the five settings are kept one by one, and what an older version or another hand left there is ignored',()=>{
 const s=store(),mine=createPlayerSettings(()=>s);assert.deepEqual(mine.read(),{});
 mine.keep('speed',.5);mine.keep('side','back');assert.deepEqual(mine.read(),{speed:.5,side:'back'});
 for(const bad of ['','nonsense','null','7','[]','"x"','{"speed":3,"voice":"no","effects":1,"side":"above","last":4}','{"speed":"0.5","side":"toString"}','{"step":"on"}'])assert.deepEqual(createPlayerSettings(()=>store({[SETTINGS_KEY]:bad})).read(),{},bad);
 assert.deepEqual(createPlayerSettings(()=>store({[SETTINGS_KEY]:'{"speed":9,"voice":false}'})).read(),{voice:false},'a good value beside a bad one stays');
});

test('two open lessons do not undo each other, and refused storage costs nothing',()=>{
 const s=store(),one=createPlayerSettings(()=>s),two=createPlayerSettings(()=>s);one.read();two.read();
 one.keep('speed',2);two.keep('voice',false);one.keep('effects',false);assert.deepEqual(one.read(),{speed:2,voice:false,effects:false});
 for(const refuses of [()=>{throw new Error('SecurityError');},()=>null,()=>({getItem:()=>null,setItem(){throw new Error('QuotaExceededError');}})]){const p=createPlayerSettings(refuses);p.keep('speed',2);assert.deepEqual(p.read(),{});}
});

test('the camera can start on each side it has a name for; From behind and Reset go to the back and the front',()=>{
 for(const [name,azimuth] of Object.entries(SIDES)){const rig=createCameraRig({framing,side:name});assert.equal(directionName(rig.state.azimuth),name,`${azimuth}°`);}
 assert.equal(directionName(createCameraRig({framing}).state.azimuth),'front-left');assert.equal(directionName(createCameraRig({framing,side:'above'}).state.azimuth),'front-left');
 const rig=createCameraRig({framing}),b=cameraKeyAction({key:'b',target:null});assert.deepEqual(b,BUTTON_ACTIONS.behind,'B and the button are the same');
 assert.equal(applyCameraAction(rig,b),true);assert.equal(directionName(rig.state.azimuth),'back');
 applyCameraAction(rig,BUTTON_ACTIONS.reset);assert.equal(directionName(rig.state.azimuth),'front-left');
 assert.equal(cameraKeyAction({key:'b',ctrlKey:true,target:null}),null,'shortcuts of the browser stay its own');
});

/* ── the real lesson page ── */
const FAKE_VIEW=`import {createCameraRig} from ${JSON.stringify(new URL('../js/animation/camera-rig.js',import.meta.url).href)};
export function createLessonView(canvas,opts){const t=globalThis.__kept;t.opts=opts;const rig=createCameraRig({framing:t.framing,side:opts.side,facing:()=>0});
 return t.view={draw(){},camera:{rig,changed(reason){opts.requestFrame();opts.onCamera(rig.state,reason);}},setView(){},get ready(){return t.ready;},destroy(){}};}`;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake(${JSON.stringify(FAKE_VIEW)});
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(o){globalThis.__kept.player=o.player;} export function mountLessonHelp(){}');
 return next(s,c);}`));
const koryo=createFormMotion(JSON.parse(read('data/lessons/koryo.json')));

/** Opens the lesson in a browser that has kept `settings` (an object, a text, or false for a browser that refuses storage). */
async function open(settings={},{search='',ready=true}={}){
 const env=installDom({url:`https://tkdflow.com/koryo.html${search}`}),html=read('koryo.html');
 parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));
 if(settings===false)Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('SecurityError');}});
 else if(typeof settings==='string'||Object.keys(settings).length)localStorage.setItem(SETTINGS_KEY,typeof settings==='string'?settings:JSON.stringify(settings));
 const web=globalThis.fetch;globalThis.fetch=async url=>({ok:true,status:200,text:async()=>read(String(url).replace(/^\//,''))});
 Object.assign(globalThis,{requestAnimationFrame:()=>1,cancelAnimationFrame(){},HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});env.win.scrollTo=()=>{};
 for(const name of ['lesson-audio','lesson-effects'])Object.assign(env.doc.getElementById(name),{readyState:0,playbackRate:1,paused:true,ended:false,seeking:false,muted:false,duration:NaN,currentTime:0,load(){},play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;}});
 const t=globalThis.__kept={framing,ready},{mountLesson}=await import(`../js/pages/lesson-player.js?kept=${Math.random()}`);
 await mountLesson({POSES:koryo.POSES,LESSON:koryo.LESSON,MOTION:koryo});for(let i=0;!t.view;i++){assert.ok(i<2000);await new Promise(r=>setTimeout(r,2));}
 const $=i=>env.doc.getElementById(i),click=el=>(typeof el==='string'?$(el):el).dispatchEvent(env.event('click',{bubbles:true}));
 return {env,t,$,click,player:t.player,camera:name=>click(env.doc.querySelector(`[data-camera="${name}"]`)),side:()=>directionName(t.view.camera.rig.state.azimuth),
  kept:()=>JSON.parse(localStorage.getItem(SETTINGS_KEY)),speed(v){$('speed').value=String(v);$('speed').dispatchEvent(env.event('change',{bubbles:true}));},
  async stop(){if(t.player.playing)click('btn-play');await new Promise(r=>setTimeout(r,360));await settle(2);globalThis.fetch=web;env.restore();}};
}

test('a lesson opens with the speed, voice, effects and side of the last visit, and with the usual ones the first time',async()=>{
 let p=await open();try{
  assert.deepEqual([p.player.rate,p.$('speed').value,p.$('voice-toggle').textContent,p.$('effects-toggle').textContent,p.side()],[1,'1','Voice: on','Effects: on','front-left']);
  assert.equal(p.$('voice-off').hidden,true);assert.equal(p.kept(),null,'looking around keeps nothing');
 }finally{await p.stop();}
 p=await open({speed:.5,voice:false,effects:false,side:'back'});try{
  assert.deepEqual([p.player.rate,p.$('speed').value,p.$('voice-toggle').textContent,p.$('voice-toggle').getAttribute('aria-pressed'),p.$('effects-toggle').textContent,p.$('effects-toggle').getAttribute('aria-pressed'),p.side()],[.5,'0.5','Voice: off','false','Effects: off','false','back']);
  p.click('btn-play');assert.ok(p.player.playing);assert.deepEqual([p.$('lesson-audio').paused,p.$('lesson-effects').paused],[true,true],'and nothing is heard');
 }finally{await p.stop();}
 for(const odd of ['{"speed":5,"voice":"off","side":"up"}','broken',false]){p=await open(odd);try{assert.deepEqual([p.player.rate,p.$('voice-toggle').textContent,p.side()],[1,'Voice: on','front-left'],String(odd));p.speed(2);p.camera('behind');assert.deepEqual([p.player.rate,p.side()],[2,'back'],'and it can be used');}finally{await p.stop();}}
});

test('each choice is kept when it is made: speed, voice, effects, One move at a time, From behind, turning the camera and Reset; the practice choice is not',async()=>{
 const p=await open();try{
  p.speed(.25);assert.deepEqual(p.kept(),{speed:.25});p.click('voice-toggle');p.click('effects-toggle');assert.deepEqual(p.kept(),{speed:.25,voice:false,effects:false});
  p.click('btn-step');assert.equal(p.kept().step,true);assert.equal(p.$('btn-step').getAttribute('aria-checked'),'true');
  p.camera('behind');assert.equal(p.kept().side,'back');p.camera('left');assert.notEqual(p.kept().side,'back');assert.equal(p.kept().side,p.side());
  p.camera('reset');assert.equal(p.kept().side,'front-left','the front is remembered too');
  p.$('practice').value='repeat';p.$('practice').dispatchEvent(p.env.event('change',{bubbles:true}));p.click('btn-next');
  assert.deepEqual(Object.keys(p.kept()).sort(),['effects','side','speed','step','voice'],'and nothing else');
 }finally{await p.stop();}
});

test('“Always behind her” is a side like the others: the button says that it is on, the next lesson opens with it, and a turn ends it',async()=>{
 let p=await open();const pressed=()=>p.env.doc.querySelector('[data-camera="behind-her"]').getAttribute('aria-pressed');try{
  assert.equal(pressed(),'false');p.camera('behind-her');assert.equal(p.kept().side,'behind-her');assert.equal(pressed(),'true');assert.equal(p.side(),'back');
 }finally{await p.stop();}
 p=await open({side:'behind-her'});try{assert.equal(pressed(),'true');assert.equal(p.t.view.camera.rig.state.behindHer,true);p.camera('right');assert.equal(pressed(),'false');assert.equal(p.kept().side,p.side());p.camera('reset');assert.equal(p.kept().side,'front-left');}finally{await p.stop();}
 assert.deepEqual(cameraKeyAction({key:'B',shiftKey:true,target:null}),BUTTON_ACTIONS['behind-her']);
});

test('One move at a time holds in the next lesson too: the switch is on, and Play stops after a move',async()=>{
 const p=await open({step:true});try{
  assert.equal(p.$('btn-step').getAttribute('aria-checked'),'true');assert.equal(p.$('practice-note').textContent,'Stops after each move. “Next move” plays the next one.');
  p.click('btn-play');p.player.advance(1e3);assert.equal(p.player.playing,false);assert.ok(p.player.time<koryo.CHAPTERS[2].at*2);assert.equal(p.$('play-label').textContent,'Next move');
  p.click('btn-step');assert.equal(p.kept().step,false);assert.equal(p.$('play-label').textContent,'Play');
 }finally{await p.stop();}
});

test('the pause after a move and the countdown hold in the next lesson too; anything else that stands there is left out',async()=>{
 let p=await open();const next=v=>{p.$('next-move').value=v;p.$('next-move').dispatchEvent(p.env.event('change',{bubbles:true}));};try{
  assert.equal(p.$('next-move').value,'on');next('4');assert.deepEqual(p.kept(),{step:true,pause:4});assert.equal(p.$('btn-count').getAttribute('aria-checked'),'true','with a pause it counts, unless somebody turns that off');
  p.click('btn-count');assert.equal(p.kept().count,false);next('on');assert.deepEqual(p.kept(),{step:false,pause:4,count:false},'the switch beside Play brings the same pause back');
 }finally{await p.stop();}
 p=await open({step:true,pause:8,count:false});try{assert.deepEqual([p.$('next-move').value,p.$('btn-step').textContent.trim(),p.$('btn-count').getAttribute('aria-checked')],['8','One move, 8 s pause','false']);}finally{await p.stop();}
 p=await open({step:true,pause:3,count:'yes'});try{assert.deepEqual([p.$('next-move').value,p.$('btn-step').textContent.trim(),p.$('btn-count').getAttribute('aria-checked')],['0','One move at a time','false']);}finally{await p.stop();}
});

test('“Go on without it” is about a slow connection today, not a wish for the next lesson',async()=>{
 const p=await open();try{p.click('btn-play');p.click('btn-without-voice');assert.equal(p.$('voice-toggle').textContent,'Voice: off');assert.equal(p.kept(),null);}finally{await p.stop();}
});

test('a voice that is off from the last visit says so over the view, once to a screen reader, and can be turned on right there',async()=>{
 let p=await open({voice:false},{ready:false});try{
  assert.equal(p.$('voice-off').hidden,true,'not over a figure that is still loading');p.t.ready=true;p.t.opts.onReady();
  assert.equal(p.$('voice-off').hidden,false);assert.match(p.$('voice-off').textContent,/The voice is off, as last time\./);assert.equal(p.$('voice-status').textContent,'The voice is off, as last time.');
  p.$('btn-voice-on').focus();p.click('btn-voice-on');assert.equal(p.$('voice-off').hidden,true);assert.equal(p.$('voice-toggle').textContent,'Voice: on');assert.equal(p.kept().voice,true);
  assert.equal(p.$('voice-status').textContent,'','and nobody reads that it is off');
  assert.ok(p.env.doc.activeElement===p.$('btn-play'),'the keyboard goes on from Play');
 }finally{await p.stop();}
 p=await open({voice:false});try{
  p.click('btn-play');assert.equal(p.$('voice-off').hidden,false,'still there as she starts');p.player.advance(koryo.CHAPTERS[1].at*4);assert.equal(p.$('voice-off').hidden,true,'gone with the next pose');
  p.click('voice-toggle');assert.equal(p.$('voice-toggle').textContent,'Voice: on');assert.equal(p.$('voice-status').textContent,'','also when it is turned on later, in the bar');
 }finally{await p.stop();}
 p=await open({voice:false},{search:'?pose=7'});try{assert.equal(p.player.index,6,'a link to a pose opens that pose');assert.equal(p.$('voice-off').hidden,true,'and nothing lies over it');}finally{await p.stop();}
});

test('a voice that is off and cannot load is not offered',async()=>{
 const p=await open({voice:false});try{
  assert.equal(p.$('voice-off').hidden,false);p.$('lesson-audio').dispatchEvent(p.env.event('error'));
  assert.equal(p.$('voice-off').hidden,true);assert.equal(p.$('voice-toggle').textContent,'No voice');assert.match(p.$('voice-status').textContent,/^Voice could not load\./);
 }finally{await p.stop();}
});

test('About tells what the player keeps in the browser',()=>{
 const about=read('about.html'),privacy=about.slice(about.indexOf('id="privacy"'));
 assert.match(privacy,/The lesson player keeps your speed, whether the voice, the effects and “One move at a time” are on, the pause after each move, whether it counts 3-2-1 first, and the side you look from in this browser, so that the next lesson opens the same way\./);
 assert.match(privacy,/These also stay in this browser and are not uploaded:/);assert.match(about,/<p>Last updated: December 24, 2026\.<\/p>/);
});
