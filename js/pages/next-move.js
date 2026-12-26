/* "What comes next?" (next-move.html): the choice, one question at a time, and the end of a round. js/lib/next-move.js has the rounds.
   After each press the focus goes to the text that is new, so a screen reader reads it once and no live region is needed. */
import { sayOtherForm } from '../lib/belt-choice.js';
import { loadJSON } from '../lib/data.js';
import { h, replaceChildren } from '../lib/dom.js';
import { createFullView } from '../lib/full-view.js';
import { sayLost } from '../lib/lost-files.js';
import { beltForm, followBelt } from '../lib/my-belt.js';
import { offerPlan } from '../lib/plan-marks.js';
import { addressOf, answer, asked, formsOf, fromAddress, inWords, knownAtOnce, shownOnly, lastStudied, linkWords, makeRound, missed, moveAt, picture, placeWords, poseLink, question, ROUND, STYLES, stepLink, total, turnWords, usable } from '../lib/next-move.js';

const $ = (id) => document.getElementById(id);
const STORE = 'tkdflow.next-move.v1', SHOWN = 1600;   // ms that a right answer stays, if the round goes on by itself
let forms = [], round = null, changed = -Infinity, timer = 0;
const formOf = (id) => forms.find((form) => form.id === id), form = () => formOf(round.choice.form), item = () => round?.items[round.at];
const heading = () => (!$('nm-round').hidden ? $(item()?.picked ? 'nm-verdict' : 'nm-question') : $('nm-result').hidden ? null : $('nm-result-title')), full = createFullView({ part: heading });

/** New buttons come to where the last ones were. The second tap of a double tap must not press them. Keys (detail 0) never land there by accident. */
const press = (fn) => (event) => { if (!event.detail || performance.now() - changed > 400) fn(event); };

/* ── What to practice ── */
const choice = () => ({ form: $('nm-form').value, part: Number($('nm-part').value), way: $('nm-way-mixed').checked ? 'mixed' : 'start' });
function fillParts(part) {
  const { parts } = formOf($('nm-form').value);
  replaceChildren($('nm-part'), parts.map(({ n, words }) => h('option', { value: n }, `Part ${n}: ${words}`)), h('option', { value: 0 }, 'The whole form'));
  $('nm-part').value = String(part);
}
function putChoice({ form: id, part, way }) { $('nm-form').value = id; fillParts(part); $(`nm-way-${way}`).checked = true; sayLength(); }
function sayLength() {
  const { form: id, part, way } = choice(), f = formOf(id), all = asked(f, part).length, n = way === 'mixed' ? Math.min(ROUND, all) : all;
  const what = $('nm-fold') ? `: ${f.name}, ${part ? `part ${part}` : 'the whole form'}, ${way === 'mixed' ? 'mixed' : 'move by move'}` : '';   // the choice itself is folded away
  $('nm-length').textContent = `${n} questions${what}${n > 25 ? '. That is a long round. A part is shorter' : ''}.`;
  sayOtherForm($('nm-form-say'), what ? '' : id);
}

/** Whether this address is the step of “Practice now” that the line under the header speaks of. (js/today-line.js puts it there. The key is that of
    js/lib/today.js, which would bring the lists of all forms with it.) */
function isStep() {
  if (!document.querySelector('.today-line')) return false;
  try { const { steps, at } = JSON.parse(localStorage.getItem('tkdflow.today.v1')); return steps[at].href === location.pathname + location.search; } catch { return false; }
}
/** Everything is chosen already then: what is asked about and Start come first, and the choice is folded below, as on the page that calls the moves. */
function fold() {
  const box = $('nm-setup'), start = $('nm-start').closest('.nm-submit'), rest = [...box.children].filter((el) => el !== start);
  start.prepend($('nm-length'));
  box.append(start, h('details', { class: 'nm-fold', id: 'nm-fold' }, h('summary', {}, 'Change something'), h('div', {}, rest)));
}

