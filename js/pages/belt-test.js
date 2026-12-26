/* Belt test page. It is complete without JavaScript: then the plan is for any form. With it, visitors choose their form, the links
   lead to its lesson, and the ticks stay in this browser, separately for each form. Whoever has told the belt begins with its form. With ?for=tournament it is the plan for a form before
   a tournament, with checkmarks of its own. ?org=ata, from the tournament guide, leaves out the steps of the other styles, and so does the belt. No account and no network request. */
import {parseScope,applies,storageMessage} from '../lib/tournament-guide.js';
import {h} from '../lib/dom.js';
import {STORAGE_KEY,beltNote,createPlanStore,firstForm,forTournament,formFromSearch,formQuery,ownForms,planKey,planLink,planOf,printedAddress,readOwn,styleFromSearch} from '../lib/belt-test.js';
import {beltLabel,beltOptions,beltWords} from '../lib/belt-choice.js';
import {BELTS} from '../lib/belt-list.js';
import {BELT_KEY,beltOf,createBeltStore} from '../lib/my-belt.js';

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
const store=createPlanStore(undefined,{known:new Set(steps.map(li=>li.dataset.item)),ids:[...ids,...BELTS.filter(b=>!b.forms.length).map(b=>b.id)]});
const asked=styleFromSearch(location.search);   // it stays when the form is taken back
if(asked)$('bt-form').querySelector('option').after(...[...$('bt-form').querySelectorAll('optgroup')].filter(group=>group.querySelector(`option[data-org="${asked}"]`)));
const style=()=>form?form.org:asked||known?.org||'';
const own=asked?forms.filter(f=>f.org===asked).map(f=>f.id):ids,mine=ownForms(readOwn(),own,tournament);
const belts=createBeltStore(),myBelt=()=>{const belt=belts.read();return belt&&(!asked||belt.org===asked)?belt:null;};
/* `first` is what the list begins with when nobody has chosen on this page: {id, text}. After a choice by hand the page chooses nothing any more. */
let form=null,first=null,byHand=false,known=null;   // known: the belt that this browser remembers
/** For the form of this belt there is no lesson: the steps that need one are left out. */
const noLesson=()=>!form&&Boolean(known?.later.length)&&!known.form;

function chosen(id){return forms.find(f=>f.id===id)||null;}
/** The belt whose own checklist this is: its form has no lesson here, so the list says the belt. */
const ofBelt=()=>noLesson()?known:null;
const key=()=>planKey(form?.id||ofBelt()?.id,tournament);
const label=()=>form?form.name:ofBelt()?beltWords(known):'any form';
const shown=()=>items.filter(li=>!li.hidden);

function updateProgress(){
 const list=shown();
 $('bt-progress').textContent=`${list.filter(li=>box(li).checked).length} of ${list.length} steps checked · ${form?form.name:ofBelt()?beltLabel(known):style()?`Any ${STYLES[style()]} form`:'Any form'}`;
 // Only when it is new: a screen reader may read a status line again each time it is written.
 const note=storageMessage(store.state);if($('bt-storage').textContent!==note)$('bt-storage').textContent=note;
}
/** Whoever comes back without the link to their plan finds the way to it: the checkmarks are kept separately for each form. */
function updateElsewhere(){
 const other=store.last,plan=other&&planOf(other),show=Boolean(other)&&other!==key()&&!store.get(key()).size&&Boolean(plan.id||!ofBelt());   // (the plan for any form is not to be had with such a belt)
 $('bt-elsewhere').hidden=!show;if(!show)return;
 const where=plan.tournament===tournament?'':plan.tournament?', for a tournament':', for a belt test';
 $('bt-elsewhere-text').textContent=plan.id?`You have checkmarks for ${chosen(plan.id)?.name||beltWords(beltOf(plan.id))}${where}.`:`You have checkmarks in the checklist for any form${where}.`;
}
/** Without a chosen form, the forms that this browser knows from a practice plan or a lesson are one press away. Nothing is chosen for the visitor: more than one person may use the browser. */
function updateMine(){
 const own=form?null:mine;$('bt-mine').hidden=!own;if(!own||$('bt-mine').childNodes.length)return;
 $('bt-mine').append(own.from,...own.forms.flatMap(id=>{
  const button=h('button',{type:'button',class:'btn btn-secondary btn-sm'},chosen(id).name);
  // The button goes away when it is pressed, so the list that it has set takes the focus.
  button.addEventListener('click',()=>{choose(id);$('bt-form').focus();});return [' ',button];}));
}
/** The form of the address. Without one, the page begins with what this browser knows; the address stays as it is, so that a link to the page opens the same for everybody. */
function begin(){
 const named=formFromSearch(location.search,ids),belt=myBelt();known=belt;if(!named&&!byHand)first=firstForm({belt,kept:readOwn()},own,tournament);
 form=chosen(named||(byHand?'':first?.id));$('bt-belt').value=belt?.id||'';isKept=true;if(!belt)sayBelt('');
}
/** What the belt changes, below its list. A screen reader reads it when it changes, so the line is never taken out of the page. */
function sayBelt(text){if($('bt-belt-note').textContent!==text)$('bt-belt-note').textContent=text;}
let isKept=true;   // whether the browser keeps the belt
const noteBelt=belt=>sayBelt(belt?beltNote(belt,id=>chosen(id).name,isKept,Boolean(form)):'');
/** The belt sets the form, and this browser remembers it for the other pages. The first line of the list takes the belt back, and the form stays.
    Each belt that was chosen before on this page keeps the form that the school uses for it: with a keyboard every arrow key is a choice. */
