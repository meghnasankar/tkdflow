/* The rounds of "What comes next?" (next-move.html). No page here. data/next-move.json (scripts/build-next-move.mjs) has every form in its
   order, and for each pose the pairs of wrong answers it may be asked with: which moves may stand side by side is decided there. */
import { createBrowserLearningStore, sortLearning, studiedDate } from './learning-model.js';
import { testLabels } from './place-words.js';

export const ROUND = 10;   // a mixed round; "from the start" asks every move of the part
export const STYLES = Object.freeze({ wt: 'WT / Kukkiwon', itf: 'ITF', ata: 'ATA' });
export const WAYS = Object.freeze(['start', 'mixed']);

/** The data file with names instead of places. A pose has its number `n`, as in the address of a lesson. `place` is its
 *  label without the word that would tell what follows: “Movement 2 (punch 1 of 2)”. */
export function formsOf(data) {
  return data.forms.map(({ moves, parts, ...form }) => { const places = testLabels(moves.map(([label]) => label)); return {
    ...form, parts: parts.map(([first, last, words], i) => ({ n: i + 1, first, last, words })),
    moves: moves.map(([label, name, also, turn, numbers, kihap, say, pairs], i) => ({ n: i + 1, label, place: places[i], name, also, turn, numbers, kihap: Boolean(kihap), say, pairs })),
  }; });
}
export const moveAt = (form, n) => form.moves[n - 1];
export const picture = (form, n) => `/assets/poses/${form.id}/${n}.webp`;
/** A turn for someone who has not learned degrees at school yet: “Quarter turn left” for “Turn left 90°”. The two turns that have no such name keep their degrees.
 *  The lessons, the text versions and data/next-move.json say it in degrees. */
const TURNS = { 45: 'Small turn', 90: 'Quarter turn', 135: 'More than a quarter turn', 180: 'Half turn', 270: 'Three-quarter turn', 360: 'Full turn' };
export function turnWords(turn) {
  const [, side, degrees] = /^Turn (left|right) (\d+)°$/.exec(turn) || [];
  return TURNS[degrees] ? `${TURNS[degrees]} ${side}${degrees % 90 ? ` (${degrees}°)` : ''}` : turn;
}
/** “Left low block, quarter turn left”, with ATA's word first and ours in parentheses, as in the lessons. */
export function inWords({ name, also, turn }) { const way = turnWords(turn); return name + (also ? ` (${also})` : '') + (way ? `, ${way.charAt(0).toLowerCase()}${way.slice(1)}` : ''); }

/** The poses that are asked for: those of a part, or with part 0 all of them. The ready position at the start is given. */
export function asked(form, part) {
  const { first, last } = form.parts[part - 1] || { first: 1, last: form.moves.length };
  return form.moves.slice(Math.max(1, first - 1), last).map((move) => move.n);
}

const mix = (list, random) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
/** One question: the pose that comes next, and three answers in a mixed order. `not`: the wrong answers it had the last time. */
export function question(form, n, random = Math.random, not = []) {
  const { pairs } = moveAt(form, n), fresh = pairs.filter((pair) => pair.some((x) => !not.includes(x)));
  return { n, options: mix([n, ...mix(fresh.length ? fresh : pairs, random)[0]], random) };
}

/** The questions of a round. Mixed: ten of what was chosen in any order, first those that were not in the round before, and the same step only once if there are
 *  enough others (Chon-Ji goes from a low block to a punch four times). */
export function makeRound(form, { part, way }, random = Math.random, before = []) {
  let list = asked(form, part);
  if (way === 'mixed') {
    const step = (n) => `${inWords(moveAt(form, n - 1))}|${inWords(moveAt(form, n))}`, seen = new Set(), once = [], more = [];
    for (const n of mix(list, random).sort((a, b) => before.includes(a) - before.includes(b))) (seen.has(step(n)) ? more : once).push(n), seen.add(step(n));
    list = mix([...once, ...more].slice(0, ROUND), random);
  }
  return list.map((n) => question(form, n, random));
}

