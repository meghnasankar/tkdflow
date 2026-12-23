/* What a lesson and the referee page say when their files do not all arrive: js/load-check.js, the loading line in the 24 pages and
   its style. The real failure (a file blocked in a browser) is tried outside this suite; here the page's markup and the check run
   in the small DOM the other tests use. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),source=read('js/load-check.js');
const LESSONS=JSON.parse(read('data/forms.json')).map(f=>f.lessonUrl),PAGES=[...LESSONS,'referee.html'];

/** Mount a page's markup and run the check in it; `fail` reports an error event as the browser does, `tap` a click (true: the page was reloaded). `calls` lists what the click did to the address, in order. */
function page(file){
 const env=installDom({url:'https://tkdflow.com/'+file}),html=read(file);parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));
 const heard={},calls=[];let reloads=0;new Function('addEventListener','document','location','history',source)((type,fn,capture)=>{heard[type]={fn,capture};},env.doc,{reload(){reloads++;calls.push('reload');}},{replaceState(state,title,url){calls.push(url);}});
 assert.deepEqual(Object.keys(heard),['error','click']);assert.equal(heard.error.capture,true,'a script’s error does not bubble');
 return {env,calls,$:s=>env.doc.querySelector(s),fail:target=>heard.error.fn({target}),
  tap(target){let stopped=false;const before=reloads;heard.click.fn({target,preventDefault(){stopped=true;}});assert.equal(stopped,reloads>before,'a click that does not reload is left alone');return reloads>before;}};
}
const script=src=>({tagName:'SCRIPT',src:'https://tkdflow.com'+src});

test('the check stands alone and comes before the page’s own script, on the 23 lessons and the referee page',()=>{
 assert.equal(LESSONS.length,23);assert.doesNotMatch(source,/\b(import|export|require)\b\s*[({'"*\w]*['"(]/,'it needs no other file');
 for(const file of PAGES){
  const scripts=[...read(file).matchAll(/<script\b([^>]*)>/g)].map(m=>m[1].trim()),at=scripts.findIndex(s=>/^defer src="\/js\/load-check\.js"( data-early="[^"]+")?$/.test(s)),own=scripts.findIndex(s=>/^type="module" src="\/js\/pages\/[\w-]+\.js"$/.test(s));
  assert.ok(at>=0&&own>at,`${file}: ${scripts}`);
 }
});

test('when the page’s own script fails, the page says so, offers a reload and switches its buttons off',()=>{
 for(const file of ['koryo.html','taegeuk-1.html','referee.html']){
  const p=page(file);
  try{
   const box=p.$(file==='referee.html'?'#rf-practice':'#player'),line=()=>p.$(file==='referee.html'?'#rf-status':'#character-loading').textContent;
   const before=line(),controls=()=>box.querySelectorAll('button, select, input');
   p.fail({tagName:'IMG',src:'https://tkdflow.com/js/pages/x.png'});p.fail(script('/js/site.js'));p.fail({});p.fail(undefined);
   assert.equal(line(),before,'anything else that fails is not its business');assert.ok(!box.classList.contains('load-failed'));assert.ok(controls().some(c=>!c.disabled));
   p.fail(script(file==='koryo.html'?'/js/pages/form-lesson.js':file==='referee.html'?'/js/pages/referee.js':'/js/pages/lesson-taegeuk-1.js'));
   assert.match(line(),file==='referee.html'?/^Part of this page did not download\.Reload the page$/:/^This lesson could not load\.Reload the page$/,file);
   if(file==='referee.html')assert.equal(p.$('#rf-title').textContent,'Referee practice could not load');else{assert.equal(p.$('#lesson-clock').textContent,'Lesson unavailable');assert.equal(p.$('#lesson-floor-map').textContent,'The floor pattern did not load. See it in the text version');}
   assert.equal(p.tap(box.querySelector('.load-late a')),true,'the link reloads the page where it stands');assert.equal(p.tap(box),false);assert.equal(p.tap(p.env.doc),false,'a click on the document itself');
   assert.deepEqual(p.calls,file==='referee.html'?['reload']:['#player','reload'],'a lesson comes back with the player where it was: the box it adds above would push it down');
   assert.ok(box.classList.contains('load-failed'));assert.ok(controls().length>10&&controls().every(c=>c.disabled),'every control is off');
  }finally{p.env.restore();}
 }
});

test('the reload link is on every one of these pages: hidden at first, shown after 20 seconds or at once on a failure',()=>{
 const LATE='<span class="load-late"><span data-load-failed="">This can take a minute on a slow connection. Still nothing after that? </span><a href="">Reload the page</a></span></p>';
 for(const file of LESSONS){
  const html=read(file);assert.ok(html.includes('<span data-load-failed="This lesson could not load.">Loading the 3D character…</span>'+LATE),file);
  assert.match(html,/id="lesson-clock"[^>]* data-load-failed="Lesson unavailable">Loading lesson…</,file);
  for(const id of ['btn-play" aria-label="Play','btn-replay-move'])assert.ok(html.includes(`id="${id}" disabled>`),`${file}: ${id} is off until the performer is there`);
 }
 assert.ok(read('referee.html').includes('Loading the fighters…</span>'+LATE));assert.doesNotMatch(read('js/pages/referee.js'),/Loading the fighters/,'the script leaves the line, and its link, as they are');
 const css=read('styles.css');
 assert.match(css,/\.load-late \{ display: block; max-width: 0; max-height: 0; overflow: hidden; visibility: hidden; animation: load-late 1ms 20s forwards; \}/,'and takes no room until then');
 assert.match(css,/@keyframes load-late \{ to \{ max-width: none; max-height: none; overflow: visible; visibility: visible; \} \}/);
 assert.match(css,/\.load-failed \.load-late \{ max-width: none; max-height: none; overflow: visible; visibility: visible; animation: none; \}/);
 assert.match(css,/@media \(scripting: none\) \{ \.load-late \{ display: none; \} \}/,'without JavaScript a reload would not help');
 assert.match(read('css/referee.css'),/@media \(scripting: none\) \{ \.rf-status \{ display: none; \} \}/,'nor would the referee page’s loading line be true');
 assert.match(css,/\.load-late a \{[^}]*color: var\(--red-dark\)/,'a color whose contrast is checked');assert.match(css,/\.load-late a \{[^}]*display: inline-block; padding: 10px 0;/,'and as tall as the other touch targets');
 const calm=css.match(/@media \(prefers-reduced-motion: reduce\) \{[^]*?\n\}/)[0];assert.match(calm,/animation-duration: 0\.01ms !important/);
 assert.doesNotMatch(calm,/animation-delay|animation:|animation-name/,'people who ask for less motion get the line after the same 20 seconds, not at once and not never');
 assert.match(read('css/lesson.css'),/\.character-loading, \.lesson-fallback \{[^}]*place-content: center; justify-items: center;/,'the two lines stand together');
});
