/* The public lesson answers page: js/pages/lesson-faq.js on the markup of lesson-faq.html, with a made-up answer service. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {faqHref} from '../js/lib/lesson-help-model.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('lesson-faq.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),forms=JSON.parse(read('data/forms.json'));
const answer=(n,lesson,question)=>({id:`11111111-2222-4333-8444-55555555555${n}`,lesson_id:lesson,pose_index:null,pose_count:null,question,answer:'A made-up answer for this test.',credit:'Test',source_url:null,published_at:'2026-12-01T10:00:00Z',updated_at:'2026-12-01T10:00:00Z'});

/** The page with these published answers. `fails(filter)`: which questions to the service fail. */
let run=0;
async function page(search,published,fails=()=>false){
 const asked=[],state={published,fails};
 const reply=(status,body)=>({ok:status===200,status,headers:{get:()=>null},json:async()=>body,text:async()=>JSON.stringify(body)});
 const env=installDom({url:`https://tkdflow.com/lesson-faq.html${search}`,fetch:async(url,init)=>{
  if(String(url).includes('/data/forms.json'))return reply(200,forms);
  const filter=JSON.parse(init.body);asked.push(filter);
  if(state.fails(filter))return reply(503,{});
  return reply(200,{version:1,entries:state.published.filter(e=>(!filter.lesson_filter||e.lesson_id===filter.lesson_filter)&&(!filter.search_text||e.question.includes(filter.search_text)))});
 }});
 parseInto(env.doc,env.doc.body,mainHtml);
 await import(`../js/pages/lesson-faq.js?run=${++run}`);await settle(20);
 const $=id=>env.doc.getElementById(id);
 const type=async words=>{$('faq-q').value=words;$('faq-q').dispatchEvent(env.event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,330));await settle(20);};
 return {...env,$,asked,state,type,status:()=>$('faq-status').textContent,searchable:()=>!$('faq-search').hidden&&!$('faq-note').hidden,offers:()=>!$('faq-none').hidden,
  done:async()=>{await settle(10);env.restore();}};
}

test('nothing published: the page says so, shows no search for an empty list, and offers what there is to read',async()=>{
 const p=await page('',[]);
 try{
  assert.equal(p.status(),'No lesson answers have been published yet.');assert.equal(p.searchable(),false);assert.equal(p.offers(),true);assert.equal(p.$('faq-retry').hidden,true);
  const links=p.$('faq-none').querySelectorAll('a').map(a=>a.getAttribute('href'));
  assert.deepEqual(links,['/companions.html','/glossary.html','/community.html','#faq-ask-title']);
  for(const link of links)assert.ok(link[0]==='#'?p.$(link.slice(1)):existsSync(new URL('..'+link,import.meta.url)),link);
  assert.equal(p.asked.length,1,'the whole list was asked for, so one question is enough');
 }finally{await p.done();}
});

test('nothing published, opened from a lesson or with words in the address: the same, and the first link is that lesson in words',async()=>{
 for(const [search,href,text] of [['?lesson=koryo','/companions/koryo.html','The Koryo lesson in words'],['?q=stance','/companions.html','The lessons in words']]){
  const p=await page(search,[]);
  try{
   assert.equal(p.status(),'No lesson answers have been published yet.',search);assert.equal(p.searchable(),false,search);assert.equal(p.offers(),true,search);
   const link=p.$('faq-none-lesson');assert.equal(new URL(link.href,'https://tkdflow.com').pathname,href);assert.equal(link.textContent,text);
  }finally{await p.done();}
 }
});

test('answers elsewhere, but none for this lesson or these words: the search is there, and nothing claims that there are no answers at all',async()=>{
 const list=[answer(1,'koryo','Where do my hands go?')];
 for(const [search,said] of [['?lesson=jitae','No answers have been published for Jitae yet.'],['?q=belt','No answers matching “belt”.']]){
  const p=await page(search,list);
  try{assert.equal(p.status(),said);assert.equal(p.searchable(),true,search);assert.equal(p.offers(),false,search);}finally{await p.done();}
 }
 // The second question to the service fails: it cannot be told, so the page does not say it.
 const p=await page('?lesson=jitae',list,f=>!f.lesson_filter);
 try{assert.equal(p.status(),'No answers have been published for Jitae yet.');assert.equal(p.searchable(),true);assert.equal(p.offers(),false);}finally{await p.done();}
});

test('with answers the search is there and stays while a search finds nothing; its words are also what the box holds by default',async()=>{
 const p=await page('?q=hands',[answer(1,'koryo','Where do my hands go?'),answer(2,'jitae','How wide is the stance?')]);
 try{
  assert.equal(p.status(),'1 answer matching “hands”.');assert.equal(p.searchable(),true);assert.equal(p.offers(),false);
  assert.equal(p.$('faq-q').value,'hands');assert.equal(p.$('faq-q').defaultValue,'hands','Safari resets the box to this after Back');
  await p.type('zebra');
  assert.equal(p.status(),'No answers matching “zebra”.');assert.equal(p.searchable(),true);assert.equal(p.offers(),false);
  assert.equal(p.$('faq-q').defaultValue,'zebra');assert.equal(p.location.search,'?q=zebra');
  await p.type('');assert.equal(p.status(),'2 answers.');assert.equal(p.location.search,'');
 }finally{await p.done();}
});

test('the service cannot be reached: the message and “Try again” as before, and focus is not lost when it works again',async()=>{
 const p=await page('',[],()=>true);
 try{
  assert.equal(p.status(),'Answers could not load right now.');assert.equal(p.$('faq-retry').hidden,false);assert.equal(p.offers(),false);
  p.state.fails=()=>false;p.$('faq-retry').focus();p.$('faq-retry').click();await settle(20);
  assert.equal(p.status(),'No lesson answers have been published yet.');assert.equal(p.$('faq-retry').hidden,true);
  assert.ok(p.doc.activeElement===p.$('faq-status'),'the button is gone; the message has focus');
 }finally{await p.done();}
});

test('addresses also work in Safari before 17, where search parameters have no “size”',async()=>{
 const size=Object.getOwnPropertyDescriptor(URLSearchParams.prototype,'size');delete URLSearchParams.prototype.size;
 let p;try{
  assert.equal(faqHref('koryo'),'/lesson-faq.html?lesson=koryo');assert.equal(faqHref(),'/lesson-faq.html');
  p=await page('?lesson=koryo',[answer(1,'koryo','Where do my hands go?')]);await p.type('hands');
  assert.equal(p.location.search,'?lesson=koryo&q=hands');
 }finally{Object.defineProperty(URLSearchParams.prototype,'size',size);if(p)await p.done();}
});
