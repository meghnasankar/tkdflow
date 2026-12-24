/* The pages with the events of one place or organization: events/*.html, made by scripts/build-event-pages.mjs from data/competitions.json, and
   js/pages/event-place.js, which puts away what is over by the visitor's own date. The pages are read back here by a parser of their own and
   compared with what the event list shows for the same choice. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {outputs,allPlaces,dateWords,nearby,renderPlace,heading,pageEntry,NEIGHBORS,PLACES} from '../scripts/build-event-pages.mjs';
import {eventFiltersFromParams,filterEvents,regionName,entryNote,REGION_NAMES} from '../js/lib/events.js';
import {prepareSite,searchSite} from '../js/lib/site-search.js';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';

const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8'),json=path=>JSON.parse(read(path));
// At this hour it is the same day in New Zealand and in Hawaii.
const doc=json('data/competitions.json'),{places}=json(PLACES),checked=new Date(`${doc.lastReviewed}T10:30:00Z`),clone=value=>JSON.parse(JSON.stringify(value));
const decode=s=>s.replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'),file=place=>`events/${place.slug}.html`;
const named=name=>places.find(p=>p.name===name);
/** The events of a page as [{name,where,day,text,html}], the coming and the past ones. */
function eventsOn(html){
 const at=html.indexOf('<details class="ep-past"'),items=part=>[...part.matchAll(/<li class="ep-event"(?: data-last-day="([\d-]+)")?>([\s\S]*?)<\/li>/g)].map(([,day,body])=>(
  {day,html:body,name:decode(/<h[34]>(?:<a [^>]*>)?([^<]*)/.exec(body)[1]),where:decode(/<\/h[34]>(?: <p><span [\s\S]*?<\/p>)?\n<p>([^<]*)/.exec(body)[1]),text:decode(body.replace(/<[^>]+>/g,' '))}));
 return {coming:items(html.slice(0,at)),past:items(html.slice(at,html.indexOf('</details>',at)))};
}
/** An event of the list and its item on a page have the same key. A postponed one has no last day; only its item may be without one. */
const key=ev=>`${ev.name}|${ev.where||ev.location}|${ev.status==='postponed'||('html' in ev&&!ev.day)?'postponed':ev.day||ev.end||`${ev.year}-12-31`}`,sorted=list=>list.map(key).sort();
/** The state with the most coming events: these tests also run after the weekly updates, whatever the list has then. */
const comingOf=place=>eventsOn(read(file(place))).coming,busy=places.filter(p=>p.kind==='state').sort((a,b)=>comingOf(b).length-comingOf(a).length)[0];
/** `n` made-up events that are still to come. */
const NEXT=Number(doc.lastReviewed.slice(0,4))+1,model=doc.events.find(ev=>ev.start&&ev.status==='scheduled'),make=(n,change,id='x')=>Array.from({length:n},(_,i)=>({...clone(model),id:`${id}${i}`,name:`Event ${id}${i}`,organization:'',start:`${NEXT}-12-0${i+1}`,end:`${NEXT}-12-0${i+1}`,...change}));
const inState=(code,country='United States')=>({location:`City, ${code}, ${country}`,country,countryCode:country==='Canada'?'CA':'US'});
const listHref=html=>decode(/<a class="btn btn-secondary" href="([^"]+)"/.exec(html)[1]);
/** The checks of the pages also run on lists as a weekly update may bring them, or a correct update could not be published. */
const change=(what,edit)=>{const next=clone(doc);next.events=edit(next.events)||next.events;return {what,doc:next,files:outputs(next,places)};};
const next=(events,test)=>events.find(ev=>ev.start>doc.lastReviewed&&ev.status==='scheduled'&&test(ev));
const LISTS=[{what:'the list',doc,files:new Map()},
 change('postponed and canceled events',events=>{for(const status of ['postponed','cancelled'])for(const test of [ev=>ev.organization==='ATA',ev=>ev.organization==='ATA'&&entryNote(ev),ev=>regionName(ev)&&ev.organization!=='ATA',ev=>ev.organization==='WT'&&!regionName(ev)]){const ev=next(events,test);if(ev)ev.status=status;}}),
 change('nothing left of three places',events=>events.filter(ev=>ev.country!=='Mali'&&regionName(ev)!=='Texas'&&ev.organization!=='Taekwondo Canada'))];
