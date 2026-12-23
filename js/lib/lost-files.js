/* A file that did not arrive is not a browser that can't show 3D: a reload helps, so the page's own loading line says what is missing
   and shows its "Reload the page" link at once (.load-late in styles.css; js/load-check.js does the same when a script is lost). */
export function sayLost(line,text){
 const [what,late]=line.children;
 if(!late)return;   // the line already says something else
 line.hidden=false;what.textContent=text;late.firstElementChild.textContent='';line.classList.add('load-failed');
}
/* The box of the floor pattern may be open already when the lesson fails. Its line has a link to the text version, which has the map too. */
export function sayNoFloor(){
 const line=document.querySelector('#lesson-floor-map [data-load-failed]');
 if(line)line.textContent=line.dataset.loadFailed;
}
