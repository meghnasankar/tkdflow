/* The back kick and the axe kick, for their pages in techniques/. No form of the lessons has them, so they are not made by form-motion.js but here,
   from a few joint angles that follow each other: guard, kick, and the way back to the guard. The texts behind them are
   named in layout/basics.json; docs/basic-techniques.md says which numbers are ours. No renderer here: move-view.js draws them.

   The target is in front (+z). She stands with her left foot in front and kicks with the right one. Angles are in degrees; a turn to her right is
   negative, as everywhere in this folder. */
import {BODY,add,scale,sub,norm,rotX,rotY,rotZ,clamp,minimumJerk,solveTwoBone,dot,footAxes,footTurn} from './motion-math.js';
import {armJoints,armPlaces,shoulderOf} from './arm-motion.js';
import {bodyHand} from './techniques.js';
import {legReach,tipHeel} from './stances.js';
import {framingPoints} from './camera-rig.js';

const sides=['left','right'],sign=s=>s==='left'?1:-1,RAD=Math.PI/180;
const mix=(a,b,u)=>a+(b-a)*u,mix3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u)),ease=(t,a,b)=>minimumJerk((t-a)/(b-a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],wave=u=>Math.sin(Math.PI*clamp(u,0,1))**2;
/** Up from a to b, there until c, and down again until d. */
const upDown=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));

/* ── the trunk ── its turn (yaw), then its lean forward, then its tilt to the side, as the avatar's poser does */
const turned=(v,{yaw,lean=0,tilt=0})=>rotY(rotX(rotZ(v,tilt),lean),yaw);
/** The chest: leaned with the hips' way, then turned on its own spine by `twist`. */
function chestOf(yaw,lean,twist,tilt=0){
 const on=v=>rotY(rotX(rotZ(rotY(v,twist),tilt),lean),yaw),x=on([1,0,0]),y=on([0,1,0]),z=on([0,0,1]);
 return {yaw:yaw+twist+((Math.atan2(z[0],z[2])/RAD-yaw-twist+540)%360+360)%360-180,lean:Math.asin(clamp(-z[1],-1,1))/RAD,tilt:Math.atan2(x[1],y[1])/RAD};
}

/* ── hands ── both fists up before the chest, the front one a little further out */
const GUARD={left:bodyHand('left',{at:[.15,.44,.29],palm:[-.85,-.1,-.5],aim:'guard'}),right:bodyHand('right',{at:[.13,.43,.215],palm:[-.85,-.1,-.5],aim:'guard'})};
const JOINTS=Object.fromEntries(sides.map(s=>[s,armJoints(s,GUARD[s].pos,GUARD[s].aim)]));

/* ── feet ── */
const STANCE={left:{pos:[.075,BODY.ankleHeight,.22],yaw:-20},right:{pos:[-.10,BODY.ankleHeight,-.27],yaw:-62}};
/** The standing foot after a turn on its ball. */
const pivot=(foot,yaw)=>({pos:sub(add(foot.pos,rotY([0,0,BODY.ballOffset],foot.yaw)),rotY([0,0,BODY.ballOffset],yaw)),yaw,pitch:0});
/** A foot between two ways of pointing: each is where its toes and its top point. */
function footBetween(a,b,u){return footTurn(mix3(a.fwd,b.fwd,u),mix3(a.up,b.up,u));}
const hipOf=(side,hips)=>turned([sign(side)*BODY.hipOffset[0],BODY.hipOffset[1],0],hips);
/** A lifted foot folds up toward its shin no further than an ankle does. */
function unfolded(foot,hip,ankle,front){
 const {fwd,up}=footAxes(foot),shin=norm(sub(solveTwoBone(hip,ankle,BODY.thigh,BODY.shin,add(hip,front)).joint,ankle)),off=norm(sub(fwd,scale(shin,dot(fwd,shin)))),least=74*RAD;
 return dot(fwd,shin)>Math.cos(least)?footTurn(add(scale(shin,Math.cos(least)),scale(off,Math.sin(least))),up):foot;
}
/** How high the hips are over the standing foot, with its knee bent so far. */
function hipsHeight(at,hips,stand,knee){const h=hipOf('left',hips);return stand.pos[1]+Math.sqrt(legReach(knee)**2-Math.hypot(at[0]+h[0]-stand.pos[0],at[1]+h[2]-stand.pos[2])**2)-h[1];}

