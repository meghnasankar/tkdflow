/* One movement of a lesson, ready to be shown on its own again and again: "Which move is this?" (move-quiz.html). No renderer here. */
import {createFormMotion} from './form-motion.js';
import {driveStart,isDeliberate,IMPACT} from './technique-timing.js';
import {framingPoints} from './camera-rig.js';
import {loadJSON} from '../lib/data.js';

/* The way to the technique (a step, a turn) at about its own pace, the technique itself at half speed, then the finished pose stands. After a jump
   the landing is at half speed too (`until`). */
export const PACE=Object.freeze({approach:1.7,slowDown:2,hold:1.4,slow:4});
/** Seconds on the screen → seconds of the movement. `finish` is when the finished pose is reached, `length` one time through. */
export function timeline({duration,drive,impact=IMPACT,until=impact,slow=false}){
 if(slow){const finish=Math.min(PACE.slow,duration);return {finish,length:finish+PACE.hold,at:s=>Math.min(1,Math.max(0,s)/finish)*duration};}
 const go=drive*duration,land=until*duration,a=Math.min(go,PACE.approach),b=a+(land-go)*PACE.slowDown,finish=b+duration-land;
 return {finish,length:finish+PACE.hold,at(s){return s<=0?0:s<a?s/a*go:s<b?go+(s-a)/PACE.slowDown:Math.min(duration,land+s-b);}};
}

/* The last lessons stay: a round often comes back to the same form. More would only fill a phone's memory. */
const KEEP=3,lessons=new Map();
const readLesson=async form=>form==='taegeuk-1'?import('./taegeuk-1-motion.js'):createFormMotion(await loadJSON(`/data/lessons/${form}.json`,{timeoutMs:30000}));
export function lessonMotion(form,read=readLesson){
 let motion=lessons.get(form);
 if(!motion){motion=read(form);motion.catch(()=>lessons.delete(form));}   // a lesson that didn't arrive is asked for again next time
 lessons.delete(form);lessons.set(form,motion);
 while(lessons.size>KEEP)lessons.delete(lessons.keys().next().value);
 return motion;
}

/** Everything the view needs for one movement: its pose at any time, the room it takes up, its pace, and which way is the front. */
export async function loadClip({form,n,turn=0},read){
 const motion=await lessonMotion(form,read),index=n-1,{start,duration}=motion.CHAPTERS[index],plan=motion.referencePlans[index];
 const pose=motion.movementSampler(index),sample=t=>pose(start+t),slow=isDeliberate(plan);
 return {id:`${form}:${n}`,duration,sample,framing:framingPoints(sample,duration),facing:plan.after.facing,turn,
  time:timeline({duration,slow,...(plan.leap?{drive:IMPACT+plan.leap.times.gather/duration,until:IMPACT+plan.leap.times.rest/duration}:{drive:driveStart(duration,1,!!plan.kick,IMPACT)})})};
}
/** Camera angles: where a question starts, and the three buttons. A few degrees beside the exact front an arm that points at you still shows.
 *  The side is the one the question starts from, so that the button only goes on turning. */
export const anglesOf=({facing,turn})=>({start:facing+turn,front:facing+Math.max(-15,Math.min(15,turn)),side:facing+(turn>0?90:-90),back:facing+180});
