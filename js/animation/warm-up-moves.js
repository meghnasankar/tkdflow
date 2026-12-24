/* The moves of the warm-up page (warm-up.html), made from joint angles: each one goes round and round without a cut. They are not lessons and
   no techniques of a form, except the hands of the kick and the punch, which are those of the lessons (techniques.js). No renderer here:
   move-view.js draws them, as it draws the pages of one technique. */
import {BODY,add,scale,rotX,rotY,rotZ,norm,sub,clamp,minimumJerk,solveTwoBone} from './motion-math.js';
import {armJoints,armPlaces,clearWay,jointsBetween,shoulderOf} from './arm-motion.js';
import {HIP,bodyHand,holdArms} from './techniques.js';
import {legReach,sinkShape,stancePelvis,stanceShape,tipHeel,withinReach} from './stances.js';
import {framingPoints} from './camera-rig.js';

const sides=['left','right'],sign=s=>s==='left'?1:-1,other=s=>s==='left'?'right':'left',RAD=Math.PI/180;
const mix=(a,b,u)=>a+(b-a)*u,mix3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u)),ease=(u,a=0,b=1)=>minimumJerk((u-a)/(b-a));
/** Up from a to b, there until c, and down again until d. */
const upDown=(u,a,b,c,d)=>ease(u,a,b)*(1-ease(u,c,d));
const wave=u=>Math.sin(Math.PI*clamp(u,0,1))**2;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

/* ── legs ── */
const floor=(x,z=0)=>[x,BODY.ankleHeight,z];
const standing=(x=.10,out=0)=>Object.fromEntries(sides.map(s=>[s,{pos:floor(sign(s)*x),yaw:sign(s)*out,pitch:0}]));
/** How high the hips are over legs that bend `knee` degrees. */
const hipsAt=knee=>BODY.ankleHeight+legReach(knee)-BODY.hipOffset[1];
/* A foot lifted from its place on the floor: the thigh swings `hip` degrees forward, the knee bends `knee` degrees, and the whole leg opens `open`
   degrees to its side. It leaves the floor over its ball (`tip`: how far the heel is up), and in the air it hangs `point` degrees down from the shin. */
function lifted(foot,side,{hip,knee,open=0,tip=0,point=18,toes=0}){
 const yaw=foot.yaw+sign(side)*open,way=v=>rotY(v,yaw),shin=(hip-knee)*RAD,h=hip*RAD;
 const off=add(way([0,0,BODY.thigh*Math.sin(h)+BODY.shin*Math.sin(shin)]),[0,BODY.thigh*(1-Math.cos(h))+BODY.shin*(1-Math.cos(shin)),0]),air=ease(off[1]/.09);
 return {pos:add(tipHeel(foot.pos,foot.yaw,tip),off),yaw,pitch:mix(tip,knee-hip+point,air),toes:toes*air};
}
/* The knee bends first and the thigh follows, so that the foot rises from its place instead of being drawn forward over the floor. */
const bendWith=(hip,knee,lift)=>hip*lift*mix(2.05,knee/hip,lift);
/** The heel peels up before a foot leaves the floor, and comes down after the ball. */
const peel=(u,by=28)=>by*upDown(u,0,.16,.62,.99);

/* ── arms ── in the chest's frame */
/** An arm by its angles: how far the upper arm swings forward and out to its side, and how far the elbow bends. */
const arm=(side,{fwd=0,out=10,bend=25,turn=0})=>({a:rotZ([0,-Math.cos(fwd*RAD),Math.sin(fwd*RAD)],sign(side)*out),turn:turn*RAD,flex:bend*RAD});
const both=angles=>Object.fromEntries(sides.map(s=>[s,arm(s,angles)]));
const HANDS={open:{left:0,right:0},roll:{left:0,right:0},bend:{left:0,right:0},shape:{left:null,right:null}},OPEN={...HANDS,open:{left:1,right:1},shape:{left:'palm',right:'palm'}},LOOSE={...HANDS,open:{left:.6,right:.6},shape:{left:'palm',right:'palm'}};
const jointsOf=held=>Object.fromEntries(sides.map(s=>[s,armJoints(s,held.hands[s],held.elbow[s].d)]));
const handsOf=held=>({open:held.open,roll:held.roll,bend:held.bend,shape:held.shape});
const WT={tradition:'wt',chestYaw:0,turn:0};

