/* Teaching cadence: deliberate preparation, a crisp coordinated finish, then hold.
   Slow/concentration techniques retain their prescribed pacing. */
import {clamp} from './motion-math.js';
export const IMPACT=.84;
export function isDeliberate(plan){return !!(plan.returning||plan.entry?.slow||plan.entry?.duration>=5||plan.entry?.tempo==='slow'||plan.actions?.some(a=>['ready','covered-ready','tongmilgi','rock-pushing','bending-ready'].includes(a.type)));}
/* Where in a movement the technique goes out: `time` seconds before it lands (a kick .95, a hand technique .8 unless it has
   further to go). */
export function driveStart(duration,scale=1,kick=false,impact=IMPACT,time=kick?.95:.80){return impact-clamp(time/Math.max(.01,duration*scale),.08,.34);}
/* A step straight back: one foot goes back a whole step and nobody turns. */
export function stepsBack(plan){
 if(!plan?.step||plan.kick||plan.returning||Math.abs(plan.dyaw||0)>30)return false;
 const way=[Math.sin(plan.after.facing*Math.PI/180),Math.cos(plan.after.facing*Math.PI/180)],at=f=>f.flat??f.pos;
 const gone=['left','right'].map(s=>{const a=plan.before.feet[s],b=plan.after.feet[s];return a.pos[1]>.15||b.pos[1]>.15?NaN:(at(b)[0]-at(a)[0])*way[0]+(at(b)[2]-at(a)[2])*way[1];}).sort((a,b)=>a-b);
 return gone[0]<-.7&&Math.abs(gone[1])<.2;
}
