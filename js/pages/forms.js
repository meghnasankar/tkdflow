/* forms.html controller — one state object drives search, style tabs,
   belt/difficulty/lesson filters, sorting, counts and the URL. */
import {
  ORGS, LEVELS, SORTS, applyState, facetCounts, stateFromParams, stateToParams, isDefaultState, DEFAULT_STATE, ranksBySearch, matchRank, firstWtForm, firstItfForm, startingWith
} from '../lib/catalog.js';
import { answerFor, wording, techniqueFor } from '../lib/did-you-mean.js';
import {getLearningService,learningMessage} from '../lib/learning-service.js';
import {saveFormButton} from '../lib/learning-ui.js';
import {titleOf} from '../lib/form-name.js';
import { beltPage, beltWords, formWords, otherForm } from '../lib/belt-choice.js';
import {BELT_KEY,createBeltStore} from '../lib/my-belt.js';
import {icon} from '../lib/icons.js';
import {renderFilterChips} from '../lib/filter-chips.js';
import { validateForms } from '../lib/validators.js';
import { BELT_FAMILIES } from '../lib/belts.js';
import { loadInto, showEmpty } from '../lib/data.js';
import { h, replaceChildren, safeGradient, safeClass, BADGE_CLASSES } from '../lib/dom.js';
import { setHidden, focusTarget } from '../lib/focus-keep.js';
import { fillBox, filtersButton, followTyping, sayCount, showCount } from '../lib/search-view.js';

const $ = (id) => document.getElementById(id);
// What the library has of each style, and what comes after it (sources: start-here.html#sh-sources). A form that is added must leave this list.
const RANGE = {
  wt: 'Here: Taegeuk 1 to 8 and Koryo to Jitae. Not here: Chonkwon, Hansu and Ilyeo, the last three black belt forms.',
  itf: 'Here: Chon-Ji to Joong-Gun. Not here: Toi-Gye, Hwa-Rang, Choong-Moo and the black belt patterns.',
  ata: 'Here: Songahm 1 to 3. Not here: Songahm 4 and 5, the In Wha and Choong Jung forms, and the black belt forms.',
};
let forms = [];
let loaded = false;
let state = stateFromParams(location.search);
let searchTimer;
const learning=getLearningService();
let learningState=learning.snapshot();
const belts=createBeltStore();
let belt=null;   // the belt that this browser remembers, with the form to begin with

function setState(patch, { replaceUrl = false } = {}) {
  clearTimeout(searchTimer);
  state = { ...state, q: $('search').value, ...patch };
  const params = stateToParams(state).toString();
  const url = params ? `?${params}` : location.pathname;
  if (location.pathname + location.search !== location.pathname + (params ? `?${params}` : '')) history[replaceUrl ? 'replaceState' : 'pushState'](null, '', url);
  fillBox($('search'), state.q);
  $('sort').value = state.sort;
  render();
}

/** A choice in the filter column. On a wide window the column stays in view far down the list, and a shorter list can end above the window: go back
 *  to the count then. In a narrow window the filters stand above the count, and nothing moves. */
function setFilter(patch) {
  setState(patch);
  if (!window.matchMedia('(max-width: 860px)').matches) $('results-summary').scrollIntoView({ block: 'nearest', behavior: 'instant' });
}

function difficultyDots(level, label) {
  return h('div', { class: 'difficulty' },
    h('span', { class: 'sr-only' }, `Difficulty ${level} of 5: ${label}`),
    ...[1, 2, 3, 4, 5].map((i) => h('span', { class: `dot${i <= level ? ' filled' : ''}`, 'aria-hidden': 'true' })),
    h('span', { class: 'label', 'aria-hidden': 'true' }, label));
}

