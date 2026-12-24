/* Find a technique: progressive enhancement of the static, generated index.
   Without this script every technique group and pose link is still on the
   page. With it, visitors can search and filter, and the URL keeps
   ?q=&style=&form=&cues=&kind= so a view can be shared and Back/Forward restores
   it. Who knows no name begins with a kind: its techniques stand there as
   pictures. The pictures of a list are made only when the list is a short one
   that somebody asked for, so the page itself loads none of them.
   No storage or account access. The only request is the optional, same-origin
   data/technique-cues.json, fetched once (bounded and shape-checked) when the
   visitor asks to also search spoken instructions; until it is in, results and
   the summary say they are named techniques only. */
import { createFinderController, findView, summaryText, timesWords, pageBegun, pageFor, kindCards, finderQuery, KINDS, shouldReplaceInput, cuesProblem, prepareCues, DEFAULT_FINDER, CUES_URL, CUES_MAX_LENGTH } from '../lib/technique-finder.js';
import { readNameLine } from '../lib/move-names.js';
import { h } from '../lib/dom.js';
import { loadJSON } from '../lib/data.js';
import { focusTarget, setHidden } from '../lib/focus-keep.js';
import { fillBox, filtersButton, followTyping, sayCount, showCount } from '../lib/search-view.js';

const $ = (id) => document.getElementById(id);
const controls = $('tf-controls'), input = $('tf-q'), styleSelect = $('tf-style'), formSelect = $('tf-form');
const container = $('tf-groups'), summary = $('tf-summary'), empty = $('tf-empty');
const cuesBox = $('tf-cues'), cuesStatus = $('tf-cues-status'), cuesMessage = $('tf-cues-message'), cuesRetry = $('tf-cues-retry');
const filtersToggle = $('tf-filters-toggle'), howTo = $('tf-how');
/* The pages that show one technique step by step: the list at the end of this page has them with all their names. */
const howPages = [...document.querySelectorAll('#basics a[data-names]')].map((a) => ({
  href: a.getAttribute('href'), kind: a.dataset.kind, pose: a.dataset.pose, still: a.querySelector('img').getAttribute('src'), names: a.dataset.names.split('|'), korean: a.querySelector('.tb-names').childNodes,
}));
const kindLinks = [...document.querySelectorAll('.tf-kinds a')], cards = $('tf-cards'), all = $('tf-all'), heading = $('tf-results-title'), basicPages = $('basics');

/* Read the static index once into a model plus element references. */
const formOptions = [...formSelect.options].filter((o) => o.value).map((o) => ({
  id: o.value, name: o.textContent, style: o.dataset.style, terms: (o.dataset.terms || '').split('|').filter(Boolean),
}));
const groupEls = new Map(), formEls = new Map(), rowEls = new Map();
const model = { forms: formOptions, groups: [] };
for (const details of container.querySelectorAll('details.tf-group')) {
  const nameEl = details.querySelector('.tf-name'), key = nameEl.textContent.toLowerCase();
  const countEl = details.querySelector('.tf-count');
  groupEls.set(key, { key, details, nameEl, countEl, name: nameEl.textContent, original: countEl.textContent, picture: null, under: null, practice: null });
  const how = details.querySelector('.tf-word a[href^="/techniques/"]')?.getAttribute('href');
  const group = { key, kind: details.dataset.kind || '', page: howPages.find((page) => page.href === how) || null, forms: [] };
  for (const block of details.querySelectorAll('.tf-form')) {
    const id = block.dataset.form, rows = [];
    const items = [];
    for (const li of block.querySelectorAll('li')) {
      const a = li.querySelector('a');
      const n = Number(new URL(a.getAttribute('href'), location.origin).searchParams.get('pose'));
      rows.push({ n, name: a.textContent.replace(/^Movements? [^·]+ · /, ''), ...readNameLine(li.querySelector('.tf-ko')), stance: li.dataset.stance || '' });
      rowEls.set(`${key}|${id}|${n}`, li);
      items.push({ li, n, style: formOptions.find((f) => f.id === id)?.style, cueEl: null, heldEl: null });
    }
    formEls.set(`${key}|${id}`, { block, items, button: null });
    group.forms.push({ id, rows });
  }
  model.groups.push(group);
}
const totals = { forms: formOptions.length, groups: model.groups.length, nameOf: (id) => formOptions.find((f) => f.id === id)?.name };
const staticOrder = [...groupEls.values()].map((g) => g.details);
const poseImage = (pose, props) => h('img', { src: `/assets/poses/${pose}.webp`, width: 320, height: 400, loading: 'lazy', alt: '', ...props });

