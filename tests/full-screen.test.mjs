/* “Full screen” of a lesson: the way out is always seen, Back leaves it and not the lesson, tablets get the view for a class, and with large letters the
   words of a move stay under the figure. The sizes are read from the stylesheet; how they look was checked in a browser (Chrome and Safari's engine). */
import {register} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {createPoseHistory,createStudyHistory} from '../js/lib/lesson-nav.js';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')),css=read('css/lesson.css').replace(/\/\*[^]*?\*\//g,'');
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ── the button ── */
test('one button, on the picture of every lesson, right after the voice: Tab reaches it before “Play lesson”',()=>{
 for(const {lessonUrl} of forms){
  const html=read(lessonUrl),wrap=html.slice(html.indexOf('<div class="canvas-wrap">'),html.indexOf('<div class="progress-wrap">'));
  assert.equal(html.split('id="study-view"').length,2,lessonUrl);
  assert.deepEqual([...wrap.matchAll(/<button[^>]* id="([^"]+)"/g)].map(m=>m[1]).slice(0,3),['voice-toggle','study-view','btn-start'],lessonUrl);
  assert.match(wrap,/id="study-view"><svg class="full-sign"[^>]*aria-hidden="true"[^>]*><path class="sign-full"[^>]*\/><path class="sign-close"[^>]*\/><\/svg><span id="study-word">Full screen<\/span><\/button>/,`${lessonUrl}: its words are its name`);
 }
});

/* The rules that hold on a screen of w × h px with letters of `letters` px; the last one counts, or the one with the most classes. */
const RULES=(()=>{const out=[],stack=[];let sel='';for(const m of css.matchAll(/([^{}]*)([{}])/g)){if(m[2]==='{'){const s=m[1].trim();if(s.startsWith('@'))stack.push(s);else{sel=s;stack.push(null);}continue;}if(stack.pop()===null)out.push({media:stack.filter(Boolean),selector:sel,body:m[1]});}return out;})();
const fits=(query,[w,h,letters=16])=>query.replace('@media','').split(',').some(q=>!/not all|prefers|forced|print|hover/.test(q)&&[...q.matchAll(/\((min|max)-(width|height): ?([\d.]+)(px|em)\)/g)].every(([,side,axis,size,unit])=>{const n=size*(unit==='em'?letters:1),is=axis==='width'?w:h;return side==='min'?is>=n:is<=n;})&&(!/portrait/.test(q)||h>=w)&&(!/landscape/.test(q)||w>h));
const value=(selector,name,screen)=>RULES.filter(r=>r.selector.split(/,\s*(?![^(]*\))/).some(s=>s.trim()===selector)&&r.media.every(q=>fits(q,screen))).flatMap(r=>[...r.body.matchAll(new RegExp(`(?:^|[;\\s])${name}: ([^;]+)`,'g'))].map(m=>m[1].trim())).at(-1);

test('the way out stands in the upper corner at every size of screen and letters, large enough for a finger, and scrolls away nowhere',()=>{
 const button='.lesson-study .lesson-study-toggle';
 for(const letters of [16,20,24,32])for(const [w,h] of [[320,568],[360,640],[390,664],[402,680],[195,332],[667,375],[750,292],[844,390],[768,1024],[960,600],[1024,768],[1280,800]]){
  const screen=[w,h,letters],at=`${w} × ${h}, letters ${letters}`,place=value(button,'position',screen);
  assert.ok(['fixed','absolute'].includes(place),at);assert.ok(parseFloat(value(button,'top',screen))<=14&&parseFloat(value(button,'left',screen))<=14,at);
  // Absolute only where the picture itself stays: beside the controls, as high as the window.
  if(place==='absolute'){assert.equal(value('.lesson-study .canvas-wrap','position',screen),'sticky',at);assert.match(value('.lesson-study .canvas-wrap','height',screen),/^calc\(100svh - \d\dpx\)$/,at);}
 }
 const base=RULES.find(r=>r.selector==='.lesson-study-toggle').body;assert.match(base,/min-width: 44px; min-height: 44px;/);assert.match(base,/position: absolute; z-index: 3; right: 8px; bottom: 8px;/,'on the page: the corner that no figure reaches');
 const hidden=RULES.filter(r=>/lesson-study-toggle/.test(r.selector)&&/display: none/.test(r.body)).map(r=>r.selector);assert.equal(hidden.length,1);assert.ok(hidden[0].endsWith('.lesson-mat .canvas-wrap > :is(.lesson-voice-toggle, .lesson-study-toggle)'),'only the large view for the mat has its own way out');
 assert.match(css,/body:not\(\.lesson-study\) \.sign-close, \.lesson-study \.sign-full \{ display: none; \}/);
 assert.doesNotMatch(css,/#study-word[^{]*\{[^}]*(?:display: none|visibility)/,'where only the sign is seen a screen reader still has the word');
});

/* ── Back and Forward ── */
/** A window with the history of a browser: each entry has an address and a state, and going to one is told a moment later. */
function browser(){
 const env=installDom({url:'https://tkdflow.com/koryo.html'}),player={index:0,picked:[],select(i,why){this.index=i;this.picked.push([i,why]);}};let on=false;
 const poses=createPoseHistory({win:env.win,player,count:52,path:'/koryo.html'}),study=createStudyHistory({win:env.win,isOn:()=>on,onChange:to=>{on=to;}});
 study.start();poses.start();
 return {env,player,poses,study,on:()=>on,open(){study.enter();on=true;},close(){on=false;study.leave();},go:async n=>{env.history.go(n);await wait(8);},now:()=>[on,player.index,env.location.search]};
}
test('Back closes full screen and nothing else; the poses chosen before it come after it, and Forward opens it again',async()=>{
 const b=browser();try{
  for(const i of [4,9,14])b.poses.push(i);b.open();assert.equal(b.env.location.search,'?pose=15','the address stays');b.player.index=17;b.player.picked.length=0;   // three moves on
  await b.go(-1);assert.deepEqual(b.now(),[false,17,'?pose=15'],'still at the move that was reached');assert.deepEqual(b.player.picked,[]);
  await b.go(-1);assert.deepEqual(b.now(),[false,9,'?pose=10']);await b.go(1);assert.deepEqual(b.now(),[false,14,'?pose=15']);
  await b.go(1);assert.deepEqual(b.now(),[true,14,'?pose=15']);
 }finally{b.env.restore();}
});
test('closed with its button or a key, full screen leaves no entry behind: the next Back goes to the pose before',async()=>{
 const b=browser();try{
  b.poses.push(4);b.poses.push(9);b.open();b.close();await wait(8);assert.deepEqual(b.now(),[false,9,'?pose=10']);
  await b.go(-1);assert.deepEqual(b.now(),[false,4,'?pose=5']);
  b.open();b.close();b.open();await wait(20);assert.equal(b.on(),true,'pressed again before the browser was done');await b.go(-1);assert.deepEqual(b.now(),[false,4,'?pose=5']);
 }finally{b.env.restore();}
});
test('the heading in the address goes when full screen opens: on the way out a browser would jump there and take the focus away',async()=>{
 // “All 18 movements” leaves “#move-list”, a link to a place “#player”. Chrome then went to that list, 2,000 px below the figure, and no button had the focus.
 const b=browser();try{
  for(const [from,to] of [['?pose=5#player','?pose=5'],['#move-list','']]){
   b.env.history.pushState(null,'','/koryo.html'+from);const {at}=b.env.history;b.open();
   assert.deepEqual([b.env.history.at,b.env.location.search+b.env.location.hash,b.env.history.state?.study],[at+1,to,true]);
   await b.go(-1);assert.deepEqual([b.on(),b.env.history.at,b.env.location.search+b.env.location.hash,b.env.history.state],[false,at,to,null],'the entry below has no heading either');
  }
 }finally{b.env.restore();}
});
test('a browser that refuses an entry still has full screen; a page opened again in it shows it; the pose that is kept does not take the mark away',async()=>{
 const b=browser();try{
  b.env.history.pushState=()=>{throw new Error('too many');};assert.doesNotThrow(()=>{b.open();b.close();});await wait(8);assert.equal(b.env.history.at,0,'and closing it does not leave the lesson');
 }finally{b.env.restore();}
 const c=browser();try{
  c.open();c.player.index=7;c.poses.keep('/koryo.html?pose=8');assert.deepEqual(c.env.history.state,{study:true,pose:7});
  let shown=null;createStudyHistory({win:c.env.win,isOn:()=>false,onChange:to=>{shown=to;}}).start();assert.equal(shown,true);
 }finally{c.env.restore();}
});

register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake('export function createLessonView(c,o){globalThis.__full.opts=o;return {draw(){},camera:null,get ready(){return true;},destroy(){}};}');
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(o){globalThis.__full.player=o.player;} export function mountLessonHelp(){}');
 return next(s,c);}`));
async function lesson(id='koryo',stored){
 const env=installDom({url:`https://tkdflow.com/${id}.html`}),html=read(`${id}.html`),t=globalThis.__full={};parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));
 if(stored)localStorage.setItem('tkdflow.player.v1',JSON.stringify(stored));
 Object.assign(globalThis,{requestAnimationFrame:fn=>setTimeout(()=>fn(performance.now()),4),cancelAnimationFrame:clearTimeout,HTMLButtonElement:globalThis.HTMLElement,scrollY:0,scrollTo(){}});env.win.scrollTo=()=>{};
 const m=createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))),{mountLesson}=await import(`../js/pages/lesson-player.js?full=${Math.random()}`);
 await mountLesson({POSES:m.POSES,LESSON:m.LESSON,MOTION:m});for(let i=0;i<600&&!t.opts;i++)await wait(5);assert.ok(t.opts);t.opts.onReady?.();
 const $=i=>env.doc.getElementById(i),click=i=>$(i).dispatchEvent(env.event('click',{bubbles:true})),is=name=>env.doc.body.classList.contains(name);
 return {env,$,click,is,player:t.player,back:async()=>{env.history.back();await wait(10);},async stop(){if($('lesson-canvas').dataset.playing==='true')click('btn-play');await wait(300);await settle(2);env.restore();}};
}
test('in the lesson: the button and Escape leave full screen, and so does Back, also from the large view of hands-free',async()=>{
 const p=await lesson('taegeuk-2',{step:true,pause:4,count:false});try{
  const word=()=>p.$('study-word').textContent,closed=()=>assert.deepEqual([p.is('lesson-study'),p.is('lesson-mat'),word(),p.env.history.at],[false,false,'Full screen',0]);
  p.click('btn-next');p.click('study-view');assert.deepEqual([p.is('lesson-study'),word(),p.env.history.state?.study],[true,'Leave full screen',true]);
  p.click('btn-next');const pose=p.$('move-counter').textContent;await p.back();closed();assert.equal(p.$('move-counter').textContent,pose,'at the same pose');
  p.click('study-view');p.click('study-view');await wait(10);closed();
  p.click('study-view');p.env.doc.body.dispatchEvent(p.env.event('keydown',{key:'Escape',bubbles:true}));await wait(10);closed();
  p.click('btn-play');assert.ok(p.is('lesson-study'));assert.ok(p.$('player-region').querySelector('.mat-close'));await p.back();assert.deepEqual([p.is('lesson-study'),p.env.history.at],[false,0]);
 }finally{await p.stop();}
});

