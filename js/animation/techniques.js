/* Where the hands go in every technique, by tradition: the held place of each wrist, which way its palm faces, where its
   elbow is, which hand shape it takes, and where it draws back to first. The places follow the sources named in
   docs/IMPROVEMENTS-2026-11-18.md (22 December), turned into this avatar's measures; sources speak in fists, hand-spans and
   body landmarks, so the meters are a conversion.

   Places are in the technique's own frame: x toward the side of the hand that does it, y up from the pelvis, z the way the
   technique goes, from the middle of the body. Landmarks on this avatar: belt .05, solar plexus .27, shoulder .455, chin
   .585, upper lip .655, eyes .70. A hand marked `body` is placed in the chest's own frame instead (a fist at the hip, a
   guarding hand). `palm` is the way the palm faces with the wrist straight; `bend` then bends the wrist back. */
import {BODY,clamp,add,sub,scale,norm,dot,rotY,solveTwoBone,softArmTarget} from './motion-math.js';
import {ARM_SLACK,armJoints,armsMeet,clearElbow,drawnArm,shoulderOf} from './arm-motion.js';
import {CHAMBER,clearOfTorso} from './torso.js';
const sides=['left','right'],sign=s=>s==='left'?1:-1,other=s=>s==='left'?'right':'left',RAD=Math.PI/180;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const UP=[0,1,0],DOWN=[0,-1,0],IN=[-1,0,0],OUT=[1,0,0],FRONT=[0,0,1],BACK=[0,0,-1];

/* ── the forearm's turn ── A palm direction becomes the forearm's roll. In the elbow's own frame the palm can turn from facing
   the thumb-up middle (0) to fully up (90) or down (-90); at roll 0 this avatar's hand is REST degrees turned down. */
const REST={left:-22.3,right:-21.1};
function rollFor(side,wrist,aim,palm,most=112){
 const sh=shoulderOf(side),t=softArmTarget(sh,wrist,BODY.upperArm,BODY.forearm,ARM_SLACK),e=solveTwoBone(sh,t,BODY.upperArm,BODY.forearm,add(sh,scale(norm(aim),.6))).joint;
 const lo=norm(sub(t,e)),n=norm(cross(sub(e,sh),lo)),z=cross(n,lo),a=dot(palm,n)*sign(side),b=dot(palm,z);
 if(Math.hypot(a,b)<.2)return 0;
 return -sign(side)*(clamp(Math.atan2(b,a)/RAD,-most,most)-REST[side]);
}
/* An elbow's direction from the middle of the line from shoulder to wrist. */
const aimAt=(side,wrist,elbow)=>{const sh=shoulderOf(side);return norm(sub(elbow,scale(add(sh,wrist),.5)));};
/* Elbow directions that many techniques share (chest frame, x to the arm's own side). */
export const AIM={down:[.12,-1,.05],inside:[.25,-.75,.6],high:[.9,.4,.2],low:[.7,-.1,-.3],out:[1,-.1,0],straight:[.45,-.88,.15],hip:[.25,-.55,-.8],guard:[.45,-.85,.25],wound:[.12,-.45,.88],front:[-.25,.15,1]};

/* ── shared hands ── */
const HIP={body:true,at:[CHAMBER[0],CHAMBER[1],CHAMBER[2]],palm:UP,aim:'hip'};                       // a fist at the hip, palm up
const HIP_HIGH={...HIP,at:[CHAMBER[0],CHAMBER[1]+.035,CHAMBER[2]]};                                     // the ITF's and the ATA's, just above the belt
const GUARD_KNIFE={body:true,at:[.0,.27,.27],palm:UP,aim:'guard',open:'knife'};                     // the other knife-hand, palm up before the solar plexus
const GUARD_FIST={body:true,at:[-.01,.30,.25],palm:UP,aim:'guard'};
const under=(by,o={})=>({under:by,palm:UP,aim:'out',...o});                                           // a fist supporting at the working elbow
const support=(fist,palm=[0,.966,-.26],slope=0)=>({fist,palm,slope});                                  // a supporting fist in front of the body (`across`), palm up, tipped 15° to the body as the forearm's turn runs out
const FACE=[.04,.78,.215],FACE_PALM=[0,-.25,1];                                                         // a high block: on the middle line, a fist from the forehead
const LOW=[.13,-.02,.39],LOW_PALM=[-.75,-.15,-.65];

/* ── wind-ups ── each hand's place on the way, before it goes out. `over`: the working arm crosses above and nearer the body;
   `under`: below and further out. */
