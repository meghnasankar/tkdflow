/* Two ways to look that have to hold in every place of all 23 lessons: the first step of “Zoom in”, which must not cut off a kicking foot,
   and “Always behind her”, which goes round with her calmly. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCameraRig,createFacing,framingPoints,basis,wrap,SIDES,DEFAULT_CAMERA,FIRST_STEP,BEHIND_HER,FOV} from '../js/animation/camera-rig.js';
import {applyCameraAction,BUTTON_ACTIONS} from '../js/animation/camera-input.js';
import {createFormMotion} from '../js/animation/form-motion.js';
import * as T1 from '../js/animation/taegeuk-1-motion.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const motions=JSON.parse(read('data/forms.json')).map(f=>[f.id,f.id==='taegeuk-1'?T1:createFormMotion(JSON.parse(read(`data/lessons/${f.id}.json`)))]);
const TAN=Math.tan(FOV/2*Math.PI/180);
const framings=new Map(motions.map(([id,m])=>[id,framingPoints(m.poseAtTime,m.DURATION)]));

/* Head, joints, fingertips and the corners of the soles in one pose, from where she stands. */
function body(p){
 const o=p.pelvis,rel=v=>[v[0]-o[0],v[1],v[2]-o[2]],out=[rel([o[0],o[1]+.8,o[2]])];
 for(const side of ['left','right']){
  const a=p.arms[side],l=p.legs[side],d=a.wrist.map((v,i)=>v-a.elbow[i]),n=Math.hypot(...d)||1,y=(l.yaw||0)*Math.PI/180;
  out.push(...[a.elbow,a.wrist,a.wrist.map((v,i)=>v+d[i]/n*.1),l.knee,l.ankle].map(rel));
  for(const x of [-.065,.065])for(const z of [-.055,.18])out.push(rel([l.ankle[0]+x*Math.cos(y)+z*Math.sin(y),l.ankle[1]-.07,l.ankle[2]-x*Math.sin(y)+z*Math.cos(y)]));
 }
 return out;
}
/* The furthest point from the middle of the picture; 1 is its edge. */
function furthest(rig,points){
 const {eye}=rig.place([0,0,0]),{back,right,up}=basis(rig.current.azimuth,rig.current.elevation);let worst=0;
 for(const p of points){const q=p.map((v,i)=>v-eye[i]),dot=v=>q[0]*v[0]+q[1]*v[1]+q[2]*v[2],depth=-dot(back);worst=Math.max(worst,Math.abs(dot(right)/(depth*TAN*rig.aspect)),Math.abs(dot(up)/(depth*TAN)));}
 return worst;
}
const settle=(rig,time=0)=>{let ms=0;for(let i=0;i<400&&rig.update(ms+=16,time);i++);};

test('the first step of “Zoom in” keeps the whole body in the picture, in all 748 places, from all eight sides, and still comes nearer',()=>{
 let places=0;const cut=[];
 for(const [id,m] of motions){
  const poses=m.CHAPTERS.map(c=>body(m.poseAtTime(c.at)));places+=poses.length;
  for(const aspect of [.75,1.57,1.9])for(const [side,azimuth] of Object.entries(SIDES)){
   const rig=createCameraRig({framing:framings.get(id),aspect,side}),usual=rig.current.distance;
   assert.ok(Math.abs(wrap(rig.current.azimuth-azimuth))<1e-6);rig.zoomBy(FIRST_STEP);settle(rig);
   assert.ok(rig.current.distance<usual/(aspect<1?1.05:1.15),`${id} ${side} ${aspect}: ${(usual/rig.current.distance).toFixed(2)} times nearer`);
   poses.forEach((points,i)=>{const far=furthest(rig,points);if(far>1)cut.push(`${id} ${i} ${side} ${aspect}: ${far.toFixed(3)}`);});
  }
 }
 assert.equal(places,748);assert.deepEqual(cut,[]);
});

test('between the poses too, at the height of a kick, and also when somebody tilts and turns the camera there',()=>{
 for(const [id,m] of motions){
  const all=[];for(let t=.05;t<m.DURATION;t+=.25)all.push(...body(m.poseAtTime(t)));
  const rig=createCameraRig({framing:framings.get(id),aspect:1.57});rig.zoomBy(FIRST_STEP);settle(rig);
  for(const [turn,tilt] of [[0,0],[25,0],[60,15],[70,-10],[95,25]]){rig.drag(turn,tilt);settle(rig);const far=furthest(rig,all);assert.ok(far<=1,`${id} at ${rig.current.azimuth}, ${rig.current.elevation}: ${far.toFixed(3)}`);}
 }
});