/* ── A question ── */
const image = (n, more = {}) => h('img', { src: picture(form(), n), width: 320, height: 400, alt: '', on: { error: ({ target }) => target.classList.add('is-lost') }, ...more });
const nameLines = (move) => [h('span', { class: 'nm-name' }, move.name, move.also && [' ', h('span', { class: 'nm-also' }, `(${move.also})`)]),
  move.turn && [h('span', { class: 'sr-only' }, ', '), h('span', { class: 'nm-turn' }, turnWords(move.turn))]];
/** Gets the pictures of a question before it is asked. */
const ahead = (next) => { for (const n of next ? [next.n - 1, ...next.options] : []) new Image().src = picture(form(), n); };

function ask() {
  const { n, options } = item(), before = moveAt(form(), n - 1), ready = n === 2;
  replaceChildren($('nm-before-picture'), image(n - 1));
  replaceChildren($('nm-before-words'), h('p', { class: 'nm-small' }, ready ? 'You start here' : 'You just did'), h('p', { class: 'nm-move' }, nameLines(before)), !ready && h('p', { class: 'nm-small' }, before.place));
  replaceChildren($('nm-question'), h('span', { class: 'sr-only' }, `${placeWords(round)}. ${ready ? 'You start in the ready position' : `You just did: ${inWords(before)}`}. `), 'What comes next?');
  replaceChildren($('nm-answers'), options.map((x, i) => h('button', { type: 'button', class: 'nm-answer', dataset: { n: x }, on: { click: press(() => choose(x)) } },
    h('span', { class: 'nm-key', 'aria-hidden': 'true' }, String(i + 1)), image(x), h('span', { class: 'nm-words' }, nameLines(moveAt(form(), x))))));
  $('nm-ask').hidden = false; $('nm-told').hidden = true; ahead(round.items[round.at + 1]);
}
/** After an answer the right move stands there large. */
function tell() {
  const { n, picked, shown } = item(), move = moveAt(form(), n), good = picked === n;
  replaceChildren($('nm-told-picture'), h('span', { class: 'nm-number' }, String(item().options.indexOf(n) + 1)), image(n));   // the number that the class called out
  replaceChildren($('nm-verdict'), h('span', { class: `nm-sign ${good ? 'is-right' : 'is-wrong'}` }, shown ? 'This comes next' : good ? 'Yes' : 'No, this comes next'), h('span', { class: 'sr-only' }, ': '),
    h('span', { class: 'nm-move' }, nameLines(move)), move.kihap && [h('span', { class: 'sr-only' }, ', '), h('span', { class: 'nm-kihap' }, 'Kihap')], h('span', { class: 'sr-only' }, '.'));
  replaceChildren($('nm-more'), !good && [h('p', {}, move.say), h('p', { class: 'nm-chosen' }, `You chose: ${inWords(moveAt(form(), picked))}. This question comes again.`),
    h('p', {}, h('a', { href: poseLink(form(), n) }, `See it in ${form().name}`))]);
  $('nm-next').textContent = round.at + 1 < round.items.length ? 'Next' : 'See the end';
  $('nm-ask').hidden = true; $('nm-told').hidden = false;
}
function draw() {
  const { picked } = item(), done = round.at + (picked ? 1 : 0);
  $('nm-count').textContent = placeWords(round); $('nm-form-name').textContent = form().name;
  $('nm-bar-fill').style.width = `${done / round.items.length * 100}%`;
  if (picked) tell(); else ask();
}
function focusOn(target) {
  changed = performance.now(); scrollTo(0, 0);
  if (document.activeElement === target) target.blur?.();   // from an answer back to the one before: the same line has other words, and a screen reader reads them only if the focus comes anew
  target.focus({ preventScroll: true });
}
/** An answer; or `shown`, by a remote for slides: the class has called it out, and nobody pressed a picture. */
function choose(picked, shown = false) {
  if (item().picked) return;
  const good = picked === item().n;
  if (shown) item().shown = true;
  answer(round, form(), picked); save(); draw(); focusOn(heading()); ahead(round.items[round.at + 1]);
  if (good && round.auto && !shown) timer = setTimeout(next, SHOWN);
}
function next() {
  clearTimeout(timer);
  if (!item()?.picked) return;
  round.at += 1; save();
  if (item()) { draw(); focusOn(heading()); } else show('result', true);
}
/** Page Up of a remote, in full screen: the answer before is shown once more, for a class that was gone on with too soon. From the end of the round too. */
function back() { if (!round.at) return; round.at -= 1; save(); show('round', true); }

