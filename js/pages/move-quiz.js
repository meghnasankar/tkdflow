/* "Which move is this?" (move-quiz.html): the choice of what to practice, the round, and its end. The questions themselves are in
   js/lib/move-quiz.js, the figure in js/animation/move-view.js. The figure comes by itself while the choice is already there; if it is
   late or can't be shown, the lesson's words are the question. */
import { loadJSON } from '../lib/data.js';
import { h, replaceChildren } from '../lib/dom.js';
import { sayLost } from '../lib/lost-files.js';
import { KINDS, STYLES, clash, inOneLine, inWordsInstead, lessonLink, makeRound, moveShowing, movesOf, namesFor, optionsFor, questionsOf, title, withArticle } from '../lib/move-quiz.js';

const $ = (id) => document.getElementById(id);
const STORE = 'tkdflow.move-quiz.v1', FIRST = ['taegeuk-1', 'taegeuk-2', 'taegeuk-3'];
const ASK = { blocks: 'block', strikes: 'hand', kicks: 'kick', stances: 'stance' };   // ?ask=
let forms = [], moves = [], questions = new Map();   // question id → question
let round = null, coming = null;   // the round being played; the one that Start will begin
let view = null, figure = 'loading', shown = '', ahead = { id: '', clip: null };   // figure: loading, ready, or why it isn't there

/* ── What to practice ── */
const choice = () => ({ forms: $('mq-forms').value, ask: [...document.querySelectorAll('input[name="ask"]')].find((radio) => radio.checked)?.value || 'all' });
const formsOf = (value) => (value === 'first' ? FIRST : forms.filter((f) => f.id === value || f.style === value).map((f) => f.id));
function choiceFromAddress() {
  const params = new URLSearchParams(location.search), style = params.get('style'), form = params.get('form'), ask = params.get('ask');
  return { forms: forms.some((f) => f.id === form) ? form : Object.hasOwn(STYLES, style) ? style : 'first', ask: Object.hasOwn(ASK, ask) ? ASK[ask] : 'all' };
}
function addressOf({ forms: value, ask }) {
  const params = new URLSearchParams();
  if (value !== 'first') params.set(Object.hasOwn(STYLES, value) ? 'style' : 'form', value);
  if (ask !== 'all') params.set('ask', Object.keys(ASK).find((key) => ASK[key] === ask));
  const query = params.toString();
  return location.pathname + (query && `?${query}`);
}
function fillForms() {
  const all = (style) => `All ${STYLES[style].split(' / ')[0]} lessons (${forms.filter((f) => f.style === style).length})`, styles = Object.keys(STYLES).filter((style) => forms.some((f) => f.style === style));
  replaceChildren($('mq-forms'), h('option', { value: 'first' }, 'First forms: Taegeuk 1 to 3 (WT)'), styles.map((style) => h('option', { value: style }, all(style))),
    styles.map((style) => h('optgroup', { label: `One form, ${STYLES[style]}` }, forms.filter((f) => f.style === style).map((f) => h('option', { value: f.id }, f.name)))));
}
function putChoice({ forms: value, ask }) { $('mq-forms').value = value; $(`mq-ask-${ask}`).checked = true; }

const wordsOnly = () => figure === 'none' || figure === 'lost';
/** Makes the next round as soon as the choice is made, and gets its first figure ready: Start then has nothing to wait for. */
function plan() {
  const { forms: value, ask } = choice(), { items, filled } = makeRound(moves, { forms: formsOf(value), ask, words: wordsOnly() });
  coming = { choice: { forms: value, ask }, items, at: 0, words: wordsOnly() };
  const kind = (KINDS[ask] || '').toLowerCase(), one = !(value === 'first' || Object.hasOwn(STYLES, value));
  const none = filled && ![...questions.values()].some((q) => q.kind === ask && formsOf(value).includes(q.move.form));
  $('mq-few').textContent = !filled ? '' : none ? `${one ? 'This form has' : 'These forms have'} no ${kind}, so other moves are asked.` : wordsOnly() && (ask === 'kick' || ask === 'stance') ? `The words of the lessons name the ${kind}, so without the figure other moves are asked.` : `There are only a few different ${kind} in ${one ? 'this form' : 'these forms'}, so other moves are mixed in.`;
  if (!round || $('mq-quiz').hidden) prepare(items[0]);
}