/** Writes down an answer. After a wrong one the question comes again at the end, until it is right. */
export function answer(round, form, picked, random = Math.random) {
  const item = round.items[round.at];
  item.picked = picked;
  if (picked !== item.n) round.items.push({ ...question(form, item.n, random, item.options), again: true });
}
const firstTime = (round) => round.items.filter((item) => !item.again);
/** `shown`: a remote for slides showed the answer, so nobody knows who knew it. Such a question does not count, and does not come again. */
export const knownAtOnce = (round) => firstTime(round).filter((item) => item.picked === item.n && !item.shown).length;
export const shownOnly = (round) => firstTime(round).filter((item) => item.shown).length;
export const total = (round) => firstTime(round).length;
/** The places that were not known at once, in the order of the form. */
export const missed = (round) => firstTime(round).filter((item) => item.picked && item.picked !== item.n).map((item) => item.n).sort((a, b) => a - b);
/** “Question 3 of 8”; for those that come again, “Once more: 1 of 2”. */
export function placeWords(round) {
  const first = total(round);
  return round.at < first ? `Question ${round.at + 1} of ${first}` : `Once more: ${round.at - first + 1} of ${round.items.length - first}`;
}

/** What the links at the end do. The return to ready has no number that a lesson could repeat alone (stepLink), so that link is another one. */
export function linkWords(form, again) {
  const end = again.includes(form.moves.length);
  if (again.length === 1) return `This place was not sure yet. The link opens the lesson and repeats ${end ? 'its last part' : 'just this step'}.`;
  return `These places were not sure yet. Each link opens the lesson and repeats just this step${end ? ', but the one for the return to ready repeats the whole last part' : ''}.`;
}

export const poseLink = (form, n) => `${form.url}?pose=${n}#player`;
/** The lesson, repeating just the step to this pose: the movement before it and its own. The return to ready has no number, so there it is the last part. */
export function stepLink(form, n) {
  const to = moveAt(form, n).numbers, from = moveAt(form, n - 1).numbers;
  return to.length ? `${form.url}?moves=${(from[0] ?? to[0])}-${to[to.length - 1]}#player` : `${form.url}?part=${form.parts.length}#player`;
}

/** What an address asks for. Without a part it is the first one: a whole form is long for a beginning. */
export function fromAddress(search, forms, last = '') {
  const params = new URLSearchParams(search), find = (id) => forms.find((form) => form.id === id), form = find(params.get('form')) || find(last) || forms[0];
  const part = params.get('part') === 'all' ? 0 : form.parts.some(({ n }) => String(n) === params.get('part')) ? Number(params.get('part')) : 1;
  return { form: form.id, part, way: params.get('way') === 'mixed' ? 'mixed' : 'start' };
}
export const addressOf = ({ form, part, way }) => `?form=${form}&part=${part || 'all'}${way === 'mixed' ? '&way=mixed' : ''}`;

/** The form that was studied last in this browser. With an account the places are kept there, and what is here can be somebody else's (js/home-early.js). */
export function lastStudied(source = () => globalThis.localStorage) {
  try { if (Object.keys(source()).some((key) => /^sb-.+-auth-token$/.test(key))) return ''; } catch { return ''; }
  return sortLearning(createBrowserLearningStore(source).read().filter((record) => studiedDate(record)))[0]?.form_id || '';
}

/** Whether a round that this tab kept can go on: every part of it still makes sense. */
export function usable(round, forms) {
  try {
    const form = forms.find(({ id }) => id === round.choice.form), { items, at, choice } = round, places = form.moves.length;
    const fits = ({ n, options, picked }) => n > 1 && n <= places && options.length === 3 && options.includes(n)
      && moveAt(form, n).pairs.some((pair) => pair.every((x) => options.includes(x))) && (!picked || options.includes(picked));
    return items.length > 0 && items.every(fits) && WAYS.includes(choice.way) && choice.part >= 0 && choice.part <= form.parts.length
      && Number.isInteger(at) && at >= 0 && at <= items.length && items.slice(0, at).every((item) => item.picked);
  } catch { return false; }
}
