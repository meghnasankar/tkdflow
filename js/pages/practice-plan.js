/* "Practice plan, day by day" (practice-plan.html). What comes on which day is worked out in js/lib/practice-plan.js; here are the choices,
   the plan on the page, and what happens when somebody checks off a day or missed some. The page shows one plan. This browser keeps up to six,
   for the groups of a teacher or for two children; with two or more, a list stands above. A plan that came with a link is only shown: it is not kept before
   somebody presses "Use this plan", and then it stands beside the others. It has the days of the one who sent it, because the paper has them too. */
import { loadJSON } from '../lib/data.js';
import { validateForms } from '../lib/validators.js';
import { h, replaceChildren } from '../lib/dom.js';
import { sayLost } from '../lib/lost-files.js';
import { ORGS } from '../lib/catalog.js';
import { copyText } from '../lib/lesson-nav.js';
import { focusTarget, keepFocus, findKey } from '../lib/focus-keep.js';
import { createPlannerStore } from '../lib/school-planner.js';
import { formsUpTo } from '../lib/form-draw.js';
import { createBeltStore, followBelt } from '../lib/my-belt.js';
import { titleOf } from '../lib/form-name.js';
import { downloadCalendar } from '../lib/event-calendar.js';
import { planCalendar } from '../lib/practice-calendar.js';
import { qrCode } from '../lib/qr.js';
import { codePicture } from '../lib/qr-picture.js';
import { AIMS, DAYS_A_WEEK, MINUTES, MORE_KEY, MOST_PLANS, STORAGE_KEY, USUAL, addDays, addressOf, afterwards, aimOf, choiceProblem, choiceWords, cleanName, createPlanStore, dayWords, firstDay, isOver, keepsLink, lasting, linkCode, linkOf, listed, localDay, newCode, newPlan, planCode, planOf, planTitle, formsTitle, isDay, practiceDays, readAddress, sameDays, setDone, setLooked, setMarks, dayText, linesOf, shortName, spreadAgain, standWords, topLine, topMarks, usualDays, whereNow, withGoal } from '../lib/practice-plan.js';

const $ = (id) => document.getElementById(id);
const store = createPlanStore();
const STATE_WORDS = { new: 'New', gaps: 'Has gaps', known: 'I know it' };
let forms = [], school = null, today = localDay();
let mine = null, at = 0, got = null;   // the plan of this browser that is open, its number in the list, and one that came with the link
let adding = false;               // the choices are for one more plan: the open one stays as it is
let began = '';                   // the first day of a plan from a link, if some of its practice days have passed
let unsaved = false;              // the browser refused to keep the last change: what is on the page is newer than what is stored
let draft = null, before = null;  // the choices that are being made, and those of the plan that they change
let guessed = new Set();          // forms whose “How well do you know it?” nobody has answered: the plan goes on with a guess, and says so
let ownDays = false;              // somebody has chosen the days of the week: another first day does not change them any more
let openWeeks = null, shown = null, copies = 0;
const of = (id) => forms.find((f) => f.id === id);
const short = (day) => dayWords(day, { weekday: 'short', month: 'short', day: 'numeric' });
const title = (plan) => together(planTitle(plan.choice, forms));
/** The plan with this number, or the one that was open last, as it is stored now. */
function take(id) {
  const kept = store.all(), found = kept.find((p) => p.id === id) || kept[0];
  mine = found?.plan || null; at = found?.id || 0;
}
const say = (text) => { $('pp-said').textContent = text; };

/** A checkbox or radio button. Its state is set as a property: that is what the browser and the screen reader go by. */
function input(attributes, on, checked) {
  const el = h('input', { autocomplete: 'off', ...attributes });
  el.checked = checked; el.addEventListener('change', on);
  return el;
}

/* ---------- the plan ---------- */

const together = (text) => text.replace(/(Taegeuk|part) (?=\d)/g, '$1\u00a0');   // the number stays on the line of its form
const marksOf = (session) => (!got && !unsaved && !session.kept ? mine.marks || {} : null);
/** top: the forms whose marked movements stand above the tasks already. */
const tasksOf = (session, aim, { line = null, top = [] } = {}) => h('ul', { class: 'pp-tasks' }, [line, ...linesOf(session.tasks, forms, aim, marksOf(session) && Object.fromEntries(Object.entries(marksOf(session)).filter(([id]) => !top.includes(id))))].filter(Boolean).map((line) => h('li', {}, line.map((piece) => (piece.onScreen ? h('span', { class: 'pp-screen' }, piece.onScreen, h('a', { href: piece.href }, piece.text)) : piece.href ? h('a', { href: piece.href }, together(piece.text)) : piece.text ? h('span', { class: 'pp-aside' }, piece.text) : piece)))));
const minutes = ({ minutes: n }) => `about ${n} minutes`;

function tick(session, key, words) {
  return h('label', { class: 'pp-check' },
    input({ type: 'checkbox', disabled: session.kept, 'data-fk': key }, (e) => checkOff(session.day, e.target.checked, key), session.done), h('span', {}, words));
}

