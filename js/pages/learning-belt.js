/* The line about the belt on My learning: what this browser remembers (js/lib/my-belt.js), another belt, or none. The privacy page says that the belt can
   be forgotten here. Nobody is asked for it before pressing the button. */
import {h} from '../lib/dom.js';
import {findKey,focusTarget,keepFocus} from '../lib/focus-keep.js';
import {beltOptions,beltPage,beltWords} from '../lib/belt-choice.js';
import {BELT_KEY,createBeltStore} from '../lib/my-belt.js';

/** Fills `box`; `changed` runs after another belt was chosen here. The answer is a function that reads the belt again. */
export function showBelt(box,changed){
 const store=createBeltStore(),line=h('div',{class:'belt-line'}),said=h('p',{class:'sr-only',role:'status'});let asking=false;
 /** `more` is only heard: “Change” alone does not say what, in a list of the buttons of the page. */
 const button=(key,text,more,click)=>h('button',{type:'button',class:'text-link','data-fk':key,on:{click}},text,more&&h('span',{class:'sr-only'},more));
 const say=text=>{said.textContent=text;};
 function draw(focus){
  const belt=store.read();
  keepFocus(line,()=>line.replaceChildren(...(asking?[question(belt)]:belt?[h('p',{},'Your belt: ',h('a',{href:beltPage(belt)},beltWords(belt))),
   h('div',{class:'belt-line-ways'},button('belt:change','Change',' your belt',()=>ask(true)),button('belt:forget','Forget it',': your belt',forget))]:[button('belt:choose','Choose your belt','',()=>ask(true))])));
  if(focus)focusTarget(findKey(line,focus)||findKey(line,belt?'belt:change':'belt:choose'));   // Safari gives a pressed button no focus, and it is gone
 }
 function ask(on){asking=on;say('');draw(on?'belt:list':'belt:change');}
 function forget(){store.forget();say('This browser has forgotten your belt.');draw('belt:choose');changed();}
 function question(belt){
  const list=h('select',{id:'learning-belt-list',class:'select-input',required:true,autocomplete:'off','data-fk':'belt:list','aria-describedby':'learning-belt-help'},beltOptions('Choose a belt'));list.value=belt?.id||'';
  const help=h('p',{class:'field-help',id:'learning-belt-help',role:'status'},'The practice pages then begin with the form that is usually learned with it. Only this browser remembers your belt.');
  return h('form',{class:'belt-ask',on:{submit(event){
   event.preventDefault();
   // The same belt again keeps the form that the school uses for it.
   if(list.value!==store.read()?.id&&!store.keep(list.value)){help.className='belt-refused';help.textContent='This browser does not let us remember it.';
    help.scrollIntoView?.({block:'nearest',behavior:'instant'});return;}   // on a small phone it stands below the edge of the screen
   asking=false;say(`Your belt: ${beltWords(store.read())}.`);draw('belt:change');changed();
  }}},h('label',{for:'learning-belt-list'},'Which belt do you wear?'),list,
   h('div',{class:'belt-ask-ways'},h('button',{type:'submit',class:'btn btn-secondary btn-sm'},'Remember my belt'),button('belt:cancel','Cancel','',()=>ask(false))),help);
 }
 box.replaceChildren(line,said);draw();
 const again=()=>{if(!asking)draw();};
 // Another belt, chosen in another tab, or on the page before Back.
 window.addEventListener('storage',event=>{if(event.key===BELT_KEY){again();changed();}});
 window.addEventListener('pageshow',event=>{if(event.persisted){again();changed();}});
 return again;
}
