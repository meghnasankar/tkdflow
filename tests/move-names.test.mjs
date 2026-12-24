/* The Korean names of the movements: every pose of the 23 lessons shows the name its source gives it, in Hangul and in our letters, a pose
   without a sure one shows none, and nothing on the page moves for it. The names are in data/names-wt.json and data/names-itf.json. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {POSES as T1,LESSON as T1_LESSON} from '../js/lessons/taegeuk-1-data.js';
import * as T1_MOTION from '../js/animation/taegeuk-1-motion.js';
import {namesFile,loadNames,withNames,nameLine,readNameLine,spelled,inLetters,asOne} from '../js/lib/move-names.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const forms=json('data/forms.json'),WT=json('data/names-wt.json'),ITF=json('data/names-itf.json'),NAMES={wt:WT,itf:ITF,ata:null};
const css=read('css/lesson.css').replace(/\/\*[^]*?\*\//g,'');
const motionOf=id=>id==='taegeuk-1'?{POSES:T1,LESSON:T1_LESSON,...T1_MOTION}:createFormMotion(json(`data/lessons/${id}.json`));
const named=f=>withNames(motionOf(f.id).POSES,NAMES[f.category],f.id);
const HANGUL=/^[가-힣ㄱ-ㅎ A]+$/;
const without=[['koryo',30],['koryo',38],['sipjin',4],['sipjin',9],['sipjin',13],['sipjin',18],['sipjin',22],['sipjin',30],['jitae',16]];

test('every WT pose has its name, but for the nine whose name is not sure; the page counts poses, and so does the file',()=>{
 let count=0;const none=[];
 for(const f of forms.filter(f=>f.category==='wt')){
  const poses=named(f),list=WT.poses[f.id];
  for(const n of Object.keys(list))assert.ok(poses[n-1],`${f.id} has a pose ${n}`);
  poses.forEach((pose,i)=>{const [ko='',roman='']=list[i+1]??[];assert.deepEqual([pose.korean,pose.roman,pose.itf],[ko,roman,''],`${f.id} pose ${i+1}`);if(ko)count++;else none.push([f.id,i+1]);});
 }
 assert.equal(count,490);assert.deepEqual(none,without);
});

test('a name belongs to the pose that shows it: the side, the parts of a combination, and what the English name says',()=>{
 for(const f of forms.filter(f=>f.category==='wt'))for(const [i,pose] of named(f).entries()){
  if(!pose.korean)continue;const where=`${f.id} pose ${i+1}: ${pose.name}, ${pose.korean}`,ko=pose.korean.split(' · '),roman=pose.roman.split(' · ');
  assert.equal(ko.length,roman.length,where);
  ko.forEach((name,k)=>{
   assert.match(name,HANGUL,where);assert.equal(/^왼 /.test(name),/^Wen-/.test(roman[k]),where);assert.equal(/^오른 /.test(name),/^Oreun-/.test(roman[k]),where);
   const plain=name.replace(/^(?:왼|오른) /,''),known=WT.names[plain];assert.ok(known,`${where}: listed with a source`);
   assert.equal(roman[k].replace(/^(?:Wen|Oreun)-/,'').toLowerCase(),known[0].toLowerCase(),where);assert.ok(known[1].length>5,`${plain} has a source`);
  });
  if(pose.name.includes(' + ')&&ko.length===1)continue;   // one word for two techniques: 제비품 안치기, a block and a strike
  if(/\bkick\b/i.test(pose.name))assert.match(pose.korean,/차기/,where);
  if(/\bpunch\b/i.test(pose.name))assert.match(pose.korean,/지르기/,where);
  if(/\bblock\b/i.test(pose.name))assert.match(pose.korean,/막기|끌어올리기/,where);   // (the second is the lifting block)
  const side=/^(left|right)\b/i.exec(pose.name)?.[1].toLowerCase(),said=/^왼 /.test(pose.korean)?'left':/^오른 /.test(pose.korean)?'right':null;
  if(side&&said&&ko.length===1)assert.equal(said,side,where);
 }
 assert.equal(withNames(T1,WT,'taegeuk-1')[5].korean.split(' · ').length,2,'a pose of two techniques has both names');
});

test('the ITF names are counted by movement: pose 1 is the ready stance, movement 1 is pose 2, and the last return has none',()=>{
 let count=0;
 for(const f of forms.filter(f=>f.category==='itf')){
  const poses=named(f),list=ITF.poses[f.id],numbers=Object.keys(list).filter(k=>k!=='ready');
  assert.equal(numbers.length,f.moves,`${f.id}: one for each movement`);assert.equal(poses[0].roman,list.ready[1]);assert.deepEqual(nameLine(poses.at(-1)),[],`${f.id}: the return`);
  poses.slice(1,-1).forEach((pose,i)=>{
   const n=pose.official[0],[ko,roman,word]=list[n],where=`${f.id} movement ${n}: ${pose.name}, ${roman}`;assert.equal(n,i+1,where);count++;
   assert.deepEqual([pose.korean,pose.roman,pose.itf],[ko||'',roman,word||''],where);assert.match(roman,/^[A-Z][A-Za-z -]+$/,where);if(ko)assert.match(ko,HANGUL,where);
   if(/\bkick\b/i.test(pose.name))assert.match(roman,/Busigi|Jirugi|Taerigi/,where);
   if(/\bblock\b/i.test(pose.name))assert.match(roman,/Makgi/,where);
   if(/\bhigh block\b/i.test(pose.name)&&/Chukyo/.test(roman))assert.match(word,/^rising block/,`${where}: the ITF calls it that`);
  });
 }
 assert.equal(count,forms.filter(f=>f.category==='itf').reduce((n,f)=>n+f.moves,0));
});

test('every source is a text with a title and a link, and nobody is said to have checked a name',()=>{
 for(const names of [WT,ITF]){
  const sources=Object.entries(names.sources).flatMap(([key,s])=>s.url?[s]:Object.values(s));assert.ok(sources.length>5);
  for(const s of sources){assert.ok(s.title.length>8);assert.match(s.url,/^https:\/\//);}
  assert.doesNotMatch(JSON.stringify(names),/\b(?:checked|verified|approved|confirmed) by\b/i);
 }
 for(const [name,[,source]] of Object.entries(WT.names))assert.ok(Object.keys(WT.sources).some(key=>source.includes(key))||/glossary: /.test(source),`${name}: ${source}`);
 for(const f of forms){
  const part=read(f.lessonUrl).match(/<!-- layout:lesson-move-names -->([^]*?)<!-- \/layout/)[1],links=[...part.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
  assert.match(part,/<h3 id="move-names-sources">Korean names of the movements<\/h3>/);
  if(f.category==='ata'){assert.match(part,/<p>The movements have no Korean names here, because we found no source for them\.<\/p>/);assert.equal(links.length,0);continue;}
  assert.match(part,/Your school may use other words\./,f.id);
  if(f.category==='itf')assert.equal(links[0],ITF.sources.booklets[f.id].url,`${f.id}: its own booklet`);else assert.ok(links.includes(WT.sources['Kukkiwon 2011'].url));
  assert.equal(part.includes('Where a movement has no Korean name here'),without.some(([id])=>id===f.id),`${f.id} says so where a name is missing`);
 }
});

test('Hangul that no source prints as a whole: every word is one of a glossary entry with its sources, in the order of the ITF’s name; else there is none',()=>{
 const {names,words}=ITF.together,terms=new Map(json('data/glossary.json').terms.map(t=>[t.id,t.itf?{...t,...t.itf}:t])),rows=Object.values(ITF.poses).flatMap(list=>Object.values(list)),used=new Set();
 for(const name of names){
  const [ko]=rows.find(([,roman])=>roman===name),parts=ko.split(' ').map(word=>{used.add(word);const t=terms.get(words[word]);assert.ok(t,`${name}: ${word}`);
   assert.ok(t.hangul.split(' ').includes(word),`${word} stands in ${t.term}`);assert.ok(t.refs.length>1,`${word} has sources`);return {word,t};});
  // Read word by word, our letters say the same in the same order: “Sun Sonkut” is one Hangul word, and “So” is the short Sogi.
  let rest=name.replace(/ So /,' Sogi ').split(' ');
  for(const {word,t} of parts){const at=t.hangul.split(' ').indexOf(word),many=t.hangul.split(' ').length,said=t.term.split(' '),own=many===1?said:at===0?said.slice(0,-1):said.slice(-1);assert.deepEqual(rest.slice(0,own.length),own,`${name}: ${word}`);rest=rest.slice(own.length);}
  assert.deepEqual(rest,[],name);for(const row of rows)if(row[1]===name)assert.equal(row[0],ko,`${name}: the same everywhere`);
 }
 assert.deepEqual(new Set(Object.keys(words)),used);
 // What has no Hangul has a word that the glossary does not have: a side strike, a twin fist, crossed fists, the wrist release, and the ready stances.
 assert.deepEqual([...new Set(rows.filter(([ko])=>!ko).map(([,roman])=>roman.replace(/^\w+ So /,'')))].sort(),['Dung Joomuk Nopunde Yop Taerigi','Jappyosul Tae','Kyocha Joomuk Chukyo Makgi','Moa Junbi Sogi A','Moa Junbi Sogi B','Narani Junbi Sogi','Sang Joomuk Nopunde Sewo Jirugi']);
});

test('ITF lessons and text versions give the ITF’s own name a line of its own, right under the English one; the others stay as they are',()=>{
 for(const f of forms){
  const itf=f.category==='itf',sheet=read(`companions/${f.id}.html`);
  assert.equal(/<ol class="move-list own-names" id="move-list">/.test(read(f.lessonUrl)),itf,f.id);
  const own=[...sheet.matchAll(/<span class="cp-name"[^>]*>[^<]*<\/span> <span class="cp-ko"><b class="cp-own">([^<]+)<\/b>/g)].map(m=>m[1]);
  assert.deepEqual(own,itf?named(f).filter(p=>p.roman).map(p=>p.roman):[],f.id);
 }
 assert.match(css,/\.own-names \.move-row-kr > span:first-child \{ display: block;/);assert.match(read('css/companion.css'),/\n\.cp-own \{ display: block;/);
});

test('Taegeuk Il Jang has no second list of names, and no page has one written by hand',()=>{
 for(const file of ['js/lessons/taegeuk-1-data.js',...forms.map(f=>f.lessonUrl)])assert.doesNotMatch(read(file).replace(/<!-- layout:[^]*?<!-- \/layout:[^>]*-->/g,'').replace(/<head>[^]*?<\/head>/,''),/막기|지르기|차기|makgi/i,file);
});

test('the line under the English name: Hangul and our letters; in the ITF the ITF’s own name first, its English word last; only the Hangul is marked as Korean',()=>{
 assert.deepEqual(nameLine({korean:'왼 아래막기',roman:'Wen-arae-makgi',itf:''}),[{text:'왼 아래막기',lang:'ko'},{text:' '},{text:'Wen-arae-makgi'}]);
 assert.deepEqual(nameLine({korean:'팔목 추켜막기',roman:'Palmok Chukyo Makgi',itf:'rising block',ownFirst:true}),[{text:'Palmok Chukyo Makgi',own:true},{text:' '},{text:'팔목 추켜막기',lang:'ko'},{text:' (ITF: rising block)'}]);
 assert.deepEqual(nameLine({korean:'',roman:'Jappyosul Tae',itf:'',ownFirst:true}),[{text:'Jappyosul Tae',own:true}]);assert.deepEqual(nameLine({korean:'',roman:'',itf:'',ownFirst:true}),[]);
 assert.deepEqual(nameLine({korean:'',roman:'',itf:''}),[]);assert.deepEqual(nameLine({}),[]);
});

test('a pose of two techniques has each Hangul name beside its own reading',()=>{
 assert.equal(nameLine({korean:'왼 아래막기 · 오른 몸통 바로지르기',roman:'Wen-arae-makgi · Oreun-momtong-baro-jireugi'}).map(p=>p.text).join(''),'왼 아래막기 Wen-arae-makgi · 오른 몸통 바로지르기 Oreun-momtong-baro-jireugi');
 let two=0;
 for(const f of forms.filter(f=>f.category==='wt'))for(const pose of named(f)){
  const ko=pose.korean.split(' · '),roman=pose.roman.split(' · ');if(ko.length<2)continue;two++;
  const line=nameLine(pose).map(p=>p.text).join('');ko.forEach((name,i)=>assert.ok(line.includes(`${name} ${roman[i]}`),`${f.id}: ${line}`));
  assert.ok(read(`companions/${f.id}.html`).includes(ko.map((name,i)=>`<span lang="ko">${name}</span> ${roman[i]}`).join(' · ')),`${f.id}: the text version`);
 }
 assert.ok(two>=3);
});

test('the names can be read back from their line in a page, with or without Hangul',()=>{
 const line=(pose)=>{const env=installDom({url:'https://tkdflow.com/'});try{parseInto(env.doc,env.doc.body,`<p id="x">${nameLine(pose).map(({text,lang})=>lang?`<span lang="${lang}">${text}</span>`:text).join('')}</p>`);return readNameLine(env.doc.getElementById('x'));}finally{env.restore();}};
 for(const f of forms){const seen=new Set();for(const {korean,roman,itf,ownFirst} of named(f)){const key=korean+roman+itf;if(seen.has(key))continue;seen.add(key);assert.deepEqual(line({korean,roman,itf,ownFirst}),{korean,roman,itf},f.id);}}
 assert.deepEqual(readNameLine(null),{korean:'',roman:'',itf:''});
});

test('a movement whose name is not the one in its booklet: the lesson and the text version say which, and whose name it is',()=>{
 const {about,...lessons}=ITF.otherwise;assert.ok(about.length>20);assert.deepEqual(Object.keys(lessons),['joong-gun']);
 for(const [id,{booklet,text,source}] of Object.entries(lessons)){
  const f=forms.find(f=>f.id===id),words=s=>new Set(s.toLowerCase().split(' '));
  for(const [n,printed] of Object.entries(booklet)){
   assert.ok([...words(ITF.poses[id][n][1])].some(w=>!words(printed).has(w)),`${id} ${n} has another word than the booklet`);
   assert.match(text,new RegExp(`\\b${n}\\b`));assert.ok(text.includes(printed.split(' ').slice(-2).join(' ').toLowerCase()),`${id} ${n}: the booklet’s own word`);
  }
  // Both of a kind are listed: no other movement of the form has one of those names.
  const ours=new Set(Object.keys(booklet).map(n=>ITF.poses[id][n][1]));for(const [n,[,name]] of Object.entries(ITF.poses[id]))if(ours.has(name))assert.ok(booklet[n],`${id} ${n}`);
  for(const page of [f.lessonUrl,`companions/${id}.html`]){assert.ok(read(page).includes(text),page);assert.ok(read(page).includes(`href="${ITF.sources[source].url}"`),page);}
 }
});

test('a search word is found however it is spelled, but not as a part of another Korean word',()=>{
 for(const [a,b] of [['makki','makgi'],['Seogi','sogi'],['Chookyo','Chukyo'],['Noollo','Nullo'],['Giokja','Kiokja'],['jireugi','jirugi'],['chaki','Chagi'],['apkubi','Apgubi'],['dwitkoobi','Dwitgubi']])assert.equal(spelled(a),spelled(b),a);
 assert.equal(spelled('double uppercut'),'doubleuppercut');
 for(const word of ['araemakgi','arae','makgi'])assert.ok(inLetters('Wen-arae-makgi',word),word);
 for(const word of ['ara','makg','rae'])assert.ok(!inLetters('Wen-arae-makgi',word),word);assert.ok(!inLetters('Palmok Makgi','palm'));assert.ok(!inLetters('','x'));
 assert.deepEqual(asOne(['dwit','gubi','makgi'],new Set(['dwitgubi'])),['dwitgubi','makgi']);assert.deepEqual(asOne(['front','stance'],new Set(['dwitgubi'])),['front','stance']);
});

/* ── the player ── */
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake('export function createLessonView(c,o){globalThis.__namesTest.opts=o;return {draw(){},camera:null,get ready(){return true;},destroy(){}};}');
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(){} export function mountLessonHelp(){}');
 return next(s,c);}`));
const until=async ok=>{const end=Date.now()+3000;while(!ok()){if(Date.now()>end)return false;await new Promise(r=>setTimeout(r,5));}return true;};
async function lesson(id,names){
 const env=installDom({url:`https://tkdflow.com/${id}.html`}),page=read(`${id}.html`);parseInto(env.doc,env.doc.body,page.slice(page.indexOf('<main'),page.indexOf('</main>')+7));
 Object.assign(globalThis,{requestAnimationFrame:fn=>setTimeout(()=>fn(performance.now()),4),cancelAnimationFrame:clearTimeout,HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});env.win.scrollTo=()=>{};
 const t=globalThis.__namesTest={},m=motionOf(id),{mountLesson}=await import(`../js/pages/lesson-player.js?names=${Math.random()}`);
 await mountLesson({POSES:withNames(m.POSES,names,id),LESSON:m.LESSON,MOTION:m});assert.ok(await until(()=>t.opts));
 const $=i=>env.doc.getElementById(i);
 return {$,next(){$('btn-next').dispatchEvent(env.event('click',{bubbles:true}));},async stop(){await new Promise(r=>setTimeout(r,300));await settle(2);env.restore();}};
}
test('the player shows the name of the pose that is on the screen, and the list has the name of each',async()=>{
 for(const id of ['koryo','yul-gok','taegeuk-1','songahm-2']){
  const f=forms.find(f=>f.id===id),poses=named(f),p=await lesson(id,NAMES[f.category]);
  try{
   const text=pose=>nameLine(pose).map(x=>x.text).join(''),rows=p.$('move-list').querySelectorAll('.move-row-kr');
   assert.deepEqual(rows.map(r=>r.textContent),poses.map(text).filter((t,i)=>rows.length===poses.length||t),`${id}: the list`);
   for(let i=0;i<4;i++){
    const line=p.$('move-korean'),ko=line.querySelectorAll('[lang]');assert.equal(line.textContent,text(poses[i]),`${id} pose ${i+1}`);
    assert.deepEqual(ko.map(s=>[s.getAttribute('lang'),s.textContent]),poses[i].korean?[['ko',poses[i].korean]]:[]);assert.equal(line.getAttribute('lang'),null,'our letters are not Korean text');
    assert.equal(line.querySelectorAll('a').length,0,'a name is no link');p.next();await settle(2);
   }
  }finally{await p.stop();}
 }
});

