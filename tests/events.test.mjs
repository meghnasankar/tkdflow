import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  zonedToUtc, eventStatus, registrationState, filterEvents, overlapsMonth, currentMonth, countdownParts, createTicker, eventRecordProblem,
  needsTicking, isCalendarDate, eventFacetCounts, eventStatuses, eventFiltersFromParams, eventFiltersToParams, DEFAULT_FILTERS,
  matchesEventQuery, asksNearby, regionName, entryNote, otherNotes, unstatedCount, eventPage,
} from '../js/lib/events.js';
import { validateEvents } from '../js/lib/validators.js';

const data = JSON.parse(readFileSync(new URL('../data/competitions.json', import.meta.url), 'utf8'));
const REVIEW_DATE = new Date('2026-11-15T12:00:00Z');
const ev = (over) => ({ id: 'x', name: 'Test Open', level: 'local', style: 'wt', eventTypes: ['poomsae'], start: '2026-12-05', end: '2026-12-06',
  timezone: 'America/New_York', location: 'Boston, USA', country: 'United States', source: null, lastChecked: null, ...over });

test('shipped listings have official sources, dates and no hard-coded registration claims', () => {
  for (const e of data.events) assert.equal(eventRecordProblem(e), null);
  assert.ok(data.lastReviewed);
});

