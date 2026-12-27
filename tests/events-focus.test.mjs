/* Events keyboard continuity, run against the real js/pages/events.js in a
   minimal DOM where removing a focused element drops focus to <body> (as in
   browsers). The page's own one-minute ticker callback is invoked directly. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {eventStatus,filterEvents,DEFAULT_FILTERS,eventStatuses,otherNotes,linkName,disciplinesTitle} from '../js/lib/events.js';
import {SAVED_KEY,savedRecord} from '../js/lib/saved-events.js';
import {parseCalendar} from './helpers/ics.mjs';

const data=JSON.parse(readFileSync(new URL('../data/competitions.json',import.meta.url),'utf8'));
const RealDate=Date;
let clock=Date.parse('2026-11-18T12:00:00Z'),run=0;
class FakeDate extends RealDate{constructor(...a){super(...(a.length?a:[clock]));}static now(){return clock;}}

async function page({search='',typed='',early,focus=false,stored,refuse=false,data:served=data}={}){
 let send;const sent=new Promise(r=>{send=r;});   // the list arrives only after `early`
 const env=installDom({url:`https://tkdflow.com/competitions.html${search}`,fetch:async url=>(await sent,{ok:true,status:200,text:async()=>JSON.stringify(served),json:async()=>served,url})});
 const {doc,el}=env;
 if(stored)localStorage.setItem(SAVED_KEY,typeof stored==='string'?stored:JSON.stringify({version:1,events:stored}));
 if(refuse)Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('refused');},configurable:true});
 const selects=['year','organization','country','region','kind','style','level','type'].map(k=>el('select',{id:`ev-${k}`}));
 const form=el('form',{id:'event-filters'},el('input',{type:'search',id:'ev-q'}),...selects,el('div',{id:'ev-state-field',hidden:''},el('label',{id:'ev-state-label',for:'ev-state'},'State'),el('select',{id:'ev-state'})),el('input',{type:'month',id:'ev-month'}),el('input',{type:'checkbox',id:'ev-major'}),
  el('button',{type:'button',id:'ev-filters-toggle',class:'filters-toggle','aria-expanded':'false'},'Filters'),el('button',{type:'button',id:'ev-this-month'},'This month'),el('details',{class:'event-advanced'},el('span',{id:'event-filter-count'})));
 doc.body.append(el('main',{},el('p',{id:'events-overview'}),el('p',{id:'events-coverage'}),form,
  ...['upcoming','saved','past','announced','all'].map(s=>el('button',{type:'button','data-status':s},s)),
  el('p',{id:'events-summary','aria-live':'polite'}),el('button',{type:'button',id:'ev-unstated',hidden:''}),el('div',{id:'events-active-filters'}),el('div',{id:'events-saved',hidden:''}),el('div',{id:'events-list'}),el('p',{id:'events-reviewed'}),
  el('details',{id:'whole-calendars',hidden:''},el('summary',{},'Add a whole calendar'),el('select',{id:'feed-choice'}),el('a',{id:'feed-subscribe'}),el('input',{id:'feed-address'}),el('button',{type:'button',id:'feed-copy'}),el('p',{id:'feed-status'}))));
 const box=doc.getElementById('ev-q');let selected=null;box.setSelectionRange=(...range)=>{selected=range;};
 if(typed)box.value=typed;
 if(focus)box.focus();
 let tick=null;
 globalThis.setInterval=fn=>{tick=fn;return 1;};globalThis.clearInterval=()=>{tick=null;};
 globalThis.Date=FakeDate;
 await import(`../js/pages/events.js?run=${++run}`);
 early?.(env);send();
 await settle();
 const list=doc.getElementById('events-list');
 const cards=()=>list.children.filter(n=>n.dataset.event);
 return {...env,list,cards,selected,tick:()=>tick?.(),key:k=>list.querySelectorAll('[data-fk]').find(n=>n.dataset.fk===k)};
}
async function cleanup(env){await settle(5);env.restore();globalThis.Date=RealDate;clock=Date.parse('2026-11-18T12:00:00Z');}
/* Identity checks: never let assert format whole (cyclic) DOM trees. */
const is=(a,b,msg='not the expected element')=>assert.ok(a===b,`${msg} (got ${a?.dataset?.fk||a?.id||a?.tagName||a})`);
const isnt=(a,b,msg='unexpectedly the same element')=>assert.ok(a!==b,msg);
const same=(a,b,msg='not the same nodes')=>assert.ok(a.length===b.length&&a.every((n,i)=>n===b[i]),msg);
const fk=el=>el?.dataset?.fk||el?.tagName;

test('Show more moves focus to the first newly shown event, without scrolling',async()=>{
 const env=await page();
 try{
  const before=env.cards();assert.equal(before.length,24);
  const more=env.key('events:more');more.focus();
  more.click();
  const after=env.cards();assert.ok(after.length>24);
  same(after.slice(0,24),before,'the first 24 cards are the same nodes');
  const first=after[24],active=env.doc.activeElement;
  assert.equal(fk(active),`event:${first.dataset.event}:title`,'focus is on the 25th card’s title, not <body>');
  assert.deepEqual(active.focusCalls.at(-1),{preventScroll:true});
  assert.equal(env.doc.scrolls.length,0,'no scroll jump');
  is(env.key('events:more'),more,'the same Show more button stays for the next batch');
 }finally{await cleanup(env);}
});

test('an ATA card says who can enter, before its other notes, while someone can still plan; past cards do not',async()=>{
 let own=0;assert.match(readFileSync(new URL('../css/preview.css',import.meta.url),'utf8'),/\n\.event-entry \{ color: var\(--navy\); font-weight: 600; \}/);
 for(const [letter,status] of [['C','upcoming'],['C','past'],['B','upcoming'],['B','past']]){
  clock=Date.parse(status==='past'?'2027-06-01T12:00:00Z':'2026-12-23T12:00:00Z');   // after the season's last Class C event; ten are left
  const env=await page({search:`?q=ata+class+${letter}&status=${status}`});
  try{
   const cards=env.cards();assert.ok(cards.length>0,`${letter} ${status}`);
   for(const card of cards){
    const e=data.events.find(e=>e.id===card.dataset.event),notes=card.querySelectorAll('.event-notes').map(n=>n.textContent);
    assert.equal(e.organiserClass,`Class ${letter}`,e.id);
    if(status==='upcoming'){
     assert.match(notes[0],letter==='C'?/^Class C is an in-school tournament: students can compete only if their school’s owner is hosting or co-hosting it\. Ask your school before planning\.$/:/^Class B is a regional tournament, only for students of ATA schools\.$/);
     assert.equal(card.querySelector('.event-entry').textContent,notes[0],`${e.id}: it stands out`);assert.deepEqual(notes.slice(1),otherNotes(e)?[otherNotes(e)]:[],`${e.id}: its other notes follow, and nothing is said twice`);own+=notes.length-1;
    }else{assert.ok(!notes.some(n=>/students can compete|only for students/i.test(n)),e.id);if(e.notes)assert.equal(notes[0],e.notes,e.id);}
   }
  }finally{await cleanup(env);}
 }
 assert.ok(own>0,'a card with a note of its own was among them');
});

test('the one-minute refresh keeps the focused control and the unchanged card nodes',async()=>{
 const env=await page();
 try{
  const cards=env.cards(),third=cards[2],control=env.key(`event:${third.dataset.event}:calendar`)||env.key(`event:${third.dataset.event}:official`)||env.key(`event:${third.dataset.event}:title`);
  control.focus();
  const options=[...env.doc.getElementById('ev-country').options];
  env.tick();
  is(env.doc.activeElement,control,'the same focused node');
  same(env.cards(),cards,'no card was replaced or moved');
  same([...env.doc.getElementById('ev-country').options],options,'no option node was replaced');
  const search=env.doc.getElementById('ev-q');search.focus();env.tick();
  is(env.doc.activeElement,search,'a refresh never takes focus from the search box');
 }finally{await cleanup(env);}
});

