/* Free orbit camera for the lesson view. Pure math, no renderer or DOM.
   Angles are degrees. Azimuth 0 is in front of the starting stance (+z);
   90 is the performer's left side (+x), 180 is behind them, -90 their right.
   The camera follows the performer's position, and their turns only when somebody asks for it (“Always behind her”). */
export const FOCUS=Object.freeze({whole:'Whole body',arms:'Armwork',feet:'Footwork'});
export const LIMITS=Object.freeze({minElevation:0,maxElevation:70,minZoom:.75,maxZoom:2.5});
/* What one press of “Zoom in” does (js/animation/camera-input.js). */
export const FIRST_STEP=1.25;
export const DEFAULT_CAMERA=Object.freeze({azimuth:50,elevation:18,zoom:1});
export const PRESETS=Object.freeze({front:{azimuth:0,elevation:11},back:{azimuth:180,elevation:11},side:{azimuth:90,elevation:10},'other-side':{azimuth:-90,elevation:10},'three-quarter':{azimuth:50,elevation:18}});
/* The eight sides directionName() knows, for a camera that is to stand on one of them. The usual view is from the front, a little to the left. */
export const SIDES=Object.freeze({front:0,'front-left':DEFAULT_CAMERA.azimuth,'left side':90,'back-left':135,back:180,'back-right':-135,'right side':-90,'front-right':-45});
/* The ninth way to look: behind the performer, also after a turn. Kept with the sides (js/lib/player-settings.js). */
export const BEHIND_HER='behind-her';
export const FOV=30;
const RAD=Math.PI/180,TAN=Math.tan(FOV/2*RAD),PAD=.095,CELL=.015,MARGIN=1.035,TAU=90;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/** An angle in (-180, 180]. */
export const wrap=a=>{const w=((a+180)%360+360)%360-180;return w===-180?180:w;};

/* Points that must stay in frame for each focus, relative to the performer's
   floor position, sampled over the whole lesson. Near-duplicates are merged on
   a 1.5 cm grid; the padding covers that rounding.
   whole: head, hands, feet and every joint, kicks included.
   arms:  head, shoulders, elbows, wrists, hands and the pelvis.
   feet:  both knees and feet, kicks included. Footwork normally follows the
          lesson instead (see followGoal); this whole-lesson fit is its steady
          framing when reduced motion is on. */
export function framingPoints(sample,duration,step=.1){
 const work=framingWork(sample,duration,step);let part;do part=work.next();while(!part.done);return part.value;
}
/* The same without holding up the page: it lets go after every `slice` milliseconds of work, so that a tap or a scroll is answered
   while a lesson is still loading. It also works out how far away the camera has to stand, which fitDistance then only looks up. */
export async function framingInSlices(sample,duration,{slice=30,pause=()=>new Promise(done=>setTimeout(done)),now=()=>performance.now()}={}){
 const work=framingWork(sample,duration,.1,true);let since=now(),part;
 while(!(part=work.next()).done)if(now()-since>slice){await pause();since=now();}
 return part.value;
}
function* framingWork(sample,duration,step,fit=false){
 const sets={whole:new Map(),arms:new Map(),feet:new Map()};
 const put=(name,p)=>{const key=p.map(x=>Math.round(x/CELL)).join();if(!sets[name].has(key))sets[name].set(key,p);};
 for(let t=0;t<=duration+1e-9;t+=step){
  const f=focusPoints(sample(Math.min(t,duration)));
  for(const name of ['whole','arms','feet'])for(const p of f[name])put(name,p);
  yield;
 }
 const out={};
 for(const [name,map] of Object.entries(sets)){const pts=[...map.values()];let lo=Infinity,hi=-Infinity;for(const p of pts){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);}out[name]={points:pts,targetY:(lo+hi)/2};}
 if(fit)yield* tableWork(out.whole);
 return out;
}

