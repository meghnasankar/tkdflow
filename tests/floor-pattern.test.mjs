/* The floor patterns: the plan read from the motion data (js/lib/floor-plan.js), the map drawn from it (floor-map.js), the words beside it, the
   text versions, and the map inside a lesson (floor-view.js). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {floorPlan,SAME_LINE} from '../js/lib/floor-plan.js';
import {floorMap,WIDTH} from '../js/lib/floor-map.js';
import {FLOOR_WORDS,readMap} from '../js/lib/floor-words.js';
import {createFloorView} from '../js/lib/floor-view.js';
import {lessons,lessonMotion,lessonCount,pageFile} from '../scripts/build-companions.mjs';
import {installDom} from './helpers/mini-dom.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const all=lessons().map(form=>{const {poses,plans}=lessonMotion(form),plan=floorPlan({poses,plans});return {form,poses,plans,plan,map:floorMap(plan)};});
const one=id=>all.find(x=>x.form.id===id);
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const upTo=n=>Array.from({length:n},(_,i)=>i+1);

/* ── the plan ── */
test('every movement of every form is on the plan once, in order, with all its poses, and faces the way the figure faces there',()=>{
 for(const {form,poses,plans,plan} of all){
  const count=Math.max(...poses.flatMap(p=>p.official||[0]));
  assert.equal(count,lessonCount(form).value,form.id);
  assert.deepEqual(plan.moves.flatMap(m=>m.numbers),upTo(count),form.id);
  for(const [i,pose] of poses.entries())if(pose.official){const m=plan.moves.find(x=>x.first<=i&&i<=x.last);assert.deepEqual(m?.numbers,pose.official,`${form.id}, pose ${i+1}`);}
  for(const m of plan.moves){const d=((m.facing-plans[m.last].after.facing)%360+360)%360;assert.ok(d<1||d>359,`${form.id} ${m.numbers}`);}
 }
});

test('the start is where the figure starts; the end is where she ends, drawn at the start only when she is within one line’s width of it',()=>{
 for(const {form,plans,plan} of all){
  const at=i=>[plans.at(i).after.pelvis[0],plans.at(i).after.pelvis[2]];
  assert.deepEqual(plan.start.raw,at(0),form.id);assert.deepEqual(plan.end.raw,at(-1),form.id);
  assert.ok(gap(plan.start.at,plan.start.raw)<.01,form.id);
  assert.equal(plan.end.facing,0,`${form.id}: every form ends facing the way it began`);
  const away=gap(plan.end.raw,plan.start.raw),drawn=gap(plan.end.at,plan.start.at);
  if(drawn>.01)assert.ok(away>1,`${form.id} ends ${away.toFixed(2)} m away`);else assert.ok(away<.85,`${form.id} is ${away.toFixed(2)} m away and drawn at the start`);
 }
 assert.deepEqual(all.filter(x=>!x.map.home).map(x=>x.form.id),['sipjin','jitae']);
});

/* How many lines the published diagrams of each form have: [ahead and back, from side to side, slanting]. */
const LINES={koryo:[1,2,0],keumgang:[3,1,0],taebaek:[1,2,0],pyongwon:[0,1,0],sipjin:[1,1,0],jitae:[1,2,0],'chon-ji':[1,1,0],'dan-gun':[1,2,0],'do-san':[1,2,2],'won-hyo':[1,2,0],'yul-gok':[1,2,2],'joong-gun':[1,2,0],'songahm-1':[1,0,0],'songahm-2':[2,2,0],'songahm-3':[2,2,0]};
test('the plan has the lines of the published diagrams, and every movement stands on one of them',()=>{
 for(const {form,plan} of all){
  const has=axes=>plan.lines.filter(l=>axes.includes(l.axis)).length;
  assert.deepEqual([has([0]),has([90]),has([45,-45])],LINES[form.id]||[1,3,0],form.id);
  for(const m of plan.moves){
   assert.ok(m.line,`${form.id} ${m.numbers}`);
   const across={0:[1,0],90:[0,1],45:[Math.SQRT1_2,-Math.SQRT1_2],'-45':[Math.SQRT1_2,Math.SQRT1_2]}[m.line.axis];
   assert.ok(Math.abs(m.at[0]*across[0]+m.at[1]*across[1]-m.line.at)<1e-6,`${form.id} ${m.numbers}`);
  }
 }
});