test('filter changes update option labels in place and keep the select',async()=>{
 const env=await page();
 try{
  const year=env.doc.getElementById('ev-year'),country=env.doc.getElementById('ev-country');
  const yearOptions=[...year.options],countryOptions=[...country.options],labels=countryOptions.map(o=>o.textContent);
  const target=yearOptions.find(o=>o.value!=='all'&&!o.disabled);
  year.focus();year.value=target.value;year.dispatchEvent(env.event('change'));
  is(env.doc.activeElement,year);
  same([...year.options],yearOptions);same([...country.options],countryOptions,'same option nodes');
  assert.notDeepEqual(countryOptions.map(o=>o.textContent),labels,'their counts were updated in place');
  assert.equal(year.value,target.value);
 }finally{await cleanup(env);}
});

test('when a focused event changes status it keeps focus on the same control in its new card',async()=>{
 const env=await page();
 try{
  const now=new RealDate(clock),statuses=eventStatuses(data.events,now);
  const ev=filterEvents(data.events,DEFAULT_FILTERS,now,statuses).slice(0,24).find(e=>e.start&&e.end&&eventStatus(e,now)==='upcoming');
  assert.ok(ev,'an upcoming event with dates is listed');
  const start=Date.parse(`${ev.start}T12:00:00Z`),later=new RealDate(start);
  assert.notEqual(eventStatus(ev,later),'upcoming','on its start day the event’s status changes');
  const stillListed=filterEvents(data.events,DEFAULT_FILTERS,later,eventStatuses(data.events,later)).slice(0,24).some(e=>e.id===ev.id);
  const key=`event:${ev.id}:title`;env.key(key).focus();
  const oldCard=env.cards().find(c=>c.dataset.event===ev.id);
  clock=start;env.tick();
  const newCard=env.cards().find(c=>c.dataset.event===ev.id);
  assert.equal(Boolean(newCard),stillListed);
  if(newCard){
   isnt(newCard,oldCard,'the card was rebuilt for its new status');
   assert.equal(fk(env.doc.activeElement),key,'focus moved to the same control in the new card, not <body>');
  }else isnt(env.doc.activeElement,env.doc.body,'focus did not fall to <body>');
 }finally{await cleanup(env);}
});

test('if the focused event leaves the results, focus goes to the card now in its place',async()=>{
 const env=await page();
 try{
  const now=new RealDate(clock),statuses=eventStatuses(data.events,now);
  const shown=filterEvents(data.events,DEFAULT_FILTERS,now,statuses).slice(0,24);
  const index=shown.findIndex(e=>e.end&&eventStatus(e,now)==='upcoming');
  const ev=shown[index];env.key(`event:${ev.id}:title`).focus();
  clock=Date.parse(`${ev.end}T00:00:00Z`)+3*86400000;  // now past: it leaves the Upcoming list
  env.tick();
  assert.ok(!env.cards().some(c=>c.dataset.event===ev.id),'the event left the list');
  const replacement=env.cards()[Math.min(index,env.cards().length-1)];
  assert.equal(fk(env.doc.activeElement),`event:${replacement.dataset.event}:title`,'the card now at its position has focus');
 }finally{await cleanup(env);}
});

test('when the last result leaves and the list becomes empty, focus goes to the results summary only if it was in the list',async()=>{
 const pick=()=>{const now=new RealDate(clock),statuses=eventStatuses(data.events,now);
  return filterEvents(data.events,DEFAULT_FILTERS,now,statuses).find(e=>e.end&&eventStatus(e,now)==='upcoming'&&filterEvents(data.events,{...DEFAULT_FILTERS,q:e.id},now,statuses).length===0&&filterEvents(data.events,{...DEFAULT_FILTERS,q:e.name},now,statuses).length===1);};
 const ev=pick();assert.ok(ev,'an event whose name finds only itself');
 const later=Date.parse(`${ev.end}T00:00:00Z`)+3*86400000;
 const env=await page({search:`?q=${encodeURIComponent(ev.name)}`});
 try{
  assert.equal(env.cards().length,1);
  env.key(`event:${ev.id}:title`).focus();
  clock=later;env.tick();
  assert.equal(env.cards().length,0,'no results now');
  const summary=env.doc.getElementById('events-summary');
  is(env.doc.activeElement,summary,'the results summary, not <body>');
  assert.equal(summary.getAttribute('tabindex'),'-1');
 }finally{await cleanup(env);}
 const again=await page({search:`?q=${encodeURIComponent(ev.name)}`});
 try{
  const search=again.doc.getElementById('ev-q');search.focus();
  clock=later;again.tick();
  assert.equal(again.cards().length,0);
  is(again.doc.activeElement,search,'focus in the search box is never moved');
 }finally{await cleanup(again);}
});

test('Back/Forward restores filters without moving focus',async()=>{
 const env=await page();
 try{
  const search=env.doc.getElementById('ev-q');search.focus();
  env.history.pushState(null,'','/competitions.html?status=past');
  env.win.dispatchEvent(env.event('popstate'));
  is(env.doc.activeElement,search);
  assert.equal(env.doc.querySelector('[data-status="past"]').getAttribute('aria-pressed'),'true');
 }finally{await cleanup(env);}
});

test('the address names the filters also in Safari before 17, where search parameters have no “size”',async()=>{
 const size=Object.getOwnPropertyDescriptor(URLSearchParams.prototype,'size');delete URLSearchParams.prototype.size;
 let env;try{
  env=await page({search:'?organization=AAU'});env.doc.querySelector('[data-status="all"]').click();
  const asked=new URLSearchParams(env.location.search);assert.equal(asked.get('organization'),'AAU');assert.equal(asked.get('status'),'all');
  env.doc.querySelector('.filter-clear').click();assert.equal(env.location.search,'');
 }finally{Object.defineProperty(URLSearchParams.prototype,'size',size);if(env)await cleanup(env);}
});

test('when Safari has reset the search box after Back, the words are still in it, and a filter chosen then keeps them',async()=>{
 const env=await page({search:'?q=Texas'}),box=env.doc.getElementById('ev-q'),back=()=>{box.value=box.defaultValue||'';return box.value;};
 try{
  assert.equal(back(),'Texas');env.doc.querySelector('[data-status="all"]').click();assert.equal(new URLSearchParams(env.location.search).get('q'),'Texas');assert.equal(new URLSearchParams(env.location.search).get('status'),'all');
  env.history.pushState(null,'','/competitions.html?q=Florida');env.win.dispatchEvent(env.event('popstate'));assert.equal(back(),'Florida','words from the address');
  env.doc.querySelector('.filter-clear').click();assert.equal(back(),'','a cleared box stays empty');
 }finally{await cleanup(env);}
});

test('a discipline: the count says how many more events do not state theirs, and one button includes them or leaves them out',async()=>{
 const US=data.events.filter(e=>e.country==='United States'&&['upcoming','ongoing','announced'].includes(eventStatus(e,new RealDate(clock))));
 const has=US.filter(e=>e.eventTypes?.includes('sparring')).length,open=US.filter(e=>!e.eventTypes?.includes('sparring')&&(!e.eventTypes?.length||e.eventTypesPartial)).length;
 assert.ok(has>1&&open>1);
 const env=await page({search:'?country=United+States&type=sparring'}),$=id=>env.doc.getElementById(id),offer=$('ev-unstated'),chips=()=>$('events-active-filters').querySelectorAll('button').map(b=>b.textContent.replace(/\s+/g,' ').trim());
 try{
  const LEFT=`Showing 24 of ${has} matching events · ${data.events.length} listed in total. ${open} more events don’t say whether they have this discipline.`;
  assert.equal($('events-summary').textContent,LEFT);assert.equal(offer.hidden,false);assert.equal(offer.textContent,'Include them');
  offer.focus();offer.click();
  assert.equal($('events-summary').textContent,`Showing 24 of ${has+open} matching events · ${data.events.length} listed in total. ${open} of these don’t say whether they have this discipline.`);
  assert.equal(offer.textContent,'Leave them out');is(env.doc.activeElement,offer,'focus stays on the button');assert.equal(env.location.search,'?country=United+States&type=sparring&unstated=1');
  assert.ok(chips().includes('Including disciplines not stated'),chips().join(' | '));
  offer.click();assert.equal($('events-summary').textContent,LEFT);assert.equal(env.location.search,'?country=United+States&type=sparring');assert.ok(!chips().some(c=>/not stated/.test(c)));
  // Without a discipline there is nothing to say, and the choice is forgotten.
  offer.click();const type=$('ev-type');type.focus();type.value='all';type.dispatchEvent(env.event('change',{bubbles:true}));
  assert.equal(offer.hidden,true);assert.equal($('events-summary').querySelector('.more-said'),null);assert.equal(env.location.search,'?country=United+States');
 }finally{await cleanup(env);}
});

