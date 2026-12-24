/* How the arms get from one pose to the next. An arm moves at its joints, as a person's does: the upper arm swings from one
   direction to the other and turns about its own length, and the elbow bends or straightens, all together; the hand goes
   where that takes it. (Moving the hand along a line and working the elbow out from it whipped the elbow wherever the hand
   passed close to the shoulder.) Between two poses the arms can still meet, or a hand pass through the head or the trunk, so
   each way is worked out once: the least extra swing, turn and bend in the middle of it that keeps the drawn sleeves and
   hands clear. Everything here is in the chest's own frame, x to the left. */
import {BODY,clamp,add,sub,scale,norm,dot,minimumJerk,solveTwoBone,softArmTarget} from './motion-math.js';
import {HAND_CLEAR,torsoRadius} from './torso.js';
const sides=['left','right'],sign=s=>s==='left'?1:-1,RAD=Math.PI/180;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,u)=>a+(b-a)*u,bow=u=>4*u*(1-u);   // (u eases in and out, so a bow starts and ends at rest)
/** How near to straight a lesson's arm may come: 1.2 cm short of its full length (about 24 degrees of bend). */
export const ARM_SLACK={slack:.012,band:.03};
export const shoulderOf=side=>[sign(side)*BODY.shoulderOffset[0],BODY.shoulderOffset[1],0];
/* The elbow's hinge for an upper arm along `a` that is not turned in or out: carried the short way from an arm that hangs a
   little out and forward, whose forearm bends up in front. (Undefined only for an upper arm straight back, up and across
   the neck, where no arm goes.) */
const carried=(p,q,v)=>{const k=cross(p,q),kv=cross(k,v);return norm(add(add(v,kv),scale(cross(k,kv),1/Math.max(.02,1+dot(p,q)))));};
const EASY=Object.fromEntries(sides.map(s=>{const a=norm([sign(s)*.45,-.6,.66]);return [s,{a,n:carried([0,-1,0],a,[-1,0,0])}];}));
const hingeOf=(side,a)=>carried(EASY[side].a,a,EASY[side].n);
const turnAbout=(v,a,angle)=>{const c=Math.cos(angle),s=Math.sin(angle);return add(add(scale(v,c),scale(cross(a,v),s)),scale(a,dot(a,v)*(1-c)));};
/** An arm's joints for a wrist place and the way its elbow points: `a` the upper arm's direction, `turn` about its own
    length from the untwisted arm, `flex` the elbow's bend (radians). */
export function armJoints(side,hand,aim){
 const sh=shoulderOf(side),wr=softArmTarget(sh,hand,BODY.upperArm,BODY.forearm,ARM_SLACK),el=solveTwoBone(sh,wr,BODY.upperArm,BODY.forearm,add(sh,scale(aim,.6))).joint;
 const a=norm(sub(el,sh)),f=norm(sub(wr,el)),n=norm(cross(a,f)),h=hingeOf(side,a);
 return {a,turn:Math.atan2(dot(cross(h,n),a),dot(h,n)),flex:Math.acos(clamp(dot(a,f),-1,1))};
}
/** Elbow and wrist for an arm's joints. */
export function armPlaces(side,{a,turn,flex}){
 const n=turnAbout(hingeOf(side,a),a,turn),el=add(shoulderOf(side),scale(a,BODY.upperArm)),f=add(scale(a,Math.cos(flex)),scale(cross(n,a),Math.sin(flex)));
 return {elbow:el,wrist:add(el,scale(f,BODY.forearm)),along:f};
}
function swing(a,b,u){
 const angle=Math.acos(clamp(dot(a,b),-1,1));if(angle<.001)return norm(add(scale(a,1-u),scale(b,u)));
 return add(scale(a,Math.sin((1-u)*angle)/Math.sin(angle)),scale(b,Math.sin(u*angle)/Math.sin(angle)));
}
/* The upper arm's swing from one direction to another: the short way, or, where they are nearly opposite (from over the head to
   behind the hip), down or up in front of the body. */
function swingOf(side,a,b,u){if(dot(a,b)>-.72)return swing(a,b,u);const m=EASY[side].a;return swing(swing(a,m,u),swing(m,b,u),u);}
/* An upper arm swung further by `by` (toward out, up, forward: radians where that is square to the arm). */
function swungBy(a,by){const across=sub(by,scale(a,dot(by,a))),l=Math.hypot(...across);return l<1e-6?a:add(scale(a,Math.cos(l)),scale(across,Math.sin(l)/l));}
/* A phase that reaches its half later than half way (`late`: 0 to .95, see `lateOf`), and starts and ends as before. */
export const delayed=(u,late)=>late?u-late*u*(1-u):u;
/** One arm's joints part way (u) between two poses; `way` is its extra [out, up, forward, turn, bend] at the middle, which it passes later than half
    way when `late` says so. */
