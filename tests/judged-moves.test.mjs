/* Moves for which the rules of the Korean federation (2026, pp. 47–65) and the cards of the German federation (2025, pp. 7–25) say what a
   referee looks for, measured on the figure: how high a kick, an elbow or a fist ends, and which parts of a move belong together. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apply,av,motions,posed,restPositions,weightsOf} from './helpers/detailed-avatar.mjs';
import {facing} from './helpers/drawn-hand.mjs';
import {MARKS,FIST} from './helpers/sourced-measures.mjs';
import {rotY,sub} from '../js/animation/motion-math.js';

const held=(form,n)=>motions[form].poseAtIndex(n-1),up=(p,v)=>v[1]-p.pelvis[1],other=side=>side==='left'?'right':'left';
const own=(p,v)=>rotY(sub(v,p.pelvis),-p.chestYaw);   // seen from the chest, x to the performer's left
const knuckles=(p,side)=>{const {wrist:w,elbow:e}=p.arms[side],l=Math.hypot(...sub(w,e));return w.map((v,i)=>v+(v-e[i])/l*FIST);};
const SOLE=.07;   // m: from the ankle down to the sole
/** n moments of a move, from its start to its end. */
const along=(form,n,count=100)=>{const m=motions[form],c=m.CHAPTERS[n-1];return Array.from({length:count+1},(_,k)=>m.poseAtTime(c.start+(c.at-c.start)*k/count));};

test('Koryo: the second side kick is at the height of the face, the first as low as the knee',()=>{
 for(const [low,high,side] of [[3,4,'right'],[9,10,'left']]){
  const a=held('koryo',low),b=held('koryo',high);
  const chin=motions.koryo.poseAtTime(0).pelvis[1]+MARKS.chin,foot=b.legs[side].ankle[1];   // of a person of her size who stands in front of her
  assert.ok(foot>chin-.01,`${high}: ${foot.toFixed(2)} m over the floor, a chin is at ${chin.toFixed(2)}`);
  assert.ok(up(a,a.legs[side].ankle)<-.2,`${low}: ${up(a,a.legs[side].ankle).toFixed(2)}`);
 }
});

test('Taegeuk 8: the first of the two kicks near the end is head high, the one at the start is over the belt',()=>{
 const kick=(n,side)=>{const p=held('taegeuk-8',n);return up(p,p.legs[side].ankle);},sides=motions['taegeuk-8'].referencePlans;
 assert.ok(kick(27,sides[26].kick.side)>MARKS.shoulder,`27: ${kick(27,sides[26].kick.side).toFixed(2)}`);
 assert.ok(kick(4,sides[3].kick.side)>-.05,`4: ${kick(4,sides[3].kick.side).toFixed(2)}`);
});

test('elbows and pulling uppercuts end as high as the chin',()=>{
 const near=(name,v)=>assert.ok(Math.abs(v-MARKS.chin)<.04,`${name}: ${v.toFixed(3)}, the chin ${MARKS.chin}`);
 for(const [form,n,side] of [['taegeuk-5',16,'right'],['taegeuk-5',18,'left'],['taegeuk-8',33,'right'],['taegeuk-8',37,'left'],['pyongwon',6,'right'],['pyongwon',19,'left']]){const p=held(form,n);near(`${form} ${n}, elbow`,up(p,p.arms[side].elbow));}
 for(const [form,n,side] of [['taegeuk-8',11,'right'],['taegeuk-8',13,'left'],['taebaek',18,'right'],['taebaek',25,'left']]){const p=held(form,n);near(`${form} ${n}, fist`,up(p,knuckles(p,side)));}
});

/* The drawn ears (they stick out at the sides of the head) and fists. */
const SKIN={ear:{left:[],right:[]},fist:{left:[],right:[]}};
restPositions('skin').forEach((v,i)=>{const x=Math.abs(v.x);if(v.y>1.625&&v.y<1.69&&x>.086&&x<.13)SKIN.ear[v.x>0?'left':'right'].push(i);
 for(const [side,S] of [['left','L'],['right','R']]){const hand=Object.entries(weightsOf('skin',i)).reduce((n,[bone,w])=>n+(new RegExp(`^(hand|thumb.|index.|middle.|ring.|pinky.)\\.${S}$`).test(bone)?w:0),0);if(hand>.8)SKIN.fist[side].push(i);}});