test('the button about unstated disciplines hands focus to the count when it goes, and one event is “it”',async()=>{
 const env=await page({search:'?type=sparring'}),$=id=>env.doc.getElementById(id);
 try{
  $('ev-unstated').focus();env.history.replaceState(null,'','/competitions.html');env.win.dispatchEvent(env.event('popstate'));
  assert.equal($('ev-unstated').hidden,true);is(env.doc.activeElement,$('events-summary'));
 }finally{await cleanup(env);}
 // One event that does not say: Minnesota's page names sparring, and nothing about poomsae yet.
 clock=Date.parse('2026-12-23T12:00:00Z');const one=await page({search:'?type=poomsae&q=minnesota+usatkd'});
 try{
  assert.equal(one.cards().length,0);assert.match(one.doc.getElementById('events-summary').textContent,/ 1 more event doesn’t say whether it has this discipline\.$/);assert.equal(one.doc.getElementById('ev-unstated').textContent,'Include it');
  one.doc.getElementById('ev-unstated').click();assert.equal(one.cards().length,1);assert.match(one.doc.getElementById('events-summary').textContent,/ 1 of these doesn’t say whether it has this discipline\.$/);assert.equal(one.doc.getElementById('ev-unstated').textContent,'Leave it out');
  assert.match(one.cards()[0].textContent,/You can enterSparring · others not stated yet/);
 }finally{await cleanup(one);}
});

test('This month shows what is still to come this month; past events stay one tap away',async()=>{
 const env=await page({search:'?status=past&year=2026'}),$=id=>env.doc.getElementById(id);
 try{
  $('ev-this-month').click();
  assert.equal(env.location.search,'?month=2026-11');assert.equal(env.doc.querySelector('[data-status="upcoming"]').getAttribute('aria-pressed'),'true');
  assert.ok(env.cards().length>0);for(const card of env.cards())assert.notEqual(eventStatus(data.events.find(e=>e.id===card.dataset.event),new RealDate(clock)),'past',card.dataset.event);
  const past=env.doc.querySelector('[data-status="past"]');past.click();assert.equal(env.location.search,'?status=past&month=2026-11');assert.ok(env.cards().length>0);
 }finally{await cleanup(env);}
});

test('words typed, or Search pressed, before the list has arrived are kept and used',async()=>{
 const TEXAS=filterEvents(data.events,{...DEFAULT_FILTERS,q:'Texas'},new RealDate(clock)).length;
 for(const early of [null,env=>{const e=env.event('submit',{bubbles:true,cancelable:true});env.doc.getElementById('event-filters').dispatchEvent(e);assert.equal(e.defaultPrevented,true,'no reload');assert.equal(env.doc.querySelectorAll('[data-event]').length,0,'the list is still on its way');}]){
  const env=await page({typed:'Texas',early});
  try{assert.equal(env.doc.getElementById('ev-q').value,'Texas');assert.equal(env.location.search,'?q=Texas','a reload keeps them');assert.equal(env.history.entries.length,1);assert.equal(env.cards().length,TEXAS);assert.match(env.doc.getElementById('events-summary').textContent,new RegExp(`^Showing ${TEXAS} of ${TEXAS} matching`));}finally{await cleanup(env);}
 }
 // The address wins over what a browser puts back into the box (it does so before the script starts, and gives the box no focus).
 const env=await page({search:'?q=Florida',typed:'Texas'});try{assert.equal(env.doc.getElementById('ev-q').value,'Florida');assert.equal(env.location.search,'?q=Florida');}finally{await cleanup(env);}
});

test('the words of the address stand in the box while the list is on its way, and what is typed or deleted there meanwhile counts',async()=>{
 const count=q=>filterEvents(data.events,{...DEFAULT_FILTERS,q},new RealDate(clock)).length,box=env=>env.doc.getElementById('ev-q');
 let shown;const typeIt=words=>env=>{shown=box(env).value;box(env).focus();box(env).value=words;box(env).dispatchEvent(env.event('input',{bubbles:true}));};
 for(const [words,search] of [['Texas','?q=Texas&status=all'],['Florida USATKD','?q=Florida+USATKD&status=all'],['','?status=all']]){
  const env=await page({search:'?status=all&q=Florida',early:typeIt(words)});
  try{
   assert.equal(shown,'Florida');assert.equal(box(env).value,words);assert.deepEqual([...new URLSearchParams(env.location.search)].sort(),[...new URLSearchParams(search)].sort());assert.equal(env.history.entries.length,1);is(env.doc.activeElement,box(env));
   assert.match(env.doc.getElementById('events-summary').textContent,new RegExp(` of ${filterEvents(data.events,{...DEFAULT_FILTERS,status:'all',q:words},new RealDate(clock)).length} matching`));
  }finally{await cleanup(env);}
 }
 // Tapped while it was still empty: the words that appear are selected, so that the first letter typed replaces them.
 for(const focus of [true,false]){
  const env=await page({search:'?q=Florida',focus});
  try{const b=box(env),had=env.selected;assert.equal(b.value,'Florida');assert.deepEqual(had,focus?[0,7]:null,`focus ${focus}`);}finally{await cleanup(env);}
 }
 // Untouched, the address is used as it is.
 const env=await page({search:'?q=Florida'});try{assert.equal(box(env).value,'Florida');assert.equal(env.location.search,'?q=Florida');assert.equal(env.cards().length,Math.min(24,count('Florida')));assert.equal(env.doc.scrolls.length,0);}finally{await cleanup(env);}
});

test('a day in the search: the line under the count says which days are shown, once, also when nothing takes place then',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const env=await page({search:'?q=March+18'}),said=()=>env.doc.getElementById('events-summary').textContent;
 try{assert.match(said(),/^Showing [1-9]\d* of \d+ matching events? · \d+ listed in total\. Taking place on March 18\.$/);}finally{await cleanup(env);}
 const none=await page({search:'?q=February+30'});try{assert.match(none.doc.getElementById('events-summary').textContent,/^Showing 0 of 0 .* There is no February 30\.$/);}finally{await cleanup(none);}
 // "Zzz" finds nothing, on any day: the line must not read as if nothing took place on March 18.
 const other=await page({search:'?q=March+18+zzz'});try{assert.match(other.doc.getElementById('events-summary').textContent,/^Showing 0 of 0 matching events · \d+ listed in total\.$/);}finally{await cleanup(other);}
 const plain=await page({search:'?q=March'});try{assert.doesNotMatch(plain.doc.getElementById('events-summary').textContent,/Taking place/);}finally{await cleanup(plain);}
});

test('“near me”: the page says that it does not know where anyone is, instead of a list from anywhere without a word',async()=>{
 let env=await page({search:'?q=tournaments+near+me'});
 try{assert.equal(env.cards().length,0);assert.match(env.list.textContent,/doesn’t know where you are\. Type a state, a city or a country/);assert.equal(env.key('events:all-dates'),undefined,'all dates would find no more');assert.ok(env.key('events:clear'));}finally{await cleanup(env);}
 env=await page({search:'?q=ATA+near+me'});
 try{assert.ok(env.cards().length>0);assert.match(env.doc.getElementById('events-summary').textContent,/not sorted by distance/);}finally{await cleanup(env);}
 env=await page({search:'?q=ATA'});try{assert.doesNotMatch(env.doc.getElementById('events-summary').textContent,/distance/);}finally{await cleanup(env);}
});

test('competitions.html has every field that the script fills, each with its label',()=>{
 const html=readFileSync(new URL('../competitions.html',import.meta.url),'utf8');
 for(const key of ['year','organization','country','state','region','kind','style','level','type']){assert.match(html,new RegExp(`<select id="ev-${key}"`),key);assert.match(html,new RegExp(`<label for="ev-${key}"[^>]*>[^<]+</label>`),key);}
 assert.match(html,/<div class="filter-field" id="ev-state-field" hidden><label for="ev-state" id="ev-state-label">State<\/label><select id="ev-state"/,'hidden until a country with states is chosen');
});

