import {mountLessonLearning} from '../lib/learning-ui.js';
import {mountLessonHelp} from '../lib/lesson-help-ui.js';
import {LessonTimeline,replayWindow} from '../animation/lesson-timeline.js';
import {framingInSlices,directionName} from '../animation/camera-rig.js';
import {officialLabel,poseDescription,poseUrl,poseLinkProblemText,handlePlayerKey,timelineKeyStep,createPoseHistory,createLifecyclePause,copyText,copyStatusText,sharePose} from '../lib/lesson-nav.js';
import {h,replaceChildren} from '../lib/dom.js';
import {loadJSON} from '../lib/data.js';
import {narratedMotion,narrationProblem} from '../animation/narrated-motion.js';
import {turnFact} from '../lib/technique-facts.js';
import {createLessonAudio,tickClock} from '../lib/lesson-audio.js';
import {nameLine} from '../lib/move-names.js';
import {createScreenLock} from '../lib/screen-lock.js';
import {movesOf,moveAt,moveName,moveWindow,moveDone,practicePart} from '../lib/practice.js';
import {createPlayerSettings} from '../lib/player-settings.js';
import {sayLost,sayNoFloor} from '../lib/lost-files.js';
import {cameraKeyAction,applyCameraAction,BUTTON_ACTIONS} from '../animation/camera-input.js';
export async function mountLesson({POSES,LESSON,MOTION}){
let narration=null;
try{narration=await loadJSON(`/data/narration/${LESSON.id}.json`,{timeoutMs:6000,validate:data=>narrationProblem(data,MOTION,LESSON.id)});MOTION=narratedMotion(MOTION,narration,LESSON.id);}catch{/* The visual study aid remains usable when recorded voice is unavailable. */}
const {DURATION}=MOTION,lessonPath=`/${LESSON.id}.html`;
const $=id=>document.getElementById(id),canvas=$('lesson-canvas'),player=new LessonTimeline(MOTION);
let raf=null,lastNow=0,view=null;
const voiceButton=$('voice-toggle'),audio=$('lesson-audio'),effectsButton=$('effects-toggle'),effectsAudio=$('lesson-effects');
const settings=createPlayerSettings(),kept=settings.read();   // how the visitor practiced last time
let voiceOn=kept.voice!==false;
player.setRate(kept.speed??1);
// The sound waits for the performer. Its two files are ten times her size: on a slow phone they took two thirds of the line while she
// was still loading, and Play (which waits for her) was there after 15 seconds instead of 7.
let soundAsked=false,effectsAsked=false;
function loadSound(){
 if(soundAsked)return;soundAsked=true;
 if(narration){audio.src=narration.audioSrc;audio.load();}
}
/* The effects are a file of up to 870 KB for a few short sounds: it is fetched when the form plays, not for somebody who only reads or steps
   through the poses. The voice leads, so nothing waits for them. */
function loadEffects(){
 if(effectsAsked||!effects.enabled||!sounding())return;effectsAsked=true;
 effectsAudio.src=narration.effectsSrc;effectsAudio.volume=.65;effectsAudio.load();
}
const effects=createLessonAudio(narration?.effectsSrc?effectsAudio:null,{onInterrupt(){player.pause();},onOutsidePlay(){if(!player.playing)togglePlayback();},onFail(){effectsButton.textContent='No effects';effectsButton.disabled=true;effectsButton.setAttribute('aria-pressed','false');requestFrame();}});
effectsButton.disabled=!narration?.effectsSrc;
function setEffects(on){effects.setEnabled(on);effectsButton.textContent=on?'Effects on':'Effects off';effectsButton.setAttribute('aria-pressed',String(on));}
if(narration?.effectsSrc)setEffects(kept.effects!==false);else{effectsButton.textContent='No effects';effectsButton.setAttribute('aria-pressed','false');}
const voice=createLessonAudio(narration?audio:null,{onInterrupt(){player.pause();},onOutsidePlay(){if(!player.playing)togglePlayback();},onFail(){endQuiet();voiceButton.textContent='No voice';voiceButton.disabled=true;voiceButton.setAttribute('aria-pressed','false');$('voice-status').textContent='Voice could not load. The animation and captions remain available.';requestFrame();}});
voice.setEnabled(voiceOn);
voiceButton.disabled=!narration;
voiceButton.textContent=narration?(voiceOn?'Voice on':'Voice off'):'No voice';
voiceButton.setAttribute('aria-pressed',String(!!narration&&voiceOn));
let replaySelection=false;
const sounding=()=>player.playing&&!player.resting;
function requestFrame(){if(raf===null)raf=requestAnimationFrame(tick);}
function tick(now){
 const since=lastNow?now-lastNow:0;
 raf=null;lastNow=tickClock({now,lastNow,player,voice,effects});
 waited=player.playing&&voice.waiting?waited+Math.min(250,since):0;sayWaiting(waited>=1000);
 if(sounding()&&!voice.enabled&&MOTION.skipWait){const on=MOTION.skipWait(player.time);if(on>player.time)player.advance((on-player.time)/player.rate);}   // no voice, no waiting for it
 view?.draw(player.time);if(player.playing)requestFrame();else lastNow=0;}
/* The voice leads the clock, so the figure stands still until the voice has arrived. After a second of that a line over the view says
   so and offers to go on without it. The time is added up frame by frame: one long frame on a slow phone is not a slow connection. */
let waited=0;
function sayWaiting(on){
 const note=$('voice-waiting');if(note.hidden===!on)return;
 if(!on)handFocus(note);
 note.hidden=!on;$('voice-status').textContent=on?'Loading the voice. You can go on without it.':voice.available?'':$('voice-status').textContent;
}
function setVoice(on){voiceOn=on;voice.setEnabled(on);voiceButton.textContent=on?'Voice on':'Voice off';voiceButton.setAttribute('aria-pressed',String(on));voice.update({time:player.time,playing:sounding(),rate:player.rate});endQuiet();requestFrame();}
/* A voice that is off from the last visit: a line over the view says so, before Play and until the next pose, so that nobody takes the
   sound for broken. It never covers a pose that somebody has chosen to look at. */
let quiet=!!narration&&!voiceOn;
function sayQuiet(){
 const note=$('voice-off'),on=quiet&&viewReady&&!canvas.hidden&&(player.playing||!startDismissed);if(note.hidden===!on)return;
 if(!on)handFocus(note);
 note.hidden=!on;if(on)$('voice-status').textContent='The voice is off, as last time.';
}
function endQuiet(){if(quiet){quiet=false;sayQuiet();$('voice-status').textContent='';}}
/* What lies over the view goes away by itself: if the keyboard is on it, it goes on to Play/Pause, right below the view. */
function handFocus(box){if(box.contains(document.activeElement))$('btn-play').focus({preventScroll:true});}
function settleCanvas(){view?.draw(player.time);}
/* ── first play: a large "Play lesson" button over the viewer, offered only once the character is ready.
   It runs the same toggle as the bar's Play. It goes away for good once playback first starts (by any
   control or key), or once the learner picks a pose or a moment themselves (pose, frame or time controls, or
   a link to a pose after the first), so a pose being studied is never covered. The first, idle pose keeps it,
   including a saved study position restored on arrival. Only the button takes pointer events.
   On a 3D failure it is never offered: the view never reports ready. (Clean-main port: the repair-era showAnimationUnavailable() is not on main.) ── */
const startOverlay=$('lesson-start'),startButton=$('btn-start');
const INSPECT_CAUSES=new Set(['select','next','prev','first','last','seek','frame']);
let startDismissed=false,viewReady=false;
function offerStart(){if(startOverlay)startOverlay.hidden=startDismissed||!viewReady||!!startButton?.disabled;}
function dismissStart(){
 if(startDismissed)return;startDismissed=true;if(!startOverlay)return;
 handFocus(startOverlay);startOverlay.hidden=true;
}
// The bar's Play and Replay wait for the performer (on a slow connection the voice ran on over an empty view); if the 3D view can't
// load, the voice and the captions still play.
function playable(yes){if(yes)loadSound();for(const id of ['btn-play','btn-replay-move'])$(id).disabled=!yes;}
/* The 3D library is half of what a lesson downloads. While it is on its way the page gets everything else ready: the list, the
   captions and the controls, and the camera's framing, which looks at every pose of the lesson and took a second on a slow phone
   once the library was there. */
async function showPerformer(){
 const library=import('../animation/lesson-view.js');library.catch(()=>{});
 const framing=await framingInSlices(MOTION.poseAtTime,DURATION);
 let made;try{made=await library;}catch{noPerformer({lost:true});return;}
 try{view=made.createLessonView(canvas,{motion:MOTION,side:kept.side,framing,requestFrame,onCamera:cameraChanged,onReady:performerReady,onError:noPerformer});}catch{noPerformer();return;}
 if(view.ready&&!viewReady)performerReady();   // a figure that was there at once
}
function performerReady(){$('character-loading').hidden=true;viewReady=true;playable(true);offerStart();sayQuiet();}
function noPerformer(reason){
 // Its files did not arrive: a reload helps, and the loading line says so. Anything else is a browser that can't show 3D.
 if(reason?.lost)sayLost($('character-loading'),'The performer did not download. You can still read every pose below.');else{$('character-loading').hidden=true;$('lesson-fallback').hidden=false;}
 playable(true);canvas.hidden=true;$('player-region').classList.add('no-view');sayQuiet();cameraControls().forEach(control=>{control.disabled=true;});if(startButton)startButton.disabled=true;if(startOverlay)startOverlay.hidden=true;
}   // (clean-main port of the Play change to animation-unavailable.js: never offer "Play lesson" for an animation that can't play)
/* ── camera: focus buttons, camera buttons and keys; announced once it settles ── */
function cameraControls(){return document.querySelectorAll('[data-lesson-focus],[data-camera]');}
let cameraNote=null;
function cameraChanged(state,reason){
 document.querySelectorAll('[data-lesson-focus]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lessonFocus===state.focus)));
 if(reason==='drag')return;
 const side=directionName(state.azimuth);if(side!==(kept.side??'front-left')){kept.side=side;settings.keep('side',side);}
 clearTimeout(cameraNote);cameraNote=setTimeout(()=>{const el=$('camera-status');if(el&&view?.camera)el.textContent=view.camera.rig.label();},350);
}
function cameraAction(action){const cam=view?.camera;if(!cam||!applyCameraAction(cam.rig,action))return false;cam.changed('action');return true;}
let studyScroll=0;
/* In Study view the voice button stands with the others: on the small picture of a phone it would lie over “Play lesson”. */
function setStudy(on){if(on)studyScroll=scrollY;document.body.classList.toggle('lesson-study',on);if(on)effectsButton.before(voiceButton);else canvas.after(voiceButton);$('study-view').setAttribute('aria-pressed',String(on));$('study-view').textContent=on?'Exit study view':'Study view';if(!on)window.scrollTo({top:studyScroll,behavior:'instant'});requestFrame();}
/* ── status line: deep-link problems and copy results ── */
let status = { kind: null, pose: null };
function setStatus(text, kind = null, pose = null) {
  $('player-status').textContent = text;
  status = { kind: text ? kind : null, pose };
  if (kind !== 'copy-failed') $('copy-fallback').hidden = true;
}
const MANUAL_CAUSES = new Set(['next', 'prev', 'first', 'last', 'select', 'play', 'advance', 'seek', 'frame']);

/* When the lesson has played to its end, a link in the corner of the view leads to the next form. Anything done after that takes it away.
   Without the performer the view holds a message instead, and the link would cover it: the same links are at the end of the page. */
function offerNext(on){
 const link=$('lesson-offer');if(link.hidden===!on)return;
 if(!on)handFocus(link);
 link.hidden=!on;
}
/* The map of the floor (js/lib/floor-view.js) is loaded and drawn when it is first opened, so it costs the start of the lesson nothing. */
const floorBox=$('lesson-floor');
let floor=null,floorAsked=false;
function openFloor(){
 if(!floorBox.open||floorAsked)return;floorAsked=true;
 import('../lib/floor-view.js').then(({createFloorView})=>{
  floor=createFloorView({poses:POSES,plans:MOTION.referencePlans,id:LESSON.id,name:lessonTitle(),onPick:index=>choose(()=>player.select(index))});
  replaceChildren($('lesson-floor-map'),...floor.nodes);floor.mark(player.index);
 }).catch(()=>{floorAsked=false;sayNoFloor();});
}
const screenLock=createScreenLock();   // the phone's screen stays on while a lesson plays
/* The words of a pose are a live region while the lesson stands still: writing the same words again would have them read out again. */
function put(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text;}
/** The Korean name of a pose, and the ITF's word for it: the same in the player and in the list. */
const namesOf=pose=>nameLine(pose).map(({text,lang})=>h('span',{lang},text));
/* ── practice: play on, stop after each move, or repeat the move (js/lib/practice.js) ──
   The choice holds for this visit only: a player that repeats without being asked would look broken. */
const moves=movesOf(POSES),sounds={cues:narration?.cues||[],effects:narration?.effects||[]};
let practice='on',chosen=false;   // chosen: the pose was picked or restored, not played to
const here=()=>({moves,motion:MOTION,sounds,index:player.index,time:player.time,chosen});
const partFrom=going=>practicePart({...here(),mode:practice,going,silent:!voice.enabled});
/** The movement that “Repeat this move” means now. In the ready position it is the first one. */
const repeated=()=>moveName(POSES,moves[Math.max(1,moveAt(moves,player.index))]);
function setPractice(mode){
 practice=mode;$('btn-play').dataset.practice=mode;
 if(player.playing&&mode!=='on')player.playPart(partFrom(true));   // the new rule holds from this moment on
 else{player.free();$('replay-status').textContent='';}
 sayPractice();requestFrame();
}
/** What Play will do next: on the button, and in the line below it. */
function sayPractice(){
 const repeat=practice==='repeat',next=practice==='step'&&!player.atEnd&&moveDone(here());
 put('play-label',player.playing?'Pause':repeat?'Repeat':next?'Next move':'Play');
 $('btn-play').setAttribute('aria-label',player.playing?'Pause':repeat?'Repeat this move':next?'Play the next move':player.atEnd&&!(practice==='step'&&chosen)?'Replay from the start':'Play');   // (a last pose that was chosen is played first)
 if(startButton){const words=repeat?'Repeat this move':'Play lesson';startButton.setAttribute('aria-label',words);startButton.querySelector('.lesson-start-label').textContent=words;}
 put('practice-note',repeat?`Repeats ${repeated()} until you stop it.`:practice==='step'?'Stops after each move. Play goes on with the next one.':'');
 $('practice-note').hidden=practice==='on';$('speed-note').hidden=practice!=='on';
 for(const [id,way] of [['btn-prev','Previous'],['btn-next','Next']])$(id).setAttribute('aria-label',`${way} ${repeat?'move':'pose'}`);
}
/* While a movement repeats, choosing another one goes on with that one. */
function choose(act){const on=practice==='repeat'&&player.playing;act();if(on)player.playPart(partFrom(false));}
/* Previous and Next: a pose; while repeating, a movement, so that nobody has to press through the poses of a combination. */
function go(way){
 if(practice!=='repeat'){player[way]();return;}
 const to=moves[moveAt(moves,player.index)+(way==='next'?1:-1)];
 if(to)choose(()=>player.select(to.first,way));
}
/* ── one render function for every state change ── */
let previousIndex=-1,previousPlaying=null;
function render({index,playing,cause,time}) {
  if(playing||INSPECT_CAUSES.has(cause)||(cause==='link'&&index>0))dismissStart();
  if(cause==='play'||cause==='move-replay')lastNow=0;   // a (re)started replay never uses an old frame's delta
  if(['select','next','prev','first','last','link'].includes(cause))replaySelection=true;
  else if(['play','seek','frame','move-replay','move-ended'].includes(cause))replaySelection=false;
  if(cause!=='rate')chosen=replaySelection||cause==='resume';
  if(quiet){if(INSPECT_CAUSES.has(cause)||(player.playing&&previousPlaying&&index!==previousIndex))endQuiet();else sayQuiet();}
  replayStatus(cause,index);
  if(cause!=='rate')offerNext(cause==='ended'&&!canvas.hidden);
  screenLock.hold(playing);
  loadEffects();voice.update({time,playing:sounding(),rate:player.rate});effects.update({time,playing:sounding(),rate:player.rate});
  if(index!==previousIndex)floor?.mark(index);
  const pose=POSES[index],label=officialLabel(pose),turn=narration?.cues[index]?.turn||turnFact(MOTION.referencePlans?.[index],MOTION.referencePlans?.[index-1]),changed=index!==previousIndex;
  canvas.setAttribute('aria-label',poseDescription(pose,index,POSES.length));
  canvas.dataset.playing=String(playing);
  $('lesson-progress').value=String(time);
  $('lesson-progress').setAttribute('aria-valuetext',`${time.toFixed(2)} of ${DURATION.toFixed(2)} seconds, pose ${index+1}: ${pose.name}`);
  $('lesson-clock').textContent=`${time.toFixed(2)} / ${DURATION.toFixed(2)} s`;
  if (changed || previousPlaying!==playing || (cause!=='tick'&&cause!=='rate')) {
    const link=$('pose-link');link.href=poseUrl(window.location.origin,index,lessonPath);link.textContent=`Link to pose ${index+1}`;
    if(status.kind==='problem'&&MANUAL_CAUSES.has(cause))setStatus('');
    if((status.kind==='copy'||status.kind==='copy-failed')&&status.pose!==index)setStatus('');
    put('move-counter',`Pose ${index+1} of ${POSES.length}${label?` · ${label}`:''}${turn?` · ${turn.side==='left'?'↶':'↷'} Turn ${turn.side} ${turn.degrees}°`:''}${slowNote(pose.desc)}`);
    put('move-name',pose.name+(pose.kihap?' — kihap':''));
    if(changed)replaceChildren($('move-korean'),...namesOf(pose));
    put('move-desc',pose.desc);
    put('voice-instruction',narration?.cues[index]?.text||'');
    document.querySelectorAll('.move-row').forEach((row,i)=>{if(i===index)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});
    const list=$('move-list'),active=list.children[index];
    if(active){const top=active.offsetTop;if(top<list.scrollTop||top+active.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=top-list.clientHeight/2+active.offsetHeight/2;}
    const play=$('btn-play');play.setAttribute('aria-pressed',String(playing));sayPractice();
    const focused=document.activeElement;
    $('btn-prev').disabled=$('btn-first').disabled=index===0;
    $('btn-next').disabled=$('btn-last').disabled=index===POSES.length-1;
    if(focused instanceof HTMLButtonElement&&focused.disabled)play.focus({preventScroll:true});
    for(const id of ['move-info','move-details'])$(id).setAttribute('aria-live',playing?'off':'polite');
  }
  previousIndex=index;previousPlaying=playing;requestFrame();
}

/* On a phone the list is far below the view, so choosing a pose there seemed to do nothing; held sideways, so are the camera buttons. If most of the view is out of sight,
   the page goes back to it; the pose's name and instruction follow just below. While half of it can be seen, nothing moves.
   It waits a moment first: the second tap of a quick double tap would land on whatever had just come under the finger. */
let returning = 0;
function showView(wait = 350) {
  clearTimeout(returning);
  returning = setTimeout(() => {
    const wrap = canvas.closest('.canvas-wrap'), box = wrap.getBoundingClientRect();
    const top = document.querySelector('.navbar')?.getBoundingClientRect().bottom || 0;
    if (Math.min(box.bottom, window.innerHeight) - Math.max(box.top, top) < box.height / 2) wrap.parentNode.scrollIntoView({ block: 'start' });   // (its box: the picture itself moves along with the page)
  }, wait);
}

function buildList() {
  replaceChildren($('move-list'), ...POSES.map((pose, i) => {
    const label = officialLabel(pose);
    return h('li', {},
      h('button', { type: 'button', class: 'move-row', on: { click: () => { choose(() => player.select(i)); showView(); } } },
        h('span', { class: 'move-num', 'aria-hidden': 'true' }, pose.official ? pose.official.join('–') : (i === 0 ? 'R' : 'E')),
        h('span', { class: 'move-row-body' },
          h('span', { class: 'move-row-name' }, pose.name, pose.kihap ? h('span', { class: 'kihap-badge' }, h('span', { lang: 'ko' }, '기합'), ' kihap') : null,
            h('span', { class: 'sr-only' }, label ? `, ${label}` : '')),
          h('span', { class: 'move-row-kr' }, namesOf(pose))),
        h('span', { class: 'move-row-dir', 'aria-hidden': 'true' }, pose.dir+'\uFE0E')));   // (as text: an iPhone draws some of these arrows as blue pictures)
  }));
}

const poseHistory = createPoseHistory({
  win: window,
  path: lessonPath,
  player,
  count: POSES.length,
  onProblem: (problem) => {
    if (problem) setStatus(poseLinkProblemText(problem, POSES.length), 'problem');
    else if (status.kind === 'problem') setStatus('');
  },
});
const lifecycle = createLifecyclePause({ doc: document, win: window, player, onHide: settleCanvas });
/* Replay move: the current move once, on the same clock as voice and effects, then pause on its pose. Where the player stops after each
   movement it is the whole movement, as everywhere in that mode, and while repeating it starts the movement over. */
function replayMove(){
  if($('btn-replay-move')?.disabled)return;
  if(practice==='on')player.playMove(player.index,replayWindow(MOTION,player.index,sounds));
  else if(practice==='step')player.playMove(player.index,moveWindow(MOTION,moves[moveAt(moves,player.index)],sounds));
  else{chosen=true;player.playPart(partFrom(false));}
}
/* A slow movement's pace, in the line that every view shows (the description below it may be off the screen). */
function slowNote(desc){const s=/Slow: (about \d+ seconds)/.exec(desc||'');return s?` · Slow, ${s[1]}`:'';}
function replayStatus(cause,index){
  const el=$('replay-status');if(!el)return;
  const move=()=>moveName(POSES,moves[moveAt(moves,index)]);
  if(cause==='move-replay')el.textContent=practice==='step'?`Replaying ${move()}.`:`Replaying pose ${index+1}: ${POSES[index].name}.`;
  else if(cause==='move-ended')el.textContent=practice==='step'?`Stopped after ${move()}: ${POSES[index].name}. Play goes on with the next move.`:`Paused on pose ${index+1}: ${POSES[index].name}.`;
  else if(cause==='play'&&practice==='repeat')el.textContent=`Repeating ${repeated()}.`;
  else if(cause==='ended'){
    const [note='',name='']=[...$('lesson-offer').children].map(part=>part.textContent);   // “Next form”, “Taegeuk Yi Jang”, or “Last WT form here”, “All WT forms”
    el.textContent=canvas.hidden?'End of the form.':note.startsWith('Last')?`End of the form. This is the l${note.slice(1)}. The link on the picture leads to a${name.slice(1)}.`:`End of the form. ${note}: ${name}.`;
  }
  else if(MANUAL_CAUSES.has(cause)||(cause==='pause'&&practice==='repeat'))el.textContent='';
}
function togglePlayback(){if(!player.playing&&$('btn-play').disabled)return;if(!player.playing&&practice!=='on'){player.playPart(partFrom(false));return;}if(!player.playing&&replaySelection&&indexForReplay())player.seek(MOTION.CHAPTERS[player.index].start,'replay-move');player.toggle();}
const keyboardPlayer={prev:()=>go('prev'),next:()=>go('next'),first:()=>choose(()=>player.first()),last:()=>choose(()=>player.last()),toggle:togglePlayback,replay:replayMove};

function onRegionKey(e) {
  const camera=cameraKeyAction(e);
  if(camera&&cameraAction(camera)){e.preventDefault();return;}
  const along=timelineKeyStep(e);
  if(along!==null){e.preventDefault();choose(()=>player.seek(Math.max(0,Math.min(DURATION,player.time+along))));return;}
  const native=['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||e.target?.isContentEditable;
  if(!native&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();if(e.shiftKey)go(e.key==='ArrowLeft'?'prev':'next');else player.step(e.key==='ArrowLeft'?-1:1);return;
  }
  handlePlayerKey(e,e.currentTarget,keyboardPlayer);
}

function onPoseLinkClick(e) {
  // Let modified clicks (new tab/window, download) behave natively.
  if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const index = player.index;
  poseHistory.push(index);
  setStatus(`This page’s address now links to pose ${index + 1}.`, 'copy', index);
}

let copying = false;
async function onCopyClick() {
  if (copying) return;
  copying = true;
  const index = player.index;
  const url = poseUrl(window.location.origin, index, lessonPath);
  try {
    const result = await copyText(url, { clipboard: navigator.clipboard });
    if (player.index !== index) return; // pose changed while copying; nothing to report
    setStatus(copyStatusText(result, index + 1), result.ok ? 'copy' : 'copy-failed', index);
    if (!result.ok) {
      const field = $('pose-url');
      field.value = url;
      $('copy-fallback').hidden = false;
      field.focus();
      field.select();
    }
  } finally {
    copying = false;
  }
}

/* The phone's own share sheet, where the browser has one: the lesson, the move and the link, for a message to a friend or a class. */
async function onShareClick() {
  const index = player.index;
  const result = await sharePose({ title: lessonTitle(), pose: POSES[index], index, url: poseUrl(window.location.origin, index, lessonPath) }, navigator);
  if (result === 'failed') onCopyClick();   // the link can still be copied
}

function init() {
  buildList();

  $('lesson-progress').max = String(DURATION);
  player.subscribe(render);
  $('btn-play').addEventListener('click',togglePlayback);
  startButton?.addEventListener('click',()=>{if(!player.playing)togglePlayback();});   // only ever starts playback
  $('btn-replay-move')?.addEventListener('click',()=>{replayMove();showView();});   // in a low window the button may stand on the screen without the picture
  $('btn-next').addEventListener('click', () => go('next'));
  $('btn-prev').addEventListener('click', () => go('prev'));
  $('btn-first').addEventListener('click', () => { choose(() => player.first()); showView(); });
  $('btn-last').addEventListener('click', () => { choose(() => player.last()); showView(); });
  let dragged = false;   // the slider pauses while it is moved; let go, a repeating movement goes on from there
  // A finger that scrolls the page may set off from the slider, which jumps to it at once. Then the browser takes the finger over
  // (pointercancel), and the lesson goes back to where it was.
  let touched = null;
  $('lesson-progress').addEventListener('pointerdown', (e) => { touched = e.pointerType === 'touch' ? { time: player.time, playing: player.playing } : null; });
  $('lesson-progress').addEventListener('pointercancel', () => { if (!touched) return; const { time, playing } = touched; touched = null; dragged = false; player.seek(time); if (playing) togglePlayback(); });
  $('lesson-progress').addEventListener('input', (e) => { dragged ||= practice === 'repeat' && player.playing; player.seek(Number(e.target.value)); });
  $('lesson-progress').addEventListener('change', () => { if (dragged && !player.playing && practice === 'repeat') player.playPart(partFrom(false)); dragged = false; });
  const speed = $('speed'), usual = [...speed.options].find((o) => o.defaultSelected);
  if (usual && speed.value !== usual.value && Number(speed.value) > 0) { player.setRate(Number(speed.value)); settings.keep('speed', player.rate); }   // chosen before this script had arrived
  speed.value = String(player.rate);
  speed.addEventListener('change', (e) => { player.setRate(Number(e.target.value)); settings.keep('speed', player.rate); });
  $('practice').addEventListener('change', (e) => setPractice(e.target.value));
  $('player-region').addEventListener('keydown', onRegionKey);
  $('frame-prev').addEventListener('click',()=>{player.step(-1);showView(1500);});   // pressed several times in a row
  $('frame-next').addEventListener('click',()=>{player.step(1);showView(1500);});
  document.querySelectorAll('[data-lesson-focus]').forEach(button=>button.addEventListener('click',()=>{cameraAction({type:'focus',focus:button.dataset.lessonFocus});showView();}));
  document.querySelectorAll('[data-camera]').forEach(button=>button.addEventListener('click',()=>{cameraAction(BUTTON_ACTIONS[button.dataset.camera]);showView(['reset','behind'].includes(button.dataset.camera)?350:1500);}));   // an arrow is pressed several times: the page stays with it until the last press
  floorBox.addEventListener('toggle',openFloor);openFloor();   // (it may have been opened before this script had arrived)
  $('study-view').addEventListener('click',()=>setStudy(!document.body.classList.contains('lesson-study')));
  effectsButton.addEventListener('click',()=>{setEffects(!effects.enabled);settings.keep('effects',effects.enabled);loadEffects();effects.update({time:player.time,playing:sounding(),rate:player.rate});requestFrame();});
  voiceButton.addEventListener('click',()=>{setVoice(!voice.enabled);settings.keep('voice',voice.enabled);});
  $('btn-voice-on').addEventListener('click',()=>{setVoice(true);settings.keep('voice',true);});
  $('btn-without-voice').addEventListener('click',()=>setVoice(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('lesson-study')){setStudy(false);$('study-view').focus();}});
  $('pose-link').addEventListener('click', onPoseLinkClick);
  $('btn-copy-link').addEventListener('click', onCopyClick);
  $('btn-share-pose').hidden = typeof navigator.share !== 'function';
  $('btn-share-pose').addEventListener('click', onShareClick);
  render({ index:0,from:0,playing:false,cause:'init',time:0 });
  poseHistory.start(); // applies ?pose=N (paused) and listens for back/forward
  mountLessonLearning({id:LESSON.id,title:LESSON.title||document.querySelector('h1').textContent,count:POSES.length,player});
  mountLessonHelp({id:LESSON.id,title:lessonTitle(),count:POSES.length,player,poseName:i=>POSES[i]?.name||''});
  lifecycle.start();
  viewReady||=!!view?.ready;playable(viewReady||canvas.hidden);offerStart();   // (also covers a character that was ready before the page finished wiring up)
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)player.pause();});
  // A browser that keeps the page for Back does not go on with a sound that was still on its way when the page was left: ask for it again.
  window.addEventListener('pageshow',e=>{if(e.persisted&&soundAsked)for(const sound of [audio,effectsAudio])if(sound.src&&sound.readyState===0)sound.load();});
}

init();
showPerformer();

function lessonTitle(){return LESSON.title||document.querySelector('h1')?.firstChild?.textContent?.trim()||'this lesson';}
function indexForReplay(){return !!narration&&player.index>0&&!player.atEnd;}   // (with the sound off as well: the move was skipped)
}
