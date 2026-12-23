/* After signing in, back to the page the visitor came from: which addresses count,
   how long, and how a new tab learns the address (js/lib/return-to.js). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RETURN_KEY,RETURN_MS,safeReturn,rememberReturn,readReturn,forgetReturn,currentPlace,watchSignInLinks,answerOtherTabs,askOtherTabs} from '../js/lib/return-to.js';
import {installDom} from './helpers/mini-dom.mjs';

const box=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};

test('pages of this site count, with their search and a plain anchor',()=>{
 for(const url of ['/','/koryo.html','/koryo.html?pose=10#player','/koryo.html?pose=10#lesson-help','/community.html?topic=11111111-1111-4111-8111-111111111111',
  '/forms.html?q=side&belt=black','/forms.html?q=%2F%2Fx','/companions/koryo.html','/profile.html'])assert.equal(safeReturn(url),url);
});

test('other hosts, scripts, tricks with slashes and the sign-in page itself do not',()=>{
 for(const url of ['//evil.example','//evil.example/x.html','/\\evil.example','\\\\evil.example','https://evil.example/','http:evil.example','javascript:alert(1)','data:text/html,x',
  '/\t/evil.example','/\n/evil.example',' /koryo.html','/koryo.html ','/a//b.html','/./auth.html','/a/../auth.html','/%2e%2e/auth.html','/%2Fevil.example','/@evil.example','/koryo.html:80','koryo.html','?x=1','#x','',
  '/auth.html','/auth.html?mode=login','/auth.html#x','/AUTH.html','/auth%2ehtml','/'+'a'.repeat(700)+'.html',null,undefined,5,{},['/koryo.html']])assert.equal(safeReturn(url),null,String(url));
});

test('every address that counts stays on this site when the browser reads it',()=>{
 for(const url of ['/','/koryo.html?next=//evil.example','/forms.html?q=https://evil.example/#library'])assert.equal(new URL(safeReturn(url),'https://tkdflow.com').origin,'https://tkdflow.com');
});

test('sign-in tokens after the # are never kept',()=>{
 assert.equal(safeReturn('/profile.html#access_token=synthetic&refresh_token=synthetic'),'/profile.html');
 assert.equal(safeReturn('/koryo.html?pose=2#error=access_denied'),'/koryo.html?pose=2');
});

test('kept for half an hour, then no longer; a kept value that was tampered with does not count',()=>{
 const s=box(),storage=()=>s;let t=1000;const now=()=>t;
 rememberReturn('/koryo.html?pose=10#player',{storage,now});
 assert.equal(readReturn({storage,now}),'/koryo.html?pose=10#player');
 t+=RETURN_MS-1;assert.equal(readReturn({storage,now}),'/koryo.html?pose=10#player');
 t+=1;assert.equal(readReturn({storage,now}),null,'half an hour');
 t=0;assert.equal(readReturn({storage,now}),null,'a time in the future');
 t=1000;forgetReturn({storage});assert.equal(readReturn({storage,now}),null);assert.equal(s.m.size,0,'nothing stays behind');
 for(const raw of ['{','null','"x"','{"url":"//evil.example","at":1000}','{"url":"/auth.html","at":1000}','{"url":"/koryo.html"}',JSON.stringify({url:'/koryo.html',at:1000-RETURN_MS})]){s.m.set(RETURN_KEY,raw);assert.equal(readReturn({storage,now}),null,raw);assert.equal(s.m.size,0,'what no longer counts is deleted: '+raw);}
});

test('an address that does not count clears the one before',()=>{
 const s=box(),storage=()=>s;
 rememberReturn('/koryo.html',{storage});rememberReturn('//evil.example',{storage});
 assert.equal(s.m.size,0);
});

test('with storage refused nothing breaks',()=>{
 for(const storage of [()=>{throw new Error('SecurityError (synthetic)');},()=>({getItem(){throw new Error('x');},setItem(){throw new Error('x');},removeItem(){throw new Error('x');}}),()=>null]){
  rememberReturn('/koryo.html',{storage});assert.equal(readReturn({storage}),null);forgetReturn({storage});
 }
});

test('a lesson is kept with the pose showing now, and with the help box if the link is in it',()=>{
 const env=installDom({url:'https://tkdflow.com/koryo.html?pose=3#player'});
 try{
  const pose=env.el('a',{id:'pose-link',href:'https://tkdflow.com/koryo.html?pose=10#player'}),header=env.el('a',{href:'/auth.html'}),ask=env.el('a',{href:'/auth.html'});
  env.doc.body.append(header,pose,env.el('section',{id:'lesson-help'},ask));
  assert.equal(currentPlace(header),'/koryo.html?pose=10#player','the pose now, not the one in the address');
  assert.equal(currentPlace(ask),'/koryo.html?pose=10#lesson-help');
  pose.setAttribute('href','https://tkdflow.com/koryo.html?pose=1#player');
  assert.equal(currentPlace(header),'/koryo.html?pose=1#player','the visitor came by a link to a pose and went to pose 1');
  env.location.search='';
  assert.equal(currentPlace(header),'/koryo.html','only opened: a saved position may still count');
  assert.equal(currentPlace(header,{used:true}),'/koryo.html?pose=1#player','back at pose 1 with the player');
  assert.equal(currentPlace(ask),'/koryo.html?pose=1#lesson-help','a question belongs to the pose that was showing');
 }finally{env.restore();}
});

test('while the lesson is still loading, its own address knows the pose, not the link in the HTML',()=>{
 const env=installDom({url:'https://tkdflow.com/koryo.html?pose=10#player'});
 try{
  // The start of the link as the lesson pages ship it: if this changes, currentPlace has to follow.
  const shipped=/id="pose-link" href="([^"]+)"/.exec(readFileSync(new URL('../koryo.html',import.meta.url),'utf8'))[1];
  const header=env.el('a',{href:'/auth.html'});env.doc.body.append(header,env.el('a',{id:'pose-link',href:shipped}));
  assert.equal(currentPlace(header),'/koryo.html?pose=10#player');
  env.location.search='';env.location.hash='';assert.equal(currentPlace(header),'/koryo.html');
 }finally{env.restore();}
});

test('a press in the player counts as using it; opening the lesson does not',()=>{
 const env=installDom({url:'https://tkdflow.com/koryo.html'});
 try{
  const header=env.el('a',{href:'/auth.html'}),next=env.el('button',{type:'button'});
  env.doc.body.append(header,env.el('div',{class:'lesson-layout'},next,env.el('a',{id:'pose-link',href:'https://tkdflow.com/koryo.html?pose=1#player'})));
  watchSignInLinks(env.win);const press=el=>env.win.dispatchEvent({type:'click',target:el});
  press(header);assert.equal(readReturn(),'/koryo.html');
  press(next);press(header);assert.equal(readReturn(),'/koryo.html?pose=1#player');
 }finally{env.restore();}
});

test('back on the page without signing in: the address is deleted, also when Back shows the page as it was left',()=>{
 for(const [path,stays] of [['/koryo.html',false],['/koryo.html?pose=3',false],['/start-here.html',true],['/auth.html',true]]){
  const env=installDom({url:'https://tkdflow.com'+path});
  try{
   const keep=()=>rememberReturn('/koryo.html?pose=10#player'),kept=()=>globalThis.sessionStorage.getItem(RETURN_KEY)!==null;
   keep();watchSignInLinks(env.win);assert.equal(kept(),stays,path+' loaded');
   keep();env.win.dispatchEvent({type:'pageshow',persisted:false});assert.equal(kept(),true,'the end of a normal load: a link may have been pressed by then');
   env.win.dispatchEvent({type:'pageshow',persisted:true});assert.equal(kept(),stays,path+' shown again');
  }finally{env.restore();}
 }
});

test('signing in from “Page not found” does not lead back there, nor to an older page',()=>{
 const env=installDom({url:'https://tkdflow.com/no-such-page.html'});
 try{
  const link=env.el('a',{href:'/auth.html'});env.doc.body.append(link);env.doc.body.dataset.page='404';rememberReturn('/koryo.html?pose=10#player');
  watchSignInLinks(env.win);env.win.dispatchEvent({type:'click',target:link});assert.equal(readReturn(),null);
 }finally{env.restore();}
});

test('a press on a link to sign-in keeps the page with its filters; other links do not',()=>{
 const env=installDom({url:'https://tkdflow.com/forms.html?q=side&belt=black'});
 try{
  const kept=()=>readReturn(),link=href=>{const a=env.el('a',{href},env.el('span',{},'x'));env.doc.body.append(a);return a;};
  watchSignInLinks(env.win);
  // The mini DOM ends at the document: hand the press on to the window, as a browser does.
  const press=el=>env.win.dispatchEvent({type:'click',target:el});
  for(const href of ['/koryo.html','https://evil.example/auth.html','/authors.html','/auth.html.txt']){press(link(href));assert.equal(kept(),null,href);}
  press(env.doc.body);assert.equal(kept(),null);
  for(const href of ['/auth.html','/auth.html?mode=register','/profile.html']){press(link(href).firstElementChild);assert.equal(kept(),'/forms.html?q=side&belt=black',href);forgetReturn();}
  press(link('/auth.html'));env.location.pathname='/auth.html';env.location.search='?mode=login';press(link('/auth.html'));
  assert.equal(kept(),'/forms.html?q=side&belt=black','“Log in” in the header of the sign-in page changes nothing');
 }finally{env.restore();}
});

/** BroadcastChannel in small: everyone else on the same name hears a message. */
function channels(){
 const all=new Set();
 return {all,open:()=>{const c={onmessage:null,close(){all.delete(c);},postMessage(data){for(const o of all)if(o!==c)setTimeout(()=>o.onmessage?.({data:structuredClone(data)}),0);}};all.add(c);return c;}};
}

