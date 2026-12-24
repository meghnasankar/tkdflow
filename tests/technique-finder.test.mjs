/* Find a technique: the generated index must stay true to the poses each
   lesson actually plays, every link must open the real 1-based pose, and the
   search/filter/URL/bounds behaviour must be honest and usable without an
   account, network or (for reading) JavaScript. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildTechniqueIndex,renderPage,indexStats} from '../scripts/build-technique-index.mjs';
import {selectView,findView,summaryText,parseFinderState,finderQuery,createFinderController,shouldReplaceInput,ROW_LIMIT,MAX_QUERY} from '../js/lib/technique-finder.js';
import {createFormMotion} from '../js/animation/form-motion.js';
import {POSES as T1} from '../js/lessons/taegeuk-1-data.js';
import {officialLabel} from '../js/lib/lesson-nav.js';
import {withNames,nameLine,namesFile} from '../js/lib/move-names.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('techniques.html');
const main=html.slice(html.indexOf('<main'),html.indexOf('</main>'));
const forms=JSON.parse(read('data/forms.json'));
const lessons=forms.filter(f=>f.lessonUrl);
const index=buildTechniqueIndex();
const model={forms:index.forms,groups:index.groups.map(g=>({key:g.key,forms:g.forms.map(f=>({id:f.id,rows:f.rows}))}))};
const view=(q,style='',form='',opts)=>selectView(model,{q,style,form},opts);
const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');
/* The poses each lesson page really plays (independent of the generator). */
const namesOf=f=>namesFile(f.category)&&JSON.parse(read(namesFile(f.category).slice(1)));
const actual=new Map(lessons.map(f=>[f.id,withNames(f.id==='taegeuk-1'?T1:createFormMotion(JSON.parse(read(`data/lessons/${f.id}.json`))).POSES,namesOf(f),f.id)]));
const links=[...main.matchAll(/<li(?: data-stance="[a-z-]+")?><a href="\/([a-z0-9-]+)\.html\?pose=(\d+)#player">(Movements? [^·<]+) · ([^<]+)<\/a>( <span class="tf-ko">(.*?)<\/span>(?= <span|<\/li>))?/g)]
 .map(m=>({form:m[1],n:Number(m[2]),ref:decode(m[3]),name:decode(m[4]),korean:m[6]?decode(m[6].replace(/<[^>]+>/g,'')):''}));

test('a search that finds nothing is made again with the lessons’ own word, and the line says so',()=>{
 const found=(q,more={})=>{const state={q,style:'',form:'',cues:false,...more};return {...findView(model,state),line:summaryText(findView(model,state),state,{})};};
 assert.equal(view('target kick').groups.length,0);
 const kick=found('target kick');assert.deepEqual(kick.groups.map(g=>g.key),['crescent kick']);assert.equal(kick.line,'Found 2 times in 1 form, 1 technique matching “target kick”. The lessons call it “crescent kick”.');
 assert.deepEqual(found('Target-Kick',{form:'taegeuk-7'}).groups.map(g=>g.key),['crescent kick']);assert.equal(found('target kick',{form:'koryo'}).line,'No movements match.');
 for(const [q,key] of [['down block','low block'],['face block','high block'],['x-block','cross low block'],['scissors block','scissor block'],['palm heel strike','palm strike'],['swallow form strike','swallow strike'],['long stance','back']])if(key!=='back')assert.equal(found(q).groups[0]?.key,key,q);else assert.ok(found(q).groups.length>9,q);
 for(const q of ['front kick','axe kick','zzzz','']){const plain=view(q),same=found(q);assert.deepEqual([same.poses,same.meant],[plain.poses,undefined],q);}   // found as it is, or not here at all
});

test('the committed index is exactly what the generator builds from today’s lesson data',()=>{
 assert.equal(renderPage(html),html,'techniques.html is stale: run npm run sync');
 assert.match(read('package.json'),/build-technique-index\.mjs --check/,'npm run check fails on a stale index');
});

