// Every page is found by the people it is for (docs/site-map.md).
import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';
import {renderTestWays} from '../scripts/sync-layout.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),mainOf=html=>html.match(/<main\b[^]*<\/main>/)[0];
const plain=html=>html.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const links=html=>[...html.matchAll(/<a\b[^>]*?href="\/([^"]*)"[^>]*>([^]*?)<\/a>/g)].map(m=>({href:m[1],file:m[1].split(/[?#]/)[0]||'index.html',text:plain(m[2])}));
const pages=JSON.parse(read('layout/pages.json')).pages,forms=JSON.parse(read('data/forms.json')).forms||JSON.parse(read('data/forms.json'));
const footer=links(read('layout/footer.html')),practice=links(mainOf(read('practice.html')));

test('the footer leads to every page that is to be found; only pages that belong to a list stand in that list instead',()=>{
 const inFooter=new Set(footer.map(l=>l.file)),lessons=new Set(forms.map(f=>`${f.id}.html`));
 const listed=pages.filter(p=>p.sitemap!==false&&!p.noindex).map(p=>p.file).filter(f=>f!=='index.html'&&!/^(companions|events|techniques)\//.test(f)&&!lessons.has(f));
 assert.ok(listed.length>20);
 for(const f of listed)assert.ok(inFooter.has(f),`${f} is not in layout/footer.html`);
 assert.ok(inFooter.has('learning.html'));
 assert.equal(new Set(footer.map(l=>l.text)).size,footer.length,'no name twice');
 for(const l of [...footer,...practice])assert.ok(existsSync(new URL('../'+l.file,import.meta.url)),l.href);
});

test('the page Practice names every page of its section, and the menu marks Practice on each of them',()=>{
 const here=new Set(practice.map(l=>l.file)),mine=pages.filter(p=>p.key==='practice').map(p=>p.file);
 for(const f of ['words','glossary','move-quiz','next-move','drill','find-the-mistake','belts','belt-test','practice-plan','theory','form-draw','learning','school-forms','scoreboard','first-class'])assert.ok(mine.includes(`${f}.html`),f);
 for(const f of mine.filter(f=>f!=='practice.html'))assert.ok(here.has(f),`${f} is not on practice.html`);
 for(const f of mine)assert.match(read(f),/<a href="\/practice\.html" data-nav="practice" class="active"/,f);
 // An anchor in one of these lines, or in the ways of the home page, is really on the page it names.
 for(const l of [...practice,...links(mainOf(read('index.html')))].filter(l=>l.href.includes('#')))assert.match(read(l.file),new RegExp(`id="${l.href.split('#')[1]}"`),l.href);
});

test('the first screen of the home page has the first lesson, then one way for each other visitor',()=>{
 const hero=read('index.html').match(/<section class="hero"[^]*?<\/section>/)[0],ways=hero.match(/<ul class="hero-ways"[^]*?<\/ul>/)[0];
 assert.ok(hero.indexOf('id="hero-main"')<hero.indexOf('hero-ways'));
 assert.deepEqual(links(ways).map(l=>[l.href,l.text]),[['forms.html','All forms by belt'],['belt-test.html','My belt test'],['start-here.html#sh-path-parent','I’m a parent'],['start-here.html#sh-path-teacher','I teach a class']]);
});

test('Start here has a path for the one who teaches: how to start a class, a class before its belt test, list, a lesson for all to see, names, sheets, clock and events',()=>{
 const path=read('start-here.html').match(/<h3 id="sh-path-teacher"[^]*?<\/ol>/)[0];
 assert.deepEqual(links(path.replaceAll('href="#','href="/start-here.html#')).map(l=>l.href),['warm-up.html','drill.html','next-move.html','practice-plan.html','theory.html','belts.html','school-forms.html','forms.html','start-here.html#sh-tool-with-me','start-here.html#sh-tv','move-quiz.html','companions.html','scoreboard.html','competitions.html']);
});

test('on Start here a link that names a lesson tool leads to that tool, clear of the header, not to the top of the long list',()=>{
 const html=read('start-here.html'),tools=new Map([...html.match(/<dl class="sh-tools">[^]*?<\/dl>/)[0].matchAll(/<div(?: id="([^"]+)")?><dt>([^<]+)<\/dt>/g)].map(m=>[m[2].toLowerCase(),m[1]]));
 const named=[...html.match(/<div class="sh-paths">[^]*?<\/section>/)[0].matchAll(/<a href="#([^"]+)">([^<]+)<\/a>/g)].filter(m=>[...tools.keys()].some(t=>m[2].toLowerCase().includes(t)));
 assert.deepEqual(named.map(m=>m[2]),['One move at a time','part by part']);
 for(const [,to,text] of named)assert.equal(to,tools.get(text.toLowerCase()),text);
 assert.ok(Number(/\.sh-tools div\[id\] \{ scroll-margin-top: (\d+)px; \}/.exec(read('css/start.css'))[1])>69);
});

test('the name of the site says that it leads home, and on the home page that this is the current page: the wide header has no other “Home”',()=>{
 for(const {file} of pages){
  const [,attributes,inside]=read(file).match(/<a ([^>]*class="navbar-logo"[^>]*)>([^]*?)<\/a>/);
  assert.match(plain(inside),/TKDflow.*, home$/,file);assert.match(attributes,/^href="\/"/,file);assert.equal(/aria-current="page"/.test(attributes),file==='index.html',file);
 }
});

test('one name for one page: every link to the list of a school says “My school’s forms”',()=>{
 let n=0;for(const {file} of pages){if(file==='school-forms.html'||/^(companions|events|techniques)\//.test(file))continue;for(const l of links(mainOf(read(file))).filter(l=>l.href==='school-forms.html')){n++;assert.match(l.text,/^My school’s forms/,`${file}: ${l.text}`);}}
 assert.ok(n>=5);assert.equal(footer.find(l=>l.file==='school-forms.html').text,'My school’s forms');
});

test('Practice calls the videos and the list with descriptions what the footer calls them, and does not promise that the list has everything',()=>{
 for(const href of ['videos.html','community.html?view=resources']){const name=footer.find(l=>l.href===href).text,here=practice.find(l=>l.href===href).text;assert.ok(here.startsWith(name),`${here}: ${name}`);}
 assert.ok(!practice.some(l=>/^all of this/i.test(l.text)));
});

test('each lesson leads to what a belt test asks besides the form, with this form chosen; ATA to the plan only',()=>{
 for(const f of forms.filter(f=>existsSync(new URL(`../${f.id}.html`,import.meta.url)))){
  const html=read(`${f.id}.html`),line=html.match(/<p class="lesson-test-ways">[^]*?<\/p>/)[0];
  assert.equal(line,renderTestWays(f),f.id);
  const want=[`belt-test.html?form=${f.id}#bt-plan`,...(f.category==='ata'?[]:[`words.html?org=${f.category}`,`theory.html?form=${f.id}`])];
  assert.deepEqual(links(line).map(l=>l.href),want,f.id);
 }
});

test('the exercises stand in one order in Practice, the footer and the learning resources: first the warm-up, then the form, last the names',()=>{
 const want=['warm-up.html','next-move.html','drill.html','find-the-mistake.html','move-quiz.html'],cards=JSON.parse(read('data/community.json')).posts.map(p=>p.url);
 const inOrder=(list,where)=>{const at=want.map(f=>list.indexOf(f));assert.ok(at[0]>=0,where);assert.deepEqual(list.filter(f=>want.includes(f)),want,where);};
 inOrder(footer.map(l=>l.file),'footer');inOrder(cards,'learning resources');
 const first=read('practice.html').match(/<section aria-labelledby="pr-now">[^]*?<\/section>/)[0];
 assert.deepEqual(links(first).map(l=>l.file),['warm-up.html','forms.html',...want.slice(1)]);
 for(const group of mainOf(read('practice.html')).match(/<ul>[^]*?<\/ul>/g))assert.ok(links(group).length<=8,'a short group can be looked through on a phone');
});

test('“What comes next?” is one page, and the test on the text version has another name',()=>{
 for(const {file} of pages)assert.doesNotMatch(plain(read(file)),/which move comes next/i,file);
 assert.match(read('layout/lesson-poses.html'),/#test">Test yourself: say the next move<\/a>/);
});
