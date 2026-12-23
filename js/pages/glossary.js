/* Taekwondo words explained: the list is complete in the HTML (generated from
   data/glossary.json); this adds search by Korean, romanized or English words,
   compared the way the library compares names (every word, any order, ignoring
   case, accents, spaces and hyphens). A name comes before an explanation: “low
   block” is not every word whose explanation has “block” and “low” in it. The
   search lives in ?q= for sharing. */
import { normalize } from '../lib/catalog.js';
import { fillBox } from '../lib/search-view.js';

const $ = (id) => document.getElementById(id);
const entries = [...document.querySelectorAll('.gl-entry')].map((el) => ({ el, names: el.dataset.names || '', plain: el.querySelector('.gl-plain')?.textContent || '' }));
const MAX = 60;

const wordsOf = (text) => String(text || '').split(/[\s-]+/).map(normalize).filter(Boolean);
/** Whether every word of `q` is in the text: an English or romanized one from the start of a word (“low” is not in “swallow”), a Korean one
 *  anywhere (막기 is in 앞막기). Written in one or in two, a word is the same: “knifehand” and “knife hand”. */
export function matches(text, q) {
  const words = wordsOf(text), asked = wordsOf(q), starts = words.map((w, i) => words.slice(i).join(''));
  const has = (w) => (/^[a-z0-9]/.test(w) ? starts.some((s) => s.startsWith(w)) : words.join('').includes(w));
  return asked.every(has) || has(asked.join(''));
}
/** The entries whose names have the words; only if there are none, those whose explanation has them. */
function find(q) {
  const named = entries.filter((e) => matches(e.names, q));
  return named.length ? named : entries.filter((e) => matches(`${e.names} ${e.plain}`, q));
}

function apply(q, { write = true } = {}) {
  const text = q.slice(0, MAX), shown = find(text);
  for (const e of entries) e.el.hidden = !shown.includes(e);
  fillBox(field, text);
  const t = text.trim();
  $('gl-summary').textContent = t ? `${shown.length} of ${entries.length} words ${shown.length === 1 ? 'matches' : 'match'} “${t}”.` : `${entries.length} words.`;
  $('gl-empty').hidden = shown.length > 0;
  if (write) {
    const url = `${location.pathname}${t ? `?q=${encodeURIComponent(t)}` : ''}${location.hash}`;
    if (location.pathname + location.search + location.hash !== url) history.replaceState(null, '', url);
  }
}

const field = $('gl-q');
$('gl-search').hidden = false;
$('gl-search').addEventListener('submit', (e) => e.preventDefault());
const asked = () => new URLSearchParams(location.search).get('q') || '';
field.addEventListener('input', () => apply(field.value));
$('gl-clear').addEventListener('click', () => { apply(''); field.focus(); });
window.addEventListener('popstate', () => apply(asked(), { write: false }));
apply(asked(), { write: false });
document.documentElement.classList.remove('searching');   // set before the page was drawn (js/search-early.js): the list may be seen now
