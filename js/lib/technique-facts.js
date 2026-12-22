/* Direction is always anatomical: the performer's left/right, from ready.
   Positive yaw is left. A camera view never changes a movement command. */
import {IMPACT,isDeliberate} from '../animation/technique-timing.js';
import {rotY,sub} from '../animation/motion-math.js';
/* A side kick thrown straight out to the side of a body that stays as it is: she turns that way only as she lands. */
const sideways=plan=>!!plan?.kick&&Math.abs(plan.dyaw||0)>=45&&Math.abs(plan.hipTurn||0)<45;
/** How far a movement turns after the one before it (`last`), as it is drawn: to the nearest 45 degrees, + to the left (the hips
    turning over in a kick are part of the kick). The spoken lines and the label over the view both go by it. */
export const drawnTurn=(plan,last)=>Math.round(((sideways(plan)?0:plan.dyaw||0)+(sideways(last)?last.dyaw:0))/45)*45;
export function turnFact(plan,last){
 if(!plan||plan.kind==='ready')return null;
 const turn=drawnTurn(plan,last);
 return Math.abs(turn)<45?null:{side:turn>0?'left':'right',degrees:Math.abs(turn)};
}
/* Both arms keep the pose they had from the start of a movement to its end (a block done again from a new wind-up does not). */
const armsHold=(motion,{start,at})=>{
 const arms=t=>{const q=motion.poseAtTime(t);return ['left','right'].flatMap(s=>[...rotY(sub(q.arms[s].wrist,q.arms[s].shoulder),-(q.chestYaw??q.yaw)),q.arms[s].open]);},first=arms(start);
 return [.25,.5,.75,1].every(u=>arms(start+u*(at-start)).every((v,i)=>Math.abs(v-first[i])<.03));
};
export function techniqueFacts(motion,poses){
 return motion.CHAPTERS.map((_,index)=>{
  const p=motion.referencePlans?.[index],slow=p?isDeliberate(p):false,kick=!!p?.kick||p?.kind==='kick';
  // (no strike is heard where only the feet move)
  const still=index>0&&p&&!kick&&p.kind!=='combo'&&p.before?.hands&&p.after?.hands&&armsHold(motion,motion.CHAPTERS[index]);
  const active=index>0&&p&&!slow&&!still&&p.kind!=='ready';
  // A kicking foot's landing: the hand technique follows it rather than the end of the sentence (narrated-motion.js handsAfterLanding).
  const lands=active&&!kick&&p.lands&&p.kind!=='combo'&&!poses[index].kihap;
  return {index,turn:turnFact(p,motion.referencePlans?.[index-1]),kihap:!!poses[index].kihap,slow,...(lands?{lands:true}:{}),
   impacts:!active?[]:p.kind==='combo'?[{phase:.46,type:'hand'},{phase:IMPACT,type:'hand'}]:[{phase:IMPACT,type:kick?'kick':'hand'}]};
 });
}
