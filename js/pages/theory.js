/* "Theory questions for your belt test" (theory.html): the choice of style and form, a round of ten questions, its end, and the sheet for
   paper. js/lib/theory.js makes the questions and holds the rules; this file shows them.
   After each press the focus goes to the text that is new, so a screen reader reads it once and no live region is needed. */
import { sayOtherForm } from '../lib/belt-choice.js';
import { loadJSON } from '../lib/data.js';
import { h, replaceChildren } from '../lib/dom.js';
import { sayLost } from '../lib/lost-files.js';
import { hearButton, hush, onKoreanVoice } from '../lib/say-korean.js';
import { beltForm, beltStyle, followBelt } from '../lib/my-belt.js';
import { STYLES, saveStyle, savedStyle } from '../lib/word-practice.js';
import { allQuestions, answerText, answered, askAs, isDone, keptRound, makeSheet, mark, missedOf, placeOf, questionsFor, sheetNumber, shortName, startRound, scrollFor } from '../lib/theory.js';

const $ = (id) => document.getElementById(id);
const storage = () => { try { return window.localStorage; } catch { return null; } };
const root = document.documentElement;
let voice = false, data = null, glossary = null, org = '', questions = [];   // the questions of the chosen style and form
let round = null, number = 0, changed = -Infinity;
let paper = location.hash === '#th-print-title';   // a link to the sheets: they stand on the page only when the style is known

/** New text brings new buttons to where the last one was. The second tap of a double tap must not press them. Keys (detail 0) never land there by accident. */
const press = (fn) => (e) => { if (!e.detail || performance.now() - changed > 400) fn(e); };
const button = (label, kind, click) => h('button', { type: 'button', class: `btn btn-${kind}`, on: { click: press(click) } }, label);
/** The sentence that explains; Hangul that would have given the answer away stands at its end. */
const explained = ({ why, late }) => [why, late && [' In Korean letters: ', h('span', { class: 'th-ko', lang: 'ko' }, late), '.']];
const written = ({ text, ko, or }) => [text, ko && [' ', h('span', { class: 'th-ko', lang: 'ko' }, ko)], or && [', or ', written(or), or.note]];

/* ── The choice ── */
const formsOf = (style) => data.forms.filter((f) => f.org === style), formId = () => $('th-form').value, formNow = () => data.forms.find((f) => f.id === formId());
const wayNow = () => ($('th-way-choose').checked ? 'choose' : 'say');
/** Takes a style, and the form asked for. If that is not one of its own: the form of the remembered belt, else the first one. */
function useStyle(next, form = '') {
  org = next; const forms = formsOf(org);
  replaceChildren($('th-form'), forms.map((f) => h('option', { value: f.id }, `${shortName(f)}, ${f.usual}`)));
  const has = (id) => forms.some((f) => f.id === id);
  $('th-form').value = has(form) ? form : beltForm(has) || forms[0].id;
  $(`th-org-${org}`).checked = true; $('th-rest').hidden = false; $('th-first').hidden = true;
  useForm();
  if (paper) { paper = false; $('th-print-title').scrollIntoView(); }
}
function useForm() {
  questions = questionsFor(data, glossary, org, formId()); mixSheet(); sayOtherForm($('th-form-say'), formId());
  $('th-all-link').href = `${address()}&all=1`; $('th-all-link').textContent = `All ${allQuestions(questions, data.forms).total} questions and answers`;
}
/** The address names what is chosen, so that it can be sent to a class. */
const address = () => `${location.pathname}?org=${org}&form=${formId()}`;
function share() { history.replaceState(history.state, '', address()); }
/** The style and form of the address, else the style of the remembered belt, else the one this browser remembers from the word pages. Nothing else can say it:
 *  then only the first question stands there. ATA has no questions here: with such a belt nothing is chosen, whatever was pressed on the word pages. */
function fromAddress() {
  const params = new URLSearchParams(location.search), form = data.forms.find((f) => f.id === params.get('form')), asked = params.get('org')?.trim().toLowerCase(), belt = beltStyle();
  const style = Object.hasOwn(STYLES, asked) ? asked : form?.org || (belt ? (Object.hasOwn(STYLES, belt) ? belt : '') : savedStyle(storage()));
  if (style) { useStyle(style, form?.id); return; }
  for (const id of Object.keys(STYLES)) $(`th-org-${id}`).checked = false;   // after Back the browser can mark one again, and a marked one sends no change
  if (belt === 'ata') $('th-first').textContent = 'There are no ATA questions here, only those of WT and ITF.';
}

/* ── All of them, to read ──
   An address of its own (…&all=1), so that Back leads to the practice and an instructor can send it. */
