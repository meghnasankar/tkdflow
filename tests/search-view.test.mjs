/* Search on a phone, on the forms library and the events page: the box comes right after the title, its result count right after the box,
   and typing or pressing Search brings that count into view (js/lib/search-view.js, forms.html, competitions.html and their styles). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom} from './helpers/mini-dom.mjs';
import {fillBox,filtersButton,followTyping,sayCount,showCount} from '../js/lib/search-view.js';
import {eventFiltersFromParams,eventStatus,filterEvents} from '../js/lib/events.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const main=file=>{const t=read(file);return t.slice(t.indexOf('<main'),t.indexOf('</main>'));};
const formsPage=main('forms.html'),eventsPage=main('competitions.html');
const css={shared:read('styles.css'),forms:read('css/forms.css'),events:read('css/preview.css')};
/** Each piece is there once, and they stand in this order. */
const inOrder=(html,pieces)=>pieces.reduce((from,piece)=>{const at=html.indexOf(piece);assert.ok(at>from,`${piece} comes after what stands before it`);assert.equal(html.indexOf(piece,at+1),-1,`${piece} is there once`);return at;},-1);

/** A page with the header, the box and the count. `count`: where the count is in the window; the box starts 85 px above it. `scrolled`: how far
 *  the page is. `moved`: how far a phone has moved the visible part down the window to show the box, with a `keyboard` below it. */
function screen({count,lines=1,keyboard=0,touch=false,height=664,scrolled=0,moved=0}={}){
 const env=installDom({url:'https://tkdflow.com/forms.html'}),{doc,el}=env;
 const box=el('form',{id:'box'},el('input',{type:'search',id:'q'})),line=el('p',{id:'count'},'Showing 1 of 23 forms.'),header=el('header',{class:'navbar'});doc.body.append(header,box,line);
 const win={matchMedia:q=>({matches:touch&&/coarse/.test(q)}),innerHeight:height,visualViewport:{offsetTop:moved,pageTop:scrolled+moved,height:height-keyboard}};
 /** Chrome on Android counts places from the top of the window; Safari on an iPhone from the top of the visible part. */
 const counts=from=>{for(const [e,top,tall] of [[header,0,69],[box,count-85,72],[line,count,23*lines],[doc.documentElement,-scrolled,4000]])e.rect={top:top-from,bottom:top-from+tall};};
 counts(0);doc.getElementById('q').focus();
 return {...env,box,line,win,asIphone:()=>counts(moved),active:()=>doc.activeElement.id};
}

test('typing: a count that the keyboard, the header or the edge of the screen hides is brought into view with the box; the box keeps focus',()=>{
 for(const [name,at,moves] of [['above the keyboard',{count:307,keyboard:290},false],['behind the keyboard',{count:414,keyboard:290},true],['partly behind it',{count:360,keyboard:290},true],['no keyboard',{count:414},false],
  ['under the header',{count:40},true],['below a small window',{count:700},true],['far down the page, in view',{count:307,keyboard:290,scrolled:900},false],['far down the page, behind the keyboard',{count:414,keyboard:290,scrolled:900},true]]){
  const s=screen(at);
  try{
   followTyping(s.line,s.box,s.win);
   assert.equal(s.doc.scrolls.length,moves?1:0,name);assert.equal(s.active(),'q',`${name}: the words can be typed on`);
   if(moves){assert.ok(s.doc.scrolls[0].element===s.box,name);assert.deepEqual(s.doc.scrolls[0].options,{block:'start',behavior:'instant'},name);}
   // A browser without the visual viewport: the window's height.
   s.doc.scrolls.length=0;delete s.win.visualViewport;followTyping(s.line,s.box,s.win);assert.equal(s.doc.scrolls.length,at.count<69||at.count+23>664?1:0,`${name}, older browser`);
  }finally{s.restore();}
 }
});