const schoolForms=new Map();
function chooseBelt(id){
 const before=belts.read();if(before)schoolForms.set(before.id,before.form);
 if(!id){belts.forget();known=null;sayBelt('This browser has forgotten your belt.');render();return;}
 const kept=belts.keep(id,schoolForms.get(id)||''),belt=kept?belts.read():{...beltOf(id),form:beltOf(id).forms[0]||''};
 known=belt;isKept=kept;choose(belt.form);
}
function render(){
 $('bt-form').value=form?form.id:'';
 const why=form&&first?.id===form.id?first.text:'';$('bt-why').hidden=!why;$('bt-why').textContent=why;
 $('bt-for').textContent=form?`This checklist is for ${form.name}${form.name.endsWith(')')?`, ${STYLES[form.org]}`:` (${STYLES[form.org]})`}.`:ofBelt()?`This checklist is for this belt: ${beltWords(known)}.`:style()?`This checklist is for any ${STYLES[style()]} form.`:'This checklist is for any form.';
 $('bt-address').textContent=printedAddress(form?.id,tournament,asked);
 for(const {el,kind,href,text} of links){
  const to=(style()||kind==='weeks')&&planLink(kind,form||{org:style()},forms,tournament);   // the practice plan opens for the same purpose, whatever the form
  el.setAttribute('href',to?to.href:href);
  // The link inside the text for parents keeps its words, because the sentence goes on after it.
  if(el.classList.contains('ft-source'))el.textContent=to?to.text:text;
 }
 const ticks=store.get(key());
 for(const li of items){
  li.hidden=!applies({orgs:parseScope(li.dataset.org)},{org:style()||'all',discipline:'both'})||(noLesson()&&li.hasAttribute('data-lesson'));
  box(li).checked=!li.hidden&&ticks.has(li.dataset.item);
 }
 if(known)noteBelt(known);
 $('bt-links').hidden=$('bt-none').hidden=true;$(ofBelt()?'bt-none':'bt-links').hidden=false;
 updateMine();updateProgress();updateElsewhere();
}
function choose(id){
 form=chosen(id);byHand=true;
 history.replaceState(null,'',`${location.pathname}${formQuery(form?.id,tournament,asked)}${location.hash}`);
 $('bt-copy-status').textContent='';
 render();
}

$('bt-choose').hidden=false;$('bt-tools').hidden=false;
$('bt-choose').addEventListener('submit',e=>e.preventDefault());
$('bt-form').addEventListener('change',e=>choose(e.target.value));
$('bt-belt').replaceChildren(...beltOptions('Choose your belt',asked));$('bt-belt').addEventListener('change',e=>chooseBelt(e.target.value));
$('bt-elsewhere-open').addEventListener('click',()=>{
 const plan=planOf(store.last),belt=!chosen(plan.id)&&beltOf(plan.id);
 if(belt&&plan.tournament===tournament){chooseBelt(belt.id);$('bt-belt').value=belt.id;$('bt-belt').focus();return;}
 if(belt)belts.keep(belt.id);   // the other page begins with it
 if(plan.tournament!==tournament){location.assign(`/belt-test.html${formQuery(belt?'':plan.id,plan.tournament)}#bt-plan`);return;}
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
 try{await navigator.clipboard.writeText(url);$('bt-copy-status').textContent=`Link copied. It opens the checklist for ${form?form.name:'any form'}; checkmarks are not shared.`;}
 catch{$('bt-copy-status').textContent=`Copy this link: ${url}`;}
});
window.addEventListener('popstate',()=>{const named=formFromSearch(location.search,ids);if(named||byHand)form=chosen(named);render();});   // a link inside the page comes here too: what the page began with stays
// Another tab changed ticks: take them, but keep any that this tab has not stored yet.
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null){store.external(e.key===null?null:e.newValue);render();}});
// Another belt, chosen in another tab, or on the page before Back.
window.addEventListener('storage',e=>{if(e.key===BELT_KEY){begin();render();}});
window.addEventListener('pageshow',e=>{if(e.persisted){begin();render();}});
begin();render();
// The parts above the plan are gone: go back to where the link leads.
if(tournament&&location.hash)$(location.hash.slice(1))?.scrollIntoView();