/** “Pre-Dan” is a word that people search for. On its card, Taegeuk 8 is a form for color belts like the seven before it. */
const shownTag = (tag) => (tag === 'Pre-Dan' ? 'Color Belt' : tag.replace(/^⬛\s*/, ''));
function card(f, heading = 'h3') {
  const mine = f.id === belt?.form ? [h('span', { class: 'badge badge-navy' }, 'Your belt')] : [];   // not a badge in the color of some belt
  const tags = f.tags.map((t, i) => h('span', { class: `badge ${safeClass(f.tagStyles?.[i], BADGE_CLASSES, 'badge-navy')}` }, t.startsWith('⬛') ? icon('belt') : null, shownTag(t)));
  const action = f.lessonUrl
    ? h('a', { class: 'btn btn-gold btn-sm', href: f.lessonUrl, 'data-fk': `open:${f.id}` }, 'Open lesson', h('span', { class: 'sr-only' }, `: ${titleOf(f)}`))
    : h('span', { class: 'badge badge-muted' }, 'Lesson not available yet');
  const picture = f.thumbnail
    ? h('img', { src: f.thumbnail.src, width: f.thumbnail.width, height: f.thumbnail.height,
      alt: f.thumbnail.alt, loading: 'lazy', decoding: 'async' })
    : icon('forms');
  // The picture opens the lesson too: one plain link round the image (nothing else inside it), named like the button.
  const visual = f.lessonUrl
    ? h('a', { class: 'form-card-visual', href: f.lessonUrl, 'aria-label': `Open lesson: ${titleOf(f)}`, 'data-fk': `picture:${f.id}` }, picture)
    : h('div', { class: 'form-card-visual' }, picture);
  return h('article', { class: `form-card${f.lessonUrl ? ' has-lesson' : ''}` },
    visual,
    h('div', { class: 'form-card-body' },
      h('div', { class: 'form-tag-row' }, ...tags, ...mine),
      h(heading, { class: 'form-card-title' }, titleOf(f)),
      h('p', { class: 'kr-name' }, h('span', { lang: 'ko' }, f.koreanName), f.meaning ? ` — ${f.meaning}` : ''),
      difficultyDots(f.difficulty, f.difficultyLabel),
      // The first form of a style says so: “Yellow Belt” alone tells a white belt that it is for later.
      f.first ? h('p', { class: 'first-line' }, h('strong', {}, f.first.title), ` · usually learned as a ${f.first.learned}`) : null,
      h('p', { class: 'meta-line' }, f.first ? `${f.moves} movements` : `${f.moves} movements · ${f.beltLabel}`),
      h('p', { class: 'description' }, f.description)),
    // (the organisation is already the card's first tag; the footer holds the two actions, side by side)
    h('div', { class: 'form-card-footer' }, h('div', { class: 'form-card-actions' }, action, saveFormButton(f,learning.get(f.id),learningState,learning))));
}

function renderOrgTabs() {
  const counts = facetCounts(forms, state, 'org');
  // “WT / Kukkiwon”: a phone shows the first word, so that all the styles fit on one line.
  const label = (text) => { const [first, ...rest] = text.split(' '); return rest.length ? [first, h('span', { class: 'rest' }, ` ${rest.join(' ')}`)] : first; };
  replaceChildren($('org-tabs'), ...ORGS.map((o) => h('button', {
    type: 'button', class: 'org-tab', 'aria-pressed': String(state.org === o.id), 'data-fk': `org:${o.id}`,
    on: { click: () => setState({ org: o.id }) },
  }, label(o.label), ' ', h('span', { class: 'count' }, `(${counts[o.id] || 0})`))));
}

function radioGroup(container, name, options, current, counts, onChange) {
  replaceChildren(container, ...options.map((o) => {
    const n = counts[o.id] || 0;
    const input = h('input', {
      type: 'radio', name, value: o.id, checked: current === o.id, 'data-fk': `${name}:${o.id}`,
      disabled: n === 0 && current !== o.id && o.id !== 'all',
      on: { change: () => onChange(o.id) },
    });
    return h('label', {}, input,
      o.color ? h('span', { class: 'swatch', style: { background: o.color }, 'aria-hidden': 'true' }) : null,
      h('span', { class: 'text' }, o.label),
      h('span', { class: 'count' }, h('span', { class: 'sr-only' }, ', '), String(n), h('span', { class: 'sr-only' }, n === 1 ? ' form' : ' forms')));
  }));
}

