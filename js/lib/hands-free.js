/* Practice two meters away from the phone: the large view with the number and the name of the movement in letters as large as the screen allows,
   the line that shows how much of the pause is left, and the numbers of the countdown. The clock is LessonTimeline, the rules are in
   js/lib/practice.js, and js/pages/lesson-player.js puts them together. The view is full screen with all controls away but a few (css/lesson.css, .lesson-mat). */
import { h, replaceChildren } from './dom.js';

/** The largest whole number from `low` to `high` that fits. */
export function largest(low, high, fits) {
  while (low < high) { const middle = Math.ceil((low + high) / 2); if (fits(middle)) low = middle; else high = middle - 1; }
  return low;
}

/**
 * @param {object} o
 * @param {HTMLElement} o.region the player, @param {HTMLElement} o.picture the box with the 3D view, @param {HTMLElement} o.controls the row with Play
 * @param {() => void} o.onPress a press on the picture or on the words, @param {() => void} o.onClose “End”, or “Show all controls” in full screen
 */
export function createHandsFree({ region, picture, controls, onPress, onClose }) {
  const body = region.ownerDocument.body, name = h('p', { class: 'mat-name', id: 'mat-name', 'aria-atomic': 'true' }), words = h('div', { class: 'mat-words' }, name);
  // The line for the pause: in the large view, and small at the upper edge of the picture for the other views.
  const [line, small] = ['mat-line', 'page-line'].map((name) => h('div', { class: name, 'aria-hidden': 'true' }, h('span', {})));
  small.hidden = true;
  const count = h('p', { class: 'count-in', 'aria-hidden': 'true', hidden: true }), paused = h('p', { class: 'lesson-waiting mat-paused', hidden: true });
  const close = h('button', { type: 'button', class: 'mat-close', on: { click: onClose } }, 'Show all controls');
  picture.append(small, count, paused); picture.after(line, words); controls.append(close);
  let on = false, said = '';

  /** Words stay whole, so a long one can be what limits the size. */
  function fit() {
    if (!on || !words.clientHeight) return;
    const size = largest(16, Math.round(words.clientHeight * .6), (px) => { name.style.fontSize = `${px}px`; return name.offsetHeight <= words.clientHeight && name.scrollWidth <= words.clientWidth; });
    name.style.fontSize = `${size}px`;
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
    /** What stands beside the picture: the number of the movement, as in the list, and the name of the pose; or a sentence, without a number. */
    say(number, text) {
      if (said === `${number} ${text}`) return;
      said = `${number} ${text}`;
      replaceChildren(name, number ? h('span', { class: 'mat-number' }, h('span', { class: 'sr-only' }, 'Movement '), number) : null, number ? ' ' : null, text);
      fit();
    },
    /** What the lesson is waiting for, in words over the picture, or nothing. */
    wait(text) { if (paused.textContent !== text) paused.textContent = text; paused.hidden = !on || !text; },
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