/* ── The figure ── */
const turnOf = (q) => (q.kind === 'stance' ? q.move.stanceTurn : q.move.turn);
/** Reads the lesson of a question and makes its movement, ahead of time. The movement needs no 3D library, so it is ready when that arrives. */
function prepare(item) {
  if (!item || wordsOnly() || ahead.id === item.id) return;
  const q = questions.get(item.id), clip = import('../animation/move-clip.js').then((lib) => lib.loadClip({ form: q.move.form, n: q.move.n, turn: turnOf(q) }));
  ahead = { id: item.id, clip };
  clip.then(warmUp, () => { if (ahead.clip === clip) ahead = { id: '', clip: null }; });
}
/** Draws the first figure once before anybody sees it: the first drawing takes the longest. */
async function warmUp() {
  const { id, clip } = ahead; if (!view || !clip) return;
  const movement = await clip.catch(() => null);
  if (movement && $('mq-quiz').hidden && ahead.id === id && shown !== id) { view.show(movement); shown = id; }
}
async function loadFigure() {
  let lib; try { lib = await import('../animation/move-view.js'); } catch { return noFigure('lost'); }
  try {
    view = lib.createMoveView($('mq-canvas'), { onReady() { if (figure === 'loading') figure = 'ready'; drawFigure(); }, onError: (reason) => noFigure(reason?.lost ? 'lost' : 'none'),
      onPlay(playing) { $('mq-play').textContent = playing ? 'Pause' : 'Play'; }, onTurn(name) { for (const b of $('mq-views').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.view === name)); } });
  } catch { return noFigure('none'); }
  view.rest(true); warmUp(); drawFigure();
  return undefined;
}
function noFigure(reason) {
  figure = reason;
  if (round && !$('mq-quiz').hidden) useWords(true); else plan();
}
/** Shows the figure of the running question, or says why it isn't there. */
async function drawFigure() {
  const item = round?.items[round.at]; if (!item || $('mq-quiz').hidden) return;
  const words = round.words, there = figure === 'ready' && shown === item.id;
  $('mq-words').hidden = !words; $('mq-canvas').hidden = $('mq-play').hidden = $('mq-views').hidden = words;
  $('mq-canvas').classList.toggle('is-waiting', !there); $('mq-loading').hidden = words || there;
  if (words) { view?.rest(true); return; }
  prepare(item);
  if (!view) return;
  let clip; try { clip = await ahead.clip; } catch { clip = null; }
  if (round?.items[round.at] !== item || round.words || $('mq-quiz').hidden) return;
  if (!clip) { figure = 'missing'; useWords(true); return; }
  if (shown !== item.id) { view.show(clip); shown = item.id; }
  view.rest(false);
  if (figure !== 'ready') return;   // the performer herself is still on her way
  $('mq-canvas').classList.remove('is-waiting'); $('mq-loading').hidden = true;
}
/** One lesson that did not arrive says nothing about the next one. */
const tryAgain = () => { if (figure === 'missing') figure = view?.ready ? 'ready' : 'loading'; };
const WHY = { none: 'This browser can’t show the 3D figure, so here are the lesson’s words.', lost: 'The 3D figure did not arrive, so here are the lesson’s words. Reload the page to try again.', missing: 'The figure for this question did not arrive, so here are the lesson’s words.' };
function useWords(on) {
  const item = round.items[round.at];
  round.words = on;
  if (!on) { tryAgain(); if (item.was && !item.picked) round.items[round.at] = item.was; }
  save(); ask();
}
/** In words, a question whose words name the answer makes room for another one, but only when it is its turn: the figure may be back by then. */
function fitWords() {
  if (wordsOnly()) round.words = true;
  if (!round.words || round.items[round.at].picked) return;
  round.items[round.at] = inWordsInstead(round.at, round.items, moves, { forms: formsOf(round.choice.forms), ask: round.choice.ask });
  save();
}