/** Every joint, for the avatar. */
function pose(t,{pelvis,feet,joints,hands=HANDS,lean=0,tilt=0,chestYaw=0,chestTilt=0,headYaw=0}){
 pelvis=withinReach(pelvis,feet,0,tilt);
 const chest=p=>add(pelvis,rotY(rotX(rotZ(p,chestTilt),lean),chestYaw)),arms={},legs={};
 for(const side of sides){
  const f=feet[side],hip=add(pelvis,rotZ([sign(side)*BODY.hipOffset[0],BODY.hipOffset[1],0],tilt)),leg=solveTwoBone(hip,f.pos,BODY.thigh,BODY.shin,add(hip,rotY([0,.35,1],f.yaw)));
  legs[side]={hip,knee:leg.joint,ankle:leg.end,yaw:f.yaw,pitch:f.pitch,...(f.toes?{toes:f.toes}:{}),lateral:norm(cross(sub(leg.joint,hip),sub(leg.end,leg.joint)))};
  const a=armPlaces(side,joints[side]);
  arms[side]={shoulder:chest(shoulderOf(side)),elbow:chest(a.elbow),wrist:chest(a.wrist),open:hands.open[side],roll:hands.roll[side],...(hands.bend[side]?{bend:hands.bend[side]}:{}),shape:hands.shape[side]};
 }
 return {t,pelvis,yaw:0,chestYaw,lean,...(tilt?{tilt}:{}),...(chestTilt?{chestTilt}:{}),headYaw,breath:0,arms,legs};
}
/** Which leg works at this moment of a move that does the same on both sides, one after the other, and how far through its half it is. */
const half=u=>u<.5?['left',u*2]:['right',u*2-1];

/* ── the moves ── `seconds` once round, `still` the moment of the still picture, `turn` the side it is seen from (degrees, her left is +) */
const HIGH=hipsAt(9),FEET=standing(),WIDE=standing(.16,8);

