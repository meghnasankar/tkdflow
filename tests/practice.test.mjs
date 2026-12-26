/* Practicing with the player: “One move at a time”, "Repeat this move" and the parts of a form. First the movements and moments of all 23 lessons, then the
   clock, then the real lesson page in the small test DOM with a voice that plays along. Time is counted by the test, so nothing waits. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {changesAtOnce,measured} from './helpers/letter-size.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {narratedMotion} from '../js/animation/narrated-motion.js';
import * as T1 from '../js/animation/taegeuk-1-motion.js';
import {POSES,LESSON} from '../js/lessons/taegeuk-1-data.js';
import {LessonTimeline} from '../js/animation/lesson-timeline.js';
import {tickClock} from '../js/lib/lesson-audio.js';
import {movesOf,moveAt,moveName,moveWindow,moveDone,practicePart,smallStep,PART_REST,REST,PAUSES,COUNT} from '../js/lib/practice.js';
import {createHandsFree,largest} from '../js/lib/hands-free.js';
import {createLessonAudio} from '../js/lib/lesson-audio.js';
import {partAt,partsOf} from '../js/lib/form-parts.js';
import {withNames} from '../js/lib/move-names.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')).filter(f=>f.lessonUrl);
const lessons=forms.map(({id})=>{
 const base=id==='taegeuk-1'?{...T1,POSES,LESSON}:createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))),sounds=JSON.parse(read(`data/narration/${id}.json`));
 return {id,poses:base.POSES,LESSON:base.LESSON,base,motion:narratedMotion(base,sounds,id),sounds};
});
const lesson=id=>lessons.find(l=>l.id===id);

/* ── movements and their moments ── */
test('all 23 lessons: every pose belongs to one movement, a combination stays together, and no movement comes twice',()=>{
 assert.equal(lessons.length,23);
 for(const {id,poses} of lessons){
  const moves=movesOf(poses);
  assert.deepEqual(moves.flatMap(m=>Array.from({length:m.last-m.first+1},(_,i)=>m.first+i)),poses.map((_,i)=>i),`${id}: all poses, in order`);
  assert.deepEqual(moves[0],{first:0,last:0},`${id}: the ready position stands for itself`);
  const names=moves.map(m=>moveName(poses,m));assert.equal(new Set(names).size,names.length,`${id}: ${names}`);
  for(const m of moves)for(let i=m.first;i<=m.last;i++){assert.equal(moves[moveAt(moves,i)],m);assert.deepEqual(poses[i].official,poses[m.first].official);}
 }
 const koryo=movesOf(lesson('koryo').poses);
 assert.deepEqual(koryo.slice(1,4),[{first:1,last:1},{first:2,last:4},{first:5,last:5}],'the two side kicks and the strike of movement 2 are one move');
 assert.equal(moveName(POSES,movesOf(POSES).find(m=>POSES[m.first].official?.length===2)),'movements 5–6','one pose for two movements names both');
 assert.equal(moveName(POSES,movesOf(POSES).at(-1)),'the return to ready');
});

test('all 23 lessons: a movement runs until its last pose is reached and its words and sounds are over, and stops before the next one',()=>{
 for(const {id,poses,motion,sounds} of lessons){
  const moves=movesOf(poses);
  moves.forEach((m,n)=>{
   const {start,stop}=moveWindow(motion,m,sounds),what=`${id} ${moveName(poses,m)}`;
   assert.ok(start<stop,what);assert.ok(stop>=motion.CHAPTERS[m.last].at,`${what}: the last pose is reached`);
   assert.equal(motion.indexAtTime(stop),m.last,`${what}: and still on the screen`);
   for(let i=m.first;i<=m.last;i++)assert.ok(sounds.cues[i].end<=stop+1e-3&&sounds.cues[i].start>=start-1e-3,`${what}: the words of pose ${i+1} are not cut off`);
   for(const e of sounds.effects||[])if(e.pose>=m.first&&e.pose<=m.last)assert.ok(e.end<=stop+1e-3,`${what}: nor a sound`);
   if(moves[n+1])assert.ok(stop<moveWindow(motion,moves[n+1],sounds).start,`${what}: before the next`);else assert.equal(stop,motion.DURATION,`${what}: the end of the form`);
  });
 }
});

test('what Play does next: on to the next movement, from the start of a chosen one, on from a pause, and to the end of the form',()=>{
 const {poses,motion,sounds}=lesson('koryo'),moves=movesOf(poses),win=n=>moveWindow(motion,moves[n],sounds);
 const part=(mode,time,o={})=>practicePart({mode,moves,motion,sounds,time,index:motion.indexAtTime(time),...o});
 const at=(n,o={})=>({start:win(n).start,stop:win(n).stop,again:null,...o}),last=moves.length-1;
 assert.deepEqual(part('step',0),{start:0,stop:win(0).stop,again:null},'the voice explains the ready position first');
 assert.deepEqual(part('step',0,{silent:true}),at(1),'without a voice there is nothing to wait for there');
 assert.deepEqual(part('step',win(1).stop),at(2),'a finished movement: the next one');
 assert.deepEqual(part('step',win(2).start+1),{start:win(2).start+1,stop:win(2).stop,again:null},'paused on the way: on from there');
 const pose4=motion.CHAPTERS[3].at;assert.deepEqual(part('step',pose4,{chosen:true}),at(2),'a pose somebody chose: its whole movement');
 assert.equal(part('step',win(last-1).stop).stop,null,'the last movement plays to the end of the form');
 assert.equal(part('step',motion.DURATION-.05).start,motion.DURATION-.05,'paused in the last still moment: on to the end, there is no next one');
 assert.deepEqual(part('step',motion.DURATION),at(0),'at the end: from the start again');
 assert.deepEqual(part('repeat',0),at(1,{again:win(1).start}),'in the ready position the first movement is meant');
 assert.deepEqual(part('repeat',win(2).stop),at(2,{again:win(2).start}),'a finished movement: the same one again');
 assert.deepEqual(part('repeat',pose4,{going:true}),{start:pose4,stop:win(2).stop,again:win(2).start},'chosen while it plays: nothing jumps');
 assert.equal(moveDone({moves,motion,sounds,index:4,time:win(2).stop,chosen:false}),true);
 assert.equal(moveDone({moves,motion,sounds,index:4,time:win(2).stop,chosen:true}),false,'a chosen pose has not been played');
});

/* ── the clock ── */
test('the clock repeats a part with a short rest: first on the finished pose, then on the starting position, with one “play” and ticks only',()=>{
 for(const [rate,rest] of [[.25,REST],[1,REST],[2,REST/2]]){
  const p=new LessonTimeline(T1);p.setRate(rate);const seen=[];p.subscribe(e=>seen.push(e.cause));
  const start=T1.CHAPTERS[2].start,stop=T1.CHAPTERS[2].at;p.playPart({start,stop,again:start});
  p.advance((stop-start)/rate);assert.equal(p.time,stop);assert.ok(p.playing&&p.resting,'at the end of a round it rests');
  p.advance(rest*.45);assert.equal(p.time,stop,'the finished pose can be seen');
  p.advance(rest*.1);assert.equal(p.time,start,'then she is back where the movement begins');assert.ok(p.resting);
  p.advance(rest*.46);assert.ok(!p.resting,`${rate}×: ${rest} s in all`);p.advance(.1);assert.ok(p.time>start&&p.playing,'and the next round');
  assert.deepEqual([...new Set(seen)],['play','tick'],'a new round is nothing new to those who note or announce the pose');
  p.pause();p.play();assert.equal(p.playing,true);p.select(5);assert.ok(!p.playing&&p.again===null&&!p.resting,'choosing a pose ends it');
 }
});

test('the clock stops at the end of a part and says so; without a stop it runs to the end of the form',()=>{
 const p=new LessonTimeline(T1),seen=[];p.subscribe(e=>seen.push(e.cause));
 p.playPart({start:0,stop:1});p.advance(5);assert.deepEqual([p.time,p.playing],[1,false]);assert.equal(seen.at(-1),'move-ended');
 p.playPart({});p.advance(1e4);assert.deepEqual([p.atEnd,p.playing],[true,false]);assert.equal(seen.at(-1),'ended');
});

test('where nothing is left to play, the clock stops or rests at once and nobody is told to start a sound',()=>{
 const p=new LessonTimeline(T1),seen=[];p.subscribe(e=>seen.push([e.cause,p.playing&&!p.resting]));
 p.playPart({start:3,stop:3});assert.deepEqual([p.playing,p.time],[false,3]);
 p.playPart({start:3,stop:2,again:1,rest:4});assert.ok(p.playing&&p.resting&&p.time===3,'a round that is over already');p.advance(4.1);assert.equal(p.time,1);assert.ok(!p.resting);p.pause();seen.pop();
 p.playPart({start:T1.DURATION});assert.deepEqual([p.playing,p.atEnd],[false,true]);
 assert.deepEqual(seen.filter(([cause])=>cause!=='tick'),[['move-ended',false],['play',false],['ended',false]]);
});

test('while a repeated movement rests, voice and effects are silent and the clock goes on without them',()=>{
 const p=new LessonTimeline(T1),told=[];p.playPart({start:0,stop:1,again:0});p.advance(1);
 const sound={enabled:true,time:1,update(o){told.push(o.playing);return true;}};
 let now=1000,last=now;for(let i=0;i<4;i++){now+=100;last=tickClock({now,lastNow:last,player:p,voice:sound,effects:sound});}
 assert.ok(told.every(on=>on===false),'nobody is told to play');assert.ok(p.rest<REST&&p.rest>0,'the rest passes');
});

