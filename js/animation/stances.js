/* The shape of every stance: how far apart the feet are, which way each one points, and how much each knee bends. The hips
   follow from the leg lengths (stancePelvis), so a straight leg is straight and the bent one bends as its source says.
   Sources (docs/IMPROVEMENTS-2026-11-18.md, 22 December, lists them): Kukkiwon's stance texts, the WT poomsae scoring
   guidelines and the German federation's poomsae cards; for the ITF its federations' handbooks and foot diagrams (ITF
   Deutschland 2021, ITFNZ 2017) after the Encyclopedia; the ATA's form sheets and videos. They measure in steps, foot lengths,
   fists and shoulder widths and place the knee over the toes or the heel: the meters and degrees are this avatar's (foot
   26 cm, shoulders 50 cm). */
import {BODY,clamp,rotY,rotZ,sub,add} from './motion-math.js';
const sides=['left','right'],sign=s=>s==='left'?1:-1,other=s=>s==='left'?'right':'left',RAD=Math.PI/180;
export const STRAIGHT=8;   // degrees: a straight, not locked, knee
/* length: ankle to ankle along the way the stance faces (the lead foot ahead); width: ankle to ankle sideways (negative: the
   feet crossed); turn: how far each foot turns out from the way the stance faces (negative: in); knee: how far each knee
   bends from straight; heel: how far a foot that rests on its ball is tipped up at the heel; in: how far its knee turns in from over the toes; half: how far the hips and chest
   turn to the rear foot's side for a technique of the lead hand (`always`: whatever the hands do); share: where the hips are
   between the ankles (0 over the rear one), for a stance with nearly all its weight on one foot: that leg's knee then sets
   their height and the other knee follows; give: how much of the small correction that brings a form back to its start
   (createFormMotion) a step into this stance takes (1 unless said). All angles in degrees. */
