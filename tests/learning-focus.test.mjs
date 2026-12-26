/* Keyboard focus through saved-learning changes, on the real Library
   (forms.js), My learning (learning.js) and lesson widget (learning-ui.js),
   driven by the REAL LearningState with a fake account client whose server
   replies are released by the test (confirm / fail / retry). Only the
   getLearningService() accessor is substituted, in this test process only.
   Assertions on elements are identity checks (no tree formatting). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {normalize,sortForms} from '../js/lib/catalog.js';
import {titleOf} from '../js/lib/form-name.js';

const REAL=new URL('../js/lib/learning-service.js',import.meta.url).href+'?real';
const FAKE=`import {learningMessage as m} from ${JSON.stringify(REAL)};
export const learningMessage=m;
export function getLearningService(){return globalThis.__learnTest.service;}
export function setupNeeded(){return false;}`;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,next){
 if(/(^|\\/)learning-service\\.js$/.test(s))return {url:'data:text/javascript,'+encodeURIComponent(${JSON.stringify(FAKE)}),shortCircuit:true};
 return next(s,c);}`));
const {LearningState,getLearningService:realLearningService}=await import(REAL);
const {ELIGIBILITY_KEY,INELIGIBLE}=await import('../js/lib/age-gate.js');
const {createBrowserLearningStore,applyLearningPatch}=await import('../js/lib/learning-model.js');

const forms=JSON.parse(readFileSync(new URL('../data/forms.json',import.meta.url),'utf8'));
const is=(a,b,msg='not the expected element')=>assert.ok(a===b,`${msg} (got ${a?.dataset?.fk||a?.id||a?.tagName})`);
const row=(form_id,over={})=>({form_id,saved:true,last_pose:null,pose_count:null,practised:false,studied_at:null,updated_at:'2026-11-10T10:00:00Z',...over});
let run=0;

/** Fake account server: my_learning returns `rows`; each set_learning waits for release(). */
function server(rows,serverNow='2026-11-18T12:00:00Z'){
 const data=new Map(rows.map(r=>[r.form_id,{...r}])),calls=[],waiting=[];
 const client={rpc:(name,args)=>{
  if(name==='my_learning')return Promise.resolve({data:{version:1,records:[...data.values()]},error:null});
  calls.push(args);
  return new Promise(resolve=>waiting.push({args,resolve}));
 }};
 return {client,calls,
  /** Teardown: answer anything still waiting so no timer outlives a failed test. */
  flush(){while(waiting.length)waiting.shift().resolve({data:null,error:{code:'teardown',message:'Test ended'}});},
  async release(outcome='confirm'){
   const next=waiting.shift();assert.ok(next,'a save is waiting');
   if(outcome==='fail'){next.resolve({data:null,error:{code:'test',message:'Test failure'}});return;}
   const a=next.args,patch={};
   if(a.save_form!==null)patch.saved=a.save_form;if(a.practise!==null)patch.practised=a.practise;if(a.reset_progress)patch.reset=true;
   if(a.pose_index!==null){patch.last_pose=a.pose_index;patch.pose_count=a.pose_total;}
   const now=serverNow,record=applyLearningPatch(data.get(a.lesson_id),a.lesson_id,patch,now);
   if(record&&a.practise!==null)record.studied_at=now;   // supabase/learning.sql dates every change of the mark, a removed one too
   if(record)data.set(a.lesson_id,record);else data.delete(a.lesson_id);
   next.resolve({data:{version:1,record},error:null});
  },
  get waiting(){return waiting.length;}};
}
async function service({mode='account',rows=[],owner='owner-1',browserRows=null,blocked=false,serverNow}={}){
 if(browserRows)localStorage.setItem('tkdflow.learning.browser.v1',JSON.stringify({version:1,records:browserRows}));
 const s=new LearningState({browserStore:createBrowserLearningStore(()=>globalThis.localStorage),ms:60000});
 const srv=server(rows,serverNow);
 globalThis.__learnTest={service:s};
 if(mode==='account')await s.connect(srv.client,owner);
 else{localStorage.setItem('tkdflow.learning.browser.v1',JSON.stringify({version:1,records:rows}));if(blocked)localStorage.getItem=localStorage.setItem=()=>{throw new Error('SecurityError (synthetic)');};await s.connect(null,null);}
 return {s,srv};
}
const fetchJson=async url=>({ok:true,status:200,text:async()=>JSON.stringify(forms),json:async()=>forms,url});

async function library(opts={}){
 const env=installDom({url:'https://tkdflow.com/forms.html'+(opts.search||''),fetch:fetchJson});const {doc,el}=env;
 doc.body.append(el('main',{id:'main'},el('details',{class:'fold-narrow hero-more'},el('p',{id:'hero-summary'})),el('form',{id:'search-form'},el('input',{type:'search',id:'search'})),
  el('div',{id:'org-tabs'}),el('button',{type:'button',id:'filters-toggle',class:'filters-toggle','aria-expanded':'false','aria-controls':'filter-and-sort'}),
  el('div',{id:'filter-and-sort'},el('select',{id:'sort'}),el('details',{id:'filters'},el('span',{id:'filter-count'}),el('div',{id:'belt-options'}),el('div',{id:'level-options'}),el('fieldset',{id:'content-group'},el('legend',{},'Content'),el('label',{},el('input',{type:'checkbox',id:'lesson-only'})))),
   el('button',{type:'button',id:'clear-filters'})),el('div',{id:'forms-active-filters'}),el('p',{id:'results-summary'}),el('p',{id:'technique-hint',hidden:''}),
  el('p',{id:'forms-learning-status'}),el('button',{type:'button',id:'forms-learning-retry'}),el('div',{class:'forms-layout'},el('div',{id:'forms-grid'}))));
 const svc=await service(opts);
 if(opts.typed)doc.getElementById('search').value=opts.typed;
 if(opts.knows)globalThis.CSS.supports=rule=>rule===opts.knows;
 if(opts.media)env.win.matchMedia=q=>({matches:opts.media.includes(q),addEventListener(){},removeEventListener(){}});
 await import(`../js/pages/forms.js?run=${++run}`);await settle(10);
 return {...env,...svc,save:id=>doc.querySelector(`[data-fk="save:${id}"]`)};
}
async function myLearning(opts,view='saved'){
 const env=installDom({url:`https://tkdflow.com/learning.html?view=${view}`,fetch:opts.fetch||fetchJson});const {doc,el}=env;
 doc.body.append(el('main',{id:'main',class:'learning-main'},el('p',{id:'learning-status'}),el('button',{type:'button',id:'learning-refresh'}),el('button',{type:'button',id:'learning-retry'}),
  el('a',{id:'learning-sign-in',href:'/auth.html'}),el('div',{id:'learning-import'},el('button',{type:'button',id:'learning-import-button'})),
  el('div',{id:'learning-tools',hidden:''},el('section',{id:'learning-next',hidden:''}),el('p',{id:'learning-summary'}),el('div',{id:'learning-tabs'}),
   el('div',{id:'learning-order-field',hidden:''},el('select',{id:'learning-order'}))),el('section',{},el('h2',{id:'learning-list-title',class:'sr-only',tabindex:'-1'},'Your forms'),el('button',{type:'button',id:'learning-other',hidden:''},'Choose another list'),el('p',{id:'learning-said',role:'status'}),el('div',{id:'learning-cards'}))));
 const svc=await service(opts);
 await import(`../js/pages/learning.js?run=${++run}`);await settle(10);
 const cards=()=>doc.getElementById('learning-cards').children.filter(n=>n.dataset.form);
 return {...env,...svc,cards,key:k=>doc.querySelector(`[data-fk="${k}"]`)};
}
async function lessonWidget(opts,id='koryo',player={subscribe(){},select(){},index:0},video=false){
 const env=installDom({url:`https://tkdflow.com/${id}.html`});const {doc,el}=env;
 doc.body.append(el('main',{id:'main'},el('div',{class:'lesson-layout'},el('section',{class:'player-card',id:'player'}),...(video?[el('p',{class:'lesson-video'})]:[]),el('section',{class:'move-panel'}),el('section',{class:'info-section'}))));
 const svc=await service(opts);
 const {mountLessonLearning}=await import('../js/lib/learning-ui.js');
 mountLessonLearning({id,title:'Koryo',count:52,player});
 return {...svc,...env,key:k=>doc.querySelector(`.lesson-learning [data-fk="${k}"]`)};
}
const done=async env=>{env.srv?.flush();await settle(5);env.restore();globalThis.__learnTest=null;};

test('test model: like browsers, a disabled button cannot take focus; an aria-disabled one can',()=>{
 const env=installDom();
 try{
  const a=env.el('button',{disabled:''}),b=env.el('button',{'aria-disabled':'true'});env.doc.body.append(a,b);
  a.focus();is(env.doc.activeElement,env.doc.body,'disabled refuses focus');
  b.focus();is(env.doc.activeElement,b,'aria-disabled keeps focus');
  // Browser focus fix-up: a focused control that becomes hidden or disabled loses focus.
  b.hidden=true;is(env.doc.activeElement,env.doc.body,'hiding the focused control drops focus');
  const c=env.el('button');env.doc.body.append(c);c.focus();c.disabled=true;
  is(env.doc.activeElement,env.doc.body,'disabling the focused control drops focus');
  const box=env.el('div',{},env.el('button'));env.doc.body.append(box);box.children[0].focus();box.hidden=true;
  is(env.doc.activeElement,env.doc.body,'hiding a container that holds focus drops it');
 }finally{env.restore();}
});

test('Library: keyboard Unsave keeps focus while saving and after confirmation; a second press while saving writes nothing',async()=>{
 const env=await library({rows:[row('taegeuk-1'),row('koryo')]});
 try{
  env.save('taegeuk-1').focus();env.save('taegeuk-1').click();
  const busy=env.save('taegeuk-1');
  is(env.doc.activeElement,busy,'focus is on the rebuilt Save button, not <body>');
  assert.equal(busy.getAttribute('aria-disabled'),'true');assert.equal(busy.disabled,false,'busy, not natively disabled');
  busy.click();env.save('koryo').click();
  assert.equal(env.srv.calls.length,1,'no further write while one is pending');
  await env.srv.release('confirm');await settle(5);
  const after=env.save('taegeuk-1');
  is(env.doc.activeElement,after,'still focused after confirmation');
  assert.equal(after.getAttribute('aria-pressed'),'false');assert.equal(after.hasAttribute('aria-disabled'),false);
 }finally{await done(env);}
});

