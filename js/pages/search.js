/* Search for the whole site. The index is one small file that is fetched when the page opens. What is typed is looked up here, in the browser: no
   request is made for it. (The address has the words, and the browser tells the host that address with the next file or page; About says so.)
   The events are a large file, so they are fetched only once something is asked for and the other answers are shown; they stand below those, so
   nothing moves when they arrive.
   The address keeps the words (?q=), so that a link can be shared and Back works. Typing replaces the address and adds nothing to the history;
   a link to another search (“Did you mean Koryo?”) adds one step. */
import { INDEX_URL, MAX_QUERY, SHOWN, indexProblem, prepareSite, searchSite, searchEvents, betterSpelling, nearestWish, singleWords, readAsked } from '../lib/site-search.js';
import { loadJSON, showError } from '../lib/data.js';
import { h, replaceChildren } from '../lib/dom.js';
import { focusTarget } from '../lib/focus-keep.js';
import { fillBox, followTyping, showCount } from '../lib/search-view.js';
import { sharedEligibilityStore, onEligibilityChange, INELIGIBLE } from '../lib/age-gate.js';

const $ = (id) => document.getElementById(id);
const form = $('ss-form'), box = $('ss-q'), summary = $('ss-summary'), said = $('ss-said'), note = $('ss-note'), results = $('ss-results'), eventBox = $('ss-events'), places = $('ss-places');
const TYPING_MS = 150, SAY_MS = 900;   // a screen reader says the count once, when the typing has stopped
let site = null, failed = false, q = '', found = null, typeTimer, sayTimer, lastSaid = '';
let calendar = null, calendarState = 'idle';   // idle, loading, ready, failed

const asked = () => (new URLSearchParams(location.search).get('q') || '').slice(0, MAX_QUERY);
const addressOf = (words) => `/search.html${words.trim() ? `?${new URLSearchParams({ q: words.trim() })}` : ''}`;
// A tab with a known under-13 result is not led to the pages for accounts (as in the header).
const options = () => ({ accounts: sharedEligibilityStore().read() !== INELIGIBLE });

/* ── what is shown ── */

/** A link that makes another search here. Opened in a new tab it is an ordinary link. */
function searchLink(words, text = words) {
  return h('a', { href: addressOf(words), on: { click: (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(words, { push: true });
    showCount(summary, form); focusTarget(summary);   // the link is gone now
    lastSaid = summary.textContent;
  } } }, text);
}
const excerptOf = (parts) => h('p', { class: 'ss-excerpt' }, ...parts.map((p) => (p.hit ? h('mark', {}, p.text) : p.text)));
const card = (item) => h('li', { class: 'ss-item' },
  h('a', { class: 'ss-title', href: item.href }, item.title), item.ko ? h('span', { class: 'ss-ko', lang: 'ko' }, ` ${item.ko}`) : null,
  item.page ? h('p', { class: 'ss-in' }, item.page) : null,
  item.note ? h('p', {}, item.note) : null,
  item.excerpt?.length ? excerptOf(item.excerpt) : null,
  item.more ? h('a', { class: 'ss-more', href: item.more.href }, item.more.text, item.more.text.toLowerCase().includes(item.title.toLowerCase()) ? null : h('span', { class: 'sr-only' }, `: ${item.title}`)) : null);

function groupBox(g, cards) {
  const list = h('ul', { class: 'ss-list' }, ...cards.slice(0, SHOWN)), rest = cards.slice(SHOWN);
  const more = rest.length && !g.all ? h('button', { type: 'button', class: 'ss-all', on: { click: () => { list.append(...rest); more.remove(); focusTarget(rest[0].querySelector('a')); } } }, `Show ${rest.length} more`) : null;
  return h('section', { class: 'ss-group', 'aria-labelledby': `ss-${g.id}` },
    h('h2', { id: `ss-${g.id}` }, g.title, ' ', h('span', {}, `(${g.total})`)), cards.length ? list : null, more,
    g.all ? h('p', {}, h('a', { class: 'ss-all', href: g.all.href }, `Search for “${q.trim()}” ${g.all.text}`)) : null);
}

