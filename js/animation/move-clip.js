/* One movement of a lesson, ready to be shown on its own again and again: "Which move is this?" (move-quiz.html). No renderer here. */
import {createFormMotion} from './form-motion.js';
import {driveStart,isDeliberate,IMPACT} from './technique-timing.js';
import {framingPoints} from './camera-rig.js';
import {BODY} from './motion-math.js';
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

/* For the quiz (`landed`). A movement that follows a kick begins with that kick: she stands on one leg, the other one still in the air. On its own a block
   looked like a kick then, and no answer was one. So the clip begins when this foot has come down. If the technique starts later than that, the part before
   is left out (`from`, seconds). Otherwise the legs are ahead of the hands (`legs`: where they are when the clip begins), as in a lesson after a kick
   (narrated-motion.js). A kick that comes straight out of a kick begins with the leg folded. A stance on one leg, and a kick out of one, stay as they are.
   The pages of the techniques keep the whole movement: their words say where the figure comes from, and to a jump front kick the first kick belongs. */
const FLOOR=.09,STEP=.04;   // metres: the ankle of a foot that stands is .07 up, and so is the ball of a foot on its ball
const stands=({ankle,pitch=0})=>Math.min(ankle[1],ankle[1]-Math.sin(pitch*Math.PI/180)*BODY.ballOffset)<FLOOR;
function opening({plan,before,sample,duration,go}){
 const all={from:0,legs:0};if(!plan.lands&&!plan.onOneLeg)return all;   // both feet are on the floor
 const side=stands(sample(0).legs.left)?'right':'left',way=Array.from({length:Math.ceil(duration/STEP)},(_,i)=>({t:i*STEP,leg:sample(i*STEP).legs[side]}));
 const down=way.find(({leg})=>stands(leg))?.t;
 if(down<=go)return {from:down,legs:down};
 if(plan.lands)return {from:0,legs:down??0};
 if(!plan.kick||!before?.kick)return all;
 const long=({hip,ankle})=>Math.hypot(...hip.map((x,i)=>x-ankle[i])),least=Math.min(...way.filter(({t})=>t<go).map(({leg})=>long(leg))),{t:from}=way.find(({leg})=>long(leg)<least+.02);
 return {from,legs:from};
}

/** Everything the view needs for one movement: its pose at any time, the room it takes up, its pace, and which way is the front. */
export async function loadClip({form,n,turn=0,landed=false},read){
 const motion=await lessonMotion(form,read),index=n-1,{start,duration:whole}=motion.CHAPTERS[index],plan=motion.referencePlans[index],pose=motion.movementSampler(index),slow=isDeliberate(plan);
 const go=whole*(plan.leap?IMPACT+plan.leap.times.gather/whole:driveStart(whole,1,!!plan.kick,IMPACT)),land=whole*(plan.leap?IMPACT+plan.leap.times.rest/whole:IMPACT);
 const {from,legs}=landed?opening({plan,before:motion.referencePlans[index-1],sample:t=>pose(start+t),duration:whole,go}):{from:0,legs:0};
 const duration=whole-from,sample=t=>pose(start+from+t,start+Math.min(whole,legs+t));
 return {id:`${form}:${n}`,duration,from,sample,framing:framingPoints(sample,duration),facing:plan.after.facing,turn,
  time:timeline({duration,slow,drive:(go-from)/duration,impact:(land-from)/duration})};
}
/** Camera angles: where a question starts, and the three buttons. A few degrees beside the exact front an arm that points at you still shows.
 *  The side is the one the question starts from, so that the button only goes on turning. */
export const anglesOf=({facing,turn})=>({start:facing+turn,front:facing+Math.max(-15,Math.min(15,turn)),side:facing+(turn>0?90:-90),back:facing+180});
