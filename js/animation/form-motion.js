/* Source-specific movement plans, retargeted to the approved connected rig.
   Geometry and timing are illustrative; source counts remain separate from poses. */
import {BODY,clamp,add,sub,scale,norm,rotY,rotX,rotZ,footAxes,footTurn,solveTwoBone,minimumJerk} from './motion-math.js';
import {IMPACT,isDeliberate,driveStart,stepsBack} from './technique-timing.js';
import {STEPS,armJoints,armPlaces,clearWay,delayed,jointsBetween,lateOf,shoulderOf,strain,wayThrough} from './arm-motion.js';
import {TECHNIQUES,blankArms,bodyHand,chestTurn,coilOf,holdArms,putHand,windArms} from './techniques.js';
import {CROSS,KICK,createLeap} from './leap.js';
import {SOLE_TIP,hipSink,legReach,passingPelvis,sinkShape,stancePelvis,stanceShape,tipHeel,withinReach} from './stances.js';
import {pictureWords} from '../lib/place-words.js';
const GROUNDED=.075;   // an ankle this low has its foot flat on the floor (ankle height is 0.07)
/* How a kicking foot goes from the floor to its chamber, as shares of the time it has: when it starts across and when it is far enough ahead,
   how much of the rise it makes at once and when it starts the rest, and how far it swings out on its own side (m). A side kick's chamber is in
   front of the body, on the far side of the standing leg, so its foot comes ahead low, then rises and crosses; a roundhouse, whose hips turn
   as the knee comes up, also comes ahead first. From the standing knee (a crane stance) a side kick only crosses a little later. (Going there straight, the foot went 13 cm into the standing thigh, the knee 8 cm.) */
const STRAIGHT_UP={across:.15,ahead:1,low:0,rise:0,bow:.05},FOOT_UP={side:{across:.36,ahead:.78,low:.4,rise:.28,bow:.15},roundhouse:{across:.15,ahead:.8,low:.1,rise:.44,bow:.05}},FROM_KNEE={side:{...STRAIGHT_UP,across:.35}};
const FEET_FIRST=.32;   // the share of a slow movement in which its feet close, where the hands wait for them (Taegeuk 7's covered fist)
const RAISED=.15;      // above this a foot is in the air; between the two it stands on its ball, the heel up
const sides=['left','right'],sign=s=>s==='left'?1:-1,other=s=>s==='left'?'right':'left';
const mix=(a,b,u)=>a+(b-a)*u,mix3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
const phase=(u,a=0,b=1)=>minimumJerk((u-a)/(b-a));
const arc=u=>Math.sin(Math.PI*clamp(u,0,1))**2;
/* A step leaves the floor as it starts to travel, off its toes (the heel has peeled up: takeStep), and is set down after it
   arrives: the foot rises over the first quarter, is across by 82%, and comes down over the last 27%, as the technique
   lands. `round` (stepRound) takes it round the standing leg. */
const STEP_LIFT=.065;
const STAMP_LIFT=.435;   // a stamping foot is raised to the other knee first, its sole as high as that
/* A step in the Kukkiwon forms goes forward low, as if it brushed the floor, and the ball of the foot comes down first, then the heel (KTA Taegeuk manual
   2026, pp. 38 and 40), also after a kick: `BRUSH` m off the floor, the heel `SETTLE` degrees up as the ball lands and down by the end. A stamp keeps its
   own way down. The ITF and ATA steps keep theirs: the ITF teaches a wave of the whole body in a step, and no ATA text was found. */
const BRUSH=.03,SETTLE=12,settling=x=>SETTLE*phase(x,.5,.82)*(1-phase(x,.82,1));
function stepPath(from,to,local,round,stamp,low){
 if(local<=0)return {pos:[...from],across:0};if(local>=1)return {pos:[...to],across:1};
 const across=phase(local,.03,.82),pos=mix3(from,to,across);
 if(round){const w=aside(across,round.at);pos[0]+=round.out[0]*w;pos[2]+=round.out[2]*w;}
 pos[1]+=stamp?STAMP_LIFT*Math.min(phase(local,0,.50),1-phase(local,.62,1)):low?BRUSH*Math.min(phase(local,0,.25),1-phase(local,.62,.88)):STEP_LIFT*Math.min(phase(local,0,.25),1-phase(local,.73,1));
 return {pos,across};
}
/* A foot that steps past the standing one goes round it on its own side of the body, CLEAR_STEP apart (ankle to ankle), not
   through it: in a half turn the straight line between its two places runs over the standing foot. `bodyYaw(v)` is the way
   the hips face when the foot is v of the way across; `front`: the way the body faces, for a foot that crosses in front of the
   other one. Nothing is added to a step that stays clear, or that ends beside the
   standing foot. */
const CLEAR_STEP=.17,CLEAR_TOES=.25;
// How far out of its line the foot is when it is x of the way across, most about where it passes the standing foot (`at`).
function aside(x,at){const m=clamp(at,.34,.66);return x<m?phase(x/m):phase((1-x)/(1-m));}
function stepRound(from,to,stand,side,bodyYaw,front){
 const d=[to[0]-from[0],0,to[2]-from[2]],L=Math.hypot(d[0],d[2]);if(L<.15)return null;
 const v=((stand[0]-from[0])*d[0]+(stand[2]-from[2])*d[2])/(L*L);if(v<.1||v>.9)return null;
 const body=front===undefined?rotY([sign(side),0,0],bodyYaw(v)):rotY([0,0,1],front);let n=[d[2]/L,0,-d[0]/L];if(dot(n,body)<0)n=scale(n,-1);
 const gap=(from[0]+d[0]*v-stand[0])*n[0]+(from[2]+d[2]*v-stand[2])*n[2];
 // Close to either end it only has to clear the standing foot by as much as it does there.
 const most=front===undefined?CLEAR_STEP:CLEAR_TOES,near=p=>Math.min(most,Math.hypot(p[0]-stand[0],p[2]-stand[2])),clear=v<.4?mix(near(from),most,phase(v/.4)):v>.6?mix(near(to),most,phase((1-v)/.4)):most;
 // A foot that is meant to cross in front, or that passes well over on the far side near either end, goes clear of it there; half way along
 // it would go through the standing knee, so it comes back round on its own side.
 const own=gap>-.10||front===undefined&&v>.35&&v<.7,need=(own?clear-gap:gap+clear)/Math.max(.5,aside(v,v));
 return need>.005?{at:v,out:scale(n,own?need:-need)}:null;
}
/* On the floor the heel of a stepping foot peels up before the foot leaves it, as the weight goes over the other leg. */
const PEEL=33,LIFT_AT=.30,PEEL_TIP=.18;
/* A standing foot with its heel peeled up by `peel` degrees more than it stands. */
const peeled=(f,peel)=>{if(!(peel>0))return f.pos;const tip=peel+(f.flat?f.pitch:0);return tipHeel(flatOf(f),f.yaw,tip,mix(SOLE_TIP,PEEL_TIP,peel/tip));};
function peelOf(x,local,length){return PEEL*clamp((length-.15)/.35,0,1)*phase(x,LIFT_AT*.2,LIFT_AT+.08)*(1-phase(local,.08,.55));}
/* Pose names and descriptions in sentence case: "Twin low block", "Walking stance. Left low block." (the technique and
   stance ids are lowercase with hyphens: "twin-low-block", "rear-foot"). The lettered blocks keep their capital letter
   after a side: "Right U shape block", "X rising block". */
const sentence=s=>s?s[0].toUpperCase()+s.slice(1):s;
const techniqueWords=id=>id.replaceAll('-',' ').replace(/\b([ux]) (?=shape|rising|low|block)/,(m,c)=>c.toUpperCase()+' ');
/* A lifted foot comes down by folding the leg back under its knee, the thigh about level (the foot 40 cm under the hips
   and 25 cm in front of them), and then stepping down; a foot already that low, as in a crane stance, comes straight
   down, travelling before it settles. (The fold was 24 cm under the hips and 15 cm in front: the knee rose up to 30 cm above the hips while the arms
   moved into the next technique, through the thigh.) */
const FOLD=[.10,-.40,.25];
const hipAt=(s,side)=>add(s.pelvis,rotY(rotZ([sign(side)*BODY.hipOffset[0],BODY.hipOffset[1],0],s.tilt||0),s.yaw));
const kneeBend=r=>Math.acos(clamp((r*r-BODY.thigh**2-BODY.shin**2)/(2*BODY.thigh*BODY.shin),-1,1))*180/Math.PI;
/* A leg part way between two places (from the hip, in the body's frame), its knee bending and its direction turning steadily:
   a straight leg drawn in along a line whips its knee. */
function legBetween(a,b,u,last=kneeBend(Math.hypot(...b))){
 const na=norm(a),nb=norm(b),angle=Math.acos(clamp(dot(na,nb),-1,1)),reach=legReach(mix(kneeBend(Math.hypot(...a)),last,u));
 return scale(angle<.01?norm(mix3(na,nb,u)):add(scale(na,Math.sin((1-u)*angle)/Math.sin(angle)),scale(nb,Math.sin(u*angle)/Math.sin(angle))),reach);
}
/* A kicking foot that comes straight down to stand for the next kick: one swing from the hip, the knee bending on the way.
   `last`: the bend it ends with, where that is known (else it follows from where the hips are). */
function setDown(from,to,side,state,start,u,end,last){
 const hip=hipAt(state,side),v0=rotY(sub(from,hipAt(start,side)),-start.yaw),v1=rotY(sub(to,hip),-state.yaw);
 const at=w=>{const v=legBetween(v0,v1,w,last),r=Math.hypot(...v),bend=kneeBend(r)+60*arc(w);return add(hip,rotY(scale(v,legReach(bend<115?bend:115+35*(1-Math.exp((115-bend)/35)))/r),state.yaw));};
 const x=phase(u,0,end*.84),y=phase(u,0,end),across=at(x),down=at(y),miss=last===undefined?[0,0,0]:sub(to,at(1));   // over its spot before it is set down
 return [across[0]+miss[0]*x,down[1]+miss[1]*y+.038*arc(u/end),across[2]+miss[2]*x];   // (a little higher on the way, so that it never dips into the floor)
}
function landFoot(from,to,side,state,start,u,end,low){
 const down=low?end*.95:end;   // (the ball first: the heel has the rest of the time)
 if(from[1]-start.pelvis[1]<FOLD[1]-.05){const r=mix3(from,to,phase(u,0,down*.85));r[1]=mix(from[1],to[1],phase(u,0,down));return r;}
 const hip=hipAt(state,side),way=start.kneeWay?.[side],under=[sign(side)*(FOLD[0]-BODY.hipOffset[0]),FOLD[1]-BODY.hipOffset[1],FOLD[2]],tuck=way?rotY(under,way):under,fold=add(hip,rotY(tuck,state.yaw));
 const folded=.46*end;
 if(u<folded)return add(hip,rotY(legBetween(rotY(sub(from,hipAt(start,side)),-start.yaw),tuck,phase(u,0,folded)),state.yaw));
 const r=mix3(fold,to,phase(u,folded,mix(folded,down,.86)));r[1]=mix(fold[1],to[1],phase(u,folded,down));return r;   // over its spot before it is set down
}
/* The floor points of a foot (heel and ball on the sole, relative to the ankle along the foot). A grounded foot that
   turns keeps whichever of them stays put between the move's two ends (the ball for a pivot on the ball), and its
   ankle swings round that point, instead of the ankle and the turn being blended separately. */
const SOLE={ball:[0,0,BODY.ballOffset],heel:[0,0,-.06]};
/* A foot on its ball, the heel up, keeps where it would stand flat (`flat`): its steps and pivots are worked out from there. */
const onBallTo=(f,to)=>sub(add(flatOf(f),rotY([0,0,BODY.ballOffset],f.yaw)),rotY([0,0,BODY.ballOffset],to));   // where its ankle is once a foot has turned on its ball
const flatOf=f=>f.flat??f.pos,flattened=f=>f.flat?{pos:[...f.flat],yaw:f.yaw,pitch:0}:{...f,pos:[...f.pos]};
function travels(from,to){return Math.min(...Object.values(SOLE).map(l=>{const a=add(flatOf(from),rotY(l,from.yaw)),b=add(flatOf(to),rotY(l,to.yaw));return Math.hypot(b[0]-a[0],b[2]-a[2]);}))>.03;}
/* Staged footwork (land, then step or turn): each foot turns only in the stages where it lands or steps, by the share of
   its total turn those stages need (the stage end points' yaws), so a foot that stays put in a stage is not dragged
   round on the floor; a foot that only adjusts in place pivots on its ball or heel. After a landing, the body's turn
   waits for the landing to finish. Totals are kept exactly, so every held pose is unchanged. */
/* How far a foot turns in a movement: with the hips in a half turn or more (as far as they still have to go: a turning kick has done most of
   it), the way the body goes where the foot's own turn is half way round (it spun the other way round under a turning body), else the short way. */
const footTurnOf=(p,f,end)=>{
 const way=Math.abs(p.dyaw)>=179?p.hipTurn:p.dyaw&&Math.abs(Math.abs(yawDelta(f.yaw,end.yaw))-180)<1?p.dyaw:0;
 return way?way+yawDelta(f.yaw+way,end.yaw):yawDelta(f.yaw,end.yaw);
};
function stagePlan(p){
 if(p._stage)return p._stage;
 const S=p.footStages,n=S.length-1,feet={};
 const landing=[];for(let j=0;j<n;j++)if(sides.some(s=>S[j][s].pos[1]>.15&&S[j+1][s].pos[1]<.15))landing.push(j);
 const turnFrom=landing.length&&landing.at(-1)<n-1?landing.at(-1)+1:0;
 for(const side of sides){
  const f=p.before.feet[side],end=p.after.feet[side],total=footTurnOf(p,f,end),kinds=[],turns=[];
  for(let j=0;j<n;j++){const a=S[j][side],b=S[j+1][side];kinds.push(a.pos[1]>.15&&b.pos[1]<.15?'land':travels(a,b)?'step':'planted');const d=yawDelta(a.yaw,b.yaw);turns.push(Math.abs(Math.abs(d)-180)<1&&p.dyaw?180*Math.sign(p.dyaw):d);}
  const sum=turns.reduce((x,y)=>x+y,0);if(Math.abs(total-sum)>1e-9){let k=kinds.findIndex((x,j)=>j>=turnFrom&&x!=='planted');if(k<0)k=Math.max(turnFrom,n-1);turns[k]+=total-sum;}
  feet[side]={kinds,turns};
 }
 return p._stage={n,turnFrom,feet};
}
/* One foot's step, x from 0 to 1: the heel peels, the foot lifts, goes round the standing one and is set down. `turn` is how
   far it turns on the way (in the air), `stand` the ankle of the standing foot, `wait` how long the hips wait before
   they turn (hipsWait). */
