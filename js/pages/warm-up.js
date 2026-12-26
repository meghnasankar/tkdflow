/* Warm up (warm-up.html). The steps, their times and their words stand in the page itself, so that they are there without JavaScript too. This file
   reads them from there, keeps the chosen length, and leads through them in a view that fills the screen. The figure comes only when somebody presses
   Start. Until she is there, and where she can't come, each step shows its picture. */
import { createRun, createTone } from '../lib/warm-up.js';
import { createDarkScreen, largest } from '../lib/hands-free.js';
import { slideKey } from '../lib/study-history.js';
import { pageClock } from '../lib/scoreboard.js';
import { createScreenLock } from '../lib/screen-lock.js';

const KEY = 'tkdflow.warmUp.v1', SHORT_SECONDS = 30;
const $ = (id) => document.getElementById(id);
const list = $('wu-list'), dialog = $('wu-run'), lock = createScreenLock(), tone = createTone();
const clock = pageClock(() => performance.now(), () => Date.now());
const ALL = [...list.querySelectorAll('.wu-step')].map((item) => ({
  item, id: item.dataset.step, seconds: Number(item.dataset.seconds), short: item.hasAttribute('data-short'),
  name: item.querySelector('h3').textContent, does: item.querySelector('.wu-say').textContent, easier: item.querySelector('.wu-easier').textContent, picture: item.querySelector('img').getAttribute('src'),
}));

/* ── the length ── */
const kept = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const keep = (value) => { try { localStorage.setItem(KEY, value); } catch { /* it is chosen again next time */ } };
const isShort = () => $('wu-short').checked;
const link = new URLSearchParams(location.search), linked = link.get('length');   // a link can name the length (js/lib/today.js). It is not kept: nobody chose it here
/** In a practice without kicks the step with the slow, low kicks is left out. The short form then has the heel lifts of the long one, so that it stays three minutes. */
let noKicks = link.get('kicks') === 'no';
const steps = () => {
  const some = ALL.filter((step) => !noKicks || step.id !== 'kicks');
  return isShort() ? some.filter((step) => step.short || (noKicks && step.id === 'heels')).map((step) => ({ ...step, seconds: SHORT_SECONDS })) : some;
};
/** The list below, and with it the sheet of paper, shows the chosen length. */
function showLength() {
  const chosen = steps();
  for (const step of ALL) {
    const now = chosen.find((s) => s.id === step.id);
    step.item.hidden = !now;
    if (now) step.item.querySelector('.wu-time').textContent = `${now.seconds} seconds`;
  }
  $('wu-sum').textContent = `${isShort() ? 'Six steps, three minutes' : `${noKicks ? 'Nine' : 'Ten'} steps, about six minutes`}. Go from one to the next without a break.`;
  $('wu-full').nextElementSibling.lastChild.textContent = ` ${noKicks ? 9 : 10} steps`; $('wu-no-kicks').hidden = !noKicks;
}
$('wu-short').checked = (['short', 'full'].includes(linked) ? linked : kept()) === 'short'; $('wu-full').checked = !isShort();
showLength();
for (const id of ['wu-full', 'wu-short']) $(id).addEventListener('change', () => { keep(isShort() ? 'short' : 'full'); showLength(); });
$('wu-with-kicks').addEventListener('click', () => { noKicks = false; showLength(); $('wu-steps-title').focus({ preventScroll: true }); });   // the button is gone

/* ── the figure ── */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let view = null, clipOf = null, asked = false, step = null;
/** The picture stays, and nothing has to be said: it shows the step, and so do the words. */
function noFigure() { view?.rest(true); view = null; $('wu-canvas').hidden = true; $('wu-still').hidden = false; }
async function callFigure() {
  if (asked) return;
  asked = true;
  try {
    const [lib, moves] = await Promise.all([import('../animation/move-view.js'), import('../animation/warm-up-moves.js')]);
    clipOf = moves.warmUpClip; $('wu-canvas').hidden = false;
    view = lib.createMoveView($('wu-canvas'), { onError: noFigure, onReady() { $('wu-still').hidden = true; } });
    if (step) view.show(clipOf(step.id));
    if (run?.paused) moveOn(false);   // Pause was pressed while she was on her way
    view.rest(!dialog.open || $('wu-stage').hidden);
  } catch { asked = !!view; noFigure(); }   // a file that did not arrive is asked for again at the next start
}
/** With reduced motion she stands in the pose of the picture, and Pause has nothing to stop. */
const moveOn = (on) => { if (!calm()) view?.play(on); };