const inFull = (answers) => (answers.some((a) => a.text.includes(' ')) && answers.length > 1 ? h('ul', {}, answers.map((a) => h('li', {}, written(a)))) : answers.map((a, i) => [i ? ', ' : '', written(a)]));
function readAll() {
  const { total, topics } = allQuestions(questions, data.forms), title = `${shortName(formNow())}: all ${total} questions and answers`;
  document.title = `${title} | TKDflow`; $('th-room').hidden = $('th-about').hidden = $('th-sheet').hidden = true; $('th-all').hidden = false;
  $('th-all-title').textContent = title; $('th-all-style').textContent = `${STYLES[org]}, ${formNow().usual}.`; $('th-all-back').href = address();
  const rows = (list) => h('dl', {}, list.map((q) => h('div', {}, h('dt', {}, written({ text: q.ask, ko: q.ko })), h('dd', {}, inFull(q.answers)))));
  // A heading and its first question are one box, which no sheet ends in: Safari does not keep a heading with what follows it.
  const section = ({ title: topic, questions: [first, ...more] }) => h('section', {}, h('div', { class: 'th-all-top' }, h('h3', {}, topic), rows([first])), more.length ? rows(more) : null);
  // So are the last three questions with the address below them: the last sheet of paper never has one question alone.
  const rest = [...topics], end = [];
  for (let need = 3; need > 0 && rest.length;) {
    const last = rest.pop(), count = last.questions.length;
    if (count > need) { rest.push({ ...last, questions: last.questions.slice(0, count - need) }); end.unshift(rows(last.questions.slice(count - need))); } else end.unshift(section(last));
    need -= count;
  }
  replaceChildren($('th-all-list'), [...rest.map(section), h('div', { class: 'th-all-end' }, ...end, $('th-all-foot'))]);
  $('th-all-foot').textContent = `https://tkdflow.com/theory.html?org=${org}&form=${formId()}&all=1`;
  $('th-all-print').addEventListener('click', () => window.print());
}

/* ── One part of the page at a time ── */
function show(part, target) {
  root.classList.toggle('th-open', part !== 'setup'); root.classList.toggle('th-paper', part === 'setup' && !!org);   // the browser's own print command: the sheet, or the end of a round
  $('th-room').hidden = $('th-about').hidden = part !== 'setup'; $('th-round').hidden = part !== 'round'; $('th-done').hidden = part !== 'done';
  history.scrollRestoration = part === 'setup' ? 'auto' : 'manual';   // back from a source, or after a reload: the question stands in the window, not where the page was before
  hush(); changed = performance.now(); scrollTo(0, 0); target?.focus({ preventScroll: true });
}
/** The text after an answer: its end comes into view, and the answer stays there. If that is more than the window holds (very large letters), it begins with the answer. */
function reveal(target, block) {
  changed = performance.now(); target.focus({ preventScroll: true });
  const top = root.classList.contains('th-open') && getComputedStyle(document.querySelector('.navbar') || root).display !== 'none' ? document.querySelector('.navbar')?.offsetHeight || 0 : 0;
  scrollBy(0, scrollFor(target.getBoundingClientRect().top, block.getBoundingClientRect().bottom, top + 12, window.innerHeight - 16));
}

/* ── A round ──
   It is a step of its own in the browser's history: Back closes it, and Back from a lesson opens it again. The history keeps the round, nothing else does. */
const keep = () => history.replaceState({ theory: round }, '', address());
function begin(next) {
  round = next;
  if (history.state?.theory) keep(); else history.pushState({ theory: round }, '', address());
  ask();
}
function start() { if (org) begin(startRound(questions, { org, form: formId(), way: wayNow(), last: round })); }
function leave() { if (history.state?.theory) history.back(); else show('setup', $('th-form')); }

const current = () => round.items[round.at], questionNow = () => questions.find((q) => q.id === current().id);
function ask() {
  const q = questionNow(), asked = askAs(q, round.way), here = current();
  $('th-place').textContent = placeOf(round);
  replaceChildren($('th-question'), h('span', { class: 'sr-only' }, `${placeOf(round)}. `), written({ text: asked.ask, ko: asked.ko }));
  replaceChildren($('th-after')); noteVoice();
  if (round.way === 'say') replaceChildren($('th-answers'), button('Show the answer', 'primary btn-lg', turn));
  else replaceChildren($('th-answers'), h('ol', { class: 'th-choices', role: 'list' }, here.options.map((option, i) => {
    const b = h('button', { type: 'button', class: 'th-choice' }, h('span', { class: 'th-number' }, String(i + 1)), h('span', { class: 'th-text' }, written(option)), h('span', { class: 'th-mark', 'aria-hidden': 'true' }));
    b.addEventListener('click', press(() => pick(i))); return h('li', {}, b);
  })));
  $('th-round').dataset.way = round.way;
  $('th-keys').textContent = round.way === 'say' ? 'Keys: Enter shows the answer. Then 1 is “I knew it” and 2 is “Not yet.”' : 'Keys: 1 to 4 answer. Enter goes on.';
  show('round', $('th-question'));
}
const place = (q) => h('p', { class: 'th-link' }, h('a', { href: q.link.href }, q.link.text));
/** The Korean words of a question, to hear with its answer if this device has a Korean voice. */
const hear = (q) => voice && q.say && h('p', { class: 'th-hear' }, q.say.map(({ name, ko }) => hearButton(ko, { name, text: `Hear ${name}` })));
/** The line about the voice stands there only while there is a button to press. */
const noteVoice = () => { $('th-hear-note').hidden = !$('th-after').querySelector('.hear'); };
const nextLabel = () => (round.at + 1 < round.items.length ? 'Next question' : 'See the end');
function next() { round.at += 1; keep(); if (isDone(round)) finish(); else ask(); }