test('every link opens a real pose and shows that pose’s own name, count label and Korean text',()=>{
 assert.ok(links.length>=700);
 for(const l of links){
  const poses=actual.get(l.form);assert.ok(poses,`${l.form} is a lesson`);
  assert.ok(l.n>=2&&l.n<=poses.length-1,`${l.form} pose ${l.n} is a mid-form pose`);
  const pose=poses[l.n-1];
  assert.equal(l.name,pose.name,`${l.form} pose ${l.n} name`);
  assert.equal(l.ref,officialLabel(pose),`${l.form} pose ${l.n} count label`);
  assert.equal(l.korean,nameLine(pose).map(p=>p.text).join(''),`${l.form} pose ${l.n} Korean`);
 }
});

test('all 23 lessons are covered: every mid-form pose appears, only the opening ready and closing return are left out',()=>{
 const seen=new Set(links.map(l=>`${l.form}:${l.n}`));
 assert.deepEqual([...new Set(links.map(l=>l.form))].sort(),lessons.map(f=>f.id).sort());
 let expected=0;
 for(const [id,poses] of actual){
  for(let n=2;n<poses.length;n++){assert.ok(seen.has(`${id}:${n}`),`${id} pose ${n} is findable`);expected++;}
  assert.ok(!seen.has(`${id}:1`)&&!seen.has(`${id}:${poses.length}`),`${id} endpoints are not techniques`);
 }
 assert.equal(seen.size,expected);
 const stats=indexStats(index);
 assert.equal(stats.poses,expected,'summary counts each (form, pose) once');
 assert.match(main,new RegExp(`<p class="tf-summary" id="tf-summary" role="status">${stats.groups} techniques from all ${lessons.length} lessons\\.</p>`));
 assert.ok(index.groups.some(g=>g.key==='bending ready')&&index.groups.some(g=>g.key==='covered ready'),'mid-form ready techniques are kept');
});

test('groups use the lessons’ own wording; combined poses sit in each of their groups but count once',()=>{
 // An ATA pose has the name of ATA's sheet; its group is then the name that stands beside it (tests/ata-names.test.mjs).
 const ours=(id,n)=>id.startsWith('songahm-')?createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))).POSES[n-1].also:undefined;
 for(const g of index.groups){
  assert.equal(g.key,g.key.toLowerCase().trim());assert.doesNotMatch(g.key,/^(left|right) /,'only the side is removed');
  for(const f of g.forms)for(const r of f.rows)assert.ok(r.name.toLowerCase().includes(g.key)||ours(f.id,r.n)===g.key,`${f.id} pose ${r.n} “${r.name}” is worded as “${g.key}”`);
 }
 const t1=key=>index.groups.find(g=>g.key===key).forms.find(f=>f.id==='taegeuk-1').rows;
 const combined=t1('low block').find(r=>r.n===6);
 assert.equal(combined.name,'Low block + middle punch');assert.equal(combined.label,'Movements 5–6');
 assert.ok(t1('middle punch').some(r=>r.n===6),'the combined Taegeuk Il Jang pose is in both groups');
 assert.equal(t1('front kick').find(r=>r.n===13).label,'Movement 14 (kick)');
 const v=view('아래막기');
 const rows=v.groups.reduce((n,g)=>n+g.poses,0);
 assert.equal(v.poses,30);assert.ok(rows>v.poses,'a pose listed in two groups is counted once');
});

test('search keeps related techniques visible, exact wording first, without merging them',()=>{
 const v=view('low block');
 assert.equal(v.groups[0].key,'low block');assert.equal(v.groups[0].exact,true);
 const keys=v.groups.map(g=>g.key);
 assert.ok(keys.includes('knifehand low block')&&keys.includes('double knifehand low block'),'related groups are not hidden');
 assert.ok(v.groups.slice(1).every(g=>!g.exact));
 for(const g of view('knifehand').groups)for(const f of g.forms)for(const r of f.rows)assert.match(r.name.toLowerCase(),/knifehand/);
 assert.deepEqual(view('side kick','','koryo').groups.map(g=>g.key),['side kick']);
});