/** A day that was checked off in the box before its date. It stays there, checked, so that a second press takes back this day and does not check off the next one. */
let early = '';
/** The tasks of the day that is due. What was marked in “Test yourself” comes first, also if the day is about something else. */
function withMarks(view, session) {
  const top = topMarks(view, session);
  return tasksOf(session, aimOf(view.choice), { top, line: topLine(top, view.marks || {}, forms) });
}
function renderToday(view, plan) {
  const { choice } = view, now = whereNow(plan, today), parts = [];
  const block = (title, session, ticked) => [h('h3', {}, title), h('p', { class: 'pp-small' }, minutes(session), !session.done && !got && ['. ', h('a', { href: '/warm-up.html' }, 'Warm up'), ' first, and stop if something hurts.']), withMarks(view, session), ticked && !got && tick(session, 'today', 'Done')];
  if (choice.date === today) parts.push(h('h3', {}, `Today is your ${AIMS[choice.aim].toLowerCase()}`), h('p', {}, 'Do your form once if you like. If you slip later, go on with the next move.'));
  else if (choice.date && choice.date < today) parts.push(h('h3', {}, 'The day has passed'), h('p', {}, 'Make a new plan when you know what comes next. It takes the place of this one.'));
  else {
    if (now.today) parts.push(...block(now.today.done ? 'Today’s practice is done' : 'Today', now.today, true));
    const ahead = !now.today && !got && plan.sessions.find((s) => s.day === early && s.day > today && s.done && !s.kept);
    if (ahead) parts.push(...block(`Done ahead of time: ${dayWords(ahead.day)}`, ahead, true));
    if (now.next && !now.today && !ahead) parts.push(h('p', {}, got ? 'No practice today.' : 'No practice today. If you want to begin earlier, do this and check it off.'), ...block(`Next: ${dayWords(now.next.day)}`, now.next, true));
    else if (now.next) parts.push(h('p', { class: 'pp-next' }, `Next: ${dayWords(now.next.day)}`));
    else if (!now.today && !now.missed && !ahead) parts.push(h('h3', {}, plan.sessions.length ? 'All days are done' : 'No practice days'), plan.sessions.length ? h('p', {}, choice.date ? 'Change the plan to go on, or delete it.' : 'Make a new plan to go on. It takes the place of this one.') : null);
    if (now.missed && !got) parts.push(h('div', { class: 'pp-missed' },
      h('p', {}, `${now.missed === 1 ? 'One practice day is' : `${now.missed} practice days are`} not checked off. If you did practice, check ${now.missed === 1 ? 'it' : 'them'} off below. ${choice.date ? 'If not, spread the rest over the days that are left.' : 'If not, go on from today. The plan is then four weeks long again.'}`),
      h('button', { type: 'button', class: 'btn btn-primary', 'data-fk': 'spread', on: { click: spread } }, choice.date ? 'Spread the rest again' : 'Go on from today')));
  }
  replaceChildren($('pp-today'), parts);
}

/** Kindly, what does not fit, and what to do first. */
function renderFit({ choice }, { left, partly, late, sessions }) {
  const box = $('pp-fit'), names = together(listed(left.map((id) => shortName(of(id))))), more = choice.days.length < DAYS_A_WEEK.most || choice.minutes < 30;
  const over = choice.date && choice.date <= today;
  box.hidden = Boolean(over) || (!left.length && !partly && !late);
  replaceChildren(box, box.hidden ? null : [
    h('h3', {}, sessions.length ? 'Not everything fits' : 'There is not enough time to learn this'),
    partly && h('p', {}, `Of ${shortName(of(partly.id))}, only ${partly.to === 1 ? 'part 1 fits' : `parts 1 ${partly.to === 2 ? 'and' : 'to'} ${partly.to} fit`}.`),
    late && h('p', {}, `There is time to learn the parts of ${shortName(of(late))}, but you do the whole form for the first time on the day before.`),
    left.length ? h('p', {}, `There is no room for ${names}.`) : null,
    h('p', {}, 'That is no reason to rush. Ask your instructor which form counts most, and practice that one first.', more ? h('span', { class: 'pp-press' }, ' More days or minutes also help: press “Change the plan”.') : ' You can also take out a form that can wait.')]);
}

function renderWeeks(view, plan) {
  const weeks = [...new Set(plan.sessions.map((s) => s.week))], first = plan.sessions[0]?.day, now = whereNow(plan, today);
  const current = (now.today || now.next || plan.sessions[plan.sessions.length - 1])?.week;
  openWeeks ||= new Set(weeks.length <= 2 ? weeks : [current]);
  $('pp-weeks').className = plan.sessions.length > 32 ? 'pp-many' : '';   // smaller letters on paper, so that it stays at two sheets
  replaceChildren($('pp-weeks'), weeks.map((week) => {
    const days = plan.sessions.filter((s) => s.week === week), start = addDays(first, (week - 1) * 7), end = [addDays(start, 6), view.choice.date].filter(Boolean).sort()[0], done = days.filter((s) => s.done).length;
    return h('details', { class: 'pp-week', open: openWeeks.has(week), 'data-week': week, on: { toggle: (e) => { if (e.target.open) openWeeks.add(week); else openWeeks.delete(week); } } },
      h('summary', { 'data-fk': `week:${week}` }, h('h3', {}, `Week ${week}`), h('span', {}, `${dayWords(start, { month: 'short', day: 'numeric' })} to ${dayWords(end, { month: 'short', day: 'numeric' })}`), !got && h('span', { class: 'pp-week-done' }, `${done} of ${days.length} done`)),
      h('ol', { class: 'pp-days-list' }, days.map((s, i) => h('li', { class: s.done ? 'pp-day is-done' : 'pp-day' },
        h('div', { class: 'pp-day-head' }, got ? [h('span', { class: 'pp-box', 'aria-hidden': 'true' }), h('strong', {}, short(s.day))] : tick(s, `day:${s.kept ? `kept-${week}-${i}` : s.day}`, [short(s.day), h('span', { class: 'sr-only' }, ', done')]), h('span', { class: 'pp-small' }, minutes(s))),
        tasksOf(s, aimOf(view.choice)))), week === weeks[weeks.length - 1] && view.choice.date && h('li', { class: 'pp-the-day' }, h('strong', {}, `${short(view.choice.date)}: ${AIMS[view.choice.aim].toLowerCase()}`))));
  }));
}