test('Library cards: the picture is a plain named link to the lesson; the footer holds Open lesson and Save form side by side',async()=>{
 const env=await library({rows:[]});
 try{
  const cards=env.doc.querySelectorAll('.form-card');assert.equal(cards.length,forms.length,'one card per form');
  const interactive='a,button,input,select,textarea,[tabindex]';
  for(const card of cards){
   const f=forms.find(x=>card.querySelector('.form-card-title').textContent===titleOf(x));assert.ok(f,'each card is a catalogued form');
   const pic=card.children[0];assert.ok(pic.classList.contains('form-card-visual'));
   if(f.lessonUrl){
    assert.equal(pic.tagName,'A','the picture is a link');assert.equal(pic.getAttribute('href'),f.lessonUrl,'to the lesson');
    assert.equal(pic.getAttribute('aria-label'),`Open lesson: ${titleOf(f)}`,'named for where it goes and which form');
    assert.equal(pic.querySelectorAll(interactive).length,0,'nothing interactive inside the link');
    if(f.thumbnail)assert.equal(pic.querySelectorAll('img').length,1);
   }else assert.notEqual(pic.tagName,'A');
   const footer=card.querySelector('.form-card-footer'),actions=footer.querySelector('.form-card-actions');
   assert.equal(footer.children.length,1,'the footer holds only the actions row');
   const [open,save]=actions.children;
   if(f.lessonUrl){assert.equal(open.tagName,'A');assert.equal(open.getAttribute('href'),f.lessonUrl);assert.ok(open.textContent.startsWith('Open lesson'));}
   assert.equal(save.tagName,'BUTTON');assert.ok(save.classList.contains('save-form'),'Save stays its own separate button');
   assert.equal(actions.children.length,2);assert.equal(open.closest('a.form-card-visual'),null);
  }
 }finally{await done(env);}
});

test('Library: a failed save keeps focus and the busy state until Retry succeeds',async()=>{
 const env=await library({rows:[row('taegeuk-1')]});
 try{
  env.save('taegeuk-1').focus();env.save('taegeuk-1').click();
  await env.srv.release('fail');await settle(5);
  is(env.doc.activeElement,env.save('taegeuk-1'),'focus kept after the failure');
  assert.equal(env.save('taegeuk-1').getAttribute('aria-disabled'),'true','still pending until retried');
  assert.equal(env.doc.getElementById('forms-learning-retry').hidden,false,'Retry is offered');
  env.save('taegeuk-1').click();assert.equal(env.srv.calls.length,1,'no new write while the failed change waits');
  env.s.retry();await settle(5);await env.srv.release('confirm');await settle(5);
  is(env.doc.activeElement,env.save('taegeuk-1'));assert.equal(env.save('taegeuk-1').hasAttribute('aria-disabled'),false);
 }finally{await done(env);}
});

test('lesson widget: Mark as practised keeps focus while saving, after confirmation and after a failure',async()=>{
 for(const outcome of ['confirm','fail']){
  const env=await lessonWidget({rows:[row('koryo')]});
  try{
   env.key('practised').focus();env.key('practised').click();
   const busy=env.key('practised');
   is(env.doc.activeElement,busy,`${outcome}: focused while saving`);assert.equal(busy.getAttribute('aria-disabled'),'true');
   busy.click();assert.equal(env.srv.calls.length,1,'no second write');
   await env.srv.release(outcome);await settle(5);
   is(env.doc.activeElement,env.key('practised'),`${outcome}: still focused`);
   if(outcome==='confirm')assert.equal(env.key('practised').getAttribute('aria-pressed'),'true');
  }finally{await done(env);}
 }
});

test('My learning, Saved: Unsave moves focus to Undo, which stands where the card was, also after the last card',async()=>{
 const env=await myLearning({rows:[row('taegeuk-1',{updated_at:'2026-11-17T10:00:00Z'}),row('chon-ji',{updated_at:'2026-11-16T10:00:00Z'}),row('koryo',{updated_at:'2026-11-15T10:00:00Z'})]});
 try{
  assert.deepEqual(env.cards().map(c=>c.dataset.form),['taegeuk-1','chon-ji','koryo']);
  env.key('save:chon-ji').focus();env.key('save:chon-ji').click();
  assert.deepEqual(env.cards().map(c=>c.dataset.form),['taegeuk-1','koryo'],'the middle card leaves Saved at once');
  is(env.doc.activeElement,env.key('undo'),'focus moved to Undo, which stands in its place');
  assert.deepEqual(env.doc.getElementById('learning-cards').children.map(n=>n.dataset.form||'undo'),['taegeuk-1','undo','koryo']);
  await env.srv.release('confirm');await settle(5);
  is(env.doc.activeElement,env.key('undo'),'and stays there after confirmation');
  env.key('save:taegeuk-1').click();await env.srv.release('confirm');await settle(5);
  env.key('save:koryo').focus();env.key('save:koryo').click();
  assert.equal(env.cards().length,0);
  is(env.doc.activeElement,env.key('undo'),'last card gone: Undo, and the way to the library after it');assert.ok(env.key('learning:explore'));
  await env.srv.release('confirm');await settle(5);
 }finally{await done(env);}
});

test('My learning: focus on a tab or elsewhere is never moved when cards change',async()=>{
 const env=await myLearning({rows:[row('taegeuk-1'),row('koryo')]});
 try{
  const tab=env.key('view:saved');tab.focus();
  env.s.update('koryo',{saved:false});await settle(5);
  is(env.doc.activeElement,env.key('view:saved'),'the focused tab keeps focus');
  const refresh=env.doc.getElementById('learning-refresh');
  assert.equal(refresh.disabled,false,'Refresh is busy, not natively disabled, while saving');
  assert.equal(refresh.getAttribute('aria-disabled'),'true');
  refresh.focus();is(env.doc.activeElement,refresh,'and it can hold focus while saving');
  env.key('view:saved').focus();   // the tab element was rebuilt; focus the current one
  await env.srv.release('confirm');await settle(5);
  is(env.doc.activeElement,env.key('view:saved'));
  assert.equal(refresh.getAttribute('aria-disabled'),'false');
 }finally{await done(env);}
});

test('an account switch discards the old pending change; a late reply cannot restore it',async()=>{
 const env=await library({rows:[row('taegeuk-1')]});
 try{
  env.save('taegeuk-1').click();assert.equal(env.srv.waiting,1);
  const other=server([row('koryo')]);
  await env.s.connect(other.client,'owner-2');await settle(5);
  assert.equal(env.s.snapshot().pending,0,'pending cleared for the new account');
  await env.srv.release('confirm');await settle(5);
  assert.equal(env.s.get('taegeuk-1'),null,'the old account’s late reply is ignored');
  assert.equal(env.save('koryo').getAttribute('aria-pressed'),'true');
 }finally{await done(env);}
});

test('browser mode still saves at once with focus kept and no busy state',async()=>{
 const env=await library({mode:'browser',rows:[row('taegeuk-1')]});
 try{
  env.save('taegeuk-1').focus();env.save('taegeuk-1').click();
  is(env.doc.activeElement,env.save('taegeuk-1'));
  assert.equal(env.save('taegeuk-1').hasAttribute('aria-disabled'),false);
  assert.equal(env.s.get('taegeuk-1'),null,'unsaved immediately');
 }finally{await done(env);}
});

test('saving controls are natively disabled only when saving is impossible',async()=>{
 const {saveFormButton}=await import('../js/lib/learning-ui.js');
 const env=installDom();
 try{
  const svc={snapshot:()=>({mode:'loading',pending:0}),get:()=>null,update:()=>assert.fail('no write while loading')};
  const b=saveFormButton({id:'koryo',name:'Koryo'},null,{mode:'loading',pending:0},svc);
  assert.equal(b.hasAttribute('disabled'),true);b.click();
  const busy=saveFormButton({id:'koryo',name:'Koryo'},null,{mode:'account',pending:1},{snapshot:()=>({mode:'account',pending:1}),get:()=>null,update:()=>assert.fail('no write while pending')});
  assert.equal(busy.hasAttribute('disabled'),false);assert.equal(busy.getAttribute('aria-disabled'),'true');busy.click();
 }finally{env.restore();}
});

test('My learning: the card links that can receive fallback focus name their form',async()=>{
 const env=await myLearning({rows:[row('koryo',{last_pose:3,pose_count:52,updated_at:'2026-11-17T10:00:00Z'}),row('chon-ji',{updated_at:'2026-11-16T10:00:00Z'})]},'all');
 try{
  const resume=env.key('open:koryo'),open=env.key('open:chon-ji');
  assert.equal(resume.textContent,'Resume lesson');assert.equal(resume.getAttribute('aria-label'),'Resume lesson: Koryo');
  assert.equal(open.textContent,'Open lesson');assert.equal(open.getAttribute('aria-label'),'Open lesson: Chon-Ji');
  for(const a of [resume,open])assert.ok(a.getAttribute('aria-label').startsWith(a.textContent),'the visible words start the accessible name');
 }finally{await done(env);}
});

/* Clear progress asks with confirm(); replace it per test and restore it. */
function withConfirm(answer){
 const calls=[],prev=globalThis.confirm;
 globalThis.confirm=msg=>{calls.push(msg);return typeof answer==='function'?answer(msg):answer;};
 return {calls,restore(){if(prev===undefined)delete globalThis.confirm;else globalThis.confirm=prev;}};
}

test('My learning, In progress: Clear progress moves focus to Undo in its place; while saving it neither asks nor writes',async()=>{
 const env=await myLearning({rows:[row('koryo',{last_pose:3,pose_count:52,updated_at:'2026-11-17T10:00:00Z'}),row('taegeuk-1',{last_pose:2,pose_count:20,updated_at:'2026-11-16T10:00:00Z'})]},'progress');
 const ask=withConfirm(true);
 try{
  assert.deepEqual(env.cards().map(c=>c.dataset.form),['koryo','taegeuk-1']);
  env.key('reset:koryo').focus();env.key('reset:koryo').click();
  assert.equal(ask.calls.length,1);assert.equal(env.srv.calls.length,1);assert.equal(env.srv.calls[0].reset_progress,true);
  assert.deepEqual(env.cards().map(c=>c.dataset.form),['taegeuk-1'],'koryo left In progress (it stays saved)');
  is(env.doc.activeElement,env.key('undo'),'focus moved to Undo, which stands in its place');
  const busy=env.key('reset:taegeuk-1');
  assert.equal(busy.getAttribute('aria-disabled'),'true');assert.equal(busy.disabled,false);
  busy.click();
  assert.equal(ask.calls.length,1,'no second confirmation while saving');assert.equal(env.srv.calls.length,1,'and no write');
  await env.srv.release('confirm');await settle(5);
  assert.equal(env.s.get('koryo').saved,true);assert.equal(env.s.get('koryo').last_pose,null);
 }finally{ask.restore();await done(env);}
});

