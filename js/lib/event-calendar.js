/* RFC 5545 all-day calendars: one event, all saved events, or a whole calendar to subscribe to (the files in calendars/). Dates remain the
   organizer's local dates. */
import {isCalendarDate,entryNote,otherNotes,eventPage,registrationState} from './events.js';
function officialUrl(value){
 if(typeof value!=='string'||/[\x00-\x20]/.test(value))return null;
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function canExportEvent(ev){return !!(ev&&ev.id&&ev.name&&ev.dateStatus==='confirmed'&&ev.status==='scheduled'&&isCalendarDate(ev.start)&&isCalendarDate(ev.end)&&ev.end>=ev.start&&officialUrl(ev.eventUrl||ev.source));}
const text=value=>String(value??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'');
function fold(line){
 const encoder=new TextEncoder();let result='',size=0;
 for(const char of line){const bytes=encoder.encode(char).length;if(size+bytes>75){result+='\r\n ';size=1;}result+=char;size+=bytes;}
 return result;
}
const compact=day=>day.replaceAll('-',''),stampOf=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
const inWords=day=>new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(`${day}T00:00:00Z`));
/** One all-day entry. The end is the day after the last one. */
function entry({uid,stamp,start,end,summary,location,link,description}){
 const after=new Date(end+'T00:00:00Z');after.setUTCDate(after.getUTCDate()+1);
 return ['BEGIN:VEVENT','UID:'+encodeURIComponent(uid)+'@events.tkdflow.com','DTSTAMP:'+stamp,
  'DTSTART;VALUE=DATE:'+compact(start),'DTEND;VALUE=DATE:'+compact(after.toISOString().slice(0,10)),
  'SUMMARY:'+text(summary),...(location?['LOCATION:'+text(location)]:[]),'URL:'+link,'DESCRIPTION:'+text(description.filter(Boolean).join('\n\n')),'TRANSP:TRANSPARENT','END:VEVENT'];
}
const COPY='Saved calendar copy. Check the official event page for changes; this entry does not update automatically.';
const FEED='From the event list on tkdflow.com. Check the official event page before you register or travel.';
/** The event, and the last day to register as an entry of its own while it is still ahead: missing it is what costs a family money. */
function entries(ev,now,stamp,closing){
 const page=officialUrl(eventPage(ev,now)),link=page||officialUrl(ev.source);   // the page of a finished ATA event is gone
 const official=(page?'Official event page: ':'Calendar source: ')+link,checked=ev.lastChecked?'Source checked: '+ev.lastChecked:null;
 const deadline=isCalendarDate(ev.registrationDeadline)&&registrationState(ev,now)==='see-organiser'?ev.registrationDeadline:null;
 return [...entry({uid:ev.id,stamp,start:ev.start,end:ev.end,summary:ev.name,location:ev.location,link,
   description:[ev.organization,deadline&&`Registration closes ${inWords(deadline)}.`,entryNote(ev),otherNotes(ev),official,checked,closing]}),
  ...(deadline?entry({uid:ev.id+'-registration',stamp,start:deadline,end:deadline,summary:'Registration closes: '+ev.name,link,
   description:[`Last day to register, as the organizer gives it. The event: ${inWords(ev.start)}${ev.location?`, ${ev.location}`:''}. Check the official page for the time of day and the fee.`,official,checked,closing]}):[])];
}
const file=(about,body)=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TKDflow//Event calendar//EN','CALSCALE:GREGORIAN',...about,...body,'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
/** One file with every event of the list that has firm dates, or null if none has. */
export function eventsCalendar(events,now=new Date()){
 const ready=events.filter(canExportEvent);
 return ready.length?file([],ready.flatMap(ev=>entries(ev,now,stampOf(now),COPY))):null;
}
export const eventCalendar=(ev,now=new Date())=>eventsCalendar([ev],now);
function download(content,name){
 if(!content)return;
 const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download=name;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export const downloadEventCalendar=ev=>download(eventCalendar(ev),'tkdflow-'+String(ev.id).replace(/[^a-z0-9_-]/gi,'-')+'.ics');
export const downloadEventsCalendar=events=>download(eventsCalendar(events),'tkdflow-saved-events.ics');

/** The calendars to subscribe to: all events in the United States, then one for each organization in the list. An organization keeps its
 *  file while it has any event here, also a past one: a file that goes away between two seasons is an error in every calendar that uses it. */
export function calendarFeeds(events){
 const ready=events.filter(canExportEvent),feed=(name,title,own)=>({name,title,path:`calendars/${name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}.ics`,events:own});
 return [feed('United States','Taekwondo events in the United States',ready.filter(ev=>ev.countryCode==='US')),
  ...[...new Set(ready.map(ev=>ev.organization).filter(Boolean))].sort().map(name=>feed(name,`Taekwondo events: ${name}`,ready.filter(ev=>ev.organization===name)))];
}
/** The text of such a file. It depends only on the list: "now" is the day the list was last reviewed, and each entry is stamped with the day
 *  its source was checked. */
export function feedCalendar({title,events},lastReviewed){
 const now=new Date(`${lastReviewed}T00:00:00Z`),name=text(`${title} (TKDflow)`),order=(a,b)=>a.start<b.start?-1:a.start>b.start?1:a.id<b.id?-1:1;
 return file(['NAME:'+name,'X-WR-CALNAME:'+name,'REFRESH-INTERVAL;VALUE=DURATION:P1D','X-PUBLISHED-TTL:P1D'],
  [...events].sort(order).flatMap(ev=>entries(ev,now,compact(ev.lastChecked||lastReviewed)+'T000000Z',FEED)));
}
/* For the practice plan (js/lib/practice-calendar.js): the same all-day entries and the same file. */
export {entry as calendarEntry,file as calendarFile,stampOf,download as downloadCalendar};