test('drawing on straight lines never bends the way: from one movement to the next nothing moves farther than two lines may lie apart',()=>{
 for(const {form,plan} of all){
  const places=[plan.start,...plan.moves,plan.end],shift=p=>[p.at[0]-p.raw[0],p.at[1]-p.raw[1]];
  for(let i=1;i<places.length;i++)assert.ok(gap(shift(places[i]),shift(places[i-1]))<SAME_LINE+.25,`${form.id}, movement ${places[i].numbers}: ${gap(shift(places[i]),shift(places[i-1])).toFixed(2)} m`);
  for(const p of places)assert.ok(gap(p.at,p.raw)<1.25,`${form.id}, movement ${p.numbers}: ${gap(p.at,p.raw).toFixed(2)} m from the figure`);
 }
});

test('two lines close together stay two, and one line walked with a little drift stays one',()=>{
 const at=(x,z,facing,stance='front')=>({after:{pelvis:[x,0,z],facing,stance}}),row=(z)=>[at(.5,z,90),at(1,z,90)];
 const plans=[at(0,0,0,'parallel'),...row(0),at(0,.4,0),...row(.75),at(0,1.2,0),at(.2,1.8,0),at(0,0,0,'parallel')];
 const plan=floorPlan({plans,poses:plans.map((_,i)=>({official:i&&i<plans.length-1?[i]:null}))});
 assert.deepEqual(plan.lines.map(l=>[l.axis,Math.round(l.at*100)/100]),[[0,0],[90,0],[90,.75]]);
});

/* ── the map ── */
const over=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
test('no label lies on another or on the thin line to another’s spot, none is cut off, and each stands near its spot',()=>{
 for(const {form,map} of all){
  const [,top,,height]=map.viewBox.split(' ').map(Number),name=l=>l.text||l.numbers.join(' ');
  for(const [i,a] of map.labels.entries()){
   assert.ok(a.room[0]>=0&&a.room[2]<=WIDTH&&a.room[1]>=top&&a.room[3]<=top+height,`${form.id}: ${name(a)} is inside`);
   assert.ok(gap(...a.lead)<60,`${form.id}: ${name(a)}`);
   for(const [j,b] of map.labels.entries()){
    if(i<j)assert.ok(!over(a.room,b.room),`${form.id}: ${name(a)} and ${name(b)}`);
    if(i!==j)for(let t=0;t<=1;t+=.02){const p=[0,1].map(k=>a.lead[0][k]+(a.lead[1][k]-a.lead[0][k])*t);assert.ok(!over([...p,...p],b.room),`${form.id}: the line of ${name(a)} runs under ${name(b)}`);}
   }
  }
  // Inside a label every number has its own room.
  for(const l of map.labels)for(let i=1;i<(l.cells?.length||0);i++)assert.ok(l.cells[i].x-l.cells[i].w/2>=l.cells[i-1].x+l.cells[i-1].w/2,form.id);
  assert.deepEqual(map.labels.flatMap(l=>l.numbers||[]).sort((a,b)=>a-b),upTo(lessonCount(form).value),`${form.id}: every number once`);
 }
});

/* Where a point lies beside a line: how far along it, and how far off it. */
const beside=([x,y],[a,b])=>{const l=gap(a,b),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];return {l,along:(x-a[0])*u[0]+(y-a[1])*u[1],off:Math.abs((x-a[0])*u[1]-(y-a[1])*u[0])};};
test('every line of the map is straight: level, upright or halfway between, also the piece marked in the lesson',()=>{
 for(const {form,plan,map} of all)for(const [a,b] of [...map.lines,...map.ways.flatMap((way,i)=>plan.ways[i].across?[]:way.slice(1).map((p,j)=>[way[j],p]))]){
  const dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);assert.ok(dx<.05||dy<.05||Math.abs(dx-dy)<.3,`${form.id}: from ${a} to ${b}`);
 }
});

test('a number can be traced to its spot: no thin line hides on a walked line, and a label stands on a walked line only right beside its own spot',()=>{
 for(const {form,map} of all)for(const label of map.labels){
  const name=`${form.id}: ${label.text||label.numbers.join(' ')}`,far=gap(...label.lead),[x,y]=label.at;
  for(const line of map.lines){
   const [from,to]=label.lead.map(p=>beside(p,line)),within=p=>Math.max(0,Math.min(p.l,p.along));
   if(from.off<3&&to.off<3)assert.ok(Math.abs(within(from)-within(to))<=9,`${name}: its thin line runs along a walked one`);
   let under=0;for(let t=0;t<=1;t+=.002){const p=[0,1].map(k=>line[0][k]+(line[1][k]-line[0][k])*t);if(Math.abs(p[0]-x)<label.w/2&&Math.abs(p[1]-y)<10)under+=from.l*.002;}
   if(far>9)assert.ok(under<1,`${name} covers a line ${far.toFixed(0)} units from its spot`);
  }
 }
});

