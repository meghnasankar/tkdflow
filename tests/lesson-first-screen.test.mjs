/* What a phone shows first on the 23 lesson pages: the name, one line, the performer, the time and Play, then the instruction. Also the
   numbers in the texts, the tips for beginners, the room kept for the instruction, and “Share this pose”. The pages were looked at and
   measured in a browser; here are the rules that keep it so. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {POSES as T1_POSES} from '../js/lessons/taegeuk-1-data.js';
import {sharePose} from '../js/lib/lesson-nav.js';
import {holdLinkedPlace} from '../js/lib/linked-place.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')),facts=JSON.parse(read('data/form-facts.json')).forms,css=read('css/lesson.css').replace(/\/\*[^]*?\*\//g,'');
const main=html=>html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
const plain=html=>html.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const posesOf=id=>id==='taegeuk-1'?T1_POSES:createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))).POSES;

test('above the player stand only the way back with the link to the meaning beside it, the name and one line with style, belt and number of movements',()=>{
 assert.equal(forms.length,23);
 for(const f of forms){
  const page=main(read(f.lessonUrl)),top=page.slice(page.indexOf('class="page-hero'),page.search(/<div class="lesson-layout[ "]/));
  assert.deepEqual([...top.matchAll(/<(a|h1|p|ul|dl|button)\b/g)].map(m=>m[1]),['a','a','a','h1','p'],f.id);
  assert.match(top,/<div class="lesson-ways"><a [^>]*href="\/forms\.html">[^<]+<\/a> <a [^>]*href="#about-form">What it means<\/a> <a [^>]*href="\/companions\/[a-z0-9-]+\.html">Print<span [^>]*> this form<\/span><\/a><\/div>/,`${f.id}: all three on one line, so the player stays where it is`);
  const line=/<p class="lesson-line">([^<]+)<\/p>/.exec(top)[1].split(' · ');
  assert.equal(line.at(-1),`${f.moves} movements`,f.id);
  if(f.first)assert.equal(line.at(-2).toLowerCase(),f.first.title.toLowerCase(),f.id);
  else{assert.equal(line.at(-3),f.organization,f.id);assert.match(line.at(-2),new RegExp(`^usually .*\\b${f.belt} (belt|with)`),f.id);}
  const about=page.indexOf('id="about-form"');assert.ok(about>page.indexOf('id="player"'),`${f.id}: what the form means stands below the player`);
  assert.equal(page.split('id="about-title"').length,2,f.id);assert.equal(plain(page).split(f.first?`${f.first.title}:`:'Typical belt:').length,2,`${f.id}: said once`);
 }
});

test('one number of movements for a form, wherever it is given, and nobody has to know what a “reference count” is',()=>{
 for(const f of forms){
  assert.equal(facts[f.id].referenceCounts,f.moves,f.id);
  assert.match(main(read(f.lessonUrl)),new RegExp(`<dt>Movements</dt><dd>${f.moves}\\b`),f.id);
  assert.match(plain(main(read(`companions/${f.id}.html`))),new RegExp(` · ${f.moves} movements in ${facts[f.id].studyPoses} pictures\\b`),f.id);
 }
 const seen=['','belts/','companions/'].flatMap(dir=>readdirSync(new URL('../'+(dir||'.'),import.meta.url)).filter(n=>n.endsWith('.html')).map(n=>dir+n));assert.ok(seen.length>60);
 for(const file of [...seen,'js/lib/form-compare.js','layout/social-cards.json','data/search-index.json'])assert.doesNotMatch(read(file).replace(/\s+/g,' '),/reference counts?\b|counted separately|shown separately/i,file);
 const about=plain(main(read('taegeuk-1.html')));assert.match(about,/18 movements[^]*Count every technique, and there are 20\./,'Taegeuk 1 keeps both ways to count');
});

test('the sentence above the poses says truly why a lesson has more pictures than movements',()=>{
 for(const f of forms){
  const note=plain(/<div class="move-panel-head[^]*?<\/div>/.exec(read(f.lessonUrl))?.[0]??read(f.lessonUrl).match(/\d+ movements in \d+ pictures[^<]+/)[0]),poses=posesOf(f.id);
  assert.ok(note.includes(`${f.moves} movements in ${poses.length} pictures: `),`${f.id}: ${note}`);assert.equal(facts[f.id].studyPoses,poses.length,f.id);
  assert.match(note,/the ready position is there at the start and the end\./,f.id);
  assert.equal(note.includes('a movement made of several moves has a picture for each move'),f.id!=='taegeuk-1'&&poses.length>f.moves+2,f.id);
 }
});

test('the tips for beginners are the same in every lesson and name things that are there',()=>{
 const tips=new Set();
 for(const f of forms){
  const page=read(f.lessonUrl),note=/<div class="lesson-view-note">[^]*?<\/div>/.exec(page)[0];tips.add(note.replaceAll(f.id,'ID'));
  const words=plain(note),quoted=[...words.matchAll(/“([^”]+)”/g)].map(m=>m[1]);assert.deepEqual(quoted,['One move at a time','Always behind her','Practice','Do it with me','More','Wait for me','Always behind her','Full screen'],f.id);
  for(const q of quoted)assert.ok(page.includes(`>${q}</span></button>`)||page.includes(`>${q}</button>`)||page.includes(`<span>${q}</span>`)||page.includes(`for="practice">${q}`)||page.includes(`<summary>${q}</summary>`)||page.includes(`<option value="0">${q}</option>`),q);
  assert.match(note,new RegExp(`href="/companions/${f.id}\\.html"`));assert.ok(page.includes('>Full screen</span></button>')&&page.includes('data-camera="behind"'));
  assert.doesNotMatch(plain(main(page)),/source-based|3D study lesson/,f.id);
 }
 assert.equal(tips.size,1);
});

test('right below the buttons of the player stand the plan part by part and the way to a plan with a date; the tips are folded and come later',()=>{
 for(const f of forms){
  const page=read(f.lessonUrl),card=page.slice(page.indexOf('id="player"'),page.indexOf('<!-- /layout:lesson-player -->')),at=s=>{const i=card.indexOf(s);assert.ok(i>0,`${f.id}: ${s}`);return i;};
  const between=card.slice(at('data-camera="behind-her"'),at('<div class="lesson-learn">'));assert.equal(plain(between.slice(between.indexOf('>')+1)),'Always behind her',`${f.id}: nothing to read between the last button and the plan`);
  const learn=card.slice(at('<div class="lesson-learn">'),at('<details class="lesson-floor"'));
  assert.match(learn,/<details class="lesson-days" id="learn-days">\s*<summary>/,'closed at first: opened it is longer than the screen of a phone');
  const days=learn.slice(0,learn.indexOf('</details>')),after=learn.slice(learn.indexOf('</details>'));assert.ok(!days.includes('practice-plan.html'));
  assert.ok(after.includes(`<a href="/practice-plan.html?new=${f.id}">`),`${f.id}: the second way is seen without opening the first`);
  assert.match(card,/<details class="lesson-tips">\s*<summary>[^<]+<\/summary>\s*<div class="lesson-view-note">/);assert.ok(at('class="lesson-tips"')>at('class="lesson-floor"'));
 }
 for(const part of ['learn','tips'])assert.match(css,new RegExp(`\\.lesson-study \\.lesson-${part} \\{ display: none; \\}`),'not in full screen');
 const without=read('css/lesson-noscript.css');for(const part of ['.lesson-learn','.lesson-tips','.player-keys'])assert.ok(without.includes(part),`${part}: of no use without the player`);
});

/* The rules for one selector on a page of a given size, the last one that fits counts. */
const mediaRules=(()=>{const out=[],stack=[];let sel='';for(const m of css.matchAll(/([^{}]*)([{}])/g)){if(m[2]==='{'){const s=m[1].trim();if(s.startsWith('@'))stack.push(s);else{sel=s;stack.push(null);}continue;}if(stack.pop()===null)out.push({media:stack.filter(Boolean),selector:sel,body:m[1]});}return out;})();
const fits=(query,w,h,letters=16)=>query.replace('@media','').split(',').some(q=>!/not all|prefers|forced|print/.test(q)&&[...q.matchAll(/\((min|max)-(width|height): ?([\d.]+)(px|em)\)/g)].every(([,side,axis,size,unit])=>{const n=size*(unit==='em'?letters:1);return side==='min'?(axis==='width'?w:h)>=n:(axis==='width'?w:h)<=n;})&&(!/orientation: ?portrait/.test(q)||h>=w)&&(!/orientation: ?landscape/.test(q)||w>h));
const value=(selector,name,w,h)=>mediaRules.filter(r=>r.selector.split(',').some(s=>s.trim()===selector)&&r.media.every(q=>fits(q,w,h))).flatMap(r=>[...r.body.matchAll(new RegExp(`(?:^|[;\\s])${name}: ([^;]+)`,'g'))].map(m=>m[1].trim())).at(-1);

