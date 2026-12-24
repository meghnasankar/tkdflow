/* A jump from one foot to the other, as a body can do it. While no foot is on the floor the middle of the body's weight falls freely: its height
   follows a parabola with g = 9.81 m/s², at the pace the movement is drawn. Before that the standing leg bends and stretches, and the heel
   comes up; after it the ball of the other foot comes down first, and the knee gives way.
   Used for the double jumping front kick (Taegeuk 8), the jump front kick (Songahm 3) and the jump into a cross stance (Yul-Gok).
   Times are in seconds from the moment the technique lands. */
import {BODY,clamp,add,sub,scale,rotY,minimumJerk} from './motion-math.js';
import {legReach,tipHeel} from './stances.js';
const G=9.81,DEG=180/Math.PI,STEP=1e-3;
const phase=(t,a,b)=>minimumJerk((t-a)/(b-a)),mix=(a,b,u)=>a+(b-a)*u,other=s=>s==='left'?'right':'left',sign=s=>s==='left'?1:-1;
/* off: the last toe leaves the floor; down: the first ball touches it; gather, dip: the standing knee begins to bend, and is bent most; give, rest:
   the landing knee is bent most, and stands. back: how long the foot of the kick before takes to come back to its knee. sink, soft: how far
   the hips go down before and after the jump (m, from where they are held). */
export const KICK={gather:-.98,dip:-.62,off:-.38,down:.09,give:.24,rest:.50,back:1,sink:.15,soft:.09};
export const CROSS={gather:-1.02,dip:-.68,off:-.44,down:-.03,give:.13,rest:.40,back:.9,sink:.10,soft:.05,second:.08};
/* A leg from its hip: how far the thigh is raised to the front (0 hangs, 90 level), how far the knee is bent, how far it goes out to the left (all in degrees). */
const along=r=>Math.acos(clamp((BODY.thigh**2+r*r-BODY.shin**2)/(2*BODY.thigh*r),-1,1))*DEG;
function legOf({thigh,knee,out}){
 const r=legReach(knee),a=(thigh-along(r))/DEG,o=out/DEG;return [r*Math.sin(o),-r*Math.cos(o)*Math.cos(a),r*Math.cos(o)*Math.sin(a)];
}
function anglesOf(v){
 const r=Math.hypot(...v),knee=Math.acos(clamp((r*r-BODY.thigh**2-BODY.shin**2)/(2*BODY.thigh*BODY.shin),-1,1))*DEG;
 return {thigh:Math.atan2(v[2],-v[1])*DEG+along(r),knee,out:Math.asin(clamp(v[0]/r,-1,1))*DEG};
}
const angles=(a,b,thigh,knee,bend=0)=>({thigh:mix(a.thigh,b.thigh,thigh),knee:mix(a.knee,b.knee,knee)+bend,out:mix(a.out,b.out,thigh)});
/* How much a leg moves the middle of the weight (its share of the weight times where it is; D. Winter's table, as in tests/balance.test.mjs). */
function weigh(leg){const v=legOf(leg),a=leg.thigh/DEG,o=leg.out/DEG,knee=scale([Math.sin(o),-Math.cos(o)*Math.cos(a),Math.cos(o)*Math.sin(a)],BODY.thigh);return add(scale(knee,.043+.0465*.57),scale(v,.0465*.43+.0145));}
/* From a place, speed and acceleration to another in a given time. */
function between(t0,t1,p0,v0,a0,p1,v1,a1){
 const T=t1-t0,d=p1-p0-v0*T-a0*T*T/2,v=(v1-v0-a0*T)*T,a=(a1-a0)*T*T,c3=10*d-4*v+a/2,c4=-15*d+7*v-a,c5=6*d-3*v+a/2;
 return t=>{const x=clamp((t-t0)/T,0,1),s=x*T;return p0+v0*s+a0*s*s/2+x**3*(c3+x*(c4+x*c5));};
}
const slope=(f,t,h=STEP)=>scale(sub(f(t+h),f(t-h)),1/(2*h)),curve=(f,t,h=.01)=>scale(add(sub(f(t+h),f(t)),sub(f(t-h),f(t))),1/(h*h));
/**
 * @param from, to  the held poses before and after ({feet, pelvis, yaw})
 * @param push      the foot that leaves the floor last; the other one comes down first
 * @param way       where the jump goes (degrees), or null where the legs go with the turning body
 * @param yaw       the way the hips face at a moment
 * @returns the hips, the feet and how much each knee belongs to a raised leg at a moment, for a movement that begins at `start`
 */
