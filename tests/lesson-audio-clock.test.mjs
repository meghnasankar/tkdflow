import test from 'node:test';
import assert from 'node:assert/strict';
import {createLessonAudio,tickClock} from '../js/lib/lesson-audio.js';
import {LessonTimeline} from '../js/animation/lesson-timeline.js';

function run({voiceOn=true,seconds=30}={}){
 let wall=0;
 const mock=()=>({paused:true,ended:false,seeking:false,readyState:4,muted:false,duration:120,playbackRate:1,_t:0,_until:0,seeks:0,muted_:0,
  get currentTime(){return this._t},set currentTime(v){this._t=v;this.seeks++;this.seeking=true;this._until=wall+.12;},
  play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},addEventListener(){}});
 const v=mock(),e=mock(),player=new LessonTimeline({CHAPTERS:[{}],DURATION:120,indexAtTime:()=>0});
 const voice=createLessonAudio(v),effects=createLessonAudio(e);voice.setEnabled(voiceOn);player.playing=true;
 let lastNow=0;
 for(let f=0;wall<seconds;f++){
  const d=1/60+(f%240===120?.18:0);wall+=d;
  for(const a of [v,e]){if(a.seeking&&wall>=a._until)a.seeking=false;if(!a.paused&&!a.seeking)a._t+=d;}
  e.readyState=(wall%9)<.25?2:4;
  lastNow=tickClock({now:wall*1000,lastNow,player,voice,effects});
  if(v.muted)v.muted_++;
 }
 return {wall,v,player};
}

test('voice is the lesson clock: frame hitches and effects stalls cause no voice seek or muted gap',()=>{
 const {wall,v,player}=run();
 assert.equal(v.seeks,0);assert.equal(v.muted_,0);
 assert.ok(Math.abs(v.currentTime-player.time)<1e-9);
 assert.ok(wall-player.time<.05,'lesson clock keeps real time');
});

test('without voice the clock runs on frame time and effects never hold it',()=>{
 const {wall,player}=run({voiceOn:false});
 assert.ok(wall-player.time<.05);
});

test('at a slow speed the lesson never stands still, and its effects keep to it',()=>{
 // Chrome's player as measured: at a slow speed its clock may stand still for seconds while it says that it is playing, when it is
 // started, when it is moved, or on the way (here at every whole second). In 72 starts of Koryo's voice at a quarter of the speed
 // it stood still for over .4 s in 24, for 2.3 s at worst. At its own speed it never does.
 const d=1/60;let wall=0;
 const player=()=>({paused:true,ended:false,seeking:false,readyState:4,muted:false,duration:300,playbackRate:1,_t:0,stuck:true,
  get currentTime(){return this._t;},set currentTime(v){this._t=v;this.stuck=true;},play(){this.paused=false;this.stuck=true;return Promise.resolve();},pause(){this.paused=true;},addEventListener(){},
  tick(){if(this.paused)return;if(this.playbackRate>=1)this.stuck=false;if(this.stuck)return;const t=this._t+d*this.playbackRate;if(this.playbackRate<1&&Math.floor(t)>Math.floor(this._t))this.stuck=true;this._t=t;}});
 for(const rate of [.25,.5,1,1.5,2]){
  const v=player(),e=player(),line=new LessonTimeline({CHAPTERS:[{}],DURATION:300,indexAtTime:()=>0}),now=()=>wall*1000,voice=createLessonAudio(v,{now}),effects=createLessonAudio(e,{now});line.setRate(rate);line.playing=true;let lastNow=0;
  const run=seconds=>{const from=line.time;let still=0,longest=0,off=0;for(let i=0;i<seconds*60;i++){wall+=d;v.tick();e.tick();const was=line.time;lastNow=tickClock({now:now(),lastNow,player:line,voice,effects});still=line.time>was?0:still+d;longest=Math.max(longest,still);if(i>30)off=Math.max(off,Math.abs(e.currentTime-v.currentTime)/rate);}
   return {pace:(line.time-from)/rate/seconds,longest,off};};
  const check=(r,what)=>{assert.ok(Math.abs(r.pace-1)<.06,`${rate}×, ${what}: ${(r.pace*100).toFixed(0)} % of the speed`);assert.ok(r.longest<.2,`${rate}×, ${what}: stood still for ${r.longest.toFixed(2)} s`);assert.ok(r.off<.2,`${rate}×, ${what}: effects heard ${r.off.toFixed(2)} s off`);};
  check(run(12),'from the start');line.seek(120.5);line.playing=true;for(const a of [voice,effects])a.update({time:line.time,playing:true,rate});check(run(12),'after a move');
  assert.equal(v.currentTime>120,true);
 }
 // The control: played slowly from the start, this player stands still for good.
 const slow=player();slow.playbackRate=.25;slow.play();for(let i=0;i<180;i++)slow.tick();assert.equal(slow.currentTime,0);
});

test('an event that comes late does not count: a sound that stands still again was not started by a headset key, one that plays again was not stopped by it',()=>{
 const on={},audio={paused:true,ended:false,seeking:false,readyState:4,currentTime:0,playbackRate:1,play(){this.paused=false;return {then(done){done();}};},pause(){this.paused=true;},addEventListener(name,fn){on[name]=fn;}};
 const told=[],voice=createLessonAudio(audio,{onInterrupt:()=>told.push('stopped'),onOutsidePlay:()=>told.push('started')});
 voice.update({time:0,playing:true,rate:1});voice.update({time:0,playing:false,rate:1});on.play();on.pause();assert.deepEqual(told,[],'started and stopped by the lesson');
 audio.play();on.play();assert.deepEqual(told,['started'],'a key on the headset');on.pause();assert.deepEqual(told,['started'],'an old “pause” while it plays');
 audio.pause();on.pause();assert.deepEqual(told,['started','stopped'],'the key again');
});
