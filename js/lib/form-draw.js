/* "Draw a form" (form-draw.html): the lists, the draw and the address, without a page around them. Tested in Node.
   The official lists are in data/form-draws.json, each with its source. */
import { numberName } from './form-name.js';

export const OWN = 'own';
/** The list for an address that names none: the first belt whose list has more forms than one draw needs. */
export const FIRST_LIST = 'usatkd-green';
/** For somebody who has told a WT belt: the list of its color, if there is one. A black belt goes by age, which nobody has told. */
export const listForBelt = (data, belt) => (belt?.org === 'wt' && allLists(data).find((l) => l.id === `usatkd-${belt.id.split('-')[1]}`)?.id) || FIRST_LIST;

/** What is wrong with the file of lists, or null. */
export function drawsProblem(data) {
  if (data?.version !== 1 || !Array.isArray(data.groups) || !data.groups.length || !data.noLesson) return 'not the lists of forms';
  return data.groups.every((g) => g.id && g.name && Array.isArray(g.counts) && g.lists?.length && g.lists.every((l) => l.id && l.name && l.from?.length)) ? null : 'a list is not complete';
}

/** Every form that can come up, by its id: the lessons, and the three black belt forms without one. */
export function formsById(lessons, data) {
  return new Map([...lessons.filter((f) => f.lessonUrl), ...Object.entries(data.noLesson).map(([id, form]) => ({ id, ...form }))].map((f) => [f.id, f]));
}

const allLists = (data) => data.groups.flatMap((group) => group.lists.map((list) => ({ ...list, group, counts: list.counts || group.counts })));

/** The chosen list with everything a draw needs. `forms` are the ones ticked for "My own list". */
export function listOf(data, { list, forms = [] }) {
  if (list === OWN) return { id: OWN, name: 'My own list', group: null, counts: [1, 2], from: forms };
  return allLists(data).find((l) => l.id === list) || listOf(data, { list: FIRST_LIST });
}

/** The same belt or age in another group ("usatkd-green" and "aau-green"), or the first list there. */
export function sameIn(group, id) {
  const part = id.slice(id.indexOf('-'));
  return (group.lists.find((l) => l.id === group.id + part) || group.lists[0]).id;
}

/* ---------- the draw ---------- */

/** A whole number from 0 to n - 1, each equally likely. The values at the end that would favor the small numbers are thrown away. */
export function randomBelow(n, source = globalThis.crypto) {
  const limit = Math.floor(2 ** 32 / n) * n, box = new Uint32Array(1);
  do source.getRandomValues(box); while (box[0] >= limit);
  return box[0] % n;
}

function take(from, count, below) {
  const left = [...from], drawn = [];
  while (drawn.length < count && left.length) drawn.push(left.splice(below(left.length), 1)[0]);
  return drawn;
}

/**
 * One draw: `count` different forms of `from`.
 * Without `practice`, a draw knows nothing about the ones before. (A real event may leave out forms of earlier rounds: see the rules.)
 * For practice, no form comes again before the whole list has come up: `had` are the forms of this time through the list. `last` are
 * the ones on the screen: they wait when the list starts again, if there are enough others.
 */
export function drawForms(from, count, { practice = false, had = [], last = [], below = randomBelow } = {}) {
  const need = Math.min(count, from.length);
  if (!practice) return { drawn: take(from, need, below), had: [] };
  const rested = (ids, n) => { const others = ids.filter((id) => !last.includes(id)); return take(others.length >= n ? others : ids, n, below); };
  const drawn = rested(from.filter((id) => !had.includes(id)), need);
  if (drawn.length === need) return { drawn, had: [...had, ...drawn] };
  const again = rested(from.filter((id) => !drawn.includes(id)), need - drawn.length);
  return { drawn: [...drawn, ...again], had: again };
}

/* ---------- words ---------- */

/** A list in a few words: "Taegeuk 4 to 8, Koryo, Keumgang". */
export function inWords(from, names) {
  const numbers = from.filter(numberName).map((id) => Number(numberName(id).slice(-1))).sort((a, b) => a - b), runs = [];
  for (const n of numbers) if (runs.length && runs[runs.length - 1][1] === n - 1) runs[runs.length - 1][1] = n; else runs.push([n, n]);
  const taegeuk = runs.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a} and ${b}` : `${a} to ${b}`)).join(', ');
  return [taegeuk && `Taegeuk ${taegeuk}`, ...from.filter((id) => !numberName(id)).map((id) => names.get(id).name)].filter(Boolean).join(', ');
}

/** Where the list stands when it is gone through for practice. */
export function progressWords(from, had, count) {
  const left = from.length - had.length;
  if (from.length <= count) return from.length === 1 ? 'This list has only one form.' : `This list has only ${from.length} forms, so all of them come up each time.`;
  if (!had.length) return '';
  return left ? `Still to come from this list: ${left} of ${from.length}.` : `All ${from.length} forms of this list have come up. The next draw starts it again.`;
}

/* ---------- the address ---------- */

/** What the address asks for, and `first` if it names no list. Anything unknown is left out, so an old or a made-up address opens a page that works. */
export function readAddress(search, data, lessonIds, first = FIRST_LIST) {
  const params = new URLSearchParams(search), asked = params.get('list');
  const list = asked === OWN || allLists(data).some((l) => l.id === asked) ? asked : first;
  const named = list === OWN ? (params.get('forms') || '').slice(0, 1000).split('.') : [];
  const forms = lessonIds.filter((id) => named.includes(id)), { counts } = listOf(data, { list, forms }), count = Number(params.get('n'));
  return { list, forms, count: counts.includes(count) ? count : counts[0], practice: params.get('draw') !== 'real' };
}

export function addressOf({ list, forms, count, practice }, data) {
  const params = new URLSearchParams({ list });
  if (list === OWN && forms.length) params.set('forms', forms.join('.'));
  if (count !== listOf(data, { list, forms }).counts[0]) params.set('n', String(count));
  if (!practice) params.set('draw', 'real');
  return `?${params}`;
}

/** The draw that this step of the browser's history shows, if it fits the list. */
export function readShown(state, { from, always }) {
  const known = (ids) => (Array.isArray(ids) ? from.filter((id) => ids.includes(id)) : []);
  if (!Array.isArray(state?.drawn) || !state.drawn.length || state.drawn.length > 2 || new Set(state.drawn).size !== state.drawn.length || !state.drawn.every((id) => from.includes(id))) return null;
  return { drawn: state.drawn, had: known(state.had), always, times: Number.isSafeInteger(state.times) && state.times > 0 ? state.times : 1 };
}

/* ---------- "My school's forms" ---------- */

/** The lessons on a school's list from its first level up to and including the one with this number, and how many names have no lesson. */
export function formsUpTo(list, index) {
  const forms = list.levels.slice(0, index + 1).flatMap((level) => level.forms);
  return { forms: [...new Set(forms.filter((f) => f.kind === 'lesson').map((f) => f.lesson))], others: forms.filter((f) => f.kind !== 'lesson').length };
}