/** Say it, then look: the answer, and the visitor says whether it was known. */
function turn() {
  const q = questionNow(), { answers } = askAs(q, 'say'), many = answers.length > 1;
  const answer = h('div', { class: 'th-answer', tabindex: '-1' }, h('span', { class: 'sr-only' }, 'Answer: '), many ? h('ul', {}, answers.map((a) => h('li', {}, written(a)))) : h('p', {}, written(answers[0])));
  replaceChildren($('th-answers'), answer);
  const say = (known) => () => { mark(round, q, known); next(); };
  replaceChildren($('th-after'), h('p', { class: 'th-why' }, explained(q)), hear(q), place(q), h('p', { class: 'th-buttons' }, button('I knew it', 'primary btn-lg', say(true)), button('Not yet', 'secondary btn-lg', say(false))));
  noteVoice(); reveal(answer, $('th-after'));
}
/** Choose: the right one is marked at once, by a sign and not only by color. */
function pick(i) {
  const here = current(); if (here.known !== undefined) return;
  const q = questionNow(), good = i === here.right; here.picked = i;
  mark(round, q, good); keep();
  [...$('th-answers').querySelectorAll('.th-choice')].forEach((b, n) => {
    b.disabled = true; if (n !== i && n !== here.right) return;
    b.classList.add(n === here.right ? 'is-right' : 'is-wrong'); b.querySelector('.th-mark').textContent = n === here.right ? '✓' : '✗';
    b.append(h('span', { class: 'sr-only' }, n === here.right ? ' (right answer)' : ' (your answer)'));
  });
  /* The answer is named once. “Outside block” in the explanation does not name “Side block.” */
  const full = askAs(q, 'choose'), answer = here.options[here.right].text, why = full.why.toLowerCase(), found = why.indexOf(answer.toLowerCase()), said = found >= 0 && !/[a-z\d]/.test(why.charAt(found - 1));
  const verdict = h('p', { class: 'th-verdict', tabindex: '-1' }, h('strong', { class: good ? 'is-right' : 'is-wrong' }, good ? 'Right.' : 'Not this one.'), good || said ? '' : ` The answer is “${answer}.”`, ' ', explained(full), good ? '' : ' This question comes again.');
  replaceChildren($('th-after'), verdict, hear(q), place(q), h('p', { class: 'th-buttons' }, button(nextLabel(), 'primary btn-lg', next)));
  noteVoice(); reveal(verdict, $('th-after'));
}

function finish() {
  const seen = answered(round).length, again = missedOf(round), known = seen - again.length, by = new Map(questions.map((q) => [q.id, q]));
  $('th-done-title').textContent = round.way === 'say' ? `You knew ${known} of ${seen}` : `${known} of ${seen} right`;
  $('th-done-text').textContent = again.length ? 'Look at these again:' : 'You knew them all the first time.';
  replaceChildren($('th-missed'), again.map((id) => { const q = by.get(id), { ask: asked, ko, full } = askAs(q, round.way); return h('li', {}, h('p', {}, written({ text: asked, ko })), h('p', { class: 'th-was' }, answerText(full)), place(q)); }));
  $('th-missed').hidden = $('th-again').hidden = !again.length;
  $('th-new').className = `btn btn-lg ${again.length ? 'btn-secondary' : 'btn-primary'}`;
  show('done', $('th-done-title'));
}
/** Stop: whoever has answered something sees what to look at again. */
function stop() {
  if (!answered(round).length) { leave(); return; }
  round.at = round.items.length; keep(); finish();
}

