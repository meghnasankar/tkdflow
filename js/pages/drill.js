/* "Call the moves" (drill.html): what to call and how, the drill, which takes the whole window, and its end. The rules and the clock are in
   js/lib/drill.js, the voice in js/lib/say-korean.js. */
import { createBeep } from '../lib/count-beep.js';
import { loadJSON } from '../lib/data.js';
import { h, replaceChildren } from '../lib/dom.js';
import { STORE, choiceFrom, chosen, clock, createDrill, fromAddress, movesFor, put, secondsFor, small, tally, toAddress, wordsOf } from '../lib/drill.js';
import { largest } from '../lib/hands-free.js';
import { copyText } from '../lib/lesson-nav.js';
import { sayLost } from '../lib/lost-files.js';
import { hasVoice, hush, onKoreanVoice, say } from '../lib/say-korean.js';
import { createScreenLock } from '../lib/screen-lock.js';

const $ = (id) => document.getElementById(id);
const STYLES = { wt: 'WT / Kukkiwon', itf: 'ITF', ata: 'ATA' }, RATE = { ko: .85, en: .95 };
const beep = createBeep(), lock = createScreenLock();
let data = null, choice = null, moves = null;   // moves: what the choice can call (movesFor)
let drill = null, ticking = 0;
let shown = null, saidPhase = '';

/* ── The choice ── */
const picked = (name) => [...document.querySelectorAll(`input[name="${name}"]`)].find((radio) => radio.checked).value;
function keep() {
  try { localStorage.setItem(STORE, JSON.stringify(choice)); } catch { /* it holds for this visit only */ }
  history.replaceState(null, '', location.pathname + toAddress(choice));
}
function kept() { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } }

function fillLists() {
  replaceChildren($('dr-part'), h('option', { value: 'all' }, 'All of them'), data.groups.map(({ id, name }) => h('option', { value: id }, name)));
  replaceChildren($('dr-form'), Object.keys(STYLES).map((style) => h('optgroup', { label: STYLES[style] }, data.forms.filter((form) => form.style === style).map((form) => h('option', { value: form.id }, form.name)))));
}
function putChoice() {
  for (const name of ['set', 'say', 'sides']) $(`dr-${name}-${choice[name]}`).checked = true;
  for (const name of ['part', 'form', 'pace', 'minutes']) $(`dr-${name}`).value = String(choice[name]);
  $('dr-next-on').checked = choice.next; $('dr-light').checked = choice.screen === 'light';
}
/** Another set begins with all its moves: what was taken out of the last one says nothing about this one. */
function readChoice() {
  const now = { set: picked('set'), say: picked('say'), sides: picked('sides'), part: $('dr-part').value, form: $('dr-form').value, pace: $('dr-pace').value, minutes: $('dr-minutes').value,
    next: $('dr-next-on').checked, screen: $('dr-light').checked ? 'light' : 'dark' };
  const same = ['set', 'part', 'form'].every((name) => now[name] === choice[name]);
  choice = choiceFrom({ ...now, without: same ? choice.without : [], with: same ? choice.with : [] }, data);
  drawChoice(!same); keep();
}

