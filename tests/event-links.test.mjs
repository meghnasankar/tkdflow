/* The link check of the weekly calendar update (scripts/check-event-links.mjs), without the network: what it asks, how gently, and what it
   reports. It must stay out of npm run check, which a release waits for. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comingLinks,checkLinks,verdict} from '../scripts/check-event-links.mjs';

const now=new Date('2026-12-23T12:00:00Z');
const ev=(id,over)=>({id,start:'2027-02-01',end:'2027-02-02',timezone:'UTC',eventUrl:`https://one.example/${id}`,source:'https://one.example/calendar',...over});

test('every address of the events that are not over is asked for once, with the events that use it',()=>{
 const links=comingLinks([ev('a'),ev('b'),ev('over',{start:'2026-12-01',end:'2026-12-02'}),ev('tba',{start:null,end:null}),ev('same',{eventUrl:'https://one.example/calendar'}),ev('none',{eventUrl:null,source:null})],now);
 assert.deepEqual(links,[{url:'https://one.example/a',ids:['a']},{url:'https://one.example/calendar',ids:['a','b','tba','same']},{url:'https://one.example/b',ids:['b']},{url:'https://one.example/tba',ids:['tba']}]);
});

test('one request at a time to a site, a pause after it, a few sites at once; the page itself is not read and no name is given',async()=>{
 const open={},most={sites:0,same:0},times={},links=['one','two','three','four'].flatMap(site=>[1,2,3].map(n=>({url:`https://${site}.example/${n}`,ids:[`${site}${n}`]})));let canceled=0;
 const fetchImpl=async(url,init)=>{
  const site=new URL(url).hostname;(times[site]||=[]).push(performance.now());open[site]=(open[site]||0)+1;
  most.same=Math.max(most.same,open[site]);most.sites=Math.max(most.sites,Object.values(open).filter(Boolean).length);
  assert.equal(init.method,'GET');assert.match(init.headers['User-Agent'],/^Mozilla\/5\.0 /);assert.doesNotMatch(JSON.stringify(init.headers),/tkd|bot|@/i);
  await new Promise(r=>setTimeout(r,5));open[site]--;return {status:200,body:{cancel:async()=>{canceled++;}}};
 };
 const found=await checkLinks(links,{fetchImpl,sites:2,pause:40,timeout:1000});
 assert.deepEqual(found.map(l=>l.url),links.map(l=>l.url),'in the order given');assert.ok(found.every(l=>l.result==='ok'));
 assert.equal(most.same,1);assert.equal(most.sites,2);assert.equal(canceled,12);
 for(const at of Object.values(times)){assert.equal(at.length,3);for(let i=1;i<3;i++)assert.ok(at[i]-at[i-1]>=40,'a pause between two requests to one site');}
});

test('a page that is gone, a broken site and one that does not answer fail; a site that turns scripts away is for a person to look at',async()=>{
 assert.deepEqual([200,204,301,400,401,403,404,410,429,500,503].map(verdict),['ok','ok','failed','failed','refused','refused','failed','failed','refused','failed','failed']);
 const answers={gone:async()=>({status:404}),shy:async()=>({status:403}),down:async()=>{throw Object.assign(new TypeError('fetch failed'),{cause:{code:'ENOTFOUND'}});},slow:(url,{signal})=>new Promise((_,no)=>signal.addEventListener('abort',()=>no(new Error('aborted'))))};
 const found=await checkLinks(Object.keys(answers).map(site=>({url:`https://${site}.example/`,ids:[site]})),{fetchImpl:(url,init)=>answers[new URL(url).hostname.split('.')[0]](url,init),timeout:30});
 assert.deepEqual(found.map(l=>[l.ids[0],l.result,l.said]),[['gone','failed','404'],['shy','refused','403'],['down','failed','ENOTFOUND'],['slow','failed','no answer in 0.03 s']]);
});

test('it is a step of the weekly update, and no part of the checks that a release waits for',()=>{
 const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
 assert.doesNotMatch(read('package.json'),/check-event-links/);assert.match(read('docs/events-maintenance.md').split('## Weekly process')[1].split('## Weekly review log')[0],/node scripts\/check-event-links\.mjs/);
});