test('My learning, Practised: clearing the last card focuses Undo; a cancelled or overtaken confirmation writes nothing',async()=>{
 const env=await myLearning({rows:[row('chon-ji',{practised:true,saved:false,updated_at:'2026-11-17T10:00:00Z'}),row('koryo',{updated_at:'2026-11-16T10:00:00Z'})]},'practised');
 let ask=withConfirm(false);
 try{
  env.key('reset:chon-ji').click();
  assert.equal(ask.calls.length,1);assert.equal(env.srv.calls.length,0,'cancelled: no write');ask.restore();
  // A save starts while the dialog is open: the second live check stops the reset.
  ask=withConfirm(()=>{env.s.update('koryo',{saved:false});return true;});
  env.key('reset:chon-ji').click();
  assert.equal(env.srv.calls.length,1,'only the save that started during the dialog was written');
  assert.equal(env.srv.calls[0].lesson_id,'koryo');
  await env.srv.release('confirm');await settle(5);ask.restore();
  ask=withConfirm(true);
  env.key('reset:chon-ji').focus();env.key('reset:chon-ji').click();
  assert.equal(env.cards().length,0,'no practised forms left');
  is(env.doc.activeElement,env.key('undo'),'focus moved to Undo');assert.ok(env.key('learning:explore'));
  await env.srv.release('confirm');await settle(5);
  is(env.doc.activeElement,env.key('undo'));
 }finally{ask.restore();await done(env);}
});

test('My learning: Refresh and Import do nothing while a change is saving, and act once when ready',async()=>{
 const env=await myLearning({rows:[row('koryo'),row('taegeuk-1')]},'all');
 try{
  const counts={refresh:0,import:0};
  env.s.refresh=()=>{counts.refresh++;return Promise.resolve();};
  env.s.importBrowser=()=>{counts.import++;return Promise.resolve();};
  const refresh=env.doc.getElementById('learning-refresh'),importButton=env.doc.getElementById('learning-import-button');
  env.s.update('koryo',{saved:false});await settle(2);
  assert.equal(refresh.getAttribute('aria-disabled'),'true');assert.equal(importButton.getAttribute('aria-disabled'),'true');
  refresh.click();importButton.click();
  assert.deepEqual(counts,{refresh:0,import:0},'pending guards prevent both actions');
  await env.srv.release('confirm');await settle(5);
  assert.equal(refresh.getAttribute('aria-disabled'),'false');
  refresh.click();importButton.click();
  assert.deepEqual(counts,{refresh:1,import:1},'each acts exactly once when ready');
 }finally{await done(env);}
});

test('Clear progress has a visible busy style of its own (it is not a .btn)',()=>{
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 assert.match(css,/\.reset-learning\[aria-disabled="true"\] \{[^}]*opacity:\.6;[^}]*cursor:not-allowed;/);
});

/* ── transient controls: Retry, Refresh, Import (the real buttons) ── */

test('Library: pressing the real Retry hands focus to the status while it retries; a later failure does not pull focus back',async()=>{
 const env=await library({rows:[row('taegeuk-1')]});
 try{
  const retry=env.doc.getElementById('forms-learning-retry'),status=env.doc.getElementById('forms-learning-status');
  env.save('taegeuk-1').click();await env.srv.release('fail');await settle(5);
  assert.equal(retry.hidden,false);
  retry.focus();retry.click();
  assert.equal(retry.hidden,true,'Retry hides as the retry starts');
  is(env.doc.activeElement,status,'focus moved to the status message, not <body>');
  assert.equal(status.getAttribute('tabindex'),'-1');
  await env.srv.release('fail');await settle(5);
  assert.equal(retry.hidden,false,'failed again: Retry is offered again');
  is(env.doc.activeElement,status,'focus is not pulled back to Retry');
  retry.focus();retry.click();
  assert.equal(env.srv.calls.length,3,'a failed (still pending) change stays retryable');
  await env.srv.release('confirm');await settle(5);
  is(env.doc.activeElement,status,'still on the status after confirmation');
  assert.equal(env.s.snapshot().pending,0);
 }finally{await done(env);}
});

test('Library: a Retry hidden by a background change never takes focus from the search box',async()=>{
 const env=await library({rows:[row('taegeuk-1')]});
 try{
  env.save('taegeuk-1').click();await env.srv.release('fail');await settle(5);
  const search=env.doc.getElementById('search');search.focus();
  env.s.retry();await settle(2);
  assert.equal(env.doc.getElementById('forms-learning-retry').hidden,true);
  is(env.doc.activeElement,search);
  await env.srv.release('confirm');await settle(5);is(env.doc.activeElement,search);
 }finally{await done(env);}
});

test('My learning: the real Retry and Refresh buttons hand focus to the status when they go away, and only then',async()=>{
 const env=await myLearning({rows:[row('koryo'),row('taegeuk-1')]},'all');
 try{
  const retry=env.doc.getElementById('learning-retry'),refresh=env.doc.getElementById('learning-refresh'),status=env.doc.getElementById('learning-status');
  env.key('save:koryo').click();await env.srv.release('fail');await settle(5);
  retry.focus();retry.click();
  assert.equal(retry.hidden,true);is(env.doc.activeElement,status,'Retry → status');
  await env.srv.release('confirm');await settle(5);is(env.doc.activeElement,status);
  refresh.focus();refresh.click();
  assert.equal(refresh.disabled,true,'Refresh is natively disabled while the list reloads');
  is(env.doc.activeElement,status,'Refresh → status while loading');
  await settle(10);
  assert.equal(refresh.disabled,false,'enabled again after loading');
  is(env.doc.activeElement,status,'focus is not pulled back to Refresh');
  const tab=env.key('view:all');tab.focus();
  refresh.click();await settle(10);
  is(env.doc.activeElement,env.key('view:all'),'a reload started elsewhere does not move focus from a tab');
 }finally{await done(env);}
});

test('My learning: Import stays focusable while importing; if the panel goes away, focus goes to the status',async()=>{
 const env=await myLearning({rows:[row('koryo')],browserRows:[row('chon-ji',{last_pose:1,pose_count:21})]},'all');
 try{
  const panel=env.doc.getElementById('learning-import'),button=env.doc.getElementById('learning-import-button'),status=env.doc.getElementById('learning-status');
  assert.equal(panel.hidden,false,'browser saves can be added');
  button.focus();button.click();
  assert.equal(env.srv.calls.length,1);
  is(env.doc.activeElement,button,'busy while importing, still focused');assert.equal(button.getAttribute('aria-disabled'),'true');
  await env.srv.release('confirm');await settle(5);
  assert.equal(panel.hidden,false,'browser saves are kept, so the panel stays');is(env.doc.activeElement,button);
  localStorage.removeItem('tkdflow.learning.browser.v1');env.s.emit();
  assert.equal(panel.hidden,true);is(env.doc.activeElement,status,'panel gone while focused: focus moved to the status');
 }finally{await done(env);}
});

test('lesson widget: the real Retry hands focus to the widget status through confirm and failure',async()=>{
 for(const outcome of ['confirm','fail']){
  const env=await lessonWidget({rows:[row('koryo')]});
  try{
   env.key('practised').click();await env.srv.release('fail');await settle(5);
   const retry=[...env.doc.querySelectorAll('.lesson-learning button')].find(b=>b.textContent==='Retry saving');
   const status=env.doc.querySelector('.lesson-learning [role="status"]');
   assert.equal(retry.textContent,'Retry saving');assert.equal(retry.hidden,false);
   retry.focus();retry.click();
   is(env.doc.activeElement,status,`${outcome}: focus on the widget status, not <body>`);
   await env.srv.release(outcome);await settle(5);
   is(env.doc.activeElement,status,`${outcome}: not pulled back`);
   assert.equal(retry.hidden,outcome==='confirm');
  }finally{await done(env);}
 }
});

const cardOrder=doc=>[...doc.querySelectorAll('[data-fk]')].map(e=>e.dataset.fk).filter(k=>k.startsWith('save:')).map(k=>k.slice(5));
test('Library search: cards render in the ranked order, across series, with no series regrouping',async()=>{
 const {applyState,stateFromParams}=await import('../js/lib/catalog.js');
 const p=await library({search:'?q=sa'});
 try{
  const shown=cardOrder(p.doc),ranked=applyState(forms,stateFromParams('?q=sa')).map(f=>f.id);
  assert.deepEqual(shown,ranked,'the page shows exactly the ranked order');
  assert.ok(shown.indexOf('do-san')<shown.indexOf('taegeuk-1'),'Do-San (name word "San") precedes Taegeuk forms that match only in their text');
  assert.equal(p.doc.querySelector('.style-header'),null,'no series headers while ranking');
 }finally{await done(p);}
});

