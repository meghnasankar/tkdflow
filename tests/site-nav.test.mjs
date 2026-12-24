/* Header account link: follows sign-in/sign-out from other tabs and pages
   restored by Back/Forward, without redrawing (and losing keyboard focus)
   when only the session token was refreshed. Runs the real site.js against a
   minimal fake page; no browser, account client or network. */
import {test} from 'node:test';
import assert from 'node:assert/strict';

class FakeNode {}
class FakeText extends FakeNode {constructor(t){super();this.text=String(t);}get textContent(){return this.text;}}
class FakeElement extends FakeNode {
 constructor(tag){super();this.tagName=tag.toUpperCase();this.attrs=new Map();this.children=[];this.dataset={};this.className='';this.style={setProperty(){}};}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 removeAttribute(k){this.attrs.delete(k);}
 getAttribute(k){return this.attrs.has(k)?this.attrs.get(k):null;}
 addEventListener(){}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=[...nodes];}
 get textContent(){return this.children.map(c=>c.textContent).join('');}
 set textContent(v){this.children=[new FakeText(v)];}
 contains(n){return n===this||this.children.some(c=>c.contains?.(n));}
 querySelector(sel){return sel==='a'?this.children.find(c=>c.tagName==='A')||null:null;}
 focus(){globalThis.document.activeElement=this;}
}
const slot=new FakeElement('li');
const store=new Map();
globalThis.Node=FakeNode;
globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null};
globalThis.document={
 body:{dataset:{page:'home'}},activeElement:null,
 getElementById:id=>id==='nav-account'?slot:null,
 querySelector:()=>null,querySelectorAll:()=>[],
 createElement:tag=>new FakeElement(tag),createTextNode:t=>new FakeText(t),
};
globalThis.window=new EventTarget();

const {ACCOUNTS}=await import('../js/config.js');
const {sessionStorageKey,SESSION_EVENT}=await import('../js/lib/account-service.js');
const {renderAccountNav}=await import('../js/site.js');   // renders once and starts watching, as on every page
const KEY=sessionStorageKey(ACCOUNTS);
// Links only; the member-mode Log out button and its status are checked separately.
const anchors=()=>slot.children.filter(c=>c.tagName==='A');
const links=()=>anchors().map(a=>`${a.textContent}→${a.getAttribute('href')}`);
const logoutShown=()=>slot.children.some(c=>c.tagName==='BUTTON'&&c.textContent==='Log out');
const otherTab=(key,value)=>{if(key){if(value===null)store.delete(key);else store.set(key,value);}else store.clear();window.dispatchEvent(Object.assign(new Event('storage'),{key}));};
const restored=persisted=>window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted}));

test('signed-out visitors see Log in and Join free on first render',()=>{
 assert.ok(ACCOUNTS.enabled&&ACCOUNTS.signupEnabled&&KEY,'shipped config has accounts and signup on');
 assert.deepEqual(links(),['Log in→/auth.html','Join free→/auth.html?mode=register']);
});

test('signing in from another tab switches the header to My profile',()=>{
 otherTab(KEY,'{"access_token":"first"}');
 assert.deepEqual(links(),['My profile→/profile.html']);assert.equal(logoutShown(),true,'members see Log out beside My profile');
});

test('a token refresh in another tab keeps the same, still-focused link',()=>{
 const link=slot.children[0];document.activeElement=link;
 otherTab(KEY,'{"access_token":"refreshed"}');
 assert.equal(slot.children[0],link,'the existing link element is kept');
 assert.equal(document.activeElement,link,'keyboard focus is not lost');
 assert.equal(renderAccountNav(),false,'an unchanged state does not redraw');
});

test('a real sign-out in another tab replaces My profile with Log in and Join free',()=>{
 const before=slot.children[0];
 otherTab(KEY,null);
 assert.deepEqual(links(),['Log in→/auth.html','Join free→/auth.html?mode=register']);
 assert.notEqual(slot.children[0],before);
});

test('unrelated storage changes are ignored; a whole-storage change re-reads the session',()=>{
 const emit=key=>window.dispatchEvent(Object.assign(new Event('storage'),{key}));
 store.set(KEY,'{"access_token":"x"}');           // session present, but no session-key event yet
 emit('tkdflow.learning.browser.v1');
 assert.deepEqual(links(),['Log in→/auth.html','Join free→/auth.html?mode=register'],'another key does not re-read the session');
 emit(null);                                     // e.g. storage cleared or restored elsewhere: key is null
 assert.deepEqual(links(),['My profile→/profile.html']);
 otherTab(null);                                 // localStorage.clear() in another tab
 assert.deepEqual(links(),['Log in→/auth.html','Join free→/auth.html?mode=register']);
});

test('an old sign-in that could not be renewed on this page: the header goes back to “Log in” without a word from another tab',()=>{
 store.set(KEY,'{"access_token":"old"}');restored(true);assert.deepEqual(links(),['My profile→/profile.html']);
 store.delete(KEY);window.dispatchEvent(new Event(SESSION_EVENT));
 assert.deepEqual(links(),['Log in→/auth.html','Join free→/auth.html?mode=register']);
});

test('a page restored by Back/Forward after a sign-in or sign-out shows the current state',()=>{
 store.set(KEY,'{"access_token":"z"}');
 restored(false);
 assert.deepEqual(links(),['Log in→/auth.html','Join free→/auth.html?mode=register'],'a normal load already rendered; nothing to redo');
 restored(true);
 assert.deepEqual(links(),['My profile→/profile.html']);
 store.delete(KEY);restored(true);
 assert.deepEqual(links(),['Log in→/auth.html','Join free→/auth.html?mode=register']);
});

