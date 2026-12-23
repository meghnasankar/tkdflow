/* Round timer and scoreboard page: a setup form, and a board that takes the whole window. The rules, the clock and the words are in
   js/lib/scoreboard.js; this file draws them, listens to presses and looks after the sound, the screen lock and the stored match.
   Nothing leaves the browser tab. */
import { h, replaceChildren } from '../lib/dom.js';
import * as sb from '../lib/scoreboard.js';

const $ = (id) => document.getElementById(id);
const STORE = 'tkdflow.scoreboard.v1';
const KEYS = { q: ['blue', 'punch'], w: ['blue', 'trunk'], e: ['blue', 'head'], r: ['blue', 'turn-trunk'], t: ['blue', 'turn-head'], a: ['blue', 'gamjeom'],
  y: ['red', 'punch'], u: ['red', 'trunk'], i: ['red', 'head'], o: ['red', 'turn-trunk'], p: ['red', 'turn-head'], l: ['red', 'gamjeom'] };

const clock = sb.pageClock(() => performance.now(), () => Date.now());
let match = sb.newMatch({ preset: 'usa-aspiring' }), options = { sound: true, keys: true };
let boardOpen = false, openedAt = -Infinity, timer = 0, roundEnded = -Infinity, began = null, saidSoon = false, noteSaid = '', undone = '', pageTop = 0;

const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };   // unchanged text is left alone: no work, nothing read out
const isOpen = (id) => $(id).hasAttribute('open');
/** Speaks to a screen reader. While a dialog is open, everything behind it is out of reach, so the dialog has a line of its own. */
const say = (text) => { $(isOpen('sb-more') ? 'sb-more-say' : isOpen('sb-note') ? 'sb-note-say' : 'sb-say').textContent = text; };

/* ── Storage: this tab only, and the page works without it ── */

function save() { try { sessionStorage.setItem(STORE, sb.pack(match, clock.now(), Date.now(), options)); } catch { /* refused or full: the match lasts until the page is left */ } }
function load() { try { return sb.unpack(sessionStorage.getItem(STORE), clock.now(), Date.now()); } catch { return null; } }

/* ── Sound: plain tones. A browser allows them only after a press ── */

const Sound = window.AudioContext || window.webkitAudioContext;
let audio = null, planned = [];
const TONES = { soon: { pitch: 880, beeps: [[0, .12], [.2, .12]] }, ready: { pitch: 780, beeps: [[0, .25], [.35, .25]] }, over: { pitch: 620, beeps: [[0, 1.2]] } };

/** Hands the coming tones to the sound system with their exact times, and takes back the ones that are no longer right. */
function planTones() {
  if (!audio || audio.state !== 'running') return;
  const at = audio.currentTime;
  for (const tone of planned) if (tone.at > at + .25) tone.out.disconnect();   // one that sounds, or is about to, stays
  planned = planned.filter((tone) => tone.at <= at + .25 && tone.at > at - 2);
  if (!options.sound) return;
  for (const { in: wait, tone } of sb.tonePlan(match, clock.now())) {
    if (planned.some((p) => p.tone === tone && Math.abs(p.at - (at + wait)) < .3)) continue;
    const out = audio.createGain(), { pitch, beeps } = TONES[tone];
    out.gain.value = 0; out.connect(audio.destination);
    for (const [from, long] of beeps) {
      const osc = audio.createOscillator(), begin = at + wait + from;
      osc.type = 'square'; osc.frequency.value = pitch; osc.connect(out);
      out.gain.setValueAtTime(0, begin); out.gain.linearRampToValueAtTime(.3, begin + .01);
      out.gain.setValueAtTime(.3, begin + long - .02); out.gain.linearRampToValueAtTime(0, begin + long);
      osc.start(begin); osc.stop(begin + long);
    }
    planned.push({ at: at + wait, tone, out });
  }
}
function allowSound() {
  if (!Sound || !options.sound || audio?.state === 'running') return;
  try {
    if (!audio) { audio = new Sound(); audio.onstatechange = () => { planTones(); draw(); }; }
    audio.resume()?.catch?.(() => {});
    planTones();
  } catch { audio = null; }   // no sound device: the end of a round is still shown
}