test('Library: White, or a search for “white belt”, says why the first WT form is among them; a technique search keeps its own hint',async()=>{
 const START='WT / Kukkiwon schools usually start with Taegeuk 1 (Il Jang). Some teach it to white belts, others to yellow belts, so it is under both colors here.';
 assert.match(readFileSync(new URL('../forms.html',import.meta.url),'utf8'),/<p class="technique-hint" id="technique-hint" hidden><\/p>/,'the line is on the page');
 const TECHNIQUE='Looking for a technique? See every movement for “block”.',WT='taegeuk-1.html',FINDER='/techniques.html?q=block';
 const ITF='ITF white belts (10th gup) learn single exercises first. The first pattern, Chon-Ji, comes at the 9th gup.';
 for(const [search,text,links] of [['?belt=white',START,[WT]],['?belt=white&org=wt',START,[WT]],['?q=white+belt',START,[WT]],['?q=white+belt+forms',START,[WT]],['?q=show+me+the+white+belt+form',START,[WT]],['?q=show+me+the+white+belt+poomsae',START,[WT]],['?belt=white&org=itf','',[]],['?q=white+belt&org=itf','',[]],['','',[]],['?q=koryo+forms','',[]],['?q=black+belt+form','',[]],['?q=pal','',[]],
  ['?q=10th+gup',START+' '+ITF,[WT,'chon-ji.html']],['?q=10th+gup&org=itf',ITF,['chon-ji.html']],['?q=gup+10',START+' '+ITF,[WT,'chon-ji.html']],['?q=wt+10th+gup',START,[WT]],['?q=9th+gup','',[]],
  ['?q=block',TECHNIQUE,[FINDER]],['?belt=white&q=block',START+' '+TECHNIQUE,[WT,FINDER]],
  ['?q=which+taegeuk+has+a+side+kick','Looking for a technique? See every movement for “side kick” in the Taegeuk forms.',['/techniques.html?q=Taegeuk+side+kick']],['?q=koryo+side+kick','Looking for a technique? See every movement for “side kick” in Koryo.',['/techniques.html?q=side+kick&form=koryo']]]){
  const p=await library({search});
  try{
   // Where nothing is found, the words are a part of the count, which is announced; beside results they are a note under it. Never both.
   const hint=p.doc.getElementById('technique-hint'),why=p.doc.getElementById('results-summary').querySelector('.why-none'),none=!cardOrder(p.doc).length&&Boolean(text);
   const said=none?why:hint;assert.ok(said,search);
   assert.equal(said.textContent,text,search);assert.equal(hint.hidden,none||!text,search);assert.equal(Boolean(why),none,search);assert.deepEqual(said.querySelectorAll('a').map(a=>a.getAttribute('href')),links,search);
   if(none)assert.ok(p.doc.getElementById('results-summary').textContent.endsWith(' '+text),`${search}: after the count, with a space`);
   assert.ok(!p.doc.querySelectorAll('a').some(a=>/Search lesson poses/.test(a.textContent)),`${search}: a white belt is not a technique`);
  }finally{await done(p);}
 }
});

test('Library search: the closest name leads across series, and the sort control says how results are ordered',async()=>{
 const first=doc=>cardOrder(doc)[0];
 const label=doc=>[...doc.getElementById('sort').children].find(o=>o.value==='curriculum').textContent;
 let p=await library({search:'?q=Won'});
 try{
  assert.equal(first(p.doc),'won-hyo','Won-Hyo (ITF) before the Kukkiwon forms that match only through the word Kukkiwon');
  assert.match(p.doc.getElementById('results-summary').textContent,/closest name matches first/);
  assert.equal(label(p.doc),'Closest name match');
 }finally{await done(p);}
 p=await library({search:'?q=Won&sort=name'});
 try{
  assert.doesNotMatch(p.doc.getElementById('results-summary').textContent,/closest/);
  assert.equal(label(p.doc),'Belt order','the default option keeps its plain label when another sort is chosen');
  assert.equal(p.doc.getElementById('sort').value,'name');
 }finally{await done(p);}
});

test('Library search: “Did you mean Koryo?” makes that search here, without the other filters, and moves to the count',async()=>{
 const p=await library({search:'?q=korio&org=itf&belt=blue&sort=name'}),$=id=>p.doc.getElementById(id);globalThis.innerHeight=800;
 try{
  assert.equal($('results-summary').textContent,'Showing 0 of 23 forms matching “korio”. Did you mean Koryo?');
  const link=$('results-summary').querySelector('a');assert.equal(link.getAttribute('href'),'/forms.html?q=Koryo','an ordinary address for a new tab');
  const other=p.event('click',{bubbles:true,cancelable:true});other.metaKey=true;link.dispatchEvent(other);assert.equal(other.defaultPrevented,false);assert.equal(p.location.search,'?q=korio&org=itf&belt=blue&sort=name');
  const click=p.event('click',{bubbles:true,cancelable:true});link.focus();link.dispatchEvent(click);assert.equal(click.defaultPrevented,true);
  assert.equal(p.location.search,'?q=Koryo&sort=name','the chosen order stays');assert.equal($('search').value,'Koryo');assert.deepEqual(cardOrder(p.doc),['koryo']);
  assert.ok(p.doc.activeElement===$('results-summary'),'the link is gone, so focus is on the count');assert.equal(p.doc.scrolls.length,0,'which is in view');assert.equal($('results-summary').textContent,'Showing 1 of 23 forms matching “Koryo”.');
 }finally{delete globalThis.innerHeight;await done(p);}
});

test('Library search: after “Did you mean” the count is brought back from under the header; the link itself never stops there',async()=>{
 const p=await library({search:'?q=korio'}),$=id=>p.doc.getElementById(id);globalThis.innerHeight=800;
 try{const link=$('results-summary').querySelector('a');link.focus();$('results-summary').rect={top:-30,bottom:-7};link.dispatchEvent(p.event('click',{bubbles:true,cancelable:true}));
  assert.ok(p.doc.activeElement===$('results-summary'));assert.equal(p.doc.scrolls.length,1);assert.ok(p.doc.scrolls[0].element===$('search-form'));}finally{delete globalThis.innerHeight;await done(p);}
 assert.match(readFileSync(new URL('../css/forms.css',import.meta.url),'utf8'),/\n\.did-you-mean a \{[^}]*scroll-margin-top: 1[0-2]\dpx;/);
 assert.match(readFileSync(new URL('../styles.css',import.meta.url),'utf8'),/\n\.active-filters button \{[^}]*scroll-margin-top: 1[0-2]\dpx;/);
});

test('Library: clearing on a phone with the filters unfolded keeps the page where it is and goes to the count, unless the header covers it; elsewhere the search box is next, clear of the header',async()=>{
 assert.match(readFileSync(new URL('../css/forms.css',import.meta.url),'utf8'),/\n\.results-summary \{[^}]*scroll-margin-top: 90px;/);
 const PHONE=['(max-width: 860px)','(pointer: coarse)'];
 for(const [media,open,which,to] of [[PHONE,true,'#clear-filters','results-summary'],[PHONE,true,'.filter-clear','results-summary'],[PHONE,true,'.filter-chip','results-summary'],[PHONE,false,'.filter-chip','results-summary'],[PHONE,false,'.filter-clear','search'],[null,true,'#clear-filters','search'],[null,false,'.filter-chip','results-summary']]){
  const p=await library({search:'?belt=red',media}),$=id=>p.doc.getElementById(id),what=`${media}, ${open?'open':'closed'}, ${which}`;
  try{
   if(open)$('filters-toggle').dispatchEvent(p.event('click',{bubbles:true}));
   const button=p.doc.querySelector(which);button.focus();button.dispatchEvent(p.event('click',{bubbles:true}));
   assert.equal(p.location.search,'',what);assert.ok(p.doc.activeElement===$(to),`${what}: ${p.doc.activeElement?.id}`);assert.deepEqual(p.doc.scrolls.map(s=>[s.element.id,s.options.block]),[...(to==='search'?[['search-form','nearest']]:[]),...(which==='#clear-filters'?[]:[['results-summary','nearest']])],what);assert.equal($('filters-toggle').getAttribute('aria-expanded'),String(open),`${what}: the filters stay as they are`);
  }finally{await done(p);}
 }
});

test('Library search: a form that is not here, a number no style has, and a technique each get their own answer',async()=>{
 const STYLES=['Search the whole website','All WT / Kukkiwon forms (14)','All ITF forms (6)','All ATA / Songahm forms (3)','Clear search'];
 for(const [search,answer,buttons] of [['?q=toi+gye',' Toi-Gye is not in the library.',STYLES],['?q=Taegeuk+9',' The library has Taegeuk 1 to 8.',STYLES],['?q=kicks','',['See every movement for “kick”',...STYLES]],
  ['?q=back+stance','',['See every movement for “back stance”',...STYLES]],
  ['?q=taegeuk+front+kick','',['See every movement for “front kick” in the Taegeuk forms',...STYLES]],['?q=which+itf+pattern+has+a+roundhouse+kick','',['See every movement for “roundhouse kick”',...STYLES]],['?q=tong+il',' Tong-Il is not in the library.',STYLES],['?q=you+shin',' Did you mean Yoo-Sin? It is not in the library.',STYLES],['?q=zzzz','',STYLES],['?q=toy+gay',' Toi-Gye is not in the library.',STYLES]]){
  const p=await library({search}),$=id=>p.doc.getElementById(id),site=`/search.html?q=${encodeURIComponent(new URLSearchParams(search).get('q'))}`;
  try{
   assert.equal($('results-summary').textContent.replace(/^.*?”\./,''),answer,search);assert.deepEqual($('forms-grid').querySelectorAll('button,a').map(b=>b.textContent.trim()),buttons,search);
   assert.equal($('forms-grid').querySelector('a')?.getAttribute('href')??null,{'?q=kicks':'/techniques.html?q=kick','?q=back+stance':'/techniques.html?q=back+stance','?q=taegeuk+front+kick':'/techniques.html?q=Taegeuk+front+kick','?q=which+itf+pattern+has+a+roundhouse+kick':'/techniques.html?q=roundhouse+kick'}[search]??site,search);
   assert.ok($('forms-grid').querySelectorAll('a').some(a=>a.getAttribute('href')===site),`${search}: other pages can have an answer, for “palgwe” the one about coming back`);
   assert.equal($('technique-hint').hidden,true,`${search}: the finder is offered once, in the empty list`);
  }finally{await done(p);}
 }
});

test('Library: nothing found says whether the words or the filters are the reason, and leads on',async()=>{
 const click=async(p,text)=>{[...p.doc.getElementById('forms-grid').querySelectorAll('button')].find(b=>b.textContent===text).dispatchEvent(p.event('click',{bubbles:true}));await settle(2);};
 let p=await library({search:'?q=zzzz'});
 try{
  assert.match(p.doc.getElementById('forms-grid').textContent,/no form with the name “zzzz”/);assert.doesNotMatch(p.doc.getElementById('forms-grid').textContent,/filter/i,'no filter was set');
  await click(p,'All ITF forms (6)');assert.equal(p.location.search,'?org=itf');assert.match(p.doc.getElementById('results-summary').textContent,/^Showing 6 of/);assert.equal(p.doc.activeElement.id,'results-summary','the button is gone, the count has the focus');
 }finally{await done(p);}
 p=await library({search:'?q=koryo&org=itf'});
 try{
  assert.match(p.doc.getElementById('forms-grid').textContent,/No forms match “koryo” and these filters together\. Without the filters there is 1 form\./);
  await click(p,'Search all forms');assert.equal(p.location.search,'?q=koryo');assert.match(p.doc.getElementById('results-summary').textContent,/^Showing 1 of/);
 }finally{await done(p);}
});