const day = (iso) => new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
/** The calendar with this event first. Where its name brings others before it (“U.S. National Championships”), its month is chosen too. */
function eventLink(ev) {
  const name = ev.name.slice(0, 120), { lib, events } = calendar, first = lib.filterEvents(events, { q: name })[0];
  return `/competitions.html?${new URLSearchParams({ q: name, ...(first && first !== ev && ev.start ? { month: ev.start.slice(0, 7) } : {}) })}`;
}
function eventCard(ev) {
  const dates = !ev.start ? `${ev.year}, no date yet` : ev.start === ev.end ? day(ev.start) : `${day(ev.start)} – ${day(ev.end)}`;
  return card({ title: ev.name, href: eventLink(ev), note: `${dates} · ${ev.location}` });
}
const NEARBY = 'TKDflow doesn’t know where you are. Type a state, a city or a country instead of “near me”.';
/** The coming events for the words, once the calendar is here. */
const comingEvents = () => (calendarState === 'ready' && found && !found.empty && !found.known ? searchEvents(calendar.lib, calendar.events, found.asked) : null);

function renderEvents(events) {
  if (!found || found.empty || found.known) return replaceChildren(eventBox);
  if (calendarState === 'failed') {
    return replaceChildren(eventBox, h('p', { class: 'ss-wait' }, 'The coming events could not be loaded. ', h('button', { type: 'button', class: 'ss-all', on: { click: () => { focusTarget(summary); loadCalendar(); render(); } } }, 'Try again')));
  }
  if (calendarState !== 'ready') return replaceChildren(eventBox, h('p', { class: 'ss-wait' }, 'Looking in the events calendar…'));
  if (events?.nearby && !events.total) return replaceChildren(eventBox, h('p', { class: 'ss-wait' }, NEARBY));
  return replaceChildren(eventBox, events ? groupBox(events, events.items.slice(0, SHOWN).map(eventCard)) : null);
}

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
function countText(events) {
  const words = `“${q.trim()}”`, n = found.total, m = events?.total || 0;
  if (n) return `${many(n, 'answer')}${m ? ` and ${many(m, 'coming event')}` : ''} for ${words}.`;
  if (m) return `${many(m, 'coming event')} for ${words}.`;
  return calendarState === 'loading' && !found.known ? `Looking for ${words}…` : `Nothing found for ${words}.`;
}
/** What can help when nothing is found: the right spelling, or each word by itself. */
function help() {
  const better = betterSpelling(site, found.asked, options());
  if (better) return ['Did you mean ', searchLink(better), '?'];
  const alone = new Set(singleWords(site, found.asked, options())), dated = (word) => calendarState === 'ready' && word.length > 2 && searchEvents(calendar.lib, calendar.events, readAsked(word, site.spokenNames))?.total;
  const single = [...new Set(found.asked.telling)].filter((word) => alone.has(word) || (found.asked.telling.length > 1 && dated(word)));   // a place has events, though no page tells of it
  if (single.length) return ['No page has all of these words together. Search for one of them: ', ...single.flatMap((word, i) => [i ? ', ' : '', searchLink(word)]), '.'];
  return ['Try fewer words or another spelling, or look in one place below.'];
}