/* ── A question ── */
/** An answer to choose: in an ATA question the word of ATA's sheet, and ours after it. */
function nameOf(choice, style) {
  const { name, also } = namesFor(choice, style);
  return h('span', { class: 'mq-name' }, title(name), also ? [' ', h('span', { class: 'mq-also' }, `(${also})`)] : null);
}
const answerOf = (item) => questions.get(item.id).answer;
/** `shown`: a remote for slides showed the answer. Nobody knows who knew it, so it does not count. */
const right = () => round.items.filter((item) => item.picked === answerOf(item) && !item.shown).length;
function ask({ focus = false } = {}) {
  fitWords();
  const item = round.items[round.at], q = questions.get(item.id), { move } = q, total = round.items.length;
  $('mq-count').textContent = `Question ${round.at + 1} of ${total}`; $('mq-score').textContent = `${right()} right`;
  replaceChildren($('mq-question'), h('span', { class: 'sr-only' }, `Question ${round.at + 1} of ${total}. `), q.kind === 'stance' ? 'Which stance is this?' : 'Which move is this?');
  const said = q.kind !== 'stance' && move.words;
  $('mq-words-text').textContent = said || move.line;
  $('mq-words').firstElementChild.textContent = WHY[figure] || (item.was ? `The lesson’s words name the ${{ stance: 'stance', kick: 'kick' }[questions.get(item.was.id).kind] || 'move'}, so here is another move.` : 'In words');
  $('mq-said').textContent = round.words ? '' : said ? `In words: ${said}` : 'The lesson’s words name this one, so they are not read out here. Choose “Read it instead” for a question in words.';
  $('mq-loading').textContent = said ? `The figure is on its way. In words: ${said}` : 'The figure is on its way…';
  $('mq-swap').textContent = round.words ? 'Show the figure' : 'Read it instead'; $('mq-swap').hidden = round.words && wordsOnly();
  replaceChildren($('mq-answers'), item.options.map((name, i) => h('button', { type: 'button', class: 'mq-answer', dataset: { name }, on: { click: () => answer(name) } },
    h('span', { class: 'mq-key', 'aria-hidden': 'true' }, String(i + 1)), nameOf(name, move.style), h('span', { class: 'mq-mark' }))));
  told(); drawFigure();
  if (focus) { scrollTo(0, 0); $('mq-question').focus({ preventScroll: true }); }   // with large letters the page was scrolled to Next
}
/** What stands there after an answer. Its room is kept free before, so nothing moves. */
function told() {
  const item = round.items[round.at], q = questions.get(item.id), done = !!item.picked, good = item.picked === q.answer;
  $('mq-quiz').classList.toggle('is-answered', done); $('mq-told').hidden = !done; $('mq-hint').hidden = done;
  $('mq-verdict').textContent = done ? `${item.shown ? 'It’s' : good ? 'Right, it’s' : 'No, it’s'} ${withArticle(inOneLine(q.answer, q.move.style))}.` : '';
  $('mq-verdict').classList.toggle('is-right', good);
  for (const button of $('mq-answers').children) {
    const { name } = button.dataset, mark = !done ? '' : name === q.answer ? 'right' : name === item.picked ? 'wrong' : 'other';
    if (done) button.setAttribute('aria-disabled', 'true');
    button.dataset.mark = mark; button.querySelector('.mq-mark').textContent = mark === 'right' ? '✓ Right answer' : mark === 'wrong' ? '✗ Your answer' : '';
  }
  if (!done) return;
  $('mq-lesson').textContent = q.move.line;
  replaceChildren($('mq-links'), h('p', {}, h('a', { href: lessonLink(q.move) }, `See it in ${q.move.formName}`)), !good && chosen(item, q));
  $('mq-next').textContent = round.at + 1 < round.items.length ? 'Next' : 'Results';
}
/** One line about a wrong answer: where the move of that name can be seen. */
function chosen(item, q) {
  const other = moveShowing(item.picked, q, moves);
  return h('p', {}, other ? h('a', { href: lessonLink(other) }, `See ${withArticle(inOneLine(item.picked, q.move.style))}`) : `The ${q.move.style.toUpperCase()} lessons here have no ${item.picked}.`);
}
function answer(name, shown = false) {
  const item = round.items[round.at]; if (item.picked) return;
  if (shown) item.shown = true;
  item.picked = name; save(); told(); $('mq-score').textContent = `${right()} right`;
  $('mq-next').focus({ preventScroll: true });
  if (!round.words) prepare(round.items[round.at + 1]);
}
function next() {
  if (!round.items[round.at].picked) return;
  round.at += 1; if (figure === 'missing') { tryAgain(); round.words = false; }
  save();
  if (round.at < round.items.length) ask({ focus: true }); else showPart('result', { focus: true });
}