test('published catalogue spans both requested years with official links and major national events', () => {
  assert.ok(data.events.length >= 400);
  assert.equal(new Set(data.events.map(e=>e.id)).size, data.events.length);
  for (const e of data.events) {
    assert.ok([2026,2027].includes(e.year));assert.match(e.source,/^https:\/\//);assert.match(e.eventUrl,/^https:\/\//);assert.ok(isCalendarDate(e.lastChecked));
  }
  for(const org of ['AAU','USATKD','ATU'])assert.ok(data.events.some(e=>e.organization===org&&e.major),org);
  assert.ok(filterEvents(data.events,{status:'upcoming'},REVIEW_DATE).length>0);
  assert.ok(filterEvents(data.events,{status:'past'},REVIEW_DATE).length>0);
});

test('unannounced dates stay undated and compose with year, organization, region and major filters',()=>{
 const tba=ev({id:'tba',start:null,end:null,year:2027,dateStatus:'tba',organization:'AAU',region:'North America',major:true,source:'https://aausports.org/taekwondo/future-dates/',lastChecked:'2026-11-16'});
 assert.equal(eventRecordProblem(tba),null);assert.equal(eventStatus(tba,REVIEW_DATE),'announced');assert.equal(overlapsMonth(tba,'2027-07'),false);
 assert.deepEqual(filterEvents([tba],{year:'2027',organization:'AAU',region:'North America',major:true},REVIEW_DATE),[tba]);
 assert.equal(filterEvents([tba],{year:'2026'},REVIEW_DATE).length,0);
 assert.equal(filterEvents([tba],{month:'2027-07'},REVIEW_DATE).length,0);
 assert.equal(needsTicking([tba],REVIEW_DATE),false);
 const cancelled=ev({status:'cancelled'});assert.equal(filterEvents([cancelled],{},REVIEW_DATE).length,0);assert.equal(filterEvents([cancelled],{status:'all'},REVIEW_DATE).length,1);
});

test('time zones: an event ends at local midnight, not UTC midnight', () => {
  assert.equal(zonedToUtc('2026-07-01', '00:00', 'Asia/Seoul').toISOString(), '2026-06-30T15:00:00.000Z');
  assert.equal(zonedToUtc('2026-01-15', '00:00', 'America/New_York').toISOString(), '2026-01-15T05:00:00.000Z');
  assert.equal(zonedToUtc('2026-07-15', '00:00', 'America/New_York').toISOString(), '2026-07-15T04:00:00.000Z'); // DST
  const e = ev({ start: '2026-12-05', end: '2026-12-06', timezone: 'Pacific/Auckland' });
  assert.equal(eventStatus(e, new Date('2026-12-06T10:59:00Z')), 'ongoing'); // 23:59 local on the 6th
  assert.equal(eventStatus(e, new Date('2026-12-06T11:00:00Z')), 'past');     // 00:00 local on the 7th
});

test('status crosses from upcoming → ongoing → past', () => {
  const e = ev();
  assert.equal(eventStatus(e, new Date('2026-12-05T04:59:00Z')), 'upcoming');
  assert.equal(eventStatus(e, new Date('2026-12-05T05:00:00Z')), 'ongoing');
  assert.equal(eventStatus(e, new Date('2026-12-07T05:00:00Z')), 'past');
});

test('registration needs a verified source and respects its deadline', () => {
  const now = new Date('2026-11-20T12:00:00Z');
  assert.equal(registrationState(ev(), now), 'unverified');
  const sourced = ev({ source: 'https://example.org/event', lastChecked: '2026-11-15', registrationDeadline: '2026-11-25' });
  assert.equal(registrationState(sourced, now), 'see-organiser');
  assert.equal(registrationState(sourced, new Date('2026-11-27T12:00:00Z')), 'registration-closed');
  assert.match(eventRecordProblem(ev({ source: 'https://example.org' })), /lastChecked/);
  assert.match(eventRecordProblem(ev({ source: 'javascript:alert(1)', lastChecked: '2026-11-15' })), /https/);
  assert.match(eventRecordProblem(ev({ contact: 'a@b.c' })), /verified source/);
});

test('filters are independent and intersect', () => {
  const now = new Date('2026-11-20T12:00:00Z');
  const list = [
    ev({ id: 'a', style: 'wt', country: 'United States', eventTypes: ['poomsae'] }),
    ev({ id: 'b', style: 'itf', country: 'United States', eventTypes: ['sparring'] }),
    ev({ id: 'c', style: 'wt', country: 'Canada', location: 'Toronto, Canada', eventTypes: ['sparring'], start: '2027-01-10', end: '2027-01-10' }),
  ];
  const ids = (f) => filterEvents(list, f, now).map((e) => e.id);
  assert.deepEqual(ids({ country: 'United States' }), ['a', 'b']);
  assert.deepEqual(ids({ country: 'United States', style: 'wt' }), ['a']);
  assert.deepEqual(ids({ type: 'sparring' }), ['b', 'c']);
  assert.deepEqual(ids({ type: 'sparring', style: 'wt' }), ['c']);
  assert.deepEqual(ids({ month: '2027-01' }), ['c']);
  assert.deepEqual(ids({ q: 'boston' }), ['a', 'b']);
  assert.deepEqual(ids({ country: 'United States', type: 'poomsae', style: 'itf' }), []);
});

test('month overlap and current month', () => {
  assert.equal(overlapsMonth(ev({ start: '2026-11-29', end: '2026-12-02' }), '2026-12'), true);
  assert.equal(overlapsMonth(ev({ start: '2026-11-29', end: '2026-11-30' }), '2026-12'), false);
  assert.equal(currentMonth(new Date(2026, 10, 15)), '2026-11');
});

test('countdown ends with null instead of a frozen value', () => {
  const target = new Date('2026-12-01T00:00:00Z');
  assert.deepEqual(countdownParts(target, new Date('2026-11-29T22:30:00Z')), { days: 1, hours: 1, minutes: 30 });
  assert.equal(countdownParts(target, new Date('2026-12-01T00:00:01Z')), null);
});

test('one ticker: repeated start() never multiplies timers; stop() clears', () => {
  const active = new Set(); let next = 0;
  const t = createTicker(() => {}, { setIntervalImpl: () => { const id = ++next; active.add(id); return id; }, clearIntervalImpl: (id) => active.delete(id) });
  for (let i = 0; i < 10; i++) t.start();
  assert.equal(active.size, 1);
  t.stop();
  assert.equal(active.size, 0);
  assert.equal(t.running, false);
});

test('an ongoing event whose registration deadline passed is "registration closed", not "finished"', () => {
  const e = ev({ start: '2026-12-05', end: '2026-12-07', registrationDeadline: '2026-12-01', source: 'https://example.org', lastChecked: '2026-11-15' });
  const during = new Date('2026-12-06T15:00:00Z');
  assert.equal(eventStatus(e, during), 'ongoing');
  assert.equal(registrationState(e, during), 'registration-closed');
  assert.equal(registrationState(e, new Date('2026-12-08T12:00:00Z')), 'event-finished');
  assert.equal(registrationState(ev({ registrationDeadline: '2026-11-01' }), new Date('2026-11-20T12:00:00Z')), 'registration-closed');
});

test('the timer keeps running while only ongoing events remain, and stops once all are past', () => {
  const e = ev({ start: '2026-12-05', end: '2026-12-06' });
  assert.equal(needsTicking([e], new Date('2026-12-04T12:00:00Z')), true);   // upcoming
  assert.equal(needsTicking([e], new Date('2026-12-06T12:00:00Z')), true);   // ongoing only
  assert.equal(needsTicking([e], new Date('2026-12-08T12:00:00Z')), false);  // past
  assert.equal(needsTicking(data.events, REVIEW_DATE), true);
});

test('only real calendar dates are accepted everywhere', () => {
  for (const good of ['2026-02-28', '2028-02-29', '2026-12-31']) assert.equal(isCalendarDate(good), true, good);
  for (const bad of ['2026-02-30', '2027-02-29', '2026-13-01', '2026-00-10', '2026-1-1', '26-01-01', '', null, 20260101]) {
    assert.equal(isCalendarDate(bad), false, String(bad));
  }
  assert.match(eventRecordProblem(ev({ start: '2026-02-30', end: '2026-03-01' })), /real dates/);
  assert.match(eventRecordProblem(ev({ registrationDeadline: '2026-11-31' })), /registrationDeadline/);
  assert.match(eventRecordProblem(ev({ source: 'https://example.org', lastChecked: '2026-99-01' })), /lastChecked/);
  assert.match(eventRecordProblem(ev({ registrationDeadline: '2027-01-01' })), /after the event ends/);
  assert.match(eventRecordProblem(ev({ timezone: 'Mars/Olympus' })), /timezone/);
  assert.match(validateEvents({ lastReviewed: '2026-11-31', events: [] }), /lastReviewed/);
  assert.match(validateEvents({ lastReviewed: '15/11/2026', events: [] }), /lastReviewed/);
  assert.equal(validateEvents({ lastReviewed: '2026-11-15', events: [] }), null);
});

test('an ATA regional shows one class: title, class badge, notes and event link agree',()=>{
 const regionals=data.events.filter(e=>e.organization==='ATA'&&/\bClass [ABC]\b/.test(e.name));
 assert.ok(regionals.length>50);
 for(const e of regionals){
  const c=e.name.match(/\bClass ([ABC])\b/)[1];
  assert.equal(e.organiserClass,`Class ${c}`,e.id);
  assert.match(e.notes,new RegExp(`^ATA Class ${c}\\.`),e.id);
  const linked=e.eventUrl.match(/\/class-([abc])\//);
  if(linked)assert.equal(linked[1].toUpperCase(),c,e.id);
  assert.equal(e.major,false,e.id);assert.equal(e.kind,'Tournament',e.id);
 }
});
test('every ATA Class C listing says who can enter, as its event page does; no other listing does',()=>{
 const classC=data.events.filter(e=>e.organization==='ATA'&&e.organiserClass==='Class C');assert.ok(classC.length>=30);
 for(const e of classC){assert.match(entryNote(e),/students can compete only if their school’s owner is hosting or co-hosting it/,e.id);assert.doesNotMatch(otherNotes(e),/^ATA Class C/,`${e.id}: not said twice`);assert.ok(e.notes.endsWith(otherNotes(e)),`${e.id}: the rest of its notes is kept`);}
 for(const e of data.events)if(!classC.includes(e)){assert.equal(entryNote(e),'',e.id);assert.equal(otherNotes(e),e.notes||'',e.id);}
 assert.equal(entryNote({...classC[0],organization:'AAU'}),'','another organization’s Class C is not ATA’s');
});
test('ATA class tiers are kept separate from a national or international level',()=>{
 for(const e of data.events.filter(e=>e.organization==='ATA'&&e.organiserClass&&!/national|world|state|district/i.test(e.name)))assert.equal(e.level,'unspecified',e.id);
});


test('event search matches separate words, accents, country aliases and visible discipline labels',()=>{
 for(const q of ['patterns','tul','traditional forms','Songahm forms'])assert.ok(matchesEventQuery(ev({style:'ata',eventTypes:['sparring','patterns']}),q),q);
 const fixture=ev({name:'National Open',location:'São Paulo',country:'Brazil',countryCode:'BR',eventTypes:['patterns']});
 assert.equal(filterEvents([fixture],{q:'Paulo Sao'},REVIEW_DATE).length,1);
 assert.equal(filterEvents([fixture],{q:'tul'},REVIEW_DATE).length,1);
 assert.equal(filterEvents([fixture],{q:'missing word'},REVIEW_DATE).length,0);
 const usa=ev({countryCode:'US'});assert.equal(filterEvents([usa],{q:'USA'},REVIEW_DATE).length,1);
 assert.equal(filterEvents([ev({country:'Australia',countryCode:'AU',location:'Sydney'})],{q:'US'},REVIEW_DATE).length,0);
 assert.equal(filterEvents([ev({country:'United Kingdom',countryCode:'GB'})],{q:'UK'},REVIEW_DATE).length,1);
});
test('a US state or Canadian province is found by its name, and its neighbors are not',()=>{
 const named=data.events.filter(regionName);assert.ok(named.length>150);
 for(const e of named)assert.ok(matchesEventQuery(e,regionName(e)),`${e.id}: ${regionName(e)}`);
 const at=(place,countryCode='US',country='United States')=>q=>matchesEventQuery(ev({location:`${place}, ${country}`,countryCode,country,region:'North America'}),q);
 for(const [place,yes,no] of [
  ['Allen, TX',['Texas','texas','Allen Texas','TX','tex'],['California','Tennessee']],
  ['Arena, San Diego, CA',['California','calif','San Diego, California'],['Texas']],
  ['Raleigh, NC',['North Carolina','carolina','raleigh north carolina','north c'],['South Carolina','North Dakota']],
  ['Columbia, SC',['South Carolina','Carolina','south car'],['North Carolina','British Columbia','District of Columbia','South America','south africa']],
  ['Morgantown, WV',['West Virginia'],['Virginia','Virginia Beach']],
  ['Richmond, VA',['Virginia'],['West Virginia']],
  ['Little Rock, AR',['Arkansas'],['Kansas','kansas']],
  ['West Point, VA',['Virginia','West Point'],['West Virginia']],
  ['Columbus, IN',['Indiana','Indian'],['India']],
  ['Santa Fe, NM',['New Mexico','new mex'],['Mexico']],
  ['Washington, DC',['District of Columbia','Washington DC','Washington'],['Columbia Missouri']],
 ]){for(const q of yes)assert.ok(at(place)(q),`${place} ← ${q}`);for(const q of no)assert.ok(!at(place)(q),`${place} is not ${q}`);}
 const langley=at('Langley, BC','CA','Canada');assert.ok(at('Montréal, QC','CA','Canada')('Québec'));
 for(const q of ['British Columbia','british col','Columbia'])assert.ok(langley(q),q);for(const q of ['British','British Taekwondo'])assert.ok(!langley(q),`${q}: Great Britain`);
 const titled=(name,place)=>q=>matchesEventQuery(ev({name,location:`${place}, United States`,countryCode:'US',country:'United States',region:'North America'}),q);   // the longer name in a title is not the shorter one
 assert.ok(!titled('Indiana State Championship','Columbus, IN')('India'));assert.ok(!titled('Arkansas State Championship','Little Rock, AR')('Kansas'));
 assert.ok(!titled('West Virginia State Championship','Charleston, WV')('Virginia'));assert.ok(titled('Kansas City Open','Kansas City, MO')('Kansas'),'a place that has the name');
 assert.ok(!at('Darlington, WA','AU','Australia')('Washington'),'Western Australia');assert.equal(regionName({location:'Darlington, WA, Australia',countryCode:'AU'}),'');
 assert.equal(regionName({location:'Las Vegas, United States',countryCode:'US'}),'');assert.equal(regionName({countryCode:'US'}),'');
});

test('every state, DC, Puerto Rico, province and territory is found by its own name and by no other, wherever its code ends the place',()=>{
 const US='AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming|DC District of Columbia|PR Puerto Rico';
 const CA='AB Alberta|BC British Columbia|MB Manitoba|NB New Brunswick|NL Newfoundland and Labrador|NS Nova Scotia|NT Northwest Territories|NU Nunavut|ON Ontario|PE Prince Edward Island|QC Quebec|SK Saskatchewan|YT Yukon';
 const places=[['US','United States',US],['CA','Canada',CA]].flatMap(([countryCode,country,list])=>list.split('|').map(s=>({code:s.slice(0,2),name:s.slice(3),countryCode,country})));assert.equal(places.length,65);
 for(const p of places)for(const location of [`Town, ${p.code}`,`Town, ${p.code}, ${p.country}`]){
  const e=ev({location,countryCode:p.countryCode,country:p.country,region:'North America'});
  assert.equal(regionName(e),p.name,location);assert.deepEqual(places.filter(o=>matchesEventQuery(e,o.name)).map(o=>o.name),[p.name],location);
 }
});
test('the first letters of a word already find something; a code or a finished short word stays itself',()=>{
 const at=(place,over={})=>q=>matchesEventQuery(ev({name:'Winter Open',location:`${place}, United States`,countryCode:'US',country:'United States',region:'North America',...over}),q);
 const texas=at('Allen, TX'),penn=at('Paoli, PA'),ohio=at('Parma, OH'),kiev=at('Lviv',{location:'Lviv, Ukraine',countryCode:'UA',country:'Ukraine',region:'Europe'});
 for(const q of ['t','te','w','op','open a','TX','tx','allen t'])assert.ok(texas(q),q);
 for(const q of ['x','xa','te ','t open','ex'])assert.ok(!texas(q),`${q}|`);assert.ok(!texas('al'),'“AL” is Alabama, not Allen');
 const inSchool=letter=>q=>matchesEventQuery(ev({name:`Charlotte ATA Class ${letter} Tournament`,location:'Charlotte, NC, United States',countryCode:'US',country:'United States',organization:'ATA'}),q);
 for(const q of ['Class C','ata class c','class c charlotte','c','cl'])assert.ok(inSchool('C')(q),q);for(const q of ['Class C','ata class c','class c charlotte'])assert.ok(!inSchool('B')(q),`${q} is not Class B`);
 assert.ok(penn('pa')&&penn('PA'));assert.ok(!ohio('pa'),'“PA” is Pennsylvania, not Parma');assert.ok(ohio('p')&&ohio('par'));
 assert.ok(!kiev('UK'),'nor is Ukraine the UK');assert.ok(kiev('ukr'));
 // A sign ends a word: “a+” is ATA's Class A+, and not every word that starts with an a.
 const ids=q=>data.events.filter(e=>matchesEventQuery(e,q)).map(e=>e.id),plus=data.events.filter(e=>/Class A\+/.test([e.organiserClass,e.notes,e.name].join(' '))).map(e=>e.id);
 assert.ok(plus.length>0);assert.deepEqual(ids('a+'),ids('a '));assert.ok(ids('a+').length*5<ids('a').length);for(const id of plus)assert.ok(ids('a+').includes(id)&&ids('ata a+').includes(id),id);
 // On the real list every first and second letter of the busiest states narrows the list instead of emptying it.
 for(const name of ['Texas','Florida','California','Virginia','New York'])for(const n of [1,2,3,4])assert.ok(data.events.some(e=>matchesEventQuery(e,name.slice(0,n))),name.slice(0,n));
});
test('initials are found with and without their full stops; an ATA class by its name',()=>{
 const at=(location,countryCode,country,name='Winter Open',over={})=>q=>matchesEventQuery(ev({name,location,countryCode,country,...over}),q);
 const london=at('London','GB','United Kingdom'),greenville=at('Greenville, SC','US','United States'),classic=at('Little Rock, AR','US','United States','ATA H.U. Lee Classic'),open=at('Reno, NV','US','United States','U.S. Open Taekwondo Championships');
 for(const q of ['U.K.','u.k','UK'])assert.ok(london(q)&&!greenville(q),q);for(const q of ['S.C.','SC','U.S.','U.S.A.'])assert.ok(greenville(q)&&!london(q),q);
 for(const q of ['H.U. Lee','H. U. Lee','h u lee','HU Lee'])assert.ok(classic(q)&&!open(q),q);for(const q of ['U.S. Open','US Open','u s open'])assert.ok(open(q)&&!classic(q),q);
 // On the real list each finds what the letters alone find.
 for(const [dotted,plain] of [['U.K.','UK'],['B.C.','BC'],['S.C.','SC'],['U.S.','US'],['U.A.E.','UAE']]){const ids=q=>data.events.filter(e=>matchesEventQuery(e,q)).map(e=>e.id);assert.ok(ids(plain).length>0);assert.deepEqual(ids(dotted),ids(plain),dotted);}
 const spring=at('Orlando, FL','US','United States','ATA Spring Nationals',{organiserClass:'Class AA'});assert.ok(spring('class aa')&&!spring('class b')&&!greenville('class aa'));
});
test('a search finds words that are still being typed, but not the middle of a state’s name',()=>{
 const e=ev({name:'World Poomsae Championships',location:'Philadelphia, PA, United States',countryCode:'US',country:'United States'});
 for(const q of ['champ','poom','philadel','penn'])assert.ok(matchesEventQuery(e,q),q);
 assert.ok(!matchesEventQuery(ev({location:'Little Rock, AR, United States',countryCode:'US',country:'United States'}),'kans'),'“kans” is not Arkansas');
 assert.match(readFileSync(new URL('../competitions.html',import.meta.url),'utf8'),/<input[^>]* id="ev-q"[^>]* placeholder="Event, city, state or country"|<input[^>]* placeholder="Event, city, state or country"[^>]* id="ev-q"/,'the box says that a state works');
});

test('plain words around a place find what the place alone finds; alone they find everything, or the tournaments',()=>{
 const ids=q=>data.events.filter(e=>matchesEventQuery(e,q)).map(e=>e.id),same=(a,b)=>assert.deepEqual(ids(a),ids(b),`“${a}” finds what “${b}” finds`);
 for(const place of ['Texas','Florida','Vancouver','South Korea','New York','TX']){
  assert.ok(ids(place).length>0,place);
  for(const q of [`${place} tournaments`,`events in ${place}`,`tournaments near ${place}`,`taekwondo competition in ${place}`,`the taekwon-do tournament in ${place}`,`${place} event`])same(q,place);
 }
 same('next tournament in Texas','Texas');same('upcoming AAU events','AAU');same('coming events in Florida','Florida');assert.equal(ids('upcoming events').length,data.events.length);
 for(const odd of ['constructor','toString','hasOwnProperty','__proto__'])assert.equal(ids(odd).length,0,`“${odd}” is an ordinary word`);
 same('sparring tournaments in Texas','sparring Texas');same('Class C tournaments in Texas','Class C Texas');
 for(const typed of ['Texas t','Texas tou','Texas eve','Texas co'])same(typed,'Texas');   // on the way to “tournaments”, “events”, “competition”
 assert.equal(ids('events').length,data.events.length);assert.equal(ids('taekwondo events in').length,data.events.length,'a place is about to follow');
 same('tournaments','tournament');assert.ok(ids('tournament').length<data.events.length);
 // Many write it as three words.
 for(const three of ['Tae Kwon Do','tae-kwon-do','Taekwon-Do','tae kwondo'])for(const [q,plain] of [[`${three} tournaments in Texas`,'Texas'],[`${three} Florida`,'Florida'],[`Florida ${three}`,'Florida'],[three,'taekwondo'],[`American ${three} Association`,'American Taekwondo Association'],[`International ${three} Federation`,'International Taekwondo Federation']]){assert.ok(ids(q).length>0,q);same(q,plain);}
 for(const typed of ['Texas tae','Texas tae kwon','Texas tae kwon d'])same(typed,'Texas');
 // “in” is also Indiana's code: alone, or behind a place.
 const at=place=>q=>matchesEventQuery(ev({name:'Winter Open',location:`${place}, United States`,countryCode:'US',country:'United States'}),q);
 assert.ok(at('Columbus, IN')('Columbus, IN')&&!at('Columbus, OH')('Columbus, IN'));assert.ok(at('Gary, IN')('in')&&!at('Allen, TX')('in'));
 for(const q of ['Simpsonville, South C','Simpsonville, South Car','events in south car'])assert.ok(at('Simpsonville, SC')(q)&&!at('Sioux Falls, SD')(q),q);
 assert.ok(!at('Simpsonville, SC')('South America'));
});
test('an organization is found by its full name, and the words of its name do not find all of its events',()=>{
 const orgs=q=>[...new Set(data.events.filter(e=>matchesEventQuery(e,q)).map(e=>e.organization.split(' ')[0]))].sort(),all=org=>data.events.filter(e=>e.organization.split(' ')[0]===org).length,count=q=>data.events.filter(e=>matchesEventQuery(e,q)).length;
 for(const [name,org] of [['American Taekwondo Association','ATA'],['american taekwondo asso','ATA'],['World Taekwondo Federation','WT'],['WTF','WT'],['World Taekwondo','WT'],['USA Taekwondo','USATKD'],['Amateur Athletic Union','AAU'],['American Taekwondo United','ATU'],
  ['Pan American Taekwondo Union','PATU'],['European Taekwondo Union','ETU'],['International Taekwon-Do Federation','ITF'],['International Taekwondo Federation','ITF'],['National Collegiate Taekwondo Association','NCTA'],['United States Chung Do Kwan Association','USCDKA']]){
  assert.deepEqual(orgs(name),[org],name);assert.equal(count(name),all(org),`${name}: all of them`);
 }
 const texas=data.events.filter(e=>e.organization==='ATA'&&regionName(e)==='Texas').length;assert.ok(texas>0);assert.equal(count('American Taekwondo Association tournaments in Texas'),texas);
 // “Tournaments” behind the full name says as little as behind the initials.
 for(const name of ['USA Taekwondo','American Taekwondo United','Pan American Taekwondo Union','Amateur Athletic Union','International Taekwondo Federation','World Taekwondo Federation','World Taekwondo','American Tae Kwon Do Association'])
  for(const q of [`${name} tournaments`,`${name} tournament`,`${name} events`,`tournaments ${name}`,`${name} tourn`,`${name} events in`])if(name!=='World Taekwondo'||!/tourn$/.test(q)){assert.deepEqual(orgs(q),orgs(name),q);assert.equal(count(q),count(name),q);}
 const club=place=>ev({organization:'AAU',location:`${place}, United States`,countryCode:'US',country:'United States'});
 assert.ok(matchesEventQuery(club('Columbus, IN'),'Amateur Athletic Union Columbus, IN')&&!matchesEventQuery(club('Columbus, OH'),'Amateur Athletic Union Columbus, IN'),'“in” behind a city is Indiana');
 assert.ok(!orgs('american').includes('ATA'));assert.ok(count('world championships')<all('WT')/2);assert.ok(count('world taekwondo championships')<all('WT')/2);
});
test('“womens” finds the women’s events, with either apostrophe; so do other possessives and the plural of a kind',()=>{
 const womens=ev({name:'Women’s Open'}),games=ev({name:'8th Arab Women Sports Clubs Games'}),cup=ev({name:"WT President's Cup"}),other=ev({name:'Winter Open'});
 for(const q of ['womens',"women's",'women’s','Womens Open'])assert.ok(matchesEventQuery(womens,q)&&!matchesEventQuery(other,q),q);assert.ok(matchesEventQuery(games,'womens'));
 for(const q of ['presidents cup',"president's cup",'president cup'])assert.ok(matchesEventQuery(cup,q),q);
 assert.ok(matchesEventQuery(ev({location:"St. John's, NL, Canada"}),"St. John's")&&matchesEventQuery(ev({location:"St. John's, NL, Canada"}),'st johns'));
 assert.ok(matchesEventQuery(ev({kind:'Camp'}),'camps')&&!matchesEventQuery(ev({kind:'Course'}),'camps'));
 assert.ok(data.events.some(e=>matchesEventQuery(e,'womens')));
});
test('“nationals”, “worlds” and “Junior Olympics” find the championships people call so, by their names and not their level',()=>{
 const names=q=>data.events.filter(e=>matchesEventQuery(e,q)).map(e=>e.name);
 for(const [q,name] of [['aau nationals',/^AAU Taekwondo National Championships$/],['usatkd nationals',/^U\.S\. National (?:Taekwondo )?Championships$/],['usa taekwondo nationals',/^U\.S\. National (?:Taekwondo )?Championships$/],['atu nationals',/^ATU National Championships$/],['aau junior olympics',/Junior Olympic/],['ata worlds',/^ATA World Championships/]]){
  assert.ok(names(q).length>0,q);for(const n of names(q))assert.match(n,name,q);
 }
 const named=(name,q)=>matchesEventQuery(ev({name,level:'national'}),q);
 assert.ok(named('ATA Spring Nationals','nationals'));for(const name of ['State Championship and National Qualifier','International Open Championships','National Team Camp','Winter Open'])assert.ok(!named(name,'nationals'),name);
 assert.ok(named('Heraklion 2027 World Taekwondo Cadet Championships','worlds'));for(const name of ['World Taekwondo World Cup Team Championships Final','World Taekwondo Grand Prix','European Championships'])assert.ok(!named(name,'worlds'),name);
});
test('a month or a year in the search finds the events that have a day in it, also beside a place',()=>{
 const found=q=>data.events.filter(e=>matchesEventQuery(e,q)),march=data.events.filter(e=>overlapsMonth(e,'2027-03'));assert.ok(march.length>5);
 for(const q of ['march 2027','tournaments in March 2027','mar 2027'])for(const e of march)assert.ok(found(q).includes(e),`${q}: ${e.id}`);
 assert.deepEqual(found('events in march 2027'),march);
 const florida=data.events.filter(e=>regionName(e)==='Florida'&&['2026-03','2027-03'].some(month=>overlapsMonth(e,month)));assert.ok(florida.length>0);assert.deepEqual(found('florida in march'),florida);
 const over=ev({name:'Winter Open',start:'2026-12-30',end:'2027-01-02'});for(const q of ['december','January','dec 2026','jan 2027','2026','2027'])assert.ok(matchesEventQuery(over,q),q);for(const q of ['february','november','2028','ja'])assert.ok(!matchesEventQuery(over,q),q);
 const open=ev({name:'Winter Open',year:2027,start:null,end:null,dateStatus:'tba'});assert.ok(matchesEventQuery(open,'2027')&&!matchesEventQuery(open,'march'));
});
test('“near me” is no place: it does not find Montenegro (ME), and beside other words it is left out',()=>{
 const found=q=>data.events.filter(e=>matchesEventQuery(e,q));
 for(const q of ['near me','tournaments near me','Taekwondo near me','tae kwon do events around me','tournaments nearby']){assert.ok(asksNearby(q),q);assert.equal(found(q).length,0,q);}
 for(const [q,plain] of [['ATA tournaments near me','ATA'],['tournaments near me in Texas','Texas'],['sparring near me','sparring']]){assert.ok(found(q).length>0,q);assert.deepEqual(found(q),found(plain),q);}
 for(const q of ['me','near Melbourne','Portland, ME',''])assert.ok(!asksNearby(q),q);assert.ok(found('me').some(e=>e.countryCode==='ME'));
});
test('the page of a finished ATA event is gone, so nothing leads there; every other event keeps its page',()=>{
 const ata=ev({organization:'ATA',eventUrl:'https://example.org/event',source:'https://example.org/schedule'}),before=new Date('2026-12-06T12:00:00Z'),after=new Date('2026-12-08T12:00:00Z');
 assert.equal(eventPage(ata,before),ata.eventUrl);assert.equal(eventPage(ata,after),null);assert.equal(eventPage({...ata,organization:'AAU'},after),ata.eventUrl);assert.equal(eventPage({...ata,eventUrl:null},before),ata.source);assert.equal(eventPage(ev(),before),null);
 for(const e of data.events.filter(e=>e.organization==='ATA'))assert.notEqual(e.source,e.eventUrl,`${e.id}: its calendar stays as a link when its own page is gone`);
});
test('a state narrows its country, and is counted, remembered and let go of with it',()=>{
 const statuses=eventStatuses(data.events,REVIEW_DATE),us={status:'all',country:'United States'},find=f=>filterEvents(data.events,f,REVIEW_DATE,statuses);
 const counts=eventFacetCounts(data.events,us,'state',REVIEW_DATE,statuses);assert.equal(counts.all,find(us).length);assert.ok(counts.Texas>1&&!('' in counts));
 for(const [state,count] of Object.entries(counts))if(state!=='all'){const list=find({...us,state});assert.equal(list.length,count,state);for(const e of list)assert.equal(regionName(e),state);}
 assert.equal(eventFacetCounts(data.events,{...us,year:'2027'},'state',REVIEW_DATE,statuses).Texas,find({...us,year:'2027',state:'Texas'}).length,'the other choices count too');
 // Another country lets go of the state, so the countries are counted without it; everything else is counted within it.
 const texas={...us,state:'Texas'};assert.deepEqual(eventFacetCounts(data.events,texas,'country',REVIEW_DATE,statuses),eventFacetCounts(data.events,{status:'all'},'country',REVIEW_DATE,statuses));
 assert.equal(eventFacetCounts(data.events,texas,'organization',REVIEW_DATE,statuses).ATA,find({...texas,organization:'ATA'}).length);
 const from=q=>eventFiltersFromParams(q,data.events);
 assert.equal(from('?country=United+States&state=Texas').state,'Texas');assert.equal(from('?country=Canada&state=British+Columbia').state,'British Columbia');assert.equal(eventFiltersToParams(from('?country=United+States&state=Texas')).toString(),'country=United+States&state=Texas');
 for(const q of ['?state=Texas','?country=Canada&state=Texas','?country=Italy&state=Texas','?country=United+States&state=Atlantis','?country=United+States&state='])assert.equal(from(q).state,'all',q);
});
test('event facet counts keep every other filter and match the resulting event list',()=>{
 const state={status:'all',country:'United States',year:'2026'},statuses=eventStatuses(data.events,REVIEW_DATE);
 for(const facet of ['country','organization','year','type','style','region','level','kind','status']) {
  const counts=eventFacetCounts(data.events,state,facet,REVIEW_DATE,statuses);
  for(const [value,count]of Object.entries(counts)) {
   if(value==='all'&&facet==='type')continue;
   assert.equal(filterEvents(data.events,{...state,[facet]:value},REVIEW_DATE,statuses).length,count,`${facet}:${value}`);
  }
 }
});
test('event filters reject malformed URL values and round-trip valid selections',()=>{
 const state=eventFiltersFromParams('?status=all&country=United+States&organization=AAU&year=2027&major=1&q=National',data.events);
 assert.equal(state.country,'United States');assert.equal(state.status,'all');assert.equal(state.major,true);
 assert.deepEqual(eventFiltersFromParams(eventFiltersToParams(state),data.events),state);
 assert.equal(eventFiltersToParams({...DEFAULT_FILTERS,q:'   '}).toString(),'','spaces are no search');assert.equal(eventFiltersToParams({...DEFAULT_FILTERS,q:'te '}).toString(),'q=te+','but one after a short word means that it is finished');
 const invalid=eventFiltersFromParams('?month=2026-99&status=bogus&country=bogus&year=9999&major=false',data.events);
 assert.equal(invalid.month,'');assert.equal(invalid.status,'upcoming');assert.equal(invalid.country,'all');assert.equal(invalid.year,'all');assert.equal(invalid.major,false);
});
test('all dates: what is still to come stands first, soonest first; then what is over, newest first',()=>{
 const on=(id,start,end=start,over={})=>ev({id,start,end,year:Number(start.slice(0,4)),...over}),now=new Date('2026-06-10T12:00:00Z');
 const list=[on('past-old','2026-01-10'),on('tba','2027-01-01','2027-01-01',{start:null,end:null,dateStatus:'tba',year:2027}),on('later','2027-03-01'),on('called-off-later','2026-07-01','2026-07-01',{status:'cancelled'}),on('past-new','2026-05-20'),
  on('called-off-before','2026-03-01','2026-03-01',{status:'cancelled'}),on('soon','2026-06-20'),on('now','2026-06-09','2026-06-11'),on('put-off','2026-04-01','2026-04-01',{status:'postponed'})];
 const ids=f=>filterEvents(list,f,now).map(e=>e.id);
 assert.deepEqual(ids({status:'all'}),['now','soon','called-off-later','later','tba','past-new','put-off','called-off-before','past-old']);
 assert.deepEqual(ids({}),['now','soon','later','tba']);assert.deepEqual(ids({status:'past'}),['past-new','past-old']);
 // The same on the real list: no finished event stands before one that is still to come.
 const all=filterEvents(data.events,{status:'all'},REVIEW_DATE),over=all.map(e=>eventStatus(e,REVIEW_DATE)==='past');
 assert.equal(all.length,data.events.length);assert.ok(over.includes(true)&&over.includes(false));assert.ok(!over.slice(over.indexOf(true)).includes(false));
});
test('events that do not state their disciplines are counted, and shown only when asked for',()=>{
 const list=[ev({id:'has',eventTypes:['sparring','poomsae']}),ev({id:'has-not',eventTypes:['poomsae']}),ev({id:'silent',eventTypes:[]}),ev({id:'part',eventTypes:['poomsae'],eventTypesPartial:true}),ev({id:'part-has',eventTypes:['sparring'],eventTypesPartial:true}),ev({id:'elsewhere',eventTypes:[],country:'Korea'})];
 const f={status:'all',type:'sparring',country:list[0].country},ids=g=>filterEvents(list,g,REVIEW_DATE).map(e=>e.id).sort();
 assert.deepEqual(ids(f),['has','part-has']);assert.equal(unstatedCount(list,f,REVIEW_DATE),2);
 assert.deepEqual(ids({...f,unstated:true}),['has','part','part-has','silent']);assert.equal(unstatedCount(list,{...f,unstated:true},REVIEW_DATE),2,'the same number while they are shown');
 assert.equal(unstatedCount(list,{...f,type:'all'},REVIEW_DATE),0);assert.equal(ids({...f,type:'all',unstated:true}).length,5,'without a discipline it changes nothing');
 // The other counts follow: what a choice says it has is what it shows.
 const shown={status:'all',type:'sparring',unstated:true},statuses=eventStatuses(data.events,REVIEW_DATE);
 for(const facet of ['country','organization','type'])for(const [value,count] of Object.entries(eventFacetCounts(data.events,shown,facet,REVIEW_DATE,statuses)))if(facet!=='type'||value!=='all')assert.equal(filterEvents(data.events,{...shown,[facet]:value},REVIEW_DATE,statuses).length,count,`${facet}: ${value}`);
});
test('the address remembers that events without stated disciplines are included, only beside a discipline',()=>{
 const from=q=>eventFiltersFromParams(q,data.events);
 assert.equal(from('?type=sparring&unstated=1').unstated,true);assert.equal(eventFiltersToParams(from('?type=sparring&unstated=1')).toString(),'type=sparring&unstated=1');
 for(const q of ['?unstated=1','?type=bogus&unstated=1','?type=sparring&unstated=yes','?type=sparring'])assert.equal(from(q).unstated,false,q);
});
test('a record says that its disciplines are only some of them, beside those that are stated',()=>{
 // A world or continental championship is international, whichever federation holds it. (Three of ITF sport were marked national.)
 for(const e of data.events.filter(e=>e.kind==='Championship'&&/\b(?:world|european|asian|pan.?american|african|oceania)\b/i.test(e.name)))assert.equal(e.level,'international',e.name);
 for(const e of data.events)assert.equal(Boolean(e.eventTypesPartial),/(?:disciplines are not stated|program not published) yet\./.test(e.notes||''),`${e.id}: its note and its card say the same`);
 // What an event's name says, its card and the filter say too.
 for(const [type,said] of [['breaking',/\bbreaking\b/i],['special-techniques',/\bspecial techniques?\b/i],['patterns',/\bpatterns?\b|\btul\b/i],['sparring',/\bsparring\b|\bcombate\b/i],['poomsae',/\bpoomsae\b/i]]){
  const named=data.events.filter(e=>said.test(e.name));assert.ok(named.length>0,type);for(const e of named)assert.ok(e.eventTypes?.includes(type),`${e.id}: ${e.name}`);}
 for(const id of ['usatkd-florida-state-championship-2027','usatkd-american-open-east-2027','usatkd-american-open-west-2027'])assert.deepEqual(data.events.find(e=>e.id===id).eventTypes,['sparring','poomsae','patterns','para','breaking'],id);
 assert.equal(eventRecordProblem(ev({eventTypes:['sparring'],eventTypesPartial:true})),null);
 for(const bad of [{eventTypes:[],eventTypesPartial:true},{eventTypes:['sparring'],eventTypesPartial:false},{eventTypes:['sparring'],eventTypesPartial:'yes'}])assert.match(eventRecordProblem(ev(bad)),/eventTypesPartial/);
});
test('ATA disciplines are shown for the season whose rule book was read, and for no other',()=>{
 // docs/events-maintenance.md, “Disciplines”. When the next rule book is out, read it and add its season here.
 const SEASONS=[['2026-07-14','2027-04-24']],ata=data.events.filter(e=>e.organization==='ATA'),stated=ata.filter(e=>e.eventTypes?.length);
 assert.ok(stated.length>40);
 const covered=e=>SEASONS.some(([first,last])=>e.start>=first&&e.start<=last);   // ATA Euro, April 23 to 25, counts for the season it starts in, says its own page
 for(const e of stated)assert.ok(covered(e),`${e.id}: no rule book that was read covers ${e.start}`);
 for(const e of ata.filter(covered))assert.deepEqual(e.eventTypes,['sparring','patterns'],`${e.id}: the rule book has both at every tournament of its season`);
 assert.match(data.note,/For ATA tournaments that start by April 24, 2027, the disciplines come from ATA’s 2026–27 rule book/);
});
test('facet years count a cross-year event in both years and exclude undated events from months',()=>{
 const list=[ev({year:2026,start:'2026-12-30',end:'2027-01-02'}),ev({year:2027,start:null,end:null,dateStatus:'tba'})];
 const counts=eventFacetCounts(list,{status:'all'},'year',REVIEW_DATE);
 assert.equal(counts['2026'],1);assert.equal(counts['2027'],2);
 assert.equal(filterEvents(list,{status:'all',month:'2027-01'},REVIEW_DATE).length,1);
});

test('the 2027 ATU National Championships uses the confirmed May dates and supports calendar downloads', async () => {
  const { canExportEvent } = await import('../js/lib/event-calendar.js');
  const atu = data.events.find((e) => e.id === 'atu-atu-national-championships-2027');
  assert.ok(atu, 'listed');
  assert.equal(eventRecordProblem(atu), null);
  assert.deepEqual([atu.dateStatus, atu.start, atu.end, atu.year], ['confirmed', '2027-05-28', '2027-05-29', 2027]);
  assert.equal(eventStatus(atu, REVIEW_DATE), 'upcoming');
  assert.equal(canExportEvent(atu), true, 'confirmed dates can be downloaded');
  assert.equal(new URL(atu.source).hostname, 'www.joinatu.com');
  assert.match(atu.location, /Gas South Convention Center/);
  assert.match(atu.notes, /May 28–29, 2027/);
  assert.deepEqual(atu.eventTypes, ['poomsae', 'sparring', 'breaking']);
  const found = (f) => filterEvents(data.events, f, REVIEW_DATE).some((e) => e.id === atu.id);
  assert.ok(found({ organization: 'ATU', year: '2027' }), 'in the default upcoming view for ATU 2027');
  assert.ok(!found({ status: 'announced', organization: 'ATU' }), 'removed from Dates TBA');
  assert.ok(found({ q: 'duluth ATU' }), 'searchable by place and organizer');
  assert.ok(found({ major: true, organization: 'ATU', year: '2027' }), 'flagged as a major championship');
  assert.ok(found({ month: '2027-05' }), 'listed in May');
});

test('the 2026 ATU record keeps its dates and no longer says no 2027 edition was announced; the coverage note counts the listings', () => {
  const atu2026 = data.events.find((e) => e.id === 'atu-atu-national-championships-2026');
  assert.deepEqual([atu2026.start, atu2026.end], ['2026-05-22', '2026-05-23']);
  assert.doesNotMatch(atu2026.notes, /No official 2027/);
  assert.equal(Number(data.note.match(/^(\d+) listings/)[1]), data.events.length, 'the coverage note’s count matches the data');
});

test('2027 cross-listed U.S. Open appears once and links to both organizers', () => {
  const opens = data.events.filter(e => e.year === 2027 && /U\.?S\.? Open/i.test(e.name) && e.countryCode === 'US');
  assert.equal(opens.length, 1);
  const [open] = opens;
  assert.equal(new URL(open.eventUrl).hostname, 'www.usatkd.org');
  assert.equal(new URL(open.source).hostname, 'www.worldtaekwondo.org');
  assert.equal(open.timezone, 'America/Los_Angeles');
  assert.equal(open.registrationDeadline, '2027-02-25');
});

test('the 2027 Riyadh Games window does not imply confirmed taekwondo dates', async () => {
  const { canExportEvent } = await import('../js/lib/event-calendar.js');
  const ev = data.events.find(e => e.id === 'wt-2027-27309');
  assert.deepEqual([ev.dateStatus, ev.start, ev.end], ['tba', null, null]);
  assert.equal(canExportEvent(ev), false);
  assert.equal(overlapsMonth(ev, '2027-03'), false);
});

test('every place in the United States and Canada that names a city names its state or province',()=>{
 for(const e of data.events.filter(e=>['US','CA'].includes(e.countryCode)&&!/^To be announced/.test(e.location)))assert.ok(regionName(e),`${e.id}: ${e.location} – write it like “Las Vegas, NV, United States”`);
});
test('ITF Vienna’s calendar names no disciplines, so its listings have only what their own name or a source that was read says',()=>{
 // docs/events-maintenance.md, “Disciplines”. A listing whose invitation was read is added here, with what the invitation is.
 const READ={'itfv-13202':'the invitation (PDF) on its event page: tul and sparring, individual and team','itfv-13961':'the invitation (PDF) on its event page: individual patterns and sparring'},SAID={patterns:/\bpatterns?\b|\btul\b/i,sparring:/\bsparring\b|\bcombate\b/i,breaking:/\bbreaking\b/i,'special-techniques':/\bspecial techniques?\b/i};
 for(const e of data.events.filter(e=>e.organization==='ITF (Vienna)'&&!READ[e.id]))for(const type of e.eventTypes)assert.match(e.name,SAID[type]||/$^/,`${e.id}: where does “${type}” come from?`);
 // Its “ITF A Class” is international, whatever the country.
 for(const id of ['itfv-13202','itfv-13142','itfv-13040','itfv-12440'])assert.equal(data.events.find(e=>e.id===id).level,'international',id);
});

/** Pairs of listings that look like one event in two calendars: the same country and city, days in common, the same words in the name
 *  once the year, the place and the words of every name are left out. A para event beside the others is a listing of its own
 *  (WT keeps them in a calendar of their own, typeCd=PT). */
function likelyDoubles(events){
 const plain=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(),COMMON=/^(?:\d+(?:st|nd|rd|th)?|20\d\d|taekwondo|taekwon|do|international|tournament|championships?|the|of|and|in|wt|itf|ata|aau|usatkd|g\d)$/;
 const words=e=>new Set(plain(e.name).split(' ').filter(w=>!COMMON.test(w))),city=e=>plain(e.location.replace(/^To be announced.*/i,'').split(', ').slice(e.location.split(', ').length>3?1:0)[0]);
 const para=e=>/\bpara\b/i.test(e.name)||/typeCd=PT/.test(e.eventUrl||''),open=e=>e.start&&city(e)&&!['cancelled','postponed'].includes(e.status);
 const alike=(a,b)=>{const [x,y]=[words(a),words(b)],both=[...x].filter(w=>y.has(w)).length;return x.size&&y.size?both/Math.min(x.size,y.size)>=.67:plain(a.name)===plain(b.name);};
 return events.flatMap((a,i)=>open(a)?events.slice(i+1).filter(b=>open(b)&&a.countryCode===b.countryCode&&city(a)===city(b)&&a.start<=b.end&&b.start<=a.end&&para(a)===para(b)&&alike(a,b)).map(b=>[a.id,b.id]):[]);
}
test('no event stands in the list twice, once from each of two calendars',()=>{
 const canada=ev({id:'organizer',name:'Canada Open',location:'Vancouver, BC, Canada',countryCode:'CA',start:'2027-03-05',end:'2027-03-07'}),wt={...canada,id:'wt',name:'2027 Canada Open',location:'Vancouver, Canada'};
 assert.deepEqual(likelyDoubles([canada,wt]),[['organizer','wt']]);
 for(const other of [{start:'2027-03-08',end:'2027-03-09'},{location:'Calgary, AB, Canada'},{name:'2027 Canada Open Para Taekwondo'},{name:'Kukkiwon Course'},{status:'cancelled'}])assert.deepEqual(likelyDoubles([canada,{...wt,...other}]),[],JSON.stringify(other));
 // docs/events-maintenance.md says what to do with a pair. Two that were looked at and are separate events are added here.
 const SEPARATE=[];
 assert.deepEqual(likelyDoubles(data.events.filter(e=>!e.end||e.end>='2026-12-23')).filter(pair=>!SEPARATE.includes(pair.join(' '))),[]);
});
test('the 2027 Canada Open appears once, with the facts and the links of both calendars',()=>{
 const [open,...more]=data.events.filter(e=>e.year===2027&&/Canada Open/.test(e.name));assert.equal(more.length,0);
 assert.equal(open.organization,'Taekwondo Canada');assert.equal(new URL(open.eventUrl).hostname,'taekwondo-canada.com');assert.match(open.source,/worldtaekwondo\.org\/.*detailsKey=27539/);assert.equal(regionName(open),'British Columbia');assert.equal(open.registrationDeadline,'2027-02-14');
});
test('facts corrected from the organizers’ own pages on December 23, 2026 stay corrected',()=>{
 // The sources are in docs/events-maintenance.md under that date. A later change by an organizer changes them here too.
 const get=id=>data.events.find(e=>e.id===id);
 for(const id of ['itfs-iic-kingston-jamaica-july-2027','itfs-central-american-caribbean-ultimate-taekwon-do-championship-2027']){const e=get(id);assert.equal(e.location,'Kingston, Jamaica');assert.equal(e.countryCode,'JM');assert.equal(e.timezone,'America/Jamaica');}
 const virtus=get('wt-2027-27414');assert.equal(virtus.name,'2027 Virtus Asia-Oceania Games');for(const link of [virtus.eventUrl,virtus.source])assert.equal(new URL(link).hostname,'virtus.sport');assert.equal(virtus.organization,'Virtus','World Taekwondo no longer lists it');assert.ok(matchesEventQuery(virtus,'virtus')&&!matchesEventQuery(virtus,'World Taekwondo'));
 assert.deepEqual([...get('itfu-lanzarote-worlds-2027').eventTypes].sort(),['breaking','patterns','sparring','special-techniques']);
});
