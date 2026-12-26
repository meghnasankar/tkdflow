/* "Draw a form" (form-draw.html): the choice of a list, the draw, and what to do with the forms. The lists and the draw itself are in
   js/lib/form-draw.js. The choice is in the address, so a bookmark or a sent link opens the same list. What was drawn is kept only in this
   step of the browser's history: Back from a lesson shows it again, a new visit does not. */
import { loadJSON } from '../lib/data.js';
import { validateForms } from '../lib/validators.js';
import { h, replaceChildren } from '../lib/dom.js';
import { sayLost } from '../lib/lost-files.js';
import { ORGS } from '../lib/catalog.js';
import { copyText } from '../lib/lesson-nav.js';
import { createBeltStore } from '../lib/my-belt.js';
import { numberName, titleOf } from '../lib/form-name.js';
import { countText, createPlannerStore } from '../lib/school-planner.js';
import { OWN, addressOf, drawForms, drawsProblem, formsById, formsUpTo, inWords, listForBelt, listOf, progressWords, readAddress, readShown, sameIn } from '../lib/form-draw.js';

const $ = (id) => document.getElementById(id);
const LOOK_UP = 'https://www.kukkiwon.or.kr/eng/board/list?boardManagementNo=55&page=1&menuLevel=3&menuNo=72';
let data = null, lessons = [], names = new Map(), choice = null, shown = null, school = null, copies = 0, at = '';
const list = () => listOf(data, choice);
const nameOf = (id) => titleOf(names.get(id));

/* ── What to draw from ── */
function fillGroups() {
  replaceChildren($('fd-group'), data.groups.map((g) => h('option', { value: g.id }, g.name)), h('option', { value: OWN }, 'My own list'));
  replaceChildren($('fd-own-forms'), ORGS.filter((o) => o.id !== 'all').map((org) => h('fieldset', { class: 'fd-ticks' }, h('legend', {}, org.label),
    lessons.filter((f) => f.category === org.id).map((f) => h('label', { class: 'fd-tick', for: `fd-own-${f.id}` }, h('input', { type: 'checkbox', id: `fd-own-${f.id}`, value: f.id }), h('span', {}, numberName(f.id) || f.name))))));
}
const ticks = () => [...$('fd-own-forms').querySelectorAll('input')];

/** Puts the choice into the controls, and the texts that depend on it. */
function drawChoice() {
  const now = list(), own = now.id === OWN;
  $('fd-group').value = own ? OWN : now.group.id;
  $('fd-list-field').hidden = own; $('fd-own').hidden = !own;
  if (!own) {
    $('fd-list-label').textContent = now.group.choose;
    replaceChildren($('fd-list'), now.group.lists.map((l) => h('option', { value: l.id }, l.note ? `${l.name} (${l.note})` : l.name)));
    $('fd-list').value = now.id;
  }
  $('fd-tip').textContent = now.tip || ''; $('fd-tip').hidden = !now.tip;
  for (const box of ticks()) box.checked = choice.forms.includes(box.value);
  $('fd-own-count').textContent = `Forms on my list: ${choice.forms.length}`;
  $('fd-counts').hidden = now.counts.length < 2;
  for (const n of [1, 2]) $(`fd-count-${n}`).checked = choice.count === n;
  $('fd-practice').checked = choice.practice;
  $('fd-rule').textContent = own ? 'This is your own list, so you decide how many forms come up.' : `The real draw: ${now.group.rule}`;
  $('fd-source').hidden = own; if (!own) $('fd-source').firstElementChild.setAttribute('href', `#fd-${now.group.id}`);
  $('fd-name').textContent = own ? now.name : `${now.group.name}: ${now.name}`;
  $('fd-words').textContent = now.from.length ? `On this list: ${inWords(now.from, names)}.${now.always ? ` Always in this test: ${nameOf(now.always)}.` : ''}` : 'Nothing is on your list yet. Choose at least one form above.';
}