/* ── The end ── */
const missed = () => round.items.filter((item) => item.picked !== answerOf(item));
function drawResult() {
  const wrong = missed(), shown = round.items.filter((item) => item.shown).length, total = round.items.length - shown;
  $('mq-result-title').textContent = total ? `${right()} of ${total} right` : 'The end of the round';
  $('mq-result-text').textContent = wrong.length ? 'Look at these again:' : shown ? 'Now look for these moves in the lessons.' : 'You named every one.';
  replaceChildren($('mq-missed'), wrong.map((item) => { const q = questions.get(item.id); return h('li', {}, h('a', { href: lessonLink(q.move) }, `${title(inOneLine(q.answer, q.move.style))}, in ${q.move.formName}`), h('span', {}, `You chose ${withArticle(inOneLine(item.picked, q.move.style))}.`)); }));
  $('mq-missed').hidden = $('mq-retry').hidden = !wrong.length;
  $('mq-order').href = `/next-move.html${forms.some((f) => f.id === round.choice.forms) ? `?form=${round.choice.forms}` : ''}`;
  $('mq-new').className = `btn btn-lg ${wrong.length ? 'btn-secondary' : 'btn-primary'}`;
}
function retry() {
  const list = formsOf(round.choice.forms), again = missed().map(({ id }) => ({ id, options: optionsFor(questions.get(id), moves, list) }));
  begin({ ...round, items: again.sort(() => Math.random() - 0.5), at: 0 });
}
function newRound() {
  const list = formsOf(round.choice.forms), avoid = round.items.map((item) => item.id);
  begin({ choice: round.choice, words: round.words, at: 0, items: makeRound(moves, { forms: list, ask: round.choice.ask, words: wordsOnly(), avoid }).items });
}

/* ── One part of the page at a time ── */
function showPart(part, { focus = false } = {}) {
  document.documentElement.classList.toggle('mq-open', part !== 'setup');
  $('mq-page').hidden = part !== 'setup'; $('mq-quiz').hidden = part !== 'quiz'; $('mq-result').hidden = part !== 'result';
  if (part === 'quiz') ask({ focus }); else view?.rest(true);
  if (part === 'result') { drawResult(); if (focus) $('mq-result-title').focus({ preventScroll: true }); }
  if (part === 'setup') {
    const running = round && round.at < round.items.length;
    $('mq-resume').hidden = !running; if (running) $('mq-resume-text').textContent = `You have a round open, at question ${round.at + 1} of ${round.items.length}.`;
    if (round) { shown = ''; ahead = { id: '', clip: null }; plan(); }
    if (focus) $('mq-forms').focus({ preventScroll: true });   // the first choice, which is on the screen; without it the next Tab goes to the end of the page
  }
  scrollTo(0, 0);
}
const showRound = (options) => showPart(round.at < round.items.length ? 'quiz' : 'result', options);
function begin(next) { round = next; save(); showRound({ focus: true }); }
/* The round is a step of its own in the browser's history: Back closes it, and Back from a lesson opens it again. */
function enter() { if (!history.state?.quiz) history.pushState({ quiz: true }, ''); }
function leave() { if (history.state?.quiz) history.back(); else showPart('setup'); }

