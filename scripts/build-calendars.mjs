/* Builds the calendars that a phone or computer can subscribe to (calendars/*.ics) from data/competitions.json: all events in the United
   States, and one file per organization. A calendar app asks for its file again by itself, so an event that is added, moved or taken out
   in the list changes there too, once this script has run and the files are published.

   The files depend only on the list, never on the day or the machine: "today" is the list's lastReviewed.

   Usage: node scripts/build-calendars.mjs           rewrite the files, and delete those that no organization has any more
          node scripts/build-calendars.mjs --check   fail if one is stale, missing or left over */
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {calendarFeeds,feedCalendar} from '../js/lib/event-calendar.js';

const ROOT=new URL('..',import.meta.url),FOLDER=new URL('calendars/',ROOT);

/** Path → text of every calendar file. */
export function outputs(doc=JSON.parse(readFileSync(new URL('data/competitions.json',ROOT),'utf8'))){
 const files=new Map();
 for(const feed of calendarFeeds(doc.events)){
  if(files.has(feed.path))throw new Error(`Two organizations would share ${feed.path}`);
  files.set(feed.path,feedCalendar(feed,doc.lastReviewed));
 }
 return files;
}

function main(){
 const files=outputs(),there=existsSync(FOLDER)?readdirSync(FOLDER).filter(name=>name.endsWith('.ics')).map(name=>`calendars/${name}`):[];
 const stale=[...files].filter(([path,text])=>!there.includes(path)||readFileSync(new URL(path,ROOT),'utf8')!==text).map(([path])=>path),left=there.filter(path=>!files.has(path));
 if(process.argv.includes('--check')){
  if(stale.length||left.length){console.error(`Out of date: ${[...stale,...left].join(', ')}. Run: node scripts/build-calendars.mjs`);process.exit(1);}
  console.log(`${files.size} calendars are up to date.`);return;
 }
 mkdirSync(FOLDER,{recursive:true});
 for(const path of stale)writeFileSync(new URL(path,ROOT),files.get(path));
 for(const path of left)rmSync(new URL(path,ROOT));
 console.log(`${files.size} calendars, ${stale.length} written, ${left.length} deleted.`);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])main();
