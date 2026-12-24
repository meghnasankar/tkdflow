/* The clock of the warm-up page (warm-up.html): which step is on, how long it still takes, and what Back, Next and Pause do. Pure functions, tested in
   Node; js/pages/warm-up.js shows them. Nothing counts ticks: every question is answered from the time, so a phone that slept shows the right step again. */

/** The seconds of 3-2-1 before the first step. */
export const LEAD = 3;
/** Back leads to the start of this step, and in its first seconds to the step before. */
const JUST_BEGUN = 3;

export const totalOf = (steps) => steps.reduce((sum, step) => sum + step.seconds, 0);

/** @param {{seconds: number}[]} steps  @param {() => number} now milliseconds */
export function createRun(steps, now) {
  const starts = steps.map((_, i) => LEAD + totalOf(steps.slice(0, i))), end = LEAD + totalOf(steps);
  let before = 0, since = now();   // the seconds up to the last pause or jump, and when the clock went on; null while it stands
  const passed = () => Math.min(end, before + (since === null ? 0 : (now() - since) / 1000));
  const indexAt = (t) => { let i = starts.length - 1; while (i > 0 && t < starts[i]) i--; return i; };
  const jump = (t) => { before = t; if (since !== null) since = now(); };
  return {
    get paused() { return since === null; },
    /** `count` is what the clock shows; `share` is how much of the step is over, from 0 to 1. */
    at() {
      const t = passed();
      if (t >= end) return { phase: 'done', index: steps.length - 1, count: 0, share: 1 };
      if (t < LEAD) return { phase: 'ready', index: 0, count: Math.ceil(LEAD - t), share: 0 };
      const index = indexAt(t), { seconds } = steps[index], gone = t - starts[index];
      return { phase: 'step', index, count: Math.ceil(seconds - gone), share: gone / seconds };
    },
    pause() { if (since !== null) { before = passed(); since = null; } },
    go() { since ??= now(); },
    next() { const t = passed(); jump(t < LEAD ? LEAD : starts[indexAt(t) + 1] ?? end); },
    back() { const t = passed(), i = indexAt(t); jump(t < LEAD ? 0 : starts[t - starts[i] > JUST_BEGUN ? i : Math.max(0, i - 1)]); },
  };
}

/** A soft tone, unlike the beep of the round timer: two rounded notes for a change, three at the end. */
export function createTone({ Sound = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  let audio = null;
  const wake = () => { if (audio.state !== 'running') audio.resume()?.catch?.(() => {}); };   // a phone that was locked has stopped it
  return {
    /** Belongs into a press: a browser allows a sound only then. */
    allow() {
      if (!Sound) return;
      try { audio ||= new Sound(); wake(); } catch { audio = null; }   // no sound device: the change can be seen
    },
    play(last = false) {
      if (!audio) return;
      wake();
      (last ? [523, 659, 784] : [523, 659]).forEach((frequency, i) => {
        const osc = audio.createOscillator(), out = audio.createGain(), at = audio.currentTime + .02 + i * .2, over = at + .7;
        osc.type = 'sine'; osc.frequency.value = frequency;
        out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(.35, at + .04); out.gain.linearRampToValueAtTime(0, over);
        osc.connect(out); out.connect(audio.destination);
        osc.start(at); osc.stop(over);
      });
    },
  };
}
