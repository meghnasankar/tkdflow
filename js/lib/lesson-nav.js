/* Lesson practice helpers: pose deep links, scoped keyboard controls,
   pause-on-hide and copy-to-clipboard. Everything here is pure or takes its
   browser objects as arguments, so it can be tested in Node.

   Pose numbers are 1-based positions in the animation. They stand in addresses only: what
   people read is the number of the movement (place-words.js). */

import { officialLabel, placeName } from './place-words.js';

export { officialLabel };

export const POSE_PARAM = 'pose';
export const PLAYER_HASH = '#player';
export const LESSON_PATH = '/taegeuk-1.html';

const POSE_VALUE_RE = /^[1-9][0-9]{0,2}$/; // 1–999, digits only, no leading zero/sign/space

/**
 * Read the `pose` query value strictly.
 * @returns {{ index: number|null, problem: null|'malformed'|'out-of-range'|'duplicate' }}
 *   index is 0-based; null means "no valid pose requested" (caller shows pose 1).
 */
export function parsePoseParam(search, count) {
  let params;
  try { params = new URLSearchParams(typeof search === 'string' ? search : ''); } catch { return { index: null, problem: 'malformed' }; }
  const values = params.getAll(POSE_PARAM);
  if (values.length === 0) return { index: null, problem: null };
  if (values.length > 1) return { index: null, problem: 'duplicate' };
  const raw = values[0];
  if (!POSE_VALUE_RE.test(raw)) return { index: null, problem: 'malformed' };
  const n = Number(raw);
  if (!Number.isInteger(count) || n < 1 || n > count) return { index: null, problem: 'out-of-range' };
  return { index: n - 1, problem: null };
}

/** Message shown when a link could not be used. Never echoes the raw value. */
export function poseLinkProblemText(problem) {
  if (!problem) return '';
  const why = {
    'out-of-range': 'names a place that this form does not have',
    duplicate: 'names more than one place',
  }[problem] ?? 'does not say which place it means';
  return `This link ${why}, so the lesson starts at the beginning.`;
}

/**
 * Build a link to a pose, or to what `search` names instead (a part: partQuery() in form-parts.js). Uses the page's own origin (so preview and local
 * links stay on the same host) and a fixed path; nothing from the current
 * URL other than the origin is copied. Non-http(s) origins get a relative link.
 */
export function poseUrl(origin, index, path = LESSON_PATH, search = `?${POSE_PARAM}=${Math.trunc(index) + 1}`) {
  const safePath = /^\/[a-z0-9-]+\.html$/.test(path) ? path : LESSON_PATH;
  const query = `${search}${PLAYER_HASH}`;
  let base;
  try { base = new URL(String(origin)); } catch { base = null; }
  if (!base || (base.protocol !== 'http:' && base.protocol !== 'https:')) return `${safePath}${query}`;
  return `${base.origin}${safePath}${query}`;
}

/**
 * Keep the selected pose in step with browser history.
 * - start(): applies the current URL once and adds ONE popstate listener
 *   (calling start() again does nothing).
 * - Fragment-only navigation (the skip link) leaves the pose alone.
 * - Every applied link selects its pose PAUSED (player.select always pauses).
 * - push(index, url): selects the pose paused and records its link, or the one given, without reloading.
 * - keep(url): the link of what is on the screen takes the place of the address, for the way back from another page. The link of a part does
 *   not say which of its poses that was, so the pose goes with it in history.state.
 * - elsewhere(search): asked when the address names no pose; gives the pose to stand at (0-based), or null.
 */
export function createPoseHistory({ win, player, count, path = LESSON_PATH, onProblem = () => {}, elsewhere = () => null }) {
  let started = false;
  let lastSearch = null;
  const keptPose = () => { const pose = win.history?.state?.pose; return Number.isInteger(pose) && pose >= 0 && pose < count ? pose : null; };
  const apply = () => {
    const search = win.location.search;
    if (search === lastSearch) return; // hash-only change
    lastSearch = search;
    const { index, problem } = parsePoseParam(search, count);
    onProblem(problem);
    const other = index === null && !problem ? elsewhere(search) : null;
    if (index !== null) player.select(index, 'link');
    else if (other !== null) player.select(keptPose() ?? other, 'part-link');
    else if (problem || player.index !== 0) player.select(0, 'link');
  };
  const onPop = () => apply();
  return {
    start() {
      if (started) return;
      started = true;
      apply();
      win.addEventListener('popstate', onPop);
    },
    push(index, link = null) {
      player.select(index, 'link');
      const url = link ?? poseUrl(win.location.origin, player.index, path);
      const target = new URL(url, win.location.href);
      if (target.search + target.hash !== win.location.search + win.location.hash) {
        win.history.pushState(null, '', url);
      }
      lastSearch = win.location.search;
      onProblem(null);
      return url;
    },
    keep(url) {
      win.history.replaceState({ ...win.history.state, pose: player.index }, '', url);
      lastSearch = win.location.search;   // else the next jump to a heading looked like a new link, and went back to this pose
    },
    destroy() {
      if (!started) return;
      started = false;
      win.removeEventListener('popstate', onPop);
    },
  };
}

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

