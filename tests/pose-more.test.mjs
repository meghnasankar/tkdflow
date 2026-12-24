/* What a lesson says about the pose on the screen besides its name and its instruction: the links to its technique and its stance, the word
   “chamber”, “More about this movement”, the way to the list, and that “Play lesson” leaves her hands free. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import * as T1 from '../js/animation/taegeuk-1-motion.js';
import {createCameraRig,framingPoints,basis,FOV} from '../js/animation/camera-rig.js';
import {lessonPoses} from '../scripts/build-technique-index.mjs';
import {newSentences} from '../scripts/pose-more.mjs';
import {createPoseHistory} from '../js/lib/lesson-nav.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const forms=json('data/forms.json'),glossary=json('data/glossary.json').terms,basics=json('layout/basics.json').techniques,css=read('css/lesson.css').replace(/\/\*[^]*?\*\//g,'');
const plain=html=>html.replace(/<[^>]+>/g,' ').replaceAll('&amp;','&').replace(/\s+/g,' ').trim();
const LESSONS=forms.map(f=>{
 const page=read(f.lessonUrl),items=[...page.match(/<template id="pose-more">([^]*?)<\/template>/)[1].matchAll(/<(a|span|div)(?: href="([^"]+)")? data-poses="([\d ]+)">([^]*?)<\/\1>\n/g)].map(m=>({tag:m[1],href:m[2],poses:m[3].split(' ').map(Number),html:m[4],text:plain(m[4])}));
 return {f,page,poses:lessonPoses(f),cues:json(`data/narration/${f.id}.json`).cues,items,of:n=>items.filter(i=>i.poses.includes(n))};
});
const lesson=id=>LESSONS.find(l=>l.f.id===id),links=(id,n)=>lesson(id).of(n).filter(i=>i.tag==='a').map(i=>[i.text,i.href]);

test('every link of a pose leads to a page or a word that is there, in the style of the form',()=>{
 let pages=0,words=0;
 for(const {f,items,poses} of LESSONS){
  assert.ok(items.length,f.id);
  for(const {tag,href,poses:at,text} of items){
   assert.ok(at.every(n=>n>=1&&n<=poses.length),`${f.id}: ${text}`);if(tag!=='a')continue;
   const [file,id]=href.slice(1).split('#');assert.ok(existsSync(new URL('../'+file,import.meta.url)),href);
   if(id){words++;const term=glossary.find(t=>t.id===id);assert.ok(term?.english&&read(file).includes(`id="${id}"`),href);assert.equal(term.org==='itf',f.category==='itf',`${f.id}: ${id} is a word of its style`);assert.ok(term.plain?/ meaning$/.test(text):f.category==='itf'&&/ ITF name$/.test(text),`${f.id}: “${text}”, and ${id} ${term.plain?'explains it':'has no explanation'}`);}
   else{pages++;assert.equal(f.category,'wt','the step-by-step pages show the WT way');assert.match(text,/ step by step$/);}
  }
  if(f.category==='ata')assert.ok(!items.some(i=>i.tag==='a'),`${f.id}: there is no page and no word for the ATA way`);
 }
 assert.ok(pages>60&&words>60,`${pages} pages, ${words} words`);
});

test('a pose that shows a technique or a stance with a page of its own has the link; a movement that only has the same name does not',()=>{
 for(const {f,poses} of LESSONS.filter(l=>l.f.category==='wt'))poses.slice(1,-1).forEach(({stance,techniques},k)=>{
  const n=k+2,has=links(f.id,n).map(([,href])=>href);
  for(const t of basics){
   const shows=t.stance?t.stance===stance:techniques.includes(t.technique)&&!t.except?.[f.id]?.includes(n);
   if(shows&&t.stance)assert.ok(has.includes(`/techniques/${t.slug}.html`),`${f.id} ${n}: ${t.slug}`);
   if(!shows)assert.ok(!has.includes(`/techniques/${t.slug}.html`),`${f.id} ${n}: no ${t.slug}`);
  }
 });
 assert.deepEqual(links('taegeuk-1',2),[['Low block step by step','/techniques/low-block.html'],['Walking stance step by step','/techniques/walking-stance.html']]);
 assert.deepEqual(links('chon-ji',2),[['Low block meaning','/glossary.html#najunde-makgi'],['Walking stance meaning','/glossary.html#gunnun-sogi']],'an ITF walking stance is another one');
 assert.deepEqual(links('taegeuk-1',6).map(([text])=>text),['Low block step by step','Middle punch step by step','Front stance step by step']);
 assert.deepEqual(links('koryo',3),[['Side kick step by step','/techniques/side-kick.html']]);for(const n of [30,38])assert.deepEqual(links('koryo',n),[['Cross stance step by step','/techniques/cross-stance.html']],'the hands are still at the punch there: the small hinge comes with the kick');
 assert.ok(!links('koryo',5).some(([,href])=>/knifehand-strike/.test(href)),'an outward strike is not on that page');
 let bare=0,all=0;for(const {f,poses} of LESSONS.filter(l=>l.f.category!=='ata'))for(let n=1;n<poses.length;n++){all++;if(!links(f.id,n).length)bare++;}
 assert.ok(bare<=all*.03,`${bare} of ${all} poses without any`);
});

test('an ITF pose leads to the word for just that technique, never to “strike” or “thrust” alone, and a one-leg ready stance not to the ready stance on two',()=>{
 const itf=LESSONS.filter(l=>l.f.category==='itf'),id=([,href])=>href.split('#')[1],named=glossary.filter(t=>t.org==='itf'&&(t.lesson||t.example)),clean=s=>s.toLowerCase().replace('knife-hand','knifehand');
 let exact=0;
 for(const {f,poses} of itf)for(let n=2;n<poses.length;n++){
  const to=links(f.id,n).map(id),name=clean(poses[n-1].pose.name.replace(/^(?:Left|Right) /,'')),own=named.filter(t=>clean(t.lesson||t.english)===name||t.example?.href.endsWith(`${f.id}.html?pose=${n}`));
  assert.ok(!to.some(w=>['taerigi','tulgi','junbi-sogi'].includes(w)),`${f.id} ${n}: ${to}`);
  if(own.length){exact++;assert.ok(own.some(t=>to.includes(t.id)),`${f.id} ${n}, ${name}: ${to} and not ${own.map(t=>t.id)}`);}
 }
 assert.ok(exact>60,`${exact}`);
 assert.deepEqual(links('yul-gok',25)[0],['Elbow strike ITF name','/glossary.html#ap-palkup-taerigi']);assert.deepEqual(links('do-san',7)[0],['Spearhand ITF name','/glossary.html#sun-sonkut-tulgi']);
 assert.deepEqual(links('won-hyo',8),[['Bending ready stance meaning','/glossary.html#guburyo-sogi']]);assert.deepEqual(links('yul-gok',38)[0],['Assisted block meaning','/glossary.html#doo-palmok-makgi']);
 assert.deepEqual(links('do-san',8).map(([t])=>t),['Walking stance meaning'],'the glossary has no word for a backfist');
 assert.ok(lesson('yul-gok').page.includes('<a class="form-news-more" href="/glossary.html#ap-palkup-taerigi"'),'“New in this form” says the same');
});

test('“More about this movement” never says again what the name and the instruction say, and is empty when nothing is left',()=>{
 assert.deepEqual(newSentences('Walking stance. Left low block.','Left low block','Turn left into a walking stance. Sweep your left arm down.'),[]);
 assert.deepEqual(newSentences('Right fist punches to the middle section.','Right middle punch','Step forward and punch to the middle with your right fist.'),[],'one word more is no news');
 assert.deepEqual(newSentences('Back stance. The left foot steps back too.','Right palm block','Draw back.'),['The left foot steps back too.']);
 let some=0,none=0;
 for(const {f,poses,cues,of} of LESSONS)poses.forEach(({pose},i)=>{
  const text=of(i+1).filter(e=>e.tag==='div'&&!e.html.includes('#judged-')).map(e=>plain(e.html.replace(/<p class="move-from">[^]*/,''))).join(' ');if(!text){none++;return;}
  some++;const where=`${f.id} ${i+1}: ${text}`;
  assert.ok(!text.toLowerCase().startsWith(pose.name.toLowerCase()),where);assert.doesNotMatch(text,/illustrative|for this reference|Slow: about|(?:^|\. )(?:[A-Z][a-z]+ )?[Ss]tance\.|Standing on the/,where);
  if(!json('data/pose-notes.json').forms[f.id]?.some(n=>n.poses.includes(i+1))&&i<poses.length-1)for(const s of text.split(/(?<=\.) /))assert.deepEqual(newSentences(s,pose.name,cues[i].text),[s],where);
 });
 assert.ok(some>80&&none>500,`${some} with, ${none} without`);
});