/** A new choice. Another list is a step of its own for the Back button; a tick or another number is not. */
function choose(next, { step = false } = {}) {
  const before = list().from.join();
  choice = { ...choice, ...next };
  const { counts, from } = list();
  if (!counts.includes(choice.count) || step) choice.count = counts[0];
  // What is on the screen belongs to its list. The same list goes on where it was.
  if (step || from.join() !== before) shown = null; else if (!choice.practice && shown) shown.had = [];
  history[step ? 'pushState' : 'replaceState'](stateNow(), '', location.pathname + addressOf(choice, data));
  at = location.search;
  forgetLink(); drawChoice(); drawResult();
}
const stateNow = () => (shown ? { drawn: shown.drawn, had: shown.had, times: shown.times } : null);

/* ── The draw ── */
function draw() {
  const { from, always } = list();
  if (!from.length) { $('fd-said').textContent = ''; $('fd-own-box').open = true; setTimeout(() => { $('fd-said').textContent = 'Choose at least one form first.'; }, 50); return; }   // emptied first, so that it is said again
  const { drawn, had } = drawForms(from, choice.count, { practice: choice.practice, had: shown?.had, last: shown?.drawn });
  shown = { drawn, had, always, times: (shown?.times || 0) + 1 };
  history.replaceState(stateNow(), '', location.href);
  drawResult({ fresh: true });
}

function card(id, tag) {
  const form = names.get(id), to = (href, text) => h('a', { class: 'btn btn-secondary', href }, text, h('span', { class: 'sr-only' }, `: ${titleOf(form)}`));
  return h('article', { class: 'fd-card', 'aria-labelledby': `fd-card-${id}` },
    form.thumbnail ? h('img', { class: 'fd-picture', src: form.thumbnail.src, width: form.thumbnail.width, height: form.thumbnail.height, alt: '', decoding: 'async' })
      : h('div', { class: 'fd-picture fd-no-picture', lang: 'ko' }, form.koreanName),
    h('div', { class: 'fd-form' }, tag && h('p', { class: 'fd-tag' }, tag), h('h2', { id: `fd-card-${id}` }, titleOf(form)),
      form.thumbnail && h('p', { class: 'fd-other' }, h('span', { lang: 'ko' }, form.koreanName))),
    form.lessonUrl ? h('p', { class: 'fd-links' }, to(`/${form.lessonUrl}?pose=1#player`, 'Open the lesson'), to(`/companions/${id}.html#test`, 'Text and “Test yourself”'))
      : h('p', { class: 'fd-links' }, h('span', {}, 'There is no lesson for this form on TKDflow yet.'), h('a', { class: 'fd-look-up', href: LOOK_UP, rel: 'noopener' }, 'Kukkiwon’s poomsae pages')));
}

/** Shows what was drawn. Only a new draw is announced, in one sentence, and brought into view. */
function drawResult({ fresh = false } = {}) {
  const ids = shown ? [...shown.drawn, shown.always].filter(Boolean) : [];
  $('fd-draw').textContent = shown ? 'Draw again' : 'Draw';
  $('fd-cards').classList.toggle('is-one', ids.length === 1);
  replaceChildren($('fd-cards'), ids.map((id) => card(id, shown.always && (id === shown.always ? 'Always in this test' : 'Drawn'))));
  $('fd-progress').textContent = shown && choice.practice ? progressWords(list().from, shown.had, choice.count) : '';
  $('fd-times').textContent = shown ? `Draw ${shown.times}` : '';   // the same form can come again: the number shows that this is a new draw
  replaceChildren($('fd-said'), fresh && h('span', { class: 'sr-only' }, `Draw ${shown.times}: ${ids.map(nameOf).join(' and ')}`));
  if (!fresh) return;
  const { top, bottom } = $('fd-panel').getBoundingClientRect();
  if (bottom > innerHeight || top < 69) $('fd-panel').scrollIntoView({ block: 'start' });   // 69: the header
}