const ELBOW={me:{body:true,at:[-.10,.31,.33],palm:UP,aim:'wound'},other:{body:true,at:[.01,.43,.22],palm:DOWN,aim:'guard'}};
const UNDER={...ELBOW,me:{...ELBOW.me,palm:DOWN}};
const W={
 punch:{me:HIP,other:{at:[-.04,.28,.42],palm:DOWN,aim:'guard',reach:true}},
 punchHigh:{me:HIP,other:{at:[-.04,.47,.42],palm:DOWN,aim:'guard',reach:true}},   // (the hand that draws back waits higher too)
 over:{me:{body:true,at:[-.10,.435,.185],palm:[.3,.3,-.9],aim:'wound'},other:{body:true,at:[-.055,.26,.357],palm:DOWN,aim:'guard'}},
 under:UNDER,
 // The Kukkiwon's own, from the scoring guidelines: an outward block starts palm up by the other arm's elbow, a double knife-hand block
 // palm up over the waist with the other hand back at shoulder height, a front backfist under the other arm's armpit.
 elbow:ELBOW,
 low:{me:{body:true,at:[-.115,.465,.18],palm:[.2,.3,-.9],aim:'wound'},other:{body:true,at:[-.05,.12,.40],palm:DOWN,aim:'guard'}},
 lowItf:{me:{body:true,at:[-.10,.365,.24],palm:[.2,.3,-.9],aim:'wound'},other:{body:true,at:[-.035,.25,.365],palm:DOWN,aim:'guard'}},
 high:{me:{body:true,at:[-.07,.08,.29],palm:[0,1,-.2],aim:'wound'},other:{body:true,at:[-.05,.38,.35],palm:DOWN,aim:'guard'}},
 inward:{me:{body:true,at:[.33,.50,.10],palm:FRONT,aim:[.8,-.5,.1]},other:{body:true,at:[-.02,.30,.42],palm:DOWN,aim:'guard'}},
 open:{me:{body:true,at:[.54,.53,.06],palm:FRONT,aim:[.2,-1,-.1]},other:{body:true,at:[-.02,.30,.42],palm:DOWN,aim:'guard'}},   // (the Kukkiwon's: the chest open, the elbow down and bent square)
 inwardOpen:{me:{body:true,at:[.34,.56,.10],palm:[-.2,.3,.9],aim:[.9,-.4,.1]},other:{body:true,at:[-.02,.36,.40],palm:DOWN,aim:'guard'}},
 back:{me:{body:true,at:[-.13,.44,.21],palm:[0,.7,-.7],aim:'wound'},other:{body:true,at:[-.38,.42,-.02],palm:DOWN,aim:[-.6,-.6,-.4]}},   // both hands swing back together
 overhead:{me:{at:[.10,.86,.12],palm:[-.2,-.2,.95],aim:'high'},other:{body:true,at:[-.10,.36,.28],palm:DOWN,aim:'guard'}},   // the low block that comes round over the head
 thrust:{me:HIP,other:{at:[-.06,.16,.36],palm:DOWN,aim:'guard'}},   // the supporting hand waits under the line of the thrust
 both:{both:HIP},
 // The Kukkiwon forms' ways, from the Korean rules of 2026, pp. 41 to 47 (`via`: where a hand passes half way out).
 // A high block goes up close before the chest and the mouth, the fist before the elbow, at most a fist from the body. The fist drawn back passes far
 // enough out in front, its elbow low, for the block to come up behind the hanging sleeve; an open hand is longer and passes a little farther to its own side.
 highNear:{me:{body:true,at:[-.037,.11,.23],palm:[0,1,-.2],aim:'wound'},other:{body:true,at:[-.027,.356,.407],palm:DOWN,aim:'guard'},via:{me:{body:true,at:[.085,.418,.197],palm:BACK,aim:[.78,-.345,1.035]},other:{body:true,at:[-.078,.31,.385],palm:DOWN,aim:[-.86,-.565,-.035]}}},
 highNearOpen:{me:{body:true,at:[-.04,.087,.233],palm:[0,1,-.2],aim:'wound'},other:{body:true,at:[-.04,.366,.41],palm:DOWN,aim:'guard'},via:{me:{body:true,at:[.137,.405,.18],palm:BACK,aim:[1.2,-.4,1.06]},other:{body:true,at:[-.105,.25,.42],palm:DOWN,aim:[-1,-.53,-.08]}}},
 // An outward block passes in a slight curve, the tip of the fist or of the fingers as high as the upper lip.
 elbowUp:{...ELBOW,via:{me:{at:[.05,.56,.31],palm:BACK,aim:'down'}}},
 underUp:{...UNDER,via:{me:{at:[.05,.56,.31],palm:BACK,aim:'down'}}},
 elbowUpOpen:{...ELBOW,via:{me:{at:[.05,.50,.31],palm:BACK,aim:'down'}}},
 waistUp:{me:{body:true,at:[-.04,.13,.28],palm:UP,aim:'wound'},other:{body:true,at:[-.38,.42,-.02],palm:DOWN,aim:[-.6,-.6,-.4]},via:{me:{at:[.02,.50,.30],palm:BACK,aim:'down'}}},
 // The fist that is drawn back is stretched out along the line of the punch first; a high punch's elbow keeps to the side of the body.
 punchOut:{me:HIP,other:{at:[0,.31,.53],palm:DOWN,aim:'straight',reach:true,line:true}},
 punchOutHigh:{me:HIP,other:{at:[0,.60,.535],palm:DOWN,aim:'straight',reach:true,line:true},via:{me:{body:true,at:[.25,.27,.31],palm:IN,aim:[.25,-.9,.2]}}},
 // A backfist comes up inside the arm that is drawn back, between it and the chest.
 inside:{me:{body:true,at:[-.105,.25,.226],palm:DOWN,aim:'wound'},other:{body:true,at:[-.005,.40,.304],palm:DOWN,aim:[-1.115,-.265,.02]},via:{me:{body:true,at:[.087,.42,.219],palm:BACK,aim:[.385,-.88,.94]},other:{body:true,at:[-.115,.348,.368],palm:DOWN,aim:[-.475,-.62,.045]}}},
 // An elbow strike comes round to the front level with its fist: neither the fist first nor up from below.
 elbowRound:{me:HIP,other:{at:[-.04,.28,.42],palm:DOWN,aim:'guard',reach:true},via:{me:{body:true,at:[.20,.36,.24],palm:DOWN,aim:[1,-.2,.2]}}},
 // The palm presses down from the height of the chest while the fingertips go straight out over it: the pressing hand goes round in front, out of their way.
 // (`pressed`: the same press as a technique of its own, seen from the other side.)
 pressed:{me:{at:[-.04,.36,.39],palm:DOWN,aim:'guard'},other:HIP,via:{me:{at:[.15,.19,.46],palm:DOWN,aim:[1.1,-1,-.3]}}},
 press:{me:HIP,other:{at:[.04,.36,.39],palm:DOWN,aim:'guard'},via:{me:{straight:.025,palm:IN,aim:[.65,-1.35,-.3]},other:{at:[-.15,.19,.46],palm:DOWN,aim:[-1.1,-1,-.3]}}},
 // Crossed at the wrists, one arm a sleeve's thickness in front of the other.
 crossed:{me:{at:[-.01,.396,.214],palm:BACK,aim:[.5,-.8,0]},other:{at:[-.033,.416,.373],palm:BACK,aim:[-.5,-.85,.1]}},
 // The same crossing for an opening block, named from the outer arm: that is the one on the side of the moving foot (openedBy).
 opening:{me:{at:[.033,.416,.373],palm:BACK,aim:[.5,-.85,.1]},other:{at:[.01,.396,.214],palm:BACK,aim:[-.5,-.8,0]}},
 // Before both elbows strike to the sides the forearms lie level across the chest, the one on the side the performer goes to underneath.
 level:{me:{body:true,at:[-.07,.245,.30],palm:DOWN,aim:[1,-.1,.3]},other:{body:true,at:[-.07,.375,.27],palm:DOWN,aim:[-1,.1,.3]}},
 // The small hinge: both fists at the hip of the rear foot, the front hand's across the body.
 hinge:{me:{body:true,at:[-.11,.17,.22],palm:[-.1,0,-1],aim:[.8,-.35,.6]},other:HIP},
 // The same hip, both hands open and already crossed, the front foot's arm underneath as it stays: Sipjin's low cross block starts there (Korean rules of 2026, p. 63).
 hipCross:{me:{body:true,at:[-.16,.05,.28],palm:[-.5,-.7,-.5],aim:'low',open:'knife'},other:{body:true,at:[-.10,.15,.305],palm:[.5,-.7,-.5],aim:'hip',open:'knife'}},
 // Both hands before the trunk on the other side, the palm already under the blocking wrist: they go out together.
 together:{me:{body:true,at:[-.08,.25,.33],palm:BACK,aim:'wound'},other:{body:true,at:[-.12,.15,.23],palm:UP,aim:'guard',open:'palm'}},
 belly:{me:{at:[.06,.17,.24],palm:BACK,aim:[.7,-.6,-.2]},other:{at:[-.08,.075,.365],palm:BACK,aim:[-.6,-.7,0]}},
 bellyOpening:{me:{at:[.08,.075,.365],palm:BACK,aim:[.6,-.7,0]},other:{at:[-.06,.17,.24],palm:BACK,aim:[-.7,-.6,-.2]}},
};

/* ── the techniques ── name: (action, context) → {me, other, both, wind, coil, at which chest turn}. Anything left out falls back:
   the other hand to its hip, the wind-up to the technique's family. `drive`: a rear-hand technique turns that shoulder this
   far forward (degrees). `level`: how much of the shoulder's own move forward or back the hand follows (a hand placed from
   the body's middle line or the face follows less). */