function moveBox(move, on) {
  const id = `dr-move-${move.id}`, box = h('input', { type: 'checkbox', id, checked: on });
  box.checked = on;
  box.addEventListener('change', () => { choice = put(moves, choice, move.id, box.checked); drawCount(); keep(); });
  const words = move.run ? '' : [move.ko && h('span', { lang: 'ko' }, move.ko), move.ko && move.roman ? ' · ' : '', move.roman];
  return h('div', { class: 'dr-check' }, box, h('label', { for: id }, move.name, move.jump && h('em', {}, ' jump'), words && h('span', { class: 'dr-small' }, words)));
}
const KINDS = [['stance', 'Stances'], ['block', 'Blocks'], ['hand', 'Punches and strikes'], ['kick', 'Kicks'], ['other', 'Other moves']];
function groupsOf(list, on) {
  return KINDS.map(([kind, name]) => [name, list.filter((move) => move.kind === kind)]).filter(([, some]) => some.length)
    .map(([name, some]) => h('fieldset', { class: 'dr-group' }, h('legend', {}, name), some.map((move) => moveBox(move, on.has(move.id)))));
}
function drawMoves() {
  const on = new Set(chosen(moves, choice).map((move) => move.id)), jumps = moves.own.some((move) => move.jump);
  replaceChildren($('dr-moves-list'),
    jumps && h('p', { class: 'dr-small' }, 'Jumps are off until you choose them.'),
    choice.set === 'runs' ? h('fieldset', { class: 'dr-group' }, h('legend', {}, moves.form.name), moves.own.map((move) => moveBox(move, on.has(move.id)))) : groupsOf(moves.own, on),
    moves.more.length > 0 && h('details', { class: 'dr-more', open: moves.more.some((move) => on.has(move.id)) }, h('summary', {}, `Other ${STYLES[moves.style].split(' ')[0]} moves`), groupsOf(moves.more, on)));
}
/** What differs from the whole set stands in the folded line: nobody should read “All of them” above a drill with one kick. */
function differs(list) {
  if (!choice.without.length && !choice.with.length) return '';
  return list.length > 3 ? `${list.length} chosen` : list.length ? `only ${list.map((move) => small(move.name)).join(', ')}` : 'none chosen';
}
function drawCount() {
  const list = chosen(moves, choice), n = list.length, runs = choice.set === 'runs', what = runs ? ['piece', 'pieces'] : ['move', 'moves'], now = differs(list);
  replaceChildren($('dr-moves-title'), runs ? 'Choose single pieces' : 'Add or take out single moves', now && [': ', h('span', { class: 'dr-now' }, now)]);
  $('dr-few').textContent = n ? `${n} ${what[n > 1 ? 1 : 0]} in this drill.` : `Choose at least one ${what[0]} first.`;
  $('dr-start').disabled = !n;
}
/** One sentence about what the device or the names can't do. */
function voiceLine() {
  const { style } = moves, ko = hasVoice('ko'), en = hasVoice('en'), steps = chosen(moves, choice).flatMap((move) => move.steps);
  const tone = 'the words are shown and a short tone sounds';
  if (style === 'ata' && choice.say !== 'en') return en ? 'Our Songahm lessons have English names only, so the calls are in English.' : `This device has no English voice of its own, so ${tone}.`;
  if (choice.say === 'en') return en ? '' : `This device has no English voice of its own, so ${tone}.`;
  if (choice.say === 'ko') return !ko ? `This device has no Korean voice, so ${tone}.` : steps.some((step) => !step.ko) ? 'Some of these moves have no Korean spelling that the voice can read. They are shown, and a short tone sounds.' : '';
  if (!ko && !en) return `This device has no voice of its own for English or Korean, so ${tone}.`;
  if (!ko) return 'This device has no Korean voice, so only the English name is called. The Korean one is shown.';
  if (!en) return 'This device has no English voice of its own, so only the Korean name is called. The English one is shown.';
  return steps.some((step) => !step.ko) ? 'Some of these moves have no Korean spelling that the voice can read. For them only the English name is called.' : '';
}
let voicesKnown = false;
const drawVoice = () => { const text = voicesKnown ? voiceLine() : ''; if ($('dr-voice').textContent !== text) $('dr-voice').textContent = text; };

function drawChoice(anew = true) {
  if (anew) moves = movesFor(data, choice);
  $('dr-part-field').hidden = choice.set !== 'first'; $('dr-form-field').hidden = choice.set === 'first';
  const runs = choice.set === 'runs';   // a piece of a form has its sides already
  $('dr-turns-name').textContent = runs ? 'Not called' : 'By turns'; $('dr-turns-note').textContent = runs ? 'The sides are as in the form' : 'The picture changes sides each time';
  $('dr-pace-note').textContent = runs ? `A piece of two moves gets ${secondsFor(choice.pace, 2)} seconds, a piece of three ${secondsFor(choice.pace, 3)}.` : '';
  if (anew) drawMoves();
  $('dr-set-now').textContent = settingsLine();
  drawCount(); drawVoice();
}
/** What stands in the folded settings, so that nobody has to open them to know. */
function settingsLine() {
  const text = (id) => [...$(id).querySelectorAll('option')].find((option) => option.value === $(id).value)?.textContent.replace(/^U/, 'u');
  return [{ both: 'English and Korean', en: 'English', ko: 'Korean' }[choice.say], `${text('dr-pace')} a move`, text('dr-minutes'), choice.sides === 'called' && choice.set !== 'runs' && 'left and right called', choice.next && 'next move shown', choice.screen === 'light' && 'light screen'].filter(Boolean).join(', ');
}

