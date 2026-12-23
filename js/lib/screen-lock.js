/* Keeps a phone's screen on while a lesson plays: nobody touches it for minutes, and the lesson pauses when it goes dark. The browser
   gives the lock back by itself when the page is hidden, and may refuse it (low battery, an old browser): then nothing changes, and
   it is asked for again the next time a lesson starts to play. */
export function createScreenLock({wakeLock=globalThis.navigator?.wakeLock}={}){
 let wanted=false,lock=null,asking=false;
 const giveBack=()=>{const held=lock;lock=null;held?.release().catch(()=>{});};
 async function ask(){
  if(lock||asking)return;
  asking=true;
  try{const got=lock=await wakeLock.request('screen');got.addEventListener('release',()=>{if(lock===got)lock=null;});}catch{/* the screen goes dark as usual */}
  asking=false;
  if(!wanted)giveBack();   // paused while the browser was still answering
 }
 return {hold(on){if(on===wanted||!wakeLock)return;wanted=on;if(on)ask();else giveBack();}};
}
