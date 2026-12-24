import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {facing as palmOf} from './helpers/drawn-hand.mjs';import {createFormMotion} from '../js/animation/form-motion.js';import * as original from '../js/animation/taegeuk-1-motion.js';import {POSES} from '../js/lessons/taegeuk-1-data.js';import {narratedMotion} from '../js/animation/narrated-motion.js';import {rotY,sub} from '../js/animation/motion-math.js';import {drawnTurn} from '../js/lib/technique-facts.js';
const json=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url))),forms=json('data/forms.json'),base=id=>id==='taegeuk-1'?{...original,POSES}:createFormMotion(json('data/lessons/'+id+'.json')),motions=new Map(forms.map(f=>{const b=base(f.id),d=json('data/narration/'+f.id+'.json');return[f.id,{b,d,m:narratedMotion(b,d,f.id)}];})),distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
// A held hand as the technique has it: from the pelvis, ahead along the way the stance faces (the chest may be half turned from that).
const ahead=(p,side)=>rotY(p.after.hands[side],(p.after.chestYaw??p.after.yaw)-p.after.facing);
test('all spoken turn directions agree with the rendered body and prescribed turn path',()=>{
 let turns=0;const unsaid=[];for(const {b,d,m} of motions.values())for(let i=1;i<d.cues.length;i++){
  const c=m.CHAPTERS[i],turn=d.cues[i].text.match(/(?:Turn|Pivot) (left|right)|Turn all the way around to the (left|right)|three-quarter turn to (?:your|the) (left|right)/i),p=b.referencePlans[i],delta=drawnTurn(p,b.referencePlans[i-1]),label=d.cues[i].turn;
  // What is spoken is how far the performer is seen to turn to face (dyaw; after a side kick thrown out to the side, with its landing). The drawn hips turn with it, plus or minus what the stance or the kick
  // before it had them turned from the way she faces: a roundhouse leaves them 65 degrees over.
  assert.ok(Math.abs(m.poseAtTime(c.at).yaw-m.poseAtTime(c.start).yaw-p.hipTurn)<1e-6,d.lessonId+' pose '+(i+1)+': the drawn body turns as planned');
  const off=yaw=>Math.abs(((yaw%360)+540)%360-180);assert.ok(off(p.hipTurn-p.dyaw)<=off(p.before.yaw-(p.before.facing??p.before.yaw))+off(p.after.yaw-p.after.facing)+1e-6,d.lessonId+' pose '+(i+1)+': the hips turn with it');
  if(p.entry?.turn)assert.ok(Math.sign(p.entry.turn)===Math.sign(p.dyaw),'Prescribed turn path was reversed');
  if(turn){turns++;assert.ok(((turn[1]||turn[2]||turn[3])==='left'?1:-1)*delta>0,d.lessonId+' pose '+(i+1));}
  if(p.returning)continue;   // (the ready position at the end carries no label)
  assert.deepEqual(label??null,Math.abs(delta)<45?null:{side:delta>0?'left':'right',degrees:Math.abs(delta)},d.lessonId+' pose '+(i+1)+': the label over the view');
  if(!turn!==!label)unsaid.push(d.lessonId+' pose '+(i+1));
 }assert.ok(turns>150);
 assert.deepEqual(unsaid,[],'the voice and the label name the same turns');
 const t=motions.get('taegeuk-1').d;assert.match(t.cues[6].text,/Turn right/);assert.match(t.cues[8].text,/Turn left/);
});
test('both active arms survive simultaneous Taebaek high-block/strike and low-palm/spearhand combinations',()=>{
 const b=motions.get('taebaek').b;
 const first=b.referencePlans.find(p=>p.entry?.n===5);assert.ok(first.after.hands.left[1]>.75);assert.ok(ahead(first,'right')[2]>.35);
 const second=b.referencePlans.find(p=>p.entry?.n===20);assert.ok(ahead(second,'right')[2]>.4);
 // The pressing hand is under the thrusting elbow (the WT scoring guidelines take points off where it is not).
 const at=b.poseAtTime(b.CHAPTERS[b.referencePlans.indexOf(second)].at).arms,under=sub(at.right.elbow,at.left.wrist);assert.ok(under[1]>.06&&under[1]<.13&&Math.hypot(under[0],under[2])<.12,under.map(v=>v.toFixed(3)).join(' '));
});
test('source middle opening blocks, high/low diamond arms, and middle Songahm backfists are distinct',()=>{
 for(const id of ['keumgang','koryo','taegeuk-7'])for(const p of motions.get(id).b.referencePlans.filter(p=>p.actions.some(a=>a.type==='opening-block')))for(const side of ['left','right'])assert.ok(p.after.hands[side][1]>.30&&p.after.hands[side][1]<.45,id);   // the wrists at the solar plexus, the fists at the shoulders
 for(const id of ['keumgang','sipjin','taegeuk-6'])for(const p of motions.get(id).b.referencePlans.filter(p=>p.actions.some(a=>a.type==='low-opening-block')))for(const side of ['left','right'])assert.ok(p.after.hands[side][1]<.10,id+' low');
 for(const p of motions.get('keumgang').b.referencePlans.filter(p=>p.actions.some(a=>a.type==='diamond-block'))){const a=p.actions[0];assert.ok(p.after.hands[a.highSide][1]>.75);assert.ok(p.after.hands[a.lowSide][1]<.1);assert.equal(p.entry.duration,10);assert.ok(p.after.feet[p.entry.lift].pitch>=45,'the toes of the raised foot hang down');}
 for(const n of [20,22]){const p=motions.get('songahm-3').b.referencePlans.find(p=>p.entry?.n===n);assert.equal(p.actions[0].height,'middle');const y=p.after.hands[p.actions[0].side][1];assert.ok(y>.25&&y<.40,'middle: '+y);}
});
test('every marked kihap has one audible event at the movement finish; no extra shout at Taegeuk 1 count 10',()=>{
 let shouts=0;for(const {b,d,m} of motions.values()){
  assert.equal(d.effects.filter(e=>e.type==='kihap').length,b.POSES.filter(p=>p.kihap).length);
  for(let i=0;i<b.POSES.length;i++){const e=d.effects.filter(e=>e.type==='kihap'&&e.pose===i);assert.equal(e.length,b.POSES[i].kihap?1:0);if(e.length){shouts++;assert.ok(e[0].start>=d.cues[i].end);const at=(e[0].start+e[0].end)/2;assert.ok(m.poseAtTime(at).kihap>.9);assert.equal(m.poseAtTime(e[0].end+.01).kihap,0);}}
 }assert.ok(shouts>25);assert.equal(POSES[9].kihap,false);assert.equal(POSES[18].kihap,true);
});
test('all 23 optional effect tracks and three original effects are real, integrity-checked audio',()=>{
 const catalog=json('docs/narration/catalog.json');assert.equal(catalog.soundEffects.length,3);
 for(const f of catalog.files){const d=motions.get(f.lessonId).d,bytes=fs.readFileSync(new URL('..'+d.effectsSrc,import.meta.url));assert.equal(bytes.length,f.effects.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.effects.sha256);assert.ok(d.effects.length>10);}
 for(const effect of catalog.soundEffects){const bytes=fs.readFileSync(new URL('../assets/effects/'+effect.name+'.mp3',import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),effect.sha256);assert.ok(effect.duration>.05);assert.ok(effect.duration<=.7);}
});
test('narrated motion has no frame discontinuities across all 748 study poses',()=>{
 let count=0;for(const {b,d,m} of motions.values()){
  for(let i=1;i<d.chapters.length;i++){
   const c=d.chapters[i];for(const t of [c.start,c.at]){const a=m.poseAtTime(Math.max(0,t-1e-5)),z=m.poseAtTime(t+1e-5);for(const side of ['left','right'])for(const part of ['arms','legs'])for(const joint of part==='arms'?['shoulder','elbow','wrist']:['hip','knee','ankle'])assert.ok(distance(a[part][side][joint],z[part][side][joint])<.001,d.lessonId+' pose '+i+' '+joint);}
  }count+=b.CHAPTERS.length;
 }assert.equal(count,748);
});
test('explicit source hand holds remain fixed during ITF kicks, with the required opposite shoulder fist',()=>{
 for(const [id,counts]of [['do-san',[14,18]],['won-hyo',[20,23]],['yul-gok',[8,12]],['joong-gun',[2,5]]]){
  for(const n of counts){const p=motions.get(id).b.referencePlans.find(p=>p.entry?.n===n);assert.equal(p.kick.keepHands,true);assert.deepEqual(p.after.hands,p.before.hands);assert.deepEqual(p.after.open,p.before.open);}
 }
 for(const n of [2,5,14,17]){const p=motions.get('won-hyo').b.referencePlans.find(p=>p.entry?.n===n),side=p.actions[0].side,other=side==='left'?'right':'left';const at=motions.get('won-hyo').b.poseAtTime(p.at),A=at.arms[other],along=sub(A.wrist,A.elbow),l=Math.hypot(...along),fist=rotY(sub(A.wrist.map((v,i)=>v+along[i]/l*.085),at.pelvis),-at.chestYaw);
  // The fist itself (8.5 cm on from the wrist) is in front of the striking side's shoulder, within a hand of its height.
  assert.ok(Math.abs(fist[1]-.455)<.10&&fist[0]*(side==='left'?1:-1)>.10&&fist[2]>.15,'won-hyo '+n+': '+fist.map(v=>v.toFixed(2)));}
 const t=motions.get('taegeuk-6');const kick=t.b.referencePlans.find(p=>p.entry?.n===12&&p.kick),block=t.b.referencePlans.find(p=>p.entry?.n===12&&!p.kick);assert.equal(t.b.POSES[kick.index].kihap,true);assert.equal(t.b.POSES[block.index].kihap,false);assert.equal(kick.entry.turn,0);
 // After that kick the left foot lands ahead and the turn goes RIGHT, three quarters round (DTaF Taegeuk syllabus no. 12; KTA 2026, p. 50).
 assert.equal(block.entry.turn,-270);assert.equal(block.dyaw,-270);
});
test('powerful narrated execution keeps dense speed and acceleration within the smooth-motion envelope',()=>{
 const dt=1/120;for(const {b,d,m} of motions.values()){
  // (a jump goes at the body's own pace, whatever the voice does: tests/form-lessons.test.mjs has its limits)
  const leaps=(b.referencePlans||[]).filter(p=>p.leap).map(p=>{const c=m.CHAPTERS[p.index],hit=c.start+.84*c.duration;return [hit+p.leap.times.gather-.02,hit+p.leap.times.rest+.03];}),leaping=t=>leaps.some(([a,b])=>t>a&&t<b);let previous=m.poseAtTime(0),velocities={},maxSpeed=0,maxAcceleration=0;
  for(let n=1;n<=Math.floor(m.DURATION/dt);n++){const p=m.poseAtTime(n*dt);
   for(const side of ['left','right'])for(const [part,joints]of [['arms',['shoulder','elbow','wrist']],['legs',['hip','knee','ankle']]])for(const joint of joints){const key=side+part+joint,v=p[part][side][joint].map((x,i)=>(x-previous[part][side][joint][i])/dt);assert.ok(v.every(Number.isFinite));if(leaping(n*dt)){velocities[key]=null;continue;}maxSpeed=Math.max(maxSpeed,Math.hypot(...v));if(velocities[key])maxAcceleration=Math.max(maxAcceleration,Math.hypot(...v.map((x,i)=>(x-velocities[key][i])/dt)));velocities[key]=v;}previous=p;
  }assert.ok(maxSpeed<3,d.lessonId+' speed '+maxSpeed);assert.ok(maxAcceleration<18,d.lessonId+' acceleration '+maxAcceleration);
 }
});

