/* Only the selected form's factual sequence is loaded. */
import {loadJSON,DataError} from '../lib/data.js';
import {sayLost,sayNoFloor} from '../lib/lost-files.js';
import {createFormMotion} from '../animation/form-motion.js';
import {loadNames,withNames} from '../lib/move-names.js';
import {mountLesson} from './lesson-player.js';
import {mountLessonHelp} from '../lib/lesson-help-ui.js';
const id=document.body.dataset.formId;
async function start(){
 try{
  if(!/^[a-z0-9-]+$/.test(id))throw new Error('Invalid lesson');
  const form=await loadJSON(`/data/lessons/${id}.json`,{validate:f=>f?.id===id&&Array.isArray(f.sequence)&&f.sequence.length&&Array.isArray(f.sources)&&f.sources.length?null:'Missing movement reference'});
  const names=loadNames(form.tradition||'wt'),MOTION=createFormMotion(form);
  await mountLesson({POSES:withNames(MOTION.POSES,await names,id),LESSON:MOTION.LESSON,MOTION});
 }catch(error){
  const loading=document.getElementById('character-loading');
  document.getElementById('lesson-canvas').hidden=true;document.getElementById('player-region').classList.add('no-view');
  if(error instanceof DataError)sayLost(loading,'Part of this lesson did not download.');
  else{loading.hidden=true;const message=document.getElementById('lesson-fallback');message.hidden=false;message.textContent='This animation could not load. Reload the page to try again, or use the movement references below.';}
  document.querySelectorAll('.lesson-controls button,.lesson-more button,.lesson-more select,#lesson-progress,#days-list button,#days-list input,#btn-copy-link,#study-view,[data-lesson-focus],[data-camera]').forEach(control=>{control.disabled=true;});
  document.getElementById('lesson-clock').textContent='Lesson unavailable';sayNoFloor();
  // Questions and published answers still work without the animation.
  mountLessonHelp({id,title:document.querySelector('h1')?.firstChild?.textContent?.trim()||'this lesson'});
 }
}
start();