/* ── the real lesson page ── */
const FAKE_VIEW=`import {createCameraRig} from ${JSON.stringify(new URL('../js/animation/camera-rig.js',import.meta.url).href)};
export function createLessonView(canvas,opts){const t=globalThis.__practice;t.opts=opts;const rig=createCameraRig({framing:t.framing,side:opts.side,facing:()=>0});
 return {draw(){},camera:{rig,changed(reason){opts.requestFrame();opts.onCamera(rig.state,reason);}},setView(){},get ready(){return true;},destroy(){}};}`;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake(${JSON.stringify(FAKE_VIEW)});
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(o){globalThis.__practice.player=o.player;} export function mountLessonHelp(){}');
 return next(s,c);}`));
const framing={whole:{points:[[0,0,0],[.6,1.8,.4],[-.6,.4,-.5]],targetY:.9},arms:{points:[[0,1,0],[.3,1.8,.3]],targetY:1.35},feet:{points:[[0,0,0],[.4,.5,.3]],targetY:.3}};

/** A lesson page whose frames come one by one from `run()`, 50 ms apart, with a voice that keeps the same time. */
async function page(id='koryo',{search='',voice=true,late=false,before=()=>{},poses=lesson(id).poses}={}){
 const env=installDom({url:`https://tkdflow.com/${id}.html${search}`}),html=read(`${id}.html`),l=lesson(id);
 parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));before(env);
 const post=[],tell=(el,name)=>{const send=()=>el.dispatchEvent(env.event(name));if(late)post.push(send);else send();};   // `late`: as in a browser, a sound says a moment later that it plays or stands still
 let clock=1000,frames=[];const web=globalThis.fetch;
 Object.assign(globalThis,{requestAnimationFrame:fn=>frames.push(fn),cancelAnimationFrame(){frames=[];},HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});env.win.scrollTo=()=>{};
 globalThis.fetch=async url=>({ok:true,status:200,text:async()=>read(String(url).replace(/^\//,''))});
 for(const name of ['lesson-audio','lesson-effects']){const el=env.doc.getElementById(name);let from=0,since=0;const now=()=>from+(el.paused?0:(clock-since)/1000*el.playbackRate);
  Object.defineProperty(el,'currentTime',{configurable:true,get:now,set(v){from=v;since=clock;}});
  Object.assign(el,{readyState:4,playbackRate:1,paused:true,ended:false,seeking:false,muted:false,duration:NaN,load(){},play(){since=clock;el.paused=false;tell(el,'play');return Promise.resolve();},pause(){if(el.paused)return;from=now();el.paused=true;tell(el,'pause');}});}
 const t=globalThis.__practice={framing},{mountLesson}=await import(`../js/pages/lesson-player.js?practice=${Math.random()}`);
 await mountLesson({POSES:poses,LESSON:l.LESSON,MOTION:l.base});
 for(let i=0;!t.opts;i++){assert.ok(i<2000,'the view is made a moment after the page');await new Promise(r=>setTimeout(r,2));}
 const $=i=>env.doc.getElementById(i),click=x=>$(x).dispatchEvent(env.event('click',{bubbles:true})),change=(x,v)=>{$(x).value=String(v);$(x).dispatchEvent(env.event('change',{bubbles:true}));};
 const key=(k,o={})=>{const e=env.event('keydown',{key:k,bubbles:true,...o});e.target=$('player-region');$('player-region').dispatchEvent(e);};
 if(!voice)click('voice-toggle');
 const said=[],status=$('replay-status'),text=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Object.getPrototypeOf(status)),'textContent');
 Object.defineProperty(status,'textContent',{configurable:true,get:()=>text.get.call(status),set(v){if(v)said.push(v);text.set.call(status,v);}});
 const p={env,$,click,change,key,said,player:t.player,moves:movesOf(l.poses),win:n=>moveWindow(l.motion,movesOf(l.poses)[n],l.sounds),
  playing:()=>$('lesson-canvas').dataset.playing==='true',time:()=>t.player.time,pose:()=>t.player.index+1,label:()=>$('play-label').textContent,note:()=>$('practice-note').hidden?null:$('practice-note').textContent,audible:()=>!$('lesson-audio').paused,
  tap:n=>$('move-list').querySelectorAll('.move-row')[n-1].dispatchEvent(env.event('click',{bubbles:true})),
  slide(v){$('lesson-progress').value=String(v);$('lesson-progress').dispatchEvent(env.event('input',{bubbles:true}));},
  /** Runs frames until `done()`; fails after `max` seconds of lesson time. */
  async run(done,max=60){for(let i=0;!done();i++){assert.ok(i<max*20,`nothing happened in ${max} s (at ${t.player.time.toFixed(2)} s)`);clock+=50;const due=frames;frames=[];for(const fn of due)fn(clock);await null;await null;for(const send of post.splice(0))send();}},
  // (A frame step brings the view back after 1.5 s only. “First” takes that back and does it after .35 s, so nothing is left to happen when the page is gone.)
  async stop(){if(p.playing())click('btn-play');click('btn-first');await new Promise(r=>setTimeout(r,360));await settle(2);globalThis.fetch=web;env.restore();}};
 return p;
}
const near=(a,b,what)=>assert.ok(Math.abs(a-b)<.12,`${what}: ${a} instead of ${b}`);

test('all 23 lesson pages: the choice stands beside Speed, starts with the whole form, and does not survive a reload; the switch stands beside Play',()=>{
 for(const {lessonUrl} of forms){
  const html=read(lessonUrl),box=html.match(/<div class="lesson-pace">([^]*?)<\/div>/)[1];
  assert.match(box,/<label class="speed-label practice-label" for="practice">Practice\s*<select class="speed-select" id="practice" aria-describedby="practice-note" autocomplete="off">[^]*<label class="speed-label" for="speed">Speed/,lessonUrl);
  assert.deepEqual([...box.match(/id="practice"[^]*?<\/select>/)[0].matchAll(/<option value="([a-z]+)"( selected)?>([^<]+)</g)].map(m=>[m[1],!!m[2],m[3]]),[['on',true,'The whole form'],['all',false,'Repeat the whole form'],['repeat',false,'Repeat this move'],['range',false,'From … to …']],lessonUrl);
  assert.match(html,/id="btn-next"[^]*?<\/button>\s*<button type="button" class="lesson-step" id="btn-step" role="switch" aria-checked="false"[^>]*>[^]*?One move at a time<\/span><\/button>/,lessonUrl);
 }
});

test('One move at a time: shown and spoken to its end, a combination stays together, and Play, Space and K go on with the next',async()=>{
 const p=await page();try{
  assert.equal(p.note(),null);p.click('btn-step');
  assert.equal(p.note(),'Stops after each move. “Next move” plays the next one.');assert.equal(p.playing(),false,'choosing starts nothing');
  assert.equal(p.label(),'Play');p.click('btn-start');assert.equal(p.label(),'Pause');
  await p.run(()=>!p.playing());near(p.time(),p.win(0).stop,'after the words of the ready position');assert.equal(p.label(),'Next move');assert.equal(p.$('btn-play').getAttribute('aria-label'),'Play the next move');
  const ways=[()=>p.click('btn-play'),()=>p.key(' '),()=>p.key('k')];
  for(const [i,go] of ways.entries()){
   const n=i+1;go();assert.equal(p.playing(),true);near(p.time(),p.win(n).start,`movement ${n} starts`);
   await p.run(()=>!p.playing());near(p.time(),p.win(n).stop,`movement ${n} is over`);assert.equal(p.pose(),p.moves[n].last+1);assert.ok(!p.audible(),'and so is the voice');assert.equal(p.label(),'Next move');
  }
  assert.equal(p.pose(),6,'movement 2 took poses 3 to 5');
  const {poses}=lesson('koryo');
  assert.deepEqual(p.said,[0,1,2,3].map(n=>`Stopped after ${moveName(poses,p.moves[n])}: ${poses[p.moves[n].last].name}. “Next move” plays the next one.`),'a screen reader hears each stop once');
 }finally{await p.stop();}
});

test('One move at a time: a tap on a pose plays its movement, Pause and Play go on in the middle, Replay move plays the movement again',async()=>{
 const p=await page();try{
  p.click('btn-step');p.tap(5);assert.equal(p.playing(),false);assert.equal(p.label(),'Play','a chosen pose has not been played yet');
  p.click('btn-play');near(p.time(),p.win(2).start,'its whole movement');
  await p.run(()=>p.pose()===4);p.click('btn-play');assert.equal(p.label(),'Play');const held=p.time();p.click('btn-play');near(p.time(),held,'on from the pause');
  await p.run(()=>!p.playing());assert.equal(p.pose(),5);
  p.click('btn-replay-move');near(p.time(),p.win(2).start,'replayed from the start of the movement');await p.run(()=>!p.playing());near(p.time(),p.win(2).stop,'to its end');assert.equal(p.label(),'Next move');
  p.click('frame-prev');assert.equal(p.playing(),false);assert.ok(p.time()<p.win(2).stop,'frame steps work as before');
 }finally{await p.stop();}
});

test('One move at a time: the last movement ends the form, with the offer of the next form; then Play starts over',async()=>{
 const p=await page();try{
  p.click('btn-step');p.key('End');p.key('ArrowLeft',{shiftKey:true});p.click('btn-play');await p.run(()=>!p.playing());assert.equal(p.$('lesson-offer').hidden,true);
  p.click('btn-play');await p.run(()=>!p.playing());near(p.time(),lesson('koryo').motion.DURATION,'the end');
  assert.equal(p.$('lesson-offer').hidden,false);assert.match(p.said.at(-1),/^End of the form\./);assert.equal(p.$('btn-play').getAttribute('aria-label'),'Replay from the start');
  p.click('btn-play');assert.ok(p.time()<1);
 }finally{await p.stop();}
});

test('One move at a time: on a last pose that was chosen, Play says that it plays; only after the end it starts over',async()=>{
 const p=await page('taegeuk-3'),says=()=>p.$('btn-play').getAttribute('aria-label');try{
  p.key('End');assert.equal(says(),'Replay from the start','the whole form starts over');
  p.click('btn-step');assert.equal(says(),'Play');
  p.click('btn-play');near(p.time(),p.win(p.moves.length-1).start,'the return to ready');await p.run(()=>!p.playing());assert.equal(says(),'Replay from the start');
  p.click('btn-play');assert.ok(p.time()<1);
 }finally{await p.stop();}
});

test('One move at a time without the voice: no stop in the ready position, where there is nothing to hear',async()=>{
 const p=await page('koryo',{voice:false});try{p.click('btn-step');p.click('btn-play');near(p.time(),p.win(1).start,'the first movement');await p.run(()=>!p.playing());assert.equal(p.pose(),2);}finally{await p.stop();}
});

test('Repeat this move: round after round with a silent rest, until it is stopped; a screen reader hears it once',async()=>{
 const p=await page();try{
  p.change('practice','repeat');assert.equal(p.label(),'Repeat');assert.equal(p.$('btn-start').textContent.trim(),'Repeat this move');assert.equal(p.note(),'Repeats movement 1 until you stop it.');
  p.tap(4);assert.equal(p.note(),'Repeats movement 2 until you stop it.');p.click('btn-play');
  const {start,stop}=p.win(2);near(p.time(),start,'from the start of the movement');
  for(let round=0;round<3;round++){
   await p.run(()=>p.player.resting);near(p.time(),stop,`round ${round+1} is complete`);
   await p.run(()=>p.time()<stop);near(p.time(),start,'back to the start');assert.ok(p.playing()&&!p.audible(),'the rest is silent');
   await p.run(()=>!p.player.resting);await p.run(()=>p.time()>start+.5);assert.ok(p.audible(),'and the voice speaks again');
  }
  assert.deepEqual(p.said,['Repeating movement 2.']);assert.equal(p.$('lesson-offer').hidden,true);
  p.click('btn-play');assert.equal(p.playing(),false);assert.equal(p.label(),'Repeat');assert.equal(p.$('replay-status').textContent,'','nothing says that it still repeats');
 }finally{await p.stop();}
});

test('Repeat this move: Next, Previous, a tap on a pose and the time slider choose the movement that is repeated from then on',async()=>{
 const p=await page();try{
  p.change('practice','repeat');p.tap(4);p.click('btn-play');
  assert.equal(p.$('btn-next').getAttribute('aria-label'),'Next move');
  const repeats=async(n,how)=>{assert.ok(p.playing(),`${how}: it goes on repeating`);near(p.time(),p.win(n).start,how);await p.run(()=>p.player.resting);near(p.time(),p.win(n).stop,how);await p.run(()=>!p.player.resting);near(p.time(),p.win(n).start,`${how}, again`);};
  p.click('btn-next');await repeats(3,'Next');
  p.click('btn-prev');await repeats(2,'Previous: the whole combination before it');
  p.tap(8);await repeats(moveAt(p.moves,7),'a tap on pose 8');
  p.key('ArrowRight',{shiftKey:true});await repeats(moveAt(p.moves,7)+1,'Shift and the arrow key');
  const to=p.win(6),middle=(to.start+to.stop)/2;
  p.slide(middle-.1);assert.equal(p.playing(),false,'the slider holds the picture while it is moved');p.slide(middle);p.$('lesson-progress').dispatchEvent(p.env.event('change',{bubbles:true}));
  assert.ok(p.playing());near(p.time(),middle,'on from where it was let go');await p.run(()=>p.player.resting);near(p.time(),to.stop,'that movement');await p.run(()=>!p.player.resting);near(p.time(),to.start,'repeated');
  p.click('btn-play');p.click('btn-next');assert.equal(p.playing(),false,'on a stopped player it only shows the next movement');
 }finally{await p.stop();}
});

test('the choice can change while the lesson plays: nothing jumps, and “The whole form” lets it run on',async()=>{
 const p=await page();try{
  p.click('btn-play');await p.run(()=>p.pose()===3);let at=p.time();
  p.change('practice','repeat');assert.ok(p.playing());near(p.time(),at,'no jump');await p.run(()=>p.player.resting);near(p.time(),p.win(2).stop,'the movement it was in');
  await p.run(()=>!p.player.resting);await p.run(()=>p.pose()===4);at=p.time();
  p.change('practice','on');assert.ok(p.playing());near(p.time(),at,'no jump back');assert.equal(p.$('replay-status').textContent,'');assert.equal(p.note(),null);await p.run(()=>p.pose()===7);
  p.click('btn-step');await p.run(()=>!p.playing());assert.equal(p.pose(),p.moves[moveAt(p.moves,6)].last+1,'stops after the movement it was in');
  p.change('speed','2');p.click('btn-play');await p.run(()=>!p.playing());assert.equal(p.player.rate,2,'at every speed');
 }finally{await p.stop();}
});

/* ── parts ── */
test('a part repeats from its start to its end, at every speed, with and without the voice; in the rest nobody speaks, and it says where to go',async()=>{
 for(const [id,number,speed,voice] of [['taegeuk-1',2,'1',true],['taegeuk-1',3,'2',true],['won-hyo',3,'0.25',true],['koryo',2,'1.5',false],['koryo',4,'0.5',true]]){
  const p=await page(id,{voice}),part=partsOf(id,lesson(id).poses)[number-1],what=`${id}, part ${number}, ${speed}×`;try{
   p.change('speed',speed);p.change('practice',`part-${number}`);
   assert.equal(p.playing(),false,'choosing starts nothing');assert.equal(p.pose(),p.moves[part.from].first+1,`${what}: its first movement is shown`);
   assert.equal(p.$('btn-start').textContent.trim(),`Play part ${number}`);assert.equal(p.note(),`Repeats part ${number}, ${part.words}, until you stop it.`);assert.equal(p.$('part-bar').hidden,false);
   const start=p.win(part.from).start,stop=p.win(part.to).stop;p.click('btn-play');near(p.time(),start,`${what}: start`);
   for(let round=0;round<(speed<1?1:2);round++){
    await p.run(()=>p.player.resting,400);assert.ok(Math.abs(p.time()-stop)<1e-6,`${what}: exactly at the end`);assert.ok(!p.audible(),'the voice is over');
    assert.equal(p.$('part-rest').textContent,'End. Go back to where it starts.');assert.equal(p.$('part-rest').hidden,false);
    let rest=0;while(p.player.resting&&rest<20){await p.run((n=>()=>n--<=0)(1));rest+=.05;assert.ok(!p.audible(),`${what}: silent while she goes back`);if(p.player.restingAt==='start')assert.match(p.$('part-rest').textContent,/^Once more, from movement/);}
    near(rest,PART_REST/Math.max(1,Number(speed)),`${what}: the rest`);if(voice)near(p.time(),start,`${what}: from the start again`);else assert.ok(p.time()>=start&&p.pose()===p.moves[part.from].first+1,`${what}: from the start again, without the wait for the words`);await p.run((n=>()=>n--<=0)(1));assert.equal(p.$('part-rest').hidden,true);
   }
   if(voice){await p.run(()=>p.time()>start+.5);assert.ok(p.audible(),'and the voice speaks again');}
   assert.deepEqual(p.said.filter(t=>/^Repeating/.test(t)),[`Repeating part ${number}, ${part.words}.`],'heard once');assert.equal(p.$('lesson-offer').hidden,true);
  }finally{await p.stop();}
 }
});

test('“Practice the order: what comes next?” asks for the part that is chosen here, also by a link',async()=>{
 const link=p=>p.env.doc.querySelectorAll('.move-panel-link a').find(a=>/^Practice the order/.test(a.textContent)).getAttribute('href');
 let p=await page('koryo');try{
  assert.equal(link(p),'/next-move.html?form=koryo');p.change('practice','part-2');assert.equal(link(p),'/next-move.html?form=koryo&part=2');
  p.change('practice','all');assert.equal(link(p),'/next-move.html?form=koryo&part=all');p.change('practice','on');assert.equal(link(p),'/next-move.html?form=koryo');
 }finally{await p.stop();}
 for(const [search,part] of [['?part=3',3],['?moves=12-12',partAt(partsOf('koryo',lesson('koryo').poses),movesOf(lesson('koryo').poses)[12].first).n]]){p=await page('koryo',{search});try{assert.equal(link(p),`/next-move.html?form=koryo&part=${part}`,search);}finally{await p.stop();}}
});

test('a part ends when something else is chosen: another part, the whole form, a pose of another part; within the part it goes on from there',async()=>{
 const p=await page('won-hyo'),parts=partsOf('won-hyo',lesson('won-hyo').poses);try{
  p.change('practice','part-2');p.click('btn-play');p.change('practice','part-4');assert.ok(p.playing());near(p.time(),p.win(parts[3].from).start,'goes on with part 4');
  p.click('btn-next');near(p.time(),p.win(parts[3].from+1).start,'Next goes to the next movement');assert.equal(p.$('practice').value,'part-4');
  p.tap(parts[1].poses[0]+1);assert.ok(p.playing());assert.equal(p.$('practice').value,'part-2','a pose of part 2 goes on with part 2');
  await p.run(()=>p.player.resting,200);near(p.time(),p.win(parts[1].to).stop,'to the end of part 2');
  p.change('practice','on');assert.ok(p.playing()&&!p.player.resting);assert.equal(p.$('part-rest').hidden,true);assert.equal(p.$('part-bar').hidden,true);await p.run(()=>p.pose()===p.moves[parts[2].from].first+1);
 }finally{await p.stop();}
});

test('“One move at a time” in the rest between two rounds stops there, also with sounds that report late; Play goes on from there',async()=>{
 for(const [id,search,voice] of [['won-hyo','?moves=17-17',true],['taegeuk-1','?part=1',true],['taegeuk-1','?part=1',false]])for(const half of ['end','start']){
  const p=await page(id,{search,voice,late:true}),what=`${id}${search}, ${half}`;try{
   p.click('btn-play');await p.run(()=>p.player.restingAt===half,200);await p.run((n=>()=>n--<=0)(3));const at=p.time();
   let events=0;for(const x of ['lesson-audio','lesson-effects'])for(const name of ['play','pause'])p.$(x).addEventListener(name,()=>{events++;});
   p.click('btn-step');assert.equal(p.playing(),false,what);await p.run((n=>()=>n--<=0)(40));
   assert.equal(p.playing(),false,`${what}: and stays so`);assert.equal(p.time(),at,what);assert.equal(events,0,`${what}: no sound starts`);
   assert.equal(p.label(),half==='end'?'Again':'Play',what);assert.equal(p.$('part-rest').hidden,true);assert.doesNotMatch(p.$('replay-status').textContent,/^Repeating/);
   const area=search.includes('part')?partsOf(id,lesson(id).poses)[0]:{from:17,to:17};p.click('btn-play');near(p.time(),p.win(area.from).start,`${what}: Play begins again`);
   await p.run(()=>p.time()>at+.2||p.time()>p.win(area.from).start+.2);assert.ok(p.playing(),`${what}: and plays`);await p.run(()=>!p.playing());near(p.time(),p.win(area.from).stop,`${what}: to the end of the move`);
  }finally{await p.stop();}
 }
});

test('leaving the chosen movements while they play goes on with the whole form, to its end: with Next, a pose in the list and the time line',async()=>{
 const ways={next:p=>{for(let i=0;i<4;i++)p.click('btn-next');return 21;},list:p=>{p.tap(5);return 4;},line:p=>{p.slide(p.win(10).start+.5);p.$('lesson-progress').dispatchEvent(p.env.event('change',{bubbles:true}));return 10;}};
 for(const [how,leave] of Object.entries(ways)){
  const p=await page('won-hyo',{search:'?moves=17-20'});try{
   p.click('btn-play');await p.run(()=>p.time()>p.win(17).start+1);const n=leave(p);
   assert.equal(p.$('practice').value,'on',how);assert.ok(p.playing(),how);near(p.time(),p.win(n).start+(how==='line'?.5:0),how);
   await p.run(()=>!p.playing(),200);near(p.time(),lesson('won-hyo').motion.DURATION,`${how}: on to the end of the form`);
  }finally{await p.stop();}
 }
});

test('“More” closes with Escape (before full screen does), when the focus goes on and with a press outside it; its own buttons leave it open',async()=>{
 const p=await page('won-hyo'),box=p.$('lesson-tools'),sum=box.querySelector('summary'),esc=()=>p.env.doc.body.dispatchEvent(p.env.event('keydown',{key:'Escape',bubbles:true})),full=()=>p.env.doc.body.classList.contains('lesson-study');try{
  p.click('study-view');box.open=true;p.$('frame-next').focus();esc();assert.equal(box.open,false);assert.ok(full(),'full screen stays');assert.equal(p.env.doc.activeElement,sum,'the focus is not lost');
  esc();assert.equal(full(),false,'the next Escape leaves full screen');
  box.open=true;p.click('frame-next');p.click('frame-next');assert.equal(box.open,true,'small steps, one after the other');
  p.$('btn-first').focus();p.click('btn-first');assert.equal(box.open,true);assert.equal(p.env.doc.activeElement,sum,'“First pose” is off on the first pose: the focus stays with the box');
  const goes=to=>p.$('btn-last').dispatchEvent(p.env.event('focusout',{bubbles:true,relatedTarget:to}));
  goes(p.$('frame-prev'));goes(null);assert.equal(box.open,true,'within the box, or nowhere (a press in Safari)');goes(p.$('effects-toggle'));assert.equal(box.open,true,'the sound effects are in the box');goes(p.$('player-region').querySelector('[data-lesson-focus]'));assert.equal(box.open,false,'with Tab to a button below it');
  box.open=true;p.click('btn-play');assert.equal(box.open,false,'a press on Play');
 }finally{await p.stop();}
});

test('before the lesson is ready the switch and the buttons of the plan are off, and a day that is checked by then counts',async()=>{
 for(const {lessonUrl} of forms){const html=read(lessonUrl);assert.match(html,/id="btn-step"[^>]* disabled>/,lessonUrl);for(const [button] of html.matchAll(/<button[^>]*data-practice=[^>]*>/g))assert.match(button,/ disabled>/,lessonUrl);}
 const p=await page('won-hyo',{before:env=>{env.doc.getElementById('day-1').checked=true;localStorage.setItem('tkdflow.formDays.v1','{"won-hyo":[2]}');}});try{
  assert.equal(p.$('btn-step').disabled,false);assert.ok(p.$('days-list').querySelectorAll('button').every(b=>!b.disabled));
  assert.ok(p.$('day-1').checked&&p.$('day-2').checked);assert.equal(p.$('days-next').textContent,'· day 3 is next');assert.deepEqual(JSON.parse(localStorage.getItem('tkdflow.formDays.v1')),{'won-hyo':[1,2]});
 }finally{await p.stop();}
});

test('One move at a time inside a part: a stop after each move, then the part begins again',async()=>{
 const p=await page('taegeuk-1'),part=partsOf('taegeuk-1',lesson('taegeuk-1').poses)[1];try{
  p.click('btn-step');p.change('practice','part-2');p.click('btn-play');
  for(let n=part.from;n<=part.to;n++){await p.run(()=>!p.playing());near(p.time(),p.win(n).stop,`movement ${n}`);assert.equal(p.label(),n<part.to?'Next move':'Again');p.click('btn-play');}
  near(p.time(),p.win(part.from).start,'the first one again');assert.match(p.said.at(-1),/Play begins part 2 again\.$/);
 }finally{await p.stop();}
});

test('From … to …: the present movement and three more at first, and the landing after a kick; two numbers the wrong way round still make sense',async()=>{
 const p=await page('won-hyo');try{
  p.tap(18);p.change('practice','range');assert.equal(p.$('range-from').parentNode.hidden,false);const from=Number(p.$('range-from').value);assert.equal(from,moveAt(p.moves,17));assert.equal(Number(p.$('range-to').value),from+4,'movement 20 is a kick, and the foot comes down in 21');
  p.change('range-to',from+1);assert.match(p.note(),/^Repeats movements \d+ to \d+ until you stop it\.$/);p.click('btn-play');await p.run(()=>p.player.resting,200);near(p.time(),p.win(from+1).stop,'to the chosen movement');
  p.change('range-to',from-2);assert.equal(Number(p.$('range-from').value),from-2,'the chosen number holds');assert.equal(Number(p.$('range-to').value),from-2);
  p.click('btn-step');assert.equal(p.note(),`Plays movement ${from-2} once and stops.`);p.click('btn-step');
  p.change('practice','on');assert.equal(p.$('range-from').parentNode.hidden,true);
 }finally{await p.stop();}
});

test('a link opens the part or the movements it names, paused; the page offers that link; Back leads to the lesson as before; a wrong one says so',async()=>{
 for(const [search,choice,first,words] of [['?part=3','part-3',13,'Link to part 3'],['?moves=17-20','range',17,'Link to movements 17 to 20']]){
  const p=await page('won-hyo',{search});try{
   assert.equal(p.playing(),false);assert.equal(p.$('practice').value,choice);assert.equal(moveName(lesson('won-hyo').poses,p.moves[moveAt(p.moves,p.pose()-1)]),`movement ${first}`);
   assert.equal(p.$('pose-link').textContent,words);assert.ok(p.$('pose-link').getAttribute('href').endsWith(`/won-hyo.html${search}#player`),p.$('pose-link').getAttribute('href'));
  }finally{await p.stop();}
 }
 for(const search of ['?part=9','?part=x','?moves=20-17','?moves=3-99']){const p=await page('won-hyo',{search});try{assert.equal(p.$('practice').value,'on',search);assert.equal(p.pose(),1);assert.match(p.$('player-status').textContent,/The lesson starts at the beginning\./,search);}finally{await p.stop();}}
 const p=await page('won-hyo',{search:'?pose=7'});try{assert.equal(p.pose(),7,'old links lead where they did');assert.equal(p.$('pose-link').textContent,'Link to movement 6');}finally{await p.stop();}
});

test('Replay move plays the movement once and stops, also while a part is chosen; then Play goes on with the part',async()=>{
 const p=await page('taegeuk-1');try{
  p.tap(9);p.click('btn-replay-move');await p.run(()=>!p.playing());const end=p.time();   // the whole form
  p.change('practice','part-2');p.tap(9);
  for(const again of [()=>p.click('btn-replay-move'),()=>p.key('r')]){
   again();assert.ok(p.playing());await p.run(()=>!p.playing());assert.equal(p.pose(),9,'it stops on its own pose');near(p.time(),end,'as with the whole form');assert.equal(p.$('practice').value,'part-2','the part stays chosen');
  }
  p.click('btn-play');assert.ok(p.playing());await p.run(()=>p.pose()===10);await p.run(()=>p.player.resting,200);near(p.time(),p.win(partsOf('taegeuk-1',lesson('taegeuk-1').poses)[1].to).stop,'to the end of the part');
 }finally{await p.stop();}
});

test('a part that starts from the list brings Pause into sight: not under the header, not behind the picture, not below a low window',async()=>{
 const p=await page('taegeuk-1'),wrap=p.$('lesson-canvas').closest('.canvas-wrap'),region=wrap.parentNode,at=(el,top,bottom)=>{el.getBoundingClientRect=()=>({top,bottom,height:bottom-top});},play=p.$('btn-play');
 const go=async(high,picture,button,from)=>{env.win.innerHeight=high;at(wrap,...picture);at(region,from,from+900);at(play,...button);env.doc.scrolls.length=0;p.$('move-list').querySelector('.part-play').dispatchEvent(env.event('click',{bubbles:true}));await new Promise(r=>setTimeout(r,420));const [last]=env.doc.scrolls.slice(-1);return last?[last.element.id||'player',last.options.block]:null;},{env}=p;
 at(p.env.doc.querySelector('.navbar')??play,0,69);
 try{
  assert.equal(await go(720,[84,429],[481,533],84),null,'both can be seen: nothing moves');
  assert.deepEqual(await go(720,[69,415],[290,342],-107),[region.id||'player','start'],'Pause is behind the picture, which stays at the top');
  assert.deepEqual(await go(720,[264,609],[700,752],264),[region.id||'player','start'],'Pause is below the window');
  assert.deepEqual(await go(292,[84,284],[336,388],84),['btn-play','end'],'a phone held sideways: both do not fit, and Pause comes first');
 }finally{await p.stop();}
});

test('“Practice this part” in the list and the plan start the part; days that are checked off stay, for this form only',async()=>{
 const p=await page('taegeuk-1');try{
  const plays=p.$('move-list').querySelectorAll('.part-play');assert.equal(plays.length,3);plays[1].dispatchEvent(p.env.event('click',{bubbles:true}));
  assert.ok(p.playing());near(p.time(),p.win(7-(p.moves.length<20?1:0)).start,'part 2');assert.equal(p.$('practice').value,'part-2');
  const press=v=>p.$('days-list').querySelectorAll('[data-practice]').find(b=>b.dataset.practice===v).dispatchEvent(p.env.event('click',{bubbles:true}));
  press('moves-1-12');assert.equal(p.$('practice').value,'range');near(p.time(),p.win(1).start,'both parts so far');assert.match(p.note(),/movements 1 to 12/);
  press('on');assert.equal(p.$('practice').value,'on');assert.ok(p.playing()&&p.time()<1);assert.equal(p.$('part-bar').hidden,true);
  const day=p.$('day-1');day.checked=true;day.dispatchEvent(p.env.event('change',{bubbles:true}));
  assert.equal(p.$('days-next').textContent,'· day 2 is next');assert.deepEqual(JSON.parse(localStorage.getItem('tkdflow.formDays.v1')),{'taegeuk-1':[1]});
 }finally{await p.stop();}
});

test('a small step can be seen: it passes over stillness and never leaves the lesson',()=>{
 for(const {id,motion} of lessons)for(const way of [1,-1]){
  let t=way>0?0:motion.DURATION,n=0;
  while(way>0?t<motion.DURATION:t>0){const next=smallStep(motion,t,way);assert.ok(way>0?next>t:next<t,`${id} at ${t}`);t=next;assert.ok(++n<3000,id);}
  assert.equal(smallStep(motion,t,way),t,`${id}: the end is the end`);
 }
});

/* ── hands-free: a countdown, a pause after each movement, and a view for the mat ── */
test('hands-free, all 23 lessons: one pause after each movement, never inside a combination, as long at every speed, and the form ends by itself',()=>{
 for(const {id,poses,motion,sounds} of lessons)for(const [rate,wait] of [[1,4],[.5,2],[2,8]]){
  const moves=movesOf(poses),p=new LessonTimeline(motion);p.setRate(rate);const seen=[];p.subscribe(e=>seen.push(e.cause));
  p.playPart(practicePart({mode:'wait',wait,moves,motion,sounds,index:0,time:0}));
  const stops=[];let rest=0;
  for(let i=0;p.playing;i++){assert.ok(i<2e5,id);const before=p.resting,at=p.time;p.advance(.05);if(before){rest+=.05;assert.equal(p.playing,true);if(!p.resting){assert.ok(Math.abs(rest-wait)<.06,`${id} ${rate}×: ${rest} s`);rest=0;}}else if(p.resting)stops.push(p.time);assert.ok(p.time>=at,`${id}: nothing jumps back`);}
  assert.deepEqual(stops,moves.slice(0,-1).map(m=>moveWindow(motion,m,sounds).stop),`${id}: after the words and the sounds of each movement`);
  assert.equal(seen.at(-1),'ended');assert.ok(p.atEnd);
 }
});

test('hands-free with a part: after its last movement the pause comes first and then the way back, round after round',()=>{
 const {poses,motion,sounds}=lesson('won-hyo'),moves=movesOf(poses),scope=partsOf('won-hyo',poses)[1],win=n=>moveWindow(motion,moves[n],sounds),p=new LessonTimeline(motion);
 p.playPart(practicePart({mode:'wait',wait:4,scope,moves,motion,sounds,index:0,time:0}));near(p.time,win(scope.from).start,'begins with the part');
 for(let round=0;round<2;round++){
  for(let n=scope.from;n<=scope.to;n++){
   while(!p.resting)p.advance(.05);assert.equal(p.time,win(n).stop);assert.equal(p.restingAt,'wait');assert.equal(p.restLeft,1);
   const said=[];let s=0;while(p.resting){said.push(p.restingAt);p.advance(.05);s+=.05;}
   near(s,n===scope.to?4+PART_REST:4,`movement ${n}`);assert.deepEqual([...new Set(said)],n===scope.to?['wait','end','start']:['wait']);
  }
  near(p.time,win(scope.from).start,'from the start again');
 }
 const one=practicePart({mode:'wait',wait:2,scope:{from:3,to:3},moves,motion,sounds,index:0,time:0});assert.deepEqual([one.wait,one.rest,one.again],[2,REST,win(3).start],'one movement again and again');
});

test('largest() finds the largest size that fits, and the smallest where none does',()=>{
 for(const [low,high,most,want] of [[16,200,77.5,77],[16,200,1e3,200],[16,200,3,16],[16,16,0,16]])assert.equal(largest(low,high,n=>n<=most),want);
});

test('the name in the large view is fitted again when its room changes, not only when the window does',()=>{
 const env=installDom(),before=globalThis.ResizeObserver;let seen=null;globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;seen=this;}observe(el){this.el=el;}disconnect(){}};
 try{
  const make=()=>env.doc.createElement('div'),region=make(),picture=make(),controls=make();env.doc.body.append(region);region.append(picture,controls);
  const mat=createHandsFree({region,picture,controls,onPress(){},onClose(){}}),words=region.querySelector('.mat-words'),name=region.querySelector('.mat-name');
  let room=200;const set=(el,key,get)=>Object.defineProperty(el,key,{configurable:true,get});
  set(words,'clientHeight',()=>room);set(words,'clientWidth',()=>300);set(name,'offsetHeight',()=>parseFloat(name.style.fontSize)*2);set(name,'scrollWidth',()=>100);
  mat.show(true);mat.say('16','Right twin forearm block');assert.equal(name.style.fontSize,'100px');
  assert.equal(seen?.el,words,'it watches the room for the words');room=120;seen.fn();assert.equal(name.style.fontSize,'60px');
 }finally{if(before)globalThis.ResizeObserver=before;else delete globalThis.ResizeObserver;env.restore();}
});