test('where the voice does not say what the hands do, the page does, and names where that is written',()=>{
 for(const [id,poses,says] of [['koryo',[1],/fingertips end as high as your upper lip/],['koryo',[30,38],/Keep your hands where the punch ended/],['sipjin',[33,36,39],/Pull both fists to your (left|right) side/]])for(const n of poses){
  const note=lesson(id).of(n).find(i=>says.test(i.text));assert.ok(note,`${id} ${n}`);assert.match(note.html,/koreataekwondo\.co\.kr[^"]+#page=\d+">[^]*dtu\.de[^"]+#page=\d+"/);
 }
 assert.match(lesson('jitae').of(16).map(i=>i.text).join(' '),/left fist comes in front of the solar plexus/);
 const kick=/want it together with the front kick, not before it/,at=n=>lesson('sipjin').of(n).map(i=>i.text).join(' ');
 assert.match(at(33),kick);assert.match(at(36),kick);assert.doesNotMatch(at(39),kick,'both texts say it of the kick before the fork punch only');assert.match(at(39),/At the two front kicks before this one/);
 const hinge=glossary.find(t=>t.id==='jageun-doljjeogwi').note.text;assert.match(hinge,/together with the side kick/);assert.match(hinge,/“Grasp chamber,” they are still where the punch ended/,'the word list and the lesson say the same');
 const side=n=>/to your (left|right) side, the (left|right) one above/.exec(lesson('sipjin').of(n).map(i=>i.text).join(' ')).slice(1);
 assert.deepEqual([side(33),side(36),side(39)],[['left','right'],['right','left'],['left','right']]);
});

test('“chamber” is explained on every pose where the voice says it, and on no other',()=>{
 let n=0;
 for(const {f,cues,of} of LESSONS)cues.forEach(({text},i)=>{const said=/chamber/i.test(text);n+=said;assert.equal(of(i+1).some(e=>e.tag==='span'&&/chamber:/i.test(e.text)),said,`${f.id} ${i+1}: ${text}`);});
 assert.ok(n>90);
});

test('a pose with a point of the judges leads to that very point; one without does not',()=>{
 const judged=json('data/form-judging.json').forms;
 for(const {f,page,poses,of} of LESSONS){const with_=new Set((judged[f.id]?.points||[]).flatMap(p=>p.poses||[]));poses.forEach((_,i)=>{
  const to=of(i+1).map(e=>/href="#(judged[^"]*)"/.exec(e.html)?.[1]).filter(Boolean);assert.equal(to.length,with_.has(i+1)?1:0,`${f.id} ${i+1}`);if(!to.length)return;
  const point=page.split(`<li id="${to[0]}">`);assert.equal(point.length,2,`${f.id} ${i+1}: ${to[0]}`);assert.match(point[1].split('</strong>')[0],new RegExp(`\\?pose=${i+1}#player`),`${f.id} ${i+1}: the point names this pose`);
 });}
 assert.ok(parseFloat(/\.judged-points li \{ scroll-margin-top: (\d+)px/.exec(css)[1])>69,'not under the header');assert.match(css,/\.judged-points li:target \{ background: /,'and one sees which');
});

test('below the instruction one press leads to the list of poses, with the number of movements, where the list is not beside the player',()=>{
 for(const {f,page,poses} of LESSONS){assert.ok(page.includes(`<a class="pose-all" href="#moves-title">All ${f.moves} movements</a>`),f.id);assert.ok(page.indexOf('class="pose-all"')>page.indexOf('id="voice-instruction"')&&page.indexOf('class="pose-all"')<page.indexOf('id="practice"'),f.id);assert.equal(page.split('id="move-list"').length,2);}
 assert.match(css,/@media \(min-width: 961px\) \{ \.pose-line > \.pose-all \{ display: none; \} \}/);assert.match(css,/@media\(max-width:960px\)\{ \.lesson-layout \{ grid-template-columns: minmax\(0,1fr\)/);
 assert.ok(parseFloat(/\.move-list \{ scroll-margin-top: (\d+)px/.exec(css)[1])>69,'and not under the header');
 // It lands on the heading, so that the ways to test yourself, which stand between the heading and the list, are seen and not hidden by the header.
 for(const {f,page} of LESSONS){const at=s=>{const i=page.indexOf(s);assert.ok(i>0,`${f.id}: ${s}`);return i;},ways=[`/companions/${f.id}.html#test`,`/move-quiz.html?form=${f.id}`,`/next-move.html?form=${f.id}`,'class="lesson-test-ways"'].map(at);assert.ok(ways.every(w=>w>at('id="moves-title"')&&w<at('id="move-list"')),f.id);}
});

/* Where her hands are in the picture (0 = top, 1 = bottom), at the start of the form, as the camera first stands; the button is measured from the foot. */
test('“Play lesson” leaves the hands of the ready stance free in all 23 lessons, also in the lowest picture',()=>{
 const TAN=Math.tan(FOV/2*Math.PI/180),height=s=>parseFloat(new RegExp(s).exec(css)[1]),pad=height('\\.lesson-over \\{[^}]*padding: (\\d+)px'),big=height('\\.lesson-start-button \\{[^}]*min-height: (\\d+)px'),small=height('max-height: 420px\\) \\{ \\.lesson-start-button \\{ min-height: (\\d+)px');
 assert.match(css,/\.lesson-over \{[^}]*grid-template: minmax\(0,1fr\) auto \//,'the button is the last row');
 for(const {f} of LESSONS){
  const m=f.id==='taegeuk-1'?T1:createFormMotion(json(`data/lessons/${f.id}.json`)),p=m.poseAtTime(0),framing=framingPoints(m.poseAtTime,m.DURATION);
  // The picture and the button at 320 x 568, 390 x 664, 750 x 292, 1024 x 768 and 1280 x 800.
  for(const [w,h,button] of [[286,176,small],[356,226,big],[700,200,small],[600,360,big],[663,304,big]]){
   const rig=createCameraRig({framing,aspect:w/h}),{eye}=rig.place(p.pelvis),{back,up}=basis(rig.current.azimuth,rig.current.elevation);
   const at=v=>{const q=v.map((x,i)=>x-eye[i]),depth=-q.reduce((n,x,i)=>n+x*back[i],0);return .5-q.reduce((n,x,i)=>n+x*up[i],0)/(depth*TAN)/2;};
   for(const {wrist,elbow} of Object.values(p.arms)){const reach=wrist.map((x,i)=>x-elbow[i]),tip=wrist.map((x,i)=>x+reach[i]/Math.hypot(...reach)*.18);for(const v of [wrist,tip])assert.ok(at(v)*h+4<h-pad-button,`${f.id} at ${w} × ${h}: the hand is ${Math.round(at(v)*h)} px down, the button begins at ${h-pad-button}`);}
  }
 }
});

test('no sign that nobody can read stands before a turn, on the page and in the text version',()=>{
 for(const {f} of LESSONS)assert.doesNotMatch(read(`companions/${f.id}.html`),/[↶↷]/,f.id);
 assert.match(css,/\.move-korean:not\(:empty\)::before \{ content: "Korean: "; \}/);
});

/* ── the real lesson page ── */
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake('export function createLessonView(c,o){const t=globalThis.__more;t.opts=o;t.drawn=[];return {draw(time){t.drawn.push(time);},camera:null,get ready(){return true;},destroy(){}};}');
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(o){globalThis.__more.player=o.player;} export function mountLessonHelp(){}');
 return next(s,c);}`));
async function open(id,search='',state=null){
 const env=installDom({url:`https://tkdflow.com/${id}.html${search}`}),html=read(`${id}.html`),m=createFormMotion(json(`data/lessons/${id}.json`)),web=globalThis.fetch,frames=[];
 env.win.history.state=state;parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));
 globalThis.fetch=async url=>({ok:true,status:200,text:async()=>read(String(url).replace(/^\//,''))});
 Object.assign(globalThis,{requestAnimationFrame:f=>frames.push(f),cancelAnimationFrame(){},HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});env.win.scrollTo=()=>{};
 for(const name of ['lesson-audio','lesson-effects'])Object.assign(env.doc.getElementById(name),{readyState:4,playbackRate:1,paused:true,ended:false,seeking:false,muted:false,duration:999,currentTime:0,load(){},play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;}});
 const t=globalThis.__more={},{mountLesson}=await import(`../js/pages/lesson-player.js?more=${Math.random()}`);
 await mountLesson({POSES:m.POSES,LESSON:m.LESSON,MOTION:m});for(let i=0;!t.opts;i++){assert.ok(i<2000);await new Promise(r=>setTimeout(r,2));}t.opts.onReady?.();
 const $=i=>env.doc.getElementById(i),click=el=>(typeof el==='string'?$(el):el).dispatchEvent(env.event('click',{bubbles:true,cancelable:true}));
 return {env,t,$,click,player:t.player,pose:n=>click(env.doc.querySelectorAll('.move-row')[n-1]),frame(now){for(const f of frames.splice(0))f(now);},part:()=>$('move-details').parentNode,
  async stop(){if(t.player.playing)click('btn-play');await new Promise(r=>setTimeout(r,1600));await settle(2);globalThis.fetch=web;env.restore();}};
}
test('the links and the text go with the pose; with nothing to say the part is folded away, and while the lesson plays it keeps its height',async()=>{
 const p=await open('koryo');try{
  const words=()=>p.$('pose-words').querySelectorAll('a').map(a=>a.getAttribute('href'));
  assert.deepEqual(words(),['/glossary.html#tong-milgi','/glossary.html#narani-seogi']);assert.match(p.$('move-details').textContent,/upper lip/);
  p.pose(33);assert.deepEqual(words(),['/techniques/low-block.html','/techniques/walking-stance.html']);assert.equal(p.$('move-details').textContent.trim(),'');assert.ok(p.part().classList.contains('is-empty'));
  p.pose(30);assert.ok(!p.part().classList.contains('is-empty'));assert.match(p.$('move-details').textContent,/right fist at the left palm/);
  assert.equal(p.$('pose-words').closest('[aria-live]'),null,'a screen reader is told the name and the instruction, not also the links');
  assert.match(css,/\.move-details\.is-empty > \* \{ display: none; \}/);
  Object.defineProperty(p.part(),'offsetHeight',{configurable:true,get:()=>p.part().classList.contains('is-empty')?0:140});
  p.click('btn-play');for(let i=0;p.player.index!==32;i++){assert.ok(i<3000);p.player.advance(.1);}assert.ok(p.part().classList.contains('is-empty'));assert.equal(p.part().style.minHeight,'140px','what stands below does not jump');
  p.click('btn-play');assert.equal(p.part().style.minHeight,'');
 }finally{await p.stop();}
});
test('a link to an explanation leaves the pose in the address, so Back returns to it; the focus is never lost with a link that goes',async()=>{
 const p=await open('koryo');try{
  p.pose(33);const link=p.$('pose-words').querySelectorAll('a')[0];link.focus();p.click(link);assert.match(p.env.win.location.href,/\/koryo\.html\?pose=33#player$/);
  p.player.select(34);assert.equal(p.env.doc.activeElement,p.$('player-region'),'the keys of the player go on working');
  p.player.select(20);const same=p.$('pose-words').querySelectorAll('a').at(-1);assert.match(same.getAttribute('href'),/front-stance/);
 }finally{await p.stop();}
});

test('back from such a page, a jump to a heading leaves the pose that is on the screen; a link opened in a new tab changes no address',async()=>{
 const p=await open('koryo');try{
  const {win}=p.env,jump=hash=>{win.history.pushState(null,'',hash);win.dispatchEvent(p.env.event('popstate',{}));},link=()=>p.$('pose-words').querySelectorAll('a')[0];
  p.pose(33);const was=win.location.href;
  for(const key of ['metaKey','ctrlKey','shiftKey'])link().dispatchEvent(p.env.event('click',{bubbles:true,cancelable:true,[key]:true}));assert.equal(win.location.href,was,'the lesson stays where it is');
  p.click(link());assert.match(win.location.search,/pose=33/);   // the browser brings this very page back
  p.pose(40);for(const hash of ['#move-list','#moves-title','#judged-34']){jump(hash);assert.equal(p.player.index,39,hash);}
  win.history.pushState(null,'','/koryo.html?pose=5#player');win.dispatchEvent(p.env.event('popstate',{}));assert.equal(p.player.index,4,'a link to another pose still goes there');
 }finally{await p.stop();}
});
test('Back leads to the pose also while a part is practiced, when the browser loads the page again; the link of the part itself begins at its start',async()=>{
 for(const [choose,pose,address] of [[p=>{p.$('practice').value='part-2';p.$('practice').dispatchEvent(p.env.event('change',{}));},22,/^\?part=2$/],[null,27,/^\?moves=12-15$/]]){
  let p=await open('koryo',choose?'':'?moves=12-15'),kept;try{
   choose?.(p);p.pose(pose);assert.equal(p.player.index,pose-1);p.click(p.$('pose-words').querySelectorAll('a')[0]);
   const {location,history}=p.env.win;assert.match(location.search,address);kept=[location.search+location.hash,JSON.parse(JSON.stringify(history.state))];
  }finally{await p.stop();}
  p=await open('koryo',...kept);try{assert.equal(p.player.index,pose-1);assert.notEqual(p.$('practice').value,'on','and the part is still chosen');}finally{await p.stop();}
  p=await open('koryo',kept[0]);try{assert.ok(p.player.index<pose-1,'somebody else opens the link');}finally{await p.stop();}
 }
 for(const pose of [-1,52,1.5,'7',null]){   // a number that is no pose of this lesson counts for nothing
  const player={index:0,select(n){this.index=n;}},win={location:{search:'?part=2'},history:{state:{pose}},addEventListener(){}};
  createPoseHistory({win,player,count:52,elsewhere:()=>13}).start();assert.equal(player.index,13,`${pose}`);
 }
});

test('a small step changes the picture and stops the sound',async()=>{
 const p=await open('koryo');try{
  p.click('btn-play');p.player.advance(6);p.frame(100);p.frame(116);assert.ok(p.player.playing&&!p.$('lesson-audio').paused,'the voice is heard');
  for(const [id,way] of [['frame-next',1],['frame-prev',-1]]){const was=p.player.time;p.click(id);p.frame(200);assert.equal(p.player.playing,false);assert.ok(p.$('lesson-audio').paused&&p.$('lesson-effects').paused,id);assert.ok((p.player.time-was)*way>0,id);assert.equal(p.t.drawn.at(-1),p.player.time,'she is drawn there');}
 }finally{await p.stop();}
});