test('every source-prescribed 270-degree turn is spoken explicitly as a three-quarter turn',()=>{
 let count=0;for(const {d}of motions.values())for(const cue of d.cues)if(cue.turn?.degrees===270){count++;assert.match(cue.text,new RegExp('^Make a three-quarter turn to (your|the) '+cue.turn.side));}
 assert.equal(count,16);   // with Taegeuk 6's turn to the right
});

/* Koryo's three neck strikes and its two opening blocks, as two official texts have them: the Danish federation's official poomsae book (its text
   calls only movement 27 outward, and its photographs show 28 and 29 palm up; 13 and 15 with the inside of the wrists) and the Korea Taekwondo
   Association's 2026 poomsae rules (pp. 55 and 56: the strike goes inward). */
const palmUp=(m,p,side)=>palmOf(m.poseAtTime(p.at),side).palm[1];
test('Koryo strikes the neck outward once, then twice inward with the palm up',()=>{
 const m=motions.get('koryo').b,strike=n=>m.referencePlans.find(p=>p.entry?.n===n&&p.actions[0].type==='knifehand-strike');
 // How far out to its own side the hand is from the line the stance faces along (the shoulders turn with the strike): at the finish, and at its
 // furthest on the way there.
 const out=(p,side,t)=>{const a=m.poseAtTime(t);return rotY(sub(a.arms[side].wrist,a.pelvis),-p.after.facing)[0]*(side==='left'?1:-1);},furthest=(p,side)=>{let most=-1;for(let t=p.start;t<=p.at;t+=1/30)most=Math.max(most,out(p,side,t));return most;};
 for(const n of [27,28,29]){const p=strike(n),side=p.actions[0].side;assert.ok(p.after.hands[side][1]>.38&&p.after.hands[side][1]<.60,'movement '+n+' at the neck: '+p.after.hands[side][1]);}
 const first=strike(27);assert.ok(palmUp(m,first,first.actions[0].side)<-.7,'the outward strike ends palm down');
 for(const n of [28,29]){const p=strike(n),side=p.actions[0].side,end=out(p,side,p.at);
  assert.ok(palmUp(m,p,side)>.5,'movement '+n+' ends palm up: '+palmUp(m,p,side).toFixed(2));
  assert.ok(Math.abs(end)<.10,'movement '+n+' ends on the middle line: '+end.toFixed(2));assert.ok(furthest(p,side)>end+.15,'movement '+n+' comes in from the side');}
 // The names and the voice are alike for all three: the note says which way the hand goes.
 for(const [n,way]of [[27,/ outward .* palm down\.$/],[28,/ inward .* palm up\.$/],[29,/ inward .* palm up\.$/]]){const p=strike(n);assert.match(m.POSES[p.index].desc,way,'the note of movement '+n);assert.doesNotMatch(m.POSES[p.index+1].desc,/strike/,'the low block keeps its own note');}
});
test('the opening blocks of Koryo and Keumgang turn the palms to the body, those of Taegeuk 7 away from it',()=>{
 let count=0;for(const [id,toBody]of [['koryo',true],['keumgang',true],['taegeuk-7',false]]){const m=motions.get(id).b;
  for(const p of m.referencePlans.filter(p=>p.actions.some(a=>a.type==='opening-block')))for(const side of ['left','right']){count++;
   const a=m.poseAtTime(p.at),faces=palmOf(a,side).palm[2];assert.ok(toBody?faces<-.5:faces>.5,id+' movement '+p.entry.n+' '+side+': '+faces.toFixed(2));}}
 assert.ok(count>=12,'hands looked at: '+count);
});
// With a side kick that an elbow strike into the hand follows, the fist of the same side goes out over the leg: one picture of it in the three
// forms (the same rules, pp. 48, 59 and 61). The side kick before Pyongwon's rising elbow strike (13) keeps the hands at the body (the book, p. 79).
test('the arm goes out along the side kick alike in Taegeuk 5, Taebaek and Pyongwon',()=>{
 const seen=[];for(const id of ['taegeuk-5','taebaek','pyongwon']){const m=motions.get(id).b;
  for(const p of m.referencePlans.filter(p=>p.kick?.type==='side-kick')){const side=p.kick.side,name=id+' movement '+p.entry.n,a=m.poseAtTime(p.at),leg=sub(a.legs[side].ankle,a.pelvis),arm=sub(a.arms[side].wrist,a.arms[side].shoulder);
   const turn=Math.abs(((Math.atan2(arm[0],arm[2])-Math.atan2(leg[0],leg[2]))*180/Math.PI+540)%360-180),out=Math.hypot(arm[0],arm[2]);
   if(name==='pyongwon movement 13'){assert.ok(out<.38,name+': the hand stays by the body');continue;}
   seen.push(name);assert.ok(turn<25&&out>.38,name+': the arm is '+turn.toFixed(0)+' degrees from the leg');assert.ok(palmUp(m,p,side)<-.6,name+': palm down');}}
 assert.deepEqual(seen,['taegeuk-5 movement 16','taegeuk-5 movement 18','taebaek movement 13','taebaek movement 18','pyongwon movement 21']);
});
/* ITF Deutschland's booklet and the New Zealand federation's pattern guide have movements 2 and 5 as a low SIDE front snap kick, with the hands as the
   block before left them. The body stays half turned (the booklet's photograph), so the blocking hand stays over the kick instead of
   swinging out to the side with the chest, and the knee still comes up and folds back on the line of the kick. */