function takeStep(f,end,turn,x,side,stand,bodyYaw,{stamp,front,mid,stood,round=0,wait=0,low}={}){
 if(x<=0)return {pos:[...f.pos],across:0,turned:0,pitch:f.pitch||0};if(x>=1)return {pos:[...end.pos],across:1,turned:1,pitch:end.pitch||0};
 const from=flatOf(f),to=flatOf(end),length=Math.hypot(to[0]-from[0],to[2]-from[2]),settle=v=>low&&!stamp&&!end.flat?settling(v)*clamp((length-.15)/.35,0,1):0,wide=Math.abs(turn)>90?.38:UNCROSS,out=stood&&front===undefined?uncross(from,to,stood,side,bodyYaw(0),wide,Math.max(wide,round>45?.34:0),!!f.flat):null;
 if(out){   // it is already up on its ball: no more peel, straight back off the standing leg, then across
  const late=clamp((Math.abs(turn)-60)/60,0,1),back=phase(x,.05,.34)*(1-phase(x,mix(.48,.62,late),mix(.86,.94,late))),across=phase(x,.24,mix(.86,.94,late)),pos=mix3(from,to,across),tip=mix(f.flat?f.pitch:0,end.flat?end.pitch:0,across)+settle(x);pos[0]+=out[0]*back;pos[2]+=out[2]*back;pos[1]+=(low?BRUSH:STEP_LIFT)*Math.min(phase(x,0,.22),1-phase(x,.76,1));
  return {pos:tip>0?tipHeel(pos,f.yaw+turn*across,tip):pos,across,turned:across,pitch:tip};
 }
 // (out of a long stance, and in a turn, it leaves the floor sooner: the hips going over the other foot and round would pull its
 // leg straight and the body down)
 const lift=LIFT_AT*clamp((length-.15)/.35,0,1)*(1-.44*Math.max(clamp((Math.hypot(from[0]-stand[0],from[2]-stand[2])-.80)/.28,0,1),clamp((Math.abs(turn)-60)/90,0,1))),local=clamp((x-lift)/(1-lift),0,1);
 const step=stepPath(from,to,local,wider(stepRound(from,to,stand,side,bodyYaw,front),mid&&stepRound(from,to,mid,side,bodyYaw,front)),stamp,low),peel=peelOf(x,local,length),tip=peel+settle(local)+mix(f.flat?f.pitch:0,end.flat?end.pitch:0,step.across),turned=wait?phase(local,.03+.8*wait,.86):step.across;
 return {pos:tip>0?tipHeel(step.pos,f.yaw+turn*turned,tip,mix(SOLE_TIP,PEEL_TIP,peel/tip)):step.pos,across:step.across,turned,pitch:tip};
}
/* The moment of a step (0 to 1) at which the foot is `v` of the way across. */
function momentAcross(v,at){let a=0,b=1;for(let k=0;k<14;k++){const m=(a+b)/2;if(at(m)<v)a=m;else b=m;}return (a+b)/2;}
/* A foot that starts crossed close behind (or in front of) the standing one, on its far side, first draws straight away from it, UNCROSS
   clear of it (more under a body that turns, whose knees come round, and `behind` a standing foot that turns itself, whose heel does), and only
   then goes over to its own side: straight across, it went through the standing shin. */
const UNCROSS=.25;
function uncross(from,to,stand,side,yaw,clear,behind,onBall){
 const at=p=>{const r=rotY([p[0]-stand[0],0,p[2]-stand[2]],-yaw);return [sign(side)*r[0],r[2]];},[lateral,depth]=at(from);
 if(Math.hypot(lateral,depth)>.32||lateral>(Math.abs(depth)>.08?onBall&&depth<0?.13:.07:.02)||Math.hypot(to[0]-from[0],to[2]-from[2])<.15)return null;
 return rotY([0,0,depth>0?Math.max(0,clear-depth):Math.min(0,-behind-depth)],yaw);
}
const SUPPORT_STEP=.60;   // the share of the time before a kick goes out in which the standing foot steps first
const between=(a,b)=>mix3(flatOf(a),flatOf(b),.5),reachOf=(a,b)=>Math.hypot(flatOf(a)[0]-flatOf(b)[0],flatOf(a)[2]-flatOf(b)[2]);
/* Where the hips are over a standing foot, for the weight to be on it: over the middle of the foot, a little to the other
   leg's side. */
function hipsOver(foot,side,yaw){const c=add(flatOf(foot),rotY([0,0,.05],foot.yaw)),o=rotY([-sign(side)*.04,0,0],yaw);return [c[0]+o[0],0,c[2]+o[2]];}
/* The hips' way through a step (x from 0 to 1): first over the foot that stays, while the other leaves the floor, then on to
   the new stance. `k` is how much of a step it is (a small adjustment hardly shifts the weight); `reach` how far the leg
   that leaves has to stretch for the hips to get there: from a long stance they go over the standing foot later, with the
   other foot already on its way, or that leg would be pulled straight and the body down. */
function hipsThrough(from,to,over,k,reach,x){
 const straight=mix3(from,to,phase(x));if(!(k>0))return straight;
 const long=clamp((reach-.50)/.30,0,1),a=phase(x,0,mix(.50,.84,long)),b=phase(x,mix(.40,.16,long),1),way=i=>from[i]+(over[i]-from[i])*a+(to[i]-over[i])*b;
 return [mix(straight[0],way(0),k),straight[1],mix(straight[2],way(2),k)];
}
function anchoredFoot(from,to,q,yaw){
 if(q<=0)return [...from.pos];if(q>=1)return [...to.pos];   // the move's end points exactly
 let best=null;
 const f=flatOf(from),t=flatOf(to);
 for(const local of Object.values(SOLE)){const a=add(f,rotY(local,from.yaw)),b=add(t,rotY(local,to.yaw)),d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(!best||d<best.d)best={local,a,b,d};}
 const pos=sub(mix3(best.a,best.b,q),rotY(best.local,yaw));pos[1]=mix(f[1],t[1],q);
 return from.flat||to.flat?tipHeel(pos,yaw,mix(from.flat?from.pitch:0,to.flat?to.pitch:0,q)):pos;
}
/* Where a standing foot's ankle is half way through its pivot: it swings round on the ball, up to 9 cm off the line between its two places.
   A step goes round whichever of the two needs more room. */
