/* Taekwondo words explained: the list is complete in the HTML (generated from
   data/glossary.json); this adds search by Korean, romanized or English words,
   compared the way the library compares names (every word, any order, ignoring
   case, accents, spaces and hyphens). A name comes before an explanation: “low
   block” is not every word whose explanation has “block” and “low” in it.
   Groups without a match go, with their links. The search lives in ?q= for sharing.
   A reader can choose the words of one style (?org=, and kept in this browser). A word of both then shows its name in that style. */
import { normalize } from '../lib/catalog.js';
import { h } from '../lib/dom.js';
import { focusTarget } from '../lib/focus-keep.js';
import { fillBox, followTyping, sayCount, showCount } from '../lib/search-view.js';
import { nearest } from '../lib/sounds-alike.js';
import { hearButton, hush, onKoreanVoice } from '../lib/say-korean.js';
import { beltStyle, createBeltStore, followBelt } from '../lib/my-belt.js';
import { BOTH, STYLES, firstStyle, saveStyle } from '../lib/word-practice.js';

const $ = (id) => document.getElementById(id);
const entries = [...document.querySelectorAll('.gl-entry')].map((el) => ({ el, orgs: (el.dataset.org || '').split(' '), names: `${el.dataset.names || ''}|${el.dataset.itf || ''}`.split('|'),
  own: { wt: (el.dataset.names || '').split('|'), itf: (el.dataset.itf || el.dataset.names || '').split('|') }, plain: [...el.querySelectorAll('.gl-plain')].map((p) => p.textContent) }));
const groups = [...document.querySelectorAll('.gl-group')].map((el) => ({ el, link: document.querySelector(`#gl-groups a[href="#${el.id}"]`)?.closest('li') }));
const MAX = 60;
const storage = () => { try { return window.localStorage; } catch { return null; } };
let org = '';   // '' is both styles

const wordsOf = (text) => String(text || '').split(/[\s-]+/).map(normalize).filter(Boolean);
/** Whether every word of `q` is in one of the texts: an English or romanized one from the start of a word (“low” is not in “swallow”), a Korean
 *  one anywhere (막기 is in 앞막기), but never across the end of a text. Written in one or in two, a word is the same: “knifehand” and “knife hand”.
 *  A single letter that another word follows is a whole word: the L of “L-stance” is not the start of “low stance”. */
export function matches(texts, q) {
  const asked = wordsOf(q), all = texts.map(wordsOf);
  const starts = all.flatMap((words) => words.map((w, i) => words.slice(i).join('')));
  const single = (w, i) => /^[a-z]$/.test(w) && i < asked.length - 1;
  const has = (w) => (/^[a-z0-9]/.test(w) ? starts.some((s) => s.startsWith(w)) : all.some((words) => words.join('').includes(w)));
  return asked.every((w, i) => (single(w, i) ? all.some((words) => words.includes(w)) : has(w))) || has(asked.join(''));
}
/** The entries whose names have the words; only if there are none, those whose explanation has them. */
function find(q) {
  const named = entries.filter((e) => matches(e.names, q));
  return named.length ? named : entries.filter((e) => matches([...e.names, ...e.plain], q));
}
/** Of these the words of the chosen style. Those that have the asked name in that style come alone: “low block” is one block in ITF, and only WT
 *  calls the wedging block by it too. If there are none, the other style's name or an old spelling still leads to the word: “axe kick” to Naeryo Chagi. */
function inChosen(found, q) {
  if (!org) return found;
  const mine = found.filter((e) => e.orgs.includes(org)), own = mine.filter((e) => matches(e.own[org], q));
  return own.length ? own : mine;
}

/** “Did you mean Cha-ryeot (Attention)?” for a search that finds nothing: the nearest names, in the chosen style those that it uses itself first. A press
 *  makes that search. */
