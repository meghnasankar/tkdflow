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