test('Library: an older browser on a wide screen cannot unfold the links by its styles alone, so the script does it, and only there',async()=>{
 for(const [wide,knows,open] of [[true,false,true],[true,true,false],[false,false,false]]){
  const p=await library({media:wide?['(min-width: 861px)']:null,knows:knows&&'selector(::details-content)'});
  try{assert.equal(Boolean(p.doc.querySelector('.fold-narrow').open),open,`wide ${wide}, knows ::details-content ${knows}`);}finally{await done(p);}
 }
});

test('Library: the count names the order that was chosen; in a narrow window the opened panel makes way for the forms',async()=>{
 const PHONE=['(max-width: 860px)','(pointer: coarse)'];
 // The last ones: chosen with a keyboard that is attached to the phone, by touch after that, and on a phone that was turned and is wide now.
 for(const [media,open,folds,by=[]] of [[PHONE,true,true],[PHONE,false,false],[['(max-width: 860px)'],true,true],[['(max-width: 860px)'],true,true,['pointerdown']],[['(max-width: 860px)'],true,false,['keydown']],[null,true,false],[PHONE,true,false,['keydown']],[PHONE,true,true,['keydown','pointerdown']],[['(pointer: coarse)'],true,false]]){
  const p=await library({media}),$=id=>p.doc.getElementById(id),button=$('filters-toggle'),sort=$('sort'),what=`${media}, panel ${open?'open':'closed'}, ${by}`;
  try{
   assert.equal($('results-summary').textContent,'Showing 23 of 23 forms.','the usual order needs no words');
   if(open){button.dispatchEvent(p.event('click',{bubbles:true}));assert.equal(button.getAttribute('aria-expanded'),'true');}
   sort.focus();for(const kind of by)sort.dispatchEvent(p.event(kind,{bubbles:true}));sort.value='name';sort.dispatchEvent(p.event('change',{bubbles:true}));
   assert.equal($('results-summary').textContent,'Showing 23 of 23 forms, sorted by name (A–Z).',what);assert.equal(cardOrder(p.doc)[0],'chon-ji');
   assert.equal(button.getAttribute('aria-expanded'),String(open&&!folds),what);assert.equal(p.doc.scrolls.length,folds?1:0,what);
   assert.ok(p.doc.activeElement===(folds?$('results-summary'):sort),`${what}: with a keyboard every arrow key is a choice, so the sort box keeps focus`);
  }finally{await done(p);}
 }
 for(const [search,words] of [['?q=Koryo&sort=name','Showing 1 of 23 forms matching “Koryo”.'],['?q=gun&sort=moves-desc','Showing 2 of 23 forms matching “gun”, sorted by movements (most first).']]){
  const p=await library({search});try{assert.equal(p.doc.getElementById('results-summary').textContent,words);}finally{await done(p);}
 }
});

test('Library: “Content” is not shown as a heading with nothing under it, not even before the script is there',async()=>{
 const p=await library();
 try{assert.ok(forms.every(f=>f.lessonUrl),'every form has a lesson, so its filter would change nothing');assert.equal(p.doc.getElementById('content-group').hidden,true,'the whole group');}finally{await done(p);}
 assert.match(readFileSync(new URL('../forms.html',import.meta.url),'utf8'),/<fieldset class="filter-group" hidden>\s*<legend>Content<\/legend>/);
});

test('Library: each style says which forms are here and which are not, in every order and for a belt that has none; the words fit the catalog',async()=>{
 const named={wt:['Chonkwon','Hansu','Ilyeo'],itf:['Toi-Gye','Hwa-Rang','Choong-Moo'],ata:['Songahm 4','In Wha','Choong Jung']},known=f=>[f.name,...(f.aliases||[])].map(normalize);
 for(const org of ['wt','itf','ata']){
  const have=sortForms(forms.filter(f=>f.category===org),'curriculum'),[first,last]=[have[0].name,have.at(-1).name];
  const here=org==='wt'?`Here: Taegeuk 1 to 8 and Koryo to ${last}.`:org==='itf'?`Here: ${first} to ${last}.`:`Here: ${first} to ${last.replace('Songahm ','')}.`;
  for(const [search,where] of [[`?org=${org}`,'.style-header'],['','.style-header'],[`?org=${org}&sort=name`,'#forms-grid'],[`?org=${org}&belt=${org==='wt'?'orange':'red'}`,'.status-empty']]){
   const p=await library({search});
   try{
    const said=p.doc.querySelectorAll(where).map(e=>e.textContent).filter(t=>t.includes('Not here:')&&t.includes(here));
    assert.equal(said.length,1,`${search||'all styles'}: ${here}`);for(const name of named[org])assert.ok(said[0].includes(name),`${search}: ${name}`);
    assert.doesNotMatch(said[0],/soon|coming|will/i,'no promise');
   }finally{await done(p);}
  }
  for(const name of named[org]){assert.ok(!have.some(f=>known(f).some(n=>n===normalize(name)||n===normalize(name)+'1')),`${name} is in the library now: change RANGE in js/pages/forms.js and start-here.html`);}
 }
});

test('Library: a filter chosen far down the list brings the count back into view on a wide window; in a narrow one the page stays with the filters',async()=>{
 for(const media of [[],['(max-width: 860px)']])for(const [box,name] of [['belt-options','belt:green'],['level-options','level:5'],['content-group',null]]){
  const p=await library({media}),$=id=>p.doc.getElementById(id),what=`${box}, ${media[0]||'wide'}`;
  try{
   const input=name?p.doc.querySelector(`[data-fk="${name}"]`):$('lesson-only');input.checked=true;input.focus();input.dispatchEvent(p.event('change',{bubbles:true}));
   assert.deepEqual(p.doc.scrolls.map(s=>[s.element.id,s.options.block]),media.length?[]:[['results-summary','nearest']],what);
   if(name)assert.equal(p.doc.activeElement.dataset.fk,name,`${what}: the filter keeps the focus`);
  }finally{await done(p);}
 }
});

test('Library: one press of the filter button shows the filters even if they were closed while the window was wide',async()=>{
 for(const before of ['false','true']){
  const p=await library(),$=id=>p.doc.getElementById(id),button=$('filters-toggle'),press=()=>button.dispatchEvent(p.event('click',{bubbles:true}));
  try{button.setAttribute('aria-expanded',before);$('filters').open=false;press();assert.deepEqual([$('filters').open,button.getAttribute('aria-expanded')],[true,'true'],before);press();assert.equal(button.getAttribute('aria-expanded'),'false','the next one folds them');}finally{await done(p);}
 }
});

test('Library: a first form says on its card that it is the first of its style; no other card does',async()=>{
 for(const search of ['','?q=white+belt','?belt=white']){
  const p=await library({search});
  try{
   const said=p.doc.querySelectorAll('.form-card').map(c=>[c.querySelector('a').getAttribute('href'),c.querySelector('.first-line')?.textContent]).filter(([,text])=>text);
   assert.deepEqual(said,[['taegeuk-1.html','First WT form · usually learned as a white or yellow belt'],['chon-ji.html','First ITF pattern · usually learned as a white belt with a yellow stripe (9th gup)'],['songahm-1.html','First ATA form · usually learned as a white belt']],search);
   if(search.includes('q='))assert.match(p.doc.getElementById('results-summary').textContent,/, starting with the first form of each style/,'and the count says what comes first');
  }finally{await done(p);}
 }
});

test('Library: the count says which first forms lead, and only those that are shown',async()=>{
 const NAMES='closest name matches first',EACH='starting with the first form of each style',WT='starting with the first WT form',ITF='starting with the first ITF pattern';
 for(const [search,want] of [['?q=beginner',EACH],['?q=first+form',EACH],['?q=beginner&org=wt',WT],['?q=beginner&org=itf',ITF],['?q=beginner+poomsae',WT],['?q=beginner+yellow+belt',WT],
  ['?q=beginner+block','starting with the first WT form and the first ITF pattern'],['?q=beginner&belt=green',NAMES],['?q=taegeuk',NAMES],['?q=itf',NAMES],['?q=black+belt',NAMES]]){
  const p=await library({search});
  try{assert.ok(p.doc.getElementById('results-summary').textContent.endsWith(`, ${want}.`),`${search}: ${p.doc.getElementById('results-summary').textContent}`);}finally{await done(p);}
 }
});

test('Library: the line about saving comes with the first saved form and goes with the last; a warning is always there',async()=>{
 const p=await library({mode:'browser'}),line=p.doc.getElementById('forms-learning-status'),press=async()=>{p.save('koryo').dispatchEvent(p.event('click',{bubbles:true}));await settle();};
 try{
  assert.deepEqual([line.hidden,line.textContent],[true,''],'nothing is saved: nothing between the visitor and the first form');
  await press();assert.equal(line.hidden,false);assert.match(line.textContent,/^Your saved forms are kept on this device only\./);
  await press();assert.equal(line.hidden,true);
 }finally{await done(p);}
 const blocked=await library({mode:'browser',blocked:true});
 try{const warning=blocked.doc.getElementById('forms-learning-status');assert.equal(warning.hidden,false);assert.equal(warning.dataset.kind,'warning');}finally{await done(blocked);}
});

test('Library: on phones the line about saving makes way for a search, but not when it says that a save failed or will not last',async()=>{
 const kind=p=>[p.doc.getElementById('forms-learning-status').dataset.kind,p.doc.getElementById('forms-learning-status').textContent];
 let p=await library({mode:'browser'});try{const [k,text]=kind(p);assert.equal(k,'note',text);}finally{await done(p);}
 p=await library({mode:'browser',blocked:true});try{const [k,text]=kind(p);assert.equal(k,'warning');assert.match(text,/last only while this page stays open/);}finally{await done(p);}
 p=await library();try{assert.equal(kind(p)[0],'note');p.save('koryo').dispatchEvent(p.event('click',{bubbles:true}));await settle();await p.srv.release('fail');await settle(10);assert.equal(kind(p)[0],'warning',kind(p)[1]);}finally{await done(p);}
});

test('Library search: words typed before the script came are used; the address wins over what a browser puts back',async()=>{
 let p=await library({typed:'koryo'});try{assert.deepEqual(cardOrder(p.doc),['koryo']);assert.equal(p.doc.getElementById('search').value,'koryo');assert.equal(p.location.search,'?q=koryo','a reload keeps them');assert.equal(p.history.entries.length,1);}finally{await done(p);}
 p=await library({search:'?q=Jitae',typed:'koryo'});try{assert.deepEqual(cardOrder(p.doc),['jitae']);assert.equal(p.doc.getElementById('search').value,'Jitae');assert.equal(p.location.search,'?q=Jitae');}finally{await done(p);}
});