const itf=c=>c.tradition==='itf',ata=c=>c.tradition==='ata',wt=c=>!itf(c)&&!ata(c),is=(a,h)=>(a.height||a.level)===h;
const T={
 'low-block':(a,c)=>({me:{at:itf(c)?[.14,-.02,.42]:LOW,palm:LOW_PALM,aim:'low'},wind:itf(c)?W.lowItf:W.low}),
 'high-block':(a,c)=>({me:{at:FACE,palm:FACE_PALM,aim:'high',level:.35},wind:wt(c)?W.highNear:W.high}),
 'inside-block':(a,c)=>({me:{at:[.01,.39,.385],palm:[0,.1,-1],aim:'inside'},wind:wt(c)?W.open:W.inward,inward:true}),
 'outside-block':(a,c)=>a.edge==='inner'?{me:{at:[.21,.39,.395],palm:[.1,.45,-.88],aim:'down'},wind:wt(c)?W.underUp:W.under}:itf(c)?{me:{at:[.15,.59,.40],palm:[-.2,-.45,.87],aim:'down'},wind:W.over}
   :{me:{at:ata(c)&&is(a,'high')?[.20,.54,.38]:[.22,.385,.395],palm:[-.1,-.45,.88],aim:'down'},wind:wt(c)?W.elbowUp:W.under},
 'outside-high-block':()=>({me:{at:[.21,.55,.39],palm:[-.1,-.4,.9],aim:'down'},wind:W.elbowUp}),
 'inner-forearm-outward-block':(a,c)=>c.side?{me:{at:[.44,.55,.14],palm:[.2,.1,-1],aim:[.2,-1,.1],chest:true},wind:W.under}
   :{me:{at:itf(c)?[.14,.40,.48]:[.22,.385,.395],palm:[.1,.5,-.86],aim:'down'},wind:W.under},
 'forearm-guarding-block':()=>({me:{at:[.15,.39,.46],palm:[-.15,-.6,.78],aim:'down'},other:GUARD_FIST,wind:W.back}),
 'knifehand-block':(a,c)=>({me:{at:itf(c)?[.14,.35,.47]:[.21,.34,.44],palm:[-.1,-.45,.88],aim:'down',open:'knife'},other:a.guarding?GUARD_KNIFE:HIP,wind:a.guarding?W.back:wt(c)?W.elbowUpOpen:W.over}),
 'double-knifehand-block':(a,c)=>({me:{at:ata(c)?[.20,.52,.40]:[.20,.34,.45],palm:[-.1,-.45,.88],aim:'down',open:'knife'},other:GUARD_KNIFE,wind:wt(c)?W.waistUp:W.back}),
 'twin-knifehand-block':()=>({me:{at:[.14,.37,.47],palm:[-.1,-.45,.88],aim:'down',open:'knife'},other:{at:[-.04,.81,.27],palm:FACE_PALM,aim:'high',open:'knife',level:.3},wind:twin}),
 'double-knifehand-low-block':a=>({me:{at:[.14,.03,.44],palm:[-.35,-.8,-.4],aim:'low',open:'knife'},other:GUARD_KNIFE,wind:a.path==='overhead'?W.overhead:W.back}),
 'knifehand-low-block':a=>({me:{at:[.14,.03,.44],palm:[-.35,-.8,-.4],aim:'low',open:'knife'},other:a.assisted?GUARD_KNIFE:HIP,wind:a.assisted?W.back:W.low}),
 'knifehand-high-block':(a,c)=>a.detail==='twisting'?{me:{at:[.18,.50,.43],palm:[-.1,-.2,1],aim:'down',open:'knife'},drive:45,wind:W.elbow,inward:true}   // (the arms cross first; the trunk still winds up the other way and twists into it)
   :{me:{at:FACE,palm:FACE_PALM,aim:'high',open:'knife',level:.35},wind:wt(c)?W.highNearOpen:W.high},
 'inside-knifehand-block':()=>({me:{at:[.01,.38,.385],palm:[0,.5,-.86],aim:'inside',open:'knife'},wind:W.inwardOpen,inward:true}),
 'reverse-knifehand-block':()=>({me:{at:[.14,.35,.46],palm:[.1,.6,-.8],aim:'down',open:'ridge'},wind:W.under}),
 'hooking-block':()=>({me:{at:[.17,.44,.60],palm:[0,-.8,.6],aim:'straight',open:'knife'},drive:25,wind:{me:{at:[-.08,.28,.30],palm:DOWN,aim:'wound'},other:{at:[.0,.18,.34],palm:UP,aim:'guard'}}}),
 'circular-block':()=>({me:{at:[.16,.41,.49],palm:[.1,.5,-.86],aim:'down'},drive:25,wind:{me:{at:[-.08,.00,.37],palm:DOWN,aim:'low'},other:{at:[.02,.09,.25],palm:DOWN,aim:'guard'}}}),
 'upward-palm-block':()=>({me:{at:[.08,.25,.46],palm:UP,aim:[.5,-.85,0],open:'palm'},wind:{me:{at:[.18,-.02,.32],palm:[-.5,.3,-.8],aim:'low'},other:{at:[-.02,.30,.36],palm:DOWN,aim:'guard'}}}),
 'pressing-block':()=>({me:{at:[.18,.03,.37],palm:DOWN,aim:'low',open:'palm'},other:{at:[-.11,.29,.38],palm:UP,aim:'guard',open:'palm'},square:true,
   wind:{me:{at:[.18,.44,.34],palm:IN,aim:'guard',open:'palm'},other:{at:[-.12,.06,.36],palm:IN,aim:'low',open:'palm'}}}),
 'palm-block':(a,c)=>is(a,'downward')?a.under==='elbow'?{me:{at:[-.04,.225,.28],palm:DOWN,aim:'out',open:'palm'},wind:wt(c)?W.pressed:{me:{at:[.06,.20,.36],palm:DOWN,aim:'guard',open:'palm'},other:HIP}}   // (pressed down on the way in: the thrust passes over it)
   :{me:{at:[.05,.27,.36],palm:DOWN,aim:'out',open:'palm'},wind:W.inwardOpen}
   :{me:{at:[.06,.22,.42],palm:[.33,-.93,.18],bend:58,aim:'down',open:'palm'},other:a.assisted?under([-.04,-.07,.02],{palm:DOWN}):HIP,wind:W.inwardOpen,inward:true},
 // The wrist turns the attack aside: from the front the hand comes round before the chest, the elbow out, then goes out again, turning over, and takes hold.
 'knifehand-turnover-grab':()=>({me:{at:[.16,.40,.45],palm:[.35,-.8,.45],aim:'down',open:'palm',grip:.6},wind:{me:{body:true,at:[-.05,.27,.24],palm:[0,-.85,-.5],aim:[.8,-.25,.5],open:'knife'},other:HIP}}),
 'palm-strike':()=>({me:{at:[.04,.55,.53],palm:[-.82,-.48,.3],bend:62,aim:[-.1,-1,0],open:'palm'},wind:W.punch}),
 'low-side-block':()=>({me:{at:[.45,.02,.03],palm:[-1,-.1,.1],aim:[.2,.3,-1],chest:true},wind:W.low}),
 'knifehand-side-block':(a,c)=>c.side?{me:{at:[.565,.345,.16],palm:[.45,-.4,.8],aim:[.1,-1,.1],open:'knife',chest:true},wind:W.elbow}:{me:{at:[.21,.34,.44],palm:[-.1,-.45,.88],aim:'down',open:'knife'},wind:W.elbow},

 'middle-punch':(a,c)=>({me:{at:itf(c)?[.02,.43,.56]:[.02,.31,.53],palm:DOWN,aim:'straight'},wind:wt(c)&&!c.slides?W.punchOut:W.punch,punch:true}),   // (slides: the punch that belongs to the block before it. That arm is not stretched out first: Korean rules of 2026, p. 46)
 'high-punch':(a,c)=>({me:{at:itf(c)?[.02,.67,.51]:[.02,.60,.535],palm:DOWN,aim:'straight'},wind:wt(c)?W.punchOutHigh:W.punchHigh,punch:true}),
 'side-punch':(a,c)=>c.side?{me:{at:[.745,.31,.03],palm:DOWN,aim:[0,-1,-.15],chest:true},wind:{me:HIP,other:{body:true,at:[-.16,.30,.34],palm:DOWN,aim:'guard',reach:true}},punch:true}:{me:{at:[.02,.31,.52],palm:DOWN,aim:'straight'},wind:W.punch,punch:true},
 'measuring-punch':()=>({me:{at:[.19,.45,.565],palm:DOWN,aim:'straight'},wind:{me:{at:[-.10,.16,.28],palm:[.2,.3,-.9],aim:'wound'},other:'stay'}}),
 'angle-punch':()=>({me:{at:[.03,.42,.29],palm:DOWN,aim:[.8,.1,.75]},wind:{me:{at:[.26,.40,.06],palm:DOWN,aim:[1,-.2,-.5]},other:{at:[-.04,.40,.38],palm:DOWN,aim:'guard'}},punch:true}),
 'twin-vertical-punch':()=>({both:{at:[.105,.60,.50],palm:[-1,-.35,0],aim:'down'},wind:{both:{body:true,at:[.31,.36,.12],palm:UP,aim:[.8,-.6,-.2]}},square:true}),
 'double-uppercut':(a,c)=>({both:{at:itf(c)?[.17,.18,.37]:[.11,.26,.40],palm:UP,aim:[.5,-.8,-.3]},wind:{both:{body:true,at:[.28,.10,.0],palm:DOWN,aim:'hip'}},square:true}),
 'double-punch':()=>({both:{at:[.13,.31,.50],palm:DOWN,aim:'straight'},wind:W.both,square:true}),
 'pulling-uppercut':(a,c)=>({drive:c.stance==='front'?30:0,me:{at:[.03,.515,.35],palm:[0,.35,-.94],aim:'down'},other:{body:true,at:[.10,.46,.19],palm:[0,-.3,-.95],aim:'guard',follow:true},
   wind:{me:{body:true,at:[.17,.24,.20],palm:DOWN,aim:'guard'},other:{at:[-.05,.44,.42],palm:DOWN,aim:'guard'}}}),
 'fork-punch':(a,c)=>({both:null,fork:true}),
 'diamond-front-punch':()=>({me:{at:[.02,.31,.52],palm:DOWN,aim:'straight'},other:{at:[.05,.80,.27],palm:FACE_PALM,aim:'high',level:.35},wind:{me:HIP,other:{at:[.02,.40,.33],palm:UP,aim:'guard'}},punch:true}),

 'backfist':(a,c)=>c.side?{me:{at:is(a,'middle')?[.56,.32,.16]:[.55,.56,.16],palm:[0,.1,-1],aim:[.1,-1,.1],chest:true},wind:W.under}
   :a.path==='outward'?{me:{at:[.21,.57,.48],palm:[-1,.1,-.1],aim:'down'},wind:W.over}
   :a.mode==='outside'?{me:{at:[.17,.62,.46],palm:[-1,0,-.2],aim:'down'},wind:W.over}
   :{me:{at:itf(c)?[.06,.59,.45]:[.01,.54,.41],palm:[0,.5,-.87],aim:'down'},other:a.assisted?under([-.04,-.07,.02],{palm:DOWN}):HIP,wind:a.assisted?{me:{at:[.06,.30,.30],palm:BACK,aim:'down'},other:'hold'}:wt(c)?W.inside:W.under},
 'assisted-backfist':()=>({me:{at:[.0,.55,.36],palm:[0,.4,-.9],aim:'inside'},other:support([.055,.245,.28]),wind:W.under}),
 'pulling-backfist':()=>({me:{at:[.03,.53,.35],palm:[0,.4,-.9],aim:'down'},other:{at:[.04,.25,.27],palm:DOWN,aim:'out',body:true},wind:{me:{at:[.28,.56,.10],palm:[-1,0,0],aim:'guard'},other:{at:[-.04,.44,.50],palm:DOWN,aim:'straight'}},inward:true}),
 'hammerfist':a=>({me:{at:[.70,.43,.04],palm:a.mode==='outward'?DOWN:[0,0,1],aim:[0,-1,-.1],chest:true},wind:{me:a.mode==='outward'?{at:[-.13,.50,.27],palm:BACK,aim:'wound',chest:true}:{at:[-.12,.72,.22],palm:BACK,aim:'high',chest:true},other:{body:true,at:[-.05,.30,.36],palm:DOWN,aim:'guard'}}}),
 'low-hammerfist':()=>({me:{at:[.1,.1,.35],palm:IN,aim:'low'}}),

 'knifehand-strike':(a,c)=>{const inner=c.rear||a.mode==='inside-neck',mid=is(a,'middle');
   if(c.side)return {me:{at:[itf(c)?.75:.70,mid&&ata(c)?.35:.45,.02],palm:DOWN,aim:[0,-1,-.1],open:'knife',chest:true},wind:W.over};
   return inner?{me:{at:[.02,.47,.46],palm:[0,.75,-.65],aim:'inside',open:'knife'},drive:itf(c)?0:15,wind:W.inwardOpen,inward:true}
    :{me:{at:[.14,mid&&ata(c)?.34:.46,itf(c)||ata(c)?.64:.52],palm:DOWN,aim:'straight',open:'knife'},wind:W.over};},
 'knifehand-inward-strike':a=>({me:{at:[.01,.485,.462],palm:[0,.75,-.65],aim:[.8,-.5,.3],open:'knife'},other:a.otherHand==='opposite-shoulder'?{body:true,at:[.07,.43,.267],palm:[-.33,.23,-1.25],aim:[-2.05,-.6,.52],follow:true}:HIP,wind:{me:{at:[.36,.60,.12],palm:[-.2,.3,.9],aim:[.9,-.4,.1]},other:{body:true,at:[-.36,.58,.14],palm:[.2,.3,.9],aim:[-.9,-.4,.1]}},inward:true}),
 'knifehand-outward-strike':()=>({me:{at:[.14,.46,.64],palm:DOWN,aim:'straight',open:'knife'},wind:W.over}),
 'swallow-strike':()=>({me:{at:[.02,.49,.46],palm:[0,.75,-.65],aim:'inside',open:'knife'},other:{at:[.05,.80,.27],palm:FACE_PALM,aim:'high',open:'knife',level:.35},drive:30,wind:{me:{at:[.34,.56,.10],palm:[-.2,.3,.9],aim:[.9,-.4,.1]},other:{at:[.10,.12,.28],palm:BACK,aim:'wound'}},inward:true}),
 'ridgehand-strike':()=>({me:{at:[-.02,.50,.45],palm:DOWN,aim:'down',open:'ridge'},wind:W.inwardOpen,inward:true}),
 'throat-strike':()=>({me:{at:[.04,.52,.49],palm:[0,-.8,.6],aim:'straight',open:'palm'},wind:W.thrust}),
 'arc-hand-strike':()=>({me:{at:[.04,.50,.50],palm:[0,-.75,.65],bend:14,aim:'straight',open:'palm'},wind:W.thrust}),
 'spearhand':(a,c)=>{const flat=a.orientation==='palm-down',s=itf(c)||ata(c)?{at:[.07,.44,.55]}:{at:[.03,.31,.52]};
   return {me:{...s,palm:flat?DOWN:IN,aim:'straight',open:'spear'},other:flat?HIP:under([-.08,itf(c)||ata(c)?-.105:-.085,-.01],{palm:DOWN,open:'palm',bend:12}),square:itf(c),wind:flat?null:wt(c)?W.press:W.thrust};},
 'low-spearhand':()=>({me:{at:[.06,.03,.42],palm:IN,aim:'low',open:'spear'},wind:W.thrust}),
 'low-upturned-spearhand':()=>({me:{at:[.04,.00,.43],palm:UP,aim:[.6,-.4,-.6],open:'spear'},other:{body:true,at:[.12,.47,.17],palm:[-.2,.2,-.95],aim:'guard',open:'palm',follow:true},
   wind:{me:{at:[.10,.44,.20],palm:DOWN,aim:'guard',open:'spear'},other:{at:[-.02,.16,.36],palm:DOWN,aim:'guard',open:'palm'}}}),
 'knee-break':()=>({me:{at:[.0,.05,.43],palm:[0,-.95,.3],aim:'low',open:'palm'},other:under([-.02,-.11,.06],{open:'palm'}),wind:{me:{at:[.20,.36,.14],palm:DOWN,aim:'guard',open:'palm'},other:{at:[-.04,-.02,.40],palm:UP,aim:'low',open:'palm'}}}),

 'elbow-strike':(a,c)=>a.mode==='rising'?{me:{body:true,at:[.155,.66,.03],palm:[-1,0,0],aim:[-.2,.7,1]},drive:30,wind:{me:HIP,other:{at:[-.04,.28,.40],palm:DOWN,aim:'guard'}},punch:true}
   :a.mode==='side'?{me:{at:[.235,.27,.20],palm:DOWN,aim:[1,-.15,.05],chest:true},other:{body:true,at:[.05,.165,.25],palm:DOWN,bend:62,aim:'guard',open:'palm'},wind:{me:{at:[-.08,.28,.235],palm:DOWN,aim:'wound',chest:true},other:{body:true,at:[-.03,.115,.375],palm:DOWN,aim:'guard',open:'palm'}}}
   // The elbow comes round to the front on the middle line, the fist in front of the other side of the chest, palm down: plain (the
   // other fist at its hip), with the other palm on the fist, or into the open palm waiting in front of it (placed from the elbow).
   :a.assisted?{me:{at:[-.22,.572,.072],palm:DOWN,aim:[0,.55,1]},other:{at:[-.335,.51,.165],palm:[.5,-.1,-.85],aim:'guard',open:'palm'},drive:25,wind:W.elbowRound,punch:true}
   :a.detail==='target'||a.targetHand||itf(c)?{...(itf(c)?{me:{at:[-.068,.489,.133],palm:DOWN,aim:[.078,-.059,1]},other:{under:[-.084,-.003,.024],palm:[-.318,-.373,-1.008],aim:[-.45,-.503,1.171],open:'palm',bend:-10}}:{me:{body:true,at:[-.098,.329,.14],palm:DOWN,aim:[.033,-.446,1]},other:{body:true,under:[-.095,-.033,-.007],palm:[.361,-.259,-.79],aim:[-.329,.075,-.022],open:'palm',bend:7}}),drive:itf(c)?8:25,wind:{me:HIP,other:{at:[-.05,.33,.40],palm:BACK,aim:'guard',open:'palm'}},punch:true}
   :{me:{at:[-.22,.572,.072],palm:DOWN,aim:[0,.55,1]},drive:25,wind:W.elbowRound,punch:true},
 'upward-elbow':()=>({me:{at:[.16,.69,-.075],palm:[-.45,-.89,0],aim:[-.15,.55,.82]},square:true,wind:{me:{...HIP,palm:DOWN},other:{at:[-.04,.26,.40],palm:DOWN,aim:'guard'}},punch:true}),
 'double-side-elbow':()=>({both:{body:true,at:[.235,.345,.19],palm:DOWN,aim:[1,.02,-.05]},wind:W.level,square:true}),

 'assisted-block':(a,c)=>a.otherHand==='chest-center'?{me:{at:[.21,.53,.38],palm:[-.1,-.4,.9],aim:'down'},other:{body:true,at:[-.09,.29,.24],palm:[.2,0,-1],aim:[-.7,-.7,.1]},wind:W.crossed}
   :is(a,'low')?{me:{at:[.12,.04,.43],palm:LOW_PALM,aim:'low'},other:support([.095,.255,.25]),wind:W.back}
   :itf(c)?{me:{at:[.08,.60,.48],palm:[.1,.45,-.88],aim:'down'},other:support([.157,.353,.309],undefined,8),wind:{...W.back,me:{...W.back.me,palm:DOWN}}}
   :{me:{at:[.21,.385,.395],palm:[-.1,-.45,.88],aim:'down'},other:support([.25,.225,.243]),wind:W.back},
 'assisted-inside-block':()=>({me:{at:[.01,.36,.43],palm:[0,.1,-1],aim:'inside'},other:support([.0,.255,.25]),drive:20,wind:{me:W.inward.me,other:'stay'},inward:true}),
 // The open hand lies along the forearm, bent back at its wrist, the fingertips at the blocking wrist; the trunk turns less for it to reach.
 'palm-assisted-outside-block':()=>({half:25,me:{body:true,at:[.22,.385,.49],palm:[.1,.4,-.9],aim:'down'},other:{wristOf:[.02,-.116,-.222],palm:[.78,-.30,-.54],aim:'guard',open:'palm',bend:57},wind:W.together}),
 'assisted-high-side-block':()=>({me:{at:[.37,.67,.06],palm:[-1,0,-.1],aim:[.9,-.35,.1],chest:true},other:support([.08,.30,.28],DOWN),wind:{me:{at:[-.08,.30,.30],palm:DOWN,aim:'wound',chest:true},other:{body:true,at:[-.12,.24,.26],palm:DOWN,aim:'guard'}}}),
 'twin-forearm-block':()=>({me:{at:[.13,.40,.47],palm:[-.15,-.5,.85],aim:'down'},other:{at:[-.04,.81,.27],palm:FACE_PALM,aim:'high',level:.3},wind:twin}),
 'scissor-block':()=>({me:{at:[.20,.385,.40],palm:[.1,.45,-.88],aim:'down'},other:{at:[-.14,.02,.43],palm:[.75,-.15,-.65],aim:'low'},square:true,wind:{me:{at:[-.09,.12,.34],palm:BACK,aim:'wound'},other:{at:[.10,.46,.20],palm:BACK,aim:'wound'}}}),
 'diamond-middle-block':()=>({me:{at:[.21,.385,.395],palm:[.1,.45,-.88],aim:'down'},other:{at:[.05,.80,.27],palm:FACE_PALM,aim:'high',level:.3},wind:{me:{at:[-.08,.32,.34],palm:DOWN,aim:'wound'},other:{at:[.08,.12,.24],palm:BACK,aim:'wound'}}}),
 'u-shape-block':()=>({me:{at:[.02,.13,.36],palm:[0,.15,.98],bend:0,aim:[.6,-.4,-.7],open:'palm'},other:{at:[.0,.77,.33],palm:[0,-.35,.94],aim:'high',open:'palm',level:.5},wind:{me:{body:true,at:[.10,.10,.20],palm:UP,aim:'guard',open:'palm'},other:{body:true,at:[-.28,.12,.02],palm:UP,aim:'hip',open:'palm'}}}),
 'cross-low-block':()=>({crossLow:true,square:true}),'knifehand-cross-low-block':()=>({crossLow:true,open:'knife',wind:W.hipCross,square:true}),
 'x-rising-block':()=>({crossHigh:true,square:true}),
 'opening-block':(a,c)=>({both:{at:[.21,.385,.395],palm:a.edge==='inner'?[.1,.4,-.9]:[-.1,-.45,.88],aim:'down'},wind:W.opening,square:true}),
 'ridgehand-opening-block':()=>({both:{at:[.23,.36,.42],palm:[.1,.35,-.93],aim:'down',open:'ridge'},wind:W.opening,square:true}),
 'wedging-block':()=>({both:{at:[.15,.58,.40],palm:[-.7,-.3,.6],aim:'down'},wind:W.crossed,square:true}),
 'low-opening-block':()=>({both:{at:[.30,-.05,.21],palm:[-.6,0,-.8],aim:'low'},wind:W.opening,square:true}),
 'knifehand-low-opening-block':()=>({both:{at:[.29,-.04,.20],palm:[-.35,-.7,-.6],aim:'low',open:'knife'},wind:W.opening,square:true}),
 'double-low-block':()=>({both:{at:[.24,.0,.30],palm:[-.6,0,-.8],aim:'low'},wind:W.crossed,square:true}),
 'twin-low-block':()=>({both:{at:[.46,.02,.10],palm:[-1,-.1,.1],aim:[.2,.3,-1]},wind:W.crossed,square:true}),
 'mountain-block':a=>a.side==='both'?{both:{body:true,at:[.38,.68,.05],palm:[-1,0,.1],aim:[.95,-.15,.2]},wind:a.mode==='opening'?W.bellyOpening:W.belly,square:true}
   :{me:{body:true,at:[.36,.64,.10],palm:[-1,0,-.1],aim:[.95,-.2,.15]},other:{body:true,at:[-.46,.03,.06],palm:[1,-.1,.1],aim:[-.2,.3,-1]},wind:W.belly},
 'opening-mountain-block':()=>({both:{body:true,at:[.38,.68,.05],palm:[-1,0,.1],aim:[.95,-.15,.2]},wind:W.bellyOpening,square:true}),
 'diamond-block':()=>({me:{body:true,at:[-.04,.80,.25],palm:FACE_PALM,aim:'high'},other:{body:true,at:[-.28,-.05,.12],palm:[1,-.1,.1],aim:[-.2,.3,-1]},wind:{me:{at:[-.08,.10,.24],palm:BACK,aim:'wound'},other:{at:[.08,.46,.30],palm:BACK,aim:'wound'}},square:true}),
 'large-hinge':()=>({me:HIP,other:{body:true,at:[.13,.33,.30],palm:DOWN,aim:[-.6,.15,1]},wind:{me:{at:[-.06,.34,.34],palm:DOWN,aim:'guard'},other:{body:true,at:[-.24,.16,.06],palm:UP,aim:'hip'}},square:true}),
 'diamond-ready':()=>({me:{body:true,at:[.10,.30,.30],palm:UP,aim:'guard'},other:HIP,wind:{me:'stay',other:{at:[-.04,.30,.36],palm:DOWN,aim:'guard'}},square:true}),
 // `starting`: the hands on their way to the hip (they get there with the kick, never before it).
 'small-hinge':a=>a.detail==='starting'?{me:{body:true,at:[.17,.14,.20],palm:[-.3,.6,-.7],aim:'guard'},other:{body:true,at:[.02,.25,.30],palm:[.1,0,-1],aim:[-.8,-.5,.4]},wind:{me:{body:true,at:[.13,.28,.32],palm:BACK,aim:'guard'},other:{body:true,at:[-.08,.31,.34],palm:BACK,aim:'guard'}},square:true}:({me:HIP,other:{body:true,at:[.11,.17,.22],palm:[.1,0,-1],aim:[-.8,-.35,.6]},wind:{me:{body:true,at:[.12,.24,.28],palm:BACK,aim:'guard'},other:{body:true,at:[-.06,.30,.32],palm:BACK,aim:'guard'}},square:true}),
 'bull-block':()=>({both:{at:[.19,.79,.24],palm:[-.2,-.2,1],aim:[.9,.1,.5]},wind:{both:{body:true,at:[.10,.02,.27],palm:UP,aim:'guard'}},square:true}),
 'rock-pushing':()=>({rock:true}),
 'tongmilgi':()=>({both:{at:[.125,.47,.42],palm:[-1,-.1,.15],aim:[-.25,-1,.1],open:'palm'},wind:{me:{body:true,at:[.09,.03,.23],palm:UP,aim:'guard',open:'palm'},other:{body:true,at:[-.09,.12,.28],palm:UP,aim:'guard',open:'palm'}},square:true}),
 'covered-ready':()=>({covered:true,square:true}),
 'ridgehand-guard':()=>({me:{at:[.16,.33,.44],palm:[.1,.6,-.8],aim:'down',open:'ridge'},other:{body:true,at:[-.02,.26,.29],palm:DOWN,aim:'guard',open:'knife'},wind:W.back}),
 'lifting-block':()=>({me:{at:[.02,.30,.31],palm:[0,0,-1],aim:[1,.05,.2]},wind:{me:{at:[-.06,-.02,.32],palm:BACK,aim:'low'},other:{at:[-.04,.32,.36],palm:DOWN,aim:'guard'}}}),
 'wrist-release':(a,c)=>itf(c)?{me:{at:[.16,.29,.42],palm:UP,aim:[.4,-.8,-.4]},wind:{me:'stay',other:{body:true,at:[-.10,.26,.26],palm:DOWN,aim:'guard'}}}
   :{me:{...HIP,palm:DOWN},other:'stay',wind:{me:{at:[.08,.36,.36],palm:OUT,aim:'guard'},other:'stay'}},
 'wrist-turn':()=>({half:25,me:{at:[.16,.37,.43],palm:DOWN,aim:'guard',open:'palm'},other:{wristOf:[-.10,.036,-.13],palm:DOWN,aim:'guard',open:'palm'},wind:{me:'stay',other:'stay'}}),   // the fingertips on the back of the wrist
 'target-grab':(a,c)=>c.side?{me:{body:true,at:[c.dir*-sign(a.side)>0?-.34:.34,.45,.30],palm:[0,-.3,.95],aim:'guard',open:'palm'},wind:{me:{at:[.10,.30,.30],palm:DOWN,aim:'guard',open:'palm'},other:HIP}}:{me:{at:[.10,.40,.46],palm:[0,-.3,.95],aim:'guard',open:'palm'}},
 'target-punch':()=>({target:'punch'}),
 'target-hammerfist':a=>({target:is(a,'low')?'low':'face'}),
 'grasp-chamber':()=>({me:'stay',other:'stay',wind:{me:'stay',other:'stay'},both:null,hold:true}),
};
/* Twin and crossing blocks: the arm on the front leg's side crosses nearer the body, in front of that side of the chest. */
const twin={me:{body:true,at:[.06,.325,.225],palm:BACK,aim:[.5,-.8,0]},other:{body:true,at:[.005,.26,.35],palm:BACK,aim:[-.4,-.9,.1]}};
export const TECHNIQUES=Object.freeze([...Object.keys(T).filter(k=>k!=='low-hammerfist'),'front-kick','side-kick','turning-side-kick','roundhouse-kick','crescent-kick','knee-strike','jump-front-kick','jump-side-kick','double-front-kick','bending-ready','ready']);
export const isKick=a=>a.type.includes('kick')||a.type==='knee-strike';
const hasNoHands=a=>isKick(a)||a.type==='ready'||a.type==='bending-ready';
const sideOf=a=>(a.side==='both'?a.punchSide&&a.type==='diamond-front-punch'?a.punchSide:a.hipSide??a.frontSide??(a.type==='diamond-block'||a.type==='mountain-block'||a.type==='diamond-ready'?a.highSide:undefined)??(a.type==='knee-break'&&a.leadSide?other(a.leadSide):undefined)??a.leadSide:a.type==='diamond-block'&&a.highSide?a.highSide:a.type==='scissor-block'&&a.middleSide?a.middleSide:a.side)==='right'?'right':'left';
/* Which arm is outside when the arms cross before an opening block: the one on the side of the moving foot (the Korean rules of 2026, p. 57, and the
   German cards of 2025, p. 4, give this for every opening block). Where both feet move it is the one that ends in front, as the cards say for
   Koryo's first; on the spot, for Sipjin's low block, the cards name the left. */