/* ── The end ── */
function drawResult() {
  const again = missed(round), shown = shownOnly(round), all = total(round) - shown, { part, way } = round.choice, f = form(), more = part && part < f.parts.length;
  $('nm-result-title').textContent = all ? `You knew ${knownAtOnce(round)} of ${all} at once` : 'The end of the round';
  $('nm-result-text').textContent = again.length ? linkWords(f, again) : `${shown ? '' : 'You knew the order. '}Now do it standing up, without looking.`;
  replaceChildren($('nm-missed'), again.map((n) => h('li', {}, h('span', { class: 'nm-step', 'aria-hidden': 'true' }, image(n - 1, { loading: 'lazy' }), h('span', {}, '→'), image(n, { loading: 'lazy' })),
    h('span', {}, h('span', { class: 'nm-after' }, n === 2 ? 'At the start:' : `After ${inWords(moveAt(f, n - 1))}:`), ' ', h('a', { href: stepLink(f, n) }, inWords(moveAt(f, n)))))));
  $('nm-missed').hidden = $('nm-only').hidden = !again.length;
  $('nm-on').hidden = !part; $('nm-on').textContent = more ? 'Next part' : 'The whole form, mixed';
  $('nm-again').textContent = round.only || way === 'start' ? 'Again' : 'Again, other questions';
  for (const id of ['nm-again', 'nm-on']) $(id).className = 'btn btn-secondary btn-lg';
  if (!again.length) $(part ? 'nm-on' : 'nm-again').className = 'btn btn-primary btn-lg';
  drawPlan(f, again);
  const open = part ? `?part=${part}#player` : '';
  replaceChildren($('nm-ways'), h('a', { href: f.url + open }, part ? `Part ${part} of ${f.name} in the lesson` : `The lesson: ${f.name}`), h('a', { href: `/move-quiz.html?form=${f.id}` }, 'Practice the names: which move is this?'));
}

/** The missed movements for the practice plan, if this browser keeps one with this form. A round asks for a part of a form, so they are added to what the plan has. */
let planFor = '', toPlan = null;
function drawPlan(f, again) {
  const place = $('nm-plan');
  if (planFor !== f.id) { planFor = f.id; replaceChildren(place); toPlan = offerPlan(f.id, { result: place, add: true }); }
  place.hidden = !again.length;
  toPlan(again.map((n) => moveAt(f, n).numbers[0]).filter(Boolean), true);   // the return to ready has no number
}

/* ── One part of the page at a time ── */
function show(part, focus = false) {
  clearTimeout(timer);
  document.documentElement.classList.toggle('nm-open', part === 'round');
  $('nm-page').hidden = $('nm-hero').hidden = part !== 'setup'; $('nm-round').hidden = part !== 'round'; $('nm-result').hidden = part !== 'result';
  if (part === 'round') draw();
  if (part === 'result') drawResult();
  if (part === 'setup') {
    $('nm-resume').hidden = !item();
    if (item()) $('nm-resume-text').textContent = `You have a round open: ${form().name}, ${placeWords(round).toLowerCase()}.`;
  }
  if (focus) focusOn(heading() || $($('nm-fold') ? 'nm-start' : 'nm-form')); else scrollTo(0, 0);
}
/** The check mark can be changed while the choice is shown, also for a round that is open. */
const showRound = (focus) => { round.auto = $('nm-auto').checked; save(); show(item() ? 'round' : 'result', focus); };
/** A round is a step of its own in the browser's history: Back closes it, and Back from a lesson opens it again. */
function begin(next, items = makeRound(formOf(next.form), next), only = false) {
  round = { choice: next, items, at: 0, only }; putChoice(next);
  const url = location.pathname + addressOf(next);
  if (history.state?.next) history.replaceState(history.state, '', url); else { history.replaceState(history.state, '', url); history.pushState({ next: true }, ''); }
  ahead(items[0]); showRound(true);
}
function leave() { if (history.state?.study) history.go(-2); else if (history.state?.next) history.back(); else show('setup', true); }   // (full screen is a step on top of the round)