/** One pose's points for each focus, relative to the performer's floor position. */
export function focusPoints(p){
 const o=p.pelvis,rel=v=>[v[0]-o[0],v[1],v[2]-o[2]],upper=[rel(o),[0,o[1]+.80,0]];
 for(const side of ['left','right']){
  const a=p.arms[side],d=[a.wrist[0]-a.elbow[0],a.wrist[1]-a.elbow[1],a.wrist[2]-a.elbow[2]],n=Math.hypot(...d)||1;
  upper.push(rel(a.shoulder),rel(a.elbow),rel(a.wrist),rel([a.wrist[0]+d[0]/n*.10,a.wrist[1]+d[1]/n*.10,a.wrist[2]+d[2]/n*.10]));
 }
 const legs=legPoints(p);
 return {whole:[...upper,rel(p.legs.left.hip),rel(p.legs.right.hip),...legs],arms:upper,feet:legs};
}

/** Both knees, ankles and foot corners, relative to the performer's floor position. */
export function legPoints(p){
 const o=p.pelvis,out=[];
 for(const side of ['left','right']){
  const l=p.legs[side],yaw=(l.yaw||0)*RAD;
  out.push([l.knee[0]-o[0],l.knee[1],l.knee[2]-o[2]],[l.ankle[0]-o[0],l.ankle[1],l.ankle[2]-o[2]]);
  for(const x of [-.065,.065])for(const z of [-.055,.18])out.push([l.ankle[0]+x*Math.cos(yaw)+z*Math.sin(yaw)-o[0],l.ankle[1]-.07,l.ankle[2]-x*Math.sin(yaw)+z*Math.cos(yaw)-o[2]]);
 }
 return out;
}

/* A distance that fits these points from any azimuth and any allowed tilt,
   treating each point as anywhere on its circle around the performer: the
   exact need over the circle, sideways (its furthest is between the edge and
   the near side) and up and down (its near or its far side). Cheap enough to
   run every frame for the few leg points Footwork follows. */
export function followNeed(points,targetY,aspect){
 const across=1/(TAN*aspect);let distance=1;
 for(let el=LIMITS.minElevation;el<=LIMITS.maxElevation;el+=10){
  const c=Math.cos(el*RAD),s=Math.sin(el*RAD),wide=Math.hypot(across,c);
  for(const p of points){
   const rho=Math.hypot(p[0],p[2]),h=p[1]-targetY;
   const near=(Math.abs(h*c-rho*s)+PAD)/TAN+rho*c,far=(Math.abs(h*c+rho*s)+PAD)/TAN-rho*c;
   distance=Math.max(distance,Math.max(near,far,rho*wide+PAD*across)+h*s+PAD);
  }
 }
 return distance*MARGIN;
}

/** Unit vectors for a camera at this azimuth/elevation: back (target → eye), right, up. */
export function basis(azimuth,elevation){
 const a=azimuth*RAD,e=elevation*RAD,back=[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)];
 const right=[Math.cos(a),0,-Math.sin(a)],up=[back[1]*right[2]-back[2]*right[1],back[2]*right[0]-back[0]*right[2],back[0]*right[1]-back[1]*right[0]];
 return {back,right,up};
}

/* One distance per focus and screen shape that fits every point from every
   allowed angle, so turning or tilting never changes the zoom. For each angle
   the table keeps the tallest need (aspect-free) and, for width, the deepest
   point per 1 cm band of sideways reach, so a new screen shape costs only a lookup. */