const standMid=(a,b,turn)=>anchoredFoot(a,b,.5,a.yaw+turn/2);
const wider=(a,b)=>!b?a:!a?b:a.out[0]*b.out[0]+a.out[2]*b.out[2]<0?a:Math.hypot(...b.out)>Math.hypot(...a.out)?b:a;
const yawDelta=(a,b)=>((b-a+540)%360)-180;
function movingFoot(entry){
 if(Object.hasOwn(entry,'movingFoot'))return entry.movingFoot;
 const action=entry.footAction||'';
 if(/^(turn|spin)/.test(action)&&entry.lead)return entry.lead;
 return /right/.test(action)?'right':/left/.test(action)?'left':entry.step||entry.lead||'left';
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
function transportBetween(from,to,bend){const k=cross(from,to),c=dot(from,to);if(c<-.99)return bend;return norm(add(add(bend,cross(k,bend)),scale(cross(k,cross(k,bend)),1/(1+c))));}
// Parallel transport from a neutral downward limb, without an IK pole switch.
function transportedBend(direction,neutral){
 const k=[-direction[2],0,direction[0]],c=-direction[1],kv=cross(k,neutral);
 return norm(add(add(neutral,kv),scale(cross(k,kv),1/Math.max(.001,1+c))));
}
/* The elbow every other hand placement implies: a fist chambered at the hip draws its elbow back, a reaching arm keeps it
   down, a hand in front of the body holds it down and a little out. Every hand has an aim, so the elbow always blends
   from one natural place to the next instead of falling back on whatever the transported bend happened to be. */
function defaultAim(hand,s){
 if(hand[1]<.16&&hand[2]<.15)return [s*.25,-.55,-.8];
 if(hand[2]>.4)return [s*.45,-.88,.15];
 return [s*.45,-.85,.25];
}
// The eyes go where the technique goes: a hand technique turned well to the side of the chest (60° or more), with no
// gaze of its own in the lesson data, takes the head round toward it, as kicks do.
function sideTarget(actions,chestYaw){
 const a=actions.find(x=>x.heading!==undefined&&!x.type.includes('kick')&&x.type!=='knee-strike'&&Math.abs(yawDelta(chestYaw,x.heading))>=60);
 return a?.heading;
}
/* An open hand that changes technique (ridge-hand to knife-hand, say) blends between the two hand shapes on the same
   phase as the arm, rather than switching at one frame: `shapeFrom` and `shapeMix` say how far it has gone. The
   blend depends only on the phase, so seeking and frame stepping give the same fingers; a hand that opens from or
   closes to a fist keeps one shape (the fist blend is `open`). */
function shapeBlend(a,b,u){
 const shape={},shapeFrom={},shapeMix={};
 for(const s of sides){const to=(b.open[s]>0?b.shape?.[s]:a.shape?.[s])??null,from=a.open[s]>0&&b.open[s]>0?(a.shape?.[s]??null):to;shape[s]=to;shapeFrom[s]=from;shapeMix[s]=from===to?1:u;}
 return {shape,shapeFrom,shapeMix};
}
/* An arm pose's joints (arm-motion.js), worked out once for each pose. */
const JOINTS=new WeakMap();
function jointsOf(pose){let j=JOINTS.get(pose);if(!j)JOINTS.set(pose,j=Object.fromEntries(sides.map(s=>[s,armJoints(s,pose.hands[s],(pose.elbow?.[s]??{d:defaultAim(pose.hands[s],sign(s))}).d)])));return j;}
/* The way from one arm pose to the next. Out of a wind-up it goes through the places its technique passes on the way (`via`); where that asks for
   a circle (`round`) the hands close only from shoulder height, half way round. */
const wayBetween=(a,b,time,legs)=>{
 const A=jointsOf(a),B=jointsOf(b),round=a.round?{left:a.round,right:a.round}:a.via&&Object.fromEntries(Object.entries(a.via).map(([s,h])=>[s,wayThrough(s,A[s],B[s],armJoints(s,h.pos,h.aim))]));
 const way=clearWay(A,B,a.open,b.open,time,legs,round);if(!a.via)return a.round?{...way,closing:.5}:way;
 return {...way,late:lateOf(A,B,a.open,b.open,way,Object.keys(round))};
};
function mixArms(a,b,u,way){const A=jointsOf(a),B=jointsOf(b);return {
 joints:Object.fromEntries(sides.map(s=>[s,jointsBetween(s,A[s],B[s],u,way?.[s],way?.late?.[s])])),
 open:Object.fromEntries(sides.map(s=>[s,mix(a.open[s],b.open[s],way?.closing?clamp((u-way.closing)/(1-way.closing),0,1):u)])),
 ...shapeBlend(a,b,u),
 roll:Object.fromEntries(sides.map(s=>[s,mix(a.roll[s],b.roll[s],delayed(u,way?.late?.[s]))])),
 bend:Object.fromEntries(sides.map(s=>[s,mix(a.bend?.[s]||0,b.bend?.[s]||0,u)])),
};}
/* How each kick ends, in degrees from the kick's own direction, away from the kicking side: how far the hips and the chest turn
   (a side kick is thrown side-on, a roundhouse with the hips turned over), where the standing foot's toes point; tilt, trunk:
   the kicking hip lifts and the trunk leans away; lean: + forward; knee: the kicking knee's last bend (straight, not
   locked). In metres: height of the ankle over the pelvis, how far to the kicking side of the middle it lands (across), and
   where the pelvis is over the standing ankle, for the weight to be on that foot (over: toward the kicking side, toward the
   target). */
const KICKS={
 front:{hips:0,chest:0,stand:0,tilt:0,trunk:0,lean:-5,knee:13,height:.10,across:.05,over:[.025,.015]},
 side:{hips:85,chest:65,stand:140,tilt:9,trunk:13,lean:0,knee:12,height:.10,across:0,over:[0,-.045]},
 roundhouse:{hips:65,chest:35,stand:105,tilt:8,trunk:10,lean:-5,knee:16,height:.10,across:0,over:[-.01,-.04]},
 crescent:{hips:0,chest:0,stand:20,tilt:0,trunk:0,lean:-4,knee:16,height:.10,across:.06,over:[.01,.02]},
 knee:{hips:0,chest:0,stand:0,tilt:0,trunk:0,lean:-2,knee:90,height:-.12,across:.095,over:[.02,.02]},
};
/* A kick to the face (`level: 'high'`): the ankle at chin height, the hips and trunk leaning further away for it. A side
   kick's reaches a little higher, to the face of a person of her size, and as the hips lean the standing side of them comes up (`rise`). */
const HIGH={front:{height:.50,lean:-11,knee:15},side:{height:.61,tilt:33,trunk:30,rise:.035},roundhouse:{height:.50,tilt:24,trunk:20,lean:-3},crescent:{height:.50,lean:-8,knee:42,across:.045}};
for(const k of Object.keys(HIGH))HIGH[k]={...KICKS[k],...HIGH[k]};
/* What the texts for the Kukkiwon forms add (WTF Poomsae Scoring Guidelines 2014, pp. 33-35; KTA Taegeuk manual 2026, p. 45; the German federation's
   cards, pp. 4-5). `opens`: in a front kick the standing foot turns out on its ball as the leg goes out, never before (the texts give 45 to 90 degrees: the
   least of it; a foot that already stands turned that far stays), and the hips a little with it. `level`: a roundhouse's foot goes round to its target
   on one level (swingRound), and the standing foot points backward at the end: 135 degrees is the least that is more backward than sideways. `toes`: in a
   side kick the heel is higher than the toes, so many degrees. `rise`: the hips stand that much higher (m),
   for a standing leg that is straight (guidelines, pp. 34 and 35; cards, p. 5); the target stays where it was.
   `over`: where the hips are over the foot that points backward, so that the weight is on its sole.
   The ITF and ATA kicks keep their own: no text of theirs asks for these. */
const WT={front:{opens:true,hips:20,stand:45},side:{toes:12,rise:.012},roundhouse:{level:true,hips:68,stand:135,rise:.035,over:[.015,-.07]}};
const kindOf=k=>k.type==='knee-strike'?'knee':k.type.includes('side')?'side':k.type.includes('roundhouse')?'roundhouse':k.type.includes('crescent')?'crescent':'front';
function kickShape(k,tradition){const own=((k.height||k.level)==='high'?HIGH:KICKS)[kindOf(k)],wt=tradition==='wt'?WT[kindOf(k)]:null;return {...own,...wt,rise:(own.rise||0)+(wt?.rise||0)};}
/* Where the kneecap points when the hip isn't rolled in or out, for a leg along `v` (both in the hips' own frame): forward for
   a hanging leg and for one raised to the side, up for one raised forward, down for one raised behind. `way`: a hip rolled out by so
   many degrees, for a knee that comes up on the line of the kick while the body stays half turned from it (kneeWay). */
const kneeAhead=(v,way=0)=>transportedBend(v,way?rotY([0,0,1],way):[0,0,1]);
/* The kicking foot for a leg along `t` with its kneecap toward `front`. Front kick: the toes bent back (`toes`)
   from the extended foot, so that the ball of the foot leads, at the same angle to the leg
   in a low, middle or high kick. Side kick: the sole faces the target and the blade of the foot is level (or the toes `low` degrees lower), toes to
   the front of the body. Roundhouse: the foot is pointed along the leg with the instep leading. */
function footAtKick(kind,t,front,kickYaw,s,low){
 if(kind==='side'&&low){const level=norm([t[2],0,-t[0]]),down=norm(sub([0,-1,0],scale(t,-t[1]))),a=low*Math.PI/180,f=footTurn(add(scale(level,Math.cos(a)*Math.sign(dot(level,front))),scale(down,Math.sin(a))),scale(t,-1)),{roll}=footTurn(front,scale(t,-1));return {...f,roll:roll+yawDelta(roll,f.roll)};}   // (rolled the same way round as a level foot: past upside down it would unroll the other way)
 if(kind==='side')return footTurn(front,scale(t,-1));
 if(kind==='roundhouse'){const r=62*Math.PI/180,c=Math.cos(r),n=Math.sin(r);return footTurn(add(scale(front,c),scale(t,n)),add(scale(t,-c),scale(front,n)));}
 if(kind==='crescent')return footTurn(rotY([0,.88,.47],kickYaw),rotY([s*.75,.15,-.60],kickYaw));   // toes up, the sole turned in toward the palm it meets
 if(kind==='knee')return {yaw:kickYaw,pitch:30};   // hangs from the raised knee
 return {yaw:kickYaw,pitch:-Math.round(39+Math.asin(t[1])*180/Math.PI),toes:55};
}
/* A roundhouse on its way out: the knee comes up first, the shin folded back and out beside it (`up`: the leg in its chamber), then the knee stays
   where it will be and the shin swings round level, so that the foot comes to the target from the side, not from below. `to`: the leg at the end
   ({thigh, shin}: which way each points). All in the kick's own frame, from the hip. */
const ROUND_UP={thigh:norm([.10,.10,1]),shin:norm([.48,-.55,-.68])},ROUND_OUT=120;
const legAlong=({thigh,shin})=>({knee:scale(thigh,BODY.thigh),foot:add(scale(thigh,BODY.thigh),scale(shin,BODY.shin))});
function turnTo(a,b,u){const angle=Math.acos(clamp(dot(a,b),-1,1));return angle<.01?b:norm(add(scale(a,Math.sin((1-u)*angle)),scale(b,Math.sin(u*angle))));}
function swingRound(to,s,v){
 const own=([x,y,z])=>[s*x,y,z],folded=rotY(to.shin,s*ROUND_OUT*(1-phase(v,.22,1)));
 return legAlong({thigh:turnTo(own(ROUND_UP.thigh),to.thigh,phase(v,0,.62)),shin:turnTo(own(ROUND_UP.shin),folded,phase(v,0,.56))});
}
/* How far the hips and chest turn from the way a stance faces (degrees, + to the left), for the technique done in it
   (techniques.js chestTurn): the hips go with the chest as far as the stance itself turns them. */
function bodyTurn(shape,lead,actions,tradition,facing){
 const half=shape.half,chest=chestTurn({actions,lead,half:half?.chest||0,always:!!half?.always,tradition,facing}),most=half?.hips||0;
 return {chest,hips:clamp(chest,-most,most)};
}
/* The ready stances: where the hands are and what they do. Parallel (Kukkiwon, ITF): the fists about 5 cm apart, 7 cm from the
   lower abdomen; the ATA's natural ready position: a fist beside each hip; close ready stance A and B (ITF): the left hand
   round the right fist, in front of the mouth or the navel; tongmilgi (Koryo): the open hands as if holding a face; the
   overlapped hands (Pyongwon): the left palm over the back of the right hand. */
const READY={
 parallel:{both:{at:[.15,.065,.235],palm:[-.5,-.1,-.85],aim:[.55,-.8,-.1]}},
 ata:{both:{at:[.35,-.055,.07],palm:[-.9,0,-.4],aim:[.5,-.3,-.8]}},
 'closed-A':{left:{at:[.10,.485,.385],palm:[-.85,-.1,-.5],aim:'down',open:'palm'},right:{at:[.055,.48,.36],palm:[-.1,-.5,-.85],aim:'down'}},
 'closed-B':{left:{at:[.125,.10,.31],palm:[-.6,-.1,-.8],aim:'guard',open:'palm'},right:{at:[.10,.09,.265],palm:[-.1,-.4,-.9],aim:'guard'}},
 tongmilgi:{both:{at:[.125,.47,.42],palm:[-1,-.1,.15],aim:[-.25,-1,.1],open:'palm'}},
 'overlapped-hands-closed':{left:{at:[.10,.06,.265],palm:[-.2,0,-1],aim:'guard',open:'palm'},right:{at:[.10,.055,.23],palm:[-.2,0,-1],aim:'guard',open:'palm'}},
};
const initial=(ready='parallel',tradition='wt')=>{
 ready=(typeof ready==='object'?ready?.stance:ready)||'parallel';
 const together=ready.startsWith('closed')||ready==='overlapped-hands-closed',shape=stanceShape(tradition,together?'closed':'parallel'),half=shape.width/2,arms=blankArms(),hands=ready==='parallel'&&tradition==='ata'?READY.ata:READY[ready];
 for(const s of sides)putHand(arms,s,bodyHand(s,hands[s]??hands.both));
 const p={yaw:0,facing:0,chestYaw:0,feet:{left:{pos:[half,.07,0],yaw:0,pitch:0},right:{pos:[-half,.07,0],yaw:0,pitch:0}},...arms,lean:0};p.pelvis=stancePelvis(p.feet,shape,'left',0);
 return p;
};
/* The geometry a movement's stance uses: its own name, or a closer one (`shape` in the lesson data: the angled front stance of
   Taegeuk 8's mountain blocks). A cross stance is a front cross where a foot steps over sideways, else a rear cross, where the
   other foot closes behind the one that landed. */
const shapeOf=entry=>entry.shape??(entry.stance==='cross'?entry.step?'cross-front':'cross-rear':entry.stance||'front');
/* The feet of a stance with the foot that rests on its ball (a rear foot, cat or X-stance) tipped up at the heel. */
function onBall(feet,shape,lead){
 for(const side of sides){const tip=shape.heel?.[side===lead?'lead':'rear'];if(tip&&feet[side].pos[1]<=GROUNDED)feet[side]={...feet[side],flat:[...feet[side].pos],pos:tipHeel(feet[side].pos,feet[side].yaw,tip),pitch:tip,knee:-sign(side)*(shape.in?.[side===lead?'lead':'rear']??0)};}
 return feet;
}
/* Standing on one leg with the other foot at its knee: the crane stance (the arch of the raised foot against the inner side of
   the standing knee, toes down, that knee bent as in a horse stance) and the ITF's bending ready stance (the raised heel beside
   it, the foot level). `foot`: where the standing foot points; `knee`: its knee's bend; `ankle`: the raised ankle from the
   standing knee (toward its own side, up, forward), in the body's frame. */
function onOneLeg(from,support,yaw,{foot,knee,ankle,pitch,ball,toes}){
 const raised=other(support),s=sign(raised),stood=flattened(from[support]),feet={};
 stood.pos[1]=BODY.ankleHeight;const pivot=add(stood.pos,rotY([0,0,BODY.ballOffset],stood.yaw));
 feet[support]={pos:ball||Math.abs(yawDelta(stood.yaw,foot))>1?sub(pivot,rotY([0,0,BODY.ballOffset],foot)):stood.pos,yaw:foot,pitch:0};
 const reach=legReach(knee),pelvis=add(feet[support].pos,rotY([s*.005,0,.02],yaw)),hip=add(pelvis,rotY([-s*BODY.hipOffset[0],0,0],yaw)),flat=Math.hypot(hip[0]-feet[support].pos[0],hip[2]-feet[support].pos[2]);
 pelvis[1]=BODY.ankleHeight+Math.sqrt(reach**2-flat**2)-BODY.hipOffset[1];hip[1]=pelvis[1]+BODY.hipOffset[1];
 const joint=solveTwoBone(hip,feet[support].pos,BODY.thigh,BODY.shin,add(hip,rotY([0,0,1],foot))).joint;
 feet[raised]={pos:add(joint,rotY([s*ankle[0],ankle[1],ankle[2]],yaw)),yaw,pitch,...(toes?{toes}:{})};
 return {feet,pelvis};
}
function stanceFeet(before,entry,yaw,tradition){
 const feet=Object.fromEntries(sides.map(s=>[s,flattened(before.feet[s])]));
 // A stance endpoint is grounded. A previous kicking ankle must never be
 // reused as an elevated support point for the following landing or retreat.
 for(const side of sides)feet[side].pos[1]=BODY.ankleHeight;
 const action=entry.footAction||'',moving=movingFoot(entry);
 const lead=entry.lead||moving||'left',rear=other(lead),s=sign(lead),stance=entry.stance||'front';
 const inplace=moving===null||entry.footwork==='in-place'||entry.footwork==='inplace'||entry.step===false||action==='stay'||action==='pivot';
 // The crane's feet are set below from the standing leg; the other stances take their shape from stances.js.
 const shape=stance==='crane'?{length:0,width:.20,turn:{lead:0,rear:0}}:stanceShape(tradition,shapeOf(entry)),{length:distance,width}=shape;
 const turned=side=>yaw+sign(side)*(side===lead?shape.turn.lead:shape.turn.rear);
 // A stance kept in place through a turn keeps its feet, unless the turn would leave them crossed (the left foot on the
 // body's right): after an about-face the front foot of a stepped stance ends up on the wrong side, so the feet are set
 // again round the same centre, each on its own side, as the performer's pivot on the balls of the feet does.
 const crossed=width>0&&rotY(sub(feet.left.pos,feet.right.pos),-yaw)[0]<0;
 if(moving===null&&!crossed){if(Math.abs(yawDelta(before.facing,yaw))>1)for(const side of sides){const to=turned(side),ball=add(feet[side].pos,rotY([0,0,BODY.ballOffset],feet[side].yaw));feet[side]={pos:sub(ball,rotY([0,0,BODY.ballOffset],to)),yaw:to,pitch:0};}}
 else if(inplace&&entry.stance===before.stance&&!crossed){
  if(action!=='stay')for(const side of sides)feet[side].yaw+=yawDelta(before.facing,yaw);
 }else if(inplace){
  const center=scale(add(feet.left.pos,feet.right.pos),.5);
  for(const side of sides){feet[side]={pos:add(center,rotY([sign(side)*width/2,0,(side===lead?1:-1)*distance/2],yaw)),yaw:turned(side),pitch:0};feet[side].pos[1]=.07;}
 }else{
  const support=other(moving),ball=add(feet[support].pos,rotY([0,0,BODY.ballOffset],feet[support].yaw));
  const supportYaw=turned(support);
  feet[support]={pos:sub(ball,rotY([0,0,BODY.ballOffset],supportYaw)),yaw:supportYaw,pitch:0};
  if(moving===lead)feet[lead]={pos:add(feet[rear].pos,rotY([s*width,0,distance],yaw)),yaw:turned(lead),pitch:0};
  else feet[rear]={pos:sub(feet[lead].pos,rotY([s*width,0,distance],yaw)),yaw:turned(rear),pitch:0};
  if(entry.nudge)feet[moving].pos=add(feet[moving].pos,scale([entry.nudge[0],0,entry.nudge[1]],shape.give??1));
 }
 if(stance==='crane'){
  // After a kick the raised foot's place is the other one's: in a leg swap the kicking foot comes down where that stood.
  const raised=entry.lift||lead,support=other(raised),from=before.feet[support].pos[1]>RAISED?{...before.feet,[support]:{...flattened(before.feet[raised]),pos:add(flatOf(before.feet[raised]),rotY([sign(support)*.10,0,0],yaw)),yaw:before.feet[raised].yaw}}:before.feet;
  return {...onOneLeg(from,support,yaw,{foot:yaw,knee:61,ankle:[.10,.085,-.035],pitch:58}),lead};
 }
 const pelvis=stancePelvis(feet,shape,lead,yaw);
 return {feet:onBall(feet,shape,lead),pelvis,lead};
}
/* A full turn along a line (Keumgang): two half turns, not a spin on the spot. The far foot swings round the near one and is set
   down a foot's length beyond it, then the near foot swings on to the width of the stance. */
function spinStages(before,after,entry,tradition){
 const shape=stanceShape(tradition,shapeOf(entry)),yaw=after.facing,way=rotY([0,0,1],entry.travelHeading),near=dot(way,rotY([1,0,0],yaw))>0?'left':'right',far=other(near),half=Math.sign(entry.spin)*180;
 const s0=structuredClone(before.feet),pivot=(f,turn)=>{const ball=add(flatOf(f),rotY([0,0,BODY.ballOffset],f.yaw));return {pos:sub(ball,rotY([0,0,BODY.ballOffset],f.yaw+turn)),yaw:f.yaw+turn,pitch:0};};
 const s1={[near]:pivot(s0[near],half)},line=add(s1[near].pos,scale(way,.33));s1[far]={pos:[line[0],BODY.ankleHeight,line[2]],yaw:s0[far].yaw+half,pitch:0};
 const s2={[far]:pivot(s1[far],half)},end=add(s2[far].pos,scale(way,shape.width));s2[near]={pos:[end[0],BODY.ankleHeight,end[2]],yaw:s1[near].yaw+half,pitch:0};
 const level=f=>({...f,yaw:((f.yaw-yaw+540)%360+360)%360-180+yaw});
 after.feet={left:level(s2.left),right:level(s2.right)};after.pelvis=stancePelvis(after.feet,shape,near,yaw,after.yaw);
 return [s0,s1,s2];
}
const LAND_AHEAD=.58;   // m: how far in front of the standing foot a kicking foot comes down to take the next step from
const STAMP_AHEAD=.84;   // the stamping foot comes down one and a half steps ahead, the length of a front stance (Korean rules of 2026, pp. 49 and 63)
function orderedFootStages(before,after,entry,entryStart,previousPlan,tradition){
 const lead0=entry.lead||'left';
 let instructions=Array.isArray(entry.footwork)&&entry.footwork.every(x=>x.phase===undefined)?entry.footwork.filter(x=>x.foot!=='both'&&x.action!=='support-pivot'):[];
 const combo=/^land-(left|right)-then-step-(left|right)$/.exec(entry.footAction||'');
 if(combo)instructions=[{foot:combo[1],action:'return-source'},{foot:combo[2],action:'step-final'}];
 // (a kick thrown from standing on one leg comes down ahead: its foot was raised beside the standing one, where there is no room for it)
 if(entry.footAction==='land-then-turn-left')instructions=[{foot:previousPlan?.kick?.side||'right',action:previousPlan?.kick&&previousPlan.before.feet[previousPlan.kick.side].pos[1]>RAISED?'land-ahead':'return-source'},{foot:'left',action:'step-final'}];
 // "Bring the left foot to the right foot and then move the right foot": the other foot closes, then the named one steps.
 const closing=/^close-then-step-(left|right)$/.exec(entry.footAction||'');
 if(closing)instructions=[{foot:other(closing[1]),action:'close-beside'},{foot:closing[1],action:'step-final'}];
 // After a kick or a knee strike, forward into a rear cross stance: that foot stamps down well ahead, the other closes behind it.
 if(!instructions.length&&previousPlan?.kick&&/^cross-(rear|stamp)$/.test(shapeOf(entry))&&before.feet[lead0].pos[1]>RAISED)instructions=[{foot:lead0,action:'stamp-ahead'},{foot:other(lead0),action:'step-final'}];
 // The kicking foot comes down a step ahead and the other foot then steps (both used to travel through the air at once).
 const moving=movingFoot(entry),landing=moving&&other(moving);
 if(!instructions.length&&previousPlan?.kick&&landing&&before.feet[landing].pos[1]>RAISED&&before.feet[moving].pos[1]<RAISED&&entry.stance!=='crane')instructions=[{foot:landing,action:'land-ahead'},{foot:moving,action:'step-final'}];
 if(entry.spin&&entry.travelHeading!==undefined)return spinStages(before,after,entry,tradition);
 if(!instructions.length)return null;
 const stages=[structuredClone(before.feet)];let feet={left:flattened(before.feet.left),right:flattened(before.feet.right)};
 // The steps that set the final stance use its own length and width; one step back first is a back stance's.
 const shape=stanceShape(tradition,shapeOf(entry)),lead=entry.lead||'left',back=stanceShape(tradition,'back').length;
 const turnOf=side=>sign(side)*(side===lead?shape.turn.lead:shape.turn.rear);
 // (a standing foot that turned on in the kick before, for the Kukkiwon texts: where its ankle was without that, which the next step is measured from)
 const stood=f=>previousPlan?.stoodYaw!==undefined&&f===feet[previousPlan.support]?onBallTo(f,previousPlan.stoodYaw):f.pos;
 for(const instruction of instructions){
  const side=instruction.foot;if(!sides.includes(side))continue;const o=other(side),s=sign(side),yaw=entry.heading??entry.facing??after.facing;
  if(instruction.action==='kick-and-return')feet[side]={...flattened(entryStart.feet[side]),yaw:yaw+turnOf(side)};   // it lands turned for the new stance
  else if(instruction.action==='close-beside')feet[side]={pos:add(feet[o].pos,rotY([s*.11,0,0],before.facing)),yaw:before.facing,pitch:0};
  else if(instruction.action==='stamp-ahead')feet[side]={pos:add(stood(feet[o]),rotY([s*.05,0,shapeOf(entry)==='cross-stamp'?STAMP_AHEAD:.62],yaw)),yaw:yaw+turnOf(side),pitch:0};
  else if(instruction.action==='land-ahead')feet[side]={pos:add(stood(feet[o]),rotY([s*.10,0,LAND_AHEAD],previousPlan.kickYaw)),yaw:previousPlan.kickYaw,pitch:0};
  else if(instruction.action==='return-source'){const source=previousPlan?.kick?previousPlan.before:entryStart;feet[side]=flattened(source.feet[side]);}
  else if(instruction.action==='step-final'){feet=stanceFeet({...before,feet}, {...entry,movingFoot:side,footwork:undefined},yaw,tradition).feet;for(const x of sides)if(feet[x].flat)feet[x]=flattened(feet[x]);}   // (its heel is raised once, below)
  // "Move the left foot on line AB, and then turn clockwise": the front foot steps across to where it will turn on its ball, both feet half
  // way round by then, and the body turns over them.
  else if(instruction.action==='step-across'){const half=yawDelta(0,(entry.turn||0)/2),on=(f,to)=>({pos:onBallTo(f,to),yaw:to,pitch:0});feet={[side]:on(after.feet[side],before.feet[side].yaw+half),[o]:on(before.feet[o],before.feet[o].yaw+half)};}
  else if(instruction.action==='turn-on-balls'){}   // (both feet stay: the last stage turns each to its place in the stance)
  else if(instruction.action==='step-back')feet[side]={pos:add(feet[o].pos,rotY([s*shape.width,0,-back],yaw)),yaw,pitch:0};
  else if(instruction.action==='step-back-turn')feet[side]=flattened(after.feet[side]);
  else if(instruction.action==='draw-front')feet[side]={pos:add(feet[o].pos,rotY([s*shape.width,0,shape.length],yaw)),yaw,pitch:0};
  else if(instruction.action==='small-forward-step')feet[side]={pos:add(feet[side].pos,rotY([0,0,.14],yaw)),yaw,pitch:0};
  else if(instruction.action==='follow-close')feet[side]={pos:add(feet[o].pos,rotY([s*shape.width,0,-shape.length],yaw)),yaw,pitch:0};
  else if(instruction.action==='cross-in-front'){   // (the standing foot turns half as far on its ball, so that its knee is not left out to the side of a body that turns)
   const way=entry.chestHeading??yaw,half=feet[o].yaw+yawDelta(feet[o].yaw,way)/2;feet={[side]:{pos:add(feet[o].pos,rotY([-s*.16,0,.21],way)),yaw:way,pitch:0},[o]:{pos:onBallTo(feet[o],half),yaw:half,pitch:0}};
  }
  else if(instruction.action==='step-open')feet[side]={pos:add(onBallTo(feet[o],yaw+turnOf(o)),rotY([s*shape.width,0,-shape.length],yaw)),yaw,pitch:0};   // (measured from where the other foot stands once it has turned)
  else continue;
  feet[side].pos[1]=.07;for(const f of Object.values(feet))if(f.pos[1]<=GROUNDED&&!f.flat){f.pitch=0;delete f.roll;}stages.push(structuredClone(feet));
  if(instruction.action==='cross-in-front'){const way=entry.chestHeading??yaw;stages.at(-1).front={[side]:way};stages.at(-1).hips=way;}
 }
 // A support-pivot foot stays planted and turns on its ball to its stance direction during the step (it used to be left out,
 // so it kept facing the old way while the body turned).
 if(stages.length>1&&Array.isArray(entry.footwork))for(const x of entry.footwork)if(x.action==='support-pivot'&&sides.includes(x.foot)){feet[x.foot]=flattened(after.feet[x.foot]);stages[stages.length-1]=structuredClone(feet);}
 if(stages.length<2)return null;
 const yaw=after.facing;
 // A kicking foot put back where it was leaves the feet the last stance's distance apart: the front foot then draws in to
 // this one's ("set the foot down where it was, drawing the front foot in a little": Taegeuk Yuk Jang's back stances). (Less than 6 cm
 // is only the form's own shift toward where it began, no step.)
 const place=add(feet[other(lead)].pos,rotY([sign(lead)*shape.width,0,shape.length],yaw));
 if(instructions.length===1&&instructions[0].action==='kick-and-return'&&instructions[0].foot!==lead&&Math.hypot(...sub(place,stood(feet[lead])))>.06){feet[lead]={pos:place,yaw:yaw+turnOf(lead),pitch:0};stages.push(structuredClone(feet));}
 // Each foot ends turned as the stance has it; one that is already down turns there on its ball.
 const last=stages[stages.length-2];
 for(const side of sides){const to=yaw+turnOf(side),still=Math.hypot(...sub(feet[side].pos,last[side].pos))<.01,ball=add(feet[side].pos,rotY([0,0,BODY.ballOffset],feet[side].yaw));feet[side]={...feet[side],pos:still?sub(ball,rotY([0,0,BODY.ballOffset],to)):feet[side].pos,yaw:to};}
 after.pelvis=stancePelvis(feet,shape,lead,yaw,after.yaw);stages[stages.length-1]=structuredClone(onBall(feet,shape,lead));after.feet=structuredClone(feet);
 return stages;
}
/* The head turned `extra` degrees further on the chest, as far as the neck goes (NECK): it slows as it nears the end of its range (it used to
   stop dead there in a turn, and to go up to 12° past it as the chest wound up under it). */
const NECK=65;
function headTurned(now=0,extra){
 const way=Math.sign(extra),room=Math.max(1,NECK-now*way);return clamp(now+way*room*(1-Math.exp(-Math.abs(extra)/room)),-NECK,NECK);
}
function signedAngle(from,to,axis){return Math.atan2(dot(cross(from,to),axis),dot(from,to));}
/* A raised leg's knee points where its hip joint turns it (kneeAhead): forward and up in a front kick, to the front of the
   body in a side kick. The knee plane carried through the lesson, which can drift a long way round the leg after many turns
   (a chambered knee pointed across the body), is turned about the leg toward that by the weight the movement gives it
   (stateAtTime: in as the leg lifts, out as it lands). */
function kneeFront(bend,v,w,way,to){
 if(!(w>0))return bend;
 const target=to?norm(sub(to,scale(v,dot(to,v)))):kneeAhead(v,way),angle=Math.atan2(dot(cross(bend,target),v),dot(bend,target))*w;
 return norm(add(scale(bend,Math.cos(angle)),scale(cross(v,bend),Math.sin(angle))));
}
/* A foot in the air hangs from its ankle: its toes come no nearer to the shin than an ankle bends (ANKLE degrees between the toes and the
   way up the shin, round the ankle's own hinge; 90 is a right angle), however far the knee folds. It used to stay level with the floor under
   a folded leg, and lay against its own shin in every kick's chamber. In a step, close to the floor, the toes drop as far as they can
   without touching it, once the ankle is bent past STEP_ANKLE: under a leg that passes low, the shin leans far over the foot. */
const ANKLE=80,STEP_ANKLE=66;
const TOE_REACH=Math.hypot(BODY.ankleHeight,SOLE_TIP),TOE_SLOPE=Math.atan2(BODY.ankleHeight,SOLE_TIP);
const toeRoom=(height,pitch)=>Math.max(0,(Math.asin(clamp((height-.016)/TOE_REACH,-1,1))-TOE_SLOPE)*180/Math.PI-Math.max(0,pitch));   // how much further they can drop, in degrees
const lesser=(a,b)=>a>0&&b>0?a*b/(a**4+b**4)**.25:0,greater=(a,b)=>(a**4+b**4)**.25,past=(x,soft)=>x>soft?x:x<-soft?0:(x+soft)**2/(4*soft);   // smooth min, max and max(0,x)
function hangFoot(f,hip,leg){
 const height=leg.end[1],lifted=phase((height-RAISED)/.12),room=toeRoom(height,f.pitch||0);if(!(lifted>0||room>0))return f;
 const up=norm(sub(leg.joint,leg.end)),thigh=norm(sub(leg.joint,hip)),ahead=sub(thigh,scale(up,dot(thigh,up))),bent=Math.hypot(...ahead);if(bent<.05)return f;   // (a straight leg has no hinge to go by)
 const front=scale(ahead,1/bent),{fwd,up:top}=footAxes(f),along=dot(fwd,up),out=dot(fwd,front),angle=Math.atan2(out,along)*180/Math.PI;
 const by=greater(past(ANKLE-angle,12)*lifted,lesser(past(STEP_ANKLE-angle,12),room))*phase((bent-.05)/.35)*phase((Math.hypot(along,out)-.2)/.4);if(!(by>0)||angle<-110)return f;
 const axis=cross(up,front),c=Math.cos(by*Math.PI/180),sn=Math.sin(by*Math.PI/180),turned=v=>add(add(scale(v,c),scale(cross(axis,v),sn)),scale(axis,dot(axis,v)*(1-c)));
 return footTurn(turned(fwd),turned(top));
}
/* A leg turns from the hip, its knee with its foot: the knee (its direction from the line hip to ankle, `bend`) keeps within KNEE_TURN degrees of
   where the foot points, slowing as it nears it. In every held pose the two are in line; on the way, a foot that came down turned for its
   next stance, or a body that turned over one, left the knee pointing up to 108° away. */
const KNEE_TURN=[35,60];
function kneeWithFoot(bend,hip,f){
 const v=norm(sub(f.pos,hip)),fwd=footAxes(f).fwd,flat=sub(fwd,scale(v,dot(fwd,v))),clear=phase((Math.hypot(...flat)-.35)/.3);if(!(clear>0))return bend;
 const side=signedAngle(norm(flat),bend,v)*180/Math.PI,off=Math.abs(side),room=KNEE_TURN[1]-KNEE_TURN[0];if(off<=KNEE_TURN[0])return bend;
 const past=off-KNEE_TURN[0],back=(past-room*(1-Math.exp(-past/room)))*clear*(1-phase((off-130)/50))*Math.sign(side)*Math.PI/180;   // (straight behind it, neither way round is nearer)
 return norm(add(scale(bend,Math.cos(back)),scale(cross(v,bend),-Math.sin(back))));
}
function solve(state,t,planes=null,build=false){
 const {yaw,feet,open,roll,bend:wristBend={},shape={},shapeFrom={},shapeMix={},lean=0,tilt=0,chestTilt=0}=state,chestYaw=state.chestYaw??yaw,pelvis=withinReach(state.pelvis,feet,yaw,state.reachTilt);
 const world=p=>add(pelvis,rotY(rotX(chestTilt?rotZ(p,chestTilt):p,lean),chestYaw)),arms={},legs={},nextPlanes={};
 function bendFor(key,direction,neutral){
  let bend=planes?.[key]?(build?transportBetween(planes[key].direction,direction,planes[key].bend):planes[key].bend):transportedBend(direction,neutral);
  bend=norm(sub(bend,scale(direction,dot(bend,direction))));nextPlanes[key]={direction,bend};return bend;
 }
 for(const side of sides){
  const sx=sign(side),f=feet[side],hip=add(pelvis,rotY(tilt?rotZ([sx*BODY.hipOffset[0],BODY.hipOffset[1],0],tilt):[sx*BODY.hipOffset[0],BODY.hipOffset[1],0],yaw));
  const v=norm(rotY(sub(f.pos,hip),-yaw)),bend=rotY(kneeFront(bendFor(side+'-leg',v,[0,0,1]),v,state.kneeFront?.[side],state.kneeWay?.[side],state.kneeTo?.[side]&&rotY(state.kneeTo[side],-yaw)),yaw);
  if(build)continue;   // (only the knees' planes are carried along the lesson)
  const leg=solveTwoBone(hip,f.pos,BODY.thigh,BODY.shin,add(hip,scale(state.kicking===side?bend:kneeWithFoot(bend,hip,f),.6)));
  const foot=hangFoot(f,hip,leg);
  legs[side]={hip,knee:leg.joint,ankle:leg.end,yaw:foot.yaw,pitch:foot.pitch,...(foot.roll?{roll:foot.roll}:{}),...(f.toes?{toes:f.toes}:{}),lateral:norm(cross(norm(sub(leg.joint,hip)),norm(sub(leg.end,leg.joint))))};
  const arm=armPlaces(side,(state.joints??jointsOf(state))[side]);
  arms[side]={shoulder:world(shoulderOf(side)),elbow:world(arm.elbow),wrist:world(arm.wrist),open:open[side],roll:roll[side],...(wristBend[side]?{bend:wristBend[side]}:{}),shape:shape[side]??null};
  if(shapeMix[side]<1)Object.assign(arms[side],{shapeFrom:shapeFrom[side]??null,shapeMix:shapeMix[side]});   // only while changing shape
 }
 if(build)return nextPlanes;
 return {t,pelvis,yaw,chestYaw,lean,...(tilt?{tilt}:{}),...(chestTilt?{chestTilt}:{}),headYaw:state.headYaw||0,breath:0,arms,legs};
}
/* A jump (leap.js) in a movement: which foot pushes off and how the hips turn. In a kick they are square to it as she takes off and open as the leg goes
   out; into a cross stance they turn in the air. */
function leapOf({before,after,moving,support,kick,kickYaw,hipTurn}){
 const T=kick?KICK:CROSS,from=before.yaw,square=kick?yawDelta(from,kickYaw):0,shut=t=>phase(t,T.gather,T.dip+.1),open=t=>phase(t,T.off+.04,0);
 const yaw=kick?t=>from+square*shut(t)+yawDelta(kickYaw,after.yaw)*open(t):t=>from+hipTurn*phase(t,T.off-.28,T.down+.05);
 return {times:T,shut,open,yaw,at:createLeap({from:before,to:after,push:kick?moving:support,way:kick?kickYaw:null,yaw,times:T,kick:!!kick})};
}
const COMBO_AT=.46;   // where in a two-technique movement the first one lands, with the step
const support0=entry=>other(entry.lift||entry.lead||'left');   // the standing foot of a crane stance
/* A form ends where it began. With every stance at exactly its own length the steps of a lesson don't quite add up to that (turns on
   the ball of the foot move the performer a hand's width each), so each step lands up to NUDGE longer, shorter or further across,
   by the same small amount in the room (less in a stance whose feet have to stay on one line: `give`, stances.js), which brings the
   performer back: exactly, where that is enough. */
const NUDGE=.035;
export function createFormMotion(form){
 const end=nudge=>{const p=buildMotion({...form,nudge}).referencePlans.at(-1).after.pelvis;return [p[0],p[2]];};
 const drift=end([0,0]),steps=(end([.01,0])[0]-drift[0])/.01,each=steps>1?Math.hypot(...drift)/steps:0,most=form.closes?Infinity:NUDGE;
 return buildMotion({...form,nudge:each>0?drift.map(d=>-d/steps*Math.min(1,most/each)):[0,0]});
}
function buildMotion(form){
 if(!form.sequence?.length)throw new Error('A sourced movement sequence is required');
 const tradition=form.tradition||'wt',low=tradition==='wt',ready=initial(form.ready,tradition),plans=[{index:0,start:0,at:0,before:ready,after:ready,actions:[{type:'ready'}]}];
 const POSES=[{name:'Ready stance',korean:'',desc:form.readyNote||'Face the starting direction in the ready position shown for this reference.',official:null,dir:'↑',kihap:false}];
 let before=plans[0].after,time=0,quick=0;
 // The pace its sources give a movement, said with it: slow ones last about their stated time, and the ITF's fast, continuous and connecting
 // motions each join two.
 const noteOf=(entry,part)=>(Array.isArray(entry.notes)?entry.notes[part]:entry.notes)||'';   // (a movement of several poses may have a note for each)
 const JOINED={fast:[' Fast, joined to the next movement.',' Fast, straight after the movement before.'],continuous:[' Continuous: no pause before the next movement.',' Continuous: no pause after the movement before.'],connecting:[' Connecting: one motion with the next movement.',' Connecting: one motion with the movement before.']};
 const paceNote=(entry,seconds)=>{const joined=JOINED[entry.tempo];if(!joined)quick=0;if(entry.tempo==='slow'||entry.slow||entry.duration>=5)return ` Slow: about ${Math.round(seconds)} seconds.`;if(!joined||tradition!=='itf')return '';return joined[1-++quick%2];};
 for(const rawEntry of form.sequence){
  const entryStart=before;
  const groups=rawEntry.simultaneous||rawEntry.combo?[rawEntry.actions]:rawEntry.actions.some(a=>a.phase!==undefined)?[...new Set(rawEntry.actions.map(a=>a.phase||0))].map(phase=>rawEntry.actions.filter(a=>(a.phase||0)===phase)):rawEntry.actions.map(a=>[a]);
  for(let g=0;g<groups.length;g++){
   const part=rawEntry.footwork?.find?.(f=>f.phase===(groups[g][0].phase??g));
   const entry={...rawEntry,...part,nudge:form.nudge,turn:g?undefined:rawEntry.spin??rawEntry.turn};
   // A part's own heading is the way its step goes. In a horse or cross stance the performer travels sideways, so the body
   // stays across that line: as the movement says (a horse stance), or as it was (a foot crossing over on the way).
   if(part?.heading!==undefined&&(part.stance==='horse'||part.stance==='cross'&&part.step)){const across=part.stance==='cross'?before.facing:rawEntry.heading;if(across!==undefined&&Math.abs(Math.abs(yawDelta(part.heading,across))-90)<1)entry.heading=across;}
   if(groups[g][0].turn!==undefined)entry.turn=groups[g][0].turn;
   if(part?.step)entry.footAction='step-'+part.step;
   const actions=groups[g].map(a=>({...a,leadSide:entry.lead,stepSide:movingFoot(entry)}));for(const a of actions)if(!TECHNIQUES.includes(a.type))throw new Error(`${form.id} movement ${entry.n}: unknown ${a.type}`);
   const yaw=actions[0].facing??entry.heading??entry.facing??before.facing+(g?0:entry.turn||0);   // the way the stance faces
   const kick=actions.find(a=>a.type.includes('kick')||a.type==='knee-strike');
   const moving=kick?.side||movingFoot(entry),support=other(moving);
   const airborneBefore=sides.some(s=>before.feet[s].pos[1]>.15);
   const placed=g&&!airborneBefore&&!part?{feet:structuredClone(before.feet),pelvis:[...before.pelvis],lead:before.lead}:stanceFeet(before,entry,yaw,tradition);
   // Half facing: the hips and chest turn from the way the stance faces as the stance and its technique ask (bodyTurn); the
   // technique and the eyes keep to it.
   const shaped=entry.stance&&entry.stance!=='crane'?stanceShape(tradition,shapeOf(entry)):null,bodyFor=list=>shaped&&!kick?bodyTurn(shaped,entry.lead??(shaped.half?placed.lead:null),list,tradition,yaw):{chest:0,hips:0},body=bodyFor(entry.combo?actions.slice(1):actions);
   if(shaped&&!kick&&entry.body!==undefined)body.chest=body.hips=entry.body;   // a cross stance turned part way from its strike
   if(entry.hipHeading!==undefined)body.hips=yawDelta(yaw,entry.hipHeading);
   const kickYaw=kick?.heading??yaw,chestYaw=kick&&!kick.keepHands?kickYaw-sign(moving)*kickShape(kick,tradition).chest:entry.chestHeading??yaw+body.chest,arms={tradition,stance:entry.stance,lead:entry.lead,gaze:entry.gazeHeading,chestYaw,turn:kick?kickYaw-chestYaw:entry.chestHeading===undefined?yaw-chestYaw:0};
   if(shaped&&!kick)placed.pelvis=stancePelvis({left:flattened(placed.feet.left),right:flattened(placed.feet.right)},shaped,placed.lead,yaw,yaw+body.hips);
   const after={yaw:yaw+body.hips,facing:yaw,chestYaw,...placed,...holdArms(entry.combo?actions.slice(1):actions,arms,before),lean:0,stance:entry.stance,headYaw:clamp(yawDelta(chestYaw,entry.gazeHeading??sideTarget(actions,yaw)??(entry.chestHeading===undefined?yaw:chestYaw)),-65,65)};
   let opens=0,level=null,stoodYaw;   // (WT) how far the hips turn as a front kick goes out; where a roundhouse's thigh and shin point at the end
   if(kick){
    const s=sign(moving),advance=/advance/.test(entry.footAction||'')?.28:/close.*kick/.test(entry.footAction||'')?-.20:0,lands=before.feet[support].pos[1]>RAISED;
    const supportPos=[...flatOf(before.feet[support])];if(lands){supportPos.splice(0,3,...add(before.pelvis,rotY([sign(support)*.10,-before.pelvis[1]+.07,.27],kickYaw)));}
    if(advance){const gathered=add(before.feet[moving].pos,rotY([sign(support)*.26,0,0],kickYaw));supportPos[0]=gathered[0];supportPos[2]=gathered[2];supportPos[1]=.07;}
    // A kick may keep the body half turned (`body`, degrees from the kick), as the stance before it had it: the ITF's side front
    // snap kick, thrown with the front foot of an L-stance while the hands stay where they were.
    const knee=kick.type==='knee-strike',shapeK=kickShape(kick,tradition),K=kick.body===undefined?shapeK:{...shapeK,hips:kick.body,chest:kick.body,stand:kick.body};
    // The standing foot turns its heel toward the target on its ball, while the leg chambers and kicks (it used to turn
    // about its ankle, which drew the turn as a step before the kick). A foot that comes down from the kick before lands
    // pointing along this one and turns from there. The hips are over the standing foot.
    const outward=lands?0:-s*yawDelta(kickYaw,before.feet[support].yaw),standYaw=kickYaw-s*(K.opens&&outward>K.stand&&outward<=90?outward:K.stand),landYaw=lands?kickYaw:before.feet[support].yaw,standBall=add(supportPos,rotY([0,0,BODY.ballOffset],landYaw));
    after.feet={...structuredClone(before.feet),[support]:flattened(before.feet[support])};after.feet[support].yaw=standYaw;after.feet[support].pos=advance?supportPos:sub(standBall,rotY([0,0,BODY.ballOffset],standYaw));
    if(lands&&!advance)after.touch={side:support,pos:supportPos,yaw:landYaw};
    // (With the body half turned the standing foot is turned too: the middle of its sole, 8 cm ahead of the ankle, lies that much further
    // out, and the hips go with it. Over the ankle's old spot the weight fell 6 cm beside the foot.)
    const sole=kick.body===undefined?[0,0,0]:sub(rotY([0,0,.08],standYaw),rotY([0,0,.08],kickYaw));
    after.pelvis=add(K.opens?sub(standBall,rotY([0,0,BODY.ballOffset],kickYaw)):after.feet[support].pos,add(rotY([s*K.over[0],.945+(K.rise||0),K.over[1]],kickYaw),sole));
    after.yaw=kickYaw-s*K.hips;after.chestYaw=kickYaw-s*K.chest;after.lean=K.lean;after.tilt=s*K.tilt;after.chestTilt=s*K.trunk;
    // The leg reaches out from its own hip along the kick, the knee almost straight (it was held bent 45-68 degrees).
    const height=((kick.height||kick.level)==='low'?-.40:K.height)-(K.rise||0),hip=add(after.pelvis,rotY(rotZ([s*BODY.hipOffset[0],BODY.hipOffset[1],0],after.tilt),after.yaw));
    const base=add(after.pelvis,rotY([s*K.across,height,0],kickYaw)),along=rotY([0,0,1],kickYaw),w=sub(base,hip),wl=dot(w,along),ahead=knee?.30:-wl+Math.sqrt(Math.max(0,legReach(K.knee)**2-dot(w,w)+wl*wl));
    const pos=add(base,scale(along,ahead)),t=norm(sub(pos,hip)),way=kick.body===undefined&&!K.opens?0:yawDelta(after.yaw,kickYaw),front=rotY(kneeAhead(rotY(t,-after.yaw),way),after.yaw);
    if(way)after.kneeWay={[moving]:way};
    if(K.opens){opens=-s*K.hips;stoodYaw=kickYaw;}
    if(K.level){stoodYaw=kickYaw-s*KICKS.roundhouse.stand;const knee=solveTwoBone(hip,pos,BODY.thigh,BODY.shin,add(hip,scale(front,.6))).joint;level={thigh:rotY(norm(sub(knee,hip)),-kickYaw),shin:rotY(norm(sub(pos,knee)),-kickYaw)};}
    after.feet[moving]={pos,...footAtKick(kindOf(kick),t,front,kickYaw,s,K.toes)};
        // In a kick the eyes are on the target: the head turns toward the kick (as far as the neck turns), whatever the
    // movement's own gaze, which is for where the movement ends (after a turn, say), not for the kick on the way.
    after.headYaw=clamp(yawDelta(after.chestYaw,kickYaw),-65,65);
   }
   if(kick?.keepHands)for(const k of ['hands','open','roll','shape','elbow','bend'])after[k]=structuredClone(before[k]);
   const bend=actions.find(a=>a.type==='bending-ready');
   if(bend){   // half facing to nearly side-on, the standing foot 75 degrees off the target, the raised heel beside the standing knee
    const raised=bend.side,support=other(raised),s=sign(raised),body=yaw-s*60;after.yaw=body;after.chestYaw=body;after.headYaw=clamp(yawDelta(body,yaw),-65,65);
    if(/^close-and-chamber/.test(entry.footAction||''))after.closed={...structuredClone(before.feet),[support]:{pos:add(flatOf(before.feet[raised]),rotY([sign(support)*.11,0,0],yaw)),yaw,pitch:0}};   // the standing foot comes to the other one first
    Object.assign(after,onOneLeg(after.closed??before.feet,support,body,{foot:yaw-s*75,knee:37,ball:true,ankle:[.115,.045,-.01],pitch:-6,toes:25}),holdArms(actions,{tradition,chestYaw:body,turn:yaw-body},before));
   }
   // Two techniques in one movement (`combo`): the first lands with the step, the second follows on the same stance.
   let first=null;
   if(entry.combo){const own=bodyFor(actions.slice(0,1)),ctx={...arms,chestYaw:yaw+own.chest,turn:-own.chest};first={actions:actions.slice(0,1),arms:ctx,hips:own.hips-body.hips,chest:own.chest-body.chest,held:holdArms(actions.slice(0,1),ctx,before)};Object.assign(after,holdArms(actions.slice(1),arms,first.held));}
   const touch=after.touch;delete after.touch;
   // How far the movement turns (dyaw: the way it faces; hipTurn: the hips, which also open or close to a half-facing stance).
   const told=g&&!part?groups[g][0].turn:entry.turn,rawTurn=told??yawDelta(before.facing,yaw);
   let dyaw=Math.abs(yawDelta(before.facing+rawTurn,yaw))<1?rawTurn:rawTurn+yawDelta(before.facing+rawTurn,yaw);
   const hipsFor=turn=>turn+yawDelta(before.yaw+turn,after.yaw);
   // A half turn whose way round the data leaves open goes the way the hips have less far to go.
   if(told===undefined&&Math.abs(Math.abs(dyaw)-180)<1&&Math.abs(hipsFor(-dyaw))<Math.abs(hipsFor(dyaw))-1)dyaw=-dyaw;
   const hipTurn=hipsFor(dyaw);
   // A foot that ends this move on the floor stands flat: kick, bend and stance plans clone the previous feet, and must not inherit a kick's pitch.
   for(const side of sides)if(after.feet[side].pos[1]<=GROUNDED){after.feet[side].pitch=0;delete after.feet[side].roll;delete after.feet[side].toes;}
   if(entry.footAction==='jump-back'){const current=scale(add(after.feet.left.pos,after.feet.right.pos),.5),target=add(before.pelvis,rotY([0,0,.75],180)),shift=sub(target,current);shift[1]=0;for(const side of sides){const f=after.feet[side];f.pos=add(f.pos,shift);if(f.flat)f.flat=add(f.flat,shift);}after.pelvis=add(after.pelvis,shift);}
   const closed=after.closed;delete after.closed;
   const footStages=closed?[structuredClone(before.feet),structuredClone(closed),structuredClone(after.feet)]:!kick?orderedFootStages(before,after,entry,entryStart,plans.at(-1),tradition):null;
   // Time for the movement: 3 s, more for a kick and for each stage of longer footwork, and for a turn (55 degrees a second, 60 in a full turn, 85 in
   // a movement its sources call fast).
   const turning=Math.abs(dyaw)/(entry.tempo==='fast'?85:Math.abs(dyaw)>300?60:55),stages=footStages?(footStages.length-1)*(/^close-then-step/.test(entry.footAction||'')?1.7:footStages.some(f=>f.front)?2.8:2.35):0;
   const duration=entry.seconds?Math.max(entry.seconds,turning):entry.duration||entry.tempo==='slow'||entry.slow?Math.max(entry.duration||5,turning):Math.max(kick?(touch&&!/jump/.test(entry.travel||'')?3.6:travels(before.feet[support],after.feet[support])&&!touch?(/jump/.test(kick.type)?3.3:3.8):3.2):Math.max(entry.stance==='cross'&&shapeOf(entry)==='cross-front'?3.3:3,stages),turning);
   const start=time+(plans.length===1?form.firstWait??1.3:form.wait??.55),at=start+duration,index=plans.length;
   const stamp=!!entry.stamp&&!kick&&moving!==null&&g===0&&!airborneBefore,swap=!kick&&entry.stance==='crane'&&before.feet[support0(entry)].pos[1]>RAISED?support0(entry):null;
   // A jump from one foot to the other (leap.js). The first of two kicks in one jump is thrown from the floor: it is the one she takes off from.
   const next=rawEntry.actions[rawEntry.actions.indexOf(groups[g][0])+1],leaps=kick?(/^jump-/.test(kick.type)||kick.airborne&&!next?.airborne):entry.footAction==='jump-back';
   const airborne=sides.some(s=>before.feet[s].pos[1]>RAISED),lands=airborne&&!kick&&sides.every(s=>after.feet[s].pos[1]<RAISED);   // a raised foot comes down in it
   plans.push({index,start,at,duration,before,after,actions,...(lands?{lands}:airborne?{onOneLeg:true}:{}),...(first?{first,kind:'combo'}:{}),stamp,swap,moving,support,kick,kickYaw,opens,level,stoodYaw,dyaw,hipTurn,arms,coil:kick?0:first?coilOf(first.actions,first.arms):coilOf(actions,arms),touch:leaps?undefined:touch,leap:leaps?leapOf({before,after,moving,support,kick,kickYaw,hipTurn}):null,footStages,returning:false,step:(g===0||airborneBefore)&&moving!==null&&entry.footAction!=='stay',entry});
   // A rising elbow strike (palgup olligi) is named as one, apart from the turning elbow strike into the palm.
   // A scissor block has the name of the arm that blocks outward, as its spoken instruction does.
   const sideOfName=a=>a.type==='scissor-block'&&a.middleSide?a.middleSide:a.side;
   const names=actions.map(a=>a.label||sentence(`${a.side&&a.side!=='both'?sideOfName(a)+' ':''}${a.type==='elbow-strike'&&a.mode==='rising'?'rising elbow strike':a.type==='assisted-block'&&(a.height==='low'||a.level==='low')?'low assisted block':techniqueWords(a.type)}`)),note=noteOf(entry,g);
   // The word on the form's own sheet comes first (ATA: “reverse punch”), because students look for it. Ours stays beside it (`also`) where the
   // sheet's has not all of its words: “middle punch”, but not “front kick” beside “#2 front kick”.
   const sheet=entry.sheetName,side=['left','right'].includes(sideOfName(actions[0]))?sideOfName(actions[0])+' ':'',own=techniqueWords(actions[0].type);
   const segment=g===0&&form.segments?form.segments.indexOf(entry.n)+1:0;   // which segment of the sheet begins here
   POSES.push({name:sheet?sentence(side+sheet):entry.label&&groups.length===1?entry.label:names.join(' + '),...(sheet&&!sheet.includes(own)?{also:own}:{}),...(segment?{segment}:{}),korean:entry.korean||'',desc:(note||`${kick?/jump/.test(kick.type)?'Both feet off the floor':`Standing on the ${support} leg`:`${sentence(techniqueWords(entry.stance||'front'))} stance${stepsBack(plans.at(-1))?', stepping back':''}`}. ${names.join(' and ')}.`)+paceNote(entry,duration),official:[entry.n],subpose:null,dir:['↑','↖','←','↙','↓','↘','→','↗'][((Math.round(yaw/45)%8)+8)%8],kihap:actions.some(a=>a.kihap)||!!entry.kihap&&g===groups.length-1});
   before=after;time=at;
  }
  if(groups.length>1)pictureWords(POSES.slice(-groups.length).map(p=>p.name)).forEach((word,i)=>{POSES[POSES.length-groups.length+i].subpose=word;});
 }
 // The closing turn: the returning foot steps back to the ready stance while the other pivots on its ball. An open half turn
 // goes toward the side of the foot that moves.
 const start=time+(form.closingWait??.65),closingTime=form.closingTime??4.5,at=start+closingTime,after=initial(form.ready,tradition),returnFoot=form.returnFoot||form.return?.step||'left',anchor=other(returnFoot);
 const ballOf=f=>add(flatOf(f),rotY([0,0,BODY.ballOffset],f.yaw)),offset=sub(ballOf(before.feet[anchor]),ballOf(after.feet[anchor]));offset[1]=0;
 after.pelvis=add(after.pelvis,offset);for(const s of sides)after.feet[s].pos=add(after.feet[s].pos,offset);
 const home=yawDelta(before.facing,0),told=form.return?.turn,closing=Math.abs(Math.abs(home)-180)<1?180*(told?Math.sign(told):sign(returnFoot)):home;
 plans.push({index:plans.length,start,at,duration:closingTime,before,after,actions:[{type:'ready'}],returning:true,step:true,moving:returnFoot,support:anchor,dyaw:closing,hipTurn:closing+yawDelta(before.yaw+closing,0)});
 POSES.push({name:'Return to ready',korean:'',desc:'Return to the ready position. This closing transition is illustrative.',official:null,dir:'↑',kihap:false});
 const CHAPTERS=plans.map(({index,start,at,duration=0})=>({index,start,at,duration})),DURATION=at+.8;
 function indexAtTime(t){for(let i=1;i<plans.length;i++){if(t<plans[i].start)return i-1;if(t<=plans[i].at)return i;}return plans.length-1;}
 // Where a movement's hands draw back to on the way is fixed for the movement: built once, not every frame.
 const chambers=new WeakMap(),chamberOf=p=>{let c=chambers.get(p);if(!c){const now={steps:p.step,slides:p.entry?.travel==='shift',windYaw:()=>windYawOf(p)};chambers.set(p,c=p.entry?.spin?p.before:p.first?windArms(p.first.actions,{...p.first.arms,...now},p.before,p.first.held):windArms(p.actions,{...p.arms,...now},p.before,p.after));}return c;};
 // The way the chest faces at the wind-up, for a hand that is stretched toward the target there.
 const windYawOf=p=>{const impact=p.first?COMBO_AT:isDeliberate(p)?1:IMPACT,s=stateAtTime(p.start+(isDeliberate(p)?.4:driveStart(p.duration,1,!!p.kick,impact,STRIKE))*p.duration,1,false,undefined,true);return s.chestYaw??s.yaw;};
 // The punch after the block of a two-technique movement: its own wind-up, on the spot.
 const second=p=>p.first.wind??=windArms(p.actions.slice(1),{...p.arms,steps:false},p.first.held,p.after);
 /* The legs as the hands meet them, in the chest's frame, at even moments of a movement's wind-up (part 0 to 1) and strike (1 to 2). After a
    kick the page sets the foot down a little ahead of the hands (narrated-motion.js), so the legs are looked at with and without that. */
 function legsIn(p,from,to){
  const deliberate=isDeliberate(p),impact=deliberate?1:IMPACT,top=deliberate?.4:driveStart(p.duration,1,!!p.kick,impact),out=[];
  for(let k=0;k<=STEPS;k++){
   const part=from+(to-from)*k/STEPS,u=part<1?top*part:mix(top,impact,part-1),legs=[];
   for(const ahead of p.lands&&!deliberate?[0,.17]:[0]){
    const s=stateAtTime(p.start+Math.min(1,u+ahead)*p.duration,1,false,undefined,true),pelvis=withinReach(s.pelvis,s.feet,s.yaw,s.reachTilt),chest=v=>rotY(sub(v,pelvis),-(s.chestYaw??s.yaw));
    for(const side of sides){
     const hip=hipAt({...s,pelvis},side),f=s.feet[side],v=norm(rotY(sub(f.pos,hip),-s.yaw)),bend=f.pos[1]>RAISED?rotY(kneeAhead(v,s.kneeWay?.[side]),s.yaw):rotY([0,0,1],f.yaw),leg=solveTwoBone(hip,f.pos,BODY.thigh,BODY.shin,add(hip,scale(bend,.6)));
     legs.push({a:chest(hip),b:chest(leg.joint),r0:.115,r1:.09},{a:chest(leg.joint),b:chest(leg.end),r0:.065,r1:.05});
    }
   }
   out.push(legs);
  }
  return out;
 }
 const ways=new WeakMap(),waysOf=p=>{let w=ways.get(p);if(!w){const m=p.returning?null:chamberOf(p);ways.set(p,w=p.returning?{whole:wayBetween(p.before,p.after)}:p.first?{in:wayBetween(p.before,m),out:wayBetween(m,p.first.held,STRIKE),in2:wayBetween(p.first.held,second(p)),out2:wayBetween(second(p),p.after,STRIKE)}:{in:wayBetween(p.before,m,undefined,legsIn(p,0,1)),out:wayBetween(m,p.after,STRIKE,legsIn(p,1,2))});}return w;};
 const STRIKE=form.strike??.8;
 // A strike or block takes .8 s from its wind-up (STRIKE); one whose hands have further to go, curve through a place on the way (`via`), or that rides on a double step, a little longer, so that they are not flung.
 const strikeOf=p=>{const w=waysOf(p),m=chamberOf(p);return w.strike??=STRIKE*clamp(strain(jointsOf(m),jointsOf(p.first?.held??p.after),w.out,STRIKE)+(/^close-then-step/.test(p.entry?.footAction||'')?.22:0)+(m.via?.05:0),1,1.35);};
 // How far the hips sink on the way through each movement (stances.js), worked out once per movement and pace.
 const sinks=new Map();
 function sinkOf(p,durationScale,impact){
  const key=p.index+':'+durationScale;let sink=sinks.get(key);
  if(sink===undefined){sinks.set(key,0);sink=hipSink(x=>stateAtTime(p.start+x*impact*p.duration,durationScale,false));if(sinks.size>4096)sinks.clear();sinks.set(key,sink);}
  return sink;
 }
 // The hips from one placing of the feet to the next: over the foot that stays while the other steps; and over the standing
 // foot until a kicking foot is coming down.
 function hipsIn(p,feet0,feet1,from,to,x,yaw){
  const stepping=sides.filter(s=>feet0[s].pos[1]<RAISED&&feet1[s].pos[1]<RAISED&&travels(feet0[s],feet1[s]));
  if(sides.some(s=>feet0[s].pos[1]>RAISED&&feet1[s].pos[1]<RAISED))return mix3(from,to,phase(x,.22,1));
  if(stepping.length!==1||/^slide-|jump/.test(p.entry?.footAction||'')||p.entry?.travel==='hop')return mix3(from,to,phase(x));
  const s=stepping[0],o=other(s),over=hipsOver({pos:between(feet0[o],feet1[o]),yaw:feet0[o].yaw+yawDelta(feet0[o].yaw,feet1[o].yaw)/2},o,yaw),left=flatOf(feet0[s]);
  return hipsThrough(from,to,over,clamp((reachOf(feet0[s],feet1[s])-.15)/.35,0,1),Math.hypot(over[0]-left[0],over[2]-left[2]),x);
 }
 // One step on the ground in a movement: where the stepping foot is, x (0 to 1) of the way through.
 function groundStep(p,side,x,wait){
  const a=p.before,b=p.after,o=other(side),f=a.feet[side],end=b.feet[side],turn=footTurnOf(p,f,end),go=(at,bodyYaw)=>takeStep(f,end,turn,at,side,between(a.feet[o],b.feet[o]),bodyYaw,{low,stamp:p.stamp,wait,stood:flatOf(a.feet[o]),mid:standMid(a.feet[o],b.feet[o],footTurnOf(p,a.feet[o],b.feet[o])),front:p.entry?.stance==='cross'&&shapeOf(p.entry)==='cross-front'?b.facing:undefined});
  return go(x,wait?v=>a.yaw+p.hipTurn*phase(momentAcross(v,m=>go(m,()=>a.yaw).across),wait,1):v=>a.yaw+p.hipTurn*v);
 }
 /* In a turning step the hips wait (a share of the step) until the stepping foot has been drawn in, and then come round with it. Turned evenly
    from the start, out of a long stance, they left the foot behind: the leg swung across the front of the body and in again behind the
    standing one. The wait is the shortest with which the foot stays on its own side. */
 function hipsWait(p){
  if(p.wait!==undefined)return p.wait;
  const side=p.moving,a=p.before,b=p.after;
  if(!side||p.kick||p.footStages||p.swap||p.touch||Math.abs(p.hipTurn)<45||p.entry?.stance==='cross'||/^slide-|jump|close-then/.test(p.entry?.footAction||'')||p.entry?.travel==='hop'||!travels(a.feet[side],b.feet[side])||sides.some(s=>a.feet[s].pos[1]>RAISED||b.feet[s].pos[1]>RAISED))return p.wait=0;
  const o=other(side),turn=footTurnOf(p,a.feet[o],b.feet[o]),own=(x,wait)=>{const h=phase(x,wait,1),stand=anchoredFoot(a.feet[o],b.feet[o],h,a.feet[o].yaw+turn*h);return sign(side)*rotY(sub(groundStep(p,side,x,wait).pos,stand),-(a.yaw+p.hipTurn*h))[0];};
  const need=Math.min(own(0,0),own(1,0),0)-.06;let best=0,most=-Infinity;
  for(let k=0;k<=8;k++){
   const wait=k*.05;let least=Infinity;for(let j=1;j<24;j++)least=Math.min(least,own(j/24,wait));
   if(least>=need)return p.wait=wait;if(least>most+.005){most=least;best=wait;}
  }
  return p.wait=best;
 }
 // `arms`: false where only the hips and feet are wanted. `legs`: where the hips and feet are in a movement that begins on one leg, if
 // they are ahead of the hands (narrated-motion.js: the foot is set down before the rest of a long sentence).
 // Without the arms a strike takes its plain time: the search for the arms' ways (legsIn, strikeOf) is left until a movement is drawn.
 // `rough`: without the small sink of the hips either.
 function stateAtTime(raw,durationScale=1,arms=true,legs=raw,rough=false){
  const t=clamp(raw,0,DURATION),index=indexAtTime(t),p=plans[index];if(index===0)return p.after;
  const part=clamp((t-p.start)/p.duration,0,1),feetFirst=p.entry?.feetFirst,hand=feetFirst?clamp((part-FEET_FIRST*.85)/(1-FEET_FIRST*.85),0,1):part,u=p.lands?clamp((clamp(legs,0,DURATION)-p.start)/p.duration,hand,1):feetFirst?clamp(part/FEET_FIRST,0,1):p.entry?.feetBy?clamp(part/p.entry.feetBy,0,1):hand,deliberate=isDeliberate(p),impact=p.first?COMBO_AT:deliberate?1:IMPACT,drive=p.kick||p.returning?driveStart(p.duration,durationScale,!!p.kick,impact,p.kick?((p.kick.height||p.kick.level)==='high'?1.12:.95):.80):driveStart(p.duration,durationScale,false,impact,arms?strikeOf(p):STRIKE),q=phase(u,0,impact),a=p.before,b=p.after;
  // (a front, crescent or knee kick's hips are square to it by the chamber, so the knee comes up on the line it kicks along)
  const wait=hipsWait(p),tq=wait?phase(u,wait*impact,impact):q,hq=p.kick&&/front|crescent|knee/.test(p.kick.type)?phase(u,0,drive):tq,state={yaw:a.yaw+p.hipTurn*hq,chestYaw:(a.chestYaw??a.yaw)+(p.hipTurn+yawDelta((a.chestYaw??a.yaw)+p.hipTurn,b.chestYaw??b.yaw))*hq,pelvis:mix3(a.pelvis,b.pelvis,q),feet:{},...(p.kick?{kicking:p.moving}:{}),lean:mix(a.lean||0,b.lean||0,q),tilt:mix(a.tilt||0,b.tilt||0,q),chestTilt:mix(a.chestTilt||0,b.chestTilt||0,q),headYaw:mix(a.headYaw||0,b.headYaw||0,q)};if(low)state.reachTilt=state.tilt;
  if(p.leap){
   const {yaw,shut,open,at}=p.leap,pace=p.duration*durationScale,s=(u-IMPACT)*pace,{pelvis,feet,knees}=at(s,-IMPACT*pace);
   state.pelvis=pelvis;for(const side of sides)state.feet[side]=feet[side];state.kneeFront=knees;
   const bows=phase(s,p.leap.times.gather,0);for(const key of ['lean','tilt','chestTilt'])state[key]=mix(a[key]||0,b[key]||0,bows);   // (the trunk stands still until she jumps)
   const turned=yaw(s)-state.yaw;state.yaw+=turned;if(!p.kick)state.chestYaw+=turned;
   for(const side of sides){const goes=b.kneeWay?.[side],was=a.kneeWay?.[side];if(goes||was)(state.kneeWay??={})[side]=goes?goes*open(s):was*(1-shut(s));}
  }else{
    const slide=/^slide-/.test(p.entry?.footAction||''),supportStep=!!p.kick&&p.support&&travels(a.feet[p.support],b.feet[p.support])&&a.feet[p.support].pos[1]<RAISED&&b.feet[p.support].pos[1]<RAISED;
    // A kick straight after another: the first foot comes down before the other leaves the floor (both used to hang in the
    // air for two seconds).
    const touchDown=p.touch?drive*.55:0,lift0=p.touch?drive*.50:supportStep?drive*SUPPORT_STEP:p.kick&&a.feet[p.moving].pos[1]<RAISED?drive*.18:0;
    const open=p.opens?phase(u,mix(lift0,drive,.9),impact):0;if(p.opens)state.yaw+=p.opens*(open-hq);   // the hips are square to the kick while the knee comes up, and open as the leg goes out: turning before that is a mistake (KTA, p. 45)
    const staged=p.footStages?stagePlan(p):null,opened=plans[index-1].opens||0;let shut=q;
    if(staged?.turnFrom){   // land first, then turn: the body's turn starts once the landing stage is done
     const x=clamp(u/impact,0,1)*staged.n,yq=x<=staged.turnFrom?0:phase((x-staged.turnFrom)/(staged.n-staged.turnFrom));shut=phase(x/staged.turnFrom);   // (hips that opened in a kick close as its foot comes down)
     state.yaw=a.yaw-opened*shut+(p.hipTurn+opened)*yq;state.chestYaw=(a.chestYaw??a.yaw)+(p.hipTurn+yawDelta((a.chestYaw??a.yaw)+p.hipTurn,b.chestYaw??b.yaw))*yq;state.headYaw=mix(a.headYaw||0,b.headYaw||0,yq);
    }
    const fullTurn=p.entry?.spin&&p.entry.travelHeading!==undefined;   // a full turn along the line
    const bodyAt=x=>{   // the way the hips face, x stages in
     if(fullTurn){const j=Math.min(staged.n-1,Math.floor(x));return a.yaw+p.hipTurn*mix(phase(x/staged.n),(j+phase(x-j))/staged.n,.7);}   // (mostly with each step: turning steadily, it left the standing leg behind)
     const k=p.footStages.findIndex(f=>f.hips!==undefined);if(k<0)return a.yaw+p.hipTurn*(staged.turnFrom&&x<=staged.turnFrom?0:phase((x-staged.turnFrom)/(staged.n-staged.turnFrom)));
     const way=a.yaw+yawDelta(a.yaw,p.footStages[k].hips),end=a.yaw+p.hipTurn;return x<k?mix(a.yaw,way,phase(x/k)):mix(way,end,phase((x-k)/(staged.n-k)));
    };
    if(staged&&p.footStages.some(f=>f.hips!==undefined))state.yaw=bodyAt(clamp(u/impact,0,1)*staged.n);
    if(fullTurn){const y=bodyAt(clamp(u/impact,0,1)*staged.n);state.chestYaw+=y-state.yaw;state.yaw=y;}
    // In staged footwork the hips go from each stage's feet to the next's, over both feet when both are down.
    if(p.footStages){const S=p.footStages,n=S.length-1,P=p._hips??=S.map((feet,j)=>j===0?a.pelvis:j===n?b.pelvis:passingPelvis(feet,a.yaw+p.hipTurn*j/n)),x=clamp(u/impact,0,1)*n,j=Math.min(n-1,Math.floor(x));state.pelvis=hipsIn(p,S[j],S[j+1],P[j],P[j+1],x-j,a.yaw+p.hipTurn*(j+.5)/n);if(fullTurn)state.pelvis[1]=mix(a.pelvis[1],b.pelvis[1],q);}   // (which keeps the stance's height)
    else if(p.kick){const far=clamp((Math.hypot(b.pelvis[0]-flatOf(a.feet[p.moving])[0],b.pelvis[2]-flatOf(a.feet[p.moving])[2])-.45)/.35,0,1);const steps=travels(a.feet[p.support],b.feet[p.support]);state.pelvis=mix3(a.pelvis,b.pelvis,phase(u,p.touch?.2*drive:steps?.12*drive:0,p.touch?drive:drive*mix(.65,1.05,far)));}   // over the standing foot before the kick goes out
    else state.pelvis=hipsIn(p,a.feet,b.feet,a.pelvis,b.pelvis,clamp(u/impact,0,1),a.yaw+p.hipTurn*.5);
    for(const side of sides){
     let kickPhase=null,stagePitch=null,peel=0,settled=0;
     let f=a.feet[side],footTurn=footTurnOf(p,f,b.feet[side]);const end=b.feet[side];
     // The standing foot of one kick that throws the next turns the way the hips turn, half of it on its ball while it still stands (it
     // turned the short way, against them, and pointed backward under the folded leg).
     const against=p.touch&&side===p.moving&&Math.abs(p.hipTurn)>90&&footTurn*p.hipTurn<0;
     if(against||p.touch&&side===p.moving&&opened){
      if(against)footTurn+=360*Math.sign(p.hipTurn);const open=opened?yawDelta(f.yaw,plans[index-1].kickYaw):0;   // (a foot that opened in the kick before turns back first)
      const own=(against?(footTurn-open)*.5:0)+open,yaw=f.yaw+own*phase(u,touchDown*.35,lift0+.25*(drive-lift0));f={...f,pos:onBallTo(f,yaw),yaw};footTurn-=own;
     }
     if(p.kick&&side===p.moving&&kindOf(p.kick)==='side'&&Math.abs(footTurn)>150&&footTurn*p.hipTurn<0)footTurn+=360*Math.sign(p.hipTurn);   // (a side kick's foot goes round with the hips, also past half a turn)
     let fyaw=f.yaw+footTurn*tq;
     if(p.opens&&side===p.support){const out=Math.sign(p.opens)*clamp(footTurn*Math.sign(p.opens),0,WT.front.stand);fyaw+=out*(open-tq);}   // the standing foot's turn outward goes with them
     let pos;
     if(p.footStages){const n=staged.n,x=clamp(u/impact,0,1)*n,j=Math.min(n-1,Math.floor(x)),local=x-j,v=phase(local),from=p.footStages[j][side],to=p.footStages[j+1][side],o=other(side);
      const landsLow=low&&!p.stamp&&!to.flat&&!/^cross-(rear|stamp)$/.test(shapeOf(p.entry)),{kinds,turns}=staged.feet[side],done=turns.slice(0,j).reduce((s,t)=>s+t,0),y0=f.yaw+done,turn=turns[j];
      if(kinds[j]==='land'){pos=landFoot(from.pos,to.pos,side,state,a,local,1,landsLow);if(landsLow)settled=settling(local);fyaw=y0+turn*phase(local,0,.8);stagePitch=mix(from.pitch||0,to.pitch||0,Math.max(v,clamp((from.pos[1]-pos[1])/Math.max(1e-6,from.pos[1]-to.pos[1]),0,1)));}   // turned before it touches down
      else if(kinds[j]==='step'){const step=takeStep({...from,yaw:y0},to,turn,local,side,between(p.footStages[j][o],p.footStages[j+1][o]),v=>bodyAt(j+v),{low,front:p.footStages[j+1].front?.[side],stood:j&&Math.abs(p.dyaw)<90?flatOf(p.footStages[j][o]):undefined,round:Math.abs(yawDelta(p.footStages[j][o].yaw,p.footStages[j+1][o].yaw))});pos=step.pos;fyaw=y0+turn*step.across;stagePitch=step.pitch;}   // turns in the air
      else{fyaw=y0+turn*v;pos=anchoredFoot({...from,yaw:y0},{...to,yaw:y0+turn},v,fyaw);stagePitch=mix(from.pitch||0,to.pitch||0,v);}   // stays put: pivots on its ball or heel
     }
     else if(p.kick&&side===p.moving){
      // Chambered, the foot is under the raised knee, in front of its hip; for a side kick, thrown with the hips turned side-on, in front of the
      // body, so that the knee comes up there and the foot goes straight out along its edge (it hung under the hip and scooped up from below).
      const round=p.level&&swingRound(p.level,sign(side),clamp((u-drive)/(impact-drive),0,1));if(round)state.kneeTo={[side]:rotY(round.knee,p.kickYaw)};
      const chamber=round?add(hipAt(state,side),rotY(round.foot,p.kickYaw)):add(state.pelvis,rotY(kindOf(p.kick)==='side'?[-sign(side)*.21,-.28,.18]:[sign(side)*.095*Math.cos((b.kneeWay?.[side]||0)*(p.opens?open:1)*Math.PI/180),-.24,.14+BODY.hipOffset[0]*Math.sin(Math.abs(p.opens||0)*open*Math.PI/180)],p.kickYaw)),lift=lift0;   // (a half-turned hip is that much nearer to the kick's line)
      // The kicking foot rises before it travels to the chamber, and on the way back reaches its spot before it is set
      // down (vertical and horizontal phases offset by 15%), so it never skims the floor.
      const along=(from,to,v,h)=>{const r=mix3(from,to,h);r[1]=mix(from[1],to[1],v);return r;};
      peel=f.pos[1]<RAISED&&u<drive?PEEL*phase(u,lift*.2,lift+.12*(drive-lift))*(1-phase(u,lift+.05*(drive-lift),lift+.6*(drive-lift))):0;
      const start=peeled(f,peel);
      if(u<drive){
       const up=(f.pos[1]<RAISED?FOOT_UP:FROM_KNEE)[kindOf(p.kick)]||STRAIGHT_UP,part=(from,to=1)=>phase(u,lift+from*(drive-lift),lift+to*(drive-lift)),way=rotY(sub(chamber,start),-p.kickYaw);
       pos=u<lift?[...start]:add(start,rotY([way[0]*part(up.across),way[1]*(up.low*part(0,.55)+(1-up.low)*part(up.rise)),way[2]*part(.15,up.ahead)],p.kickYaw));
       // On the way up it goes round the standing leg on its own side: a little from behind it, more from a crossed stance.
       const beside=sign(side)*rotY(sub(flatOf(f),flatOf(a.feet[other(side)])),-a.yaw)[0],bow=f.pos[1]<RAISED?mix(up.bow,.15,clamp((.16-beside)/.2,0,1)):0;if(bow)pos=add(pos,rotY([sign(side)*bow*arc((u-lift)/(drive-lift)),0,0],state.yaw));
      }
      else if(round)pos=chamber;
      else{   // out from the hip: the leg swings to the target as the knee straightens (a crescent kick's round from the outside)
       const hip=hipAt(state,side),frame=p.opens?p.kickYaw:state.yaw,from=rotY(sub(chamber,hip),-frame),to=rotY(sub(end.pos,hipAt(b,side)),p.opens?-frame:-b.yaw),v=phase(u,drive,impact);let leg=legBetween(from,to,v);   // (hips that open under it don't carry the leg round)
       if(p.kick.type==='crescent-kick')leg=rotY(leg,sign(side)*26*4*v*(1-v));
       pos=add(hip,rotY(leg,frame));
      }
      // ...and turns only once it is clear of the floor (smoothly over the first 4 cm), not pivoting on its ankle.
      // Its turn and the roundhouse/crescent sweeps start only as it clears the floor.
      const clear=f.pos[1]<RAISED&&u<drive?phase((pos[1]-f.pos[1])/.06):1;
      kickPhase=phase(u,lift,impact);fyaw=f.yaw+footTurn*(/front|crescent|knee/.test(p.kick.type)?phase(u,lift,drive):kickPhase)*clear;   // on the kick's own clock (from when it starts); square to a kick to the front by the chamber, as the hips are
     }else if(p.touch&&side===p.touch.side){
      // Down along the new kick first, then round on its ball as the other leg kicks.
      const at={pos:p.touch.pos,yaw:p.touch.yaw};
      if(u<touchDown){const v=phase(touchDown,0,impact),then={yaw:a.yaw+p.hipTurn*v,tilt:mix(a.tilt||0,b.tilt||0,v),pelvis:mix3(a.pelvis,b.pelvis,phase(touchDown,.2*drive,drive))};pos=setDown(f.pos,at.pos,side,state,a,u,touchDown,kneeBend(Math.hypot(...sub(at.pos,hipAt(then,side)))));if(low)settled=settling(u/touchDown);fyaw=f.yaw+yawDelta(f.yaw,at.yaw)*phase(u,0,touchDown*.8);}
      else{const v=phase(u,touchDown,impact);fyaw=at.yaw+yawDelta(at.yaw,end.yaw)*v;pos=anchoredFoot(at,end,v,fyaw);}
     }else if(p.swap){
      // A leg swap: the raised foot comes down where the other stood as that one leaves it, with a small hop between.
      const x=clamp(u/impact,0,1);
      if(side===p.swap){pos=setDown(f.pos,end.pos,side,state,a,x,.56,kneeBend(Math.hypot(...sub(end.pos,hipAt(b,side)))));fyaw=f.yaw+footTurn*phase(x,0,.46);}
      else{   // the heel peels up, then the foot leaves the floor, then it travels
       peel=PEEL*phase(x,.14,.42)*(1-phase(x,.38,.75));const start=peeled(f,peel);pos=add(mix3(start,end.pos,phase(x,.45,1)),rotY([sign(side)*.15*arc((x-.44)/.52),0,0],state.yaw));pos[1]=mix(start[1],end.pos[1],phase(x,.34,.95));fyaw=f.yaw+footTurn*phase(x,.45,1);stagePitch=mix(f.pitch||0,end.pitch||0,phase(x,.38,.95));}
     }else if(f.pos[1]<RAISED&&end.pos[1]>RAISED&&!p.kick){
      // Up to the standing knee: the foot leaves the floor before it travels.
      const x=clamp(u/impact,0,1);peel=PEEL*phase(x,.03,.30)*(1-phase(x,.22,.6));const start=peeled(f,peel);
      pos=add(mix3(start,end.pos,phase(x,.27,1)),rotY([sign(side)*.13*arc((x-.25)/.75),0,0],state.yaw));pos[1]=mix(start[1],end.pos[1],phase(x,.18,.94));fyaw=f.yaw+footTurn*phase(x,.27,1);   // a little out to its side, round the standing leg
     }else if(f.pos[1]>.15&&end.pos[1]<.15){
      const soft=low&&!p.stamp&&!end.flat;pos=landFoot(f.pos,end.pos,side,state,a,u,impact,soft);if(soft)settled=settling(clamp(u/impact,0,1));
     }else if(/close-then-step/.test(p.entry?.footAction||'')&&side===p.moving){
      // One continuous lifted step through the gathered point: it rises before it travels, stays up past the gather,
    // and turns in the air.
    const gathered=add(a.feet[other(side)].pos,rotY([sign(side)*.06,0,0],a.yaw)),L=clamp(u/impact,0,1);
    pos=u<.4?mix3(f.pos,gathered,phase(u,.04,.4)):mix3(gathered,end.pos,phase(u,.4,impact*.94));
    pos[1]+=(low?BRUSH:STEP_LIFT)*Math.min(phase(L,0,.12),1-phase(L,.88,1));fyaw=f.yaw+footTurn*phase(u,.04,impact*.94);
     }else if(p.kick&&supportStep&&side!==p.moving){
      // A support foot that moves in a kick plan (an advance or a closing step) steps first, before the kick chamber.
      const step=takeStep(f,end,footTurn,clamp(u/(drive*SUPPORT_STEP),0,1),side,flatOf(a.feet[p.moving]),()=>a.yaw,{low});pos=step.pos;fyaw=f.yaw+footTurn*step.across;stagePitch=step.pitch;
     }else if(side===p.moving&&slide){
      pos=mix3(f.pos,end.pos,q);   // the source's deliberate slide (shift or extend the front foot) stays on the floor
     }else if(side===p.moving&&(p.stamp||travels(f,end))){
       const step=groundStep(p,side,clamp(u/impact,0,1),wait);pos=step.pos;fyaw=f.yaw+footTurn*step.turned;stagePitch=step.pitch;   // the foot turns in the air, not on the floor
     }else if(f.pos[1]<RAISED&&end.pos[1]<RAISED)pos=anchoredFoot(f,end,tq,fyaw);
     else pos=mix3(f.pos,end.pos,q);
     // A foot coming down from a kick finishes flattening as it reaches the floor, not after it has landed.
     const landing=f.pos[1]>RAISED&&end.pos[1]<RAISED;let pitchDone=landing?Math.max(q,clamp((f.pos[1]-pos[1])/Math.max(1e-6,f.pos[1]-end.pos[1]),0,1)):q;
     // A kicking foot keeps its floor pitch until it is clear of the floor (3 cm), so it doesn't rock and creep on its heel.
     if(kickPhase!==null)pitchDone=kickPhase*(f.pos[1]<RAISED&&u<drive?phase((pos[1]-f.pos[1])/.06):1);
     if(settled>0)pos=tipHeel(pos,fyaw,settled);
     state.feet[side]={pos,yaw:fyaw,pitch:(stagePitch??mix(f.pitch||0,end.pitch||0,pitchDone))+peel+settled,...(f.roll||end.roll?{roll:mix(f.roll||0,end.roll||0,pitchDone)}:{}),...(f.toes||end.toes?{toes:mix(f.toes||0,end.toes||0,pitchDone)}:{})};
    }
    // A raised leg takes its knee to the front of its hip early in the lift, while it is still almost straight, and lets
    // it go over the foot again as it lands.
    state.kneeFront={};
    for(const side of sides){
     const from=a.feet[side].pos[1]>RAISED,to=b.feet[side].pos[1]>RAISED,up=to?p.kick&&side===p.moving?drive:impact:0;
     const w=from&&to?1:to?phase(u,lift0,lift0+.6*(up-lift0)):from?1-phase(u,.38*(p.touch===undefined?1:touchDown/impact),p.touch===undefined?impact:touchDown):0;
     if(w>0)state.kneeFront[side]=w;
     const goes=b.kneeWay?.[side],way=goes??a.kneeWay?.[side];if(way)(state.kneeWay??={})[side]=way*(goes?p.opens?open:1:opened?1-shut:1);
    }
  }
  {const x=u/impact;if(x>0&&x<1&&!p.leap)state.pelvis[1]-=rough?0:sinkOf(p,durationScale,impact)*sinkShape(x);}
  // (in a two-technique movement it is turned for the block first, and then for the punch)
  if(p.first){const left=q*(1-phase(hand,driveStart(p.duration,durationScale,false,IMPACT,STRIKE),IMPACT));state.yaw+=p.first.hips*left;state.chestYaw+=p.first.chest*left;state.headYaw=headTurned(state.headYaw,-p.first.chest*left);}
  // The trunk turns into the technique: it winds up with the hands and comes round with them (none of it at either end).
  if(p.coil){const top=deliberate?.4:drive,landed=p.footStages&&stagePlan(p).turnFrom?Math.min(top-.1,impact*stagePlan(p).turnFrom/stagePlan(p).n):0,w=hand<top?phase(hand,landed,top):1-phase(hand,top,impact);   // (after a kick's landing, where one comes first)
   state.chestYaw+=p.coil*w;state.yaw+=p.coil*.45*w;state.headYaw=headTurned(state.headYaw,-p.coil*w);}
  // In a turn the eyes lead: the head turns toward the new direction early (it is there by 55% of the way to the
  // strike, the body by the strike), as far as the neck turns, and the body catches up. It is 0 at both ends, so every
  // held pose is unchanged. A land-then-turn plan (its turn starts late, after the landing) keeps the head with the body.
  if(!p.returning&&Math.abs(p.dyaw)>=45&&!(p.footStages&&stagePlan(p).turnFrom)){
   const lead=phase(u,0,impact*.55)-hq;
   state.headYaw=headTurned(state.headYaw,p.dyaw*lead);
  }
  if(arms){
   const prepare=deliberate?.4:drive,way=waysOf(p);
   if(p.first&&hand>COMBO_AT){
    const go=driveStart(p.duration,durationScale,false,IMPACT,STRIKE);
    Object.assign(state,hand<go?mixArms(p.first.held,second(p),phase(hand,COMBO_AT,go),way.in2):mixArms(second(p),b,phase(hand,go,IMPACT),way.out2));
   }else Object.assign(state,p.kick?.keepHands?mixArms(a,b,q):p.returning?mixArms(a,b,q,way.whole):hand<prepare?mixArms(a,chamberOf(p),phase(hand,0,prepare),way.in):mixArms(chamberOf(p),p.first?.held??b,phase(hand,prepare,impact),way.out));
  }
  return state;
 }
 // Rotation-minimizing knee planes are prepared on the same deterministic timeline. They follow the previous anatomical
 // plane through side kicks and turns, rather than switching poles at a threshold.
 const frameRate=90;
 function buildPlanes(scales=[],from=0,to=plans.length-1){const first=from?Math.floor(plans[from].at*frameRate):0,table=Object.assign([],{first});let previous=null,held=-1;
  for(let n=first;n<=Math.ceil((to<plans.length-1?plans[to+1].start:DURATION)*frameRate);n++){
   const t=Math.min(DURATION,n/frameRate),i=indexAtTime(t);
   if(i!==held){previous=solve(stateAtTime(t,scales[i]||1,false),t,previous,true);if(i===0||t>=plans[i].at)held=i;}   // nothing moves while a pose is held
   table.push({...previous});
  }
  return swivelKnees(table,scales,from,to)?table:buildPlanes(scales,from-1,to);
 }
 /* Each leg's knee plane swivels about the hip-to-ankle line, relative to the transported bend, so that at the held moment
    of every movement a planted leg's knee bends over its own toes (the way its foot points). Without this the carried
    plane drifted round the leg over a lesson's many turns, and stances were held with knees pointing across their feet.
    Like the elbows' swivel it eases (minimum jerk) over the whole movement and stays put through every hold, the short
    way. A leg in the air at the held moment (a kick, a crane or bending-ready stance) points its knee where its hip turns it
    (kneeAhead). */
 function swivelKnees(table,scales,first,last){
  const N=table.length,frameAt=t=>Math.min(N-1,Math.max(0,Math.round(t*frameRate)-table.first));
  const unwrap=(v,from)=>{while(v-from>Math.PI)v-=2*Math.PI;while(from-v>Math.PI)v+=2*Math.PI;return v;};
  const heldStates=plans.map((p,i)=>i<first||i>last?null:stateAtTime(i===0?0:p.at,scales[i]||1,false));
  for(const side of sides){
   const key=side+'-leg',target=i=>{
    const s=heldStates[i],f=s.feet[side];const {direction,bend}=table[frameAt(i===0?0:plans[i].at)][key];
    if(f.pos[1]>RAISED)return signedAngle(bend,kneeAhead(direction,plans[i].after.kneeWay?.[side]),direction);   // in the air (a kick, a raised foot): the front of its hip
    const toes=rotY([0,0,1],(f.yaw??s.yaw)-s.yaw+(plans[i].after.feet[side].knee||0));   // (a cat stance's front knee a little inside them)
    const d=sub(toes,scale(direction,dot(toes,direction))),l=Math.hypot(...d);return l<.3?null:signedAngle(bend,scale(d,1/l),direction);
   };
   let phi=target(first);if(phi===null){if(first)return false;phi=0;}   // (a knee that goes on from the movement before: begin there)
   const held=[];held[first]=phi;
   for(let i=first+1;i<=last;i++){let v=target(i);v=v===null?phi:unwrap(v,phi);held.push(v);phi=v;}
   for(let n=0;n<N;n++){
    const t=Math.min(DURATION,(table.first+n)/frameRate),i=Math.max(first,indexAtTime(t)),p=plans[i];
    const f=i===first||t>=p.at?held[i]:held[i-1]+(held[i]-held[i-1])*minimumJerk(clamp((t-p.start)/(p.at-p.start),0,1));
    const {direction,bend}=table[n][key],c=Math.cos(f),sn=Math.sin(f);
    table[n][key]={direction,bend:norm(add(add(scale(bend,c),scale(cross(direction,bend),sn)),scale(direction,dot(direction,bend)*(1-c))))};
   }
  }
  return true;
 }
 let frames=null;   // built on first use: a narrated lesson has its own (narrationSampler)
 function planeAt(t,table=frames??=buildPlanes()){
  const x=Math.max(0,clamp(t,0,DURATION)*frameRate-table.first),i=Math.floor(x),u=x-i,result={};
  for(const key of Object.keys(table[0])){
   const a=table[Math.max(0,i-1)][key].bend,b=table[Math.min(i,table.length-1)][key].bend,c=table[Math.min(i+1,table.length-1)][key].bend,d=table[Math.min(i+2,table.length-1)][key].bend;
   result[key]={bend:norm(b.map((v,j)=>.5*((2*v)+(-a[j]+c[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(-a[j]+3*v-3*c[j]+d[j])*u*u*u)))};
  }
  return result;
 }
 function poseAtTime(t,{durationScale=1}={}){return solve(stateAtTime(t,durationScale),t,planeAt(t));}
 function narrationSampler(scales){const calibrated=buildPlanes(scales);return(t,{durationScale=1,legs=t}={})=>solve(stateAtTime(t,durationScale,true,legs),t,planeAt(legs,calibrated));}
 /* One movement by itself, for a page that shows nothing else of the form (js/animation/move-clip.js): poseAtTime from the end of the movement
    before to the end of this one. Only the knees of these seconds are worked out; a whole lesson's take a slow phone up to a second.
    `legs` may be ahead of the hands where a raised foot comes down, as in narrationSampler. */
 function movementSampler(index){const planes=buildPlanes([],Math.max(0,index-1),index);return(t,legs=t)=>solve(stateAtTime(t,1,true,legs),t,planeAt(legs,planes));}
 const LESSON={id:form.id,officialMovements:form.movementCount??form.sequence.length,poseCount:POSES.length,mappingStatus:'draft',review:{status:'pending',reviewer:null,reviewedOn:null,openQuestions:[`Reference: ${form.referenceLabel||'the sources linked below'}.`,...(form.unresolved||[]),...(form.corrections||[]).map(c=>`Reference interpretation at count ${c.n}: ${c.chosen}`),...form.sequence.filter(e=>e.footworkVariant).map(e=>`Count ${e.n}: ${e.footworkVariant}`),'The modeled stance depths, hand shapes, paths, timing and closing transition need instructor review.','Belt mappings and teaching conventions vary by school.']}};
 return {POSES,LESSON,CHAPTERS,DURATION,indexAtTime,poseAtTime,referencePlans:plans,narrationSampler,movementSampler,poseAtIndex:i=>poseAtTime(CHAPTERS[clamp(Math.trunc(i),0,CHAPTERS.length-1)].at)};
}