test('with reduced motion too, the name in the large view is as large as it fits, move after move',()=>{
 const env=installDom(),css=read('css/lesson.css');try{
  const make=()=>env.doc.createElement('div'),region=make(),picture=make(),controls=make();env.doc.body.append(region);region.append(picture,controls);
  const mat=createHandsFree({region,picture,controls,onPress(){},onClose(){}}),words=region.querySelector('.mat-words'),name=region.querySelector('.mat-name');
  Object.defineProperty(words,'clientHeight',{get:()=>200});Object.defineProperty(words,'clientWidth',{get:()=>378});
  // The number inside the name has its own transition: without its own rule it would keep its old size.
  const size=measured(name,378,changesAtOnce(css,'.mat-name')&&changesAtOnce(css,'.mat-name *'));mat.show(true);
  for(const [number,text] of [['','Ready stance'],['1','Left low block'],['2','Right side kick'],['3','Right middle punch']]){
   mat.say(number,text);size.settle();assert.ok(name.offsetHeight<=200&&name.scrollWidth<=378,`${text}: not cut off (${size.wanted()} px)`);assert.ok(size.wanted()>40,`${text}: large (${size.wanted()} px)`);
  }
 }finally{env.restore();}
});

test('a sound that begins after the countdown is started once in the press itself, unheard; that reports nothing to the lesson',async()=>{
 const log=[],heard={},audio={paused:true,readyState:4,currentTime:0,playbackRate:1,addEventListener(n,f){heard[n]=f;},play(){log.push('play');this.paused=false;heard.play();return Promise.reject(Object.assign(new Error(),{name:'AbortError'}));},pause(){log.push('pause');this.paused=true;heard.pause();}};
 const told=[],sound=createLessonAudio(audio,{onFail:()=>told.push('fail'),onInterrupt:()=>told.push('interrupt'),onOutsidePlay:()=>told.push('outside')});
 sound.allow();assert.deepEqual(log,['play','pause'],'at once, not in a promise: only the press itself counts');await settle(2);assert.deepEqual(told,[]);assert.equal(sound.enabled,true);
 sound.setEnabled(false);sound.allow();assert.equal(log.length,2,'a voice that is off stays off');
});

