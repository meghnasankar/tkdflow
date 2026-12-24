/* Referee guide: a device with a Korean voice reads the referee's words. The list is complete without this script. */
import {hearButton,onKoreanVoice} from '../lib/say-korean.js';
const note=document.getElementById('rg-hear-note'),YES=note.textContent;
onKoreanVoice(found=>{
  note.hidden=false;
  if(!found){note.textContent='This browser found no Korean voice to read the words. Phones and computers usually let you add one in their settings, under speech or languages.';return;}
  note.textContent=YES;   // a voice can turn up after the line above was written
  for(const word of document.querySelectorAll('.rg-commands dt'))
    word.parentNode.append(hearButton(word.querySelector('[lang="ko"]').textContent.split(' '),{name:word.firstChild.textContent.trim()}));   // the count is ten words, read one after the other
});
