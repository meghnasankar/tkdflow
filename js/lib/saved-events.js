/* Events a visitor saved, kept only in this browser (localStorage), never sent anywhere. Each keeps the dates and the place as they were
   when it was saved, so that the page can say when the organizer has changed them. */
export const SAVED_KEY='tkdflow.savedEvents.v1';
/** A day of the calendar in this century: the page works out times from it, and an impossible one would stop the whole list. */
const isDay=value=>typeof value==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().startsWith(value);
const isYear=value=>Number.isInteger(value)&&value>=2000&&value<2100;
const isText=(value,most)=>typeof value==='string'&&value.length>0&&value.length<=most;
const web=value=>{try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}};

/** An event that takes place as planned has no word here, and nothing is kept about it. */
const OFF={cancelled:'canceled',postponed:'postponed'};

/** What is kept of an event, or null if it is none. The name and the address of its page are for the day it leaves the list. */
export function savedRecord(ev){
 if(!isText(ev?.id,200)||!isText(ev.name,500))return null;
 const dated=isDay(ev.start)&&isDay(ev.end)&&ev.end>=ev.start;
 return {id:ev.id,name:ev.name,year:isYear(ev.year)?ev.year:null,start:dated?ev.start:null,end:dated?ev.end:null,location:isText(ev.location,500)?ev.location:'',url:web(ev.eventUrl||ev.source||ev.url),...(Object.hasOwn(OFF,ev.status||'')?{status:ev.status}:{})};
}

/** Reads the browser's storage each time, so that two open tabs do not undo each other's saves. Where the browser refuses, the events stay
 *  in this page's memory, and `persistent` is false. If it keeps them again later, what another tab saved meanwhile is kept too. */
export function createSavedStore(source=()=>globalThis.localStorage){
 let memory=new Map(),persistent=true;const removed=new Set();   // here, since the browser refused
 const storage=()=>{const target=source();if(!target)throw new Error('No storage');return target;};
 const read=()=>{
  try{
   const raw=storage().getItem(SAVED_KEY);let rows=[];
   try{const data=JSON.parse(raw);if(data?.version===1&&Array.isArray(data.events))rows=data.events;}catch{/* unreadable: nothing is saved, and the next save replaces it */}
   const kept=rows.map(savedRecord).filter(Boolean).map(row=>[row.id,row]);
   memory=new Map(persistent?kept:[...kept.filter(([id])=>!removed.has(id)),...memory]);
  }catch{persistent=false;}
  return new Map(memory);
 };
 const write=next=>{
  memory=next;
  try{storage().setItem(SAVED_KEY,JSON.stringify({version:1,events:[...next.values()]}));persistent=true;removed.clear();}catch{persistent=false;}
  return persistent;
 };
 return {
  read,
  /** Also takes the event's dates and place of today for one that is saved already. True if the browser keeps it. */
  save(ev){const next=read(),record=savedRecord(ev);if(record){next.set(record.id,record);removed.delete(record.id);}return write(next);},
  remove(ids){const next=read();for(const id of ids){next.delete(id);removed.add(id);}return write(next);},
  get persistent(){return persistent;},
 };
}

/** "March 5 – 7, 2027" in the visitor's language. */
export function datesInWords({start,end,year},locale){
 if(!start)return `${year?`${year}, `:''}dates to be announced`;
 const day=iso=>new Date(`${iso}T00:00:00Z`);
 return new Intl.DateTimeFormat(locale,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).formatRange(day(start),day(end));
}

/** What is different now: {status, dates, place, text}, or null. An event without dates has only its year to compare. */
export function changeSince(record,ev,locale){
 const now=savedRecord(ev);if(!record||!now)return null;
 const dates=record.start!==now.start||record.end!==now.end||(!now.start&&record.year!==now.year),place=record.location!==now.location,status=record.status!==now.status;
 if(!dates&&!place&&!status)return null;
 const words=[status?now.status?`This event was ${OFF[now.status]}.`:`This event is no longer ${OFF[record.status]}.`:'',
  dates?`The date changed since you saved it: ${datesInWords(now,locale)} instead of ${datesInWords(record,locale)}.`:'',
  place?`The place changed${dates?' too':' since you saved it'}: ${now.location} instead of ${record.location||'no place'}.`:''];
 return {status,dates,place,text:words.filter(Boolean).join(' ')};
}

/** A saved event that is no longer in the list, in the shape that the filters and the sorting read. */
export const goneEvent=record=>({...record,gone:true,timezone:'UTC'});