test('choosing a country with states moves no other field: a fifth column only where there is room for it, else State stands under Country',()=>{
 const css=readFileSync(new URL('../css/preview.css',import.meta.url),'utf8');
 const columns=css.split('\n').map((line,i,all)=>/\.with-state \{[^}]*grid-template-columns/.test(line)?all[i-1]:null).filter(Boolean);
 assert.equal(columns.length,1);assert.match(columns[0],/^@media \(min-width: 1200px\) \{/);
 const between=/\n@media \(min-width: 861px\) and \(max-width: 1199px\) \{([^]*?)\n\}/.exec(css)[1];
 assert.match(between,/#ev-state-field \{ grid-column: -2 \/ -1;/);
 assert.match(between,/\.with-state \{ grid-auto-flow: row dense; \}[^]*\.with-state \.event-advanced \{ grid-column: 1 \/ -2;/,'“More filters” stands beside State, which would leave a hole in a row of its own');
});

test('words typed with the filters unfolded while the list is on its way: when it arrives, the filters fold and the count comes into view',async()=>{
 const env=await page({typed:'Texas',early:env=>{const $=id=>env.doc.getElementById(id);$('ev-filters-toggle').click();$('ev-q').focus();globalThis.innerHeight=664;$('event-filters').rect={top:200,bottom:272};$('events-summary').rect={top:700,bottom:723};}});
 try{assert.equal(env.doc.getElementById('ev-filters-toggle').getAttribute('aria-expanded'),'false');assert.equal(env.doc.scrolls.length,1);is(env.doc.scrolls[0].element,env.doc.getElementById('event-filters'));is(env.doc.activeElement,env.doc.getElementById('ev-q'));}finally{delete globalThis.innerHeight;await cleanup(env);}
});

test('the last label is removed, or all of them: focus goes to the count and the page stays, unless the header covers it; spaces alone are no search and get no label',async()=>{
 for(const which of ['.filter-chip','.filter-clear'])for(const focus of [true,false]){   // Safari gives a pressed button no focus
  const env=await page({search:'?organization=AAU'}),labels=env.doc.getElementById('events-active-filters');
  try{const button=labels.querySelector(which);if(focus)button.focus();button.click();assert.equal(env.location.search,'');assert.equal(labels.hidden,true);if(focus)is(env.doc.activeElement,env.doc.getElementById('events-summary'),which);assert.deepEqual(env.doc.scrolls.map(s=>[s.element.id,s.options.block]),[['events-summary','nearest']],`${which}, ${focus}`);}finally{await cleanup(env);}
 }
 const env=await page({search:'?organization=AAU&year=2027'}),$=id=>env.doc.getElementById(id);
 try{
  const [first,second]=$('events-active-filters').querySelectorAll('.filter-chip');first.focus();first.click();is(env.doc.activeElement?.dataset.filterKey===second.dataset.filterKey,true,'the next label, while there is one');
  assert.deepEqual(env.doc.scrolls.map(s=>[s.element.id,s.options.block]),[['events-summary','nearest']],'and the new count above it is not under the header');
  $('ev-q').value='   ';$('event-filters').dispatchEvent(env.event('submit',{bubbles:true,cancelable:true}));assert.equal($('events-active-filters').querySelectorAll('.filter-chip').length,1);assert.doesNotMatch(env.location.search,/q=/);
 }finally{await cleanup(env);}
});

test('the labels stay as they are while they say the same: the minute’s refresh does not pull the page back to the one that has focus',async()=>{
 const env=await page({search:'?organization=AAU&year=2027'}),labels=env.doc.getElementById('events-active-filters'),chips=()=>labels.querySelectorAll('button');
 try{
  const [first]=chips();first.focus();first.click();const left=chips();assert.equal(left.length,2,'one label and “Clear all”');is(env.doc.activeElement,left[0]);
  const calls=left[0].focusCalls.length;env.tick();env.tick();same(chips(),left,'the same buttons');is(env.doc.activeElement,left[0]);assert.equal(left[0].focusCalls.length,calls,'and nothing asks for focus again');
  env.doc.getElementById('ev-year').value='2026';env.doc.getElementById('ev-year').dispatchEvent(env.event('change',{bubbles:true}));assert.equal(chips().length,3,'another choice still shows');
  const label=()=>chips().map(c=>c.textContent).find(t=>/^Year/.test(t));assert.match(label(),/2026/);env.doc.getElementById('ev-year').value='2027';env.doc.getElementById('ev-year').dispatchEvent(env.event('change',{bubbles:true}));assert.match(label(),/2027/,'as many labels, and other words');
 }finally{await cleanup(env);}
});

test('typing brings the count into view once it has changed; the minute’s refresh does not write the same count again',async()=>{
 const env=await page(),$=id=>env.doc.getElementById(id),count=$('events-summary');
 try{
  const box=$('ev-q');box.focus();$('event-filters').rect={top:815,bottom:887};count.rect={top:900,bottom:923};globalThis.innerHeight=664;
  box.value='Texas';box.dispatchEvent(env.event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,190));
  assert.equal(env.location.search,'?q=Texas');assert.equal(env.doc.scrolls.length,1);is(env.doc.scrolls[0].element,$('event-filters'));is(env.doc.activeElement,box);
  let written=0;const real=count.replaceChildren.bind(count);count.replaceChildren=(...a)=>{written++;return real(...a);};
  env.tick();assert.equal(written,0);
  $('event-filters').dispatchEvent(env.event('submit',{bubbles:true,cancelable:true}));is(env.doc.activeElement,count,'Search moves focus to a count that is out of sight');assert.equal(env.doc.scrolls.length,2);
 }finally{delete globalThis.innerHeight;await cleanup(env);}
});

test('the Filters button opens and closes the fields',async()=>{
 const env=await page(),button=env.doc.getElementById('ev-filters-toggle');
 try{for(const open of ['true','false']){button.click();assert.equal(button.getAttribute('aria-expanded'),open);}}finally{await cleanup(env);}
});

test('Search pressed before the list has arrived keeps what a shortcut had chosen',async()=>{
 const env=await page({search:'?organization=AAU&major=1&status=all',typed:'Olympic',early:env=>env.doc.getElementById('event-filters').dispatchEvent(env.event('submit',{bubbles:true,cancelable:true}))});
 try{assert.equal(env.doc.getElementById('ev-organization').value,'AAU');assert.equal(env.doc.getElementById('ev-major').checked,true);assert.ok(env.cards().length>0);}finally{await cleanup(env);}
});

test('each style’s forms have their own name on the cards; the list of disciplines names them all',async()=>{
 const NAMES={itf:'Patterns / tul',ata:'Songahm forms',wt:'Traditional forms'};
 for(const [style,name] of Object.entries(NAMES)){
  const env=await page({search:`?type=patterns&status=all&style=${style}`});
  try{
   assert.ok(env.cards().length>0,style);for(const card of env.cards())assert.ok(card.querySelector('.event-meta').textContent.includes(name),`${card.dataset.event}: ${name}`);
   assert.ok([...env.doc.getElementById('ev-type').options].some(o=>o.textContent.startsWith('Patterns / traditional forms (')));
  }finally{await cleanup(env);}
 }
});

test('the card of a finished ATA event has its name as text and no button to the event’s page, only the calendar it was listed in; others keep their links',async()=>{
 clock=Date.parse('2026-12-23T12:00:00Z');const env=await page({search:'?organization=ATA&status=past'});
 try{
  assert.ok(env.cards().length>20);
  for(const card of env.cards()){
   const e=data.events.find(e=>e.id===card.dataset.event),links=card.querySelectorAll('a');assert.equal(card.querySelector('h3').textContent,e.name);
   assert.deepEqual(links.map(a=>[a.textContent,a.getAttribute('href')]),[['Calendar source\u00a0↗',e.source]],e.id);assert.ok(!card.textContent.includes('Organizer’s'),e.id);
  }
 }finally{await cleanup(env);}
 clock=Date.parse('2026-12-23T12:00:00Z');for(const search of ['?organization=ATA','?organization=AAU&status=past']){
  const env=await page({search});
  try{assert.ok(env.cards().length>0);for(const card of env.cards()){const e=data.events.find(e=>e.id===card.dataset.event);assert.equal(card.querySelector('h3').querySelector('a').getAttribute('href'),e.eventUrl,e.id);assert.equal(env.key(`event:${e.id}:official`).textContent,`${linkName(e.eventUrl)}\u00a0↗`,e.id);}}finally{await cleanup(env);}
 }
});

test('an ATA event that ends while its name or its button has the focus keeps the focus on its name',async()=>{
 const last=data.events.filter(e=>e.organization==='ATA'&&e.end).sort((a,b)=>a.end.localeCompare(b.end)).at(-1);
 for(const control of ['title','official']){
  clock=Date.parse(`${last.start}T12:00:00Z`);const env=await page({search:`?organization=ATA&status=all&q=${encodeURIComponent(last.name)}`});
  try{
   env.key(`event:${last.id}:${control}`).focus();clock=Date.parse(`${last.end}T12:00:00Z`)+3*86400000;env.tick();
   const active=env.doc.activeElement;assert.equal(fk(active),`event:${last.id}:title`,control);assert.equal(active.tagName,'H3');
  }finally{await cleanup(env);}
 }
});

test('a card says when no discipline is stated: “yet” only while the event is still to come',async()=>{
 for(const [search,words] of [['?organization=ITF+(Vienna)','Not stated yet'],['?organization=ITF+(Vienna)&status=past','Not stated']]){
  clock=Date.parse('2026-12-23T12:00:00Z');const env=await page({search});let seen=0;
  try{for(const card of env.cards()){const e=data.events.find(e=>e.id===card.dataset.event);if(!e.eventTypes.length){seen++;assert.ok(card.querySelector('.event-meta').textContent.endsWith(`${disciplinesTitle(e,/past/.test(search))}${words}`),e.id);}}assert.ok(seen>5);}finally{await cleanup(env);}
 }
});

test('the State menu stands beside the United States and Canada: only states with events, counted, in the address, as a label, and gone with the country',async()=>{
 const env=await page(),$=id=>env.doc.getElementById(id),field=$('ev-state-field'),state=$('ev-state'),now=new RealDate(clock);
 const choose=(id,value)=>{const s=$(id);s.focus();s.value=value;s.dispatchEvent(env.event('change',{bubbles:true}));},labels=()=>$('events-active-filters').querySelectorAll('.filter-chip').map(c=>c.textContent.trim()),count=f=>filterEvents(data.events,{...DEFAULT_FILTERS,...f},now).length;
 try{
  assert.equal(field.hidden,true,'no menu without a country that has states');choose('ev-country','Italy');assert.equal(field.hidden,true);
  choose('ev-country','United States');assert.equal(field.hidden,false);is(env.doc.activeElement,$('ev-country'),'the focus stays');assert.equal($('ev-state-label').textContent,'State');
  const [all,...rest]=state.options;assert.equal(all.textContent,`All states (${count({country:'United States'})})`);assert.ok(rest.length>20);assert.deepEqual(rest.map(o=>o.value),rest.map(o=>o.value).sort());
  for(const o of rest){const n=count({country:'United States',state:o.value});assert.ok(n>0);assert.equal(o.textContent,`${o.value} (${n})`);}
  choose('ev-state','Texas');assert.equal(env.location.search,'?country=United+States&state=Texas');assert.deepEqual(labels(),['Country: United States','State: Texas']);assert.match($('events-summary').textContent,new RegExp(` of ${count({country:'United States',state:'Texas'})} matching`));is(env.doc.activeElement,state);
  // Another choice shortens the menu, but never takes away what is chosen.
  choose('ev-organization','ATU');assert.equal(state.value,'Texas');assert.ok(state.options.some(o=>o.textContent==='Texas (0)'));assert.ok(state.options.length<5);choose('ev-organization','all');
  // Its label takes it away alone; another country takes it along, and Canada has provinces.
  $('events-active-filters').querySelectorAll('.filter-chip')[1].click();assert.equal(env.location.search,'?country=United+States');assert.equal(state.value,'all');
  choose('ev-state','Texas');assert.ok(!$('ev-country').options.find(o=>o.value==='Canada').disabled,'the way to another country is open');
  choose('ev-country','Canada');assert.equal(env.location.search,'?country=Canada');assert.equal($('ev-state-label').textContent,'Province');assert.match(state.options[0].textContent,/^All provinces \(/);assert.ok(state.options.some(o=>o.value==='British Columbia'));
  choose('ev-state','British Columbia');assert.deepEqual(labels(),['Country: Canada','Province: British Columbia']);$('events-active-filters').querySelectorAll('.filter-chip')[0].click();assert.equal(env.location.search,'');assert.equal(field.hidden,true);
  // Back with the focus in the menu: it goes, and the focus goes to Country.
  choose('ev-country','United States');state.focus();env.history.replaceState(null,'','/competitions.html');env.win.dispatchEvent(env.event('popstate'));assert.equal(field.hidden,true);is(env.doc.activeElement,$('ev-country'));
 }finally{await cleanup(env);}
 const linked=await page({search:'?country=United+States&state=Texas'});try{assert.equal(linked.doc.getElementById('ev-state').value,'Texas');assert.ok(linked.cards().length>0);for(const card of linked.cards())assert.match(card.querySelector('.event-location').textContent,/, TX, United States$/);}finally{await cleanup(linked);}
});

test('“Calendar source”, the only link on the card of a finished ATA event, is a finger high',()=>{
 const css=readFileSync(new URL('../css/preview.css',import.meta.url),'utf8');
 assert.match(css,/^\.event-footer \.text-link \{ padding-block: 11px; margin-block: -11px; \}/m);
});

/* ---- Saved events ---- */
const kept=()=>JSON.parse(localStorage.getItem(SAVED_KEY)||'{"events":[]}').events;
const saveOf=(env,id)=>env.key(`event:${id}:save`),tabOf=env=>env.doc.querySelector('[data-status="saved"]'),said=env=>env.doc.getElementById('events-summary').textContent;
const COMING=['usatkd-florida-state-championship-2027','aau-georgia-state-championship-2027'],PAST='itfv-10961',event=id=>data.events.find(e=>e.id===id);
const GONE={id:'left-the-list',name:'Old Spring Open',year:2027,start:'2027-03-12',end:'2027-03-14',location:'Tulsa, OK',url:'https://example.org/open'};

test('Save keeps the event as it is, on the same button and with the focus; the tab counts it, and the first time a line says where it is kept',async()=>{
 const env=await page();
 try{
  const [a,b]=env.cards().map(c=>c.dataset.event),button=saveOf(env,a);
  assert.equal(button.textContent,'Save');assert.equal(button.getAttribute('aria-pressed'),'false');assert.equal(tabOf(env).textContent,'Saved (0)');
  button.focus();button.click();
  is(saveOf(env,a),button,'the same button');is(env.doc.activeElement,button);
  assert.equal(button.textContent,'Saved','the word changes, not only a color');assert.equal(button.getAttribute('aria-pressed'),'true');assert.equal(button.getAttribute('aria-label'),`Saved: ${event(a).name}`);
  assert.equal(tabOf(env).textContent,'Saved (1)');assert.deepEqual(kept(),[savedRecord(event(a))]);assert.deepEqual(Object.keys(kept()[0]).sort(),['end','id','location','name','start','url','year']);
  await new Promise(r=>setTimeout(r,130));const note=env.doc.querySelector('.save-note');
  assert.match(note.textContent,/^Saved in this browser only\./);assert.equal(note.getAttribute('role'),'status');assert.equal(note.closest('[data-event]').dataset.event,a);
  saveOf(env,b).click();is(env.doc.querySelector('.save-note'),null,'said once');assert.equal(tabOf(env).textContent,'Saved (2)');
  button.click();assert.equal(button.textContent,'Save');assert.deepEqual(kept().map(e=>e.id),[b]);
 }finally{await cleanup(env);}
});

test('where the browser keeps nothing, Save works on this page and says that it will be gone',async()=>{
 const env=await page({refuse:true});
 try{
  const [a]=env.cards().map(c=>c.dataset.event);saveOf(env,a).click();assert.equal(saveOf(env,a).textContent,'Saved');
  await new Promise(r=>setTimeout(r,130));assert.match(env.doc.querySelector('.save-note').textContent,/does not let TKDflow keep saved events/);
  tabOf(env).click();assert.deepEqual(env.cards().map(c=>c.dataset.event),[a]);assert.match(env.doc.getElementById('events-saved').textContent,/does not let TKDflow keep saved events/);
 }finally{await cleanup(env);}
});

test('the Saved view: only those, whatever was searched for, soonest first and what is over last; it is in the address, and Back leaves it',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');
 const env=await page({search:'?organization=ATU',stored:[PAST,...COMING].map(id=>savedRecord(event(id)))}),ids=()=>env.cards().map(c=>c.dataset.event);
 try{
  assert.equal(tabOf(env).textContent,'Saved (3)','the filter does not change the number');tabOf(env).click();
  assert.equal(env.location.search,'?status=saved');assert.equal(tabOf(env).getAttribute('aria-pressed'),'true');
  assert.deepEqual(ids(),[COMING[1],COMING[0],PAST]);assert.equal(said(env),'Showing 3 of 3 saved events.');
  const clear=env.doc.getElementById('events-saved').querySelectorAll('button').find(b=>/Remove 1 past event/.test(b.textContent));clear.focus();clear.click();
  assert.deepEqual(ids(),[COMING[1],COMING[0]]);assert.deepEqual(kept().map(e=>e.id),COMING);is(env.doc.activeElement,env.doc.getElementById('events-summary'),'the button is gone, the count has the focus');
  const org=env.doc.getElementById('ev-organization');org.value='AAU';org.dispatchEvent(env.event('change',{bubbles:true}));assert.deepEqual(ids(),[COMING[1]]);assert.equal(env.location.search,'?status=saved&organization=AAU');
  env.doc.querySelector('.filter-clear').click();assert.equal(env.location.search,'?status=saved','clearing the filters stays among the saved events');
  env.history.pushState(null,'','/competitions.html?organization=ATU');env.win.dispatchEvent(env.event('popstate'));assert.equal(tabOf(env).getAttribute('aria-pressed'),'false');assert.equal(env.doc.getElementById('events-saved').hidden,true);
 }finally{await cleanup(env);}
});

test('among the saved events, one that is let go of stays in its place until another view is chosen, so that a slip can be undone',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const env=await page({search:'?status=saved',stored:COMING.map(id=>savedRecord(event(id)))}),ids=()=>env.cards().map(c=>c.dataset.event);
 try{
  const before=ids();saveOf(env,COMING[1]).click();assert.deepEqual(ids(),before);assert.equal(saveOf(env,COMING[1]).textContent,'Save');assert.equal(said(env),'Showing 1 of 1 saved event. 1 removed: press “Save” to keep it.','two cards, one saved event');env.tick();assert.deepEqual(ids(),before);
  saveOf(env,COMING[1]).click();assert.equal(tabOf(env).textContent,'Saved (2)');assert.equal(said(env),'Showing 2 of 2 saved events.');saveOf(env,COMING[1]).click();
  env.doc.querySelector('[data-status="upcoming"]').click();tabOf(env).click();assert.deepEqual(ids(),[COMING[0]]);
  saveOf(env,COMING[0]).click();env.doc.querySelector('[data-status="upcoming"]').click();tabOf(env).click();
  assert.equal(env.cards().length,0);assert.equal(said(env),'You have no saved events.');assert.match(env.list.textContent,/Press “Save” on an event/);
 }finally{await cleanup(env);}
});

test('a date or place that changed is said on the card, wherever it is shown, and the tab has a sign, until the new one is saved',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const id=COMING[0],now=event(id);
 const env=await page({search:'?q=Florida+USATKD',stored:[{...savedRecord(now),start:'2027-03-05',end:'2027-03-07'},{...savedRecord(event(COMING[1])),location:'Atlanta, GA, United States'}]});
 const change=()=>env.cards().find(c=>c.dataset.event===id).querySelector('.event-change');
 try{
  assert.match(change().textContent,/^The date changed since you saved it: February 14, 2027 instead of March 5\s?–\s?7, 2027\./);
  assert.equal(tabOf(env).textContent,'Saved (2), 2 changed');
  const accept=env.key(`event:${id}:accept`);assert.equal(accept.textContent,'Save the new date');accept.focus();accept.click();
  is(change(),null);assert.equal(fk(env.doc.activeElement),`event:${id}:title`,'the card keeps the focus');assert.equal(kept().find(e=>e.id===id).start,now.start);assert.equal(tabOf(env).textContent,'Saved (2), 1 changed');
  tabOf(env).click();assert.match(said(env),/ 1 has changed since you saved it\.$/);
  const place=env.cards().find(c=>c.dataset.event===COMING[1]).querySelector('.event-change');assert.match(place.textContent,/^The place changed since you saved it: Austell, GA, United States instead of Atlanta, GA, United States\./);assert.match(place.textContent,/Save the new place/);
 }finally{await cleanup(env);}
});