test('Library search: when Safari has reset the box after Back, the words are still in it, and a style chosen then keeps them',async()=>{
 const p=await library({search:'?q=koryo'}),box=p.doc.getElementById('search'),back=()=>{box.value=box.defaultValue||'';return box.value;};
 try{
  assert.equal(back(),'koryo');p.doc.getElementById('org-tabs').querySelectorAll('button')[1].click();assert.equal(p.location.search,'?q=koryo&org=wt');assert.deepEqual(cardOrder(p.doc),['koryo']);
  box.value='jitae';box.dispatchEvent(p.event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,190));assert.equal(back(),'jitae','words that were typed');
  p.history.pushState(null,'','/forms.html?q=dosan');p.win.dispatchEvent(p.event('popstate'));assert.equal(back(),'dosan','words from the address');
  p.doc.querySelector('.filter-clear').click();assert.equal(back(),'','a cleared box stays empty');
 }finally{await done(p);}
 const early=await library({typed:'koryo'});try{const typed=early.doc.getElementById('search');assert.equal(typed.defaultValue,'koryo','words typed before the script came');}finally{await done(early);}
});

test('Library search: typing brings the count into view when it is hidden, and Search moves focus there; the styles keep their full names',async()=>{
 const p=await library(),$=id=>p.doc.getElementById(id),box=$('search'),count=$('results-summary');
 try{
  globalThis.innerHeight=664;box.focus();count.rect={top:300,bottom:323};
  const type=async words=>{box.value=words;box.dispatchEvent(p.event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,190));};
  await type('koryo');assert.match(count.textContent,/^Showing 1 of 23/);assert.equal(p.doc.scrolls.length,0,'in view: nothing moves');
  $('search-form').rect={top:615,bottom:687};count.rect={top:700,bottom:723};await type('jitae');assert.equal(p.doc.scrolls.length,1);assert.ok(p.doc.scrolls[0].element===$('search-form'));assert.ok(p.doc.activeElement===box);
  $('search-form').dispatchEvent(p.event('submit',{bubbles:true,cancelable:true}));assert.ok(p.doc.activeElement===count);assert.equal(p.doc.scrolls.length,2);
  assert.deepEqual($('org-tabs').querySelectorAll('button').map(b=>b.textContent.replace(/ \(\d+\)$/,'')),['All styles','WT / Kukkiwon','ITF','ATA / Songahm']);
  assert.deepEqual($('org-tabs').querySelectorAll('.rest').map(s=>s.textContent),[' styles',' / Kukkiwon',' / Songahm'],'what a phone leaves out');
 }finally{delete globalThis.innerHeight;await done(p);}
});

test('Library: the Filters button opens and closes the fields',async()=>{
 const p=await library(),button=p.doc.getElementById('filters-toggle');
 try{for(const open of ['true','false']){button.click();assert.equal(button.getAttribute('aria-expanded'),open);}}finally{await done(p);}
});

test('Library: while searching, only a warning about saved forms stands between the count and the forms',async()=>{
 const p=await library({search:'?q=koryo',rows:[row('koryo')]}),status=p.doc.getElementById('forms-learning-status'),searching=()=>p.doc.querySelector('.forms-layout').classList.contains('searching');
 try{
  assert.equal(searching(),true);assert.equal(status.dataset.kind,'note');
  p.save('koryo').click();await p.srv.release('fail');await settle(10);assert.equal(status.dataset.kind,'warning');
  p.doc.getElementById('clear-filters').click();assert.equal(searching(),false);
 }finally{await done(p);}
});

/* ── when a form was last studied ── */
const daysBack=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return d.toISOString();};
const studied=(id,n,over={})=>row(id,{last_pose:3,pose_count:52,studied_at:daysBack(n),updated_at:daysBack(n),...over});

test('My learning: a card says when the form was last studied, with the exact date in a time element, and nothing untrue without one',async()=>{
 const env=await myLearning({rows:[studied('koryo',3),studied('taegeuk-1',2,{last_pose:null,pose_count:null,practised:true,saved:false}),row('chon-ji'),
  studied('do-san',0,{studied_at:'2001-01-01T00:00:00Z'}),row('dan-gun',{saved:false,practised:true})]},'all');
 try{
  const card=id=>env.cards().find(c=>c.dataset.form===id),line=id=>card(id).querySelectorAll('p')[1].textContent;
  assert.equal(line('koryo'),'Last studied 3 days ago: movement 2 of 30 (kick 2 of 2)');
  const time=card('koryo').querySelector('time');assert.equal(time.getAttribute('datetime'),daysBack(3));assert.match(time.getAttribute('title'),/^[A-Z][a-z]+ \d+, \d{4}$/);
  assert.equal(line('taegeuk-1'),'Last studied 2 days ago','a practiced form without a pose is not called “Saved for later”');
  assert.equal(line('chon-ji'),'Saved for later');assert.equal(line('dan-gun'),'Marked as practiced');
  assert.equal(line('do-san'),'Last studied: movement 3 of 24','a date that cannot be true is left out');assert.equal(card('do-san').querySelector('time'),null);
 }finally{await done(env);}
});

test('My learning: the order is chosen, kept in the address with the view, and followed by Back',async()=>{
 const env=await myLearning({rows:[studied('koryo',3),studied('taegeuk-1',20),studied('chon-ji',0)]},'saved');
 try{
  const order=env.doc.getElementById('learning-order'),shown=()=>env.cards().map(c=>c.dataset.form);
  assert.equal(env.doc.getElementById('learning-order-field').hidden,false);assert.equal(order.value,'recent');
  assert.deepEqual(shown(),['chon-ji','koryo','taegeuk-1']);
  order.focus();order.value='longest';order.dispatchEvent(env.event('change'));
  assert.deepEqual(shown(),['taegeuk-1','koryo','chon-ji']);is(env.doc.activeElement,order,'focus stays on the control');
  assert.equal(env.location.search,'?view=saved&sort=longest');
  env.doc.scrolls.length=0;env.key('view:progress').click();assert.equal(env.location.search,'?view=progress&sort=longest','another view keeps the order');
  assert.ok(env.doc.scrolls.at(-1)?.element===env.doc.getElementById('learning-cards').parentNode,'the filters stand below the forms: a press there brings the forms into view');
  env.location.search='?view=saved';env.win.dispatchEvent(env.event('popstate'));
  assert.equal(order.value,'recent');assert.deepEqual(shown(),['chon-ji','koryo','taegeuk-1']);
 }finally{await done(env);}
});

test('My learning: a filter moves the focus to the heading above the forms, which says what is shown; the button beside it leads back to the filters',async()=>{
 const env=await myLearning({rows:[studied('koryo',3),studied('taegeuk-1',20),row('chon-ji')]},'all');
 try{
  const title=env.doc.getElementById('learning-list-title'),other=env.doc.getElementById('learning-other'),order=env.doc.getElementById('learning-order'),at=()=>[title.textContent,title.classList.contains('sr-only'),other.hidden];
  assert.deepEqual(at(),['Your forms',true,true],'nothing chosen: the forms stand right under the name of the page');
  env.key('view:progress').focus();env.key('view:progress').click();
  is(env.doc.activeElement,title,'focus and view stay together');assert.deepEqual(at(),['In progress (2)',false,false]);
  env.doc.scrolls.length=0;other.click();is(env.doc.activeElement,env.key('view:progress'),'back at the filter that was pressed');is(env.doc.scrolls.at(-1)?.element,env.doc.getElementById('learning-tabs'));
  env.key('view:all').click();assert.deepEqual(at(),['All learning (3)',false,false]);
  // Arrow keys change the order step by step: the page must not leave the control. After a finger it shows the forms.
  const change=by=>{env.doc.scrolls.length=0;order.dispatchEvent(env.event(by));order.value='longest';order.dispatchEvent(env.event('change'));return env.doc.scrolls.length;};
  assert.equal(change('keydown'),0);assert.equal(change('pointerdown'),1);
 }finally{await done(env);}
 const saved=await myLearning({rows:[row('koryo')]},'saved');try{assert.equal(saved.doc.getElementById('learning-list-title').textContent,'Saved forms (1)','an address with a filter says so too');is(saved.doc.activeElement,saved.doc.body,'and takes no focus');}finally{await done(saved);}
});

test('My learning: that nothing can be kept is said above the forms, like an error',async()=>{
 for(const blocked of [true,false]){
  const env=await myLearning({mode:'browser',rows:[row('koryo')],blocked},'all');
  try{assert.equal(env.doc.getElementById('main').classList.contains('has-problem'),blocked);assert.equal(/storage is unavailable/.test(env.doc.getElementById('learning-status').textContent),blocked);}finally{await done(env);}
 }
});

test('My learning: an address with an order opens in it; an unknown one is ignored; one form needs no order',async()=>{
 for(const [address,first] of [['saved&sort=longest','taegeuk-1'],['saved&sort=constructor','koryo']]){
  const env=await myLearning({rows:[studied('koryo',3),studied('taegeuk-1',20)]},address);
  try{assert.equal(env.cards()[0].dataset.form,first);assert.equal(env.doc.getElementById('learning-order').value,first==='koryo'?'recent':'longest');}finally{await done(env);}
 }
 const one=await myLearning({rows:[studied('koryo',3)]});
 try{assert.equal(one.doc.getElementById('learning-order-field').hidden,true);}finally{await done(one);}
});

test('My learning: one suggestion opens the form left longest at its last pose, and goes away with the account it came from',async()=>{
 const env=await myLearning({rows:[studied('koryo',3),studied('taegeuk-1',15),studied('chon-ji',40,{saved:false})]},'all');
 try{
  const box=env.doc.getElementById('learning-next');
  assert.equal(box.hidden,false);assert.equal(box.querySelectorAll('a').length,1);
  assert.match(box.textContent,/^Go back to Taegeuk 1 \(Il Jang\)\?.*: 2 weeks ago\./);assert.equal(env.key('next').getAttribute('href'),'/taegeuk-1.html?resume=1#player');
  env.key('next').focus();
  let answer;const wait=env.s.connect({rpc:()=>new Promise(resolve=>{answer=resolve;})},'owner-2');await settle(2);
  assert.equal(box.hidden,true);assert.equal(box.textContent,'','nothing of the old account stays while the next one loads');
  is(env.doc.activeElement,env.doc.getElementById('learning-summary'),'focus is not lost');
  answer({data:{version:1,records:[]},error:null});await wait;
 }finally{await done(env);}
});

