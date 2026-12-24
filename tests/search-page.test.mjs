/* The search page itself: its real script on its real HTML. What is typed stays in the browser, the address keeps it, the history does not fill,
   a screen reader hears the count once, and the page helps when something does not load. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const main=file=>{const t=read(file);return t.slice(t.indexOf('<main'),t.indexOf('</main>')+7);};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let copy=0;
/** The events file, with some that are always still to come: these tests must not fail when the last real one of a place is over. */
const DAY=864e5,inDays=n=>new Date(Date.now()+n*DAY).toISOString().slice(0,10);
function events(){
 const data=JSON.parse(read('data/competitions.json')),{status:_,registration:__,...model}=data.events.find(e=>e.start&&/, TX/.test(e.location));
 const made=(id,name,location,from)=>({...model,id,name,location,start:inDays(from),end:inDays(from+1),year:Number(inDays(from).slice(0,4))});
 return {...data,events:[...data.events,made('made-1','Quillfeather Cup','Waco, TX',40),made('made-2','Quillfeather Cup Finals','Waco, TX',100),made('made-3','Cup Finals','Quillfeather, TX',130)]};
}
/** Opens /search.html with `query`. `missing`: files that do not load; `hold`: the events wait for release(). */
async function open(query='',{missing=[],hold=false}={}){
 const asked=[];let release=()=>{};const gate=hold?new Promise(r=>{release=r;}):null;
 const env=installDom({url:`https://tkdflow.com/search.html${query}`,fetch:async url=>{
  const path=String(url);asked.push(path);if(/competitions/.test(path)&&gate)await gate;
  if(missing.some(m=>path.includes(m)))throw new TypeError('no network');
  if(/competitions/.test(path)){const data=events();return {ok:true,status:200,headers:{get:()=>'application/json'},json:async()=>data,text:async()=>JSON.stringify(data)};}
  const text=read(path.replace(/^https:\/\/[^/]+/,'').replace(/^\//,'').replace(/\?.*/,''));
  return {ok:true,status:200,headers:{get:()=>'application/json'},json:async()=>JSON.parse(text),text:async()=>text};
 }});
 parseInto(env.doc,env.doc.body,main('search.html'));
 const $=id=>env.doc.getElementById(id),said=[];
 await import(`../js/pages/search.js?copy=${copy++}`);await settle();
 const type=async(text,ms=230)=>{$('ss-q').value=text;$('ss-q').dispatchEvent(env.event('input',{bubbles:true}));await wait(ms);await settle();};
 return {...env,$,asked,said,type,release,missing,links:id=>$(id).querySelectorAll('a').map(a=>a.getAttribute('href')),address:()=>env.location.pathname+env.location.search};
}
const run=(name,query,options,body)=>test(name,async()=>{const p=await open(query,options);try{await body(p);}finally{p.release();await settle();await wait(20);p.restore();}});

run('without words the box has the focus and the separate searches are listed; the events are not fetched','',{},async p=>{
 assert.equal(p.doc.activeElement.id,'ss-q');assert.equal(p.$('ss-places').hidden,false);assert.equal(p.$('ss-form').hidden,false);
 assert.deepEqual(p.asked,['/data/search-index.json']);assert.equal(p.$('ss-results').children.length,0);
});

run('a shared link opens with the answers, and nothing takes the focus','?q=front+kick',{},async p=>{
 assert.equal(p.$('ss-q').value,'front kick');assert.notEqual(p.doc.activeElement.id,'ss-q');
 assert.equal(p.links('ss-results')[0],'/techniques/front-kick.html');assert.equal(p.links('ss-results')[1],'/techniques.html?q=front+kick');assert.match(p.$('ss-summary').textContent,/answers? .*for “front kick”\.$/);
 assert.equal(p.$('ss-places').hidden,true);
});

run('typing: answers at once, the events after them and below; the address keeps the words, the history does not grow, and no request has them','',{hold:true},async p=>{
 const before=p.history.entries.length;
 await p.type('texas');await p.type('koryo');
 assert.equal(p.address(),'/search.html?q=koryo');assert.equal(p.history.entries.length,before);
 assert.ok(p.links('ss-results').includes('/koryo.html'),'the answers do not wait for the events');assert.match(p.$('ss-events').textContent,/Looking in the events calendar/);
 assert.equal(p.asked.filter(u=>/competitions/.test(u)).length,1);
 p.release();await settle();await p.type('texas');
 assert.ok(p.links('ss-events').length);assert.match(p.$('ss-summary').textContent,/coming events? for “texas”/);
 assert.ok(!p.asked.some(u=>/koryo|texas|q=/i.test(u)),p.asked.join(' '));
});

run('a link to another search adds one step, and Back returns to the words before it','?q=roundhouse+kickx',{},async p=>{
 assert.match(p.$('ss-summary').textContent,/^Nothing found/);assert.equal(p.$('ss-places').hidden,false);
 const steps=p.history.entries.length,link=p.$('ss-note').querySelector('a');assert.equal(link.textContent,'roundhouse kick');
 link.dispatchEvent(p.event('click',{bubbles:true,button:0}));await settle();
 assert.equal(p.address(),'/search.html?q=roundhouse+kick');assert.equal(p.history.entries.length,steps+1);assert.equal(p.$('ss-q').value,'roundhouse kick');
 assert.equal(p.doc.activeElement.id,'ss-summary','the link is gone: the focus goes to the count');
 p.history.replaceState(null,'','/search.html?q=roundhouse+kickx');p.win.dispatchEvent(p.event('popstate'));await settle();
 assert.equal(p.$('ss-q').value,'roundhouse kickx');assert.match(p.$('ss-summary').textContent,/^Nothing found/);
});

run('a screen reader hears the number of answers once, after the typing has stopped','',{},async p=>{
 const line=p.$('ss-said');assert.equal(line.getAttribute('role'),'status');assert.equal(p.$('ss-summary').getAttribute('role'),null);assert.equal(p.$('ss-summary').getAttribute('aria-live'),null);
 await p.type('kor');await p.type('koryo');assert.equal(line.textContent,'','not while the words change');
 await wait(950);assert.match(line.textContent,/for “koryo”\.$/);
 // With Enter the count gets the focus and is read out by that. What was said about the words before may not stay in the page.
 p.$('ss-q').value='kicks';p.$('ss-q').form.dispatchEvent(p.event('submit',{bubbles:true,cancelable:true}));await settle();
 assert.equal(p.doc.activeElement.id,'ss-summary');assert.match(p.$('ss-summary').textContent,/for “kicks”\.$/);await wait(950);assert.doesNotMatch(line.textContent,/koryo/);
});

run('nothing is called missing before the events are looked through','?q=quillfeather',{hold:true},async p=>{
 assert.match(p.$('ss-summary').textContent,/^Looking for “quillfeather”/);assert.equal(p.$('ss-note').hidden,true);assert.equal(p.$('ss-places').hidden,true);
 p.release();await settle();assert.match(p.$('ss-summary').textContent,/coming events/);
});

run('an event opens the calendar with itself first: where its name brings others before it, its month is chosen too','?q=quillfeather',{},async p=>{
 const links=p.links('ss-events').filter(href=>/q=/.test(href)),of=name=>links.find(href=>new URLSearchParams(href.split('?')[1]).get('q')===name);
 assert.equal(of('Quillfeather Cup'),'/competitions.html?q=Quillfeather+Cup','first by its name alone');
 assert.equal(new URLSearchParams(of('Cup Finals').split('?')[1]).get('month'),inDays(130).slice(0,7),'the Quillfeather Cup Finals would come first');
});

run('nothing found: a place with coming events is offered, though no page tells of it','?q=weekday+quillfeather+championship+xyz',{},async p=>{
 assert.match(p.$('ss-summary').textContent,/^Nothing found/);
 const offered=p.$('ss-note').querySelectorAll('a').map(a=>a.textContent);assert.ok(offered.includes('quillfeather'),offered.join());assert.ok(!offered.includes('xyz'));
});

run('the index does not load: the page says so, keeps the separate searches, and “Try again” works','?q=koryo',{missing:['search-index']},async p=>{
 assert.match(p.$('ss-results').textContent,/could not be loaded/);assert.equal(p.$('ss-places').hidden,false);
 p.missing.length=0;p.$('ss-results').querySelector('button').dispatchEvent(p.event('click',{bubbles:true}));await settle();
 assert.ok(p.links('ss-results').includes('/koryo.html'));
});

run('the events do not load: the other answers stay, and “Try again” works','?q=kick',{missing:['competitions']},async p=>{
 assert.ok(p.links('ss-results').length);assert.match(p.$('ss-events').textContent,/could not be loaded/);
 p.missing.length=0;p.$('ss-events').querySelector('button').dispatchEvent(p.event('click',{bubbles:true}));await settle();
 assert.doesNotMatch(p.$('ss-events').textContent,/could not be loaded/);
});

run('pages and guides have no search of their own: a button shows the rest, and the focus goes to the first of them','?q=kick',{},async p=>{
 const section=p.$('ss-pages').parentNode,button=section.querySelector('button'),before=section.querySelectorAll('li').length;
 button.dispatchEvent(p.event('click',{bubbles:true}));
 const items=section.querySelectorAll('li');assert.ok(items.length>before);assert.ok(p.doc.activeElement===items[before].querySelector('a'));
});

test('without JavaScript the page lists the separate searches as links and shows no box that does nothing',()=>{
 const html=main('search.html');
 for(const href of ['/forms.html','/techniques.html','/glossary.html','/competitions.html','/community.html'])assert.ok(html.includes(`href="${href}"`),href);
 assert.match(html,/<form [^>]*id="ss-form"[^>]* hidden>/);assert.doesNotMatch(html,/autofocus/i);
});

test('the box can take the focus the moment it is shown: its hiding is no transition',()=>{
 // The shared box fades every property; a hidden box would still be hidden when the script gives it the focus.
 assert.match(read('css/search.css'),/\.ss-form \.search-bar \{[^}]*transition-property: border-color, box-shadow;/);
});

test('the header leads to the search on every page, last before the account; search engines do not list the page; “not found” has a box',()=>{
 const {pages}=JSON.parse(read('layout/pages.json')),own=pages.find(p=>p.file==='search.html');
 assert.equal(own.noindex,true);assert.equal(own.sitemap,false);assert.doesNotMatch(read('sitemap.xml'),/search\.html/);
 for(const {file} of pages){
  const nav=read(file).match(/<ul class="nav-links"[\s\S]*?<\/ul>/)[0],items=nav.match(/<li[\s\S]*?<\/li>/g);
  assert.match(items.at(-2),/href="\/search\.html"[\s\S]*#search[\s\S]*Search<\/a>/,file);assert.match(items.at(-1),/nav-account/,file);
 }
 const form=read('404.html').match(/<form[\s\S]*?<\/form>/)[0];
 assert.match(form,/action="\/search\.html" method="get"/);assert.match(form,/<label for="nf-q">/);assert.match(form,/name="q"/);
});