/* ── The voice ── */
/** How often the voice of a language did not start, one time after the other. Once can be a slow phone: the next call tries again. After the
    second time it is left alone until the visitor presses “Go on”: each try would cost two seconds before the tone. */
let missed = { en: 0, ko: 0 };
const lost = (lang) => missed[lang] > 1;
/** Which words a voice of this device can read. */
const canSay = (words) => words.filter(({ lang }) => hasVoice(lang) && !lost(lang));
const forVoice = ({ lang, text }) => (lang === 'ko' ? text : { lang, text, rate: RATE.en });
function read(words, onEnd) {
  say(words.map(forVoice), { rate: RATE.ko, onEnd(how, at) {
    if (how === 'stopped') { onEnd(how); return; }
    words.forEach(({ lang }, i) => { if (how === 'done' || i < at) missed[lang] = 0; });
    if (how === 'failed') { missed[words[at].lang]++; drawMute(); }
    onEnd(how);
  } });
}
/** One line in the drill while a voice that the device has is left alone. */
function drawMute() {
  const langs = (moves.style === 'ata' || choice.say === 'en' ? ['en'] : choice.say === 'ko' ? ['ko'] : ['en', 'ko']).filter(hasVoice), rest = langs.filter((lang) => !lost(lang)), NAME = { en: 'English', ko: 'Korean' };
  $('dr-mute').hidden = rest.length === langs.length;
  $('dr-mute').textContent = $('dr-mute').hidden ? '' : rest.length ? `The ${NAME[langs.find(lost)]} voice did not start. Only the ${NAME[rest[0]]} name is called.` : 'The voice did not start. A tone sounds instead.';
}
function call(entry, done) {
  const words = canSay(wordsOf(entry, choice.say));
  if (!words.length) { beep.beep(); tell(entry); done(); return; }
  // A screen reader would talk over the voice, so it gets the name only where the voice is missing.
  read(words, (how) => { if (how === 'failed') { beep.beep(); tell(entry); } done(); });
}
const tell = (entry) => { $('dr-said').textContent = entry.steps.map(({ names }) => [names.en, names.roman].filter(Boolean).join(', ')).join('; '); };
/** Said in the press on Start or “Go on”: Safari lets a page speak only after a press that asked for it. */
function sayReady() {
  missed = { en: 0, ko: 0 }; drawMute();
  const words = canSay(choice.say === 'ko' && moves.style !== 'ata' ? [{ lang: 'ko', text: '준비' }] : [{ lang: 'en', text: 'Ready' }]);
  if (words.length) read(words, () => {});
  return words.length > 0;
}