test('the first screen of a phone holds the whole picture, the time and Play, and at 390 px the longest instruction too',()=>{
 for(const [w,h] of [[390,664],[360,640],[430,752]]){
  const px=v=>v.endsWith('svh')?parseFloat(v)*h/100:v.endsWith('rem')?parseFloat(v)*16:parseFloat(v);
  const phone=read('styles.css').match(/\.navbar \.container \{ min-height: (\d+)px/)[1];
  const top=1+Number(phone)+44+(w<375?32:36)+3+(w<375?40:21)+11+px(value('.lesson-layout','padding-top',w,h));   // the header, the way back, the name, the line (two rows at most at 360 px), the edges
  const picture=Math.max(200,px(value('.canvas-wrap','height',w,h))),play=top+picture+40+4+52+8;
  assert.ok(play<=h,`${w} × ${h}: Play ends at ${play}`);assert.ok(picture>=200);
  if(w===390)for(const box of ['.move-info','.move-info.has-names'])assert.ok(play+px(value(box,'min-height',w,h))<=h+12,'the text ends above the edge of its box, which has 7 px of room below it');
 }
});

test('the box with the instruction keeps room for the longest one at every width, so that the buttons below it stay where they are',()=>{
 // The height of the longest text of all 748 poses, measured in a browser.
 for(const [w,most] of [[320,150],[340,132],[346,132],[390,132],[430,132],[481,145],[600,126],[601,126],[700,106],[961,126],[1100,106],[1221,106],[1440,106]])assert.ok(parseFloat(value('.move-info','min-height',w,900))*16>=most,`${w} px`);
 for(const [w,h] of [[390,664],[360,640],[768,1024]])assert.match(value('.lesson-study .move-info','min-height',w,h),/rem$/,`Study view ${w} × ${h}`);
 const page=read('koryo.html');assert.ok(page.indexOf('id="move-desc"')>page.indexOf('id="lesson-floor')&&page.indexOf('id="move-desc"')>page.indexOf('id="btn-copy-link"'),'the longer description, which has no such room, is the last thing in the box');
});

test('the picture stays below the header while the buttons under it are used, and leaves them room; Tab stops below it',()=>{
 const stays='body:not(.lesson-study) .player-region:not(.no-view) .canvas-wrap',margin='body:not(.lesson-study) .player-region:not(.no-view) > :not(.canvas-wrap) :is(a, button, input, select, summary)';
 const rule=(selector,name,w,h,letters)=>mediaRules.filter(r=>r.selector===selector&&r.media.every(q=>fits(q,w,h,letters))).map(r=>new RegExp(`${name}: ([^;]+)`).exec(r.body)?.[1]).at(-1);
 for(const [w,h] of [[320,568],[375,548],[360,640],[390,664],[402,680],[430,752],[768,1024],[1280,600],[1280,800]]){
  assert.equal(rule(stays,'position',w,h),'sticky',`${w} × ${h}`);const top=parseFloat(rule(stays,'top',w,h));assert.equal(top,69);
  const picture=Math.max(200,w<=480&&h>w?.34*h:Math.min(.48*h,360));assert.ok(h-top-picture>=200,`${w} × ${h}: the camera buttons, 144 px high at most, are on the screen with it`);
  assert.equal(rule(margin,'scroll-margin-top',w,h),'calc(84px + max(200px, min(48vh, 360px)))');assert.ok(84+Math.max(200,Math.min(.48*h,360))>=top+picture,'nothing that has the focus is behind the picture');
 }
 for(const [w,h] of [[844,390],[750,292]])assert.equal(rule(stays,'position',w,h),undefined,'too low for a picture that stays');
 assert.equal(rule(stays,'position',1280,900,24),'sticky');
 assert.equal(value('.player-card','overflow',390,664),'clip','with “hidden” nothing in the card can stay');
});

test('the drawing never counts for the height of its own box, so that no redraw makes Study view taller',()=>{
 for(const [w,h] of [[390,664],[844,390],[800,540],[1440,500],[1440,900]]){
  assert.equal(value('#lesson-canvas','position',w,h),'absolute',`${w} × ${h}`);
  assert.ok(!mediaRules.some(r=>/#lesson-canvas$/.test(r.selector)&&/position: (static|relative)/.test(r.body)));
 }
 // Beside controls that scroll with large letters, the picture is as high as the window and stays in sight.
 for(const [w,h] of [[800,540],[844,390],[1440,500]]){assert.equal(value('.lesson-study .canvas-wrap','height',w,h),'calc(100svh - 14px)');assert.equal(value('.lesson-study .canvas-wrap','position',w,h),'sticky');}
});

test('a link to “About this form” stays there while the list of poses arrives above it',()=>{
 assert.match(read('js/site.js'),/\nif \(window\.location\?\.hash\) import\('\.\/lib\/linked-place\.js'\)\.then\(\(m\) => m\.holdLinkedPlace\(\)\)/);
 const margin=parseFloat(value('.info-section','scroll-margin-top',390,664));assert.ok(margin>69,'and not under the header');
 const open=()=>{
  let above=1400,grown=null;const on={},win={scrollY:above-margin,innerHeight:664,location:{hash:'#about-form'},performance:{getEntriesByType:()=>[{type:'navigate'}]},getComputedStyle:()=>({scrollMarginTop:margin+'px'}),addEventListener:(t,f)=>{on[t]=f;},removeEventListener:t=>{delete on[t];},ResizeObserver:class{constructor(f){grown=f;}observe(){}disconnect(){grown=null;}}};
  const about={getClientRects:()=>[1],getBoundingClientRect:()=>({top:above-win.scrollY}),scrollIntoView:()=>{win.scrollY=above-margin;}};
  win.document={getElementById:id=>({'about-form':about,main:{}})[id]??null,documentElement:{scrollHeight:9000}};holdLinkedPlace(win);
  return {win,act:t=>on[t]?.({type:t}),grow(px){above+=px;grown?.();},top:()=>above-win.scrollY};
 };
 const p=open();for(const px of [180,420,60]){p.grow(px);assert.equal(p.top(),margin);}
 const q=open();q.grow(180);q.act('touchstart');const y=q.win.scrollY;q.grow(480);assert.equal(q.win.scrollY,y,'whoever has touched the page keeps it as it is');
});

/* ── Share this pose ── */
test('sharing hands over the lesson, the move and the link; closing the sheet is no error',async()=>{
 const what={title:'Koryo',words:'pose 12',say:'pose 12: Right side kick',url:'https://tkdflow.com/koryo.html?pose=12#player'},sent=[];
 assert.equal(await sharePose(what,{share:async d=>{sent.push(d);}}),'shared');
 assert.equal(sent[0].url,what.url);assert.match(sent[0].title,/Koryo/);assert.match(sent[0].text,/Koryo, pose 12: Right side kick/);
 const fails=name=>({share:()=>Promise.reject(Object.assign(new Error(name),{name}))});
 assert.equal(await sharePose(what,fails('AbortError')),'closed');assert.equal(await sharePose(what,fails('InvalidStateError')),'closed','the sheet is still open');
 assert.equal(await sharePose(what,fails('NotAllowedError')),'failed');
});

register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake('export function createLessonView(c,o){globalThis.__firstTest.opts=o;return {draw(){},camera:null,get ready(){return true;},destroy(){}};}');
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(){} export function mountLessonHelp(){}');
 return next(s,c);}`));
const until=async ok=>{const end=Date.now()+3000;while(!ok()){if(Date.now()>end)return false;await new Promise(r=>setTimeout(r,5));}return true;};
async function lesson(navigator,id='koryo'){
 const env=installDom({url:`https://tkdflow.com/${id}.html`}),old=Object.getOwnPropertyDescriptor(globalThis,'navigator');parseInto(env.doc,env.doc.body,main(read(`${id}.html`)));
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:navigator});
 Object.assign(globalThis,{requestAnimationFrame:fn=>setTimeout(()=>fn(performance.now()),4),cancelAnimationFrame:clearTimeout,HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});env.win.scrollTo=()=>{};
 const t=globalThis.__firstTest={},m=createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))),{mountLesson}=await import(`../js/pages/lesson-player.js?first=${Math.random()}`);
 await mountLesson({POSES:m.POSES,LESSON:m.LESSON,MOTION:m});assert.ok(await until(()=>t.opts));
 const $=id=>env.doc.getElementById(id),click=id=>$(id).dispatchEvent(env.event('click',{bubbles:true}));
 return {$,click,env,POSES:m.POSES,async stop(){if($('lesson-canvas').dataset.playing==='true')click('btn-play');await new Promise(r=>setTimeout(r,400));await settle(2);env.restore();if(old)Object.defineProperty(globalThis,'navigator',old);}};
}
test('the button is there only where the browser can share, and sends the pose that is on the screen',async()=>{
 let p=await lesson({clipboard:{writeText:async()=>{}}});
 try{assert.equal(p.$('btn-share-pose').hidden,true,'nothing to press where nothing would happen');}finally{await p.stop();}
 const sent=[],copied=[];let error=null;
 p=await lesson({clipboard:{writeText:async s=>{copied.push(s);}},share:async d=>{sent.push(d);if(error)throw Object.assign(new Error(),{name:error});}});
 try{
  assert.equal(p.$('btn-share-pose').hidden,false);p.click('btn-next');p.click('btn-share-pose');await settle(4);
  assert.match(sent[0].url,/\/koryo\.html\?pose=2#player$/);assert.ok(sent[0].text.includes(p.$('move-name').textContent)&&sent[0].text.startsWith('Koryo'),sent[0].text);
  const said=p.$('player-status').textContent;error='AbortError';p.click('btn-share-pose');await settle(4);assert.equal(p.$('player-status').textContent,said,'a closed sheet says nothing');assert.equal(copied.length,0);
  error='NotAllowedError';p.click('btn-share-pose');await settle(6);assert.equal(copied.length,1,'where sharing fails, the link is copied');
 }finally{await p.stop();}
});

test('a screen reader hears the name, the instruction and the description of a pose somebody chooses, and is left alone while the lesson plays',async()=>{
 const p=await lesson({});try{
  const live=()=>['move-info','move-details'].map(id=>p.$(id).getAttribute('aria-live'));assert.deepEqual(live(),['polite','polite']);
  p.click('btn-play');await settle(2);assert.deepEqual(live(),['off','off']);p.click('btn-play');await settle(2);assert.deepEqual(live(),['polite','polite']);
 }finally{await p.stop();}
});

test('in Study view the voice button stands beside “Effects: on”, where it covers nothing, and goes back to the picture after it',async()=>{
 const p=await lesson({});try{
  const row=()=>p.$('player-region').querySelector('.lesson-actions').querySelectorAll('button').map(b=>b.id),voice=p.$('voice-toggle'),onPicture=()=>!!voice.closest('.canvas-wrap');
  assert.ok(onPicture());p.click('study-view');assert.deepEqual(row(),['voice-toggle','effects-toggle']);
  const said=voice.textContent;p.click('voice-toggle');assert.notEqual(voice.textContent,said,'it still works');
  p.click('study-view');assert.deepEqual(row(),[]);assert.ok(onPicture());assert.ok(p.$('effects-toggle').closest('#lesson-tools'),'the effects are under “More” again');
  const order=p.$('player-region').querySelectorAll('button').map(b=>b.id);assert.ok(order.indexOf('voice-toggle')<order.indexOf('btn-start'),'first with Tab again');
 }finally{await p.stop();}
});

test('a low window, a phone on its side: the second row of buttons stands below Play, near the picture, and what they do is shown',()=>{
 const inPage='body:not(.lesson-study) .player-region';
 for(const [w,h] of [[667,375],[740,360],[844,390],[932,430]]){
  assert.equal(value(inPage,'display',w,h),'flex');assert.equal(value(inPage,'flex-direction',w,h),'column');
  assert.equal(value(`${inPage} > .lesson-more`,'order',w,h),undefined,'the buttons keep their place after Play');
  assert.equal(value(`${inPage} > .move-info`,'order',w,h),'1');assert.equal(value(`${inPage} > .lesson-more ~ *`,'order',w,h),'2');
 }
 for(const [w,h] of [[390,664],[1280,800],[1280,560]])assert.equal(value(`${inPage} > .move-info`,'order',w,h),undefined,'a higher window keeps the picture below the header instead');
 const script=read('js/pages/lesson-player.js');
 for(const id of ['btn-replay-move','btn-first','btn-last','frame-prev','frame-next'])assert.match(script,new RegExp(`\\$\\('${id}'\\)\\??\\.addEventListener\\('click',[^\\n]*showView\\(`),id);
});

test('on its side a phone shows the name of the pose together with Play, also with the links between them',()=>{
 const inPage='body:not(.lesson-study)',px=(s,name,w,h)=>(value(s,name,w,h)||'0').split(' ').map(parseFloat),[w,h]=[750,292];
 const links=px('.pose-line','min-height',w,h)[0]+px(`${inPage} .pose-line`,'margin-top',w,h)[0],[top,bottom]=px(`${inPage} .lesson-more`,'padding-block',w,h);
 // Play (52) and the 8 px below it, the links, the lists (44) with their note (4 + 20), the two lines over the box and the one with the number (2 + 20 + 2), the name (20).
 const foot=69+52+8+links+top+44+4+20+bottom+2+px(`${inPage} .move-info`,'padding-top',w,h)[0]+20+2+20;
 assert.ok(foot<=h,`the name ends ${foot} px down`);assert.ok(px('.pose-line a','min-height',w,h)[0]>=44,'and a finger still finds each link');
});

test('without the 3D view the box grows with its message, which begins below the voice button and does not stay on the screen',async()=>{
 for(const reason of [Error('no WebGL'),{lost:true}]){
  const p=await lesson({});try{assert.ok(!p.$('player-region').classList.contains('no-view'));globalThis.__firstTest.opts.onError(reason);assert.ok(p.$('player-region').classList.contains('no-view'));}finally{await p.stop();}
 }
 for(const [w,h] of [[390,664],[320,568],[844,390],[1280,800]]){
  assert.equal(value('.no-view .canvas-wrap','height',w,h),'auto');assert.match(value('.no-view .canvas-wrap','min-height',w,h),/^max\(200px, /,'as high as the picture, so that nothing moves');
  for(const s of ['.no-view .lesson-fallback','.no-view .character-loading']){assert.equal(value(s,'position',w,h),'static');assert.ok(parseFloat(value(s,'padding-top',w,h)??value(s,'padding-block',w,h))>=8+44);}
 }
 assert.match(value('.lesson-study .no-view','grid-template-rows',390,664),/^minmax\(min-content,1fr\)/,'in Study view too');
});

test('an ATA lesson names a movement as ATA’s sheet does, with our word smaller after it, in the player and in the list',async()=>{
 const p=await lesson({},'songahm-2');try{
  const name=p.$('move-name'),rows=p.env.doc.querySelectorAll('.move-row'),list=p.$('move-list');
  p.click('btn-next');assert.equal(name.textContent,'Left double outer forearm block (assisted block)');assert.equal(name.querySelector('.also-name').textContent,'(assisted block)');
  p.click('btn-next');assert.equal(name.textContent,'Left #3 front kick');assert.equal(name.querySelector('.also-name'),null,'nothing to add');
  rows[10].dispatchEvent(p.env.event('click',{bubbles:true}));assert.equal(name.textContent,'Left knifehand strike — kihap');
  assert.match(rows[7].querySelector('.move-row-name').textContent,/^Right reverse punch \(high punch\)/);
  assert.equal(list.children.length,p.POSES.length,'one entry for each pose: the player counts them');
  // One line above a pose, never two: where a part begins, its line says the segment too.
  assert.deepEqual([...list.children].flatMap((li,i)=>[...li.querySelectorAll('.part-head h3, .move-segment')].map(line=>`${i}: ${line.textContent}`)),['0: Part 1: movements 1 to 5','1: Segment\u00a01','4: Segment\u00a02',
   '6: Part 2: movements 6 to 9 · Segment\u00a03','10: Part 3: movements 10 to 16 · Segment\u00a04','13: Segment\u00a05','15: Segment\u00a06','17: Part 4: movements 17 to 23 · Segment\u00a07','21: Segment\u00a08']);
 }finally{await p.stop();}
});

test('both names of an ATA movement have room on a phone: each fits into one line, and the second moves down as a whole',()=>{
 for(const id of ['songahm-1','songahm-2','songahm-3'])for(const {name,also=''} of posesOf(id))assert.ok(name.length<=34&&also.length<=32,`${id}: ${name} (${also})`);
 assert.match(css,/\.also-name \{ display: inline-block;/);
});