test('My learning: no counts are shown before the list is there',async()=>{
 let arrive;const catalog=new Promise(resolve=>{arrive=async()=>resolve(await fetchJson());});
 const env=await myLearning({rows:[studied('koryo',1)],fetch:()=>catalog},'all');
 try{
  const tools=env.doc.getElementById('learning-tools'),summary=env.doc.getElementById('learning-summary');
  assert.equal(tools.hidden,true);assert.equal(summary.textContent,'','not “0 saved”');
  await arrive();await settle(5);
  assert.equal(tools.hidden,false);assert.match(summary.textContent,/^1 saved/);
 }finally{await arrive();await done(env);}
});

const box=env=>env.doc.querySelector('.lesson-learning'),boxLines=env=>box(env).querySelectorAll('p').map(p=>p.textContent);
test('lesson box: marking a form as practiced says once, when it is saved, that the date is noted; a second press says the mark is gone',async()=>{
 const env=await lessonWidget({rows:[row('koryo')]});
 try{
  const [,,said]=box(env).querySelectorAll('p');assert.equal(said.getAttribute('role'),'status');assert.equal(said.textContent,'');
  let writes=0;const set=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Object.getPrototypeOf(said)),'textContent').set;
  Object.defineProperty(said,'textContent',{configurable:true,get(){return this.childNodes.map(n=>n.textContent).join('');},set(v){if(v)writes++;set.call(this,v);}});
  env.key('practised').click();
  assert.equal(said.textContent,'','not said while it is still being saved');
  await env.srv.release('fail');await settle(5);assert.equal(said.textContent,'','nor when saving failed');
  env.s.retry();await settle(2);await env.srv.release();await settle(5);
  assert.equal(said.textContent,'Marked as practiced. Today’s date is noted.');
  env.s.update('koryo',{last_pose:4,pose_count:52});await env.srv.release();await settle(5);
  assert.equal(writes,1,'said once, and it stays while the lesson plays');
  env.key('practised').click();await env.srv.release();await settle(5);
  assert.equal(said.textContent,'Practiced mark removed.');assert.equal(env.s.get('koryo').practised,false);
 }finally{await done(env);}
});

test('lesson box: a form practiced on an earlier day can be dated again without losing its mark, and Play does not take the button away',async()=>{
 const listeners=[],player={subscribe:fn=>listeners.push(fn),select(){},index:0};
 const env=await lessonWidget({mode:'browser',rows:[studied('koryo',15,{practised:true})]},'koryo',player);
 try{
  assert.equal(boxLines(env)[0],'Last studied 2 weeks ago: movement 2 of 30 (kick 2 of 2).');assert.ok(env.key('practised-again'));
  assert.equal(env.s.get('koryo').studied_at,daysBack(15),'opening a lesson is not studying it');
  for(const fn of listeners)fn({index:5,cause:'play'});
  assert.equal(boxLines(env)[0],'Last studied today: movement 3 of 30.','using the player moves the date');
  assert.equal(env.s.get('koryo').practised,true);assert.ok(env.key('practised-again'),'nothing above the player goes away on Play');
  env.key('practised-again').focus();env.key('practised-again').click();
  assert.equal(env.s.get('koryo').practised,true);assert.equal(boxLines(env)[2],'Today’s date is noted. Your practiced mark stays.');
  is(env.doc.activeElement,env.key('practised-again'),'focus stays on the button that was pressed');
  env.doc.activeElement.click();env.doc.activeElement.click();
  assert.equal(env.s.get('koryo').practised,true,'Enter pressed twice or held never removes the mark');
  assert.equal(boxLines(env)[2],'Today’s date is noted. Your practiced mark stays.');
  env.s.update('koryo',{practised:false});assert.equal(env.key('practised-again'),null);
  is(env.doc.activeElement,box(env).querySelector('.learning-storage-note'),'when the button does go away, focus never lands on the one that changes the mark');
 }finally{await done(env);}
});

test('lesson box: a removed mark leaves the date alone in the browser; in an account, which dates it today, the box says so',async()=>{
 const browser=await lessonWidget({mode:'browser',rows:[studied('koryo',15,{practised:true})]});
 try{
  browser.key('practised').click();
  assert.deepEqual([boxLines(browser)[0],boxLines(browser)[2]],['Last studied 2 weeks ago: movement 2 of 30 (kick 2 of 2).','Practiced mark removed.']);
 }finally{await done(browser);}
 for(const [days,said] of [[15,'Practiced mark removed. The “last studied” date is now today.'],[0,'Practiced mark removed.']]){
  const env=await lessonWidget({rows:[studied('koryo',days,{practised:true})],serverNow:new Date().toISOString()});
  try{
   env.key('practised').click();await env.srv.release();await settle(5);
   assert.deepEqual([boxLines(env)[0],boxLines(env)[2]],['Last studied today: movement 2 of 30 (kick 2 of 2).',said]);
  }finally{await done(env);}
 }
});

/** Runs `body` with a clock that can be moved on by whole days. */
async function withClock(body){
 const Real=Date;let days=0;
 const moved=()=>{const d=new Real();d.setDate(d.getDate()+days);return d.getTime();};
 globalThis.Date=class extends Real{constructor(...a){if(a.length)super(...a);else super(moved());}static now(){return moved();}};
 try{await body(n=>{days=n;});}finally{globalThis.Date=Real;}
}
test('lesson box: a tab looked at again the next day no longer says that today’s date is noted, and the form can be dated again',()=>withClock(async setDays=>{
 const env=await lessonWidget({mode:'browser',rows:[studied('koryo',15,{practised:true})]});
 try{
  env.key('practised-again').click();assert.equal(boxLines(env)[2],'Today’s date is noted. Your practiced mark stays.');
  setDays(1);env.key('practised-again').click();
  assert.equal(new Date(env.s.get('koryo').studied_at).toDateString(),new Date().toDateString(),'a press on the next day counts, also before the page was drawn again');
  setDays(2);env.s.emit();
  assert.equal(boxLines(env)[0],'Last studied yesterday: movement 2 of 30 (kick 2 of 2).');assert.equal(boxLines(env)[2],'');
 }finally{await done(env);}
}));

test('lesson box: a lesson left open until the next day is dated again by the player on the same pose, and only once',()=>withClock(async setDays=>{
 const listeners=[],env=await lessonWidget({mode:'browser',rows:[studied('koryo',3)]},'koryo',{subscribe:fn=>listeners.push(fn),select(){},index:4});
 let writes=0;const update=env.s.update;env.s.update=function(...a){writes++;return update.apply(this,a);};
 const replay=()=>{for(const fn of listeners)fn({index:4,cause:'play'});};
 try{
  replay();replay();assert.equal(writes,1);assert.equal(boxLines(env)[0],'Last studied today: movement 2 of 30 (strike).');
  setDays(1);env.s.emit();assert.equal(boxLines(env)[0],'Last studied yesterday: movement 2 of 30 (strike).');
  replay();replay();assert.equal(writes,2);assert.equal(boxLines(env)[0],'Last studied today: movement 2 of 30 (strike).');
 }finally{await done(env);}
}));

test('the service that every page uses draws again when the visitor comes back on another day',()=>withClock(async setDays=>{
 const env=installDom({url:'https://tkdflow.com/learning.html',session:{[ELIGIBILITY_KEY]:INELIGIBLE}});   // browser saves only: the account service is not asked
 try{
  const learning=realLearningService();await settle(5);
  assert.equal(learning.mode,'browser');let draws=0;learning.subscribe(()=>draws++);const before=draws;
  env.doc.dispatchEvent(env.event('visibilitychange'));assert.equal(draws,before,'the same day');
  setDays(1);env.doc.dispatchEvent(env.event('visibilitychange'));assert.equal(draws,before+1);
 }finally{await settle(5);env.restore();}
}));

test('a page shown again by Back knows what was saved and who signed out on the pages in between, and never empties itself for it',async()=>{
 const env=installDom({url:'https://tkdflow.com/learning.html',session:{[ELIGIBILITY_KEY]:INELIGIBLE}}),KEY='tkdflow.learning.browser.v1',save=(...records)=>localStorage.setItem(KEY,JSON.stringify({version:1,records}));
 const shown=async persisted=>{env.win.dispatchEvent(env.event('pageshow',{persisted}));await settle(5);};
 try{
  save(row('koryo',{last_pose:3,pose_count:52}));
  const learning=(await import(REAL+'-back')).getLearningService();await settle(5);   // browser saves only at first: the account service is not asked
  assert.equal(learning.mode,'browser');let modes=[];learning.subscribe(state=>modes.push(state.mode));
  save(row('koryo',{last_pose:12,pose_count:52,practised:true}));   // the lesson saved; Safari sends no storage event to this page
  await shown(false);assert.equal(learning.get('koryo').last_pose,3,'only a page that was kept has to look again');
  await shown(true);assert.equal(learning.get('koryo').last_pose,12);assert.equal(learning.get('koryo').practised,true);
  assert.ok(modes.every(mode=>mode==='browser'),'the cards stay where they are meanwhile');

  sessionStorage.removeItem(ELIGIBILITY_KEY);learning.allowAccount=true;
  const srv=server([row('do-san',{practised:true})]);let session={user:{id:'owner-1'}};
  srv.client.auth={getSession:async()=>({data:{session},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})};
  await learning.connect(srv.client,'owner-1');modes=[];
  srv.client.rpc('set_learning',{lesson_id:'do-san',save_form:null,pose_index:6,pose_total:24,practise:null,reset_progress:false});await srv.release();
  await shown(true);assert.equal(learning.get('do-san').last_pose,6);assert.ok(modes.every(mode=>mode==='account'));
  session=null;await shown(true);
  assert.equal(learning.mode,'browser');assert.equal(learning.get('do-san'),null,'nothing of the account is left on the page after signing out');assert.equal(learning.get('koryo').last_pose,12);
 }finally{await settle(5);env.restore();}
});

test('lesson box: using the player never sets the practiced mark, and a form practiced today is not offered again',async()=>{
 const listeners=[],player={subscribe:fn=>listeners.push(fn),select(){},index:0};
 const env=await lessonWidget({rows:[row('koryo')]},'koryo',player);
 try{
  for(const cause of ['play','advance','select','ended'])for(const fn of listeners)fn({index:cause.length,cause});
  while(env.srv.waiting){await env.srv.release();await settle(5);}
  assert.ok(env.srv.calls.length);assert.ok(env.srv.calls.every(call=>call.practise===null));
 }finally{await done(env);}
 const today=await lessonWidget({rows:[studied('koryo',0,{practised:true})]});
 try{assert.equal(today.key('practised-again'),null);}finally{await done(today);}
});