/* ── The screen stays on while a clock runs ── */

let lock = null, asking = false;
async function keepAwake() {
  const wanted = () => sb.runs(match) && document.visibilityState === 'visible';
  if (!navigator.wakeLock || asking) return;
  if (!wanted()) { const old = lock; lock = null; old?.release().catch(() => {}); return; }
  if (lock && !lock.released) return;
  asking = true;
  try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; }   // refused, for example with a low battery
  asking = false;
  if (lock && !wanted()) keepAwake();
}

/* ── The board ── */

const score = () => { const t = sb.shown(match); return `Blue ${t.blue}, Red ${t.red}`; };

function draw() {
  const now = clock.now(), m = match, board = $('sb-board'), face = m.injury || m.clock, points = m.setup.points, note = sb.advice(m), res = sb.result(m);
  const left = sb.leftAt(face, now), main = sb.mainButton(m), over = m.phase !== 'round';
  board.dataset.state = m.injury ? 'injury' : over ? (m.phase === 'rest' ? 'rest' : 'over') : sb.inLastSeconds(m, now) && left > 0 ? 'last' : sb.runs(m) ? 'run' : 'stop';
  board.dataset.main = main.do;
  board.classList.toggle('sb-only', !points);
  setText($('sb-state'), sb.stateWords(m, now));
  setText($('sb-time'), sb.clockText(left));
  setText($('sb-main'), main.label);
  setText($('sb-line'), note ? note.text : undone || sb.statusLine(m));
  $('sb-strip').classList.toggle('is-note', !!note);
  hide($('sb-decide'), !note);
  $('sb-minus').disabled = $('sb-plus').disabled = !!m.injury || !['round', 'rest'].includes(m.phase);
  $('sb-injury').disabled = m.phase !== 'round' || !!m.injury;
  $('sb-undo').disabled = !m.log.length || m.phase === 'end';
  setText($('sb-sound'), !options.sound ? 'Sound off' : audio?.state === 'running' ? 'Sound on' : 'Sound: tap');
  if (points) {
    const t = sb.shown(m), won = sb.roundsWon(m);
    for (const side of sb.SIDES) {
      const total = $(`sb-${side}-score`), text = String(t[side]);
      setText(total, text); total.classList.toggle('is-long', text.length > 2);
      setText($(`sb-${side}-who`), m.setup.names[side]);
      total.closest('.sb-side').querySelector('.sb-kr').hidden = !!m.setup.names[side];   // a name needs the room
      setText($(`sb-${side}-meta`), [m.setup.system === 'rounds' ? `Won ${won[side]}` : '', `Gam-jeom ${t.gamjeom[side]}`].filter(Boolean).join(' · '));
      total.closest('.sb-side').classList.toggle('is-winner', res?.side === side);
    }
    for (const b of board.querySelectorAll('.sb-point')) b.disabled = m.phase === 'end';
  }
  if (isOpen('sb-more')) setText($('sb-more-time'), sb.runs(m) ? `${m.injury ? 'Injury ' : m.phase === 'rest' ? 'Rest ' : ''}${sb.clockText(left)}` : '');
  drawResume(now);
}
/** Hides a control; a keyboard that stood on it goes to the big button. */
function hide(el, hidden) {
  if (el.hidden === hidden) return;
  if (hidden && document.activeElement === el) $('sb-main').focus({ preventScroll: true });
  el.hidden = hidden;
}
function drawResume(now) {
  const started = sb.hasStarted(match);
  $('sb-resume').hidden = !started;
  if (!started || boardOpen) return;
  const face = match.injury || match.clock;
  setText($('sb-resume-text'), `A match is on the board. ${sb.stateWords(match, now)}${sb.isOver(match) ? '' : `, ${sb.clockText(sb.leftAt(face, now))} on the clock`}.${match.setup.points ? ` ${score()}.` : ''}`);
}

