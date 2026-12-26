/* “Full screen” of the games (What comes next?, Which move is this?, Find the mistake): a round without the site around it, in letters that a class can read.
   It is made like the full screen of a lesson: a view of the page itself, because an iPhone gives no page its real full screen, with an entry of its own in the
   browser's history, so that Back leaves the view and not the round. On a computer the browser's real full screen comes with it, for a projector, as on the
   scoreboard. How large everything becomes stands in the style sheet of each game, under “.full-view”. */
import { createStudyHistory, slideKey } from './study-history.js';

const isReal = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);

/**
 * Every button with data-full leads in and out; the one with data-full="end" is only there in full screen.
 * @param part gives the heading of what is played now, a question or the end of a round; null while the choice is shown, which has no full screen.
 */
export function createFullView({ part, win = globalThis }) {
  const root = document.documentElement;
  let on = false, real = false;

  function show(next) {
    on = next; root.classList.toggle('full-view', on);
    for (const word of document.querySelectorAll('[data-full] .fv-word')) word.textContent = on ? 'Leave full screen' : 'Full screen';
    if (!on && isReal()) (document.exitFullscreen || document.webkitExitFullscreen).call(document)?.catch?.(() => {});
    win.scrollTo(0, 0);
  }
  const steps = createStudyHistory({ win, isOn: () => on, onChange(next) { if (next !== on && (!next || part())) show(next); } });

  /** Only in answer to a press: the browser gives its real full screen to nobody else. A tablet ends it with a swipe down, so there the view alone is better. */
  function enter() {
    if (on || !part()) return;
    steps.enter(); show(true);
    const ask = root.requestFullscreen || root.webkitRequestFullscreen;
    if (ask && win.matchMedia('(hover: hover) and (pointer: fine)').matches) ask.call(root)?.catch?.(() => {});
  }
  function leave() {
    if (!on) return;
    const lost = document.activeElement?.dataset?.full === 'end';   // this button goes away
    show(false); steps.leave();
    if (lost) part()?.focus({ preventScroll: true });
  }

  /** What a remote for slides asks for: 'next', 'prev' or null. On the page only Page Down counts, which was so before. In full screen Page Up and the arrow
   *  keys count too, as in a lesson. */
  const way = (event) => (on || event.key === 'PageDown' ? slideKey(event) : null);

  return {
    get on() { return on; },
    enter, leave,
    way,
    /** The end of a round (`section`): the forward key presses the big button there, and the back key shows the last answer once more. On the page that is so only
     *  if a remote was used in this round (`remote`), because Page Down goes through the list of what was missed there. A button that is still below the window is
     *  brought into view first. In the first second after the end came (`since`) nothing is pressed: that was the press which ended the round, or its double.
     *  During a practice js/today-line.js puts a bright link to the next step there too ([data-today]): that is not the button of the game. */
    atEnd(event, { section, since, remote, back }) {
      const asked = on || remote ? way(event) : null; if (!asked) return;
      event.preventDefault();
      if (event.repeat || performance.now() - since < 1000) return;
      if (asked === 'prev') { back(); return; }
      const button = [...section.querySelectorAll('.btn-primary')].find((one) => !one.hidden && !one.closest('[data-today]'));
      if (button.getBoundingClientRect?.().bottom > win.innerHeight) win.scrollBy(0, win.innerHeight * .8); else button.click();
    },
    /** Once the page has its own listeners and has opened the round it had kept: a page that is loaded again in full screen comes back in full screen. */
    start() {
      for (const button of document.querySelectorAll('[data-full]')) button.addEventListener('click', () => (on ? leave() : enter()));
      document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && on && !event.defaultPrevented) { event.preventDefault(); leave(); } });
      for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, () => {
        const now = isReal();
        if (now && !on) show(false);   // left again before the browser was ready
        else if (!now && real) leave();   // Escape: a browser in full screen keeps this key for itself
        real = now;
      });
      steps.start();
    },
  };
}