test('the top of the map is the way faced at the start, and the performer’s left is on the left',()=>{
 const spot=(id,n)=>one(id).map.labels.find(l=>n?l.numbers?.includes(n):l.text).spot;
 assert.ok(spot('chon-ji',6)[1]<spot('chon-ji',0)[1]&&spot('chon-ji',8)[1]>spot('chon-ji',0)[1],'6 goes ahead, 8 back');
 assert.ok(spot('chon-ji',2)[0]<spot('chon-ji',0)[0]&&spot('chon-ji',4)[0]>spot('chon-ji',0)[0],'2 goes left, 4 right');
});

/* ── the words ── */
test('the words fit the plan: where the form ends, its shape and the order of its lines',()=>{
 assert.deepEqual(Object.keys(FLOOR_WORDS).sort(),all.map(x=>x.form.id).sort());
 const on=(plan,axis)=>plan.moves.filter(m=>m.line.axis===axis).map(m=>m.line.at).filter((v,i,list)=>v!==list[i-1]);   // the lines in the order they are walked
 for(const {form:{id},plan,map} of all){
  const words=FLOOR_WORDS[id],ahead=on(plan,90),lengths=plan.moves.map(m=>m.at[1]);
  assert.equal(/You end where you began\.$/.test(words),map.home,id);
  if(!map.home)assert.ok(plan.end.at[1]<-.5&&/you end behind the place where you began\.$/.test(words),id);
  if(/^You walk three lines from side to side, each one farther ahead/.test(words))assert.deepEqual([ahead.length,ahead],[3,[...ahead].sort((a,b)=>a-b)],id);
  if(/On the way back you walk a third one, between the two/.test(words))assert.ok(ahead.length===3&&ahead[0]===0&&ahead[1]>ahead[2]&&ahead[2]>0,id);
  if(/capital letter I/.test(words))assert.ok(ahead.length===3&&ahead[0]===0&&ahead[1]===Math.max(...ahead)&&ahead[2]===0&&ahead[1]>=Math.max(...lengths)-.01,id);
  if(/whole form stays on one/.test(words))assert.equal(plan.lines.length,1,id);
  if(/step backward and keep facing ahead/.test(words))assert.ok(plan.moves.slice(-4).every((m,i,l)=>m.facing===0&&(!i||m.at[1]<l[i-1].at[1])),id);
  assert.equal(/dashed line/.test(readMap(map)),['do-san','yul-gok'].includes(id),id);
 }
 const t8=on(one('taegeuk-8').plan,90);assert.ok(t8[0]>t8[1]&&t8[1]>t8[2]&&t8[2]===0);
 const side=id=>one(id).plan.moves.map(m=>Math.sign(Math.round(m.at[0]*10)));
 assert.ok(side('songahm-2').every(s=>s>=0)&&side('songahm-3').every(s=>s<=0),'the rectangles lie on the left and on the right');
 assert.deepEqual(on(one('keumgang').plan,0).filter((v,i,l)=>l.indexOf(v)===i).map(Math.sign),[0,1,-1],'middle, left, right');
});

test('a step to the left stands left of the middle, one to the right on the right, as in the books, also in stances with the weight on the back foot',()=>{
 const LEFT={'taegeuk-4':[1,2],'taegeuk-6':[1,2],'taegeuk-7':[1,2,7,8],koryo:[1,2,3,4],taebaek:[1,2],'won-hyo':[1,2,3],'joong-gun':[1,2,3],jitae:[1,2,25,26]};
 const RIGHT={'taegeuk-4':[3,4],'taegeuk-6':[3,4],'taegeuk-7':[3,4,9,10],koryo:[5,6,7,8],taebaek:[3,4],'won-hyo':[4,5,6],'joong-gun':[4,5,6],jitae:[3,4,28]};
 for(const [id,left] of Object.entries(LEFT)){const {plan}=one(id),x=n=>plan.moves.find(m=>m.numbers.includes(n)).at[0];
  for(const n of left)assert.ok(x(n)>0,`${id} ${n}: ${x(n).toFixed(2)}`);for(const n of RIGHT[id])assert.ok(x(n)<0,`${id} ${n}: ${x(n).toFixed(2)}`);}
});

