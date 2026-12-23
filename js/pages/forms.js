/* forms.html controller — one state object drives search, style tabs,
   belt/difficulty/lesson filters, sorting, counts and the URL. */
import {
  ORGS, LEVELS, SORTS, applyState, facetCounts, stateFromParams, stateToParams, isDefaultState, DEFAULT_STATE, ranksBySearch, matchRank, firstWtForm, asksForWhiteBelt
} from '../lib/catalog.js';
import {getLearningService,learningMessage} from '../lib/learning-service.js';
import {saveFormButton} from '../lib/learning-ui.js';
import {icon} from '../lib/icons.js';
import {renderFilterChips} from '../lib/filter-chips.js';
import { validateForms } from '../lib/validators.js';
import { BELT_FAMILIES } from '../lib/belts.js';
import { loadInto, showEmpty } from '../lib/data.js';
import { h, replaceChildren, safeGradient, safeClass, BADGE_CLASSES } from '../lib/dom.js';
import { setHidden } from '../lib/focus-keep.js';

const $ = (id) => document.getElementById(id);
let forms = [];
let loaded = false;
let state = stateFromParams(location.search);
let searchTimer;
const learning=getLearningService();
let learningState=learning.snapshot();

function setState(patch, { replaceUrl = false } = {}) {
  clearTimeout(searchTimer);
  state = { ...state, q: $('search').value, ...patch };
  const params = stateToParams(state).toString();
  const url = params ? `?${params}` : location.pathname;
  if (location.pathname + location.search !== location.pathname + (params ? `?${params}` : '')) history[replaceUrl ? 'replaceState' : 'pushState'](null, '', url);
  $('search').value = state.q;
  $('sort').value = state.sort;
  render();
}

function difficultyDots(level, label) {
  return h('div', { class: 'difficulty' },
    h('span', { class: 'sr-only' }, `Difficulty ${level} of 5: ${label}`),
    ...[1, 2, 3, 4, 5].map((i) => h('span', { class: `dot${i <= level ? ' filled' : ''}`, 'aria-hidden': 'true' })),
    h('span', { class: 'label', 'aria-hidden': 'true' }, label));
}

function card(f, heading = 'h3') {
  const tags = f.tags.map((t, i) => h('span', { class: `badge ${safeClass(f.tagStyles?.[i], BADGE_CLASSES, 'badge-navy')}` }, t.startsWith('⬛') ? icon('belt') : null, t.replace(/^⬛\s*/,'')));
  const action = f.lessonUrl
    ? h('a', { class: 'btn btn-gold btn-sm', href: f.lessonUrl, 'data-fk': `open:${f.id}` }, 'Open lesson', h('span', { class: 'sr-only' }, `: ${f.name}`))
    : h('span', { class: 'badge badge-muted' }, 'Lesson not available yet');
  const picture = f.thumbnail
    ? h('img', { src: f.thumbnail.src, width: f.thumbnail.width, height: f.thumbnail.height,
      alt: f.thumbnail.alt, loading: 'lazy', decoding: 'async' })
    : icon('forms');
  // The picture opens the lesson too: one plain link round the image (nothing else inside it), named like the button.
  const visual = f.lessonUrl
    ? h('a', { class: 'form-card-visual', href: f.lessonUrl, 'aria-label': `Open lesson: ${f.name}`, 'data-fk': `picture:${f.id}` }, picture)
    : h('div', { class: 'form-card-visual' }, picture);
  return h('article', { class: `form-card${f.lessonUrl ? ' has-lesson' : ''}` },
    visual,
    h('div', { class: 'form-card-body' },
      h('div', { class: 'form-tag-row' }, ...tags),
      h(heading, { class: 'form-card-title' }, f.name),
      h('p', { class: 'kr-name' }, h('span', { lang: 'ko' }, f.koreanName), f.meaning ? ` — ${f.meaning}` : ''),
      difficultyDots(f.difficulty, f.difficultyLabel),
      h('p', { class: 'meta-line' }, `${f.moves} movements · ${f.beltLabel}`),
      h('p', { class: 'description' }, f.description)),
    // (the organisation is already the card's first tag; the footer holds the two actions, side by side)
    h('div', { class: 'form-card-footer' }, h('div', { class: 'form-card-actions' }, action, saveFormButton(f,learning.get(f.id),learningState,learning))));
}

function renderOrgTabs() {
  const counts = facetCounts(forms, state, 'org');
  replaceChildren($('org-tabs'), ...ORGS.map((o) => h('button', {
    type: 'button', class: 'org-tab', 'aria-pressed': String(state.org === o.id), 'data-fk': `org:${o.id}`,
    on: { click: () => setState({ org: o.id }) },
  }, o.label, ' ', h('span', { class: 'count' }, `(${counts[o.id] || 0})`))));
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
    state.belt, facetCounts(forms, state, 'belt'), (belt) => setState({ belt }));
  radioGroup($('level-options'), 'level', LEVELS, state.level, facetCounts(forms, state, 'level'), (level) => setState({ level }));
  // While every form in the library has a lesson, the "has a lesson" filter would change nothing: it isn't shown.
  const lessonFilter = !forms.every((f) => f.lessonUrl);
  const lessonLabel = $('lesson-only').closest('label');
  if (lessonLabel) lessonLabel.hidden = !lessonFilter;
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
  renderFilterChips($('forms-active-filters'),selections,key=>setState({[key]:DEFAULT_STATE[key]}),clearAll);
}