test('the box with the list of movements shows the move that was reached in full screen, where the box is away',async()=>{
 const p=await lesson('taegeuk-4');try{
  const list=p.$('move-list'),away=()=>p.is('lesson-study');Object.defineProperty(list,'clientHeight',{get:()=>away()?0:200});
  [...list.children].forEach((row,i)=>{Object.defineProperty(row,'offsetTop',{get:()=>away()?0:i*50});Object.defineProperty(row,'offsetHeight',{get:()=>away()?0:50});});
  list.scrollTop=0;p.click('study-view');for(let i=0;i<12;i++)p.click('btn-next');assert.equal(p.player.index,12);assert.equal(list.scrollTop,0);
  p.click('study-view');assert.ok(list.scrollTop<=600&&list.scrollTop+200>=650,`move 12 stands at 600 to 650, the box shows ${list.scrollTop} to ${list.scrollTop+200}`);
 }finally{await p.stop();}
});

/* ── large letters ── */
const PAGE='body:not(.lesson-study) .player-region',STAYS=`${PAGE}:not(.no-view) .canvas-wrap`;
const px=(v,h)=>v.endsWith('svh')||v.endsWith('vh')?parseFloat(v)*h/100:parseFloat(v);
test('with large letters the words of the move still follow Play, and the figure stays in sight above them',()=>{
 for(const [w,h] of [[390,664],[360,640],[402,680]])for(const letters of [16,20,24,32]){
  const screen=[w,h,letters],at=`${w} × ${h}, letters ${letters}`;
  assert.equal(value(`${PAGE} > .move-info`,'order',screen),undefined,`${at}: nothing changes the order of the page`);assert.equal(value(`${PAGE} > .lesson-more ~ *`,'order',screen),undefined,at);
  assert.equal(value(STAYS,'position',screen),'sticky',at);
  if(letters>=24){const high=px(value(STAYS,'height',screen),h);assert.ok(high>=170,`${at}: ${high} px of picture`);assert.ok(h-69-high>=.55*h,`${at}: more than half of the screen for the words`);}
 }
 // Safari shows the page twice as large: 195 px wide, letters of the usual size.
 assert.equal(value(STAYS,'position',[195,332]),'sticky');assert.equal(value(`${PAGE} > .move-info`,'order',[195,332]),undefined);assert.ok(px(value(STAYS,'min-height',[195,332]),332)<=100);
 assert.equal(value('body:not(.lesson-study) #voice-word','width',[195,332]),'1px','two signs in the corners, and her head between them');assert.equal(value('.lesson-study #study-word','width',[195,332]),'1px');assert.equal(value('body:not(.lesson-study) #voice-word','width',[320,568]),undefined);
 for(const screen of [[844,390,32],[667,375],[750,292]]){assert.equal(value(STAYS,'position',screen),undefined,'a phone on its side is too low for it');assert.equal(value(`${PAGE} > .move-info`,'order',screen),'1');}
});
test('in full screen with large letters the picture stays at the top of a phone while the rest goes by',()=>{
 for(const [w,h] of [[390,664],[360,640],[320,568]]){const screen=[w,h,32],s='.lesson-study:not(.lesson-mat) .player-region:not(.no-view)';
  assert.equal(value(s,'display',screen),'block');assert.equal(value(`${s} .canvas-wrap`,'position',screen),'sticky');assert.equal(value(`${s} .canvas-wrap`,'height',screen),'30svh');
  assert.equal(value(s,'display',[w,h,16]),undefined,'with the usual letters everything fits');}
});
test('the large view gives the name of the move its whole part of the screen, also on an upright tablet, where full screen centers its rows',()=>{
 for(const screen of [[768,1024],[820,1180],[1024,1366]]){assert.equal(value('.lesson-study .player-region','align-items',screen),'center');assert.equal(value('.lesson-mat .player-region','align-items',screen),'stretch');}
 const css=read('css/lesson.css');assert.ok(css.lastIndexOf('.lesson-mat .player-region {')>css.lastIndexOf('.lesson-study .player-region { grid-template-columns: minmax(0,1fr) 10rem 15rem;'),'of two equal rules the later one counts');
});
test('the line about the pace is the last thing under “More”, with the sound effects, so that nothing stands between the figure and its words',()=>{
 for(const {lessonUrl} of forms){
  const html=read(lessonUrl),box=html.slice(html.indexOf('<div class="lesson-tools-box"'),html.indexOf('</details>',html.indexOf('<div class="lesson-tools-box"')));
  assert.match(box,/id="btn-replay-move"[^]*id="effects-toggle"[^]*<p class="speed-note" id="speed-note">[^<]+<\/p>\s*<\/div>\s*$/,lessonUrl);
 }
 assert.equal(value('.lesson-tools-box .speed-note','grid-column',[390,664]),'1 / -1');assert.equal(value('.lesson-actions:empty','display',[390,664]),'none','the empty row takes no room');
});