/** One test for each of these lists; `page` gives the text of a file as it is with that list. */
const onLists=(name,body)=>{for(const {what,doc,files} of LISTS)test(`${name} (${what})`,()=>body(doc,path=>files.get(path)??read(path)));};

test('the pages are those of the list, stand in the sitemap, and npm run check and npm run sync know the script',()=>{
 for(const [path,text] of outputs())assert.ok(read(path)===text,`${path} is stale: run npm run sync`);
 assert.deepEqual(readdirSync(new URL('../events/',import.meta.url)).sort(),places.map(p=>`${p.slug}.html`).sort());
 const {scripts}=json('package.json'),pages=json('layout/pages.json').pages,sitemap=read('sitemap.xml');
 assert.match(scripts.check,/build-event-pages\.mjs --check/);
 assert.ok(scripts.sync.indexOf('build-event-pages')<scripts.sync.indexOf('sync-layout')&&scripts.sync.indexOf('sync-layout')<scripts.sync.indexOf('build-search-index'),'before the layout, which fills in their heads');
 for(const place of places){assert.ok(pages.some(p=>p.file===file(place)&&p.card==='events'&&p.key==='events'),place.slug);assert.ok(sitemap.includes(`<loc>https://tkdflow.com/${file(place)}</loc>`),place.slug);}
});

test('the pages depend on the list only, never on the day',()=>{
 const hash=day=>execFileSync(process.execPath,['--input-type=module','-e',`
  const D=Date,at=D.parse('${day}');globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:[at]));}static now(){return at;}};
  const {createHash}=await import('node:crypto'),{outputs}=await import(${JSON.stringify(new URL('../scripts/build-event-pages.mjs',import.meta.url).href)});
  process.stdout.write(createHash('sha256').update(JSON.stringify([...outputs()])).digest('hex'));`],{encoding:'utf8',env:{...process.env,TZ:day<'2027'?'Asia/Tokyo':'America/Los_Angeles'}});
 assert.equal(hash('2026-12-24T12:00:00Z'),hash('2029-06-01T12:00:00Z'));
});