const OPENS=a=>/(^|-)opening-(mountain-)?block$/.test(a.type)||a.mode==='opening';
const openedBy=a=>(a.leadSide||a.stepSide)==='right'?'right':'left';
/* The hand a wind-up is told from. (Both elbows to the sides: the arm on the side the performer goes to, where the eyes are. It is the lower one, say the
   German cards, pp. 21 and 23.) */
const windSide=(a,c)=>OPENS(a)?openedBy(a):a.type==='double-side-elbow'&&c.gaze!==undefined?wrap(c.gaze-c.chestYaw)>0?'left':'right':sideOf(a);

/* ── which way the chest faces ── Degrees from the way the stance faces, + to the left. A lead-hand technique keeps the
   stance's own half facing, turned away from the lead side; a rear-hand one turns that shoulder forward (square, or past
   square by `drive`); two hands working together in front square the chest. The ITF's L-, fixed and rear foot stances stay
   half facing whatever the hands do. `half`: a technique's own share of that turn, where the other hand has to reach the working wrist. */
export function chestTurn({actions,lead,half,always,tradition,facing}){
 const away=lead==='right'?1:-1,a=actions.find(x=>!hasNoHands(x));if(!a)return half?away*half:0;
 const side=sideOf(a),spec=specOf(a,{tradition,lead,side:false,rear:lead&&side!==lead,dir:0}),rear=!!lead&&side!==lead;
 if(spec.target==='punch'&&a.heading!==undefined)return Math.sign(wrap(a.heading-facing))*60;   // the upper body turns to the open hand
 if(always&&half)return away*half;
 if(spec.square||spec.both||spec.rock||spec.covered||spec.fork||spec.crossLow||spec.crossHigh)return 0;
 if(rear)return -away*(spec.drive||0);
 return half?away*(spec.half??half):0;
}
const specOf=(a,c)=>{const f=T[a.type];if(!f)throw new Error(`Unsupported technique: ${a.type}`);return f(a,c);};

