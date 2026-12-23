/* Practicing with the lesson player: which poses make up one movement, and what Play does when the player stops after each movement or
   repeats one. Pure functions; the clock that carries it out is LessonTimeline (js/animation/lesson-timeline.js). */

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

/**
 * What to play for “Stop after each move” (mode step) or “Repeat this move” (mode repeat), from this moment of the lesson.
 *   chosen: the pose was picked, not played to, so its movement is shown from the beginning.
 *   going:  the lesson is playing already and just goes on under the new rule.
 *   silent: no voice, so there is nothing to hear in the ready position and Play begins with the first movement.
 * @returns {{start: number, stop: number|null, again: number|null}} for LessonTimeline.playPart(); no stop means the end of the form
 */
export function practicePart({ mode, moves, motion, sounds, index, time, chosen = false, going = false, silent = false }) {
  const span = (n) => moveWindow(motion, moves[n], sounds);
  let n = moveAt(moves, index), fresh = !going && chosen;
  if (!going && moveDone({ moves, motion, sounds, index, time, chosen })) {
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
