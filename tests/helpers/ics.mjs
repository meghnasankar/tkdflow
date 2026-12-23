/* Test-only reader for calendar files (RFC 5545), strict: it throws on anything a calendar app could stumble over. Not shipped. */
import assert from 'node:assert/strict';
const TEXT=new Set(['SUMMARY','LOCATION','DESCRIPTION','NAME','X-WR-CALNAME']);
/** 3.3.11: a backslash, comma or semicolon in a text is escaped, and nothing else follows a backslash. */
function readText(value,name){
 assert.match(value,/^(?:[^\\;,\x00-\x08\x0a-\x1f\x7f]|\\[\\;,nN])*$/,`${name}: not escaped: ${value.slice(0,80)}`);
 return value.replace(/\\([\\;,nN])/g,(_,c)=>/n/i.test(c)?'\n':c);
}
function readDay(value){
 const m=/^(\d{4})(\d{2})(\d{2})$/.exec(value);assert.ok(m,`not a date: ${value}`);const day=`${m[1]}-${m[2]}-${m[3]}`;
 assert.equal(new Date(`${day}T00:00:00Z`).toISOString().slice(0,10),day,'a real day');return day;
}
/** {props, events}: each event with its properties as texts, `start` and `last` (its last day), and `params` by property. */
export function parseCalendar(source){
 assert.ok(source.endsWith('\r\n'),'the last line has an end');assert.ok(!/[^\r]\n|\r(?!\n)/.test(source),'every line ends with CRLF');
 const raw=source.slice(0,-2).split('\r\n');
 for(const line of raw){assert.ok(line.length>0,'no empty line');assert.ok(Buffer.byteLength(line)<=75,`longer than 75 octets: ${line}`);assert.ok(!line.includes('\ufffd'),'no torn letter');}
 const lines=[];for(const line of raw)if(line[0]===' '||line[0]==='\t'){assert.ok(lines.length);lines[lines.length-1]+=line.slice(1);}else lines.push(line);
 const read=line=>{const m=/^([A-Z][A-Z0-9-]*)((?:;[A-Z-]+=[^;:"]*)*):(.*)$/.exec(line);assert.ok(m,`not a content line: ${line.slice(0,80)}`);return {name:m[1],params:Object.fromEntries(m[2].split(';').slice(1).map(p=>p.split('='))),value:TEXT.has(m[1])?readText(m[3],m[1]):m[3]};};
 const items=lines.map(read);
 assert.deepEqual([items[0].name,items[0].value],['BEGIN','VCALENDAR']);assert.deepEqual([items.at(-1).name,items.at(-1).value],['END','VCALENDAR']);
 const props={},events=[];let event=null;
 for(const {name,params,value} of items.slice(1,-1)){
  if(name==='BEGIN'){assert.equal(value,'VEVENT');assert.equal(event,null,'not one inside another');event={params:{}};continue;}
  if(name==='END'){assert.equal(value,'VEVENT');assert.ok(event);events.push(event);event=null;continue;}
  const into=event||props;assert.ok(!(name in into),`${name} only once`);assert.ok(event||!events.length,'calendar properties come first');into[name]=value;if(event)event.params[name]=params;
 }
 assert.equal(event,null);assert.equal(props.VERSION,'2.0');assert.ok(props.PRODID);assert.ok(events.length>0,'at least one entry');
 for(const ev of events){
  for(const name of ['UID','DTSTAMP','DTSTART','DTEND','SUMMARY','URL'])assert.ok(ev[name],`${name} is there`);
  assert.match(ev.DTSTAMP,/^\d{8}T\d{6}Z$/);readDay(ev.DTSTAMP.slice(0,8));assert.equal(ev.params.DTSTART.VALUE,'DATE');assert.equal(ev.params.DTEND.VALUE,'DATE');
  ev.start=readDay(ev.DTSTART);const end=readDay(ev.DTEND);assert.ok(end>ev.start,'the end is after the start');ev.last=new Date(Date.parse(end)-86400000).toISOString().slice(0,10);
  assert.equal(new URL(ev.URL).protocol,'https:');
 }
 assert.equal(new Set(events.map(ev=>ev.UID)).size,events.length,'no UID twice');
 return {props,events};
}