/* A hand is kept out of the body by the middle of its fist, 9 cm on from the wrist along the forearm, and by the wrist: for an arm
   folded as tightly as an elbow strike's, the fist points back across the chest, not on from the shoulder. */
function clearOfBody(hand,aim,side){
 for(let k=0;k<3;k++){const {wrist,elbow}=solved(side,{pos:hand,aim:norm(aim)}),middle=add(wrist,scale(norm(sub(wrist,elbow)),.09)),push=sub(clearOfTorso(middle),middle);
  hand=clearOfTorso(add(hand,push));if(Math.hypot(...push)<.002)break;}
 return hand;
}
/* The other hand settles beside the working arm, not in it: the smallest shift of its place (up to about 9 cm) that leaves the
   drawn sleeves and hands touching at most. */
const SHIFTS=(()=>{const out=[];for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1]){const l=Math.hypot(x,y,z);if(l)for(const m of [.03,.06,.09])out.push([x*m/l,y*m/l,z*m/l]);}return out;})();
const meeting=state=>{const [L,R]=sides.map(s=>drawnArm(s,armJoints(s,state.hands[s],state.elbow[s].d),state.open[s]));return armsMeet(L,R,.015);};   // up to 1.5 cm is a touch
function settle(state,side,make){
 put(state,side,make(null));let best=meeting(state),pick=null;if(best<.0002)return;
 for(const d of SHIFTS){put(state,side,make(d));const cost=meeting(state)+.06*dot(d,d);if(cost<best-1e-6){best=cost;pick=d;}}
 put(state,side,make(pick));
}
const shifted=(h,d)=>{if(!d||h.fist)return h;const k=h.at?'at':h.under?'under':'wristOf';return {...h,[k]:add(h[k],d)};};
/* A supporting fist: `fist` is where its middle is (9.5 cm on from the wrist, chest frame, x toward the working side), and its forearm lies
   level across the body (or rising `slope` degrees to the fist), as near to the line of the shoulders as the arm's length lets it. */