/* The middle of the body's weight (the shares of D. Winter's table, as in tests/balance.test.mjs), seen from above. */
function weightOf(p){
 const chest=v=>add(p.pelvis,turned(v,{yaw:p.chestYaw,lean:p.lean,tilt:p.chestTilt})),parts=[[.081,chest([0,.66,0])],[.497,scale(add(p.pelvis,chest([0,.545,0])),.5)]];
 for(const s of sides){
  const a=p.arms[s],l=p.legs[s];
  parts.push([.028,mix3(a.shoulder,a.elbow,.44)],[.022,mix3(a.elbow,a.wrist,.68)],[.1,mix3(l.hip,l.knee,.43)],[.0465,mix3(l.knee,l.ankle,.43)],[.0145,l.ankle]);
 }
 return parts.reduce((c,[m,v])=>add(c,scale(v,m)),[0,0,0]);
}

/** Every joint, for the avatar. `at` is where the hips are, seen from above; `front` is where the kicking knee points. */
function pose(t,{at,hips,chest,headYaw,stand,knee,kick,front}){
 const pelvis=[at[0],hipsHeight(at,hips,stand,knee),at[1]],arms={},legs={};
 for(const s of sides){
  const f=s==='left'?stand:kick,hip=add(pelvis,hipOf(s,hips)),leg=solveTwoBone(hip,f.pos,BODY.thigh,BODY.shin,add(hip,s==='left'?rotY([0,.25,1],stand.yaw):front));
  legs[s]={hip,knee:leg.joint,ankle:leg.end,yaw:f.yaw,pitch:f.pitch||0,...(f.roll?{roll:f.roll}:{}),lateral:norm(cross(sub(leg.joint,hip),sub(leg.end,leg.joint)))};
  const a=armPlaces(s,JOINTS[s]),out=v=>add(pelvis,turned(v,chest));
  arms[s]={shoulder:out(shoulderOf(s)),elbow:out(a.elbow),wrist:out(a.wrist),open:0,roll:GUARD[s].roll,...(GUARD[s].bend?{bend:GUARD[s].bend}:{}),shape:null};
 }
 return {t,pelvis,yaw:hips.yaw,hipLean:hips.lean||0,tilt:hips.tilt||0,chestYaw:chest.yaw,lean:chest.lean,chestTilt:chest.tilt,headYaw,breath:0,arms,legs};
}
/** Where the hips have to be for the weight to be over the middle of the standing sole. */
function balanced(make,foot){
 let at=[foot.pos[0],foot.pos[2]];const sole=add(foot.pos,rotY([0,0,.055],foot.yaw));
 for(let k=0;k<12;k++){const w=weightOf(make(at));at=[at[0]+sole[0]-w[0],at[1]+sole[2]-w[2]];}
 return at;
}

/* ── the back kick ── She turns until her back is to the target, folds the leg close beside the standing one and pushes the heel straight back.
   `yaw`: a little past straight away from the target, as the hips open for the kicking leg; `foot`: where the standing toes point; `under`, `back`:
   the folded ankle from its hip; `ankle`: how high the kick goes, about to the belt; lean and hips: how far the trunk and the pelvis tip forward. */
