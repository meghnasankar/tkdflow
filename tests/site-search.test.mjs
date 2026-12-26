/* Search for the whole site: the index is made from the site and leads to places that exist, and what people really type finds the right thing. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {FILE,expected,namesOf,partsOf} from '../scripts/build-search-index.mjs';
import {MAX_QUERY,SOURCES,betterSpelling,indexProblem,koreanFor,nearestWish,prepareSite,searchEvents,searchSite,singleWords} from '../js/lib/site-search.js';
import {applyState,stateFromParams} from '../js/lib/catalog.js';
import {parseFinderState,selectView} from '../js/lib/technique-finder.js';
import {buildTechniqueIndex} from '../scripts/build-technique-index.mjs';
import {linkedPart} from '../js/lib/form-parts.js';
import {createFormMotion} from '../js/animation/form-motion.js';
import {titleOf} from '../js/lib/form-name.js';
import * as events from '../js/lib/events.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const index=json(FILE),site=prepareSite(index),NOW=new Date('2026-12-24T12:00:00Z');
const find=(q,options)=>searchSite(site,q,options);
const group=(q,id)=>find(q).groups.find(g=>g.id===id);
const first=q=>{const g=find(q).groups[0];return g?`${g.id} ${g.items[0].href}`:null;};
const noted=q=>(find(q).note||[]).map(p=>p.text||p).join('');

test('the index is made from the site as it is now, is small, and is what the page accepts',()=>{
 assert.equal(read(FILE),expected(),'run: npm run sync');
 const size=gzipSync(read(FILE),{level:9}).length;assert.ok(size<112*1024,`${size} bytes compressed`);   // Only the search page loads it, once; Vercel sends it about a sixth smaller (Brotli): half a second on a slow phone line. It was 96 KiB before the pages for the later techniques; the tournament guide alone is a sixth of it.
 assert.equal(indexProblem(index),null);assert.ok(indexProblem({})&&indexProblem(null)&&indexProblem({...index,pages:null}),'something else is refused');
 assert.doesNotMatch(read(FILE),/[\w.+-]+@[\w-]+\.\w/,'no mail address for collectors');
 // The pages of the belts say what the lessons and belts.html already say, and the file is nearly full. js/lib/belt-search.js finds them by the list of the belts (tests/belt-pages.test.mjs).
 assert.ok(!index.pages.some(page=>page.url.startsWith('/belts/')));
});

test('every place the index leads to exists, and is not hidden',()=>{
 let places=0;
 for(const page of index.pages){
  const html=read(page.url.slice(1));
  for(const part of page.parts.filter(p=>p.at)){places+=1;const tag=html.match(new RegExp(`<[a-z0-9]+[^>]* id="${part.at}"[^>]*>`))?.[0];assert.ok(tag,`${page.url}#${part.at}`);assert.doesNotMatch(tag,/ hidden| role="status"/,part.at);}
 }
 assert.ok(places>60);
 // A heading a link leads to stops below the header, not behind it.
 assert.match(read('styles.css'),/\n:where\(main\) :where\(h2\[id\], h3\[id\], h4\[id\]\) \{ scroll-margin-top: 84px; \}/);
});

test('an answer opens at the heading it names: no two headings share an address',()=>{
 for(const page of index.pages){
  const at=page.parts.map(p=>p.at);assert.deepEqual(at.filter((a,i)=>at.indexOf(a)!==i),[],page.url);
 }
});

test('the parts of a page: text goes with the heading above it; controls, hidden things and signs are left out',()=>{
 const parts=partsOf('<main><h1>Title</h1><p>Start &amp; go.</p><section id="a"><h2>One</h2><p>First <b>line</b>.</p><button>Press</button><p hidden>Secret</p><h3>Below</h3><p>Deep.</p></section></main>','x.html');
 assert.deepEqual(parts.map(p=>[p.at,p.above||'',p.title,p.text]),[['','','','Start & go.'],['a','','One','First line.'],['a','One','Below','Deep.']]);
 const inside=partsOf('<main><h1>T</h1><section id="a"><h2>One</h2><p>First.</p><h3 id="a-best">Best</h3><p>Deep.</p><h3 id="other">Else</h3><p>More.</p><div class="gl-list gl-list-short"><h3>Word</h3><p>Meaning.</p></div></section></main>','x.html');
 assert.deepEqual(inside.slice(1).map(p=>[p.at,p.above||'',p.title]),[['a','','One'],['a-best','One','Best'],['other','','Else']],'an address inside a section’s is named with it; the glossary’s words are no parts');
 assert.deepEqual(namesOf({term:'Makgi',english:'Block',also:'Low block',alias:{term:'Arae',hangul:'아래'},spellings:['makki'],groups:['guard']}),['Low block','Arae','아래','makki','guard'],'more names of a word are found, however the glossary keeps them');
 assert.ok(!namesOf({term:'Sonnal',english:'Hand blade',hand:true,groups:['knife hand block']}).includes('knife hand block'));
});

/** What people type, and the first thing they get. */
const FIRST={
 'taegeuk 1':'lessons /taegeuk-1.html','Taegeuk Il Jang':'lessons /taegeuk-1.html','taeguk il jang':'lessons /taegeuk-1.html','tae geuk 1':'lessons /taegeuk-1.html','태극 1장':'lessons /taegeuk-1.html',
 koryo:'lessons /koryo.html','koryŏ':'lessons /koryo.html',keumgang:'lessons /keumgang.html',taebek:'lessons /taebaek.html','chon ji':'lessons /chon-ji.html',chonji:'lessons /chon-ji.html','dan-gun':'lessons /dan-gun.html',dosan:'lessons /do-san.html',
 'front kick':'pages /techniques/front-kick.html',kick:'techniques /techniques.html?q=front+kick','back stance':'pages /techniques/back-stance.html',chagi:'words /glossary.html#chagi',
 timer:'pages /scoreboard.html',scoreboard:'pages /scoreboard.html',referee:'pages /referee-guide.html',tournaments:'pages /competitions.html',videos:'pages /videos.html',print:'pages /companions.html',beginner:'pages /start-here.html',glossary:'pages /glossary.html',
 ages:'pages /about.html#age-policy','how old':'pages /about.html#age-policy',privacy:'pages /about.html#privacy',contact:'pages /about.html#contact','delete my account':'pages /about.html#delete-account',password:'pages /auth.html','sign up':'pages /auth.html',account:'pages /auth.html',
 'breaking boards':'words /glossary.html#gyeokpa','practice sheet':'pages /companions.html','for teachers':'pages /school-forms.html','how long is a round':'pages /scoreboard.html#sb-rules','slow motion':'pages /start-here.html#sh-tools',
 uniform:'pages /first-class.html#fc-wear','high section':'words /glossary.html#eolgul','korean numbers':'pages /glossary.html#g-counting','count to 10 in korean':'pages /glossary.html#g-counting',flashcards:'pages /words.html','what to bring':'pages /first-tournament.html#ft-parents-bring',cost:'pages /first-tournament.html#ft-parents-cost','how much does it cost':'pages /first-tournament.html#ft-parents-cost','entry fee':'pages /first-tournament.html#ft-parents-cost',
 'is it safe':'pages /first-tournament.html#ft-parents-safe','is taekwondo safe':'pages /first-tournament.html#ft-parents-safe','is it safe for kids':'pages /first-tournament.html#ft-parents-safe','is taekwondo dangerous':'pages /first-tournament.html#ft-parents-safe',hurt:'pages /first-tournament.html#ft-parents-safe','kicked in the head':'pages /first-tournament.html#ft-parents-safe',concussion:'pages /first-tournament.html#ft-parents-concussion',
 'sparring gear':'pages /first-tournament.html#ft-s4-gear','what to pack':'pages /first-tournament.html#ft-s4','first sparring match':'pages /first-tournament.html#ft-match',hogu:'words /glossary.html#hogu','body protector':'words /glossary.html#hogu',headgear:'words /glossary.html#meori-bohodae','head kick allowed':'pages /first-tournament.html#ft-parents-safe','am i allowed to kick to the head':'pages /first-tournament.html#ft-parents-safe',
 'in the ring':'pages /first-tournament.html#ft-ring','what if i forget my form':'pages /first-tournament.html#ft-ring',
 'beginner tournament':'pages /first-tournament.html#ft-parents-beginner','white belt tournament':'pages /first-tournament.html#ft-parents-beginner','how long does a tournament take':'pages /first-tournament.html#ft-parents-day','weigh in':'pages /first-tournament.html#ft-parents-day','korean commands':'pages /referee-guide.html#rg-commands',
 about:'pages /about.html','about us':'pages /about.html','about tkdflow':'pages /about.html','poomsae scoring':'pages /first-tournament.html#ft-judged',
 ATU:'pages /first-tournament.html#ft-org-atu-title',progress:'pages /learning.html','google sign in':'pages /about.html#privacy-google',
 'referee guide penalties':'pages /referee-guide.html#rg-penalties','how do i score points in sparring':'pages /referee-guide.html#rg-scoring','how a round and a match are won':'pages /referee-guide.html#rg-winning',
};
test('what people type finds the right thing first: forms in all spellings, techniques, Korean words, and the common words of parents and children',()=>{
 for(const [q,want] of Object.entries(FIRST))assert.equal(first(q),want,q);
 for(const q of ['white belt','first form','beginner'])assert.deepEqual(group(q,'lessons').items.slice(0,3).map(i=>i.href),['/taegeuk-1.html','/chon-ji.html','/songahm-1.html'],`${q}: the first form of each style`);
 assert.match(group('white belt','lessons').items[0].note,/^First WT form · usually learned as a white or yellow belt/);
 assert.equal(group('koryo side kick','techniques').items[0].href,'/techniques.html?q=side+kick&form=koryo','a technique in one form leads to that form');
 for(const org of ['AAU','ATA','ATU','USA Taekwondo'])assert.ok(find(org).total,org);
});