function save() { try { sessionStorage.setItem(STORE, JSON.stringify({ v: 1, round })); } catch { /* the round goes on without it */ } }
function saved() {
  try { const { v, round: old } = JSON.parse(sessionStorage.getItem(STORE)) || {}; return v === 1 && usable(old, forms) ? old : null; } catch { return null; }
}

function listen() {
  $('nm-form').addEventListener('change', () => { fillParts(1); sayLength(); });
  $('nm-setup').addEventListener('change', sayLength);
  $('nm-setup').addEventListener('submit', (event) => { event.preventDefault(); begin(choice()); });
  $('nm-start-full').addEventListener('click', () => { begin(choice()); full.enter(); });
  $('nm-back').addEventListener('click', () => { putChoice(round.choice); if (!history.state?.next) history.pushState({ next: true }, ''); showRound(true); });
  $('nm-stop').addEventListener('click', leave); $('nm-change').addEventListener('click', leave);
  $('nm-next').addEventListener('click', press(next));
  $('nm-again').addEventListener('click', press(() => {
    const before = round.items.map(({ n }) => n), { choice: same, only } = round, f = form();
    begin(same, only ? round.items.filter((x) => !x.again).map(({ n }) => question(f, n)) : makeRound(f, same, Math.random, before), only);
  }));
  $('nm-only').addEventListener('click', press(() => { const f = form(); begin(round.choice, missed(round).map((n) => question(f, n)), true); }));
  $('nm-on').addEventListener('click', press(() => {
    const { form: id, part, way } = round.choice;
    begin(part < form().parts.length ? { form: id, part: part + 1, way } : { form: id, part: 0, way: 'mixed' });
  }));
  addEventListener('popstate', () => {
    if (history.state?.next && round) { if (!heading()) showRound(false); return; }   // (from full screen back to the page: the same question stands there)
    show('setup', true);
    // The browser goes back to where Start was pressed. The way back into the round stands above that.
    const back = $('nm-resume'); if (!back.hidden) setTimeout(() => back.scrollIntoView?.({ block: 'center', behavior: 'instant' }), 60);
  });
  document.addEventListener('keydown', (event) => {
    if (!$('nm-result').hidden) { full.atEnd(event, { section: $('nm-result'), since: changed, remote: round.items.some((x) => x.shown), back }); return; }
    if ($('nm-round').hidden || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const way = full.way(event);   // what a remote for slides sends: the answer, then the next question
    if (/^[1-3]$/.test(event.key) && !item().picked) choose(item().options[event.key - 1]);
    else if (way) { event.preventDefault(); if (way === 'prev') back(); else if (item().picked) next(); else choose(item().n, true); }
    else if (event.key === 'Enter' && item().picked && !event.target.closest?.('a, button')) { event.preventDefault(); next(); }   // a button does it by itself
  });
}

/** What the page begins with: what the address names, else the choice of the round that is open in this tab, else the form of the visitor's belt, else that of
    the round played last in this tab or the one studied last. */
function firstChoice() {
  const belt = beltForm((id) => forms.some((form) => form.id === id));
  if (round && !new URLSearchParams(location.search).get('form') && (item() || !belt || belt === round.choice.form)) return round.choice;
  return fromAddress(location.search, forms, belt || lastStudied());
}
async function start() {
  const valid = (data) => (data?.version === 1 && Array.isArray(data.forms) && data.forms.length ? null : 'not the list of moves');
  try { forms = formsOf(await loadJSON('/data/next-move.json', { validate: valid, timeoutMs: 60000 })); } catch { sayLost($('nm-wait'), 'The questions did not arrive.'); return; }
  replaceChildren($('nm-form'), Object.entries(STYLES).map(([style, label]) => h('optgroup', { label }, forms.filter((f) => f.style === style).map((f) => h('option', { value: f.id }, f.name)))));
  if (isStep()) fold();
  round = saved(); listen(); putChoice(firstChoice());
  if (round) $('nm-auto').checked = Boolean(round.auto);
  $('nm-wait').hidden = true; $('nm-setup').hidden = false;
  if (round && history.state?.next) { putChoice(round.choice); showRound(false); } else show('setup');
  full.start();
}
start();
followBelt();
