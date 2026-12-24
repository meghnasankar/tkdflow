/* Recorded audio follows the lesson clock. Nothing is generated in a browser. */
export function createLessonAudio(audio,{onFail=()=>{},onInterrupt=()=>{},onOutsidePlay=()=>{},now=()=>performance.now(),timeoutMs=10000}={}){
 let enabled=true,failed=!audio,pending=false,version=0,waitingSince=null,lastSeek=null,running=false,from=null,seen=null,seenAt=0;
 function stop(){version++;pending=false;waitingSince=null;running=false;if(audio&&!audio.paused)audio.pause();}
 function fail(){if(failed)return;failed=true;enabled=false;stop();onFail();}
 /* The voice of a form is a file of 1.3 to 3.5 MB. Until the lesson is used the browser fetches only its beginning (about 0.1 MB), so that somebody
    who only reads does not pay for the rest; the first press of Play waits a few hundredths of a second longer for it. Safari does the same by itself. */
 const expect=()=>{if(audio&&!failed&&audio.preload!=='auto')audio.preload='auto';};
 if(audio){audio.preload='metadata';for(const name of ['preservesPitch','webkitPreservesPitch','mozPreservesPitch'])if(name in audio)audio[name]=true;audio.addEventListener('error',fail);
  // Paused by something else (a headset or media key, a phone call): the lesson pauses with it.
  // (Both events come a moment late. By then the lesson may have started or stopped the sound itself: only what still holds counts.)
  audio.addEventListener('pause',()=>{if(running&&audio.paused&&!audio.ended){running=false;onInterrupt();}});
  // Started by something else (the same keys, on a paused lesson): the lesson starts with it, or a sound that is off stays off.
  audio.addEventListener('play',()=>{if(pending||running||audio.paused)return;if(!enabled||failed){audio.pause();return;}running=true;onOutsidePlay();});}
 function update({time,playing,rate}){
  if(!audio||failed||!enabled)return true;
  if(!playing){stop();return true;}
  expect();
  // A decoder can reach the padded end a frame before the visual clock.
  // Calling play() on an ended element would restart it at zero.
  if(audio.ended&&Number.isFinite(audio.duration)&&time>=audio.duration-.20){stop();return true;}
  if(audio.readyState>=1&&Math.abs(audio.currentTime-time)>.16&&(!audio.seeking||lastSeek===null||Math.abs(lastSeek-time)>.05)){
   try{audio.currentTime=time;lastSeek=time;from=time;}catch{fail();return true;}
  }
  if(audio.paused&&!pending){
   pending=true;from=audio.currentTime;const requestVersion=version;
   try{const result=audio.play();Promise.resolve(result).then(()=>{if(requestVersion===version){pending=false;running=true;}},error=>{if(requestVersion===version){pending=false;if(error?.name!=='AbortError')fail();}});}catch{fail();return true;}
  }
  // At a slow speed Chrome's player can stand still for seconds while it says that it is playing (one start in ten at a quarter of
  // the speed, mostly in silence), and the figure waits with the voice. At its own speed it never does: a sound that is started or
  // moved, or has stood still for .15 s, goes its first .04 s at its own speed.
  const at=audio.currentTime;
  if(at!==seen){seen=at;seenAt=now();}else if(from===null&&now()-seenAt>150)from=at;
  if(from!==null&&Math.abs(at-from)>.04)from=null;
  const pace=from===null?rate:Math.max(1,rate);
  if(audio.playbackRate!==pace)audio.playbackRate=pace;
  const ready=audio.readyState>=3&&!audio.paused&&!audio.seeking;
  audio.muted=!ready;
  if(ready)waitingSince=null;
  else{waitingSince??=now();if(now()-waitingSince>timeoutMs){fail();return true;}}
  return ready;
 }
 /* Safari lets a sound start by itself only after a press has started it once. Where the lesson counts down first, that press is over when the
    voice begins: so the sound is started and stopped at once, before anything of it can be heard. */
 function allow(){
  if(!audio||failed||!enabled||pending||!audio.paused)return;
  pending=true;try{Promise.resolve(audio.play()).catch(()=>{});audio.pause();}catch{/* it is tried again when it is needed */}pending=false;
 }
 return {allow,expect,get enabled(){return enabled&&!failed;},get time(){return audio&&!failed&&enabled&&audio.readyState>=3&&!audio.paused&&!audio.seeking?audio.currentTime:null;},get available(){return !failed;},get waiting(){return waitingSince!==null;},setEnabled(on){enabled=!!on&&!failed;if(!enabled)stop();},stop,update};
}
/* One lesson frame. When the voice is playing, its own playback position is the clock, so frame hitches and
   effects stalls never push the voice out of step (which used to force a seek and a muted gap). Effects follow
   the clock and never hold it. Without voice, the clock runs on frame time, and so it does while a repeated movement rests between
   two rounds, when both are silent. */
export function tickClock({now,lastNow,player,voice,effects,maxStep=.25}){
 const dt=lastNow?Math.min(maxStep,Math.max(0,(now-lastNow)/1000)):0;
 const sounding=()=>player.playing&&!player.resting,t=sounding()&&voice.enabled?voice.time:null;
 if(t!==null){if(t>player.time)player.advance((t-player.time)/player.rate);}
 const ready=voice.update({time:player.time,playing:sounding(),rate:player.rate});
 if(t===null&&player.playing&&ready)player.advance(dt);
 effects.update({time:player.time,playing:sounding(),rate:player.rate});
 return now;
}