function meant(q) {
  const here = entries.filter((e) => e.orgs.includes(org)), style = org || 'wt';
  const ways = org ? [here.map((e) => ({ e, names: e.own[org] })), here.map((e) => ({ e, names: e.names }))] : [];
  const near = [...ways, entries.map((e) => ({ e, names: e.names }))].map((some) => nearest(some, q)).find((some) => some.length) || [];
  const parts = near.map(({ e }) => {
    const face = e.el.querySelector(`[data-face="${style}"]`) || e.el, name = face.querySelector('.gl-term').textContent, english = face.querySelector('.gl-en').firstChild.textContent.trim();
    return h('a', { href: `?q=${encodeURIComponent(name)}${org ? `&org=${org}` : ''}`, on: { click(event) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); apply(name);
      focusTarget($('gl-summary')); showCount($('gl-summary'), $('gl-search'));   // the link is gone now, as in the forms library
    } } }, `${name} (${english})`);
  });
  return parts.length ? [' ', h('strong', { class: 'gl-meant' }, 'Did you mean ', ...parts.flatMap((part, i) => [i ? (i === parts.length - 1 ? ' or ' : ', ') : '', part]), '?')] : [];
}

const plural = (n) => `${n} ${n === 1 ? 'word' : 'words'}`;
/** The line with the count. A search in one style also says what the other style has: nobody should think that a word does not exist. */
function summary(text, shown, others) {
  const from = org ? entries.filter((e) => e.orgs.includes(org)).length : entries.length, name = org ? `${STYLES[org]} ` : '';
  if (!text) return `${from} ${name}words.`;
  const more = others ? ` The other style has ${plural(others)} more.` : '';
  return `${shown} of ${from} ${name}words ${shown === 1 ? 'matches' : 'match'} “${text}”.${more}`;
}

/** The words of the chosen style, each with its name there. */
function showStyle() {
  hush();   // the word that is read may go
  $(`gl-org-${org || 'all'}`).checked = true;
  for (const el of document.querySelectorAll('.gl-face')) el.hidden = el.dataset.face !== (org || 'wt');
  for (const el of document.querySelectorAll('.gl-note [data-org]')) el.hidden = Boolean(org) && el.dataset.org !== org;
  $('gl-practice').href = `/words.html${org ? `?org=${org}` : ''}`; $('gl-short').href = `${$('gl-practice').getAttribute('href')}#short-list`;   // the practice opens with the words that are read here
}

function address(t) {
  const params = new URLSearchParams();
  if (t) params.set('q', t);
  if (org) params.set('org', org);
  const query = params.toString().replace(/\+/g, '%20');
  return `${location.pathname}${query ? `?${query}` : ''}${location.hash}`;
}

function apply(q, { write = true } = {}) {
  const text = q.slice(0, MAX), found = find(text), shown = inChosen(found, text), t = text.trim();
  const others = t ? found.length - shown.length : 0;
  for (const e of entries) e.el.hidden = !shown.includes(e);
  for (const g of groups) { g.el.hidden = !shown.some((e) => e.el.closest('.gl-group') === g.el); if (g.link) g.link.hidden = g.el.hidden; }
  $('gl-groups').hidden = !shown.length;
  document.documentElement.classList.toggle('searching', t !== '');   // the styles let the introduction step aside
  fillBox(field, text);
  sayCount($('gl-summary'), summary(t, shown.length, others), ...(found.length ? [] : meant(t)));   // beside the count: a screen reader hears it with that
  $('gl-both').hidden = !others;
  $('gl-empty').hidden = found.length > 0;
  if (write && location.pathname + location.search + location.hash !== address(t)) history.replaceState(step(), '', address(t));
}

/** `keep`: the reader chose it here. A link from somewhere else shows a style without changing what this browser keeps. */
function setStyle(next, { keep = true } = {}) {
  org = next;
  if (keep) saveStyle(storage(), org || BOTH);
  showStyle();
}
/** A link to a word that the chosen style does not have leads to it all the same: both styles are shown, and each word says whose it is. */
function openTarget({ jump = false } = {}) {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || !target.closest('.gl-main')) return;
  if (target.closest('[hidden]') && org) { setStyle('', { keep: false }); apply(field.value); jump = true; }
  if (jump) target.scrollIntoView({ block: 'start', behavior: 'instant' });
}
/** Each step of the history keeps the style it showed: the address alone does not say it, because a style that this browser remembers is not in it. The style of
 *  the visitor's belt is kept beside it: with a belt of another style, what was shown before says nothing anymore. */