/* ── The drill ── */
let counted = 0, beeps = false;
/** “Low block, middle punch” */
const inOneLine = (names) => names.map((name, i) => (i && !/^[A-Z] /.test(name) ? name[0].toLowerCase() + name.slice(1) : name)).join(', ');
const pictureOf = (step) => h('img', { src: step.img, alt: '', class: step.mirrored ? 'dr-mirrored' : null });
function nameLines({ names, name }) {
  const korean = names.ko && h('span', { lang: 'ko' }, names.ko), english = [names.en, names.also && h('span', { class: 'dr-also' }, ` (${names.also})`)];
  // The language that is called stands first and largest.
  const [big, ...rest] = choice.say === 'ko' && names.roman ? [names.roman, korean, english] : [english, names.roman, korean];
  return h('li', {}, h('strong', {}, big), rest.filter((line) => line && line.length !== 0).map((line) => h('span', { class: 'dr-second' }, line)));
}
function fit() {
  const box = $('dr-words'), names = $('dr-names');
  if ($('dr-board').hidden || !box.clientHeight) return;
  const size = largest(14, Math.round(box.clientHeight * .5), (px) => { names.style.fontSize = `${px}px`; return names.offsetHeight <= box.clientHeight && names.scrollWidth <= box.clientWidth; });
  names.style.fontSize = `${size}px`;
}
function drawEntry({ entry, coming }) {
  shown = entry;
  $('dr-see').dataset.many = String(entry.steps.length);
  replaceChildren($('dr-pictures'), entry.steps.map(pictureOf));
  replaceChildren($('dr-names'), h('ol', { class: entry.steps.length > 1 ? 'dr-steps' : null, role: 'list' }, entry.steps.map(nameLines)));
  for (const step of coming.steps) new Image().src = step.img;   // the next picture is there when its name is called
  $('dr-coming').hidden = !choice.next;
  if (choice.next) $('dr-coming').textContent = `Next: ${inOneLine(coming.steps.map(({ names }) => (choice.say === 'ko' && names.roman) || names.en))}`;
  fit();
}
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
function show(state) {
  const { phase, entry, count, toGo, total } = state, resting = phase === 'paused';
  const board = $('dr-board');
  if (shown !== entry) drawEntry(state);
  $('dr-count').hidden = !count;
  if (count && count !== counted) { $('dr-count').textContent = String(count); if (beeps) beep.beep(); }
  counted = count;
  // The line gets shorter without a hurry, or, for those who asked for less motion, once a second.
  const share = calm?.matches && phase === 'move' ? Math.min(1, state.seconds / secondsFor(choice.pace, entry.steps.length)) : state.share;
  $('dr-line').style.transform = `scaleX(${share.toFixed(4)})`;
  const time = toGo === null ? clock(total) : `${clock(toGo)} left`;
  const text = [resting ? 'Paused' : count ? 'Get ready' : `Move ${state.number}`, entry.form, time].filter(Boolean).join(' · ');
  if ($('dr-state').textContent !== text) $('dr-state').textContent = text;
  if (saidPhase === phase) return;
  saidPhase = phase; board.dataset.phase = phase;
  $('dr-pause').textContent = resting ? 'Go on' : 'Pause';
  if (resting) $('dr-said').textContent = 'Paused';
  lock.hold(!resting);
}

const running = () => Boolean(drill) && drill.state.phase !== 'over';
/** When the drill came or went. The second tap of a double tap lands on what stands there by then: the whole picture is a pause button. */
let changed = -Infinity;
function open() {
  const list = chosen(moves, choice);
  if (!list.length || running()) return;
  changed = performance.now(); shown = null; saidPhase = ''; counted = 0; $('dr-said').textContent = '';
  beep.allow(); beeps = !sayReady();
  $('dr-page').hidden = true; $('dr-board').hidden = false; $('dr-board').dataset.screen = choice.screen;
  document.documentElement.classList.add('dr-open'); document.documentElement.classList.toggle('dr-light', choice.screen === 'light');
  // The browser would go back to where Start was, after the script has shown the result. It keeps this for each entry, so it comes before the new one.
  history.scrollRestoration = 'manual';
  history.pushState({ drill: true }, '');   // the browser's Back ends the drill, not the visit
  window.scrollTo?.(0, 0);
  drill = createDrill({ moves: list, choice, style: moves.style, call, hush, show, over: close });
  drill.start(performance.now());
  ticking = setInterval(() => drill.tick(performance.now()), 100);
  $('dr-board-title').focus({ preventScroll: true });
}
function goOn() { beep.allow(); beeps = !sayReady(); drill.goOn(performance.now()); }
function toggle() { if (!running()) return; if (drill.state.phase === 'paused') goOn(); else drill.pause(); }
function close({ finished }) {
  changed = performance.now(); clearInterval(ticking); lock.hold(false);
  const called = drill.called, words = canSay(choice.say === 'ko' && moves.style !== 'ata' ? [{ lang: 'ko', text: '그만' }] : [{ lang: 'en', text: 'Stop' }]);
  if (finished) { if (words.length) read(words, () => {}); else beep.beep(); }   // nobody looks at the phone when it is over
  document.documentElement.classList.remove('dr-open', 'dr-light');
  $('dr-board').hidden = true; $('dr-page').hidden = false;
  if (history.state?.drill) history.back();
  drawEnd(called, finished);
}
function drawEnd(called, finished) {
  const n = called.length, runs = choice.set === 'runs', what = runs ? (n === 1 ? 'piece' : 'pieces') : n === 1 ? 'move' : 'moves';
  $('dr-room').hidden = n > 0; $('dr-end').hidden = !n;
  if (!n) { $('dr-start').focus(); return; }
  $('dr-end-title').textContent = `${n} ${what} called`;
  $('dr-end-time').textContent = `${finished ? 'Done' : 'Ended early'}. Your time: ${clock(drill.state.total)}. Tap a name to see how it goes.`;
  replaceChildren($('dr-called'), tally(called).map(({ entry, times }) => h('li', {},
    entry.steps.map(({ name, href }, i) => [i ? ', ' : '', h('a', { href }, i ? name[0].toLowerCase() + name.slice(1) : name)]), times > 1 ? ` ${times} times` : '')));
  toTop($('dr-end-title'));
}
function toTop(title) { title.focus({ preventScroll: true }); title.scrollIntoView?.({ block: 'start' }); }

