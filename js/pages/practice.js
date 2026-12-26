/* “Practice now” on practice.html: how long, which form, how much of it, with or without kicks, and then the steps of the practice with what is done. js/lib/today.js makes
   the steps, js/today-line.js leads through them on their own pages. Everything stays in this browser: the steps for this day only, the choice for the next practice. */
import { h, replaceChildren } from '../lib/dom.js';
import { createDaysStore } from '../lib/form-days.js';
import { createBrowserLearningStore, sortLearning } from '../lib/learning-model.js';
import { sayOtherForm } from '../lib/belt-choice.js';
import { beltForm, followBelt } from '../lib/my-belt.js';
import { lastStudied } from '../lib/next-move.js';
import { begun, createTodayStore, fromAddress, goOnAt, kicksIn, makePractice, nextPart, partsFor, TODAY_KEY } from '../lib/today.js';

const $ = (id) => document.getElementById(id), store = createTodayStore(), section = $('pr-today');
const localDay = (now = new Date()) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const together = (text) => text.replace(/(Taegeuk|Songahm|[Pp]arts?) (?=\d)/g, '$1\u00a0');
let practice = null, unsaved = false, touched = false, planned = !$('pt-plan').hidden;   // js/today-line.js has made room for the plan already
/** A link has chosen something (/practice.html?form=koryo&minutes=10&kicks=no). It counts until there are steps, also while another practice is open: whoever pressed “Practice Koryo”
    does not want to land in the steps of another form. */
let wish = fromAddress(location.search);