/* ── On paper ── */
/** Makes the sheet as soon as the choice is made, so that the browser's own print command has it too. */
function mixSheet() { number = sheetNumber(); drawSheet(); }
function drawSheet() {
  const size = Number($('th-size').value), form = formNow(), sheet = makeSheet(questions, { number, size }), name = `${shortName(form)} (${STYLES[org]})`;
  const head = (title) => [h('h2', {}, `${title}: ${name}`), h('p', { class: 'th-sheet-number' }, `Sheet ${number}`)], list = (items) => h('ol', { class: size > 10 ? 'is-long' : sheet.reduce((sum, q) => sum + q.lines, 0) > 12 ? 'is-full' : '' }, items);   // the oath and the tenets on one sheet need many lines
  replaceChildren($('th-sheet'),
    h('section', {}, head('Theory questions'), h('p', { class: 'th-sheet-name' }, h('span', {}, 'Name'), h('span', {}, 'Date')),
      list(sheet.map((q) => h('li', {}, h('p', {}, written({ text: q.ask, ko: q.ko })), Array.from({ length: q.lines }, () => h('div', { class: 'th-line' }))))),
      h('p', { class: 'th-sheet-foot' }, `Schools ask different things. https://tkdflow.com/theory.html?org=${org}&form=${form.id}`)),
    h('section', { class: 'th-sheet-answers' }, head('Answers'), list(sheet.map((q) => h('li', {}, h('p', {}, q.ask), h('p', { class: 'th-was' }, answerText(q.answers))))),
      h('p', { class: 'th-sheet-foot' }, 'Another spelling can be right too. What your instructor teaches counts.')));
  $('th-print-text').textContent = `Sheet ${number} has ${sheet.length} questions for ${shortName(form)}, with lines to write on. The answers print on a page of their own.`;
}

function listen() {
  for (const id of Object.keys(STYLES)) $(`th-org-${id}`).addEventListener('change', () => { useStyle(id); saveStyle(storage(), id); share(); root.classList.add('th-paper'); });
  $('th-form').addEventListener('change', () => { useForm(); share(); });
  $('th-setup').addEventListener('submit', (e) => { e.preventDefault(); start(); });
  $('th-size').addEventListener('change', drawSheet);
  $('th-mix').addEventListener('click', () => { mixSheet(); $('th-print-said').textContent = `New questions: sheet ${number}.`; });
  $('th-print').addEventListener('click', () => window.print());
  $('th-stop').addEventListener('click', press(stop));
  $('th-again').addEventListener('click', press(() => begin(startRound(questions, { ...round, last: round, only: missedOf(round) }))));
  $('th-new').addEventListener('click', press(() => begin(startRound(questions, { ...round, last: round }))));
  $('th-change').addEventListener('click', press(leave));
  addEventListener('popstate', () => { if (!restore()) { if (org) share(); show('setup', $(org ? 'th-form' : 'th-org-wt')); } });
  document.addEventListener('keydown', (e) => {
    if ($('th-round').hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const at = /^[1-4]$/.test(e.key) ? e.key - 1 : -1, buttons = [...$('th-after').querySelectorAll('.th-buttons button')], open = [...$('th-answers').querySelectorAll('button')].filter((b) => !b.disabled);
    if (at >= 0) (round.way === 'choose' ? open[at] : buttons[at])?.click();
    else if (e.key === 'Enter' && !e.target.closest?.('a, button')) { const go = round.way === 'choose' ? buttons[0] : open[0]; if (go) { e.preventDefault(); go.click(); } }
  });
}
/** The round that the browser's history has for this step: after Back from a lesson, or a reload. */
function restore() {
  const kept = history.state?.theory; if (!kept || !formsOf(kept.org).some((f) => f.id === kept.form)) return false;
  useStyle(kept.org, kept.form); round = keptRound(kept, questions); if (!round) return false;
  $(`th-way-${round.way}`).checked = true;
  if (current()?.known !== undefined) round.at += 1;   // it was answered before the visitor went to look it up
  if (isDone(round)) finish(); else ask();
  return true;
}

async function init() {
  const isTheory = (d) => (d?.version === 1 && Array.isArray(d.forms) && d.forms.length ? null : 'not the list of facts'), isWords = (d) => (Array.isArray(d?.terms) && Array.isArray(d?.groups) ? null : 'no words');
  try { [data, glossary] = await Promise.all([loadJSON('/data/theory.json', { validate: isTheory }), loadJSON('/data/glossary.json', { validate: isWords })]); } catch { sayLost($('th-wait'), 'The questions did not arrive.'); return; }
  $('th-wait').hidden = true;
  if (new URLSearchParams(location.search).get('all') === '1') { fromAddress(); if (org) { readAll(); return; } }
  $('th-setup').hidden = $('th-sheet').hidden = false;
  listen();
  onKoreanVoice((found) => { voice = found; });
  if (!restore()) { fromAddress(); root.classList.toggle('th-paper', !!org); }
  followBelt();
}
init();
