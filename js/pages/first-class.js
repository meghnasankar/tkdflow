/* First class page: the print button, and the buttons to hear the ten words. The print button is hidden in the page, because it does nothing without this script. */
import {hearButton,onKoreanVoice} from '../lib/say-korean.js';
const line=document.getElementById('fc-print');
line.querySelector('button').addEventListener('click',()=>window.print());
line.hidden=false;
/* A device with a Korean voice reads the ten words. */
onKoreanVoice(found=>{
  if(!found)return;
  for(const word of document.querySelectorAll('.fc-words dt'))word.append(' ',hearButton(word.querySelector('[lang="ko"]').textContent,{name:word.querySelector('a').textContent}));
  document.getElementById('fc-hear-note').hidden=false;
});
