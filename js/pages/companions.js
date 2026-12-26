/* “Do you know only your belt?” above the list of “Print a form” (companions.html): a belt shows the form that is usually learned with it, and a button to
   its sheets. Nothing opens by itself, because with a keyboard every arrow key is a choice. A belt that this browser remembers is chosen already
   (js/lib/my-belt.js); this page never changes what is remembered. The words for a belt whose form has no lesson stand in the page, written by
   scripts/build-companions.mjs. Without this script the question stays hidden: every row of the list names the belt. */
import { beltOptions, startsEarly } from '../lib/belt-choice.js';
import { beltOf, createBeltStore, followBelt } from '../lib/my-belt.js';

const $ = (id) => document.getElementById(id);
const list = $('cp-belt-list'), answers = [...$('cp-belt-answer').children], found = $('cp-belt-form'), print = found.querySelector('a'), kept = createBeltStore().read();
/** As in the list of the forms: “Taegeuk 2 (Yi Jang)”. */
const nameOf = (id) => document.querySelector(`.cp-index a[href="/companions/${id}.html"]`).textContent;

function show(id) {
  // The form that the school uses for the remembered belt can be another one than the usual.
  const usual = beltOf(id)?.forms || [], form = (id === kept?.id && kept.form) || usual[0];
  if (form) {
    found.querySelector('p').textContent = form !== usual[0] ? `You chose ${nameOf(form)} for this belt.` : startsEarly({ id }) ? `Some schools already start ${nameOf(form)} with this belt.` : `${nameOf(form)} is usually ${usual.length > 1 ? 'the first form with' : 'learned with'} this belt.`;
    print.href = `/companions/${form}.html`; print.textContent = `Print ${nameOf(form).replace(/ \(.*/, '')}`;
  }
  for (const answer of answers) answer.hidden = form ? answer !== found : answer.dataset.belt !== id;
}

list.append(...beltOptions('', kept?.org).slice(1));
list.value = kept?.id || '';
show(list.value);
list.addEventListener('change', () => show(list.value));
$('cp-belt').hidden = false;
followBelt();