const BACK={yaw:-188,foot:-176,knee:16,fold:{lean:20,hips:20,under:.40,back:.02},kick:{lean:50,hips:56,tilt:-7,twist:-18,ankle:.985,knee:9}};
const HANGS={fwd:norm([.12,-.80,-.55]),up:norm([0,.55,-.80])},HEEL_FIRST={fwd:norm([.40,-.90,-.20]),up:norm([-.05,.20,-1])};   // the toes down, the sole to the target
function backKick(){
 const {fold,kick:out}=BACK;
 const way=(at,{turn,lift,kick,look},t=0)=>{
  const yaw=mix(-50,BACK.yaw,turn),hips={yaw,lean:mix(fold.hips*lift,out.hips,kick),tilt:out.tilt*kick},chest=chestOf(yaw,mix(mix(3,fold.lean,lift),out.lean,kick),mix(5,out.twist,turn));
  const stand=pivot(STANCE.left,mix(STANCE.left.yaw,BACK.foot,turn)),knee=mix(24,BACK.knee,lift),hip=add([at[0],hipsHeight(at,hips,stand,knee),at[1]],hipOf('right',hips));
  // On the floor the back foot turns with the body on its ball. Then the knee comes up, and the foot goes in close beside the standing leg.
  const down=pivot(STANCE.right,mix(STANCE.right.yaw,-118,ease(turn,0,.75))),peel=34*ease(turn,.12,.55),floor={pos:tipHeel(down.pos,down.yaw,peel),yaw:down.yaw,pitch:peel};
  const folded=add(hip,[0,-fold.under,fold.back]),end=[hip[0]+.01,out.ankle,hip[2]+Math.sqrt(legReach(out.knee)**2-(out.ankle-hip[1])**2)],air=mix3(folded,end,kick);
  const pos=mix3(floor.pos,air,lift),front=norm(mix3(rotY([0,-.25,1],mix(down.yaw,BACK.yaw,lift)),[.30,-1,-.12],kick));
  const foot=unfolded(footBetween(footAxes(floor),{fwd:mix3(HANGS.fwd,HEEL_FIRST.fwd,kick),up:mix3(HANGS.up,HEEL_FIRST.up,kick)},ease(lift,.15,1)),hip,pos,front);
  return pose(t,{at,hips,chest,headYaw:clamp(-262*look-chest.yaw,-65,60),stand,knee,kick:{pos,...foot},front});   // over the right shoulder, as far as the neck goes
 };
 const stood=pivot(STANCE.left,BACK.foot),begin=[-.012,-.03],over=k=>balanced(at=>way(at,{turn:1,lift:1,kick:k,look:1}),stood),folded=over(0),kicked=over(1);
 return t=>way(mix3(mix3(begin,folded,upDown(t,.60,1.75,3.95,5.40)),kicked,upDown(t,2.10,2.55,3.20,3.70)),
  {turn:upDown(t,.45,1.70,4.40,5.75),lift:upDown(t,.80,1.95,3.75,5.00),kick:upDown(t,2.10,2.55,3.20,3.70),look:upDown(t,.35,1.25,4.75,5.80)},t);
}

/* ── the axe kick ── The knee comes up folded, the leg stretches upward, and then it goes straight down in front of her. The kicking leg by its angles:
   how far the thigh is raised (0 hangs, 90 level) and how far the knee bends. */