/** Brings everything up to the present moment and comes back when the next second begins. */
function tick() {
  clearTimeout(timer);
  const events = sb.advance(match, clock.now()), last = events[events.length - 1];
  if (last) { if (events.includes('round-over')) roundEnded = clock.now(); saidSoon = false; changed(EVENTS[last]()); if (isOpen('sb-more')) drawMore(); return; }
  const now = clock.now(), soon = sb.inLastSeconds(match, now) && sb.runs(match);
  if (soon && !saidSoon) say('10 seconds left.');
  saidSoon = soon;
  draw();
  if (!sb.runs(match)) return;
  const left = sb.leftAt(match.injury || match.clock, now);
  timer = setTimeout(tick, left - (Math.ceil(left / 1000) - 1) * 1000);
}
const EVENTS = {
  'round-over': () => `Time. ${sb.statusLine(match)}${match.phase === 'rest' ? ` Rest: ${sb.timeWords(match.setup.rest)}.` : ''}`,
  'rest-over': () => `The rest is over. ${sb.roundName(match)} is ready.`,
  'injury-over': () => 'The minute for the injury is over.',
};

/** After every change: store it, plan the tones, say it once, draw it. `line` stands under the clock until the next change. */
function changed(words = '', line = '') {
  undone = line;
  const note = sb.advice(match), id = note?.id || '';
  if (note && id !== noteSaid) words = `${words} ${note.text} The button Decide has the choices.`.trim();
  noteSaid = id;
  if (words) say(words);
  save(); planTones(); keepAwake(); tick();
}

function addPoint(side, kind) {
  if (!match.setup.points || match.phase === 'end') return;
  const e = sb.addEntry(match, side, kind, clock.now());
  changed(`${sb.entryWords(e)}. ${score()}.`);
}
function undo() {
  const e = match.phase === 'end' ? null : match.log[match.log.length - 1];
  if (!e) return;
  if (e.round === match.round) { takeBack(); return; }
  // An entry of a round that is over can turn its winner, and the big numbers may not show it: ask first.
  const dialog = $('sb-note'), name = sb.roundName(match, e.round);
  setText($('sb-note-title'), 'Take it back?');
  replaceChildren($('sb-note-body'), h('p', { class: 'sb-note-text' }, `The last entry belongs to ${name.toLowerCase()}, which is over.`), h('p', {}, `${sb.entryTime(match, e)}: ${sb.entryWords(e)}.`),
    h('div', { class: 'sb-actions' }, button('Take it back', () => { shut(dialog); takeBack(); }, 'btn-dark'), button('Keep it', () => shut(dialog))));
  show(dialog, $('sb-note-title'));
}
function takeBack() {
  const e = sb.undo(match), before = e.round !== match.round, name = sb.roundName(match, e.round);
  const now = before && match.setup.system === 'rounds' ? `${name} now: ${sb.roundWords(match, e.round)}` : `${score()}.`;
  // After a round the line has its result, which is new as well.
  changed(`Taken back: ${sb.entryWords(e)}, ${name.toLowerCase()}. ${now}`, match.phase === 'round' ? `Taken back: ${sb.entryWords(e)} (${sb.entryTime(match, e)}).${before ? ` ${now}` : ''}` : '');
}
const ACTIONS = {
  start: () => { sb.start(match, clock.now()); return 'The clock runs.'; },
  stop: () => { sb.stop(match, clock.now()); return `Stopped at ${sb.clockText(match.clock.left)}.`; },
  close: () => { sb.endRound(match, clock.now()); return sb.statusLine(match); },
  next: () => { sb.nextRound(match); return `${sb.roundName(match)} is ready.`; },
  reopen: () => { sb.reopen(match); return `Back in ${sb.roundName(match).toLowerCase()}, ${sb.clockText(match.clock.left)} on the clock.`; },
  'injury-end': () => { sb.endInjury(match); return `Back to ${sb.roundName(match).toLowerCase()}, stopped at ${sb.clockText(match.clock.left)}.`; },
  again: () => { match = sb.newMatch(match.setup); noteSaid = ''; return 'Ready from the start.'; },
  more: () => { openMore(); return ''; },
};
function act(name) { const words = ACTIONS[name](); if (name !== 'more') changed(words); }
/** A press meant for "Stop" can come just after the time ran out, when the button already says something else: it counts for nothing. After a rest or
    an injury there is no such pause, because the tone calls for the next press at that very moment. */