test('a saved event that has left the list keeps its name and old dates, and can be removed; one that is over by now asks for nothing',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const env=await page({search:'?status=saved',stored:[{...GONE,id:'long-over',start:'2026-02-01',end:'2026-02-01'},GONE,savedRecord(event(COMING[0])),{id:'bad',name:'Bad link',start:'2027-05-01',end:'2027-05-01',url:'javascript:alert(1)'}]});
 try{
  assert.deepEqual(env.cards().map(c=>c.dataset.event),[COMING[0],GONE.id,'bad','long-over']);const card=env.cards()[1];
  assert.match(card.textContent,/Old Spring Open.*Mar 12, 2027 – Mar 14, 2027.*TKDflow no longer lists this event\. It may have been moved or canceled\. Check the organizer’s page\./);
  assert.equal(env.key(`event:${GONE.id}:official`).href,GONE.url);assert.equal(env.key('event:bad:official'),undefined,'only web addresses');assert.doesNotMatch(env.cards()[3].textContent,/Check the organizer/);
  const remove=env.key(`event:${GONE.id}:save`);remove.focus();remove.click();assert.ok(!kept().some(e=>e.id===GONE.id));assert.equal(env.cards().length,3);isnt(env.doc.activeElement,env.doc.body,'the focus is still in the list');
 }finally{await cleanup(env);}
});