function across(side,s,fist,slope=0){
 const sh=shoulderOf(side),at=[s*fist[0],fist[1],fist[2]];let best=null;
 for(let d=-35;d<=50;d++){
  const flat=Math.cos(slope*RAD),way=[s*Math.cos(d*RAD)*flat,Math.sin(slope*RAD),Math.sin(d*RAD)*flat],wrist=sub(at,scale(way,.095)),elbow=sub(wrist,scale(way,BODY.forearm)),miss=Math.abs(Math.hypot(...sub(elbow,sh))-BODY.upperArm)+.0004*Math.abs(d);
  if(!best||miss<best.miss)best={miss,wrist,elbow};
 }
 return {pos:best.wrist,aim:aimAt(side,best.wrist,best.elbow)};
}
/* ── placing a hand ── */
function place(h,side,s,c,me){
 const own=sign(side);if(h===HIP){s=own;if(c.tradition==='itf'||c.tradition==='ata')h=HIP_HIGH;}   // a fist at its own hip, whichever side the technique is on
 const at=h.at?[s*h.at[0],h.at[1],h.at[2]]:null,aimed=typeof h.aim==='string'?AIM[h.aim]:h.aim;let pos,palm=[s*h.palm[0],h.palm[1],h.palm[2]],aim;
 if(h.fist){const {pos,aim}=across(side,s,h.fist,h.slope);return {pos,aim,roll:rollFor(side,pos,aim,palm,140),open:0,shape:null,bend:0};}
 if(h.under||h.wristOf){const b=h.under??h.wristOf,from=h.under?me.elbow:me.wrist,turn=h.body?0:c.turn;pos=add(from,rotY([s*b[0],b[1],b[2]],turn));palm=rotY(palm,turn);}
 else if(h.body||h.chest){pos=at;}
 else {const shoulder=shoulderOf(side),ahead=rotY(shoulder,-c.turn)[2]*(h.level??1);pos=rotY([at[0],at[1],at[2]+ahead],c.turn);palm=rotY(palm,c.turn);}
 // Shared elbow directions are given for the arm's own side; a technique's own, toward the working side.
 if(typeof h.aim==='string'){aim=[own*aimed[0],aimed[1],aimed[2]];if(!(h.body||h.chest||h.under))aim=rotY(aim,c.turn);}
 else {aim=[s*aimed[0],aimed[1],aimed[2]];if(!(h.body||h.chest))aim=rotY(aim,c.turn);}
 if(!h.raw){pos=clearOfBody(pos,aim,side);aim=clearElbow(side,pos,norm(aim));}
 return {pos,aim:norm(aim),roll:rollFor(side,pos,aim,palm),open:h.open?h.grip??1:0,shape:h.open||null,bend:h.bend||0};
}
const solved=(side,hand)=>{const sh=shoulderOf(side),t=softArmTarget(sh,hand.pos,BODY.upperArm,BODY.forearm,ARM_SLACK);return {wrist:t,elbow:solveTwoBone(sh,t,BODY.upperArm,BODY.forearm,add(sh,scale(hand.aim,.6))).joint};};
function put(state,side,hand){state.hands[side]=hand.pos;state.roll[side]=hand.roll;state.open[side]=hand.open;state.shape[side]=hand.shape;state.elbow[side]={d:hand.aim,w:1};state.bend[side]=hand.bend;state.set[side]=true;}
const keep=(state,side,from)=>{for(const k of ['hands','roll','open','shape','elbow','bend'])state[k][side]=structuredClone(from?.[k]?.[side]??state[k][side]);state.set[side]=true;};
const blank=()=>({hands:{left:[0,0,0],right:[0,0,0]},open:{left:0,right:0},roll:{left:0,right:0},shape:{left:null,right:null},elbow:{left:null,right:null},bend:{left:0,right:0},set:{}});
/* Special pairs that need both hands worked out together (chest-frame places). */
const PAIRS={
 // The lower X-block: the front foot's arm underneath, the other on top, crossing just above the wrists.
 crossLow(spec,a,c,s){const b=s;const open=spec.open;return {[c.mine]:{body:true,at:[.0,-.02,.36],palm:[-.5,-.7,-.5],aim:'low',open},[other(c.mine)]:{body:true,at:[.0,.065,.385],palm:[.5,-.7,-.5],aim:'low',open}};},
 crossHigh(){return {left:{body:true,raw:true,at:[-.02,.775,.325],palm:[0,-.2,1],aim:[.8,-.8,.1]},right:{body:true,raw:true,at:[.02,.765,.235],palm:[0,-.2,1],aim:[-.8,-.8,0]}};},
 // The covered fist: the left hand round the right fist, in front of the upper lip, the forearms not crossed.
 covered(){return {right:{body:true,raw:true,at:[-.085,.555,.31],palm:[.3,-.2,-.9],aim:[-1,-.75,.1]},left:{body:true,raw:true,at:[.085,.555,.36],palm:[-.5,-.1,-.85],aim:[1,-.75,.1],open:'palm'}};},
};
/** Both arms at a movement's held moment, in the chest frame. `turn` is the way the technique goes from the way the chest
    faces (degrees); `before` the arms before it. */