onLists('a page has all events of its place and no other, and the numbers of the event list for the same choice',(doc,page)=>{
 for(const place of places){
  const html=page(file(place)),{coming,past}=eventsOn(html),own=doc.events.filter(ev=>place.kind==='organization'?ev.organization===place.name:place.kind==='state'?ev.country===place.country&&regionName(ev)===place.name:ev.country===place.name);
  assert.deepEqual(sorted([...coming,...past]),sorted(own),place.slug);
  if(!own.length){assert.equal(listHref(html),'/competitions.html',`${place.slug}: the list does not know a place without events`);assert.match(html,/ lists no /);assert.doesNotMatch(html,/these events/);continue;}
  const filters=eventFiltersFromParams(new URL(listHref(html),'https://x.org').searchParams,doc.events),listed=filterEvents(doc.events,filters,checked).filter(ev=>ev.start||String(ev.year)>=doc.lastReviewed.slice(0,4));   // the list keeps an edition without dates after its year
  assert.ok(Object.values(filters).includes(place.name),`${place.slug}: the link opens the same place`);
  assert.deepEqual(sorted(coming.filter(ev=>!/class="badge/.test(ev.html))),sorted(listed),`${place.slug}: upcoming`);
  assert.ok(html.includes(`lists ${own.length} `),place.slug);
  const number=/(\d+|[Aa]ll|[Nn]one) of them (?:were|was) still to come/.exec(html);
  if(own.length>1)assert.equal(number[1].toLowerCase(),listed.length===own.length?'all':String(listed.length||'none'),place.slug);
 }
});

onLists('every event with a place is on exactly one page of a place, if its place has one',(doc,page)=>{
 const on=new Map();
 for(const place of places.filter(p=>p.kind!=='organization')){const {coming,past}=eventsOn(page(file(place)));for(const ev of [...coming,...past])on.set(key(ev),(on.get(key(ev))||0)+1);}
 const expected=doc.events.filter(ev=>places.some(p=>p.kind==='state'?ev.country===p.country&&regionName(ev)===p.name:p.kind==='country'&&ev.country===p.name)),counts=new Map();
 for(const ev of expected)counts.set(key(ev),(counts.get(key(ev))||0)+1);
 assert.deepEqual([...on].sort(),[...counts].sort());assert.ok(expected.length>200);
});

onLists('an item says what a visitor needs: the date with its year, the official page, and who may enter an ATA tournament',(doc,page)=>{
 const ata=eventsOn(page('events/ata.html')),byKey=new Map();let notes=0;
 for(const ev of doc.events)byKey.set(key(ev),[...(byKey.get(key(ev))||[]),ev]);   // an open can stand in two organizations’ calendars
 for(const place of places)for(const [part,list] of Object.entries(eventsOn(page(file(place)))))for(const item of list){
  const same=byKey.get(key(item)),ev=same[0];
  assert.match(item.text,/\b20\d\d\b/,item.name);if(ev.start)assert.ok(item.text.includes(dateWords(ev.start,ev.end)),`${item.name}: ${item.text}`);
  if(ev.organization!=='ATA')assert.ok(same.some(e=>decode(item.html).includes(`href="${e.eventUrl}" target="_blank" rel="noopener noreferrer"`)),item.name);
  if(part==='coming'&&entryNote(ev)){notes+=1;assert.ok(item.text.includes(entryNote(ev)),item.name);}
 }
 assert.equal(notes>0,doc.events.some(ev=>entryNote(ev)&&(ev.status==='postponed'||ev.end>=doc.lastReviewed)));
 for(const ev of ata.past){assert.ok(!/<h[34]><a /.test(ev.html),`${ev.name}: its page is gone`);assert.match(ev.html,/<p class="ep-source"><a /);assert.doesNotMatch(ev.html,/ep-entry/);}
 for(const ev of ata.coming)assert.match(ev.html,/<h4><a [^>]* data-goes>/);
 assert.equal(dateWords('2027-01-16'),'January 16, 2027');assert.equal(dateWords('2027-03-12','2027-03-13'),'March 12–13, 2027');
 assert.equal(dateWords('2027-01-30','2027-02-01'),'January 30 – February 1, 2027');assert.equal(dateWords('2026-12-30','2027-01-02'),'December 30, 2026 – January 2, 2027');
});

test('titles and descriptions are all different and short enough to be shown',()=>{
 const entries=json('layout/pages.json').pages.filter(p=>p.file.startsWith('events/'));
 for(const {file:f,title,description} of entries){assert.ok(title.length<=60,`${f}: ${title.length}`);assert.match(title,/ — TKDflow$/);assert.ok(description.length<=155,`${f}: ${description.length}`);assert.match(title,/20\d\d–20\d\d/);}
 for(const field of ['title','description'])assert.equal(new Set(entries.map(p=>p[field])).size,entries.length,field);
 assert.equal(entries.find(p=>p.file==='events/texas.html').title,'Taekwondo tournaments in Texas, 2026–2027 — TKDflow'.replace('2026–2027',`${doc.years[0]}–${doc.years.at(-1)}`));
});

test('a place gets a page with three coming events and keeps it for good; without any it says so and leads elsewhere',()=>{
 const slugs=(events,published=[])=>allPlaces({...doc,events},published).map(p=>p.slug),maine=inState('ME');
 assert.deepEqual(slugs(make(3,maine)),['maine']);assert.deepEqual(slugs(make(2,maine)),[]);
 assert.deepEqual(slugs([...make(2,maine),...make(1,{...maine,status:'cancelled'})]),[],'a canceled event is not to come');
 assert.deepEqual(slugs([...make(2,maine),...make(1,{...maine,start:null,end:null,dateStatus:'tba'})]),[],'nor one without a date');
 assert.deepEqual(slugs(make(3,{...maine,start:'2025-01-10',end:'2025-01-10'})),[]);
 for(const country of ['To be announced','Online'])assert.deepEqual(slugs(make(4,{country,countryCode:null,location:country})),[],country);
 assert.deepEqual(slugs([...make(3,inState('GA')),...make(3,{location:'Tbilisi, Georgia',country:'Georgia',countryCode:'GE'})]),['georgia','georgia-country'],'the state and the country');

 const without={...doc,events:doc.events.filter(ev=>regionName(ev)!=='Texas')},kept=allPlaces(without,places);
 assert.ok(kept.some(p=>p.slug==='texas')&&places.every(p=>kept.some(k=>k.slug===p.slug)),'nothing that was published goes away');
 const html=renderPlace(named('Texas'),kept,without);
 assert.match(html,/<p id="ep-none">The list has no coming events in Texas now\./);assert.match(html,/lists no taekwondo events in Texas/);
 assert.match(html,/href="\/competitions\.html"/);
 assert.equal(heading(named('Texas'),[]),'Taekwondo tournaments in Texas');assert.ok(pageEntry(named('Texas'),without).description.length<=155);
 const mali={...doc,events:doc.events.filter(ev=>ev.country!=='Mali')};assert.match(renderPlace(named('Mali'),places,mali),/no coming events in Mali[\s\S]*region=Africa/);
 // Every link into the list opens what it says: a name that no event has any more would open the whole world.
 const africa={...doc,events:doc.events.filter(ev=>ev.region!=='Africa')},known=(html,events)=>{for(const [,href] of html.matchAll(/href="(\/competitions\.html\?[^"]+)"/g)){const asked=new URL(decode(href),'https://x.org').searchParams,kept=eventFiltersFromParams(asked,events);for(const [name,value] of asked)assert.equal(kept[name],value,href);}};
 for(const list of [doc,without,mali,africa])for(const place of places)known(renderPlace(place,places,list),list.events);
 const alone=places.filter(p=>p.region!=='Africa'||p.name==='Mali');
 for(const list of [mali,africa]){assert.doesNotMatch(renderPlace(named('Mali'),alone,list),/nearby/,'no place nearby has a page');assert.match(renderPlace(named('Mali'),alone,list),/Look in the <a href="\/competitions\.html">whole event list/);}
 assert.match(renderPlace(named('Texas'),places,{...doc,events:make(1,inState('OK'))}),/Look at the places nearby below/);
});

test('headings: the past events have one of their own, and no level is left out',async()=>{
 const levels=node=>node.querySelectorAll('h1,h2,h3,h4').map(n=>Number(n.tagName[1])),events=[...make(2,inState('TX'),'b'),...make(2,{...inState('TX'),start:'2026-01-10',end:'2026-01-10'},'a')];
 for(const time of [`${doc.lastReviewed}T12:00:00`,`${NEXT}-12-01T12:00:00`,`${NEXT}-12-02T12:00:00`,`${NEXT+1}-06-01T12:00:00`]){
  const p=await visit(`<main>${renderPlace(named('Texas'),places,{...doc,events})}</main>`,time);
  try{
   const all=levels(p.env.doc.body);all.forEach((level,i)=>assert.ok(level<=(all[i-1]||0)+1,`${time}: ${all}`));
   assert.match(p.$('ep-past').querySelector('summary').querySelector('h2').textContent,/^Past events \(\d+\)$/);
   assert.deepEqual(levels(p.$('ep-past')),[2,...p.past.map(()=>3)]);
  }finally{p.env.restore();}
 }
});

test('an organization that few people know is named in full',()=>{
 const said=(organization,place='Texas')=>/TKDflow lists[^<]*/.exec(renderPlace(named(place),places,{...doc,events:make(3,{...inState('TX'),organization})}))[0];
 for(const [initials,name] of [['PATU','the Pan American Taekwondo Union'],['ETU','the European Taekwondo Union'],['NCTA','the National Collegiate Taekwondo Association'],['WT','World Taekwondo']])assert.ok(said(initials).includes(`all from ${name}.`),said(initials));
});

test('canceled and postponed events say so; a postponed one waits for its new date',()=>{
 const events=make(5,inState('TX')),[a,b]=events;a.status='cancelled';b.status='postponed';
 const html=renderPlace(named('Texas'),places,{...doc,events}),{coming}=eventsOn(html),item=ev=>coming.find(x=>x.name===ev.name);
 assert.match(item(a).text,/Canceled/);assert.match(item(b).text,/Postponed/);assert.ok(item(b).text.includes(`Was planned for ${dateWords(b.start)}`));
 assert.equal(item(b).day,undefined);assert.ok(html.indexOf(b.name)>html.indexOf('<h3>No date yet</h3>'));
 assert.match(html,/lists 5 taekwondo events in Texas/);assert.match(html,/\b3 of them were still/,'neither is counted as coming');
});

/** The page as a visitor has it on a day. */
let copy=0;
async function visit(html,iso){
 const env=installDom({url:'https://tkdflow.com/events/x.html'}),RealDate=Date,at=RealDate.parse(iso);
 parseInto(env.doc,env.doc.body,html);
 globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[at]));}static now(){return at;}};
 try{await import(`../js/pages/event-place.js?copy=${copy++}`);}finally{globalThis.Date=RealDate;}
 const $=id=>env.doc.getElementById(id),days=root=>root.querySelectorAll('.ep-event').map(li=>li.dataset.lastDay);
 return {env,$,coming:days($('ep-months')),past:days($('ep-past')),months:$('ep-months').querySelectorAll('h3').map(n=>n.textContent)};
}
const later=days=>new Date(checked.getTime()+days*864e5).toISOString().slice(0,10);
const main=(path,html=read(path))=>{return html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);};