function renderFilters() {
  radioGroup($('belt-options'), 'belt',
    [{ id: 'all', label: 'Any belt' }, ...BELT_FAMILIES.map((b) => ({ id: b.id, label: b.label, color: b.color }))],
    state.belt, facetCounts(forms, state, 'belt'), (belt) => setFilter({ belt }));
  radioGroup($('level-options'), 'level', LEVELS, state.level, facetCounts(forms, state, 'level'), (level) => setFilter({ level }));
  // While every form in the library has a lesson, the "has a lesson" filter would change nothing: it isn't shown.
  const lessonFilter = !forms.every((f) => f.lessonUrl);
  const lessonGroup = $('lesson-only').closest('fieldset');   // with its heading, which would stand alone
  if (lessonGroup) lessonGroup.hidden = !lessonFilter;
  $('lesson-only').checked = state.lesson;
  const active = ['org', 'belt', 'level'].filter((k) => state[k] !== 'all').length + (state.lesson && lessonFilter ? 1 : 0) + (state.q.trim() ? 1 : 0);
  $('filter-count').textContent = active ? `(${active} active)` : '';
  $('clear-filters').hidden = isDefaultState({ ...state, sort: DEFAULT_STATE.sort });
  const selections = [];
  if (state.q.trim()) selections.push({key:'q',label:`Search: ${state.q.trim()}`});
  if (state.org !== 'all') selections.push({key:'org',label:ORGS.find(o=>o.id===state.org).label});
  if (state.belt !== 'all') selections.push({key:'belt',label:`Belt: ${BELT_FAMILIES.find(b=>b.id===state.belt).label}`});
  if (state.level !== 'all') selections.push({key:'level',label:`Difficulty: ${LEVELS.find(l=>l.id===state.level).label}`});
  if (state.lesson && lessonFilter) selections.push({key:'lesson',label:'Step-by-step lessons'});
  renderFilterChips($('forms-active-filters'),selections,key=>setState({[key]:DEFAULT_STATE[key]}),clearAll,$('results-summary'));
}

/** “Did you mean Koryo?”: the link makes that search here, without the other filters, and goes to the count. Opened in a new tab it is an ordinary link. */
function suggested({ text, q }) {
  return h('a', { href: `/forms.html?q=${encodeURIComponent(q)}`, 'data-fk': `suggested:${q}`, on: { click: (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setState({ ...DEFAULT_STATE, sort: state.sort, q });
    focusTarget($('results-summary')); showCount($('results-summary'), $('search-form'));   // the link is gone now, and the count may be under the header
  } } }, text);
}

/** Nothing found: say whether the words or the filters are the reason, and offer the way on that fits it. */
function showNone(grid, q, technique) {
  const button = (text, patch) => h('button', { type: 'button', class: 'btn btn-secondary btn-sm', on: { click: () => {
    setState({ ...DEFAULT_STATE, sort: state.sort, ...patch });
    focusTarget($('results-summary')); showCount($('results-summary'), $('search-form'));   // the button is gone now
  } } }, text);
  const clear = (text) => h('button', { type: 'button', class: 'btn btn-secondary btn-sm', on: { click: clearAll } }, text);
  const finder = technique ? h('a', { class: 'btn btn-secondary btn-sm', href: technique.href }, `See every movement for “${technique.words}”${technique.place}`) : null;
  const filtered = !isDefaultState({ ...state, q: '', sort: DEFAULT_STATE.sort }), others = q && filtered ? applyState(forms, { ...DEFAULT_STATE, q }).length : 0;
  if (!q) showEmpty(grid, `No forms match these filters.${RANGE[state.org] ? ` ${RANGE[state.org]}` : ''}`, clear('Clear filters'));
  else if (others) showEmpty(grid, `No forms match “${q}” and these filters together. Without the filters ${others === 1 ? 'there is 1 form' : `there are ${others} forms`}.`, button('Search all forms', { q }), clear('Clear search and filters'), finder);
  // A name that is not here, or a wrong spelling: the lists are short enough to look for it.
  else showEmpty(grid, technique ? `No form here mentions “${q}”.` : `We found no form with the name “${q}”. You can look through all the forms of a style.`,
    finder, h('a', { class: 'btn btn-secondary btn-sm', href: `/search.html?q=${encodeURIComponent(q)}` }, 'Search the whole website'),   // “palgwe” or “belt test”: other pages can have an answer
    ...ORGS.filter((o) => o.id !== 'all').map((o) => button(`All ${o.label} forms (${forms.filter((f) => f.category === o.id).length})`, { org: o.id })), clear('Clear search'));
}

