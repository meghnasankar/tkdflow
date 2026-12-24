/* Writes data/next-move.json for "What comes next?" (next-move.html): every pose of the lessons in its order, and for each of them the pairs of
   wrong answers it can be asked with. Which moves may stand side by side is decided here and not in the page, so the file holds every question
   there can be and tests/next-move.test.mjs looks at each one. The words are those of the text versions (build-companions.mjs).

   Usage: node scripts/build-next-move.mjs           rewrite the file
          node scripts/build-next-move.mjs --check   fail if it is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { companion, lessonMotion, lessons } from './build-companions.mjs';
import { partsOf } from '../js/lib/form-parts.js';
import { titleOf } from '../js/lib/form-name.js';
import { clash } from '../js/lib/move-quiz.js';

const ROOT = new URL('..', import.meta.url);
export const FILE = 'data/next-move.json';
/* Enough that a question looks different when it comes again, and the file stays small. */
const PAIRS = 5;

/* Moves that "Which move is this?" never asks about (NOT_ASKED in js/lib/move-quiz.js), and what they are too much like to stand beside it. */
export const ALIKE = Object.freeze([
  'measuring punch, middle punch, side punch, target punch', 'ridgehand guard, double knifehand block, knifehand block',
  'small hinge, large hinge, grasp chamber, diamond ready', 'covered ready, return to ready, bending ready stance',
  'lifting block, high block, palm assisted outside block, inner forearm outward block',
  'wrist turn, wrist release, palm assisted outside block, palm block, knifehand block', 'target grab, knifehand side block, knifehand strike, hooking block', 'inside block, backfist',
].map((line) => line.split(', ')));

/** What a move is, apart from its side: “Left #2 round kick (roundhouse kick)” is a roundhouse kick. */
export const techniqueOf = ({ name, also }) => (also || name).toLowerCase().replace(/^.* — /, '').replace(/^(?:left|right) /, '').replace(/^#\d+ /, '');
export const sideOf = ({ name }) => /^(?:Left|Right)(?= )/.exec(name)?.[0] || '';
const looksLike = (a, b, style) => clash(a, b, style) || ALIKE.some((line) => line.includes(a) && line.includes(b));
/** Where the turn ends, in degrees to the left. A half turn to the left and one to the right end the same way. */
const turned = ({ turn }) => { const [, side, degrees] = /^Turn (left|right) (\d+)°$/.exec(turn) || []; return side ? (side === 'left' ? degrees : 720 - degrees) % 360 : 0; };

/** Can two moves stand side by side as answers? Left and right can, and so can two turns that end in different directions: the words say which is
 *  which. Two names for nearly the same picture can't. `unsaid`: she turns here, and the lesson doesn't say so. */
export function apart(a, b, style) {
  const one = techniqueOf(a), other = techniqueOf(b);
  if (one !== other) return !looksLike(one, other, style);
  if (sideOf(a) !== sideOf(b)) return true;
  return turned(a) !== turned(b) && !a.unsaid && !b.unsaid && /\w+/.exec(a.turn.slice(5))?.[0] !== /\w+/.exec(b.turn.slice(5))?.[0];
}

/** The moves that can be wrong answers to “What comes next?” before pose `at`. Where the same move is done in several places of the form, whatever
 *  follows it in one of them is never a wrong answer in another: somebody who thinks of the other place is not wrong. */
export function wrongFor(moves, at, style) {
  const before = moves[at - 1], again = (move) => techniqueOf(move) === techniqueOf(before) && sideOf(move) === sideOf(before);
  const following = moves.filter((_, i) => i && again(moves[i - 1]));
  return moves.filter((move, i) => i && following.every((right) => apart(move, right, style)));
}

/** How much a wrong answer teaches: the other side, another turn, or a move from close by is a mistake that people make. */
function pull(move, right, before) {
  const same = techniqueOf(move) === techniqueOf(right), repeats = techniqueOf(move) === techniqueOf(before) && sideOf(move) === sideOf(before);
  return (same ? 5 : 0) + (Boolean(move.turn) === Boolean(right.turn) ? 2 : 0) + Math.max(0, 3 - Math.abs(move.n - right.n) / 4)
    + (sideOf(move) === sideOf(right) ? 1 : 0) - (repeats ? 4 : 0) - (move.last && right.n < move.n - 6 ? 6 : 0);
}

export function pairsFor(moves, at, style) {
  const right = moves[at], words = (move) => `${move.name}|${move.turn}`, seen = new Set();
  const list = wrongFor(moves, at, style).map((move) => ({ move, pull: pull(move, right, moves[at - 1]) })).sort((a, b) => b.pull - a.pull || a.move.n - b.move.n)
    .filter(({ move }) => !seen.has(words(move)) && seen.add(words(move))).slice(0, 12);
  const pairs = list.flatMap((a, i) => list.slice(i + 1).filter((b) => apart(a.move, b.move, style)).map((b) => ({ pair: [a, b], pull: a.pull + b.pull })));
  const out = [], uses = new Map(), used = (x) => uses.get(x) || 0;
  while (out.length < PAIRS && pairs.length) {
    // Whoever has stood in a pair already makes room for the others.
    const best = pairs.reduce((a, b) => (b.pull - 3 * (used(b.pair[0]) + used(b.pair[1])) > a.pull - 3 * (used(a.pair[0]) + used(a.pair[1])) ? b : a));
    pairs.splice(pairs.indexOf(best), 1); out.push(best.pair.map((x) => x.move.n));
    for (const x of best.pair) uses.set(x, used(x) + 1);
  }
  return out;
}

/** One form: its poses with the words of the text version. */
export function movesOf(form) {
  const { rows } = companion(form), { poses, plans } = lessonMotion(form), way = (i) => ((plans[i].after.facing % 360) + 360) % 360;
  return rows.map((row, i) => ({
    n: row.n, label: row.label, name: row.name, also: row.also, turn: row.turn, numbers: poses[i].official || [], kihap: row.kihap, say: row.say,
    unsaid: i > 0 && !row.turn && way(i) !== way(i - 1), last: i === rows.length - 1,
  }));
}

export function buildNextMove() {
  return { version: 1, forms: lessons().map((form) => {
    const moves = movesOf(form), parts = partsOf(form.id, lessonMotion(form).poses);
    return { id: form.id, name: titleOf(form), style: form.category, url: `/${form.lessonUrl}`, parts: parts.map(({ words, poses }) => [poses[0] + 1, poses[1] + 1, words]),
      moves: moves.map((move, i) => [move.label, move.name, move.also, move.turn, move.numbers, move.kihap ? 1 : 0, move.say, i ? pairsFor(moves, i, form.category) : []]) };
  }) };
}
/** One line for each move, so that a change can be read. */
export const render = ({ version, forms }) => `{"version":${version},"forms":[\n${forms.map(({ moves, ...form }) => `${JSON.stringify(form).slice(0, -1)},"moves":[\n${moves.map((move) => JSON.stringify(move)).join(',\n')}\n]}`).join(',\n')}\n]}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = new URL(FILE, ROOT), text = render(buildNextMove());
  let now = ''; try { now = readFileSync(url, 'utf8'); } catch { /* the first time */ }
  if (process.argv.includes('--check')) {
    if (now !== text) { console.error(`${FILE} is out of date (run: npm run sync)`); process.exit(1); }
    console.log(`${FILE} is in sync.`);
  } else { if (now !== text) writeFileSync(url, text); console.log(now === text ? 'Nothing to update.' : `Updated: ${FILE}`); }
}