test('what is over goes to the past events, the newest first, and nothing is lost',async()=>{
 for(const {files} of LISTS)for(const path of [file(busy),'events/ata.html','events/mali.html'])for(const day of [178,410].map(later)){   // half a year and more than a year after the last check
  const html=main(path,files.get(path)),all=[...html.matchAll(/data-last-day="([\d-]+)"/g)].map(m=>m[1]),waiting=html.split('<li class="ep-event">').length-1,p=await visit(html,`${day}T12:30:00Z`);
  try{
   assert.deepEqual(p.coming.filter(Boolean).sort(),all.filter(d=>d>=day).sort(),`${path} ${day}`);assert.equal(p.coming.filter(d=>!d).length,waiting,'a postponed event is never over');assert.deepEqual([...p.past].sort(),all.filter(d=>d<day).sort());
   assert.equal(p.$('ep-past-count').textContent,String(p.past.length));assert.equal(p.$('ep-past').hidden,!p.past.length);
   assert.equal(p.$('ep-none').hidden,p.coming.length>0);assert.equal(p.$('ep-check').hidden,!p.coming.length);
   assert.equal(p.months.length,p.$('ep-months').querySelectorAll('ul').length);if(!p.coming.length)assert.equal(p.months.length,0,'no month without an event');
   const firm=p.past.filter(d=>!d.endsWith('-12-31'));assert.ok(!firm.length||firm[0]>=firm.at(-1));
   for(const item of p.$('ep-past').querySelectorAll('.ep-event')){assert.equal(item.querySelectorAll('a[data-goes]').length,0,'the page of an ATA event is gone');assert.equal(item.querySelectorAll('.ep-entry').length,0);assert.ok(item.querySelector('h3').textContent);assert.equal(item.querySelectorAll('h4').length,0);
    for(const source of item.querySelectorAll('.ep-source'))assert.equal(source.hidden,false);}
  }finally{p.env.restore();}
 }
});