export function jointsBetween(side,A,B,u,way,late=0){
 u=delayed(u,late);let a=swingOf(side,A.a,B.a,u),turn=mix(A.turn,B.turn,u),flex=mix(A.flex,B.flex,u);
 if(way){const w=bow(u);a=swungBy(a,[sign(side)*way[0]*w,way[1]*w,way[2]*w]);turn+=sign(side)*way[3]*w;flex=clamp(flex+way[4]*w,.35,2.62);}
 return {a,turn,flex};
}
/** The extra [out, up, forward, turn, bend] that takes an arm through the joints `M` half way from A to B. */
export function wayThrough(side,A,B,M){
 const H=jointsBetween(side,A,B,.5),k=sign(side),off=sub(M.a,scale(H.a,dot(M.a,H.a))),by=scale(norm(off),Math.acos(clamp(dot(H.a,M.a),-1,1))),turn=M.turn-H.turn;
 return [k*by[0],by[1],by[2],k*Math.atan2(Math.sin(turn),Math.cos(turn)),M.flex-H.flex];
}
/* ── the drawn arms ── Sleeves, hands and head as capsules of about their drawn size (a fist is thicker than an open hand). */
export const SLEEVE=.058,UPPER=.066,FIST=.050,OPEN_HAND=.040,SKULL=.115,HEAD_AT=[0,.70,.045];
export function gapOf(p0,p1,q0,q1){   // between two segments
 const d1=sub(p1,p0),d2=sub(q1,q0),r=sub(p0,q0),a=dot(d1,d1),e=dot(d2,d2),f=dot(d2,r),c=dot(d1,r);let u=0,v=0;
 if(a<1e-10)v=e<1e-10?0:clamp(f/e,0,1);
 else if(e<1e-10)u=clamp(-c/a,0,1);
 else{const b=dot(d1,d2),den=a*e-b*b;u=den>1e-12?clamp((b*f-c*e)/den,0,1):0;v=(b*u+f)/e;if(v<0){v=0;u=clamp(-c/a,0,1);}else if(v>1){v=1;u=clamp((b-c)/a,0,1);}}
 return Math.hypot(p0[0]+d1[0]*u-q0[0]-d2[0]*v,p0[1]+d1[1]*u-q0[1]-d2[1]*v,p0[2]+d1[2]*u-q0[2]-d2[2]*v);
}
/** The drawn parts of an arm: shoulder, elbow, wrist, the tip of the hand and how thick the hand is (r). */
export function drawnArm(side,joints,open){const {elbow,wrist,along}=armPlaces(side,joints);return {sh:shoulderOf(side),el:elbow,wr:wrist,tip:add(wrist,scale(along,open>.5?.15:.085)),r:mix(FIST,OPEN_HAND,open)};}
/** How deep two drawn arms are in each other and in the head: squared and summed. `touch` (m) of overlap counts as contact. */
export function armsMeet(L,R,touch=0){
 let cost=0;const deep=d=>{d-=touch;if(d>0)cost+=d*d;};
 deep(2*SLEEVE-gapOf(L.el,L.wr,R.el,R.wr));deep(L.r+R.r-gapOf(L.wr,L.tip,R.wr,R.tip));
 for(const [P,Q] of [[L,R],[R,L]]){deep(P.r+SLEEVE-gapOf(P.wr,P.tip,Q.el,Q.wr));deep(P.r+UPPER-gapOf(P.wr,P.tip,Q.sh,Q.el));deep(P.r+SKULL-gapOf(P.wr,P.tip,HEAD_AT,HEAD_AT));deep(SLEEVE+SKULL-gapOf(P.el,P.wr,HEAD_AT,HEAD_AT));}
 return cost;
}
/* Where two segments cross, seen along the line square to both: how far apart they are along it (signed), or null when they don't cross. */
function crossing(p0,p1,q0,q1){
 const a=sub(p1,p0),b=sub(q1,q0),n=cross(a,b),nn=dot(n,n);if(nn<.01*dot(a,a)*dot(b,b))return null;   // (nearly side by side)
 const r=sub(q0,p0),u=dot(cross(r,b),n)/nn,v=dot(cross(r,a),n)/nn;
 return u>0&&u<1.12&&v>0&&v<1.12?{n,d:dot(r,n)}:null;   // (a fist is thick: it still counts 4 cm past its end)
}
/** How often one arm goes through the other between the moments of two drawn ways. */
export function passes(L,R){
 let count=0;const pairs=(l,r)=>[crossing(l.el,l.tip,r.el,r.tip),crossing(l.el,l.tip,r.sh,r.el),crossing(l.sh,l.el,r.el,r.tip)];let last=pairs(L[0],R[0]);
 for(let k=1;k<L.length;k++){const now=pairs(L[k],R[k]);now.forEach((c,i)=>{const b=last[i];if(b&&c&&dot(b.n,c.n)>0&&b.d*c.d<0)count++;});last=now;}
 return count;
}
/** An elbow's direction turned as little as need be about the line from shoulder to wrist, so that the elbow and the forearm stay
    out of the trunk: an arm that reaches across the body goes round the front of it. */