const hands=(o={},id='taegeuk-1',more={})=>page(id,{...more,before:env=>{localStorage.setItem('tkdflow.player.v1',JSON.stringify({step:true,pause:4,...o}));more.before?.(env);}});
const matOn=p=>p.env.doc.body.classList.contains('lesson-mat'),paused=p=>p.$('player-region').querySelector('.mat-paused'),counted=p=>{const c=p.$('player-region').querySelector('.count-in');return c.hidden?null:c.textContent;};
const press=(p,el=p.$('lesson-canvas'),move=0)=>{el.dispatchEvent(p.env.event('pointerdown',{bubbles:true,clientX:50,clientY:50}));el.dispatchEvent(p.env.event('click',{bubbles:true,clientX:50+move,clientY:50}));};
const frames=(p,n)=>p.run((k=>()=>k--<=0)(n));

test('hands-free: Play counts 3, 2, 1 in silence, shows each move and its number large, waits, and goes on by itself to the end',async()=>{
 const beeps=[],node=()=>({frequency:{},gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},start(){beeps.push(1);},stop(){}});
 globalThis.AudioContext=class{currentTime=0;resume(){return Promise.resolve();}createOscillator=node;createGain=node;};
 for(const voice of [true,false]){
  beeps.length=0;const p=await hands({voice}),name=()=>p.$('player-region').querySelector('.mat-name').textContent;try{
   assert.equal(p.note(),'Waits 4 seconds after each move, then goes on by itself.');assert.equal(p.$('btn-step').textContent.trim(),'One move, 4 s pause');assert.equal(matOn(p),false);
   p.click('btn-start');assert.ok(matOn(p),'the large view');assert.equal(p.label(),'Pause');const start=p.time(),numbers=[];let t=0;
   while(p.player.restingAt==='lead'){await frames(p,1);if(counted(p)&&counted(p)!==numbers.at(-1))numbers.push(counted(p));if(p.player.restingAt)assert.ok(!p.audible());t+=.05;}
   assert.deepEqual(numbers,['3','2','1']);near(t,COUNT,'the countdown');assert.equal(beeps.length,voice?3:0,'a beep for each number, with the voice on');await frames(p,1);assert.equal(counted(p),null);assert.ok(p.time()-start<.2);
   for(let n=voice?0:1;n<4;n++){
    await p.run(()=>p.player.resting);near(p.time(),p.win(n).stop,`movement ${n}`);const what=name();let s=0;
    while(p.player.resting){await frames(p,1);s+=.05;if(!p.player.resting)break;assert.ok(!p.audible(),'silent');assert.equal(name(),what,'the name of the move that is to be done stays');}
    near(s,4,`the pause after movement ${n}`);assert.equal(what,n?`Movement ${n} ${lesson('taegeuk-1').poses[p.moves[n].last].name}`:lesson('taegeuk-1').poses[0].name);
    await frames(p,1);assert.ok(p.playing());near(p.time(),p.win(n+1).start,'and on');
   }
   p.player.seek(p.win(p.moves.length-2).start+.1);p.click('btn-play');await p.run(()=>!p.playing(),90);
   near(p.time(),lesson('taegeuk-1').motion.DURATION,'the end');assert.equal(p.$('lesson-offer').hidden,false);assert.equal(paused(p).textContent,'The end. Press the picture to begin again.');
   if(voice){beeps.length=0;p.click('voice-toggle');press(p);assert.equal(p.player.restingAt,'lead');await p.run(()=>!p.player.resting);assert.equal(beeps.length,0,'without the voice it counts without a sound');}
  }finally{await p.stop();}
 }
 delete globalThis.AudioContext;
});