test('typing on a phone that has moved the page to show the box: only what can be seen counts, whichever corner the browser counts from',()=>{
 // Measured in Safari on an iPhone 17 (iOS 26.5), events page. Upright: the visible part is 170..547 of the window and the count at 394..440.
 // Held sideways: 260..386 or, below Safari's own tabs, 209..225.
 for(const [name,at,moves] of [['upright',{count:394,lines:2,height:714,keyboard:337,moved:170},false],['held sideways',{count:359,lines:2,height:402,keyboard:276,moved:260,scrolled:3},false],
  ['held sideways, with a row of tabs',{count:255,lines:2,height:292,keyboard:276,moved:209,scrolled:107},false],
  ['the count is still below the visible part',{count:560,height:714,keyboard:337,moved:170},true],['the visible part has gone past the count',{count:150,height:714,keyboard:337,moved:170},true],
  ['the header is above the visible part and hides nothing',{count:110,height:714,keyboard:337,moved:100},false]]){
  for(const iphone of [false,true]){
   const s=screen(at);
   try{if(iphone)s.asIphone();followTyping(s.line,s.box,s.win);assert.equal(s.doc.scrolls.length,moves?1:0,`${name}, counted as ${iphone?'on an iPhone':'on Android'}`);assert.equal(s.active(),'q');}finally{s.restore();}
  }
 }
});

test('typing: where the box and the count do not fit above the keyboard together, the page stays, so that the words being typed can be seen',()=>{
 // 80 px for the header, 72 px of box, 13 px between, 23 px of count: 188 px in all.
 for(const [seen,moves] of [[187,false],[188,true],[126,false],[16,false]]){
  const s=screen({count:414,height:664,keyboard:664-seen});
  try{followTyping(s.line,s.box,s.win);assert.equal(s.doc.scrolls.length,moves?1:0,`${seen} px left`);}finally{s.restore();}
 }
});

test('Search: on a touch screen focus goes to the count, which closes the keyboard; elsewhere only when the count is out of sight',()=>{
 for(const [name,at,moves] of [['touch, in view',{count:307,touch:true},true],['touch, behind the keyboard',{count:414,keyboard:290,touch:true},true],['mouse, in view',{count:555,height:800},false],['mouse, below the window',{count:790,height:800},true]]){
  const s=screen(at);
  try{
   showCount(s.line,s.box,s.win);
   assert.equal(s.active(),moves?'count':'q',name);assert.equal(s.doc.scrolls.length,moves?1:0,name);
   if(moves){assert.ok(s.doc.scrolls[0].element===s.box,`${name}: the box goes to the top, with the count under it`);assert.equal(s.line.getAttribute('tabindex'),'-1',name);}
  }finally{s.restore();}
 }
});

test('the count is written only when its words change, so that a screen reader does not repeat it',()=>{
 for(const [page,id] of [[formsPage,'results-summary'],[eventsPage,'events-summary']])assert.match(page,new RegExp(`<p class="results-summary" id="${id}" aria-live="polite">`),`${id} is read out when it changes`);
 const s=screen();
 try{
  let written=0;const real=s.line.replaceChildren.bind(s.line);s.line.replaceChildren=(...a)=>{written++;return real(...a);};
  const link=()=>s.el('a',{href:'/forms.html?q=Koryo'},'Koryo');
  sayCount(s.line,'Showing 0 of 23 forms. Did you mean ',link(),'?');assert.equal(written,1);assert.equal(s.line.textContent,'Showing 0 of 23 forms. Did you mean Koryo?');assert.equal(s.line.querySelectorAll('a').length,1);
  sayCount(s.line,'Showing 0 of 23 forms. ',['Did you mean ',link(),'?'],null);assert.equal(written,1,'the same words again');
  sayCount(s.line,'Showing 1 of 23 forms.');assert.equal(written,2);assert.equal(s.line.textContent,'Showing 1 of 23 forms.');
 }finally{s.restore();}
});