const AXE={yaw:-4,foot:28,knee:15,fold:{thigh:88,knee:102},top:{thigh:130,knee:9},end:{thigh:52,knee:15}};
const LANDS=[-.12,BODY.ankleHeight,.66];   // the ankle, a short step in front of the standing foot
const legAt=({thigh,knee})=>{const a=thigh*RAD,b=(thigh-knee)*RAD;return [0,-BODY.thigh*Math.cos(a)-BODY.shin*Math.cos(b),BODY.thigh*Math.sin(a)+BODY.shin*Math.sin(b)];};
const between=(a,b,u)=>({thigh:mix(a.thigh,b.thigh,u),knee:mix(a.knee,b.knee,u)});
function axeKick(){
 const way=(at,{square,lift,up,down,land,home},t=0)=>{
  // `home`: the foot goes back to where it began, with a small step past the standing one.
  const on=square*(1-home),high=up*(1-ease(down,.1,1)),yaw=mix(-50,AXE.yaw,on),hips={yaw,lean:-19*high,tilt:-5*high},chest=chestOf(yaw,mix(3,-7,high),mix(5,-6,on));
  const stand=pivot(STANCE.left,mix(STANCE.left.yaw,AXE.foot,on)),knee=mix(24,AXE.knee,lift*(1-land)),hip=add([at[0],hipsHeight(at,hips,stand,knee),at[1]],hipOf('right',hips));
  const leg=between(between(AXE.fold,AXE.top,up),AXE.end,down),air=add(hip,legAt(leg)),slope=leg.thigh-leg.knee;
  const peel=34*ease(on,.05,.5),turnedFoot=pivot(STANCE.right,mix(STANCE.right.yaw,-14,ease(on,0,.6))),began={pos:tipHeel(turnedFoot.pos,turnedFoot.yaw,peel),yaw:turnedFoot.yaw,pitch:peel};   // the back foot turns on its ball with the body
  const tip=24*(1-ease(land,.72,1)),landed={pos:tipHeel(LANDS,-8,tip),yaw:-8,pitch:tip};   // on its ball first, then the heel
  let pos=mix3(began.pos,air,lift),foot=footBetween(footAxes(began),footAxes({yaw:yaw+2,pitch:12-slope}),ease(lift,.2,1)),front=mix3(rotY([0,.25,1],began.yaw),[0,Math.sin(leg.thigh*RAD),Math.cos(leg.thigh*RAD)],lift);   // (the knee bends to the upper side of a raised leg)
  if(land>0){pos=mix3(pos,landed.pos,ease(land,0,.85));foot=footBetween(footAxes(foot),footAxes(landed),land);}
  if(home>0){const back=22*wave(home);pos=tipHeel(mix3(LANDS,STANCE.right.pos,home),mix(-8,STANCE.right.yaw,home),back);pos[1]+=.03*wave(home);pos[0]-=.05*wave(home);foot={yaw:mix(-8,STANCE.right.yaw,home),pitch:back};front=rotY([0,.25,1],foot.yaw);}
  return pose(t,{at,hips,chest,headYaw:clamp(-chest.yaw,-65,60),stand,knee,kick:{pos,...foot},front});
 };
 const stood=pivot(STANCE.left,AXE.foot),begin=[-.012,-.03],over=s=>balanced(at=>way(at,{square:1,lift:1,up:0,down:0,land:0,home:0,...s}),stood),folded=over({}),top=over({up:1}),low=over({up:1,down:1}),front=[.01,.36];
 return t=>{
  const s={square:ease(t,.45,1.35),lift:ease(t,.75,1.45),up:ease(t,1.35,2.15),down:ease(t,2.65,3.25),land:ease(t,3.15,3.75),home:ease(t,4.35,5.35)};
  const at=mix3(mix3(mix3(mix3(mix3(begin,folded,ease(t,.45,1.25)),top,s.up),low,s.down),front,s.land),begin,s.home);
  return way(at,s,t);
 };
}

export const KICKS=Object.freeze({
 'back-kick':{at:backKick(),seconds:6.4,still:2.9,turn:62},
 'axe-kick':{at:axeKick(),seconds:6.2,still:2.4,turn:55},
});

/** One kick for move-view.js, from the guard to the guard. Its last moment is the kick itself: there she stands with reduced motion, as in the still
 *  picture, and after a press on Play she goes through the kick once. */
export function kickClip(name){
 const move=KICKS[name],sample=t=>move.at(t);
 return {id:name,duration:move.seconds,sample,framing:framingPoints(sample,move.seconds,move.seconds/60),facing:0,turn:move.turn,
  time:{length:move.seconds,finish:move.seconds,at:s=>s>=move.seconds?move.still:s}};
}