test('hands-free: a press on the picture or the words pauses in every state, another one goes on; turning the camera does neither; a hidden page pauses',async()=>{
 const p=await hands();try{
  p.click('btn-play');await frames(p,10);press(p);assert.equal(p.playing(),false,'in the countdown');await frames(p,1);assert.equal(counted(p),null);assert.equal(paused(p).hidden,false);assert.equal(paused(p).textContent,'Paused. Press the picture to go on.');
  press(p);assert.ok(p.playing());assert.equal(p.player.lead,COUNT,'it counts again: the learner has to walk back');assert.equal(paused(p).hidden,false);await frames(p,1);assert.equal(paused(p).hidden,true);
  await p.run(()=>p.time()>p.win(1).start+.5);press(p,p.$('lesson-canvas'),40);assert.ok(p.playing(),'a drag turns the camera');
  press(p,p.$('player-region').querySelector('.mat-name'));assert.equal(p.playing(),false,'in a move');const at=p.time();press(p);await p.run(()=>!p.player.resting);near(p.time(),at,'on from there');
  await p.run(()=>p.player.restingAt==='wait');const n=moveAt(p.moves,p.pose()-1);await frames(p,20);press(p);assert.equal(p.playing(),false,'in the pause');assert.ok(!p.audible());
  press(p);near(p.time(),p.win(n+1).start,'the move was done: the next one');await p.run(()=>p.player.restingAt==='wait');near(p.time(),p.win(n+1).stop,'and its pause');
  p.env.doc.visibilityState='hidden';p.env.doc.dispatchEvent(p.env.event('visibilitychange'));assert.equal(p.playing(),false);const held=p.time();await frames(p,100);assert.equal(p.time(),held,'nothing goes on unseen');assert.ok(!p.audible());p.env.doc.visibilityState='visible';
  p.click('btn-prev');press(p,p.$('btn-play'));assert.equal(p.playing(),true,'a press on a button counts once');
 }finally{await p.stop();}
});

test('hands-free: Previous, Next and a pose go on with that move, without counting; changing the pause while it runs jumps nowhere',async()=>{
 const p=await hands({count:false});try{
  p.click('btn-play');assert.equal(p.player.restingAt,null,'the countdown can be turned off');await p.run(()=>p.time()>p.win(3).start+.3,90);
  p.click('btn-prev');assert.ok(p.playing());near(p.time(),p.win(2).start,'Previous');await p.run(()=>p.player.resting);p.click('btn-prev');near(p.time(),p.win(1).start,'Previous in the pause');
  await p.run(()=>p.player.resting);near(p.time(),p.win(1).stop,'and its pause');p.click('btn-next');near(p.time(),p.win(2).start,'Next');p.tap(5);assert.ok(p.playing());
  await p.run(()=>p.time()>p.win(4).start+.4);let at=p.time();p.change('next-move','2');assert.ok(p.playing());near(p.time(),at,'another pause');await p.run(()=>p.player.resting);let s=0;while(p.player.resting){await frames(p,1);s+=.05;}near(s,2,'holds at once');
  await p.run(()=>p.player.resting);at=p.time();p.change('next-move','0');assert.equal(p.playing(),false,'with Play from now on: the move is over');assert.equal(p.time(),at);assert.equal(p.label(),'Next move');
  p.change('next-move','8');p.click('btn-play');await p.run(()=>p.player.resting);p.change('next-move','on');assert.ok(p.playing()&&!p.player.resting,'without a stop');assert.equal(p.$('btn-step').getAttribute('aria-checked'),'false');
 }finally{await p.stop();}
});

test('“Repeat the whole form” begins again after a longer pause, with and without hands-free; the page keeps its link to the pose',async()=>{
 for(const pause of [0,2]){
  const p=await page('taegeuk-1',{before:()=>localStorage.setItem('tkdflow.player.v1',JSON.stringify({step:!!pause,pause,count:false}))}),end=lesson('taegeuk-1').motion.DURATION;try{
   p.change('practice','all');assert.equal(p.$('part-bar').hidden,true);assert.equal(p.$('pose-link').textContent,'Link to the ready position');
   assert.equal(p.note(),pause?'Waits 2 seconds after each move, then goes on by itself. Repeats the whole form until you stop it.':'Repeats the whole form until you stop it.');
   p.tap(p.moves.length);p.click('btn-play');await p.run(()=>p.player.resting&&p.time()===end,120);let s=0;const words=new Set();
   while(p.player.resting){words.add(p.$('part-rest').textContent);if(!p.$('part-rest').hidden)assert.equal(p.$('player-region').querySelector('.mat-name').textContent,p.$('part-rest').textContent,'in the large view too');await frames(p,1);s+=.05;}
   near(s,pause+PART_REST,'the pause');assert.deepEqual([...words].filter(Boolean),['End. Go back to where it starts.','Once more, from the ready position.']);assert.equal(words.has(''),pause>0,'first the last move, then the way back');
   assert.ok(p.playing()&&p.time()<.2);assert.equal(p.$('practice').value,'all');assert.equal(p.$('lesson-offer').hidden,true);
  }finally{await p.stop();}
 }
});

test('the countdown alone: for Play, not for “Replay move”; the press starts the voice once so that it may speak later',async()=>{
 const p=await page('taegeuk-1',{late:true});try{
  p.click('btn-count');let plays=0;p.$('lesson-audio').addEventListener('play',()=>plays++);const own=p.$('lesson-audio').play;let calls=0;p.$('lesson-audio').play=()=>{calls++;return own();};
  p.click('btn-play');assert.equal(calls,1,'in the press');assert.ok(!p.audible());assert.equal(p.player.restingAt,'lead');assert.equal(matOn(p),false,'the usual view');assert.equal(p.said.at(-1),'Starts in 3 seconds.');
  await p.run(()=>!p.player.resting);await p.run(()=>p.time()>1);assert.ok(p.playing()&&p.audible());p.click('btn-play');
  p.click('btn-replay-move');assert.equal(p.player.restingAt,null);p.click('btn-play');p.click('btn-play');assert.equal(p.player.restingAt,null,'a replay goes on to its end');await p.run(()=>!p.playing());
 }finally{await p.stop();}
});

