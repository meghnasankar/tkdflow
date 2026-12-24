/* A deterministic clock: pausing preserves the exact in-between frame.
   The page owns requestAnimationFrame; no independent limb/pose timers.
   playMove() plays one move once on the same clock and stops on its pose:
   Pause keeps that stop, while any seek, pose change or frame step clears it.
   playPart() is for practicing: it plays on to the end of a movement and stops there, or rests and plays the movement again. For somebody who
   practices without touching the phone it first counts down (lead), and waits after each movement until the learner has done it. */
import {CHAPTERS,DURATION,indexAtTime} from './taegeuk-1-motion.js';
import {clamp} from './motion-math.js';
/* The speeds offered. Above 1× because the spoken instructions draw a lesson out to about one and a half times the movements' own pace. */
export const SPEEDS=[.25,.5,1,1.5,2];
/* Seconds between two rounds of a repeated movement, time to go back to where it began (a part takes longer: PART_REST in js/lib/practice.js): shorter at a higher speed, never longer at a slower one. */
export const REST=2;
export class LessonTimeline{
 constructor(motion={CHAPTERS,DURATION,indexAtTime}){this.chapters=motion.CHAPTERS;this.duration=motion.DURATION;this.indexAtTime=motion.indexAtTime;this.count=this.chapters.length;this.time=0;this.index=0;this.rate=1;this.playing=false;this.free();this.listeners=new Set();}
 get atEnd(){return this.time>=this.duration;}
 /** Between two rounds of a repeated movement, after a movement and while it counts down: still playing, but nothing moves and nothing is to be heard. */
 get resting(){return this.lead>0||this.rest>0;}
 /** Which stretch of the rest it is. 'lead': it counts down. 'wait': the learner does the movement. Then the way back, `back` seconds:
     she still stands where the round ended ('end'), or already where the next one begins ('start'). */
 get restingAt(){return this.lead>0?'lead':!this.resting?null:this.rest>this.back?'wait':this.rest>this.back/2?'end':'start';}
 /** How much of the rest is left, from 1 to 0. */
 get restLeft(){return this.rest/(this.wait+this.back||1);}
 /** Forgets where to stop and what to repeat; whatever is playing plays on. */
 free(){this.stopAt=null;this.again=null;this.rest=0;this.wait=0;this.back=REST;this.then=null;this.lead=0;}
 subscribe(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn);}
 emit(from,cause){const value={index:this.index,from,playing:this.playing,cause,time:this.time,rate:this.rate,count:this.count};for(const fn of this.listeners)fn(value);}
 select(index,cause='select'){const from=this.index;this.free();this.index=clamp(Math.trunc(Number(index))||0,0,this.count-1);this.time=this.index===this.count-1?this.duration:this.chapters[this.index].at;this.playing=false;this.emit(from,cause);}
 seek(time,cause='seek'){const from=this.index;this.free();this.time=clamp(Number(time)||0,0,this.duration);this.index=this.indexAtTime(this.time);this.playing=false;this.emit(from,cause);}
 next(){this.select(this.index+1,'next');}prev(){this.select(this.index-1,'prev');}first(){this.select(0,'first');}last(){this.select(this.count-1,'last');}
 play(){if(this.playing)return;const from=this.index;if(this.atEnd){this.time=0;this.index=0;}this.playing=true;this.emit(from,'play');}
 pause(){if(!this.playing)return;this.playing=false;this.emit(this.index,'pause');}
 toggle(){this.playing?this.pause():this.play();}
 /** Play move `index` once, from `start` to `stop`, then pause there. */
 playMove(index,{start,stop}){const from=this.index;this.free();this.time=clamp(Number(start)||0,0,this.duration);this.stopAt=clamp(Number(stop),this.time,this.duration);this.index=this.indexAtTime(this.time);this.playing=true;this.emit(from,'move-replay');}
 /** Play from `start` to `stop` and pause there (without a stop: to the end of the form), or, with `again`, rest for `rest` seconds and go on from that moment, over and over.
     wait: seconds before that rest, in which the learner does the movement. then: a function that says what comes after the rest, where it is not the same again.
     lead: seconds to count down first.
     With nothing left to play it stops or rests at once: a sound that is started and stopped within one frame reports back late and starts everything again. */
 playPart({start=this.time,stop=null,again=null,rest=REST,wait=0,then=null,lead=0}){const from=this.index;this.free();this.time=clamp(Number(start)||0,0,this.duration);if(stop!==null)this.stopAt=clamp(Number(stop),this.time,this.duration);this.again=again;this.wait=wait;this.back=rest;this.then=then;this.lead=lead;this.index=this.indexAtTime(this.time);
  const over=this.time>=(this.stopAt??this.duration);
  if(over&&again===null){const cause=this.stopAt===null?'ended':'move-ended';this.stopAt=null;this.playing=false;this.emit(from,cause);return;}
  if(over)this.rest=wait+rest;
  this.playing=true;this.emit(from,'play');}
 /* While the learner does the movement, and for the first half of the way back, she stands in the finished movement; then in the position it
    starts from. The learner has the same time at every speed; only the way back is shorter at a higher one. */
 takeRest(seconds){const from=this.index,half=this.back/2,before=this.rest>half,where=this.restingAt,waited=Math.min(seconds,Math.max(0,this.rest-this.back));this.rest=Math.max(0,this.rest-waited-(seconds-waited)*Math.max(1,this.rate));
  const turn=before&&this.rest<=half,onward=!this.back;
  if(turn){this.time=this.again;this.index=this.indexAtTime(this.time);}
  if(this.then&&!this.rest)this.goOn();
  if(turn||(this.rest&&this.restingAt!==where))this.emit(from,onward&&this.index!==from?'advance':'tick');}
 /* The next movement: up to where, and what follows it. */
 goOn(){const {stop=null,again=null,wait=0,rest=REST,then=null}=this.then();Object.assign(this,{stopAt:stop,again,wait,back:rest,then});}
 advance(seconds){if(!this.playing)return;if(this.lead>0){this.lead=Math.max(0,this.lead-Math.max(0,seconds));this.emit(this.index,'tick');return;}
  if(this.resting){this.takeRest(Math.max(0,seconds));return;}const from=this.index,limit=this.stopAt??this.duration;this.time=Math.min(limit,this.time+Math.max(0,seconds)*this.rate);this.index=this.indexAtTime(this.time);
  // (a repeated movement only ever ticks: to those who note or announce the pose, a new round is nothing new)
  if(this.again!==null){if(this.time>=limit)this.rest=this.wait+this.back;this.emit(from,'tick');return;}
  if(this.stopAt!==null&&this.time>=this.stopAt){this.stopAt=null;this.playing=false;this.emit(from,'move-ended');return;}
  if(this.atEnd)this.playing=false;this.emit(from,this.atEnd?'ended':this.index===from?'tick':'advance');}
 step(direction){const frame=direction>0?Math.floor(this.time*30+1e-7)+1:Math.ceil(this.time*30-1e-7)-1;this.seek(frame/30,'frame');}
 setRate(rate){if(!SPEEDS.includes(Number(rate)))return;this.rate=Number(rate);this.emit(this.index,'rate');}
 destroy(){this.playing=false;this.free();this.listeners.clear();}
}
/** Where a replay of move `index` starts and stops: from the move's start through
 *  its pose and a short hold. A silent hold is capped at 1 s after the pose, but
 *  the stop never cuts that move's own speech or sound effect. The ready pose
 *  keeps its whole hold (its spoken instruction lives there) and the last pose
 *  plays to the end of the form. The stop is always before the next move starts,
 *  so the lesson stays on the replayed pose. */
export function replayWindow({CHAPTERS,DURATION},index,{cues=[],effects=[]}={}){
 const count=CHAPTERS.length,i=clamp(Math.trunc(Number(index))||0,0,count-1),c=CHAPTERS[i],start=i===0?0:c.start;
 if(i===count-1)return {index:i,start,stop:DURATION};
 const holdEnd=Math.max(start,CHAPTERS[i+1].start-1e-3);
 if(i===0)return {index:i,start,stop:holdEnd};
 const sound=Math.max(c.at,...[cues[i]].filter(Boolean).map(q=>q.end),...effects.filter(e=>e.pose===i).map(e=>e.end));
 return {index:i,start,stop:Math.min(holdEnd,Math.max(c.at+1,sound))};
}