export function clearElbow(side,hand,aim){
 const deep=d=>{const {elbow,wrist}=armPlaces(side,armJoints(side,hand,d));let c=0;for(const [q,r] of [[elbow,.055],[scale(add(elbow,wrist),.5),.045]])if(q[1]>-.12&&q[1]<.44)c=Math.max(c,torsoRadius(Math.atan2(q[0],q[2]),q[1])-HAND_CLEAR+r-Math.hypot(q[0],q[2]));return c;};
 let best=aim,least=deep(aim);if(least<.008)return aim;
 const axis=norm(sub(hand,shoulderOf(side)));
 for(let k=1;k<=12;k++)for(const sg of [1,-1]){const d=turnAbout(aim,axis,sg*k*8*RAD),c=deep(d);if(c<least-.004){least=c;best=d;}if(c<.008)return d;}
 return best;
}
/* ...and in the trunk: the hand, the wrist, the middle of the forearm and the elbow. (Weighted: a centimeter in the jacket shows.) */
function inTrunk(P){
 let cost=0;
 for(const [q,r] of [[P.tip,.03],[P.wr,.035],[scale(add(P.el,P.wr),.5),.04],[P.el,.05]])if(q[1]>-.12&&q[1]<.44){const d=torsoRadius(Math.atan2(q[0],q[2]),q[1])-HAND_CLEAR+r-Math.hypot(q[0],q[2]);if(d>0)cost+=3*d*d;}
 return cost;
}
export const STEPS=14;
const AT=Array.from({length:STEPS+1},(_,k)=>minimumJerk(k/STEPS)),EASE=AT.map(u=>Math.min(1,Math.sin(Math.PI*u)**2*2.2));
const NONE=[0,0,0,0,0],SIZE=[.30,.30,.30,.45,.40],MOST=[.9,.9,.9,1.1,.9];
const MEET=8;   // one arm in the other shows at once: it counts this many times what the same depth in the jacket's edge or a longer way round does
const THROUGH=.1;   // ...and one arm going through the other is worse than any contact
const APART=[NONE,[.6,0,0,0,0],[0,.6,0,0,0],[0,-.6,0,0,0],[0,0,.6,0,0],[0,0,-.6,0,0]];
/* A way that whips the elbow or the wrist (over WHIP m/s² for a movement of `time` seconds) or flings the hand out wide (over
   FAST m/s) costs too. */
const WHIP=12.5,FAST=2.1;
function whip(P,time){
 let cost=0,top=0;const dt=time/STEPS;
 for(const j of ['el','wr'])for(let k=1;k<=STEPS;k++){const b=P[k][j],v=sub(b,P[k-1][j]);top=Math.max(top,Math.hypot(...v)/dt);if(k<STEPS){const over=Math.hypot(...sub(sub(P[k+1][j],b),v))/dt/dt-WHIP;if(over>0)cost+=over*over;}}
 return cost*.00004+.004*Math.max(0,top-FAST)**2;
}
/* How deep a hand and its forearm are in the legs at one moment ({a, b, r0, r1} tapered capsules); 1.5 cm is a touch. */
function inLegs(P,legs){
 let cost=0;for(const L of legs)for(const [p,q,r] of [[P.wr,P.tip,P.r],[P.el,P.wr,SLEEVE*.8]]){const d=r+(L.r0+L.r1)/2-.015-gapOf(p,q,L.a,L.b);if(d>0)cost+=d*d;}
 return cost;
}
/** The way both arms take from pose a to pose b ({left, right} joints, `open` hands) in `time` seconds: null where they are
    clear of each other, the head and the trunk by themselves, else each arm's extra swing, turn and bend. What touches at
    either end is the techniques' own contact, so the ends count for little. `legs`: where the thighs and shins are at each of STEPS+1
    even moments on the way, for the hands to keep out of. `round`: the extra swing an arm is meant to make ({left, right}: Koryo's large circle, or
    a place its technique says it passes), which the search starts from. */
