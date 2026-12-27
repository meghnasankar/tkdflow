/* Sourced worldwide events, with independent URL-backed filters.
   Re-renders (filters, the one-minute status ticker, returning to the tab,
   Back/Forward) reuse unchanged cards and option nodes, so keyboard focus and
   an open select survive. Focus moves only after an explicit Show more or
   Search, or when what had it is gone. */
import {DEFAULT_FILTERS,filterEvents,unstatedCount,eventStatus,isOver,registrationState,createTicker,needsTicking,currentMonth,eventStatuses,eventFacetCounts,eventFiltersFromParams,eventFiltersToParams,entryNote,otherNotes,eventPage,cheapestUntil,disciplinesTitle,linkName,regionName,STATE_WORDS,asksNearby,daysInWords,LABELS,LEARNING,NO_DATE,disciplineName,missedBy,withoutMissed,asksLocal,validateEvents} from '../lib/events.js';
import {loadInto,showEmpty} from '../lib/data.js';
import {h,replaceChildren,safeHref} from '../lib/dom.js';
import {icon} from '../lib/icons.js';
import {renderFilterChips} from '../lib/filter-chips.js';
import {canExportEvent,downloadEventCalendar,downloadEventsCalendar,calendarFeeds} from '../lib/event-calendar.js';
import {SAVED_KEY,createSavedStore,changeSince,goneEvent} from '../lib/saved-events.js';
import {eventChecklist} from '../lib/tournament-guide.js';
import {copyText} from '../lib/lesson-nav.js';
import {SITE} from '../config.js';
import {keepFocus,findKey,focusTarget,setHidden} from '../lib/focus-keep.js';
import {fillBox,filtersButton,followTyping,sayCount,showCount} from '../lib/search-view.js';
const $=id=>document.getElementById(id);
const STATUS={past:'Past',ongoing:'Happening now',upcoming:'Upcoming',announced:NO_DATE,cancelled:'Canceled',postponed:'Postponed'};
const SELECT_KEYS=['year','organization','country','region','kind','style','level','type'];
const ALL_LABELS={year:'All years',organization:'All organizations',country:'All countries',region:'All regions',kind:'All event formats',style:'All styles',level:'All levels',type:'All disciplines'};
const FIELD_LABELS={year:'Year',organization:'Organization',country:'Country',region:'Region',kind:'Format',style:'Style',level:'Level',type:'Discipline',month:'Month',q:'Search',status:'Dates',major:'Major championships only',unstated:'Including disciplines not stated'};
let filters={...DEFAULT_FILTERS},limit=24,doc=null,searchTimer,byId=new Map(),list=[];
const store=createSavedStore();
/** Among the saved events, one that is let go of stays in its place until another view is chosen: a slip of the finger is undone with a second
 *  press, and the list does not jump. */