function tooLate() { tick(); return clock.now() - roundEnded < 1000; }
/** `began` is what the button did when the finger or the key went down: if the clock has changed the button since, the press was not meant for it. */
function pressMain() {
  const meant = began, late = tooLate(), now = sb.mainButton(match).do;
  began = null;
  if (!late && (!meant || meant === now)) act(now);
}

/* ── The two dialogs ── */

const show = (dialog, title) => { if (dialog.showModal) { if (!dialog.open) dialog.showModal(); } else dialog.setAttribute('open', ''); title.focus(); };
const shut = (dialog) => { if (dialog.close) dialog.close(); else dialog.removeAttribute('open'); };
const button = (label, press, look = 'btn-secondary', id = null) => h('button', { type: 'button', id, class: `btn ${look}`, on: { click: press } }, label);

function openNote() {
  const note = sb.advice(match), dialog = $('sb-note');
  if (!note) return;
  const choose = (action) => { shut(dialog); sb.answer(match, action, clock.now()); changed(action.do === 'end' ? sb.result(match).text : sb.statusLine(match)); };
  setText($('sb-note-title'), 'What the rules say');
  replaceChildren($('sb-note-body'), h('p', { class: 'sb-note-text' }, note.text),
    note.more.length > 2 ? [h('p', {}, note.more[0]), h('ol', {}, note.more.slice(1).map((t) => h('li', {}, t)))] : note.more.map((t) => h('p', {}, t)),
    note.aside ? h('p', {}, note.aside) : null, note.cite ? h('p', { class: 'sb-ref' }, `${note.cite}.`) : null,
    h('div', { class: 'sb-actions' }, note.actions.map((a) => button(a.label, () => choose(a), 'btn-dark')),
      button(note.pass, () => { shut(dialog); match.passed.push(note.id); changed(); })));
  show(dialog, $('sb-note-title'));
}

