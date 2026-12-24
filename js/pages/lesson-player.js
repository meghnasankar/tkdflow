import {mountLessonLearning} from '../lib/learning-ui.js';
import {mountLessonHelp} from '../lib/lesson-help-ui.js';
import {LessonTimeline,replayWindow} from '../animation/lesson-timeline.js';
import {framingInSlices,directionName,BEHIND_HER,SIDES} from '../animation/camera-rig.js';
import {officialLabel,fullName,poseDescription,poseUrl,poseLinkProblemText,handlePlayerKey,timelineKeyStep,slideKey,createPoseHistory,createStudyHistory,createLifecyclePause,copyText,copyStatusText,sharePose} from '../lib/lesson-nav.js';
import {ofTotal,placeName} from '../lib/place-words.js';
import {h,replaceChildren} from '../lib/dom.js';
import {loadJSON} from '../lib/data.js';
import {narratedMotion,narrationProblem} from '../animation/narrated-motion.js';
import {turnFact} from '../lib/technique-facts.js';
import {createLessonAudio,tickClock} from '../lib/lesson-audio.js';
import {nameLine} from '../lib/move-names.js';
import {createScreenLock} from '../lib/screen-lock.js';
import {movesOf,moveAt,moveName,moveWindow,moveDone,practicePart,smallStep,COUNT} from '../lib/practice.js';
import {createHandsFree,createDarkScreen} from '../lib/hands-free.js';
import {createGoTo} from '../lib/go-to.js';
import {createBeep} from '../lib/count-beep.js';
import {partsOf,partAt,stretch,partQuery,linkedPart,fromHere} from '../lib/form-parts.js';
import {mountFormDays} from '../lib/form-days.js';
import {createPlayerSettings} from '../lib/player-settings.js';
import {createPoseMore} from '../lib/pose-more.js';
import {sayLost,sayNoFloor} from '../lib/lost-files.js';
import {cameraKeyAction,applyCameraAction,BUTTON_ACTIONS} from '../animation/camera-input.js';
export async function mountLesson({POSES,LESSON,MOTION}){
/** What a pose is called in a sentence: “movement 10 (kick)”, “the ready position”. */
const TOTAL=Math.max(...POSES.flatMap(pose=>pose.official||[])),placeOf=index=>placeName(officialLabel(POSES[index]),index);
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
// With the voice off (it is kept from the last visit) it is not fetched at all until it is turned on.
let soundAsked=false,effectsAsked=false;
function loadSound(){
 if(soundAsked)return;soundAsked=true;
 if(narration){audio.src=narration.audioSrc;audio.load();}
}
/* The effects are a file of up to 870 KB for a few short sounds: it is fetched when the form plays, not for somebody who only reads or steps
   through the poses. The voice leads, so nothing waits for them. */
function loadEffects(){
 if(effectsAsked||!effects.enabled||!player.playing)return;effectsAsked=true;
 effectsAudio.src=narration.effectsSrc;effectsAudio.volume=.65;effectsAudio.load();
}
const effects=createLessonAudio(narration?.effectsSrc?effectsAudio:null,{onInterrupt(){player.pause();},onOutsidePlay(){if(!player.playing)togglePlayback();},onFail(){effectsButton.textContent='No effects';effectsButton.disabled=true;effectsButton.setAttribute('aria-pressed','false');requestFrame();}});
effectsButton.disabled=!narration?.effectsSrc;
function setEffects(on){effects.setEnabled(on);effectsButton.textContent=on?'Effects: on':'Effects: off';effectsButton.setAttribute('aria-pressed',String(on));}
if(narration?.effectsSrc)setEffects(kept.effects!==false);else{effectsButton.textContent='No effects';effectsButton.setAttribute('aria-pressed','false');}
const voice=createLessonAudio(narration?audio:null,{onInterrupt(){player.pause();},onOutsidePlay(){if(!player.playing)togglePlayback();},onFail(){endQuiet();$('voice-word').textContent='No voice';voiceButton.disabled=true;voiceButton.setAttribute('aria-pressed','false');$('voice-status').textContent='Voice could not load. The animation and captions remain available.';requestFrame();}});
voice.setEnabled(voiceOn);
voiceButton.disabled=!narration;
$('voice-word').textContent=narration?(voiceOn?'Voice: on':'Voice: off'):'No voice';
voiceButton.setAttribute('aria-pressed',String(!!narration&&voiceOn));
let replaySelection=false;
const sounding=()=>player.playing&&!player.resting;
function requestFrame(){if(raf===null)raf=requestAnimationFrame(tick);}
function tick(now){
 const since=lastNow?now-lastNow:0;
 raf=null;lastNow=tickClock({now,lastNow,player,voice,effects});
 waited=player.playing&&voice.waiting?waited+Math.min(250,since):0;sayWaiting(waited>=1000);
 if(sounding()&&!voice.enabled&&MOTION.skipWait){const on=MOTION.skipWait(player.time);if(on>player.time)player.advance((on-player.time)/player.rate);}   // no voice, no waiting for it
 view?.draw(player.time);sayHandsFree();if(player.playing)requestFrame();else lastNow=0;}
/* The voice leads the clock, so the figure stands still until the voice has arrived. After a second of that a line over the view says
   so and offers to go on without it. The time is added up frame by frame: one long frame on a slow phone is not a slow connection. */
let waited=0;
function sayWaiting(on){
 const note=$('voice-waiting');if(note.hidden===!on)return;
 if(!on)handFocus(note);
 note.hidden=!on;$('voice-status').textContent=on?'Loading the voice. You can go on without it.':voice.available?'':$('voice-status').textContent;
}
function setVoice(on){voiceOn=on;if(on&&!$('btn-play').disabled)loadSound();voice.setEnabled(on);$('voice-word').textContent=on?'Voice: on':'Voice: off';voiceButton.setAttribute('aria-pressed',String(on));voice.update({time:player.time,playing:sounding(),rate:player.rate});endQuiet();requestFrame();}
/* A voice that is off from the last visit: a line over the view says so, before Play and until the next pose, so that nobody takes the
   sound for broken. It never covers a pose that somebody has chosen to look at, and it makes room for the numbers of the countdown. */
let quiet=!!narration&&!voiceOn;
function sayQuiet(){
 const note=$('voice-off'),on=quiet&&viewReady&&!canvas.hidden&&(player.playing||!startDismissed)&&player.restingAt!=='lead';if(note.hidden===!on)return;
 if(!on)handFocus(note);
 note.hidden=!on;if(on)put('voice-status','The voice is off, as last time.');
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
/** While the large button is there, or still to come, the Play below the picture is plain (the class is in the page from the start): two red buttons made people ask which one to press. */
function onePlay(){$('player-region').classList.remove('has-start');}
function dismissStart(){
 if(startDismissed)return;startDismissed=true;onePlay();if(!startOverlay)return;
 handFocus(startOverlay);startOverlay.hidden=true;
}
// The bar's Play and Replay wait for the performer (on a slow connection the voice ran on over an empty view); if the 3D view can't
// load, the voice and the captions still play.
function playable(yes){if(yes&&voiceOn)loadSound();for(const id of ['btn-play','btn-replay-move','btn-with-me','btn-play-part'])$(id).disabled=!yes;}
/* The 3D library is half of what a lesson downloads. While it is on its way the page gets everything else ready: the list, the
   captions and the controls, and the camera's framing, which looks at every pose of the lesson and took a second on a slow phone
   once the library was there. */
async function showPerformer(){
 const library=import('../animation/lesson-view.js');library.catch(()=>{});
 const framing=await framingInSlices(MOTION.poseAtTime,DURATION);
 let made;try{made=await library;}catch{noPerformer({lost:true});return;}
 try{view=made.createLessonView(canvas,{motion:MOTION,side:kept.side,framing,requestFrame,onCamera:cameraChanged,onReady:performerReady,onError:noPerformer});}catch{noPerformer();return;}
 if(view.camera)sayBehindHer(view.camera.rig.state);   // (kept from the last lesson)
 if(view.ready&&!viewReady)performerReady();   // a figure that was there at once
}
function performerReady(){$('character-loading').hidden=true;viewReady=true;playable(true);offerStart();sayQuiet();}
function noPerformer(reason){
 // Its files did not arrive: a reload helps, and the loading line says so. Anything else is a browser that can't show 3D.
 if(reason?.lost)sayLost($('character-loading'),'The performer did not download. You can still read every movement below.');else{$('character-loading').hidden=true;$('lesson-fallback').hidden=false;}
 playable(true);onePlay();canvas.hidden=true;$('player-region').classList.add('no-view');sayQuiet();cameraControls().forEach(control=>{control.disabled=true;});if(startButton)startButton.disabled=true;if(startOverlay)startOverlay.hidden=true;
}   // (clean-main port of the Play change to animation-unavailable.js: never offer "Play lesson" for an animation that can't play)
/* ── camera: focus buttons, camera buttons and keys; announced once it settles ── */
function cameraControls(){return document.querySelectorAll('[data-lesson-focus],[data-camera],#mat-behind');}
let cameraNote=null;
function sayBehindHer(state){mat.behind(!!state.behindHer);document.querySelector('[data-camera="behind-her"]')?.setAttribute('aria-pressed',String(!!state.behindHer));}
function cameraChanged(state,reason){
 document.querySelectorAll('[data-lesson-focus]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lessonFocus===state.focus)));
 sayBehindHer(state);
 if(reason==='drag')return;
 const side=state.behindHer?BEHIND_HER:directionName(state.azimuth);if(side!==(kept.side??'front-left')){kept.side=side;settings.keep('side',side);}
 clearTimeout(cameraNote);cameraNote=setTimeout(()=>{const el=$('camera-status');if(el&&view?.camera)el.textContent=view.camera.rig.label();},350);
}
function cameraAction(action){const cam=view?.camera;if(!cam||!applyCameraAction(cam.rig,action))return false;cam.changed('action');return true;}
/** “From behind” in the large view is “Always behind her”. A second press goes back to the side from before: there are no other buttons for the camera. */
let sideBefore=null;
function fromBehind(){
 const rig=view?.camera?.rig;if(!rig)return;
 if(!rig.state.behindHer){sideBefore=kept.side;cameraAction({type:'behind-her'});return;}
 rig.stand(sideBefore in SIDES?sideBefore:'front-left');view.camera.changed('action');
}
let studyScroll=0;
/* “Full screen” (Study view in this file and in the stylesheet): the player fills the window. Its button lies on the picture, in the lower corner on the
   page and in the upper one in full screen, where it leads out again. The two buttons for the sound stand with the other controls there: on the small
   picture of a phone the voice would lie over “Play lesson”. On the page the effects are under “More”. */
/** The list of the movements is a box that scrolls: its line for this pose stays in sight. In full screen the box is away, so it follows when it is back. */
function showInList(index){
 const list=$('move-list'),active=list.children[index];if(!active)return;
 const top=active.offsetTop;if(top<list.scrollTop||top+active.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=top-list.clientHeight/2+active.offsetHeight/2;
}
/* On a narrow screen the list is a low box that scrolls. A phone draws no bar beside it, so its lower edge fades while there is more, and a button opens all of it. */
function listEnd(){const list=$('move-list');list.parentNode.classList.toggle('at-end',list.scrollTop+list.clientHeight>=list.scrollHeight-8);}
function showAllMoves(on){
 const button=$('btn-all-moves');button.setAttribute('aria-expanded',String(on));$('move-list').classList.toggle('is-whole',on);
 put(button,on?'Show fewer movements':`Show all ${TOTAL} movements`);
 if(!on){showInList(player.index);button.scrollIntoView({block:'nearest'});}listEnd();
}
function showStudy(on){
 goTo.close();screen.light();
 if(on)studyScroll=scrollY;document.body.classList.toggle('lesson-study',on);
 if(on)$('study-sound').append(voiceButton,effectsButton);else{canvas.after(voiceButton);$('btn-replay-move').after(effectsButton);}
 $('study-word').textContent=on?'Leave full screen':'Full screen';if(!on){window.scrollTo({top:studyScroll,behavior:'instant'});showInList(player.index);}requestFrame();
}
/* Back on a phone leaves full screen, not the lesson: full screen has an entry of its own in the history of the browser (createStudyHistory). */
const inStudy=()=>document.body.classList.contains('lesson-study');
const studyHistory=createStudyHistory({win:window,isOn:inStudy,onChange:on=>{if(on===inStudy())return;if(mat.on)mat.show(false);showStudy(on);sayHandsFree();if(!on)backToDay();}});
function setStudy(on){if(on===inStudy())return;if(on)studyHistory.enter();showStudy(on);if(!on)studyHistory.leave();}
/* ── status line: deep-link problems and copy results ── */
let status = { kind: null, pose: null };
function setStatus(text, kind = null, pose = null) {
  $('player-status').textContent = text;
  status = { kind: text ? kind : null, pose };
  if (kind !== 'copy-failed') $('copy-fallback').hidden = true;
}
const MANUAL_CAUSES = new Set(['part', 'next', 'prev', 'first', 'last', 'select', 'play', 'advance', 'seek', 'frame']);

/* When the lesson has played to its end, a link in the corner of the view leads to the next form. Anything done after that takes it away.
   Without the performer the view holds a message instead, and the link would cover it: the same links are at the end of the page. */
function offerNext(on){
 const link=$('lesson-offer');if(link.hidden===!on)return;
 if(!on)handFocus(link);
 if(on)handFocus($('mat-behind'));
 link.hidden=!on;$('btn-with-me').hidden=$('mat-behind').hidden=on;   // (they have the same corner)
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
function put(id,text){const el=typeof id==='string'?$(id):id;if(el.textContent!==text)el.textContent=text;}
/** Our own word for a movement that the ATA sheet calls something else: smaller, after the sheet's. */
const alsoName=pose=>pose.also?[' ',h('span',{class:'also-name'},`(${pose.also})`)]:null;
function putName(pose){
 const el=$('move-name'),kihap=pose.kihap?' — kihap':'';
 if(el.textContent!==fullName(pose)+kihap)replaceChildren(el,pose.name,alsoName(pose),kihap||null);
}
/** The Korean name of a pose, and the ITF's word for it: the same in the player and in the list. */
const namesOf=pose=>nameLine(pose).map(({text,lang})=>h('span',{lang},text));
/* ── practice: the whole form, a part of it (js/lib/form-parts.js), some movements or one of them again and again (js/lib/practice.js) ──
   What is practiced holds for this visit only: a player that repeats without being asked would look broken. “One move at a time” goes with
   each of them, has a switch of its own beside Play, and is kept for the next visit. */
const moves=movesOf(POSES),parts=partsOf(LESSON.id,POSES),sounds={cues:narration?.cues||[],effects:narration?.effects||[]};
let practice='on',own=null,step=kept.step===true,pause=kept.pause||0,pauseBefore=0,chosen=false;   // own: the movements somebody chose; pause: the seconds after which the next move comes by itself, or 0; chosen: the pose was picked or restored, not played to
const here=()=>({moves,motion:MOTION,sounds,index:player.index,time:player.time,chosen});
/** “Repeat the whole form”: like a part, from the ready position (without the voice there is nothing to hear in it) to the return to it. */
const whole=()=>({whole:true,words:'the whole form',from:voice.enabled?0:1,to:moves.length-1,poses:[0,POSES.length-1]});
/** The movements that are practiced, or null for the whole form and for the one movement that is on the screen. */
function area(){return practice==='all'?whole():practice==='range'?own:parts.find(part=>practice===`part-${part.n}`)??null;}
const mode=()=>step?pause?'wait':'step':practice==='on'?'on':'repeat';
/** Whether it goes on by itself after each movement, so that whoever chooses another one while it plays wants it to go on with that. */
const flows=()=>mode()==='repeat'||mode()==='wait';
/** The movement that “Repeat this move” means now. In the ready position it is the first one. */
const present=()=>Math.max(1,moveAt(moves,player.index));
const scope=()=>area()??(step&&practice==='repeat'?{from:present(),to:present()}:null);
const partFrom=going=>practicePart({...here(),mode:mode(),scope:scope(),going,silent:!voice.enabled,wait:pause});
/** What is repeated, in words: “part 2”, “movements 17 to 20”, “movement 4”. */
const practiced=()=>{const some=area();return some?some.n?`part ${some.n}`:some.words:moveName(POSES,moves[present()]);};
const inFull=()=>area()?.n?`${practiced()}, ${area().words}`:practiced();
/** Shows what is practiced in the list, in the two boxes for “from … to …” and on the time line. */
function showChoice(){
 $('practice').value=practice;
 for(const id of ['range-from','range-to']){$(id).parentNode.hidden=practice!=='range';if(own)$(id).value=String(own[id.slice(6)]);}
 const bar=$('part-bar'),some=area();bar.hidden=!some||!!some.whole;
 // “Practice the order” asks for the part that is practiced here.
 const order=[...document.querySelectorAll('.move-panel-link a')].find(a=>a.getAttribute('href').startsWith('/next-move.html'));if(order)order.setAttribute('href',`/next-move.html?form=${LESSON.id}${some?`&part=${some.whole?'all':partAt(parts,moves[some.from].first).n}`:''}`);
 if(!bar.hidden){const at=n=>(n/DURATION).toFixed(4);bar.style.setProperty('--part-from',at(moveWindow(MOTION,moves[some.from],sounds).start));bar.style.setProperty('--part-to',at(moveWindow(MOTION,moves[some.to],sounds).stop));}
}
function setPractice(value,cause='part'){
 const going=player.playing;practice=value;if(value==='range')own??=chooseMoves(fromHere(moves,POSES,player.index));
 showChoice();
 const some=area();
 // A part begins at its start: the picture shows its first movement, and what was playing goes on there.
 if(some){player.select(moves[some.from].first,cause);if(going)player.playPart(partFrom(false));}
 else holdRule();
 sayPractice();sayRest();requestFrame();
}
/** A new rule for a lesson that is playing holds from this moment on, without a jump. “One move at a time” in the rest between two rounds stops there: a move is over, and the next one waits for Play. */
function holdRule(){
 if(mode()==='step'&&player.restingAt==='start'){player.pause();player.free();$('replay-status').textContent='';return;}
 if(player.playing&&mode()!=='on')player.playPart({...partFrom(true),lead:player.lead});else{player.free();$('replay-status').textContent='';}
}
function setStep(on,keep=true){step=on;if(keep)settings.keep('step',on);holdRule();sayPractice();sayRest();requestFrame();}
/** “After each move”, under “More”: go on, wait for a press, or go on by itself after some seconds. The first of them is what the switch beside Play turns off. */
function setNext(value){if(pause)pauseBefore=pause;if(value!=='on'){pause=Number(value);settings.keep('pause',pause);}setStep(value!=='on');}
/* ── hands-free (js/lib/hands-free.js): a countdown before Play, a pause after each movement, and a view that can be read from the mat ── */
const mat=createHandsFree({region:$('player-region'),picture:canvas.parentNode,controls:$('btn-play').parentNode,onPress:()=>togglePlayback(),onClose:()=>closeMat(),onPace:()=>setPace(),onBehind:()=>fromBehind()}),beep=createBeep(),
 screen=createDarkScreen({onDark(){player.pause();}});
/** Whoever practices without touching the phone also needs the time to get into place, unless the countdown was turned off. */
const counts=()=>kept.count??mode()==='wait';
function setCount(on){kept.count=on;settings.keep('count',on);sayPractice();}
/** Play, pressed by the learner. The press is also the moment in which a browser allows the sounds that begin after the countdown. */
function begin(part){
 if(mode()==='wait')openMat();
 if(!counts())player.playPart(part);
 else{player.playPart({...part,lead:COUNT});for(const sound of [voice,effects])sound.allow();if(voice.enabled)beep.allow();}
 if(mat.on&&!$('player-region').contains(document.activeElement))$('btn-play').focus({preventScroll:true});   // (“Practice this part” is behind the large view now)
}
/* “Do it with me”: hands-free at once, with the pause that was chosen last. It is the choice under “More”, made and started with one press; that choice
   shows it. Whoever has chosen “Wait for me” there, or “One move at a time”, keeps that: a class at the instructor's own pace, with a press for each move.
   It holds for this visit: whoever tried it once finds “Play lesson” as it was in the next lesson. */
const USUAL_PAUSE=4;
function doItWithMe(){
 if(mode()==='wait'&&player.playing)openMat();
 else{player.pause();if(!step){pause||=USUAL_PAUSE;setStep(true,false);}openMat();begin(partFrom(false));}
 if(mat.on)$('btn-play').focus({preventScroll:true});   // the large view hides the button that was pressed: without this the space bar would do nothing
}
/** “Wait for me” in the large view: she waits for a press after each move, or goes on by herself after the pause that was there before. If she stands waiting, she goes on at once. */
function setPace(){
 const waiting=!pause&&!player.playing&&moveDone(here())&&!player.atEnd;
 if(pause){pauseBefore=pause;pause=0;}else pause=pauseBefore||kept.pause||USUAL_PAUSE;
 setStep(true,false);if(waiting)togglePlayback();
}
let fromPage=false;   // the large view was opened from the page, not from full screen
let wasLarge=false;   // in this visit
function openMat(){if(mat.on)return;wasLarge=true;fromPage=!inStudy();if(fromPage)setStudy(true);mat.show(true,fromPage);}
function closeMat(){const inside=$('player-region').contains(document.activeElement);mat.show(false);if(fromPage){player.pause();setStudy(false);if(!day)showView(true,0);}sayHandsFree();requestFrame();if(inside)$('btn-play').focus({preventScroll:true});backToDay();}   // (it may have been opened from the list of poses, far below the player)
/* A day of “Learn it part by part” is checked off after it: the large view goes back to the button of that day, not to the player far above it. */
let day=null;
function backToDay(){
 if(!day)return;const button=day;day=null;player.pause();
 button.focus({preventScroll:true});button.scrollIntoView({block:'center',behavior:'instant'});
}
/** On every frame: the number of the countdown, with its beep, and how much of the pause is left. */
function sayHandsFree(){
 const at=player.playing?player.restingAt:null;
 if(mat.count(at==='lead'?Math.ceil(player.lead):null)&&voice.enabled)beep.beep();
 mat.left(at&&at!=='lead'?player.restLeft:0);
 const own=step&&!pause;   // “Wait for me”: its words stand below the picture, because she waits after every move and her feet are to be seen
 mat.wait(player.playing||own?'':player.atEnd&&!chosen?'The end. Press the picture to begin again.':'Paused. Press the picture to go on.');
 mat.pace(own,!own||player.playing?'':player.atEnd&&!chosen&&!scope()?'The end. Press to begin again.':moveDone(here())?scope()&&moveAt(moves,player.index)===scope().to?`Press for ${practiced()} again`:'Press for the next move':chosen?'Press to see this move':'Paused. Press to go on.');
}
const chooseMoves=({from,to})=>stretch(POSES,moves,from,to);
function setRange(end){
 const from=Number($('range-from').value),to=Number($('range-to').value);
 own=chooseMoves(from<=to?{from,to}:end==='from'?{from,to:from}:{from:to,to});setPractice('range');
}
/* Whoever looks at a pose outside the part goes on with the part it belongs to; outside the movements somebody chose, with the whole form. */
function follow(index){
 const some=area();if(!some)return;
 const [first,last]=some.poses??[moves[some.from].first,moves[some.to].last];if(index>=first&&index<=last)return;
 practice=some.n?`part-${partAt(parts,index).n}`:'on';showChoice();
}
/** “Practice this part”, in the list of poses and in the plan: it plays at once, and the page goes to the player. */
function practiceNow(value,button=null){
 const [,from,to]=/^moves-(\d+)-(\d+)$/.exec(value)||[];
 if(from)own=linkedPart(partQuery({first:from,last:to}),{parts,poses:POSES}).range,own=chooseMoves(own);
 player.pause();if(value==='on')player.select(0,'part');
 setPractice(from?'range':value);if(step&&wasLarge&&!$('btn-play').disabled)openMat();   // at her own pace too, for whoever chose “Wait for me” there
 if(!$('btn-play').disabled)begin(practice==='on'&&!step?{start:0}:partFrom(false));
 day=mat.on?button:null;showView(true);
}
/** A link to a part (js/lib/form-parts.js) chooses it; the page then stands at its first pose. Without one, a link to a part that was open before is over. */
let byLink=false;
function partOfLink(search){
 const link=linkedPart(search,{parts,poses:POSES});
 if(link?.problem)setStatus(link.problem,'problem');
 if(!link||link.problem){if(byLink){byLink=false;practice='on';showChoice();}return null;}
 byLink=true;if(link.range)own=chooseMoves(link.range);practice=link.part?`part-${link.part.n}`:'range';showChoice();
 return moves[area().from].first;
}
/** What Play will do next: on the button, and in the line below it. */
function sayPractice(){
 const some=area(),repeat=mode()==='repeat',waits=mode()==='wait',one=repeat&&!some,done=step&&moveDone(here()),again=done&&!!scope()&&moveAt(moves,player.index)===scope().to,next=done&&!again&&!player.atEnd;
 put('play-label',player.playing?'Pause':one?'Repeat':again?'Again':next?'Next move':'Play');
 $('btn-play').setAttribute('aria-label',player.playing?'Pause':one?'Repeat this move':again?`Play ${practiced()} again`:next?'Play the next move':some?`Play ${practiced()}`:player.atEnd&&!(step&&chosen)?'Replay from the start':'Play');   // (a last pose that was chosen is played first)
 if(startButton){const back=practice==='on'&&chosen&&player.index>0&&!!POSES[player.index].official,words=some?`Play ${practiced()}`:one?'Repeat this move':back?`Go on from ${moveName(POSES,moves[moveAt(moves,player.index)])}`:'Play lesson';   // (back: the lesson opened where it was left; “Play lesson” would sound like the beginning)
  startOverlay.classList.toggle('is-back',back||!!some);startButton.setAttribute('aria-label',words);startButton.querySelector('.lesson-start-label').textContent=words;}
 put('practice-note',waits?`Waits ${pause} seconds after each move, then goes on by itself.${scope()?` Repeats ${inFull()}${some?.n?',':''} until you stop it.`:''}`:repeat?`Repeats ${inFull()}${area()?.n?',':''} until you stop it.`:!step?'':practice==='repeat'||(some&&some.from===some.to)?`Plays ${practiced()} once and stops.`:some?`Stops after each move of ${practiced()}, then begins again.`:'Stops after each move. “Next move” plays the next one.');
 $('practice-note').hidden=mode()==='on';
 // The picture that stays at the top may lie over Play while somebody chooses “From … to …” far below it: what was chosen can be played right there.
 const near=$('btn-play-part');put(near.querySelector('span'),one?'Repeat this move':`Play ${practiced()}`);if(!near.hidden&&player.playing)handFocus(near);near.hidden=player.playing||practice==='on';
 $('btn-step').setAttribute('aria-checked',String(step));$('btn-step').querySelector('.step-words').textContent=step&&pause?`One move, ${pause} s pause`:'One move at a time';
 $('next-move').value=step?String(pause):'on';$('btn-count').setAttribute('aria-checked',String(counts()));
 for(const [id,way] of [['btn-prev','Previous'],['btn-next','Next']])$(id).setAttribute('aria-label',`${way} ${flows()?'move':'pose'}`);
 sayPlace();
}
/* Between two rounds of a part she stands still, then stands where it begins. Without a word that would look like a jump. */
function sayRest(){
 const some=area(),at=some&&player.playing?player.restingAt:null,note=$('part-rest');
 canvas.classList.toggle('is-back',at==='start');
 put('part-rest',at==='end'?'End. Go back to where it starts.':at==='start'?`Once more, from ${moveName(POSES,moves[some.from])}.`:'');note.hidden=!note.textContent;
 const pose=POSES[player.index],round=scope(),first=round&&moveAt(moves,player.index)===round.from;
 // On the way back the large view says where to go. What is repeated it says once in each round, with the first movement.
 if(note.hidden)mat.say(pose.official?.join('–'),pose.name,{turned:turnWords(player.index),named:pose.roman,again:first?`Repeats ${some?.words??practiced()}`:''});else mat.say(null,note.textContent);
}
/* While something repeats, choosing another movement goes on with that one, or, outside the movements somebody chose, with the form from there. */
function choose(act){const on=flows()&&player.playing;act();if(on)player.playPart(partFrom(false));}
/* The list that “Movement 10 of 18” opens in full screen and in the large view, and the keys of a remote: from movement to movement. */
const goToMove=(n,cause='select')=>{const to=moves[n];if(to)choose(()=>player.select(to.first,cause));};
const goTo=createGoTo({
 entries:moves.map(({first,last},n)=>({label:POSES[first].official?.join('–')??(n?'E':'R'),name:POSES.slice(first,last+1).map(pose=>fullName(pose)).filter((name,i,all)=>name!==all[i-1]).map((name,i)=>i?name.replace(/^(Left|Right|Both) /,word=>word.toLowerCase()):name).join(', then ')})),
 current:()=>moveAt(moves,player.index),onPick:n=>{if(ownPace())playMove(n,'select');else goToMove(n);},
});
const goToLine=goTo.opener('in-study'),goToSign=goTo.opener('in-mat');$('move-counter').before(goToLine);canvas.after(goToSign);
/** The large view at the instructor's own pace: every way to go on shows the next move. */
const ownPace=()=>mat.on&&mode()==='step';
/** Shows one movement, and stops at its end. */
function playMove(n,cause='next'){
 const to=moves[n];if(!to)return;
 player.select(to.first,cause);
 const {start,stop}=moveWindow(MOTION,to,sounds);player.playPart({start,stop:n===moves.length-1?null:stop});
}
/** Page Down of a remote: a class wants to see how the next movement is done, not another picture. What repeats or goes on by itself goes on with it. */
function playNext(){
 const n=moveAt(moves,player.index),some=scope();
 if(mat.on&&ownPace()&&!some&&player.atEnd&&!chosen){togglePlayback();return;}   // “The end. Press to begin again.”
 if(flows()&&(player.playing||mat.on)){goToMove(n+1,'next');if(!player.playing&&moves[n+1])player.playPart(partFrom(false));}
 else playMove(ownPace()&&some&&n>=some.to?some.from:n+1);
}
/* Previous and Next: a pose; while something repeats or goes on by itself, a movement, so that nobody has to press through the poses of a combination. */
function go(way){
 if(ownPace()){if(way==='next')playNext();else goToMove(moveAt(moves,player.index)-1,way);return;}
 if(!flows()){player[way]();return;}
 const to=moves[moveAt(moves,player.index)+(way==='next'?1:-1)];
 if(to)choose(()=>player.select(to.first,way));
}
/* ── what the link below the player leads to: the pose, or the part that is practiced ── */
function place(){
 const index=player.index,some=area()?.whole?null:area();
 return some?{words:some.n?practiced():some.words,say:inFull(),url:poseUrl(window.location.origin,index,lessonPath,partQuery(some)),some}:{words:placeOf(index),say:`${placeOf(index)}: ${fullName(POSES[index])}`,url:poseUrl(window.location.origin,index,lessonPath)};
}
function sayPlace(){
 const {words,url,some}=place(),link=$('pose-link'),kind=some?some.n?'part':'':POSES[player.index].official?'movement':'';
 link.href=url;put('pose-link',`Link to ${words}`);put('btn-copy-link',`Copy ${kind} link`.replace('  ',' '));put('btn-share-pose',`Share this ${kind||(some?'choice':'position')}`);
}
/* “More” lies over the buttons below it, so it closes when somebody goes on to something else: with Tab, with a press outside it, or with Escape.
   (Safari gives a pressed button no focus: a focus that goes nowhere says nothing.) */
const tools=$('lesson-tools');
function closeTools(){if(!tools.open)return false;const inside=tools.contains(document.activeElement);tools.open=false;if(inside)tools.querySelector('summary').focus({preventScroll:true});return true;}
/** “Turn left 90°”, before a movement that begins with a turn. */
function turnWords(index){const turn=narration?.cues[index]?.turn||turnFact(MOTION.referencePlans?.[index],MOTION.referencePlans?.[index-1]);return turn?`Turn ${turn.side} ${turn.degrees}°`:'';}
/* ── one render function for every state change ── */
let previousIndex=-1,previousPlaying=null;
const poseMore=createPoseMore(document,{onLeave:()=>poseHistory.keep(place().url)});
function render({index,playing,cause,time}) {
  if(playing||INSPECT_CAUSES.has(cause)||(cause==='link'&&index>0))dismissStart();
  if(cause==='play'||cause==='move-replay')lastNow=0;   // a (re)started replay never uses an old frame's delta
  if(['select','next','prev','first','last','link','part','part-link'].includes(cause))replaySelection=true;
  else if(['play','seek','frame','move-replay','move-ended'].includes(cause))replaySelection=false;
  if(cause!=='rate')chosen=replaySelection||cause==='resume';
  if(!playing)follow(index);
  sayRest();
  if(quiet){if(INSPECT_CAUSES.has(cause)||(player.playing&&previousPlaying&&index!==previousIndex))endQuiet();else sayQuiet();}
  replayStatus(cause,index);
  if(cause!=='rate')offerNext(cause==='ended'&&!canvas.hidden);
  screenLock.hold(playing);
  loadEffects();voice.update({time,playing:sounding(),rate:player.rate});effects.update({time,playing:sounding(),rate:player.rate});
  if(index!==previousIndex)floor?.mark(index);
  const pose=POSES[index],label=officialLabel(pose),turn=turnWords(index),changed=index!==previousIndex;
  canvas.setAttribute('aria-label',poseDescription(pose,index));
  canvas.dataset.playing=String(playing);
  $('lesson-progress').value=String(time);
  $('lesson-progress').setAttribute('aria-valuetext',`${time.toFixed(2)} of ${DURATION.toFixed(2)} seconds, ${pose.official?`${placeOf(index)}: `:''}${pose.name}`);
  $('lesson-clock').textContent=`${time.toFixed(2)} / ${DURATION.toFixed(2)} s`;
  if (changed || previousPlaying!==playing || (cause!=='tick'&&cause!=='rate')) {
    if(status.kind==='problem'&&MANUAL_CAUSES.has(cause))setStatus('');
    if((status.kind==='copy'||status.kind==='copy-failed')&&status.pose!==place().url)setStatus('');
    put('move-counter',`${label?ofTotal(label,TOTAL):index?'End':'Ready'}${turn?` · ${turn}`:''}${slowNote(pose.desc)}`);
    put(goToLine,$('move-counter').textContent);put(goToSign,label?ofTotal(officialLabel({official:pose.official}),TOTAL):index?'End':'Ready');
    putName(pose);
    if(changed){const names=namesOf(pose),said=nodes=>nodes.map(n=>n.textContent??n).join('');if(said(names)!==said([...$('move-korean').childNodes]))replaceChildren($('move-korean'),...names);$('move-korean').classList.toggle('has-two',(pose.korean||'').includes(' · '));}   // the same name twice (Koryo 3 and 4) is said once
    if(changed)poseMore.show(index);poseMore.hold(playing);
    put('voice-instruction',narration?.cues[index]?.text||'');
    document.querySelectorAll('.move-row').forEach((row,i)=>{if(i===index)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');});
    showInList(index);
    const play=$('btn-play');play.setAttribute('aria-pressed',String(playing));sayPractice();
    const focused=document.activeElement;
    $('btn-prev').disabled=$('btn-first').disabled=index===0;
    $('btn-next').disabled=$('btn-last').disabled=index===POSES.length-1;
    if(focused instanceof HTMLButtonElement&&focused.disabled)(tools.contains(focused)?tools.querySelector('summary'):play).focus({preventScroll:true});
    for(const id of ['move-info','move-details','mat-name'])$(id).setAttribute('aria-live',playing?'off':'polite');
  }
  previousIndex=index;previousPlaying=playing;requestFrame();
}

/* On a phone the list is far below the view, so choosing a pose there seemed to do nothing; held sideways, so are the camera buttons. If most of the view is out of sight,
   the page goes back to it; the pose's name and instruction follow just below. While half of it can be seen, nothing moves.
   It waits a moment first: the second tap of a quick double tap would land on whatever had just come under the finger.
   A part that starts to play goes on and on, so there (`controls`) Pause has to be in sight too, and not behind the picture, which stays at the top while the page goes by. */
let returning = 0;
function showView(controls = false, wait = 350) {
  clearTimeout(returning);
  returning = setTimeout(() => {
    const wrap = canvas.closest('.canvas-wrap'), region = wrap.parentNode, box = wrap.getBoundingClientRect();
    const top = document.querySelector('.navbar')?.getBoundingClientRect().bottom || 0;
    const play = $('btn-play').getBoundingClientRect(), away = controls && (play.top < Math.max(top, box.bottom) || play.bottom > window.innerHeight);
    if (!away && Math.min(box.bottom, window.innerHeight) - Math.max(box.top, top) >= box.height / 2) return;
    // On a phone held sideways the picture and Pause are higher than the window: there Pause comes to the lower edge, with as much of the picture as fits above it.
    if (controls && top + play.bottom - region.getBoundingClientRect().top > window.innerHeight) $('btn-play').scrollIntoView({ block: 'end' });
    else region.scrollIntoView({ block: 'start' });   // (its box: the picture itself moves along with the page)
  }, wait);
}

function buildList() {
  const firstKihap = POSES.findIndex((pose) => pose.kihap);   // the word is explained once, where it comes first
  replaceChildren($('move-list'), ...POSES.map((pose, i) => {
    const label = officialLabel(pose), part = parts.find((p) => p.poses[0] === i), segment = pose.segment && `Segment\u00a0${pose.segment}`;   // (on a narrow phone the number does not stand alone on a line)
    return h('li', {},
      part ? h('div', { class: 'part-head' }, h('h3', {}, `${part.name}: ${part.words}${segment ? ` · ${segment}` : ''}`),
        h('button', { type: 'button', class: 'part-play', 'aria-label': `Practice part ${part.n}`, on: { click: () => practiceNow(`part-${part.n}`) } }, 'Practice this part'))
        : segment ? h('p', { class: 'move-segment' }, segment) : null,
      h('button', { type: 'button', class: 'move-row', on: { click: () => { choose(() => player.select(i)); showView(); } } },
        h('span', { class: 'move-num', 'aria-hidden': 'true' }, pose.official ? pose.official.join('–') : (i === 0 ? 'R' : 'E')),
        h('span', { class: 'move-row-body' },
          h('span', { class: 'move-row-name' }, pose.name, alsoName(pose), pose.kihap ? h('span', { class: 'kihap-badge' }, h('span', { lang: 'ko' }, '기합'), ' kihap') : null, i === firstKihap ? h('span', { class: 'kihap-meaning' }, ' (a short shout)') : null,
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
    if (problem) setStatus(poseLinkProblemText(problem), 'problem');
    else if (status.kind === 'problem') setStatus('');
  },
  elsewhere: partOfLink,
});
const lifecycle = createLifecyclePause({ doc: document, win: window, player, onHide: settleCanvas });
/* Replay move: the current move once, on the same clock as voice and effects, then pause on its pose. Where the player stops after each
   movement it is the whole movement, as everywhere in that mode, and while repeating it starts the movement over. */
function replayMove(){
  if($('btn-replay-move')?.disabled)return;
  if(mode()==='on'||(mode()==='repeat'&&area()))player.playMove(player.index,replayWindow(MOTION,player.index,sounds));   // also while a part is chosen: the button says “once”
  else if(step)player.playMove(player.index,moveWindow(MOTION,moves[moveAt(moves,player.index)],sounds));
  else{chosen=true;player.playPart(partFrom(false));}
}
/* A slow movement's pace, in the line that every view shows (the description below it may be off the screen). */
function slowNote(desc){const s=/Slow: (about \d+ seconds)/.exec(desc||'');return s?` · Slow, ${s[1]}`:'';}
function replayStatus(cause,index){
  const el=$('replay-status');if(!el)return;
  const move=()=>moveName(POSES,moves[moveAt(moves,index)]);
  if(cause==='move-replay')el.textContent=step?`Replaying ${move()}.`:`Replaying ${placeOf(index)}: ${POSES[index].name}.`;
  else if(cause==='move-ended')el.textContent=step?`Stopped after ${move()}: ${POSES[index].name}. ${scope()&&moveAt(moves,index)===scope().to?`Play begins ${practiced()} again.`:'“Next move” plays the next one.'}`:`Paused on ${placeOf(index)}: ${POSES[index].name}.`;
  else if(cause==='play'&&(flows()||player.lead))el.textContent=[mode()==='repeat'||(flows()&&scope())?`Repeating ${inFull()}.`:'',mode()==='wait'?`Waits ${pause} seconds after each move.`:'',player.lead?`Starts in ${COUNT} seconds.`:''].filter(Boolean).join(' ');
  else if(cause==='ended'){
    const [note='',name='']=[...$('lesson-offer').children].map(part=>part.textContent);   // “Next form”, “Taegeuk Yi Jang”, or “Last WT form here”, “All WT forms”
    el.textContent=canvas.hidden?'End of the form.':note.startsWith('Last')?`End of the form. This is the l${note.slice(1)}. The link on the picture leads to a${name.slice(1)}.`:`End of the form. ${note}: ${name}.`;
  }
  else if(MANUAL_CAUSES.has(cause)||(cause==='pause'&&(flows()||counts())))el.textContent='';
}
function togglePlayback(){if(!player.playing&&$('btn-play').disabled)return;if(!player.playing&&mode()!=='on'){begin(partFrom(false));return;}if(!player.playing&&replaySelection&&indexForReplay())player.seek(MOTION.CHAPTERS[player.index].start,'replay-move');if(player.playing||player.stopAt!==null)player.toggle();else begin({start:player.atEnd?0:player.time});}   // (stopAt: “Replay move” was paused, and goes on to its end)
const keyboardPlayer={prev:()=>go('prev'),next:()=>go('next'),first:()=>choose(()=>player.first()),last:()=>choose(()=>player.last()),toggle:togglePlayback,replay:replayMove};

/** A remote sends its keys to the page if no button has the focus, so the whole page listens in full screen and in the large view. */
function onSlideKey(e) {
  const way=inStudy()&&!goTo.open?slideKey(e):null;if(!way)return false;
  e.preventDefault();const page=e.key.startsWith('Page');remote||=page;
  if(way==='next'&&(page||ownPace()))playNext();else goToMove(moveAt(moves,player.index)+(way==='next'?1:-1),way);
  return true;
}
/* The key for a black screen: “.” on some remotes and B on others. B is also a key of the camera, so it counts only after the remote has shown itself with Page Up
   or Page Down. This listens before everything else: the key that makes the screen light again does nothing else. */
let remote=false;
function onDarkKey(e) {
  if(screen.on){if(['Shift','Control','Alt','Meta'].includes(e.key))return;e.preventDefault();e.stopPropagation();if(!e.repeat)screen.light();return;}   // (the key that made it dark may be held a little too long)
  if(!inStudy()||goTo.open||e.defaultPrevented||e.isComposing||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  if(e.key==='.'||(remote&&e.key.toLowerCase()==='b')){e.preventDefault();e.stopPropagation();screen.dark();}
}
function onRegionKey(e) {
  if(onSlideKey(e))return;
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
  const { words, url } = place();
  poseHistory.push(player.index, url);
  setStatus(`This page’s address now links to ${words}.`, 'copy', url);
}

/** “New in this form” links to poses of this very lesson: they are chosen as in the list, without loading the page again. */
function onNewsClick(e) {
  const link = e.target.closest('.form-news a');
  if (!link || link.classList.contains('form-news-more') || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const index = Number(new URL(link.href, window.location.href).searchParams.get('pose')) - 1;
  choose(() => player.select(index)); poseHistory.push(index); showView();
}

let copying = false;
async function onCopyClick() {
  if (copying) return;
  copying = true;
  const { words, url } = place();
  try {
    const result = await copyText(url, { clipboard: navigator.clipboard });
    if (place().url !== url) return; // pose changed while copying; nothing to report
    setStatus(copyStatusText(result, words), result.ok ? 'copy' : 'copy-failed', url);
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
  const result = await sharePose({ title: lessonTitle(), ...place() }, navigator);
  if (result === 'failed') onCopyClick();   // the link can still be copied
}

function init() {
  buildList();listEnd();

  $('lesson-progress').max = String(DURATION);
  for (const id of ['range-from', 'range-to']) {
    replaceChildren($(id), ...moves.flatMap((move, i) => (POSES[move.first].official ? [h('option', { value: String(i) }, POSES[move.first].official.join('–'))] : [])));
    $(id).addEventListener('change', () => setRange(id.slice(6)));
  }
  player.subscribe(render);
  $('btn-play').addEventListener('click',togglePlayback);
  startButton?.addEventListener('click',()=>{if(!player.playing)togglePlayback();});   // only ever starts playback
  $('btn-with-me').addEventListener('click',doItWithMe);
  $('btn-play-part').addEventListener('click',()=>{begin(partFrom(false));showView(true);});
  $('btn-replay-move')?.addEventListener('click',()=>{replayMove();showView();});   // in a low window the button may stand on the screen without the picture
  $('btn-next').addEventListener('click', () => go('next'));
  $('btn-prev').addEventListener('click', () => go('prev'));
  $('btn-first').addEventListener('click', () => { choose(() => player.first()); showView(); });
  $('btn-last').addEventListener('click', () => { choose(() => player.last()); showView(); });
  let dragged = false;   // the slider pauses while it is moved; let go, a repeating movement goes on from there
  // A finger that scrolls the page may set off from the slider, which jumps to it at once. Then the browser takes the finger over
  // (pointercancel), and the lesson goes back to where it was and goes on, without counting again: nobody has pressed Play.
  // The movements somebody chose are kept too: the jump may have led out of them.
  let touched = null;
  $('lesson-progress').addEventListener('pointerdown', (e) => { touched = e.pointerType === 'touch' ? { time: player.time, playing: player.playing, lead: player.lead, practice } : null; });
  $('lesson-progress').addEventListener('pointercancel', () => { if (!touched) return; const { time, playing, lead } = touched; practice = touched.practice; touched = null; dragged = false; showChoice(); player.seek(time); if (playing) player.playPart({ ...partFrom(true), lead }); });
  $('lesson-progress').addEventListener('input', (e) => { dragged ||= flows() && player.playing; player.seek(Number(e.target.value)); });
  $('lesson-progress').addEventListener('change', () => { if (dragged && !player.playing) player.playPart(partFrom(false)); dragged = false; });
  const speed = $('speed'), usual = [...speed.options].find((o) => o.defaultSelected);
  if (usual && speed.value !== usual.value && Number(speed.value) > 0) { player.setRate(Number(speed.value)); settings.keep('speed', player.rate); }   // chosen before this script had arrived
  speed.value = String(player.rate);
  speed.addEventListener('change', (e) => { player.setRate(Number(e.target.value)); settings.keep('speed', player.rate); });
  const early = $('practice').value;   // (chosen before this script had arrived)
  $('practice').addEventListener('change', (e) => setPractice(e.target.value));
  $('btn-step').addEventListener('click', () => setStep(!step));$('btn-step').disabled=false;
  $('next-move').addEventListener('change', (e) => setNext(e.target.value));
  $('btn-count').addEventListener('click', () => setCount(!counts()));
  for(const id of ['next-move','btn-count'])$(id).disabled=false;
  document.addEventListener('keydown',onDarkKey,{capture:true});
  $('player-region').addEventListener('keydown', onRegionKey);
  $('frame-prev').addEventListener('click',()=>{player.seek(smallStep(MOTION,player.time,-1),'frame');showView(false,1500);});   // pressed several times in a row
  $('frame-next').addEventListener('click',()=>{player.seek(smallStep(MOTION,player.time,1),'frame');showView(false,1500);});
  document.querySelectorAll('[data-lesson-focus]').forEach(button=>button.addEventListener('click',()=>{cameraAction({type:'focus',focus:button.dataset.lessonFocus});showView();}));
  document.querySelectorAll('[data-camera]').forEach(button=>button.addEventListener('click',()=>{cameraAction(BUTTON_ACTIONS[button.dataset.camera]);showView(false,['reset','behind','behind-her'].includes(button.dataset.camera)?350:1500);}));   // an arrow is pressed several times: the page stays with it until the last press
  floorBox.addEventListener('toggle',openFloor);openFloor();   // (it may have been opened before this script had arrived)
  $('study-view').addEventListener('click',()=>setStudy(!inStudy()));
  effectsButton.addEventListener('click',()=>{setEffects(!effects.enabled);settings.keep('effects',effects.enabled);loadEffects();effects.update({time:player.time,playing:sounding(),rate:player.rate});requestFrame();});
  voiceButton.addEventListener('click',()=>{setVoice(!voice.enabled);settings.keep('voice',voice.enabled);});
  $('btn-voice-on').addEventListener('click',()=>{setVoice(true);settings.keep('voice',true);});
  $('btn-without-voice').addEventListener('click',()=>setVoice(false));
  tools.addEventListener('focusout',e=>{if(e.relatedTarget&&!tools.contains(e.relatedTarget))tools.open=false;});
  document.addEventListener('click',e=>{if(!tools.contains(e.target))tools.open=false;});
  $('btn-all-moves').addEventListener('click',()=>showAllMoves($('btn-all-moves').getAttribute('aria-expanded')!=='true'));
  $('move-list').addEventListener('scroll',listEnd,{passive:true});
  document.addEventListener('keydown',e=>{if(onSlideKey(e))return;if(goTo.open){if(e.key==='Escape'){e.preventDefault();goTo.close();}return;}if(e.key==='Escape'&&closeTools())return;if(e.key==='Escape'&&mat.on){closeMat();return;}if(e.key==='Escape'&&inStudy()){setStudy(false);$('study-view').focus();}});
  $('pose-link').addEventListener('click', onPoseLinkClick);
  $('btn-copy-link').addEventListener('click', onCopyClick);
  $('about-form')?.addEventListener('click', onNewsClick);
  $('btn-share-pose').hidden = typeof navigator.share !== 'function';
  $('btn-share-pose').addEventListener('click', onShareClick);
  // Somebody presses, drags or steps (a mere scroll is none of these): from now on the whole voice is worth its data, and Play starts at once from any pose.
  for (const type of ['click', 'input', 'keydown']) document.querySelector('.lesson-layout')?.addEventListener(type, voice.expect, { capture: true });
  render({ index:0,from:0,playing:false,cause:'init',time:0 });
  studyHistory.start();
  poseHistory.start(); // applies ?pose=N or ?part=N (paused) and listens for back/forward
  if (early !== 'on' && practice === 'on') setPractice(early);
  mountFormDays({ id: LESSON.id, onPractice: practiceNow });
  mountLessonLearning({id:LESSON.id,title:lessonTitle(),count:POSES.length,player});
  mountLessonHelp({id:LESSON.id,title:lessonTitle(),count:POSES.length,player,poseName:i=>POSES[i]?.name||''});
  lifecycle.start();
  viewReady||=!!view?.ready;playable(viewReady||canvas.hidden);offerStart();   // (also covers a character that was ready before the page finished wiring up)
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)player.pause();});
  // A browser that keeps the page for Back does not go on with a sound that was still on its way when the page was left: ask for it again.
  window.addEventListener('pageshow',e=>{if(e.persisted&&soundAsked)for(const sound of [audio,effectsAudio])if(sound.src&&sound.readyState===0)sound.load();});
}

init();
showPerformer();

function lessonTitle(){return document.querySelector('h1')?.firstChild?.textContent?.trim()||'this lesson';}
function indexForReplay(){return !!narration&&player.index>0&&!player.atEnd;}   // (with the sound off as well: the move was skipped)
}
