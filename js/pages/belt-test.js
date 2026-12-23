/* Belt test page. It is complete without JavaScript: then the plan is for any form. With it, visitors choose their form, the links
   lead to its lesson, and the ticks stay in this browser, separately for each form. No account and no network request. */
import {parseScope,applies,storageMessage} from '../lib/tournament-guide.js';
import {ANY,STORAGE_KEY,createPlanStore,formFromSearch,formQuery,planLink,printedAddress} from '../lib/belt-test.js';

const $=id=>document.getElementById(id);
const items=[...document.querySelectorAll('#bt-plan li[data-item]')],box=li=>li.querySelector('input');
// The words in the page are those of the general plan: they come back when no form is chosen.
const links=[...document.querySelectorAll('#main a[data-to]')].map(el=>({el,kind:el.dataset.to,href:el.getAttribute('href'),text:el.textContent}));
const forms=[...document.querySelectorAll('#bt-form option')].filter(o=>o.getAttribute('value')).map(o=>({id:o.getAttribute('value'),name:o.textContent.trim(),org:o.dataset.org}));
const STYLES={wt:'WT / Kukkiwon',itf:'ITF',ata:'ATA / Songahm'},ids=forms.map(f=>f.id);
const store=createPlanStore(undefined,{known:new Set(items.map(li=>li.dataset.item)),ids});
let form=chosen(formFromSearch(location.search,ids));

function chosen(id){return forms.find(f=>f.id===id)||null;}
const key=()=>form?form.id:ANY;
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
 $('bt-elsewhere').hidden=!show;if(show)$('bt-elsewhere-text').textContent=other===ANY?'You have checkmarks in the plan for any form.':`You have checkmarks for ${chosen(other).name}.`;
}
function render(){
 $('bt-form').value=form?form.id:'';
 $('bt-for').textContent=form?`This plan is for ${form.name} (${STYLES[form.org]}).`:'This plan is for any form.';
 $('bt-address').textContent=printedAddress(form?.id);
 for(const {el,kind,href,text} of links){
  const to=form&&planLink(kind,form,forms);
  el.setAttribute('href',to?to.href:href);
  // The link inside the text for parents keeps its words, because the sentence goes on after it.
  if(el.classList.contains('ft-source'))el.textContent=to?to.text:text;
 }
 const ticks=store.get(key());
 for(const li of items){
  li.hidden=!applies({orgs:parseScope(li.dataset.org)},{org:form?form.org:'all',discipline:'both'});
  box(li).checked=!li.hidden&&ticks.has(li.dataset.item);
 }
 updateProgress();updateElsewhere();
}
function choose(id){
 form=chosen(id);
 history.replaceState(null,'',`${location.pathname}${formQuery(form?.id)}${location.hash}`);
 $('bt-copy-status').textContent='';
 render();
}

$('bt-choose').hidden=false;$('bt-tools').hidden=false;
$('bt-choose').addEventListener('submit',e=>e.preventDefault());
$('bt-form').addEventListener('change',e=>choose(e.target.value));
$('bt-elsewhere-open').addEventListener('click',()=>{choose(store.last);$('bt-form').focus();});
for(const li of items)box(li).addEventListener('change',()=>{
 store.set(key(),shown().filter(x=>box(x).checked).map(x=>x.dataset.item));
 updateProgress();updateElsewhere();
});
$('bt-reset').addEventListener('click',()=>{
 if(!confirm(`Clear your checkmarks for ${label()}? Checkmarks for other forms stay.`))return;
 store.set(key(),[]);render();
});
$('bt-print').addEventListener('click',()=>window.print());
$('bt-copy').addEventListener('click',async()=>{
 const url=`${location.origin}${location.pathname}${formQuery(form?.id)}#bt-plan`;
 try{await navigator.clipboard.writeText(url);$('bt-copy-status').textContent=`Link copied. It opens the plan for ${label()}; checkmarks are not shared.`;}
 catch{$('bt-copy-status').textContent=`Copy this link: ${url}`;}
});
window.addEventListener('popstate',()=>{form=chosen(formFromSearch(location.search,ids));render();});
// Another tab changed ticks: take them, but keep any that this tab has not stored yet.
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null){store.external(e.key===null?null:e.newValue);render();}});
render();