/* ── one round ── */
let run = null, now = [], shown = '', timer = 0;

/** Name and sentence as large as the room between the clock and the buttons allows. The easier way under them is read from the mat too: it is half as large as the
    sentence, and never smaller than the style sheet has it. Words stay whole. */
function fit() {
  const box = $('wu-words'), name = $('wu-name'), does = $('wu-does'), easy = $('wu-easy'), GAP = 8;
  if (!dialog.open || !box.clientHeight) return;
  const fits = (el, height) => el.offsetHeight <= height && el.scrollWidth <= el.clientWidth;
  does.style.fontSize = '0px'; easy.style.fontSize = '';
  const least = parseFloat(getComputedStyle(easy).fontSize), high = box.clientHeight - easy.offsetHeight - GAP;
  name.style.fontSize = `${largest(18, 150, (px) => { name.style.fontSize = `${px}px`; return fits(name, high * .44); })}px`;
  const room = box.clientHeight - name.offsetHeight - 2 * GAP, most = Math.round(parseFloat(name.style.fontSize) * .92);
  const sized = (px) => { does.style.fontSize = `${px}px`; easy.style.fontSize = `${Math.max(Math.min(least, px), Math.ceil(px / 2))}px`; return fits(does, room) && fits(easy, room - does.offsetHeight); };
  sized(largest(16, Math.max(16, most), sized));
}
/** The words of a step change once, and are said once: only #wu-said speaks by itself. */
function showStep({ phase, index }) {
  const over = phase === 'done', next = now[index + 1], fresh = step !== now[index];   // the first step stands there during 3-2-1 already
  step = now[index];
  $('wu-count').textContent = over ? '' : phase === 'ready' ? 'Get ready' : `Step ${index + 1} of ${now.length}`;
  $('wu-next').textContent = over ? '' : next ? `Next: ${next.name}` : 'This is the last step';
  $('wu-easy').textContent = over ? '' : step.easier;
  $('wu-stage').hidden = $('wu-tools').hidden = $('wu-end').hidden = over; $('wu-over').hidden = !over;
  dialog.classList.toggle('is-over', over);
  if (over) {
    $('wu-name').textContent = 'Done'; $('wu-does').textContent = 'Start your practice now. Go slowly at first.';
    $('wu-said').textContent = 'Done. Start your practice now. Go slowly at first.';
    view?.rest(true); lock.hold(false); stopTimer();
    const next = $('wu-to-practice'); (next.hasAttribute('data-next') ? next : $('wu-close')).focus();   // during a practice the way on is the bright button (js/today-line.js)
  } else if (fresh) {
    $('wu-name').textContent = step.name; $('wu-does').textContent = step.does; $('wu-still').setAttribute('src', step.picture);
    $('wu-said').textContent = `Step ${index + 1} of ${now.length}: ${step.name}. ${step.does}`;
    if (view) view.show(clipOf(step.id));
  }
  fit();
}
function tick() {
  if (!run) return;
  clock.look(true);   // the time that a phone has slept counts: its step is over
  const at = run.at(), key = `${at.phase} ${at.index}`;
  if (key !== shown) {
    const first = !shown;
    shown = key;
    if (!first && at.phase !== 'ready') tone.play(at.phase === 'done');
    showStep(at);
  }
  $('wu-clock').textContent = String(at.count); $('wu-line').style.transform = `scaleX(${at.share.toFixed(3)})`;
}
const stopTimer = () => { clearInterval(timer); timer = 0; };
function setPaused(paused) {
  if (!run || run.at().phase === 'done') return;
  if (paused) run.pause(); else run.go();
  $('wu-pause').textContent = paused ? 'Go on' : 'Pause'; dialog.classList.toggle('is-paused', paused);
  moveOn(!paused); lock.hold(!paused); tick();
}
/** When the view came or went, or was light again. The second tap of a double tap lands on what stands there by then: the whole view is a pause button. */
let changed = -Infinity;
document.addEventListener('click', (event) => { if (event.detail && performance.now() - changed < 400) { event.preventDefault(); event.stopPropagation(); } }, true);
// Enter that is still held down from “Start” would press Pause over and over.
dialog.addEventListener('keydown', (event) => { if (event.repeat && event.key === 'Enter') event.preventDefault(); });
function start() {
  changed = performance.now();
  now = steps(); shown = ''; step = null;
  tone.allow(); callFigure();
  if (!dialog.open) dialog.showModal();
  run = createRun(now, clock.now);
  view?.rest(false); setPaused(false); $('wu-pause').focus();
  stopTimer(); timer = setInterval(tick, 200);
}
/** Whichever way it was closed: End, Close, the link, or Escape. */
function ended() {
  changed = performance.now();
  run = null; stopTimer(); lock.hold(false); view?.rest(true); $('wu-said').textContent = ''; sheet.light();
}
for (const id of ['wu-start', 'wu-more']) $(id).addEventListener('click', start);   // “Once more” begins again in the open view
$('wu-pause').addEventListener('click', () => { tone.allow(); setPaused(!run.paused); });
$('wu-skip').addEventListener('click', () => { tone.allow(); run.next(); tick(); });
$('wu-back').addEventListener('click', () => { tone.allow(); run.back(); tick(); });
for (const id of ['wu-end', 'wu-close', 'wu-to-after']) $(id).addEventListener('click', () => dialog.close());
dialog.addEventListener('close', ended);
// The whole view is one large button for whoever stands on the mat: the figure and the words too.
dialog.addEventListener('click', (event) => {
  if (!run || event.target.closest('button, a, .dark-screen')) return;
  tone.allow(); setPaused(!run.paused);
  if (!$('wu-tools').hidden) $('wu-pause').focus();   // the press took the focus away from the button, and the space key has to work on
});
/* A remote for slides, while the steps run: its keys go to the next step and back, and its black key makes the screen dark, as in a lesson with “Do it with me”.
   No remote has a key for “Go on”, so the clock, which stands in the dark, goes on with the light. */