const S=STRAIGHT;
const WT={
 // Upper stances, on straight legs.
 parallel:{length:0,width:.32,turn:{lead:0,rear:0},knee:{lead:S,rear:S}},
 closed:{length:0,width:.06,turn:{lead:0,rear:0},knee:{lead:S,rear:S},give:0},
 walking:{length:.50,width:.08,turn:{lead:0,rear:22},knee:{lead:S,rear:S},give:.75,half:{hips:20,chest:30}},
 'wide-parallel':{length:0,width:.58,turn:{lead:0,rear:0},knee:{lead:S,rear:S}},
 left:{length:.09,width:.33,turn:{lead:90,rear:0},knee:{lead:S,rear:S}},
 right:{length:.09,width:.33,turn:{lead:90,rear:0},knee:{lead:S,rear:S}},
 // Lower stances, the hips all at about one height.
 front:{length:.84,width:.20,turn:{lead:0,rear:30},knee:{lead:46,rear:S},half:{hips:30,chest:30}},
 'front-angled':{length:.84,width:.06,turn:{lead:-35,rear:35},knee:{lead:46,rear:S}},
 back:{length:.54,width:.09,turn:{lead:0,rear:90},knee:{lead:25,rear:61},half:{hips:45,chest:45}},
 horse:{length:0,width:.58,turn:{lead:0,rear:0},knee:{lead:56,rear:56}},
 // The front heel as high as it goes (let down, it would meet the rear toes), the front knee turned a little in: the knees nearly touch.
 cat:{length:.235,width:.07,turn:{lead:0,rear:30},knee:{lead:62,rear:61},in:{lead:20},heel:{lead:50},half:{hips:30,chest:30},share:.12},
 // The other foot on its ball, behind the heel of the one that landed, which turns out half a right angle.
 // Its shin rests across the calf in front (the legs cross, they don't run through each other). Stamped, with the body and both
 // feet turned in together (`body` in the lesson data), the other foot follows straight behind.
 'cross-rear':{length:.25,width:-.14,turn:{lead:45,rear:40},knee:{lead:58,rear:72},heel:{rear:42},share:.80},
 'cross-stamp':{length:.23,width:-.03,turn:{lead:-45,rear:-36},knee:{lead:58,rear:72},heel:{rear:42},share:.80},
 // Crossing in front: the weight on the foot that crossed, both turned out, the other on its ball.
 'cross-front':{length:.22,width:-.17,turn:{lead:35,rear:35},knee:{lead:58,rear:70},heel:{rear:38},share:.86},
};
const HALF={hips:45,chest:45,always:true};
const ITF={
 parallel:{...WT.parallel,width:.36},
 closed:WT.closed,
 walking:{length:.73,width:.43,turn:{lead:0,rear:25},knee:{lead:39,rear:S},half:{hips:25,chest:25}},
 back:{length:.50,width:.12,turn:{lead:-15,rear:75},knee:{lead:16,rear:35},half:HALF},
 fixed:{length:.62,width:.12,turn:{lead:-15,rear:75},knee:{lead:34,rear:23},half:HALF},
 horse:{length:0,width:.79,turn:{lead:0,rear:0},knee:{lead:46,rear:46}},
 'rear-foot':{length:.30,width:.03,turn:{lead:-25,rear:75},knee:{lead:30,rear:27},heel:{lead:16},half:HALF,share:.16},
 low:{length:.99,width:.43,turn:{lead:0,rear:25},knee:{lead:46,rear:S}},
 'cross-rear':{length:.19,width:-.08,turn:{lead:0,rear:35},knee:{lead:38,rear:56},heel:{rear:34},share:.90},
};
const ATA={
 parallel:{...WT.parallel,width:.45},
 front:{length:.85,width:.42,turn:{lead:0,rear:27},knee:{lead:54,rear:S}},
 back:{length:.75,width:.06,turn:{lead:0,rear:90},knee:{lead:18,rear:65},half:{hips:50,chest:60,always:true}},
 horse:{length:0,width:.93,turn:{lead:0,rear:0},knee:{lead:53,rear:53}},
};
export const STANCES=Object.freeze({wt:WT,itf:ITF,ata:ATA});
export function stanceShape(tradition,stance){
 const shape=STANCES[tradition]?.[stance];
 if(!shape)throw new Error(`Unsupported stance: ${stance}`);
 return shape;
}
/** Hip-to-ankle distance of a leg whose knee bends `flex` degrees from straight. */
export const legReach=flex=>Math.sqrt(BODY.thigh**2+BODY.shin**2+2*BODY.thigh*BODY.shin*Math.cos(flex*RAD));
const rise=(reach,dx,z)=>Math.sqrt(Math.max(.16,reach**2-dx**2-z**2));
/* The stance's own hip place on its own feet: as a share of the way from the rear foot to the lead foot, and its height
   over the ankles. Each hip sits BODY.hipOffset to its own side of the pelvis, which is midway between the feet; with the
   hips turned h degrees to the rear foot's side, the lead hip is that much nearer the front and the rear hip further back. */
const OWN=new Map();
function ownHips(shape,h){
 let byTurn=OWN.get(shape);if(!byTurn)OWN.set(shape,byTurn=new Map());let own=byTurn.get(h);if(own)return own;
 const b=BODY.hipOffset[0]*Math.sin(h*RAD),L=shape.length,M=L-2*b,dx=Math.abs(shape.width/2-BODY.hipOffset[0]*Math.cos(h*RAD)),r=legReach(shape.knee.rear),l=legReach(shape.knee.lead);
 const u=shape.share!==undefined?shape.share*L-b:L<.12?M/2:(M*M+r*r-l*l)/(2*M);
 byTurn.set(h,own={share:L<.12?.5:(u+b)/L,height:L<.12?Math.min(rise(r,dx,u),rise(l,dx,u)):shape.share>.5?rise(l,dx,M-u):rise(r,dx,u)});return own;
}
/** A foot standing flat at `pos`, tipped up at the heel by `tip` degrees: it stays on its ball, SOLE_TIP ahead of the ankle, where the
    drawn foot's toes bend (avatar-core.js) and stay flat on the floor. */
export const SOLE_TIP=.12;
export function tipHeel(pos,yaw,tip,on=SOLE_TIP){const a=tip*RAD,c=Math.cos(a),s=Math.sin(a);return add(pos,rotY([0,BODY.ankleHeight*(c-1)+on*s,on*(1-c)+BODY.ankleHeight*s],yaw));}
/** Where the pelvis is when, on these planted feet, each knee bends as the stance says. `lead` is the front foot, `yaw` the way
    the stance faces and `hipYaw` the way the hips do. Feet that are not the stance's own distance apart (a stance changed
    without a step) keep its share and height, and a straight leg stays straight. */
