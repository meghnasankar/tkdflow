/* Start here hub: the beginner guidance must stay true to the catalogue, the
   real lesson player, the library search and the account age rules, and must
   be fully readable without JavaScript or an account. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyState,DEFAULT_STATE,sortForms} from '../js/lib/catalog.js';
import {AGE_POLICY} from '../js/lib/age-gate.js';
import {numberName,titleOf} from '../js/lib/form-name.js';
import {PLACES} from '../js/lib/form-places.js';
import {POSES} from '../js/lessons/taegeuk-1-data.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('start-here.html');
const main=html.slice(html.indexOf('<main'),html.indexOf('</main>'));
const text=main.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ');
const forms=JSON.parse(read('data/forms.json'));
const section=id=>{const start=main.indexOf(`id="${id}"`);assert.ok(start>0,`section ${id}`);return main.slice(start,main.indexOf('</section>',start));};
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('style cards state the real lesson counts, ranges and filters for each style',()=>{
 const cards={wt:'sh-style-wt',itf:'sh-style-itf',ata:'sh-style-ata'};
 let total=0;
 for(const [org,id] of Object.entries(cards)){
  const start=main.indexOf(`id="${id}"`),card=plain(main.slice(start,main.indexOf('</article>',start)));
  const lessons=sortForms(forms.filter(f=>f.category===org&&f.lessonUrl),'curriculum');
  total+=lessons.length;
  assert.match(card,new RegExp(`\\b${lessons.length} lessons\\b`),`${org} lesson count`);
  assert.ok(card.includes(numberName(lessons[0].id)||lessons[0].name),`${org} first lesson ${lessons[0].name}`);
  if(lessons.length>3)assert.ok(card.includes(lessons.at(-1).name),`${org} last lesson ${lessons.at(-1).name}`);
  assert.match(main.slice(start,main.indexOf('</article>',start)),new RegExp(`href="/forms\\.html\\?org=${org}"`));
 }
 assert.equal(total,forms.filter(f=>f.lessonUrl).length,'the three styles cover every lesson');
});

test('the style cards name the forms that are not here, as the library does, with sources; nothing sends readers to answers that do not exist',()=>{
 const card=id=>{const start=main.indexOf(`id="${id}"`);return plain(main.slice(start,main.indexOf('</article>',start)));};
 for(const [id,names] of [['sh-style-wt',['Chonkwon','Hansu','Ilyeo']],['sh-style-itf',['Toi-Gye','Hwa-Rang','Choong-Moo','black belt']],['sh-style-ata',['Songahm 4 and 5','In Wha','Choong Jung','black belt']]]){
  const not=card(id).match(/Not here: ([^.]*)\./);assert.ok(not,id);for(const name of names){assert.ok(not[1].includes(name),`${id}: ${name}`);assert.ok(!forms.some(f=>f.name.startsWith(name)),`${name} is in the library now`);}
 }
 const sources=plain(section('sh-sources'));for(const word of ['Chonkwon','rules document linked there','Toi-Gye','Songahm #4','Songahm #5','Choong Jung #1','Choong Jung #2','In Wha 2','December 23, 2026'])assert.ok(sources.includes(word),word);
 assert.doesNotMatch(plain(section('sh-paths')),/lesson answers/i,'the answers page may be empty');
});

test('each style’s first form link opens that style’s first lesson in curriculum order',()=>{
 const firsts=[...section('sh-choose').matchAll(/<li><a href="\/([a-z0-9-]+\.html)">([^<]+)<\/a> <span>([^<]+)<\/span><\/li>/g)];
 assert.equal(firsts.length,3);
 for(const [,href,name,label] of firsts){
  const org={'WT / Kukkiwon':'wt',ITF:'itf',ATA:'ata'}[label];
  const first=sortForms(forms.filter(f=>f.category===org&&f.lessonUrl),'curriculum')[0];
  assert.equal(href,first.lessonUrl);assert.equal(name,titleOf(first));
 }
});

test('the spellings the guide promises are found by the real library search',()=>{
 const step=plain(section('sh-choose'));
 const pairs=[...step.matchAll(/([A-Z][\w-]+(?: (?:Il Jang|\d|#\d))?) is also(?: written)? ([A-Z][\w-]+(?: Il Jang| #?\d)?)/g)].map(m=>[m[1],m[2]]);
 assert.ok(pairs.length>=4,'spelling examples are listed');
 for(const [name,variant] of pairs){
  const target=forms.find(f=>(numberName(f.id)||f.name)===name);assert.ok(target,`${name} is a catalogue form`);
  const found=applyState(forms,{...DEFAULT_STATE,q:variant}).map(f=>f.id);
  assert.deepEqual(found,[target.id],`searching “${variant}” finds only ${name}`);
 }
});

test('the guide says what a movement is; its example of movements and pictures is a form of the library, as its lesson has it',()=>{
 const t1=forms.find(f=>f.id==='taegeuk-1');
 assert.match(text,/What is a movement\? A movement is one numbered step of a form\. It can have more than one technique/);
 const [,moves,pictures]=text.match(/a form of (\d+) movements can have (\d+) pictures/),t2=forms.find(f=>f.id==='taegeuk-2'),places=PLACES['taegeuk-2'].split('|');
 assert.deepEqual([Number(moves),Number(pictures)],[t2.moves,places.length]);for(const word of ['8 (kick)','8 (punch)'])assert.ok(places.includes(word)&&text.includes(`“Movement ${word}”`),word);
 assert.notEqual(t1.moves,POSES.length);assert.doesNotMatch(text,/official count|study pose/i);
});

test('lesson tools described are the controls the lesson player actually has',()=>{
 const lesson=read('taegeuk-1.html'),tools=plain(section('sh-tools'));
 const speeds=[...lesson.matchAll(/<option value="[\d.]+"[^>]*>([\d.]+×)<\/option>/g)].map(m=>m[1]);
 assert.deepEqual(speeds,['0.25×','0.5×','1×','1.5×','2×']);
 assert.match(tools,new RegExp(speeds.map(s=>s.replace('.','\\.')).join(', ').replace(/, (?=[^,]*$)/,',? or ')));
 const focus=[...lesson.matchAll(/data-lesson-focus="[a-z]+"[^>]*>([^<]+)</g)].map(m=>m[1]);
 assert.deepEqual(focus,['Whole body','Armwork','Footwork']);
 assert.ok(tools.includes('1, 2 or 3 for '+focus.slice(0,2).join(', ')+' or '+focus[2]),'focus keys and names match the lesson');
 const pad=[...lesson.matchAll(/data-camera="[a-z-]+"(?: aria-pressed="false")? aria-label="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(pad,['Move camera left','Move camera right','Raise camera','Lower camera','Zoom out','Zoom in','Reset camera','Behind the start: from behind the place where she begins','Always behind her, also when she turns']);
 assert.match(tools,/move left or right \(each press goes to the next side\), raise or lower, and zoom out or in\. [^]*Behind the start shows [^.]*\. Always behind her turns the camera with the performer[^.]*\. Reset goes back to the front\./);
 const ways=[...lesson.match(/<select [^>]*id="practice"[^]*?<\/select>/)[0].matchAll(/<option [^>]*>([^<]+)</g)].map(m=>m[1]);
 assert.deepEqual(ways,['The whole form','Repeat the whole form','Part 1: 1 to 6','Part 2: 7 to 12','Part 3: 13 to 18','Repeat this move','From … to …']);for(const w of ['The whole form','Repeat the whole form','Part 1, Part 2','Repeat this move','From … to …'])assert.ok(tools.includes(w),`${w} is explained`);
 for(const w of ['One move at a time','Practice this part','Small step back','Small step forward','First pose','Last pose','Replay move','Full screen','Leave full screen','Learn it part by part','Next move','After each move','Count 3-2-1 first','Show all controls','Do it with me','Behind the start','Always behind her','Show all'])assert.ok(tools.includes(w)&&(lesson.includes(w)||lesson.replace(/<\/?span[^>]*>/g,'').includes(w)||read('js/pages/lesson-player.js').includes(w)||read('js/lib/hands-free.js').includes(w)),w);
 assert.match(tools,/One move at a time With this switch on, the player waits in the finished move until you press “Next move,”[^.]*\. If you chose 2, 4 or 8 seconds under “After each move,” it goes on by itself \(see Hands-free\)\./);
 assert.match(tools,/Press “Do it with me” in the upper corner of the picture\. The figure shows one move and stands still for 4 seconds/);assert.match(read('js/pages/lesson-player.js'),/USUAL_PAUSE=4\b/);assert.match(tools,/set “After each move” under “More” to 2, 4 or 8 seconds\. Play then waits/,'the large view opens with Play too');
 assert.match(plain(section('sh-paths')),/Do a form together, also on a TV: choose a form and open its lesson\. Press “Do it with me” in the upper corner of the picture, then “Wait for me”\. Now each press shows one move, also Page Down of a remote for slides\./);
 assert.match(tools,/The player opens the next lesson with the speed, the voice, the effects, One move at a time, the pause after a move, the countdown and the side you used last\. This browser keeps them/);
 assert.match(tools,/“Test yourself: say the next move” above each lesson’s list of movements/);assert.match(lesson,/>Test yourself: say the next move<\/a>/);
 const keys=[...lesson.match(/<p class="player-keys"[^]*?<\/p>/)[0].matchAll(/<kbd>([^<]+)<\/kbd>/g)].map(m=>m[1]);
 for(const k of keys)assert.ok(tools.includes(k),`key ${k} is explained`);
 for(const id of ['voice-toggle','effects-toggle','study-view','btn-copy-link','move-list'])assert.ok(lesson.includes(`id="${id}"`),`lesson control ${id}`);
 assert.match(read('js/pages/lesson-player.js'),/e\.key==='Escape'&&inStudy\(\)/,'Escape leaves full screen, as stated');
 assert.match(tools,/Press Escape/);
});

test('1× is called a teaching pace, here and beside Speed on every lesson page, never full speed',()=>{
 assert.doesNotMatch(plain(html),/full speed/i);
 assert.match(plain(html),/Watch it once at 1×, our teaching pace; a real performance is much faster\./);assert.match(plain(section('sh-tools')),/1× is a teaching pace[^.]*turn the voice off to shorten them\./);
 for(const {lessonUrl} of JSON.parse(read('data/forms.json'))){
  const page=read(lessonUrl);assert.match(page,/<select class="speed-select" id="speed" aria-describedby="speed-note" autocomplete="off">/,lessonUrl);
  assert.match(page,/<p class="speed-note" id="speed-note">1× is a teaching pace\. Without the voice the pauses are shorter\.<\/p>\s*<\/div>\s*<\/details>/,`${lessonUrl}: the last line under “More”`);
 }
});

test('directions are explained relative to the performer, never as a mirror that tracks turns',()=>{
 const reading=plain(section('sh-reading'));
 assert.match(reading,/performer’s own left and right/);
 assert.match(reading,/At the ready position, a camera behind the performer shows the form facing the way you would/);
 assert.match(reading,/does not mirror or follow the way they face\. Only the button Always behind her makes the camera turn with them/);
 assert.doesNotMatch(text,/faces the same way you do|their left is your left/,'no claim that a camera behind always matches the viewer');
 assert.match(read('taegeuk-1.html'),/The camera stays where you put it when the performer turns\. Only “Always behind her” turns with her\. Left and right are the performer’s own\./,'matches the lesson’s own note');
});

test('account, age and posting statements match the age policy',()=>{
 assert.equal(AGE_POLICY.individualMin,13);assert.equal(AGE_POLICY.adultMin,18);
 const community=plain(section('sh-community')),save=plain(section('sh-save'));
 assert.match(community,new RegExp(`Accounts are for ages ${AGE_POLICY.individualMin} and over`));
 assert.match(community,new RegExp(`Members aged ${AGE_POLICY.individualMin} to ${AGE_POLICY.adultMin-1} have private profiles and do not publish posts or send messages`));
 assert.match(community,new RegExp(`Adults aged ${AGE_POLICY.adultMin} and over can submit`));
 assert.match(save,new RegExp(`members aged ${AGE_POLICY.individualMin} and over with a confirmed account and completed profile`));
 assert.match(text,/Browse this guide and study all lessons without an account\./);
 assert.doesNotMatch(text,/Everything[^.]*works without an account/,'private help and synced saves need an account');
});

test('readable without JavaScript: no page script, hidden content or JS-only notice',()=>{
 assert.deepEqual([...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1]),['/js/site.js'],'only the shared header script');
 assert.doesNotMatch(main,/\shidden\b|<noscript|<template|Loading/);
 for(const [,hash] of main.match(/<nav class="sh-toc"[^]*?<\/nav>/)[0].matchAll(/href="#([^"]+)"/g))assert.match(main,new RegExp(`<section[^>]+id="${hash}"`),`contents link #${hash}`);
});

test('organization facts are sourced, dated and official; guidance makes no endorsement claim',()=>{
 const sources=section('sh-sources');
 assert.match(plain(sources),/checked on November 18, 2026/);
 // The steps for a TV are those of the makers of the devices: help, not a source of what the guide says about taekwondo.
 const help=[...section('sh-tools').matchAll(/href="(https?:[^"]+)"/g)].map(m=>m[1]);assert.deepEqual(help.map(u=>new URL(u).hostname),['support.apple.com','support.google.com','support.google.com']);assert.match(plain(section('sh-tools')),/Android phone: you need one of Google’s streaming devices at the TV, for example a Chromecast\. Use the same Wi-Fi for both\. In the Google Home app/);
 const external=[...main.matchAll(/href="(https?:[^"]+)"/g)].map(m=>m[1]).filter(u=>!help.includes(u));
 assert.ok(external.length>=5);
 for(const url of external){
  assert.match(url,/^https:\/\//);
  assert.match(new URL(url.replace(/&amp;/g,'&')).hostname,/(^|\.)(kukkiwon\.or\.kr|worldtaekwondo\.org|itf-d\.de|itf-tkd\.org|itftkd\.sport|tkddigitallibrary\.co\.nz|atamartialarts\.com|taekwondo\.dk|taekwondobond\.nl)$|^assets\.contentstack\.io$/,url);   // national member federations: Denmark, the Netherlands, which has World Taekwondo’s rules of November 2026 on its site, and USA Taekwondo, which keeps its rule books there
  assert.ok(sources.includes(url),`${url} is listed under Sources`);
 }
 assert.doesNotMatch(text,/approved by|endorsed|certified|reviewed by|has not been reviewed|official TKDflow curriculum/i);
 assert.doesNotMatch(text,/\bequivalent\b|\bequals\b|same as a .* belt/i,'no universal belt mapping');
 assert.match(text,/Belt colors do not line up between styles/);
 assert.match(text,/ATA is a different organization from American Taekwondo United/);
});

test('the guide is discoverable from home, library, community, footer, 404 and sitemap',()=>{
 const page=JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='start-here.html');
 assert.equal(page.sitemap,true);assert.match(read('sitemap.xml'),/https:\/\/tkdflow\.com\/start-here\.html/);
 assert.match(read('layout/footer.html'),/<li><a href="\/start-here\.html">Start here<\/a><\/li>/);
 assert.match(read('index.html'),/<p class="hero-start">New to taekwondo forms\? <a href="\/start-here\.html">/);
 assert.match(read('forms.html'),/<a class="btn btn-secondary btn-sm" href="\/start-here\.html">New here\? Start here<\/a>/);
 assert.match(read('404.html'),/href="\/start-here\.html">Start here</);
 const entry=JSON.parse(read('data/community.json')).posts.find(p=>p.id==='start-here');
 assert.equal(entry.url,'start-here.html');assert.equal(entry.kind,'Beginner guide');
});

test('a new student who does not know the name of the form finds the first form of each style in the first step',()=>{
 const step=html.slice(html.indexOf('id="sh-path-student"')).split('<li>')[1].split('</li>')[0];
 for(const f of forms.filter(x=>x.first))assert.ok(step.includes(`<a href="/${f.lessonUrl}">`),f.id);
 // ATA's rules ask for the patch on every white uniform but a white belt's, and the reader is one.
 assert.match(step,/ATA patch\. A white belt’s uniform may not have the patch yet/);
});

test('styles: each card first says in open text what the organization is, how it spars and what it calls a form, with a source; choosing comes before the cards',()=>{
 const part=section('sh-styles');
 assert.ok(part.indexOf('href="/first-class.html#fc-school"')<part.indexOf('id="sh-style-wt"'),'how to choose comes first');
 for(const [id,words] of [['sh-style-wt',['Kukkiwon in Seoul','World Taekwondo','Olympic','poomsae','kick to the head']],['sh-style-itf',['International Taekwon-Do Federation','several organizations use this name','tul','punches to the head']],['sh-style-ata',['American Taekwondo Association','license','Songahm forms','hands to the head']]]){
  const start=main.indexOf(`id="${id}"`),card=main.slice(start,main.indexOf('</article>',start)),first=card.slice(card.indexOf('<p>'),card.search(/<details|<p class="sh-style-lessons"/));
  for(const word of words)assert.ok(plain(first).includes(word),`${id}: ${word}`);
  assert.ok((first.match(/href="https:/g)||[]).length>=2,`${id} has its sources beside the words`);
  assert.ok(card.lastIndexOf('</details>')<card.indexOf('sh-style-lessons'),`${id}: the way to the lessons is not folded`);
 }
 // The lines about the head are read card by card: that they are for competitions has to come first.
 const before=plain(part.slice(0,part.indexOf('class="sh-styles"')));assert.match(before,/the head in sparring comes from rules for competitions/);assert.ok(part.indexOf('href="/first-class.html#fc-sparring"')<part.indexOf('id="sh-style-wt"'));
 for(const [,fold] of part.matchAll(/<details class="sh-more">([^]*?)<\/details>/g))assert.ok(plain(fold).split(/\. [A-Z]/).length>1,'a fold holds more than one sentence, or it saves nothing');
 // Heard alone, in a list of links, each one says whose rules it opens.
 for(const [,href,name] of part.matchAll(/<a href="(https:[^"]*(?:[Rr]ules|Rules)[^"]*)">([^<]*)<\/a>/g))assert.match(name,/^(?:WT|ATA|itftkd\.sport,|itf-tkd\.org,) rules of /,href);
 assert.match(section('sh-sources'),/ata-tournament-rules-for-2026-2027\/">[^\n]*traditional sparring/,'the source says that the document has the sparring rules');
 assert.doesNotMatch(plain(part),/\bbest\b|better than|traditional than|inferior/i,'no ranking');
});

test('four short buttons at the top lead to the four kinds of people; who comes back is told where to begin, and the rest is on a page of its own',()=>{
 const who=main.match(/<nav class="sh-who"[^]*?<\/nav>/)[0],to=[...who.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(to,['sh-path-student','sh-path-returning','sh-path-parent','sh-path-teacher']);for(const id of to)assert.match(main,new RegExp(`<h3 id="${id}"`));
 assert.ok(main.indexOf('class="sh-who"')<main.indexOf('class="sh-toc"'));
 const card=id=>main.slice(main.indexOf(`<h3 id="${id}"`),main.indexOf('</article>',main.indexOf(`<h3 id="${id}"`))),back=card('sh-path-returning');
 for(const f of forms.filter(x=>x.first))assert.ok(back.includes(`href="/${f.lessonUrl}"`),f.id);
 // Palgwe, the old belt, the new names, the way to a school and careful knees: tests/coming-back.test.mjs
 assert.ok(back.indexOf('href="/coming-back.html"')<back.indexOf('href="/taegeuk-1.html"'),'the page for people who come back is named first');assert.ok(back.includes('href="/practice.html?minutes=10#pr-today"'));
 assert.ok((back.match(/<li>/g)).length<=4&&plain(back).length<700,'the card is short');
 // For the wall: the plan with a box for each day first, and the warm-up at its print button, which is clear of the header.
 const wall=card('sh-path-parent').match(/<li>Something for the wall:[^]*?<\/li>/)[0];
 assert.deepEqual([...wall.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['/practice-plan.html','/companions.html','/warm-up.html#wu-print','/theory.html#th-print-title']);assert.match(plain(wall).replace(/ ,/g,','),/a practice plan with a box for each day ?\. Print a form with a picture of every move, the warm-up, or theory questions with answers/);
 assert.match(read('warm-up.html'),/<button type="button"[^>]* id="wu-print">Print it for the wall<\/button>/);assert.match(read('css/warm-up.css'),/#wu-print \{ scroll-margin-top: 84px; \}/);
 for(const [file,id] of [['practice.html','pr-today'],['warm-up.html','wu-print'],['theory.html','th-print-title']])assert.ok(read(file).includes(`id="${id}"`),`${file}#${id}`);
});