export function clearWay(a,b,openA,openB,time=1.7,legs=null,round=null){
 const at=(s,way)=>AT.map(u=>drawnArm(s,jointsBetween(s,a[s],b[s],u,way),mix(openA[s],openB[s],u)));
 const alone=P=>P.reduce((c,p,k)=>c+(EASE[k]?(inTrunk(p)+(legs?inLegs(p,legs[k]):0))*EASE[k]:0),0)+whip(P,time),meet=(L,R)=>MEET*L.reduce((c,p,k)=>c+(EASE[k]?armsMeet(p,R[k])*EASE[k]:0),0),size=(w,s)=>.0035*w.reduce((c,v,i)=>c+((v-(round?.[s]?.[i]||0))/SIZE[i])**2,0);
 const from=(left,right,through)=>{   // the best way near one to start from; going through each other costs `through` a time
  const way={left,right},drawn={left:at('left',left),right:at('right',right)},own={left:alone(drawn.left),right:alone(drawn.right)};
  let best=own.left+own.right+meet(drawn.left,drawn.right)+size(left,'left')+size(right,'right')+through*passes(drawn.left,drawn.right);if(best<.0012)return {way,drawn,best};
  for(const step of [1,1,.5,.5])for(const s of sides){
   const o=s==='left'?'right':'left';
   for(let d=0;d<5;d++)for(const sg of [1,-1]){
    const w=[...way[s]];const most=Math.max(MOST[d],Math.abs(round?.[s]?.[d]||0));w[d]=clamp(w[d]+sg*step*SIZE[d],-most,most);const D=at(s,w),c=alone(D),two=s==='left'?[D,drawn[o]]:[drawn[o],D],cost=c+own[o]+meet(...two)+size(w,s)+size(way[o],o);
    if(cost<best-1e-5){const all=cost+(through&&through*passes(...two));if(all<best-1e-5){best=all;way[s]=w;drawn[s]=D;own[s]=c;}}
   }
  }
  return {way,drawn,best};
 };
 const start=sides.map(s=>round?.[s]||NONE);let found=from(...start,0);
 if(passes(found.drawn.left,found.drawn.right)){   // through each other (it hardly shows in the cost near the ends): look again, also from arms swung apart
  found=from(...start,THROUGH);if(found.best>THROUGH)for(const l of APART)for(const r of APART){const next=from(l,r,THROUGH);if(next.best<found.best-1e-5)found=next;}
 }
 const {way}=found;return way.left===NONE&&way.right===NONE&&!round?null:way;
}
/** How `late` (see `delayed`) the arms on a way pass its middle, for `sides` that go through a place their technique names: so that the wrist takes as long
    for each half as its path there is long. A place soon after which the arm is at its end would else be reached in half the time, and the hand would creep
    where a strike or block is fastest. Only as late as the arms stay as clear of each other as without it (7 mm: sleeves that brush). */
export function lateOf(a,b,openA,openB,way,through){
 const full=Object.fromEntries(through.map(s=>{
  const at=u=>armPlaces(s,jointsBetween(s,a[s],b[s],u,way[s])).wrist,far=(from,to)=>{let l=0;for(let k=0;k<8;k++)l+=Math.hypot(...sub(at(from+(to-from)*(k+1)/8),at(from+(to-from)*k/8)));return l;};
  const first=far(0,.5),share=clamp(first/Math.max(1e-6,first+far(.5,1)),.5,LATEST);return [s,(share-.5)/(share*(1-share))];}));
 const arms=k=>AT.map(u=>sides.map(s=>drawnArm(s,jointsBetween(s,a[s],b[s],u,way[s],(full[s]||0)*k),mix(openA[s],openB[s],u)))),meet=k=>Math.sqrt(arms(k).reduce((c,[l,r])=>c+armsMeet(l,r),0)),free=meet(0)+.007;
 const part=[1,.75,.5,.25].find(k=>meet(k)<=free)||0;return Object.fromEntries(through.map(s=>[s,full[s]*part]));
}
const LATEST=.66;
/** How hard the wrists and elbows are driven on a way that takes `time` seconds, against a comfortable 11.5 m/s² and 2.3 m/s: the
    time it should take is this many times longer. */
export function strain(a,b,way,time){
 let hard=0,fast=0;const dt=time/STEPS;
 for(const s of sides){const P=AT.map(u=>armPlaces(s,jointsBetween(s,a[s],b[s],u,way?.[s],way?.late?.[s])));
  for(const j of ['elbow','wrist'])for(let k=1;k<=STEPS;k++){const v=sub(P[k][j],P[k-1][j]);fast=Math.max(fast,Math.hypot(...v)/dt);if(k<STEPS)hard=Math.max(hard,Math.hypot(...sub(sub(P[k+1][j],P[k][j]),v))/dt/dt);}}
 return Math.max(Math.sqrt(hard/11.5),fast/2.3);
}