/* ── "My school's forms" ── */
function offerSchool() {
  school = createPlannerStore().load().list;   // only read: this page never saves it
  if (!school.levels.some((level) => level.forms.some((f) => f.kind === 'lesson'))) return;
  replaceChildren($('fd-level'), school.levels.map((level, i) => h('option', { value: String(i) }, `${level.label} (${countText(i + 1, formsUpTo(school, i).forms.length)})`)));
  $('fd-school').hidden = false;
}
function takeSchool() {
  const { forms, others } = formsUpTo(school, Number($('fd-level').value));
  choose({ forms: lessons.map((f) => f.id).filter((id) => forms.includes(id)) });
  $('fd-school-said').textContent = `${forms.length === 1 ? '1 form is' : `${forms.length} forms are`} on your list now.${others ? ` ${others === 1 ? 'One form has' : `${others} forms have`} no lesson here and ${others === 1 ? 'is' : 'are'} left out.` : ''}`;
}

/** The link in the box and the words beside the button belong to the list that was copied. */
function forgetLink() { copies += 1; $('fd-copied').textContent = ''; $('fd-copy-box').hidden = true; }
async function copyLink() {
  const url = location.origin + location.pathname + addressOf(choice, data), mine = ++copies, { ok } = await copyText(url, { clipboard: navigator.clipboard });
  if (mine !== copies) return;   // another list was chosen meanwhile
  $('fd-copied').textContent = ok ? 'Link copied. It opens this list.' : 'The link could not be copied by itself. Copy it from the box.';
  $('fd-copy-box').hidden = ok;
  if (!ok) { $('fd-url').value = url; $('fd-url').focus(); $('fd-url').select?.(); }
}

function fromAddress() {
  const asked = readAddress(location.search, data, lessons.map((f) => f.id), listForBelt(data, createBeltStore().read()));
  if (choice && asked.list !== OWN) asked.forms = choice.forms;   // an official list says nothing about my own: the ticks wait for it
  choice = asked; at = location.search;
  shown = readShown(history.state, list());
  $('fd-school-said').textContent = '';
  forgetLink(); drawChoice(); drawResult();
}

/** Back, Forward, or a link inside the page (the rule, the skip link). Such a link is a step too, but the list is the same:
    what is on the screen stays, and the step remembers it. */
function onStep() {
  if (location.search === at) history.replaceState(stateNow(), '', location.href); else fromAddress();
}

function listen() {
  $('fd-setup').addEventListener('submit', (event) => event.preventDefault());
  $('fd-group').addEventListener('change', ({ target }) => {
    const group = data.groups.find((g) => g.id === target.value);
    if (!group) $('fd-own-box').open = true;
    choose({ list: group ? sameIn(group, choice.list) : OWN }, { step: true });
  });
  $('fd-list').addEventListener('change', ({ target }) => choose({ list: target.value }, { step: true }));
  $('fd-own-forms').addEventListener('change', () => { $('fd-school-said').textContent = ''; choose({ forms: ticks().filter((box) => box.checked).map((box) => box.value) }); });
  $('fd-clear').addEventListener('click', () => { $('fd-school-said').textContent = ''; choose({ forms: [] }); });
  $('fd-take').addEventListener('click', takeSchool);
  for (const n of [1, 2]) $(`fd-count-${n}`).addEventListener('change', () => choose({ count: n }));
  $('fd-practice').addEventListener('change', ({ target }) => choose({ practice: target.checked }));
  $('fd-draw').addEventListener('click', draw);
  $('fd-copy').addEventListener('click', copyLink);
  addEventListener('popstate', onStep);
}

async function start() {
  try {
    const [lists, catalogue] = await Promise.all([loadJSON('/data/form-draws.json', { validate: drawsProblem, timeoutMs: 60000 }), loadJSON('/data/forms.json', { validate: validateForms, timeoutMs: 60000 })]);
    data = lists; lessons = catalogue.filter((f) => f.lessonUrl); names = formsById(lessons, data);
  } catch { sayLost($('fd-wait'), 'The lists did not arrive.'); return; }
  fillGroups(); offerSchool(); fromAddress(); listen();
  $('fd-own-box').open = !choice.forms.length;   // a sent list is there to be drawn from, not to be ticked
  $('fd-wait').hidden = true; $('fd-setup').hidden = $('fd-panel').hidden = $('fd-share').hidden = false;
}
start();