const letGo=new Set();
const ticker=createTicker(()=>render(),{intervalMs:60000});
const fmt=iso=>new Intl.DateTimeFormat('en-US',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${iso}T00:00:00Z`));
function flag(code){return /^[A-Z]{2}$/.test(code||'')?[...code].map(c=>String.fromCodePoint(c.charCodeAt(0)+127397)).join(''):'';}
/** The last day to register, and before it the last day of the lowest fee: the deadline alone would name the most expensive day. */
function registration(ev,now){
 const cheap=cheapestUntil(ev,now),last=fmt(ev.registrationDeadline);if(!cheap)return ['Registration closes',last];
 const until=fmt(cheap),sameYear=cheap.slice(0,4)===ev.registrationDeadline.slice(0,4);
 return ['Registration',`Cheapest until ${sameYear?until.replace(/, \d{4}$/,''):until}, last day ${last}`];
}
/** A link that leaves the site, with the sign that says so. */
const leaves=(href,words,props)=>h('a',{href,target:'_blank',rel:'noopener noreferrer',...props},words,h('span',{'aria-hidden':'true'},'\u00a0↗'));
/** Update a select in place: option nodes are only created when the set of
 *  values changes; otherwise only changed labels/disabled flags are written,
 *  so an open list or keyboard position is not disturbed. */
function options(key,values,counts,all=ALL_LABELS[key]) {
 const select=$(`ev-${key}`);
 const wanted=[{value:'all',label:`${all} (${counts.all})`,disabled:false},...values.map(value=>({
  value:String(value),label:`${LABELS[key]?.[value]||value} (${counts[value]||0})`,disabled:!counts[value]&&String(filters[key])!==String(value),
 }))];
 const current=[...select.options];
 if(current.length!==wanted.length||current.some((o,i)=>o.value!==wanted[i].value)){
  replaceChildren(select,...wanted.map(w=>h('option',{value:w.value,disabled:w.disabled},w.label)));
 }else current.forEach((o,i)=>{
  if(o.textContent!==wanted[i].label)o.textContent=wanted[i].label;
  if(o.disabled!==wanted[i].disabled)o.disabled=wanted[i].disabled;
 });
 if(select.value!==String(filters[key]))select.value=String(filters[key]);
}
/** An event that was saved and is not in the list any more: what is known is what was kept. */
function goneCard(ev,now){
 const href=safeHref(ev.url),over=isOver(ev,now);
 return h('article',{class:'event-card gone','data-event':ev.id},h('div',{class:'strip','aria-hidden':'true'}),h('div',{class:'event-body'},
  h('div',{class:'example-meta'},h('span',{class:'badge badge-muted'},over?'Past':'No longer listed')),
  h('h3',{'data-fk':`event:${ev.id}:title`},ev.name),ev.location?h('p',{class:'event-location'},ev.location):null,
  h('dl',{class:'event-meta'},h('div',{},h('dt',{},'Dates when you saved it'),h('dd',{},datesOf(ev)))),
  h('p',{class:'event-notes event-entry'},`TKDflow no longer lists this event.${over?'':' It may have been moved or canceled. Check the organizer’s page.'}`),
  h('div',{class:'event-footer'},h('div',{class:'event-links'},h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':`event:${ev.id}:save`,'aria-label':`Remove ${ev.name} from your saved events`,on:{click:()=>{store.remove([ev.id]);render();}}},'Remove'),
   href&&!over?leaves(href,linkName(href),{class:'btn btn-secondary btn-sm','data-fk':`event:${ev.id}:official`}):null))));
}
const datesOf=ev=>ev.start?(ev.start===ev.end?fmt(ev.start):`${fmt(ev.start)} – ${fmt(ev.end)}`):ev.year?`${ev.year} · no date yet`:NO_DATE;
/** Word, sign and state of the button. It is changed in place, so that it keeps the focus and a finger's second press. */
function showSaved(button,ev,saved){
 if(!button||button.getAttribute('aria-pressed')===String(saved))return;
 button.setAttribute('aria-pressed',String(saved));button.setAttribute('aria-label',`${saved?'Saved':'Save'}: ${ev.name}`);
 replaceChildren(button,icon('bookmark'),saved?'Saved':'Save');
}
function card(ev,now,change){
 if(ev.gone)return goneCard(ev,now);
 const status=eventStatus(ev,now),href=safeHref(eventPage(ev,now)),source=safeHref(ev.source);
 const entry=status==='past'?'':entryNote(ev),notes=status==='past'?ev.notes:otherNotes(ev);   // who may enter matters while someone can still plan
 const unstated=status==='past'?'not stated':'not stated yet';
 const closes=ev.registrationDeadline&&['upcoming','ongoing'].includes(status)&&registrationState(ev,now)==='see-organiser'?registration(ev,now):null;
 const over=['past','cancelled'].includes(status),guide=over||LEARNING.includes(ev.kind)?null:eventChecklist(ev);
 return h('article',{class:`event-card ${status}${ev.major?' major-event':''}`,'data-event':ev.id},
  h('div',{class:'strip','aria-hidden':'true'}),h('div',{class:'event-body'},
   h('div',{class:'example-meta'},h('span',{class:`badge ${status==='past'?'badge-muted':'badge-navy'}`},STATUS[status]),
    ev.major?h('span',{class:'badge badge-gold'},icon('trophy'),' Major event'):null,
    h('span',{class:'badge badge-muted'},LABELS.organization[ev.organization]||ev.organization||LABELS.style[ev.style]),
    h('span',{class:'badge badge-muted'},ev.organiserClass||LABELS.level[ev.level]||ev.level)),
   h('h3',{'data-fk':href?null:`event:${ev.id}:title`},href?leaves(href,ev.name,{'data-fk':`event:${ev.id}:title`}):ev.name),
   h('p',{class:'event-location'},h('span',{'aria-hidden':'true'},`${flag(ev.countryCode)} `),ev.location),
   change?h('div',{class:'event-change'},h('p',{},change.text),h('p',{},`An entry that you added to your calendar earlier ${change.status&&status==='cancelled'?'stays there until you delete it':'does not change by itself'}.`),
    h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':`event:${ev.id}:accept`,on:{click:()=>{store.save(ev);drawSaved(new Date());drawList(new Date());}}},change.status?'OK, keep it saved':`Save the new ${change.dates?change.place?'date and place':'date':'place'}`)):null,
   h('dl',{class:'event-meta'},h('div',{},h('dt',{},'Dates'),h('dd',{},datesOf(ev))),closes?h('div',{},h('dt',{},closes[0]),h('dd',{},closes[1])):null,h('div',{},h('dt',{},disciplinesTitle(ev,over)),h('dd',{},(ev.eventTypes||[]).map(x=>disciplineName(ev,x)).join(' · ')+(ev.eventTypesPartial?` · others ${unstated}`:'')||unstated[0].toUpperCase()+unstated.slice(1)))),
   entry?h('p',{class:'event-notes event-entry'},entry):null,
   notes?h('p',{class:'event-notes'},notes):null,
   guide?h('p',{class:'event-guide'},h('a',{href:guide.href,class:'text-link','data-fk':`event:${ev.id}:guide`},guide.text)):null,
   h('div',{class:'event-footer'},h('span',{},`Checked ${fmt(ev.lastChecked)}`),
    h('div',{class:'event-links'},h('button',{type:'button',class:'btn btn-secondary btn-sm save-event','data-fk':`event:${ev.id}:save`,on:{click:()=>toggleSaved(ev)}}),
     canExportEvent(ev)?h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':`event:${ev.id}:calendar`,'aria-label':`Add ${ev.name} to calendar`,title:'Download an all-day calendar entry. Saved copies do not update automatically.',on:{click:()=>downloadEventCalendar(ev)}},'Add to calendar'):null,
     source&&source!==href?leaves(source,'Calendar source',{class:'text-link','data-fk':`event:${ev.id}:source`}):null,
     href?leaves(href,linkName(href),{class:'btn btn-secondary btn-sm','data-fk':`event:${ev.id}:official`}):null)),
   registrationState(ev,now)==='registration-closed'?h('p',{class:'event-notes'},'The organizer’s published registration deadline has passed.'):null));
}
/* Cards are cached per event and reused while their visible state (status,
   registration and what changed since it was saved) is unchanged; event data
   does not change after loading. */
const cards=new Map();
function cachedCard(ev,now,saved){
 const change=saved.has(ev.id)&&!ev.gone&&!isOver(ev,now)?changeSince(saved.get(ev.id),ev):null;
 const signature=`${ev.gone?'gone':''}${eventStatus(ev,now)}|${registrationState(ev,now)}|${cheapestUntil(ev,now)||''}|${change?.text||''}`,hit=cards.get(ev.id),node=hit?.signature===signature?hit.node:card(ev,now,change);
 if(node!==hit?.node)cards.set(ev.id,{signature,node});
 if(!ev.gone)showSaved(findKey(node,`event:${ev.id}:save`),ev,saved.has(ev.id));
 return node;
}
/** What a press on Save has to tell, under the card it was made on: where the event is kept, the first time, or that this browser keeps nothing. */
const note=h('p',{class:'event-notes save-note',role:'status'});
function tell(node,...words){
 note.remove();note.replaceChildren();
 if(!node||!words.length)return;
 node.querySelector('.event-body').append(note);
 setTimeout(()=>replaceChildren(note,...words),100);   // a screen reader hears what comes into a line that is already there
}
const REFUSED='This browser does not let TKDflow keep saved events. They will be gone when you close or reload this page.';
function toggleSaved(ev){
 const before=store.read(),had=before.has(ev.id);
 if(had){store.remove([ev.id]);letGo.add(ev.id);}else store.save(ev);
 drawSaved(new Date());drawList(new Date());
 tell(cards.get(ev.id)?.node,...(!store.persistent&&!had?[REFUSED]:!had&&!before.size&&filters.status!=='saved'?['Saved in this browser only. ',h('a',{href:'/competitions.html?status=saved',class:'text-link'},'See your saved events')]:[]));
}
/** The saved events as they are in the list now, and those that have left it. */
const savedEvents=saved=>[...saved.values()].map(record=>byId.get(record.id)||goneEvent(record));
/** The Saved tab with its number and, among the saved events, what can be done with all of them. */
function drawSaved(now){
 const saved=store.read(),events=savedEvents(saved),over=events.filter(ev=>isOver(ev,now)),coming=events.filter(ev=>!over.includes(ev));
 const changed=coming.filter(ev=>ev.gone||changeSince(saved.get(ev.id),ev)).length,tab=document.querySelector('[data-status="saved"]'),label=`Saved (${saved.size})`;
 if(tab.dataset.says!==`${label}${changed}`){tab.dataset.says=`${label}${changed}`;replaceChildren(tab,label,changed?h('span',{class:'tab-changed'},h('span',{class:'sr-only'},`, ${changed} changed`)):null);}
 const panel=$('events-saved'),show=filters.status==='saved'&&saved.size+list.length>0;
 const cardsOnShow=list.slice(0,limit),shown=cardsOnShow.filter(ev=>saved.has(ev.id)).length,removed=cardsOnShow.length-shown;
 if(filters.status==='saved')sayCount($('events-summary'),saved.size?`Showing ${shown} of ${saved.size} saved event${saved.size===1?'':'s'}.`:'You have no saved events.',changed?[' ',h('span',{class:'more-said'},`${changed} ${changed===1?'has':'have'} changed${coming.some(ev=>ev.gone)?' or left the list':''} since you saved ${changed===1?'it':'them'}.`)]:null,
  removed?[' ',h('span',{class:'more-said'},`${removed} removed: press “Save” to keep ${removed===1?'it':'them'}.`)]:null);
 setHidden(panel,!show,$('events-summary'));
 if(!show)return;
 // Why a saved event is not in the file, also when none is: without a word, it would be missed only when the day has come.
 const ready=coming.filter(canExportEvent),why=ev=>ev.gone?'no longer listed':ev.status==='cancelled'?'canceled':ev.status==='postponed'?'postponed':'without a firm date';
 const reasons=coming.filter(ev=>!canExportEvent(ev)).map(why),left=['without a firm date','postponed','canceled','no longer listed'].filter(word=>reasons.includes(word)).map(word=>`${reasons.filter(r=>r===word).length}\u00a0${word}`).join(', ');
 const says=JSON.stringify([ready.map(ev=>ev.id),left,over.map(ev=>ev.id),store.persistent]);
 if(panel.dataset.says===says)return;
 panel.dataset.says=says;
 keepFocus(panel,()=>replaceChildren(panel,
  h('p',{},store.persistent?`Your saved events stay in this browser only. Safari may delete them if you do not visit TKDflow for a week${ready.length?', so put the dates in your calendar too':''}.`:REFUSED),
  ready.length||over.length?h('div',{class:'saved-actions'},
   ready.length?h('button',{type:'button',class:'btn btn-primary btn-sm','data-fk':'saved:calendar',on:{click:()=>downloadEventsCalendar(savedEvents(store.read()).filter(ev=>eventStatus(ev,new Date())!=='past'))}},icon('calendar'),`Add ${ready.length} event${ready.length===1?'':'s'} to calendar`):null,
   over.length?h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':'saved:clear',on:{click:()=>{for(const ev of over)letGo.delete(ev.id);store.remove(over.map(ev=>ev.id));render();}}},`Remove ${over.length} past event${over.length===1?'':'s'}`):null):null,
  ready.length||left?h('p',{class:'event-notes'},ready.length?`The calendar file is a copy: it does not change when a date changes here.${left?` Saved events that are not in it: ${left}.`:''} `:`No saved event can go into your calendar now: ${left}. `,
   h('a',{href:'#whole-calendars',class:'text-link','data-fk':'saved:whole',on:{click:e=>{e.preventDefault();const part=$('whole-calendars');part.open=true;focusTarget(part.querySelector('summary'),{scroll:true,scrollTarget:part});}}},'Calendars that update by themselves')):null),{fallback:()=>$('events-summary')});
}
const titleOf=node=>findKey(node,`event:${node.dataset.event}:title`);
/** Make `container` hold exactly `nodes`, in order, without moving nodes that
 *  are already in place (moving a focused node would drop focus). */
function reconcile(container,nodes){
 const keep=new Set(nodes);
 for(const child of [...container.children])if(!keep.has(child))child.remove();
 nodes.forEach((node,i)=>{if(container.children[i]!==node)container.insertBefore(node,container.children[i]||null);});
}
let more=null;
function moreButton(remaining){
 more||=h('button',{type:'button',class:'btn btn-secondary','data-fk':'events:more',on:{click:showMore}});
 more.textContent=`Show more (${remaining} remaining)`;
 return more;
}
/** Explicit Show more: focus the first newly shown card's title, without scrolling. */
function showMore(){
 const container=$('events-list'),before=[...container.children].filter(n=>n.dataset?.event).length;
 limit+=24;render();
 const first=[...container.children].filter(n=>n.dataset?.event)[before];
 if(first)focusTarget(titleOf(first));
}
/** Beside the United States and Canada: a menu of the states that have events in the current selection. */
function stateMenu(pool,now,statuses){
 const words=STATE_WORDS[filters.country];
 $('event-filters').classList.toggle('with-state',Boolean(words));
 setHidden($('ev-state-field'),!words,$('ev-country'));
 if(!words)return;
 const counts=eventFacetCounts(pool,filters,'state',now,statuses);
 $('ev-state-label').textContent=words[0];
 options('state',[...new Set([...Object.keys(counts),filters.state])].filter(name=>name!=='all').sort(),counts,words[1]);
}
function syncInputs() {
 $('ev-month').value=filters.month; fillBox($('ev-q'),filters.q); $('ev-major').checked=filters.major;
}
function render() {
 if(!doc)return;
 const now=new Date(),inSaved=filters.status==='saved',saved=store.read();
 const pool=inSaved?[...savedEvents(saved),...[...letGo].filter(id=>!saved.has(id)).map(id=>byId.get(id)).filter(Boolean)]:doc.events;
 const statuses=eventStatuses(doc.events,now);for(const ev of pool)if(ev.gone)statuses.set(ev,eventStatus(ev,now));
 list=filterEvents(pool,filters,now,statuses);
 const values=key=>[...new Set(key==='type'?doc.events.flatMap(e=>e.eventTypes||[]):doc.events.map(e=>e[key]).filter(Boolean))].sort();
 for(const key of SELECT_KEYS) options(key,values(key),eventFacetCounts(pool,filters,key,now,statuses));
 stateMenu(pool,now,statuses);
 const statusCounts=eventFacetCounts(doc.events,filters,'status',now,statuses);
 document.querySelectorAll('[data-status]').forEach(button=>{
  button.setAttribute('aria-pressed',String(button.dataset.status===filters.status));
  const key=button.dataset.status,label={upcoming:'Upcoming',past:'Past',announced:NO_DATE,all:'All dates'}[key];
  if(label)replaceChildren(button,label,key==='past'?h('span',{class:'tab-rest'},' events'):null,` (${statusCounts[key]||0})`);
 });
 const selections=Object.entries(filters).filter(([key,value])=>value!==DEFAULT_FILTERS[key]&&value!=='saved'&&String(value).trim()).map(([key,value])=>({
  key,label:value===true?FIELD_LABELS[key]:`${key==='state'?STATE_WORDS[filters.country][0]:FIELD_LABELS[key]}: ${key==='status'?{all:'All dates',past:'Past events',announced:NO_DATE}[value]:LABELS[key]?.[value]||value}`,
 }));
 renderFilterChips($('events-active-filters'),selections,key=>set({[key]:DEFAULT_FILTERS[key]}),clear,$('events-summary'));
 const advanced=['year','organization','region','kind','style','level','month'].filter(key=>filters[key]!==DEFAULT_FILTERS[key]).length;
 $('event-filter-count').textContent=advanced?`(${advanced} active)`:'';
 // A discipline finds only the events whose official pages state it. Say how many others there are, and offer them.
 const open=unstatedCount(pool,filters,now,statuses),one=open===1,offer=$('ev-unstated'),nearby=asksNearby(filters.q),when=daysInWords(filters.q,now,list.length>0);
 if(!inSaved)sayCount($('events-summary'),`Showing ${Math.min(limit,list.length)} of ${list.length} matching event${list.length===1?'':'s'} · ${doc.events.length} listed in total.`,
  when?[' ',h('span',{class:'more-said'},when)]:null,
  open?[' ',h('span',{class:'more-said'},`${open} ${filters.unstated?'of these':`more event${one?'':'s'}`} ${one?'doesn’t say whether it has':'don’t say whether they have'} this discipline.`)]:null,
  nearby&&list.length?[' ',h('span',{class:'more-said'},'They are not sorted by distance: this page doesn’t know where you are.')]:null,
  asksLocal(filters.q)&&list.length&&filters.country==='all'?[' ',h('span',{class:'more-said'},'“Local” finds the local and regional events of every country. For those near you, type your state or city.')]:null);
 offer.textContent=filters.unstated?`Leave ${one?'it':'them'} out`:`Include ${one?'it':'them'}`;
 setHidden(offer,!open,$('events-summary'));
 drawSaved(now);
 drawList(now);
 if(needsTicking(doc.events,now))ticker.start();else ticker.stop();
}
/** Where the first tournament guide answers what the list cannot. */
const ANSWERS={beginner:['ft-parents-beginner','May a beginner enter?'],age:['ft-parents','A first tournament, for parents'],cost:['ft-parents-cost','What a tournament costs'],size:['ft-levels-local','At a small local tournament'],family:['ft-parents','A first tournament, for parents']};
/** What was not found, and what may help. */
function nothingFound(nearby,inSaved,elsewhere,without){
 const q=filters.q.trim(),missed=missedBy(q),asked=`Nothing found for “${q}”`,next=without?'Look without that word':'Search for a state or a city';
 if(nearby)return 'This page doesn’t know where you are. Type a state, a city or a country instead of “near me”.';
 if(missed==='zip')return `${asked}. The list has no ZIP codes. Type a state or a city, for example Ohio or Orlando.`;
 if(missed==='beginner')return `${asked}. The list doesn’t say which events take beginners. Often they may enter: ${next.toLowerCase()}, and ask the organizer.`;
 if(missed==='age')return `${asked}. The list doesn’t say which ages may enter. ${next}, and ask the organizer.`;
 if(missed==='cost')return `${asked}. The list has no prices. ${next}, then look at the organizer’s page.`;
 if(missed==='size')return `${asked}. The list doesn’t say how big an event is. Ask your school about small tournaments near you.`;
 if(missed==='family')return `${asked}. The list has nothing for spectators. The tournament guide has a part for parents.`;
 if(inSaved)return `None of your saved events match this combination. Remove a selection above${elsewhere?', or look among all events':''}.`;
 const others=Object.keys(DEFAULT_FILTERS).some(key=>!['q','status'].includes(key)&&filters[key]!==DEFAULT_FILTERS[key]);
 if(!q)return `No events match this combination. Remove a selection above${elsewhere?' or try all dates':''}.`;
 if(others)return `${asked} with the filters you chose. Remove a filter above${elsewhere?', or try all dates':''}.`;
 return elsewhere?`${asked} among these dates. Try all dates.`:`${asked}. Check the spelling, or type a state, a city or a country.`;
}
/** The cards of what was found, or what to do if that is nothing. */
function drawList(now){
 const saved=store.read(),inSaved=filters.status==='saved',nearby=asksNearby(filters.q);
 // With all dates there may be no more: then the button would only lead to the same words.
 const missed=missedBy(filters.q),elsewhere=!list.length&&!nearby&&filters.status!=='all'&&filterEvents(doc.events,{...filters,status:'all'},now).length>0;
 // “Kids sparring Ohio”: without the word that the list cannot answer there may be some.
 const rest=list.length||nearby?'':withoutMissed(filters.q),without=rest?filterEvents(doc.events,{...filters,q:rest},now).length:0;
 const container=$('events-list'),previous=[...container.children].filter(n=>n.dataset?.event);
 // Both branches run inside keepFocus: if the focused card leaves the list (a
 // status change under a filter, even down to no results), focus moves to the
 // card now at its position, else to the results summary. Focus elsewhere
 // (search, filters) is never moved.
 keepFocus(container,()=>{
  if(list.length)reconcile(container,[...list.slice(0,limit).map(e=>cachedCard(e,now,saved)),...(list.length>limit?[moreButton(list.length-limit)]:[])]);
  else if(inSaved&&!saved.size)showEmpty(container,'Press “Save” on an event to find it here again.',
   h('div',{class:'empty-actions'},h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':'events:upcoming',on:{click:()=>set({...DEFAULT_FILTERS})}},'See upcoming events')));
  else showEmpty(container,nothingFound(nearby,inSaved,elsewhere,without),!nearby&&ANSWERS[missed]?h('a',{href:`/first-tournament.html#${ANSWERS[missed][0]}`,class:'text-link','data-fk':`events:${missed}`},ANSWERS[missed][1]):null,
   h('div',{class:'empty-actions'},without?h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':'events:rest',on:{click:()=>set({q:rest})}},`See ${without} event${without===1?'':'s'} for “${rest}”`):null,elsewhere?h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':'events:all-dates',on:{click:()=>set({status:'all'})}},inSaved?'Look among all events':'Include all dates'):null,
    h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':'events:clear',on:{click:clear}},'Clear search and filters')));
 },{fallback:saved=>{
  const id=saved.key.split(':')[1],at=Math.max(0,previous.findIndex(n=>n.dataset.event===id));
  const present=[...container.children].filter(n=>n.dataset?.event);
  const near=present[Math.min(at,present.length-1)];
  return near?titleOf(near):$('events-summary');
 }});
}
/** Lets go of the search and of every choice, but not of the saved events. */
const clear=()=>set({...DEFAULT_FILTERS,...(filters.status==='saved'?{status:'saved'}:{})});
function set(patch,{replaceUrl=false}={}) {
 clearTimeout(searchTimer); limit=24; letGo.clear(); filters={...filters,q:$('ev-q').value,...(patch.country&&patch.country!==filters.country?{state:'all'}:{}),...patch};
 if(filters.type==='all')filters.unstated=false;
 const params=String(eventFiltersToParams(filters)),url=params?`?${params}`:location.pathname;   // “size” is missing in Safari before 17
 if(location.search!==(params?`?${params}`:''))history[replaceUrl?'replaceState':'pushState'](null,'',url);
 syncInputs();render();
}
/** The part about calendars that update by themselves: which one, its link for Apple's calendar, and its address for the others. */
function wholeCalendars(){
 const now=new Date(),feeds=calendarFeeds(doc.events).map(feed=>({...feed,coming:feed.events.filter(ev=>eventStatus(ev,now)!=='past').length})).filter(feed=>feed.coming);
 const choice=$('feed-choice'),address=$('feed-address'),said=$('feed-status'),at=()=>`${new URL(SITE.origin).host}/${feeds[choice.selectedIndex]?.path||feeds[0].path}`;
 if(!feeds.length)return;
 replaceChildren(choice,...feeds.map(feed=>h('option',{value:feed.path},`${feed.name} (${feed.coming} coming)`)));
 const show=()=>{$('feed-subscribe').setAttribute('href',`webcal://${at()}`);address.value=`https://${at()}`;said.textContent='';};
 choice.addEventListener('change',show);
 $('feed-copy').addEventListener('click',async()=>{
  said.textContent='';const {ok}=await copyText(address.value,{clipboard:navigator.clipboard});
  if(!ok){address.focus();address.select();}
  said.textContent=ok?'Address copied.':'Copying did not work. The address is selected: copy it from there.';
 });
 show();$('whole-calendars').hidden=false;
}
function setup() {
 byId=new Map(doc.events.map(ev=>[ev.id,ev]));filters=eventFiltersFromParams(location.search,doc.events);
 const typed=$('ev-q').value.slice(0,120),early=typed!==filters.q;   // the box was changed while the list was on its way
 for(const key of [...SELECT_KEYS,'state'])$(`ev-${key}`).addEventListener('change',e=>set({[key]:e.target.value}));
 $('ev-month').addEventListener('change',e=>set({month:e.target.value}));
 $('ev-major').addEventListener('change',e=>set({major:e.target.checked}));
 $('ev-q').addEventListener('input',e=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{set({q:e.target.value},{replaceUrl:true});followTyping($('events-summary'),$('event-filters'));},150);});
 $('ev-this-month').addEventListener('click',()=>set({month:currentMonth(),year:'all',status:filters.status==='saved'?'saved':'upcoming'}));
 $('ev-unstated').addEventListener('click',()=>set({unstated:!filters.unstated}));
 $('event-filters').addEventListener('reset',e=>{e.preventDefault();clear();});
 document.querySelectorAll('[data-status]').forEach(b=>b.addEventListener('click',()=>set(b.dataset.status==='saved'?{...DEFAULT_FILTERS,status:'saved'}:{status:b.dataset.status})));   // all that is saved, whatever was searched for before
 window.addEventListener('popstate',()=>{clearTimeout(searchTimer);limit=24;letGo.clear();filters=eventFiltersFromParams(location.search,doc.events);syncInputs();render();});
 window.addEventListener('storage',e=>{if(e.key===SAVED_KEY||e.key===null)render();});   // saved in another tab
 wholeCalendars();
 $('events-reviewed').textContent=`Official sources last checked ${fmt(doc.lastReviewed)}. Scheduled updates: Sundays at 7 p.m. Eastern.`;
 $('events-coverage').textContent=doc.note;
 $('events-overview').textContent=`${doc.events.length} official-source listings · ${new Set(doc.events.filter(e=>e.countryCode).map(e=>e.countryCode)).size} countries · ${doc.years.join('–')}`;
 if(['region','kind','style','level','month'].some(k=>filters[k]!==DEFAULT_FILTERS[k]))document.querySelector('.event-advanced').open=true;   // not for an organization or a year: many links bring one, the label says how many are active, and the events would move down
 if(early&&(typed.trim()||filters.q)){set({q:typed},{replaceUrl:true});followTyping($('events-summary'),$('event-filters'));}   // also in the address, for a reload and for Back
 else{syncInputs();render();}
 if(location.hash==='#by-place')$('by-place').scrollIntoView({behavior:'instant'});   // the cards have just pushed it down, and Safari does not follow
}
filtersButton($('ev-filters-toggle'));
// The words of the address stand in the box at once, so that what is typed there before the list arrives is not lost to them. Who has tapped
// the box while it was still empty is about to type something else: the words are selected, and the first letter replaces them. If the box
// has the focus and words already, they were typed before this script arrived. Words without focus count as put back by the browser, and
// the address wins; so words typed that early are lost if the box is left before the script is here (nothing tells the two apart).
{const box=$('ev-q'),{q}=eventFiltersFromParams(location.search,[]),inBox=document.activeElement===box;if(q&&!(box.value.trim()&&inBox)){fillBox(box,q);if(inBox)box.setSelectionRange(0,q.length);}}
// Also before the list has arrived: the words are kept, and used when it is here.
$('event-filters').addEventListener('submit',e=>{e.preventDefault();if(doc)set({q:$('ev-q').value});showCount($('events-summary'),$('event-filters'));});
document.addEventListener('visibilitychange',()=>{if(document.hidden)ticker.stop();else render();});
loadInto($('events-list'),'/data/competitions.json',{title:'Event listings could not be loaded.',validate:validateEvents,onData:d=>{doc=d;setup();}});