/* ── Presses and keys ── */
function wire() {
  document.addEventListener('click', (e) => { if (e.detail && performance.now() - changed < 400) { e.preventDefault(); e.stopPropagation(); } }, true);   // keys (detail 0) are never held back
  $('dr-setup').addEventListener('change', (e) => { if (!e.target.closest('#dr-moves')) readChoice(); });
  $('dr-setup').addEventListener('submit', (e) => { e.preventDefault(); open(); });
  $('dr-again').addEventListener('click', open);
  $('dr-change').addEventListener('click', () => { history.scrollRestoration = 'auto'; $('dr-end').hidden = true; $('dr-room').hidden = false; $('dr-set-' + choice.set).focus({ preventScroll: true }); $('dr-setup').scrollIntoView?.({ block: 'start' }); });
  $('dr-copy').addEventListener('click', async () => {
    const link = new URL(`/drill.html${toAddress(choice)}`, location.href).href, { ok } = await copyText(link, { clipboard: navigator.clipboard });
    $('dr-few').textContent = ok ? 'Link copied. It opens the page with your choices.' : `The browser did not copy the link. You can copy it from here: ${link}`;
  });
  $('dr-see').addEventListener('click', toggle);
  $('dr-pause').addEventListener('click', toggle);
  $('dr-back').addEventListener('click', () => drill.back());
  $('dr-skip').addEventListener('click', () => drill.next());
  $('dr-stop').addEventListener('click', () => drill.end());
  document.addEventListener('keydown', (e) => {
    if (!running() || e.ctrlKey || e.metaKey || e.altKey) return;
    const act = { Escape: () => drill.end(), ' ': toggle, ArrowLeft: () => drill.back(), ArrowRight: () => drill.next() }[e.key];
    if (!act || (e.key === ' ' && e.target.closest?.('button'))) return;   // a button that has the focus is pressed by the space bar itself
    e.preventDefault(); if (!e.repeat) act();
  });
  window.addEventListener('popstate', () => { if (running()) drill.end(); });
  // Another app, another tab or a dark screen: nobody hears the calls, so they wait.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && running()) drill.pause(); });
  window.addEventListener('pagehide', () => { if (running()) drill.pause(); });
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe($('dr-words'));
}

const problemOf = (json) => (json && [json.groups, json.first, json.forms].every((list) => Array.isArray(list) && list.length) && json.forms.every((form) => form.moves && form.runs) ? null : 'no moves');
async function begin() {
  try { data = await loadJSON('/data/drill.json', { validate: problemOf, timeoutMs: 60000 }); } catch { sayLost($('dr-wait'), 'The moves could not load.'); return; }
  if (history.state?.drill) history.replaceState(null, '');   // reloaded in the middle of a drill
  fillLists();
  choice = fromAddress(location.search, data) || choiceFrom(kept(), data);
  putChoice(); drawChoice(); wire();
  $('dr-wait').hidden = true; $('dr-setup').hidden = false;
  let answers = 0;
  for (const lang of ['ko', 'en']) onKoreanVoice(() => { answers++; if (answers > 1) voicesKnown = true; drawVoice(); }, lang);
}
begin();
