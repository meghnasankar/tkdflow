/* The figure of "Which move is this?" (move-quiz.html) and of the pages of one technique (techniques/): one renderer and one figure for the whole visit; only the movement changes.
   The look is the lessons' (lesson-view.js). */
import * as THREE from '../../vendor/three/three.module.js';
import {createAvatar} from './avatar.js';
import {createStage,createLights,createContactShadows} from './stage.js';
import {createCameraRig,wrap,FOV} from './camera-rig.js';
import {attachCameraInput} from './camera-input.js';
import {anglesOf} from './move-clip.js';

const ELEVATION=9,FADE=.16;
/** `onError(reason)` when the figure can't be shown: `reason.lost` if a file is missing, otherwise this browser has no 3D. */
export function createMoveView(canvas,{onReady=()=>{},onError=()=>{},onPlay=()=>{},onTurn=()=>{}}={}){
 const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});   // throws where there is no WebGL
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(FOV,1,.1,40);scene.background=new THREE.Color(0xe8edf1);scene.fog=new THREE.Fog(0xe8edf1,8,16);
 const actor=createAvatar({onReady(){onReady();begin();},onError}),contacts=createContactShadows(),lights=createLights(scene);
 scene.add(createStage({size:10}),contacts.root,actor.root);
 let clip=null,rig=null,clock=0,last=0,pace=1,playing=false,paused=false,frame=0,on=true;
 const request=()=>{if(!frame&&on&&clip&&actor.ready)frame=requestAnimationFrame(draw);};
 function draw(now){
  frame=0;const step=last?Math.min(.1,(now-last)/1000):0;last=playing?now:0;
  if(playing){
   clock+=step*pace;
   if(clock>=clip.time.length){if(calm()){clock=clip.time.length;set(false);}else clock=0;}   // with reduced motion it runs once, when asked
  }
  const time=clip.time.at(clock),pose=clip.sample(time);actor.applyPose(pose);contacts.update(pose);lights.follow(pose.pelvis);
  const turning=rig.update(now,time),{eye,target}=rig.place(pose.pelvis);camera.position.set(...eye);camera.lookAt(...target);
  renderer.render(scene,camera);
  /* From the finished pose back to the start there is a cut. It is softened, so that she doesn't seem to jump. */
  const left=clip.time.length-clock;canvas.style.opacity=playing&&!calm()?Math.min(1,left/FADE,.25+clock/FADE).toFixed(2):'1';
  Object.assign(canvas.dataset,{move:clip.id,time:time.toFixed(2),azimuth:rig.current.azimuth.toFixed(0),state:playing?'playing':'still'});
  if(playing||turning)request();
 }
 const set=value=>{playing=value;last=0;onPlay(value);request();};
 /* The first picture is already the movement: nothing is drawn before both the figure and a movement are there. With reduced motion, or
    for someone who has pressed Pause, each question starts with the finished pose, standing still. */
 function begin(){if(!clip||!actor.ready)return;const still=calm()||paused;clock=still?clip.time.length:0;set(!still);
  if(!on)draw(performance.now());   // not on the page yet: one picture, so that the slow first drawing is over before the first question
 }
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;   // not on the page yet
  camera.aspect=w/h;camera.updateProjectionMatrix();rig?.setAspect(camera.aspect);renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);
  if(clip&&actor.ready){cancelAnimationFrame(frame);frame=0;draw(performance.now());}   // at once: a resized canvas is empty until it is drawn
 }
 attachCameraInput(canvas,{onDrag(az,el){rig?.drag(az,el);onTurn('');request();},onPinch(f){rig?.pinch(f);request();}});
 const sizer=new ResizeObserver(size);sizer.observe(canvas);size();
 return {
  get ready(){return actor.ready;},get playing(){return playing;},
  /** Shows this movement from its start and from the side its question starts from. */
  show(next){
   clip=next;rig=createCameraRig({framing:next.framing,aspect:camera.aspect,reducedMotion:calm,sample:next.sample,duration:next.duration});
   const {start,front}=anglesOf(next);
   rig.drag(start-rig.state.azimuth,ELEVATION-rig.state.elevation);onTurn(start===front?'front':'');begin();
  },
  play(value){paused=!value;if(value&&clip&&clock>=clip.time.length)clock=0;set(value);},
  /** Half as fast, for the pages of one technique (js/pages/basic.js). */
  slow(value){pace=value?.5:1;},
  look(name){if(!rig)return;rig.turn(wrap(anglesOf(clip)[name]-rig.state.azimuth));rig.tilt(ELEVATION-rig.state.elevation);onTurn(name);request();},
  /** Nothing is drawn while the figure isn't on the page. */
  rest(value){on=!value;last=0;if(value){cancelAnimationFrame(frame);frame=0;}else{size();request();}},
 };
}
