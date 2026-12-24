/* “Movement 10 of 18” as a button, in full screen and in the large view of hands-free practice: it opens a list of the movements to go to one of
   them. On the page itself the list stands beside or below the player. The browser's own dialog keeps the focus inside and gives it back. */
import { h } from './dom.js';

/**
 * @param {object} o
 * @param {{label: string, name: string}[]} o.entries the movements in order: the number (“R” and “E” for the ready position at the start and the end), and the name
 * @param {(n: number) => void} o.onPick gets the place in `entries`
 * @param {() => number} o.current the place in `entries` that is shown now
 */
export function createGoTo({ entries, onPick, current, doc = document }) {
  const rows = entries.map(({ label, name }, n) => h('button', { type: 'button', class: 'goto-row', on: { click: () => { close(); onPick(n); } } }, h('span', { class: 'move-num' }, label), h('span', {}, name)));
  const dialog = h('dialog', { class: 'goto', 'aria-labelledby': 'goto-title' },
    h('div', { class: 'goto-box' },
      h('div', { class: 'goto-head' }, h('h2', { id: 'goto-title' }, 'Go to a movement'), h('button', { type: 'button', class: 'goto-close', on: { click: () => close() } }, 'Close')),
      h('ol', { class: 'goto-list' }, ...rows.map((row) => h('li', {}, row)))));
  let from = null;   // the button that opened the list
  function close() { if (!dialog.open) return; if (dialog.close) dialog.close(); else dialog.open = false; back(); }
  /** The focus goes back to that button. The browser sees to it only if the button had the focus, and Safari gives a pressed button none: the whole player got it
   *  instead, and showed its card about the keys over the picture. */
  function back() { const to = from; from = null; if (to && doc.activeElement !== to) to.focus({ preventScroll: true }); }
  function open(event) {
    if (dialog.open) return;
    from = event.currentTarget;
    const here = current(), byKeys = event.detail === 0;   // a finger needs no ring around the row
    rows.forEach((row, n) => { if (n === here) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current'); });
    if (dialog.showModal) dialog.showModal(); else dialog.open = true;
    rows[here]?.scrollIntoView({ block: 'center' });
    rows[here]?.focus({ preventScroll: true, focusVisible: byKeys });
  }
  dialog.addEventListener('close', back);   // the Back button of a phone closes it too
  // A press beside the list: the box fills the dialog, so only the dark part around it is the dialog itself.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  // The list is long: the arrow keys go through it too.
  dialog.addEventListener('keydown', (e) => {
    const at = rows.indexOf(e.target), to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[e.key];
    if (at < 0 || to === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); rows[Math.max(0, Math.min(rows.length - 1, to))].focus();
  });
  doc.body.append(dialog);
  return {
    get open() { return !!dialog.open; },
    close,
    /** A button that opens the list. */
    opener: (name) => h('button', { type: 'button', class: `goto-open ${name}`, 'aria-haspopup': 'dialog', on: { click: open } }),
  };
}