function save() { try { sessionStorage.setItem(STORE, JSON.stringify({ v: 1, round })); } catch { /* the round goes on without it */ } }
/** The round this tab was in, if every part of it still makes sense. */
function saved() {
  try {
    const { v, round: old } = JSON.parse(sessionStorage.getItem(STORE)) || {}; if (v !== 1 || !old.items.length) return null;
    const fits = ({ id, options, picked, was }) => { const q = questions.get(id); return q && options.length === 4 && options.includes(q.answer) && options.every((name) => name === q.answer || !clash(name, q.answer, q.move.style)) && (!picked || options.includes(picked)) && (!was || fits(was)); };
    return old.items.every(fits) && old.at >= 0 && old.at <= old.items.length && old.items.slice(0, old.at).every((item) => item.picked) && formsOf(old.choice.forms).length ? old : null;
  } catch { return null; }
}

function listen() {
  $('mq-setup').addEventListener('change', plan);
  $('mq-setup').addEventListener('submit', (event) => { event.preventDefault(); history.replaceState(history.state, '', addressOf(coming.choice)); enter(); begin(coming); });
  $('mq-back').addEventListener('click', () => { putChoice(round.choice); enter(); showRound({ focus: true }); });
  $('mq-leave').addEventListener('click', leave); $('mq-change').addEventListener('click', leave);
  $('mq-next').addEventListener('click', next); $('mq-retry').addEventListener('click', retry); $('mq-new').addEventListener('click', newRound);
  $('mq-swap').addEventListener('click', () => { useWords(!round.words); $('mq-swap').focus({ preventScroll: true }); });
  $('mq-play').addEventListener('click', () => view?.play(!view.playing));
  $('mq-views').addEventListener('click', (event) => { const button = event.target.closest('button'); if (button) view?.look(button.dataset.view); });
  addEventListener('popstate', () => { if (history.state?.quiz && round) showRound(); else showPart('setup', { focus: true }); });
  document.addEventListener('keydown', (event) => {
    if ($('mq-quiz').hidden || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const item = round.items[round.at], name = /^[1-4]$/.test(event.key) && item.options[event.key - 1];
    if (name) answer(name);
    else if (event.key === 'PageDown') { event.preventDefault(); if (item.picked) next(); else answer(answerOf(item), true); }   // what a remote for slides sends: the answer, then the next question
    else if (event.key === 'Enter' && item.picked && !event.target.closest?.('a, button')) { event.preventDefault(); next(); }   // a button does it by itself
  });
}

async function start() {
  const valid = (data) => (data?.version === 1 && Array.isArray(data.forms) && data.forms.length ? null : 'not the list of moves');
  let data; try { data = await loadJSON('/data/move-quiz.json', { validate: valid, timeoutMs: 60000 }); } catch { sayLost($('mq-wait'), 'The questions did not arrive.'); return; }
  forms = data.forms; moves = movesOf(data); questions = new Map(questionsOf(moves).map((q) => [q.id, q]));
  fillForms(); putChoice(choiceFromAddress()); listen();
  $('mq-wait').hidden = true; $('mq-setup').hidden = false;
  round = saved();
  plan();
  if (round && history.state?.quiz) { putChoice(round.choice); showRound(); } else if (round) showPart('setup');
  loadFigure();
}
start();