function march(u){
 const [side,v]=half(u),lift=wave((v-.1)/.82),swing=Math.sin(2*Math.PI*u);
 const feet={...FEET,[side]:lifted(FEET[side],side,{hip:46*lift,knee:bendWith(46,84,lift),tip:peel(v,20)})};
 return {feet,pelvis:[-.03*swing,HIGH-.010+.006*Math.cos(4*Math.PI*u),0],chestYaw:7*swing,headYaw:-7*swing,lean:2,
  joints:Object.fromEntries(sides.map(s=>[s,arm(s,{fwd:8-sign(s)*30*swing,out:9,bend:80-sign(s)*10*swing})]))};
}
function jog(u){
 const feet={},swing=Math.sin(2*Math.PI*(u-.04));
 for(const s of sides){const v=((u+(s==='left'?0:.5))%1)/.58,lift=v<1?wave((v-.04)/.92):0;feet[s]=lifted(FEET[s],s,{hip:24*lift,knee:74*lift,tip:v<1?mix(10,24,wave(v)):10,point:12});}
 return {feet,pelvis:[-.022*swing,HIGH-.030+.022*Math.cos(4*Math.PI*(u-.04)),0],chestYaw:6*swing,headYaw:-6*swing,lean:5,
  joints:Object.fromEntries(sides.map(s=>[s,arm(s,{fwd:2-sign(s)*24*swing,out:10,bend:92-sign(s)*8*swing})]))};
}
/* Three circles forward, small, larger and small again, and three back. */
function armCircles(u){
 const forward=u<.5,v=forward?u*2:u*2-1,turns=v-Math.sin(2*Math.PI*v)/(2*Math.PI),angle=2*Math.PI*3*(forward?turns:1-turns),r=.14+.30*wave(v);
 return {feet:WIDE,pelvis:[0,HIGH-.02,0],hands:OPEN,
  joints:Object.fromEntries(sides.map(s=>[s,{a:norm([sign(s),r*Math.cos(angle),.10+r*Math.sin(angle)]),turn:0,flex:24*RAD}]))};
}
function heels(u){
 const up=wave(u),feet={left:{...FEET.left},right:{...FEET.right}};
 for(const [s,w] of [['left',up],['right',1-up]]){feet[s].pos=tipHeel(FEET[s].pos,0,38*w);feet[s].pitch=38*w;}
 return {feet,pelvis:[.018*(1-2*up),hipsAt(13),0],hands:LOOSE,joints:both({fwd:6,out:13,bend:26})};
}
/* The hand comes to the knee of the other side as that knee arrives. */
const KNEE={hip:84,knee:96},REST=both({fwd:14,out:12,bend:78});
const toKnee=Object.fromEntries(sides.map(s=>{const o=other(s),knee=[sign(o)*(BODY.hipOffset[0]+.01),BODY.hipOffset[1]-BODY.thigh*Math.cos(KNEE.hip*RAD),BODY.thigh*Math.sin(KNEE.hip*RAD)],spot=rotX(rotY(add(knee,[sign(s)*.03,.115,-.05]),-sign(s)*-12),-6);return [s,armJoints(s,spot,[sign(s)*.8,-.5,.1])];}));
function knees(u){
 const [side,v]=half(u),lift=wave((v-.08)/.86),reach=wave((v-.14)/.74),o=other(side),s=sign(side),over=wave(v);
 return {feet:{...FEET,[side]:lifted(FEET[side],side,{hip:KNEE.hip*lift,knee:bendWith(KNEE.hip,KNEE.knee,lift),tip:peel(v)})},pelvis:[-s*.05*over,HIGH,0],chestYaw:s*12*reach,headYaw:-s*12*reach,lean:6*reach,hands:{...LOOSE,open:{left:.8,right:.8}},
  joints:{[o]:jointsBetween(o,REST[o],toKnee[o],reach),[side]:jointsBetween(side,REST[side],arm(side,{fwd:-14,out:14,bend:70}),reach)}};
}
/* The knee comes up in front, opens to the side and goes down again. */
function hips(u){
 const [side,v]=half(u),s=sign(side),lift=upDown(v,.10,.36,.64,.92),open=62*upDown(v,.30,.56,.64,.84),over=upDown(v,.0,.22,.80,1);
 return {feet:{...FEET,[side]:lifted(FEET[side],side,{hip:74*lift,knee:bendWith(74,88,lift),open,tip:peel(v)})},pelvis:[-s*.075*over,HIGH,0],hands:LOOSE,chestTilt:-s*2*over,
  joints:both({fwd:10,out:mix(14,38,over),bend:34})};
}
function bends(u){
 const down=wave(u);
 return {feet:WIDE,pelvis:[0,HIGH-.02-.10*down,-.055*down],lean:15*down,hands:OPEN,joints:both({fwd:mix(8,92,down),out:mix(12,4,down),bend:26})};
}
/* Three low swings with one leg, then the other. The hip of the swinging leg is a little higher, so that its foot passes over the floor. */
function swings(u){
 const [side,v]=half(u),s=sign(side),over=upDown(v,0,.13,.87,1),on=upDown(v,.07,.24,.76,.94),turn=Math.sin(2*Math.PI*3*(v-.07)/.87),hip=on*(9+27*turn),knee=on*(26-12*turn);
 return {feet:{...FEET,[side]:lifted(FEET[side],side,{hip,knee,tip:12*upDown(v,.02,.12,.88,.99),point:-14})},pelvis:[-s*.082*over,HIGH,0],tilt:s*7*over,lean:-on*2.5*turn,hands:LOOSE,chestTilt:-s*2*over,
  joints:Object.fromEntries(sides.map(a=>[a,arm(a,{fwd:10+(a===side?-1:1)*on*9*turn,out:mix(12,42,over),bend:32})]))};
}
const GUARD=Object.fromEntries(sides.map(side=>[side,holdArms([{type:'front-kick',side}],WT,null)])),GUARDS=Object.fromEntries(sides.map(s=>[s,jointsOf(GUARD[s])]));
/* A front kick about as high as the knee: knee up, foot out, back under the knee, down. */
function kicks(u){
 const [side,v]=half(u),s=sign(side),up=upDown(v,.08,.32,.78,.97),out=upDown(v,.36,.54,.61,.77),over=upDown(v,0,.20,.86,1),toOther=ease(v,.90,1),from=GUARDS[side],to=GUARDS[other(side)];
 return {feet:{...FEET,[side]:lifted(FEET[side],side,{hip:up*(70-10*out),knee:bendWith(70,104,up)-80*out,tip:peel(v),point:18+16*out,toes:28*out})},pelvis:[-s*.080*over,HIGH-.004,0],lean:-3*out,
  joints:Object.fromEntries(sides.map(a=>[a,jointsBetween(a,from[a],to[a],toOther)])),hands:handsOf(GUARD[side])};
}
/* A step into a front stance with a slow punch of the same side, and back. */
const FRONT=stanceShape('wt','front'),BACK_BY=.36,READY=Object.fromEntries(sides.map(s=>[s,{pos:floor(sign(s)*FRONT.width/2,-BACK_BY),yaw:0,pitch:0}]));
const HIPS_UP=[0,HIGH-.01,-BACK_BY],CHAMBER={hands:{},elbow:{},open:{},roll:{},bend:{},shape:{}};
for(const s of sides){const h=bodyHand(s,HIP);CHAMBER.hands[s]=h.pos;CHAMBER.elbow[s]={d:h.aim};CHAMBER.open[s]=h.open;CHAMBER.roll[s]=h.roll;CHAMBER.bend[s]=h.bend;CHAMBER.shape[s]=h.shape;}
const pivoted=(foot,yaw)=>({...foot,yaw,pos:sub(add(foot.pos,rotY([0,0,BODY.ballOffset],foot.yaw)),rotY([0,0,BODY.ballOffset],yaw))});
const STEP=Object.fromEntries(sides.map(side=>{
 const o=other(side),feet={[side]:{...READY[side],pos:add(READY[side].pos,[0,0,FRONT.length])},[o]:pivoted(READY[o],sign(o)*FRONT.turn.rear)},punch=holdArms([{type:'middle-punch',side}],WT,null),a=jointsOf(CHAMBER),b=jointsOf(punch);
 return [side,{feet,punch,a,b,pelvis:stancePelvis(feet,FRONT,side,0),way:clearWay(a,b,CHAMBER.open,punch.open,.9)}];
}));
function stances(u){
 const [side,v]=half(u),o=other(side),{feet:to,punch,a,b,pelvis,way}=STEP[side],going=v<.55,w=going?(v-.02)/.36:1-(v-.62)/.35,x=clamp(w,0,1),across=ease(x,.10,.92),hand=upDown(v,.20,.42,.60,.80);
 const p=going?peel(x,24):18*upDown(x,.0,.30,.80,1),foot={pos:tipHeel(mix3(READY[side].pos,to[side].pos,across),0,p),yaw:0,pitch:p};foot.pos[1]+=.03*wave((x-.08)/.86);
 const hipsNow=mix3(HIPS_UP,pelvis,ease(x,.02,.98));hipsNow[1]-=.012*sinkShape(x);
 const roll=s=>mix(CHAMBER.roll[s],punch.roll[s],hand);
 return {feet:{[side]:foot,[o]:pivoted(READY[o],sign(o)*FRONT.turn.rear*ease(x,.15,.95))},pelvis:hipsNow,
  joints:Object.fromEntries(sides.map(s=>[s,jointsBetween(s,a[s],b[s],hand,way?.[s])])),hands:{...handsOf(CHAMBER),roll:{left:roll('left'),right:roll('right')}}};
}