test('the storage message is not written again while it stays the same, on My learning and in the lesson box',async()=>{
 const count=el=>{let n=0;const replace=el.replaceChildren;el.replaceChildren=function(...a){n++;return replace.apply(this,a);};return ()=>n;};
 for(const open of [()=>myLearning({mode:'browser',rows:[studied('koryo',3)]}),()=>lessonWidget({mode:'browser',rows:[studied('koryo',3)]})]){
  const env=await open();
  try{
   const status=env.doc.getElementById('learning-status')||env.doc.querySelector('.lesson-learning .learning-storage-note'),writes=count(status);
   assert.match(status.textContent,/this device only/);env.s.update('koryo',{last_pose:9,pose_count:52});assert.equal(writes(),0);
  }finally{await done(env);}
 }
});

test('the study buttons are 44 px high, and the footer does not jump when the forms arrive',()=>{
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 assert.match(css,/\.learning-main \.btn-sm, \.learning-card \.btn-sm, \.lesson-learning \.btn-sm \{ min-height:44px; \}/);
 for(const rule of [/\.reset-learning \{[^}]*min-height:44px/,/\.learning-order select \{ min-height:44px/,/\.learning-order select \{ font-size:min\(1rem, 8\.5vw\)/,/\.learning-main \{[^}]*min-height:calc\(100vh - 300px\)/])assert.match(css,rule);
});

test('the box with Save form comes late, so it stands below the player and nothing above moves; every column layout has a place for it',async()=>{
 const env=await lessonWidget({});try{
  const layout=env.doc.querySelector('.lesson-layout');
  assert.deepEqual(layout.children.map(n=>n.getAttribute('class')),['player-card','lesson-learning','move-panel','info-section']);
  assert.ok(layout.classList.contains('has-learning'));
 }finally{await done(env);}
 const css=readFileSync(new URL('../css/lesson.css',import.meta.url),'utf8');
 assert.match(css,/\.lesson-learning \{ grid-area: learning; \}/);
 assert.match(css,/\.lesson-layout\.has-learning \{ grid-template-areas: "player list" "learning list" "info list"; grid-template-rows: auto auto 1fr; \}/);
 assert.match(css,/@media \(max-width: 960px\) \{[^@]*\.lesson-layout\.has-learning \{ grid-template-areas: "player" "learning" "list" "info"; grid-template-rows: none; \}/);
});

test('with a video line below the player, the box comes after it: Tab and a screen reader follow the picture',async()=>{
 const env=await lessonWidget({},'koryo',undefined,true);try{
  const order=['player-card','lesson-video','lesson-learning','move-panel','info-section'];
  assert.deepEqual(env.doc.querySelector('.lesson-layout').children.map(n=>n.getAttribute('class')),order);
  // The rows of the grid on a phone have the same order.
  const css=readFileSync(new URL('../css/lesson.css',import.meta.url),'utf8');
  assert.match(css,/\.lesson-layout\.has-video\.has-learning \{ grid-template-areas: "player" "video" "learning" "list" "info";/);
 }finally{await done(env);}
});

test('the line about the study position keeps its room when Play makes it shorter, so the list below it does not move', () => {
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 assert.match(css,/@media \(max-width:700px\) \{ \.lesson-learning > \.learning-card-actions \+ p \{ min-height:3\.2em; \} \}/,'two rows on a phone');
 assert.match(css,/@media \(max-width:340px\) \{ \.lesson-learning > \.learning-card-actions \+ p \{ min-height:4\.8em; \} \}/,'three on the narrowest');
});

test('My learning shows today’s practice from the plan of this browser, and nothing without a plan or after its day',async()=>{
 const {newPlan,setDone,addDays,localDay,planOf}=await import('../js/lib/practice-plan.js'),today=localDay();
 const plan=(from,more={})=>newPlan({forms:{koryo:'new','taegeuk-1':'known'},aim:'test',date:addDays(today,20),days:[0,1,2,3,4,5,6].filter(d=>d!==new Date(`${addDays(today,1)}T12:00:00`).getDay()),minutes:20,from,...more});
 const show=async(value,more)=>{
  const env=installDom({url:'https://tkdflow.com/learning.html',fetch:fetchJson});const {doc,el}=env;
  doc.body.append(el('main',{id:'main'},el('p',{id:'learning-status'}),el('button',{type:'button',id:'learning-refresh'}),el('button',{type:'button',id:'learning-retry'}),el('a',{id:'learning-sign-in',href:'/auth.html'}),el('div',{id:'learning-import'},el('button',{type:'button',id:'learning-import-button'})),
   el('div',{id:'learning-tools',hidden:''},el('section',{id:'learning-plan',hidden:''}),el('section',{id:'learning-next',hidden:''}),el('p',{id:'learning-summary'}),el('div',{id:'learning-tabs'}),el('div',{id:'learning-order-field',hidden:''},el('select',{id:'learning-order'}))),el('section',{},el('h2',{id:'learning-list-title',class:'sr-only',tabindex:'-1'},'Your forms'),el('button',{type:'button',id:'learning-other',hidden:''},'Choose another list'),el('p',{id:'learning-said',role:'status'}),el('div',{id:'learning-cards'}))));
  const svc=await service({mode:'browser'});if(value)localStorage.setItem('tkdflow.practicePlan.v1',value);if(more)localStorage.setItem('tkdflow.practicePlan.more.v1',more);
  await import(`../js/pages/learning.js?run=${++run}`);await settle(10);
  const box=doc.getElementById('learning-plan'),seen={hidden:Boolean(box.hidden),text:box.textContent,link:box.querySelector('a')?.getAttribute('href')};await done({...env,...svc});return seen;
 };
 const text=value=>JSON.stringify({version:1,...value}),now=await show(text(plan(today)));
 assert.equal(now.hidden,false);assert.match(now.text,/^Today’s practiceAbout \d+ minutes:.*Koryo, part 1/);assert.equal(now.link,'/practice-plan.html');
 assert.match((await show(text(setDone(plan(today),today,true)))).text,/Done for today/);
 for(const value of [null,'{',text({...plan(addDays(today,-9)),choice:{...plan(addDays(today,-9)).choice,date:today}})])assert.equal((await show(value)).hidden,true);
 assert.ok(planOf(plan(today),forms).sessions[0].day===today);
 // Two children on one phone: both, each with its name and its own way in.
 const two=await show(text({id:1,...plan(addDays(today,3),{name:'Ben'})}),text({more:[{id:2,...plan(today,{name:'Mia'})}]}));
 assert.match(two.text,/^Today’s practiceMiaAbout \d+ minutes:.*Open my planBenNo practice today\. Next: /);assert.equal(two.link,'/practice-plan.html?plan=2');
});

/* Undo after a form is taken off My learning. */
const lineOf=env=>env.doc.querySelector('.learning-undo'),saidOf=env=>env.doc.getElementById('learning-said').textContent;
test('My learning: a form that was taken off comes back with Undo as it was, with its old dates, and at its old place',async()=>{
 const koryo=row('koryo',{last_pose:7,pose_count:52,practised:true,studied_at:'2026-11-12T08:30:00Z',updated_at:'2026-11-12T08:30:00Z'}),rows=[row('taegeuk-1',{updated_at:'2026-11-17T10:00:00Z'}),koryo,row('chon-ji',{updated_at:'2026-11-05T10:00:00Z'})];
 for(const view of ['saved','all']){
  const env=await myLearning({mode:'browser',rows},view),ask=withConfirm(true);
  try{
   const before=env.cards().map(c=>c.dataset.form),stored=()=>JSON.parse(localStorage.getItem('tkdflow.learning.browser.v1')).records.find(r=>r.form_id==='koryo');
   env.key('save:koryo').click();
   if(view==='all'){assert.equal(lineOf(env),null,'still in this list with its place: its own button saves it again');env.key('reset:koryo').click();assert.equal(stored(),undefined);}
   assert.equal(saidOf(env),view==='all'?'Koryo is off your list.':'Koryo is off this list.');assert.ok(lineOf(env).textContent.startsWith(saidOf(env)),'seen and heard in the same words');
   env.key('undo').click();
   assert.deepEqual(env.cards().map(c=>c.dataset.form),before);assert.equal(lineOf(env),null);assert.equal(saidOf(env),'Koryo is back.');
   assert.deepEqual([stored().last_pose,stored().studied_at],[7,koryo.studied_at]);assert.equal(stored().saved,view==='saved','back to what it was before the last press');
   is(env.doc.activeElement,env.key('open:koryo'));
  }finally{ask.restore();await done(env);}
 }
});
test('My learning: Undo goes with the next press on something, not with a clock and not with a background change',async()=>{
 const env=await myLearning({mode:'browser',rows:[row('taegeuk-1'),row('koryo'),row('chon-ji')]});
 try{
  env.key('save:koryo').click();env.s.emit();await settle(5);assert.ok(lineOf(env));
  env.doc.getElementById('learning-list-title').dispatchEvent(env.event('click',{bubbles:true}));assert.ok(lineOf(env),'a press on nothing');
  env.key('save:chon-ji').click();assert.equal(env.doc.querySelectorAll('.learning-undo').length,1);assert.match(lineOf(env).textContent,/Chon-Ji/,'the last one only');
  env.key('view:all').click();assert.equal(lineOf(env),null);assert.equal(saidOf(env),'');
 }finally{await done(env);}
});
test('My learning with an account: Undo sends only what the last press changed, and never into another account',async()=>{
 const env=await myLearning({rows:[row('koryo',{last_pose:7,pose_count:52}),row('taegeuk-1')]});
 try{
  env.key('save:koryo').click();env.key('undo').click();await env.srv.release('confirm');await settle(5);await env.srv.release('confirm');await settle(5);
  const {lesson_id,save_form,pose_index,practise,reset_progress}=env.srv.calls.at(-1);assert.deepEqual([lesson_id,save_form,pose_index,practise,reset_progress],['koryo',true,null,null,false]);
  env.key('save:koryo').click();assert.ok(lineOf(env));await env.srv.release('confirm');
  const other=server([row('do-san')]);await env.s.connect(other.client,'owner-2');await settle(5);
  assert.equal(lineOf(env),null);assert.deepEqual(env.cards().map(c=>c.dataset.form),['do-san']);
 }finally{await done(env);}
});