test('full screen on a phone held sideways: all of the box under “More” can be reached, and she stays in sight while the right side goes by',()=>{
 // Upward, its first rows stood above the screen, up to 142 px on a phone 812 px wide: no scrolling leads there.
 const box=screen=>['top','bottom'].map(name=>value('.lesson-study .lesson-tools-box',name,screen));
 for(const screen of [[568,320],[667,375],[750,292],[812,325],[844,340],[844,390],[932,380],[800,400],[812,325,20],[844,340,24],[844,390,32],[932,430,20],[932,430,32]])assert.deepEqual(box(screen),['calc(100% - 6px)','auto'],screen.join(' × '));
 for(const screen of [[932,430],[1280,500],[1366,768],[390,664],[768,1024]])assert.deepEqual(box(screen),['auto','calc(100% - 6px)'],`${screen.join(' × ')}: there is room above it`);
 // A picture can stay only while the player goes on: the player has to be as high as its rows.
 for(const screen of [[844,390],[844,390,24],[932,430,32],[1280,800,32],[1366,768]])assert.deepEqual(['height','min-height'].map(name=>value('.lesson-study:not(.lesson-mat) .player-region',name,screen)),['auto','100%'],screen.join(' × '));
});
test('Shift+Tab stops below the picture that stays at the top: on the page and in full screen, for every kind of control',()=>{
 const full='.lesson-study .player-region';
 for(const [screen,where,least] of [[[390,664],PAGE,69+318],[[390,664,32],PAGE,69+186],[[195,332],PAGE,69+100],[[390,664,32],full,200],[[320,568,32],full,171],[[768,1024,32],full,308],[[195,332],full,100]]){
  const rule=RULES.filter(r=>r.selector.startsWith(`${where}:not(.no-view) > :not(.canvas-wrap) :is(`)&&r.media.every(q=>fits(q,screen))&&/scroll-margin-top/.test(r.body)).at(-1),at=`${where} ${screen}`;
  assert.ok(rule,at);assert.deepEqual(/:is\(([^)]*)\)$/.exec(rule.selector)[1].split(', ').sort(),['a','button','input','select','summary'],at);
  const [w,h,l]=screen,room=new Function('max','min',`return ${/scroll-margin-top: calc(\(.*\));/.exec(rule.body)[1].replace(/([\d.]+)vh/g,(_,n)=>n*h/100).replace(/px/g,'')}`)(Math.max,Math.min);assert.ok(room>=least,`${at}: ${room}`);
 }
});
test('what stands on the low picture of large letters has its own place: the voice, “Play lesson”, “Full screen”, the next form',()=>{
 const sign=screen=>value('body:not(.lesson-study) #voice-word','width',screen)==='1px';
 for(const screen of [[320,568,32],[360,640,24],[360,640,32],[375,667,32],[195,332]])assert.ok(sign(screen),`${screen}: only the sign of the voice, her head stays free`);
 for(const screen of [[320,568],[360,640],[390,664],[390,664,32],[768,1024,32]])assert.ok(!sign(screen),`${screen}: with its words`);
 assert.equal(value('body:not(.lesson-study) .lesson-start','justify-self',[320,568,32]),'start','beside “Full screen”');assert.equal(value('body:not(.lesson-study) .lesson-start','justify-self',[320,568]),undefined);
 for(const screen of [[320,568,32],[360,640,24],[390,664,32]]){assert.equal(value('.voice-off-when','display',screen),'none','a short message');assert.equal(value('.canvas-wrap .lesson-waiting:not(.lesson-rest)','font-size',screen),'min(.88rem, 16px)');}
 assert.equal(value('.voice-off-when','display',[390,664]),undefined);
 const next='.canvas-wrap > .lesson-offer.lesson-offer',small=[195,332];
 assert.equal(value('.lesson-over > #voice-off','display',small),'none');assert.deepEqual(['top','right','bottom','left','max-width'].map(n=>value(next,n,small)),['auto','3px','3px','3px','none'],'below the two buttons, over the whole width');
 for(const {lessonUrl} of forms)assert.ok(read(lessonUrl).includes('<span>The voice is off<span class="voice-off-when">, as last time</span>.</span>'),lessonUrl);
});