test('the large view goes back to what was there before: the page or full screen; with Escape too, and the keyboard goes on at Play',async()=>{
 const p=await hands(),full=()=>p.env.doc.body.classList.contains('lesson-study'),close=()=>p.$('player-region').querySelector('.mat-close'),esc=()=>p.env.doc.body.dispatchEvent(p.env.event('keydown',{key:'Escape',bubbles:true}));try{
  p.click('btn-play');assert.ok(matOn(p)&&full());assert.equal(close().textContent,'End');close().focus();close().click();assert.ok(!matOn(p)&&!full());assert.equal(p.playing(),false,'End is the end, as in the warm-up');assert.equal(p.env.doc.activeElement,p.$('btn-play'));
  p.click('study-view');p.click('btn-play');assert.ok(matOn(p));assert.equal(close().textContent,'Show all controls');close().click();assert.ok(!matOn(p)&&full()&&p.playing(),'here it only shows the controls');
  p.click('btn-play');p.click('btn-play');assert.ok(matOn(p));esc();assert.ok(!matOn(p)&&full(),'back to full screen');esc();assert.equal(full(),false);
 }finally{await p.stop();}
});

test('hands-free from “Practice this part”, far below the player: the keyboard stays with Play, and closing the large view brings the player into sight',async()=>{
 const p=await hands(),{doc,win}=p.env,later=ms=>new Promise(r=>setTimeout(r,ms)),wrap=doc.querySelector('.canvas-wrap'),play=p.$('btn-play'),close=p.$('player-region').querySelector('.mat-close');try{
  win.innerHeight=664;wrap.rect={top:0,bottom:300,height:300};play.rect={top:600,bottom:650};
  const start=doc.querySelectorAll('.part-play')[1];start.focus();start.click();assert.ok(matOn(p)&&p.playing());assert.equal(doc.activeElement,play,'the button in the list is behind the large view');assert.deepEqual(play.focusCalls.at(-1),{preventScroll:true});
  await later(400);assert.equal(doc.scrolls.length,0,'nothing scrolls in the large view');
  wrap.rect={top:-871,bottom:-645,height:226};play.rect={top:-1447,bottom:-1395};close.click();await later(20);assert.deepEqual(doc.scrolls.map(s=>s.element===wrap.parentNode&&s.options.block),['start']);assert.equal(doc.activeElement,play);assert.equal(p.playing(),false);
  p.click('btn-play');assert.ok(matOn(p));doc.scrolls.length=0;wrap.rect={top:190,bottom:416,height:226};play.rect={top:457,bottom:509};close.click();await later(20);assert.equal(doc.scrolls.length,0,'a player that can be seen stays where it is');
 }finally{await p.stop();}
});

test('the name in the large view is read out when somebody goes on by hand, and not while the lesson plays',async()=>{
 const p=await hands({count:false}),name=()=>p.$('player-region').querySelector('.mat-name'),live=()=>name().getAttribute('aria-live');try{
  p.click('btn-play');assert.equal(live(),'off');press(p);assert.equal(live(),'polite');p.click('btn-next');assert.match(name().textContent,/^Movement 1 /);assert.equal(live(),'polite');press(p);assert.equal(live(),'off');
 }finally{await p.stop();}
});

test('the line about a voice that is off waits until the countdown is over, and is told once',async()=>{
 const p=await page('taegeuk-1',{before:()=>localStorage.setItem('tkdflow.player.v1',JSON.stringify({voice:false,count:true}))}),note=p.$('voice-off'),status=p.$('voice-status');let told=0;try{
  assert.equal(note.hidden,false,'before Play');const text=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Object.getPrototypeOf(status)),'textContent');
  Object.defineProperty(status,'textContent',{configurable:true,get:()=>text.get.call(status),set(v){if(v)told++;text.set.call(status,v);}});
  p.click('btn-play');while(p.player.resting){assert.equal(note.hidden,true,'the number has the picture for itself');await frames(p,1);}
  await frames(p,2);assert.equal(note.hidden,false);assert.equal(told,0);await p.run(()=>p.pose()>2);assert.equal(note.hidden,true,'until the next pose');
 }finally{await p.stop();}
});

test('the number of the countdown gets another size when the picture does',()=>{
 const env=installDom(),before=globalThis.ResizeObserver,seen=[];globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(el){seen.push([el,this.fn]);}};
 try{
  const make=()=>env.doc.createElement('div'),region=make(),picture=make(),controls=make();env.doc.body.append(region);region.append(picture,controls);let high=300;
  Object.defineProperty(picture,'clientWidth',{get:()=>400});Object.defineProperty(picture,'clientHeight',{get:()=>high});
  const mat=createHandsFree({region,picture,controls,onPress(){},onClose(){}}),count=region.querySelector('.count-in');
  assert.equal(mat.count(3),true);assert.equal(count.style.fontSize,'180px');high=200;for(const [el,fn] of seen)if(el===picture)fn();assert.equal(count.style.fontSize,'120px');
 }finally{if(before)globalThis.ResizeObserver=before;else delete globalThis.ResizeObserver;env.restore();}
});

test('a finger that scrolls the page from the time line: the lesson goes on where it was, without counting, without the large view, with the same movements',async()=>{
 const swipe=(p,to)=>{const line=p.$('lesson-progress'),touch=type=>line.dispatchEvent(Object.assign(p.env.event(type,{bubbles:true}),{pointerType:'touch'}));touch('pointerdown');p.slide(to);assert.equal(p.playing(),false);touch('pointercancel');};
 let p=await page('taegeuk-1',{before:()=>localStorage.setItem('tkdflow.player.v1',JSON.stringify({count:true}))});try{
  p.click('btn-play');await frames(p,20);const lead=p.player.lead;swipe(p,60);near(p.player.lead,lead,'in the countdown it counts on');await p.run(()=>!p.player.resting);await p.run(()=>p.time()>2);
  const at=p.time();swipe(p,60);assert.ok(p.playing());assert.equal(p.time(),at);assert.equal(p.player.restingAt,null);await frames(p,2);assert.equal(counted(p),null);assert.ok(p.time()>at);
 }finally{await p.stop();}
 p=await hands();try{
  p.change('practice','range');p.change('range-from','3');p.change('range-to','5');p.click('study-view');p.click('btn-play');p.$('player-region').querySelector('.mat-close').click();await p.run(()=>p.player.restingAt===null&&p.time()>p.win(3).start+.3);
  const at=p.time();swipe(p,90);assert.ok(p.playing());assert.equal(p.time(),at);assert.equal(p.player.restingAt,null);assert.equal(matOn(p),false);assert.equal(p.$('practice').value,'range');
  await p.run(()=>p.player.restingAt==='wait');near(p.time(),p.win(3).stop,'and the pause comes');swipe(p,90);assert.equal(p.player.restingAt,'wait','a pause stays a pause');near(p.time(),p.win(3).stop,'after the same move');
 }finally{await p.stop();}
});

test('a pause that is chosen while the lesson plays: the usual view shows how much of it is left, too',async()=>{
 const p=await page('taegeuk-1'),line=()=>p.$('player-region').querySelector('.page-line'),share=()=>Number(/scaleX\(([\d.]+)\)/.exec(line().children[0].style.transform)[1]);try{
  p.click('btn-play');await frames(p,10);assert.equal(line().hidden,true);p.change('next-move','4');assert.equal(matOn(p),false);
  await p.run(()=>p.player.restingAt==='wait');await frames(p,1);assert.equal(line().hidden,false);const full=share();await frames(p,40);near(full-share(),.5,'two of four seconds');
  await p.run(()=>!p.player.resting);await frames(p,1);assert.equal(line().hidden,true);p.click('btn-play');p.click('btn-play');await p.run(()=>p.player.restingAt==='wait');await frames(p,1);assert.ok(matOn(p));assert.equal(line().hidden,true,'the large view has its own');
 }finally{await p.stop();}
});

test('the screen stays on through the countdown and the pauses',async()=>{
 const log=[],own=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{configurable:true,value:{wakeLock:{request:async()=>{log.push('on');return {addEventListener(){},release:async()=>{log.push('off');}};}}}});
 try{const p=await hands();try{p.click('btn-play');await p.run(()=>p.player.restingAt==='wait');await frames(p,40);assert.deepEqual(log,['on']);p.click('btn-play');await settle(2);assert.deepEqual(log,['on','off']);}finally{await p.stop();}}
 finally{if(own)Object.defineProperty(globalThis,'navigator',own);else delete globalThis.navigator;}
});