const BAND=.01,tables=new WeakMap();
function angleTable(f){
 if(!tables.has(f))for(const _ of tableWork(f));
 return tables.get(f);
}
function* tableWork(f){
 const n=f.points.length,X=new Float64Array(n),Y=new Float64Array(n),Z=new Float64Array(n);let reach=0;
 f.points.forEach((p,i)=>{X[i]=p[0];Y[i]=p[1]-f.targetY;Z[i]=p[2];reach=Math.max(reach,Math.hypot(p[0],p[2]));});
 const bands=new Float64Array(Math.floor(reach/BAND)+2),rows=[];
 for(let el=LIMITS.minElevation;el<=LIMITS.maxElevation;el+=5)for(let az=0;az<360;az+=5){
  const {back,right,up}=basis(az,el);let tall=-Infinity;bands.fill(-Infinity);
  for(let i=0;i<n;i++){
   const depth=X[i]*back[0]+Y[i]*back[1]+Z[i]*back[2];
   tall=Math.max(tall,(Math.abs(X[i]*up[0]+Y[i]*up[1]+Z[i]*up[2])+PAD)/TAN+depth);
   const band=Math.floor(Math.abs(X[i]*right[0]+Z[i]*right[2])/BAND);if(depth>bands[band])bands[band]=depth;
  }
  const wide=[];let deepest=-Infinity;
  for(let band=bands.length-1;band>=0;band--)if(bands[band]>deepest){deepest=bands[band];wide.push((band+1)*BAND+PAD,deepest);}
  rows.push({tall,wide});yield;
 }
 tables.set(f,rows);
}
export function fitDistance(f,aspect){
 let distance=1;
 for(const {tall,wide} of angleTable(f)){
  distance=Math.max(distance,tall+PAD);
  for(let i=0;i<wide.length;i+=2)distance=Math.max(distance,wide[i]/(TAN*aspect)+wide[i+1]+PAD);
 }
 return distance*MARGIN;
}

/* The first step closer. A quarter closer cut the kicking foot off in every fourth pose: the usual distance fits the form from every side at once, but
   not with a quarter to spare. So this step goes as near as the whole form fits from this side, with the best height to look at. It is the same
   for the whole lesson: nothing moves in and out with the kicks. */
const NEAR_PAD=.07;
export function nearFit(f,azimuth,elevation,aspect){
 const {back,right,up}=basis(azimuth,elevation),n=f.points.length,deep=new Float64Array(n),high=new Float64Array(n),wide=new Float64Array(n);
 f.points.forEach((p,i)=>{deep[i]=p[0]*back[0]+p[1]*back[1]+p[2]*back[2];high[i]=p[0]*up[0]+p[1]*up[1]+p[2]*up[2];wide[i]=(Math.abs(p[0]*right[0]+p[2]*right[2])+NEAR_PAD)/(TAN*aspect);});
 const need=y=>{let far=1;for(let i=0;i<n;i++)far=Math.max(far,deep[i]-y*back[1]+Math.max(wide[i],(Math.abs(high[i]-y*up[1])+NEAR_PAD)/TAN));return far;};
 // (the need has one lowest point: a third of the range goes away with each round)
 let low=f.targetY-.4,top=f.targetY+.4;
 for(let i=0;i<14;i++){const a=low+(top-low)/3,b=top-(top-low)/3;if(need(a)<need(b))top=b;else low=a;}
 const targetY=(low+top)/2;return {targetY,distance:need(targetY)};
}

/* Which way the performer stands at each moment, in degrees that go on counting (a turn to the left adds), so that the camera goes round the same
   way as she does. It is the way of the stance: hips that open for a kick or a punch are no turn. She listens first and turns then, so a new way
   counts from the moment her body has begun to turn. Null for a motion that has no such plans. */
export function createFacing({referencePlans:plans,CHAPTERS,indexAtTime,poseAtTime}={}){
 if(!plans?.length||!CHAPTERS||!indexAtTime)return null;
 const ways=[];plans.forEach((plan,i)=>ways.push(i?ways[i-1]+(plan.dyaw||0):plan.after?.facing||0));
 const begins=new Map();
 function begin(i){
  if(begins.has(i))return begins.get(i);
  const {start,at}=CHAPTERS[i],from=poseAtTime(start).yaw;let t=start;
  while(t<at&&Math.abs(wrap(poseAtTime(t).yaw-from))<15)t+=.05;
  begins.set(i,Math.min(t,at));return begins.get(i);
 }
 return time=>{const i=indexAtTime(time);return i&&ways[i]!==ways[i-1]&&time<begin(i)?ways[i-1]:ways[i];};
}
/* The way round behind her: it sets off and arrives softly, never goes past the place, and takes about two and a half seconds for half a circle. */
const SWING=Object.freeze({soft:.4,fastest:100});