test('what is over is put away before the page is painted: an ordinary script right behind the lists, which leaves no names behind',()=>{
 const script=read('js/pages/event-place.js');assert.doesNotMatch(script,/^\s*(?:import|export)\b/m,'no module');assert.match(script,/\*\/\n'use strict';\n\{\n[^]*\n\}\n$/,'everything in one block');
 for(const place of places){const html=read(file(place));
  assert.match(html,/<!-- \/event-place -->\n<script src="\/js\/pages\/event-place\.js"><\/script>\n<\/main>/,file(place));
  assert.equal(html.split('event-place.js').length-1,2,'the script, and in the head a word that it will be needed');assert.match(html.slice(0,html.indexOf('</head>')),/<link rel="preload" href="\/js\/pages\/event-place\.js" as="script">/);
 }
});

test('a last day to register that is behind the visitor is told as past, also when the event is still to come',async()=>{
 let seen=0;
 for(const path of places.map(file)){
  const html=main(path),dated=[...html.matchAll(/<li class="ep-event" data-last-day="([\d-]+)">[\s\S]*?data-register-by="([\d-]+)">(?:<span class="ep-cheapest"[^>]*>[^<]*<\/span>)?Last day to register: ([^<]+)<\/p>/g)].filter(([part,end,by])=>part.split('<li ').length===2&&by<end)[0];
  if(!dated)continue;
  const [,,by,words]=dated,next=new Date(`${by}T12:00:00Z`);next.setUTCDate(next.getUTCDate()+1);
  const lines=async day=>{const p=await visit(html,`${day}T12:30:00Z`);try{return p.$('ep-months').querySelectorAll('[data-register-by]').filter(l=>l.dataset.registerBy===by).map(l=>l.textContent);}finally{p.env.restore();}};
  assert.ok((await lines(by)).some(l=>l.endsWith(`Last day to register: ${words}`)),`${path}: still open on the day itself`);
  const after=await lines(next.toISOString().slice(0,10));
  assert.ok(after.length&&after.every(l=>l===`The last day to register was ${words}.`),`${path}: ${after}`);
  if(++seen===6)break;
 }
 assert.equal(seen,6);
});

