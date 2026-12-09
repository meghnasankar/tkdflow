/* Complete visual conversion of the existing twenty-pose lesson.
   Draft study aid: not instructor-reviewed. One clock drives the shared rig. */
import {POSES} from '../lessons/taegeuk-1-data.js';
import {BODY,clamp,add,sub,scale,dot,norm,rotY,rotX,solveTwoBone,softArmTarget,minimumJerk} from './motion-math.js';
import {IMPACT,driveStart} from './technique-timing.js';
import {CHAMBER,handClear,aroundTorso,pathCutsTorso} from './torso.js';
const mix=(a,b,u)=>a+(b-a)*u,mix3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
const phase=(u,a=0,b=1)=>minimumJerk((u-a)/(b-a));
const arc=u=>Math.sin(Math.PI*clamp(u,0,1))**2;
const sign=side=>side==='left'?1:-1;
const heading={'←':90,'→':-90,'↑':0,'↓':180,'↕':0};
const actions=[
 ['ready',null,null],['low','left','left'],['punch','right','right'],['low','right','right'],['punch','left','left'],
 ['combo','left','left'],['inside','left','right'],['punch','right','left'],['inside','right','left'],['punch','left','right'],
 ['combo','right','right'],['high','left','left'],['kick','right','left'],['punch','right','right'],['high','right','right'],
 ['kick','left','right'],['punch','left','left'],['low','left','left'],['punch','right','right'],['ready',null,null],
];
const neutral={left:[.085,.08,.21],right:[-.085,.08,.21]};
const basePoles={left:[.45,.25,-.15],right:[-.45,.25,-.15]};
/* Every place a hand rests is clear of the performer's own jacket (measured on the avatar, shared with the other
   forms): the reaction fist rests on the side of the hip, not inside it. */
const shoulderOf=s=>[sign(s)*BODY.shoulderOffset[0],BODY.shoulderOffset[1],0];
const clearHands=t=>{for(const s of ['left','right'])t.hands[s]=handClear(t.hands[s],shoulderOf(s));return t;};
/* The blocks take the same shapes as in the other form lessons (form-motion.js 'high-block' and 'low-block', with
   their elbow aims): a high block's forearm lies across above the forehead, the fist a little in front of it and the
   elbow out to the side and forward; a low block's fist ends over the front thigh, the arm long and the elbow out and
   a little back. An aim is the point the elbow bends toward, in the chest's frame: the shoulder plus half the shared
   aim direction. */
