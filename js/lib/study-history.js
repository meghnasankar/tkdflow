/* Full screen in the lessons and in the games: its step in the browser's history, and the keys of a remote for slides.
   A file of its own that needs no other one, so that a game does not wait for the code of the lessons (lesson-nav.js). */

/**
 * Full screen as a step in the browser's history, so that the Back button of a phone closes it and stays in the lesson.
 * - enter(): adds an entry, before the page changes, so that the entry below keeps its place on the page. The heading in the address (“#player”,
 *   “#move-list”) has done its work and goes: on the way back a browser would jump there again, and take the focus from the button.
 * - leave(): full screen was closed with a button or a key: its entry goes, or the next Back would do nothing.
 * - isOn(): whether the page shows full screen now.
 * - onChange(on): Back, Forward, or a page that is opened again at such an entry: full screen is to be on or off.
 * The pose in the address stays, so createPoseHistory sees nothing of this.
 */
export function createStudyHistory({ win, isOn, onChange }) {
  const here = () => win.history?.state?.study === true;
  let leaving = false;
  const enter = () => {
    // (A browser may refuse: Safari after a hundred entries in half a minute. Full screen works without one.)
    const { state } = win.history, [address, heading] = win.location.href.split('#');
    try {
      if (heading !== undefined) win.history.replaceState(state, '', address);
      win.history.pushState({ ...state, study: true }, '', address);
    } catch { /* Back leaves the lesson then, as it did before */ }
  };
  return {
    enter,
    leave() { if (here() && !leaving) { leaving = true; win.history.back(); } },
    start() {
      win.addEventListener('popstate', () => {
        if (leaving && !here()) { leaving = false; if (isOn()) enter(); return; }   // (opened again before the entry was gone)
        leaving = false;
        onChange(here());
      });
      if (here()) onChange(true);
    },
  };
}

/** What keeps the keys for itself: lists, text fields, sliders. */
export const NATIVE_KEY_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

/**
 * Full screen and the large view: the keys of a remote for slides (Page Down and Page Up) and the arrow keys go to the next and the previous movement.
 * A remote sends its keys to whatever has the focus, so a list that was used last does not keep Page Down; the arrow keys belong to it and to the
 * time line, as everywhere. Shift with an arrow is a pose, as on the page.
 */
export function slideKey(e) {
  if (!e || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return null;
  const way = { PageDown: 'next', PageUp: 'prev', ArrowRight: 'next', ArrowLeft: 'prev' }[e.key] ?? null;
  return way && e.key.startsWith('Arrow') && NATIVE_KEY_TAGS.has(e.target?.tagName) ? null : way;
}