test('a number in such a stance never stands ahead of the next one that goes on the same way, and never off its line',()=>{
 let counted=0;
 for(const {form,plans,plan} of all)for(const [i,m] of plan.moves.entries()){
  const {stance,pelvis,facing}=plans[m.last].after,way=[Math.sin(facing*Math.PI/180),Math.cos(facing*Math.PI/180)],ahead=at=>(at[0]-pelvis[0])*way[0]+(at[1]-pelvis[2])*way[1];
  const across=at=>(at[0]-pelvis[0])*way[1]-(at[1]-pelvis[2])*way[0];assert.ok(Math.abs(across(m.raw))<1e-6,`${form.id} ${m.numbers}: beside its line`);
  if(!['cat','back','rear-foot'].includes(stance)){assert.ok(Math.abs(ahead(m.raw))<1e-6,`${form.id} ${m.numbers}: at the hips`);continue;}
  const next=plan.moves[i+1];counted++;
  if(next?.facing===m.facing)assert.ok(ahead(m.raw)<=Math.max(0,ahead(next.raw))+1e-6,`${form.id} ${m.numbers} stands ahead of ${next.numbers}`);
 }
 assert.ok(counted>90,`${counted} movements`);
});

test('a side line that the figure walks on one side of the middle only is named, with its side',()=>{
 const NAMES={'taegeuk-2':['the far line'],'taegeuk-3':['the second'],'taegeuk-4':['the second and the third'],'taegeuk-6':['the far line'],'taegeuk-8':['the line at the start']};
 const found={};
 for(const {form:{id},plan} of all){
  if(['songahm-2','songahm-3','do-san'].includes(id))continue;   // (the published diagrams have these lines on one side as well)
  const sides=plan.lines.filter(l=>l.axis===90).map(line=>{const x=plan.moves.filter(m=>m.line===line).map(m=>m.at[0]);return Math.min(...x)>-.03?'left':Math.max(...x)<.03?'right':null;}).filter(Boolean);
  const said=FLOOR_WORDS[id].match(/In this lesson (.+?)(?: of these lines)? lies? only on the (left|right)\. Diagrams in books draw (it|them) to both sides\./);
  if(!sides.length){assert.equal(said,null,id);continue;}
  assert.ok(said,`${id}: ${sides.length} on the ${sides[0]}`);assert.deepEqual([[said[1]],said[2],said[3]],[NAMES[id],sides[0],sides.length>1?'them':'it'],id);assert.ok(sides.every(s=>s===sides[0]));found[id]=sides.length;
 }
 assert.deepEqual(found,{'taegeuk-2':1,'taegeuk-3':1,'taegeuk-4':2,'taegeuk-6':1,'taegeuk-8':1});
});