test('one button makes one file with the saved events that are still to come and their deadlines',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const tba=data.events.find(e=>e.dateStatus==='tba'&&e.year===2027),env=await page({search:'?status=saved',stored:[...[PAST,...COMING].map(event),tba].map(savedRecord)});
 const real=[URL.createObjectURL,URL.revokeObjectURL];let blob;URL.createObjectURL=b=>{blob=b;return 'blob:x';};URL.revokeObjectURL=()=>{};
 try{
  const button=env.doc.getElementById('events-saved').querySelector('.btn-primary');assert.equal(button.textContent,'Add 2 events to calendar');assert.match(env.doc.getElementById('events-saved').textContent,/Saved events that are not in it: 1\swithout a firm date\./);
  const later=globalThis.setTimeout;globalThis.setTimeout=()=>0;button.click();globalThis.setTimeout=later;   // the file is let go of after 30 seconds, which nobody has to wait for here
  const entries=parseCalendar(await blob.text()).events;
  assert.deepEqual(entries.map(e=>[e.SUMMARY,e.start]).sort(),COMING.map(event).flatMap(e=>[[e.name,e.start],[`Registration closes: ${e.name}`,e.registrationDeadline]]).sort());
  for(const id of COMING)assert.match(env.cards().find(c=>c.dataset.event===id).textContent,/Registration closesJan 31, 2027|RegistrationCheapest until Jan 5, last day Feb 5, 2027/);
 }finally{[URL.createObjectURL,URL.revokeObjectURL]=real;await cleanup(env);}
});

/** The list with some events changed: {id: {status: 'cancelled'}}. */
const changedList=changes=>({...data,events:data.events.map(e=>changes[e.id]?{...e,...changes[e.id]}:e)});
const panelOf=env=>env.doc.getElementById('events-saved').textContent.replace(/\u00a0/g,' '),inPanel=(env,k)=>env.doc.getElementById('events-saved').querySelectorAll('[data-fk]').find(n=>n.dataset.fk===k),cardOf=(env,id)=>env.cards().find(c=>c.dataset.event===id);

