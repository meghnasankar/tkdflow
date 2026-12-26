/* My learning with a link from another phone, on the real page script: the question comes first, and only its button adds something. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {PREFIX,collect,lettersOf} from '../js/lib/carry.js';

const forms=readFileSync(new URL('../data/forms.json',import.meta.url),'utf8');
const KEY='tkdflow.learning.browser.v1',row=(form_id,last_pose)=>({form_id,saved:true,last_pose,pose_count:20,practised:false,studied_at:'2026-12-01T10:00:00.000Z',updated_at:'2026-12-01T10:00:00.000Z'});
const NAME='<img src=x onerror=alert(1)>';
const store={[KEY]:JSON.stringify({version:1,records:[row('koryo',7)]}),'tkdflow.practicePlan.v1':JSON.stringify({version:1,id:1,choice:{forms:{koryo:'new'},aim:'none',date:'',days:[1,3],minutes:20,from:'2026-12-01',name:NAME},start:'2026-12-01',kept:[],done:[]})};
const LINK=PREFIX+lettersOf(collect(()=>({getItem:k=>store[k]??null})));
let run=0;
async function open(hash,kept){
 const env=installDom({url:`https://tkdflow.com/learning.html${hash}`,fetch:async()=>({ok:true,status:200,text:async()=>forms})}),{doc,el}=env;
 env.win.scrollTo=()=>{};
 if(kept)localStorage.setItem(KEY,JSON.stringify({version:1,records:kept}));
 const button=id=>el('button',{type:'button',id});
 doc.body.append(el('main',{id:'main'},el('div',{class:'learning-main is-coming'},el('section',{id:'learning-got',hidden:''}),
  el('section',{class:'learning-list'},el('h2',{id:'learning-list-title',tabindex:'-1'}),button('learning-other'),el('p',{id:'learning-said'}),el('div',{id:'learning-cards'})),
  el('div',{id:'learning-tools',hidden:''},el('section',{id:'learning-plan',hidden:''}),el('section',{id:'learning-next',hidden:''}),el('p',{id:'learning-summary'}),el('div',{id:'learning-tabs'}),el('div',{id:'learning-order-field',hidden:''},el('select',{id:'learning-order'}))),
  el('p',{id:'learning-status'}),button('learning-refresh'),button('learning-retry'),el('a',{id:'learning-sign-in',href:'/auth.html'}),
  button('learning-carry-open'),el('p',{id:'learning-carry-said'}),el('div',{id:'learning-carry-box',hidden:''}),el('div',{id:'learning-import'},button('learning-import-button')))));
 await import(`../js/pages/learning.js?carry=${++run}`);await settle(60);
 const got=doc.getElementById('learning-got');
 return {...env,got,main:doc.querySelector('.learning-main'),press:async text=>{[...got.querySelectorAll('button')].find(b=>b.textContent===text).click();await settle(60);},kept:()=>JSON.parse(localStorage.getItem(KEY)||'{"records":[]}').records.map(r=>[r.form_id,r.last_pose])};
}

test('a link asks first and keeps nothing; “Add to this device” adds, says what, and takes the data out of the address',async()=>{
 const env=await open(LINK);
 try{
  assert.ok(env.main.classList.contains('is-asked'));assert.match(env.got.textContent,/1 form: Koryo/);assert.deepEqual(env.kept(),[]);
  assert.ok(env.got.textContent.includes(`“${NAME}”`),'a name is text');assert.equal(env.got.querySelectorAll('img').length,0);
  await env.press('Add to this device');
  assert.deepEqual(env.kept(),[['koryo',7]]);assert.equal(location.hash,'');assert.ok(!env.main.classList.contains('is-asked'));
  assert.match(env.got.textContent,/Added to this device.*Forms: 1 added.*Practice plans: 1 added/);
  assert.ok(env.doc.activeElement===env.got.querySelector('h2'),'the answer gets the focus');
 }finally{env.restore();}
});
test('a belt that is not taken, because this browser has another one: the heading does not say that everything is here',async()=>{
 const belt=id=>PREFIX+lettersOf({wears:[id]}),KEPT='tkdflow.myBelt.v1';
 for(const [here,title,line] of [['itf-green','Nothing was added',/Belt: not changed, because this browser has another one/],['wt-green','Everything is here already',/Belt: the same one is here already/]]){
  const env=await open(belt('wt-green'));
  try{localStorage.setItem(KEPT,JSON.stringify({belt:here}));await env.press('Add to this device');assert.equal(env.got.querySelector('h2').textContent,title);assert.match(env.got.textContent,line);assert.equal(JSON.parse(localStorage.getItem(KEPT)).belt,here);}
  finally{env.restore();}
 }
});
test('“No, thanks” keeps nothing, and the address no longer holds the data',async()=>{
 const env=await open(LINK);
 try{await env.press('No, thanks');assert.deepEqual(env.kept(),[]);assert.equal(localStorage.getItem('tkdflow.practicePlan.v1'),null);assert.equal(location.hash,'');assert.equal(env.got.hidden,true);assert.ok(!env.main.classList.contains('is-asked'));}
 finally{env.restore();}
});
test('a damaged link says so, and leads on to the page',async()=>{
 const env=await open(LINK.slice(0,50));
 try{assert.match(env.got.textContent,/can’t be read/);await env.press('Go to My learning');assert.equal(env.got.hidden,true);assert.equal(location.hash,'');}
 finally{env.restore();}
});
test('without a link the page asks nothing, and what stands below the forms waits for them',async()=>{
 const env=await open('');
 try{assert.equal(env.got.hidden,true);assert.ok(!env.main.classList.contains('is-asked'));assert.ok(!env.main.classList.contains('is-coming'));}
 finally{env.restore();}
 const html=readFileSync(new URL('../learning.html',import.meta.url),'utf8'),css=readFileSync(new URL('../css/learning.css',import.meta.url),'utf8');
 assert.match(html,/class="container learning-main is-coming"/);assert.match(html,/href="\/css\/learning\.css"/);
 assert.match(css,/\.is-coming > :not\(\.learning-list\):not\(#learning-got\):not\(noscript\) \{ display: none; \}/);
});