/** All plans of this browser, as soon as there are two. */
function renderPlans() {
  const kept = got || unsaved ? [] : store.all().sort((a, b) => a.id - b.id);
  $('pp-plans').hidden = kept.length < 2; $('pp-plans-full').hidden = kept.length < MOST_PLANS; $('pp-plans-more').hidden = kept.length >= MOST_PLANS;
  if ($('pp-link').closest('li')) { forgetLink(); linkBeside(); }   // its row is drawn again. Under the open plan the link of another one would be wrong
  replaceChildren($('pp-plans-list'), kept.map(({ id, plan }) => {
    const { choice } = plan, name = title(plan), button = (words, key, on) => h('button', { type: 'button', class: 'btn btn-secondary btn-sm', 'data-fk': `plan:${id}:${key}`, 'aria-label': `${words}: ${name}`, on: { click: on } }, words);
    return h('li', { class: id === at ? 'pp-plans-one is-open' : 'pp-plans-one', 'aria-current': id === at ? 'true' : null },
      h('p', {}, h('strong', {}, name), ' ', h('span', { class: 'pp-stands' }, standWords(plan, forms, today)), ' ', h('span', { class: 'pp-small' }, [id === at && 'Open below', choice.name && together(formsTitle(choice, forms)), AIMS[aimOf(choice)] + (choice.date ? `, ${dayWords(choice.date, { month: 'short', day: 'numeric' })}` : choice.goal ? ', no date yet' : '')].filter(Boolean).join(' · '))),
      h('p', { class: 'pp-plans-do' }, id !== at && button('Open', 'open', () => openPlan(id)), button('Print', 'print', () => printOne(id)), button('Copy link', 'copy', (e) => copyLink(plan, name, e.target.closest('li'))), button('Delete', 'delete', () => remove(id))));
  }));
}

/** Prints a plan of the list. It has to be the open one for that; the person stays at the button. */
function printOne(id) {
  const key = `plan:${id}:print`;
  if (id !== at) { take(id); openWeeks = null; if (mine) store.save(mine, at); forgetLink(); say(''); redraw(key); focusTarget(findKey($('pp-plans'), key)); }
  if (id === at) window.print();   // otherwise another tab has deleted it
}