/** Whoever has told the belt finds its form right above the list, which keeps its order, or reads that there is no lesson for it here yet. Who searches wants something else. */
function showBelt(isListed) {
  belt = belts.read();
  const line = $('belt-line'), free = belt && !state.q.trim(), form = free && belt.form && isListed(belt.form) ? belt.form : '', without = free && isListed(belt.begin) ? otherForm(belt) : '';
  if (!line) return;
  replaceChildren(line, ...(form ? [`Your belt, ${beltWords(belt)}: `, h('a', { href: `/${form}.html`, 'data-fk': 'belt' }, formWords(form))] : without ? [`Your belt, ${beltWords(belt)}: ${without} `, h('a', { href: beltPage(belt), 'data-fk': 'belt' }, 'What this belt learns')] : []));
  line.hidden = !form && !without;
}

function renderResults() {
  const results = applyState(forms, state);
  const grid = $('forms-grid');
  // The default order ranks by name match while searching; say so in the sort control too.
  const defaultSort = [...$('sort').children].find((o) => o.value === DEFAULT_STATE.sort);
  if (defaultSort) defaultSort.textContent = ranksBySearch(state) ? 'Closest name match' : SORTS.find((s) => s.id === DEFAULT_STATE.sort).label;
  if (!forms.length) {
    $('results-summary').textContent = 'Showing 0 of 0 forms.';
    showEmpty(grid, 'The list of forms is empty right now. Please check back later.');
    return;
  }
  // The answer to a misspelled name stands beside the count, right under the search box, where a phone's keyboard does not cover it.
  const q = state.q.trim(), answer = answerFor(forms, q);
  // The first WT form is also under yellow: say why it is among the white-belt forms. ITF has no pattern for the 10th gup: say which comes first.
  const first = firstWtForm(forms, state), tul = firstItfForm(forms, state);
  const why = [...(first ? ['WT / Kukkiwon schools usually start with ', h('a', { href: first.lessonUrl }, titleOf(first)), '. Some teach it to white belts, others to yellow belts, so it is under both colors here.'] : []),
    ...(tul ? [`${first ? ' ' : ''}ITF white belts (10th gup) learn single exercises first. The first pattern, `, h('a', { href: tul.lessonUrl }, tul.name), ', comes at the 9th gup.'] : [])];
  const starts = startingWith(forms, q, results);
  showBelt((id) => results.some((f) => f.id === id));
  grid.closest('.forms-layout')?.classList.toggle('searching', Boolean(q));
  sayCount($('results-summary'), `Showing ${results.length} of ${forms.length} forms` +
    (q ? ` matching “${q}”` : '') + (results.length < 2 ? '' : ranksBySearch(state) ? (starts ? `, starting with ${starts}` : ', closest name matches first')
      : state.sort === DEFAULT_STATE.sort ? '' : `, sorted by ${SORTS.find((s) => s.id === state.sort).label.replace(/^./, (c) => c.toLowerCase())}`) + '.',
    answer && [' ', h('strong', { class: 'did-you-mean' }, ...wording(answer).map((part) => (part.text ? suggested(part) : part)))],
    // Where nothing is found, this is the answer, and a screen reader hears it with the count. Beside results it is a note.
    !results.length && why.length ? [' ', h('span', { class: 'why-none' }, ...why)] : null);
  // The library can only find forms whose own text mentions a technique, so a search for one also points to the technique
  // finder, which lists every lesson pose with it.
  const hint = $('technique-hint'), technique = answer ? null : techniqueFor(forms, q);
  if (hint) {
    const named = !results.length || results.some((f) => matchRank(f, q) < 3);
    replaceChildren(hint,
      ...(results.length ? why : []),
      ...(technique && !named ? [`${why.length ? ' ' : ''}Looking for a technique? `, h('a', { href: technique.href }, `See every movement for “${technique.words}”${technique.place}`), '.'] : []));
    hint.hidden = !hint.textContent;
  }
  if (!results.length) {
    showNone(grid, q, technique);
    return;
  }
  // Series groups only for the plain curriculum view: a ranked search or a chosen
  // sort is shown flat, in exactly the order applyState returns.
  if (state.sort !== 'curriculum' || ranksBySearch(state)) {
    replaceChildren(grid, !q && RANGE[state.org] ? h('p', { class: 'style-range' }, RANGE[state.org]) : null,
      h('div', { class: 'forms-grid' }, ...results.map((f) => card(f))));
    return;
  }
  const groups = new Map();
  for (const f of results) {
    if (!groups.has(f.series)) groups.set(f.series, []);
    groups.get(f.series).push(f);
  }
  let lastHeader = null;
  const nodes = [];
  for (const [series, list] of groups) {
    const first = list[0];
    if (first.seriesHeader !== lastHeader) {
      nodes.push(h('div', { class: 'style-header', style: { background: safeGradient(first.seriesBg, '') || null } },
        icon('belt'),
        h('div', {}, h('h3', {}, first.seriesHeader), h('p', {}, first.seriesDesc),
          RANGE[first.category] ? h('p', { class: 'style-range' }, RANGE[first.category]) : null)));
      lastHeader = first.seriesHeader;
    }
    nodes.push(h('h4', { class: 'series-title' }, series), h('div', { class: 'forms-grid' }, ...list.map((f) => card(f, 'h5'))));   // under the series heading
  }
  replaceChildren(grid, ...nodes);
}

