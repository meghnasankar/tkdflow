/* Belt test page. It is complete without JavaScript: then the plan is for any form. With it, visitors choose their form, the links
   lead to its lesson, and the ticks stay in this browser, separately for each form. With ?for=tournament it is the plan for a form before
   a tournament, with checkmarks of its own. ?org=ata, from the tournament guide, leaves out the steps of the other styles. No account and no network request. */
import {parseScope,applies,storageMessage} from '../lib/tournament-guide.js';
import {h} from '../lib/dom.js';
import {STORAGE_KEY,createPlanStore,forTournament,formFromSearch,formQuery,ownForms,planKey,planLink,planOf,printedAddress,readOwn,styleFromSearch} from '../lib/belt-test.js';

const $=id=>document.getElementById(id);
const tournament=forTournament(location.search),occasion=tournament?'tournament':'test';
for(const el of document.querySelectorAll('#main [data-for]'))el.hidden=el.dataset.for!==occasion;
if(tournament){
 $('bt-title').textContent='Get your form ready for a tournament';document.title=`${$('bt-title').textContent} — TKDflow`;
 for(const part of $('bt-plan').parentNode.children)part.hidden=part.id!=='bt-plan';   // the rest is about belt tests
}
const steps=[...document.querySelectorAll('#bt-plan li[data-item]')],items=steps.filter(li=>!li.hidden),box=li=>li.querySelector('input');
// The words in the page are those of the general plan: they come back when no form is chosen.
const links=[...document.querySelectorAll('#main a[data-to]')].map(el=>({el,kind:el.dataset.to,href:el.getAttribute('href'),text:el.textContent}));
const forms=[...document.querySelectorAll('#bt-form option')].filter(o=>o.getAttribute('value')).map(o=>({id:o.getAttribute('value'),name:o.textContent.trim(),org:o.dataset.org}));
const STYLES={wt:'WT / Kukkiwon',itf:'ITF',ata:'ATA / Songahm'},ids=forms.map(f=>f.id);
const store=createPlanStore(undefined,{known:new Set(steps.map(li=>li.dataset.item)),ids});
let form=chosen(formFromSearch(location.search,ids));
const asked=styleFromSearch(location.search);   // it stays when the form is taken back
if(asked)$('bt-form').querySelector('option').after(...[...$('bt-form').querySelectorAll('optgroup')].filter(group=>group.querySelector(`option[data-org="${asked}"]`)));
const style=()=>form?form.org:asked;
const mine=ownForms(readOwn(),asked?forms.filter(f=>f.org===asked).map(f=>f.id):ids,tournament);

function chosen(id){return forms.find(f=>f.id===id)||null;}
const key=()=>planKey(form?.id,tournament);
const label=()=>form?form.name:'any form';
const shown=()=>items.filter(li=>!li.hidden);