function roundsTable() {
  const m = match, byRounds = m.setup.system === 'rounds', rows = [];
  for (let r = 1; r <= m.round; r += 1) {
    const t = sb.tally(m, r), done = r < m.round || m.phase !== 'round', golden = r > m.setup.rounds;
    let winner = null;
    if (byRounds && done) {
      const byPoints = t.blue === t.red ? 'Not decided' : `${t.blue > t.red ? 'Blue' : 'Red'}, by points`;
      winner = h('select', { id: `sb-winner-${r}`, 'aria-label': `Winner of round ${r}`, on: { change: (e) => { sb.decideRound(m, r, e.target.value); changed(`Round ${r}: ${e.target.value ? sb.SIDE_NAMES[e.target.value] : byPoints}.`); drawMore(); } } },
        h('option', { value: '' }, byPoints), h('option', { value: 'blue' }, 'Blue'), h('option', { value: 'red' }, 'Red'));
      winner.value = sb.decision(m, r) || '';
    }
    rows.push(h('tr', {}, h('th', { scope: 'row' }, golden ? 'Golden' : String(r)), h('td', {}, String(t.blue)), h('td', {}, String(t.red)), byRounds ? h('td', {}, winner || 'open') : null));
  }
  if (!byRounds) { const t = sb.tally(m); rows.push(h('tr', { class: 'sb-sum' }, h('th', { scope: 'row' }, 'All rounds'), h('td', {}, String(t.blue)), h('td', {}, String(t.red)))); }
  return h('div', { class: 'sb-scroll' }, h('table', { class: 'sb-table' }, h('caption', {}, `Points in each round${m.setup.names.blue || m.setup.names.red ? `: ${m.setup.names.blue || 'Blue'} (Blue), ${m.setup.names.red || 'Red'} (Red)` : ''}`),
    h('thead', {}, h('tr', {}, ['Round', 'Blue', 'Red', byRounds ? 'Winner' : null].filter(Boolean).map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, rows)));
}

let asked = false;   // a question stands in the place of the list's buttons
function ask(text, answers) {
  const title = h('p', { class: 'sb-ask', tabindex: '-1' }, text);
  asked = true;
  replaceChildren($('sb-more-tools'), title, ...answers.map(([label, press]) => button(label, press, 'btn-dark')), button('Cancel', () => { asked = false; drawMore(); $('sb-more-title').focus(); }));
  title.focus();
}
/** The buttons of the list. They speak of the round that is on, or of the one before as long as the next only waits. */
function moreTools() {
  const m = match, round = sb.lastClosed(m) || m.round, closed = sb.lastClosed(m) !== null, name = sb.roundName(m, round), low = name.toLowerCase(), count = m.log.filter((e) => e.round === round).length;
  const go = (action) => () => { shut($('sb-more')); act(action); }, unlessLate = (press) => () => { if (!tooLate()) press(); };
  const reset = (points) => { shut($('sb-more')); sb.resetRound(match, { points }); changed(`${name} starts again.${match.setup.points ? ` ${score()}.` : ''}`); };
  return [
    sb.hasNext(m) && m.phase !== 'rest' ? button(`Go on with round ${m.round + 1}`, unlessLate(go('next')), 'btn-secondary', 'sb-do-next') : null,
    !closed && !sb.isFresh(m) ? button(`End ${low} now`, unlessLate(go('close')), 'btn-secondary', 'sb-do-close') : null,
    closed ? button(`Back to ${low} (${sb.clockText(sb.cutAt(m, round))} left)`, unlessLate(go('reopen')), 'btn-secondary', 'sb-do-reopen') : null,
    closed || !sb.isFresh(m) || count ? button(`Start ${low} over`, unlessLate(() => {
      if (!count) reset(false);
      else ask(`The clock goes back to the start of ${low}. What about its ${count === 1 ? 'entry' : `${count} entries`}?`, [['Keep the points', () => reset(false)], ['Clear the points too', () => reset(true)]]);
    }), 'btn-secondary', 'sb-do-reset') : null,
    button('New match, same settings', unlessLate(() => {
      if (!sb.hasStarted(m)) go('again')();
      else ask('A new match clears this one, with its list.', [['Clear it and start new', go('again')]]);
    }), 'btn-secondary', 'sb-do-new'),
  ];
}
/** One entry of the list. The points of a Gam-jeom in the last 10 seconds can still be changed here, also in a later round. */
function logItem(e) {
  const to = e.points === 1 ? 2 : 1, words = `Make it ${to} ${to === 1 ? 'point' : 'points'}`, time = sb.entryTime(match, e);
  const press = () => { sb.setGamjeom(match, e.n, to); changed(`${time}: ${sb.entryWords(e)}.`); drawMore(); };
  const change = match.phase !== 'end' && sb.isLateGamjeom(e) ? button(words, press, 'btn-secondary btn-sm', `sb-change-${e.n}`) : null;
  change?.setAttribute('aria-label', `${words}: ${sb.SIDE_NAMES[e.side]}, Gam-jeom, ${time}`);
  return h('li', {}, h('span', {}, time), ' ', h('strong', {}, sb.entryWords(e)), change);
}
/** Draws the list, also again while it is open: a round or a rest can end behind it. An open question stays, and so does the keyboard's place. */
function drawMore() {
  const m = match, res = sb.result(m), at = document.activeElement, id = $('sb-more').contains(at) ? at.id : '';
  const keys = h('input', { type: 'checkbox', id: 'sb-more-keys', on: { change: (e) => { options.keys = e.target.checked; drawOptions(); save(); } } });
  keys.checked = options.keys;
  $('sb-more-result').hidden = !res; setText($('sb-more-result'), res ? res.text : '');
  if (!asked) replaceChildren($('sb-more-tools'), ...moreTools());
  replaceChildren($('sb-more-body'), m.setup.points ? [roundsTable(), h('h3', {}, 'What was entered'),
    m.log.length ? h('ol', { class: 'sb-log', reversed: true }, m.log.slice().reverse().map(logItem)) : h('p', {}, 'Nothing yet.'),
    h('div', { class: 'sb-check' }, keys, h('label', { for: 'sb-more-keys' }, 'Letter keys for the points'))] : null);
  if (id && document.activeElement !== at) ($(id) || $('sb-more-title')).focus({ preventScroll: true });
}
function openMore() {
  asked = false;
  setText($('sb-more-title'), match.setup.points ? 'List and more' : 'More');
  setText($('sb-more-time'), ''); $('sb-more-say').textContent = '';
  drawMore();
  show($('sb-more'), $('sb-more-title'));
  draw();
}

/* ── Opening and closing the board. It is a step in the history, so Back leaves the board and not the page; the match stays ── */

function openBoard({ step = true } = {}) {
  if (!boardOpen) pageTop = window.scrollY || 0;
  boardOpen = true;
  document.documentElement.classList.add('sb-open');
  $('sb-board').hidden = false;
  if (step) { openedAt = clock.now(); history.pushState({ sb: true }, ''); }
  window.scrollTo?.(0, 0);
  $('sb-main').focus({ preventScroll: true });
  drawOptions(); tick();
}
function closeBoard() {
  boardOpen = false;
  for (const dialog of [$('sb-note'), $('sb-more')]) if (dialog.hasAttribute('open')) shut(dialog);
  if (fullScreen()) leaveFull();
  document.documentElement.classList.remove('sb-open');
  $('sb-board').hidden = true; $('sb-confirm').hidden = true;
  tick();
  window.scrollTo?.({ top: pageTop, behavior: 'instant' });
  ($('sb-resume').hidden ? $('sb-open') : $('sb-back')).focus({ preventScroll: true });
}

const fullScreen = () => document.fullscreenElement || document.webkitFullscreenElement;
const leaveFull = () => (document.exitFullscreen || document.webkitExitFullscreen).call(document)?.catch?.(() => {});
function toggleFull() {
  const root = document.documentElement;
  if (fullScreen()) leaveFull(); else (root.requestFullscreen || root.webkitRequestFullscreen).call(root)?.catch?.(() => {});
}
const drawFull = () => setText($('sb-full'), fullScreen() ? 'Leave full screen' : 'Full screen');

/* ── Setup ── */

function readSetup() {
  return sb.cleanSetup({
    preset: $('sb-preset').value, rounds: $('sb-rounds').value, round: $('sb-round').value, rest: $('sb-rest').value,
    points: $('sb-use-points').checked, system: $('sb-system-sum').checked ? 'sum' : 'rounds', names: { blue: $('sb-name-blue').value, red: $('sb-name-red').value },
  });
}
const WHO = {
  'usa-aspiring': 'Aspiring divisions are for color belts, for children from 6 to 11 and for adults from 33.', 'usa-cadet': 'World Class cadets are black belts from 12 to 14.',
  'usa-senior': 'World Class juniors are black belts from 15 to 17, seniors from 17 on.', wt: 'Organizers may choose shorter rounds.', own: '',
};
function drawSetup() {
  const s = readSetup(), one = s.rounds === 1;
  $('sb-own').hidden = s.preset !== 'own';
  $('sb-points-only').hidden = $('sb-keys-row').hidden = !s.points;
  setText($('sb-times'), `${s.rounds} ${one ? 'round' : 'rounds'} of ${sb.timeWords(s.round)}${one ? '' : s.rest ? `, ${sb.timeWords(s.rest)} of rest` : ', no rest: each round waits for a press'}. ${WHO[s.preset]}`.trim());
  setText($('sb-system-rounds-name'), s.rounds === 3 ? 'Best of three rounds' : 'Who wins more rounds');
}
function fillSetup(s) {
  const list = (id, values, word, value) => { replaceChildren($(id), ...values.map((v) => h('option', { value: String(v) }, word(v)))); $(id).value = String(value); };
  list('sb-rounds', sb.ROUND_COUNTS, String, s.rounds);
  list('sb-round', sb.ROUND_TIMES, (v) => sb.clockText(v * 1000), s.round);
  list('sb-rest', sb.REST_TIMES, (v) => (v ? sb.clockText(v * 1000) : 'No rest'), s.rest);
  $('sb-preset').value = s.preset;
  $('sb-use-points').checked = s.points; $('sb-use-clock').checked = !s.points;
  $('sb-system-rounds').checked = s.system === 'rounds'; $('sb-system-sum').checked = s.system === 'sum';
  $('sb-name-blue').value = s.names.blue; $('sb-name-red').value = s.names.red;
}
function drawOptions() {
  $('sb-sound-on').checked = options.sound; $('sb-keys-on').checked = options.keys;
  $('sb-board').classList.toggle('sb-keys-off', !options.keys);
}
function startMatch() { match = sb.newMatch(readSetup()); noteSaid = ''; $('sb-confirm').hidden = true; changed(); openBoard(); }

/* Fingers. A browser sends no click while two fingers touch the screen, so with a thumb on each side the points of Blue and Red, and even Stop, would
   be lost. The board therefore answers each finger by itself, and tells the browser not to send a click as well. */
const touches = new Map();
function onTouch(e) {
  for (const t of e.changedTouches) {
    const key = t.target.closest?.('.sb-point, .sb-main, .sb-small'), start = touches.get(t.identifier);
    if (e.type === 'touchstart') { if (key) touches.set(t.identifier, { key, does: $('sb-board').dataset.main, top: window.scrollY }); continue; }
    touches.delete(t.identifier);
    if (e.type !== 'touchend' || !start || !e.cancelable || Math.abs(window.scrollY - start.top) > 4) continue;   // the finger moved the page
    e.preventDefault();
    if (!start.key.contains(document.elementFromPoint(t.clientX, t.clientY))) continue;   // it slid off the button
    began = start.does; start.key.click(); began = null;
  }
}
/** A second tap on "Open the board" lands on whatever appears under the finger. */
const justOpened = () => clock.now() - openedAt < 500;

function onKey(e) {
  if (!boardOpen) return;
  // A key that is held down presses a button once, not again and again.
  if (e.key === 'Enter' && e.repeat && e.target.closest?.('button')) { e.preventDefault(); return; }
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isOpen('sb-note') || isOpen('sb-more')) return;
  const key = String(e.key).toLowerCase();
  if (key === ' ') {
    if (e.target.closest?.('button, a')) return;   // the space bar presses the button the keyboard stands on
    e.preventDefault(); if (!e.repeat) pressMain();
  } else if (key === 'backspace') { e.preventDefault(); if (!e.repeat) undo(); }
  else if (options.keys && Object.hasOwn(KEYS, key) && !e.repeat) { e.preventDefault(); addPoint(...KEYS[key]); }
}