const aimPoint=(sx,d)=>{const l=Math.hypot(...d);return[sx*(BODY.shoulderOffset[0]+.5*d[0]/l),BODY.shoulderOffset[1]+.5*d[1]/l,.5*d[2]/l];};
const HIGH_AIM=sx=>aimPoint(sx,[.6,.3,.75]),LOW_AIM=sx=>aimPoint(sx,[.7,-.1,-.3]);
function armTargets(kind,side){
 const hands={left:[...neutral.left],right:[...neutral.right]},poles={left:[...basePoles.left],right:[...basePoles.right]},aims={left:null,right:null};
 if(kind==='ready')return clearHands({hands,poles,aims});
 if(kind==='kick'){
  for(const s of ['left','right']){hands[s]=[sign(s)*.20,.40,.21];poles[s]=[sign(s)*.44,.20,.14];}
  return clearHands({hands,poles,aims});
 }
 const other=side==='left'?'right':'left',sx=sign(side);hands[other]=[sign(other)*CHAMBER[0],CHAMBER[1],CHAMBER[2]];
 if(kind==='low'){hands[side]=[sx*.18,0,.34];poles[side]=[sx*.48,.28,.05];aims[side]=LOW_AIM(sx);}
 if(kind==='punch'){hands[side]=[sx*.15,.30,.52];poles[side]=[sx*.46,.25,.08];}
 if(kind==='inside'){hands[side]=[-sx*.015,.37,.33];poles[side]=[sx*.35,.16,.19];}
 if(kind==='high'){hands[side]=[sx*.04,.80,.27];poles[side]=[sx*.44,.57,.06];aims[side]=HIGH_AIM(sx);}
 return clearHands({hands,poles,aims});
}
function chamber(kind,side){
 if(kind==='ready'||kind==='kick')return armTargets(kind,side);
 const t=armTargets('punch',side),other=side==='left'?'right':'left',sx=sign(side);
 t.hands[other]=[sign(other)*.09,.18,.38];
 t.hands[side]=kind==='punch'?[sx*CHAMBER[0],CHAMBER[1]+.01,CHAMBER[2]]:kind==='inside'?[sx*.33,.38,.25]:kind==='high'?[-sx*.10,.26,.20]:[-sx*.12,.45,.15];
 t.poles[side]=[sx*.34,.18,.22];return clearHands(t);
}
function deltaYaw(from,to,desc=''){
 let d=((to-from+540)%360)-180;
 if(Math.abs(d+180)<1e-7&&!/right 180/i.test(desc))d=180;
 return d;
}
const initial={yaw:0,pelvis:[0,1,0],feet:{left:{pos:[.15,.07,0],yaw:0,pitch:0},right:{pos:[-.15,.07,0],yaw:0,pitch:0}},...armTargets('ready')};
const plans=[];let prior=initial,at=0;
for(let i=0;i<POSES.length;i++){
 if(i===0){plans.push({index:0,start:0,at:0,before:initial,after:initial,kind:'ready'});continue;}
 const [kind,side,front]=actions[i],yaw=heading[POSES[i].dir],dyaw=deltaYaw(prior.yaw,yaw,POSES[i].desc),isFront=i===5||i===10||i===17||i===18;
 const duration=kind==='combo'?4.2:kind==='kick'?2.6:i===19?3.6:2.8;
 const start=Number((at+(i===1?1.5:.7)).toFixed(3));at=Number((start+duration).toFixed(3));
 const feet=Object.fromEntries(['left','right'].map(s=>[s,{pos:[...prior.feet[s].pos],yaw:prior.feet[s].yaw,pitch:0}]));
 const moving=kind==='kick'?side:i===19?'left':front,support=moving==='left'?'right':'left';
 let pelvis;
 if(kind==='kick'){
  pelvis=add(feet[support].pos,rotY([sign(side)*.07,.92,-.02],yaw));
  feet[side]={pos:add(pelvis,rotY([sign(side)*.095,.13,.83],yaw)),yaw,pitch:-55};
 }else if(i===19){
  feet.left={pos:[.15,.07,0],yaw:0,pitch:0};feet.right={pos:[-.15,.07,0],yaw:0,pitch:0};pelvis=[0,1,0];
 }else{
  const supportYaw=yaw+(isFront?sign(support)*15:0),ball=add(feet[support].pos,rotY([0,0,BODY.ballOffset],feet[support].yaw));
  feet[support]={pos:sub(ball,rotY([0,0,BODY.ballOffset],supportYaw)),yaw:supportYaw,pitch:0};
  feet[moving]={pos:add(feet[support].pos,rotY([sign(moving)*.18,0,isFront?.50:.34],yaw)),yaw,pitch:0};
  pelvis=scale(add(feet.left.pos,feet.right.pos),.5);pelvis[1]=isFront?.95:.98;
 }
 const finishKind=kind==='combo'?'punch':kind,finishSide=kind==='combo'?(side==='left'?'right':'left'):side;
 const after={yaw,pelvis,feet,lean:kind==='kick'?-2:kind==='ready'?0:1.5,...armTargets(finishKind,finishSide)};
 plans.push({index:i,start,at,duration,before:prior,after,kind,side,front,moving,support,dyaw,landing:actions[i-1][0]==='kick'});prior=after;
}
export const CHAPTERS=Object.freeze(plans.map(({index,start,at,duration=0})=>Object.freeze({index,start,at,duration})));
export const DURATION=Number((CHAPTERS.at(-1).at+.8).toFixed(3));
export function indexAtTime(t){
 for(let i=1;i<plans.length;i++){if(t<plans[i].start)return i-1;if(t<=plans[i].at)return i;}
 return plans.length-1;
}
function armPath(plan,u,durationScale=1){
 const {kind,side,before,after}=plan;
 if(kind==='ready'||kind==='kick')return segment(before,after,phase(u));
 const mid=chamber(kind==='combo'?'low':kind,side),drive=driveStart(plan.duration,durationScale);
 if(kind==='combo'){
  const block=armTargets('low',side);
  const blockAt=.46,blockDrive=driveStart(plan.duration,durationScale,false,blockAt);
  if(u<blockDrive)return segment(before,mid,phase(u,0,blockDrive));
  if(u<blockAt)return segment(mid,block,phase(u,blockDrive,blockAt));
  return segment(block,after,phase(u,drive,IMPACT));
 }
 if(u<drive)return segment(before,mid,phase(u,0,drive));
 const v=phase(u,drive,IMPACT),arms=segment(mid,after,v);
 if(kind==='low'){arms.hands[side][0]+=sign(side)*.04*arc(v);arms.hands[side][2]+=.03*arc(v);}
 return arms;
}
const mixHands=(a,b,u)=>Object.fromEntries(['left','right'].map(s=>[s,mix3(a[s],b[s],u)]));
/* A hand moves straight to its next place, unless that line would take it through the body: then it travels round the
   front of the torso (the same at both ends, so the choice is per move, never within one). */
