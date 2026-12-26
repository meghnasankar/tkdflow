import {loadInto,showEmpty} from '../lib/data.js';
import {validateForms} from '../lib/validators.js';
import {getLearningService,learningMessage} from '../lib/learning-service.js';
import {learningCard,studiedTime,openLabel,savingBusy,readyToSave} from '../lib/learning-ui.js';
import {learningUrl,studiedDate,sortLearning,formToRevisit} from '../lib/learning-model.js';
import {titleOf} from '../lib/form-name.js';
import {h} from '../lib/dom.js';
import {keepFocus,findKey,setHidden,setDisabled} from '../lib/focus-keep.js';
import {aimOf,createPlanStore,localDay,dayWords,linesOf,plainWords,planOf,planTitle,whereNow} from '../lib/practice-plan.js';
import {createBeltStore} from '../lib/my-belt.js';
import {showBelt} from './learning-belt.js';
const $=id=>document.getElementById(id),service=getLearningService();
const VIEWS={all:'All learning',saved:'Saved forms',progress:'In progress',practised:'Practiced'};
const ORDERS={recent:'Last studied first',longest:'Longest ago first'};
let forms=[],loaded=false,drawn=false,view='all',order='recent',snapshot=service.snapshot();
function readAddress(){const p=new URLSearchParams(location.search);view=Object.hasOwn(VIEWS,p.get('view'))?p.get('view'):'all';order=Object.hasOwn(ORDERS,p.get('sort'))?p.get('sort'):'recent';}
function writeAddress(){const p=new URLSearchParams();if(view!=='all')p.set('view',view);if(order!=='recent')p.set('sort',order);history.pushState(null,'',location.pathname+(p.toString()?`?${p}`:''));}
readAddress();
/** One calm suggestion, never a count or a goal: children read this. */
function renderNext(records){
 const box=$('learning-next'),record=formToRevisit([...records.values()]),form=record&&forms.find(f=>f.id===record.form_id);
 keepFocus(box,()=>box.replaceChildren(...(form?[h('h2',{},`Go back to ${titleOf(form)}?`),
  h('p',{},'Of your saved and practiced forms, this is the one you studied longest ago: ',studiedTime(studiedDate(record)),'.'),
  h('a',{class:'btn btn-primary btn-sm','data-fk':'next','aria-label':`${openLabel(record)}: ${titleOf(form)}`,href:learningUrl(form.id,record)},openLabel(record))]:[])),{fallback:()=>$('learning-summary')});
 box.hidden=!form;
}
/** What the practice plans of this browser say for today, if there are any and their day is still to come. The page only reads them. */
function renderPlan(){
 const box=$('learning-plan'),today=localDay();if(!box)return;
 const plans=createPlanStore().all().filter(({plan})=>!(plan.choice.date&&plan.choice.date<=today))
  .map(({id,plan})=>{const now=whereNow(planOf(plan,forms),today);return {id,plan,now,session:now.today||now.next};}).filter(({session})=>session).sort((a,b)=>a.session.day<b.session.day?-1:a.session.day>b.session.day?1:a.id-b.id),several=plans.length>1;
 box.replaceChildren(...(plans.length?[h('h2',{id:'learning-plan-title'},'Today’s practice'),...plans.flatMap(({id,plan,now,session},i)=>{
  const name=planTitle(plan.choice,forms),words=session===now.today?session.done?'Done for today.':`About ${session.minutes} minutes:`:`No practice today. Next: ${dayWords(session.day)}.`;
  return [several?h('p',{style:i?{'margin-top':'20px'}:{}},h('strong',{},name)):'',h('p',{},words),
   session===now.today&&!session.done?h('ul',{},linesOf(session.tasks,forms,aimOf(plan.choice),plan.marks||{}).map(line=>h('li',{},plainWords(line)))):'',
   h('a',{class:'btn btn-primary btn-sm',href:several?`/practice-plan.html?plan=${id}`:'/practice-plan.html','aria-label':several?`Open my plan: ${name}`:null},'Open my plan')];
 })]:[]));
 box.hidden=!plans.length;
}
/* A form that was taken off the list leaves a line with “Undo” in its place, until the next press on anything. {row, title, at, height, fresh, generation} */
let gone=null;
const goneWords=()=>`${gone.title} is off ${view==='all'?'your':'this'} list.`,say=text=>{if($('learning-said'))$('learning-said').textContent=text;};
/** What a card changes goes through here: the record as it was before is what Undo puts back. */
const cardService={snapshot:()=>service.snapshot(),get:id=>service.get(id),update(id,patch){
 const row=service.get(id),cards=[...$('learning-cards').children],at=cards.findIndex(n=>n.dataset?.form===id);
 gone=row&&at>=0?{row,title:titleOf(forms.find(f=>f.id===id)),at,height:cards[at].offsetHeight,fresh:true,generation:service.snapshot().generation}:null;
 const done=service.update(id,patch);   // draws the list, which forgets `gone` if the form is still in it: then its own button takes it back
 say(gone?goneWords():'');
 if(gone)findKey($('learning-cards'),'undo')?.scrollIntoView({block:'nearest',behavior:'instant'});   // only if it is behind the header or below the screen
 return done;
}};
function undo(){
 const {row,title}=gone;gone=null;service.putBack(row);
 say(`${title} is back.`);
 findKey($('learning-cards'),`open:${row.form_id}`)?.focus({preventScroll:true});
}
/** As high as the card was: what is below it does not move under the finger. */
const goneLine=()=>h('div',{class:'learning-undo',style:{'min-height':gone.height?`${gone.height}px`:null}},h('p',{},goneWords()),
 h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':'undo','aria-label':`Undo: put ${gone.title} back`,on:{click:undo}},'Undo'));
/** The filters and the order stand below the forms: after a press there the forms they chose come into view. */
const showList=()=>$('learning-cards').parentNode.scrollIntoView({block:'start'});
/** After a filter the heading above the forms says which ones are shown, and gets the focus: on the button it would be far below the screen. */
let named=false;
function nameList(count){
 const title=$('learning-list-title');named=named||view!=='all';if(!named)return;
 const text=`${VIEWS[view]} (${count})`;if(title.textContent!==text)title.textContent=text;
 title.classList.remove('sr-only');$('learning-other').hidden=false;
}
function choose(key){view=key;named=true;writeAddress();render();$('learning-list-title').focus({preventScroll:true});showList();}
function render(){
 const state=snapshot,records=new Map(state.records.map(row=>[row.form_id,row])),all=forms.filter(form=>records.has(form.id));
 const match=(form,key)=>{const r=records.get(form.id);return key==='saved'?r.saved:key==='progress'?r.last_pose!==null&&!r.practised:key==='practised'?r.practised:true;};
 const main=document.querySelector('.learning-main'),loading=!loaded||state.mode==='loading';
 if(gone&&gone.generation!==state.generation)gone=null;   // somebody else signed in: the form belongs to the one before
 if(!loading)main?.classList.remove('is-coming');   // from now on what stands below the forms does not move any more
 const message=learningMessage(state);if($('learning-status').textContent!==message)$('learning-status').textContent=message;   // the same words written again would be read out again
 // Transient controls that go away while focused (Retry after it starts, Refresh while
 // loading, Import when nothing is left to import) hand focus to the status message.
 const statusEl=$('learning-status');
 main?.classList.toggle('has-problem',!!state.error||(state.mode==='browser'&&!state.persistent));   // what went wrong, and Retry, stand above the forms; so does that nothing can be kept
 $('learning-sign-in').hidden=state.mode!=='browser'||state.allowAccount===false;setHidden($('learning-retry'),!state.error,statusEl);
 // Busy while a change is pending (still focusable); natively disabled only while loading.
 const busy=savingBusy(state)?'true':'false';
 setDisabled($('learning-refresh'),state.mode==='loading',statusEl);$('learning-refresh').setAttribute('aria-disabled',busy);
 setHidden($('learning-import'),state.mode!=='account'||!service.browserRecords().length,statusEl);$('learning-import-button').setAttribute('aria-disabled',busy);
 // Counts and suggestions wait for the first list: zeros that change a moment later are wrong, and would push the page down.
 if(loading&&!drawn)return;
 drawn=true;$('learning-tools').hidden=false;
 renderNext(records);
 keepFocus($('learning-tabs'),()=>$('learning-tabs').replaceChildren(...Object.entries(VIEWS).map(([key,label])=>h('button',{type:'button',class:'btn btn-secondary btn-sm','aria-pressed':String(view===key),'data-fk':`view:${key}`,'data-learning-key':`view:${key}`,on:{click:()=>choose(key)}},`${label} (${all.filter(form=>match(form,key)).length})`))));
 $('learning-summary').textContent=`${all.filter(f=>match(f,'saved')).length} saved · ${all.filter(f=>match(f,'progress')).length} in progress · ${all.filter(f=>match(f,'practised')).length} marked practiced`;
 if(loading){$('learning-cards').replaceChildren();return;}
 const byId=new Map(all.filter(form=>match(form,view)).map(form=>[form.id,form]));
 nameList(byId.size);
 const shown=sortLearning([...byId.keys()].map(id=>records.get(id)),order==='longest').map(record=>byId.get(record.form_id));
 $('learning-order').value=order;setHidden($('learning-order-field'),all.length<2,$('learning-summary'));
 const cards=$('learning-cards'),before=[...cards.children].map(n=>n.dataset?.form).filter(Boolean);
 // If the focused card leaves this view (e.g. Unsave on Saved), focus goes to Undo,
 // which stands in its place; without it to the card there now, then the empty-state link, then the summary.
 keepFocus(cards,()=>{
  if(shown.length)cards.replaceChildren(...shown.map(form=>learningCard(form,records.get(form.id),state,cardService)));
  else{
   const own=!all.length&&state.mode!=='unavailable'&&forms.find(f=>f.id===createBeltStore().read()?.form);   // whoever has told the belt does not have to look for the form
   showEmpty(cards,state.mode==='unavailable'?'Retry to see your saved learning.':'Nothing here yet. Save a form in the library or use a lesson’s controls to begin.',own&&h('a',{href:`/${own.lessonUrl}`,class:'btn btn-primary btn-sm','data-fk':'learning:belt'},`Learn ${titleOf(own)}`),h('a',{href:'/forms.html',class:`btn ${own?'btn-secondary':'btn-primary'} btn-sm`,'data-fk':'learning:explore'},'Find a form'));
  }
  if(gone&&byId.has(gone.row.form_id))gone=null;
  if(gone)cards.insertBefore(goneLine(),cards.children[gone.at]||null);
 },{fallback:saved=>{
  const back=findKey(cards,'undo');if(back)return back;
  const at=Math.max(0,before.indexOf(saved.key.split(':')[1]));
  const now=[...cards.children].filter(n=>n.dataset?.form);
  const near=now[Math.min(at,now.length-1)];
  return (near&&findKey(near,`open:${near.dataset.form}`))||findKey(cards,'learning:explore')||$('learning-summary');
 }});
}
/* Taking everything along to another phone (js/lib/carry-ui.js, loaded when it is asked for): while the link is open it holds what is kept now. */
let redrawCarry=null;
const beltAgain=$('learning-belt')&&showBelt($('learning-belt'),()=>{render();redraw();});
const redraw=()=>{if(redrawCarry&&!$('learning-carry-box').hidden)redrawCarry();},carryUi=()=>import('../lib/carry-ui.js');
service.subscribe(state=>{snapshot=state;render();redraw();});
/** “Undo” goes with the next press on something, not with a clock. The press that brought it is over when it gets here. */
document.getElementById('main').addEventListener('click',event=>{
 if(!gone||!event.target.closest('a,button,select,summary,input'))return;
 if(gone.fresh)gone.fresh=false;else{gone=null;say('');render();}
});
$('learning-retry').addEventListener('click',()=>service.retry());
$('learning-refresh').addEventListener('click',()=>{const live=service.snapshot();if(live.mode!=='loading'&&!savingBusy(live))service.refresh();});
$('learning-import-button').addEventListener('click',()=>{if(readyToSave(service))service.importBrowser();});
$('learning-order').append(...Object.entries(ORDERS).map(([value,label])=>h('option',{value},label)));
// With the keyboard the page stays where it is: the focus stays on the list of orders, and the arrow keys may change it several times.
let typed=false;for(const [type,by] of [['keydown',true],['pointerdown',false]])$('learning-order').addEventListener(type,()=>{typed=by;});
$('learning-order').addEventListener('change',e=>{order=e.target.value;writeAddress();render();if(!typed)showList();});
$('learning-other').addEventListener('click',()=>{findKey($('learning-tabs'),`view:${view}`)?.focus({preventScroll:true});$('learning-tabs').scrollIntoView({block:'center'});});
window.addEventListener('popstate',()=>{gone=null;readAddress();render();});
$('learning-carry-open')?.addEventListener('click',async()=>{
 const open=$('learning-carry-open'),box=$('learning-carry-box'),said=$('learning-carry-said');said.textContent='';
 if(!box.hidden){box.hidden=true;open.setAttribute('aria-expanded','false');return;}
 try{const {showCarry}=await carryUi();if(redrawCarry)redrawCarry();else redrawCarry=showCarry(box,forms);}
 catch{said.textContent='This part did not load. Check your connection and press the button again.';return;}
 box.hidden=false;open.setAttribute('aria-expanded','true');box.querySelector('h3').focus({preventScroll:true});box.scrollIntoView({block:'start'});
});
for(const type of ['storage','pageshow'])window.addEventListener(type,()=>redraw());   // changed on another page of the site
/** While the question stands there, it is all that the page shows. */
function ask(what,read,focus){
 const got=$('learning-got'),main=got.parentNode,show=()=>{main.classList.remove('is-asked');};
 const clean=()=>{if(what==='link'&&TAKE.test(location.hash))history.replaceState(null,'',location.pathname+location.search);};
 if(!got.children.length||focus)got.replaceChildren(h('h2',{id:'learning-got-title',tabindex:'-1'},`Reading the ${what}…`));
 got.hidden=false;main.classList.add('is-asked');
 return carryUi().then(async ui=>ui.askToAdd(got,await read(ui),{what,focus,account:()=>service.snapshot().mode==='account',
  close(){clean();show();got.hidden=true;got.replaceChildren();$('learning-list-title').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});},
  added({failed}){if(!failed)clean();show();service.reread();beltAgain?.();renderPlan();render();},
 })).catch(()=>{got.replaceChildren(h('h2',{id:'learning-got-title',tabindex:'-1'},'A part of the page did not load'),h('p',{},`Check your connection and load the page again. Nothing is lost: the ${what} still holds everything.`));show();});
}
const TAKE=/^#take=/;
function checkLink(focus){if(TAKE.test(location.hash)&&$('learning-got'))ask('link',async()=>(await import('../lib/carry.js')).readCarryHash(location.hash),focus);}
window.addEventListener('hashchange',()=>checkLink(true));   // the link was put into the address of this page while it was open
$('learning-carry-file')?.addEventListener('change',event=>{const [file]=event.target.files;if(file)ask('file',ui=>ui.readFile(file),true);event.target.value='';});
checkLink(false);
loadInto($('learning-cards'),'/data/forms.json',{title:'The list of forms could not load.',validate:validateForms,onData:data=>{forms=data;loaded=true;renderPlan();render();}}).then(data=>{if(!data)document.querySelector('.learning-main')?.classList.remove('is-coming');});