function updateProgress(){
 const list=shown();
 $('bt-progress').textContent=`${list.filter(li=>box(li).checked).length} of ${list.length} steps checked · ${form?form.name:'Any form'}`;
 // Only when it is new: a screen reader may read a status line again each time it is written.
 const note=storageMessage(store.state);if($('bt-storage').textContent!==note)$('bt-storage').textContent=note;
}
/** Whoever comes back without the link to their plan finds the way to it: the checkmarks are kept separately for each form. */
function updateElsewhere(){
 const other=store.last,show=Boolean(other)&&other!==key()&&!store.get(key()).size;
 $('bt-elsewhere').hidden=!show;if(!show)return;
 const plan=planOf(other),where=plan.tournament===tournament?'':plan.tournament?', for a tournament':', for a belt test';
 $('bt-elsewhere-text').textContent=plan.id?`You have checkmarks for ${chosen(plan.id).name}${where}.`:`You have checkmarks in the checklist for any form${where}.`;
}
/** Without a chosen form, the forms that this browser knows from a practice plan or a lesson are one press away. Nothing is chosen for the visitor: more than one person may use the browser. */
function updateMine(){
 const own=form?null:mine;$('bt-mine').hidden=!own;if(!own||$('bt-mine').childNodes.length)return;
 $('bt-mine').append(own.from,...own.forms.flatMap(id=>{
  const button=h('button',{type:'button',class:'btn btn-secondary btn-sm'},chosen(id).name);
  // The button goes away when it is pressed, so the list that it has set takes the focus.
  button.addEventListener('click',()=>{choose(id);$('bt-form').focus();});return [' ',button];}));
}
function render(){
 $('bt-form').value=form?form.id:'';
 $('bt-for').textContent=form?`This checklist is for ${form.name}${form.name.endsWith(')')?`, ${STYLES[form.org]}`:` (${STYLES[form.org]})`}.`:asked?`This checklist is for any ${STYLES[asked]} form.`:'This checklist is for any form.';
 $('bt-address').textContent=printedAddress(form?.id,tournament,asked);
 for(const {el,kind,href,text} of links){
  const to=(style()||kind==='weeks')&&planLink(kind,form||{org:asked},forms,tournament);   // the practice plan opens for the same purpose, whatever the form
  el.setAttribute('href',to?to.href:href);
  // The link inside the text for parents keeps its words, because the sentence goes on after it.
  if(el.classList.contains('ft-source'))el.textContent=to?to.text:text;
 }
 const ticks=store.get(key());
 for(const li of items){
  li.hidden=!applies({orgs:parseScope(li.dataset.org)},{org:style()||'all',discipline:'both'});
  box(li).checked=!li.hidden&&ticks.has(li.dataset.item);
 }
 updateMine();updateProgress();updateElsewhere();
}
function choose(id){
 form=chosen(id);
 history.replaceState(null,'',`${location.pathname}${formQuery(form?.id,tournament,asked)}${location.hash}`);
 $('bt-copy-status').textContent='';
 render();
}

$('bt-choose').hidden=false;$('bt-tools').hidden=false;
$('bt-choose').addEventListener('submit',e=>e.preventDefault());
$('bt-form').addEventListener('change',e=>choose(e.target.value));
$('bt-elsewhere-open').addEventListener('click',()=>{
 const plan=planOf(store.last);
 if(plan.tournament!==tournament){location.assign(`/belt-test.html${formQuery(plan.id,plan.tournament)}#bt-plan`);return;}
 choose(plan.id);$('bt-form').focus();
});
for(const li of items)box(li).addEventListener('change',()=>{
 // The general plan can hide the steps of other styles: their checkmarks stay.
 const before=store.get(key());
 store.set(key(),items.filter(x=>x.hidden?before.has(x.dataset.item):box(x).checked).map(x=>x.dataset.item));
 updateProgress();updateElsewhere();
});
$('bt-reset').addEventListener('click',()=>{
 if(!confirm(`Clear your checkmarks for ${label()}? Checkmarks for other forms stay.`))return;
 store.set(key(),[]);render();
});
$('bt-print').addEventListener('click',()=>window.print());
$('bt-copy').addEventListener('click',async()=>{
 const url=`${location.origin}${location.pathname}${formQuery(form?.id,tournament,asked)}#bt-plan`;
 try{await navigator.clipboard.writeText(url);$('bt-copy-status').textContent=`Link copied. It opens the checklist for ${label()}; checkmarks are not shared.`;}
 catch{$('bt-copy-status').textContent=`Copy this link: ${url}`;}
});
window.addEventListener('popstate',()=>{form=chosen(formFromSearch(location.search,ids));render();});
// Another tab changed ticks: take them, but keep any that this tab has not stored yet.
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null){store.external(e.key===null?null:e.newValue);render();}});
render();
// The parts above the plan are gone: go back to where the link leads.
if(tournament&&location.hash)$(location.hash.slice(1))?.scrollIntoView();