function render() {
  const root = document.documentElement, searching = Boolean(q.trim());
  root.classList.toggle('searching', searching);
  if (!site) {
    summary.textContent = searching && !failed ? 'Loading the search…' : '';
    root.classList.toggle('searched', failed);
    return;
  }
  found = searchSite(site, q, options());
  if (found.empty) {   // nothing typed, or only its beginning
    summary.textContent = searching ? 'Type a little more.' : '';
    replaceChildren(results); replaceChildren(eventBox);
    note.hidden = true; places.hidden = false;
    root.classList.add('searched');
    say();
    return;
  }
  if (calendarState === 'idle' && !found.known) loadCalendar();
  replaceChildren(results, ...found.groups.map((g) => groupBox(g, g.items.map(card))));
  finish();
}
/** The parts that depend on the events too: they arrive later, and only what comes after the other answers changes then. */
function finish() {
  const events = comingEvents(), settled = found.known || !['idle', 'loading'].includes(calendarState);
  // A whole wish that nothing answers, not even an event: what is nearest to it, unless a word is only misspelled.
  if (settled && !found.known && !found.note && !found.total && !events?.total && !events?.nearby && !betterSpelling(site, found.asked, options())) {
    const near = nearestWish(site, found.asked, options());
    if (near) { found = near; replaceChildren(results, ...found.groups.map((g) => groupBox(g, g.items.map(card)))); }
  }
  const nothing = !found.total && !events?.total;
  renderEvents(events);
  summary.textContent = countText(events);
  const content = found.note ? found.note.map((part) => (part.text ? searchLink(part.q, part.text) : part)) : nothing && settled && !events?.nearby ? help() : null;
  replaceChildren(note, ...(content || []));
  note.hidden = !content;
  places.hidden = !(nothing && settled);
  document.documentElement.classList.add('searched');
  say();
}
/** Said once: after the last letter, and not before the events are counted. */
function say() {
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => {
    if (found && !found.empty && !found.known && calendarState === 'loading') return;   // finish() comes again
    const text = [summary.textContent, note.hidden ? '' : note.textContent].filter(Boolean).join(' ');
    if (text !== lastSaid) said.textContent = lastSaid = text;
  }, SAY_MS);
}

/* ── data ── */

async function loadCalendar() {
  calendarState = 'loading';
  try {
    const [lib, data] = await Promise.all([import('../lib/events.js'), loadJSON('/data/competitions.json', { timeoutMs: 20000 })]);
    if (lib.validateEvents(data)) throw new Error('unexpected format');
    calendar = { lib, events: data.events };
    calendarState = 'ready';
  } catch { calendarState = 'failed'; }
  if (found && !found.empty) finish();
}
async function loadIndex() {
  failed = false; render();
  try {
    site = prepareSite(await loadJSON(INDEX_URL, { validate: indexProblem, timeoutMs: 20000 }));
    replaceChildren(results);
  } catch (error) {
    failed = true;
    showError(results, { title: 'The search could not be loaded.', error, onRetry: () => { focusTarget(summary); replaceChildren(results); loadIndex(); } });
  }
  render();
}

/* ── the box and the address ── */

function go(words, { push = false, write = true } = {}) {
  clearTimeout(typeTimer);
  q = words.slice(0, MAX_QUERY);
  if (box.value.trim() !== q.trim()) fillBox(box, q); else box.defaultValue = box.value;   // a space before the next word stays
  const url = addressOf(q);
  if (write && location.pathname + location.search !== url) history[push ? 'pushState' : 'replaceState'](null, '', url);
  render();
}
box.addEventListener('input', () => {
  clearTimeout(typeTimer);
  typeTimer = setTimeout(() => { go(box.value); if (q.trim()) followTyping(summary, form); }, TYPING_MS);
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  go(box.value);
  if (!q.trim()) return;
  showCount(summary, form);
  if (document.activeElement === summary) { lastSaid = summary.textContent; said.textContent = ''; }   // read out with the focus; what was said before is no longer true
});
window.addEventListener('popstate', () => go(asked(), { write: false }));
onEligibilityChange(() => render());

form.hidden = false;
// Words typed before this script arrived are kept; else the address says what is asked for. Without words the box has the focus, and nothing else
// on the site takes it; a link with words is opened to read the answers.
const early = document.activeElement === box && box.value.trim();
go(early ? box.value : asked());
if (!q.trim() && !location.hash && [document.body, null].includes(document.activeElement)) box.focus({ preventScroll: true });
loadIndex();