test('a saved event that is canceled or postponed is told like a moved date, is never “without a firm date”, and can be kept without the sign',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const [off,late]=COMING;
 const env=await page({data:changedList({[off]:{status:'cancelled'},[late]:{status:'postponed'}}),stored:COMING.map(id=>savedRecord(event(id)))});
 try{
  assert.equal(tabOf(env).textContent,'Saved (2), 2 changed');tabOf(env).click();assert.match(said(env),/ 2 have changed since you saved them\.$/);
  assert.match(cardOf(env,off).querySelector('.event-change').textContent,/^This event was canceled\.An entry that you added to your calendar earlier stays there until you delete it\./);
  assert.match(cardOf(env,late).querySelector('.event-change').textContent,/^This event was postponed\.An entry that you added to your calendar earlier does not change by itself\./);
  assert.match(panelOf(env),/No saved event can go into your calendar now: 1 postponed, 1 canceled\./);assert.doesNotMatch(panelOf(env),/firm date/);
  for(const id of COMING)assert.doesNotMatch(cardOf(env,id).textContent,/Registration closes/,'nobody can enter');
  const accept=env.key(`event:${off}:accept`);accept.focus();accept.click();
  is(cardOf(env,off).querySelector('.event-change'),null);assert.equal(tabOf(env).textContent,'Saved (2), 1 changed');assert.equal(kept().find(e=>e.id===off).status,'cancelled');isnt(env.doc.activeElement,env.doc.body);
 }finally{await cleanup(env);}
});

test('a canceled event is over once its days have gone by; a postponed one stays, first, until its new date is there',async()=>{
 const [off,late]=COMING,next='usatkd-u-s-open-championships-2027';clock=Date.parse('2027-03-10T12:00:00Z');
 const env=await page({search:'?status=saved',data:changedList({[off]:{status:'cancelled'},[late]:{status:'postponed'}}),stored:[...COMING,next].map(id=>savedRecord(event(id)))});
 try{
  assert.deepEqual(env.cards().map(c=>c.dataset.event),[late,next,off]);assert.equal(tabOf(env).textContent,'Saved (3), 1 changed');is(cardOf(env,off).querySelector('.event-change'),null);
  inPanel(env,'saved:clear').click();assert.deepEqual(kept().map(e=>e.id),[late,next]);
 }finally{await cleanup(env);}
});

test('the Saved view says why an event is not in the calendar file, also when none is, and then does not send anyone to the calendar',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const tba=data.events.filter(e=>e.dateStatus==='tba'&&e.year===2027).slice(0,2).map(savedRecord);
 let env=await page({search:'?status=saved',stored:tba});
 try{is(inPanel(env,'saved:calendar'),undefined);assert.match(panelOf(env),/No saved event can go into your calendar now: 2 without a firm date\./);assert.doesNotMatch(panelOf(env),/put the dates in your calendar/);}finally{await cleanup(env);}
 clock=Date.parse('2026-12-24T12:00:00Z');env=await page({search:'?status=saved',stored:[GONE,savedRecord(event(COMING[0]))]});
 try{assert.match(panelOf(env),/put the dates in your calendar too\..*Add 1 event to calendar.*Saved events that are not in it: 1 no longer listed\./);}finally{await cleanup(env);}
 clock=Date.parse('2026-12-24T12:00:00Z');env=await page({search:'?status=saved',stored:[savedRecord(event(PAST))]});
 try{assert.doesNotMatch(panelOf(env),/No saved event can/,'what is over is not missing');}finally{await cleanup(env);}
});

test('“This month” stays among the saved events; if none is in it, the way to the whole list says where it goes',async()=>{
 clock=Date.parse('2027-02-10T12:00:00Z');let env=await page({search:'?status=saved',stored:[...COMING,'usatkd-u-s-open-championships-2027'].map(id=>savedRecord(event(id)))});
 try{
  env.doc.getElementById('ev-this-month').click();assert.equal(env.location.search,'?status=saved&month=2027-02');
  assert.deepEqual(env.cards().map(c=>c.dataset.event).sort(),COMING.filter(id=>event(id).start.startsWith('2027-02')).sort());assert.equal(tabOf(env).getAttribute('aria-pressed'),'true');
 }finally{await cleanup(env);}
 clock=Date.parse('2026-12-24T12:00:00Z');env=await page({search:'?status=saved',stored:[savedRecord(event(COMING[0]))]});
 try{env.doc.getElementById('ev-this-month').click();assert.equal(env.cards().length,0);assert.equal(env.key('events:all-dates').textContent,'Look among all events');assert.match(env.list.textContent,/None of your saved events match/);}finally{await cleanup(env);}
});

test('the link among the saved events opens the part about whole calendars and goes to it',async()=>{
 const env=await page({search:'?status=saved',stored:COMING.map(id=>savedRecord(event(id)))}),part=env.doc.getElementById('whole-calendars');
 try{env.doc.getElementById('events-saved').querySelector('.text-link').click();assert.equal(part.open,true);is(env.doc.activeElement,part.querySelector('summary'));is(env.doc.scrolls.at(-1).element,part);assert.equal(env.location.search,'?status=saved');}finally{await cleanup(env);}
});

test('what another tab saves appears here; unreadable data is no error',async()=>{
 const env=await page({stored:'{broken'});
 try{
  assert.equal(tabOf(env).textContent,'Saved (0)');const id=env.cards()[0].dataset.event;localStorage.setItem(SAVED_KEY,JSON.stringify({version:1,events:[savedRecord(event(id)),null,{id:5}]}));
  env.win.dispatchEvent(Object.assign(env.event('storage'),{key:SAVED_KEY}));assert.equal(tabOf(env).textContent,'Saved (1)');assert.equal(saveOf(env,id).textContent,'Saved');
 }finally{await cleanup(env);}
});

test('“Add a whole calendar” offers only calendars with coming events, and its link and address follow the choice to a file that is there',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');const env=await page(),$=id=>env.doc.getElementById(id);
 try{
  assert.equal($('whole-calendars').hidden,false);const choice=$('feed-choice'),names=choice.options.map(o=>o.textContent);
  assert.match(names[0],/^United States \(\d+ coming\)$/);assert.ok(names.some(n=>n.startsWith('AAU (')));assert.ok(!names.some(n=>n.startsWith('Australian')),'nothing is coming there');
  for(const [i,option] of choice.options.entries()){choice.selectedIndex=i;choice.dispatchEvent(env.event('change'));assert.equal($('feed-subscribe').href,`webcal://tkdflow.com/${option.value}`);assert.equal($('feed-address').value,`https://tkdflow.com/${option.value}`);assert.ok(readFileSync(new URL(`../${option.value}`,import.meta.url)).length);}
 }finally{await cleanup(env);}
});

test('a card names the last day of the lowest fee while it is ahead, and after it only the last day to register',async()=>{
 const id='aau-ohio-district-qualifier-2027';
 for(const [now,want] of [['2027-02-28T20:00:00Z','RegistrationCheapest until Feb 28, last day Mar 29, 2027'],['2027-03-02T12:00:00Z','Registration closesMar 29, 2027']]){
  clock=Date.parse(now);const env=await page({search:'?q=ohio+district'});
  try{assert.ok(cardOf(env,id).querySelector('.event-meta').textContent.includes(want),now);
   if(now.startsWith('2027-02')){clock=Date.parse('2027-03-02T12:00:00Z');env.tick();assert.ok(cardOf(env,id).querySelector('.event-meta').textContent.includes('Registration closesMar 29, 2027'),'an open page follows');}
  }finally{await cleanup(env);}
 }
 clock=Date.parse('2026-12-24T12:00:00Z');const env=await page({search:'?q=super+regional+south'});
 try{assert.match(cardOf(env,'aau-super-regional-south-2027').textContent,/Cheapest until Dec 25, 2026, last day Feb 3, 2027/,'two years are both named');}finally{await cleanup(env);}
});

