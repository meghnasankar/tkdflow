/* Read-and-print companions: each row must match what its lesson actually
   plays and says, every pose link must open the real paused pose, sources must
   be the lesson's own, and the pages must work without JavaScript and print
   cleanly. Expected values are computed here from the lesson sources, not by
   calling the generator's own row builder. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {outputs,INDEX} from '../scripts/build-companions.mjs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {POSES as T1} from '../js/lessons/taegeuk-1-data.js';
import {officialLabel,parsePoseParam,playerKeyAction} from '../js/lib/lesson-nav.js';
import {withNames,nameLine,namesFile} from '../js/lib/move-names.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')).filter(f=>f.lessonUrl);
const unescape=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const page=id=>read(`companions/${id}.html`);
const main=html=>html.slice(html.indexOf('<main'),html.indexOf('</main>'));
const namesOf=f=>namesFile(f.category)&&JSON.parse(read(namesFile(f.category).slice(1)));
const posesOf=f=>withNames(f.id==='taegeuk-1'?T1:createFormMotion(JSON.parse(read(`data/lessons/${f.id}.json`))).POSES,namesOf(f),f.id);
const cuesOf=f=>JSON.parse(read(`data/narration/${f.id}.json`)).cues;
const rowsOf=html=>[...main(html).matchAll(/<li id="pose-(\d+)">(?:<p class="cp-part[^"]*">.*?<\/p>)?<p class="cp-fig"[^>]*>.*?<\/p><p class="cp-head"><b class="cp-no">(.*?)<\/b> <a href="([^"]+)">([^<]+)<\/a> <span class="cp-name"[^>]*>([^<]*)<\/span>(?: <span class="cp-also">\([^<]*\)<\/span>)?(?: <span class="cp-ko">(.*?)<\/span>(?=<\/p>))?<\/p>(?:<p class="cp-meta">(?:<span class="cp-turn">([^<]*)<\/span>)?( ?<span class="cp-kihap">Kihap<\/span>)?( <span class="cp-meaning">\(a short shout\)<\/span>)?<\/p>)?<p class="cp-say">([^<]*)<\/p><\/li>/g)]
 .map(m=>({id:Number(m[1]),no:m[2].replace(/<[^>]+>/g,''),href:m[3],label:unescape(m[4]),name:unescape(m[5]),korean:m[6]?unescape(m[6]):'',turn:m[7]?unescape(m[7]):'',kihap:Boolean(m[8]),explained:Boolean(m[9]),say:unescape(m[10])}));

test('every companion and the index are exactly what the generator builds; npm run check enforces it',()=>{
 for(const [file,content] of outputs())assert.ok(read(file)===content,`${file} is stale: run npm run sync`);
 assert.match(JSON.parse(read('package.json')).scripts.check,/build-companions\.mjs --check/);
 assert.deepEqual(readdirSync(new URL('../companions',import.meta.url)).sort(),forms.map(f=>`${f.id}.html`).sort(),'one page per lesson, no strays');
});

test('every row matches its lesson: pose link, name, count label, turn, kihap and the spoken text verbatim',()=>{
 let total=0;
 for(const f of forms){
  const poses=posesOf(f),cues=cuesOf(f),rows=rowsOf(page(f.id));
  assert.equal(rows.length,poses.length,`${f.id}: one row per pose, endpoints included`);
  rows.forEach((r,i)=>{
   const pose=poses[i],cue=cues[i],n=i+1,where=`${f.id} pose ${n}`;
   assert.equal(r.id,n,where);
   assert.equal(r.href,`/${f.lessonUrl}?pose=${n}#player`,`${where}: link`);
   assert.deepEqual(parsePoseParam(new URL(r.href,'https://tkdflow.com').search,poses.length),{index:i,problem:null},`${where}: the lesson accepts the link and opens pose ${n}`);
   assert.equal(r.name,pose.name,`${where}: name`);
   assert.equal(r.label,officialLabel(pose)??(i===0?'Ready position':'Return'),`${where}: count label`);
   assert.equal(r.no,/^Movements? /.test(r.label)?r.label.replace(/^Movements? /,''):i===0?'Start':'End',`${where}: the number that stands first on paper`);
   assert.equal(r.kihap,Boolean(pose.kihap),`${where}: kihap`);
   assert.equal(r.turn,cue.turn?`Turn ${cue.turn.side} ${cue.turn.degrees}°`:'',`${where}: turn`);
   assert.equal(r.say,cue.text,`${where}: spoken text, verbatim`);
  });
  assert.deepEqual(rows.filter(r=>r.explained).map(r=>r.n),rows.filter(r=>r.kihap).slice(0,1).map(r=>r.n),`${f.id}: kihap is explained once, where it comes first`);
  total+=rows.length;
 }
 assert.equal(total,748,'all 748 poses');
});

test('every pose has the names its lesson has: Hangul marked as Korean, our letters and the ITF’s word not; the Songahm forms have none',()=>{
 for(const f of forms){
  const rows=rowsOf(page(f.id)),poses=posesOf(f);
  rows.forEach((r,i)=>assert.equal(r.korean,nameLine(poses[i]).map(({text,lang,own})=>lang?`<span lang="${lang}">${text}</span>`:own?`<b class="cp-own">${text}</b>`:text).join(''),`${f.id} pose ${i+1}`));
  if(f.category==='ata')assert.ok(rows.every(r=>!r.korean),`${f.id}: no Korean names are invented`);
  else assert.ok(rows.filter(r=>r.korean).length>=rows.length-7,`${f.id} shows its Korean names`);
 }
});

test('the text version says where the Korean names are from, as the lesson does, and leads to the glossary',()=>{
 const terms=JSON.parse(read('data/glossary.json')).terms;
 for(const f of forms){
  const found=main(page(f.id)).match(/<h2 id="cp-names-title">[^]*?<\/section>/),lesson=read(f.lessonUrl).match(/<!-- layout:lesson-move-names -->([^]*?)<!-- \/layout/)[1];
  const say=html=>html.match(/<p>([^]*?)<\/p>/)[1],links=html=>[...html.matchAll(/<li><a href="([^"]+)"[^>]*>([^<]+)</g)].map(m=>[m[1],m[2]]);
  // An ATA form has no Korean names: one sentence at the end of the note above its poses says so.
  if(f.category==='ata'){const note=main(page(f.id)).match(/<p class="cp-note cp-sheet-note">([^]*?)<\/p>/)[1].replace(/<[^>]+>/g,'');
   assert.equal(found,null,f.id);assert.match(say(lesson),/no Korean names here/);assert.ok(note.endsWith(` ${say(lesson)}`),`${f.id}: ${note}`);assert.equal(links(lesson).length,0);continue;}
  const part=found[0];
  assert.equal(say(part),say(lesson),f.id);assert.deepEqual(links(part),links(lesson),f.id);
  assert.ok(links(part).length>0,f.id);assert.match(say(part),/Your school may use other words\./);
  assert.doesNotMatch(part,/\b(?:checked|verified|approved|confirmed by)\b/i);
  const words=[...part.matchAll(/href="\/glossary\.html#([^"]+)">([^<]+)</g)];assert.ok(words.length>1,f.id);
  assert.equal(new Set(words.map(m=>m[1])).size,words.length,`${f.id}: each once`);
  for(const [,id] of words){const t=terms.find(t=>t.id===id);assert.ok(t,`${f.id}: ${id}`);assert.equal(t.org==='itf',f.category==='itf',`${f.id}: ${id} is a word of its style`);}
 }
});

test('the heading line states the lesson’s own count wording and value; sources are the lesson’s own, exactly',()=>{
 for(const f of forms){
  const html=main(page(f.id)),lesson=read(f.lessonUrl);
  const [,value]=lesson.match(/<dt>Movements<\/dt><dd>(\d+)/),phrase=`${value} movements`;
  assert.ok(html.includes(` · ${phrase} in ${posesOf(f).length} pictures</p>`),`${f.id}: ${phrase}`);
  const listed=[...html.slice(html.indexOf('cp-sources-title'),html.indexOf('cp-names-title')).matchAll(/<li><a href="([^"]+)" rel="noopener">([^<]+)<\/a>( \(PDF pages (\d+)–(\d+)\))?<\/li>/g)]
   .map(m=>({url:unescape(m[1]),title:unescape(m[2]),pages:m[3]?[Number(m[4]),Number(m[5])]:null}));
  if(f.id==='taegeuk-1'){
   const [,url,title]=lesson.match(/<h3 id="movement-references">[^]*?<li><a href="([^"]+)"[^>]*>([^<]+)<\/a>/);
   assert.deepEqual(listed,[{url,title,pages:null}]);
  }else{
   const data=JSON.parse(read(`data/lessons/${f.id}.json`));
   assert.deepEqual(listed,data.sources.map(s=>({url:s.url,title:s.title,pages:s.pdfPages?[s.pdfPages[0],s.pdfPages.at(-1)]:null})),`${f.id}: sources and editions as stored`);
   assert.ok(!html.includes(`${data.referenceLabel.replace(/&/g,'&amp;')}:</p>`),`${f.id}: the first source has the same words`);
  }
  for(const s of listed)assert.match(s.url,/^https:\/\//);
 }
});

test('the index lists every lesson by style in curriculum order with its number of movements; the manifest and sitemap list every page',()=>{
 const html=main(read(INDEX));
 for(const style of ['wt','itf','ata']){
  const group=html.slice(html.indexOf(`id="cp-${style}"`),html.indexOf('</section>',html.indexOf(`id="cp-${style}"`)));
  const ids=[...group.matchAll(/<li><a href="\/companions\/([a-z0-9-]+)\.html">/g)].map(m=>m[1]);
  assert.deepEqual(ids,forms.filter(f=>f.category===style).map(f=>f.id),style);
  for(const id of ids)assert.match(group,new RegExp(`/companions/${id}\\.html">[^<]+</a> <span lang="ko">[^<]+</span> <span class="cp-index-meta">${forms.find(f=>f.id===id).moves} movements · `));
 }
 const manifest=JSON.parse(read('layout/pages.json')).pages,sitemap=read('sitemap.xml');
 for(const file of [INDEX,...forms.map(f=>`companions/${f.id}.html`)]){
  const entry=manifest.find(p=>p.file===file);
  assert.ok(entry&&entry.sitemap===true&&entry.key==='forms'&&entry.path===`/${file}`,`${file} in the manifest`);
  assert.ok(sitemap.includes(`<loc>https://tkdflow.com/${file}</loc>`),`${file} in the sitemap`);
 }
 for(const f of forms)assert.match(manifest.find(p=>p.file===`companions/${f.id}.html`).title,/: picture chart and text — TKDflow$/);
});

test('pages work without JavaScript; the Print button is hidden until the script runs and prints only on click',async()=>{
 for(const file of [INDEX,...forms.map(f=>`companions/${f.id}.html`)]){
  const html=read(file);
  assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)(?! type="application\/ld\+json">)|\son[a-z]+=|\sstyle=/,`${file}: no inline script, handler or style`);
  const scripts=[...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1]).filter(s=>s!=='/js/site.js');
  assert.deepEqual(scripts,file===INDEX?[]:['/js/pages/companion.js']);
  assert.ok(Buffer.byteLength(html)<56000,`${file}: compact page (${Buffer.byteLength(html)} bytes)`);   // Koryo with 52 poses, their Korean names and what judges look at; about 10 KB on the line
  if(file!==INDEX)assert.match(html,/<button type="button" class="btn btn-primary btn-sm" data-print hidden>Print this sheet<\/button>/);
 }
 const button={hidden:true,listeners:{},addEventListener(t,f){this.listeners[t]=f;}};
 let printed=0;
 globalThis.document={querySelectorAll:s=>s==='[data-print]'?[button]:[]};globalThis.window={print:()=>{printed++;}};
 try{
  await import('../js/pages/companion.js?test');
  assert.equal(button.hidden,false,'shown when the script runs');
  assert.equal(printed,0,'no print dialog on load');
  button.listeners.click();assert.equal(printed,1,'prints on click');
 }finally{delete globalThis.document;delete globalThis.window;}
 // "Test yourself" may keep its marks for this visit (sessionStorage); nothing is kept longer or sent.
 assert.doesNotMatch(read('js/pages/companion.js'),/fetch\(|localStorage|sessionStorage|account-service/);
 assert.doesNotMatch(read('js/lib/test-yourself.js'),/fetch\(|sendBeacon|XMLHttpRequest|localStorage|account-service/);
});

test('print styles hide navigation and controls, keep each pose whole, and nothing is wider than the page',()=>{
 const css=read('css/companion.css'),print=css.slice(css.indexOf('@media print'));
 const hidden=(print.match(/([^{}]+)\{ display: none !important; \}/)||[])[1]||'';
 for(const sel of ['.skip-link','.navbar','.footer','[data-print]','.cp-actions'])assert.ok(hidden.split(',').map(x=>x.trim()).includes(sel),`${sel} hidden in print`);
 assert.match(print,/\.cp-poses li \{[^}]*break-inside: avoid/);
 assert.match(print,/\.cp-print-url \{ display: block;/,'the lesson address prints once');
 assert.doesNotMatch(css,/(^|[;{\s])width:\s*\d{3,}px/,'no fixed pixel widths');
 assert.match(css,/\.cp-poses li \{[^}]*overflow-wrap: anywhere/,'long words wrap at 320px');
 // The Print and Test buttons appear when the script runs: the rows they stand in are wide or high enough before that.
 assert.match(css,/\.cp-hero \.cp-actions \{ max-width: none; \}/,'the Print button starts no second row on a wide screen');
 assert.match(css,/\.cp-poses-head \{[^}]*min-height: 44px/,'the heading row does not grow with its button');
});

test('on a screen the numbers of a pose stand on a small line of their own, so that no name is torn; in a test and on paper that line is away',()=>{
 const css=read('css/companion.css'),screen=css.slice(0,css.indexOf('@media print'));
 assert.match(screen,/@media screen \{[^@]*\.cp-name::before \{ content: '\\A'; white-space: pre; \}\s*\.is-test \.cp-name::before \{ content: none; \}\s*\}/);
 assert.doesNotMatch(css.slice(css.indexOf('@media print')),/\.cp-name::before/);
 assert.match(screen,/@media screen and \(max-width: 450px\) \{ \.cp-hero h1 \{ font-size: 1\.59rem; \} \}/,'“Taegeuk 5 (Oh Jang) 태극 5장” on one line');
 assert.match(read('css/lesson.css'),/@media \(max-width: 450px\) \{ \.page-hero\.lesson-top h1 \{ font-size: 1\.59rem; \} \}/,'as in the lesson');
});

test('“Test yourself” is hidden in the page as served, so without JavaScript only the text shows; the index mentions it',()=>{
 for(const f of forms){
  const html=page(f.id);
  assert.ok(html.includes(`data-test-yourself="${f.id}" hidden>Test yourself</button>`),f.id);
  for(const id of ['cp-test','cp-bar','cp-result'])assert.match(html,new RegExp(`<(div|section) class="${id}" id="${id}"[^>]* hidden>`),`${f.id}: ${id}`);
 }
 assert.ok(main(read(INDEX)).includes('You can also use the pages to test yourself.'));
});

test('the wording explains what “(kick)” means, where a form has it, and claims no review, endorsement or verification',()=>{
 for(const file of [INDEX,...forms.map(f=>`companions/${f.id}.html`)]){
  const text=main(read(file)).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  const id=file.slice(11,-5),labels=file===INDEX?['Movement 8 (kick)']:rowsOf(read(file)).map(r=>r.label),said=text.match(/A movement can have more than one picture: “([^”]+)” says which one it is\./)?.[1];
  assert.equal(Boolean(said),labels.some(l=>l.includes('(')),`${file}: only where a movement has several pictures`);if(said)assert.ok(labels.includes(said),`${id}: “${said}” is in the list`);
  assert.ok(text.includes('Left and right are the performer’s own.'),file);assert.doesNotMatch(text,/\bPose \d|study pose/i,`${file}: no second number`);
  assert.doesNotMatch(text,/instructor[- ]approved|instructor[- ]reviewed|verified|certified|endorsed|reviewed by|not been reviewed|unreviewed/i,file);
 }
});

test('every lesson links its own companion and the reading guide; the keyboard hint matches the player',()=>{
 for(const f of forms){
  const html=read(f.lessonUrl);
  assert.ok(html.includes(`<p class="move-panel-link"><a href="/companions/${f.id}.html">Text version with pictures, to read or print</a></p>`),f.lessonUrl);
  assert.ok(html.includes('<p class="move-panel-link"><a href="/start-here.html#sh-reading">How to read movements and directions</a></p>'),f.lessonUrl);
  assert.ok(html.includes('<kbd>Home</kbd> <kbd>End</kbd> first/last pose,'),`${f.lessonUrl}: Home/End hint names poses`);
 }
 assert.equal(playerKeyAction({key:'Home',target:null}),'first');assert.equal(playerKeyAction({key:'End',target:null}),'last');
 assert.match(read('js/lib/lesson-player.js'),/first\(\) \{ this\.select\(0, 'first'\); \}/,'Home selects the first pose');
 assert.match(read('js/lib/lesson-player.js'),/last\(\) \{ this\.select\(this\.count - 1, 'last'\); \}/,'End selects the last pose');
 assert.ok(read('forms.html').includes('<li><a href="/companions.html">Print a form</a></li>'),'the library’s tool row links the sheets');
 const hub=read('start-here.html');
 assert.ok(hub.includes('<a href="/companions.html">Print a form</a>'));
 assert.ok(hub.includes('Home and End to jump to the first and last pose'));
 assert.ok(read('layout/footer.html').includes('<li><a href="/companions.html">Print a form</a></li>'));
 assert.equal(JSON.parse(read('data/community.json')).posts.find(p=>p.id==='companions').url,'companions.html');
});

test('companion lists keep list semantics without duplicate visible numbering; print text is black',()=>{
 for(const f of forms){
  const html=main(page(f.id));
  assert.ok(html.includes('<ol class="cp-poses" role="list" aria-labelledby="cp-poses-title">'),`${f.id}: pose list keeps list semantics`);
  assert.equal((html.match(/<li id="pose-\d+">/g)||[]).length,posesOf(f).length,`${f.id}: each pose is a list item`);
 }
 assert.equal((main(read(INDEX)).match(/<ul class="cp-index" role="list">/g)||[]).length,3,'each style group is a list');
 const css=read('css/companion.css');
 assert.match(css,/\.cp-poses \{ list-style: none;/,'markers hidden: “Movement N” already numbers each item');
 const print=css.slice(css.indexOf('@media print'));
 const blackRule=(print.match(/([^{}]+)\{ color: #000; \}/)||[])[1]||'';
 const blackSel=blackRule.split(',').map(x=>x.trim());
 for(const sel of ['.cp-main p','.cp-main h2','.cp-head','.cp-name','.cp-say','.cp-meta','.cp-turn','.cp-ko','.cp-kihap','.cp-sources','.cp-sources li','.cp-note','.cp-index li','.cp-index-meta'])
  assert.ok(blackSel.includes(sel),`${sel} prints black (global p and heading colours would otherwise show navy/grey)`);
});