let state = { ...DEFAULT_FINDER }, previous = null;
let expanded = new Set(), openedByFilter = new Set();
/* The entry that a card or a link (#t-side-kick) asks for: it is opened, also where others stand beside it. */
let wanted = location.hash.startsWith('#t-') ? location.hash.slice(1) : '';
/* Spoken instructions: one request at a time, cached once loaded. A reply
   only updates the cache; what is shown always follows the CURRENT state, so
   a reply that lands after Back, unticking or a new filter cannot bring cues
   back into a view that no longer asks for them. */
let cueStatus = 'idle', cueIndex = null;

function loadCues() {
  if (cueStatus === 'loading' || cueStatus === 'ready') return;
  cueStatus = 'loading';
  showCueStatus();
  loadJSON(CUES_URL, { validate: cuesProblem, timeoutMs: 8000, maxLength: CUES_MAX_LENGTH })
    .then((data) => { cueIndex = prepareCues(data); cueStatus = 'ready'; })
    .catch(() => { cueStatus = 'error'; })
    .then(() => apply());
}

/** Where focus goes when the message about the instructions leaves: to their box, or to the count while a phone has the fields folded away. */
const nearCues = () => (window.matchMedia?.('(max-width: 860px)')?.matches && filtersToggle.getAttribute('aria-expanded') !== 'true' ? summary : cuesBox);

function showCueStatus() {
  const on = state.cues && cueStatus !== 'ready' && cueStatus !== 'idle';
  cuesMessage.textContent = cueStatus === 'error'
    ? 'Spoken instructions could not load, so results show named techniques only.'
    : 'Loading spoken instructions… Results show named techniques only for now.';
  // A focused “Try again” that just started a new attempt hands focus to this
  // message; if the whole message goes (Back, unticked), focus goes to the box.
  setHidden(cuesRetry, !(on && cueStatus === 'error'), on ? cuesStatus : nearCues());
  setHidden(cuesStatus, !on, nearCues());
}

/** The exact instruction under a pose found only through it, as text nodes. */
function showCue(item, text) {
  if (!text) { if (item.cueEl) item.cueEl.hidden = true; return; }
  if (!item.cueEl) {
    item.cueEl = h('span', { class: 'tf-cue' }, h('span', { class: 'tf-cue-label' }, 'Spoken instruction:'), ' ', h('span', { class: 'tf-cue-text' }));
    item.li.append(item.cueEl);
  }
  item.cueEl.lastChild.textContent = text;
  item.cueEl.hidden = false;
}

/** What a pose found by its stance has in common with the search: “in a back stance (L-stance)”. */
function showStance(item, names) {
  if (item.heldEl) item.heldEl.hidden = !names;
  if (!names) return;
  if (!item.heldEl) { item.heldEl = h('span', { class: 'tf-held' }); item.li.append(item.heldEl); }
  const [ours, asked] = names, korean = /[가-힣]/.test(asked || '') ? { lang: 'ko' } : {};
  // Two different stances have this name.
  const which = ours !== 'walking stance' ? '' : item.style === 'itf' ? ', ITF’s long one' : ', WT’s short one';
  item.heldEl.replaceChildren(`in a ${ours}${which}`, ...(asked ? [' (', h('span', korean, asked), ')'] : []));
}

function fillForms() {
  const keep = formOptions.some((f) => f.id === state.form && (!state.style || f.style === state.style)) ? state.form : '';
  formSelect.replaceChildren(h('option', { value: '' }, 'All forms'),
    ...formOptions.filter((f) => !state.style || f.style === state.style)
      .map((f) => h('option', { value: f.id, selected: f.id === keep }, f.name)));
  formSelect.value = keep;
}

function syncControls() {
  fillBox(input, shouldReplaceInput(input.value, state.q) ? state.q : input.value);
  styleSelect.value = state.style;
  cuesBox.checked = state.cues;
  fillForms();
  // On a phone the fields are folded away: the button says that some of them are in use.
  const used = [state.style, state.form, state.cues].filter(Boolean).length;
  filtersToggle.textContent = used ? `Filters (${used} on)` : 'Filters';
}

