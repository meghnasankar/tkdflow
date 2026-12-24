/* The parts of the 23 forms (js/lib/form-parts.js), the plan for some days and the text versions made from them. How the player repeats a part is in practice.test.mjs. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {POSES as T1} from '../js/lessons/taegeuk-1-data.js';
import {movesOf} from '../js/lib/practice.js';
import {PART_STARTS,partsOf,partAt,partQuery,linkedPart,fromHere,stretch} from '../js/lib/form-parts.js';
import {createDaysStore,DAYS_KEY} from '../js/lib/form-days.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')).filter(f=>f.lessonUrl).map(f=>({id:f.id,poses:f.id==='taegeuk-1'?T1:createFormMotion(JSON.parse(read(`data/lessons/${f.id}.json`))).POSES}));
const all=forms.map(f=>({...f,moves:movesOf(f.poses),parts:partsOf(f.id,f.poses)}));

test('the parts of all 23 forms hold every pose once and in order, three to eight movements each',()=>{
 assert.deepEqual(Object.keys(PART_STARTS).sort(),forms.map(f=>f.id).sort());
 for(const {id,poses,moves,parts} of all){
  assert.ok(parts.length>=3&&parts.length===PART_STARTS[id].length,id);
  assert.deepEqual(parts.flatMap(p=>Array.from({length:p.poses[1]-p.poses[0]+1},(_,i)=>p.poses[0]+i)),poses.map((_,i)=>i),`${id}: all poses`);
  for(const [i,p] of parts.entries()){
   assert.ok(p.from>0,`${id} part ${p.n} begins with a movement`);const count=p.last-p.first+1;assert.ok(count>=3&&count<=8,`${id} part ${p.n}: ${count} movements`);
   if(i)assert.equal(p.first,parts[i-1].last+1,`${id} part ${p.n} follows the one before`);
   assert.equal(p.words,`movements ${p.first} to ${p.last}`);for(let q=p.poses[0];q<=p.poses[1];q++)assert.equal(partAt(parts,q),p);
   assert.deepEqual(poses[moves[p.from].first].official[0],p.first,`${id} part ${p.n}: no combination is cut`);
   const last=poses[p.poses[1]];if(i<parts.length-1)assert.doesNotMatch(last.name,/kick/i,`${id} part ${p.n} does not end on a kick`);
  }
 }
});

test('in the ATA forms a part begins where a segment of ATA’s sheet begins, so no segment is torn apart',()=>{
 for(const {id,parts} of all.filter(f=>f.id.startsWith('songahm'))){
  const {segments}=JSON.parse(read(`data/lessons/${id}.json`));assert.equal(segments.length,8,id);
  for(const p of parts)assert.ok(segments.includes(p.first),`${id} part ${p.n} begins at movement ${p.first}, inside a segment`);
 }
});

test('links name a part or some movements, and nothing else',()=>{
 for(const {poses,parts} of all)for(const p of parts)assert.equal(linkedPart(partQuery(p),{parts,poses}).part,p);
 const {poses,parts,moves}=all.find(f=>f.id==='won-hyo');
 assert.equal(linkedPart('?pose=3',{parts,poses}),null);assert.equal(linkedPart('',{parts,poses}),null);
 const {range}=linkedPart('?moves=17-20',{parts,poses});assert.equal(partQuery(stretch(poses,moves,range.from,range.to)),'?moves=17-20');
 for(const bad of ['?part=0','?part=6','?part=','?part=1.5','?part=%3Cb%3E','?moves=','?moves=0-4','?moves=5','?moves=9-2','?moves=20-90'])assert.ok(linkedPart(bad,{parts,poses}).problem,bad);
});

test('“From … to …” begins with four movements from the present one, goes on to the landing where the fourth is a kick, and stays inside the form',()=>{
 for(const {id,poses,moves} of all)poses.forEach((_,i)=>{const {from,to}=fromHere(moves,poses,i),kick=n=>/kick/i.test(poses[moves[n].last].name),end=!poses[moves[to+1].first].official;assert.ok(from>=1&&to>=from,id);
  assert.ok(end||!kick(to),`${id} pose ${i+1} ends on a kick`);assert.ok(end?to-from<=4:to-from===3||kick(to-1),`${id} pose ${i+1}: no longer than it has to be`);assert.ok(poses[moves[from].first].official&&poses[moves[to].first].official,`${id} pose ${i+1}`);});
});

test('every lesson has the same parts in Practice, in the plan and in its text version',()=>{
 for(const {id,parts} of all){
  const lesson=read(`${id}.html`),text=read(`companions/${id}.html`);
  assert.deepEqual([...lesson.matchAll(/<option value="part-(\d+)">([^<]+)</g)].map(m=>m[2]),parts.map(p=>`${p.name}: ${p.first} to ${p.last}`),id);
  assert.equal((lesson.match(/id="day-\d+"/g)||[]).length,parts.length+1,`${id}: a day for each part, and one for the whole form`);
  for(const p of parts)assert.ok(lesson.includes(`data-practice="part-${p.n}"`),id);
  const lines=[...text.matchAll(/<li id="pose-(\d+)"><p class="cp-part[^"]*"><a href="([^"]+)">(Part \d+)<\/a><span class="cp-part-moves">: ([^<]+)<\/span>(?:<span class="cp-part-dot"> · <\/span><span class="cp-segment">Segment \d<\/span>)?<\/p>/g)].map(m=>m.slice(1));
  assert.deepEqual(lines,parts.map(p=>[String(p.poses[0]+1),`/${id}.html?part=${p.n}#player`,p.name,p.words]),id);
 }
 const css=read('css/companion.css');assert.match(css,/\.prints-chart:not\(\.is-test\) \.cp-part \{ float: none; position: absolute;/,'on the chart it takes no height');assert.match(css,/\.is-test \.cp-part \{ display: none; \}/);
});

test('the days of a form are kept apart from those of another, and a browser that refuses storage or keeps nonsense does no harm',()=>{
 const m=new Map(),s={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)},one=createDaysStore(()=>s),two=createDaysStore(()=>s);
 assert.deepEqual(one.read('koryo'),[]);assert.equal(one.keep('koryo',[1,2]),true);two.keep('do-san',[1]);assert.deepEqual(one.read('koryo'),[1,2]);assert.deepEqual(JSON.parse(m.get(DAYS_KEY)),{koryo:[1,2],'do-san':[1]});
 one.keep('koryo',[]);assert.deepEqual(JSON.parse(m.get(DAYS_KEY)),{'do-san':[1]});
 for(const bad of ['x','null','7','[]','{"koryo":"all"}','{"koryo":["1",2.5]}']){m.set(DAYS_KEY,bad);assert.deepEqual(one.read('koryo'),[],bad);}
 for(const refuses of [()=>{throw new Error('SecurityError');},()=>null]){const r=createDaysStore(refuses);assert.deepEqual(r.read('koryo'),[]);assert.equal(r.keep('koryo',[1]),false);}
});
