import {h} from './dom.js';
import {icon} from './icons.js';
import {getLearningService,learningMessage} from './learning-service.js';
import {learningUrl,resumePose,studiedDate,daysAgo,isEarlierDay} from './learning-model.js';
import {placeOfTotal} from './saved-place.js';
import {keepFocus,setHidden} from './focus-keep.js';
import {titleOf} from './form-name.js';

/* Saving controls while a change is pending stay focusable: they are marked
   aria-disabled (styled like disabled) rather than natively disabled, because a
   disabled button cannot keep keyboard focus. Every click re-checks the LIVE
   service state, so nothing is written while a change is pending or when
   saving is not possible. Only loading/unavailable modes are natively disabled. */
const canSave=state=>['browser','account'].includes(state.mode);
export const savingBusy=state=>canSave(state)&&state.pending>0;
/** Live guard: true only when the service can accept a change right now. */
export function readyToSave(service){const live=service.snapshot();return canSave(live)&&!(live.pending>0);}
const busyAttrs=state=>({disabled:!canSave(state),'aria-disabled':savingBusy(state)?'true':null});

export function saveFormButton(form,record,state,service) {
 const saved=!!record?.saved;
 return h('button',{type:'button',class:`btn btn-secondary btn-sm save-form${saved?' is-saved':''}`,'aria-pressed':String(saved),'aria-label':`${saved?'Unsave':'Save'} ${titleOf(form)}`,'data-fk':`save:${form.id}`,'data-learning-key':`save:${form.id}`,...busyAttrs(state),
  on:{click:()=>{if(readyToSave(service))service.update(form.id,{saved:!service.get(form.id)?.saved});}}},icon('bookmark'),saved?'Saved':'Save form');
}
/** The day in plain words; the exact date is in the element for software and as a tooltip. */
export const studiedTime=(date,now=new Date())=>h('time',{datetime:date.toISOString(),title:date.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})},daysAgo(date,now));
/** "Last studied 3 days ago: movement 5 of 18", with only the parts that are known. */
function lastStudied(record){
 const date=studiedDate(record),words=record?.last_pose!=null?placeOfTotal(record.form_id,record.last_pose):'',place=words&&`: ${words}`;
 return date?['Last studied ',studiedTime(date),place]:place?[`Last studied${place}`]:null;
}
export const openLabel=record=>record.last_pose!==null?'Resume lesson':'Open lesson';
export function learningCard(form,record,state,service) {
 return h('article',{class:'learning-card','data-form':form.id},
  form.thumbnail?h('img',{src:form.thumbnail.src,width:form.thumbnail.width,height:form.thumbnail.height,alt:'',loading:'lazy',decoding:'async'}):null,
  h('div',{class:'learning-card-body'},h('p',{class:'section-label'},`${form.organization}${record.practised?' · Practiced':''}`),h('h3',{},titleOf(form)),
   h('p',{},lastStudied(record)||(record.saved?'Saved for later':'Marked as practiced')),
   h('div',{class:'learning-card-actions'},h('a',{class:'btn btn-primary btn-sm','data-fk':`open:${form.id}`,'aria-label':`${openLabel(record)}: ${titleOf(form)}`,href:learningUrl(form.id,record)},openLabel(record)),saveFormButton(form,record,state,service)),
   record.last_pose!==null||record.practised?h('button',{type:'button',class:'link-btn reset-learning','data-fk':`reset:${form.id}`,'data-learning-key':`reset:${form.id}`,...busyAttrs(state),
    on:{click:()=>{if(!readyToSave(service))return;if(confirm(`Clear your place and the practiced mark for ${titleOf(form)}? A saved form stays saved.`)&&readyToSave(service))service.update(form.id,{reset:true});}}},'Clear progress'):null));
}
export function mountLessonLearning({id,title,count,player}) {
 const service=getLearningService(),holder=h('section',{class:'lesson-learning','aria-label':'Saved form and lesson progress'}),actions=h('div',{class:'learning-card-actions'}),position=h('p'),said=h('p',{role:'status'}),status=h('p',{role:'status',class:'learning-storage-note'}),retry=h('button',{type:'button',class:'btn btn-secondary btn-sm',hidden:true,on:{click:()=>service.retry()}},'Retry saving');
 const learningLink=h('a',{href:'/learning.html',class:'text-link'},'My learning');
 holder.append(actions,position,status,said,retry,learningLink);
 // Below the player: it comes a second after the page, and what stands above it must not move then.
 // The line with a video of a person stands between the two, also for the keyboard and for a screen reader.
 const layout=document.querySelector('.lesson-layout'),card=layout.querySelector('.lesson-video')||layout.querySelector('.player-card');if(card)card.after(holder);else layout.prepend(holder);layout.classList.add('has-learning');
 let interacted=false,ready=false,generation=null,lastStored=null,storedOn='',offerAgain=false,note=null;
 const explicitPose=['pose','part','moves'].some(name=>new URLSearchParams(location.search).has(name));
 const observe=({index,cause})=>{
  if(['init','resume','link','part-link','rate','tick'].includes(cause))return;
  interacted=true;
  if(index===lastStored&&storedOn===today())return;   // the same pose on another day is studying it again
  if(service.update(id,{last_pose:index,pose_count:count})){lastStored=index;storedOn=today();}
 };
 player.subscribe(observe);
 // What a press on a practiced button did is said once, in a line of its own, when it is saved. The line then stays while the
 // mark does: clearing it on Play would move the player.
 const today=()=>new Date().toDateString(),AGAIN='Today’s date is noted. Your practiced mark stays.';
 const setPractised=(on,text)=>{
  if(!readyToSave(service)||(text===AGAIN&&note?.text===AGAIN&&note.day===today()))return;   // Enter pressed twice or held: it is noted already
  note={text,on,day:today(),earlier:isEarlierDay(studiedDate(service.get(id)))};said.textContent='';
  service.update(id,{practised:on});
 };
 service.subscribe(state=>{
  if(generation!==state.generation){if(ready){interacted=false;lastStored=null;}offerAgain=false;note=null;said.textContent='';}
  generation=state.generation;
  const record=service.get(id),saving=canSave(state),studied=studiedDate(record);
  if(lastStored!==null&&record?.last_pose!==lastStored)lastStored=null;   // changed on another page: the next use of the player is saved again
  // Once offered, the button stays although Play or a press on it makes the date today: a button that goes away would move the
  // player under the finger, and would hand a second Enter to the button that removes the mark.
  offerAgain=!!record?.practised&&(offerAgain||isEarlierDay(studied));
  // "Today's date is noted" is no longer true in a tab that is looked at again on another day.
  if(note&&(note.on!==!!record?.practised||note.day!==today())){note=null;said.textContent='';}
  // The account dates a removed mark with the day it was removed. The line above then says "today", so say why.
  else if(note&&!said.textContent&&!state.pending&&!state.error)said.textContent=note.text+(!note.on&&note.earlier&&studied&&!isEarlierDay(studied)?' The “last studied” date is now today.':'');
  keepFocus(actions,()=>actions.replaceChildren(...[saveFormButton({id,name:title},record,state,service),h('button',{
   type:'button',class:'btn btn-secondary btn-sm','data-fk':'practised','data-learning-key':'practised','aria-pressed':String(!!record?.practised),...busyAttrs(state),
   on:{click:()=>service.get(id)?.practised?setPractised(false,'Practiced mark removed.'):setPractised(true,'Marked as practiced. Today’s date is noted.')},
  },icon('check'),record?.practised?'Practiced':'Mark as practiced'),
  offerAgain?h('button',{type:'button',class:'btn btn-secondary btn-sm','data-fk':'practised-again','data-learning-key':'practised-again',...busyAttrs(state),
   on:{click:()=>setPractised(true,AGAIN)}},'I practiced it again today'):null].filter(Boolean)),
  {fallback:()=>status});
  const words=lastStudied(record);
  position.replaceChildren(...(words?[...words,'.']:['Your place is saved when you use the lesson controls.']));
  const message=learningMessage(state);if(status.textContent!==message)status.textContent=message;   // the same words written again would be read out again
  setHidden(retry,!state.error,status);   // a focused Retry hands focus to the status
  if(!ready&&saving){
   ready=true;
   const resume=resumePose(record,count);
   if(!explicitPose&&!interacted&&resume!==null)player.select(resume,'resume');
   else if(interacted&&lastStored===null){if(service.update(id,{last_pose:player.index,pose_count:count}))lastStored=player.index;}
  }
 });
 return service;
}
