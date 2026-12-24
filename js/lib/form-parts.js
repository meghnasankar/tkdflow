/* The parts a form is learned in: three to eight movements each, written down once for the lessons, the plan for some days and the text
   versions. A part is a line of the floor pattern, with the steps that lead away from it where those alone would be too few. It begins in a
   stance one can stand in and ends in one, never on a kick or in the middle of a combination. In the ATA forms it also begins where a segment
   of ATA's own form sheet begins (“segments” in data/lessons/songahm-*.json), so that no segment is torn apart.
   Each number is the first movement of a part; the part goes on to the movement before the next one. */
import { movesOf, moveAt } from './practice.js';

export const PART_STARTS = {
  'taegeuk-1': [1, 7, 13],
  'taegeuk-2': [1, 7, 13],
  'taegeuk-3': [1, 7, 13, 17],
  'taegeuk-4': [1, 5, 9, 15],
  'taegeuk-5': [1, 5, 9, 15],
  'taegeuk-6': [1, 5, 10, 16],
  'taegeuk-7': [1, 7, 14, 20],
  'taegeuk-8': [1, 5, 12, 18, 24],
  koryo: [1, 9, 13, 16, 21, 26],
  keumgang: [1, 8, 15, 21],
  taebaek: [1, 5, 9, 14, 19, 23],
  pyongwon: [1, 6, 10, 14, 18],
  sipjin: [1, 7, 12, 19, 24],
  jitae: [1, 5, 11, 15, 19, 25],
  'chon-ji': [1, 5, 9, 13],
  'dan-gun': [1, 5, 9, 13, 18],
  'do-san': [1, 5, 9, 13, 21],
  'won-hyo': [1, 7, 13, 19, 25],
  'yul-gok': [1, 7, 15, 22, 28, 32],
  'joong-gun': [1, 7, 14, 20, 27],
  'songahm-1': [1, 5, 10, 14],
  'songahm-2': [1, 6, 10, 17],
  'songahm-3': [1, 7, 11, 19, 23],
};

const numbersOf = (poses, move) => poses[move.first].official;
/** From where to where some movements go: `from` and `to` are places in the list of movesOf(). The two ready positions have no number and are left out of the words. */
export function stretch(poses, moves, from, to) {
  const numbered = moves.slice(from, to + 1).filter((move) => numbersOf(poses, move));
  const first = numbersOf(poses, numbered[0])[0], last = numbersOf(poses, numbered.at(-1)).at(-1);
  return { from, to, first, last, words: first === last ? `movement ${first}` : `movements ${first} to ${last}` };
}

/**
 * The parts of a form. The ready position belongs to the first part and the return to it to the last one, but a part is played from its first
 * movement: nothing moves in the ready position.
 * @returns {{n: number, name: string, words: string, first: number, last: number, from: number, to: number, poses: [number, number]}[]}
 *   first, last: movement numbers; from, to: places in the list of movesOf(); poses: 0-based numbers of the first and the last pose
 */
export function partsOf(id, poses) {
  const moves = movesOf(poses), starts = (PART_STARTS[id] || [1]).map((number) => moves.findIndex((move) => numbersOf(poses, move)?.[0] === number));
  return starts.map((from, i) => {
    const to = (starts[i + 1] ?? moves.length) - 1;
    return { n: i + 1, name: `Part ${i + 1}`, ...stretch(poses, moves, from, to), poses: [i ? moves[from].first : 0, moves[to].last] };
  });
}
export const partAt = (parts, index) => parts.find((part) => index <= part.poses[1]);

/* ── links: ?part=2 for a part, ?moves=17-20 for movements somebody chose ── */
const NUMBER = '([1-9][0-9]?)', PART_RE = new RegExp(`^${NUMBER}$`), MOVES_RE = new RegExp(`^${NUMBER}-${NUMBER}$`);
export const partQuery = ({ n, first, last }) => (n ? `?part=${n}` : `?moves=${first}-${last}`);

/**
 * What a link asks to practice.
 * @returns {{part?: object, range?: {from: number, to: number}, problem?: string}|null} null: nothing about parts in it
 */
export function linkedPart(search, { parts, poses }) {
  const query = new URLSearchParams(search), part = query.get('part'), range = query.get('moves');
  if (part === null && range === null) return null;
  if (part !== null) {
    const found = parts[Number(PART_RE.exec(part)?.[1]) - 1];
    return found ? { part: found } : { problem: `This form has ${parts.length} parts, and the link does not name one of them. The lesson starts at the beginning.` };
  }
  const moves = movesOf(poses), place = (number) => moves.findIndex((move) => numbersOf(poses, move)?.includes(number));
  const [from, to] = (MOVES_RE.exec(range)?.slice(1) || []).map((number) => place(Number(number)));
  return from > 0 && to >= from ? { range: { from, to } } : { problem: 'This form does not have the movements that the link names. The lesson starts at the beginning.' };
}

/** The movements that somebody who chooses his own most likely means: from the present one, four of them. Where the fourth is a kick, it goes on
    to the movement in which the foot comes down, so that nobody stops on one leg. */
export function fromHere(moves, poses, index) {
  const last = moves.length - (numbersOf(poses, moves.at(-1)) ? 1 : 2), from = Math.min(last, Math.max(1, moveAt(moves, index)));
  let to = Math.min(last, from + 3);
  while (to < last && /kick/i.test(poses[moves[to].last].name)) to += 1;
  return { from, to };
}