export function createLeap({from,to,push,way,yaw,times:T,kick}){
 const land=other(push),raised=from.feet[land].pos[1]>.15,flat=f=>f.flat??f.pos,s=sign(push);
 const frame=t=>way??yaw(t),hipOf=(side,t)=>rotY([sign(side)*BODY.hipOffset[0],BODY.hipOffset[1],0],yaw(t));
 const ballStays=(f,to)=>sub(add(flat(f),rotY([0,0,BODY.ballOffset],f.yaw)),rotY([0,0,BODY.ballOffset],to));
 // The foot that pushes off: it turns to the way of the jump on its ball as the knee bends, and its heel comes up last.
 const TIP=44,PEEL=.17,f0=from.feet[push],turn=(a,b)=>((b-a+540)%360+360)%360-180,aim=way===null?f0.yaw:f0.yaw+turn(f0.yaw,way);
 const pushYaw=t=>mix(f0.yaw,aim,phase(t,T.gather,T.dip)),pushTip=t=>TIP*clamp((t-T.off+PEEL)/PEEL,0,1.5)**2;
 const pushAt=t=>tipHeel(ballStays(f0,pushYaw(t)),pushYaw(t),pushTip(t));
 // The foot that lands: on its ball, already turned as it will stand, then its heel comes down.
 const TOUCH=30,SETTLE=.12,f1=to.feet[land],landTip=t=>TOUCH*clamp(1-(t-T.down)/SETTLE,0,1.5)**2,landAt=t=>tipHeel(flat(f1),f1.yaw,landTip(t));
 const own=(pose,side,t)=>anglesOf(rotY(sub(pose.feet[side].pos,add(pose.pelvis,rotY([sign(side)*BODY.hipOffset[0],BODY.hipOffset[1],0],pose.yaw))),-frame(t)));
 const UP={thigh:84,knee:104,out:0},held=own(from,land,-9),end=own(to,push,9);
 /* As the last toe leaves the floor the middle of the weight is over the ball of that foot, a little ahead (LEAN of the way to the other one); it comes
    down over the ball of the other foot, a little behind. The hips follow from that. */
 const LEAN=.18,ballOf=f=>add(flat(f),rotY([0,0,BODY.ballOffset],f.yaw)),b0=ballOf(f0),b1=ballOf(f1),far=scale(sub(b1,b0),LEAN);
 const hipsAt=(foot,side,knee,over,rest,t)=>{
  let leg={thigh:10,knee,out:0},P;
  for(let k=0;k<8;k++){
   const w=add(rotY(weigh(leg),frame(t)),rest),hip=hipOf(side,t);P=[over[0]-w[0],0,over[2]-w[2]];
   const v=[foot[0]-P[0]-hip[0],0,foot[2]-P[2]-hip[2]];v[1]=-Math.sqrt(legReach(knee)**2-v[0]**2-v[2]**2);P[1]=foot[1]-v[1]-hip[1];leg=anglesOf(rotY(v,-frame(t)));
  }
  return {P,leg};
 };
 const hipsWeigh=t=>scale(add(hipOf('left',t),hipOf('right',t)),.161);
 const {P:P0,leg:off}=hipsAt(pushAt(T.off),push,34,add(b0,far),add(hipsWeigh(T.off),rotY(weigh(UP),frame(T.off))),T.off);
 const {P:P1,leg:touch}=hipsAt(landAt(T.down),land,32,sub(b1,far),add(hipsWeigh(T.down),rotY(weigh(kick?end:{thigh:0,knee:45,out:0}),frame(T.down))),T.down);
 // The two legs in the air change places like scissors: the raised one goes down to land while the other one comes up.
 const flight={
  [push]:t=>{const x=(t-T.off)/((kick?0:T.down+T.second)-T.off);return angles(off,end,phase(x,0,kick?.88:1),phase(x,kick?.22:.2,1),(kick?84:62)*(phase(x,0,.42)*(1-phase(x,.36,1))));},
  [land]:t=>{const x=(t-T.off)/(T.down-T.off);return angles(UP,touch,phase(x,.05,1),phase(x,.25,1));},
 };
 const weight=t=>[push,land].reduce((sum,side)=>add(sum,add(scale(hipOf(side,t),.161),rotY(weigh(flight[side](t)),frame(t)))),[0,0,0]);
 const air=T.down-T.off,C0=add(P0,weight(T.off)),C1=add(P1,weight(T.down)),rise=[0,1,2].map(i=>(C1[i]-C0[i])/air+(i===1?G*air/2:0));
 const flying=t=>{const x=t-T.off,C=C0.map((c,i)=>c+rise[i]*x-(i===1?G*x*x/2:0));return sub(C,weight(t));};
 const v0=slope(flying,T.off),a0=curve(flying,T.off),v1=slope(flying,T.down),a1=curve(flying,T.down);
 // A foot leaves the floor, and comes to it, at the speed it has there.
 const airborne=(side,t)=>add(hipOf(side,t),rotY(legOf(flight[side](t)),frame(t))),W=.12;
 const leaves=sub(slope(pushAt,T.off-2*STEP),slope(t=>add(flying(t),airborne(push,t)),T.off)),lands=sub(slope(landAt,T.down+2*STEP),slope(t=>add(flying(t),airborne(land,t)),T.down));
 const soft=x=>x<=0||x>=W?0:x*(1-x/W)**3;
 return function at(t,start){
  if(t>=T.rest)return {pelvis:to.pelvis,feet:Object.fromEntries([push,land].map(side=>[side,{yaw:to.feet[side].yaw,pitch:0,...to.feet[side]}])),knees:{[push]:kick?1:0,[land]:0}};
  const stand=x=>{   // on the foot that will push off, until the knee bends: the weight stays where it was while the other leg moves
   if(!raised)return [from.pelvis[0],from.pelvis[1]-.015*phase(x,start,start+.5),from.pelvis[2]];const shift=sub(rotY(weigh(held),frame(x)),rotY(weigh(back(x)),frame(x)));return [from.pelvis[0]+shift[0],from.pelvis[1],from.pelvis[2]+shift[2]];};
  const back=x=>{const u=(x-start)/Math.min(T.back,T.gather-start);return angles(held,UP,phase(u,0,1),phase(u,0,.8));};
  let pelvis;
  if(t<=T.gather)pelvis=stand(t);
  else if(t<T.off){
   const A=stand(T.gather),low=Math.min(A[1],raised?A[1]:from.pelvis[1])-T.sink*(raised?1:.35),x=i=>between(T.gather,T.off,A[i],0,0,P0[i],v0[i],a0[i])(t);
   pelvis=[x(0),t<T.dip?between(T.gather,T.dip,A[1],0,0,low,0,5)(t):between(T.dip,T.off,low,0,5,P0[1],v0[1],a0[1])(t),x(2)];
  }else if(t<=T.down)pelvis=flying(t);
  else{
   const x=i=>between(T.down,T.rest,P1[i],v1[i],a1[i],to.pelvis[i],0,0)(t),low=to.pelvis[1]-T.soft;
   pelvis=[x(0),t<T.give?between(T.down,T.give,P1[1],v1[1],a1[1],low,0,8)(t):between(T.give,T.rest,low,0,8,to.pelvis[1],0,0)(t),x(2)];
  }
  const feet={},knees={},hip=side=>add(pelvis,hipOf(side,t)),reach=(side,leg)=>add(hip(side),rotY(legOf(leg),frame(t)));
  // The foot that pushes off, and then kicks or follows.
  {const e=to.feet[push],pitch0=e.pitch||0;
   if(t<T.off)feet[push]={pos:pushAt(t),yaw:pushYaw(t),pitch:pushTip(t)};
   else{
    const done=kick?0:T.down+T.second,x=clamp((t-T.off)/(done-T.off),0,1);let pos=add(reach(push,t<done?flight[push](t):end),scale(leaves,soft(t-T.off)));
    if(!kick){const over=phase(t,T.down-.2,done-.06),low=phase(t,T.down-.1,done);pos=pos.map((v,i)=>mix(v,e.pos[i],i===1?low:over));}   // (over its place first, then down)
    feet[push]={pos,yaw:aim+turn(aim,e.yaw)*phase(x,.05,.8),pitch:mix(TIP,pitch0,phase(x,.25,.95))+2*TIP/PEEL*soft(t-T.off),...(e.roll?{roll:e.roll*phase(x,.25,.95)}:{}),...(e.toes?{toes:e.toes*phase(x,.3,.9)}:{})};
   }
   knees[push]=kick?phase(t,T.off,T.off+.14):phase(t,T.off,T.off+.12)*(1-phase(t,T.down-.12,T.down+T.second));}
  // The foot that comes down first.
  {const e=from.feet[land],turned=turn(e.yaw,f1.yaw);
   const pitch=x=>mix(mix(e.pitch||0,30,phase(x,raised?start:T.gather,raised?start+T.back:T.off)),TOUCH,phase(x,T.off,T.down))+2*TOUCH/SETTLE*soft(T.down-x);
   if(t>=T.down)feet[land]={pos:landAt(t),yaw:f1.yaw,pitch:landTip(t)};
   else if(t>=T.off)feet[land]={pos:sub(reach(land,flight[land](t)),scale(lands,soft(T.down-t))),yaw:e.yaw+turned*phase(t,raised?T.off:T.gather,T.down-.06),pitch:pitch(t)};
   else if(raised){const drive=phase(t,T.gather,T.dip)*(1-phase(t,T.dip,T.off)),leg=back(t);feet[land]={pos:reach(land,{...leg,thigh:leg.thigh-16*drive}),yaw:e.yaw,pitch:pitch(t)};}   // (the knee goes down a little with the body, and up with it)
   else{   // from the stance behind: the heel peels up, then the knee comes through
    const free=phase(t,T.gather+.12,T.gather+.36),up=phase(t,T.gather+.04,T.gather+.34),tip=40*phase(t,T.gather-.06,T.gather+.2),pos=tipHeel(flat(e),e.yaw,tip),swing=angles({thigh:-22,knee:40,out:0},UP,phase(t,T.gather+.1,T.off),phase(t,T.gather+.06,T.off-.2),20*phase(t,T.gather,T.dip)*(1-phase(t,T.dip,T.off)));
    feet[land]={pos:pos.map((v,i)=>mix(v,reach(land,swing)[i],i===1?up:free)),yaw:e.yaw+turned*phase(t,T.gather,T.down-.06),pitch:mix(tip,pitch(t),free)};
   }
   if(e.toes&&raised)feet[land].toes=e.toes*(1-phase(t,start,start+T.back));
   knees[land]=(raised?1:phase(t,T.gather+.04,T.gather+.3))*(1-phase(t,T.down-.16,T.down+.04));}
  return {pelvis,feet,knees};
 };
}