/* ── tablets ── */
test('a tablet held sideways has the view for a class: she stands on the left, as high as the screen, and the name is large',()=>{
 for(const screen of [[960,600],[1024,768],[1112,834],[1180,820],[1194,834],[1199,800],[1200,800],[1280,800]]){
  assert.equal(value('.lesson-study .canvas-wrap','grid-area',screen),'1 / 1 / 6 / 2',`${screen}`);
  const name=value('.lesson-study .move-name','font-size',screen);assert.ok(Number(/max\((?:calc\()?(\d+)/.exec(name)?.[1])>=27,`${screen}: ${name}`);   // (--u is never less than 1 px)
  assert.equal(value('.lesson-study .lesson-floor','display',screen),'block','with the floor pattern');
 }
 for(const screen of [[768,1024],[820,1180],[1024,1366],[390,664]])assert.notEqual(value('.lesson-study .canvas-wrap','grid-area',screen),'1 / 1 / 6 / 2',`${screen}`);
 for(const screen of [[768,1024],[820,1180]]){assert.equal(value('.lesson-study .move-name','font-size',screen),'min(1.8rem, 32px)');assert.equal(value('.lesson-study .move-info .voice-caption','font-size',screen),'min(1.3rem, 24px)');assert.equal(value('.lesson-study .lesson-view-toolbar','display',screen),'contents','fewer rows below her, so that she is taller');}
 assert.equal(value('.lesson-study .lesson-view-toolbar','display',[768,1024,32]),undefined,'with letters twice as large each row stands by itself');
});

test('upright, enlarged letters grow up to a limit and the box has room for the longest words, so that Play stays where it is',()=>{
 const size=(v,l)=>Math.min(...v.replace(/min\(|\)/g,'').split(', ').map(x=>parseFloat(x)*(x.endsWith('rem')?l:1)));
 const room=(v,l)=>{const [,low,slope,less,most]=/^clamp\(([\d.]+)rem, ([\d.]+)rem - (\d+)px, (\d+)px\)$/.exec(v).map(Number);return Math.min(most,Math.max(low*l,slope*l-less));};
 for(const [w,h] of [[768,1024],[820,1180]])for(const letters of [16,17,18,20,24,32]){
  const screen=[w,h,letters],at=`${w} × ${h}, letters ${letters}`,name=size(value('.lesson-study .move-name','font-size',screen),letters),says=size(value('.lesson-study .move-info .voice-caption','font-size',screen),letters);
  assert.ok(name>=28&&name<=32&&says>=20&&says<=24,`${at}: ${name}, ${says}`);
  // Measured in all 748 poses: at most 174 px of words with the usual letters, 234 with larger ones; 17 px are the edges of the box.
  for(const box of ['.lesson-study .player-region > .move-info','.lesson-study .player-region > .move-info.has-names'])assert.ok(room(value(box,'min-height',screen),letters)>=(letters===16?174:234)+17,at);
 }
});
/** The value of a length of the stylesheet on such a screen, in px. */
const length=(text,[w,h,l=16])=>new Function('max','min',`return ${text.replace(/calc/g,'').replace(/([\d.]+)(rem|vw|vh|px)/g,(_,n,u)=>n*{rem:l,vw:w/100,vh:h/100,px:1}[u])}`)(Math.max,Math.min);
test('“Floor pattern” stays on the picture at every letter size, and beside “Leave full screen”',()=>{
 const floor='.lesson-study .lesson-floor';
 for(const [w,h] of [[960,600],[1024,768],[1180,820]])for(const l of [16,20,24,32]){
  const screen=[w,h,l],left=length(value(floor,'left',screen),screen),letters=length(value(`${floor} summary`,'font-size',screen),screen);
  assert.ok(left+6.2*letters+52<=(w-26)/2,`${screen}: from ${left}, letters of ${letters} px`);   // (measured: the words are 6 em wide; sign and edges 52 px)
  assert.ok(left>=10+46+5.9*Math.min(.8*l,19),`${screen}: ${left}`);
  assert.ok(letters<=19,'and no larger than the words beside it: above her head there is little room');
 }
});

/* ── back in a lesson ── */
test('a lesson that opens where it was left says so on its large button, until something else is chosen',async()=>{
 const p=await lesson('taegeuk-2');try{
  const button=p.$('btn-start'),words=()=>[button.textContent.trim(),button.getAttribute('aria-label'),p.$('lesson-start').classList.contains('is-back')];
  assert.deepEqual(words(),['Play lesson','Play lesson',false]);
  p.player.select(11,'resume');assert.match(p.$('move-counter').textContent,/Movement 10/);assert.deepEqual(words(),['Go on from movement 10','Go on from movement 10',true]);
  p.player.select(0,'resume');assert.deepEqual(words(),['Play lesson','Play lesson',false],'the ready position is the beginning');
  p.player.select(24,'resume');assert.deepEqual(words(),['Play lesson','Play lesson',false],'at the end Play begins again');
  p.player.select(11,'resume');p.$('practice').value='repeat';p.$('practice').dispatchEvent(p.env.event('change',{bubbles:true}));assert.equal(button.textContent.trim(),'Repeat this move');
 }finally{await p.stop();}
 assert.equal(value('.lesson-start.is-back > .lesson-start-button','min-height',[390,664]),'44px');
 assert.equal(value('body:not(.lesson-study) .lesson-start.is-back','max-width',[360,640]),'calc(100% - 50px)','beside “Full screen”, not under it');
});
