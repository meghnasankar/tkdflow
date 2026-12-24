/* The sign-in page and the profile, run as they are on the real HTML in a minimal DOM:
   back to where the visitor was, the confirmation email once more, and the question
   before an adult account becomes a teen account. account-service.js is replaced in this
   process by a synthetic client; no network, no real account. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {RETURN_KEY} from '../js/lib/return-to.js';

const REAL=new URL('../js/lib/account-service.js',import.meta.url).href+'?real';
const FAKE=`export * from ${JSON.stringify(REAL)};
export function getAccountService(){return globalThis.__accountTest.service();}
export const initAccountService=getAccountService;`;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 if(/(^|\\/)account-service\\.js$/.test(s)&&!s.includes('?real'))return {url:'data:text/javascript,'+encodeURIComponent(${JSON.stringify(FAKE)}),shortCircuit:true};
 return next(s,c);}`));
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const mainOf=html=>html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
const ME='00000000-0000-4000-8000-00000000000a',ASKED='We asked for a new link. If this address still has to be confirmed, the email should arrive within a few minutes.';
const row=(over={})=>({id:ME,full_name:'Kim',username:'kim_test',age:null,belt_level:'Blue Belt (5th Gup)',school_name:null,school_directory_id:null,school_country:null,school_region:null,school_city:null,school_website:null,created_at:'2026-11-01T00:00:00Z',...over});
let run=0;

/** `kept`: the address in this tab. `profile`: the member's row, or null. */
async function open(file,{hash='',search='',kept=null,signedIn=false,profile=row(),adult=true,signIn,resend=async()=>({data:{},error:null}),eligible=true,channel=class{postMessage(){}close(){}}}={}){
 const env=installDom({url:`https://tkdflow.com/${file}.html${search}${hash}`,fetch:async()=>{throw new Error('no network in tests');},
  session:{...(kept?{[RETURN_KEY]:JSON.stringify({url:kept,at:Date.now()})}:{}),...(eligible?{'tkdflow.ageScreen.v1':'eligible'}:{})}});
 parseInto(env.doc,env.doc.body,mainOf(read(`${file}.html`)));
 const went=[],calls=[],listeners=[];env.location.replace=u=>went.push(['replace',u]);env.location.assign=u=>went.push(['assign',u]);
 const session={user:{id:ME,email:'kim@example.test',user_metadata:{}}};let current=signedIn?session:null;
 const query=table=>{const q={select:()=>q,eq:()=>q,neq:()=>q,in:()=>q,order:()=>q,range:()=>q,limit:()=>q,
  update:v=>{calls.push(['update',table,v]);Object.assign(profile,v);q.rows=[{id:ME}];return q;},upsert:v=>{calls.push(['upsert',table,v]);profile=row(v);return q;},insert:v=>{calls.push(['insert',table,v]);profile=row(v);return q;},
  maybeSingle:async()=>({data:table==='profiles'?profile:null,error:null}),then:(a,b)=>Promise.resolve({data:q.rows||[],error:null}).then(a,b)};return q;};
 const client={from:query,functions:{invoke:async()=>({data:{ticket:'synthetic',expiresIn:900},error:null})},rpc:async name=>({data:{discussion_access:{adult,moderator:false},username_available:true}[name]??null,error:null}),auth:{
  getSession:async()=>({data:{session:current},error:null}),getUserIdentities:async()=>({data:{identities:[{provider:'email'}]},error:null}),
  onAuthStateChange:fn=>{listeners.push(fn);return {data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({error:null}),
  signInWithPassword:async a=>{calls.push(['signIn',a.email]);if(signIn)return signIn(a);current=session;for(const fn of listeners)fn('SIGNED_IN',session);return {data:{session},error:null};},
  signUp:async a=>{calls.push(['signUp',a.email]);return {data:{user:{id:ME},session:null},error:null};},
  resend:async a=>{calls.push(['resend',a]);return resend(a);}}};
 globalThis.__accountTest={service:async()=>({status:'ready',client})};
 // No other tab unless a test brings one: a real channel would also keep this process alive.
 globalThis.BroadcastChannel=channel;
 // The page counts the seconds down with a timer; what still waits when a test is over is dropped.
 const later=globalThis.setTimeout,waiting=new Set();globalThis.setTimeout=(fn,ms,...more)=>{const t=later(fn,ms,...more);if(ms>=1000)waiting.add(t);return t;};
 await import(`../js/pages/${file}.js?accounts=${++run}`);await settle(20);
 const $=id=>env.doc.getElementById(id);
 const submit=async id=>{$(id).dispatchEvent(env.event('submit',{bubbles:true}));await settle(20);};
 return {...env,$,went,calls,submit,notify:async()=>{current=session;for(const fn of listeners)fn('SIGNED_IN',session);await settle(20);},
  login:async()=>{$('login-email').value='kim@example.test';$('login-password').value='longenough1';await submit('form-login');},
  press:async id=>{$(id).click();await settle(20);},kept:()=>globalThis.sessionStorage.getItem(RETURN_KEY),
  done:async()=>{await settle(5);globalThis.setTimeout=later;for(const t of waiting)clearTimeout(t);env.restore();globalThis.__accountTest=null;}};
}

test('after signing in: back to the pose, once, and the address is forgotten',async()=>{
 const p=await open('auth',{kept:'/koryo.html?pose=10#lesson-help'});
 try{
  await p.login();
  assert.deepEqual(p.went,[['replace','/koryo.html?pose=10#lesson-help']],'the sign-in event of the service does not start a second way');
  assert.equal(p.kept(),null);
  assert.equal(p.$('status-title').textContent,'You’re signed in');
  await p.notify();assert.equal(p.went.length,1,'a late event does not send the visitor to the profile');
 }finally{await p.done();}
});

test('without an address, or with one that is not a page of this site: the profile, as before',async()=>{
 for(const kept of [null,'//evil.example/x.html','https://evil.example/','javascript:alert(1)','/auth.html?mode=login']){
  const p=await open('auth',{kept});
  try{await p.login();assert.deepEqual(p.went,[['replace','/profile.html']],String(kept));assert.equal(p.kept(),null);}finally{await p.done();}
 }
});

test('back from Google or from the email in the same tab: the page is still known',async()=>{
 const p=await open('auth',{search:'?mode=complete',signedIn:true,kept:'/community.html?topic=11111111-1111-4111-8111-111111111111'});
 try{assert.deepEqual(p.went,[['replace','/community.html?topic=11111111-1111-4111-8111-111111111111']]);}finally{await p.done();}
});

test('a new member finishes the profile first and then goes back',async()=>{
 const p=await open('auth',{search:'?mode=complete',signedIn:true,profile:null,kept:'/forms.html?q=side&belt=black'});
 try{
  assert.deepEqual(p.went,[]);assert.equal(p.$('panel-complete').hidden,false);
  p.$('cp-name').value='Kim';p.$('cp-username').value='kim_test';p.$('cp-belt').value='Blue Belt (5th Gup)';
  await p.submit('form-complete');
  assert.deepEqual(p.went,[['replace','/forms.html?q=side&belt=black']]);assert.equal(p.kept(),null);
 }finally{await p.done();}
});

test('the address is not confirmed: the offer to send the link again stands under the message, with a pause of a minute',async()=>{
 const realNow=Date.now;let extra=0;Date.now=()=>realNow()+extra;
 const p=await open('auth',{signIn:async()=>({data:null,error:{status:400,code:'email_not_confirmed',message:'Email not confirmed'}})});
 const sent=()=>p.calls.filter(([name])=>name==='resend').length;
 try{
  assert.equal(p.$('resend').hidden,true,'not offered before');
  assert.equal(p.$(p.$('btn-resend').getAttribute('aria-describedby')).textContent,'The link can be sent once a minute.','a screen reader hears why a second press does nothing');
  assert.match(p.$('resend').textContent,/Look in your spam folder first\./);
  await p.login();
  assert.equal(p.$('resend').hidden,false);
  const around=p.$('auth-msg').parentNode.children;assert.equal(around[around.indexOf(p.$('auth-msg'))+1],p.$('resend'),'right after the message');
  assert.equal(p.$('resend-wait').textContent,'');
  p.$('btn-resend').focus();await p.press('btn-resend');
  assert.equal(sent(),1);assert.equal(p.$('resend-msg').textContent,ASKED);
  assert.match(p.$('resend-wait').textContent,/^You can send it again in (60|59) seconds\.$/);
  assert.equal(p.$('btn-resend').getAttribute('aria-disabled'),'true');assert.equal(p.doc.activeElement,p.$('btn-resend'),'the button keeps the focus');
  await p.press('btn-resend');assert.equal(sent(),1,'nothing goes out during the pause');
  extra=60001;await p.press('btn-resend');assert.equal(sent(),2,'after a minute it does');
  await p.press('btn-resend');assert.equal(sent(),2);
 }finally{Date.now=realNow;extra=0;await p.done();}
});

/** Through the age question to the form for a new account, filled in. */
async function fillRegister(p){
 p.doc.querySelectorAll('[data-goto="register"]')[0].click();await settle(5);
 p.$('age-screen').value='30';await p.submit('form-age');
 assert.equal(p.$('panel-register').hidden,false);
 for(const [id,value] of [['name','Kim'],['username','kim_test'],['belt','Blue Belt (5th Gup)'],['email','kim@example.test'],['password','longenough1'],['confirm','longenough1']])p.$('reg-'+id).value=value;
}

test('a new account: “Check your email” gets the focus, and the link goes to that address again after a minute',async()=>{
 const realNow=Date.now;let extra=0;Date.now=()=>realNow()+extra;
 const p=await open('auth');const sent=()=>p.calls.filter(([name])=>name==='resend');
 try{
  await fillRegister(p);await p.submit('form-register');
  assert.deepEqual(p.calls,[['signUp','kim@example.test']]);
  assert.equal(p.$('panel-check-email').hidden,false);assert.equal(p.doc.activeElement,p.$('check-title'));
  assert.equal(p.$('resend').hidden,false);assert.match(p.$('resend-wait').textContent,/^You can send it again in (60|59) seconds\.$/);
  await p.press('btn-resend');assert.deepEqual(sent(),[],'the first email has only just gone out');
  extra=60001;await p.press('btn-resend');
  assert.equal(sent().length,1);assert.equal(sent()[0][1].email,'kim@example.test');assert.equal(sent()[0][1].type,'signup');
 }finally{Date.now=realNow;await p.done();}
});

test('an error of one field stands under that field, and the page does not move away from it',async()=>{
 const p=await open('auth');
 try{
  await fillRegister(p);
  for(const [id,value,text] of [['confirm','different12',/match/],['email','kim',/valid email/]]){
   p.$('reg-'+id).value=value;p.doc.scrolls.length=0;await p.submit('form-register');
   const field=p.$(id==='email'?'reg-email':'reg-password'),line=p.$(field.id+'-error');
   assert.equal(p.doc.activeElement,field);assert.equal(field.getAttribute('aria-invalid'),'true');
   assert.equal(line.hidden,false);assert.match(line.textContent,text);assert.ok(field.getAttribute('aria-describedby').split(' ').includes(line.id));
   assert.equal(p.$('auth-msg').hidden,false);assert.deepEqual(p.doc.scrolls.map(x=>x.element.id),[field.id],'to the field, which may be behind the header, and not up to the message');
  }
  assert.equal(p.$('reg-password-error').hidden,true,'the line of the time before is gone');
 }finally{await p.done();}
});

test('the same in the profile: the focus goes to the field, and the page stays there',async()=>{
 const p=await open('profile',{signedIn:true});
 try{
  p.$('p-name').value='';p.doc.scrolls.length=0;await p.submit('edit-form');
  assert.equal(p.doc.activeElement,p.$('p-name'));assert.equal(p.$('pmsg').hidden,false);assert.deepEqual(p.doc.scrolls.map(x=>x.element.id),['p-name']);
 }finally{await p.done();}
});

test('a message without a field is brought into view',async()=>{
 const p=await open('auth',{signIn:async()=>({data:null,error:{status:400,code:'invalid_credentials',message:'Invalid login credentials'}})});
 try{p.doc.scrolls.length=0;await p.login();assert.deepEqual(p.doc.scrolls.map(x=>[x.element.id,x.options]),[['auth-msg',{block:'nearest'}]]);}finally{await p.done();}
});

/** BroadcastChannel with one other tab: `other(message, answer)` hears what the page says. */
const otherTab=(other,made=[])=>Object.assign(class{constructor(){made.push(this);}postMessage(data){other(data,back=>setTimeout(()=>this.onmessage?.({data:back}),0));}close(){this.closed=true;}},{made});

test('the link in the email opens a new tab: it asks the waiting tab and goes back to that page',async()=>{
 for(const [hash,want] of [['#access_token=synthetic&type=signup','/koryo.html?pose=10#player'],['#access_token=synthetic&type=magiclink','/profile.html']]){
  const p=await open('auth',{search:'?mode=complete',hash,signedIn:true,channel:otherTab((data,answer)=>{if(data==='ask')answer({url:'/koryo.html?pose=10#player'});})});
  try{assert.deepEqual(p.went,[['replace',want]],hash);}finally{await p.done();}
 }
});

test('the tab that waits answers another tab, and says nothing without an address',async()=>{
 for(const kept of ['/koryo.html?pose=10#player',null]){
  const said=[],channel=otherTab(data=>said.push(data)),p=await open('auth',{kept,channel});
  try{channel.made[0].onmessage({data:'ask'});assert.deepEqual(said,kept?[{url:kept}]:[]);}finally{await p.done();}
 }
});

test('every page watches its links to sign-in: “Log in” in the header keeps the page',async()=>{
 const env=installDom({url:'https://tkdflow.com/forms.html?q=side&belt=black'});
 try{
  const slot=env.el('li',{id:'nav-account'});env.doc.body.append(slot);
  await import(`../js/site.js?accounts=${++run}`);
  const login=slot.querySelector('a');assert.equal(login.getAttribute('href'),'/auth.html');
  env.win.dispatchEvent({type:'click',target:login});   // the mini DOM ends at the document
  assert.equal(JSON.parse(globalThis.sessionStorage.getItem(RETURN_KEY)).url,'/forms.html?q=side&belt=black');
 }finally{env.restore();}
});

test('a wrong password does not offer the link: that would say something about the address',async()=>{
 const p=await open('auth',{signIn:async()=>({data:null,error:{status:400,code:'invalid_credentials',message:'Invalid login credentials'}})});
 try{await p.login();assert.match(p.$('auth-msg').textContent,/password/i);assert.equal(p.$('resend').hidden,true);}finally{await p.done();}
});

test('without a connection nothing went out, so there is no pause',async()=>{
 const p=await open('auth',{signIn:async()=>({data:null,error:{code:'email_not_confirmed',message:'Email not confirmed'}}),resend:async()=>({data:null,error:{name:'AuthRetryableFetchError',status:0,message:'Failed to fetch'}})});
 try{await p.login();await p.press('btn-resend');assert.ok(p.calls.some(([name])=>name==='resend'));assert.equal(p.$('resend-wait').textContent,'');assert.equal(p.$('btn-resend').hasAttribute('aria-disabled'),false);assert.notEqual(p.$('resend-msg').textContent,ASKED);}finally{await p.done();}
});

test('the profile without a sign-in comes back to the profile',async()=>{
 const p=await open('profile',{kept:'/koryo.html'});
 try{assert.deepEqual(p.went,[['assign','/auth.html']]);assert.equal(JSON.parse(p.kept()).url,'/profile.html');}finally{await p.done();}
});

test('a profile that is shown needs no way back any more',async()=>{
 const p=await open('profile',{signedIn:true,kept:'/koryo.html'});
 try{assert.equal(p.$('profile-wrap').hidden,false);assert.equal(p.kept(),null);}finally{await p.done();}
});

test('an adult account and the age 15: a question, focus on Cancel, and Cancel or Escape saves nothing',async()=>{
 const p=await open('profile',{signedIn:true});
 const saved=()=>p.calls.filter(([name])=>name==='update');
 try{
  for(const no of [()=>p.press('teen-no'),async()=>{p.$('teen-no').dispatchEvent(p.event('keydown',{bubbles:true,key:'Escape'}));await settle(5);}]){
   p.$('p-age').value='15';await p.submit('edit-form');
   assert.equal(p.$('teen-confirm').hidden,false);assert.equal(p.$('teen-title').textContent,'Save 15 as your age?');
   assert.equal(p.doc.activeElement,p.$('teen-no'),'the safe choice');assert.equal(p.$('pmsg').hidden,true);assert.deepEqual(saved(),[]);
   await no();assert.equal(p.$('profile-wrap').style.pointerEvents,'none','a second quick tap lands on nothing');
   assert.equal(p.$('teen-confirm').hidden,true);assert.deepEqual(saved(),[]);assert.equal(p.doc.activeElement,p.$('p-age'));
   assert.equal(p.$('p-age-error').textContent,'Nothing was saved. Check your age, then save again.');
  }
  p.$('p-age').value='15';await p.submit('edit-form');
  p.$('p-age').value='51';p.$('p-age').dispatchEvent(p.event('input',{bubbles:true}));
  assert.equal(p.$('teen-confirm').hidden,true,'the form was changed: the question is out of date');
 }finally{await p.done();}
});

test('“Save this age” saves exactly that, and focus is not lost',async()=>{
 const p=await open('profile',{signedIn:true});
 try{
  p.$('p-age').value='15';await p.submit('edit-form');p.doc.scrolls.length=0;
  p.$('teen-yes').click();assert.equal(p.$('profile-wrap').style.pointerEvents,'none','“Log out” may move up under a double tap');await settle(20);
  assert.deepEqual(p.calls.filter(([name])=>name==='update'),[['update','profiles',{age:15}]]);
  assert.equal(p.$('teen-confirm').hidden,true);assert.equal(p.$('pmsg').textContent,'Profile updated.');assert.equal(p.doc.activeElement,p.$('btn-save'));
  assert.ok(p.doc.scrolls.some(x=>x.element===p.$('pmsg')),'the message is brought into view');
  await new Promise(r=>setTimeout(r,550));assert.equal(p.$('profile-wrap').style.pointerEvents,'','only for a moment');
 }finally{await p.done();}
});

test('a teen account saves its age without the question',async()=>{
 const p=await open('profile',{signedIn:true,adult:false});
 try{p.$('p-age').value='15';await p.submit('edit-form');assert.equal(p.$('teen-confirm').hidden,true);assert.equal(p.$('pmsg').textContent,'Profile updated.');}finally{await p.done();}
});

test('the question says what the database does',()=>{
 const sql=read('supabase/community.sql'),start=sql.indexOf('downgrade_teen_eligibility'),body=sql.slice(start,sql.indexOf('$$;',start));
 assert.match(body,/'teen'/);assert.match(body,/discussion_topics/);assert.match(body,/discussion_replies/);assert.match(body,/'rejected'/);
 const said=read('profile.html').match(/<div id="teen-text">([\s\S]*?)<\/div>/)[1].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
 for(const part of ['Your account becomes a teen account, for ages 13 to 17:','All your discussions and replies are taken down, also those still waiting for review.','You can no longer post any.','A higher age later does not undo this.','Your saved forms, progress and lesson questions stay.'])assert.ok(said.includes(part),part);
 assert.doesNotMatch(read('js/pages/profile.js'),/\bconfirm\(|\balert\(/,'on the page, not in a window of the browser');
});

test('a name, not a full name; and every place that needs it names the support address',()=>{
 for(const file of ['auth.html','profile.html','about.html'])assert.doesNotMatch(read(file),/full name/i,file);
 assert.equal(read('auth.html').match(/>Name <span class="optional">\(a first name or nickname is fine\)<\/span><\/label>/g).length,2);
 assert.match(read('profile.html'),/id="p-age-help">Turned 18, or saved a wrong age\?[^\n]*mailto:support@tkdflow\.com/);
 assert.match(read('profile.html'),/<label for="p-name">Name <span class="optional">\(a first name or nickname is fine\)<\/span><\/label>/);
 const plain=file=>read(file).replace(/<[^>]+>/g,'').replace(/\s+/g,' ');
 assert.match(read('lesson-help.html'),/id="my-question-list"[\s\S]*?<p class="help-contact">[^\n]*mailto:support@tkdflow\.com/);
 assert.match(read('community.html'),/<p class="submissions-contact">[^\n]*mailto:support@tkdflow\.com/);
 for(const file of ['lesson-help.html','community.html']){assert.match(plain(file),/removed/);assert.match(plain(file),/worries you/);}
});

test('what an account is for stands above both forms, and the age rule only behind the age question',()=>{
 const auth=read('auth.html'),panel=id=>auth.slice(auth.indexOf(`id="panel-${id}"`),auth.indexOf('</form>',auth.indexOf(`id="panel-${id}"`))).replace(/<[^>]*>/g,' ');
 for(const id of ['login','register'])assert.match(panel(id),/With an account, the forms you save while signed in are on all your devices, and you can ask the moderators a private question about a movement\. Lessons need no account\./,id);
 assert.match(panel('register'),/Accounts are for ages 13 and over\./);
 assert.doesNotMatch(panel('login')+panel('age'),/\b13\b/,'nobody is told before the question which answer is wanted');
});

test('back in the help box of a lesson: it stays in view while the page above it is still loading, until the visitor moves',async()=>{
 for(const hash of ['#lesson-help','#player']){
  const env=installDom({url:`https://tkdflow.com/koryo.html?pose=10${hash}`,fetch:async()=>{throw new Error('no network in tests');}});
  const later=globalThis.setTimeout,waiting=[];globalThis.setTimeout=(fn,ms,...more)=>{const t=later(fn,ms,...more);if(ms>=1000)waiting.push(t);return t;};
  const seen=[];globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;this.on=false;seen.push(this);}observe(el){this.el=el;this.on=true;}disconnect(){this.on=false;}};
  globalThis.__accountTest={service:async()=>({status:'unavailable',reason:'synthetic'})};
  try{
   const section=env.el('section',{id:'lesson-help'},env.el('div',{id:'lesson-help-answers'}),env.el('div',{id:'lesson-help-ask'}));
   env.doc.body.append(env.el('main',{id:'main'},section));
   const {mountLessonHelp}=await import(`../js/lib/lesson-help-ui.js?accounts=${++run}`);
   mountLessonHelp({id:'koryo',title:'Koryo'});await settle(10);
   if(hash==='#player'){assert.equal(seen.length,0,'only when the address leads to the box');continue;}
   assert.equal(seen[0].el.id,'main');env.doc.scrolls.length=0;seen[0].fn();
   assert.deepEqual(env.doc.scrolls.map(x=>[x.element.id,x.options]),[['lesson-help',{block:'start',behavior:'instant'}]]);
   env.win.dispatchEvent({type:'pointerdown'});assert.equal(seen[0].on,false,'a touch ends it');
  }finally{globalThis.setTimeout=later;waiting.forEach(clearTimeout);delete globalThis.ResizeObserver;env.restore();globalThis.__accountTest=null;}
 }
});

// Last of all: the result is shared by the whole process on purpose (js/lib/age-gate.js) and stays.
test('an address of a tab with an under-13 result is dropped',async()=>{
 const p=await open('auth',{kept:'/koryo.html',eligible:false});
 try{
  p.doc.querySelectorAll('[data-goto="register"]')[0].click();await settle(5);
  p.$('age-screen').value='9';await p.submit('form-age');
  assert.equal(p.$('panel-age-guidance').hidden,false);assert.equal(p.kept(),null);
 }finally{await p.done();}
});