test('Pyongwon: the fist of the rising elbow ends beside the ear, not over it',()=>{
 for(const [n,side] of [[6,'right'],[19,'left']]){
  const p=held('pyongwon',n);apply(p);av.root.updateMatrixWorld(true);
  const [ear,fist]=['ear','fist'].map(k=>SKIN[k][side].map(i=>posed('skin',i)));assert.ok(ear.length>10&&fist.length>1000);
  const middle=ear.reduce((s,v)=>s+v.y,0)/ear.length,low=Math.min(...fist.map(v=>v.y)),gap=Math.min(...fist.map(f=>Math.min(...ear.map(e=>e.distanceTo(f)))));
  assert.ok(low<middle-.01,`${n}: the whole fist is ${((low-middle)*100).toFixed(1)} cm over the middle of the ear`);
  assert.ok(gap>.01&&gap<.045,`${n}: ${(gap*100).toFixed(1)} cm between the fist and the ear`);
 }
});

test('the pressing hand goes down while the other hand thrusts',()=>{
 for(const [form,n,side] of [['taegeuk-4',3,'right'],['taegeuk-4',5,'left'],['taebaek',32,'right']]){
  const way=along(form,n),thrust=way.map(p=>own(p,p.arms[side].wrist)[2]),press=way.map(p=>own(p,p.arms[other(side)].wrist)[1]),last=way.length-1;
  // From the moment the thrusting hand leaves the hip: the other still has most of its way down before it.
  let start=last;while(start>0&&thrust[start-1]<thrust[start]-1e-4||thrust[start]>thrust[last]-.02)start--;
  const top=Math.max(...press.slice(start-10));
  assert.ok(press[start]-press[last]>.7*(top-press[last]),`${form} ${n}: the hand is down before the thrust starts`);
 }
});

test('Keumgang: fingers turned 30 to 45 degrees, the low fist beside the body, the foot to the knee before it stamps',()=>{
 for(const [n,side] of [[3,'right'],[4,'left'],[5,'right']]){const {along:a}=facing(held('keumgang',n),side),turned=Math.atan2(Math.abs(a.x??a[0]),a.y??a[1])*180/Math.PI;assert.ok(turned>=34&&turned<=46,`${n}: ${turned.toFixed(0)} degrees`);}
 for(const n of [9,16,19,26]){const p=held('keumgang',n),x=['left','right'].map(s=>own(p,p.arms[s].wrist)).sort((a,b)=>a[1]-b[1])[0];assert.ok(Math.abs(x[0])<.32,`${n}: the low fist is ${Math.abs(x[0]).toFixed(2)} m beside the middle`);}
 for(const n of [12,15,22,25]){const side=motions.keumgang.referencePlans[n-1].moving,rise=Math.max(...along('keumgang',n).map(p=>p.legs[side].ankle[1]-SOLE-p.legs[other(side)].knee[1]));assert.ok(rise>0,`${n}: the sole stays ${(-rise*100).toFixed(0)} cm below the other knee`);}
});

test('a stamp after a kick comes down one and a half steps ahead, as far as a front stance is long',()=>{
 for(const [form,n] of [['taegeuk-5',33],['sipjin',41]]){
  const m=motions[form],before=held(form,n-1),after=held(form,n),kicked=m.referencePlans[n-2].kick.side,[a,b]=[after.legs[kicked].ankle,before.legs[other(kicked)].ankle],step=Math.hypot(a[0]-b[0],a[2]-b[2]);
  assert.ok(step>.76&&step<.90,`${form} ${n}: ${step.toFixed(2)} m`);
 }
});

test('the side kicks out of the small hinge leave both fists at the hip',()=>{
 for(const [form,n] of [['pyongwon',18],['jitae',30],['jitae',33]]){const p=held(form,n);for(const s of ['left','right']){const w=own(p,p.arms[s].wrist);assert.ok(w[1]<.22,`${form} ${n}, ${s} fist: ${w[1].toFixed(2)} m above the hips`);}}
});
