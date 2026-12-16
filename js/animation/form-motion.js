/* Source-specific movement plans, retargeted to the approved connected rig.
   Geometry and timing are illustrative; source counts remain separate from poses. */
import {BODY,clamp,add,sub,scale,norm,rotY,rotX,solveTwoBone,softArmTarget,minimumJerk} from './motion-math.js';
import {IMPACT,isDeliberate,driveStart} from './technique-timing.js';
import {CHAMBER,handClear,aroundTorso,pathCutsTorso} from './torso.js';
const GROUNDED=.075;   // an ankle this low has its foot on the floor (ankle height is 0.07)
const sides=['left','right'],sign=s=>s==='left'?1:-1,other=s=>s==='left'?'right':'left';
const mix=(a,b,u)=>a+(b-a)*u,mix3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
const phase=(u,a=0,b=1)=>minimumJerk((u-a)/(b-a));
const arc=u=>Math.sin(Math.PI*clamp(u,0,1))**2;
/* A step leaves the floor before it travels and is set down after it arrives: the foot rises over the first 35% of the
   step, moves across between 12% and 88%, and comes down over the last 35%. By the time it starts to travel it is
   already about 1.5 cm up, so it never slides along the floor; the end points and the step's timing are unchanged. */
const STEP_LIFT=.065;
function stepPath(from,to,local){
 if(local<=0)return {pos:[...from],across:0};if(local>=1)return {pos:[...to],across:1};
 const across=phase(local,.12,.88),pos=mix3(from,to,across);
 pos[1]+=STEP_LIFT*Math.min(phase(local,0,.35),1-phase(local,.65,1));
 return {pos,across};
}
/* Pose names and descriptions in sentence case: "Twin low block", "Walking stance. Left low block." (the technique and
   stance ids are lowercase with hyphens: "twin-low-block", "rear-foot"). The lettered blocks keep their capital letter
   after a side: "Right U shape block", "X rising block". */
const sentence=s=>s?s[0].toUpperCase()+s.slice(1):s;
const techniqueWords=id=>id.replaceAll('-',' ').replace(/\b([ux]) (?=shape|rising|low|block)/,(m,c)=>c.toUpperCase()+' ');
/* A lifted foot comes down by folding the leg back under its knee, the thigh about level (the foot 40 cm under the hips
   and 25 cm in front of them), and then stepping down; a foot already that low, as in a crane stance, comes straight
   down, travelling before it settles. (The fold was 24 cm under the hips and 15 cm in front: the knee rose up to 30 cm above the hips while the arms
   moved into the next technique, through the thigh.) The published paths that carry the knee planes (stateAtTime's
   legacy branch) keep the old fold, so every held pose is unchanged. */
const FOLD=[.10,-.40,.25];
function landFoot(from,to,side,state,startPelvisY,u,end){
 if(from[1]-startPelvisY<FOLD[1]+.10){const r=mix3(from,to,phase(u,0,end*.85));r[1]=mix(from[1],to[1],phase(u,0,end));return r;}
 const fold=add(state.pelvis,rotY([sign(side)*FOLD[0],FOLD[1],FOLD[2]],state.yaw));
 return u<.38?mix3(from,fold,phase(u,0,.38)):mix3(fold,to,phase(u,.38,end));
}
/* The floor points of a foot (heel and ball on the sole, relative to the ankle along the foot). A grounded foot that
   turns keeps whichever of them stays put between the move's two ends (the ball for a pivot on the ball), and its
   ankle swings round that point, instead of the ankle and the turn being blended separately. */
const SOLE={ball:[0,0,BODY.ballOffset],heel:[0,0,-.06]};
function travels(from,to){return Math.min(...Object.values(SOLE).map(l=>{const a=add(from.pos,rotY(l,from.yaw)),b=add(to.pos,rotY(l,to.yaw));return Math.hypot(b[0]-a[0],b[2]-a[2]);}))>.03;}
/* Staged footwork (land, then step or turn): each foot turns only in the stages where it lands or steps, by the share of
   its total turn those stages need (the stage end points' yaws), so a foot that stays put in a stage is not dragged
   round on the floor; a foot that only adjusts in place pivots on its ball or heel. After a landing, the body's turn
   waits for the landing to finish. Totals are kept exactly, so every held pose is unchanged. */
function stagePlan(p){
 if(p._stage)return p._stage;
 const S=p.footStages,n=S.length-1,feet={};
 const landing=[];for(let j=0;j<n;j++)if(sides.some(s=>S[j][s].pos[1]>.15&&S[j+1][s].pos[1]<.15))landing.push(j);
 const turnFrom=landing.length&&landing.at(-1)<n-1?landing.at(-1)+1:0;
 for(const side of sides){
  const f=p.before.feet[side],end=p.after.feet[side],total=Math.abs(p.dyaw)>=270?p.dyaw+yawDelta(f.yaw+p.dyaw,end.yaw):yawDelta(f.yaw,end.yaw),kinds=[],turns=[];
  for(let j=0;j<n;j++){const a=S[j][side],b=S[j+1][side];kinds.push(a.pos[1]>.15&&b.pos[1]<.15?'land':travels(a,b)?'step':'planted');turns.push(yawDelta(a.yaw,b.yaw));}
  const sum=turns.reduce((x,y)=>x+y,0);if(Math.abs(total-sum)>1e-9){let k=kinds.findIndex(x=>x!=='planted');if(k<0)k=n-1;turns[k]+=total-sum;}
  feet[side]={kinds,turns};
 }
 return p._stage={n,turnFrom,feet};
}
function anchoredFoot(from,to,q,yaw){
 if(q<=0)return [...from.pos];if(q>=1)return [...to.pos];   // the move's end points exactly
 let best=null;
 for(const local of Object.values(SOLE)){const a=add(from.pos,rotY(local,from.yaw)),b=add(to.pos,rotY(local,to.yaw)),d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(!best||d<best.d)best={local,a,b,d};}
 const pos=sub(mix3(best.a,best.b,q),rotY(best.local,yaw));pos[1]=mix(from.pos[1],to.pos[1],q);return pos;
}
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
const smoothMin=(a,b,k=.018)=>Math.min(a,b)-k*Math.log1p(Math.exp(-Math.abs(a-b)/k));
/* A hand keeps its arc round the shoulder, unless that arc would take it through the body: then it travels round the
   front of the torso instead (both are the same at the ends, so the switch is per move, never within one). The route
   depends only on the two places, so it is worked out once per move, not on every frame: 0 the shoulder's arc, 1 round
   the torso, 2 round the torso up to the top of the jacket. */
const ROUTES=new Map();
function handRoute(a,b,side){
 const key=`${side}${a[0]},${a[1]},${a[2]};${b[0]},${b[1]},${b[2]}`;let route=ROUTES.get(key);
 if(route===undefined){route=!pathCutsTorso(v=>shoulderArc(a,b,v,side))?0:aroundTorso(a,b,.5)?1:aroundTorso(a,b,.5,true)?2:0;if(ROUTES.size>=4096)ROUTES.clear();ROUTES.set(key,route);}
 return route;
}
function sphericalHand(a,b,u,side){
 const route=handRoute(a,b,side);
 return route===1?aroundTorso(a,b,u):route===2?aroundTorso(a,b,u,true):shoulderArc(a,b,u,side);
}
function shoulderArc(a,b,u,side){
 const shoulder=[sign(side)*BODY.shoulderOffset[0],BODY.shoulderOffset[1],0],va=sub(a,shoulder),vb=sub(b,shoulder),la=Math.hypot(...va),lb=Math.hypot(...vb),na=norm(va),nb=norm(vb),angle=Math.acos(clamp(dot(na,nb),-1,1));
 let direction;
 if(angle<.001)direction=norm(mix3(na,nb,u));
 else if(angle>Math.PI-.12){const middle=[0,-.15,.9887],first=u<.5,from=first?na:middle,to=first?middle:nb,v=minimumJerk(first?u*2:(u-.5)*2),theta=Math.acos(clamp(dot(from,to),-1,1));direction=norm(add(scale(from,Math.sin((1-v)*theta)),scale(to,Math.sin(v*theta))));}
 else direction=add(scale(na,Math.sin((1-u)*angle)/Math.sin(angle)),scale(nb,Math.sin(u*angle)/Math.sin(angle)));
 return add(shoulder,scale(direction,mix(la,lb,u)));
}
const targets={
 'low-block':s=>[s*.18,.0,.34],
 'middle-punch':s=>[s*.15,.30,.52],
 'high-punch':s=>[s*.13,.53,.48],
 'high-block':s=>[s*.04,.80,.27],
 'inside-block':s=>[s*.02,.42,.30],
 'outside-block':s=>[s*.27,.38,.28],
 'inner-forearm-outward-block':s=>[s*.27,.38,.28],
 'knifehand-block':s=>[s*.18,.37,.38],
 'knifehand-strike':s=>[-s*.03,.51,.42],
 'knifehand-inward-strike':s=>[-s*.03,.51,.42],
 'knifehand-outward-strike':s=>[s*.31,.49,.31],
 'spearhand':s=>[s*.10,.34,.49],
 'palm-block':s=>[s*.10,.29,.36],
 'upward-palm-block':s=>[s*.11,.35,.35],
 'backfist':s=>[s*.20,.55,.39],
 'hammerfist':s=>[s*.21,.10,.35],
 'elbow-strike':s=>[-s*.17,.44,.13],
 'hooking-block':s=>[s*.19,.47,.37],
 'reverse-knifehand-block':s=>[s*.25,.48,.32],
 'pressing-block':s=>[s*.12,.13,.34],
 'angle-punch':s=>[-s*.11,.43,.27],
 'uppercut':s=>[s*.12,.37,.31],
 'throat-strike':s=>[s*.12,.49,.43],
 'ridgehand-strike':s=>[-s*.06,.51,.39],
 'low-spearhand':s=>[s*.12,.03,.38],
 'downward-palm-block':s=>[s*.11,.11,.37],
 'pushing-block':s=>[s*.13,.38,.40],
 'horizontal-punch':s=>[s*.24,.35,.43],
 'knuckle-strike':s=>[s*.14,.42,.39],
 'measuring-punch':s=>[s*.15,.30,.47],
 'circular-block':s=>[s*.10,.32,.40],
 'forearm-guarding-block':s=>[s*.20,.40,.32],
 'upward-elbow':s=>[s*.07,.47,.10],
 'wrist-release':s=>[s*.13,.53,.30],
 'knifehand-low-block':s=>[s*.18,.0,.34],
 'knifehand-high-block':s=>[s*.04,.80,.27],
 'outside-high-block':s=>[s*.24,.59,.27],
 'palm-strike':s=>[s*.12,.51,.42],
 'inside-knifehand-block':s=>[s*.02,.42,.30],
 'side-punch':s=>[s*.15,.30,.52],
 'pulling-uppercut':s=>[s*.12,.38,.32],
 'arc-hand-strike':s=>[s*.12,.49,.43],
 'knee-break':s=>[s*.10,.02,.37],
 'knifehand-side-block':s=>[s*.46,.38,.12],
 'target-punch':s=>[s*.14,.33,.48],
 'grasp-chamber':s=>[s*.13,.17,.17],
 'low-upturned-spearhand':s=>[s*.13,.02,.36],
 'target-hammerfist':s=>[s*.16,.11,.38],
 'small-hinge':s=>[s*.24,.33,.18],
 'pulling-backfist':s=>[s*.20,.53,.33],
 'wrist-turn':s=>[s*.18,.38,.31],
 'target-grab':s=>[s*.17,.38,.43],
 'lifting-block':s=>[s*.13,.53,.40],
 'low-side-block':s=>[s*.22,.04,.30],
};
const openTypes=new Set(['knifehand-block','double-knifehand-block','twin-knifehand-block','knifehand-strike','knifehand-inward-strike','knifehand-outward-strike','knifehand-low-block','knifehand-high-block','inside-knifehand-block','spearhand','palm-block','palm-strike','upward-palm-block','hooking-block','reverse-knifehand-block','pressing-block','throat-strike','ridgehand-strike','low-spearhand','downward-palm-block','pushing-block','swallow-strike','knifehand-side-block','arc-hand-strike','knee-break','low-upturned-spearhand','grasp-chamber','knifehand-low-opening-block']);
const compoundTypes=new Set(['double-knifehand-block','twin-knifehand-block','double-knifehand-low-block','twin-forearm-block','scissor-block','cross-low-block','knifehand-cross-low-block','double-uppercut','mountain-block','diamond-block','diamond-middle-block','opening-block','low-opening-block','knifehand-low-opening-block','assisted-block','twin-vertical-punch','x-rising-block','u-shape-block','double-punch','double-low-block','twin-low-block','wedging-block','large-hinge','swallow-strike','covered-ready','tongmilgi','assisted-high-side-block','double-side-elbow','bull-block','palm-assisted-outside-block','opening-mountain-block','rock-pushing','ridgehand-opening-block','fork-punch','assisted-backfist','ridgehand-guard','diamond-front-punch','assisted-inside-block']);
export const SUPPORTED_TECHNIQUES=Object.freeze([...Object.keys(targets),...compoundTypes,'front-kick','side-kick','turning-side-kick','roundhouse-kick','crescent-kick','knee-strike','jump-front-kick','jump-side-kick','double-front-kick','bending-ready','ready']);
function neutral(){return {hands:{left:[.085,.08,.21],right:[-.085,.08,.21]},open:{left:0,right:0},roll:{left:0,right:0},shape:{left:null,right:null},elbow:{left:null,right:null}};}
/* Which open hand a technique uses, for the character's fingers: knife-hand (sonnal) by default; spear-hand,
   palm and ridge-hand where the technique says so. The other hand of the palm-supported block and of a target,
   elbow, spear or covered technique is a supporting palm (an assisted block or backfist is supported by a fist,
   which has no open shape); the second hand of a double, twin or guarding knife-hand block is a
   knife-hand. Ready stances: both pushing hands of tongmilgi are knife-hands; a covering or overlapped hand is a
   palm. Shape only changes the fingers; positions and timing come from the same data as before. */