const moveHand=(a,b,u)=>pathCutsTorso(v=>mix3(a,b,v))?aroundTorso(a,b,u)??aroundTorso(a,b,u,true)??mix3(a,b,u):mix3(a,b,u);
const moveHands=(a,b,u)=>Object.fromEntries(['left','right'].map(s=>[s,moveHand(a[s],b[s],u)]));
/* The elbow points out to the side (the lesson's original pole), and is behind the body when the fist rests at the hip,
   so a chambered fist lies along the hip instead of pointing into it. Each move eases the elbow from its starting
   place's setting to its ending place's over the move's own phase, like the hand, so it never swings faster than the arm. */
const SIDE_POLE=[.62,.18,.22],HIP_POLE=[.33,.12,-.48],smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const atHip=(hand,sx)=>smooth((sx*hand[0]-.12)/.10)*smooth((.28-hand[1])/.18)*smooth((.25-hand[2])/.20);
const elbowPole=(w,sx)=>[sx*mix(SIDE_POLE[0],HIP_POLE[0],w),mix(SIDE_POLE[1],HIP_POLE[1],w),mix(SIDE_POLE[2],HIP_POLE[2],w)];
/* A held place's elbow: a block's own aim, else out to the side, or behind the body for a fist at the hip. */
const poleOf=(S,s)=>S.aims?.[s]??elbowPole(atHip(S.hands[s],sign(s)),sign(s));
const segment=(A,B,v)=>({hands:moveHands(A.hands,B.hands,v),poles:mixHands(A.poles,B.poles,v),
 elbowPoles:Object.fromEntries(['left','right'].map(s=>[s,mix3(poleOf(A,s),poleOf(B,s),v)]))});
function solvePose({pelvis,yaw,feet,hands,poles,aims,elbowPoles,lean=0,twist=0,headYaw=0},t){
 const chestYaw=yaw+twist,chestToWorld=p=>add(pelvis,rotY(rotX(p,lean),chestYaw)),legs={},arms={};
 for(const side of ['left','right']){
  const sx=sign(side),foot=feet[side],hip=add(pelvis,rotY([sx*BODY.hipOffset[0],BODY.hipOffset[1],0],yaw));
  // The anatomical side axis defines a continuous knee plane. As the
  // leg rises for a kick, forward bend rotates upward without a pole flip.
  const v=sub(foot.pos,hip),lateral=rotY([1,0,0],foot.yaw);
  const bend=norm([v[1]*lateral[2]-v[2]*lateral[1],v[2]*lateral[0]-v[0]*lateral[2],v[0]*lateral[1]-v[1]*lateral[0]]);
  const pole=add(hip,add(scale(bend,.6),scale(lateral,sx*.025)));
  const leg=solveTwoBone(hip,foot.pos,BODY.thigh,BODY.shin,pole);
  legs[side]={hip,knee:leg.joint,ankle:leg.end,yaw:foot.yaw,pitch:foot.pitch};
  const shoulder=chestToWorld([sx*BODY.shoulderOffset[0],BODY.shoulderOffset[1],0]);
  const target=softArmTarget(shoulder,chestToWorld(hands[side]),BODY.upperArm,BODY.forearm);
  const arm=solveTwoBone(shoulder,target,BODY.upperArm,BODY.forearm,chestToWorld(elbowPoles?.[side]??poleOf({hands,aims},side)));
  arms[side]={shoulder,elbow:arm.joint,wrist:arm.end};
 }
 return{t,pelvis,yaw,chestYaw,lean,headYaw,breath:0,arms,legs};
}
/* A kicking leg moves by its joints, not along a straight line of the foot: the thigh and the shin each turn steadily
   from one held shape to the next, the knee bent forward in the leg's own plane as solvePose bends it. (A straight foot
   path from the chamber out to the kick folded the leg tighter half way, lifting the knee 18 cm above its chamber into
   the guarding fist.) Positions are in the body's frame: pelvis origin, x = left, z = forward. */
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const turn=(a,b,v)=>{const w=Math.acos(clamp(dot(a,b),-1,1));if(w<1e-6)return norm(mix3(a,b,v));const s=Math.sin(w);return add(scale(a,Math.sin((1-v)*w)/s),scale(b,Math.sin(v*w)/s));};
function legShape(sx,foot){
 const hip=[sx*BODY.hipOffset[0],BODY.hipOffset[1],0],v=sub(foot,hip),d=Math.min(Math.hypot(...v),BODY.thigh+BODY.shin-1e-6),dir=norm(v);
 const a=(BODY.thigh**2-BODY.shin**2+d*d)/(2*d),r=Math.sqrt(Math.max(0,BODY.thigh**2-a*a)),knee=add(hip,add(scale(dir,a),scale(norm(cross(dir,[1,0,0])),r)));
 return{hip,thigh:norm(sub(knee,hip)),shin:norm(sub(foot,knee))};
}
const legBetween=(sx,from,to,v)=>{const A=legShape(sx,from),B=legShape(sx,to);return add(A.hip,add(scale(turn(A.thigh,B.thigh,v),BODY.thigh),scale(turn(A.shin,B.shin,v),BODY.shin)));};
const KICK_CHAMBER=sx=>[sx*.095,-.30,.40],KICK_FOOT=sx=>[sx*.095,.13,.83],KICK_FOLD=sx=>[sx*.095,-.38,.27];
/* In a turn the eyes lead, as in the other lessons: in a turn of 45° or more the head turns toward the new direction
   early (there by 55% of the way to the strike, the body by the strike), as far as the neck turns, and the body catches
   up; smaller turns keep the slight glance of before. It is zero at both ends, so every held pose is unchanged. */