test('the first step holds one distance through the whole lesson, and the next one is a real step nearer',()=>{
 const [,m]=motions.find(([id])=>id==='koryo'),rig=createCameraRig({framing:framings.get('koryo'),aspect:1.57,sample:m.poseAtTime,duration:m.DURATION});
 rig.zoomBy(FIRST_STEP);settle(rig);const near=rig.current.distance;let ms=1e6;
 for(let t=0;t<m.DURATION;t+=.2){rig.update(ms+=16,t);assert.equal(rig.current.distance,near);}
 assert.equal(rig.framingPushes,0);rig.zoomBy(FIRST_STEP);settle(rig,m.DURATION);assert.ok(Math.abs(rig.current.distance-near/FIRST_STEP)<1e-6);
});

test('“Always behind her” knows the way she stands in all 748 places',()=>{
 let places=0;
 for(const [id,m] of motions){const facing=createFacing(m);assert.ok(facing,id);m.CHAPTERS.forEach((c,i)=>{places++;const way=m.referencePlans[i].after.facing;assert.ok(Math.abs(wrap(facing(c.at)-way))<.01,`${id} ${i}`);});}
 assert.equal(places,748);assert.equal(createFacing({}),null,'a figure without a form has nothing to follow');
});

const behind=(m,id,o={})=>createCameraRig({framing:framings.get(id),aspect:1.57,facing:createFacing(m),side:BEHIND_HER,...o});
const off=(rig,m,t)=>Math.abs(wrap(rig.current.azimuth-createFacing(m)(t)-180));
test('it goes round softly: never faster than 100 degrees a second, never past the place, and it is behind her again when she stands',()=>{
 let late=0,places=0;
 for(const [id,m] of motions){
  const facing=createFacing(m),rig=behind(m,id),at=m.CHAPTERS.map(c=>c.at);let ms=0,before=rig.current.azimuth,speed=0,k=1;
  assert.ok(off(rig,m,0)<.1,`${id}: it begins behind her`);
  for(let t=1/60;t<=m.DURATION;t+=1/60){
   const gap=wrap(facing(t)+180-before);rig.update(ms+=1000/60,t);const now=rig.current.azimuth,v=wrap(now-before)*60,rest=wrap(facing(t)+180-now);
   assert.ok(Math.abs(v)<=101,`${id} ${t.toFixed(2)}: ${v.toFixed(0)} degrees a second`);assert.ok(Math.abs(v-speed)<=16,`${id} ${t.toFixed(2)}: no jolt (${speed.toFixed(0)} to ${v.toFixed(0)})`);
   if(Math.abs(gap)<170&&Math.abs(gap)>.5)assert.ok(rest*gap>=-.01,`${id} ${t.toFixed(2)}: not past her back`);
   before=now;speed=v;if(k<at.length&&t>=at[k]){places++;if(Math.abs(rest)>30)late++;k++;}
  }
 }
 assert.ok(places>=720);assert.ok(late<=12,`${late} of ${places} movements end before the camera has come round`);
});

test('with reduced motion, and when another movement is chosen, it stands behind her at once',()=>{
 const [id,m]=motions.find(([name])=>name==='taegeuk-2');
 const calm=behind(m,id,{reducedMotion:()=>true});let ms=0;for(let t=0;t<m.DURATION;t+=.1){calm.update(ms+=100,t);assert.ok(off(calm,m,t)<.1,`${t}`);}
 const rig=behind(m,id);for(const c of [...m.CHAPTERS].reverse()){rig.update(ms+=16,c.at);assert.ok(off(rig,m,c.at)<.1);}
});

test('a small drag looks past her and the camera still goes round; a long one, a turn, a side or Reset ends it, and then nothing follows her',()=>{
 const [id,m]=motions.find(([name])=>name==='taegeuk-1'),turned=m.CHAPTERS.find(c=>Math.abs(wrap(createFacing(m)(c.at)-createFacing(m)(0)))>80).at;
 let rig=behind(m,id);rig.drag(20,5);assert.equal(rig.state.behindHer,true);rig.update(16,turned);assert.ok(Math.abs(off(rig,m,turned)-20)<.1);assert.match(rig.label(),/^Camera always behind her/);
 for(const [name,end] of [['a long drag',r=>r.drag(80,0)],['a turn',r=>r.turn(15)],...['left','right','reset','behind'].map(name=>[name,r=>applyCameraAction(r,BUTTON_ACTIONS[name])])]){
  rig=behind(m,id);end(rig);assert.equal(rig.state.behindHer,false,name);settle(rig);const there=rig.state.azimuth;rig.update(1e6,turned);settle(rig,turned);assert.equal(rig.state.azimuth,there,name);
 }
 assert.equal(createCameraRig({framing:framings.get(id)}).stayBehind(),false);assert.equal(createCameraRig({framing:framings.get(id)}).current.azimuth,DEFAULT_CAMERA.azimuth);
});