test('signup switched off or accounts disabled change the visible links',()=>{
 assert.equal(renderAccountNav({...ACCOUNTS,signupEnabled:false}),true);
 assert.deepEqual(links(),['Log in→/auth.html']);
 assert.equal(renderAccountNav({...ACCOUNTS,enabled:false}),true);
 assert.deepEqual(links(),['Log in→/auth.html']);
 assert.equal(renderAccountNav({...ACCOUNTS,enabled:false}),false);
 document.body.dataset.page='auth';
 assert.equal(renderAccountNav({...ACCOUNTS,enabled:false}),true,'the current-page marker is part of what is shown');
 assert.equal(slot.children[0].getAttribute('aria-current'),'page');
 document.body.dataset.page='home';renderAccountNav();
});

test('narrow desktop (957–1160px, in em of the header’s letters) keeps nav and account labels on one line without touching other layouts',async()=>{
 const {readFileSync}=await import('node:fs');
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 const start=css.indexOf('\n@container header (min-width: 59.76em) and (max-width: 72.5em) {');
 assert.ok(start>0,'a narrow-desktop header rule exists');
 const block=css.slice(start,css.indexOf('\n}\n',start));
 assert.match(block,/\.navbar-logo \.kr \{ display: none; \}/,'the decorative Korean logotype gives way first');
 assert.match(block,/\.nav-links a:not\(\.btn\) \{[^}]*white-space: nowrap/);
 assert.match(block,/\.nav-account \.btn \{[^}]*white-space: nowrap/);
 assert.doesNotMatch(block,/grid|\.container|nav-toggle|\.nav-links \{|display: flex/,'only header spacing changes; grids and the mobile menu are untouched');
 const mobile=css.slice(css.indexOf('\n@container header (max-width: 59.75em) {'));
 assert.match(mobile,/\.nav-toggle \{ display: inline-flex;/,'the menu takes over at 956px and below');
 // The script closes an open menu when the window widens past the same edge.
 assert.match(readFileSync(new URL('../js/site.js',import.meta.url),'utf8'),/matchMedia\('\(min-width: 59\.76em\)'\)/);
});

test('with larger letters the header menu folds in a wider window: its widths are in em, and older browsers get the same rules',async()=>{
 const {readFileSync}=await import('node:fs');
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 assert.equal(59.75*16,956);assert.match(css,/\n\.navbar \{ container: header \/ inline-size; \}/,'em of a container query are the header’s own letters, however they were enlarged');
 assert.match(css,/\nhtml \{[^}]*font-size: 100%;/,'the letter size chosen in the browser counts');
 assert.match(css,/\n\.navbar \.container \{[^}]* max-width: max\(1180px, 73\.75rem\);/,'the row may grow with its letters');
 assert.doesNotMatch(css,/@media[^{]*(?:860|861|940|941|1160)px[^{]*\{[^@]*\.nav-/,'no width in pixels folds the menu');
 const rules=(text,from,to)=>{const at=text.indexOf(from);assert.ok(at>=0,from);return text.slice(at+from.length,text.indexOf(to,at)).replace(/\/\*[^]*?\*\//g,'').replace(/\s+/g,' ').trim();};
 const old=css.slice(css.indexOf('@supports not (container-type: inline-size) {'));
 for(const width of ['(max-width: 59.75em) {','(min-width: 59.76em) and (max-width: 72.5em) {']){
  const now=rules(css,`\n@container header ${width}`,'\n}\n');
  assert.ok(now.length>200,width);assert.equal(rules(old,`\n  @media ${width}`,'\n  }\n'),now,`${width} is the same for browsers without container queries`);
 }
});

test('nothing in the header fades by itself: inside an element that asks for its own width Chrome would slide the menu into place on every page',async()=>{
 const {readFileSync}=await import('node:fs'),css=readFileSync(new URL('../styles.css',import.meta.url),'utf8').replace(/\/\*[^]*?\*\//g,'');
 const fading=[...css.matchAll(/([^{}]+)\{[^{}]*\btransition: (?!none)[^{}]*\}/g)].flatMap(m=>m[1].split(/,(?![^(]*\))/).map(s=>s.trim())).filter(s=>/nav/.test(s));
 assert.ok(fading.length>=4);
 for(const selector of fading)assert.match(selector,/:hover|:focus-visible|\[aria-expanded="true"\]/,selector);
 assert.match(css,/\n\.navbar \.btn:not\(:hover\):not\(:active\) \{ transition: none; \}/,'the general rule for buttons does not count here');
});

test('account links resolve to the site root from nested pages such as /companions/…, in every mode',()=>{
 const nested='https://tkdflow.com/companions/taegeuk-1.html';
 const resolved=()=>anchors().map(a=>{const u=new URL(a.getAttribute('href'),nested);return u.pathname+u.search;});
 const modes=[
  ['accounts off',{...ACCOUNTS,enabled:false},null,['/auth.html']],
  ['guest, signup on',ACCOUNTS,null,['/auth.html','/auth.html?mode=register']],
  ['guest, signup off',{...ACCOUNTS,signupEnabled:false},null,['/auth.html']],
  ['member',ACCOUNTS,'{"access_token":"nested"}',['/profile.html']],
 ];
 for(const [name,cfg,session,want] of modes){
  if(session)store.set(KEY,session);else store.delete(KEY);
  renderAccountNav(cfg);
  assert.deepEqual(resolved(),want,name);
  for(const a of anchors())assert.match(a.getAttribute('href'),/^\//,`${name}: root-absolute`);
 }
 store.delete(KEY);renderAccountNav();
});