/** On paper: the code that opens this plan, and where the pages are that its lines name. Drawn only when the plan has changed. */
let onPaper = '';
function renderPaper(view, { sessions }) {
  const { choice } = view, link = location.origin + location.pathname + linkOf(view, { marks: false }), code = link === onPaper ? null : qrCode(link);
  if (link !== onPaper) replaceChildren($('pp-code'), code && code.length <= FINEST && [codePicture(code, 'pp-code-svg', 'QR code with the link to this plan'), h('p', {}, 'Point a phone’s camera here to open this plan.')]);
  onPaper = link;
  const used = new Set(sessions.flatMap((s) => linesOf(s.tasks, forms, aimOf(choice)).flatMap(lasting)).filter((piece) => piece.href).map((piece) => piece.href.split(/[?#]/)[0]));
  const where = PLACES.filter(([page]) => [...used].some((path) => (page ? path.startsWith(page) : of(path.slice(1, -5))))).map(([, words]) => words);
  $('pp-paper').textContent = `This plan was made at tkdflow.com/practice-plan.html.${where.length ? ` Where to find what it names: ${where.join('; ')}.` : ''}`;
}
/** More squares than this on a side, and a phone's camera has trouble with the paper: the picture is 34 mm wide, so each would have less than 0.4 mm. */
const FINEST = 77;
const PLACES = [['', 'lessons at tkdflow.com/forms.html'], ['/companions/', '“Test yourself” at tkdflow.com/companions.html (choose the form)'], ['/theory.html', 'theory questions at tkdflow.com/theory.html'], ['/words.html', 'Korean words at tkdflow.com/words.html'],
  ['/form-draw.html', 'the draw at tkdflow.com/form-draw.html'], ['/first-tournament.html', 'what to pack at tkdflow.com/first-tournament.html'], ['/belt-test.html', 'what to pack at tkdflow.com/belt-test.html']];

function renderPlan() {
  const view = got || mine, plan = planOf(view, forms), begins = practiceDays(view.choice, view.start)[0], first = plan.sessions[0]?.day, full = got && !store.free();
  shown = plan;
  replaceChildren($('pp-plan-title'), h('span', { class: 'pp-whose' }, got ? 'A plan somebody sent you: ' : 'Your plan: '), title(view));
  $('pp-sum').textContent = choiceWords(view.choice, plan.sessions.find((s) => !s.kept)?.day ?? view.start, forms).replace(/(\d) (forms?|days|minutes)/g, '$1\u00a0$2').replace(/(Taegeuk) (?=\d)/g, '$1\u00a0');
  $('pp-warm').hidden = !got; $('pp-undated').hidden = Boolean(got) || !view.choice.goal || isOver(mine, today, forms);
  $('pp-blank').hidden = Boolean(view.choice.name);
  $('pp-got').hidden = !got;
  const moved = got && began && view.choice.from !== began;   // it starts today, although the one who sent it began before
  $('pp-got-text').textContent = !got ? '' : [
    moved ? 'It starts today now. Its days are not the same as on the printed plan.' : got && began ? `It began on ${dayWords(began)}. Its days are the same as on the printed plan, unless the plan was changed later.` : !first ? '' : `It begins ${first > today ? `on ${dayWords(first)}` : 'today'}.`,
    full ? 'This browser already keeps six plans, and that is all it can keep. Delete one of them, then open the link again.' : mine ? 'It is not kept yet. If you use it, it stands beside your own plans.' : 'Press “Use this plan” to keep it in this browser and check off the days.'].filter(Boolean).join(' ');
  $('pp-got-use').hidden = Boolean(full); $('pp-got-began').hidden = !(got && began);
  $('pp-got-began').textContent = moved ? 'Back to the days as they were sent' : 'Start it today instead';
  $('pp-got-own').textContent = mine ? 'Go to my own plan' : 'Make a plan of my own';
  renderPlans(); renderPaper(view, plan);
  renderToday(view, plan); renderFit(view, plan); renderWeeks(view, plan);
  if (!view.kept.length && begins && dayText(begins) > addDays(view.start, 7)) $('pp-sum').textContent += ` · begins on ${dayWords(dayText(begins))}, twelve weeks before the day`;
  else if (!view.kept.length && view.choice.date && first > today) $('pp-sum').textContent += ` · begins on ${dayWords(first)}`;
  $('pp-change').hidden = $('pp-delete').hidden = Boolean(got);
  $('pp-another').hidden = Boolean(got) || unsaved || !$('pp-plans').hidden || store.state === 'refused' || isOver(mine, today, forms) || !store.free();
  $('pp-change').textContent = mine && isOver(mine, today, forms) ? 'Make a new plan' : 'Change the plan';
  $('pp-calendar').hidden = !plan.sessions.some((s) => !s.done && s.day >= today);
  $('pp-remind').hidden = Boolean(got) || $('pp-calendar').hidden || plan.sessions.some((s) => s.done);   // for a new plan: whoever has practiced with it knows the button
  $('pp-print').hidden = !plan.sessions.length;
  $('pp-kept').textContent = got ? '' : store.state === 'refused' || unsaved ? 'This browser does not keep your plan. The checkmarks are gone when you leave this page. Copy the link or print the plan.'
    : 'The plan and its checkmarks are kept only in this browser, which can keep six plans. Safari may delete them if you do not visit TKDflow for a week. The link holds the forms, how well you know them, the first day, the date, the days, the minutes, the name, if you gave one, and the movements you marked in “Test yourself”. It has no checkmarks. Everyone who has the link can read what it holds.';
}

/** Draws the page again without moving what somebody is looking at: the box above the list can become higher or lower. */
function redraw(key) {
  const top = () => findKey($('pp-plan'), key)?.getBoundingClientRect().top, before = top();
  keepFocus($('pp-plan'), renderPlan, { fallback: () => $('pp-today').querySelector('h3') || $('pp-plan-title') });
  const after = top();
  if (before !== undefined && after !== undefined && Math.abs(after - before) > 1) window.scrollBy?.({ top: after - before, behavior: 'instant' });
}

function keep(plan, id = at || store.free() || 1) {
  mine = plan; at = id; adding = false;
  unsaved = !store.save(plan, id);
  // Without storage the address keeps at least the choices, for a reload.
  history.replaceState(null, '', location.pathname + (unsaved ? linkOf(plan) : ''));
}
/** Another tab may have changed the plan since: its version counts, unless this one could not be stored. */
function latest() {
  if (unsaved) return true;
  const stored = store.all().find((p) => p.id === at)?.plan;
  if (!stored) return true;
  const same = stored.start === mine.start && addressOf(stored.choice) === addressOf(mine.choice);
  mine = stored;
  return same;
}
const OTHER = 'The plan was changed in another tab. This is the new one.';
function checkOff(day, on, key) {
  if (key === 'today') early = on ? day : '';
  if (latest()) keep(day < today ? setDone(mine, day, on) : setLooked(setDone(mine, day, on), day, on)); else say(OTHER);
  redraw(key);
}
function spread() {
  const same = latest();
  if (same) keep(spreadAgain(mine, today, forms));
  openWeeks = null;
  redraw('spread');
  const { next, today: now } = whereNow(shown, today);
  say(!same ? OTHER : !next && !now ? 'No practice days are left.' : mine.choice.date ? 'The rest is spread over the days that are left.' : `The plan goes on. It is four weeks long, from ${dayWords((now || next).day)}.`);
  $('pp-said').scrollIntoView?.({ block: 'start', behavior: 'instant' });   // the button is gone; what counts now is what comes today, below these words
}

/* ---------- the choices ---------- */

const emptyDraft = () => ({ forms: {}, aim: 'test', date: '', from: today, days: usualDays(today), minutes: USUAL.minutes });
/** Without a plan and without a link the form of the belt that somebody has chosen on this site stands there first. It is a guess, and says so (sayCount).
    For a belt whose form has no lesson nothing is chosen: a plan with the form before it as new would be a wrong one. */
function firstDraft(begin = emptyDraft()) {
  const id = Object.keys(begin.forms).length ? '' : createBeltStore().read()?.form;
  return id && of(id) ? { ...begin, forms: { [id]: 'new' } } : begin;
}
const boxes = (id) => [...$(id).querySelectorAll('input')];

/** Nobody has to answer: before the button stands what the plan does without an answer. */
function sayCount(ids) {
  const open = ids.filter((id) => guessed.has(id)), taken = (state) => open.filter((id) => draft.forms[id] === state).length;
  const guess = !open.length ? '' : ids.length === 1 ? ' Without an answer, the plan takes it as new.' : !taken('known') ? ' Without an answer, the plan takes a form as new.'
    : ` Without an answer, the plan takes ${taken('new') ? 'the last form as new and ' : ''}the forms before it as known.`;
  $('pp-count').textContent = ids.length ? `${ids.length === 1 ? '1 form' : `${ids.length} forms`} chosen. How well do you know ${ids.length === 1 ? 'it' : 'each one'}?${guess}` : '';
}
function renderStates() {
  const ids = forms.map((f) => f.id).filter((id) => draft.forms[id]);
  for (const id of [...guessed]) if (!ids.includes(id)) guessed.delete(id);
  sayCount(ids);
  replaceChildren($('pp-states'), ids.map((id) => h('fieldset', { class: 'pp-row pp-state' }, h('legend', {}, titleOf(of(id))),
    Object.entries(STATE_WORDS).map(([state, words]) => h('label', { class: 'pp-pick', for: `pp-${state}-${id}` },
      input({ type: 'radio', name: `pp-state-${id}`, id: `pp-${state}-${id}`, value: state }, () => { draft.forms[id] = state; guessed.delete(id); sayCount(ids); }, draft.forms[id] === state && !guessed.has(id)), h('span', {}, words))))));
  for (const box of boxes('pp-singles')) box.checked = Boolean(draft.forms[box.value]);
}
function renderAim() {
  $('pp-date-field').hidden = draft.aim === 'none'; $('pp-nodate').hidden = draft.aim !== 'none'; sayDate();
}
/** On an iPhone an empty date box shows nothing, not even day and month: until there is a day in it, words say what it is for. A date that is only half there is not an empty box. */
function sayDate() { $('pp-date-hint').hidden = draft.aim === 'none' || Boolean($('pp-date').value) || halfDate(); }
/** How many days, and which one is the first. The day to start on may not be a practice day. */
function sayDays() {
  const next = chosen(), usable = !goesOn() && isDay(next.from) && next.from >= today, first = usable && practiceDays(isDay(next.date) && next.date > next.from ? next : { ...next, aim: 'none' }, next.from)[0];
  const text = `${draft.days.length} days a week.${first ? ` The first practice is ${fromWhen(dayText(first)).replace(/^(?=[A-Z])/, 'on ')}.` : ''}`;
  if ($('pp-days-said').textContent !== text) $('pp-days-said').textContent = text;
}

/** How the list says what is chosen: this form alone, or with all before it in its style. Nothing, if the forms are another mixture. */
function asInList() {
  const ids = forms.map((f) => f.id).filter((id) => draft.forms[id]), last = of(ids[ids.length - 1]);
  if (ids.length < 2) return { id: last?.id || '', reach: 'one' };
  const style = forms.filter((f) => f.category === last.category), upTo = style.slice(0, style.indexOf(last) + 1);
  return upTo.length === ids.length && upTo.every((f) => draft.forms[f.id]) ? { id: last.id, reach: 'all' } : { id: '', reach: 'one' };
}
function fillSetup() {
  const over = mine && isOver(mine, today, forms), list = asInList(), chosen = Boolean(Object.keys(draft.forms).length) && !list.id;
  $('pp-form').value = list.id; $('pp-problem').textContent = '';
  $('pp-single').open = chosen; $('pp-replaces').hidden = !chosen; $('pp-form').setAttribute('aria-describedby', chosen ? 'pp-replaces' : '');   // here the list cannot show what is chosen, and takes its place: whoever wants to add a form needs the boxes
  for (const box of boxes('pp-reach')) box.checked = box.value === list.reach;
  for (const box of boxes('pp-aim')) box.checked = box.value === draft.aim;
  for (const box of boxes('pp-days')) box.checked = draft.days.includes(Number(box.value));
  for (const box of boxes('pp-minutes')) box.checked = Number(box.value) === draft.minutes;
  $('pp-date').value = draft.date; $('pp-date').setAttribute('min', addDays(today, 1));
  const own = ownStart(), running = goesOn();
  $('pp-from').value = own || (draft.from > today ? draft.from : today); $('pp-from').setAttribute('min', own || today); $('pp-from-field').hidden = running;
  $('pp-from-hint').hidden = !own || running; $('pp-from-hint').textContent = own ? `The plan began on ${dayWords(own, { month: 'long', day: 'numeric' })}. To begin it again from the start, choose today.` : '';
  $('pp-name').value = draft.name || '';
  $('pp-back').hidden = !mine; $('pp-make').textContent = mine && !over && !adding ? 'Change my plan' : 'Make my plan';
  $('pp-setup-title').textContent = !mine ? 'Make a plan' : adding ? 'Make another plan' : over ? 'Make a new plan' : 'Change your plan';
  $('pp-elsewhere').hidden = Boolean(mine);
  renderStates(); renderAim(); sayDays(); sayAgain();
}
/** The form of the list, alone or with all before it in its style. Those are most likely known already. */
function takeForms() {
  const form = of($('pp-form').value);
  if (!form) return;
  const style = forms.filter((f) => f.category === form.category), all = boxes('pp-reach').find((box) => box.value === 'all').checked, was = draft.forms, answered = (id) => was[id] && !guessed.has(id);
  draft.forms = Object.fromEntries((all ? style.slice(0, style.indexOf(form) + 1) : [form]).map((f) => [f.id, answered(f.id) ? was[f.id] : f === form ? 'new' : 'known']));
  guessed = new Set(Object.keys(draft.forms).filter((id) => !answered(id)));   // what somebody has answered stays, also with one more form
  renderStates();
}
function takeSchool() {
  const ids = formsUpTo(school, Number($('pp-level').value)).forms, last = formsUpTo({ levels: [school.levels[Number($('pp-level').value)]] }, 0).forms;
  draft.forms = Object.fromEntries(ids.map((id) => [id, last.includes(id) ? 'new' : 'known']));
  guessed = new Set(ids);
  renderStates(); sayAgain();
}
function offerSchool() {
  school = createPlannerStore().load().list;   // only read: this page never saves it
  const levels = school.levels.map((level, i) => [i, level.label, formsUpTo(school, i).forms.length]).filter(([, , n]) => n);
  $('pp-school').hidden = !levels.length;
  replaceChildren($('pp-level'), levels.map(([i, label, n]) => h('option', { value: String(i) }, `${label} (${n === 1 ? '1 form' : `${n} forms`})`)));
}
function chooseDay(box) {
  const day = Number(box.value), days = box.checked ? [...draft.days, day].sort((a, b) => a - b) : draft.days.filter((d) => d !== day);
  if (days.length < DAYS_A_WEEK.least || days.length > DAYS_A_WEEK.most) {   // the box goes back, and the line says why
    box.checked = !box.checked;
    $('pp-days-said').textContent = box.checked ? 'Choose at least two days.' : 'Keep one day free to rest.';
    return;
  }
  draft.days = days; ownDays = true; sayDays();
}

const PROBLEMS = { forms: ['Choose at least one form first.', 'pp-form'], date: ['This date is not complete. It needs the month, the day and all four numbers of the year. If you do not know the day yet, delete what is in the box.', 'pp-date'], past: ['This day has passed. Choose a day that is still to come.', 'pp-date'], today: ['That is today. Choose a later day, or “No date”.', 'pp-date'], far: ['That is more than a year away. Choose “No date” for now.', 'pp-date'], days: ['Choose 2 to 6 days a week.', 'pp-day-1'],
  begun: ['The first day has passed. Choose today or a later day.', 'pp-from'], late: ['That first day is more than a year away. Choose an earlier one.', 'pp-from'], order: ['The plan has to start before the day itself. Choose an earlier first day.', 'pp-from'] };
/** Are the choices those of the open plan? Not for one more plan, and not when its day has passed. */
const changing = () => Boolean(mine && !adding && !isOver(mine, today, forms));
/** Is something of the plan that is being changed done already? A first day that is still to come (a day was done early) can be changed then too. */
const begun = () => changing() && planOf(mine, forms).sessions.some((s) => s.done);
/** Then it goes on from today, and there is no first day to choose. */
const goesOn = () => begun() && mine.choice.from <= today;
/** The first day of a plan that is being changed, if it has passed and nothing is checked off: it may stay. A teacher checks off nothing, and the class goes on. */
const ownStart = () => (changing() && !begun() && firstDay(mine) < today ? firstDay(mine) : '');
/** The choices as they stand in the fields. Nobody has to give a date: a test or a tournament without one is a plan without a date that still says what it is for. */
function chosen() {
  const { name, ...rest } = draft, typed = cleanName($('pp-name').value);
  return withGoal({ ...rest, date: draft.aim === 'none' ? '' : $('pp-date').value, from: goesOn() ? firstDay(mine) : $('pp-from').value || today, ...(typed && { name: typed }) });
}
/** A date that is typed only half has no value, like an empty box. The browser knows the difference, and whoever began to type wants a plan with a date. */
const halfDate = () => draft.aim !== 'none' && Boolean($('pp-date').validity?.badInput);
/** Before the button: what happens to the days, as soon as a choice changes them and some are checked off. */
function sayAgain() {
  const next = begun() && chosen(), again = Boolean(next) && !sameDays(next, before);
  $('pp-again').hidden = !again;
  $('pp-again').textContent = !again ? '' : `Days that you checked off stay. All other days are planned again from ${fromWhen(spreadAgain(mine, today, forms, next).start)}.${whereNow(planOf(mine, forms), today).missed ? ' Did you practice on a day that is not checked? Check it off first.' : ''}`;
}
const fromWhen = (day) => (day <= today ? 'today' : day === addDays(today, 1) ? 'tomorrow' : dayWords(day));
/** Says what is missing below its field, because the page goes there and a phone shows no more than that; without a field above the buttons. */
function tellProblem(text, field) {
  const line = $('pp-problem'), place = field && $(field).closest('.pp-field, fieldset');
  if (place) place.after(line); else $('pp-make').parentNode.before(line);
  line.textContent = text;
}
function make(event) {
  event.preventDefault();
  today = localDay();
  const next = chosen(), change = changing(), rename = change && sameDays(next, before);
  const [text, field] = PROBLEMS[choiceProblem({ ...next, from: rename || goesOn() || next.from === ownStart() ? today : next.from }, today) || (halfDate() ? 'date' : '')] || [];
  tellProblem(text || '', field); sayDate();
  if (field) { $(field).focus(); return; }
  if (adding && !store.free()) { tellProblem('This browser already keeps six plans. Go back to the plan and delete one first.'); return; }
  let words = '';
  if (rename) {   // the days, the checkmarks and the first day stay exactly as they are
    const named = next.name !== before.name;
    latest();
    const { name, ...rest } = mine.choice;
    keep({ ...mine, choice: named ? { ...rest, ...(next.name && { name: next.name }) } : mine.choice });
    words = `${named ? 'The name is changed.' : 'Nothing is changed.'} The days stay as they were.`;
  } else if (change) {
    latest();
    const again = begun();
    const own = { ...mine, code: planCode(mine) };   // its calendar entries keep their marks
    keep(again ? spreadAgain(own, today, forms, next) : newPlan(next, own));
    words = `The plan is changed. ${again ? `The open days are planned again from ${fromWhen(mine.start)}. ` : ''}If others have the old link or paper, give them the new one.`;
  } else {
    keep(newPlan(next, { code: newCode() }), adding ? store.free() : undefined);
    const fresh = [...guessed].filter((id) => next.forms[id] === 'new').map((id) => shortName(of(id)));
    if (fresh.length) words = `The plan takes ${together(listed(fresh))} as new. Do you know ${fresh.length === 1 ? 'it' : 'them'} already? Press “Change the plan”.`;
  }
  guessed = new Set();
  got = null; openWeeks = null;
  show('plan');
  say(words);
}

/* ---------- which part of the page is shown ---------- */

function show(part, { focus = true } = {}) {
  $('pp-plan').hidden = part !== 'plan'; $('pp-setup').hidden = part !== 'setup'; $('pp-separate-row').hidden = true;
  if (part === 'plan') adding = false;
  document.documentElement.classList.toggle('plan-kept', part === 'plan');   // js/plan-early.js
  forgetLink(); say('');
  if (part === 'plan') renderPlan(); else fillSetup();
  if (!focus) return;
  const heading = $(part === 'plan' ? 'pp-plan-title' : 'pp-setup-title');
  focusTarget(heading); heading.scrollIntoView({ block: 'start', behavior: 'instant' });
}
/** The choices of the own plan as the fields show them, to change them. After its day they are the beginning of the next plan. */
function ownDraft() {
  const over = isOver(mine, today, forms);
  return { ...mine.choice, aim: aimOf(mine.choice), forms: over ? afterwards(mine, forms) : { ...mine.choice.forms }, date: over ? '' : mine.choice.date, days: [...mine.choice.days], from: firstDay(mine) };
}
/** A link that only names a form or a purpose, opened by somebody who has a plan: the plan stays, and a form that is not in it is offered in addition. */
function besideOwn({ choice, over }) {
  const added = over ? [] : Object.keys(choice.forms).filter((id) => !mine.choice.forms[id]);
  if (!added.length) {
    show('plan', { focus: false });
    say(over ? 'The day in the link has passed. This is your own plan.' : 'You already have a plan, and this is it. To plan for something else, press “Make another plan”.');
    return;
  }
  const alone = { ...emptyDraft(), ...choice, aim: aimOf(choice) }, room = store.free() > 0;
  draft = ownDraft(); before = withGoal(ownDraft());
  for (const id of added) draft.forms[id] = choice.forms[id];
  guessed = new Set(added.filter((id) => choice.forms[id] === 'new'));
  $('pp-over').textContent = `You already have a plan. ${listed(added.map((id) => shortName(of(id))))} ${added.length === 1 ? 'is' : 'are'} added to its forms here. Press “Change my plan” to keep that,${room ? ' “Make a separate plan” to plan it by itself,' : ''} or “Back to the plan” to leave it as it was.`;
  $('pp-over').hidden = false;
  show('setup', { focus: false });
  $('pp-separate-row').hidden = !room; separate = alone;
}
/** A link of the site names a form to learn. That says nothing about how well somebody knows it. */
const guessOf = ({ forms: named }) => new Set(Object.keys(named).filter((id) => named[id] === 'new'));
let separate = null;   // what the link asked for, without the own plan
/** The choices for one more plan. The open one stays as it is. */
function another(begin = emptyDraft()) {
  draft = begin; adding = true; ownDays = false; guessed = guessOf(begin);
  $('pp-over').hidden = true;
  show('setup');
}
function openPlan(id, options) {
  take(id); openWeeks = null;
  if (mine) store.save(mine, at);   // the plan to begin with the next time, also on “My learning”
  history.replaceState(null, '', location.pathname);
  show('plan', options);
}
function change() {
  if (mine) latest();
  adding = false;
  draft = mine ? ownDraft() : firstDraft(); before = mine && withGoal(ownDraft());
  guessed = mine ? new Set() : guessOf(draft); ownDays = Boolean(mine);
  $('pp-over').hidden = true;
  show('setup');
}
/** The choices of a plan that has no date yet, at the box for it. */
function addDate() {
  change();
  $('pp-date').focus({ preventScroll: true }); $('pp-date-field').scrollIntoView({ block: 'center', behavior: 'instant' });
}
function useGot() {
  if (!store.free() && store.state !== 'refused') { redraw(); return; }   // another tab has made the sixth plan in the meantime
  keep(got, store.free() || 1); got = null; openWeeks = null;
  show('plan');
}
function leaveGot() {
  got = null; openWeeks = null;
  history.replaceState(null, '', location.pathname);
  if (mine) show('plan'); else change();
}
function remove(id = at) {
  const kept = store.all(), one = kept.find((p) => p.id === id);
  if (!confirm(kept.length > 1 && one ? `Delete the plan “${title(one.plan)}” and its checkmarks?` : 'Delete this plan and its checkmarks?')) return;
  store.clear(id); unsaved = false;
  if (id !== at) {   // the plan that is open stays open
    renderPlan(); say('The plan is deleted.');
    focusTarget($('pp-plans').hidden ? $('pp-plan-title') : $('pp-plans-title'));
    return;
  }
  history.replaceState(null, '', location.pathname);
  take(); openWeeks = null;
  if (mine) { show('plan'); say('The plan is deleted. This is the next one.'); } else change();
}

/* ---------- link, paper, calendar ---------- */

function forgetLink() { copies += 1; $('pp-copied').textContent = ''; $('pp-copy-box').hidden = true; }
/** The line about the link stands in the row of the list where the button was pressed, or under the buttons of the open plan. */
function linkBeside(row) {
  const line = $('pp-link');
  if (row) row.append(line); else if ($('pp-tools').nextElementSibling !== line) $('pp-tools').after(line);
}
/** Copies the link of the plan that is open, or of one of the list. What is said about it stands beside the button that was pressed. */
async function copyLink(plan, name = '', row = null) {
  const url = location.origin + location.pathname + linkOf(plan);
  forgetLink(); linkBeside(row);
  const turn = copies;
  const { ok } = await copyText(url, { clipboard: navigator.clipboard });
  if (turn !== copies) return;
  $('pp-copied').textContent = ok ? `${name ? `Link to “${name}” copied` : 'Link copied'}. It opens this plan ${plan.marks ? 'with the movements you marked in “Test yourself”, but ' : ''}without your checkmarks.` : 'The link could not be copied by itself. Copy it from the box.';
  $('pp-copy-box').hidden = ok;
  if (ok) $('pp-copied').scrollIntoView?.({ block: 'nearest', behavior: 'instant' });   // on a phone it can stand just below the screen
  if (!ok) { $('pp-url').value = url; $('pp-url').focus(); $('pp-url').select?.(); }
}
function saveCalendar() {
  forgetLink(); linkBeside();
  downloadCalendar(planCalendar(shown, (got || mine).choice, forms, today), 'tkdflow-practice-plan.ics');
  $('pp-copied').textContent = 'The file has every day that is still to come. Open it to add them to your calendar. They do not change when you change the plan. If you change it and add a new file, delete the old days from your calendar first.';
}
// On paper nothing can be pressed: every week is open there.
let closed = [];
window.addEventListener('beforeprint', () => { closed = [...$('pp-weeks').querySelectorAll('details')].filter((d) => !d.open); for (const d of closed) d.open = true; });
window.addEventListener('afterprint', () => { for (const d of closed) d.open = false; closed = []; });

function listen() {
  $('pp-setup').addEventListener('submit', make);
  $('pp-form').addEventListener('change', takeForms);
  $('pp-reach').addEventListener('change', takeForms);
  $('pp-take').addEventListener('click', takeSchool);
  $('pp-singles').addEventListener('change', ({ target }) => { if (target.checked) { draft.forms[target.value] = 'new'; guessed.add(target.value); } else delete draft.forms[target.value]; renderStates(); });
  $('pp-aim').addEventListener('change', ({ target }) => { draft.aim = target.value; renderAim(); sayDays(); });
  $('pp-date').addEventListener('change', () => { sayDate(); sayDays(); });
  $('pp-from').addEventListener('change', ({ target }) => {   // the days nobody has chosen follow the first day
    if (!ownDays && !changing() && isDay(target.value)) { draft.days = usualDays(target.value); for (const box of boxes('pp-days')) box.checked = draft.days.includes(Number(box.value)); }
    sayDays();
  });
  $('pp-days').addEventListener('change', ({ target }) => chooseDay(target));
  $('pp-minutes').addEventListener('change', ({ target }) => { draft.minutes = MINUTES.find((n) => n === Number(target.value)) || USUAL.minutes; });
  $('pp-back').addEventListener('click', () => show('plan'));
  $('pp-change').addEventListener('click', change); $('pp-add-date').addEventListener('click', addDate); $('pp-delete').addEventListener('click', () => remove()); $('pp-another').addEventListener('click', () => another()); $('pp-another-list').addEventListener('click', () => another()); $('pp-separate').addEventListener('click', () => another(separate));
  $('pp-got-began').addEventListener('click', () => {   // the days of the one who sent it, or from today
    const sent = got.choice.from === began;
    got = newPlan({ ...got.choice, from: sent ? today : began }, got); openWeeks = null; redraw();
    say(sent ? 'The plan starts today now.' : 'These are the days as they were sent.');
  });
  for (const type of ['input', 'change']) $('pp-setup').addEventListener(type, sayAgain);
  $('pp-got-use').addEventListener('click', useGot); $('pp-got-own').addEventListener('click', leaveGot);
  $('pp-print').addEventListener('click', () => window.print());
  $('pp-copy').addEventListener('click', () => copyLink(got || mine)); $('pp-calendar').addEventListener('click', saveCalendar);
  // Another link opened in this tab: if only the name after the "#" differs, the browser does not load the page again by itself.
  window.addEventListener('hashchange', () => { if (new URLSearchParams(location.hash.slice(1)).has('name')) location.reload(); });
  // Another tab changed the plan. Choices that are being made here stay as they are.
  window.addEventListener('storage', (e) => {
    if (![STORAGE_KEY, MORE_KEY, null].includes(e.key) || unsaved) return;
    const had = at, kept = store.all();
    if (store.state === 'broken') return;
    take(had);
    if (!$('pp-setup').hidden) {   // a plan that came or went meanwhile is not the one that is being made here
      if (at !== had || !kept.length) adding = Boolean(mine);
      $('pp-back').hidden = !mine; sayAgain(); return;
    }
    if (at !== had) openWeeks = null;
    if (got || mine) redraw(); else { draft = firstDraft(); guessed = guessOf(draft); show('setup', { focus: false }); }
  });
  // The page was open over midnight, or comes back from the browser's memory.
  const again = () => {
    const now = localDay(), moved = now !== today; today = now;
    if ($('pp-plan').hidden) return;
    if (mine && !unsaved) mine = store.all().find((p) => p.id === at)?.plan || mine;
    if (moved) openWeeks = null;
    redraw();
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && localDay() !== today) again(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) again(); });
}

async function start() {
  try { forms = (await loadJSON('/data/forms.json', { validate: validateForms, timeoutMs: 60000 })).filter((f) => f.lessonUrl); } catch { sayLost($('pp-wait'), 'The forms did not arrive.'); return; }
  replaceChildren($('pp-singles'), ORGS.filter((o) => o.id !== 'all').map((org) => h('fieldset', { class: 'pp-ticks' }, h('legend', {}, org.label),
    forms.filter((f) => f.category === org.id).map((f) => h('label', { for: `pp-one-${f.id}` }, h('input', { type: 'checkbox', id: `pp-one-${f.id}`, value: f.id, autocomplete: 'off' }), h('span', {}, shortName(f)))))));
  offerSchool(); listen();
  const wanted = Number(new URLSearchParams(location.search).get('plan')), kept = store.all();
  take(wanted);
  if (mine && wanted) { if (at !== kept[0].id) store.save(mine, at); history.replaceState(null, '', location.pathname); }
  const asked = readAddress(location.search + location.hash, today), notes = [store.state === 'broken' && 'The plan kept in this browser cannot be read. Make a new one, and it takes its place.', asked?.over && 'The day in this link has passed. Choose a new one.'].filter(Boolean);
  draft = asked ? { ...emptyDraft(), ...asked.choice, aim: aimOf(asked.choice) } : emptyDraft();
  if (!kept.length) draft = firstDraft(draft);
  guessed = guessOf(draft);
  $('pp-over').textContent = notes.join(' '); $('pp-over').hidden = !notes.length;
  $('pp-wait').hidden = true;
  if (asked) {
    const ids = Object.keys(asked.choice.forms), same = asked.whole && kept.find(({ plan }) => keepsLink(plan, asked, today));
    if (same) {
      openPlan(same.id, { focus: false });
      const more = Object.entries(asked.marks || {}).filter(([id]) => !mine.marks?.[id]);   // marked on another device. What is marked here stays: nobody knows which is newer
      if (more.length) { keep(more.reduce((plan, [id, numbers]) => setMarks(plan, id, numbers), mine)); redraw(); }
      say(`This browser already keeps this plan. Here it is, with your checkmarks${more.length ? ' and the marked movements from the link' : ''}.`);
      return;
    }
    if (asked.whole) {
      const sent = asked.began && newPlan({ ...asked.choice, from: asked.began }, { code: linkCode(asked.choice), marks: asked.marks });
      began = sent && planOf(sent, forms).sessions[0]?.day < today ? asked.began : '';
      got = began ? sent : newPlan(asked.choice, { code: linkCode(asked.choice), marks: asked.marks });
    }
    const has = kept.find(({ plan }) => ids.length && !isOver(plan, today, forms) && ids.every((id) => plan.choice.forms[id]));   // of several plans the one with this form
    if (!got && has) take(has.id);
  }
  if (mine && asked && !got && !isOver(mine, today, forms)) { besideOwn(asked); return; }
  show(got || (mine && !asked) ? 'plan' : 'setup', { focus: false });
}
start();
followBelt();
