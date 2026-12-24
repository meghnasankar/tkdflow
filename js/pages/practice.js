/* “Practice now” on practice.html: how long, which form, how much of it, and then the steps of the practice with what is done. js/lib/today.js makes the steps,
   js/today-line.js leads through them on their own pages. Everything stays in this browser, and for this day only. */
import { h, replaceChildren } from '../lib/dom.js';
import { createDaysStore } from '../lib/form-days.js';
import { createBrowserLearningStore, sortLearning } from '../lib/learning-model.js';
import { lastStudied } from '../lib/next-move.js';
import { createTodayStore, goOnAt, makePractice, nextPart, partsFor, TODAY_KEY } from '../lib/today.js';

const $ = (id) => document.getElementById(id), store = createTodayStore(), section = $('pr-today');
const localDay = (now = new Date()) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const together = (text) => text.replace(/(Taegeuk|Songahm|part|parts) (?=\d)/g, '$1\u00a0');
let practice = null, unsaved = false, touched = false, planned = !$('pt-plan').hidden;   // js/today-line.js has made room for the plan already

/* ── The choice ── */
/** What My learning has in this browser. With an account the places are kept there, and what is here can be somebody else’s: then there is nothing (lastStudied). */
function records() {
  try { return Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key)) ? [] : sortLearning(createBrowserLearningStore().read()); } catch { return []; }
}
const has = (id) => [...$('pt-form').querySelectorAll('option')].some((option) => option.value === id);
function fillParts() {
  const id = $('pt-form').value, select = $('pt-part');
  $('pt-part-field').hidden = select.disabled = !id;   // without a form there is nothing to divide
  if (!id) { replaceChildren(select, h('option', { value: '0' }, 'Stances, blocks and kicks')); select.value = '0'; return; }
  replaceChildren(select, partsFor(id).map(({ n, first, last }) => h('option', { value: String(n) }, `Part ${n}: movements ${first} to ${last}`)), h('option', { value: '0' }, 'The whole form'));
  select.value = String(nextPart(id, { record: records().find((record) => record.form_id === id), days: createDaysStore().read(id) }));
}
function choose(id) { if (id && has(id)) $('pt-form').value = id; fillParts(); }
function put(event) {
  event.preventDefault();
  const id = $('pt-form').value, minutes = Number([...$('pt-make').querySelectorAll('input')].find((radio) => radio.checked).value), option = [...$('pt-form').querySelectorAll('option')].find((one) => one.value === id);
  practice = makePractice({ minutes, form: id ? { id, name: option.textContent.replace(/ \(.*/, '') } : null, part: Number($('pt-part').value) }, localDay());
  unsaved = !store.save(practice);
  draw(); toTop();
}
function toTop() { const title = $('pr-today-title'); title.focus({ preventScroll: true }); section.scrollIntoView?.({ block: 'start', behavior: 'instant' }); }

/* ── The steps ── */
/** Before the link is followed: this is the step that is open now. A practice that was left goes on. */
function open(at) {
  practice = { ...practice, at, left: false };
  store.save(practice);
}
function draw() {
  $('pt-make').hidden = Boolean(practice); $('pt-open').hidden = !practice; section.classList.remove('has-open');
  $('pt-plan').hidden = Boolean(practice) || !planned;
  section.classList.toggle('is-choice', !practice && !planned);   // on paper there is nothing to choose
  if (!practice) return;
  const { steps } = practice, at = goOnAt(practice), over = at < 0, begun = steps.some((step) => step.done) || practice.at > 0;
  $('pt-about').textContent = over ? 'All steps are done. That was your practice for today.' : `${together(practice.about)}: ${steps.length} steps, ${practice.minutes} minutes.${begun ? ` ${steps.filter((step) => step.done).length} of ${steps.length} done.` : ''}`;
  $('pt-go').hidden = over; $('pt-other').textContent = over ? 'Put another practice together' : 'Choose something else';
  if (!over) {
    $('pt-go').textContent = together(`${begun ? 'Go on' : 'Begin'} with step ${at + 1}: ${steps[at].name}`); $('pt-go').setAttribute('href', steps[at].href); $('pt-go').onclick = () => open(at);
  }
  replaceChildren($('pt-steps'), steps.map((step, i) => h('li', { class: step.done ? 'is-done' : i === at ? 'is-next' : null },
    h('span', { class: 'pt-number', 'aria-hidden': 'true' }, step.done ? '✓' : String(i + 1)),
    h('div', {}, h('p', {}, h('a', { href: step.href, on: { click: () => open(i) } }, together(step.name)), h('span', { class: 'pt-minutes' }, ` ${step.minutes} ${step.minutes === 1 ? 'minute' : 'minutes'}`), step.done && h('span', { class: 'pt-done' }, ' Done')), h('p', { class: 'pt-small' }, step.how),
      !step.done && step.href === '/warm-up.html?length=short' && h('p', { class: 'pt-small pt-longer' }, 'Not active for a long time? ', h('a', { href: '/warm-up.html?length=full', on: { click: () => open(i) } }, 'Take the 6-minute warm-up'))))));
  $('pt-calm').hidden = practice.minutes !== 5; $('pt-often').hidden = planned;
  $('pt-kept').textContent = unsaved ? 'This browser does not keep the steps. They are gone when you leave this page, so open each step in a new tab.' : 'The steps are kept in this browser until the end of the day.';
}

/* ── The practice plan ── */
/** Whoever keeps a plan reads first what it has for today. Its code is loaded only then. */
async function plan() {
  let kept = null;
  try { kept = localStorage.getItem('tkdflow.practicePlan.v1'); } catch { /* there is none */ }
  if (!kept) { planned = false; draw(); return; }
  try {
    const [{ createPlanStore, isOver, linesOf, plainWords, planOf, planTitle, dayWords, topLine, topMarks, whereNow }, { loadJSON }, { validateForms }] = await Promise.all([import('../lib/practice-plan.js'), import('../lib/data.js'), import('../lib/validators.js')]);
    const forms = (await loadJSON('/data/forms.json', { validate: validateForms })).filter((form) => form.lessonUrl), today = localDay();
    const plans = createPlanStore().all().sort((a, b) => a.id - b.id).filter(({ plan: one }) => !isOver(one, today, forms)).map(({ id, plan: one }) => ({ id, one, now: whereNow(planOf(one, forms), today) })).filter(({ now }) => now.today || now.next);
    planned = plans.length > 0;
    const several = plans.length > 1, href = (id) => `/practice-plan.html${several ? `?plan=${id}` : ''}`;
    replaceChildren($('pt-plan'), plans.map(({ id, one, now: { today: session, next } }) => {
      const name = several ? `${planTitle(one.choice, forms)}: ` : '', due = session && !session.done, top = due ? topMarks(one, session) : [];
      const lines = due ? [topLine(top, one.marks || {}, forms), ...linesOf(session.tasks, forms, one.choice.aim, Object.fromEntries(Object.entries(one.marks || {}).filter(([form]) => !top.includes(form))))].filter(Boolean) : [];
      return h('div', { class: 'pt-plan-one' }, h('h3', {}, together(due ? `${name}Your plan for today: about ${session.minutes} minutes` : session ? `${name}Today’s practice is done.` : `${name}No practice in your plan today. Next: ${dayWords(next.day)}.`)),
        due && h('ul', {}, lines.slice(0, 3).map((line) => h('li', {}, together(plainWords(line)))), lines.length > 3 && h('li', {}, `and ${lines.length - 3} more`)),
        h('p', {}, h('a', { class: due ? 'btn btn-primary btn-sm' : 'pt-plan-link', href: href(id) }, due ? 'Open today’s practice' : 'Open my plan', several && h('span', { class: 'sr-only' }, `: ${planTitle(one.choice, forms)}`))));
    }));
    const due = plans.some(({ now }) => now.today && !now.today.done);
    $('pt-lead').textContent = due ? 'Or a short practice without the plan: choose, and get your steps, one after the other.' : 'Choose, and get your steps, one after the other.';
    // The form of today's plan, if nobody has studied another one here and nothing was chosen meanwhile.
    const first = plans.find(({ now }) => now.today), ids = first?.now.today.tasks.flatMap((task) => task.f) || [], forToday = ids.find((id) => first.one.choice.forms[id] !== 'known') || ids[0];
    if (forToday && !touched && !$('pt-form').value) choose(forToday);
  } catch { planned = true; replaceChildren($('pt-plan'), h('h3', {}, 'Your practice plan'), h('p', {}, h('a', { class: 'pt-plan-link', href: '/practice-plan.html' }, 'Open my plan'))); }
  draw();
}

function again() { practice = store.load(localDay()); draw(); }
choose(lastStudied() || records().find((record) => record.saved)?.form_id || '');
$('pt-form').addEventListener('change', () => { touched = true; fillParts(); });
$('pt-make').addEventListener('submit', put);
$('pt-other').addEventListener('click', () => { practice = null; store.clear(); draw(); toTop(); });
$('pt-put').disabled = false;
window.addEventListener('pageshow', (event) => { if (event.persisted) again(); });
window.addEventListener('storage', (event) => { if (event.key === TODAY_KEY || event.key === null) again(); });
again();
plan();
