/* The two things that a script does on the page of a belt (belts/*.html, made by scripts/build-belt-pages.mjs). “Copy the link to this page” is for a teacher
   who sends the page to a class or to parents. “This is my belt”: js/lib/my-belt.js keeps the belt in this browser, and the pages that ask for a form begin
   with its form. Without this script both stay hidden: nothing could be copied or remembered. */
import { createBeltStore } from '../lib/my-belt.js';

const $ = (id) => document.getElementById(id);
const box = $('bp-mine'), said = $('bp-said'), select = $('bp-own'), status = $('bp-status'), store = createBeltStore();
let changed = -Infinity;
/** Another button comes to where the pressed one was. The second tap of a double tap must not press it. A key (detail 0) never lands there by accident. */
const press = (work) => (event) => { if (event.detail && performance.now() - changed < 400) return; work(); changed = performance.now(); };
const own = box.dataset.belt, ASK = said.textContent, STYLES = { wt: 'WT', itf: 'ITF', ata: 'ATA' };
/** “Taegeuk 3”: the Korean name beside it is only in the list. */
const formName = (id) => select.querySelector(`option[value="${id}"]`).textContent.replace(/ \(.*/, '');

/** The buttons for what is kept now, and the words for it, or other words if something has just happened. */
function draw(words) {
  const kept = store.read(), mine = kept?.id === own;
  $('bp-keep').hidden = mine; $('bp-forget').hidden = !kept; $('bp-other').hidden = !mine;
  if (mine) select.value = kept.form;
  status.textContent = '';
  if (words) said.textContent = words;
  else if (mine) said.textContent = `The practice pages now begin with ${formName(kept.form)}. Only this browser remembers it.`;
  else if (kept) {
    const other = document.createElement(kept.page ? 'a' : 'span');
    if (kept.page) other.href = kept.page;
    other.textContent = `${kept.name[0].toLowerCase()}${kept.name.slice(1)} (${STYLES[kept.org]})`;
    said.replaceChildren('This browser remembers another belt: ', other, '. Press the button to change it to this one.');
  } else said.textContent = ASK;
}
const REFUSED = `This browser does not let us remember it. The practice links on this page work anyway: each one opens with ${formName(select.dataset.usual)}.`;

// A pressed button goes away. The sentence takes the focus, so that nobody loses the place, and a screen reader reads it once.
$('bp-keep').addEventListener('click', press(() => { draw(store.keep(own) ? '' : REFUSED); said.focus(); }));
$('bp-forget').addEventListener('click', press(() => { store.forget(); draw('This browser has forgotten your belt. The practice pages begin as they did before.'); said.focus(); }));
// In the list the focus stays where it is, so the change is told in the line for screen readers.
select.addEventListener('change', () => { draw(store.keep(own, select.value) ? '' : REFUSED); status.textContent = said.textContent; });

// The belt can change in another tab, or on another page before Back.
window.addEventListener('storage', () => draw());
window.addEventListener('pageshow', (event) => { if (event.persisted) draw(); });
draw();
box.hidden = false;

/* ── The link ── */
const address = location.origin + location.pathname, copied = $('bp-copied');
$('bp-copy').addEventListener('click', async () => {
  copied.textContent = '';
  try { await navigator.clipboard.writeText(address); copied.textContent = 'Link copied. It opens this page.'; }
  catch { copied.textContent = `Copying did not work. Here is the link: ${address}`; }
});
$('bp-send').addEventListener('click', async () => {
  copied.textContent = '';
  try { await navigator.share({ title: document.title, url: address }); }
  // AbortError: closed without sending. InvalidStateError: pressed twice, the first press has already opened the sheet.
  catch (e) { if (!['AbortError', 'InvalidStateError'].includes(e?.name)) copied.textContent = 'Sending did not work here. Copy the link instead.'; }
});
$('bp-send').hidden = typeof navigator.share !== 'function';
$('bp-share').hidden = false;
