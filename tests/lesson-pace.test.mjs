/* How a lesson keeps time with its voice, in all 23 lessons and on the page's own clock: with the voice off nobody stands waiting for a
   sentence, a hand technique follows the foot that comes down from a kick, every swish and shout falls on the movement it belongs
   to, and the lesson and its sound pause and start together. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import * as original from '../js/animation/taegeuk-1-motion.js';
import {POSES} from '../js/lessons/taegeuk-1-data.js';
import {handsAfterLanding,narratedMotion} from '../js/animation/narrated-motion.js';
import {techniqueFacts} from '../js/lib/technique-facts.js';
import {createLessonAudio} from '../js/lib/lesson-audio.js';
const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8')),sides=['left','right'];
const lessons=json('data/forms.json').map(({id})=>{const base=id==='taegeuk-1'?{...original,POSES}:createFormMotion(json(`data/lessons/${id}.json`)),data=json(`data/narration/${id}.json`);return {id,base,data,motion:narratedMotion(base,data,id)};});
const apart=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),joints=p=>[p.pelvis,...sides.flatMap(s=>[p.arms[s].elbow,p.arms[s].wrist,p.legs[s].knee,p.legs[s].ankle])];
const furthest=(p,q)=>{const a=joints(p);return Math.max(...joints(q).map((v,i)=>apart(v,a[i])));};

test('with the voice off the clock passes over the waiting only: nothing on the performer moves in what it leaves out',()=>{
 let skips=0,saved=0;const moves={};
 for(const {id,motion:m} of lessons){
  let most=0;moves[id]=0;const before=saved;
  for(let t=0;t<m.DURATION;){
   const on=m.skipWait(t);assert.ok(on>=t&&on<=m.DURATION,`${id} at ${t.toFixed(2)}: the clock never goes back`);
   if(on<=t+1e-9){t+=1/30;continue;}
   assert.equal(m.indexAtTime(on),m.indexAtTime(t+1e-9),`${id} at ${t.toFixed(2)}: no pose is left out`);skips++;saved+=on-t;
   const still=m.poseAtTime(t);for(let k=1;k<=6;k++){most=Math.max(most,furthest(still,m.poseAtTime(t+(on-t)*k/6)));moves[id]=Math.max(moves[id],furthest(still,m.poseAtTime(t+(on+.35-t)*k/6)));}
   t=on+1e-6;
  }
  assert.ok(saved-before>2,`${id}: only ${(saved-before).toFixed(1)} s shorter, and the line beside Speed says that the pauses are`);
  assert.ok(most<.005,`${id}: something moves ${(most*100).toFixed(2)} cm while the clock is moved on`);
 }
 assert.ok(skips>800&&saved>600,`${skips} waits, ${saved.toFixed(0)} s in all`);
 // Negative control: a clock that went on a third of a second too far would leave out movement.
 assert.ok(Object.values(moves).filter(v=>v>.01).length>=20,JSON.stringify(moves));
});

/* When, in a chapter, the last of these points comes within `near` of where it ends. */
function settled(m,c,points,near=.02){const end=points(m.poseAtTime(c.at));for(let t=c.at;t>c.start;t-=1/120)if(points(m.poseAtTime(t)).some((v,i)=>apart(v,end[i])>near))return t;return c.start;}
const feet=p=>sides.map(s=>p.legs[s].ankle),hands=p=>sides.map(s=>p.arms[s].wrist.map((v,k)=>v-p.pelvis[k]));
/* The foot that kicked comes down, the other steps after it in some moves, and the hands land half a second behind the last foot that really
   moves: a performer who has landed doesn't stand and wait. (An adjustment of 3 cm once counted as a step, and held a block back 1.5 s.) */
test('after a kick the hand technique lands half a second behind the feet, however long the sentence is',()=>{
 let seen=0,waited=0,stepped=0;
 for(const {id,base,data,motion:m} of lessons)(base.referencePlans||[]).forEach((p,i)=>{
  if(!p.lands||p.kind==='combo'||p.kick||data.effects.some(e=>e.type==='kihap'&&e.pose===i))return;
  const c=m.CHAPTERS[i],foot=settled(m,c,feet),hand=settled(m,c,hands);seen++;
  assert.ok(hand-foot>.4&&hand-foot<.8,`${id} pose ${i+1}: the hands land ${(hand-foot).toFixed(2)} s after the feet`);
  const down=touchdown(m,c,p),steps=apart(m.poseAtTime(down.t).legs[down.other].ankle,m.poseAtTime(c.at).legs[down.other].ankle);
  if(steps>.1)stepped++;else assert.ok(hand-down.t<1.1,`${id} pose ${i+1}: she stands ${(hand-down.t).toFixed(2)} s on the foot that kicked, and the other moves only ${(steps*100).toFixed(1)} cm`);
  if(c.at-hand>1)waited++;   // (the sentence goes on for more than a second after that)
 });
 assert.ok(seen>90&&waited>60&&stepped<30,`${seen} landings, ${waited} of them under a longer sentence, ${stepped} with a step after them`);
});
/* When the foot that kicked is down: the last moment it is still 1 cm over where it ends. */
function touchdown(m,c,p){const side=sides.find(s=>p.before.feet[s].pos[1]>.15),end=m.poseAtTime(c.at).legs[side].ankle[1];for(let t=c.at;t>c.start;t-=1/120)if(m.poseAtTime(t).legs[side].ankle[1]>end+.01)return {t,other:side==='left'?'right':'left'};return {t:c.start,other:side==='left'?'right':'left'};}
test('where the hands must wait for a sentence that asks for a shout, the foot takes longer to come down, up to 1.4 times its own pace',()=>{
 let seen=0;
 for(const {id,base,data,motion:m} of lessons)(base.referencePlans||[]).forEach((p,i)=>{
  if(!p.lands||p.kind==='combo'||p.kick||!data.effects.some(e=>e.type==='kihap'&&e.pose===i))return;
  const c=m.CHAPTERS[i],b=base.CHAPTERS[i],slower=(touchdown(m,c,p).t-c.start)/(touchdown(base,{start:b.start,at:b.start+b.duration},p).t-b.start);seen++;
  assert.ok(slower>1.35&&slower<1.45,`${id} pose ${i+1}: the foot comes down at 1/${slower.toFixed(2)} of its own pace`);
 });
 assert.ok(seen>=3,`${seen} landings with a shout`);
});

