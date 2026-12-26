/* First-tournament guide. The page is complete without JavaScript (everything is
   shown). With it, visitors filter by organization and discipline, share the
   view by URL, keep browser-only ticks per view, and print the selected
   checklist. No account client, personal data or network request is used. */
import {parseContext,contextQuery,contextKey,contextLabel,DEFAULT_CONTEXT,parseScope,applies,pageOrg,progressText,createChecklistStore,storageMessage,ORGS,DISCIPLINES,STORAGE_KEY} from '../lib/tournament-guide.js';

const $=id=>document.getElementById(id);
const items=[...document.querySelectorAll('#ft-checklist li[data-item]')];
const scoped=[...document.querySelectorAll('#main [data-org]:not(li[data-item]),#main [data-discipline]:not(li[data-item])')];
const scopeOf=el=>({orgs:parseScope(el.dataset.org),disciplines:parseScope(el.dataset.discipline)});
// Words for one organization that stand beside words for all: hidden until it is chosen (data-chosen in the page).
const chosen=[...document.querySelectorAll('#main [data-chosen]')];
const plans=[...document.querySelectorAll('#main a[data-to="plan"]')];
const known=new Set(items.map(li=>li.dataset.item));
let store=createChecklistStore(undefined,{known});
let ctx=parseContext(location.search);
// The choice can be used before this script is here (a slow connection): what was chosen in the meantime counts, and is not set back.
const early={};
if($('ft-org').value!==DEFAULT_CONTEXT.org&&Object.hasOwn(ORGS,$('ft-org').value))early.org=$('ft-org').value;
if($('ft-discipline').value!==DEFAULT_CONTEXT.discipline&&Object.hasOwn(DISCIPLINES,$('ft-discipline').value))early.discipline=$('ft-discipline').value;

function visibleItems(){return items.filter(li=>!li.hidden);}
function updateProgress(){
 const shown=visibleItems(),checked=shown.filter(li=>li.querySelector('input').checked).length;
 $('ft-progress').textContent=progressText(checked,shown.length,ctx);
 // Only when it is new: a screen reader may read a status line again each time it is written.
 const note=storageMessage(store.state);if($('ft-storage').textContent!==note)$('ft-storage').textContent=note;
}
/** Whoever comes back without the link to their view finds the way to it: the checkmarks are kept separately for each view. */
const viewOf=key=>{const [org,discipline]=key.split(':');return {org,discipline};};
function updateElsewhere(){
 const here=contextKey(ctx),other=store.last,show=Boolean(other)&&other!==here&&!store.get(here).size;
 $('ft-elsewhere').hidden=!show;if(show)$('ft-elsewhere-text').textContent=`You have checkmarks for ${contextLabel(viewOf(other))}.`;
}
function render(){
 $('ft-org').value=ctx.org;$('ft-discipline').value=ctx.discipline;
 const page={...ctx,org:pageOrg(ctx.org)};
 for(const el of scoped)el.hidden=!applies(scopeOf(el),page);
 for(const el of chosen)el.hidden=el.dataset.chosen!==ctx.org&&el.dataset.chosen!==page.org;
 $('ft-context-help').hidden=ctx.org==='school';
 $('ft-parents-choice').hidden=ctx.org==='all';
 $('ft-parents-choice-text').textContent=ctx.org==='school'?'Your school or the organizer sets the rules. These are examples from four organizations.':`Here the facts about ${ORGS[ctx.org].label} come first.`;
 for(const link of plans)link.setAttribute('href',`/belt-test.html?for=tournament${ctx.org==='ata'?'&org=ata':''}#bt-plan`);   // the plan knows ATA too; the other organizations are not one style there
 const ticks=store.get(contextKey(ctx));
 for(const li of items){
  li.hidden=!applies(scopeOf(li),ctx);
  li.querySelector('input').checked=!li.hidden&&ticks.has(li.dataset.item);
 }
 $('ft-print-context').textContent=`Showing guidance for ${contextLabel(ctx)}.`;
 $('ft-choice').hidden=contextKey(ctx)===contextKey(DEFAULT_CONTEXT);$('ft-choice-text').textContent=`Shown: ${contextLabel(ctx)}.`;
 openRing();updateProgress();updateElsewhere();
}
/** A link into a fold, or to a part whose text is folded, opens it: the reader asked for just that. */
function unfold(){
 let target=null;try{target=$(decodeURIComponent(location.hash.slice(1)));}catch{/* no address of ours */}
 if(!target)return;
 const folds=[];for(let fold=target.closest('.ft-fold');fold;fold=fold.parentNode.closest('.ft-fold'))folds.push(fold);
 const part=target.closest('.ft-judge')||target.closest('.ft-org')||target,own=[...part.children].filter(child=>child.matches('.ft-fold'));
 // A part with several, like the one for parents, is read without them. So is a fold for one organization that is not chosen: it stands beside the text for the others.
 if(own.length===1&&(!own[0].dataset.org||parseScope(own[0].dataset.org).includes(ctx.org)))folds.push(own[0]);
 const closed=folds.filter(fold=>!fold.open);for(const fold of closed)fold.open=true;
 if(closed.length)target.scrollIntoView();   // the page has grown while the browser was on its way, or it found nothing in a closed fold
}
/** What happens in the ring at the chosen organization is open, for forms and for sparring: it is one list then, and no longer a choice of five. */
let ringOf='all';
function openRing(){
 if(ctx.org===ringOf)return;   // a fold that the reader has closed stays closed
 ringOf=ctx.org;
 for(const fold of document.querySelectorAll('#ft-ring .ft-fold,#ft-match .ft-fold'))fold.open=ctx.org!=='all'&&parseScope(fold.dataset.org).includes(ctx.org);
}
/** What stands above the checklists grows and shrinks with the choice. Safari does not follow, so what was used there is put back to its place. */
function setContext(next,used=null){
 const before=used&&used.getBoundingClientRect().top;
 ctx={...ctx,...next};
 history.replaceState(null,'',`${location.pathname}${contextQuery(ctx)}${location.hash}`);
 $('ft-copy-status').textContent='';
 render();
 const moved=used?used.getBoundingClientRect().top-before:0;if(moved)window.scrollBy({top:moved,behavior:'instant'});
}

