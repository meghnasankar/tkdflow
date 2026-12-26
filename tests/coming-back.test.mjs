/* Back to taekwondo after years: six buttons and six short answers, the sources, what the two tables say beside the lessons, the referee guide and the
   round timer, no health advice of its own, the ways to the page, and the search. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareSite,searchSite} from '../js/lib/site-search.js';
import {PRESETS} from '../js/lib/scoreboard.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const html=read('coming-back.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>'));
const plain=s=>s.replace(/<[^>]+>/g,' ').replaceAll('&amp;','&').replace(/\s+/g,' ').replace(/ (?=[.,:;?)])/g,'').replace(/\( /g,'(').trim();
const section=id=>{const at=main.search(new RegExp(`<section[^>]* id="${id}"`));assert.ok(at>=0,id);return main.slice(at,main.indexOf('</section>',at));},ANSWERS=['cb-belt','cb-names','cb-forms','cb-sparring','cb-begin','cb-ask'];
const cells=(table,row)=>{const m=new RegExp(`<tr><th scope="row">${row}</th><td>([^]*?)</td><td>([^]*?)</td></tr>`).exec(table);assert.ok(m,row);return [plain(m[1]),plain(m[2])];};

test('six buttons lead to six questions in the same order, and each question has its short answer first',()=>{
 const nav=main.slice(main.indexOf('<nav class="ft-toc cb-toc"'),main.indexOf('</nav>'));
 assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]),ANSWERS);
 assert.ok(main.indexOf('class="ft-toc cb-toc"')<main.indexOf('class="notice'),'the buttons come first, so a phone shows them without scrolling');
 assert.deepEqual([...main.matchAll(/<section class="content-section" id="([^"]+)"/g)].map(m=>m[1]),[...ANSWERS,'cb-sources']);
 for(const id of ANSWERS){
  const [,question,next]=section(id).match(/<h2 id="[^"]+">([^<]+)<\/h2>\s*<(\w+)/);assert.match(question,/\?$/,id);assert.equal(next,'p',id);
  const answer=plain(section(id).match(/<p>([^]*?)<\/p>/)[1]);assert.ok(answer.length>=30&&answer.length<=260,`${id}: ${answer.length}`);
 }
 assert.doesNotMatch(plain(main),/!|\bbest\b|\bguarantee/i);
});

test('every outside address in the answers stands among the sources too, and the page says that nobody has checked it',()=>{
 const outside=s=>new Set([...s.matchAll(/href="(https:\/\/[^"#]+)/g)].map(m=>m[1])),sources=outside(section('cb-sources')),answers=outside(main.slice(0,main.indexOf('id="cb-sources"')));
 assert.ok(answers.size>=18);for(const address of answers)assert.ok(sources.has(address),address);
 assert.match(plain(section('cb-sources')),/None of these organizations has checked this page\./);
 // What we did not find is said, not filled in.
 assert.match(plain(section('cb-belt')),/we found no end date in its regulations and rules for tests of 2026[^]*we found no ATA rule for people who come back/);
 assert.match(plain(section('cb-forms')),/We found no official paper that names the year of the change/);assert.match(plain(section('cb-sparring')),/For ITF and ATA we found no old rules to compare/);
});

test('the old belt: first the color belt, which the new school decides alone, then who gave the black belt’s certificate; the facts keep their sources',()=>{
 const part=section('cb-belt'),before=part.slice(0,part.indexOf('<details')),at=s=>{const i=plain(before).indexOf(s);assert.ok(i>0,s);return i;};
 const order=['The new school decides which belt you wear there.','You had a WT color belt, such as red? Then the new school decides alone, because your instructor gave you the belt and not the Kukkiwon (regulations, Article 5).','You had a black belt? Who gave you the certificate?','The Kukkiwon (WT):','An ITF organization:','ATA, with any belt:','Only your old school:'].map(at);
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));
 const color=before.match(/<p><strong>You had a WT color belt[^]*?<\/p>/)[0];assert.match(color,/boardNo=966"/);assert.match(color,/href="\/belts\.html#bo-change"/);
});

test('sparring: who trained in the 1980s reads above the table that it begins with the rules of the 1990s, as its first column says',()=>{
 const part=section('cb-sparring'),say=part.indexOf('<p>Did you train in the 1980s? The table begins with the rules of the 1990s.</p>');
 assert.ok(say>0&&say<part.indexOf('<table'));assert.match(part,/<th scope="col">In the 1990s<\/th>/);assert.match(read('layout/pages.json'),/You trained in the 1980s or 1990s\?/,'the page asks for both');
});

test('Palgwe: some schools still teach these forms, and the page says that it found no official page that shows them',()=>{
 const line=plain(section('cb-forms').match(/<li><strong>Palgwe:[^]*?<\/li>/)[0]);
 assert.match(line,/some schools still teach these older forms\./);assert.match(line,/no official page that shows these forms\. Ask an instructor who still teaches them\.$/);
});

test('on paper the letters and links are black, and the last line is the address of the page',()=>{
 assert.match(main,/<p class="paper-address">https:\/\/tkdflow\.com\/coming-back\.html<\/p>\s*<\/div>\s*$/);
 const print=read('css/coming-back.css').split('@media print')[1];assert.match(print,/main \* \{ color: #000 !important; \}/);
 assert.match(read('styles.css'),/\.paper-address \{ display: none; \}\n@media print \{ \.paper-address \{ display: block;/);
});

test('which forms have a lesson here: the table is what the library has, and what it calls missing is missing',()=>{
 const forms=json('data/forms.json').forms||json('data/forms.json'),lessons=new Set(forms.map(f=>f.id)),table=section('cb-forms').match(/<table class="ft-table cb-lessons">[^]*?<\/table>/)[0];
 const spelled=s=>s.replace(/(\w+) 1 to (\d)/g,(_,name,last)=>Array.from({length:Number(last)},(_,i)=>`${name} ${i+1}`).join(', ')).replace(/(\w+) 1, 2 and 3/g,'$1 1, $1 2, $1 3').split(', ').map(n=>n.toLowerCase().replace(' ','-'));
 for(const [row,category] of [['WT','wt'],['ITF','itf'],['ATA','ata']]){
  const [here,missing]=cells(table,row);assert.deepEqual(spelled(here),forms.filter(f=>f.category===category).map(f=>f.id),row);
  for(const name of missing.replace(/ and all later \w+/,'').split(', '))assert.ok(!lessons.has(name.toLowerCase().replace(' ','-')),name);
 }
 for(const f of forms.filter(f=>f.first))assert.ok(table.includes(`href="/${f.lessonUrl}"`)&&section('cb-begin').includes(`href="/${f.lessonUrl}"`),f.id);
 assert.match(plain(section('cb-forms')),/name Taegeuk 1 to 8, and no Palgwe forms/);
});

test('sparring then and now: today’s points and rounds are those of the referee guide and the round timer, and both columns have their sources',()=>{
 const table=section('cb-sparring').match(/<table class="ft-table cb-then">[^]*?<\/table>/)[0],guide=read('referee-guide.html'),points=name=>Number(new RegExp(`<tr>\\s*<t[hd][^>]*>${name}</t[hd]>\\s*<td[^>]*>(\\d)`).exec(guide)?.[1]);
 const now=['Punch to the chest protector','Kick to the chest protector','Kick to the head','Turning kick to the chest protector','Turning kick to the head'].map(points);assert.ok(now.every(Boolean),String(now));
 const [thenPoints,nowPoints]=cells(table,'Points');assert.match(thenPoints,/^1 for every hit/);assert.deepEqual(nowPoints.match(/\d/g).map(Number),now,nowPoints);
 assert.match(cells(table,'Rounds')[1],new RegExp(`^${PRESETS.wt.rounds} rounds of ${PRESETS.wt.round/60} minutes`));assert.match(cells(table,'Rounds')[0],/^3 rounds of 3 minutes$/);
 assert.match(plain(section('cb-sparring')),/The table is about WT/);
 const [then,today]=section('cb-sparring').match(/<p class="cb-ref">([^]*?)<\/p>/)[1].split('Now:');assert.ok(then.match(/href="https:/g).length>=2,'two sources for the time before');assert.match(today,/WT rules of November 2026/);
 // Every year in the fold has a source of its own or says that it is the same one.
 for(const [,line] of section('cb-sparring').matchAll(/<li><strong>20\d\d:<\/strong>([^]*?)<\/li>/g))assert.match(line,/href="https:|same study/);
});

test('beginning again: ten minutes, an easy form and a trial class; about health there are only links, and every place that is linked exists',()=>{
 const begin=section('cb-begin'),at=s=>{const i=begin.indexOf(s);assert.ok(i>0,s);return i;};
 assert.ok(at('/first-class.html#fc-doctor')<at('/practice.html?minutes=10#pr-today')&&at('/practice.html?minutes=10#pr-today')<at('/warm-up.html#wu-steps')&&at('/warm-up.html#wu-steps')<at('/first-class.html#fc-knees')&&at('/first-class.html#fc-knees')<at('/first-class.html#fc-find'));
 assert.doesNotMatch(plain(main).replace('Who should ask a doctor','').replace('This page is no medical advice',''),/\bdoctor|\bmedical|\binjur|\bpain\b|\bheart\b/i,'advice about health stands on the first class page, with its sources');
 for(const [,file,id] of main.matchAll(/href="\/([a-z0-9-]+\.html)(?:\?[^"#]*)?#([^"]+)"/g))assert.ok(read(file).includes(` id="${id}"`),`${file}#${id}`);
 for(const [,id] of main.matchAll(/href="#([^"]+)"/g))assert.ok(main.includes(` id="${id}"`),id);
 const asked=section('cb-ask').match(/<ol[^>]*>([^]*?)<\/ol>/)[1].match(/<li>/g).length;assert.ok(asked<=5);assert.match(plain(section('cb-ask')),/^What do I ask the new school\? Take these five questions/);assert.equal(asked,5);
});

test('ways to the page: the start page, Start here, the first class, history and belts, the practice list and the footer',()=>{
 const start=read('start-here.html'),card=start.slice(start.indexOf('<h3 id="sh-path-returning"'),start.indexOf('</article>',start.indexOf('<h3 id="sh-path-returning"')));
 const places={'index.html':read('index.html').match(/<p class="hero-start">Back after years\?[^]*?<\/p>/)?.[0],'start-here.html':card,'first-class.html':read('first-class.html').match(/<section[^>]* id="fc-late"[^]*?<\/section>|<h[23] id="fc-late"[^]*?<h[23]/)?.[0],
  'history.html':read('history.html').match(/<h3 id="hi-founded"[^]*?<h[23]/)?.[0],'belts.html':read('belts.html').match(/<h3 id="bo-change"[^]*?<h[23]/)?.[0],'practice.html':read('practice.html').match(/aria-labelledby="pr-new"[^]*?<\/(?:section|article)>/)?.[0],'footer':read('layout/footer.html')};
 for(const [file,place] of Object.entries(places)){assert.ok(place,file);assert.match(place,/href="\/coming-back\.html"/,file);}
 // Said once: what the other pages told about it is on this page now.
 assert.doesNotMatch(card,/kukkiwon\.or\.kr|World Taekwondo, or WT/);
});

test('search: who comes back finds the page and its answers; Palgwe and changing schools keep theirs, and only the first line of an answer is in the index',()=>{
 const index=json('data/search-index.json'),site=prepareSite(index),hits=q=>searchSite(site,q).groups.flatMap(g=>g.items.map(i=>i.href)),note=q=>(searchSite(site,q).note||[]).map(p=>p.text||p).join('');
 const want={'coming back':'','returning after a break':'','what has changed':'','back after 20 years':'','what changed since the 1980s':'','starting again':'','old belt':'#cb-belt','does my old belt count':'#cb-belt','lost my certificate':'#cb-belt',
  palgwe:'#cb-forms','old forms':'#cb-forms','old rules':'#cb-sparring'};
 for(const [q,place] of Object.entries(want))assert.equal(hits(q)[0],`/coming-back.html${place}`,q);
 assert.equal(note('palgwe'),'Palgwe is not in the library.');assert.ok(hits('palgwe').includes('/first-tournament.html#ft-traditional'));
 for(const q of ['change schools','keep my belt'])assert.equal(hits(q)[0],'/belts.html#bo-change',q);assert.ok(hits('old belt').includes('/belts.html#bo-change'));
 const words=JSON.stringify(index).split('Kyong-go').length-1;assert.equal(words,0,'the tables and folds of this page are not in the index');
});