test('a new tab gets the address from the tab that waits, and closes its channel',async()=>{
 const net=channels();
 answerOtherTabs({open:net.open,read:()=>'/koryo.html?pose=10#player'});
 assert.equal(await askOtherTabs({open:net.open,ms:200}),'/koryo.html?pose=10#player');
 assert.equal(net.all.size,1,'only the waiting tab still listens');
});

test('no tab, a tab without an address, an unsafe answer or no channel at all: null, after a moment',async()=>{
 const none=channels();assert.equal(await askOtherTabs({open:none.open,ms:20}),null);
 const empty=channels();answerOtherTabs({open:empty.open,read:()=>null});assert.equal(await askOtherTabs({open:empty.open,ms:20}),null);
 const bad=channels();answerOtherTabs({open:bad.open,read:()=>'//evil.example'});assert.equal(await askOtherTabs({open:bad.open,ms:20}),null);
 const missing=()=>{throw new ReferenceError('BroadcastChannel');};
 answerOtherTabs({open:missing});assert.equal(await askOtherTabs({open:missing,ms:20}),null);
});

test('the address never travels: no sign-in link or redirect carries it, and About says what is kept',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.doesNotMatch(read('js/lib/return-to.js'),/localStorage|cookie|fetch\(|history\./);
 const auth=read('js/pages/auth.js');
 assert.equal(auth.match(/`\$\{location\.origin\}\/auth\.html\?mode=complete`/g).length,3,'sign-up, the second email and Google: one fixed way back');
 assert.doesNotMatch(auth,/searchParams\.get\(|[?&](?:next|return|redirect)=/,'no address is read from the link');
 assert.match(read('about.html'),/If you go to sign in from another page, this tab also keeps the address of that page\. It is used only within 30 minutes to bring you back, and it is deleted once you are back on that page or close the tab\./);
});
