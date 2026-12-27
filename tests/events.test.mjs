import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  zonedToUtc, eventStatus, registrationState, filterEvents, overlapsMonth, currentMonth, countdownParts, createTicker, eventRecordProblem,
  needsTicking, isCalendarDate, eventFacetCounts, eventStatuses, eventFiltersFromParams, eventFiltersToParams, DEFAULT_FILTERS,
  matchesEventQuery,daysInWords, asksNearby, regionName, entryNote, otherNotes, unstatedCount, missedBy, withoutMissed, asksLocal, eventPage, cheapestUntil, linkName, disciplinesTitle,
} from '../js/lib/events.js';
import { validateEvents } from '../js/lib/events.js';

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
test('every ATA listing says who can enter, Class C as its event page does, the others as the tournament rules do; no other organization’s listing does',()=>{
 const classC=data.events.filter(e=>e.organization==='ATA'&&e.organiserClass==='Class C');assert.ok(classC.length>=30);
 for(const e of classC){assert.match(entryNote(e),/students can compete only if their school’s owner is hosting or co-hosting it/,e.id);assert.doesNotMatch(otherNotes(e),/^ATA Class C/,`${e.id}: not said twice`);assert.ok(e.notes.endsWith(otherNotes(e)),`${e.id}: the rest of its notes is kept`);}
 for(const e of data.events)if(!classC.includes(e)){
  if(e.organization!=='ATA'){assert.equal(entryNote(e),'',e.id);if(!/disagree|conflict/i.test(e.notes))assert.equal(otherNotes(e),e.notes||'',e.id);continue;}
  const says={'Class A':'Class A is a regional tournament, usually a larger one, only for students of ATA schools.','Class B':'Class B is a regional tournament, only for students of ATA schools.'};
  assert.equal(entryNote(e),says[e.organiserClass]||'Only for students of ATA schools.',e.id);assert.doesNotMatch(otherNotes(e),/^ATA Class/,`${e.id}: not said twice`);if(!/unresolved/.test(e.notes))assert.ok((e.notes||'').endsWith(otherNotes(e)),e.id);
 }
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
test('three letters are the beginning of a word: ATA is not inside Qatar or Ulaanbaatar',()=>{
 const at=(name,location,over={})=>q=>matchesEventQuery(ev({name,location,...over}),q);
 for(const place of [at('7th Qatar Open','Doha, Qatar',{countryCode:'QA',country:'Qatar'}),at('Ulaanbaatar Open','Ulaanbaatar, Mongolia',{countryCode:'MN',country:'Mongolia'})])assert.ok(!place('ata'));
 const ata=at('ATA Class B Tournament','Lincoln, NE, United States',{style:'ata',organization:'ATA'});assert.ok(ata('ata')&&ata('ATA lin')&&!ata('atu')&&!ata('lnc'));
 const cup=at('Balkan Cup','Zrenjanin, Serbia',{countryCode:'RS',country:'Serbia'});assert.ok(cup('cup')&&cup('zre')&&cup('bal')&&cup('renj')&&!cup('jan'));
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
 assert.match(readFileSync(new URL('../competitions.html',import.meta.url),'utf8'),/<input[^>]* id="ev-q"[^>]* placeholder="Event, place, month"|<input[^>]* placeholder="Event, place, month"[^>]* id="ev-q"/,'the box says that a place and a month work, in words that fit on the smallest phone');
 // And a month does, in the whole list and in that of one country.
 const now=new Date('2026-12-26T12:00:00Z'),within=e=>e.start<='2027-02-28'&&(e.end||e.start)>='2027-02-01',found=filters=>filterEvents(data.events,filters,now);
 for(const where of [{},{country:'United States'}]){const months=found({...where,q:'February'});assert.ok(months.length>5);assert.ok(months.every(within));assert.deepEqual(months.map(e=>e.id).sort(),found(where).filter(e=>e.start&&within(e)).map(e=>e.id).sort());}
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
test('a day in the search finds what takes place on it, however it is written and also while it is typed',()=>{
 const now=new Date(2026,11,24,12),found=q=>data.events.filter(e=>matchesEventQuery(e,q,now)),on=(...days)=>data.events.filter(e=>e.start&&days.some(day=>e.start<=day&&e.end>=day));
 const day=on('2026-03-18','2027-03-18'),in27=on('2027-03-18');assert.ok(in27.length>1&&in27.some(e=>e.start<'2027-03-18'),'also one that has begun before');
 for(const q of ['March 18','march 18','Mar. 18','18 March','18 mar','the 18th of March','March 18th','3/18','on March 18','tournaments on March 18','March 18, ','March 18, 20','3/18/','3/18/2'])assert.deepEqual(found(q),day,q);
 for(const q of ['March 18, 2027','18 March 2027','3/18/2027','3/18/27','18/3/2027','2027-03-18'])assert.deepEqual(found(q),in27,q);
 assert.deepEqual(found('March 17–20, 2027'),on('2027-03-17','2027-03-18','2027-03-19','2027-03-20'));
 for(const e of day)for(const q of ['March 1','3/1','18 m','18 ma'])assert.ok(found(q).includes(e),`${q} is on the way: ${e.id}`);
 assert.deepEqual(found('March 1 '),on('2026-03-01','2027-03-01'),'a space, and the day is finished');
 const usa=in27.filter(e=>e.organization==='USATKD');assert.ok(usa.length&&usa.length<in27.length);for(const q of ['USATKD March 18, 2027','March 18, 2027 USATKD','usa taekwondo 3/18/2027'])assert.deepEqual(found(q),usa,q);
 const over=ev({name:'Winter Open',start:'2026-12-30',end:'2027-01-02'}),short=ev({name:'Open',start:'2027-02-28',end:'2027-03-02'});
 for(const q of ['December 31','January 1','12/31/2026','1/1/2027'])assert.ok(matchesEventQuery(over,q),q);for(const q of ['January 3','12/31/2027','December 3 '])assert.ok(!matchesEventQuery(over,q),q);
 assert.ok(!matchesEventQuery(short,'February 30'),'no such day');assert.ok(!matchesEventQuery(ev({start:null,end:null,year:2027,dateStatus:'tba'}),'March 18'));
});
test('several days, a span over two months and the name of a weekday are read, and the line says what was read',()=>{
 const now=new Date(2026,11,24,12),found=q=>data.events.filter(e=>matchesEventQuery(e,q,now)),within=(...spans)=>data.events.filter(e=>e.start&&spans.some(([from,to=from])=>e.start<=to&&e.end>=from));
 const turn=within(['2026-02-27','2026-03-01'],['2027-02-27','2027-03-01']),turn27=within(['2027-02-27','2027-03-01']),both=within(['2026-03-18'],['2026-03-19'],['2027-03-18'],['2027-03-19']),span=within(['2026-03-18','2026-03-20'],['2027-03-18','2027-03-20']),day=within(['2026-03-20'],['2027-03-20']);
 assert.ok(turn27.length>1&&both.length>1&&day.length>1);
 for(const [list,words,...asked] of [
  [turn,'from February 27 to March 1','February 27 to March 1','Feb 27 - Mar 1','Feb 27–Mar 1','2/27-3/1','27 February to 1 March','from February 27th through March 1st'],
  [turn27,'from February 27 to March 1, 2027','February 27 to March 1, 2027','February 27, 2027 to March 1','2027-02-27 to 2027-03-01'],
  [both,'on March 18 or 19','March 18, 19','March 18 and 19','18 and 19 March','March 18th, 19th','March 18/19'],
  [span,'from March 18 to 20','3/18-3/20','3/18-20','March 18 to 20','Thu March 18 - Sat March 20'],
  [day,'on March 20','Saturday, March 20','Sat March 20','March 20 (Saturday)','Saturday, 20 March'],
  [within(['2026-12-30','2027-01-02']),'from December 30, 2026 to January 2, 2027','Dec 30 to Jan 2, 2027','Dec 30, 2026 to Jan 2'],
  [within(['2026-05-01'],['2026-05-09'],['2027-05-01'],['2027-05-09']),'on May 1 or 9','May 1 and 9','May 1, May 9'],
 ])for(const q of asked){assert.deepEqual(found(q),list,q);assert.equal(daysInWords(q,now),`Taking place ${words}.`,q);}
 // While the second date is typed, the first one keeps its events.
 for(const q of ['March 20 t','March 20 to','March 20 to A','March 20 to April','March 20 and','March 20 -','March 20, 2'])assert.deepEqual(found(q),day,q);
 // A number of a name behind the date stays with the name.
 assert.ok(matchesEventQuery(ev({name:'12th King of Taekwon-Do',start:'2027-03-08',end:'2027-03-08'}),'March 8, 12th King',now));assert.equal(daysInWords('March 8, 12th King',now),'Taking place on March 8.');
 assert.equal(daysInWords('March 18 zzz',now,false),'','not the day finds nothing, but the rest');assert.equal(daysInWords('tournaments on March 18',now,false),'Taking place on March 18.');
});
test('the line names only days that exist',()=>{
 const now=new Date(2026,11,24,12);
 for(const [q,words] of [['February 3','Taking place on February 3.'],['April 3','Taking place on April 3 or 30.'],['May 3','Taking place on May 3 or from May 30 to 31.'],['February 2','Taking place on February 2 or from February 20 to 29.'],['April 31','There is no April 31.'],['February 30','There is no February 30.'],['2/29/2027','There is no February 29 in 2027.'],['February 29','Taking place on February 29.'],['April 28 to 31','Taking place from April 28 to 30.']])assert.equal(daysInWords(q,now),words,q);
});
test('a day in the search takes nothing from the names with a number, nor from a month or a year',()=>{
 const now=new Date(2026,11,24,12);
 for(const e of data.events)if(!/ 30 MAI/.test(e.name))assert.equal(daysInWords(e.name,now),'',e.name);
 for(const q of ['March','March 2027','2027','12th King of Taekwon-Do','aged 11-13','under 21','March 45','7th M'])assert.equal(daysInWords(q,now),'',q);
 for(const [name,q] of [['12th King of Taekwon-Do. ITF World Cup','12th King of Taekwon-Do'],['4th Mt. Everest Open','4th M'],['8th Asian Open','8th A']])assert.ok(matchesEventQuery(ev({name,start:'2026-10-10',end:'2026-10-11'}),q,now),q);
});
test('“this weekend”, “next weekend” and “next month” are days as well, and the page says which',()=>{
 const thursday=new Date(2026,11,24,12),on=(start,end=start)=>ev({name:'Winter Open',start,end}),hit=(q,day,now=thursday)=>matchesEventQuery(on(day),q,now);
 assert.ok(hit('this weekend','2026-12-26')&&hit('this weekend','2026-12-27')&&!hit('this weekend','2026-12-25')&&!hit('this weekend','2026-12-28'));
 assert.ok(hit('next weekend','2027-01-02')&&!hit('next weekend','2026-12-26'));assert.ok(hit('next month','2027-01-31')&&!hit('next month','2026-12-31')&&!hit('next month','2027-02-01'));
 for(const q of ['this w','this weeke','tournaments this weekend','this weekend near me','Winter this weekend'])assert.ok(hit(q,'2026-12-26'),q);assert.ok(!hit('Summer this weekend','2026-12-26'));
 for(const day of [26,27])assert.equal(daysInWords('this weekend',new Date(2026,11,day,12)),'Taking place this weekend: December 26 and 27.','on the weekend itself');
 for(const [q,words] of [['next weekend','Taking place next weekend: January 2 and 3.'],['next month','Taking place next month: January 2027.'],['March 18','Taking place on March 18.'],['3/18/2027','Taking place on March 18, 2027.'],['mar 1','Taking place on March 1 or from March 10 to 19.'],['march 17-20','Taking place from March 17 to 20.']])assert.equal(daysInWords(q,thursday),words,q);
 assert.equal(daysInWords('this weekend',new Date(2027,0,29,12)),'Taking place this weekend: January 30 and 31.');assert.equal(daysInWords('next weekend',new Date(2027,6,24,12)),'Taking place next weekend: July 31 and August 1.');
});
test('“this week” and “next week” are the whole week, Monday to Sunday, not its weekend',()=>{
 const thursday=new Date(2026,11,24,12),hit=(q,day,now=thursday)=>matchesEventQuery(ev({name:'Winter Open',start:day,end:day}),q,now);
 for(const q of ['next week','next w','next week’s tournaments',"next week's",'Winter next week'])for(const [day,yes] of [['2026-12-27',false],['2026-12-28',true],['2026-12-29',true],['2027-01-03',true],['2027-01-04',false]])assert.equal(hit(q,day),yes,`${q}: ${day}`);
 for(const now of [new Date(2026,11,21,12),thursday,new Date(2026,11,27,12)]){assert.ok(hit('this week','2026-12-21',now)&&hit('this week','2026-12-27',now)&&!hit('this week','2026-12-20',now)&&!hit('this week','2026-12-28',now));assert.equal(daysInWords('this week',now),'Taking place this week: December 21 to 27.');}
 assert.equal(daysInWords('next week',thursday),'Taking place next week: December 28 to January 3.');assert.ok(!hit('next weeke','2026-12-29'),'on the way to “weekend”');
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
  assert.ok(!found({ status: 'announced', organization: 'ATU' }), 'removed from “No date yet”');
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

test('the last day of the lowest fee stands beside a later last day to register, and is only said until it has passed where the event is',()=>{
 const e=ev({start:'2027-04-03',end:'2027-04-03',timezone:'America/New_York',source:'https://example.org',lastChecked:'2026-12-24',registrationDeadline:'2027-03-29',cheapestUntil:'2027-02-28'});
 assert.equal(eventRecordProblem(e),null);
 assert.equal(cheapestUntil(e,new Date('2027-03-01T04:59:00Z')),'2027-02-28','still that day in Ohio');assert.equal(cheapestUntil(e,new Date('2027-03-01T05:01:00Z')),null);
 assert.equal(cheapestUntil({...e,status:'cancelled'},new Date('2028-01-01T00:00:00Z')),null);
 for(const bad of [{cheapestUntil:'2027-02-30'},{cheapestUntil:'2027-03-29'},{registrationDeadline:null}])assert.match(eventRecordProblem({...e,...bad}),/cheapestUntil/);
 assert.deepEqual(data.events.filter(e=>e.cheapestUntil).map(e=>[e.id,e.cheapestUntil,e.registrationDeadline]).sort(),[
  ['aau-georgia-state-championship-2027','2027-01-05','2027-02-05'],['aau-indiana-state-championship-2027','2027-03-31','2027-04-25'],
  ['aau-missouri-valley-qualifier-2027','2027-01-05','2027-05-05'],['aau-north-carolina-district-2027','2027-01-31','2027-03-09'],['aau-ohio-district-qualifier-2027','2027-02-28','2027-03-29'],
  ['aau-super-regional-east-2027','2026-12-15','2027-02-10'],['aau-super-regional-south-2027','2026-12-25','2027-02-03'],
  ['patu-online-congress-2027','2027-01-20','2027-02-03'],['patu-poomsae-workshop-2027','2027-01-15','2027-02-02'],['patu-referee-congress-2027','2027-01-15','2027-02-02']],'read on the flyers; a new one is added here with its flyer read');
});
test('a link to an event says what opens, and the words before the disciplines fit the event',()=>{
 for(const [href,want] of [['https://image.aausports.org/a%20b.pdf','Organizer’s flyer (PDF)'],['https://image.aausports.org/a.JPEG','Organizer’s flyer (picture)'],['https://assets.example.org/manual.pdf','Organizer’s information (PDF)'],['https://www.usatkd.org/x','Organizer’s page'],['https://www.worldtaekwondo.org/calendar/event-calendar/view?detailsKey=1','World Taekwondo’s page'],['https://data.taekwondo-itf.com/x','ITF’s page']])assert.equal(linkName(href),want);
 for(const e of data.events)assert.doesNotThrow(()=>linkName(e.eventUrl),e.id);
 assert.equal(disciplinesTitle(ev({kind:'Open'}),false),'You can enter');assert.equal(disciplinesTitle(ev({kind:'Open'}),true),'Disciplines');assert.equal(disciplinesTitle(ev({kind:'Camp'}),false),'About');
 // "You can enter" only where a school's students sign up themselves, and where it is known for what.
 for(const over of [{kind:'Selection'},{kind:'Cup'},{kind:'Championship',level:'national'},{kind:'Championship',level:'international'},{kind:'Open',level:'international'},{kind:'Open',eventTypes:[]}])assert.equal(disciplinesTitle(ev(over),false),'Disciplines',JSON.stringify(over));
 const title=id=>disciplinesTitle(data.events.find(e=>e.id===id),false),named=name=>data.events.find(e=>e.name===name&&e.start>'2027').id;
 assert.equal(title('aau-ohio-district-qualifier-2027'),'You can enter');for(const name of ['U.S. National Taekwondo Team Trials','Heraklion 2027 World Taekwondo Cadet Championships'])assert.equal(title(named(name)),'Disciplines',name);
});

test('where an organizer’s own pages do not agree, a visitor first reads what to do, and nothing about how the list is kept',()=>{
 const told=data.events.filter(e=>/^The organizer’s own pages do not agree: ask before you sign up\. /.test(otherNotes(e)));
 assert.deepEqual(told.map(e=>e.id).sort(),data.events.filter(e=>/disagree|conflict/i.test(e.notes||'')).map(e=>e.id).sort());
 for(const e of told){assert.doesNotMatch(otherNotes(e),/unresolved|follows the event-specific|stays To be announced|\(checked/,e.id);assert.ok(otherNotes(e).length>90,`${e.id}: what the pages say is still there`);}
 const note={organization:'AAU',notes:'AAU pages disagree (checked 2026-11-29): one says Houston, TX; another Des Moines, IA. Location stays To be announced until AAU resolves it.'};
 assert.equal(otherNotes(note),'The organizer’s own pages do not agree: ask before you sign up. AAU pages disagree: one says Houston, TX; another Des Moines, IA.');
 assert.equal(otherNotes({organization:'AAU',notes:'The schedule conflicts with nothing.'}),'The schedule conflicts with nothing.');
});

test('a ZIP code and “beginner” are recognized; a year, a date and a name are not',()=>{
 for(const q of ['43215','43215-1234','Columbus 43215','events near 90210, CA'])assert.equal(missedBy(q),'zip',q);
 for(const q of ['beginner','Beginners Ohio','first tournament','novice'])assert.equal(missedBy(q),'beginner',q);
 for(const q of ['','2027','Ohio','April 2027','World Championships','1234567'])assert.equal(missedBy(q),'',q);
});
test('the words of parents that the list cannot answer are known, and the rest of the search is kept for a second try',()=>{
 const words={beginner:['white belt','yellow belts','color belt','Coloured belt Ohio','no experience','first competition'],age:['kids','kid','children','childrens tournament','children’s','my child','my son','teens','toddler','youth','juniors','5 year old','8-year-old','8 years old','age 7','ages 6-9','under 10','age groups','girls'],
  cost:['free','cheap tournaments','price','cost','fee','how much'],size:['small tournament'],family:['parents','spectators','tickets','family','watch']};
 for(const [key,queries] of Object.entries(words))for(const q of queries)assert.equal(missedBy(q),key,q);
 for(const q of ['Costa Rica','Freeport','Childress, TX','Kidderminster','Sonoma','Smallville','Watchung','Pan Am Series','ATA','sparring'])assert.equal(missedBy(q),'',`${q} is a name`);
 for(const [q,rest] of [['kids sparring Ohio','sparring Ohio'],['tournament for kids in Ohio','tournament in Ohio'],['beginner tournament Ohio','tournament Ohio'],['5 year old tournament Texas','tournament Texas'],['Columbus 43215','Columbus'],['kids',''],['tournaments for my child',''],['Ohio',''],['','']])assert.equal(withoutMissed(q),rest,q);
 for(const [q,yes] of [['local',true],['local tournaments',true],['Local taekwondo events',true],['local Ohio',false],['location',false],['tournament',false],['',false]])assert.equal(asksLocal(q),yes,q);
 // The page says that the list has no prices. If somebody adds one, the sentence has to go.
 for(const e of data.events)assert.doesNotMatch(JSON.stringify(e),/[$€£]\s?\d/,e.id);
});