function renderResults() {
  const results = applyState(forms, state);
  const grid = $('forms-grid');
  // The default order ranks by name match while searching; say so in the sort control too.
  const defaultSort = [...$('sort').children].find((o) => o.value === DEFAULT_STATE.sort);
  if (defaultSort) defaultSort.textContent = ranksBySearch(state) ? 'Closest name match, then curriculum' : SORTS.find((s) => s.id === DEFAULT_STATE.sort).label;
  if (!forms.length) {
    $('results-summary').textContent = 'Showing 0 of 0 forms.';
    showEmpty(grid, 'The forms catalog is empty right now. Please check back later.');
    return;
  }
  $('results-summary').textContent = `Showing ${results.length} of ${forms.length} forms` +
    (state.q.trim() ? ` matching “${state.q.trim()}”` : '') + (ranksBySearch(state) && results.length > 1 ? ', closest name matches first' : '') + '.';
  // A search that matches no form's name is most likely a technique: the library can only find forms whose own text
  // mentions it, so it points to the technique finder, which lists every lesson pose with that technique.
  // White-belt forms leave out the first WT form, which is filed under yellow: say where it is.
  const q = state.q.trim(), hint = $('technique-hint'), first = firstWtForm(forms, state);
  if (hint) {
    const technique = Boolean(q) && !asksForWhiteBelt(q) && !/\bforms?\b/i.test(q) && results.length > 0 && !results.some((f) => matchRank(f, q) < 3);
    replaceChildren(hint,
      ...(first ? ['WT / Kukkiwon schools usually start with ', h('a', { href: first.lessonUrl }, first.name), `. It is under ${first.beltLabel} here.`] : []),
      ...(technique ? [`${first ? ' ' : ''}Looking for a technique? `, h('a', { href: `/techniques.html?q=${encodeURIComponent(q)}` }, `See every lesson pose for “${q}”`), '.'] : []));
    hint.hidden = !first && !technique;
  }
  if (!results.length) {
    showEmpty(grid, 'No forms match these filters.',
      h('button', { type: 'button', class: 'btn btn-secondary btn-sm', on: { click: clearAll } }, 'Clear search and filters'),
      q && !asksForWhiteBelt(q) ? h('a', { class: 'btn btn-secondary btn-sm', href: `/techniques.html?q=${encodeURIComponent(state.q.trim())}` }, 'Search lesson poses for this technique') : null);
    return;
  }
  // Series groups only for the plain curriculum view: a ranked search or a chosen
  // sort is shown flat, in exactly the order applyState returns.
  if (state.sort !== 'curriculum' || ranksBySearch(state)) {
    replaceChildren(grid, h('div', { class: 'forms-grid' }, ...results.map((f) => card(f))));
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
        h('div', {}, h('h3', {}, first.seriesHeader), h('p', {}, first.seriesDesc))));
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

function clearAll() {
  $('search').value = '';
  setState({ ...DEFAULT_STATE, sort: state.sort });
  $('search').focus();
}

function setupControls() {
  replaceChildren($('sort'), ...SORTS.map((s) => h('option', { value: s.id }, s.label)));
  $('sort').value = state.sort;
  $('sort').addEventListener('change', (e) => setState({ sort: e.target.value }));
  $('search').value = state.q;
  $('search').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => setState({ q: e.target.value },{replaceUrl:true}), 150);
  });
  $('search-form').addEventListener('submit', (e) => { e.preventDefault(); setState({ q: $('search').value }); });
  $('lesson-only').addEventListener('change', (e) => setState({ lesson: e.target.checked }));
  $('clear-filters').addEventListener('click', clearAll);
  // Filters start collapsed on small screens so results are reachable without a long scroll.
  if (window.matchMedia('(max-width: 860px)').matches) $('filters').open = false;
  window.addEventListener('popstate',()=>{
    clearTimeout(searchTimer); state=stateFromParams(location.search);
    $('search').value=state.q; $('sort').value=state.sort; render();
  });
}

setupControls();
$('forms-learning-retry').addEventListener('click',()=>learning.retry());
// A focused Retry that is hidden once its retry starts hands focus to the status message.
learning.subscribe(snapshot=>{learningState=snapshot;$('forms-learning-status').textContent=learningMessage(snapshot);setHidden($('forms-learning-retry'),!snapshot.error,$('forms-learning-status'));render();});
loadInto($('forms-grid'), '/data/forms.json', {
  title: 'The forms library could not be loaded.',
  validate: validateForms,
  onData: (data) => {
    forms = data;
    loaded = true;
    const lessons = data.filter((f) => f.lessonUrl).length;
    const styles = new Set(data.map((f) => f.category)).size;
    $('hero-summary').textContent = `${data.length} forms cataloged across ${styles} styles · ${lessons} interactive lesson${lessons === 1 ? '' : 's'} so far.`;
    render();
  },
});