export const MOVES=Object.freeze({
 march:{at:march,seconds:1.24,still:.25,turn:38},
 jog:{at:jog,seconds:.72,still:.29,turn:52},
 arms:{at:armCircles,seconds:13,still:.25,turn:24},
 heels:{at:heels,seconds:2.2,still:.5,turn:74},
 knees:{at:knees,seconds:2.6,still:.25,turn:-34},
 hips:{at:hips,seconds:7,still:.31,turn:18},
 bends:{at:bends,seconds:3.2,still:.5,turn:56},
 swings:{at:swings,seconds:12.4,still:.216,turn:62},
 kicks:{at:kicks,seconds:9,still:.285,turn:58},
 stances:{at:stances,seconds:9.6,still:.25,turn:52},
});

/** One move for move-view.js. It never ends (`length`), and with reduced motion she stands as in the still picture: that is the view's last moment. */
export function warmUpClip(name){
 const move=MOVES[name],sample=t=>pose(t,move.at((t/move.seconds)%1));
 return {id:`warm-up:${name}`,duration:move.seconds,sample,framing:framingPoints(sample,move.seconds,move.seconds/60),facing:0,turn:move.turn,
  time:{length:Infinity,finish:0,at:s=>s===Infinity?move.still*move.seconds:s%move.seconds}};
}