test('what arrives late moves little: the shortcuts keep to one row on a phone, and the style tabs have their row from the start',()=>{
 // "USATKD majors", "AAU majors" and "ATU Nationals" needed 357 of the 358 px at 390 px, and took a second row until the site's font had arrived.
 const row=eventsPage.slice(eventsPage.indexOf('<nav class="major-shortcuts"')).split('</nav>')[0];
 assert.match(row,/aria-label="Major national championships"><span class="lead" aria-hidden="true">Majors:<\/span>/);
 assert.deepEqual([...row.matchAll(/<a [^>]+><span>(.*?)<\/span><\/a>/g)].map(m=>m[1]),['USATKD<span class="rest"> majors</span>','AAU<span class="rest"> majors</span>','ATU<span class="rest"> Nationals</span>','ATA<span class="rest"> majors</span>'],'the full names are still read out');
 assert.match(css.events,/\n\.major-shortcuts \.rest \{ position:absolute;width:1px;height:1px;overflow:hidden;/,'the short names at every width');assert.doesNotMatch(css.events,/\.major-shortcuts \.lead \{ display:none/);
 assert.match(formsPage,/id="org-tabs"><\/div>/,'the script fills them in');assert.match(css.forms,/^\.org-tabs \{[^}]*min-height: 44px; \}/m);
});

test('typing or Search folds the opened fields away: they stand between the box and the count, a screen or two high on a phone',()=>{
 const open=at=>{const s=screen(at),button=s.el('button',{type:'button',class:'filters-toggle','aria-expanded':'true','aria-controls':'fields'});s.doc.body.append(button,s.el('div',{id:'fields'},s.el('input',{type:'checkbox',id:'major'})));return {...s,button};};
 for(const act of [followTyping,showCount]){
  const s=open({count:307});
  try{act(s.line,s.box,s.win);assert.equal(s.button.getAttribute('aria-expanded'),'false',act.name);assert.equal(s.active(),'q',act.name);assert.equal(s.doc.scrolls.length,0,act.name);}finally{s.restore();}
 }
 // Enter in one of the fields submits the search too. The field is gone then, so focus goes to the count; a wide screen still shows the field.
 for(const narrow of [true,false]){
  const s=open({count:307});
  try{s.win.matchMedia=q=>({matches:narrow&&q==='(max-width: 860px)'});s.doc.getElementById('major').focus();showCount(s.line,s.box,s.win);assert.equal(s.active(),narrow?'count':'major',`narrow: ${narrow}`);}finally{s.restore();}
 }
});

test('the Filters button says whether its fields are open, and the styles open them; without it nothing breaks',()=>{
 const s=screen();
 try{
  const b=s.el('button',{type:'button','aria-expanded':'false'});s.doc.body.append(b);filtersButton(b);
  b.click();assert.equal(b.getAttribute('aria-expanded'),'true');b.click();assert.equal(b.getAttribute('aria-expanded'),'false');
  filtersButton(null);
 }finally{s.restore();}
 for(const [page,button,fields,sheet] of [[formsPage,'filters-toggle','filter-and-sort',css.forms],[eventsPage,'ev-filters-toggle','ev-fields',css.events]]){
  // The rule is a sibling one: the fields must follow the button directly.
  assert.match(page,new RegExp(`<button type="button" class="btn btn-secondary btn-sm filters-toggle" id="${button}" aria-expanded="false" aria-controls="${fields}">[^<]+</button>\\s*<div class="[a-z-]+" id="${fields}">`),button);
  const phone=sheet.indexOf('@media (max-width: 860px) {\n  /* Phones'),rule=sheet.search(/\.filters-toggle\[aria-expanded="false"\] \+ \.[a-z-]+ \{ display: none; \}/);
  assert.ok(phone>0&&rule>phone&&rule<sheet.indexOf('\n}',phone),`${button}: the fields are hidden on phones only`);
 }
 assert.match(css.shared,/\n\.filters-toggle \{ display: none; \}/,'wide screens show the fields, and no button');
 assert.match(css.shared,/@media \(max-width: 860px\) \{\n  \.filters-toggle \{ display: inline-flex;/);
});

test('forms.html: title, more tools, styles, search box, filters, count, forms, in the order a phone shows them',()=>{
 inOrder(formsPage,['<h1>','<details class="fold-narrow hero-more">','id="org-tabs"','id="search-form"','id="search"','id="filters-toggle"','id="sort"','id="filters"','id="results-summary"','id="technique-hint"','id="forms-active-filters"','id="forms-learning-status"','id="forms-grid"']);
 // The eight links are in the fold-out, each once on the page's own part.
 const tools=formsPage.slice(formsPage.indexOf('<details class="fold-narrow'),formsPage.indexOf('</details>'));
 const TOOLS=['/learning.html','/start-here.html','/techniques.html','/companions.html','/school-forms.html','/compare.html','/form-draw.html','/videos.html','/history.html'];
 assert.deepEqual([...tools.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m=>m[1]),TOOLS);
 for(const href of TOOLS.filter(t=>t!=='/school-forms.html'))assert.equal(formsPage.split(`href="${href}"`).length,2,`${href} is there once`);   // (the belt note also has the school's list)
 assert.match(tools,/<summary>Saved forms and more tools<\/summary>/);
});

test('a fold-out for phones cannot lose its links: only a browser that can show them unfolded hides the heading that opens it',()=>{
 const rule=css.shared.match(/@supports selector\(::details-content\) \{\n  @media \(min-width: 861px\) \{\n([^}]*\}\n[^}]*\})\n  \}\n\}/);
 assert.ok(rule,'both conditions stand round the two rules');
 assert.match(rule[1],/\.fold-narrow::details-content \{ content-visibility: visible; \}/);assert.match(rule[1],/\.fold-narrow > summary \{ display: none; \}/);
 for(const sheet of Object.values(css))assert.equal(sheet.split(rule[0]).join('').match(/(?:fold-narrow|hero-more)[^{]*summary[^{]*\{[^}]*display: none/),null,'nowhere else');
 // No script folds or unfolds, so nothing jumps, except where the styles cannot do it: in an older browser on a wide screen (tests/learning-focus.test.mjs).
 const touched=['js/pages/forms.js','js/lib/search-view.js'].flatMap(js=>read(js).split('\n').filter(line=>/^[^/]*(?:fold-narrow|hero-more|\.open ?=)/.test(line)&&!line.includes("$('filters').open = true")));
 assert.equal(touched.length,1,touched.join('\n'));assert.match(touched[0],/^ *if \(!globalThis\.CSS\?\.supports\?\.\('selector\(::details-content\)'\) && window\.matchMedia\('\(min-width: 861px\)'\)\.matches\) /);
 assert.match(css.forms,/^\.hero-more > summary \{[^}]*color: white;/m,'its heading can be read on the dark title block at every width');
});

test('competitions.html: title, shortcuts, dates, search box, filters, count, events, and the blue note last',()=>{
 inOrder(eventsPage,['<h1>','class="events-guide-link"','class="tabs"','class="major-shortcuts"','id="event-filters"','id="ev-q"','id="ev-filters-toggle"','id="ev-type"','id="ev-country"','id="ev-state"','id="ev-year"','id="ev-organization"','id="ev-clear"','id="events-summary"','id="ev-unstated"','id="events-active-filters"','id="events-list"','id="events-reviewed"','id="events-notice"']);
 // Its three parts stand one under the other on phones, and its links are underlined.
 assert.match(eventsPage.slice(eventsPage.indexOf('id="events-notice"')),/<p id="events-overview">[^]*?<\/p>\s*<p>[^]*?<\/p>\s*<details class="calendar-coverage">/);
 assert.match(css.events,/\n\.events-notice \{ flex-direction: column;/);assert.doesNotMatch(css.events,/\.events-notice \{[^}]*flex-direction: row/);
 assert.match(css.events,/\.events-notice p a, \.events-guide-link a \{[^}]*text-decoration: underline;/);
 assert.match(css.events,/\n\.events-guide-link a \{ color: white; \}/,'the link stands on the dark title block');
});

test('a list that is on its way keeps a screen of room, so the footer does not show first and jump; without scripts none comes, and no room is kept',()=>{
 const room=css.shared.match(/\n(#forms-grid:empty, #forms-grid\[aria-busy="true"\], #events-list:empty, #events-list\[aria-busy="true"\]) \{ min-height: 100vh; \}/);
 assert.ok(room);assert.ok(css.shared.indexOf('@media (scripting: none) { #forms-grid:empty, #events-list:empty { min-height: 0; } }')>room.index,'it comes after the other rule, which counts as much');
 for(const [page,id] of [[formsPage,'forms-grid'],[eventsPage,'events-list']])assert.match(page,new RegExp(`<div id="${id}"></div>`),`${id} is empty until the script fills it`);
});

test('forms library on a computer: the filters scroll by themselves, with a sign that more follows; two labels on a card do not touch',()=>{
 const wide=css.forms.match(/@media \(min-width: 861px\) \{\n  \.filters \{([^}]*)\}/);assert.ok(wide,'only where they stand beside the forms');
 const top=+css.forms.match(/\.filters-panel \{[^}]*position: sticky; top: (\d+)px/)[1],spare=+wide[1].match(/max-height: calc\(100vh - (\d+)px\)/)[1];
 assert.ok(spare>=top+8,'the lower edge is in the window');assert.match(wide[1],/overflow-y: auto/);
 const layers=wide[1].match(/background:([^;]*);/)[1];assert.ok(layers.indexOf(' local')>0&&layers.indexOf(' local')<layers.indexOf(' scroll'),'a cover that moves with the content lies over the shadow, so the shadow goes at the end');
 assert.match(css.forms,/@media \(forced-colors: active\) \{ \.filters \{ background: Canvas; \} \}/,'no white cover on a black theme');
 assert.match(css.forms,/^\.form-tag-row \{ display: flex; flex-wrap: wrap; gap: 6px; \}/m);
});

test('events page: with very large letters a date tab goes to the next row as a whole, so “Upcoming” does not break; three stand in the first row at the normal size',()=>{
 assert.match(css.events,/\.events-section \.tab-btn \{ flex: 1 1 28%; padding: 10px 2px; white-space: nowrap; \}/);
});

test('phones: each filter has the width its longest choice needs',()=>{
 // Two in a row left "All organizations (273)" and "All years" cut off at 320 to 430 pixels. The two buttons, the last two fields, still fit side by side.
 const fields=eventsPage.slice(eventsPage.indexOf('id="ev-fields"'),eventsPage.indexOf('</form>')).split(/\n {10}(?=<)/).slice(1);
 ['ev-type','ev-country','event-advanced','ev-major','ev-this-month','ev-clear'].forEach((name,i)=>assert.match(fields[i],new RegExp(`(?:id|class)="${name}"`),`field ${i+1}`));
 assert.equal(fields.length,6);assert.match(fields[0],/<label for="ev-type">What do you want to enter\?<\/label>/);
 for(const id of ['ev-year','ev-organization'])assert.ok(fields[2].includes(`id="${id}"`),`${id} is under “More filters”`);
 assert.match(css.events,/@media \(max-width: 860px\) \{[^@]*\n  \.event-fields > :nth-child\(-n\+4\) \{ grid-column: 1 \/ -1; \}/);
 // Under “More filters”, too: three columns cut off “Patterns / traditional forms (112)” up to 860 pixels.
 assert.match(css.events,/\n@media\(max-width:860px\)\{\.advanced-grid\{grid-template-columns:repeat\(auto-fill,minmax\(min\(100%,18\.5rem\),1fr\)\);\}\}/);
});

test('both search boxes: the phone’s keyboard offers Search, Return works in every browser, and words typed before the script came are not lost',()=>{
 for(const [page,id] of [[formsPage,'search'],[eventsPage,'ev-q']]){
  const input=page.match(new RegExp(`<input[^>]* id="${id}"[^>]*>`))[0];
  assert.match(input,/type="search"/);assert.match(input,/ name="q"/,'the address keeps the words if the script is not there yet');assert.match(input,/ enterkeyhint="search"/);
 }
 // Two text boxes and no submit button: a browser then ignores Return. The month is a plain text box in Safari and Firefox on a computer.
 const form=eventsPage.slice(eventsPage.indexOf('<form'),eventsPage.indexOf('</form>'));
 assert.match(form,/<input[^>]*type="month"/);assert.match(form,/<button type="submit" class="sr-only" tabindex="-1">Search<\/button>/);
 // An iPhone “corrects” names it does not know: Koryo became Lotto when Search was pressed.
 for(const [page,id] of [['glossary.html','gl-q'],['techniques.html','tf-q']])assert.match(main(page),new RegExp(`<input[^>]* id="${id}"[^>]* autocorrect="off" spellcheck="false"`),page);
 assert.match(formsPage,/<input[^>]* id="search"[^>]* autocorrect="off" spellcheck="false">/);
 // An iPhone zooms the page in on a field with letters under 16 pixels.
 assert.match(css.shared,/@media \(max-width: 860px\) \{[^@]*?\.search-bar input, \.select-input \{ font-size: 1rem; \}/);
 assert.match(css.shared,/#search-form, #event-filters \{ scroll-margin-top: 80px; \}/,'the box is not hidden by the header');
 assert.match(css.shared,/\n\.search-bar input \{[^}]*outline: none; box-shadow: none;/,'one frame shows the focus: that of the whole bar');
});

test('the words of a search are also what its box holds by default: Safari resets the box when it shows a page again after Back',()=>{
 let writes=0,words='';const box={defaultValue:'',get value(){return words;},set value(v){writes++;words=v;}};
 fillBox(box,'koryo');assert.deepEqual([box.value,box.defaultValue,writes],['koryo','koryo',1]);
 fillBox(box,'koryo');assert.equal(writes,1,'the same words are not written again while someone types');
 fillBox(box,'');assert.deepEqual([box.value,box.defaultValue],['','']);
});

test('the shortcuts to major events open on events that are still to come',()=>{
 const events=JSON.parse(read('data/competitions.json')).events,now=new Date('2026-12-23T12:00:00Z');
 const links=[...eventsPage.slice(eventsPage.indexOf('class="major-shortcuts"')).split('</nav>')[0].matchAll(/href="\/competitions\.html(\?[^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
 assert.equal(links.length,4);
 assert.deepEqual(links.map(link=>eventFiltersFromParams(link,events).organization),['USATKD','AAU','ATU','ATA'],'each opens what it is called');
 for(const e of events.filter(e=>['USATKD','AAU','ATU'].includes(e.organization)))assert.equal(Boolean(e.major),['Championship','Selection'].includes(e.kind)&&['national','international'].includes(e.level),`${e.id}: in its shortcut or not`);
 for(const link of links){
  const f=eventFiltersFromParams(link,events),list=filterEvents(events,f,now);
  assert.equal(f.status,'upcoming',link);assert.equal(f.major,true,link);assert.notEqual(f.organization,'all',link);
  assert.ok(list.length>0,link);for(const e of list)assert.notEqual(eventStatus(e,now),'past',`${link}: ${e.id}`);
 }
});

test('forms library on a phone: the styles in one row, one heading for the filters, a warning about saved forms stays, and links look like links',()=>{
 const phone=css.forms.slice(css.forms.indexOf('@media (max-width: 860px) {\n  /* Phones'));
 assert.match(phone,/\n  \.filters\[open\] > summary \{ display: none; \}/,'the button is the heading');
 assert.match(phone,/\n  \.searching \.learning-storage-note:not\(\[data-kind="warning"\]\) \{ display: none; \}/);
 assert.match(phone,/\n@media \(max-width: 560px\) \{[^@]*\n  \.org-tab \.rest \{ position: absolute; width: 1px; height: 1px; overflow: hidden;/,'“WT (14)”, and the full name is still read out');
 assert.match(css.forms,/^\.did-you-mean a \{[^}]*text-decoration: underline;/m);
});

test('wide screens: the filters stand open beside the results, the fields are parts of the grid, and a count that has focus shows it',()=>{
 assert.match(formsPage,/<details class="filters" id="filters" open>/);
 assert.match(css.forms,/^\.filter-and-sort \{ display: contents; \}/m);assert.match(css.forms,/^\.filters-panel \{ grid-area: 1 \/ 1 \/ 3 \/ auto;/m);assert.match(css.events,/^\.event-fields \{ display: contents; \}/m);
 assert.match(css.shared,/^@media \(hover: none\) \{ p#results-summary:focus-visible, p#events-summary:focus-visible \{ outline: none;/m,'no frame on touch screens only');
});

test('the first event comes early on a phone, and what stands below a list does not jump when the list arrives',()=>{
 assert.match(css.events,/@media \(max-width: 860px\) \{\n  \/\* Phones[^]*?\n  \.events-hero \.section-label, \.events-lead \{ display: none; \}/);
 assert.match(css.shared,/^#forms-grid:empty, #forms-grid\[aria-busy="true"\], #events-list:empty, #events-list\[aria-busy="true"\] \{ min-height: 100vh; \}/m);
 assert.match(eventsPage,/ id="ev-unstated" hidden><\/button>/,'no button without words before that');
});