$('ft-tools').hidden=false;   // the choice above is there from the start, so that nothing moves; without a script a style sheet hides it
$('ft-context').addEventListener('submit',e=>e.preventDefault());
$('ft-org').addEventListener('change',e=>setContext({org:Object.hasOwn(ORGS,e.target.value)?e.target.value:'all'}));
$('ft-discipline').addEventListener('change',e=>setContext({discipline:Object.hasOwn(DISCIPLINES,e.target.value)?e.target.value:'both'}));
for(const li of items)li.querySelector('input').addEventListener('change',()=>{
 store.set(contextKey(ctx),visibleItems().filter(x=>x.querySelector('input').checked).map(x=>x.dataset.item));
 updateProgress();updateElsewhere();
});
$('ft-elsewhere-open').addEventListener('click',()=>{setContext(viewOf(store.last),$('ft-progress'));$('ft-progress').focus({preventScroll:true});});
$('ft-reset').addEventListener('click',()=>{
 if(!confirm(`Clear your checkmarks for ${contextLabel(ctx)}? Checkmarks for other views stay.`))return;
 store.set(contextKey(ctx),[]);render();
});
window.addEventListener('hashchange',unfold);
$('main').addEventListener('click',e=>{const link=e.target.closest('a[href^="#"]');if(link&&link.hash===location.hash)unfold();});   // the same link again, after the fold was closed
/* Two things to print: all checklists, or the bag and the day on one sheet. The small one holds until the reader does something on the page
   again, and not only until "afterprint": a phone says that too early, and draws the sheets once more when the paper is changed.
   Its button stands at the top, at the checklists and at the two steps it prints. As long as nobody has said which organization it is, the
   small sheet leaves out what only some of them want, and has a line with the pieces to ask the coach about (.prints-any). */
const printsDay=on=>{document.body.classList.toggle('prints-day',on);document.body.classList.toggle('prints-any',on&&pageOrg(ctx.org)==='all');};
for(const type of ['pointerdown','keydown'])document.addEventListener(type,()=>printsDay(false),true);
$('ft-print').addEventListener('click',()=>{printsDay(false);window.print();});
for(const button of document.querySelectorAll('[data-print="day"]'))button.addEventListener('click',()=>{printsDay(true);window.print();});
$('ft-copy').addEventListener('click',async()=>{
 const url=`${location.origin}${location.pathname}${contextQuery(ctx)}#ft-checklist`;
 try{await navigator.clipboard.writeText(url);$('ft-copy-status').textContent='Link copied. It opens the page with what you have chosen; checkmarks are not shared.';}
 catch{$('ft-copy-status').textContent=`Copy this link: ${url}`;}
});
window.addEventListener('popstate',()=>{ctx=parseContext(location.search);render();});
// Another tab changed ticks: take its views, keeping any this tab hasn't stored yet.
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null){store.external(e.key===null?null:e.newValue);render();}});
if(Object.keys(early).length)setContext(early);else render();
unfold();