test('a Korean name finds the technique in every lesson that has it, in Hangul and in our letters, however it is spelled',()=>{
 const found=(q,style='')=>[...new Set(view(q,style).groups.flatMap(g=>g.forms.flatMap(f=>f.rows.map(r=>`${f.id}:${r.n}`))))].sort();
 const low=found('아래막기');assert.ok(new Set(low.map(p=>p.split(':')[0])).size>5);
 for(const q of ['왼 아래막기','오른 아래막기'])assert.ok(found(q).length>0&&found(q).every(p=>low.includes(p)),q);
 for(const q of ['arae makgi','Arae-makgi','araemakgi','arae makki'])assert.ok(low.every(p=>found(q).includes(p)),q);
 assert.deepEqual(found('najunde makgi'),['chon-ji:2','chon-ji:4','chon-ji:6','chon-ji:8','dan-gun:14','dan-gun:6'].sort(),'ITF');
 const rising=found('chukyo makgi');assert.ok(rising.length>4&&rising.every(p=>/^(chon-ji|dan-gun|do-san|won-hyo|yul-gok|joong-gun):/.test(p)));
 assert.deepEqual(found('Chookyo Makgi'),rising);assert.deepEqual(found('rising block','itf').filter(p=>rising.includes(p)),rising,'the ITF’s own English word');
 assert.ok(view('palm').groups.every(g=>g.forms.every(f=>f.rows.every(r=>/palm/i.test(r.name+r.itf)))),'“palm” is not Palmok, the forearm');
 assert.ok(index.groups.every(g=>g.forms.every(f=>!f.id.startsWith('songahm')||f.rows.every(r=>!r.korean&&!r.roman&&!r.itf))),'no Korean is invented for the Songahm forms');
 assert.match(main.replace(/<[^>]+>/g,''),/The ATA Songahm forms have no Korean names here\./);
});

test('a stance finds the poses in it, by our word, the Korean one or the ITF’s, and the page says so beside each',()=>{
 const rows=(q,style='')=>view(q,style).groups.flatMap(g=>g.forms.flatMap(f=>f.rows.map(r=>({...r,id:f.id}))));
 for(const [q,style,key,said] of [['back stance','','back',['back stance']],['front stance','','front',['front stance']],['Horse Stances','','horse',['horse stance']],['L-stance','itf','back',['back stance','L-stance']],['l stance','itf','back',['back stance','L-stance']],
  ['sitting stance','itf','horse',['horse stance','Sitting stance']],['뒷굽이','wt','back',['back stance','뒷굽이']],['dwitgubi','wt','back',['back stance','Dwitgubi']],['dwit gubi','wt','back',['back stance','Dwitgubi']],['ap gubi','wt','front',['front stance','Apgubi']],['apkubi','wt','front',['front stance','Apgubi']],['앞 굽이','wt','front',['front stance','앞굽이']],['앞 서기','wt','walking',['walking stance','앞서기']],
  ['itf back stance','itf','back',['back stance']],['ata front stance','ata','front',['front stance']],['ap seogi','wt','walking',['walking stance','Ap-seogi']],['Gunnun Sogi','itf','walking',['walking stance','Gunnun Sogi']]]){
  const found=rows(q);assert.ok(found.length>4,q);
  const there=index.groups.flatMap(g=>g.forms.filter(f=>!style||forms.find(x=>x.id===f.id).category===style).flatMap(f=>f.rows.filter(r=>r.stance===key).map(r=>`${f.id}:${r.n}`)));
  assert.deepEqual(new Set(found.map(r=>`${r.id}:${r.n}`)),new Set(there),`${q}: all of them and no other`);assert.ok(found.every(r=>r.held.join()===said.join()),q);
 }
 const blocks=rows('back stance block');assert.ok(blocks.length>20&&blocks.every(r=>r.stance==='back'&&/block/i.test(r.name+r.itf)),'a technique in a stance');
 assert.ok(rows('front punch').every(r=>!r.held),'“front” alone is no stance');assert.ok(rows('bending ready stance').every(r=>!r.held),'nothing to say where the name says it');
 assert.ok(rows('koryo stance').length>20&&rows('koryo stance').every(r=>r.id==='koryo'&&r.held));
 // “Low” is a stance beside “stance”, in both orders, and a height beside another stance or before a technique.
 const poses=q=>rows(q).map(r=>`${r.id}:${r.n}`).sort(),low=index.groups.flatMap(g=>g.forms.flatMap(f=>f.rows.filter(r=>r.stance==='low').map(r=>`${f.id}:${r.n}`))).sort();
 assert.ok(low.length);
 for(const q of ['low stance','stance low','low sogi','sogi low','stance low itf','joong-gun stance low','stance low joong-gun','stance low pressing block','pressing block stance low','low nachuo sogi','nachuo sogi low'])assert.deepEqual(poses(q),low,q);
 for(const [q,stance,technique] of [['front stance low block','front',/low/i],['front low stance','front',/low/i],['walking stance low','walking',/low/i],['horse stance middle punch','horse',/middle punch/i],['horse middle stance','horse',/middle/i]]){const found=view(q).groups.flatMap(g=>g.forms.flatMap(f=>f.rows.map(r=>({name:`${g.key} ${r.name}`,stance:r.stance}))));assert.ok(found.length>4&&found.every(r=>r.stance===stance&&technique.test(r.name)),q);}
 for(const q of ['stance low block','low block stance'])assert.ok(poses(q).length>60&&!poses(q).some(id=>low.includes(id)),`${q}: low blocks`);
 // The stance is the one of the lesson's drawing; a kick has none, and neither has any row a stance its instruction denies.
 const cues=JSON.parse(read('data/technique-cues.json')).cues;let checked=0;
 for(const g of index.groups)for(const f of g.forms)for(const r of f.rows){const told=/\ban? ([a-z-]+) stance\b/.exec(cues[`${f.id}:${r.n}`])?.[1];if(told&&r.stance){checked++;assert.equal(r.stance==='crane'?'one-leg':r.stance,told,`${f.id} pose ${r.n}`);}}
 assert.ok(checked>300);
});