function handShapeFor(type,primary){
 if(type==='swallow-strike'||type==='tongmilgi')return 'knife';
 if(type==='covered-ready')return 'palm';
 // The ridge edge (sonnal deung, ITF sonkal dung: the reverse knife-hand) is the thumb side with the thumb tucked; both hands
 // of the ridge-hand opening block use it.
 if(type==='ridgehand-opening-block'||(primary&&type==='reverse-knifehand-block'))return 'ridge';
 if(!primary)return /knifehand|^twin|^double|opening/.test(type)&&!/assisted|palm|spear/.test(type)?'knife':'palm';
 if(type.includes('spear'))return 'spear';
 if(type.includes('palm')||type==='rock-pushing'||type==='target-grab'||type==='wrist-turn')return 'palm';
 if(type.includes('ridgehand'))return 'ridge';
 return 'knife';
}
/* Where a technique's elbow belongs (chest coordinates, from the shoulder; x mirrored for the right arm). Blocks are
   defined as much by the elbow as by the hand: an outside or wedging forearm block stands up on an elbow that points
   down and forward, a high block's elbow is out to the side and forward with the forearm across above the forehead, a low
   block's arm is nearly straight. By each held moment the elbow has swiveled about the shoulder-to-wrist line to its
   aim (swivelToAims, below); a hand with no technique aim uses defaultAim. */
const AIM={down:s=>[s*.35,-.75,.55],inside:s=>[s*.25,-.75,.6],high:s=>[s*.6,.3,.75],low:s=>[s*.7,-.1,-.3],shoulder:s=>[s*.95,-.15,.2],front:s=>[-s*.25,.05,1]};
const ELBOW_AIMS={
 'outside-block':'down','inner-forearm-outward-block':'down','outside-high-block':'down','hooking-block':'down','reverse-knifehand-block':'down','forearm-guarding-block':'down','knifehand-block':'down','circular-block':'down','wrist-release':'down',
 'inside-block':'inside','inside-knifehand-block':'inside',
 'high-block':'high','knifehand-high-block':'high','lifting-block':'high',
 'low-block':'low','knifehand-low-block':'low','low-side-block':'low','knee-break':'low',
 'knifehand-side-block':'down'
};
// Two-handed techniques: the aim of each hand (primary = the action's side, other = the other hand; both = both hands).
const PAIR_AIMS={
 'twin-forearm-block':{both:'down'},'wedging-block':{both:'down'},'opening-block':{both:'down'},'ridgehand-opening-block':{both:'down'},
 'double-knifehand-block':{primary:'down'},'twin-knifehand-block':{primary:'down'},'assisted-block':{primary:'down'},'palm-assisted-outside-block':{primary:'down'},'assisted-high-side-block':{primary:'down'},'assisted-inside-block':{primary:'inside'},
 'u-shape-block':{primary:'down'},'scissor-block':{primary:'down',other:'low'},
 'x-rising-block':{both:'high'},'bull-block':{both:'high'},'swallow-strike':{other:'high'},
 'diamond-block':{primary:'high',other:'low'},'diamond-middle-block':{primary:'down',other:'high'},
 'double-knifehand-low-block':{primary:'low'},'low-opening-block':{both:'low'},'knifehand-low-opening-block':{both:'low'},'double-low-block':{both:'low'},'twin-low-block':{both:'low'},
 'mountain-block':{both:'shoulder'},'opening-mountain-block':{both:'shoulder'},'diamond-front-punch':{}
};
/* The elbow every other hand placement implies: a fist chambered at the hip draws its elbow back, a reaching arm keeps it
   down, a hand in front of the body holds it down and a little out. Every hand has an aim, so the elbow always blends
   from one natural place to the next instead of falling back on whatever the transported bend happened to be. */
function defaultAim(hand,s){
 if(hand[1]<.16&&hand[2]<.15)return [s*.25,-.55,-.8];
 if(hand[2]>.4)return [s*.45,-.88,.15];
 return [s*.45,-.85,.25];
}
function setElbowAims(state,action,side){
 const {type}=action,o=other(side),aim=(hand,kind)=>{state.elbow[hand]=kind?{d:AIM[kind](sign(hand)),w:1}:null;};
 if(ELBOW_AIMS[type])aim(side,ELBOW_AIMS[type]);
 // A turning elbow strike drives the elbow forward across the front of the chest, at shoulder height.
 if(type==='elbow-strike'&&action.mode!=='rising')aim(side,'front');
 const pair=PAIR_AIMS[type];if(!pair)return;
 if(pair.both){aim('left',pair.both);aim('right',pair.both);}
 if(pair.primary)aim(side,pair.primary);
 if(pair.other)aim(o,pair.other);
 if(type==='diamond-block'&&action.highSide){aim(action.highSide,'high');aim(action.lowSide,'low');}
 if(type==='diamond-front-punch'){aim(action.highSide||other(side),'high');}
 if(type==='mountain-block'&&action.side!=='both'){aim(side,'shoulder');aim(o,'low');}
}
// The eyes go where the technique goes: a hand technique turned well to the side of the chest (60° or more), with no
// gaze of its own in the lesson data, takes the head round toward it, as kicks do.
function sideTarget(actions,chestYaw){
 const a=actions.find(x=>x.heading!==undefined&&!x.type.includes('kick')&&x.type!=='knee-strike'&&Math.abs(yawDelta(chestYaw,x.heading))>=60);
 return a?.heading;
}
/* An assisted technique's supporting fist, after its sources (docs/IMPROVEMENTS-2026-11-18.md, 9 December, names them and
   says how much each supports):
   - Kukkiwon's assisted blocks (geodeureo makgi, Taegeuk Pal Jang): the elbow out to the side, the forearm level across
     the body (Sun Bae's handbook: the arm parallel with the shoulders, the wrist a fist's width from the solar plexus at the
     blocking elbow's height), the fist short of the blocking elbow (Taekwondo Preschool: they do not touch); in the low
     block the wrist on the center line.
   - The ITF double forearm block (the high assisted blocks of Joong-Gun and Yul-Gok): the forearm level across the chest,
     the little finger's knuckle at the blocking elbow, at its height (the Encyclopedia of Taekwon-Do; Southbury's notes).
   - The ATA double block (Songahm 2, marked otherHand 'chest-center' in the lesson data): the elbow down at the side, the
     forearm angled up and across, the fist upright at the center of the chest, clear of the blocking arm (ATA's own form
     video and its MAK manual drawing).
   - Jitae's assisted inside block: on the center line at the solar plexus (NBTKDA's height; the lesson's DTaF photo shows
     the hand lower, in front of the stomach, at a blocking elbow that there ends near the center line).
   - Pyongwon's assisted high side block: the forearm level across the body, the fist halfway to the raised arm's shoulder
     (the lesson's DTaF photos).
   - Sipjin's assisted backfist (DTaF: "the assisting fist"): in front of the solar plexus (EMA's curriculum, a fan wiki).
     DTaF's photo has it under the striking elbow, which there ends in front of the chest; this avatar's backfist ends its
     elbow out to the side, so the fist keeps to the center.
   Facing (roll): palm down in Pyongwon; upright, thumb side on top, in the ATA block; turned toward palm up in the others,
   which school notes and a fan wiki describe as palm up (no federation text gives the facing). Those fists turn 110°, about
   halfway from upright to palm up: the avatar turns only the hand bone, with no forearm twist, and a hand turned further
   pinches the drawn wrist. `at` is the wrist's target in the chest frame, x toward the blocking (or striking) side;
   clearRestingHands then pushes the fist out past the widened torso, which moves these targets forward by 8 cm
   (Pyongwon), 7 (the low block), 5 (the middle block), 4 (Jitae, the ATA block), 3 (the backfist) and 1.5 (the ITF
   block), so a smaller z than that changes nothing. `roll` is in degrees, mirrored for the other side; `aim` is the
   supporting elbow's direction (as AIM, mirrored). The places were set on the drawn avatar so the fist is not buried in the blocking sleeve
   (tests/assisted-support.test.mjs). The palm-supported block (sonbadak geodeureo makgi) keeps its open palm. */