let goOn = false;
const sheet = createDarkScreen({ place: dialog, onDark() { goOn = !run.paused; setPaused(true); }, onLight() { changed = performance.now(); if (goOn) setPaused(false); goOn = false; } });
document.addEventListener('keydown', (event) => {
  if (sheet.on) {
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation(); if (event.repeat) return;   // (the key that made it dark may be held a little too long)
    sheet.light(); document.addEventListener('keyup', (up) => up.preventDefault(), { once: true, capture: true }); return;   // Firefox presses a button with the space bar only when it comes up
  }
  if (!run || run.at().phase === 'done') return;
  const way = slideKey(event), black = ['.', 'b', 'B'].includes(event.key) && !event.defaultPrevented && !event.isComposing && !event.ctrlKey && !event.metaKey && !event.altKey;
  if (!way && !black) return;
  event.preventDefault(); if (event.repeat) return;
  tone.allow(); if (black) sheet.dark(); else { if (way === 'next') run.next(); else run.back(); tick(); }
}, true);
/** Back from another app, or a phone that slept: the browser took the lock away, and the clock looks at once. */
function back() {
  if (document.visibilityState === 'hidden' || !run) return;
  tick();
  if (run.paused || run.at().phase === 'done') return;
  lock.hold(false); lock.hold(true);
}
document.addEventListener('visibilitychange', back); window.addEventListener('pageshow', back);
if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe($('wu-words'));

$('wu-print').addEventListener('click', () => window.print());
$('wu-late').remove();
$('wu-start').disabled = false;