const NATIVE_KEY_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);
const isSlider = (t) => t?.tagName === 'INPUT' && t.type === 'range';

/**
 * Map a keydown inside the player region to a player action, or null to
 * leave the key to the browser. Native controls keep their own keys:
 * range/select/text fields keep arrows/Home/End/typing, buttons and links
 * keep Space/Enter. A slider has no use for Space, K or R, so on the timeline
 * they play, pause and replay as elsewhere (Space scrolled the page away from
 * the performer), and Shift with an arrow goes to the next or previous pose, as
 * the hint under the player says. Other modified keys and IME composition are
 * never taken.
 */
export function playerKeyAction(e, region) {
  if (!e || e.defaultPrevented || e.isComposing) return null;
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const t = e.target;
  const slider = isSlider(t);
  if (e.shiftKey) return slider ? { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key] ?? null : null;
  if (slider && ![' ', 'Spacebar', 'k', 'r', 'R'].includes(e.key)) return null;
  if (t && !slider && (NATIVE_KEY_TAGS.has(t.tagName) || t.isContentEditable)) return null;
  switch (e.key) {
    case 'ArrowLeft': return 'prev';
    case 'ArrowRight': return 'next';
    case 'Home': return 'first';
    case 'End': return 'last';
    case 'k': return 'toggle';
    case 'r':
    case 'R': return 'replay';
    case ' ':
    case 'Spacebar':
      return t === region || slider ? 'toggle' : null; // Space on a button/link activates it natively
    default: return null;
  }
}

/**
 * How far a key moves the timeline, in seconds, or null to leave the key alone: a second for an arrow, five for Page Up and
 * Page Down. (The slider's own step is a hundredth of a second, for dragging.)
 */
export function timelineKeyStep(e) {
  if (!e || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !isSlider(e.target)) return null;
  return { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5 }[e.key] ?? null;
}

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

/** Handle a scoped player key, consuming repeats without toggling repeatedly. */
export function handlePlayerKey(e, region, player) {
  const action = playerKeyAction(e, region);
  if (!action) return false;
  e.preventDefault();
  if (!['toggle', 'replay'].includes(action) || !e.repeat) player[action]?.();
  return true;
}

/**
 * Pause playback when the page is hidden or being left; never resume.
 * `onHide` lets the page settle any in-flight canvas animation.
 */
export function createLifecyclePause({ doc, win, player, onHide = () => {} }) {
  let started = false;
  const hide = () => { player.pause(); onHide(); };
  const onVisibility = () => { if (doc.visibilityState === 'hidden') hide(); };
  return {
    start() {
      if (started) return;
      started = true;
      doc.addEventListener('visibilitychange', onVisibility);
      win.addEventListener('pagehide', hide);
    },
    destroy() {
      if (!started) return;
      started = false;
      doc.removeEventListener('visibilitychange', onVisibility);
      win.removeEventListener('pagehide', hide);
    },
  };
}

/**
 * Copy text with the async Clipboard API, bounded so a hanging permission
 * prompt cannot leave the UI waiting. Always resolves.
 * @returns {Promise<{ok: boolean, reason?: 'unavailable'|'denied'|'timeout'}>}
 */
export async function copyText(text, { clipboard, timeoutMs = 3000, schedule = setTimeout, cancel = clearTimeout } = {}) {
  if (!clipboard || typeof clipboard.writeText !== 'function') return { ok: false, reason: 'unavailable' };
  let timer;
  const deadline = new Promise((resolve) => { timer = schedule(() => resolve({ ok: false, reason: 'timeout' }), timeoutMs); });
  const attempt = (async () => {
    try { await clipboard.writeText(text); return { ok: true }; } catch { return { ok: false, reason: 'denied' }; }
  })();
  try { return await Promise.race([attempt, deadline]); } finally { cancel(timer); }
}

/** `what` the link leads to, in words: “movement 7”, “part 2”. */
export function copyStatusText(result, what) {
  if (result.ok) return `Link to ${what} copied.`;
  return `Could not copy automatically. The link to ${what} is selected below; copy it with your keyboard or menu.`;
}

/**
 * Hand a pose or a part to the browser's share sheet: `words` name it (“movement 4”), `say` tells more (“movement 4: Left low block”).
 * @returns {Promise<'shared'|'closed'|'failed'>} 'closed' when the visitor shut the sheet or it is still open: nothing to report.
 */
export async function sharePose({ title, words, say, url }, nav) {
  try {
    await nav.share({ title: `${title}, ${words}`, text: `${title}, ${say}`, url });
    return 'shared';
  } catch (error) {
    return ['AbortError', 'InvalidStateError'].includes(error?.name) ? 'closed' : 'failed';
  }
}

/** The name of a pose in one line of text: in the ATA lessons the sheet's word, and ours in parentheses where it is another one. */
export const fullName = (pose) => pose.name + (pose.also ? ` (${pose.also})` : '');

/** Accessible description for the canvas: identifies the selected pose. */
export function poseDescription(pose, index) {
  const label = officialLabel(pose);   // the ready position and the return to it have no number, and their names say the rest
  return `3D character${label ? `, ${placeName(label, index)}` : ''}: ${fullName(pose)}${pose.kihap ? ', kihap' : ''}.`;
}