test('a lesson whose names did not arrive is the lesson without them',async()=>{
 const web=globalThis.fetch;globalThis.fetch=async()=>{throw new TypeError('Failed to fetch');};
 try{assert.equal(await loadNames('wt'),null);assert.equal(await loadNames('ata'),null);assert.equal(namesFile('ata'),null);}finally{globalThis.fetch=web;}
 const p=await lesson('koryo',null);try{assert.equal(p.$('move-korean').textContent,'');assert.ok(p.$('move-name').textContent.length>3);}finally{await p.stop();}
});

test('the box keeps room for the longest name with its instruction, on the page and in Study view, so that nothing moves from pose to pose',()=>{
 const rules=(()=>{const out=[],stack=[];let sel='';for(const m of css.matchAll(/([^{}]*)([{}])/g)){if(m[2]==='{'){const s=m[1].trim();if(s.startsWith('@'))stack.push(s);else{sel=s;stack.push(null);}continue;}if(stack.pop()===null)out.push({media:stack.filter(Boolean),selector:sel,body:m[1]});}return out;})();
 const fits=(q,w,h)=>[...q.matchAll(/\((min|max)-(width|height): ?(\d+)px\)/g)].every(([,side,axis,n])=>side==='min'?(axis==='width'?w:h)>=+n:(axis==='width'?w:h)<=+n)&&(!/orientation: ?portrait/.test(q)||h>=w);
 const room=(selector,w,h)=>rules.filter(r=>r.selector===selector&&r.media.every(q=>fits(q,w,h))).flatMap(r=>[...r.body.matchAll(/min-height: ([^;]+)/g)].map(m=>m[1].trim())).at(-1);
 // The height of the longest of all 748 poses, measured in a browser.
 for(const [w,most] of [[320,202.8],[345,164.5],[346,164.5],[360,164.5],[389,151],[390,151],[430,151],[480,129],[481,165],[600,146],[601,146],[768,126],[961,153.2],[1024,153.2],[1220,145],[1280,145],[1440,145]])assert.ok(parseFloat(room('.move-info.has-names',w,900))*16>=most,`${w} px`);
 for(const [w,h,most] of [[320,568,141],[345,640,128],[360,640,128],[390,664,128],[400,700,111],[402,714,111],[430,752,110],[540,800,113],[561,800,118],[768,1024,103],[900,900,87],[570,320,133],[667,375,118]])assert.ok(parseFloat(room('.lesson-study .move-info.has-names',w,h))*16>=most,`Study view ${w} × ${h}`);
 // In the view for a class, also on a tablet held sideways, the words have all the height that the controls leave: the row with what is left.
 assert.match(css,/@media\(min-width:960px\) and \(min-height:561px\) and \(orientation:landscape\)\{\n \.lesson-study \.player-region \{[^}]*grid-template-rows: auto auto minmax\(min-content,1fr\) auto auto; \}/);
 for(const f of forms)assert.equal(/<div class="move-info has-names" id="move-info"/.test(read(f.lessonUrl)),f.category!=='ata',`${f.id}: room only where there are names`);
});
