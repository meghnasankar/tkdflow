/* Practicing with the lesson player: which poses make up one movement, and what Play does when the player stops after each movement or
   repeats one, or repeats a part of the form (js/lib/form-parts.js). Pure functions; the clock that carries it out is LessonTimeline (js/animation/lesson-timeline.js). */

export const PRACTICE = ['on', 'step', 'repeat'];

/**
 * The form's movements as runs of poses. The poses of a combination (two kicks and a strike, say) carry the same movement number and stay
 * together; a pose without a number (the ready position, the return to it) stands for itself.
 * @returns {{first: number, last: number}[]} 0-based pose numbers
 */
export function movesOf(poses) {
  const moves = [];
  poses.forEach((pose, i) => {
    const number = pose.official?.join();
    if (number && number === poses[i - 1]?.official?.join()) moves[moves.length - 1].last = i;
    else moves.push({ first: i, last: i });
  });
  return moves;
}

/** The movement a pose belongs to, as its place in the list. */
export const moveAt = (moves, index) => moves.findIndex((move) => index <= move.last);

/** What the lesson calls a movement, for the middle of a sentence. */
export function moveName(poses, { first }) {
  const numbers = poses[first].official;
  if (!numbers) return first === 0 ? 'the ready position' : 'the return to ready';
  return numbers.length > 1 ? `movements ${numbers[0]}–${numbers[numbers.length - 1]}` : `movement ${numbers[0]}`;
}

/** From when to when a movement runs: until its last pose is reached and its words and sounds are over, always before the next one
    begins. The last one runs to the end of the form. */
export function moveWindow({ CHAPTERS, DURATION }, { first, last }, { cues = [], effects = [] } = {}) {
  const own = (i) => i >= first && i <= last;
  const over = Math.max(CHAPTERS[last].at, ...cues.filter((cue, i) => cue && own(i)).map((cue) => cue.end), ...effects.filter((e) => own(e.pose)).map((e) => e.end));
  const next = CHAPTERS[last + 1];
  return { start: first === 0 ? 0 : CHAPTERS[first].start, stop: next ? Math.min(over, next.start - 1e-3) : DURATION };
}

/** Whether the player stands at the end of a movement it has just played (not on a pose somebody chose). */
export function moveDone({ moves, motion, sounds, index, time, chosen }) {
  return !chosen && time >= moveWindow(motion, moves[moveAt(moves, index)], sounds).stop;
}

/* Seconds between two rounds of a part: enough to walk back to where it begins, a few steps away. */
export const PART_REST = 6;

/**
 * What to play for “One move at a time” (mode step), for a movement or a part that repeats (mode repeat), or for the whole form (mode on), from
 * this moment of the lesson.
 *   scope:  {from, to}, places in the list of movements: only these, and after the last one the first again. Without it, mode step goes through
 *           the whole form and mode repeat stays with one movement.
 *   chosen: the pose was picked, not played to, so its movement is shown from the beginning.
 *   going:  the lesson is playing already and just goes on under the new rule.
 *   silent: no voice, so there is nothing to hear in the ready position and Play begins with the first movement.
 * @returns {{start: number, stop: number|null, again: number|null, rest?: number}} for LessonTimeline.playPart(); no stop means the end of the form
 */
export function practicePart({ mode, scope = null, moves, motion, sounds, index, time, chosen = false, going = false, silent = false }) {
  const span = (n) => moveWindow(motion, moves[n], sounds);
  const done = !going && moveDone({ moves, motion, sounds, index, time, chosen });
  let n = moveAt(moves, index), fresh = !going && chosen;
  if (scope) {
    if (n < scope.from || n > scope.to || (done && n === scope.to)) { n = scope.from; fresh = true; }
    else if (done && mode === 'step') { n += 1; fresh = true; }
    const start = fresh ? span(n).start : time;
    if (mode === 'step') return { start, stop: span(n).stop, again: null };
    return { start, stop: span(scope.to).stop, again: span(scope.from).start, rest: PART_REST };
  }
  if (mode === 'on') return { start: chosen ? span(n).start : time, stop: null, again: null };
  if (done) {
    fresh = true;
    if (mode === 'step') n = time >= motion.DURATION ? 0 : n + 1;
  }
  if (mode === 'repeat') {
    // In the ready position nothing moves: the first movement is what there is to repeat.
    if (n === 0) { n = 1; fresh = !going; }
    const { start, stop } = span(n);
    return { start: fresh ? start : time, stop, again: start };
  }
  if (n === 0 && silent && !going) { n = 1; fresh = true; }
  const { start, stop } = span(n);
  return { start: fresh ? start : time, stop: n === moves.length - 1 ? null : stop, again: null };
}

/**
 * Where the buttons “Small step back” and “Small step forward” lead. A single picture of the film (the arrow keys) is too little to see, and
 * for much of the time she stands still. So a step passes over the stillness and goes a fifth of a second into the movement.
 */
const SMALL_STEP = 0.2, STILL_STEP = 0.05;
export function smallStep({ CHAPTERS, DURATION, indexAtTime, skipWait = (t) => t }, time, way) {
  const inside = (t) => Math.max(0, Math.min(DURATION, t)), onward = (t) => (way < 0 ? t > 0 : t < DURATION);
  const still = (t) => onward(t) && (t >= CHAPTERS[indexAtTime(t)].at || skipWait(t) > t);
  let t = time;
  do {
    while (still(t)) t = inside(t + way * STILL_STEP);
    t = inside(t + way * SMALL_STEP);
  } while (still(t));
  return t;
}
