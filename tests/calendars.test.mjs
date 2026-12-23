/* The calendars to subscribe to (calendars/*.ics, scripts/build-calendars.mjs), read back by a parser of their own. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {outputs} from '../scripts/build-calendars.mjs';
import {canExportEvent,eventsCalendar,feedCalendar,calendarFeeds} from '../js/lib/event-calendar.js';
import {parseCalendar} from './helpers/ics.mjs';
import {createPreviewServer} from '../scripts/serve.mjs';

const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8'),doc=JSON.parse(read('data/competitions.json')),files=outputs();
const firm=doc.events.filter(canExportEvent),main=entries=>entries.filter(e=>!/-registration@/.test(e.UID)),uid=ev=>`${ev.id}@events.tkdflow.com`;

test('the files are those of the list, and npm run check and npm run sync know the script',()=>{
 assert.deepEqual(readdirSync(new URL('../calendars/',import.meta.url)).sort(),[...files.keys()].map(p=>p.replace('calendars/','')).sort());
 for(const [path,text] of files)assert.equal(read(path),text,`${path}: run node scripts/build-calendars.mjs`);
 const {scripts}=JSON.parse(read('package.json'));assert.match(scripts.check,/build-calendars\.mjs --check/);assert.match(scripts.sync,/build-calendars\.mjs/);
 assert.match(read('.gitattributes'),/^calendars\/\*\.ics -text/m,'the CRLF line ends survive a checkout');
});

test('every file is a correct calendar with a name and a hint to look again, and has every firm event of its group on its own days',()=>{
 assert.ok(files.size>10);
 for(const {path,name,events} of calendarFeeds(doc.events)){
  const {props,events:entries}=parseCalendar(files.get(path));
  assert.ok(props.NAME.includes(name)&&props.NAME===props['X-WR-CALNAME'],path);assert.equal(props['REFRESH-INTERVAL'],'P1D');assert.equal(props['X-PUBLISHED-TTL'],'P1D');
  const own=firm.filter(ev=>name==='United States'?ev.countryCode==='US':ev.organization===name);assert.equal(events.length,own.length);
  const byUid=new Map(entries.map(e=>[e.UID,e]));assert.equal(main(entries).length,own.length,path);
  for(const ev of own){const e=byUid.get(uid(ev));assert.deepEqual([e.SUMMARY,e.start,e.last,e.LOCATION],[ev.name,ev.start,ev.end,ev.location],ev.id);assert.doesNotMatch(e.DESCRIPTION,/does not update automatically/);}
 }
 const everyone=new Set([...files.values()].flatMap(text=>main(parseCalendar(text).events).map(e=>e.UID)));assert.equal(everyone.size,firm.length,'no firm event is in no calendar');
});

test('the files depend on the list alone: another day, time zone or language gives the same bytes',()=>{
 const code="const RealDate=Date;globalThis.Date=class extends RealDate{constructor(...a){super(...(a.length?a:['2031-05-05T23:59:59Z']));}static now(){return RealDate.parse('2031-05-05T23:59:59Z');}};const {outputs}=await import(process.argv[1]);const {createHash}=await import('node:crypto');console.log(createHash('sha256').update(JSON.stringify([...outputs()])).digest('hex'));";
 const run=env=>execFileSync(process.execPath,['--input-type=module','-e',code,new URL('../scripts/build-calendars.mjs',import.meta.url).href],{encoding:'utf8',env:{...process.env,...env}});
 const here=execFileSync(process.execPath,['--input-type=module','-e',code.slice(code.indexOf('const {outputs}')),new URL('../scripts/build-calendars.mjs',import.meta.url).href],{encoding:'utf8'});
 assert.equal(run({TZ:'Pacific/Auckland',LANG:'de_DE.UTF-8',LC_ALL:'de_DE.UTF-8'}),here);assert.equal(run({TZ:'America/Los_Angeles'}),here);
});

const ev=over=>({id:'cup',name:'Cup, one; two \\ three',dateStatus:'confirmed',status:'scheduled',start:'2027-03-05',end:'2027-03-07',timezone:'America/New_York',location:'Tulsa, OK, United States',countryCode:'US',organization:'AAU',eventUrl:'https://example.org/cup',source:'https://example.org/list',lastChecked:'2026-12-20',registrationDeadline:'2027-02-14',...over});

test('an event keeps its UID when its date changes; a canceled one and one without dates are in no file; a review alone moves no stamp',()=>{
 const text=(events,day='2026-12-20')=>feedCalendar({title:'T',events:calendarFeeds(events)[0].events},day),one=e=>main(parseCalendar(text([e])).events)[0];
 const moved=one(ev({start:'2027-04-01',end:'2027-04-01'}));assert.equal(moved.UID,one(ev()).UID);assert.deepEqual([moved.start,moved.last],['2027-04-01','2027-04-01']);assert.equal(one(ev()).SUMMARY,ev().name);
 assert.equal(calendarFeeds([ev(),ev({id:'b',status:'cancelled'}),ev({id:'c',dateStatus:'tba',start:null,end:null})])[0].events.length,1);
 assert.equal(text([ev()]),text([ev()],'2026-12-27'));
});

test('the last day to register is an entry of its own and in the description, until it has passed; without one nothing is said',()=>{
 const at=(day,over)=>parseCalendar(eventsCalendar([ev(over)],new Date(day))).events;
 const [event,deadline]=at('2026-12-24T12:00:00Z');assert.match(event.DESCRIPTION,/Registration closes February 14, 2027\./);
 assert.equal(deadline.SUMMARY,`Registration closes: ${ev().name}`);assert.deepEqual([deadline.start,deadline.last],['2027-02-14','2027-02-14']);assert.equal(deadline.URL,'https://example.org/cup');
 for(const entries of [at('2027-02-16T12:00:00Z'),at('2026-12-24T12:00:00Z',{registrationDeadline:null})]){assert.equal(entries.length,1);assert.doesNotMatch(entries[0].DESCRIPTION,/Registration closes/);}
});

test('one file holds several events, and none at all if none has firm dates',()=>{
 const now=new Date('2026-12-24T12:00:00Z');
 assert.deepEqual(parseCalendar(eventsCalendar([ev({registrationDeadline:null}),ev({id:'b',registrationDeadline:null}),ev({id:'c',status:'postponed'})],now)).events.map(e=>e.UID),['cup@events.tkdflow.com','b@events.tkdflow.com']);
 assert.equal(eventsCalendar([ev({status:'postponed'})],now),null);
});

test('the reader itself refuses what a calendar app could stumble over',()=>{
 const good=eventsCalendar([ev()],new Date('2026-12-24T12:00:00Z'));parseCalendar(good);
 for(const [what,bad] of [['LF',good.replaceAll('\r\n','\n')],['a long line',good.replace('SUMMARY:','SUMMARY:'+'x'.repeat(80))],['a bare comma',good.replace('Tulsa\\,','Tulsa,')],['the same day as end',good.replace('DTEND;VALUE=DATE:20270308','DTEND;VALUE=DATE:20270305')],['no UID',good.replace(/UID:.*\r\n/,'')],['an open entry',good.replace('END:VEVENT\r\n','')]]){assert.notEqual(bad,good,what);assert.throws(()=>parseCalendar(bad),what);}
});

test('the preview server gives the files out as calendars, with the site’s headers',async()=>{
 const server=await createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const answer=await fetch(`http://127.0.0.1:${server.address().port}/calendars/united-states.ics`);assert.equal(answer.status,200);assert.equal(answer.headers.get('content-type'),'text/calendar; charset=utf-8');assert.equal(answer.headers.get('x-content-type-options'),'nosniff');assert.equal(await answer.text(),files.get('calendars/united-states.ics'));}
 finally{server.close();server.closeAllConnections?.();}
});