export function stancePelvis(feet,shape,lead,yaw,hipYaw=yaw){
 const rear=other(lead),open=((hipYaw-yaw+540)%360+360)%360-180,own=ownHips(shape,Math.round(-sign(lead)*open*100)/100),L=rotY(sub(feet[lead].pos,feet[rear].pos),-yaw),z=L[2]*own.share,mid=L[0]/2;
 const kneeOf=s=>shape.knee[s===lead?'lead':'rear'],straight=sides.filter(s=>kneeOf(s)<=STRAIGHT);
 const reach=(s,knee=kneeOf(s))=>{const o=rotY([sign(s)*BODY.hipOffset[0],0,0],open);return rise(legReach(knee),mid+o[0]-(s===lead?L[0]:0),z+o[2]-(s===lead?L[2]:0));};
 // (a bent knee keeps its bend to within 4 degrees where the feet are a little further apart; with the weight on one foot that
 // leg alone sets the height)
 const h=straight.length?Math.min(...straight.map(s=>reach(s))):shape.share!==undefined?reach(shape.share>.5?lead:rear):Math.min(own.height,...sides.map(s=>reach(s,kneeOf(s)-4)));
 const at=add(feet[rear].pos,rotY([mid,0,z],yaw));
 return [at[0],BODY.ankleHeight+h-BODY.hipOffset[1],at[2]];
}
/* A planted leg never locks: its reach ends just short of straight, and a held stance stays clear of that limit. */
const LEG_REACH=legReach(3),PASSING_REACH=legReach(22),BAND=.0015;
const limitOf=(pelvis,feet,yaw,reach=LEG_REACH,tilt=0)=>Math.min(...sides.map(side=>{const o=[sign(side)*BODY.hipOffset[0],BODY.hipOffset[1],0],to=tilt?rotZ(o,tilt):o,h=add(pelvis,rotY(to,yaw)),f=feet[side].pos,across=Math.hypot(f[0]-h[0],f[2]-h[2]);return f[1]+Math.sqrt(Math.max(.012,reach**2-across**2))-to[1];}));
/** The pelvis, lowered where a leg would otherwise not reach its foot. Movements sink in good time (hipSink), so this only
    catches what is left: it eases in over the last 1.5 mm. `tilt`: in a kick one hip is higher than the other, and so within reach of more. */
export function withinReach(pelvis,feet,yaw,tilt=0){
 const cap=limitOf(pelvis,feet,yaw,LEG_REACH,tilt),y=pelvis[1];if(y<=cap-BAND)return [...pelvis];
 const u=clamp((y-cap+BAND)/(2*BAND),0,1);return [pelvis[0],cap-BAND+BAND*(2*u-2*u**3+u**4),pelvis[2]];
}
/* On a step the hips sink a little as the weight passes from foot to foot, as a person's do: by the least smooth dip over
   the movement (a sine squared, none at either end) that keeps both legs within reach all the way, and bent a little more
   on the way than a held straight leg (a leg that only just straightens and bends again whips its knee). */
export const sinkShape=x=>Math.sin(Math.PI*clamp(x,0,1))**2;
export function hipSink(sample,n=60){
 let most=0;
 for(let k=1;k<n;k++){
  const x=k/n,w=sinkShape(x),{pelvis,feet,yaw,reachTilt=0}=sample(x),over=pelvis[1]-limitOf(pelvis,feet,yaw,LEG_REACH+(PASSING_REACH-LEG_REACH)*w,reachTilt)+BAND;
  if(over>0)most=Math.max(most,over/w);
 }
 return Math.min(most,.12);
}
/** Where the hips pass over two planted feet between the steps of a longer footwork: midway, both knees softly bent. */
export function passingPelvis(feet,yaw){
 const mid=sides.map(s=>feet[s].pos),at=[(mid[0][0]+mid[1][0])/2,0,(mid[0][2]+mid[1][2])/2];
 at[1]=limitOf(at,feet,yaw,legReach(32));return at;
}