test('hands-free is offered under “More” on all 23 pages, off until the lesson is ready, and with the pauses the player knows',()=>{
 for(const {lessonUrl} of forms){const html=read(lessonUrl),box=html.slice(html.indexOf('<details class="lesson-tools"'),html.indexOf('</details>',html.indexOf('<details class="lesson-tools"')));
  assert.deepEqual([...box.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),['on','0',...PAUSES.map(String)],lessonUrl);assert.match(box,/id="next-move" [^>]*disabled>/);assert.match(box,/id="btn-count" role="switch" aria-checked="false" disabled>/);
  assert.match(box,/<span>Count <span>3-2-1<\/span> first<\/span><\/button>/,lessonUrl);}
 assert.match(read('css/lesson.css'),/#btn-count span span \{ white-space: nowrap; \}/,'3-2-1 is not broken in two');
});

/* ── “Do it with me”, the list behind “Movement 10 of 18”, and a remote for slides ── */
const SETTINGS='tkdflow.player.v1',settingsNow=()=>JSON.parse(localStorage.getItem(SETTINGS)??'null'),studyOn=p=>p.env.doc.body.classList.contains('lesson-study');
const goToList=p=>p.env.doc.querySelector('dialog.goto'),signs=p=>['in-study','in-mat'].map(name=>p.env.doc.querySelector(`.goto-open.${name}`));
const tell=(p,k,o={})=>{const target=o.target??p.env.doc.body,e=p.env.event('keydown',{key:k,bubbles:true,cancelable:true,...o});e.target=target;target.dispatchEvent(e);return e;};

test('“Do it with me”: one press gives the large view, the countdown and 4 seconds after each move; “After each move” shows it, and the next lesson opens as before',async()=>{
 const p=await page('taegeuk-1');try{
  assert.equal(p.$('btn-with-me').disabled,false);p.click('btn-with-me');
  assert.ok(matOn(p)&&p.playing());assert.equal(p.player.restingAt,'lead');assert.equal(p.player.lead,COUNT);assert.equal(p.$('lesson-start').hidden,true);
  assert.equal(p.$('next-move').value,'4');assert.equal(p.$('btn-step').textContent.trim(),'One move, 4 s pause');assert.equal(settingsNow(),null,'tried once, not chosen for good');
  await p.run(()=>p.player.restingAt==='wait');let s=0;while(p.player.resting){await frames(p,1);s+=.05;}near(s,4,'the pause');assert.ok(p.playing(),'and on by itself');
  await p.run(()=>p.time()>p.win(1).start+.3);const at=p.time();tell(p,'Escape');assert.equal(matOn(p),false);p.click('btn-with-me');assert.ok(matOn(p)&&p.playing());near(p.time(),at,'while it runs, it only brings the large view back');
  p.change('next-move','8');assert.equal(settingsNow().pause,8,'a pause that is chosen is kept');
 }finally{await p.stop();}
});

test('“Do it with me” takes the pause that was chosen last, goes on from the movement on the screen, and practices the part that is chosen',async()=>{
 let p=await page('taegeuk-1',{before:()=>localStorage.setItem(SETTINGS,'{"pause":8,"step":false}')});try{
  p.tap(6);assert.equal(moveAt(p.moves,p.pose()-1),5);p.click('btn-with-me');assert.equal(p.$('next-move').value,'8');near(p.time(),p.win(5).start,'the movement on the screen, from its beginning');assert.deepEqual(settingsNow(),{pause:8,step:false});
 }finally{await p.stop();}
 p=await page('taegeuk-1');try{p.change('practice','part-2');p.click('btn-with-me');assert.equal(p.$('practice').value,'part-2');near(p.time(),p.win(6).start,'part 2');assert.match(p.note(),/^Waits 4 seconds after each move, then goes on by itself\. Repeats /);}finally{await p.stop();}
});

test('“Do it with me” is on the picture of all 23 lessons, off until she is there, and away while the link to the next form has its corner',async()=>{
 for(const {lessonUrl} of forms){const html=read(lessonUrl),wrap=html.slice(html.indexOf('<div class="canvas-wrap">'),html.indexOf('<div class="progress-wrap">'));assert.match(wrap,/<button type="button" class="lesson-with-me" id="btn-with-me" disabled><span>Do it with me<\/span>/,lessonUrl);}
 const p=await page('taegeuk-1',{voice:false});try{
  p.click('btn-last');p.player.seek(p.win(p.moves.length-2).start);p.click('btn-play');await p.run(()=>!p.playing(),90);assert.equal(p.$('lesson-offer').hidden,false);assert.equal(p.$('btn-with-me').hidden,true);
  p.click('btn-first');assert.equal(p.$('btn-with-me').hidden,false);
 }finally{await p.stop();}
});

test('the list behind “Movement 10 of 18”: every movement with its number and name; a press goes there; Escape, Close and a press beside it close only the list',async()=>{
 const p=await page('taegeuk-1');try{
  const [line,sign]=signs(p),list=goToList(p),rows=list.querySelectorAll('.goto-row');assert.equal(rows.length,p.moves.length);
  assert.deepEqual([0,1,5,rows.length-1].map(n=>rows[n].querySelector('.move-num').textContent),['R','1','5–6','E']);assert.match(rows[1].textContent,/Left low block/);
  p.click('study-view');assert.ok(studyOn(p));const open=el=>el.dispatchEvent(p.env.event('click',{bubbles:true}));
  open(line);assert.equal(!!list.open,true);assert.equal(p.env.doc.activeElement,rows[0],'the present movement has the focus');assert.equal(rows[0].getAttribute('aria-current'),'step');
  open(rows[9]);assert.equal(!!list.open,false);assert.equal(moveAt(p.moves,p.pose()-1),9);assert.equal(line.textContent,p.$('move-counter').textContent);assert.match(line.textContent,/^Movement 10 of 18/);
  for(const close of [()=>tell(p,'Escape'),()=>open(list),()=>open(list.querySelector('.goto-close'))]){open(line);assert.equal(!!list.open,true);assert.equal(rows[9].getAttribute('aria-current'),'step');p.$('player-region').focus();close();assert.equal(!!list.open,false);assert.ok(studyOn(p),'full screen stays');assert.equal(p.env.doc.activeElement,line,'the button has the focus, not the whole player: Safari would show the card about the keys');}
  open(line);open(list.querySelector('.goto-box'));assert.equal(!!list.open,true,'a press inside keeps it');
  tell(p,'Escape');tell(p,'Escape');assert.equal(studyOn(p),false,'the next Escape leaves full screen');
  p.click('btn-with-me');await p.run(()=>!p.player.resting);open(sign);open(rows[3]);assert.ok(matOn(p)&&p.playing(),'she goes on from there');near(p.time(),p.win(3).start,'movement 3');assert.equal(sign.textContent,'Movement 3 of 18');
 }finally{await p.stop();}
 const css=read('css/lesson.css');assert.match(css,/\.goto-open \{[^}]*display: none/,'nothing new on the page itself');
});

test('a remote for slides: in full screen and in the large view its keys and the arrows go by movement; on the page they do what they did',async()=>{
 const p=await page('taegeuk-1'),at=()=>moveAt(p.moves,p.pose()-1);try{
  assert.equal(tell(p,'PageDown').defaultPrevented,false,'the page scrolls');assert.equal(at(),0);p.key('ArrowRight');assert.equal(p.pose(),1);assert.ok(p.time()>0&&p.time()<.1,'a tiny step');p.click('btn-first');
  p.click('study-view');tell(p,'PageDown');assert.equal(at(),1);tell(p,'ArrowRight');assert.equal(at(),2);p.key('ArrowRight');assert.equal(at(),3);
  tell(p,'PageUp');assert.equal(at(),2);p.key('ArrowLeft');assert.equal(at(),1);assert.equal(tell(p,'PageDown').defaultPrevented,true,'and nothing scrolls');assert.equal(at(),2);
  p.change('practice','on');tell(p,'PageDown',{target:p.$('practice')});assert.equal(at(),3,'also after a list was used');tell(p,'ArrowRight',{target:p.$('practice')});assert.equal(at(),3,'whose arrow keys stay its own');tell(p,'PageDown',{ctrlKey:true});assert.equal(at(),3);
  signs(p)[0].dispatchEvent(p.env.event('click',{bubbles:true}));tell(p,'PageDown');assert.equal(at(),3,'nothing moves behind the open list');tell(p,'Escape');
  p.click('btn-with-me');assert.ok(matOn(p));tell(p,'PageDown');assert.equal(at(),4);assert.ok(p.playing(),'and she goes on with it');tell(p,'ArrowLeft');assert.equal(at(),3);
  p.click('btn-last');tell(p,'PageDown');assert.equal(at(),p.moves.length-1,'after the last there is none');
 }finally{await p.stop();}
});

test('beside “From … to …” there is a second Play for what was chosen: the picture that stays at the top may lie over the first',async()=>{
 const p=await page('taegeuk-1');try{
  const near2=p.$('btn-play-part');assert.equal(near2.hidden,true,'not with the whole form');p.change('practice','range');p.change('range-from',3);p.change('range-to',5);
  assert.equal(near2.hidden,false);assert.match(near2.textContent.trim(),/^Play movements 3 to 6$/);near2.focus();p.click('btn-play-part');
  assert.ok(p.playing());near(p.time(),p.win(3).start,'from the first of them');assert.equal(near2.hidden,true);assert.equal(p.env.doc.activeElement,p.$('btn-play'),'the keyboard goes on from Pause');
  p.click('btn-play');assert.equal(near2.hidden,false);
 }finally{await p.stop();}
 for(const {lessonUrl} of forms)assert.match(read(lessonUrl),/id="practice-note"[^]{0,40}<\/p>\s*<button type="button" class="lesson-play-part" id="btn-play-part" hidden>/,lessonUrl);
});

test('the list of movements on a phone says how many there are, opens to its full length, and fades at its lower edge while there is more',async()=>{
 for(const {lessonUrl,moves} of forms)assert.ok(read(lessonUrl).includes(`id="btn-all-moves" aria-expanded="false" aria-controls="move-list">Show all ${moves} movements</button>`),lessonUrl);
 const p=await page('taegeuk-1');try{
  const list=p.$('move-list'),button=p.$('btn-all-moves');Object.defineProperties(list,{clientHeight:{configurable:true,value:420},scrollHeight:{configurable:true,value:1447}});
  list.scrollTop=0;list.dispatchEvent(p.env.event('scroll'));assert.equal(list.parentNode.classList.contains('at-end'),false);list.scrollTop=1027;list.dispatchEvent(p.env.event('scroll'));assert.equal(list.parentNode.classList.contains('at-end'),true);
  p.click('btn-all-moves');assert.equal(button.getAttribute('aria-expanded'),'true');assert.equal(button.textContent,'Show fewer movements');assert.ok(list.classList.contains('is-whole'));
  p.click('btn-all-moves');assert.equal(button.textContent,'Show all 18 movements');assert.equal(list.classList.contains('is-whole'),false);
 }finally{await p.stop();}
 assert.match(read('css/lesson.css'),/\.move-list\.is-whole \{[^}]*max-height: none/);assert.match(read('css/lesson-noscript.css'),/\.move-list-all/,'without a script the list is whole anyway');
});

/* ── the large view in front of a class: “Wait for me”, a remote that plays the move, the black key, “From behind”, the small lines ── */
const inMat=(p,cls)=>p.$('player-region').querySelector(`.${cls}`),shownIn=(p,cls)=>{const el=inMat(p,cls);return el.hidden?'':el.textContent;},moveNow=p=>moveAt(p.moves,p.pose()-1);
const ended=p=>p.run(()=>!p.playing(),40);

test('“Do it with me” keeps “Wait for me”: one move for each press on the picture, Play, Next, the arrow or Page Down, and the words say that it waits',async()=>{
 const p=await page('taegeuk-1',{voice:false});try{
  p.change('next-move','0');p.click('btn-with-me');assert.ok(matOn(p)&&p.playing());assert.equal(p.$('next-move').value,'0','the choice stays');assert.equal(p.player.restingAt,null,'no countdown');assert.equal(shownIn(p,'mat-waits'),'');
  await ended(p);assert.equal(moveNow(p),1);near(p.time(),p.win(1).stop,'the end of the move');await frames(p,200);assert.equal(moveNow(p),1,'she stands there');assert.equal(shownIn(p,'mat-waits'),'Press for the next move');assert.equal(paused(p).hidden,true,'nothing lies over her feet');
  let n=1;for(const [how,go] of Object.entries({picture:()=>press(p),play:()=>p.click('btn-play'),next:()=>p.click('btn-next'),arrow:()=>tell(p,'ArrowRight'),remote:()=>tell(p,'PageDown')})){
   n++;go();await frames(p,2);assert.ok(p.playing(),how);near(p.time()-.1,p.win(n).start,`${how}: from the beginning of movement ${n}`);await ended(p);near(p.time(),p.win(n).stop,`${how}: to its end`);}
  tell(p,'PageUp');assert.equal(moveNow(p),n-1);assert.equal(p.playing(),false);await frames(p,1);assert.equal(shownIn(p,'mat-waits'),'Press to see this move');
  goToList(p).querySelectorAll('.goto-row')[3].dispatchEvent(p.env.event('click',{bubbles:true}));assert.ok(p.playing(),'a movement from the list is shown too');near(p.time(),p.win(3).start,'movement 3');
 }finally{await p.stop();}
});

test('“Wait for me” in the large view changes how it goes on, for this visit only, and gives the pause back that was there before',async()=>{
 const p=await page('taegeuk-1',{voice:false,before:()=>localStorage.setItem(SETTINGS,'{"pause":8,"step":false,"count":false}')}),pressed=()=>p.$('mat-pace').getAttribute('aria-pressed');try{
  p.click('btn-with-me');await frames(p,1);assert.equal(pressed(),'false');p.click('mat-pace');await frames(p,1);assert.equal(pressed(),'true');assert.ok(p.playing(),'in the middle of a move nothing jumps');await ended(p);assert.equal(moveNow(p),1);
  p.click('mat-pace');await frames(p,1);assert.equal(pressed(),'false');assert.equal(p.$('next-move').value,'8');assert.ok(p.playing()&&moveNow(p)===2,'she stood waiting: now she goes on');
  await p.run(()=>p.player.restingAt==='wait');p.click('mat-pace');assert.equal(p.playing(),false,'in the pause: the move is over, and she waits');assert.deepEqual(settingsNow(),{pause:8,step:false,count:false,voice:false});
 }finally{await p.stop();}
});

test('a part at the instructor’s own pace: after its last move the next press begins it again, also with a remote; the large view says once what is repeated',async()=>{
 const p=await page('taegeuk-1',{voice:false});try{
  p.change('practice','part-2');p.change('next-move','0');p.click('btn-with-me');await frames(p,1);const part=partsOf('taegeuk-1',lesson('taegeuk-1').poses)[1];
  assert.equal(shownIn(p,'mat-round'),`Repeats ${part.words}`);await ended(p);tell(p,'PageDown');await frames(p,1);assert.equal(shownIn(p,'mat-round'),'','only with the first movement');
  while(moveNow(p)<part.to){await ended(p);tell(p,'PageDown');await frames(p,1);}await ended(p);assert.equal(shownIn(p,'mat-waits'),'Press for part 2 again');
  tell(p,'PageDown');await frames(p,1);assert.ok(p.playing());assert.equal(moveNow(p),part.from);assert.equal(p.$('practice').value,'part-2');
 }finally{await p.stop();}
});

test('in full screen Page Down plays the next movement and stops at its end; Next and the arrows show its picture as before',async()=>{
 const p=await page('taegeuk-1',{voice:false});try{
  p.click('study-view');tell(p,'PageDown');await frames(p,2);assert.ok(p.playing());near(p.time()-.1,p.win(1).start,'from its beginning');await ended(p);near(p.time(),p.win(1).stop,'to its end');assert.equal(matOn(p),false);
  tell(p,'ArrowRight');assert.equal(p.playing(),false);assert.equal(moveNow(p),2);p.click('btn-next');assert.equal(p.playing(),false);assert.equal(moveNow(p),3);
  tell(p,'PageUp');assert.equal(moveNow(p),2);assert.equal(p.playing(),false);p.click('btn-play');await p.run(()=>p.time()>p.win(4).start);assert.ok(p.playing(),'Play goes through the whole form as before');
  p.click('btn-last');const at=p.time();tell(p,'PageDown');assert.equal(p.time(),at,'after the last there is none');
 }finally{await p.stop();}
});

test('the black key of a remote: “.”, and B once Page Up or Page Down was used; any key or press makes it light and does nothing else',async()=>{
 const p=await page('taegeuk-1',{voice:false}),dark=()=>!p.env.doc.querySelector('.dark-screen').hidden,behind=()=>p.$('camera-status').textContent;try{
  tell(p,'.');assert.equal(dark(),false,'not on the page');p.click('study-view');tell(p,'b',{target:p.$('player-region')});assert.equal(dark(),false,'B is a key of the camera');
  tell(p,'.');assert.equal(dark(),true);assert.match(p.env.doc.querySelector('.dark-screen').textContent,/Press any key/);const at=p.pose();tell(p,'Shift');assert.equal(dark(),true);tell(p,'PageDown');assert.equal(dark(),false);assert.equal(p.pose(),at,'the key only makes it light');
  tell(p,'PageDown');await frames(p,3);tell(p,'b',{target:p.$('player-region')});assert.equal(dark(),true);assert.equal(p.playing(),false,'nobody speaks in the dark');tell(p,'b');assert.equal(dark(),false);assert.equal(p.playing(),false);
  tell(p,'B',{shiftKey:true});assert.equal(dark(),false,'Shift with B stays with the camera');tell(p,'.');p.env.doc.querySelector('.dark-screen').dispatchEvent(p.env.event('click',{bubbles:true}));assert.equal(dark(),false);
  tell(p,'.');tell(p,'Escape');assert.equal(dark(),false);assert.ok(studyOn(p),'Escape too only makes it light');
  tell(p,'.');tell(p,'.',{repeat:true});assert.equal(dark(),true,'the key may be held a little too long');const down=p.env.event('mousedown',{bubbles:true,cancelable:true});p.env.doc.querySelector('.dark-screen').dispatchEvent(down);assert.ok(down.defaultPrevented,'the focus stays where it was');tell(p,'PageDown');assert.equal(dark(),false);
 }finally{await p.stop();}
});

test('the large view names the turn and the Korean name; an ATA lesson, whose Korean names are not known, has no empty line',async()=>{
 for(const id of ['taegeuk-1','chon-ji','songahm-1']){const style=id==='chon-ji'?'itf':'wt',poses=id==='songahm-1'?lesson(id).poses:withNames(lesson(id).poses,JSON.parse(read(`data/names-${style}.json`)),id),p=await page(id,{voice:false,poses});try{
  p.click('study-view');p.click('btn-with-me');const row=n=>goToList(p).querySelectorAll('.goto-row')[n].dispatchEvent(p.env.event('click',{bubbles:true}));
  for(let n=1;n<6;n++){row(n);const pose=lesson(id).poses[p.pose()-1],turn=/Turn (left|right) \d+°/.exec(p.$('move-counter').textContent)?.[0]??'';assert.equal(shownIn(p,'mat-turn'),turn,`${id} ${n}`);
   const said=p.$('move-korean').textContent,named=shownIn(p,'mat-korean');if(id==='songahm-1')assert.equal(named,'');else assert.ok(named&&said.includes(named.split(' · ')[0]),`${id} ${n}: ${named}`);assert.ok(inMat(p,'mat-name').textContent.endsWith(pose.name));}
 }finally{await p.stop();}}
});

test('the small lines take at most a fifth of the size of the name, and the Korean name goes first where there is no room',()=>{
 const env=installDom();try{
  const make=()=>env.doc.createElement('div'),region=make(),picture=make(),controls=make();env.doc.body.append(region);region.append(picture,controls);
  const mat=createHandsFree({region,picture,controls,onPress(){},onClose(){}}),q=c=>region.querySelector(`.${c}`),px=c=>parseFloat(q(c).style.fontSize);let room=200;
  Object.defineProperty(q('mat-words'),'clientHeight',{get:()=>room});Object.defineProperty(q('mat-words'),'clientWidth',{get:()=>300});
  for(const [c,lines] of [['mat-name',2],['mat-turn',1],['mat-korean',1],['mat-round',1]]){Object.defineProperty(q(c),'offsetHeight',{get:()=>q(c).hidden?0:px(c)*lines});Object.defineProperty(q(c),'scrollWidth',{get:()=>100});}
  const whole=()=>['mat-name','mat-turn','mat-korean','mat-round'].reduce((sum,c)=>sum+q(c).offsetHeight,0);
  mat.show(true);mat.say('3','Right low block');assert.equal(px('mat-name'),100);
  mat.say('3','Right low block',{turned:'Turn right 180°',named:'Najunde Makgi'});assert.ok(px('mat-name')>=80&&px('mat-turn')>=15);assert.ok(!q('mat-turn').hidden&&!q('mat-korean').hidden&&whole()<=room);
  room=80;mat.say('4','Right low block',{turned:'Turn right 180°',named:'Najunde Makgi'});assert.ok(px('mat-name')>=32&&whole()<=room);assert.equal(q('mat-korean').hidden,true);assert.equal(q('mat-turn').hidden,false,'without the turn the move cannot be done');
  mat.say(null,'Go back');assert.equal(q('mat-turn').hidden,true);assert.equal(px('mat-name'),40);
 }finally{env.restore();}
});

test('“From behind” in the large view is “Always behind her”, and pressed again it gives the side back; at the end the next form has its corner',async()=>{
 const p=await page('taegeuk-1',{voice:false,before:()=>localStorage.setItem(SETTINGS,'{"side":"right side"}')}),both=()=>[p.$('mat-behind'),p.env.doc.querySelector('[data-camera="behind-her"]')].map(b=>b.getAttribute('aria-pressed'));try{
  p.click('btn-with-me');assert.deepEqual(both(),['false','false']);p.click('mat-behind');assert.deepEqual(both(),['true','true']);assert.equal(settingsNow().side,'behind-her');assert.ok(p.playing(),'she goes on');
  p.click('mat-behind');assert.deepEqual(both(),['false','false']);assert.equal(settingsNow().side,'right side');
  p.player.seek(p.win(p.moves.length-2).start+.1);p.click('btn-play');await p.run(()=>!p.playing(),90);assert.equal(p.$('lesson-offer').hidden,false);assert.equal(p.$('mat-behind').hidden,true);
 }finally{await p.stop();}
});

test('a day of “Learn it part by part”: the large view goes back to the button of that day, with End and with Back; opened from the player it goes back to the player',async()=>{
 for(const close of [p=>inMat(p,'mat-close').click(),p=>p.env.win.history.back()]){
  const p=await hands({},'taegeuk-1',{voice:false}),{doc}=p.env,wrap=doc.querySelector('.canvas-wrap'),day=p.$('days-list').querySelectorAll('[data-practice]')[1];try{
   p.env.win.innerHeight=664;wrap.rect={top:-900,bottom:-600,height:300};p.$('btn-play').rect={top:-590,bottom:-540};
   day.dispatchEvent(p.env.event('click',{bubbles:true}));assert.ok(matOn(p)&&p.playing());doc.scrolls.length=0;close(p);await new Promise(r=>setTimeout(r,60));
   assert.equal(matOn(p),false);assert.equal(p.playing(),false);assert.equal(doc.activeElement,day);assert.ok(doc.scrolls.length&&doc.scrolls.every(s=>s.element===day));
   p.click('btn-play');assert.ok(matOn(p));doc.scrolls.length=0;inMat(p,'mat-close').click();await new Promise(r=>setTimeout(r,60));assert.ok(!doc.scrolls.some(s=>s.element===day),'the day is over');
  }finally{await p.stop();}
 }
});

test('at the end of the form a remote begins it again, as the words in the large view say',async()=>{
 const p=await page('taegeuk-1',{voice:false});try{
  p.change('next-move','0');p.click('btn-with-me');await ended(p);for(let i=0;i<30&&!p.player.atEnd;i++){tell(p,'PageDown');await ended(p);}
  assert.ok(p.player.atEnd);await frames(p,1);assert.equal(shownIn(p,'mat-waits'),'The end. Press to begin again.');
  tell(p,'PageDown');await frames(p,1);assert.ok(p.playing());assert.ok(moveNow(p)<=1,'from the beginning');
 }finally{await p.stop();}
});

test('after “Wait for me” in the large view a day of the plan opens the large view as well, and leads back to its button; without it the part plays on the page',async()=>{
 for(const large of [true,false]){
  const p=await page('taegeuk-1',{voice:false}),day=p.$('days-list').querySelectorAll('[data-practice]')[1];try{
   if(large){p.click('btn-with-me');p.click('mat-pace');await ended(p);inMat(p,'mat-close').click();await new Promise(r=>setTimeout(r,60));assert.equal(matOn(p),false);}
   else p.change('next-move','0');
   day.dispatchEvent(p.env.event('click',{bubbles:true}));assert.equal(matOn(p),large);assert.ok(p.playing());assert.equal(p.$('next-move').value,'0');
   if(large){inMat(p,'mat-close').click();await new Promise(r=>setTimeout(r,60));assert.equal(p.env.doc.activeElement,day);}
  }finally{await p.stop();}
 }
});
