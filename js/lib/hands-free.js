/* Practice two meters away from the phone: the large view with the number and the name of the movement in letters as large as the screen allows,
   the line that shows how much of the pause is left or says that she waits, and the numbers of the countdown. In smaller letters: the turn, the Korean name
   and what is repeated. The clock is LessonTimeline, the rules are in
   js/lib/practice.js, and js/pages/lesson-player.js puts them together. The view is full screen with all controls away but a few (css/lesson.css, .lesson-mat). */
import { h, replaceChildren } from './dom.js';

const SMALL = 15;   // px: smaller letters are of no use on a mat

/** The largest whole number from `low` to `high` that fits. */
export function largest(low, high, fits) {
  while (low < high) { const middle = Math.ceil((low + high) / 2); if (fits(middle)) low = middle; else high = middle - 1; }
  return low;
}

/**
 * @param {object} o
 * @param {HTMLElement} o.region the player, @param {HTMLElement} o.picture the box with the 3D view, @param {HTMLElement} o.controls the row with Play
 * @param {() => void} o.onPress a press on the picture or on the words, @param {() => void} o.onClose “End”, or “Show all controls” in full screen
 * @param {() => void} o.onPace “Wait for me”, @param {() => void} o.onBehind “From behind”
 */
export function createHandsFree({ region, picture, controls, onPress, onClose, onPace, onBehind }) {
  const body = region.ownerDocument.body, name = h('p', { class: 'mat-name', id: 'mat-name', 'aria-atomic': 'true' });
  const [turn, korean, round] = ['mat-turn', 'mat-korean', 'mat-round'].map((kind) => h('p', { class: `mat-small ${kind}`, hidden: true })), words = h('div', { class: 'mat-words' }, turn, name, korean, round);
  // The line for the pause: in the large view, and small at the upper edge of the picture for the other views.
  const [line, small] = ['mat-line', 'page-line'].map((name) => h('div', { class: name, 'aria-hidden': 'true' }, h('span', {})));
  small.hidden = true;
  const count = h('p', { class: 'count-in', 'aria-hidden': 'true', hidden: true }), paused = h('p', { class: 'lesson-waiting mat-paused', hidden: true });
  const close = h('button', { type: 'button', class: 'mat-close', on: { click: onClose } }, 'Show all controls');
  // Two choices that somebody makes from the mat: they lie in the corners of the picture that she does not reach.
  const pace = h('button', { type: 'button', class: 'mat-choice mat-pace', id: 'mat-pace', 'aria-pressed': 'false', on: { click: onPace } }, 'Wait for me');
  const behind = h('button', { type: 'button', class: 'mat-choice mat-behind', id: 'mat-behind', 'aria-pressed': 'false', on: { click: onBehind } }, 'From behind');
  const waits = h('p', { class: 'mat-waits' });   // in the line, where it covers nothing: her feet show the stance while the class looks
  line.removeAttribute('aria-hidden'); line.firstChild.setAttribute('aria-hidden', 'true'); line.append(waits);
  picture.append(small, count, paused, behind, pace); picture.after(line, words); controls.append(close);
  let on = false, said = '', more = [];

  /** Words stay whole, so a long one can be what limits the size. The name comes first: it is as large as it fits alone, or up to a fifth smaller where that makes
      room for the small lines. What still finds no room is left out, the Korean name first. */
  function fit() {
    if (!on || !words.clientHeight) return;
    const set = (el, px) => { el.style.fontSize = `${px}px`; }, tall = (els) => els.reduce((sum, el) => sum + el.offsetHeight, 0);
    const fits = (els) => tall(els) <= words.clientHeight && els.every((el) => el.scrollWidth <= words.clientWidth);
    for (const el of [turn, korean, round]) el.hidden = true;
    const alone = largest(16, Math.round(words.clientHeight * .6), (px) => { set(name, px); return fits([name]); }), least = Math.ceil(alone * .8), most = Math.max(SMALL, Math.round(alone * .4));
    set(name, alone);
    for (const lines of [more, more.filter((el) => el !== korean), more.filter((el) => el === turn)]) {
      if (!lines.length) continue;
      for (const el of [turn, korean, round]) el.hidden = !lines.includes(el);
      const all = [name, ...lines], sized = (px) => { for (const el of lines) set(el, px); return fits(all); };
      set(name, alone); if (sized(most)) return;
      set(name, least);
      if (sized(SMALL)) {
        const px = largest(SMALL, most, sized); sized(px);
        set(name, largest(least, alone, (size) => { set(name, size); return fits(all); }));
        return;
      }
    }
    for (const el of [turn, korean, round]) el.hidden = true;
    set(name, alone);
  }
  function fitCount() { count.style.fontSize = `${Math.round(Math.min(picture.clientWidth, picture.clientHeight) * .6)}px`; }
  // Turning the phone, enlarged letters on the buttons below, and another view change the room for the words and for the number.
  if (typeof ResizeObserver === 'function') { new ResizeObserver(fitCount).observe(picture); new ResizeObserver(fit).observe(words); }

  /* A press pauses and goes on; a finger that turns the camera does not. */
  let from = null;
  region.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
  region.addEventListener('click', (e) => {
    if (!on || e.target.closest('button, a, input, select, summary')) return;
    if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) return;
    onPress();
  });

  return {
    get on() { return on; },
    /** @param {boolean} [fromPage] opened from the page: the button leads back there, and is called as in the warm-up and in Call the moves */
    show(yes, fromPage = false) { on = yes; if (yes) close.textContent = fromPage ? 'End' : 'Show all controls'; body.classList.toggle('lesson-mat', yes); fit(); },
    /** What stands beside the picture: the number of the movement, as in the list, and the name of the pose; or a sentence, without a number.
     *  In smaller letters: a turn, above the name as on the page, the Korean name, and what is repeated. */
    say(number, text, small = {}) {
      const { turned = '', named = '', again = '' } = small, all = [number, text, turned, named, again].join('|');
      if (said === all) return;
      said = all;
      more = [[turn, turned], [korean, named], [round, again]].filter(([el, words]) => { el.textContent = words; el.hidden = !words; return words; }).map(([el]) => el);
      replaceChildren(name, number ? h('span', { class: 'mat-number' }, h('span', { class: 'sr-only' }, 'Movement '), number) : null, number ? ' ' : null, text);
      fit();
    },
    /** What the lesson is waiting for, in words over the picture, or nothing. */
    wait(text) { if (paused.textContent !== text) paused.textContent = text; paused.hidden = !on || !text; },
    /** “Wait for me”: whether it is chosen, and what a press does now. These words stand in the line between the picture and the name. */
    pace(own, text) {
      if (pace.getAttribute('aria-pressed') !== String(own)) pace.setAttribute('aria-pressed', String(own));
      line.classList.toggle('is-own', own); if (waits.textContent !== text) waits.textContent = text;
    },
    behind(yes) { behind.setAttribute('aria-pressed', String(yes)); },
    /** The number of the countdown, or null. @returns {boolean} whether it is a new number */
    count(number) {
      const text = number ? String(number) : '', fresh = text !== '' && (count.hidden || count.textContent !== text);
      if (fresh) { count.textContent = text; fitCount(); }
      count.hidden = !text;
      return fresh;
    },
    /** How much of the pause is left, from 1 to 0. Without a pause the line in the large view is empty and keeps its place; the small one is away. */
    left(share) { for (const box of [line, small]) box.firstChild.style.transform = `scaleX(${share.toFixed(4)})`; small.hidden = on || !share; },
  };
}

/* The black key of a remote for slides: the whole screen dark, so that a class looks at its instructor. It says how it ends: the key may have been pressed by
   accident. Any key and any press make it light again, and do nothing else. `place` is for an open dialog: it lies above everything that is not inside it. */
export function createDarkScreen({ doc = document, place = doc.body, onDark, onLight }) {
  const words = h('p', {}), sheet = h('div', { class: 'dark-screen', role: 'status', hidden: true, on: { click: () => light(), mousedown: (event) => event.preventDefault() } }, words);   // the focus stays where it was, or the space bar would do nothing afterwards
  place.append(sheet);
  function light() { sheet.hidden = true; words.textContent = ''; onLight?.(); }
  return {
    get on() { return !sheet.hidden; },
    light,
    dark() { sheet.hidden = false; words.textContent = 'Press any key or the screen to go back.'; onDark(); },
  };
}