test('a whole form name or listed spelling selects that form; form descriptions never match poses',()=>{
 for(const [q,id] of [['Koryeo','koryo'],['Songahm #1','songahm-1'],['Taegeuk Il Jang','taegeuk-1'],['고려','koryo'],['chon-ji','chon-ji']]){
  const v=view(q);
  assert.deepEqual(v.exactForms,[id],q);
  assert.deepEqual([...new Set(v.groups.flatMap(g=>g.forms.map(f=>f.id)))],[id],`${q} lists only ${id}`);
  assert.equal(v.poses,actual.get(id).length-2,`${q} lists every technique pose of ${id}`);
 }
 assert.equal(view('heaven').poses,0,'a word from a form description is not a technique');
 assert.equal(view('trigram').poses,0);
});

test('style and form filters narrow honestly',()=>{
 const itf=view('middle punch','itf');
 const ids=new Set(itf.groups.flatMap(g=>g.forms.map(f=>f.id)));
 assert.ok(ids.size>0);for(const id of ids)assert.equal(forms.find(f=>f.id===id).category,'itf');
 assert.equal(view('','ata').forms,3);
 assert.equal(view('','','koryo').poses,actual.get('koryo').length-2);
 assert.equal(view('zzzz').groups.length,0);
});

test('URL state is validated, shareable and never carries pose numbers',()=>{
 const f=index.forms;
 assert.deepEqual(parseFinderState('?q=low%20block&style=itf&form=chon-ji',f),{q:'low block',style:'itf',form:'chon-ji',cues:false,kind:''});
 assert.deepEqual(parseFinderState('?style=tkd&form=nope',f),{q:'',style:'',form:'',cues:false,kind:''},'unknown values are ignored');
 assert.deepEqual(parseFinderState('?style=itf&form=koryo',f),{q:'',style:'itf',form:'',cues:false,kind:''},'a form outside the style is dropped');
 assert.equal(parseFinderState('?q='+'x'.repeat(200),f).q.length,MAX_QUERY);
 for(const s of [{q:'side kick',style:'wt',form:'koryo',cues:false,kind:''},{q:'',style:'',form:'',cues:false,kind:''},{q:'아래막기',style:'',form:'',cues:false,kind:''}])
  assert.deepEqual(parseFinderState(finderQuery(s),f),s,'round trip');
 assert.equal(finderQuery({q:'  ',style:'',form:'',cues:false,kind:''}),'');
 assert.doesNotMatch(finderQuery({q:'x',style:'wt',form:'koryo',cues:false,kind:''}),/pose/);
});

