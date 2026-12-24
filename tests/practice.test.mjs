/* Practicing with the player: “One move at a time”, "Repeat this move" and the parts of a form. First the movements and moments of all 23 lessons, then the
   clock, then the real lesson page in the small test DOM with a voice that plays along. Time is counted by the test, so nothing waits. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {narratedMotion} from '../js/animation/narrated-motion.js';
import * as T1 from '../js/animation/taegeuk-1-motion.js';
import {POSES,LESSON} from '../js/lessons/taegeuk-1-data.js';
import {LessonTimeline,REST} from '../js/animation/lesson-timeline.js';
import {tickClock} from '../js/lib/lesson-audio.js';
import {movesOf,moveAt,moveName,moveWindow,moveDone,practicePart,smallStep,PART_REST} from '../js/lib/practice.js';
import {partsOf} from '../js/lib/form-parts.js';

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
export function createLessonView(canvas,opts){const t=globalThis.__practice;t.opts=opts;const rig=createCameraRig({framing:t.framing,side:opts.side});
 return {draw(){},camera:{rig,changed(reason){opts.requestFrame();opts.onCamera(rig.state,reason);}},setView(){},get ready(){return true;},destroy(){}};}`;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake(${JSON.stringify(FAKE_VIEW)});
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(o){globalThis.__practice.player=o.player;} export function mountLessonHelp(){}');
 return next(s,c);}`));
const framing={whole:{points:[[0,0,0],[.6,1.8,.4],[-.6,.4,-.5]],targetY:.9},arms:{points:[[0,1,0],[.3,1.8,.3]],targetY:1.35},feet:{points:[[0,0,0],[.4,.5,.3]],targetY:.3}};

/** A lesson page whose frames come one by one from `run()`, 50 ms apart, with a voice that keeps the same time. */
async function page(id='koryo',{search='',voice=true,late=false,before=()=>{}}={}){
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
 await mountLesson({POSES:l.poses,LESSON:l.LESSON,MOTION:l.base});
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
  async stop(){if(p.playing())click('btn-play');await new Promise(r=>setTimeout(r,360));await settle(2);globalThis.fetch=web;env.restore();}};
 return p;
}
const near=(a,b,what)=>assert.ok(Math.abs(a-b)<.12,`${what}: ${a} instead of ${b}`);

test('all 23 lesson pages: the choice stands beside Speed, starts with the whole form, and does not survive a reload; the switch stands beside Play',()=>{
 for(const {lessonUrl} of forms){
  const html=read(lessonUrl),box=html.match(/<div class="lesson-pace">([^]*?)<\/div>/)[1];
  assert.match(box,/<label class="speed-label practice-label" for="practice">Practice\s*<select class="speed-select" id="practice" aria-describedby="practice-note" autocomplete="off">[^]*<label class="speed-label" for="speed">Speed/,lessonUrl);
  assert.deepEqual([...box.match(/id="practice"[^]*?<\/select>/)[0].matchAll(/<option value="([a-z]+)"( selected)?>([^<]+)</g)].map(m=>[m[1],!!m[2],m[3]]),[['on',true,'The whole form'],['repeat',false,'Repeat this move'],['range',false,'From … to …']],lessonUrl);
  assert.match(html,/id="btn-next"[^]*?<\/button>\s*<button type="button" class="lesson-step" id="btn-step" role="switch" aria-checked="false"[^>]*>[^]*?One move at a time<\/span><\/button>/,lessonUrl);
 }
});

test('One move at a time: shown and spoken to its end, a combination stays together, and Play, Space and K go on with the next',async()=>{
 const p=await page();try{
  assert.equal(p.note(),null);p.click('btn-step');
  assert.equal(p.note(),'Stops after each move. Play goes on with the next one.');assert.equal(p.$('speed-note').hidden,true,'one line at a time');assert.equal(p.playing(),false,'choosing starts nothing');
  assert.equal(p.label(),'Play');p.click('btn-start');assert.equal(p.label(),'Pause');
  await p.run(()=>!p.playing());near(p.time(),p.win(0).stop,'after the words of the ready position');assert.equal(p.label(),'Next move');assert.equal(p.$('btn-play').getAttribute('aria-label'),'Play the next move');
  const ways=[()=>p.click('btn-play'),()=>p.key(' '),()=>p.key('k')];
  for(const [i,go] of ways.entries()){
   const n=i+1;go();assert.equal(p.playing(),true);near(p.time(),p.win(n).start,`movement ${n} starts`);
   await p.run(()=>!p.playing());near(p.time(),p.win(n).stop,`movement ${n} is over`);assert.equal(p.pose(),p.moves[n].last+1);assert.ok(!p.audible(),'and so is the voice');assert.equal(p.label(),'Next move');
  }
  assert.equal(p.pose(),6,'movement 2 took poses 3 to 5');
  const {poses}=lesson('koryo');
  assert.deepEqual(p.said,[0,1,2,3].map(n=>`Stopped after ${moveName(poses,p.moves[n])}: ${poses[p.moves[n].last].name}. Play goes on with the next move.`),'a screen reader hears each stop once');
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
  p.change('practice','on');assert.ok(p.playing());near(p.time(),at,'no jump back');assert.equal(p.$('replay-status').textContent,'');assert.equal(p.$('speed-note').hidden,false);await p.run(()=>p.pose()===7);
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
  goes(p.$('frame-prev'));goes(null);assert.equal(box.open,true,'within the box, or nowhere (a press in Safari)');goes(p.$('effects-toggle'));assert.equal(box.open,false,'with Tab to a button below it');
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
 for(const search of ['?part=9','?part=x','?moves=20-17','?moves=3-99']){const p=await page('won-hyo',{search});try{assert.equal(p.$('practice').value,'on',search);assert.equal(p.pose(),1);assert.match(p.$('player-status').textContent,/The lesson starts at pose 1\./,search);}finally{await p.stop();}}
 const p=await page('won-hyo',{search:'?pose=7'});try{assert.equal(p.pose(),7,'old links lead where they did');assert.equal(p.$('pose-link').textContent,'Link to pose 7');}finally{await p.stop();}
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