/** Kihap is explained once, at the first pose in view that has one. In a closed group nobody would see it. */
const kihapMeaning = h('span', { class: 'tf-meaning' }, ' (a short shout)');
function explainKihap() {
  const first = [...container.querySelectorAll('.tf-kihap')].find((el) => el.closest('details').open && !el.closest('[hidden]'));
  if (first) first.parentNode.insertBefore(kihapMeaning, first.nextSibling); else kihapMeaning.remove();
}

/* ── A kind ── */
function drawKinds() {
  const on = state.kind;
  document.documentElement.classList.toggle('by-kind', Boolean(on));
  for (const a of kindLinks) {
    const kind = a.dataset.kind, chosen = kind === on;
    a.setAttribute('href', `/techniques.html${finderQuery({ ...state, q: '', kind: chosen ? '' : kind })}`);   // a real address: it can be opened in a new tab
    if (chosen) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }
  heading.textContent = on && !state.q.trim() ? KINDS[on][1].replace(/^./, (c) => c.toUpperCase()) : 'Techniques';
  setHidden(all, !on, summary);
}
const card = (href, picture, name, ...lines) => h('li', {}, h('a', { href }, typeof picture === 'string' ? poseImage(picture) : picture, h('span', {}, h('strong', {}, name), lines.filter(Boolean).map((line) => h('span', { class: 'tb-names' }, line)))));
const list = (items) => h('ul', { class: 'tb-list', role: 'list' }, items);
function drawCards({ steps, others }) {
  const other = ({ name, note, form, n, forms, ask, group }) => {
    const li = card(`/techniques.html${finderQuery(ask)}${group ? `#${groupEls.get(group).details.id}` : ''}`, `${form}/${n}`, name, note, `In ${forms} form${forms === 1 ? '' : 's'}`);
    // A plain press stays on this page. Everything else (a new tab, a copied link) goes by the address.
    li.querySelector('a').addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); wanted = group ? groupEls.get(group).details.id : '';
      controller.choose(ask);
      focusTarget(summary, { scroll: true, scrollTarget: controls });
    });
    return li;
  };
  // The kicks for sparring are in no form: they have the picture of their page.
  const step = (page) => card(page.href, page.pose || h('img', { src: page.still, width: 640, height: 640, loading: 'lazy', alt: '' }), page.names[0], [...page.korean].map((node) => (node.getAttribute ? h('span', { lang: node.getAttribute('lang') }, node.textContent) : node.textContent)));
  cards.replaceChildren(...(steps.length ? [list(steps.map(step)), ...(others.length ? [h('h3', {}, `More ${KINDS[state.kind][1]} from the lessons`)] : [])] : []), ...(others.length ? [list(others.map(other))] : []));
}

/* ── An entry ── */
/** Its picture, from the first of its movements in view, and the name it was found by. */
function drawEntry(ref, g, listed) {
  const pose = listed ? `${g.forms[0].id}/${g.forms[0].rows[0].n}` : '';
  if (pose && !ref.picture) { ref.picture = poseImage(pose, { class: 'tf-picture' }); ref.nameEl.before(ref.picture); }
  ref.details.classList.toggle('with-picture', Boolean(pose)); ref.details.classList.toggle('with-other-name', Boolean(g?.found));
  if (ref.picture) { ref.picture.hidden = !pose; if (pose && ref.picture.getAttribute('src') !== `/assets/poses/${pose}.webp`) ref.picture.setAttribute('src', `/assets/poses/${pose}.webp`); }
  const found = g?.found ? g.found.replace(/^./, (c) => c.toUpperCase()) : '';
  ref.nameEl.textContent = found || ref.name;
  if (found && !ref.under) { ref.under = h('span', { class: 'tf-under' }); ref.nameEl.after(ref.under); }
  if (ref.under) { ref.under.hidden = !found; ref.under.textContent = found && ` Listed under “${ref.name}”`; }
}
/** In an open entry: the ways to practice just this technique, in the chosen style or in each that has it. */
function drawPractice(ref) {
  const where = Object.fromEntries((ref.details.dataset.practice || '').split(' ').filter(Boolean).map((part) => part.split('=')));
  const drills = ['wt', 'itf', 'ata'].filter((style) => where[style] && (!state.style || style === state.style));
  const address = (style) => { const [form, id] = where[style].split('.'); return `/drill.html?${id ? `set=form&form=${form}&only=${id}` : `only=${form}`}`; };
  const parts = [drills.length === 1 && h('a', { href: address(drills[0]) }, 'Call the moves, with just this one'), drills.length > 1 && ['Call the moves, with just this one: ', drills.map((style, i) => [i ? ' · ' : '', h('a', { href: address(style) }, style.toUpperCase())])],
    where.mistake && (!state.style || state.style === 'wt') && [drills.length > 0 && ' · ', h('a', { href: `/find-the-mistake.html?move=${where.mistake}` }, 'Find the mistake')]].filter(Boolean);
  if (!parts.length) { if (ref.practice) ref.practice.hidden = true; return; }
  if (!ref.practice) { ref.practice = h('p', { class: 'tf-word tf-practice' }); ref.details.insertBefore(ref.practice, ref.details.querySelector('.tf-form')); }
  ref.practice.hidden = false;
  if (ref.practiceFor !== state.style) { ref.practice.replaceChildren(...h('p', {}, parts).childNodes); ref.practiceFor = state.style; }
}