/* ── the text versions ── */
test('the text versions carry the map as a drawing without a script, with its words as description',()=>{
 for(const {form,map} of all){
  const html=read(pageFile(form.id)),svg=html.match(/<svg class="floor-map"[^]*?<\/svg>/)[0];
  assert.match(svg,/role="img" aria-label="Floor pattern of [^"]+" aria-describedby="cp-floor-walk"/);assert.ok(svg.includes(`viewBox="${map.viewBox}"`));
  assert.ok(html.includes(`<p id="cp-floor-walk">${FLOOR_WORDS[form.id]}</p>`),form.id);
  const numbers=[...svg.matchAll(/<text [^>]*>(\d+)<\/text>/g)].map(m=>+m[1]).sort((a,b)=>a-b);
  assert.deepEqual(numbers,upTo(lessonCount(form).value),form.id);
  assert.doesNotMatch(svg,/<script|style=|href|<image/);
 }
 assert.match(read('css/companion.css'),/\.is-test \.cp-floor[^{]*\{ display: none; \}/,'the map shows the turns that the test asks for');
});

test('on a phone, where the map fills more than a screen, a link before it leads to the poses',()=>{
 const css=read('css/companion.css');
 for(const {form} of all){const html=read(pageFile(form.id)),link=html.indexOf('<a href="#cp-poses-title">Go to the poses</a>');assert.ok(link>0&&link<html.indexOf('class="cp-floor"')&&html.includes('id="cp-poses-title"'),form.id);}
 assert.match(css,/@media \(min-width: 700px\) \{\s*\.cp-to-poses \{ display: none; \}/);assert.match(css,/@media print \{[^]*\.cp-to-poses, #cp-note-link \{ display: none; \}/);
});

/* ── inside the lesson ── */
test('in the lesson the map marks the number of every pose, and a press on a number leads to its first pose',()=>{
 const env=installDom({url:'https://tkdflow.com/koryo.html'});
 try{
  for(const {form,poses,plans,map} of all){
   const picked=[],view=createFloorView({poses,plans,id:form.id,name:form.name,onPick:i=>picked.push(i)});env.doc.body.replaceChildren(...view.nodes);
   const [svg]=view.nodes,buttons=[...svg.querySelectorAll('[role="button"]')],numberOf=b=>+b.getAttribute('aria-label').replace('Movement ','');
   assert.deepEqual(buttons.map(numberOf),upTo(buttons.length),`${form.id}: in the order of the form, also for the keyboard`);
   poses.forEach((pose,i)=>{
    view.mark(i);
    assert.deepEqual(buttons.filter(b=>b.getAttribute('aria-current')==='step').map(numberOf),pose.official||[],`${form.id}, pose ${i+1}`);
    const word=[...svg.querySelectorAll('.is-now')].map(t=>t.textContent);
    assert.deepEqual(word,pose.official?[]:[map.home?'Start, end':i?'End':'Start'],`${form.id}, pose ${i+1}`);
   });
   for(const b of buttons)b.dispatchEvent(env.event('click',{bubbles:true}));
   assert.deepEqual(picked,buttons.map(b=>poses.findIndex(p=>p.official?.includes(numberOf(b)))),form.id);
  }
 }finally{env.restore();}
});

test('a press beside a number takes the nearest one, a press on Start or End its pose, and one far from all of them nothing',()=>{
 const env=installDom({url:'https://tkdflow.com/jitae.html'});
 try{
  const {form,poses,plans,map}=one('jitae'),picked=[],{nodes:[svg]}=createFloorView({poses,plans,id:form.id,name:form.name,onPick:i=>picked.push(i)});
  const [,top,,height]=map.viewBox.split(' ').map(Number);svg.getBoundingClientRect=()=>({left:10,top:20,width:WIDTH*2,height:height*2});
  const press=(x,y)=>svg.dispatchEvent(env.event('click',{bubbles:true,clientX:10+x*2,clientY:20+(y-top)*2}));
  const label=f=>map.labels.find(f);
  const two=label(l=>l.numbers?.includes(2));press(two.at[0]-14,two.at[1]+8);
  press(...label(l=>l.text==='End').at);press(...label(l=>l.text==='Start').at);press(4,top+4);
  assert.deepEqual(picked,[poses.findIndex(p=>p.official?.includes(2)),poses.length-1,0]);
 }finally{env.restore();}
});

test('the keyboard has one stop in the map, and the arrow keys, Home and End go from number to number',()=>{
 const env=installDom({url:'https://tkdflow.com/dan-gun.html'});
 try{
  const {form,poses,plans}=one('dan-gun'),picked=[],view=createFloorView({poses,plans,id:form.id,name:form.name,onPick:i=>picked.push(i)});env.doc.body.replaceChildren(...view.nodes);
  const buttons=[...view.nodes[0].querySelectorAll('[role="button"]')],stops=()=>buttons.filter(b=>b.getAttribute('tabindex')==='0').map(b=>b.getAttribute('aria-label'));
  view.mark(poses.findIndex(p=>p.official?.includes(4)));assert.deepEqual(stops(),['Movement 4'],'Tab comes to the present movement');
  buttons[3].focus();const key=k=>env.doc.activeElement.dispatchEvent(env.event('keydown',{key:k,bubbles:true}));
  key('ArrowRight');assert.deepEqual(stops(),['Movement 5']);key('End');assert.deepEqual(stops(),['Movement 21']);key('ArrowDown');assert.deepEqual(stops(),['Movement 21']);key('Home');key('ArrowLeft');assert.deepEqual(stops(),['Movement 1']);
  assert.deepEqual(picked,[],'moving about changes nothing');key('Enter');assert.deepEqual(picked,[poses.findIndex(p=>p.official?.includes(1))]);
 }finally{env.restore();}
});
