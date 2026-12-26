// Every page is found by the people it is for (docs/site-map.md).
import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';
import {renderTestWays} from '../scripts/sync-layout.mjs';
import {BELTS} from '../js/lib/belt-list.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),mainOf=html=>html.match(/<main\b[^]*<\/main>/)[0];
const plain=html=>html.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const links=html=>[...html.matchAll(/<a\b[^>]*?href="\/([^"]*)"[^>]*>([^]*?)<\/a>/g)].map(m=>({href:m[1],file:m[1].split(/[?#]/)[0]||'index.html',text:plain(m[2])}));
const pages=JSON.parse(read('layout/pages.json')).pages,forms=JSON.parse(read('data/forms.json')).forms||JSON.parse(read('data/forms.json'));
const footer=links(read('layout/footer.html')),practice=links(mainOf(read('practice.html')));

test('the footer leads to every page that is to be found; only pages that belong to a list stand in that list instead',()=>{
 const inFooter=new Set(footer.map(l=>l.file)),lessons=new Set(forms.map(f=>`${f.id}.html`));
 const listed=pages.filter(p=>p.sitemap!==false&&!p.noindex).map(p=>p.file).filter(f=>f!=='index.html'&&!/^(belts|companions|events|techniques)\//.test(f)&&!lessons.has(f));
 assert.ok(listed.length>20);
 for(const f of listed)assert.ok(inFooter.has(f),`${f} is not in layout/footer.html`);
 assert.ok(inFooter.has('learning.html'));
 assert.equal(new Set(footer.map(l=>l.text)).size,footer.length,'no name twice');
 for(const l of [...footer,...practice])assert.ok(existsSync(new URL('../'+l.file,import.meta.url)),l.href);
});

test('the page Practice names every page of its section, and the menu marks Practice on each of them',()=>{
 const here=new Set(practice.map(l=>l.file)),mine=pages.filter(p=>p.key==='practice').map(p=>p.file);
 for(const f of ['words','glossary','move-quiz','next-move','drill','find-the-mistake','belts','belt-test','practice-plan','theory','form-draw','learning','school-forms','scoreboard','first-class'])assert.ok(mine.includes(`${f}.html`),f);
 for(const f of mine.filter(f=>f!=='practice.html'&&!f.startsWith('belts/')))assert.ok(here.has(f),`${f} is not on practice.html`);
 const order=new Set(links(mainOf(read('belts.html'))).map(l=>l.file));for(const f of mine.filter(f=>f.startsWith('belts/')))assert.ok(order.has(f),`${f} is not on belts.html`);
 for(const f of mine)assert.match(read(f),/<a href="\/practice\.html" data-nav="practice" class="active"/,f);
 // An anchor in one of these lines, or in the ways of the home page, is really on the page it names.
 for(const l of [...practice,...links(mainOf(read('index.html')))].filter(l=>l.href.includes('#')))assert.match(read(l.file),new RegExp(`id="${l.href.split('#')[1]}"`),l.href);
});

test('the first screen of the home page has the first lesson, then one way for each other visitor',()=>{
 const hero=read('index.html').match(/<section class="hero"[^]*?<\/section>/)[0],ways=hero.match(/<ul class="hero-ways"[^]*?<\/ul>/)[0];
 assert.ok(hero.indexOf('id="hero-main"')<hero.indexOf('hero-ways'));
 assert.deepEqual(links(ways).map(l=>[l.href,l.text]),[['belts.html','All forms by belt'],['belt-test.html','My belt test'],['start-here.html#sh-path-parent','I’m a parent'],['start-here.html#sh-path-teacher','I teach a class']]);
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
 let n=0;for(const {file} of pages){if(file==='school-forms.html'||/^(belts|companions|events|techniques)\//.test(file))continue;for(const l of links(mainOf(read(file))).filter(l=>l.href==='school-forms.html')){n++;assert.match(l.text,/^My school’s forms/,`${file}: ${l.text}`);}}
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

/** The links of one card on the home page, by its heading. */
const homeCard=title=>links(mainOf(read('index.html')).split('<li class="feature-item">').map(item=>item.split('</ul>')[0]).find(item=>plain(item.split('</h3>')[0])===title));

test('whoever teaches finds the ways in the order of a class: on Practice and, with these five lines only, on the home page; each place stands there once',()=>{
 const want=['warm-up.html','next-move.html','start-here.html#sh-class-tv','scoreboard.html'];
 const group=links(read('practice.html').match(/<section aria-labelledby="pr-class">[^]*?<\/section>/)[0]).map(l=>l.href),card=homeCard('Teach a class');
 // The belts stand on the home page already, in the card about the test. So its last line leads to the teachers’ part of Start here, which says how to send their links.
 assert.deepEqual(card.map(l=>l.href),[...want,'start-here.html#sh-path-teacher']);assert.match(card[4].text,/^Send families the page of their belt, and more for teachers/);
 assert.deepEqual(group.slice(0,5),[...want,'belts.html']);assert.equal(new Set(group).size,group.length);
 // The line about the TV leads to the point that tells how, clear of the header.
 const point=read('start-here.html').match(/<li id="sh-class-tv">[^]*?<\/li>/)[0];assert.match(plain(point),/^Do a form together, also on a TV: .*Now each press shows one move/);
 assert.match(read('css/start.css'),/^#sh-class-tv \{ scroll-margin-top: 84px; \}/m);
 for(const href of ['school-forms.html','practice-plan.html','theory.html#th-print-title'])assert.ok(group.includes(href),href);
});

test('families get the page of their belt: Start here sends a teacher to the belts in order and says which belts have a page, and with an order of its own to the list of the school',()=>{
 const point=read('start-here.html').match(/<h3 id="sh-path-teacher"[^]*?<\/ol>/)[0].match(/<li>Send families[^]*?<\/li>/)[0];
 assert.match(plain(point),/^Send families the page of their belt: choose the belt in belts in order ?, and copy the link of its page\. All WT belts have one, and so do the ITF and ATA belts whose form has a lesson here\. Does your school have its own order\? Make a list: My school’s forms$/);
 assert.deepEqual(links(point).map(l=>l.href),['belts.html','school-forms.html']);
 const own=links(mainOf(read('belts.html'))).map(l=>l.file);for(const style of ['wt','itf','ata'])assert.ok(own.some(f=>f.startsWith(`belts/${style}-`)),style);
 // The sentence is true: a page for every WT belt, and otherwise for the belts whose form has a lesson.
 for(const belt of BELTS)assert.equal(Boolean(belt.page),belt.style==='wt'||belt.forms.length>0,belt.id);
});

test('who has a belt test soon finds the plan for the days before it on the home page',()=>{
 const card=homeCard('Get ready for a belt test');
 assert.deepEqual(card.map(l=>l.href),['belts.html','belt-test.html#bt-plan','practice-plan.html','theory.html','companions.html']);assert.match(card[2].text,/^Plan the days before your test/);
});

test('a child finds the games on the home page: one line names all three, and it leads to the list that has them',()=>{
 const card=mainOf(read('index.html')).match(/<h3>(?:<svg[^]*?<\/svg>)? Learn the words and moves<\/h3>[^]*?<\/ul>/)[0],line=links(card).filter(l=>/^Games: /.test(l.text));
 assert.deepEqual(line.map(l=>[l.href,l.text.replace(/&nbsp;→$/,'')]),[['practice.html#pr-now','Games: what comes next, find the mistake, which move is this?']]);
 const list=links(read('practice.html').match(/<section aria-labelledby="pr-now">[^]*?<\/section>/)[0]);
 for(const [file,name] of [['next-move.html','What comes next?'],['find-the-mistake.html','Find the mistake'],['move-quiz.html','Which move is this?']]){assert.ok(list.some(l=>l.file===file&&l.text.startsWith(name)),name);assert.ok(line[0].text.toLowerCase().includes(name.toLowerCase().replace(/\?$/,'')),name);}
});

test('“What comes next?” is one page, and the test on the text version has another name',()=>{
 for(const {file} of pages)assert.doesNotMatch(plain(read(file)),/which move comes next/i,file);
 assert.match(read('layout/lesson-poses.html'),/#test">Test yourself: say the next move<\/a>/);
});