test('rendering is bounded: long lists are capped per form until “Show all”, and only a single group opens',()=>{
 const big=index.groups.flatMap(g=>g.forms.map(f=>({g:g.key,f:f.id,n:f.rows.length}))).sort((a,b)=>b.n-a.n)[0];
 assert.ok(big.n>ROW_LIMIT,'some technique repeats more than the cap in one form');
 const capped=view(big.g).groups.find(g=>g.key===big.g).forms.find(f=>f.id===big.f);
 assert.equal(capped.shown.length,ROW_LIMIT);assert.equal(capped.hidden,big.n-ROW_LIMIT);
 const all=view(big.g,'','',{expanded:new Set([`${big.g}|${big.f}`])}).groups.find(g=>g.key===big.g).forms.find(f=>f.id===big.f);
 assert.equal(all.shown.length,big.n);assert.equal(all.hidden,0);
 const broad=view('block');
 assert.ok(broad.groups.length>40);
 for(const several of [broad,view('low block'),view('','','koryo')])assert.equal(several.groups.filter(g=>g.open).length,0,'several are closed, so that all of them can be seen');
 assert.deepEqual(view('swallow').groups.map(g=>g.open),[true],'the only one is open');
 assert.equal(view('').groups.filter(g=>g.open).length,0,'nothing opens without a search');
});