test('an event is not over before its last day has ended everywhere on earth: who looks from Seoul is a day ahead of Texas',async()=>{
 const place=named('Texas'),html=`<main>${renderPlace(place,places,{...doc,events:make(3,inState('TX'))})}</main>`,day=`${NEXT}-12-02`;
 for(const [time,there] of [[`${day}T16:00:00Z`,true],[`${dayAfter(day)}T11:30:00Z`,true],[`${dayAfter(day)}T12:30:00Z`,false]]){const p=await visit(html,time);try{assert.equal(p.coming.includes(day),there,time);}finally{p.env.restore();}}
 function dayAfter(iso){const d=new Date(`${iso}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
});

test('neighbors: both sides know each other, and a page leads to those that have coming events',()=>{
 const codes=[...Object.keys(REGION_NAMES.US),...Object.keys(REGION_NAMES.CA)];
 assert.deepEqual(Object.keys(NEIGHBORS).sort(),codes.sort());
 for(const [code,next] of Object.entries(NEIGHBORS))for(const other of next)assert.ok(NEIGHBORS[other]?.includes(code),`${code} and ${other}`);
 const events=[...make(1,inState('FL'),'f'),...make(2,inState('OK'),'o'),...make(1,inState('WA'),'w')],near=name=>nearby(named(name),places,{...doc,events}).links;
 assert.deepEqual(near('Georgia'),[{href:'/events/florida.html',name:'Florida',coming:1}]);
 assert.deepEqual(near('Texas'),[{href:'/competitions.html?country=United+States&state=Oklahoma',name:'Oklahoma',coming:2}],'without a page of its own: the event list');
 assert.deepEqual(near('British Columbia').map(l=>l.name),['Washington'],'across the border');
 assert.ok(near('Spain').some(l=>l.name==='Italy')&&near('Spain').every(l=>l.name!=='Spain'&&l.name!=='China'));
});

onLists('the events page lists every page once, with its number of coming events',(doc,page)=>{
 const html=page('competitions.html'),part=html.slice(html.indexOf('<!-- event-places -->'),html.indexOf('<!-- /event-places -->'));
 const links=[...part.matchAll(/<a href="\/(events\/[^"]+)">[^<]+<\/a> \((\d+)\)/g)];
 assert.deepEqual(links.map(l=>l[1]).sort(),places.map(file).sort());
 for(const [,path,n] of links)assert.equal(Number(n),eventsOn(page(path)).coming.filter(ev=>!/class="badge/.test(ev.html)).length,path);
 assert.ok(html.indexOf('id="by-place"')>html.indexOf('id="events-list"'));
});

test('a link to that part still leads there when the cards have arrived above it',async()=>{
 const env=installDom({url:'https://tkdflow.com/competitions.html#by-place',fetch:async url=>({ok:true,status:200,text:async()=>JSON.stringify(doc),json:async()=>doc,url})});let cards=null;
 parseInto(env.doc,env.doc.body,main('competitions.html'));
 env.doc.getElementById('by-place').scrollIntoView=()=>{cards=env.doc.getElementById('events-list').children.length;};
 const timer=globalThis.setInterval;globalThis.setInterval=()=>1;
 try{await import(`../js/pages/events.js?places=${copy++}`);await settle();assert.ok(cards>10,`${cards} cards`);}finally{globalThis.setInterval=timer;env.restore();}
});

test('the site search answers with a place’s page when the place is named, and only then',()=>{
 const site=prepareSite(json('data/search-index.json')),pages=q=>searchSite(site,q).groups.filter(g=>g.id==='pages'||g.id==='more').flatMap(g=>g.items).map(i=>i.href);
 for(const [q,want] of Object.entries({'events in Texas':'texas',texas:'texas','taekwondo tournaments in texas':'texas','north carolina tournaments':'north-carolina',india:'india','tournaments in the UK':'united-kingdom','ATA tournaments':'ata','USA Taekwondo tournaments':'usa-taekwondo'}))assert.equal(pages(q)[0],`/events/${want}.html`,q);
 for(const q of ['tournaments','taekwondo events','events','what to bring','new','south'])assert.ok(!pages(q).some(href=>href.startsWith('/events/')),q);
 assert.equal(pages('events by state')[0],'/competitions.html');
 // Without a word for events the question is what the organization is: first what explains it, then its tournaments.
 for(const [q,first,after] of [['what is itf','/start-here.html#sh-style-itf','itf-vienna'],['itf','/start-here.html#sh-style-itf','itf-vienna'],['what is wt','/start-here.html#sh-style-wt','world-taekwondo'],['world taekwondo','/start-here.html#sh-style-wt','world-taekwondo'],['what is ata','/start-here.html#sh-style-ata','ata'],['aau','/first-tournament.html#ft-org-aau-title','aau'],['usa taekwondo','/first-tournament.html#ft-org-usatkd-title','usa-taekwondo']]){
  assert.equal(pages(q)[0],first,q);assert.ok(pages(q).includes(`/events/${after}.html`),q);
 }
 for(const [q,want] of Object.entries({'itf tournament':'itf-','itf competition':'itf-','wt events':'world-taekwondo','ata calendar':'ata','ata tourn':'ata','world taekwondo tournaments':'world-taekwondo'}))assert.ok(pages(q)[0].startsWith(`/events/${want}`),q);
});

test('an item says what can be entered, until when it is cheapest, and leads to the checklists of its organization; the visitor’s day takes away what is over',async()=>{
 const make1=over=>({id:'cup',name:'Cup',year:2027,dateStatus:'confirmed',status:'scheduled',start:'2027-04-03',end:'2027-04-03',timezone:'America/New_York',location:'Dayton, OH, United States',country:'United States',countryCode:'US',region:'North America',organization:'AAU',style:'wt',level:'local',kind:'Tournament',eventTypes:['sparring','patterns'],source:'https://example.org/cup',eventUrl:'https://example.org/cup',lastChecked:'2026-12-20',registrationDeadline:'2027-03-29',cheapestUntil:'2027-02-28',notes:'',...over});
 const place=named('Ohio'),html=`<main>${renderPlace(place,places,{...doc,events:[make1(),make1({id:'ata',name:'Songahm Cup',organization:'ATA',style:'ata',organiserClass:'Class B',registrationDeadline:null,cheapestUntil:null})]})}</main>`;
 const items=async day=>{const p=await visit(html,`${day}T12:30:00Z`);try{return p.env.doc.querySelectorAll('.ep-event').map(li=>({text:li.textContent.replace(/\s+/g,' '),links:li.querySelectorAll('a').map(a=>a.getAttribute('href'))}));}finally{p.env.restore();}};
 const [ata,aau]=await items('2027-02-28');
 assert.match(aau.text,/You can enter: Sparring, Traditional forms/);assert.match(aau.text,/Cheapest until February 28, 2027\. Last day to register: March 29, 2027/);assert.match(aau.text,/Cup\s↗/);
 assert.ok(aau.links.includes('/first-tournament.html?org=aau#ft-checklist'));assert.match(aau.text,/Checklist for this AAU event/);
 assert.match(ata.text,/Class B is a regional tournament, only for students of ATA schools\./);assert.match(ata.text,/ATA \(American Taekwondo Association\) · Class B/);assert.ok(ata.links.includes('/first-tournament.html?org=ata#ft-checklist'));
 // Team trials are not for everybody: no "You can enter", and no checklist for a first tournament.
 const trials=eventsOn(`<main>${renderPlace(place,places,{...doc,events:[make1({kind:'Selection',level:'national'})]})}</main>`);assert.match(JSON.stringify(trials),/Disciplines: Sparring/);assert.doesNotMatch(JSON.stringify(trials),/You can enter|Checklist for/);
 const later=(await items('2027-03-01'))[1].text;assert.doesNotMatch(later,/Cheapest/);assert.match(later,/Last day to register: March 29, 2027/);
 for(const item of await items('2027-04-04')){assert.match(item.text,/Disciplines: Sparring/);assert.doesNotMatch(item.text,/You can enter|Checklist for|[Oo]nly for students|Songahm Cup\s?↗/);}
});

test('the page of an organization begins with the way to its checklists; ATA and ATU have their full names once',()=>{
 for(const [name,org] of [['ATA','ata'],['AAU','aau'],['USATKD','usatkd']]){
  const main=read(file(named(name))).split('<div class="container ep-main">')[1];
  assert.match(main,new RegExp(`^\\n<p class="ep-first">First tournament\\? <a href="/first-tournament\\.html\\?org=${org}#ft-checklist">Checklists for [^<]+ events</a></p>`),name);
 }
 for(const name of ['WT','ITF (itftkd.sport)','Ohio'])assert.doesNotMatch(read(file(named(name))),/ep-first/,`${name}: the guide has no checklist of it`);
 const ata=read(file(named('ATA')));assert.match(ata,/also called the American Taekwondo Association/);assert.doesNotMatch(ata,/ATA \(American/,'not again at each of its events');
 for(const place of places.filter(p=>p.kind==='state'))for(const {text} of eventsOn(read(file(place))).coming)assert.doesNotMatch(text,/\n(?:ATA|ATU) ·/,place.name);
});
