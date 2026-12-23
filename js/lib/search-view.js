/* The search box of the forms library and the events page, on a phone. */
import {focusTarget} from './focus-keep.js';
import {h,replaceChildren} from './dom.js';

/** The Filters button beside the box. The styles show what it controls while it is expanded; wide screens always show that, and no button. */
export function filtersButton(button){
 button?.addEventListener('click',()=>button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true')));
}

/** On a phone the opened fields stand between the box and the count. Someone who types or searches wants to see what is found, so they fold away;
 *  what was chosen stays, as labels under the count. True if the focus was in one of them and is lost now. */
function foldFields(win){
 const button=document.querySelector('.filters-toggle'),fields=button&&document.getElementById(button.getAttribute('aria-controls'));
 button?.setAttribute('aria-expanded','false');
 return Boolean(fields?.contains(document.activeElement)&&win.matchMedia?.('(max-width: 860px)')?.matches);
}

/** Write the count, if its words have changed. It is a live region: a screen reader would read the same words again (the events page
 *  draws itself anew every minute). */
export function sayCount(count,...content){
 const next=h('p',{},...content);
 if(next.textContent!==count.textContent)replaceChildren(count,[...next.childNodes]);
}

/** What can be seen of the page, in the numbers getBoundingClientRect gives: from the header down to an on-screen keyboard. Only the visual
 *  viewport leaves the keyboard out. While one is open, an iPhone counts those numbers from the part that is seen and Android from the whole
 *  window, so the page's own corner is the start for both; and the header may lie above what is seen. */
function seen(win){
 const view=win.visualViewport,height=view?view.height:win.innerHeight,top=view?view.pageTop+document.documentElement.getBoundingClientRect().top:0;
 return {top:Math.max(top,document.querySelector('.navbar')?.getBoundingClientRect().bottom||0),bottom:top+height,height};
}
function inSight(count,win){
 const {top,bottom}=count.getBoundingClientRect(),part=seen(win);
 return top>=part.top&&bottom<=part.bottom;
}

/** Puts the words of a search into its box, also as what the box holds by default. Safari resets a box with autocomplete="off" when it shows a page
 *  again after Back: without this the box would be empty beside the results of the search, and the next choice of a filter would lose the words. */
export function fillBox(box,words){
 box.defaultValue=words;
 if(box.value!==words)box.value=words;
}

/** While words are being typed: if the count is out of sight, the box moves up under the header, and the count and the first result with it.
 *  Without this, typing seems to do nothing on a small phone. The box keeps focus, and once the count is in sight nothing moves. Nothing moves
 *  either where the two do not fit above the keyboard (a phone held sideways): the words being typed come first. The move is instant: the
 *  next letter would interrupt a slow one. */
export function followTyping(count,box,win=globalThis){
 foldFields(win);
 const fits=80+count.getBoundingClientRect().bottom-box.getBoundingClientRect().top<=seen(win).height;   // 80: the box's scroll-margin-top
 if(fits&&!inSight(count,win))box.scrollIntoView({block:'start',behavior:'instant'});
}

/** After a search is submitted: on a touch screen, or where the count is out of sight, focus goes to the count (which closes the on-screen
 *  keyboard) and the box, the count and the first result are brought into view. Elsewhere nothing moves, and the words can be typed on. */
export function showCount(count,box,win=globalThis){
 if(foldFields(win)||win.matchMedia?.('(pointer: coarse)')?.matches||!inSight(count,win))focusTarget(count,{scroll:true,scrollTarget:box});
}