function render() {
  if (!loaded) return;
  // Controls are rebuilt on every change; keep keyboard focus on the same control.
  const focusKey = document.activeElement?.dataset?.fk;
  renderOrgTabs();
  renderFilters();
  renderResults();
  if (focusKey) document.querySelector(`[data-fk="${CSS.escape(focusKey)}"]`)?.focus();
}

/** Whether the filters are unfolded on a narrow window. They stand between the search box and the count there. */
const unfolded = () => $('filters-toggle').getAttribute('aria-expanded') === 'true' && window.matchMedia('(max-width: 860px)').matches;

function clearAll() {
  $('search').value = '';
  setState({ ...DEFAULT_STATE, sort: state.sort });
  if (unfolded()) { focusTarget($('results-summary')); return; }
  $('search').focus();
  $('search-form').scrollIntoView({ block: 'nearest', behavior: 'instant' });   // the box may have ended up under the header
}

function setupControls() {
  replaceChildren($('sort'), ...SORTS.map((s) => h('option', { value: s.id }, s.label)));
  $('sort').value = state.sort;
  let byKey = false;
  for (const kind of ['pointerdown', 'keydown']) $('sort').addEventListener(kind, () => { byKey = kind === 'keydown'; });
  $('sort').addEventListener('change', (e) => {
    setState({ sort: e.target.value });
    // In a narrow window the unfolded filters cover the forms: show them in their new order. With a keyboard every arrow key is a choice, so nothing moves.
    if (unfolded() && !byKey) showCount($('results-summary'), $('search-form'));
  });
  const early = state.q ? '' : $('search').value.slice(0, 80);   // typed on a slow phone before this script was here
  fillBox($('search'), state.q || early);
  if (early.trim()) setState({ q: early }, { replaceUrl: true });   // also in the address, for a reload and for Back
  filtersButton($('filters-toggle'));
  $('filters-toggle').addEventListener('click', () => {   // the filters may have been closed by their heading while the window was wide
    if ($('filters').open) return;
    $('filters').open = true; $('filters-toggle').setAttribute('aria-expanded', 'true');
  });
  // An older browser cannot unfold the links on a wide screen by its styles alone (.fold-narrow in styles.css).
  if (!globalThis.CSS?.supports?.('selector(::details-content)') && window.matchMedia('(min-width: 861px)').matches) document.querySelector('.fold-narrow').open = true;
  $('search').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { setState({ q: e.target.value },{replaceUrl:true}); followTyping($('results-summary'), $('search-form')); }, 150);
  });
  $('search-form').addEventListener('submit', (e) => { e.preventDefault(); setState({ q: $('search').value }); showCount($('results-summary'), $('search-form')); });
  $('lesson-only').addEventListener('change', (e) => setFilter({ lesson: e.target.checked }));
  $('clear-filters').addEventListener('click', clearAll);
  window.addEventListener('popstate',()=>{
    clearTimeout(searchTimer); state=stateFromParams(location.search);
    fillBox($('search'),state.q); $('sort').value=state.sort; render();
  });
}

