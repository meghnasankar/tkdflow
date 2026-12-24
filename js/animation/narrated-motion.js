/* Fits each movement to its recorded instruction: the performer hears it out standing, then moves at close to the movement's own
   pace, and the technique lands just after the sentence ends. (Drawn out over a whole sentence, a step hung in the air for
   three to six seconds.) Every pose endpoint is unchanged; the same clock drives voice and motion. */
import {clamp,minimumJerk} from './motion-math.js';
import {IMPACT,isDeliberate} from './technique-timing.js';
/* A movement is drawn at most this much slower than its own pace; a longer sentence starts before it. */
export const MAX_STRETCH=1.4;
/* After a kick the foot comes down at once, at 1/LANDING of its own pace, and the hand technique lands AFTER seconds behind it, rather than
   with the end of the sentence (she stood in a guard for up to four seconds between the two). With a shout it still lands with the end of
   the sentence, which asks for the shout, and the foot takes some of that time to come down, up to MAX_STRETCH of its own pace. (The tracks'
   effects follow the same two numbers: scripts/prepare-narration.mjs.) */
export const LANDING=1.05,AFTER=.5;
export const handsAfterLanding=(chapter,own,end)=>Math.min(end*chapter.duration,LANDING*end*own+AFTER);
export function narrationProblem(data,base,id){
 if(data?.version!==1||data.lessonId!==id)return 'Wrong lesson narration';
 if(!/^\/assets\/narration\/[a-z0-9-]+\.mp3$/.test(data.audioSrc))return 'Unsafe narration source';
 if(!Number.isFinite(data.duration)||data.duration<base.DURATION||data.duration>3600)return 'Invalid duration';
 if(!Array.isArray(data.chapters)||data.chapters.length!==base.CHAPTERS.length||!Array.isArray(data.cues)||data.cues.length!==base.CHAPTERS.length)return 'Narration must cover every pose';
 let previousEnd=0;
 for(let i=0;i<data.chapters.length;i++){
  const c=data.chapters[i],cue=data.cues[i];
  if(c.index!==i||cue.index!==i||typeof cue.text!=='string'||!cue.text.trim())return 'Invalid pose cue';
  if(![c.start,c.at,c.duration,cue.start,cue.end].every(Number.isFinite))return 'Invalid timing';
  if(i===0&&(c.start!==0||c.at!==0))return 'Invalid ready position';
  if(i&&(c.start<data.chapters[i-1].at||c.at<=c.start||Math.abs(c.at-c.start-c.duration)>.00001||c.duration+1e-6<base.CHAPTERS[i].duration))return 'Motion phases must not be sped up';
  const windowEnd=i===0?data.chapters[1].start:c.at;
  if(cue.start<previousEnd||cue.start<c.start||cue.end<=cue.start||cue.end>windowEnd+.001)return 'Speech overlaps another movement';
  previousEnd=cue.end;
 }
 if(data.effectsSrc&&!/^\/assets\/narration\/[a-z0-9-]+-effects\.mp3$/.test(data.effectsSrc))return 'Unsafe effects source';
 if(data.effectsSrc&&(!Array.isArray(data.effects)||data.effects.some(e=>!['hand-swish','kick-swish','kihap'].includes(e.type)||!Number.isInteger(e.pose)||e.pose<1||e.pose>=data.chapters.length||![e.start,e.end,e.impact].every(Number.isFinite)||e.start<0||e.end<=e.start||e.end>data.duration||e.impact<e.start||e.impact>e.end)))return 'Invalid effect timing';
 if(data.duration<data.chapters.at(-1).at)return 'Closing pose is truncated';
 return null;
}
export function narratedMotion(base,data,id){
 const problem=narrationProblem(data,base,id);if(problem)throw new Error(problem);
 const CHAPTERS=data.chapters,DURATION=data.duration;
 // For each chapter: where in its own movement the technique lands (`end`), when that is in the chapter (`lands`, seconds), how much slower
 // than its own pace the movement goes (`scale`) and a raised foot comes down (`legs`), and how long the performer stands listening first (`wait`). A movement with two techniques keeps its whole sentence (each lands with its
 // words), and so does one that goes on from standing on one leg: nobody waits on one leg.
 // A jump (leap.js) takes the time that a body needs for it, however long the sentence is. If she already stands on one leg she draws that kick
 // back at once (`back`, seconds) and listens with her knee up; `off` is when she then begins to jump.
 const pace=CHAPTERS.map((c,i)=>{if(!i)return {end:1,lands:0,scale:1,legs:1,wait:0};const b=base.CHAPTERS[i],p=base.referencePlans?.[i],end=p&&isDeliberate(p)?1:IMPACT,soon=p?.lands&&end<1&&p.kind!=='combo'&&!data.effects?.some(e=>e.type==='kihap'&&e.pose===i);
  // (after a landing the hands move at their own pace and start a little behind the foot, so that the raised thigh is out of their way)
  const lands=soon?handsAfterLanding(c,b.duration,end):end*c.duration,leap=p?.leap,scale=leap?1:Math.min(lands/(end*b.duration),p?.kind==='combo'||p?.onOneLeg?Infinity:soon?1:MAX_STRETCH);return {end,lands,scale,legs:p?.kind==='combo'?LANDING:clamp((lands-AFTER)/(end*b.duration),LANDING,MAX_STRETCH),wait:lands-end*b.duration*scale,back:leap?0:undefined,...(leap&&p.onOneLeg?{back:leap.times.back,off:lands+leap.times.gather}:{})};});
 const scales=pace.map(p=>p.scale),sample=base.narrationSampler?base.narrationSampler(scales):base.poseAtTime;
 function indexAtTime(t){for(let i=1;i<CHAPTERS.length;i++){if(t<CHAPTERS[i].start)return i-1;if(t<=CHAPTERS[i].at)return i;}return CHAPTERS.length-1;}
 function originalTime(raw){
  const t=clamp(raw,0,DURATION),i=indexAtTime(t);if(i===0)return 0;
  const c=CHAPTERS[i],b=base.CHAPTERS[i],{end,lands,scale,wait,back}=pace[i],x=t-c.start;if(t>=c.at)return b.start+b.duration;
  if(back!==undefined)return b.start+Math.min(b.duration,Math.max(0,x-wait,Math.min(x,back)));
  return x>=lands?b.start+b.duration*(end+(1-end)*(x-lands)/(c.duration-lands)):b.start+Math.max(0,x-wait)/scale;
 }
 // A movement that begins on one leg (after a kick, say) sets that foot down first, at its own pace, before the hands finish with the
 // words: the performer stood on one leg for most of the sentence.
 const footFirst=i=>!!base.referencePlans?.[i]?.lands&&pace[i].end<1;
 function legsTime(raw){
  const t=clamp(raw,0,DURATION),i=indexAtTime(t);if(!footFirst(i))return originalTime(t);
  return Math.max(originalTime(t),base.CHAPTERS[i].start+Math.min((t-CHAPTERS[i].start)/pace[i].legs,base.CHAPTERS[i].duration));
 }
 /* With the voice off nobody is listening: where the clock goes on to from time t when nothing moves for the sentence's sake (before a
    movement starts, or once it has landed and its sounds are over). A foot that comes down first has to be down before then. */
 function skipWait(t){
  const i=indexAtTime(t),c=CHAPTERS[i];if(!i||t<c.start||t>=c.at)return t;
  const down=c.start+(footFirst(i)?pace[i].legs*base.CHAPTERS[i].duration:pace[i].back||0),go=c.start+(pace[i].off??pace[i].wait)-.05,over=Math.max(c.start+pace[i].lands+.5,...(data.effects||[]).filter(e=>e.pose===i).map(e=>e.end+.1));
  return t>=down&&t<go?go:t>=over?c.at:t;
 }
 return {...base,CHAPTERS,DURATION,indexAtTime,skipWait,poseAtTime:t=>{const scale=pace[indexAtTime(t)].scale;const pose=sample(originalTime(t),{durationScale:scale,legs:legsTime(t)}),shout=data.effects?.find(e=>e.type==='kihap'&&t>=e.start&&t<=e.end);pose.kihap=shout?Math.sin(Math.PI*minimumJerk((t-shout.start)/(shout.end-shout.start)))**2:0;return pose;},poseAtIndex:i=>base.poseAtTime(base.CHAPTERS[clamp(Math.trunc(i),0,CHAPTERS.length-1)].at),originalTime,narration:data};
}