// The descriptions in layout/pages.json are written for search engines. A word that stood only there must not take its page out of this search.
test('a page is found by what it is for, whatever its description says at the moment',()=>{
 for(const [q,want] of Object.entries({'search for a form':'/forms.html','search forms':'/forms.html',search:'/forms.html',catalog:'/forms.html','forms catalog':'/forms.html','events by year':'/competitions.html','tournaments by year':'/competitions.html','events by discipline':'/competitions.html','events by country and year':'/competitions.html','search by belt':'/forms.html',
  'finding my form':'/start-here.html','sources behind tkdflow':'/about.html','video gallery':'/videos.html'}))assert.equal(first(q),`pages ${want}`,q);
 // Also without any description.
 const bare=prepareSite({...index,pages:index.pages.map(p=>({...p,parts:p.parts.map((part,i)=>i?part:{...part,text:''})}))});
 for(const [q,want] of [['search for a form','/forms.html'],['events by year','/competitions.html'],['finding my form','/start-here.html']])assert.equal(searchSite(bare,q).groups[0]?.items[0].href,want,q);
});

test('a form is found first by its name with the words its style uses, also while they are typed',()=>{
 const words={wt:['poomsae','form','forms','kukkiwon','hyung','kata'],itf:['tul','pattern','form','itf','hyung'],ata:['form','ata','songahm']};
 for(const form of index.forms)for(const word of words[form.category])for(const q of [`${form.name} ${word}`,`${word} ${form.name.toLowerCase().replace('-',' ')}`]){
  const g=find(q).groups[0];assert.equal(g&&`${g.id} ${g.items[0].href}`,`lessons /${form.lessonUrl}`,q);assert.equal(g.total,1,q);
 }
 for(let i='do san'.length;i<='do san tul'.length;i++)assert.equal(first('do san tul'.slice(0,i)),'lessons /do-san.html','do san tul'.slice(0,i));
 assert.equal(searchEvents(events,json('data/competitions.json').events,find('do san tul').asked,NOW)?.total||0,0,'“san” alone is not asked for');
 assert.ok(!group('koryo side kick','lessons'),'the technique is asked for, not the form');
});

test('a grade in any spelling finds the pattern that the library finds; the 10th gup finds the first form of every style',()=>{
 const own=q=>applyState(index.forms,stateFromParams(new URLSearchParams({q}))).map(f=>f.id),shown=q=>(group(q,'lessons')?.items||[]).map(i=>i.form.id);
 for(const n of [9,8,7,6,5,4])for(const q of [`${n}th gup`,`${n}th kup`,`gup ${n}`,`${n}. kup`,`${n}gup`,`${['fourth','fifth','sixth','seventh','eighth','ninth'][n-4]} gup`,`itf ${n}th kup`]){
  const want=own(q);assert.equal(want.length>0,true,q);assert.deepEqual(want.filter(id=>!shown(q).includes(id)),[],q);
 }
 for(const q of ['10th gup','10. kup','gup 10']){
  assert.deepEqual(shown(q),['taegeuk-1','chon-ji','songahm-1'],q);
  assert.match(group(q,'lessons').items.find(i=>i.form.id==='chon-ji').note,/ITF white belts \(10th gup\) learn single exercises first\. This is the first pattern, for the 9th gup\./);
 }
});

test('a form on paper: “taegeuk 1 pdf” leads to its version to read and print, “printable forms” to the page that has them all',()=>{
 for(const q of ['taegeuk 1 pdf','printable taegeuk 1','Taegeuk Il Jang handout']){assert.equal(first(q),'lessons /companions/taegeuk-1.html',q);assert.equal(find(q).note,null,q);}
 assert.equal(group('itf forms pdf','lessons').items.length,6);assert.equal(first('do-san worksheet'),'lessons /companions/do-san.html');
 for(const q of ['printable forms','poomsae pdf','handout for students','pdf'])assert.equal(first(q),'pages /companions.html',q);
 assert.equal(first('koryo'),'lessons /koryo.html');
 // The same pages have a chart with a picture of every pose.
 for(const q of ['taegeuk 1 chart','poster taegeuk 1','taegeuk 1 charts']){assert.equal(first(q),'lessons /companions/taegeuk-1.html',q);assert.equal(find(q).note,null,q);}
 for(const q of ['poomsae chart','poster','wall chart','picture chart','forms chart'])assert.equal(first(q),'pages /companions.html',q);
 assert.equal(group('koryo chart','lessons').items[0].title,'Koryo: picture chart and text');
});

test('questions as people type them: small words more, a silent k, and para taekwondo is no parallel stance',()=>{
 assert.equal(first('wt vs itf'),'pages /start-here.html#sh-styles');assert.ok(group('can’t log in','pages').items.some(i=>i.href.startsWith('/auth.html')));
 assert.equal(betterSpelling(site,find('nife hand block').asked),'knife hand block');
 assert.ok(!group('para taekwondo','techniques')&&!group('para taekwondo','words'));assert.match(first('parallel stance'),/techniques/);
});