setupControls();
// Another belt, chosen in another tab, or on the page before Back.
window.addEventListener('storage',event=>{if(event.key===BELT_KEY)render();});
window.addEventListener('pageshow',event=>{if(event.persisted)render();});
$('forms-learning-retry').addEventListener('click',()=>learning.retry());
// A focused Retry that is hidden once its retry starts hands focus to the status message.
// On phones the line stands aside while someone searches (css/forms.css), but not when it says that a save failed or will not last.
learning.subscribe(snapshot=>{
  learningState=snapshot;
  const line=$('forms-learning-status'),grid=$('forms-grid'),top=loaded&&grid.getBoundingClientRect?.().top;
  line.dataset.kind=snapshot.error||(snapshot.mode==='browser'&&!snapshot.persistent)?'warning':'note';
  // Before anything is saved, the line would only stand between the visitor and the first form. A Retry that has just worked gives its focus to it.
  line.hidden=line.dataset.kind==='note'&&!snapshot.records.length&&!snapshot.pending&&![line,$('forms-learning-retry')].includes(document.activeElement);
  line.textContent=line.hidden?'':learningMessage(snapshot);
  setHidden($('forms-learning-retry'),!snapshot.error,line);render();
  // The first save brings the line and the last “Unsave” takes it away: the card under the finger stays where it is.
  const moved=loaded&&Math.round(grid.getBoundingClientRect?.().top-top);if(moved)window.scrollBy({top:moved,behavior:'instant'});
});
// The line of the belt is there before the forms come, so that it does not push them down. Only a filter in the address waits for them.
showBelt(() => isDefaultState({ ...state, org: DEFAULT_STATE.org, sort: DEFAULT_STATE.sort }) && [DEFAULT_STATE.org, belt.org].includes(state.org));
loadInto($('forms-grid'), '/data/forms.json', {
  title: 'The forms library could not be loaded.',
  validate: validateForms,
  onData: (data) => {
    forms = data;
    loaded = true;
    const lessons = data.filter((f) => f.lessonUrl).length;
    const styles = new Set(data.map((f) => f.category)).size;
    $('hero-summary').textContent = `${data.length} forms in ${styles} styles, ${lessons === data.length ? 'each' : lessons} with a 3D lesson.`;
    render();
  },
});