const worn = () => beltStyle(createBeltStore(storage)), step = () => ({ org, ...(worn() && { belt: worn() }) }), sameBelt = () => (history.state?.belt || '') === worn();
const remember = () => { if (history.state?.org !== org || !sameBelt()) history.replaceState(step(), '', location.href); };

const field = $('gl-q');
$('gl-search').hidden = false;
// The sources of the words: on the page for everybody, shown on request (css/glossary.css).
const sources = $('gl-show-sources'), showSources = () => document.documentElement.classList.toggle('show-sources', sources.checked);
$('gl-from').hidden = false; sources.addEventListener('change', showSources); showSources();
$('gl-style').hidden = false;
$('gl-search').addEventListener('submit', (e) => e.preventDefault());
const askedStyle = () => { const asked = new URLSearchParams(location.search).get('org'); return Object.hasOwn(STYLES, asked ?? '') ? asked : firstStyle(storage(), worn(), { hasBoth: true }); };
const asked = () => new URLSearchParams(location.search).get('q') || '';
field.addEventListener('input', () => { hush(); apply(field.value); followTyping($('gl-summary'), $('gl-search')); });
$('gl-clear').addEventListener('click', () => { apply(''); field.focus(); });
for (const id of ['', ...Object.keys(STYLES)]) $(`gl-org-${id || 'all'}`).addEventListener('change', () => { setStyle(id); apply(field.value); remember(); });
$('gl-both-show').addEventListener('click', () => { setStyle('', { keep: false }); apply(field.value); remember(); $('gl-org-all').focus({ preventScroll: true }); });
window.addEventListener('popstate', () => {
  const before = history.state?.org;   // a link on this page that was just pressed has none: the style stays
  if (before !== undefined && before !== org) setStyle(before, { keep: false });
  apply(asked(), { write: false }); openTarget(); remember();
});
setStyle((sameBelt() ? history.state?.org : null) ?? askedStyle(), { keep: false });
apply(asked(), { write: false });
document.documentElement.classList.add('gl-ready');   // a list that waited for the search (js/search-early.js) may be seen now
openTarget({ jump: Boolean(org) });   // the words of the other style are gone from above it: the browser's own jump was to another place
remember();

/* A device with a Korean voice reads the words: a button after each name, and one that counts to ten. */
const korean = (part) => part.querySelector('h3 .gl-ko').textContent;
function countToTen() {
  const heading = document.querySelector('#g-counting h2'), row = h('div', { class: 'gl-heading' }), cards = [...document.querySelectorAll('#g-counting .gl-entry')];
  const show = (at) => cards.forEach((card, i) => card.classList.toggle('is-said', i === at));
  heading.before(row);
  row.append(heading, hearButton(cards.map(korean), { text: ['Hear all', h('span', { class: 'sr-only' }, ' ten')], onWord: show, onEnd: () => show(-1) }));
}
onKoreanVoice((found) => {
  $('gl-hear').hidden = false; $('gl-hear-yes').hidden = !found; $('gl-hear-no').hidden = found;
  if (!found) return;
  for (const name of document.querySelectorAll('.gl-entry h3')) if (name.querySelector('.gl-ko')) name.after(hearButton(korean(name.parentNode), { name: name.querySelector('.gl-term').textContent }));
  // “Also called: Arae-makgi 아래막기”: another name for the same technique, three of them the lessons' own.
  for (const line of document.querySelectorAll('.gl-also')) {
    const name = line.textContent.startsWith('Also called: ') && line.querySelector('[lang="ko"]');
    if (name) name.after(hearButton(name.textContent, { name: line.firstChild.textContent.replace('Also called: ', '').trim() }));
  }
  countToTen();
});
followBelt();
