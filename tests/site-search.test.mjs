/* Search for the whole site: the index is made from the site and leads to places that exist, and what people really type finds the right thing. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {FILE,expected,namesOf,partsOf} from '../scripts/build-search-index.mjs';
import {MAX_QUERY,betterSpelling,indexProblem,prepareSite,searchEvents,searchSite,singleWords} from '../js/lib/site-search.js';
import {applyState,stateFromParams} from '../js/lib/catalog.js';
import {parseFinderState,selectView} from '../js/lib/technique-finder.js';
import {buildTechniqueIndex} from '../scripts/build-technique-index.mjs';
import * as events from '../js/lib/events.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const index=json(FILE),site=prepareSite(index),NOW=new Date('2026-12-24T12:00:00Z');
const find=(q,options)=>searchSite(site,q,options);
const group=(q,id)=>find(q).groups.find(g=>g.id===id);
const first=q=>{const g=find(q).groups[0];return g?`${g.id} ${g.items[0].href}`:null;};
const noted=q=>(find(q).note||[]).map(p=>p.text||p).join('');

test('the index is made from the site as it is now, is small, and is what the page accepts',()=>{
 assert.equal(read(FILE),expected(),'run: npm run sync');
 const size=gzipSync(read(FILE),{level:9}).length;assert.ok(size<88*1024,`${size} bytes compressed`);   // Only the search page loads it, once; Vercel sends it about a sixth smaller (Brotli).
 assert.equal(indexProblem(index),null);assert.ok(indexProblem({})&&indexProblem(null)&&indexProblem({...index,pages:null}),'something else is refused');
 assert.doesNotMatch(read(FILE),/[\w.+-]+@[\w-]+\.\w/,'no mail address for collectors');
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
 'front kick':'techniques /techniques.html?q=front+kick',kick:'techniques /techniques.html?q=front+kick','back stance':'techniques /techniques.html?q=back+stance',chagi:'words /glossary.html#chagi',
 timer:'pages /scoreboard.html',scoreboard:'pages /scoreboard.html',referee:'pages /referee-guide.html',tournaments:'pages /competitions.html',videos:'pages /videos.html',print:'pages /companions.html',beginner:'pages /start-here.html',glossary:'pages /glossary.html',
 ages:'pages /about.html#age-policy','how old':'pages /about.html#age-policy',privacy:'pages /about.html#privacy',contact:'pages /about.html#contact','delete my account':'pages /about.html#delete-account',password:'pages /auth.html','sign up':'pages /auth.html',account:'pages /auth.html',
 'breaking boards':'words /glossary.html#gyeokpa','practice sheet':'pages /companions.html','for teachers':'pages /school-forms.html','how long is a round':'pages /scoreboard.html','slow motion':'pages /start-here.html#sh-tools',
 uniform:'words /glossary.html#dobok','high section':'words /glossary.html#eolgul','korean numbers':'pages /glossary.html#g-counting','count to 10 in korean':'pages /glossary.html#g-counting',flashcards:'pages /words.html','what to bring':'pages /first-tournament.html#ft-parents-bring',cost:'pages /first-tournament.html#ft-parents-cost','how much does it cost':'pages /first-tournament.html#ft-parents-cost','entry fee':'pages /first-tournament.html#ft-parents-cost',
 'is it safe':'pages /first-tournament.html#ft-parents-safe','is taekwondo safe':'pages /first-tournament.html#ft-parents-safe','is it safe for kids':'pages /first-tournament.html#ft-parents-safe','is taekwondo dangerous':'pages /first-tournament.html#ft-parents-safe',hurt:'pages /first-tournament.html#ft-parents-safe','kicked in the head':'pages /first-tournament.html#ft-parents-safe',concussion:'pages /first-tournament.html#ft-parents-concussion',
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
 for(const [q,want] of Object.entries({'search for a form':'/forms.html','search forms':'/forms.html',search:'/forms.html','events by year':'/competitions.html','tournaments by year':'/competitions.html','events by discipline':'/competitions.html','events by country and year':'/competitions.html','search by belt':'/forms.html',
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
 for(const [q,name] of [['knifeh','Knifehand strike'],['frontk','Front kick'],['headgear','4 Pack your bag'],['at usa','How forms are judged: At USA Taekwondo events']])assert.ok(titles(q).includes(name),q);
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
 assert.equal(noted('in wha'),'In Wha is not in the library yet.');assert.equal(noted('palgwe'),'Palgwe is not in the library yet.');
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

test('“Did you mean” offers names, not any word that looks alike; short words with a letter missing are helped too',()=>{
 const better=q=>betterSpelling(site,find(q).asked);
 for(const q of ['hook kick','thank you','breathing','hana','dark mode','shoes','lunch','plane'])assert.equal(better(q),null,q);
 for(const [q,want] of Object.entries({yelling:'yell','side kik':'side kick','front kik':'front kick',tornament:'tournament',refree:'referee',unifrom:'uniform',privasy:'privacy','knifhand strike':'knifehand strike',penaltes:'penalties'}))assert.equal(better(q),want,q);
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