/** Plain-language direction for the status line: where the camera stands relative to the starting stance. */
export function directionName(azimuth){
 const names=['front','front-left','left side','back-left','back','back-right','right side','front-right'];
 return names[((Math.round(wrap(azimuth)/45)%8)+8)%8];
}
export function heightName(elevation){return elevation<8?'level':elevation<35?'slightly above':elevation<55?'above':'high above';}

/* Footwork looks this far around the current lesson time, so it widens before a kick starts and settles back after it lands. */
export const FOLLOW=Object.freeze({before:.25,after:.75,step:.05,outMs:80,inMs:450,aimMs:150});
export function createCameraRig({framing,aspect=1,reducedMotion=()=>false,sample=null,duration=0,facing=null,side='front-left'}={}){
 const fits=new Map(),legCache=new Map();let shape=aspect,time=0,followed=null,near=null;
 const fitFor=(focus,a=shape)=>{const key=focus+'@'+a.toFixed(2);if(!fits.has(key))fits.set(key,fitDistance(framing[focus],a));return fits.get(key);};
 const goal={azimuth:SIDES[side]??DEFAULT_CAMERA.azimuth,elevation:DEFAULT_CAMERA.elevation,zoom:DEFAULT_CAMERA.zoom,focus:'whole'};
 /* “Always behind her”: null, or how far beside her back somebody has dragged the camera. */
 let aside=null;const swing={at:0,speed:0,time:0},behind=()=>facing(time)+180+aside;
 const following=()=>goal.focus==='feet'&&!!sample&&!reducedMotion();
 function followGoal(){
  const key=time.toFixed(3)+'@'+shape.toFixed(2);if(followed?.key===key)return followed;
  /* Samples sit on a fixed 0.05 s grid, so each new frame usually needs only one new pose. */
  const pts=[],first=Math.floor((time-FOLLOW.before)/FOLLOW.step),last=Math.ceil((time+FOLLOW.after)/FOLLOW.step);
  for(let k=first;k<=last;k++){if(!legCache.has(k)){legCache.set(k,legPoints(sample(clamp(k*FOLLOW.step,0,duration))));if(legCache.size>96)legCache.delete(legCache.keys().next().value);}pts.push(...legCache.get(k));}
  pts.push(...legPoints(sample(clamp(time,0,duration))));
  let lo=Infinity,hi=-Infinity;for(const p of pts){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);}
  /* Never wider than the steady whole-lesson leg framing, which holds every kick from every angle. */
  const targetY=(lo+hi)/2,need=followNeed(pts,targetY,shape),steady=fitFor('feet');
  followed=need<steady?{key,targetY,distance:need}:{key,targetY:framing.feet.targetY,distance:steady};return followed;
 }
 const now={azimuth:goal.azimuth,elevation:goal.elevation};
 /* Whole body, closer than usual: up to the first step the whole form stays in the picture, and each further step is a real one from there. */
 const closer=()=>goal.focus==='whole'&&goal.zoom>1+1e-9;
 function nearGoal(){
  const key=[now.azimuth.toFixed(1),now.elevation.toFixed(1),shape.toFixed(2)].join();
  if(near?.key!==key)near={key,...nearFit(framing.whole,now.azimuth,now.elevation,shape)};return near;
 }
 const usualDistance=()=>(following()?followGoal().distance:fitFor(goal.focus))/goal.zoom;
 const goalDistance=()=>closer()?Math.max(usualDistance(),nearGoal().distance*Math.min(1,FIRST_STEP/goal.zoom)):usualDistance();
 const goalAim=()=>{if(following())return followGoal().targetY;const usual=framing[goal.focus].targetY;return closer()?usual+(nearGoal().targetY-usual)*Math.min(1,(goal.zoom-1)/(FIRST_STEP-1)):usual;};
 now.distance=goalDistance();now.targetY=goalAim();
 let last=null,framingPushes=0;
 /* Framing guard for every focus, run after each easing step and each drag, pinch or resize.
    It projects this frame's points for the focus (Whole body: head, hands, feet and joints; Armwork:
    head and arms; Footwork: knees and feet) at the current angle, aim and screen shape. If any would
    fall outside the frame, the camera moves straight back along its current line of sight by exactly
    enough. Moving back along the view axis only widens the view, so a focus change, a jump to another
    pose or a resize can't crop the body while the aim is still easing. A manual zoom-in past the first
    step (in Armwork and Footwork: past 1×) is a deliberate crop and is left alone. */
 const GUARD_PAD=.05;
 function keepInFrame(){
  if(!sample||goal.zoom>(goal.focus==='whole'?FIRST_STEP:1)+1e-9)return;
  const pts=focusPoints(sample(clamp(time,0,duration)))[goal.focus],{back,right,up}=basis(now.azimuth,now.elevation);
  let need=0;
  for(const p of pts){
   const x=p[0],y=p[1]-now.targetY,z=p[2],depth=x*back[0]+y*back[1]+z*back[2];
   need=Math.max(need,depth+(Math.abs(x*right[0]+z*right[2])+GUARD_PAD)/(TAN*shape),depth+(Math.abs(x*up[0]+y*up[1]+z*up[2])+GUARD_PAD)/TAN);
  }
  if(need<=now.distance)return;
  if(need-now.distance>.002)framingPushes++;
  now.distance=need;
 }
 function snap(){now.azimuth=goal.azimuth;now.elevation=goal.elevation;now.distance=goalDistance();now.targetY=goalAim();}
 function settle(){if(reducedMotion())snap();}
 /* A turn that somebody asks for ends “Always behind her”: the camera then stays where they put it. */
 function leave(){aside=null;}
 function goBehind(dt){
  const to=behind(),left=to-swing.at,jumped=Math.abs(time-swing.time)>.5;swing.time=time;goal.azimuth=wrap(to);
  if(jumped||(Math.abs(left)<.05&&Math.abs(swing.speed)<.5)){swing.at=to;swing.speed=0;now.azimuth=goal.azimuth;return false;}   // (another pose was chosen: she stands there at once, and so does the camera)
  // A spring that does not swing, held below the greatest speed. Small steps keep it calm on a slow phone too.
  for(let rest=dt/1000;rest>1e-6;){const step=Math.min(rest,.01),w=2/SWING.soft,gap=Math.sign(to-swing.at)*Math.min(Math.abs(to-swing.at),SWING.fastest*SWING.soft);swing.speed+=(w*w*gap-2*w*swing.speed)*step;swing.at+=swing.speed*step;rest-=step;}
  now.azimuth=wrap(swing.at);return true;
 }
 const rig={
  get state(){return {azimuth:goal.azimuth,elevation:goal.elevation,zoom:goal.zoom,focus:goal.focus,distance:goalDistance(),behindHer:aside!==null};},
  get current(){return {...now};},
  get aspect(){return shape;},
  /** How many times the framing guard moved the camera back (by more than 2 mm). */
  get framingPushes(){return framingPushes;},
  /* Keys and buttons ease to the new angle. */
  turn(deg){leave();goal.azimuth=wrap(goal.azimuth+deg);settle();},
  /* Next multiple of 45° in that direction, so steps land on named sides. */
  turnToNext(dir){leave();const q=goal.azimuth/45;goal.azimuth=wrap(dir>0?(Math.floor(q+1e-6)+1)*45:(Math.ceil(q-1e-6)-1)*45);settle();},
  tilt(deg){goal.elevation=clamp(goal.elevation+deg,LIMITS.minElevation,LIMITS.maxElevation);settle();},
  zoomBy(f){goal.zoom=clamp(goal.zoom*f,LIMITS.minZoom,LIMITS.maxZoom);settle();},
  setFocus(name){if(!FOCUS[name])return false;goal.focus=name;goal.zoom=1;settle();return true;},
  /** Lesson time without easing, for tests and the first frame. */
  at(t){time=Number(t)||0;keepInFrame();return rig;},
  reset(){rig.stand('front-left');},
  /* To one of the eight sides, at the usual height and distance. */
  stand(name){leave();Object.assign(goal,{azimuth:SIDES[name],elevation:DEFAULT_CAMERA.elevation,zoom:DEFAULT_CAMERA.zoom});settle();},
  /* Behind her, and round with her when she turns. It goes the short way there. */
  stayBehind(){
   if(!facing)return false;aside=0;const to=behind();swing.at=to+wrap(now.azimuth-to);swing.speed=0;swing.time=time;
   Object.assign(goal,{azimuth:wrap(to),elevation:DEFAULT_CAMERA.elevation,zoom:DEFAULT_CAMERA.zoom});settle();return true;
  },
  preset(name){const p=PRESETS[name];if(!p)return false;leave();Object.assign(goal,p,{zoom:1});snap();return true;},
  /* Dragging and pinching follow the pointer directly. */
  drag(dAz,dEl){
   // Behind her a drag looks past her a little, and the camera still goes round with her; a longer one takes it away from there. (A finger that only presses the picture always drags it a little.)
   if(aside!==null&&Math.abs(aside+dAz)<=45){aside+=dAz;swing.at+=dAz;}else leave();
   goal.azimuth=wrap(goal.azimuth+dAz);goal.elevation=clamp(goal.elevation+dEl,LIMITS.minElevation,LIMITS.maxElevation);now.azimuth=aside===null?goal.azimuth:wrap(swing.at);now.elevation=goal.elevation;keepInFrame();
  },
  pinch(f){goal.zoom=clamp(goal.zoom*f,LIMITS.minZoom,LIMITS.maxZoom);now.distance=goalDistance();keepInFrame();},
  /* A new screen shape reframes at once rather than drifting. */
  setAspect(a){if(!(a>0))return;shape=a;now.distance=Math.max(now.distance,goalDistance());keepInFrame();},
  /** Advance easing at this clock time (ms), for this lesson time (s); returns true while still moving. */
  update(ms,lessonTime=time){
   const dt=last===null?16:Math.min(100,Math.max(0,ms-last));last=ms;time=Number(lessonTime)||0;
   if(reducedMotion()){if(aside!==null){goal.azimuth=wrap(behind());Object.assign(swing,{at:behind(),speed:0,time});}snap();return false;}
   const rate=tau=>1-Math.exp(-dt/tau),k=rate(TAU);let moving=false;
   const ease=(cur,target,eps,step=k)=>{const d=target-cur;if(Math.abs(d)<eps)return target;moving=true;return cur+d*step;};
   if(aside!==null)moving=goBehind(dt);
   else{const turn=ease(0,wrap(goal.azimuth-now.azimuth),.05);now.azimuth=turn===wrap(goal.azimuth-now.azimuth)?goal.azimuth:wrap(now.azimuth+turn);}
   now.elevation=ease(now.elevation,goal.elevation,.05);
   const far=goalDistance(),aim=goalAim(),tracking=following();
   /* Footwork backs out quickly and moves in slowly; other changes ease evenly. */
   now.distance=ease(now.distance,far,.002,tracking?rate(far>now.distance?FOLLOW.outMs:FOLLOW.inMs):k);
   now.targetY=ease(now.targetY,aim,.001,tracking?rate(FOLLOW.aimMs):k);
   keepInFrame();
   if(!moving)last=null;
   return moving;
  },
  /** Eye and look-at target for a performer whose pelvis is here. */
  place(pelvis){const {back}=basis(now.azimuth,now.elevation),target=[pelvis[0],now.targetY,pelvis[2]];return {target,eye:target.map((v,i)=>v+back[i]*now.distance),distance:now.distance};},
  label(){const s=rig.state,zoom=Math.round(s.zoom*100);return `Camera ${s.behindHer?'always behind her':directionName(s.azimuth)}, ${heightName(s.elevation)}. ${FOCUS[s.focus]}${zoom===100?'':`, zoom ${zoom}%`}.`;},
 };
 if(side===BEHIND_HER&&facing){rig.stayBehind();now.azimuth=goal.azimuth;swing.at=behind();}
 return rig;
}