test('a card leads to the checklists of its organization, only for something to compete in that is still ahead; links that leave the site have the arrow',async()=>{
 clock=Date.parse('2026-12-24T12:00:00Z');
 for(const [search,href,text] of [['?organization=AAU','aau','AAU'],['?organization=ATA','ata','ATA'],['?organization=USATKD','usatkd','USA Taekwondo'],['?organization=ATU','atu','ATU'],['?organization=WT'],['?organization=AAU&status=past']]){
  const env=await page({search});
  try{
   assert.ok(env.cards().length>0,search);
   for(const card of env.cards()){
    const e=data.events.find(e=>e.id===card.dataset.event),guide=env.key(`event:${e.id}:guide`);
    if(!href||['Camp','Seminar','Selection'].includes(e.kind))assert.ok(!guide,e.id);
    else assert.deepEqual([guide.textContent,guide.getAttribute('href'),guide.getAttribute('target')],[`Checklist for this ${text} event`,`/first-tournament.html?org=${href}#ft-checklist`,null],e.id);
    for(const a of card.querySelectorAll('a'))assert.equal(a.getAttribute('target')==='_blank',a.textContent.endsWith('\u00a0↗'),`${e.id}: ${a.textContent}`);
   }
  }finally{await cleanup(env);}
 }
});

test('ATA and ATU have their full names on the card and in the filter; an event without dates says “No date yet” everywhere',async()=>{
 const NAMES={ATA:'ATA (American Taekwondo Association)',ATU:'ATU (American Taekwondo United)'};
 for(const [org,name] of Object.entries(NAMES)){
  const env=await page({search:`?organization=${org}&status=all`});
  try{
   assert.ok(env.cards().length>0,org);for(const card of env.cards())assert.equal(card.querySelectorAll('.badge').filter(b=>b.textContent===name).length,1,`${org}: once`);
   const option=env.doc.getElementById('ev-organization').querySelectorAll('option').find(o=>o.getAttribute('value')===org||o.value===org);assert.ok(option.textContent.startsWith(`${name} (`),option.textContent);
  }finally{await cleanup(env);}
 }
 const env=await page({search:'?status=announced'});
 try{for(const card of env.cards()){assert.match(card.textContent,/No date yet/);assert.match(card.textContent,/no date yet|No date yet/);assert.doesNotMatch(card.textContent,/TBA|[Dd]ates to be announced/);}assert.ok(env.cards().length>0);}finally{await cleanup(env);}
 for(const file of ['competitions.html','js/pages/events.js','js/pages/search.js','js/lib/saved-events.js','scripts/build-event-pages.mjs'])assert.doesNotMatch(readFileSync(new URL(`../${file}`,import.meta.url),'utf8'),/Dates TBA|[Dd]ates to be announced/,file);
});

test('“kids sparring” finds nothing, and one press searches without the word that the list cannot answer; “local” is not near you, and the page says so',async()=>{
 const winter=()=>{clock=Date.parse('2026-12-26T12:00:00Z');};   // the last event with “Kids” in its name is over
 winter();const env=await page({search:'?q=kids+sparring'});
 try{
  assert.equal(env.cards().length,0);const again=env.key('events:rest');assert.match(again.textContent,/^See \d+ events? for “sparring”$/);const count=Number(again.textContent.match(/\d+/)[0]);assert.ok(count>0);
  assert.match(env.list.textContent,/which ages may enter\. Look without that word, and ask the organizer\./);
  again.focus();again.click();await settle(4);
  assert.ok(env.cards().length>0);assert.equal(env.doc.getElementById('ev-q').value,'sparring');assert.equal(env.location.search,'?q=sparring');assert.match(env.doc.getElementById('events-summary').textContent,new RegExp(`of ${count} matching`));
  assert.notEqual(env.doc.activeElement,env.doc.body,'the button is gone, and the keyboard is still in the list');
 }finally{await cleanup(env);}
 for(const [q,said] of [['local+tournament',true],['tournament',false]]){const one=await page({search:`?q=${q}`});try{assert.ok(one.cards().length>0);assert.equal(/“Local” finds the local and regional events of every country\. For those near you, type your state or city\./.test(one.doc.getElementById('events-summary').textContent),said,q);}finally{await cleanup(one);}}
});
test('nothing found: the page says what was not found and what may help, and offers all dates only where they have more',async()=>{
 const at=async(search,then)=>{const env=await page({search});try{assert.equal(env.cards().length,0,search);await then(env,env.list.textContent);}finally{await cleanup(env);}};
 await at('?q=43215',(env,text)=>{assert.match(text,/Nothing found for “43215”\. The list has no ZIP codes\. Type a state or a city/);assert.equal(env.key('events:all-dates'),undefined);assert.ok(env.key('events:clear'));});
 await at('?q=beginner',(env,text)=>{assert.match(text,/doesn’t say which events take beginners/);assert.equal(env.key('events:beginner').getAttribute('href'),'/first-tournament.html#ft-parents-beginner');assert.equal(env.key('events:all-dates'),undefined);});
 assert.match(readFileSync(new URL('../first-tournament.html',import.meta.url),'utf8'),/<h3 id="ft-parents-beginner">May a beginner enter\?<\/h3>/);
 // The other words of parents: what the list does not say, and the place in the guide that does.
 const guide=readFileSync(new URL('../first-tournament.html',import.meta.url),'utf8');
 for(const [q,said,key,id] of [['kids',/Nothing found for “kids”\. The list doesn’t say which ages may enter\. Search for a state or a city, and ask the organizer\./,'age','ft-parents'],['yellow+belt',/doesn’t say which events take beginners/,'beginner','ft-parents-beginner'],['free',/The list has no prices\./,'cost','ft-parents-cost'],
  ['small+tournament',/doesn’t say how big an event is\. Ask your school/,'size','ft-levels-local'],['tickets',/has nothing for spectators\. The tournament guide has a part for parents\./,'family','ft-parents']])
  {clock=Date.parse('2026-12-26T12:00:00Z');await at(`?q=${q}`,(env,text)=>{assert.match(text,said,q);assert.doesNotMatch(text,/Check the spelling|among these dates/,q);assert.equal(env.key(`events:${key}`).getAttribute('href'),`/first-tournament.html#${id}`,q);assert.ok(guide.includes(`id="${id}"`),id);assert.equal(env.key('events:rest'),undefined,'nothing else was asked');});}
 await at('?q=xyzzy',(env,text)=>{assert.match(text,/Nothing found for “xyzzy”\. Check the spelling/);assert.doesNotMatch(text,/combination|all dates/);});
 await at('?q=xyzzy&country=United+States',(env,text)=>assert.match(text,/with the filters you chose\. Remove a filter above\./));
 // Over already: all dates have it, and the button leads there.
 await at('?month=2026-02',(env,text)=>{assert.match(text,/No events match this combination\. Remove a selection above or try all dates\./);env.key('events:all-dates').click();assert.ok(env.cards().length>0);});
});

test('year and organization count among “More filters”, the discipline does not; an address with an organization works and leaves them folded',async()=>{
 const count=async search=>{const env=await page({search});try{return [env.doc.getElementById('event-filter-count').textContent,Boolean(env.doc.querySelector('.event-advanced').open),env.doc.getElementById('ev-organization').value,env.doc.getElementById('ev-type').value];}finally{await cleanup(env);}};
 assert.deepEqual(await count('?organization=AAU&year=2027&type=sparring'),['(2 active)',false,'AAU','sparring']);
 assert.deepEqual(await count('?type=sparring&country=United+States'),['',false,'all','sparring']);
 assert.deepEqual(await count('?level=national&organization=AAU'),['(2 active)',true,'AAU','all']);
});

test('a non-ATA card warns about conflicting dates before registration and omits internal review text',async()=>{
 const clockBefore=clock;
 clock=Date.parse('2026-12-27T12:00:00Z');
 const sample={...data.events.find(e=>e.id==='aau-georgia-state-championship-2027'),notes:'AAU pages disagree (checked 2026-12-27). The flyer lists February 6. The directory lists February 6–7.'};
 const env=await page({data:{...data,events:[sample]}});
 try{
  assert.equal(env.cards().length,1);
  const note=env.cards()[0].querySelector('.event-notes').textContent;
  assert.match(note,/^The organizer’s own pages do not agree: ask before you sign up\./);
  assert.match(note,/February 6–7/);
  assert.doesNotMatch(note,/checked 2026/);
 }finally{clock=clockBefore;await cleanup(env);}
});