test('every swish and shout belongs to its movement: when a hand or foot arrives, and never over the voice',()=>{
 const LEAD=.13,LENGTH={};let count=0,follow=0;   // (a hand has visibly arrived .13 s before its movement's nominal end)
 for(const {id,base,data} of lessons){
  const facts=techniqueFacts(base,base.POSES),want=[];
  for(const f of facts){
   const c=data.chapters[f.index],own=base.CHAPTERS[f.index].duration,at=h=>c.start+(f.lands?handsAfterLanding(c,own,h.phase):h.phase*c.duration)-(h.type==='kick'?0:LEAD);
   if(f.lands)follow++;
   for(const h of f.impacts)want.push([h.type==='kick'?'kick-swish':'hand-swish',f.index,at(h)]);
   if(f.kihap)want.push(['kihap',f.index,Math.max(f.impacts.length?at(f.impacts.at(-1)):c.start+c.duration-LEAD,data.cues[f.index].end+.05)]);
  }
  assert.deepEqual(data.effects.map(e=>[e.type,e.pose]),want.map(w=>w.slice(0,2)),`${id}: one sound for each strike, block, kick and shout`);
  data.effects.forEach((e,k)=>{count++;
   assert.ok(Math.abs(e.impact-want[k][2])<.002,`${id} pose ${e.pose+1} ${e.type}: at ${e.impact.toFixed(3)}, the movement at ${want[k][2].toFixed(3)}`);
   assert.ok(Math.abs(e.end-e.start-(LENGTH[e.type]??=e.end-e.start))<.002,`${id} pose ${e.pose+1}: the whole sound`);
   if(e.type==='kihap')assert.ok(e.start>=data.cues[e.pose].end,`${id} pose ${e.pose+1}: the shout waits for the words`);
  });
 }
 assert.ok(count>650&&follow>90,`${count} sounds, ${follow} movements that begin with a landing`);
});

test('every movement its sources give a slow count says so, and for how long; no other does',()=>{
 let slow=0;
 for(const {id,base} of lessons)base.referencePlans.forEach((p,i)=>{
  const e=p.entry||{},desc=base.POSES[i].desc,want=e.tempo==='slow'||e.slow||e.duration>=5;if(want)slow++;
  assert.equal(/ Slow: about (\d+) seconds\.$/.exec(desc)?.[1],want?String(Math.round(p.duration)):undefined,`${id} pose ${i+1}: ${desc}`);
  assert.equal((desc.match(/slow/gi)||[]).length,want?1:0,`${id} pose ${i+1}: said once`);
 });
 assert.ok(slow>=27,`${slow} slow movements`);
});

function element(){return {readyState:4,currentTime:0,playbackRate:1,paused:true,ended:false,seeking:false,muted:false,on:{},addEventListener(name,fn){this.on[name]=fn;},play(){this.paused=false;this.on.play?.();return Promise.resolve();},pause(){if(this.paused)return;this.paused=true;this.on.pause?.();}};}
test('a headset key or a phone call that stops the sound stops the lesson with it, and starts it again; the lesson’s own pauses and starts do not call back',async()=>{
 const a=element(),calls=[],voice=createLessonAudio(a,{onInterrupt:()=>calls.push('stopped'),onOutsidePlay:()=>calls.push('started')});
 voice.update({time:0,playing:true,rate:1});await Promise.resolve();assert.deepEqual(calls,[],'the lesson’s own start');
 a.pause();assert.deepEqual(calls,['stopped'],'stopped from outside');
 voice.update({time:1,playing:false,rate:1});a.play();assert.deepEqual(calls,['stopped','started'],'started from outside');
 voice.update({time:1,playing:true,rate:1});assert.equal(a.paused,false);
 voice.update({time:2,playing:false,rate:1});assert.equal(a.paused,true);assert.equal(calls.length,2,'the lesson’s own pause');
 // The end of the track is not an interruption.
 voice.update({time:3,playing:true,rate:1});await Promise.resolve();a.ended=true;a.pause();assert.equal(calls.length,2,'the end of the track');
 // A sound that is switched off stays off, and does not start the lesson.
 const b=element(),off=[],quiet=createLessonAudio(b,{onOutsidePlay:()=>off.push('started')});quiet.setEnabled(false);b.play();assert.equal(b.paused,true);assert.deepEqual(off,[]);
});