const SIDE_ELBOW=[.9,-.4,.1];
const SUPPORT_FIST={
 'assisted-block':{middle:{at:[.03,.22,.19],roll:110,aim:SIDE_ELBOW},low:{at:[0,.23,.17],roll:110,aim:SIDE_ELBOW},high:{at:[.065,.30,.25],roll:110,aim:SIDE_ELBOW}},
 'assisted-inside-block':{middle:{at:[-.08,.24,.19],roll:110,aim:SIDE_ELBOW}},
 'assisted-high-side-block':{middle:{at:[0,.27,.16],roll:-20,aim:[.75,-.45,.45]}},
 'assisted-backfist':{middle:{at:[-.06,.24,.22],roll:110}},
 'chest-center':{at:[-.09,.29,.20],roll:60,aim:[.7,-.7,.1]}
};
function armTargets(actions,bodyHeading=0){
 const state=neutral(),activeSides=new Set(actions.filter(a=>!a.type.includes('kick')&&!['knee-strike','bending-ready','ready'].includes(a.type)).flatMap(a=>a.side==='both'?sides:[a.side]));
 for(const action of actions){
  const {type}=action,side=(action.side==='both'?action.leadSide:action.side)==='right'?'right':'left',s=sign(side),o=other(side);
  if(type==='ready')continue;
  if(type.includes('kick')||type==='knee-strike'||type==='bending-ready'){
   // In a kick the free hands guard a little higher and wider than the chest, so the rising thigh clears the forearms;
   // the bending-ready stance keeps its own guard.
   for(const v of sides)if(!activeSides.has(v))state.hands[v]=type==='bending-ready'?[sign(v)*.16,.35,.23]:[sign(v)*.21,.42,.15];continue;
  }
  if(!activeSides.has(o))state.hands[o]=[sign(o)*CHAMBER[0],CHAMBER[1],CHAMBER[2]];
  if(targets[type])state.hands[side]=targets[type](s);
  else if(type==='double-knifehand-block'||type==='twin-knifehand-block'){
   state.hands[side]=[s*.18,.37,.38];state.hands[o]=[-s*.04,.26,.21];
  }else if(type==='double-knifehand-low-block'){
   state.hands[side]=[s*.18,.0,.34];state.hands[o]=[-s*.04,.25,.21];state.open.left=state.open.right=1;
  }else if(type==='twin-forearm-block'){
   state.hands[side]=[s*.22,.48,.29];state.hands[o]=[-s*.21,.73,.15];
  }else if(type==='scissor-block'){
   state.hands[o]=[-s*.18,.0,.34];state.hands[side]=[s*.23,.43,.32];
  }else if(type==='cross-low-block'||type==='knifehand-cross-low-block'){
   state.hands.left=[-.025,.0,.34];state.hands.right=[.025,.02,.32];
   if(type==='knifehand-cross-low-block')state.open.left=state.open.right=1;
  }else if(type==='double-uppercut'){
   // Both fists turned over (jeocheo), palm side up: a roll of -sign(side)·r turns a palm up (supinates), +sign(side)·r
   // turns it down; at roll 0 these fists already lie part way palm down, so palm up takes 145°.
   state.hands.left=[.16,.31,.38];state.hands.right=[-.16,.31,.38];state.roll.left=-145;state.roll.right=145;
  }else if(type==='mountain-block'||type==='opening-mountain-block'){
   state.hands.left=[.38,.68,.05];state.hands.right=[-.38,.68,.05];
   if(action.side!=='both'&&type==='mountain-block'){state.hands[side]=[s*.35,.76,.09];state.hands[o]=[-s*.28,.06,.23];}
  }else if(type==='diamond-block'){
   state.hands[side]=[s*.04,.80,.27];state.hands[o]=[-s*.18,.0,.34];
  }else if(type==='diamond-middle-block'){
   state.hands[side]=[s*.24,.43,.30];state.hands[o]=[-s*.14,.69,.20];
  }else if(type==='opening-block'){
   state.hands.left=[.27,.43,.26];state.hands.right=[-.27,.43,.26];
  }else if(['low-opening-block','knifehand-low-opening-block','double-low-block','twin-low-block'].includes(type)){
   state.hands.left=[.30,.0,.25];state.hands.right=[-.30,.0,.25];
   if(type==='knifehand-low-opening-block')state.open.left=state.open.right=1;
  }else if(['assisted-block','palm-assisted-outside-block','assisted-inside-block','assisted-high-side-block'].includes(type)){
   state.hands[side]=[s*.23,.43,.32];state.hands[o]=[s*.07,.24,.20];
   if(type==='assisted-inside-block')state.hands[side]=[s*.02,.42,.30];
   if(type==='assisted-high-side-block')state.hands[side]=[s*.25,.58,.28];
   // An assisted block (geodeureo makgi) is supported by the other fist (placed below, SUPPORT_FIST); only the
   // palm-supported block (sonbadak geodeureo makgi) supports with the open palm.
   if(type==='palm-assisted-outside-block')state.open[o]=1;
  }else if(type==='twin-vertical-punch'){
   state.hands.left=[.14,.48,.40];state.hands.right=[-.14,.48,.40];
  }else if(type==='x-rising-block'){
   state.hands.left=[-.03,.78,.27];state.hands.right=[.03,.76,.26];
  }else if(type==='u-shape-block'){
   state.hands[side]=[s*.10,.59,.33];state.hands[o]=[s*.10,.12,.33];
  }else if(type==='double-punch'){
   state.hands.left=[.14,.32,.49];state.hands.right=[-.14,.32,.49];
  }else if(type==='wedging-block'){
   state.hands.left=[.26,.49,.26];state.hands.right=[-.26,.49,.26];
  }else if(type==='large-hinge'){
   state.hands.left=[.38,.34,.03];state.hands.right=[-.38,.34,.03];
  }else if(type==='double-side-elbow'){
   state.hands.left=[.16,.30,.05];state.hands.right=[-.16,.30,.05];
  }else if(type==='bull-block'){
   state.hands.left=[.07,.80,.26];state.hands.right=[-.07,.80,.26];
  }else if(type==='rock-pushing'){
   state.hands.left=[.14,.55,.37];state.hands.right=[-.14,.55,.37];state.open.left=state.open.right=1;
  }else if(type==='ridgehand-opening-block'){
   state.hands.left=[.27,.43,.29];state.hands.right=[-.27,.43,.29];state.open.left=state.open.right=1;state.roll.left=-130;state.roll.right=130;   // thumb (ridge) edges out, palms turned up toward the performer
  }else if(type==='fork-punch'){
   const front=action.frontSide||side;state.hands[front]=[sign(front)*.13,.47,.45];state.hands[other(front)]=[sign(other(front))*.13,.20,.43];
  }else if(type==='assisted-backfist'){
   state.hands[side]=[s*.17,.56,.37];state.hands[o]=[s*.09,.37,.27];
  }else if(type==='ridgehand-guard'){
   state.hands[side]=[s*.17,.40,.37];state.hands[o]=[-s*.04,.27,.22];state.open.left=state.open.right=1;state.roll[side]=-s*150;   // the front ridge hand: thumb edge level and leading out, palm turned up
  }else if(type==='diamond-front-punch'){
   const high=action.highSide||other(side),punch=action.punchSide||side;state.hands[high]=[sign(high)*.04,.80,.27];state.hands[punch]=[sign(punch)*.14,.32,.51];
  }else if(type==='swallow-strike'){
   state.hands[side]=[-s*.02,.52,.43];state.hands[o]=[-s*.04,.80,.27];state.open[o]=1;
  }else if(type==='covered-ready'||type==='tongmilgi'){
   state.hands.left=[.025,type==='covered-ready'?.52:.43,.23];state.hands.right=[-.025,type==='covered-ready'?.52:.43,.23];state.open.left=1;
   // Tongmilgi pushes with both open hands ("bring both open hands together"); the covered fist keeps its right fist.
   if(type==='tongmilgi')state.open.right=1;
  }else throw new Error(`Unsupported technique: ${type}`);
  if(openTypes.has(type)){state.open[side]=1;if(type.includes('double')||type.includes('twin'))state.open[o]=1;}
  if(type==='spearhand'&&!activeSides.has(o)){state.hands[o]=[s*.07,.24,.26];state.open[o]=1;}
  // The open hand is the target: it waits just in front of the elbow, so the elbow lands in the palm.
  if(type==='elbow-strike'){state.hands[o]=[-s*.02,.42,.33];state.open[o]=1;}
  if(type==='target-punch'||type==='target-hammerfist'){state.hands[o]=[s*.11,type==='target-punch'?.32:.10,.48];state.open[o]=1;}
  if(type==='knee-break'){state.hands[o]=[-s*.04,.22,.38];state.open[o]=1;}
  // Turned-over hands (jeocheo): the low upturned spear-hand faces palm up; the pulling uppercut's fist turns over, palm up
  // and toward the face. The reverse knife-hand leads with its thumb edge, its palm turned up as far as the raised hand allows.
  if(type==='low-upturned-spearhand')state.roll[side]=-s*150;
  if(type==='pulling-uppercut')state.roll[side]=-s*130;
  if(type==='reverse-knifehand-block')state.roll[side]=-s*150;
  if(type==='grasp-chamber'&&action.side==='both'){state.hands.left=[.10,.17,.17];state.hands.right=[-.10,.17,.17];}
  if(type==='small-hinge'&&action.hipSide){const h=sign(action.hipSide);state.hands.left=[h*.16,.08,.05];state.hands.right=[h*.10,.12,.09];}
  // Sipjin's wrist turn: the hand opens and turns inward, palm down (the DTaF book turns it as the hand finishes opening;
  // here the two run together).
  if(type==='wrist-turn'){state.roll[side]=s*25;state.open[side]=1;}
  // A side block turned to its own heading is built pointing ahead (extended) and turned out to the side with the heading;
  // one without a heading already points out to the side.
  if(type==='knifehand-side-block'&&action.heading!==undefined)state.hands[side]=[s*.14,.38,.42];
  if(type==='target-grab')state.open[side]=1;
  if(type==='elbow-strike'&&action.mode==='rising'){state.hands[side]=[s*.06,.48,.10];state.hands[o]=[-s*.14,.05,0];}
  if(type==='diamond-block'&&action.highSide){state.hands[action.highSide]=[sign(action.highSide)*.04,.80,.27];state.hands[action.lowSide]=[sign(action.lowSide)*.18,.0,.34];}
  if(action.highSide&&type==='mountain-block')state.hands[action.highSide][1]=.78;
  if(action.guarding&&type==='knifehand-block'){state.hands[o]=[-s*.04,.26,.21];state.open[o]=1;}
  // "The other fist in front of the opposite shoulder": at the front of that shoulder, above the striking arm's upper arm
  // (which leaves the same shoulder forward and down), not on it.
  if(action.otherHand==='opposite-shoulder')state.hands[o]=[s*.15,.50,.12];
  if(action.height==='high'&&!['high-block','knifehand-high-block','x-rising-block'].includes(type)){for(const hand of action.side==='both'?sides:[side])state.hands[hand][1]=Math.max(['outside-block','inner-forearm-outward-block','assisted-block','wedging-block'].includes(type)?.60:.51,state.hands[hand][1]);}
  if(type==='palm-block'&&(action.level==='downward'||action.height==='downward'))state.hands[side]=[s*.10,.13,.32];
  if(type==='backfist'&&action.height==='middle')state.hands[side][1]=.30;
  if(action.height==='low')state.hands[side][1]=Math.min(.10,state.hands[side][1]);
  // The palm-supported block's open palm lies across the inside of the blocking arm's elbow (the DTaF book puts it against
  // the outer side of the blocking wrist, EMA's curriculum at the elbow: a separate change).
  if(type==='palm-assisted-outside-block')state.hands[o]=[s*.145,.23,.20];
  // An assisted technique's supporting fist, where its sources put it and turned as they describe (SUPPORT_FIST).
  const support=action.otherHand==='chest-center'?SUPPORT_FIST['chest-center']:SUPPORT_FIST[type]?.[action.height==='high'||action.height==='low'?action.height:'middle'];
  if(support){state.hands[o]=[s*support.at[0],support.at[1],support.at[2]];state.roll[o]=s*support.roll;state.open[o]=0;if(support.aim)state.elbow[o]={d:[sign(o)*support.aim[0],support.aim[1],support.aim[2]],w:1};}
  if(action.handShape==='open')state.open[side]=1;
  for(const v of sides)if(state.open[v]>=1&&!state.shape[v])state.shape[v]=handShapeFor(type,v===side);
  setElbowAims(state,action,side);
  // A target punch to the side crosses the body: the fist and the open hand meet in front of the far shoulder, where the
  // punching arm reaches (straight ahead, it is in front of the chest). The hands are placed here, not turned below.
  if(type==='target-punch'&&action.heading!==undefined){const u=rotY([0,0,1],action.heading-bodyHeading),meet=[.22*u[0],.38,.30+.18*u[2]];state.hands[side]=meet;state.hands[o]=add(meet,[.06*u[0],0,.06*u[2]]);state.open[o]=1;}
  else if(action.heading!==undefined)for(const hand of action.side==='both'?sides:[side]){const shoulder=[sign(hand)*BODY.shoulderOffset[0],BODY.shoulderOffset[1],0];state.hands[hand]=add(shoulder,rotY(sub(state.hands[hand],shoulder),action.heading-bodyHeading));if(state.elbow[hand])state.elbow[hand]={...state.elbow[hand],d:rotY(state.elbow[hand].d,action.heading-bodyHeading)};}
 }
 clearRestingHands(state);return state;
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
function mixArms(a,b,u){return {
 hands:Object.fromEntries(sides.map(s=>[s,sphericalHand(a.hands[s],b.hands[s],u,s)])),
 open:Object.fromEntries(sides.map(s=>[s,mix(a.open[s],b.open[s],u)])),
 ...shapeBlend(a,b,u),
 roll:Object.fromEntries(sides.map(s=>[s,mix(a.roll[s],b.roll[s],u)])),
 elbow:Object.fromEntries(sides.map(s=>[s,mixAim(a.elbow?.[s]??{d:defaultAim(a.hands[s],sign(s)),w:1},b.elbow?.[s]??{d:defaultAim(b.hands[s],sign(s)),w:1},u)])),
};}
/* Elbow aims blend in weight and direction; no aim is weight 0, so an aim fades in and out with the arm's phase. */
function mixAim(a,b,u){if(!a&&!b)return null;const wa=(a?.w??0)*(1-u),wb=(b?.w??0)*u,w=wa+wb;if(w<1e-6)return null;const d=norm(add(scale(a?.d??b.d,wa),scale(b?.d??a.d,wb)));return {d,w};}
function chamber(actions,bodyHeading){
 const a=armTargets(actions,bodyHeading);a.elbow={left:null,right:null};
 for(const {type,side='left'}of actions){
  if(type.includes('kick')||type==='knee-strike'||type==='bending-ready'||type==='ready')continue;
  if(compoundTypes.has(type)){
   if(!['covered-ready','tongmilgi','rock-pushing','small-hinge','large-hinge'].includes(type)){
    a.hands.left=[-.065,.36,.24];a.hands.right=[.065,.40,.22];
   }
   // A supporting fist crosses in the wind-up unturned and turns over on its way out to the support (SUPPORT_FIST).
   if(SUPPORT_FIST[type])a.roll[other(side)]=0;
   continue;
  }
  const s=sign(side);
  a.hands[side]=type.includes('punch')?[s*CHAMBER[0],CHAMBER[1]+.01,CHAMBER[2]]:type==='inside-block'?[s*.33,.38,.25]:type==='high-block'?[-s*.10,.26,.20]:[-s*.10,.40,.17];
  // A target punch's open hand is already out from the block before it: it goes straight to the target, not via the belly.
  if(type!=='target-punch')a.hands[other(side)]=[-s*.09,.19,.37];
 }
 clearRestingHands(a);return a;
}
const initial=(ready='parallel')=>{
 ready=typeof ready==='object'?ready.stance:ready;
 const p={yaw:0,pelvis:[0,1,0],feet:{left:{pos:[.15,.07,0],yaw:0,pitch:0},right:{pos:[-.15,.07,0],yaw:0,pitch:0}},...neutral(),lean:0};
 if(ready.startsWith('closed')){p.feet.left.pos[0]=.035;p.feet.right.pos[0]=-.035;p.hands.left=[.025,ready==='closed-A'?.52:.12,.22];p.hands.right=[-.025,ready==='closed-A'?.52:.12,.22];p.open.left=1;p.shape.left='palm';}
 if(ready==='tongmilgi'){p.hands.left=[.04,.43,.25];p.hands.right=[-.04,.43,.25];p.open.left=p.open.right=1;p.shape.left=p.shape.right='knife';}
 if(ready==='overlapped-hands-closed'){p.feet.left.pos[0]=.035;p.feet.right.pos[0]=-.035;p.hands.left=[.02,.05,.22];p.hands.right=[-.02,.05,.22];p.open.left=p.open.right=1;p.shape.left=p.shape.right='palm';}
 return p;
};
function stanceFeet(before,entry,yaw){
 const feet=Object.fromEntries(sides.map(s=>[s,{...before.feet[s],pos:[...before.feet[s].pos]}]));
 // A stance endpoint is grounded. A previous kicking ankle must never be
 // reused as an elevated support point for the following landing or retreat.
 for(const side of sides)feet[side].pos[1]=BODY.ankleHeight;
 const action=entry.footAction||'',moving=movingFoot(entry);
 const lead=entry.lead||moving||'left',rear=other(lead),s=sign(lead),stance=entry.stance||'front';
 const inplace=moving===null||entry.footwork==='in-place'||entry.footwork==='inplace'||entry.step===false||action==='stay'||action==='pivot';
 const lengths={walking:.34,front:.52,back:.47,fixed:.47,horse:0,cat:.30,'rear-foot':.30,low:.59,cross:.09,parallel:0,'wide-parallel':0,closed:0,crane:0};
 if(!(stance in lengths))throw new Error(`Unsupported stance: ${stance}`);
 const distance=lengths[stance];
 const width=stance==='horse'||stance==='wide-parallel'?.54:stance==='cross'?-.06:stance==='closed'?.045:.20;
 // A stance kept in place through a turn keeps its feet, unless the turn would leave them crossed (the left foot on the
 // body's right): after an about-face the front foot of a stepped stance ends up on the wrong side, so the feet are set
 // again round the same centre, each on its own side, as the performer's pivot on the balls of the feet does.
 const crossed=width>0&&rotY(sub(feet.left.pos,feet.right.pos),-yaw)[0]<0;
 if(moving===null&&!crossed){for(const side of sides)feet[side].yaw+=yawDelta(before.yaw,yaw);}
 else if(inplace&&entry.stance===before.stance&&!crossed){
  if(action!=='stay')for(const side of sides)feet[side].yaw+=yawDelta(before.yaw,yaw);
 }else if(inplace){
  const center=scale(add(feet.left.pos,feet.right.pos),.5);
  for(const side of sides){feet[side]={pos:add(center,rotY([sign(side)*width/2,0,(side===lead?1:-1)*distance/2],yaw)),yaw,pitch:0};feet[side].pos[1]=.07;}
 }else{
  const support=other(moving),ball=add(feet[support].pos,rotY([0,0,BODY.ballOffset],feet[support].yaw));
  const rearYaw=yaw+(stance==='back'||stance==='fixed'?sign(rear)*75:stance==='front'?sign(rear)*12:0);
  const supportYaw=support===rear?rearYaw:yaw;
  feet[support]={pos:sub(ball,rotY([0,0,BODY.ballOffset],supportYaw)),yaw:supportYaw,pitch:0};
  if(moving===lead)feet[lead]={pos:add(feet[rear].pos,rotY([s*width,0,distance],yaw)),yaw,pitch:0};
  else feet[rear]={pos:sub(feet[lead].pos,rotY([s*width,0,distance],yaw)),yaw:rearYaw,pitch:0};
 }
 let weight=stance==='back'||stance==='cat'||stance==='rear-foot'?.22:.5;
 const pelvis=mix3(feet[rear].pos,feet[lead].pos,weight);
 pelvis[1]=stance==='horse'||stance==='low'?.91:stance==='front'?.95:.98;
 if(stance==='crane'){
  const raised=entry.lift||lead,support=other(raised),sx=sign(raised);
  feet[support]={...before.feet[support],pos:[...before.feet[support].pos],yaw};feet[support].pos[1]=.07;
  pelvis.splice(0,3,...add(feet[support].pos,rotY([sx*.04,.94,0],yaw)));
  feet[raised]={pos:add(pelvis,rotY([sx*.10,-.37,.02],yaw)),yaw,pitch:65};
 }
 return {feet,pelvis};
}
function orderedFootStages(before,after,entry,entryStart,previousPlan){
 let instructions=Array.isArray(entry.footwork)&&entry.footwork.every(x=>x.phase===undefined)?entry.footwork.filter(x=>x.foot!=='both'&&x.action!=='support-pivot'):[];
 const combo=/^land-(left|right)-then-step-(left|right)$/.exec(entry.footAction||'');
 if(combo)instructions=[{foot:combo[1],action:'return-source'},{foot:combo[2],action:'step-final'}];
 if(entry.footAction==='land-then-turn-left')instructions=[{foot:previousPlan?.kick?.side||'right',action:'return-source'},{foot:'left',action:'step-final'}];
 if(!instructions.length)return null;
 const stages=[structuredClone(before.feet)];let feet=structuredClone(before.feet);
 for(const instruction of instructions){
  const side=instruction.foot;if(!sides.includes(side))continue;const o=other(side),s=sign(side),yaw=entry.heading??entry.facing??after.yaw;
  if(instruction.action==='kick-and-return')feet[side]={...entryStart.feet[side],pos:[...entryStart.feet[side].pos]};
  else if(instruction.action==='return-source'){const source=previousPlan?.kick?previousPlan.before:entryStart;feet[side]={...source.feet[side],pos:[...source.feet[side].pos]};}
  else if(instruction.action==='step-final')feet=stanceFeet({...before,feet}, {...entry,movingFoot:side,footwork:undefined},yaw).feet;
  else if(instruction.action==='step-back')feet[side]={pos:add(feet[o].pos,rotY([s*.20,0,-.48],yaw)),yaw,pitch:0};
  else if(instruction.action==='step-back-turn')feet[side]={...after.feet[side],pos:[...after.feet[side].pos]};
  else if(instruction.action==='draw-front')feet[side]={pos:add(feet[o].pos,rotY([s*.20,0,.30],yaw)),yaw,pitch:0};
  else if(instruction.action==='small-forward-step')feet[side]={pos:add(feet[side].pos,rotY([0,0,.14],yaw)),yaw,pitch:0};
  else if(instruction.action==='follow-close')feet[side]={pos:add(feet[o].pos,rotY([s*.20,0,-.34],yaw)),yaw,pitch:0};
  else if(instruction.action==='cross-in-front')feet[side]={pos:add(feet[o].pos,rotY([-s*.05,0,.10],yaw)),yaw,pitch:0};
  else if(instruction.action==='step-open')feet[side]={pos:add(feet[o].pos,rotY([s*.20,0,-.52],yaw)),yaw,pitch:0};
  else continue;
  feet[side].pos[1]=.07;stages.push(structuredClone(feet));
 }
 // A support-pivot foot stays planted and turns on its ball to its stance direction during the step (it used to be left out,
 // so it kept facing the old way while the body turned).
 if(stages.length>1&&Array.isArray(entry.footwork))for(const x of entry.footwork)if(x.action==='support-pivot'&&sides.includes(x.foot)){feet[x.foot]={...after.feet[x.foot],pos:[...after.feet[x.foot].pos]};stages[stages.length-1]=structuredClone(feet);}
 if(stages.length<2)return null;
 after.feet=structuredClone(feet);const afterMid=scale(add(feet.left.pos,feet.right.pos),.5);
 after.pelvis[0]=afterMid[0];after.pelvis[2]=afterMid[2];
 return stages;
}
/* Every place a hand is built to rest (a technique's end, a chamber) is moved out of the torso once, when the pose is
   built: so each rest place is clear of the body, and the paths between them (round the torso) stay clear too. */
function clearRestingHands(state){for(const v of sides)state.hands[v]=handClear(state.hands[v],[sign(v)*BODY.shoulderOffset[0],BODY.shoulderOffset[1],0]);return state;}
function signedAngle(from,to,axis){return Math.atan2(dot(cross(from,to),axis),dot(from,to));}
/* In a front kick the knee points forward and up along the kick: the knee plane carried through the lesson (which can
   drift a long way round the leg after many turns, so that a chambered knee pointed across the body) is turned about the
   leg toward the kick's forward-and-up, by the weight the kick gives it (stateAtTime: in as the leg lifts, out as it
   lands). Forward-and-up stays well defined for a hanging leg as well as a raised one. The carried planes themselves are
   not changed, so every pose outside a front kick is exactly as before. */
function kneeUp(bend,v,aim,yaw){
 if(!(aim?.w>0))return bend;
 const k=add([0,1,0],rotY([0,0,1],aim.yaw-yaw)),up=sub(k,scale(v,dot(k,v))),l=Math.hypot(...up);if(l<1e-6)return bend;
 const target=scale(up,1/l),angle=Math.atan2(dot(cross(bend,target),v),dot(bend,target))*aim.w;
 return norm(add(scale(bend,Math.cos(angle)),scale(cross(v,bend),Math.sin(angle))));
}
function solve(state,t,planes=null,build=false){
 const {yaw,feet,hands,open,roll,shape={},shapeFrom={},shapeMix={},lean=0,elbow={}}=state,chestYaw=state.chestYaw??yaw,pelvis=[...state.pelvis];
 // Keep support knees softly bent instead of hitting the straight-leg IK limit.
 for(const side of sides){const h=add(pelvis,rotY([sign(side)*BODY.hipOffset[0],BODY.hipOffset[1],0],yaw)),f=feet[side].pos,horizontal=Math.hypot(f[0]-h[0],f[2]-h[2]),cap=f[1]+Math.sqrt(Math.max(.012,.852**2-horizontal**2))-BODY.hipOffset[1];pelvis[1]=smoothMin(pelvis[1],cap);}
 const world=p=>add(pelvis,rotY(rotX(p,lean),chestYaw)),arms={},legs={};
 const nextPlanes={},nextAims={};
 function bendFor(key,direction,neutral){
  let bend=planes?.[key]?(build?transportBetween(planes[key].direction,direction,planes[key].bend):planes[key].bend):transportedBend(direction,neutral);
  bend=norm(sub(bend,scale(direction,dot(bend,direction))));nextPlanes[key]={direction,bend};return bend;
 }
 for(const side of sides){
  const sx=sign(side),f=feet[side],hip=add(pelvis,rotY([sx*BODY.hipOffset[0],BODY.hipOffset[1],0],yaw));
  const v=norm(rotY(sub(f.pos,hip),-yaw)),bend=rotY(kneeUp(bendFor(side+'-leg',v,[0,0,1]),v,state.kneeUp?.[side],yaw),yaw);
  const pole=add(hip,scale(bend,.6));
  const leg=solveTwoBone(hip,f.pos,BODY.thigh,BODY.shin,pole);
  legs[side]={hip,knee:leg.joint,ankle:leg.end,yaw:f.yaw,pitch:f.pitch,lateral:norm(cross(norm(sub(leg.joint,hip)),norm(sub(leg.end,leg.joint))))};
  const shoulder=world([sx*BODY.shoulderOffset[0],BODY.shoulderOffset[1],0]);
  const target=softArmTarget(shoulder,world(hands[side]),BODY.upperArm,BODY.forearm),direction=norm(rotY(sub(target,shoulder),-chestYaw)),elbowBend=rotY(bendFor(side+'-arm',direction,[sx,0,0]),chestYaw);nextAims[side]=elbow[side]??{d:defaultAim(hands[side],sx),w:1};
  const arm=solveTwoBone(shoulder,target,BODY.upperArm,BODY.forearm,add(shoulder,scale(elbowBend,.6)));
  arms[side]={shoulder,elbow:arm.joint,wrist:arm.end,open:open[side],roll:roll[side],shape:shape[side]??null};
  if(shapeMix[side]<1)Object.assign(arms[side],{shapeFrom:shapeFrom[side]??null,shapeMix:shapeMix[side]});   // only while changing shape
 }
 return {t,pelvis,yaw,chestYaw,lean,headYaw:state.headYaw||0,breath:0,arms,legs,_planes:nextPlanes,_aims:nextAims};
}
export function createFormMotion(form){
 if(!form.sequence?.length)throw new Error('A sourced movement sequence is required');
 const ready=initial(form.ready),plans=[{index:0,start:0,at:0,before:ready,after:ready,actions:[{type:'ready'}]}];
 const POSES=[{name:'Ready stance',korean:'',desc:form.readyNote||'Face the starting direction in the ready position shown for this reference.',official:null,dir:'↑',kihap:false}];
 let before=plans[0].after,time=0;
 for(const rawEntry of form.sequence){
  const entryStart=before;
  const groups=rawEntry.simultaneous?[rawEntry.actions]:rawEntry.actions.some(a=>a.phase!==undefined)?[...new Set(rawEntry.actions.map(a=>a.phase||0))].map(phase=>rawEntry.actions.filter(a=>(a.phase||0)===phase)):rawEntry.actions.map(a=>[a]);
  for(let g=0;g<groups.length;g++){
   const part=rawEntry.footwork?.find?.(f=>f.phase===(groups[g][0].phase??g));
   const entry={...rawEntry,...part,turn:g?undefined:rawEntry.spin??rawEntry.turn};
   if(groups[g][0].turn!==undefined)entry.turn=groups[g][0].turn;
   if(part?.step)entry.footAction='step-'+part.step;
   const actions=groups[g].map(a=>({...a,leadSide:entry.lead}));for(const a of actions)if(!SUPPORTED_TECHNIQUES.includes(a.type))throw new Error(`${form.id} movement ${entry.n}: unknown ${a.type}`);
   const yaw=actions[0].facing??entry.heading??entry.facing??before.yaw+(g?0:entry.turn||0);
   const kick=actions.find(a=>a.type.includes('kick')||a.type==='knee-strike');
   const moving=kick?.side||movingFoot(entry),support=other(moving);
   const airborneBefore=sides.some(s=>before.feet[s].pos[1]>.15);
   const chestYaw=entry.chestHeading??yaw;
   const after={yaw,chestYaw,...(g&&!airborneBefore&&!part?{feet:structuredClone(before.feet),pelvis:[...before.pelvis]}:stanceFeet(before,entry,yaw)),...armTargets(actions,chestYaw),lean:0,stance:entry.stance,headYaw:clamp(yawDelta(chestYaw,entry.gazeHeading??sideTarget(actions,chestYaw)??chestYaw),-65,65)};
   const kickYaw=kick?.heading??yaw;
   if(kick){
    const s=sign(moving),advance=/advance/.test(entry.footAction||'')?.28:/close.*kick/.test(entry.footAction||'')?-.20:0;
    const supportPos=[...before.feet[support].pos];if(supportPos[1]>.15){supportPos.splice(0,3,...add(before.pelvis,rotY([sign(support)*.10,-before.pelvis[1]+.07,.27],kickYaw)));}
    if(advance){const gathered=add(before.feet[moving].pos,rotY([sign(support)*.20,0,0],kickYaw));supportPos[0]=gathered[0];supportPos[2]=gathered[2];supportPos[1]=.07;}
    after.pelvis=add(supportPos,rotY([s*.07,.93,0],kickYaw));
    const side=kick.type.includes('side'),round=kick.type.includes('roundhouse'),knee=kick.type==='knee-strike';
    after.feet=structuredClone(before.feet);after.feet[support].yaw=kickYaw+(side?-s*145:round?-s*75:0);after.feet[support].pos=supportPos;
    const height=(kick.height||kick.level)==='low'?-.40:knee?-.12:.10;
    after.feet[moving]={pos:add(after.pelvis,rotY([s*.095,height,knee?.30:.80],kickYaw)),yaw:kickYaw+(side?s*90:round?s*65:0),pitch:side?-85:round?-10:-50};
    after.yaw=kick.heading!==undefined?yaw:yaw+(side?-s*70:round?-s*40:0);after.lean=side?-5:-2;
    if(kick.type==='crescent-kick'){const target=other(moving);after.hands[target]=[-s*.02,.31,.48];after.open[target]=1;after.shape[target]='palm';}
    // In a kick the eyes are on the target: the head turns toward the kick (as far as the neck turns), whatever the
    // movement's own gaze, which is for where the movement ends (after a turn, say), not for the kick on the way.
    after.headYaw=clamp(yawDelta(chestYaw,kickYaw),-65,65);
   }
   if(kick?.keepHands){after.hands=structuredClone(before.hands);after.open={...before.open};after.roll={...before.roll};after.shape={...before.shape};after.elbow={...(before.elbow||{})};}
   const bend=actions.find(a=>a.type==='bending-ready');
   if(bend){const raised=bend.side,support=other(raised);after.pelvis=add(before.feet[support].pos,rotY([sign(raised)*.04,.94,0],yaw));after.feet=structuredClone(before.feet);after.feet[raised]={pos:add(after.pelvis,rotY([sign(raised)*.11,-.37,.02],yaw)),yaw,pitch:0};
    // A bending-ready stance entered with a big turn pivots its supporting foot with the body (it used to keep pointing behind).
    if(Math.abs(yawDelta(after.feet[support].yaw,yaw))>90)after.feet[support].yaw=yaw;}
   const rawTurn=g&&!part?yawDelta(before.yaw,after.yaw):(entry.turn??yawDelta(before.yaw,after.yaw));
   const dyaw=Math.abs(yawDelta(before.yaw+rawTurn,after.yaw))<1?rawTurn:rawTurn+yawDelta(before.yaw+rawTurn,after.yaw);
   // A foot that ends this move on the floor stands flat: kick, bend and stance plans clone the previous feet, and must not inherit a kick's pitch.
   for(const side of sides)if(after.feet[side].pos[1]<=GROUNDED)after.feet[side].pitch=0;
   if(entry.footAction==='jump-back'){const current=scale(add(after.feet.left.pos,after.feet.right.pos),.5),target=add(before.pelvis,rotY([0,0,.40],180)),shift=sub(target,current);shift[1]=0;for(const side of sides)after.feet[side].pos=add(after.feet[side].pos,shift);after.pelvis=add(after.pelvis,shift);}
   const footStages=!kick?orderedFootStages(before,after,entry,entryStart,plans.at(-1)):null;
   const duration=entry.duration||entry.tempo==='slow'||entry.slow?Math.max(entry.duration||5,Math.abs(dyaw)/60):Math.max(kick?3.2:footStages?Math.max(3,(footStages.length-1)*2.3):3,Math.abs(dyaw)/60);
   const start=time+(plans.length===1?1.3:.55),at=start+duration,index=plans.length;
   plans.push({index,start,at,duration,before,after,actions,moving,support,kick,kickYaw,dyaw,footStages,returning:false,step:(g===0||airborneBefore)&&moving!==null&&entry.footAction!=='stay',entry});
   // A rising elbow strike (palgup olligi) is named as one, apart from the turning elbow strike into the palm.
   const names=actions.map(a=>a.label||sentence(`${a.side&&a.side!=='both'?a.side+' ':''}${a.type==='elbow-strike'&&a.mode==='rising'?'rising elbow strike':techniqueWords(a.type)}`));
   POSES.push({name:entry.label&&groups.length===1?entry.label:names.join(' + '),korean:entry.korean||'',desc:entry.notes||`${sentence(techniqueWords(entry.stance||'front'))} stance. ${names.join(' and ')}.`,official:[entry.n],subpose:groups.length>1?String(g+1):null,dir:['↑','←','↓','→'][((Math.round(yaw/90)%4)+4)%4],kihap:actions.some(a=>a.kihap)||!!entry.kihap&&g===groups.length-1});
   before=after;time=at+(entry.holdSeconds||0);
  }
 }
 const start=time+.65,closingTime=4.5,at=start+closingTime,after=initial(form.ready),returnFoot=form.returnFoot||form.return?.step||'left',anchor=other(returnFoot);
 const offset=sub(before.feet[anchor].pos,after.feet[anchor].pos);offset[1]=0;
 after.pelvis=add(after.pelvis,offset);for(const s of sides)after.feet[s].pos=add(after.feet[s].pos,offset);
 plans.push({index:plans.length,start,at,duration:closingTime,before,after,actions:[{type:'ready'}],returning:true,moving:'left',support:'right',dyaw:yawDelta(before.yaw,0)});
 POSES.push({name:'Return to ready',korean:'',desc:'Return to the ready position. This closing transition is illustrative.',official:null,dir:'↑',kihap:false});
 const CHAPTERS=plans.map(({index,start,at,duration=0})=>({index,start,at,duration})),DURATION=at+.8;
 function indexAtTime(t){for(let i=1;i<plans.length;i++){if(t<plans[i].start)return i-1;if(t<=plans[i].at)return i;}return plans.length-1;}
 // A movement's chamber (where the hands draw back to on the way) is fixed for the movement: built once, not every frame.
 const chambers=new WeakMap(),chamberOf=p=>{let c=chambers.get(p);if(!c)chambers.set(p,c=chamber(p.actions,p.after.yaw));return c;};
 function stateAtTime(raw,durationScale=1,legacy=false){
  const t=clamp(raw,0,DURATION),index=indexAtTime(t),p=plans[index];if(index===0)return p.after;
  const u=clamp((t-p.start)/p.duration,0,1),deliberate=isDeliberate(p),impact=deliberate?1:IMPACT,drive=driveStart(p.duration,durationScale,!!p.kick,impact),q=phase(u,0,impact),a=p.before,b=p.after;
  const state={yaw:a.yaw+p.dyaw*q,chestYaw:(a.chestYaw??a.yaw)+(p.dyaw+yawDelta((a.chestYaw??a.yaw)+p.dyaw,b.chestYaw??b.yaw))*q,pelvis:mix3(a.pelvis,b.pelvis,q),feet:{},lean:mix(a.lean||0,b.lean||0,q),headYaw:mix(a.headYaw||0,b.headYaw||0,q)};
  if(legacy){
   // The published foot paths (Batch 38), used only to carry the knee bend planes along the timeline, so every
   // held pose keeps exactly its published joints while the shown frames use the planted and lifted paths below.
    for(const side of sides){
     const f=a.feet[side],end=b.feet[side],footTurn=Math.abs(p.dyaw)>=270?p.dyaw+yawDelta(f.yaw+p.dyaw,end.yaw):yawDelta(f.yaw,end.yaw),fyaw=f.yaw+footTurn*q;
     let pos;
     if(p.footStages){const n=p.footStages.length-1,x=clamp(u/impact,0,1)*n,j=Math.min(n-1,Math.floor(x)),local=x-j,v=phase(local),from=p.footStages[j][side],to=p.footStages[j+1][side];
      if(from.pos[1]>.15&&to.pos[1]<.15){const chamber=add(state.pelvis,rotY([sign(side)*.10,-.24,.15],state.yaw));pos=local<.38?mix3(from.pos,chamber,phase(local,0,.38)):mix3(chamber,to.pos,phase(local,.38,1));}
      else pos=mix3(from.pos,to.pos,v);
      if(Math.hypot(...sub(from.pos,to.pos))>.01)pos[1]+=.065*arc(v);
     }
     else if(p.returning){const v=phase(u,side==='right'?0:.45,side==='right'?.55:1);pos=mix3(f.pos,end.pos,v);pos[1]+=.065*arc(v);}
     else if(p.kick&&side===p.moving){
      const chamber=add(state.pelvis,rotY([sign(side)*.095,-.24,.14],p.kickYaw));
      pos=u<drive?mix3(f.pos,chamber,phase(u,0,drive)):mix3(chamber,end.pos,phase(u,drive,impact));
      if(p.kick.type.includes('roundhouse'))pos=add(pos,rotY([sign(side)*.10*arc(q),0,0],p.kickYaw));
      if(p.kick.type==='crescent-kick')pos=add(pos,rotY([sign(side)*.23*Math.sin(Math.PI*phase(u,drive,impact)),.12*arc(q),0],p.kickYaw));
     }else if(f.pos[1]>.15&&end.pos[1]<.15){
      const chamber=add(state.pelvis,rotY([sign(side)*.10,-.24,.15],state.yaw));pos=u<.38?mix3(f.pos,chamber,phase(u,0,.38)):mix3(chamber,end.pos,phase(u,.38,impact));
     }else if(/close-then-step/.test(p.entry?.footAction||'')&&side===p.moving){
      const gathered=add(a.feet[other(side)].pos,rotY([sign(side)*.06,0,0],a.yaw));pos=u<.4?mix3(f.pos,gathered,phase(u,0,.4)):mix3(gathered,end.pos,phase(u,.4,impact));pos[1]+=.065*arc(q);
     }else{pos=mix3(f.pos,end.pos,q);if(side===p.moving&&p.step)pos[1]+=.065*arc(q);}
     // A foot coming down from a kick finishes flattening as it reaches the floor, not after it has landed.
     const landing=f.pos[1]>.15&&end.pos[1]<=GROUNDED,pitchDone=landing?Math.max(q,clamp((f.pos[1]-pos[1])/Math.max(1e-6,f.pos[1]-end.pos[1]),0,1)):q;
     state.feet[side]={pos,yaw:fyaw,pitch:mix(f.pitch||0,end.pitch||0,pitchDone)};
    }
  }else{
    const slide=/^slide-/.test(p.entry?.footAction||''),supportStep=!!p.kick&&p.support&&travels(a.feet[p.support],b.feet[p.support])&&a.feet[p.support].pos[1]<=GROUNDED&&b.feet[p.support].pos[1]<=GROUNDED;
    const staged=p.footStages?stagePlan(p):null;
    if(staged?.turnFrom){   // land first, then turn: the body's turn starts once the landing stage is done
     const x=clamp(u/impact,0,1)*staged.n,yq=x<=staged.turnFrom?0:phase((x-staged.turnFrom)/(staged.n-staged.turnFrom));
     state.yaw=a.yaw+p.dyaw*yq;state.chestYaw=(a.chestYaw??a.yaw)+(p.dyaw+yawDelta((a.chestYaw??a.yaw)+p.dyaw,b.chestYaw??b.yaw))*yq;
    }
    for(const side of sides){
     let kickPhase=null;
     const f=a.feet[side],end=b.feet[side],footTurn=Math.abs(p.dyaw)>=270?p.dyaw+yawDelta(f.yaw+p.dyaw,end.yaw):yawDelta(f.yaw,end.yaw);let fyaw=f.yaw+footTurn*q;
     let pos;
     if(p.footStages){const n=staged.n,x=clamp(u/impact,0,1)*n,j=Math.min(n-1,Math.floor(x)),local=x-j,v=phase(local),from=p.footStages[j][side],to=p.footStages[j+1][side];
      const {kinds,turns}=staged.feet[side],done=turns.slice(0,j).reduce((s,t)=>s+t,0),y0=f.yaw+done,turn=turns[j];
      if(kinds[j]==='land'){pos=landFoot(from.pos,to.pos,side,state,a.pelvis[1],local,1);fyaw=y0+turn*v;}
      else if(kinds[j]==='step'){const step=stepPath(from.pos,to.pos,local);pos=step.pos;fyaw=y0+turn*step.across;}   // turns in the air
      else{fyaw=y0+turn*v;pos=anchoredFoot({pos:from.pos,yaw:y0},{pos:to.pos,yaw:y0+turn},v,fyaw);}   // stays put: pivots on its ball or heel
     }
     else if(p.returning){
      // Each foot returns in its own window; it turns in the air with its step (or, if it only turns, on its ball).
      const a0=side==='right'?0:.45,a1=side==='right'?.55:1,local=clamp((u-a0)/(a1-a0),0,1);
      if(travels(f,end)){const step=stepPath(f.pos,end.pos,local);pos=step.pos;fyaw=f.yaw+footTurn*step.across;}
      else{fyaw=f.yaw+footTurn*phase(local);pos=anchoredFoot(f,end,phase(local),fyaw);}
     }
     else if(p.kick&&side===p.moving){
      const chamber=add(state.pelvis,rotY([sign(side)*.095,-.24,.14],p.kickYaw)),lift=supportStep?drive*.5:0;
      // The kicking foot rises before it travels to the chamber, and on the way back reaches its spot before it is set
      // down (vertical and horizontal phases offset by 15%), so it never skims the floor.
      const along=(from,to,v,h)=>{const r=mix3(from,to,h);r[1]=mix(from[1],to[1],v);return r;};
      pos=u<drive?(u<lift?[...f.pos]:along(f.pos,chamber,phase(u,lift,drive),phase(u,lift+.15*(drive-lift),drive))):along(chamber,end.pos,phase(u,drive,impact),phase(u,drive,impact-.15*(impact-drive)));
      // ...and turns only once it is clear of the floor (smoothly over the first 4 cm), not pivoting on its ankle.
      // Its turn and the roundhouse/crescent sweeps start only as it clears the floor.
      const clear=f.pos[1]<=GROUNDED&&u<drive?phase((pos[1]-f.pos[1])/.06):1;
      kickPhase=phase(u,lift,impact);fyaw=f.yaw+footTurn*kickPhase*clear;   // on the kick's own clock (from when it starts)
      if(p.kick.type.includes('roundhouse'))pos=add(pos,rotY([sign(side)*.10*arc(kickPhase),0,0],p.kickYaw));
      if(p.kick.type==='crescent-kick')pos=add(pos,rotY([sign(side)*.23*Math.sin(Math.PI*phase(u,drive,impact)),.12*arc(kickPhase),0],p.kickYaw));
     }else if(f.pos[1]>.15&&end.pos[1]<.15){
      pos=landFoot(f.pos,end.pos,side,state,a.pelvis[1],u,impact);
     }else if(/close-then-step/.test(p.entry?.footAction||'')&&side===p.moving){
      // One continuous lifted step through the gathered point: it rises before it travels, stays up past the gather,
    // and turns in the air.
    const gathered=add(a.feet[other(side)].pos,rotY([sign(side)*.06,0,0],a.yaw)),L=clamp(u/impact,0,1);
    pos=u<.4?mix3(f.pos,gathered,phase(u,.04,.4)):mix3(gathered,end.pos,phase(u,.4,impact*.94));
    pos[1]+=STEP_LIFT*Math.min(phase(L,0,.12),1-phase(L,.88,1));fyaw=f.yaw+footTurn*phase(u,.04,impact*.94);
     }else if(p.kick&&supportStep&&side!==p.moving){
      // A support foot that moves in a kick plan (an advance or a closing step) steps first, before the kick chamber.
      const step=stepPath(f.pos,end.pos,clamp(u/(drive*.5),0,1));pos=step.pos;fyaw=f.yaw+footTurn*step.across;
     }else if(side===p.moving&&slide){
      pos=mix3(f.pos,end.pos,q);   // the source's deliberate slide (shift or extend the front foot) stays on the floor
     }else if(side===p.moving&&(p.step||travels(f,end))&&Math.hypot(...sub(f.pos,end.pos))>.01){
      const step=stepPath(f.pos,end.pos,clamp(u/impact,0,1));pos=step.pos;fyaw=f.yaw+footTurn*step.across;   // the foot turns in the air, not on the floor
     }else if(p.entry?.footAction==='jump-back'){
      // A jump: this foot leaves the floor with the jump and travels and turns only while it is clear (20–80% of the
      // jump, from about 5 cm up), instead of sliding as it takes off and lands.
      const h=phase(q,.2,.8);pos=mix3(f.pos,end.pos,h);fyaw=f.yaw+footTurn*h;
     }else if(f.pos[1]<=GROUNDED&&end.pos[1]<=GROUNDED)pos=anchoredFoot(f,end,q,fyaw);
     else pos=mix3(f.pos,end.pos,q);
     // A foot coming down from a kick finishes flattening as it reaches the floor, not after it has landed.
     const landing=f.pos[1]>.15&&end.pos[1]<=GROUNDED;let pitchDone=landing?Math.max(q,clamp((f.pos[1]-pos[1])/Math.max(1e-6,f.pos[1]-end.pos[1]),0,1)):q;
     // A kicking foot keeps its floor pitch until it is clear of the floor (3 cm), so it doesn't rock and creep on its heel.
     if(kickPhase!==null)pitchDone=kickPhase*(f.pos[1]<=GROUNDED&&u<drive?phase((pos[1]-f.pos[1])/.06):1);
     state.feet[side]={pos,yaw:fyaw,pitch:mix(f.pitch||0,end.pitch||0,pitchDone)};
    }
    // A front kick turns its knee forward along the kick early in the lift, while the leg is still almost straight, and
    // lets it go as the foot lands.
    const frontKick=k=>!!k&&/^((jump-)?front-kick|knee-strike)$/.test(k.type),prev=plans[index-1];state.kneeUp={};
    for(const side of sides){
     const lift0=supportStep?drive*.5:0,lifting=frontKick(p.kick)&&side===p.moving?phase(u,lift0,lift0+.6*(drive-lift0)):0,landing=frontKick(prev?.kick)&&side===prev.moving&&!p.returning?1-phase(u,.38,impact):0;
     if(lifting>0||landing>0)state.kneeUp[side]=lifting>=landing?{w:lifting,yaw:p.kickYaw??p.after.yaw}:{w:landing,yaw:prev.kickYaw??prev.after.yaw};
    }
  }
  if(p.footStages){const mid=scale(add(state.feet.left.pos,state.feet.right.pos),.5),startOffset=sub(a.pelvis,scale(add(a.feet.left.pos,a.feet.right.pos),.5)),endOffset=sub(b.pelvis,scale(add(b.feet.left.pos,b.feet.right.pos),.5));for(const c of [0,2])state.pelvis[c]=mid[c]+mix(startOffset[c],endOffset[c],q);}
  if(p.returning){state.pelvis[0]=mix(a.pelvis[0],(state.feet.left.pos[0]+state.feet.right.pos[0])/2,q);state.pelvis[2]=mix(a.pelvis[2],(state.feet.left.pos[2]+state.feet.right.pos[2])/2,q);}
  if(p.kick?.type.startsWith('jump-')||p.kick?.airborne||p.entry?.footAction==='jump-back'||p.entry?.travel==='hop'&&!p.kick){const lift=.15*arc(q);state.pelvis[1]+=lift;for(const s of sides)state.feet[s].pos[1]+=lift;}
  const mid=chamberOf(p),prepare=deliberate?.4:drive,arms=p.kick?.keepHands?{hands:structuredClone(a.hands),open:{...a.open},roll:{...a.roll},shape:{...a.shape},elbow:{...(a.elbow||{})}}:p.returning?mixArms(a,b,q):u<prepare?mixArms(a,mid,phase(u,0,prepare)):mixArms(mid,b,phase(u,prepare,impact));
  // The elbow aim blends once over the whole movement (start to target, not via the chamber), so the elbow turns once.
  if(!p.kick?.keepHands&&!p.returning)arms.elbow=Object.fromEntries(sides.map(v=>[v,mixAim(a.elbow?.[v]??{d:defaultAim(a.hands[v],sign(v)),w:1},b.elbow?.[v]??{d:defaultAim(b.hands[v],sign(v)),w:1},phase(u,0,impact))]));
  // In a turn the eyes lead: the head turns toward the new direction early (it is there by 55% of the way to the
  // strike, the body by the strike), as far as the neck turns, and the body catches up. It is 0 at both ends, so every
  // held pose is unchanged. A land-then-turn plan (its turn starts late, after the landing) keeps the head with the body.
  if(!legacy&&!p.returning&&Math.abs(p.dyaw)>=45&&!(p.footStages&&stagePlan(p).turnFrom)){
   const lead=phase(u,0,impact*.55)-q;
   state.headYaw=clamp((state.headYaw||0)+p.dyaw*lead,-65,65);
  }
  Object.assign(state,arms);return state;
 }
 // Rotation-minimizing joint planes are prepared on the same deterministic
 // timeline. They follow the previous anatomical plane through side kicks
 // and overhead/cross-body paths, rather than switching poles at a threshold.
 const frameRate=90;
 function buildPlanes(scales=[]){const table=[],aims=[];let previous=null;
  for(let n=0;n<=Math.ceil(DURATION*frameRate);n++){const t=Math.min(DURATION,n/frameRate),scale=scales[indexAtTime(t)]||1,p=solve(stateAtTime(t,scale,true),t,previous,true);table.push(p._planes);aims.push(p._aims);previous=p._planes;}
  swivelToAims(table,aims,scales);
  swivelKnees(table,scales);
  return table;
 }
 /* Each leg's knee plane swivels about the hip-to-ankle line, relative to the transported bend, so that at the held moment
    of every movement a planted leg's knee bends over its own toes (the way its foot points). Without this the carried
    plane drifted round the leg over a lesson's many turns, and stances were held with knees pointing across their feet.
    Like the elbows' swivel it eases (minimum jerk) over the whole movement and stays put through every hold, the short
    way. A leg in the air at the held moment (a kick, a crane or bending-ready stance) eases back to the carried plane
    itself, which is how those kicks were drawn and approved (the front kick's own aim, kneeUp, is applied on top). */
 function swivelKnees(table,scales=[]){
  const N=table.length,frameAt=t=>Math.min(N-1,Math.max(0,Math.round(t*frameRate)));
  const unwrap=(v,from)=>{while(v-from>Math.PI)v-=2*Math.PI;while(from-v>Math.PI)v+=2*Math.PI;return v;};
  const heldStates=plans.map((p,i)=>stateAtTime(i===0?0:p.at,scales[i]||1,true));
  for(const side of sides){
   const key=side+'-leg',target=i=>{
    const s=heldStates[i],f=s.feet[side];if(f.pos[1]>GROUNDED+.02)return 0;   // in the air (a kick, a raised foot): the carried plane
    const {direction,bend}=table[frameAt(i===0?0:plans[i].at)][key],toes=rotY([0,0,1],(f.yaw??s.yaw)-s.yaw);
    const d=sub(toes,scale(direction,dot(toes,direction))),l=Math.hypot(...d);return l<.3?null:signedAngle(bend,scale(d,1/l),direction);
   };
   let phi=target(0)??0;const held=[phi];
   for(let i=1;i<plans.length;i++){let v=target(i);v=v===null?phi:unwrap(v,phi);held.push(v);phi=v;}
   for(let n=0;n<N;n++){
    const t=Math.min(DURATION,n/frameRate),i=indexAtTime(t),p=plans[i];
    const f=i===0||t>=p.at?held[i]:held[i-1]+(held[i]-held[i-1])*minimumJerk(clamp((t-p.start)/(p.at-p.start),0,1));
    const {direction,bend}=table[n][key],c=Math.cos(f),sn=Math.sin(f);
    table[n][key]={direction,bend:norm(add(add(scale(bend,c),scale(cross(direction,bend),sn)),scale(direction,dot(direction,bend)*(1-c))))};
   }
  }
 }
 /* Each arm's elbow swivels about the shoulder-to-wrist line, relative to the transported bend, to the place its technique
    sets (its elbow aim) by the held moment of every movement: the swivel eases (minimum jerk) over the whole movement and
    stays put through every hold, so a held pose never drifts and the turn is spread over the time the arm moves. It is
    unwrapped from the previous movement's, so the elbow always swivels the short way. An aim nearly along the arm sets
    no swivel (the elbow keeps its place). A fist drawn back to the hip on its way to the technique (a punch's chamber)
    is a key too: there the elbow is behind the body, so the fist lies along the hip instead of pointing into it. */
 function swivelToAims(table,aims,scales=[]){
  const N=table.length,frameAt=t=>Math.min(N-1,Math.max(0,Math.round(t*frameRate)));
  const chambers=plans.map((p,i)=>{
   if(i===0||p.kick?.keepHands||p.returning)return null;
   const deliberate=isDeliberate(p),impact=deliberate?1:IMPACT,prepare=deliberate?.4:driveStart(p.duration,scales[i]||1,!!p.kick,impact),t=p.start+prepare*p.duration;
   return t>p.start&&t<p.at?{t,hands:chamberOf(p).hands}:null;
  });
  const unwrap=(v,from)=>{while(v-from>Math.PI)v-=2*Math.PI;while(from-v>Math.PI)v+=2*Math.PI;return v;};
  for(const side of sides){
   const key=side+'-arm',angle=(n,aim)=>{const {direction,bend}=table[n][key];let d=sub(aim,scale(direction,dot(aim,direction)));const l=Math.hypot(...d);return l<.3?null:signedAngle(bend,scale(d,1/l),direction);};
   const target=n=>aims[n][side]?angle(n,aims[n][side].d):null;
   let phi=target(0)??0;const held=[phi],via=[null];
   for(let i=1;i<plans.length;i++){
    const c=chambers[i],h=c?.hands[side];let m=h&&h[1]<.16&&h[2]<.15?angle(frameAt(c.t),defaultAim(h,sign(side))):null;
    if(m!==null)m=unwrap(m,phi);
    let v=target(frameAt(plans[i].at));if(v===null)v=m??phi;v=unwrap(v,m??phi);
    via.push(m===null?null:{t:c.t,phi:m});held.push(v);phi=v;
   }
   for(let n=0;n<N;n++){
    const t=Math.min(DURATION,n/frameRate),i=indexAtTime(t),p=plans[i],k=via[i];
    const f=i===0||t>=p.at?held[i]:!k?held[i-1]+(held[i]-held[i-1])*minimumJerk(clamp((t-p.start)/(p.at-p.start),0,1))
     :t<k.t?held[i-1]+(k.phi-held[i-1])*minimumJerk(clamp((t-p.start)/(k.t-p.start),0,1)):k.phi+(held[i]-k.phi)*minimumJerk(clamp((t-k.t)/(p.at-k.t),0,1));
    const {direction,bend}=table[n][key],c=Math.cos(f),sn=Math.sin(f);
    table[n][key]={direction,bend:norm(add(add(scale(bend,c),scale(cross(direction,bend),sn)),scale(direction,dot(direction,bend)*(1-c))))};
   }
  }
 }
 const frames=buildPlanes();
 function planeAt(t,table=frames){
  const x=clamp(t,0,DURATION)*frameRate,i=Math.floor(x),u=x-i,result={};
  for(const key of Object.keys(table[0])){
   const a=table[Math.max(0,i-1)][key].bend,b=table[Math.min(i,table.length-1)][key].bend,c=table[Math.min(i+1,table.length-1)][key].bend,d=table[Math.min(i+2,table.length-1)][key].bend;
   result[key]={bend:norm(b.map((v,j)=>.5*((2*v)+(-a[j]+c[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(-a[j]+3*v-3*c[j]+d[j])*u*u*u)))};
  }
  return result;
 }
 function poseAtTime(t,{durationScale=1}={}){return solve(stateAtTime(t,durationScale),t,planeAt(t));}
 function narrationSampler(scales){const calibrated=buildPlanes(scales);return(t,{durationScale=1}={})=>solve(stateAtTime(t,durationScale),t,planeAt(t,calibrated));}
 const LESSON={id:form.id,officialMovements:form.movementCount??form.sequence.length,poseCount:POSES.length,mappingStatus:'draft',review:{status:'pending',reviewer:null,reviewedOn:null,openQuestions:[`Reference: ${form.referenceLabel||'the sources linked below'}.`,...(form.unresolved||[]),...(form.corrections||[]).map(c=>`Reference interpretation at count ${c.n}: ${c.chosen}`),...form.sequence.filter(e=>e.footworkVariant).map(e=>`Count ${e.n}: ${e.footworkVariant}`),'The modeled stance depths, hand shapes, paths, timing and closing transition need instructor review.','Belt mappings and teaching conventions vary by school.']}};
 return {POSES,LESSON,CHAPTERS,DURATION,indexAtTime,poseAtTime,referencePlans:plans,narrationSampler,poseAtIndex:i=>poseAtTime(CHAPTERS[clamp(Math.trunc(i),0,CHAPTERS.length-1)].at)};
}