function apply() {
  // Groups are reordered by moving their elements; keep keyboard focus on the
  // same result link if a move (not a hide) would otherwise drop it.
  const active = document.activeElement;
  const hadFocus = active && active !== document.body && container.contains(active);
  const view = findView(model, state, { expanded, cues: cueIndex }), byKind = Boolean(state.kind && !state.q.trim());
  drawKinds();
  if (byKind) { view.cards = kindCards(model, state, howPages); view.groups = []; drawCards(view.cards); }
  cards.hidden = !byKind; container.hidden = basicPages.hidden = byKind;   // the pages of the basic techniques stand among the cards
  const shown = new Set(view.groups.map((g) => g.key));
  // Order: exact group-name match first, otherwise the static alphabetical order.
  const order = view.filtered ? [...view.groups.map((g) => groupEls.get(g.key).details), ...staticOrder.filter((d) => !shown.has(d.querySelector('.tf-name').textContent.toLowerCase()))] : staticOrder;
  if (order.some((d, i) => container.children[i] !== d)) container.append(...order);
  for (const [key, { details, countEl, original }] of groupEls) {
    const g = view.groups.find((x) => x.key === key), ref = groupEls.get(key);
    details.hidden = !g;
    if (!g) { if (openedByFilter.delete(key)) details.open = false; continue; }
    drawEntry(ref, g, view.filtered);
    countEl.textContent = view.filtered ? `${timesWords(g.poses)} · ${g.forms.length} form${g.forms.length === 1 ? '' : 's'}` : original;
    if (view.filtered) {
      if ((g.open || details.id === wanted) && !details.open) { details.open = true; openedByFilter.add(key); }
    } else if (details.id === wanted) details.open = true;
    else if (openedByFilter.has(key)) { details.open = false; }
    if (details.open) drawPractice(ref);
    const visibleForms = new Map(g.forms.map((f) => [f.id, f]));
    for (const block of details.querySelectorAll('.tf-form')) {
      const f = visibleForms.get(block.dataset.form), rowsOf = formEls.get(`${key}|${block.dataset.form}`);
      block.hidden = !f;
      const shownRows = new Map(f ? f.shown.map((r) => [r.n, r]) : []);
      for (const item of rowsOf.items) {
        const row = shownRows.get(item.n);
        item.li.hidden = !row;
        showCue(item, row?.cue);
        showStance(item, row?.held);
      }
      if (f && f.hidden) {
        const name = formOptions.find((x) => x.id === f.id)?.name || f.id;
        const label = `Show all ${f.rows.length} in ${name}`;
        if (!rowsOf.button) {
          rowsOf.button = h('button', { type: 'button', class: 'link-btn tf-show-all', on: { click: () => {
            expanded.add(`${key}|${f.id}`);
            const firstHidden = rowsOf.items.find(({ li }) => li.hidden)?.li;
            apply();
            firstHidden?.querySelector('a')?.focus();
          } } });
          block.append(rowsOf.button);
        }
        rowsOf.button.textContent = label;
        rowsOf.button.hidden = false;
      } else if (rowsOf.button) rowsOf.button.hidden = true;
    }
  }
  wanted = '';
  // “Front stance” is in many techniques and in the name of none: its page stands above them. A technique has the link in its own group, which is
  // seen if that one is open and comes first.
  const page = pageFor(howPages, state.q) || (!view.groups.length && pageBegun(howPages, state.q)) || null, firstGroup = view.groups[0] && groupEls.get(view.groups[0].key).details;
  const how = page && !(firstGroup?.open && firstGroup.querySelector(`.tf-word a[href="${page.href}"]`))
    && !(state.style === 'itf' && page.names[0] === 'Walking stance (WT)') ? page : null;   // the ITF's walking stance is another one
  // The same “a” or “an” as in the built files (withArticle in move-quiz.js, which is too large to load for one word).
  const oneOf = how && `${/^[aeio]/i.test(how.names[0]) ? 'an' : 'a'} ${how.names[0].replace(/^./, (c) => c.toLowerCase())}`, inNoForm = Boolean(how && !how.pose && !view.groups.length);
  if (how) howTo.replaceChildren('Step by step: ', h('a', { href: how.href }, `How to do ${oneOf}`));
  setHidden(howTo, !how, summary);
  if (!view.filtered) openedByFilter = new Set();
  document.documentElement.classList.toggle('searching', Boolean(state.q.trim() || state.style || state.form));
  explainKihap();
  empty.hidden = !(view.filtered && !view.groups.length) || byKind || inNoForm;
  $('tf-empty-more').hidden = $('tf-empty-cues').hidden = empty.hidden || state.cues || !state.q.trim();
  $('tf-library').href = `/forms.html${state.q.trim() ? `?q=${encodeURIComponent(state.q.trim())}` : ''}`;
  $('tf-glossary').href = `/glossary.html${state.q.trim() ? `?q=${encodeURIComponent(state.q.trim())}` : ''}`;
  sayCount(summary, inNoForm ? `No form in our lessons has ${oneOf}. We have a page that shows it.` : summaryText(view, state, totals, cueStatus));
  showCueStatus();
  if (hadFocus && document.activeElement !== active && active.isConnected && !active.closest('[hidden]')) active.focus({ preventScroll: true });
}