export function holdArms(actions,c,before){
 const state=blank(),active=new Set(actions.filter(a=>!hasNoHands(a)).flatMap(a=>a.side==='both'?sides:[sideOf(a)]));
 for(const a of actions){
  if(hasNoHands(a))continue;
  const mine=sideOf(a),s=sign(mine),o=other(mine),turn=a.heading!==undefined?wrap(a.heading-c.chestYaw):c.turn||0,side=Math.abs(turn)>=60,cc={...c,turn,side,dir:Math.sign(turn),rear:!!c.lead&&mine!==c.lead,mine},spec=specOf(a,cc);
  const set=(sd,h,sg,me)=>{if(h==='stay'||h==='hold'){keep(state,sd,before);return;}if(me&&h!==HIP){settle(state,sd,d=>place(shifted(h,d),sd,sg,cc,me));return;}put(state,sd,place(h,sd,sg,cc,me));};
  if(spec.hold){for(const sd of sides)keep(state,sd,before);continue;}
  if(spec.crossLow||spec.crossHigh||spec.covered){const P=PAIRS[spec.crossLow?'crossLow':spec.crossHigh?'crossHigh':'covered'](spec,a,cc,s);for(const sd of sides){const h=P[sd];set(sd,h,h.raw?1:s);}continue;}
  if(spec.fork){forkPunch(state,a,cc,s,mine,o);continue;}
  if(spec.rock){rockPush(state,cc,false);continue;}
  if(spec.target){target(state,spec.target,a,cc,s,mine,o);continue;}
  if(spec.both){for(const sd of sides)set(sd,spec.both,sign(sd));continue;}
  set(mine,spec.me,s);const me=solved(mine,{pos:state.hands[mine],aim:state.elbow[mine].d});
  if(!active.has(o)||a.side==='both')set(o,spec.other??HIP,s,me);   // (a hand with an action of its own keeps that)
 }
 // Hands with nothing of their own to do: a guard in a kick, else where they were.
 if(sides.some(sd=>!state.set[sd])){
  const kick=actions.find(hasNoHands),guard=kick&&kick.type!=='ready'?guardArms(kick.type,{kicking:kick.side,turn:c.turn,hands:kick.hands,level:kick.height||kick.level}):null;
  for(const sd of sides)if(!state.set[sd])keep(state,sd,guard??before);
 }
 return state;
}
const wrap=d=>((d%360)+540)%360-180;
/* Fork punch: both fists level at the solar plexus, palms down, one beside the other's wrist. */
function forkPunch(state,a,c,s,mine,o){
 const back=c.stance==='back';put(state,mine,place({at:[.10,.30,.50],palm:DOWN,aim:'straight'},mine,s,c));put(state,o,place({at:[-.12,.30,back?.37:.46],palm:DOWN,aim:'straight',level:0},o,s,c));
}
/* Pushing the rock: from the right hip up to the face, the right hand upright beside the face, the left level across above. */
function rockPush(state,c,wind){
 const R=wind?{at:[-.25,.08,.11],palm:[0,-.2,1],aim:'hip'}:{at:[-.16,.60,.42],palm:[0,-.6,.8],bend:30,aim:'down'},L=wind?{at:[-.14,.20,.26],palm:[-.2,-.2,1],aim:'guard'}:{at:[.11,.75,.36],palm:[-.1,-.3,1],bend:20,aim:'high'};
 for(const [sd,h] of [['right',R],['left',L]]){const hand=place({...h,body:true,at:[h.at[0],h.at[1],h.at[2]],open:'palm'},sd,1,c);put(state,sd,hand);}
}
/* Strikes into the performer's own open hand: the hands meet where the strike goes. */
function target(state,kind,a,c,s,mine,o){
 const aimed=(x,y,z)=>rotY([x,y,z],c.turn);
 if(kind==='punch'){   // to the side, at the solar plexus, the punching arm across the body
  const meet=aimed(0,.25,.47),across=norm(rotY([0,0,1],c.turn));
  put(state,mine,place({body:true,at:[s*(meet[0]-across[0]*.10),meet[1]+.02,meet[2]+.10],palm:DOWN,aim:'straight'},mine,s,c));
  put(state,o,place({body:true,at:[s*(meet[0]+across[0]*.07),meet[1]-.03,meet[2]+.06],palm:[-s*across[0],.1,-across[2]],aim:'guard',open:'palm'},o,s,c));return;}
 if(kind==='low'){put(state,mine,place({body:true,at:[.07,.00,.32],palm:[-.4,-.3,-.8],aim:'low'},mine,s,c));put(state,o,place({body:true,at:[-.12,-.05,.30],palm:UP,aim:'low',open:'palm'},o,s,c));return;}
 put(state,mine,place({at:[.055,.53,.42],palm:[0,-.2,-1],aim:'down'},mine,s,c));put(state,o,place({at:[-.09,.50,.38],palm:[1,0,.1],aim:'down',open:'palm'},o,s,c));
}
/* Koryo's low target strike: the open hands come down from above the head in one large circle, out to the sides (the arms' extra
   swing half way: out, up, forward, turn, bend; arm-motion.js). */