function init() {
  const saved = load();
  if (saved) ({ match, options } = saved);
  fillSetup(match.setup); drawSetup(); drawOptions();
  $('sb-setup').hidden = false;

  $('sb-setup').addEventListener('change', (e) => {
    if (['sb-rounds', 'sb-round', 'sb-rest'].includes(e.target.id)) $('sb-preset').value = 'own';
    if (e.target.id === 'sb-preset' && e.target.value !== 'own') { const p = sb.PRESETS[e.target.value]; $('sb-rounds').value = String(p.rounds); $('sb-round').value = String(p.round); $('sb-rest').value = String(p.rest); }
    options = { sound: $('sb-sound-on').checked, keys: $('sb-keys-on').checked };
    match.setup.names = readSetup().names;   // names may be added while a match is on
    drawSetup(); drawOptions(); if (sb.hasStarted(match)) changed();
  });
  $('sb-setup').addEventListener('submit', (e) => {
    e.preventDefault();
    if (sb.hasStarted(match)) { $('sb-confirm').hidden = false; $('sb-confirm-no').focus(); } else startMatch();
  });
  $('sb-confirm-yes').addEventListener('click', startMatch);
  $('sb-confirm-no').addEventListener('click', () => { $('sb-confirm').hidden = true; $('sb-open').focus(); });
  $('sb-back').addEventListener('click', () => openBoard());

  $('sb-board').addEventListener('click', (e) => { if (justOpened()) { e.stopPropagation(); e.preventDefault(); } }, true);
  for (const type of ['touchstart', 'touchend', 'touchcancel']) $('sb-board').addEventListener(type, onTouch, { passive: type !== 'touchend' });
  for (const type of ['pointerdown', 'keydown']) $('sb-main').addEventListener(type, () => { began = $('sb-board').dataset.main; });
  $('sb-main').addEventListener('pointercancel', () => { began = null; });
  // A mouse does not take the keyboard's place along: after a click on a point, the space bar still belongs to the clock.
  $('sb-board').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  $('sb-board').addEventListener('click', (e) => { const b = e.target.closest('.sb-point'); if (b && !b.disabled) addPoint(b.dataset.side, b.dataset.kind); });
  $('sb-main').addEventListener('click', pressMain);
  $('sb-undo').addEventListener('click', undo);
  for (const [id, seconds] of [['sb-minus', -1], ['sb-plus', 1]]) $(id).addEventListener('click', () => { sb.correct(match, seconds, clock.now()); changed(`${sb.clockText(sb.leftAt(match.clock, clock.now()))} on the clock.`); });
  $('sb-injury').addEventListener('click', () => { sb.startInjury(match, clock.now()); changed(`Injury time: one minute. ${sb.roundName(match)} stands at ${sb.clockText(match.clock.left)}.`); });
  $('sb-decide').addEventListener('click', openNote);
  $('sb-list').addEventListener('click', openMore);
  $('sb-more-close').addEventListener('click', () => shut($('sb-more')));
  $('sb-close').addEventListener('click', () => { if (history.state?.sb) history.back(); else closeBoard(); });
  $('sb-sound').addEventListener('click', () => {
    options.sound = !(options.sound && audio?.state === 'running' && soundWasOn);
    drawOptions(); allowSound(); planTones(); save(); draw();
    say(options.sound ? 'Sound on.' : 'Sound off.');
  });
  $('sb-sound').hidden = !Sound;
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) $('sb-full').hidden = false;
  $('sb-full').addEventListener('click', toggleFull);
  for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, drawFull);

  // The first press allows the sound. The Sound button must know how things stood before that press.
  let soundWasOn = false;
  document.addEventListener('pointerdown', () => { soundWasOn = audio?.state === 'running'; }, true);
  for (const type of ['click', 'keydown']) document.addEventListener(type, () => { if (boardOpen || sb.runs(match)) allowSound(); });
  document.addEventListener('keydown', () => { soundWasOn = audio?.state === 'running'; }, true);
  document.addEventListener('keydown', onKey);

  document.addEventListener('visibilitychange', () => {
    const back = document.visibilityState === 'visible';
    clock.look(back);
    if (back) { tick(); keepAwake(); planTones(); } else save();
  });
  window.addEventListener('pageshow', () => { clock.look(true); tick(); keepAwake(); });
  window.addEventListener('pagehide', () => { clock.look(false); save(); });
  window.addEventListener('popstate', (e) => { if (e.state?.sb) openBoard({ step: false }); else if (boardOpen) closeBoard(); });

  if (history.state?.sb && saved) openBoard({ step: false });   // reloaded with the board open
  else { if (history.state?.sb) history.replaceState(null, ''); tick(); }
  keepAwake();
}
init();