test('a short word is no run of small words: “ATU” is not “At USA”, and “ATA” is not “At AAU” or “at a time”; longer names may be written in one',()=>{
 const titles=q=>find(q).groups.flatMap(g=>g.items.map(i=>i.title));
 for(const q of ['ATU','ATA','the ATA'])for(const title of titles(q))assert.doesNotMatch(title,/At USA|At AAU|at a time/,q);
 assert.deepEqual(group('dosan','pages')?.items.map(i=>i.href),group('do-san','pages').items.map(i=>i.href),'“dosan” is “Do-San” in a text too');
 const one=prepareSite({...index,forms:[],pages:[{url:'/a.html',title:'Guide',parts:[{at:'',title:'',text:'Look at a judge.'},{at:'b',title:'Bows',text:'The ATA bows first.'}]}],guides:[]});
 assert.deepEqual(searchSite(one,'ATA').groups.flatMap(g=>g.items.map(i=>i.title)),['Bows'],'in a text neither');
 for(const [q,name] of [['knifeh','Knifehand strike'],['frontk','Front kick'],['headgear','4 Pack your bag: For sparring'],['at usa','How forms are judged: At USA Taekwondo events']])assert.ok(titles(q).includes(name),q);
});

test('what the library has is said for a search about forms, not for one about events or rules',()=>{
 for(const q of ['ATA tournament','ITF tournament','ITF nationals','WT rules','AAU poomsae','poomsae scoring','songahm tournament','ATA tournament march 12'])assert.equal(noted(q),'',q);
 for(const [q,said] of [['taegeuk 9',/^The library has Taegeuk 1 to 8\./],['itf black belt patterns',/^The library has the first 6 ITF/],['itf pattern 9',/^The library has/],['tegeuk i jang',/^Did you mean Taegeuk/]])assert.match(noted(q),said,q);
});

test('best first: the exact name, then names that begin with the words, then the rest; a good name is not buried under chance finds',()=>{
 for(const q of ['kick','poomsae','punch','glossary','block'])for(const g of find(q).groups){const ranks=g.items.map(i=>i.rank);assert.deepEqual(ranks,[...ranks].sort((a,b)=>a-b),`${q}, ${g.id}`);}
 assert.equal(find('Koryo').groups[0].items[0].rank,0);
 for(const q of ['do-san','Do San'])assert.ok(!group(q,'words'),`${q} is not Santeul-makgi`);
 assert.ok(!group('ages','words'),'“ages” is not Ageumson');
 assert.ok(!group('yell','lessons'),'“yell” is no yellow belt');
 assert.equal(find('koryo').groups.find(g=>g.id==='lessons').total,1);
});

test('forms TKDflow does not have, misspellings and single words: the search says so and offers what there is',()=>{
 assert.equal(noted('in wha'),'In Wha is not in the library.');assert.equal(noted('palgwe'),'Palgwe is not in the library.');
 assert.ok(!find('in wha').groups.some(g=>g.items.some(i=>i.rank>0&&i.rank<4)),'“What …” is not the beginning of “Wha”');
 assert.match(noted('tae back'),/Did you mean Taebaek\?/);
 assert.equal(betterSpelling(site,find('roundhouse kickx').asked),'roundhouse kick');
 assert.ok(group('uniform','pages').items.some(i=>i.href==='/first-tournament.html#ft-s4'),'the packing list as well as the word');
 for(const q of ['uniform','dobok'])assert.deepEqual(group(q,'words').items.map(i=>i.href),['/glossary.html#dobok'],`${q} is no question about the ITF word Guk Gi`);assert.ok(group('gi','words').items.some(i=>i.href==='/glossary.html#dobok'));
 const lost=find('hook kick');assert.equal(lost.total,0);assert.ok(singleWords(site,lost.asked).includes('kick'));
 for(const word of singleWords(site,lost.asked))assert.ok(find(word).total,`${word} leads somewhere`);
 assert.equal(noted('how to tie a belt'),'');assert.equal(first('how to tie a belt'),'pages /first-class.html#fc-belt','there is a page about it now');
 assert.match(noted('classes near me'),/no list of schools/);
});

test('a form that is not here, in any spelling or with a number, leads to what its own name finds: “pal gwe sam jang” to the answer about the older forms',()=>{
 const urls=q=>find(q).groups.flatMap(g=>g.items.map(i=>i.href)),want=urls('palgwe');assert.equal(want[0],'/coming-back.html#cb-forms');
 for(const q of ['palgue','pal gwe','pal gwe sam jang','palgwe sam jang','palgwe 3','palgwe forms','팔괘'])assert.deepEqual([urls(q),noted(q)],[want,'Palgwe is not in the library.'],q);
 for(const q of ['pal gye','palgae'])assert.deepEqual([urls(q),noted(q)],[want,'Did you mean Palgwe? It is not in the library.'],q);
 assert.deepEqual(urls('chungmu'),urls('Choong-Moo'));assert.ok(urls('chungmu').length);
 assert.equal(find('pal gwe sam jang').asked.typed,'pal gwe sam jang','the page and the calendar go on with what was typed');
 // Another word beside the name is asked for too, and what nothing is written about still finds nothing.
 assert.equal(urls('palgwe tournament')[0],'/first-tournament.html#ft-traditional');assert.equal(find('in wha').total,0);
});

test('“hyong” is another spelling of “hyung”, and “pregnancy” the same question as “pregnant”',()=>{
 const urls=q=>find(q).groups.flatMap(g=>g.items.map(i=>i.href));
 for(const [q,same] of [['hyong','hyung'],['Hyongs','hyungs'],['hyong forms','hyung forms'],['what is a hyong','what is a hyung']]){assert.deepEqual(urls(q),urls(same),q);assert.ok(urls(q).length>5,q);}
 assert.equal(urls('what is a hyong')[0],'/start-here.html#sh-form');assert.deepEqual(urls('pregnancy'),urls('pregnant'));
});

test('“Did you mean” offers names, not any word that looks alike; short words with a letter missing are helped too',()=>{
 const better=q=>betterSpelling(site,find(q).asked);
 for(const q of ['hook kick','thank you','breathing','hana','dark mode','shoes','lunch','plane'])assert.equal(better(q),null,q);
 for(const [q,want] of Object.entries({yelling:'yell','side kik':'side kick','front kik':'front kick',tornament:'tournament',refree:'referee',unifrom:'uniform',privasy:'privacy','knifhand strike':'knifehand strike',penaltes:'penalties'}))assert.equal(better(q),want,q);
});