/* ── The choice ── */
/** What My learning has in this browser. With an account the places are kept there, and what is here can be somebody else’s: then there is nothing (lastStudied). */
function records() {
  try { return Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key)) ? [] : sortLearning(createBrowserLearningStore().read()); } catch { return []; }
}
const optionOf = (id) => [...$('pt-form').querySelectorAll('option')].find((option) => option.value === id), has = (id) => Boolean(optionOf(id));
const nameOf = (id) => optionOf(id).textContent.replace(/ \(.*/, '');
const lengths = () => [...$('pt-make').querySelectorAll('input[type="radio"]')];
function fillParts() {
  const id = $('pt-form').value, select = $('pt-part'), last = store.last();
  $('pt-part-field').hidden = select.disabled = !id;   // without a form there is nothing to divide
  sayOtherForm($('pt-form-say'), wish?.form ? '' : id);
  if (!id) { replaceChildren(select, h('option', { value: '0' }, 'Stances, blocks and kicks')); select.value = '0'; sayKicks(); return; }
  replaceChildren(select, partsFor(id).map(({ n, first, last: end }) => h('option', { value: String(n) }, `Part ${n}: movements ${first} to ${end}`)), h('option', { value: '0' }, 'The whole form'));
  select.value = String(nextPart(id, { record: records().find((record) => record.form_id === id), days: createDaysStore().read(id), last: last?.form === id ? last.part : -1 }));
  sayKicks();
}
/** A form is not changed for a practice without kicks. So this says how many there are in what was chosen, the form or one part of it, and what to do there. */
function sayKicks() {
  const id = $('pt-form').value, part = Number($('pt-part').value), without = $('pt-kicks').checked, n = !id ? 0 : part ? kicksIn(id, part, part) : kicksIn(id);
  const what = id && (part ? `Part ${part} of ${nameOf(id)}` : nameOf(id));
  $('pt-kicks-say').textContent = !without ? '' : !id ? 'Then no step has kicks, and the warm-up has none either.'
    : together(!n ? `${what} has no kicks.` : `${what} has ${n === 1 ? 'one kick. Where it comes' : `${n} kicks. Where one comes`}, only step, or kick low.`);
  $('pt-kicks-more').hidden = $('pt-pregnant').hidden = !without; $('pt-start').classList.toggle('is-without', without);
}
function choose(id) { if (id && has(id)) $('pt-form').value = id; fillParts(); }
/** What is chosen when the page opens. The form: what the link says; else the one of the belt that somebody has told this site; else the one of the last practice (it is one press away
    in any case: drawLine), or the one studied last. The form of today’s practice plan comes before those three; its code is loaded later (plan). Minutes and kicks: as the last time. */
function begin() {
  const last = store.last(), form = wish?.form || beltForm(has) || (last ? last.form : lastStudied() || records().find((record) => record.saved)?.form_id || ''), { minutes = 20, kicks = true } = { ...last, ...wish };
  for (const radio of lengths()) radio.checked = Number(radio.value) === minutes;
  $('pt-kicks').checked = !kicks;
  choose(form);
}
/** The steps of a choice. What the address has asked for is done then, and a reload shows the steps. */
function start({ minutes, form, part, kicks }) {
  practice = makePractice({ minutes, form: form ? { id: form, name: nameOf(form) } : null, part, kicks }, localDay());
  unsaved = !store.save(practice); touched = true;
  answered(); draw(); toTop();
}
function answered() { if (wish) { wish = null; history.replaceState(history.state, '', location.pathname + location.hash); } }
function put(event) {
  event.preventDefault();
  start({ minutes: Number(lengths().find((radio) => radio.checked).value), form: $('pt-form').value, part: Number($('pt-part').value), kicks: !$('pt-kicks').checked });
}
function toTop() { const title = $('pr-today-title'); title.focus({ preventScroll: true }); section.scrollIntoView?.({ block: 'start', behavior: 'instant' }); }
/** One quiet line above the choice, with one press: the practice of an earlier day once more, or the same with the next part of the form; or back to the one that is open while a link asks for another. */
function drawLine() {
  const kept = store.load(localDay()), last = store.last(), open = wish && kept && goOnAt(kept) >= 0, before = !wish && !planned && last?.begun && last.day !== localDay() && has(last.form);
  $('pt-last').hidden = Boolean(practice) || !(open || before);
  if (!open && !before) return;
  $('pt-last-say').textContent = together(open ? `Still open: ${kept.about}, ${kept.minutes}\u00a0minutes.` : `Last time: ${last.about}, ${last.minutes}\u00a0minutes.`);
  $('pt-last-go').textContent = open ? 'Go on with it' : 'Same again';
  $('pt-last-go').onclick = () => { if (open) { answered(); again(); toTop(); } else start(last); };
  const go = $('pt-last-next'), then = open || !last.part ? null : partAfter(last);
  go.hidden = !then; $('pt-last').classList.toggle('has-next', Boolean(then)); go.textContent = then ? together(`Next: ${then.words}`) : ''; go.onclick = () => start({ ...last, part: then.part });
}

/** What comes after a part of a form: the next part, and the whole form after the last one. */
function partAfter({ form, part }) {
  const next = partsFor(form)[part];
  return next ? { part: next.n, words: `part ${next.n}`, about: `part ${next.n}, movements ${next.first} to ${next.last}` } : { part: 0, words: 'the whole form', about: 'the whole form' };
}

/* ── The steps ── */
/** Before the link is followed: this is the step that is open now. A practice that was left goes on. */
function open(at) {
  practice = { ...practice, at, left: false };
  store.save(practice);
}
/** A step that was opened and left before its end: only the visitor knows if it is done. */
function mark(at) {
  practice = { ...practice, steps: practice.steps.map((step, i) => (i === at ? { ...step, done: true } : step)) };
  unsaved = !store.save(practice); marked = performance.now();
  draw(); $('pt-steps').children[at].querySelector('a').focus({ preventScroll: true });   // the button is gone
}
/** The list moves up when the button is gone: the second tap of a double tap must not open the step that has come to its place. A key (detail 0) never lands there by accident. */
let marked = -Infinity;
$('pt-steps').addEventListener('click', (event) => { if (event.detail && performance.now() - marked < 400) { event.preventDefault(); event.stopPropagation(); } }, true);
function draw() {
  $('pt-make').hidden = Boolean(practice); $('pt-open').hidden = !practice; section.classList.remove('has-open');
  $('pt-plan').hidden = Boolean(practice) || !planned;
  section.classList.toggle('is-choice', !practice && !planned);   // on paper there is nothing to choose
  drawLine();
  if (!practice) return;
  const { steps } = practice, at = goOnAt(practice), over = at < 0, on = begun(practice);
  $('pt-about').textContent = over ? together(`All steps are done. That was your practice for today.${practice.part ? ` Next time: ${partAfter(practice).about}.` : ''}`) : `${together(practice.about)}: ${steps.length} steps, ${practice.minutes}\u00a0minutes.${on ? ` ${steps.filter((step) => step.done).length} of ${steps.length} done.` : ''}`;
  $('pt-go').hidden = over; $('pt-other').textContent = over ? 'Put another practice together' : 'Choose something else';
  if (!over) {
    $('pt-go').textContent = together(`${on ? 'Go on' : 'Begin'} with step ${at + 1}: ${steps[at].name}`); $('pt-go').setAttribute('href', steps[at].href); $('pt-go').onclick = () => open(at);
  }
  replaceChildren($('pt-steps'), steps.map((step, i) => h('li', { class: step.done ? 'is-done' : i === at ? 'is-next' : null },
    h('span', { class: 'pt-number', 'aria-hidden': 'true' }, step.done ? '✓' : String(i + 1)),
    h('div', {}, h('p', {}, h('a', { href: step.href, on: { click: () => open(i) } }, together(step.name)), h('span', { class: 'pt-minutes' }, ` ${step.minutes} ${step.minutes === 1 ? 'minute' : 'minutes'}`), step.done && h('span', { class: 'pt-done' }, ' Done')), h('p', { class: 'pt-small' }, together(step.how)),
      !step.done && step.href.startsWith('/warm-up.html?length=short') && h('p', { class: 'pt-small pt-longer' }, 'Not active for a long time? ', h('a', { href: step.href.replace('short', 'full'), on: { click: () => open(i) } }, 'Take the 6-minute warm-up')),
      !step.done && step.opened && h('p', { class: 'pt-mark' }, h('button', { type: 'button', class: 'btn btn-secondary btn-sm', on: { click: () => mark(i) } }, 'Mark as done', h('span', { class: 'sr-only' }, `: ${step.name}`)))))));
  $('pt-calm').hidden = practice.minutes !== 5; $('pt-often').hidden = planned; $('pt-room').textContent = practice.kicks === false ? 'move' : 'kick';
  $('pt-kept').textContent = unsaved ? 'This browser does not keep the steps. They are gone when you leave this page, so open each step in a new tab.' : 'The steps are kept in this browser until the end of the day.';
}

/* ── The practice plan ── */
/** Whoever keeps a plan reads first what it has for today. Its code is loaded only then. */
async function plan() {
  let kept = null;
  try { kept = localStorage.getItem('tkdflow.practicePlan.v1'); } catch { /* there is none */ }
  if (!kept) { planned = false; draw(); return; }
  try {
    const [{ aimOf, createPlanStore, isOver, linesOf, plainWords, planOf, planTitle, dayWords, topLine, topMarks, whereNow }, { loadJSON }, { validateForms }] = await Promise.all([import('../lib/practice-plan.js'), import('../lib/data.js'), import('../lib/validators.js')]);
    const forms = (await loadJSON('/data/forms.json', { validate: validateForms })).filter((form) => form.lessonUrl), today = localDay();
    const plans = createPlanStore().all().sort((a, b) => a.id - b.id).filter(({ plan: one }) => !isOver(one, today, forms)).map(({ id, plan: one }) => ({ id, one, now: whereNow(planOf(one, forms), today) })).filter(({ now }) => now.today || now.next);
    planned = plans.length > 0;
    const several = plans.length > 1, href = (id) => `/practice-plan.html${several ? `?plan=${id}` : ''}`;
    replaceChildren($('pt-plan'), plans.map(({ id, one, now: { today: session, next } }) => {
      const name = several ? `${planTitle(one.choice, forms)}: ` : '', due = session && !session.done, top = due ? topMarks(one, session) : [];
      const lines = due ? [topLine(top, one.marks || {}, forms), ...linesOf(session.tasks, forms, aimOf(one.choice), Object.fromEntries(Object.entries(one.marks || {}).filter(([form]) => !top.includes(form))))].filter(Boolean) : [];
      return h('div', { class: 'pt-plan-one' }, h('h3', {}, together(due ? `${name}Your plan for today: about ${session.minutes} minutes` : session ? `${name}Today’s practice is done.` : `${name}No practice in your plan today. Next: ${dayWords(next.day)}.`)),
        due && h('ul', {}, lines.slice(0, 3).map((line) => h('li', {}, together(plainWords(line)))), lines.length > 3 && h('li', {}, `and ${lines.length - 3} more`)),
        h('p', {}, h('a', { class: due ? 'btn btn-primary btn-sm' : 'pt-plan-link', href: href(id) }, due ? 'Open today’s practice' : 'Open my plan', several && h('span', { class: 'sr-only' }, `: ${planTitle(one.choice, forms)}`))));
    }));
    const due = plans.some(({ now }) => now.today && !now.today.done);
    $('pt-lead').textContent = due ? 'Or a short practice without the plan: choose, and get your steps, one after the other.' : 'Choose, and get your steps, one after the other.';
    // Today's form of the plan comes before the form of the last time. What a link says, and what somebody has chosen here meanwhile, stays.
    const first = plans.find(({ now }) => now.today), ids = first?.now.today.tasks.flatMap((task) => task.f) || [], forToday = ids.find((id) => first.one.choice.forms[id] !== 'known') || ids[0];
    if (forToday && !touched && !wish?.form) choose(forToday);
  } catch { planned = true; replaceChildren($('pt-plan'), h('h3', {}, 'Your practice plan'), h('p', {}, h('a', { class: 'pt-plan-link', href: '/practice-plan.html' }, 'Open my plan'))); }
  draw();
}

function again() { practice = wish ? null : store.load(localDay()); draw(); }
begin();
$('pt-make').addEventListener('change', () => { touched = true; });
$('pt-form').addEventListener('change', fillParts); for (const id of ['pt-part', 'pt-kicks']) $(id).addEventListener('change', sayKicks);
$('pt-make').addEventListener('submit', put);
$('pt-other').addEventListener('click', () => { practice = null; store.clear(); draw(); toTop(); });
$('pt-put').disabled = $('pt-last-go').disabled = $('pt-last-next').disabled = false;
window.addEventListener('pageshow', (event) => { if (event.persisted) again(); });
window.addEventListener('storage', (event) => { if (event.key === TODAY_KEY || event.key === null) again(); });
followBelt();
again();
plan();