test('Joong-Gun 2 and 5 are side front snap kicks: the body half turned, the hand still on the target, the knee on the line of the kick',()=>{
 const m=motions.get('joong-gun').b;for(const n of [2,5]){const p=m.referencePlans.find(p=>p.entry?.n===n),side=p.kick.side,s=side==='left'?1:-1,name='movement '+n;
  assert.match(m.POSES[p.index].desc,new RegExp('^Low side front snap kick with the '+side+' foot'));
  const from=(t,v)=>rotY(v(m.poseAtTime(t)),-p.after.facing),hand=q=>sub(q.arms[side].wrist,q.arms[side].shoulder),turned=q=>Math.abs(((q.chestYaw-p.after.facing)%360+540)%360-180);
  for(let t=p.start;t<=p.at;t+=1/20){const h=from(t,hand),off=Math.atan2(Math.abs(h[0]),h[2])*180/Math.PI;assert.ok(off<25,name+' at '+t.toFixed(1)+': the hand points '+off.toFixed(0)+' degrees away from the kick');
   const chest=turned(m.poseAtTime(t));assert.ok(chest>40&&chest<50,name+': the chest is '+chest.toFixed(0)+' degrees from the kick');}
  // From the chamber to the kick, and as the foot folds back before it lands: knee and foot both ahead of the hip, not across the body.
  const next=m.referencePlans[p.index+1];for(let t=p.start+.45*p.duration;t<next.start+.3*next.duration;t+=1/20)for(const part of ['knee','ankle']){const v=from(t,q=>sub(q.legs[side][part],q.legs[side].hip));
   assert.ok(Math.abs(v[0])<.16,name+' at '+t.toFixed(1)+': the '+part+' is '+(v[0]*s*100).toFixed(0)+' cm out of the line of the kick');}
 }
});