const controller = createFinderController({
  win: window,
  forms: formOptions,
  // The controller's only timer is the one for typing.
  setTimer: (search, ms) => setTimeout(() => { search(); followTyping(summary, controls); }, ms),
  onChange: (next) => {
    if (!previous || next.q !== previous.q || next.style !== previous.style || next.form !== previous.form || next.cues !== previous.cues || next.kind !== previous.kind) expanded = new Set();
    previous = state = next;
    syncControls();
    if (state.cues) loadCues();
    apply();
  },
});

input.addEventListener('input', () => controller.type(input.value));
controls.addEventListener('submit', (e) => { e.preventDefault(); controller.choose({ q: input.value }); showCount(summary, controls); });
styleSelect.addEventListener('change', () => controller.choose({ style: styleSelect.value }));
formSelect.addEventListener('change', () => controller.choose({ form: formSelect.value }));
cuesBox.addEventListener('change', () => controller.choose({ cues: cuesBox.checked }));
// Re-render at once so the live summary says "loading" with the status line,
// not the earlier failure, for the whole retry.
cuesRetry.addEventListener('click', () => { if (state.cues && cueStatus === 'error') { cueStatus = 'idle'; loadCues(); apply(); } });
// Clear resets the search and filters; ticking spoken instructions is a search
// option, not a filter, so it is kept.
const clear = () => {
  controller.choose({ ...DEFAULT_FINDER, cues: state.cues });
  input.focus();
  controls.scrollIntoView({ block: 'nearest', behavior: 'instant' });   // the box may have ended up under the header
};
$('tf-clear').addEventListener('click', clear);
$('tf-empty-clear').addEventListener('click', clear);
// The pressed button goes away with its box: the count beside the search says what happens next.
$('tf-empty-cues').addEventListener('click', () => { controller.choose({ cues: true, q: input.value }); focusTarget(summary, { scroll: true, scrollTarget: controls }); });
for (const a of [...kindLinks, all.querySelector('a')]) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // The words in the box go with a new kind: who presses “Kicks” wants to see the kicks.
    const kind = a.dataset.kind;
    controller.choose(kind ? { q: '', kind: kind === state.kind ? '' : kind } : { q: '', kind: '' });
  });
}
filtersButton(filtersToggle);
container.addEventListener('toggle', (e) => {   // “toggle” does not bubble
  explainKihap();
  const ref = [...groupEls.values()].find((g) => g.details === e.target);
  if (ref?.details.open) drawPractice(ref);
}, true);

controls.hidden = false;
controller.start();