const headLead=(plan,u,q)=>Math.abs(plan.dyaw)>=45?clamp(plan.dyaw*(phase(u,0,IMPACT*.55)-q),-65,65):clamp(plan.dyaw*.045,-8,8)*arc(q);
export function poseAtTime(rawT,{durationScale=1}={}){
 const t=clamp(rawT,0,DURATION),i=indexAtTime(t),plan=plans[i];
 if(i===0)return solvePose(initial,t);
 const u=clamp((t-plan.start)/plan.duration,0,1),step=phase(u,0,plan.kind==='combo'?.46:i===19?1:IMPACT),q=phase(u,0,i===19?1:IMPACT);
 const yaw=plan.before.yaw+plan.dyaw*q,pelvis=mix3(plan.before.pelvis,plan.after.pelvis,step);
 if(plan.kind!=='kick'&&i!==19){const shift=rotY([-sign(plan.moving)*.035*arc(step),-.012*arc(step),0],yaw);for(let c=0;c<3;c++)pelvis[c]+=shift[c];}
 const feet={};
 for(const side of ['left','right']){
  const a=plan.before.feet[side],b=plan.after.feet[side],fyaw=a.yaw+deltaYaw(a.yaw,b.yaw,POSES[i].desc)*q;
  let pos;
  if(i===19){const f=phase(u,side==='right'?0:.45,side==='right'?.55:1);pos=mix3(a.pos,b.pos,f);pos[1]+=.065*arc(f);}
  else if(plan.kind==='kick'&&side===plan.side){
   const sx=sign(side),body=p=>add(pelvis,rotY(p,yaw)),drive=driveStart(plan.duration,durationScale,true);
   pos=u<drive?mix3(a.pos,body(KICK_CHAMBER(sx)),phase(u,0,drive)):body(legBetween(sx,KICK_CHAMBER(sx),KICK_FOOT(sx),phase(u,drive,IMPACT)));
  }else if(side===plan.support){
   const ball=add(a.pos,rotY([0,0,BODY.ballOffset],a.yaw));pos=sub(ball,rotY([0,0,BODY.ballOffset],fyaw));
  }else if(plan.landing){
   // After the kick the leg folds back with the thigh about level and the shin hanging under the knee, then steps
   // down: the knee does not rise above the kick, so the thigh stays clear of the fist pulling back to the hip.
   const sx=sign(side),body=p=>add(pelvis,rotY(p,yaw)),from=rotY(sub(a.pos,plan.before.pelvis),-plan.before.yaw);
   pos=u<.35?body(legBetween(sx,from,KICK_FOLD(sx),phase(u,0,.35))):mix3(body(KICK_FOLD(sx)),b.pos,phase(u,.35,IMPACT));
  }else{
   pos=mix3(a.pos,b.pos,step);pos[1]+=.068*arc(step);
   const detour=rotY([sign(side)*.04*arc(step),0,0],yaw);pos=add(pos,detour);
  }
  feet[side]={pos,yaw:fyaw,pitch:mix(a.pitch||0,b.pitch||0,q)};
 }
 if(i===19){pelvis[0]=(feet.left.pos[0]+feet.right.pos[0])/2;pelvis[2]=(feet.left.pos[2]+feet.right.pos[2])/2;pelvis[1]=mix(plan.before.pelvis[1],1,q)-.04*arc(q);}
 const arms=armPath(plan,u,durationScale),lean=mix(plan.before.lean||0,plan.after.lean||0,q)+.6*arc(q);
 return solvePose({pelvis,yaw,feet,...arms,lean:i===19?lean+6*arc(phase(u,.6,1)):lean,twist:-3*arc(q),headYaw:headLead(plan,u,q)},t);
}
export function poseAtIndex(i){return poseAtTime(CHAPTERS[clamp(Math.trunc(i),0,CHAPTERS.length-1)].at);}

export const referencePlans=plans;
