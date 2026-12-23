/* First class page: the print button. It is hidden in the page, because it does nothing without this script. */
const line=document.getElementById('fc-print');
line.querySelector('button').addEventListener('click',()=>window.print());
line.hidden=false;