/** What beginners and parents ask, and the place with the answer: always the first one shown. */
const ASKED={
 // the Korean of a technique, a word or a form
 'low block in korean':'/glossary.html#naeryeo-makgi','front kick in korean':'/glossary.html#ap-chagi','palm block korean':'/techniques/palm-block.html','middle punch in korean':'/techniques/middle-punch.html','low block korean':'/glossary.html#naeryeo-makgi','What is the Korean word for bow?':'/glossary.html#kyeong-rye',
 'korean name for front stance':'/glossary.html#apgubi','how do you say front kick in Korean':'/glossary.html#ap-chagi','how to pronounce poomsae':'/glossary.html#poomsae','turn around in korean':'/glossary.html#dwiro-dora',
 'taegeuk 4 korean names':'/taegeuk-4.html#moves-title','koryo korean names':'/koryo.html#moves-title','koryo movements in korean':'/koryo.html#moves-title','chon-ji in korean':'/chon-ji.html#moves-title','songahm 1 korean names':'/songahm-1.html',
 '10 in korean':'/glossary.html#yeol','number 5 in korean':'/glossary.html#daseot','how do you say 3 in korean':'/glossary.html#set','how to say 1 to 10 in korean':'/glossary.html#g-counting','20 in korean':'/glossary.html#g-counting',
 'commands in korean':'/referee-guide.html#rg-commands','moves in korean':'/glossary.html#g-form-moves','taekwondo words in korean':'/glossary.html','techniques in korean':'/glossary.html','korean words for kicks and punches':'/glossary.html','test korean words':'/words.html',
 'teacher in korean':'/glossary.html#sabeom','korean word for teacher':'/glossary.html#sabeom','school in korean':'/glossary.html#dojang','gym in korean':'/glossary.html#dojang','begin in korean':'/glossary.html#shi-jak',
 pronunciation:'/glossary.html','how to say':'/glossary.html','how to pronounce':'/glossary.html','korean words pronunciation':'/glossary.html','thank you in korean':'/glossary.html',
 // who founded what
 'founder of taekwondo':'/history.html#hi-founder','who founded taekwondo':'/history.html#hi-founder','when was taekwondo founded':'/history.html#hi-founder','who invented tae kwon do':'/history.html#hi-founder','itf founder':'/history.html#hi-founder','who founded the itf':'/history.html#hi-founder','when was the itf founded':'/history.html#hi-founded','itf founded':'/history.html#hi-founded','when was kukkiwon founded':'/history.html#hi-founded',
 kwan:'/history.html#hi-origins',kwans:'/history.html#hi-origins','who started taekwondo':'/history.html#hi-founder','how did taekwondo get started':'/history.html#hi-founder',
 founder:'/founder.html','founder of tkdflow':'/founder.html',Meghna:'/founder.html','who made this site':'/founder.html','who created this website':'/founder.html',
 // step by step first
 'front stance':'/techniques/front-stance.html','low block':'/techniques/low-block.html','roundhouse kick':'/techniques/roundhouse-kick.html','ap gubi':'/techniques/front-stance.html',apgubi:'/techniques/front-stance.html','arae makgi':'/techniques/low-block.html','아래막기':'/techniques/low-block.html','walking stance':'/techniques/walking-stance.html','inward block':'/techniques/inward-block.html','an makgi':'/techniques/inward-block.html','an chagi':'/techniques/target-kick.html','crescent kick':'/techniques/target-kick.html','how to kick':'/techniques/front-kick.html',
 'belt order':'/belts.html','belt colors in order':'/belts.html',belts:'/belts.html',
 // parents and beginners
 'how to get started in taekwondo':'/start-here.html','how do i get started with taekwondo':'/start-here.html','getting started':'/start-here.html',
 'practice at home':'/belt-test.html#bt-parents-often','how often should I practice':'/belt-test.html#bt-parents-often','help my child practice':'/belt-test.html#bt-parents-help','how to help at home':'/belt-test.html#bt-parents-help','white belt practice':'/belt-test.html#bt-parents-what',
 'how long until yellow belt':'/belts.html#bo-between','how long between belts':'/belts.html#bo-between','how long to black belt':'/belts.html#bo-time','belt meaning':'/belt-test.html#bt-itf-colors',
 'what is a form':'/start-here.html#sh-form','what is a poomsae':'/start-here.html#sh-form','what is a pattern':'/start-here.html#sh-form',chamber:'/start-here.html#sh-chamber','what is chambering':'/start-here.html#sh-chamber',
 'taekwondo for girls':'/first-class.html#fc-women','taekwondo for women':'/first-class.html#fc-women','how to wash a dobok':'/first-class.html#fc-wash','wash belt':'/first-class.html#fc-wash',
 'difference between taekwondo and karate':'/history.html#hi-karate','what does kihap mean':'/glossary.html#kihap','what does poomsae mean':'/glossary.html#poomsae','what is taekwondo':'/history.html',
 'tenth form':'/keumgang.html','form 10':'/keumgang.html','9th form':'/koryo.html','how many movements does koryo have':'/koryo.html','kihap koryo':'/koryo.html','kihap taegeuk 5':'/taegeuk-5.html',
 // a test, a class, the price, somebody older
 'for parents':'/start-here.html','yellow belt test':'/belt-test.html','green belt test':'/belt-test.html','color belt test':'/belt-test.html','class plan':'/practice-plan.html','lesson plan':'/practice-plan.html','8 week plan':'/practice-plan.html',
 'how much is a belt test':'/first-class.html#fc-cost','how much is a uniform':'/first-class.html#fc-cost',seniors:'/first-class.html#fc-late','bad knees':'/first-class.html#fc-late','what is a gup':'/glossary.html#geup','up chagi':'/glossary.html#ap-chagi',
 // by ear, and British spelling
 'kyong nay':'/glossary.html#kyeong-rye',sabumnim:'/glossary.html#sabeom',sabeomnim:'/glossary.html#sabeom','sah bum nim':'/glossary.html#sabeom',kwanjangnim:'/first-class.html#fc-call','kwan jang nim':'/first-class.html#fc-call','colour belt meaning':'/belt-test.html#bt-itf-colors','belt colours in order':'/belts.html',
 // before a first match
 'how long does a match last':'/first-tournament.html#ft-match-olympic-win','match length':'/first-tournament.html#ft-match-olympic-win','how many rounds':'/first-tournament.html#ft-match-olympic-win','how long is a sparring match':'/first-tournament.html#ft-match-olympic-win','number of rounds':'/first-tournament.html#ft-match-olympic-win',
 'electronic scoring':'/referee-guide.html#rg-scoring','electronic protector':'/referee-guide.html#rg-scoring','how are points counted':'/referee-guide.html#rg-scoring','referee words':'/referee-guide.html#rg-commands',
 'what does the referee say':'/referee-guide.html#rg-commands','referee commands':'/referee-guide.html#rg-commands','referee calls':'/referee-guide.html#rg-commands','what does the referee shout':'/referee-guide.html#rg-commands',
 scared:'/first-tournament.html#ft-match-nervous',nervous:'/first-tournament.html#ft-match-nervous',afraid:'/first-tournament.html#ft-match-nervous','my child is scared':'/first-tournament.html#ft-match-nervous',cup:'/first-tournament.html#ft-s4-gear',
 'turn around':'/glossary.html#dwiro-dora','class commands':'/glossary.html#g-commands',
 // a place in a form, what comes next, paper, the clock, and a parent beside the ring
 'what comes after movement 12':'/next-move.html','next move after low block':'/next-move.html','blank sheet':'/companions.html','middle of taegeuk 4':'/taegeuk-4.html?moves=5-14#player',
 'loop':'/start-here.html#sh-tools','repeat a part':'/start-here.html#sh-tools','my daughter is nervous':'/first-tournament.html#ft-match-nervous','nervous before a tournament':'/first-tournament.html#ft-match-nervous',
 'how long is a bout':'/first-tournament.html#ft-match-olympic-win','quiz':'/move-quiz.html','20 minutes':'/practice-plan.html','koryo 12':'/koryo.html?moves=12-12#player',
 'empty sheet':'/companions.html','sheet to fill in':'/companions.html','fill in the blanks':'/companions.html','write down the moves':'/companions.html',
 'test sheet':'/companions.html','exam questions':'/theory.html','slower':'/start-here.html#sh-tools','speed':'/start-here.html#sh-tools',
 'no sound':'/start-here.html#sh-tools','turn off the voice':'/start-here.html#sh-tools','from behind':'/start-here.html#sh-tools','see it from the back':'/start-here.html#sh-tools',
 'count out loud':'/start-here.html#sh-tools','order of the moves':'/next-move.html','names of the moves':'/move-quiz.html','phone to tv':'/start-here.html#sh-tv',
 'cast from android':'/start-here.html#sh-tv','starting again':'/coming-back.html','back after 20 years':'/coming-back.html','what should i do today':'/practice-plan.html',
 'no time':'/practice-plan.html','how long to learn a form':'/practice-plan.html','5 minute warm up':'/warm-up.html','stretch before practice':'/warm-up.html',
 'practice without a partner':'/drill.html','coach chair':'/first-tournament.html#ft-parents-ring','who can sit in the coach chair':'/first-tournament.html#ft-parents-ring','can i coach my child':'/first-tournament.html#ft-parents-ring',
 'video review':'/first-tournament.html#ft-parents-ring','local tournament rules':'/first-tournament.html#ft-levels-local','small tournament':'/first-tournament.html#ft-levels-local','taegeuk 4 12':'/taegeuk-4.html?moves=12-12#player',
 'what comes after movement 12 in koryo':'/koryo.html?moves=12-13#player','what comes before movement 5 in taegeuk 2':'/taegeuk-2.html?moves=4-5#player','second half of koryo':'/koryo.html?moves=16-30#player','last part of koryo':'/koryo.html?part=6#player',
 'end of taegeuk 3':'/taegeuk-3.html?part=4#player','beginning of taegeuk 5':'/taegeuk-5.html?part=1#player','my son is nervous':'/first-tournament.html#ft-match-nervous','what comes after low block in taegeuk 1':'/taegeuk-1.html#moves-title',
 'how long is a round for kids':'/scoreboard.html#sb-rules','half an hour':'/practice.html#pr-today','practice without kicks':'/practice.html#pr-today','no kicks':'/practice.html#pr-today','tournament day':'/first-tournament.html#ft-s5','competition day':'/first-tournament.html#ft-s5','practice now':'/practice.html#pr-today','20 minutes':'/practice.html#pr-today','hana dul set':'/glossary.html#g-counting','beside the mat':'/first-tournament.html#ft-parents-ring','large print with words':'/companions.html','koryo 40':'/koryo.html',
 'koryo move 12 to 15':'/koryo.html?moves=12-15#player','koryo 12-15':'/koryo.html?moves=12-15#player','last move of koryo':'/koryo.html?moves=30-30#player','chon-ji 3':'/chon-ji.html?moves=3-3#player',
 'taegeuk 1 to 8':'/taegeuk-1.html','songahm 2':'/songahm-2.html','movement 12':'/forms.html','nervous before a belt test':'/belt-test.html',
 'middle of a form':'/start-here.html#sh-tools',
};
test('a place in a form: only a movement it has, and who names no form is asked for it',()=>{
 const item=q=>find(q).groups[0]?.items[0],note=q=>(find(q).note||[]).map(p=>p.text||p).join('');
 assert.match(item('koryo 12').title,/^Koryo: movement 12$/);assert.equal(item('koryo 40').note,'There is no movement 40: this form has 30.');
 assert.match(item('what comes after movement 30 in koryo').title,/movement 30 is the last one/);assert.match(item('before movement 1 in koryo').href,/\?pose=1#player$/);
 for(const q of ['what comes after movement 12','next move after low block','movement 12'])assert.match(note(q),/^Every form has its own .*Write the name of the form too, for example /,q);
 for(const q of ['taegeuk 1 to 8','taegeuk 1 and 2','taegeuk 4','koryo 2024'])assert.doesNotMatch(item(q).href,/moves=/,q);
 // Every part that the search names is one that the lesson opens.
 for(const f of index.forms.filter(f=>f.lessonUrl)){assert.equal(f.parts[0],1,f.id);assert.ok(f.parts.every((n,i)=>!i||n>f.parts[i-1])&&f.parts.at(-1)<=f.moves,f.id);}
});
test('what beginners and parents ask leads to the place with the answer, first of all',()=>{
 for(const [q,want] of Object.entries(ASKED)){const g=find(q).groups[0];assert.equal(g?.items[0].href,want,q);}
});

test('a wish for the Korean word shows the word of WT and of ITF with their style, and says it when there is none',()=>{
 for(const q of ['low block in korean','low block korean']){
  const g=find(q).groups[0];assert.equal(g.id,'words',q);assert.deepEqual(g.items.slice(0,2).map(i=>[i.title,i.note]),[['Naeryeo-makgi','Downward block. WT: Naeryeo-makgi, also Arae-makgi. ITF: Naeryo Makgi.'],['Najunde Makgi','Low block (ITF)']],q);
 }
 assert.deepEqual(['title','ko','note'].map(k=>find('palm block in korean').groups[0].items[0][k]),['Batangson-an-makgi','바탕손 안막기','Palm block (WT), shown step by step'],'the glossary has only the hand of it');
 assert.equal(noted('thank you in korean'),'We found no entry for “thank you” in the glossary. You can look through all its words.');assert.equal(noted('low blok in korean'),'Did you mean low block in Korean?');
 assert.match(find('koryo korean names').groups[0].items[0].note,/^The list “All movements” has the Korean name of each move, as WT schools say it\.$/);
 assert.match(find('chon-ji korean names').groups[0].items[0].note,/as ITF schools say it/);assert.match(find('songahm 2 in korean').groups[0].items[0].note,/we found no source for Korean ones/);
 assert.deepEqual(koreanFor('what is the korean word for bow?'),{words:'bow',sure:true});assert.deepEqual(koreanFor('korean low block'),{words:'low block',sure:false});
 for(const q of ['korean','in korean','front kick','korea open','south korea'])assert.equal(koreanFor(q),null,q);
 // These have a place of their own, or ask for a tournament.
 for(const [q,want] of Object.entries({korean:'/glossary.html','korean words':'/glossary.html','korean stances':'/glossary.html#g-stances','korean kicks':'/glossary.html#g-kicks','numbers in korean':'/glossary.html#g-counting','korean commands':'/referee-guide.html#rg-commands'}))assert.ok(find(q).groups[0].items.some(i=>i.href===want),q);
 for(const q of ['korean open','korea open'])assert.ok(!find(q).known,`${q}: the events are looked up too`);
});

test('nothing is called missing that the glossary has, that is a list, or that is still being typed',()=>{
 for(const n of ['1','3','5','9','10','ten'])assert.equal(find(`${n} in korean`).note,null,n);
 assert.equal(noted('11 in korean'),'The glossary has the Korean numbers from one to ten.');assert.equal(noted('how to say 1 to 10 in korean'),'');
 for(const q of ['commands in korean','moves in korean','words in korean','techniques in korean','korean names of techniques','korean words for kicks and punches','numbers in korean'])assert.equal(noted(q),'',q);
 // Letter by letter: no false claim on the way, and the word stays once it is there.
 const whole='how to say front kick in korean';for(let i='how to say f'.length;i<=whole.length;i++)assert.equal(noted(whole.slice(0,i)),'',whole.slice(0,i));
 for(let i=whole.indexOf(' in');i<=whole.length;i++)assert.equal(find(whole.slice(0,i)).groups[0].items[0].href,'/glossary.html#ap-chagi',whole.slice(0,i));
 assert.match(noted('f in korean'),/no entry for “f”/,'here the word is finished');assert.match(noted('how to say thank you'),/no entry for “thank you”/);
 // The other names count only for a wish: these words by themselves ask for something else.
 assert.equal(first('school'),'pages /school-forms.html');assert.match(first('begin'),/^lessons /);assert.equal(first('l stance'),'words /glossary.html#dwitgubi');
});

test('the answer to a question about the founding of an organization shows its day, and the place for a title has the word',()=>{
 const said=q=>find(q).groups[0].items[0].excerpt.map(p=>p.text).join('');
 assert.match(said('when was the itf founded'),/ITF was founded on March 22, 1966/);
 assert.match(json(FILE).pages.find(p=>p.url==='/first-class.html').parts.find(p=>p.at==='fc-call').text,/Kwanjangnim/);
});

test('an answer names a place in a form by its movement, never by the number of a pose',()=>{
 assert.deepEqual(find('which form has the first side kick').groups[0].items.map(i=>[i.href.replace(/#.*/,''),i.note]),[['/taegeuk-4.html?pose=9','For the first time in the WT forms here, at movement 7'],['/won-hyo.html?pose=9','For the first time in the ITF forms here, at movement 8'],['/songahm-1.html?pose=8','For the first time in the ATA forms here, at movement 7']]);
 for(const q of ['which form has the first front kick','which form has the first side kick','front kick','koryo pose 20'])for(const item of find(q).groups.flatMap(g=>g.items))assert.doesNotMatch(`${item.title} ${q.includes('pose')?'':item.note||''}`,/\bposes? \d|\d poses/i,`${q}: ${item.title}`);
});

test('a question about the moves of a form leads to them: the list beside the player, one movement or one pose',()=>{
 const said=q=>{const r=find(q);assert.equal(r.total,1,q);assert.equal(r.note,null,q);return r.groups[0].items[0];};
 for(const q of ['moves of taegeuk 4','names of the moves in taegeuk 4','taegeuk 4 steps','taegeuk 4 step by step','all moves of taegeuk 4','taegeuk 4 techniques in order','list of the movements of taegeuk 4','how to do taegeuk 4 step by step']){
  const item=said(q);assert.equal(item.href,'/taegeuk-4.html#moves-title',q);assert.equal(item.title,'Taegeuk 4 (Sa Jang): all 20 movements in order',q);assert.match(item.note,/English and Korean name$/);
 }
 for(const form of index.forms.filter(f=>f.lessonUrl))assert.equal(find(`moves of ${form.name}`).groups[0].items[0].note.includes('Korean'),form.category!=='ata',form.name);   // no source for the Korean names of ATA's moves
 for(const [q,at,title] of [['koryo movement 5','?moves=5-5','movement 5'],['5th move of koryo','?moves=5-5','movement 5'],['the first move of koryo','?moves=1-1','movement 1'],['what is the last move of koryo','?moves=30-30','movement 30, the last one'],['koryo pose 20','?pose=20','movement 11 (block)'],['pose #20 of koryo','?pose=20','movement 11 (block)']])
  assert.deepEqual([said(q).href,said(q).title],[`/koryo.html${at}#player`,`Koryo: ${title}`],q);
 // The lesson has 25 pictures: a place that it does not have is not offered, but the list of its movements is.
 assert.deepEqual([said('taegeuk 2 pose 25').href,said('taegeuk 2 pose 25').title],['/taegeuk-2.html?pose=25#player','Taegeuk 2 (Yi Jang): the return to ready']);
 for(const q of ['taegeuk 2 pose 26','taegeuk 2 pose 30','taegeuk 2 pose 0','taegeuk 2 pose 99'])assert.deepEqual([said(q).href,said(q).title],['/taegeuk-2.html#moves-title','Taegeuk 2 (Yi Jang): 18 movements'],q);
 // Such a link opens the lesson at the movement: the player knows it.
 const {POSES}=createFormMotion(json('data/lessons/koryo.json'));for(const n of [1,5,30])assert.ok(linkedPart(`?moves=${n}-${n}`,{parts:[],poses:POSES}).range,`movement ${n}`);
 assert.equal(said('koryo movement 45').title,'Koryo: 30 movements','there is no such movement');
 assert.equal(first('learn koryo step by step'),'lessons /koryo.html#learn-days');assert.equal(first('new moves in taegeuk 5'),'lessons /taegeuk-5.html#new-in-form');assert.equal(first('moves in korean'),'pages /glossary.html#g-form-moves');
});

test('a fact about one form stands beside its name: the movements and the kihap, as the lesson has them',()=>{
 const said=q=>{const r=find(q);assert.equal(r.total,1,q);assert.equal(r.note,null,q);return r.groups[0].items[0];};
 for(const form of index.forms){
  assert.equal(said(`how many movements does ${form.name} have`).title,`${titleOf(form)}: ${form.moves} movements`);
  const note=said(`kihap ${form.name}`).note;for(const [n,name] of form.kihap||[])assert.ok(note.includes(`movement ${n} (${name})`),form.name);
  if(!form.kihap)assert.match(note,/The lesson marks no kihap/,form.name);
 }
 const theory=new Map(json('data/theory.json').forms.map(f=>[f.id,(f.kihap||[]).map(k=>k.movement)]));
 for(const form of index.forms.filter(f=>theory.has(f.id)))assert.deepEqual((form.kihap||[]).map(([n])=>n),theory.get(form.id),form.id);
 assert.equal(index.forms.filter(f=>f.category!=='itf'&&!f.kihap).length,0);
 assert.equal(said('form 10').note,'Only Taegeuk 1 to 8 have a number. Counted on, Keumgang is the 10th WT form.');
 // Questions with a style, a number that forms have, or only the word are as before.
 assert.match(noted('taegeuk 9'),/The library has Taegeuk 1 to 8/);assert.match(noted('itf pattern 9'),/the first 6 ITF patterns/);assert.equal(find('form 3').groups[0].items.length,3);assert.equal(first('kihap'),'words /glossary.html#kihap');
});

test('the page of a technique comes first only for its name: one word, one form or a word that only ITF has still find the list, the lesson or the word',()=>{
 for(const q of ['kick','kicks','punch','block','stance','strike'])assert.equal(find(q).groups[0].id,'techniques',q);
 assert.equal(first('front stance koryo'),'techniques /techniques.html?q=front+stance&form=koryo');assert.equal(first('koryo'),'lessons /koryo.html');assert.equal(first('white belt'),'lessons /taegeuk-1.html');
 assert.equal(first('niunja sogi'),'words /glossary.html#niunja-sogi');for(const q of ['dobok','gyeorugi'])assert.equal(first(q),`words /glossary.html#${q}`);
 // What else the pages say stands below the techniques and words, and no answer is there twice.
 const groups=find('low block').groups,ids=groups.map(g=>g.id);assert.deepEqual(ids.slice(0,3),['pages','techniques','words']);assert.ok(ids.indexOf('more')>2);assert.equal(groups[0].total,1);
 for(const q of [...Object.keys(ASKED),...Object.keys(FIRST)]){const all=find(q).groups.filter(g=>g.id!=='community').flatMap(g=>g.items.map(i=>i.href));assert.equal(new Set(all).size,all.length,q);const seen=find(q).groups.map(g=>g.id);assert.equal(new Set(seen).size,seen.length,q);}
});

test('British spelling gives the same answers at once, and the name of an event keeps its own',()=>{
 const all=q=>find(q).groups.map(g=>[g.id,g.items.map(i=>i.href)]);
 for(const [british,ours] of [['belt colours','belt colors'],['colour','color'],['practise at home','practice at home'],['self defence','self defense'],['colour belt meaning','color belt meaning'],['practising','practicing']]){assert.deepEqual(all(british),all(ours),british);assert.ok(find(ours).total,ours);}
 const hall={id:'x',name:'Cup at the Sports Centre',year:2027,dateStatus:'confirmed',status:'scheduled',start:'2027-04-03',end:'2027-04-03',timezone:'Europe/London',location:'Leeds, United Kingdom',country:'United Kingdom',region:'Europe',organization:'Other',style:'wt',kind:'Tournament',eventTypes:['sparring']};
 for(const q of ['sports centre','Sports Centre'])assert.equal(searchEvents(events,[hall],find(q).asked,NOW)?.total,1,q);
});

test('a tie in a match is not the tying of a belt; the Korean numbers are missed only as long as the glossary has none',()=>{
 for(const q of ['how to tie','how do I tie my belt','tying a black belt','belt knot']){assert.equal(noted(q),'',q);assert.equal(first(q),'pages /first-class.html#fc-belt',q);}
 for(const q of ['tie','how is a tie decided','how is a tie broken','how do you break a tie in sparring','how to win a tie','what happens in a tie']){
  const [a,b]=group(q,'pages').items;assert.equal(noted(q),'',q);   // the two systems each have their own answer, and the sentence about it is shown
  assert.deepEqual([a.href,b.href],['/referee-guide.html#rg-winning-best','/referee-guide.html#rg-winning-total'],q);
  if(!/win/.test(q))for(const item of [a,b])assert.match(item.excerpt.map(p=>p.text).join(''),/\b[Aa] tie/,q);
 }
 for(const q of ['korean numbers','count to 10 in korean','how to count in korean']){
  assert.ok(!find(q).known,`${q}: the glossary has them`);assert.equal(first(q),'pages /glossary.html#g-counting',q);
  const without=prepareSite({...index,words:index.words.filter(w=>w.term!=='Hana')});
  assert.ok(searchSite(without,q).known,`${q}: without them the search says that they are missing`);
 }
});

test('small words and one letter say nothing yet; a long or odd text does no harm',()=>{
 for(const q of ['','  ','k','the','how to','?!'])assert.equal(find(q).empty,true,JSON.stringify(q));
 for(const q of ['(','\\','.*','[a','“kick”','a'.repeat(500),'<b>kick</b>'])assert.doesNotThrow(()=>find(q),q);
 assert.ok(MAX_QUERY<=80);
});

test('a name that only the technique finder knows leads there: Korean names, the ITF’s words, stances',()=>{
 const model=buildTechniqueIndex(json('data/forms.json'));
 for(const q of ['ap chagi','아래막기','arae makgi','najunde makgi','sitting stance','apgubi','ap gubi','L-stance']){
  const g=group(q,'techniques');assert.equal(g?.items.length,1,q);const [item]=g.items;assert.match(item.href,/^\/techniques\.html\?q=/,q);
  assert.ok(selectView(model,parseFinderState(new URL(item.href,'https://x.org').search,model.forms)).poses>4,`${q}: ${item.href}`);
 }
 assert.equal(first('makgi'),'words /glossary.html#makgi','a word of the glossary comes first');
 for(const q of ['zzzz','timer','koryo'])assert.ok(!group(q,'techniques'),q);
});

test('a link to all answers of a group opens a search that has them',()=>{
 const forms=json('data/forms.json'),model=buildTechniqueIndex(forms);
 for(const q of ['taegeuk','koryo','white belt','songahm']){const all=group(q,'lessons').all;const state=stateFromParams(new URL(all.href,'https://x.org').searchParams);assert.ok(state.q&&applyState(forms,state).length,`${q}: ${all.href}`);}
 for(const q of ['kick','kicks','front kick','punch','low block']){
  const g=group(q,'techniques'),state=parseFinderState(new URL(g.all.href,'https://x.org').search,model.forms);
  assert.ok(state.q&&selectView(model,state).groups.length,`${q}: ${g.all.href}`);
 }
 assert.equal(group('kick','pages').all,null,'pages have no such search: the page shows the rest itself');
});

test('events: only coming ones, by whole words, and “near me” is no place',()=>{
 const all=json('data/competitions.json').events,look=q=>searchEvents(events,all,find(q).asked,NOW);
 const texas=look('Texas');assert.ok(texas.total);assert.ok(texas.items.every(e=>/TX|Texas/.test(`${e.location} ${e.name}`)));
 for(const ev of look('ATA').items)assert.ok(!ev.end||ev.end>='2026-12-24',ev.name);
 assert.equal(look('ring')?.total||0,0,'“ring” is not “sparring”');assert.equal(look('the'),null);
 const near=look('tournaments near me');assert.ok(near.nearby);
});

test('events by day: the same ones as on the events page, also those with the day’s number inside another one (“Open 2027” on February 27)',()=>{
 const all=json('data/competitions.json').events,look=q=>searchEvents(events,all,find(q).asked,NOW),ids=list=>list.map(e=>e.id);
 for(const q of ['February 27','Feb 27 - Mar 1','next week','Saturday, March 20']){const same=events.filterEvents(all,{q},NOW);assert.ok(same.length>1,q);assert.deepEqual(ids(look(q).items),ids(same),q);}
 assert.ok(look('ATA February 27').items.every(e=>/ATA/.test(e.organization)));
});

test('a tab with a known under-13 result is not led to the pages for accounts',()=>{
 const urls=q=>find(q,{accounts:false}).groups.flatMap(g=>g.items.map(i=>i.href));
 assert.ok(find('account').groups.some(g=>g.items.some(i=>i.href==='/auth.html')));
 for(const q of ['account','password','sign up'])assert.ok(!urls(q).some(u=>/auth|profile/.test(u)),q);
});

test('who looks for practice without touching the phone finds the lesson tools on Start here first',()=>{
 for(const q of ['hands free','hands-free','practice without touching','practice without touching the phone','pause between moves','pause after each move','countdown'])assert.equal(first(q)?.split(' ').at(-1),'/start-here.html#sh-tools',q);
});

test('who asks how long a match is gets the short answer, and the table of the official rounds with it',()=>{
 for(const q of ['how long does a match last','match length','how many rounds'])assert.deepEqual(group(q,'pages').items.slice(0,2).map(i=>i.href),['/first-tournament.html#ft-match-olympic-win','/scoreboard.html#sb-rules'],q);
});

test('several words, each as it sounds: the whole name is offered, as in the glossary',()=>{
 const better=q=>{const found=find(q);assert.equal(found.total,0,q);return betterSpelling(site,found.asked);};
 assert.equal(better('daebi maki'),'daebi makgi');assert.equal(better('palmok daebi maki'),'palmok daebi makgi');
 for(const q of ['daebi makgi','palmok daebi makgi'])assert.equal(first(q),'words /glossary.html#daebi-makgi',q);
 for(const q of ['purple elephant','referee whistle tricks','jungle gym'])assert.equal(better(q),null,`${q}: nothing sounds like it`);
});

test('whole wishes: the best answer of the site comes first',()=>{
 const want={'belt test in three weeks':'/practice-plan.html','my tournament is in 10 days':'/practice-plan.html','belt test tomorrow':'/belt-test.html','exercise every other day':'/practice-plan.html','train 3 times a week':'/practice-plan.html',
  'returning after a break':'/coming-back.html','knee pain':'/first-class.html#fc-late',homework:'/practice-plan.html','take photos':'/belt-test.html#bt-parents-see',mistakes:'/first-tournament.html#ft-judged','common mistakes':'/first-tournament.html#ft-judged',
  sparring:'/first-tournament.html#ft-match','sparring rules':'/referee-guide.html',game:'/move-quiz.html',counting:'/glossary.html#g-counting',belt:'/belts.html'};
 for(const [q,href] of Object.entries(want))assert.equal(first(q),`pages ${href}`,q);
 assert.equal(find('belt test in three weeks').groups[0].items[1].href,'/belt-test.html','and the checklist after the plan');
 // A date beside something else is another question, and so is more than one tournament.
 assert.equal(first('koryo in two weeks'),'lessons /koryo.html#learn-days');assert.notEqual(first('tournament next month'),'pages /practice-plan.html');
 assert.equal(first('how often should i practice'),'pages /belt-test.html#bt-parents-often');
 assert.match(noted('mistakes'),/Write the name of the form too, for example Koryo mistakes/);assert.equal(noted('koryo mistakes'),'');
});

test('a plain English word asks for the pages first, a Korean one for the word',()=>{
 for(const q of ['sparring','belt','uniform']){const ids=find(q).groups.map(g=>g.id);assert.equal(ids[0],'pages',q);assert.ok(ids.includes('words'),q);}
 for(const q of ['gyeorugi','matsogi','tti','dobok','kihap'])assert.equal(find(q).groups[0].id,'words',q);
});

test('a wish that no page has in these words: the nearest answers, and which word they leave out',()=>{
 const near=q=>nearestWish(site,find(q).asked);
 const wall=near('kitchen wall');assert.equal(wall.groups[0].items[0].href,'/companions.html');assert.equal(wall.note.join(''),'No page has all of these words. These answers leave out “kitchen”.');
 assert.equal(wall.total,wall.groups.reduce((n,g)=>n+g.items.length,0));
 for(const q of ['jungle gym','korean new year party','zzzz qqqq'])assert.equal(near(q),null,q);
});

/* ── December 26, 2026: room in the index, and questions that found the wrong thing ── */
test('the index has room again: a list of sources keeps its name only, and a place page says once what it is asked for',()=>{
 const size=gzipSync(read(FILE),{level:9}).length;assert.ok(size<=112*1024-3000,`${size} bytes compressed: less than 3,000 are left`);
 const sources=index.pages.flatMap(page=>page.parts.slice(1).filter(p=>SOURCES.test(p.title)).map(p=>({page,p})));
 assert.ok(sources.length>5,`${sources.length}`);for(const {page,p} of sources)assert.equal(p.text,'',`${page.url}: ${p.title}`);
 assert.ok(group('sources belts','pages'),'its name is still found');
 const places=index.pages.filter(page=>page.place);assert.ok(places.length>10);
 for(const page of places)assert.equal(page.parts[0].also,undefined,page.url);
 for(const q of ['texas','texas tournaments','events in texas','texas calendar'])assert.equal(first(q),'pages /events/texas.html',q);
});

test('“geon” is the sign of Taegeuk 1, as in “Keon (also written Geon)”; the names of other forms that have it stay theirs',()=>{
 for(const q of ['geon','geon trigram','gwae geon'])assert.equal(first(q),'lessons /taegeuk-1.html#about-form',q);
 assert.equal(first('which form has the trigram geon'),'lessons /taegeuk-1.html');
 assert.match(group('geon','lessons').items[0].note,/Its sign, Keon, stands for heaven and light/);assert.equal(first('keon'),first('geon'));
 assert.match(json('data/glossary.json').terms.map(t=>t.plain||'').join(' '),/Keon \(also written Geon\)/,'the site says so itself');
 for(const q of ['dan geon','joong geon'])assert.ok(!group(q,'lessons')?.items.some(i=>i.form.id==='taegeuk-1'),q);
 assert.equal(find('gam').groups[0].id,'words','the other signs are short, and begin other words');
});

test('a number above eight counts on through the WT forms, also alone or as a word; belts, minutes and form 8 keep their answers',()=>{
 const name=q=>{const item=group(q,'lessons')?.items[0];return item&&`${item.href} ${item.note}`;};
 for(const q of ['10','tenth','number 10','form ten','what is the tenth form','which form is number 10','10th wt form'])assert.equal(name(q),'/keumgang.html Only Taegeuk 1 to 8 have a number. Counted on, Keumgang is the 10th WT form.',q);
 assert.match(name('ninth'),/^\/koryo\.html /);assert.match(name('14'),/^\/jitae\.html /);
 assert.equal(first('form 8'),'lessons /taegeuk-8.html');
 for(const q of ['10th gup','15 minutes','20'])assert.ok(!/Counted on/.test(name(q)||''),q);
});

test('a number behind a technique that has none: the technique is found, and the note says that there is no such number',()=>{
 for(const q of ['low block #2','#2 low block','low block number 2','low block 2']){
  assert.equal(first(q),'pages /techniques/low-block.html',q);assert.ok(group(q,'techniques').items.some(i=>i.title==='Low block'),q);
  assert.equal(noted(q),'There is no number 2 for “low block” here: only some kicks of the ATA forms are numbered.',q);
 }
 assert.equal(noted('#2 front kick'),'','ATA has this one');assert.ok(group('#2 front kick','techniques').items.some(i=>i.title==='#2 front kick'));
 assert.equal(noted('koryo #2'),'');assert.equal(noted('taegeuk 2'),'');
});

test('“kick” shows the kicks, and each one leads to its page “How to do a …”, the same page as in the technique finder',()=>{
 const finder=read('techniques.html'),steps=item=>item.more&&`${item.more.text} ${item.more.href}`;
 const kicks=group('kick','techniques').items;assert.equal(find('kick').groups[0].id,'techniques');
 assert.deepEqual(kicks.slice(0,3).map(steps),['How to do a front kick /techniques/front-kick.html','How to do a side kick /techniques/side-kick.html','How to do a roundhouse kick /techniques/roundhouse-kick.html']);
 assert.equal(steps(kicks.find(i=>i.title==='Turning side kick')),undefined,'there is no page for it');
 let same=0;
 for(const q of ['kick','punch','block','strike','stance'])for(const item of group(q,'techniques').items){
  if(!item.more)continue;
  assert.ok(read(item.more.href.slice(1)).includes(`<title>${item.more.text} in taekwondo`),`${item.title}: ${item.more.text}`);
  const there=finder.match(new RegExp(`<span class="tf-name">${item.title}</span>[^]*?</details>`))?.[0].match(/<p class="tf-word">Step by step: <a href="([^"]+)"/)?.[1];
  if(there){same+=1;assert.equal(item.more.href,there,item.title);}
 }
 assert.ok(same>12,`${same} of them are in the finder too`);
 for(const q of ['front kick','low block','#2 front kick'])assert.ok(group(q,'techniques').items.every(i=>!i.more),`${q}: its page stands above the card`);
 for(const item of kicks.concat(group('block','techniques').items))if(item.title.startsWith('#'))assert.equal(item.more,undefined,item.title);
});

test('filming and photos: what to know at a belt test and at the ring; homework and “practice now” find practice',()=>{
 const urls=q=>find(q).groups.flatMap(g=>g.items).slice(0,3).map(i=>i.href);
 for(const q of ['film','filming','can i film'])assert.deepEqual(urls(q).slice(0,2),['/belt-test.html#bt-parents-see','/first-tournament.html#ft-parents-ring'],q);
 assert.equal(urls('record a video')[0],'/first-tournament.html#ft-parents-ring');assert.equal(urls('take photos')[0],'/belt-test.html#bt-parents-see');
 assert.match(read('belt-test.html'),/nobody may take pictures or film during the test/);assert.match(read('first-tournament.html'),/May you film\?/);
 assert.equal(urls('homework')[0],'/practice-plan.html');assert.equal(urls('practice now')[0],'/practice.html#pr-today');
});