const CIRCLE=[.9,0,-.2,0,-.3];
/** Where both hands draw back to on the way into a movement. A hand with nothing to do there stays, or goes by way of its
    hip. `steps`: whether the movement takes a step (then the hand not punching reaches out first; on the spot it keeps its
    place); `slides`: whether only the front foot slides on. */
export function windArms(actions,c,before,held){
 const state=blank();let any=false;
 for(const a of actions){
  if(hasNoHands(a))continue;any=true;
  const mine=windSide(a,c),s=sign(mine),o=other(mine),turn=a.heading!==undefined?wrap(a.heading-c.chestYaw):c.turn||0,side=Math.abs(turn)>=60,cc={...c,turn,side,dir:Math.sign(turn),rear:!!c.lead&&mine!==c.lead,mine},spec=specOf(a,cc);
  if(spec.rock){rockPush(state,cc,true);continue;}
  const w=spec.wind===undefined?spec.crossLow?{me:{body:true,at:[.10,.07,.24],palm:BACK,aim:'guard',open:spec.open},other:{body:true,at:[-.10,.20,.32],palm:BACK,aim:'guard',open:spec.open}}:spec.crossHigh?{both:null,left:{body:true,at:[.04,.255,.367],palm:BACK,aim:[.5,-.85,.1]},right:{body:true,at:[.083,.25,.25],palm:BACK,aim:[.6,-.75,0]}}
   :spec.covered?{both:{body:true,at:[.09,.04,.27],palm:BACK,aim:'guard'}}:spec.fork?W.hinge:spec.target==='punch'?{me:HIP,other:'stay'}:spec.target==='low'?{round:CIRCLE,me:{body:true,at:[.14,.84,.26],palm:FRONT,aim:'high',open:'palm'},other:{body:true,at:[-.14,.84,.26],palm:FRONT,aim:'high',open:'palm'}}:spec.target?{me:{at:[.34,.52,.12],palm:FRONT,aim:'out'},other:{at:[-.12,.48,.34],palm:IN,aim:'down',open:'palm'}}:null:spec.wind;
  if(!w){for(const sd of sides)keep(state,sd,before);continue;}
  if(w.round)state.round=w.round;
  const wound=side?{...cc,turn:0}:cc;   // a technique to the side winds up in front of the body, not along its own line
  // In the Kukkiwon forms a hand that ends open is open on the way too (it used to pop open in the last moment).
  const opens=sd=>{const held=c.tradition!=='wt'?null:spec.both??(sd===mine?spec.me:spec.other);return held&&held!==HIP&&typeof held==='object'?held.open:null;},shaped=(h,sd)=>h&&typeof h==='object'&&!h.open&&opens(sd)?{...h,open:opens(sd)}:h;
  // `line`: this hand is on the line of the target, however far the chest is still turned away from it (c.windYaw, form-motion.js).
  const at=h=>h.line&&c.windYaw?{...wound,turn:wrap(c.chestYaw+turn-c.windYaw())}:wound;
  const set=(sd,h,sg)=>{if(h==='stay'||h==='hold'||(h.reach&&!c.steps)){keep(state,sd,before);return;}put(state,sd,place(shaped(h,sd),sd,sg,at(h),null));};
  // A hand with a technique of its own goes its own way, not the way of a hand that is only drawn back.
  const busy=actions.some(x=>x!==a&&!hasNoHands(x)&&windSide(x,c)===o);
  // `straight`: half way along the line from where the hand draws back to where it ends (and so much higher, m).
  const between=(h,sd,from)=>{const m=scale(add(place(from,sd,s,at(from),null).pos,held.hands[sd]),.5);return {...h,body:true,at:[s*m[0],m[1]+h.straight,m[2]]};};
  for(const [k,h] of Object.entries(w.via||{})){if(k==='other'&&busy)continue;const sd=k==='me'?mine:o;(state.via??={})[sd]=place(h.straight?between(h,sd,w[k]):h,sd,s,wound,null);}
  if(w.left){for(const sd of sides)set(sd,w[sd],sign(sd));continue;}
  if(w.both){for(const sd of sides)set(sd,w.both,sign(sd));continue;}
  set(mine,w.me,s);if(state.set[o])continue;
  const h=w.other??'stay';if(h==='stay'||h==='hold'||h===HIP||(h.reach&&!c.steps))set(o,h,s);else settle(state,o,d=>place(shifted(shaped(h,o),d),o,s,at(h),null));
 }
 if(!any){
  // Into a kick the hands go straight to their guard; with a fist or a hinge that goes out with the kick they first gather in
  // front of the chest; for a knee strike both open hands reach out at neck height, and are pulled down past the knee.
  const k=actions.find(a=>isKick(a)),s=k?sign(k.side):1,o=k&&other(k.side),body=(sd,h)=>put(state,sd,place({body:true,...h},sd,s,{turn:0}));
  if(k?.hands==='fist'){body(k.side,{at:[-.05,.40,.25],palm:BACK,aim:[-.2,-.9,.2]});body(o,{at:[.03,.33,.375],palm:BACK,aim:[-.5,-.85,.1]});}
  else if(k?.hands==='hinge'){body(k.side,{at:[.085,.305,.33],palm:BACK,aim:'guard'});body(o,{at:[-.11,.24,.313],palm:BACK,aim:'guard'});}
  else if(k?.type==='knee-strike')for(const sd of sides)put(state,sd,place({body:true,at:[.11,.56,.44],palm:IN,aim:'down',open:'palm'},sd,sign(sd),{turn:0}));
  else for(const sd of sides)keep(state,sd,held);
 }
 return state;
}
/** How far the chest winds up away from the technique before it goes out (degrees, + to the left): the striking shoulder
    back for a punch or an inward block, the blocking shoulder forward for an outward one. */
export function coilOf(actions,c){
 const a=actions.find(x=>!hasNoHands(x));if(!a)return 0;const mine=sideOf(a),spec=specOf(a,{...c,side:false,rear:!!c.lead&&mine!==c.lead,dir:0});
 if(spec.hold||spec.both||spec.square&&!spec.punch||spec.covered||spec.rock||spec.crossLow||spec.crossHigh||spec.target||spec.fork)return 0;
 return sign(mine)*(spec.punch||spec.inward?14:-12);
}
/** What the hands do during a kick: a guard; with a side kick that says so, the same side's fist out over the kicking leg
    (`fist`); or both fists drawn to the hip opposite the kicking leg (`hinge`). */
export function guardArms(type,c={}){
 const state=blank();
 if(c.hands==='fist'){put(state,c.kicking,place({chest:true,at:[.70,.36,.09],palm:DOWN,aim:[0,-1,-.1]},c.kicking,sign(c.kicking),{turn:0}));put(state,other(c.kicking),place(HIP,other(c.kicking),1,{turn:0}));return state;}
 if(c.hands==='hinge'){const h=other(c.kicking),H=T['small-hinge']({});put(state,h,place(HIP,h,1,{turn:0}));put(state,c.kicking,place(H.other,c.kicking,sign(h),{turn:0}));return state;}
 if(type==='bending-ready'){const s=sign(c.kicking),o=other(c.kicking);put(state,c.kicking,place({at:[.06,.41,.46],palm:[-.1,-.6,.8],aim:'down'},c.kicking,s,{turn:c.turn||0}));put(state,o,place(GUARD_FIST,o,s,{turn:c.turn||0}));return state;}
 if(type==='knee-strike'){   // pulled down to either side of the raised shin
  const s=sign(c.kicking),o=other(c.kicking);put(state,c.kicking,place({body:true,at:[.262,-.04,.33],palm:[-1,0,-.1],aim:[.8,-.2,-.5]},c.kicking,s,{turn:0}));put(state,o,place({body:true,at:[-.06,-.04,.38],palm:[1,0,-.1],aim:[-.9,-.1,.2]},o,s,{turn:0}));return state;
 }
 for(const sd of sides)put(state,sd,place({body:true,at:[.20,.40,.20],palm:[-.8,-.1,-.5],aim:'guard'},sd,sign(sd),{turn:0}));
 if(type==='crescent-kick'){   // the other hand is the target: its palm out in front, where the sole comes round to it
  const s=sign(c.kicking),o=other(c.kicking),y=(c.level==='high')?.49:.13;put(state,o,place({body:true,at:[-.035,y,.54],palm:[1,0,.1],aim:'down',open:'palm'},o,s,{turn:0}));
 }
 return state;
}
export const bodyHand=(side,h)=>place({body:true,...h},side,sign(side),{turn:0});
export {blank as blankArms,put as putHand,HIP};