test('readable without JavaScript: every result is a plain link, controls appear only with the script',()=>{
 assert.match(main,/<form class="tf-controls" id="tf-controls" action="\/techniques\.html" method="get" role="search" aria-label="Find a technique" hidden>/);
 const groups=main.slice(main.indexOf('<!-- technique-index -->'),main.indexOf('<!-- /technique-index -->'));
 assert.doesNotMatch(groups,/\shidden\b|style=|<script/,'no result is hidden or styled inline');
 assert.equal((groups.match(/<details class="tf-group" id="t-[a-z0-9-]+"(?: data-kind="[a-z]+")?(?: data-practice="[a-z0-9=. -]+")?><summary>/g)||[]).length,index.groups.length);
 for(const id of ['tf-q','tf-style','tf-form'])assert.match(main,new RegExp(`<label for="${id}">`),`${id} is labelled`);
 assert.match(main,/<p class="tf-summary" id="tf-summary" role="status">/);
 assert.equal((groups.match(/<ul aria-label="[^"]+: where it comes">/g)||[]).length,index.groups.reduce((n,g)=>n+g.forms.length,0),'every pose list names its form');
 assert.ok(Buffer.byteLength(html)<250000,'a single static page of modest size');
});

test('the finder needs no account, storage or new service; its only request is the opt-in same-origin cue file',()=>{
 for(const file of ['js/pages/techniques.js','js/lib/technique-finder.js']){
  const src=read(file);
  assert.doesNotMatch(src,/fetch\(|localStorage|sessionStorage|account-service|createClient|supabase|XMLHttpRequest|sendBeacon|innerHTML|https?:\/\//,file);
 }
 assert.deepEqual([...read('js/pages/techniques.js').matchAll(/from '([^']+)'/g)].map(m=>m[1]).sort(),['../lib/data.js','../lib/dom.js','../lib/focus-keep.js','../lib/move-names.js','../lib/search-view.js','../lib/technique-finder.js']);
 const page=read('js/pages/techniques.js');
 assert.equal((page.match(/loadJSON\(/g)||[]).length,1,'one loader call');
 assert.match(page,/loadJSON\(CUES_URL, \{ validate: cuesProblem, timeoutMs: \d+, maxLength: CUES_MAX_LENGTH \}\)/,'bounded and shape-checked');
 assert.match(read('js/lib/technique-finder.js'),/export const CUES_URL = '\/data\/technique-cues\.json';/,'same origin, root-relative');
 assert.equal(JSON.parse(read('package.json')).dependencies,undefined,'no new runtime package');
});

test('the intro says that the number is the movement, what “(kick)” means, and claims no equivalence or certification',()=>{
 const text=main.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
 assert.match(text,/The number is the movement\. [^]*“Movement 8 \(kick\)”/);assert.doesNotMatch(text,/study pose|\bPose \d/i);
 assert.match(text,/Find a stance, block, strike or kick, and open the lesson at that movement\./);
 assert.match(text,/similar names in different styles stand apart, because they may not be the same/);
 const intro=text.slice(0,text.indexOf('Techniques '));
 assert.doesNotMatch(intro,/equivalent|official name|certified|approved|reviewed by|instructor/i);
});

test('the finder is linked from the hub, library, resources, footer and every lesson',()=>{
 const page=JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='techniques.html');
 assert.equal(page.sitemap,true);assert.match(read('sitemap.xml'),/https:\/\/tkdflow\.com\/techniques\.html/);
 assert.match(read('layout/footer.html'),/<li><a href="\/techniques\.html">Find a technique<\/a><\/li>/);
 assert.match(read('forms.html'),/<a class="btn btn-secondary btn-sm" href="\/techniques\.html">Find a technique<\/a>/);
 assert.match(read('js/pages/forms.js'),/technique = answer \? null : techniqueFor\(forms, q\);/,'a library search that names a technique, and no form, offers it to the finder (tests/did-you-mean.test.mjs: it always finds something there)');
 const hub=read('start-here.html');assert.equal((hub.slice(hub.indexOf('<main'),hub.indexOf('</main>')).match(/href="\/techniques\.html"/g)||[]).length,2,'hub: finding a form and lesson tools');
 assert.equal(JSON.parse(read('data/community.json')).posts.find(p=>p.id==='techniques').url,'techniques.html');
 for(const f of lessons)assert.match(read(f.lessonUrl),/<p class="move-panel-link"><a href="\/techniques\.html">Find a technique across all form lessons<\/a><\/p>/,f.lessonUrl);
});

/* A fake window with manual timers: history entries, location and popstate. */
function fakeWindow(search=''){
 const entries=[search];let at=0,popstate=null;
 const log=[],timers=new Map();let nextTimer=1;
 const win={
  location:{pathname:'/techniques.html',get search(){return entries[at];}},
  history:{
   pushState:(_,__,url)=>{entries.splice(at+1);entries.push(url.slice(url.indexOf('?')>=0?url.indexOf('?'):url.length));at++;log.push(['push',entries[at]]);},
   replaceState:(_,__,url)=>{entries[at]=url.slice(url.indexOf('?')>=0?url.indexOf('?'):url.length);log.push(['replace',entries[at]]);},
  },
  addEventListener:(type,fn)=>{if(type==='popstate')popstate=fn;},
 };
 return {win,log,entries:()=>entries,
  back(){at--;popstate();},
  setTimer:(fn)=>{const id=nextTimer++;timers.set(id,fn);return id;},
  clearTimer:(id)=>timers.delete(id),
  flush(){const fns=[...timers.values()];timers.clear();fns.forEach(fn=>fn());},
  pending:()=>timers.size};
}
const controllerWith=(search)=>{
 const w=fakeWindow(search),renders=[];
 const c=createFinderController({win:w.win,forms:index.forms,onChange:s=>renders.push({...s}),setTimer:w.setTimer,clearTimer:w.clearTimer});
 c.start();return {c,w,renders};
};

test('typing is debounced into one replaced history entry; choices add entries',()=>{
 const {c,w,renders}=controllerWith('');
 c.type('lo');c.type('low');c.type('low block');
 assert.equal(w.pending(),1,'only the latest keystroke is pending');assert.equal(renders.length,1,'no render per keystroke');
 w.flush();
 assert.deepEqual(w.log,[['replace','?q=low+block']]);assert.equal(c.state.q,'low block');
 c.choose({style:'itf'});
 assert.deepEqual(w.log.at(-1),['push','?q=low+block&style=itf']);
 assert.equal(w.entries().length,2);
});

test('Back/Forward cancels a pending keystroke so a late timer cannot overwrite the restored view',()=>{
 const {c,w,renders}=controllerWith('?q=low+block');
 c.choose({style:'wt'});                // history: ?q=low+block → ?q=low+block&style=wt
 c.type('side kick');                   // still waiting for the debounce
 w.back();                              // the visitor presses Back first
 assert.equal(w.pending(),0,'the pending keystroke was cancelled');
 w.flush();
 assert.deepEqual(c.state,{q:'low block',style:'',form:'',cues:false,kind:''});
 assert.equal(renders.at(-1).q,'low block');
 assert.equal(w.win.location.search,'?q=low+block','the restored entry was not rewritten');
});

test('a conflicting or invalid link is normalised without adding history',()=>{
 const {c,w}=controllerWith('?style=itf&form=koryo&extra=1');
 assert.deepEqual(c.state,{q:'',style:'itf',form:'',cues:false,kind:''});
 assert.deepEqual(w.log,[['replace','?style=itf']]);
 c.choose({form:'chon-ji',cues:false,kind:''});
 assert.deepEqual(c.state,{q:'',style:'itf',form:'chon-ji',cues:false,kind:''});
 c.choose({style:'wt'});
 assert.deepEqual(c.state,{q:'',style:'wt',form:'',cues:false,kind:''},'changing style drops a form from another style');
 c.choose({q:'',style:'',form:'',cues:false,kind:''});
 assert.equal(w.win.location.search,'');
});

test('choosing a style or form right after typing keeps the freshest typed words',()=>{
 for(const [choice,expected] of [[{style:'wt'},{q:'side kick',style:'wt',form:'',cues:false,kind:''}],[{form:'koryo',cues:false,kind:''},{q:'side kick',style:'',form:'koryo',cues:false,kind:''}]]){
  const {c,w,renders}=controllerWith('');
  c.type('side');c.type('side kick');                  // still inside the debounce
  c.choose(choice);                                     // the select change arrives first
  assert.deepEqual(c.state,expected,`typed words survive ${JSON.stringify(choice)}`);
  assert.deepEqual(renders.at(-1),expected);
  assert.equal(c.pending,null);assert.equal(w.pending(),0,'the stale timer is gone');
  assert.deepEqual(w.log,[['push',finderQuery(expected)]],'one history entry with both the words and the choice');
  w.flush();
  assert.deepEqual(c.state,expected,'nothing late overwrites it');assert.equal(w.log.length,1);
 }
});

test('Clear and submit win over pending text; Back discards pending text for later choices too',()=>{
 const cleared=controllerWith('?q=low+block&style=wt');
 cleared.c.type('front kick');
 cleared.c.choose({q:'',style:'',form:'',cues:false,kind:''});           // Clear while a keystroke is pending
 assert.deepEqual(cleared.c.state,{q:'',style:'',form:'',cues:false,kind:''});
 cleared.w.flush();
 assert.deepEqual(cleared.c.state,{q:'',style:'',form:'',cues:false,kind:''},'the pending words do not come back');
 assert.equal(cleared.w.win.location.search,'');

 const submitted=controllerWith('');
 submitted.c.type('front');
 submitted.c.choose({q:'front kick'});                  // Enter submits the box’s full text
 assert.equal(submitted.c.state.q,'front kick');submitted.w.flush();assert.equal(submitted.c.state.q,'front kick');

 const back=controllerWith('?q=low+block');
 back.c.choose({style:'wt'});
 back.c.type('side kick');
 back.w.back();                                         // Back while the words are pending
 assert.equal(back.c.pending,null);
 back.c.choose({style:'itf'});                          // a later choice must not resurrect them
 assert.deepEqual(back.c.state,{q:'low block',style:'itf',form:'',cues:false,kind:''});
});

test('the search box is rewritten only when the restored query really differs',()=>{
 assert.equal(shouldReplaceInput('low ',  'low'),false,'a space before the next word is kept while typing');
 assert.equal(shouldReplaceInput('  low block  ','low block'),false);
 assert.equal(shouldReplaceInput('side kick','low block'),true,'Back/Forward shows the restored query');
 assert.equal(shouldReplaceInput('kick',''),true,'Clear empties the box');
 assert.equal(shouldReplaceInput('   ',''),false);
 assert.equal(shouldReplaceInput('x'.repeat(MAX_QUERY+5),'x'.repeat(MAX_QUERY)),false,'the capped query matches the capped box');
 assert.match(read('js/pages/techniques.js'),/fillBox\(input, shouldReplaceInput\(input\.value, state\.q\) \? state\.q : input\.value\);/,'the page uses this rule');
});

test('copy promises only what the index covers: named techniques and stances, not turns',()=>{
 assert.ok(!index.groups.some(g=>/\bstance\b/.test(g.key)),'no stance groups exist');
 const page=JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='techniques.html');
 const hero=main.slice(0,main.indexOf('</div></div>')).replace(/<[^>]+>/g,' ');
 for(const [where,text] of [['meta description',page.description],
  ['community resource',JSON.parse(read('data/community.json')).posts.find(p=>p.id==='techniques').body]])
  assert.doesNotMatch(text,/stance/i,`${where} does not offer stances`);
 assert.match(hero,/Find a stance, block, strike or kick/);assert.match(main,/Turns are not in the list/,'the intro says what is not covered');assert.match(main,/A kick has no stance here\./);
 const hub=read('start-here.html');
 for(const m of hub.matchAll(/[^.]*href="\/techniques\.html"[^.]*\./g))assert.doesNotMatch(m[0],/stance/i);
});

test('collapsed groups show a decorative expand/collapse indicator and keep native keyboard toggling',()=>{
 const css=read('css/techniques.css');
 assert.match(css,/\.tf-group > summary \{[^}]*list-style: none/,'one indicator, not the native marker plus ours');
 assert.match(css,/\.tf-group > summary::-webkit-details-marker, \.tf-about > summary::-webkit-details-marker \{ display: none; \}/);
 assert.match(css,/\.tf-about > summary \{[^}]*list-style: none/);
 const closed=css.match(/\.tf-group > summary::before, \.tf-about > summary::before \{([^}]*)\}/)[1];
 assert.match(closed,/content: ""/,'the indicator has no text to be announced');
 assert.match(closed,/rotate\(-45deg\)/,'points right when closed');
 assert.match(css,/\.tf-group\[open\] > summary::before, \.tf-about\[open\] > summary::before \{[^}]*rotate\(45deg\)/,'points down when open');
 assert.doesNotMatch(css.replace(/\/\*[^]*?\*\//g,''),/transition|animation/,'no motion');
 const groups=main.slice(main.indexOf('<!-- technique-index -->'),main.indexOf('<!-- /technique-index -->'));
 assert.doesNotMatch(groups,/<summary[^>]*(tabindex|role|aria-expanded)/,'the native summary keeps its own focus, role and state');
 assert.doesNotMatch(read('js/pages/techniques.js'),/keydown|keyup|keypress|preventDefault\(\)[^;]*summary/,'Enter and Space toggle groups natively');
});

test('the search comes first, then the four kinds and a collapsed “About this list”',()=>{
 const at=s=>{const i=main.indexOf(s);assert.ok(i>0,s);return i;};
 const hero=at('<h1>Find a technique</h1>'),stats=at('<p class="tf-summary"'),ways=at('<nav class="tf-kinds"'),
  controls=at('<form class="tf-controls"'),about=at('<details class="tf-about">'),results=at('<h2 id="tf-results-title">Techniques</h2>');
 assert.ok(hero<controls&&controls<ways&&ways<about&&about<results&&results<stats,'hero, search, ways, about, results with their number');
 assert.equal(main.match(/\d+ techniques from all/g).length,1,'the page says its counts once');
 const row=[...main.slice(ways,main.indexOf('</nav>',ways)).matchAll(/<a href="#basics-([a-z]+)" data-kind="([a-z]+)"><img src="\/([^"]+)"[^>]* loading="lazy" alt=""><span>([^<]+)<\/span><\/a>/g)];
 assert.deepEqual(row.map(([,,kind,,name])=>[kind,name]),[['kicks','Kicks'],['blocks','Blocks'],['hands','Punches and strikes'],['stances','Stances']]);
 for(const [,anchor,kind,file] of row){assert.equal(anchor,kind);assert.ok(main.includes(`<h3 id="basics-${kind}">`),'without the script it leads to the pages of this kind');assert.ok(readFileSync(new URL('../'+file,import.meta.url)).length<8000,file);}
 assert.match(main.slice(about,results),/<a href="#basics">All basic techniques<\/a>/);
 const panel=main.slice(about,main.indexOf('</details>',about));
 assert.match(panel,/^<details class="tf-about">\s*<summary>About this list<\/summary>/,'collapsed by default, native summary');
 for(const t of [/The number is the movement\./,/The ready positions at the beginning and the end of a lesson are not in the list\./,/Turns are not in the list/,/may not be the same/,/Each lesson page says where they are from\./])assert.match(panel,t);
 assert.equal((main.match(/<h1[ >]/g)||[]).length,1);
 assert.deepEqual([...main.matchAll(/<h([1-6])[ >]/g)].map(m=>Number(m[1])),[1,2,2,3,3,3,3,3,3],'one h1, the results h2, then the overview of the basic techniques with its four groups, the kicks for sparring and the later forms: no skipped levels');
});
