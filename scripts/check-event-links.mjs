#!/usr/bin/env node
/* Do the official pages of the coming events still answer?

     node scripts/check-event-links.mjs            # prints the addresses that fail
     node scripts/check-event-links.mjs --json     # the same as JSON

   A step of the weekly update (docs/events-maintenance.md), run by hand. It is not part of npm run check: it needs the network, takes
   minutes, and another site's bad day must not stop a release. It reads data/competitions.json and changes nothing.
   Each address that a card of a coming event links to is asked once: GET, no cookies, the body is not read. Four sites at a time, one request
   at a time per site with a pause after it, 20 s each. Exit 0 = every address answered or only refused scripts, 1 = some failed. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {eventStatus} from '../js/lib/events.js';

const LIMITS=Object.freeze({sites:4,pause:1500,timeout:20000});
/* Some federations answer only what looks like a browser. No name of this site: it is nobody's business who asks. */
const HEADERS={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',Accept:'text/html,application/xhtml+xml,application/pdf,image/*;q=0.8,*/*;q=0.5','Accept-Language':'en-US,en;q=0.9'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/** Every address of the events that are not over, once, with the events that use it. */
export function comingLinks(events,now=new Date()){
 const links=new Map();
 for(const ev of events)if(eventStatus(ev,now)!=='past')for(const url of new Set([ev.eventUrl,ev.source].filter(Boolean))){
  if(!links.has(url))links.set(url,[]);
  links.get(url).push(ev.id);
 }
 return [...links].map(([url,ids])=>({url,ids}));
}

/** 'ok', 'refused' (the site turns scripts away, so a person has to look) or 'failed'. */
export const verdict=status=>status>=200&&status<300?'ok':[401,403,429].includes(status)?'refused':'failed';

async function ask(url,{fetchImpl,timeout}){
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),timeout);
 try{
  const answer=await fetchImpl(url,{method:'GET',redirect:'follow',headers:HEADERS,signal:stop.signal});
  await answer.body?.cancel().catch(()=>{});
  return {result:verdict(answer.status),said:String(answer.status)};
 }catch(error){return {result:'failed',said:stop.signal.aborted?`no answer in ${timeout/1000} s`:error.cause?.code||error.message};}
 finally{clearTimeout(timer);}
}

/** Asks every link once and returns them, each with `result` and `said`, in the order given. */
export async function checkLinks(links,{fetchImpl=fetch,sites=LIMITS.sites,pause=LIMITS.pause,timeout=LIMITS.timeout}={}){
 const bySite=new Map(),found=new Map();
 for(const link of links){const site=new URL(link.url).hostname;bySite.set(site,[...(bySite.get(site)||[]),link]);}
 const waiting=[...bySite.values()].sort((a,b)=>b.length-a.length);   // the longest line first, so that it does not end up alone
 const worker=async()=>{for(let line;(line=waiting.shift());)for(const [i,link] of line.entries()){if(i)await sleep(pause);found.set(link.url,{...link,...await ask(link.url,{fetchImpl,timeout})});}};
 await Promise.all(Array.from({length:sites},worker));
 return links.map(link=>found.get(link.url));
}

async function main(){
 const {events}=JSON.parse(readFileSync(new URL('../data/competitions.json',import.meta.url),'utf8'));
 const checked=await checkLinks(comingLinks(events)),by=result=>checked.filter(link=>link.result===result),failed=by('failed'),refused=by('refused');
 if(process.argv.includes('--json'))console.log(JSON.stringify({failed,refused},null,1));
 else{
  for(const link of failed)console.log(`FAILED   ${link.said}  ${link.url}\n         ${link.ids.join(', ')}`);
  const sites=new Map();for(const {url} of refused){const site=new URL(url).hostname;sites.set(site,(sites.get(site)||0)+1);}
  for(const [site,count] of sites)console.log(`REFUSED  ${site}: ${count} address${count===1?'':'es'} not shown to scripts. Open ${count===1?'it':'them'} in a browser.`);
  console.log(`${checked.length} addresses: ${by('ok').length} answered, ${refused.length} refused, ${failed.length} failed.`);
 }
 process.exitCode=failed.length?1:0;
}
if(process.argv[1]===fileURLToPath(import.meta.url))await main();
