/* "Practice plan, day by day" (practice-plan.html): which form comes on which day. No page in this file, tested in Node.

   A choice says which forms, how well each is known, the day of the test, the days of the week and the minutes. The plan is worked out from it again
   each time, so the same choice always gives the same plan, and only the choice and what is done has to be kept.
   A day is written as 2027-02-06 and counted as a whole number: no clock and no time zone can move it. */
import { FORM_IDS } from './learning-model.js';
import { PART_STARTS } from './form-parts.js';
import { numberName } from './form-name.js';
import { cleanText } from './school-planner.js';

export const STORAGE_KEY = 'tkdflow.practicePlan.v1', MORE_KEY = 'tkdflow.practicePlan.more.v1';
/** How well somebody knows a form, as in the address: new, with gaps, known. */
export const STATES = Object.freeze(['new', 'gaps', 'known']);
export const AIMS = Object.freeze({ test: 'Belt test', tournament: 'Tournament', none: 'No date' });
/** A test or a tournament whose day nobody knows yet is kept as a plan without a date that has a goal. A page from before there were goals (a tab that is still open)
 *  takes it for a plan without a date; a test without a date would be no plan at all for it. */
const GOALS = ['test', 'tournament'];
/** What a choice is for, with or without a date. */
export const aimOf = ({ aim, goal = aim }) => goal;
/** The answers of the page as a plan keeps them: without a day the aim becomes the goal. */
export const withGoal = ({ goal, ...choice }) => (choice.aim === 'none' || choice.date ? choice : { ...choice, aim: 'none', goal: choice.aim });
export const MINUTES = Object.freeze([10, 20, 30]);
/** So many plans this browser keeps, and so many letters a name has: it has to fit on one line of paper. */
export const MOST_PLANS = 6, NAME_LENGTH = 40;
export const DAYS_A_WEEK = Object.freeze({ least: 2, most: 6 });
/** Without a date a plan is four weeks long. With one, it begins at most twelve weeks before: a longer one would not fit on two sheets. */
const WITHOUT_DATE = 28, LONGEST = 84, FARTHEST = 366;
/** So many signs of an address are read: more than a plan with all forms, a long name and half of all movements marked has. */
const LONGEST_LINK = 4000;

/* ---------- days ---------- */

const DAY = 864e5;
export const dayNumber = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY);
export const dayText = (number) => new Date(number * DAY).toISOString().slice(0, 10);
export const addDays = (day, n) => dayText(dayNumber(day) + n);
const weekday = (number) => new Date(number * DAY).getUTCDay();
/** Is it a day of the calendar? (February 30 is not.) */
export const isDay = (day) => typeof day === 'string' && /^20\d\d-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && dayText(dayNumber(day)) === day;
/** Today on the visitor's own calendar. */
export const localDay = (now = new Date()) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
export const dayWords = (day, options = { weekday: 'long', month: 'long', day: 'numeric' }) => new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/* ---------- the choice ---------- */

const sorted = (forms) => FORM_IDS.filter((id) => STATES.includes(forms[id]) && Object.hasOwn(forms, id)).map((id) => [id, forms[id]]);
const cleanDays = (days) => [...new Set((Array.isArray(days) ? days : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
const enoughDays = (days) => days.length >= DAYS_A_WEEK.least && days.length <= DAYS_A_WEEK.most;

/** What keeps a choice from becoming a plan, or ''. */
export function choiceProblem({ forms, aim, date, days, from }, today) {
  if (!sorted(forms).length) return 'forms';
  if (!enoughDays(days)) return 'days';
  const start = from === undefined ? '' : !isDay(from) || from < today ? 'begun' : dayNumber(from) - dayNumber(today) > FARTHEST ? 'late' : '';
  if (aim === 'none') return start;
  if (!isDay(date)) return 'date';
  const ahead = dayNumber(date) - dayNumber(today);
  return ahead < 0 ? 'past' : ahead === 0 ? 'today' : ahead > FARTHEST ? 'far' : start || (from >= date ? 'order' : '');
}
/** The name of a plan, from a field, a link or the storage: one short line, or '' if there is nothing to see in it. */
export const cleanName = (name) => { const text = typeof name === 'string' ? cleanText(name, NAME_LENGTH) : ''; return /[\p{L}\p{N}\p{P}\p{S}]/u.test(text) ? text : ''; };
/** A choice without a name has no field for it. */
const named = ({ name, ...choice }) => { const text = cleanName(name); return text ? { ...choice, name: text } : choice; };

/** A choice from the browser's storage, rebuilt from known values only; null if it is none. */
function readChoice(raw) {
  if (!raw || typeof raw !== 'object' || !raw.forms || typeof raw.forms !== 'object') return null;
  const forms = Object.fromEntries(sorted(raw.forms)), days = cleanDays(raw.days);
  if (!Object.keys(forms).length || !enoughDays(days) || !Object.hasOwn(AIMS, raw.aim) || !MINUTES.includes(raw.minutes) || !isDay(raw.from) || (raw.aim !== 'none' && !isDay(raw.date))) return null;
  return named({ forms, aim: raw.aim, ...(raw.aim === 'none' && GOALS.includes(raw.goal) && { goal: raw.goal }), date: raw.aim === 'none' ? '' : raw.date, days, minutes: raw.minutes, from: raw.from, name: raw.name });
}

/* ---------- the address ---------- */

/** A plan as an address: forms, date, days and minutes, and nothing about what is done. The name stands after the "#": browsers do not send that part to
 *  a server, so TKDflow never gets it. marks: the movements somebody was not sure about, "marks=taegeuk-3.1-4.14" for each form. The signs that a message can cut off at the end of a link are written as numbers. */
export function addressOf({ forms, aim, goal, date, days, minutes, from, name }, marks = null) {
  const list = sorted(forms), params = STATES.map((state) => [state, list.filter(([, s]) => s === state).map(([id]) => id).join('.')]).filter(([, ids]) => ids);
  params.push(['for', aim], ...(aim !== 'none' ? [['date', date]] : goal ? [['goal', goal]] : []), ['days', days.join('')], ['minutes', minutes], ['from', from], ...Object.entries(marks || {}).filter(([id]) => forms[id]).map(([id, numbers]) => ['marks', [id, ...runsOf(numbers).map(([a, b]) => (a === b ? a : `${a}-${b}`))].join('.')]));
  const text = cleanName(name);
  return `?${params.map(([key, value]) => `${key}=${value}`).join('&')}${text && `#name=${encodeURIComponent(text).replace(/[!'()*.~_-]/g, (sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`)}`}`;
}

/**
 * What an address asks for (what stands after the "?", and after the "#"). Anything unknown is left out.
 * @returns {{choice: object, whole: boolean, over: boolean, sent?: string, began?: string, marks?: object}|null} null: it asks for nothing. whole: a plan somebody sent; otherwise only some fields
 *   to begin with. A plan that has begun already starts today for the one who opens it; sent: the first day in the link, if it has passed;
 *   began: the same day, if the plan still goes on from it. over: its day has passed.
 */
export function readAddress(search, today) {
  const [query, hash = ''] = String(search).slice(0, LONGEST_LINK).split('#'), params = new URLSearchParams(query), forms = {};
  for (const state of STATES) for (const id of (params.get(state) || '').split('.')) if (FORM_IDS.includes(id)) forms[id] = state;
  if (!Object.keys(forms).length && !params.has('for')) return null;
  const aim = Object.hasOwn(AIMS, params.get('for') ?? '') ? params.get('for') : 'test', date = isDay(params.get('date')) && aim !== 'none' ? params.get('date') : '';
  const days = cleanDays((params.get('days') || '').split('').map(Number)), minutes = Number(params.get('minutes')), asked = params.get('from');
  const choice = named({ forms, aim, ...(aim === 'none' && GOALS.includes(params.get('goal')) && { goal: params.get('goal') }), date, name: new URLSearchParams(hash).get('name'), days: enoughDays(days) ? days : params.has('from') ? [...USUAL.days] : usualDays(today), minutes: MINUTES.includes(minutes) ? minutes : USUAL.minutes, from: isDay(asked) && asked > today && dayNumber(asked) - dayNumber(today) <= FARTHEST ? asked : today });
  if (choice.date && choice.from >= choice.date) choice.from = today;
  const problem = choiceProblem(choice, today), over = problem === 'past' || problem === 'today';
  const whole = params.has('from') && !problem, last = aim === 'none' ? addDays(today, 1 - WITHOUT_DATE) : addDays(today, -FARTHEST);
  const marks = whole ? readMarks(params.getAll('marks'), forms) : {};
  return { choice: over ? { ...choice, date: '' } : choice, whole, over, ...(Object.keys(marks).length && { marks }), ...(whole && isDay(asked) && asked < today ? { sent: asked, ...(asked >= last && { began: asked }) } : {}) };
}
/** The marked movements in a link, rebuilt from known values only. */
function readMarks(texts, forms) {
  const marks = {};
  for (const text of texts) {
    const [id, ...runs] = text.split('.');
    if (!Object.hasOwn(forms, id)) continue;
    const numbers = runs.flatMap((run) => { const [, a, b = a] = /^([1-9]\d?)(?:-([1-9]\d?))?$/.exec(run) || []; return a ? Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => Number(a) + i) : []; });
    if (numbers.length) marks[id] = [...new Set(numbers)].sort((x, y) => x - y);
  }
  return marks;
}
/** Is a plan that came with a link the one that is kept here? A plan that was kept after its first day can begin on the day it was kept, and so does the link today.
 *  sent: the first day in the link. A kept plan that began before it is an older one: its days were planned again since, and the link brings the new ones. */
export function sameChoice(kept, asked, today, sent = '') {
  const rest = (choice) => addressOf({ ...choice, from: '' });
  return rest(kept) === rest(asked) && (kept.from === asked.from || (asked.from === today && kept.from < today && kept.from >= sent));
}
/** The same for a whole plan and what readAddress says. Days that were spread again without a checkmark have a later first day, in the link too. */
export const keepsLink = (plan, { choice, sent = choice.from }, today) => sameChoice(plan.choice, choice, today, sent) || sameChoice({ ...plan.choice, from: firstDay(plan) }, { ...choice, from: sent }, today, sent);
/** Where the form begins: Monday, Wednesday, Friday and Saturday, 20 minutes. */
export const USUAL = Object.freeze({ days: Object.freeze([1, 3, 5, 6]), minutes: 20 });
/** The same four days a week, with the weekday of the first day among them: whoever begins today practices today. The day beside it goes, so that the days stay spread. */
export function usualDays(from) {
  const day = weekday(dayNumber(from)), beside = { 0: 6, 2: 1, 4: 5 }[day];
  return beside === undefined ? [...USUAL.days] : [...USUAL.days.filter((d) => d !== beside), day].sort((a, b) => a - b);
}

/* ---------- the forms ---------- */

/** The parts of a form by its movement numbers: the same as in the lesson (js/lib/form-parts.js), without having to load the lesson. */
export const partsByNumber = (id, moves) => PART_STARTS[id].map((first, i, all) => ({ n: i + 1, first, last: (all[i + 1] ?? moves + 1) - 1 }));

/* ---------- working out the plan ----------
   What a task takes, in minutes. These are estimates for a form of about a minute, done two or three times. A lesson is much slower than the form,
   so only the first whole run plays all of it, and its time comes from the lesson. Repeating means from memory, and to look up only what was forgotten. */
const TAKES = { learn: 5, join: 3, first: 0, whole: 3, self: 4, check: 5, mend: 5, detail: 4, theory: 3, words: 3, draw: 6 };
/** How long each lesson plays at normal speed, in seconds. The test compares it with data/narration/. */
export const LESSON_SECONDS = { 'taegeuk-1': 108, 'taegeuk-2': 154, 'taegeuk-3': 192, 'taegeuk-4': 177, 'taegeuk-5': 190, 'taegeuk-6': 190, 'taegeuk-7': 213, 'taegeuk-8': 225, koryo: 290, keumgang: 203, taebaek: 260, pyongwon: 188, sipjin: 250, jitae: 229,
  'chon-ji': 122, 'dan-gun': 139, 'do-san': 149, 'won-hyo': 172, 'yul-gok': 212, 'joong-gun': 197, 'songahm-1': 112, 'songahm-2': 138, 'songahm-3': 154 };
const takes = (k, f) => (k === 'first' ? Math.ceil(LESSON_SECONDS[f.id] / 60) + 1 : TAKES[k]);
/** The parts with gaps are practiced on so many days: once is not enough to learn the middle of a form again. */
const MENDS = 3;
/** Days until a form comes again: after the last new part, after the first whole run, after the second … */
const GAPS = [1, 3, 7, 14, 21];
const WORDS = { wt: ['counting', 'commands', 'dojang-words'], itf: ['counting', 'commands', 'tenets'] };
const MOST_LINES = 5;
/** Tasks that several forms share on one line. */
const TOGETHER = ['first', 'whole', 'self', 'check', 'mend'];
/** So many new parts on one day, for the minutes somebody has: more would not stay, also with half an hour. */
const MOST_NEW = { 10: 1, 20: 2, 30: 2 };
/** After so many days a form may come back early, on a day that would otherwise have no form at all. */
const RESTED = 2;

/** The practice days as numbers: the chosen days of the week, and always the day before the test. */
export function practiceDays({ aim, date, days }, start) {
  const first = aim === 'none' ? dayNumber(start) : Math.max(dayNumber(start), dayNumber(date) - LONGEST), last = aim === 'none' ? first + WITHOUT_DATE - 1 : dayNumber(date) - 1, out = [];
  for (let day = first; day <= last; day++) if (days.includes(weekday(day)) || (aim !== 'none' && day === last)) out.push(day);
  return out;
}

/** How many practice days at the end bring nothing new: a sixth of them, at least the trial run and the day before. */
const quietDays = (count) => (count < 3 ? 1 : Math.min(6, Math.max(2, Math.round(count / 6))));

/** Where each form stands after what is done already. apart: a part that was done after a missed one counts (see spreadAgain). */
function standing(entries, parts, orgs, kept, begin, apart) {
  const states = entries.map(([id, state], place) => ({ id, state, place, org: orgs[id], parts: parts[id].length, learned: state === 'new' ? 0 : parts[id].length, ahead: apart ? new Set() : null, steps: state === 'gaps' ? 0 : 2, mends: 0, mended: null, runs: 0, seen: null, due: begin, details: 0, theory: false }));
  for (const { d, t } of kept) for (const task of t) for (const id of task.f) { const f = states.find((s) => s.id === id); if (f) carryOut(f, task, dayNumber(d)); }
  return states;
}
/** A form after one task on a day. */
function carryOut(f, { k, p }, day) {
  if (k === 'theory') { f.theory = true; return; }
  if (k === 'detail') { f.details++; return; }
  if (k === 'draw') return;
  f.seen = day;
  if (k === 'learn') {   // a part after a missed one does not count for the missed one, which comes again. Then they are joined
    if (p <= f.learned + 1) f.learned = Math.max(f.learned, Math.min(p, f.parts)); else f.ahead?.add(p);
    while (f.ahead?.delete(f.learned + 1)) f.learned++;
    f.due = day + 1;
  }
  else if (k === 'join') f.due = day + 1;
  else if (k === 'check') { f.steps = Math.max(f.steps, 1); f.due = day + 1; }
  else if (k === 'mend') { if (f.steps < 2) f.due = day + 1; f.steps = 2; f.mends++; f.mended = day; }   // later times do not move the whole form to another day
  else if (complete(f)) { f.runs++; f.due = day + GAPS[Math.min(f.runs, GAPS.length - 1)]; }
}
const complete = (f) => f.learned === f.parts;
/** The next thing to do with a form that is not about a new part. */
function nextFor(f) {
  if (!complete(f)) return f.learned ? 'join' : null;
  if (f.state === 'gaps' && f.steps < 2) return f.steps ? 'mend' : 'check';
  if (f.state === 'new' && !f.runs) return 'first';
  return f.runs % 2 ? 'self' : 'whole';   // from memory, and the next time with "Test yourself"
}

/** One way through all days for these forms. `late`: a new form that is done as a whole for the first time on the day before the test. */
function run(entries, { parts, orgs, kept, days, minutes, dated, aim, apart }) {
  let late = null;
  const forms = standing(entries, parts, orgs, kept, days[0], apart), quiet = days.length - quietDays(days.length), said = new Map();
  for (const { t } of kept) for (const { k, w } of t) if (k === 'words') said.set(w, (said.get(w) || 0) + 1);
  const sessions = days.map((day, i) => {
    const tasks = [], last = i === days.length - 1, easy = dated && last, trial = !easy && days.length > 2 && i === days.length - (dated ? 2 : 1);
    let left = minutes;
    /** Puts a task on the day, together with the same task for another form. */
    const add = (k, f, more = {}) => {
      const task = { k, f: f ? [f.id] : [], ...more }, same = TOGETHER.includes(k) && tasks.find((t) => t.k === k);
      if (same) { same.f.push(f.id); same.m += takes(k, f); } else tasks.push({ ...task, m: takes(k, f) });
      left -= takes(k, f);
      if (f) carryOut(f, task, day);
    };
    const room = (k, f) => left >= takes(k, f) && (tasks.length < MOST_LINES || (TOGETHER.includes(k) && tasks.some((t) => t.k === k)));
    const ready = forms.filter(complete), joins = forms.filter((f) => !complete(f) && f.learned);
    const repeat = (f) => { const k = nextFor(f); if (k && room(k, f)) add(k, f, k === 'join' ? { p: f.learned } : {}); };
    const longestAgo = (list) => [...list].sort((a, b) => (a.seen ?? -1) - (b.seen ?? -1) || a.place - b.place);
    /** The parts with gaps once more, on another day than the last time. This goes before everything that only fills the time. */
    const mendAgain = () => { for (const f of forms.filter((x) => x.state === 'gaps' && x.steps > 1 && x.mends < MENDS && x.mended !== day)) if (room('mend')) add('mend', f); };
    /** One part looked at closely, of the form that had the fewest. */
    const close = () => { const f = forms.filter((x) => complete(x) && x.steps > 1).sort((a, b) => a.details - b.details || a.place - b.place)[0]; if (f && room('detail')) add('detail', f, { p: f.details % f.parts + 1 }); };

    if (easy || trial) {
      // A form that is only known in parts comes first: nobody should do it as a whole for the first time in front of others.
      const apart = ready.filter((f) => nextFor(f) === 'first');
      (ready.length ? apart : joins).forEach(repeat);
      const able = ready.filter((f) => !apart.includes(f) || f.runs), fresh = able.filter((f) => f.state === 'new'), fits = (list, most) => list.length > 0 && list.length <= most && list.length * TAKES.whole <= left;
      const show = (k, list) => { tasks.push({ k, f: list.map((f) => f.id), m: list.length * TAKES.whole }); list.forEach((f) => carryOut(f, { k: 'whole' }, day)); };
      if (easy && apart.length) late = apart[0].id;
      else if (easy && ready.length) { const calm = [able, fresh].find((list) => fits(list, 2)); if (calm) show('easy', calm); else tasks.push({ k: 'easy', f: [], m: TAKES.whole * 2 }); }
      else if (fits(able, 3)) show('trial', able);
      else if (able.length && left >= TAKES.draw) { tasks.push({ k: 'draw', f: able.filter((f) => f.seen !== null).map((f) => f.id), m: TAKES.draw });   // only forms that were practiced
        left -= TAKES.draw; for (const f of longestAgo(able)) if (f.seen !== day && room('whole')) add('whole', f); }
      else if (fits(fresh, 3)) show('trial', fresh);
      return { day, tasks };
    }
    if (i >= quiet) {   // nothing new: what was started, then every form that waited longest
      joins.forEach(repeat);
      for (const f of longestAgo(ready)) repeat(f);
      mendAgain(); close();
      return { day, tasks };
    }

    const open = () => forms.find((f) => !complete(f)), missing = forms.reduce((n, f) => n + f.parts - f.learned - (f.ahead?.size || 0), 0);
    const fresh = Math.min(missing, MOST_NEW[minutes], Math.max(minutes === 30 ? 2 : 1, Math.ceil(missing / (quiet - i))));
    joins.forEach(repeat);
    const held = Math.min(left, fresh * TAKES.learn);   // new parts keep their room beside what is due
    left -= held;
    for (const f of [...ready].filter((f) => f.due <= day).sort((a, b) => a.due - b.due || a.place - b.place)) repeat(f);
    left += held;
    for (let n = 0; n < fresh && left >= TAKES.learn && open(); n++) { const f = open(); add('learn', f, { p: f.learned + 1 }); }
    mendAgain();
    if (!tasks.length) { const f = longestAgo(ready.filter((x) => x.seen <= day - RESTED)).sort((a, b) => a.due - b.due)[0]; if (f) repeat(f); }
    // What is left of the time: one part looked at closely, the words and the questions. Which comes first changes from day to day.
    const theory = () => { const f = aim !== 'tournament' && forms.find((x) => !x.theory && WORDS[x.org] && x.seen !== null); if (f && room('theory')) add('theory', f); };
    const words = () => {
      const groups = [...new Set(forms.map((f) => f.org))].filter((org) => WORDS[org]).flatMap((org) => (aim === 'tournament' ? ['commands'] : WORDS[org]).map((group) => `${org}:${group}`));
      const next = groups.sort((a, b) => (said.get(a) || 0) - (said.get(b) || 0))[0];
      if (next && room('words') && (said.get(next) || 0) < 3) { said.set(next, (said.get(next) || 0) + 1); add('words', null, { w: next }); }
    };
    const fill = [close, theory, words];
    for (let n = 0; n < 3; n++) fill[(i + n) % 3]();
    close();
    return { day, tasks };
  });
  return { sessions: sessions.filter((s) => s.tasks.length), forms, late };
}

/**
 * The plan for a choice.
 * @param {object} choice
 * @param {{start?: string, kept?: {d: string, t: object[]}[], forms: {id: string, moves: number, category: string}[]}} options start: from this day on (after days were
 *   missed); kept: what was done before it; apart: see spreadAgain
 * @returns {{sessions: {day: string, tasks: object[], minutes: number}[], left: string[], partly: {id: string, to: number}|null, late: string|null}}
 *   left: forms for which there is no time; partly: the one new form of which only the first parts fit; late: the new form that comes together only on the last day
 */
export function workOut(choice, { start = choice.from, kept = [], apart = false, forms }) {
  const all = sorted(choice.forms), of = new Map(forms.map((f) => [f.id, f])), days = practiceDays(choice, start);
  if (!days.length) return { sessions: [], left: [], partly: null, late: null };
  const from = { parts: Object.fromEntries(all.map(([id]) => [id, partsByNumber(id, of.get(id).moves)])), orgs: Object.fromEntries(all.map(([id]) => [id, of.get(id).category])), kept, days, minutes: choice.minutes, dated: choice.aim !== 'none', aim: aimOf(choice), apart };
  /* A form that cannot be learned to its end helps nobody at a test, and takes the time from the others. So the last new form waits until all
     the rest fits. The only new form stays, as far as it goes, if nothing else suffers. */
  let taken = all, result;
  for (;;) {
    result = run(taken, from);
    const fresh = taken.filter(([, state]) => state === 'new'), open = result.forms.filter((f) => !f.runs);
    if (!open.length || !fresh.length) break;
    if (fresh.length === 1 && open.length === 1 && open[0].id === fresh[0][0] && open[0].learned) break;
    const out = fresh[fresh.length - 1][0];
    taken = taken.filter(([id]) => id !== out);
    if (!taken.length) return { sessions: [], left: all.map(([id]) => id), partly: null, late: null };
  }
  const half = result.forms.find((f) => !complete(f)), seen = new Set(result.forms.filter((f) => f === half || (complete(f) && f.seen !== null)).map((f) => f.id));
  return {
    sessions: result.sessions.map(({ day, tasks }) => ({ day: dayText(day), tasks, minutes: tasks.reduce((n, t) => n + t.m, 0) })),
    left: all.map(([id]) => id).filter((id) => !seen.has(id)),
    partly: half ? { id: half.id, to: half.learned } : null,
    late: result.late,
  };
}

/* ---------- a plan that is being carried out: { choice, start, kept, done, code, marks, looked, apart } ---------- */

/** code: stands for the plan in calendar files and stays when the plan is changed. A plan from before there were several has none. */
export const newPlan = (choice, { code, marks, looked } = {}) => ({ choice, start: choice.from, kept: [], done: [], ...(code && { code }), ...(marks && { marks }), ...(marks && looked && { looked }) });
export const newCode = () => Math.random().toString(36).slice(2, 8);
/** A short code for what something is made of: the same gives the same one. */
export function codeOf(what) {
  let code = 5381;
  for (const letter of JSON.stringify(what)) code = (code * 33 + letter.codePointAt(0)) % 4294967296;
  return code.toString(36);
}
/** The code of a plan that is only shown from a link: the same link gives the same one, also when the first day has passed and the plan begins today. */
export const linkCode = ({ forms, aim, date, name = '' }) => codeOf([sorted(forms), aim, date, name]);
/** The code of a kept plan. One from before plans had a code gets the one that its calendar entries had then, and keeps it when it is changed. */
export const planCode = ({ code, choice }) => code || codeOf([Object.entries(choice.forms).sort(), choice.aim, choice.date, choice.from]);

/** The first day of a plan as it stands now: after nothing was done and the days were spread again, the day from which they were. */
export const firstDay = (plan) => (plan.kept.length ? plan.choice.from : plan.start);
/** The address that gives somebody else the days of this plan, and the movements marked in it. Not on paper (marks: false): the code there has to stay small enough
 *  for a phone's camera, and the paper is used longer than the marks. */
export const linkOf = (plan, { marks = true } = {}) => addressOf({ ...plan.choice, from: firstDay(plan) }, marks ? plan.marks : null);
/** Do two choices give the same days? Everything but the name counts. */
export const sameDays = (a, b) => addressOf({ ...a, name: '' }) === addressOf({ ...b, name: '' });

/** Everything the page shows: what was done before the days were spread again, then the days as they are now. */
export function planOf(plan, forms) {
  const now = workOut(plan.choice, { start: plan.start, kept: plan.kept, apart: plan.apart, forms }), first = dayNumber(plan.kept[0]?.d ?? now.sessions[0]?.day ?? plan.start);
  const week = (day) => Math.floor((dayNumber(day) - first) / 7) + 1;
  return { ...now, code: plan.code, sessions: [
    ...plan.kept.map(({ d, t }) => ({ day: d, tasks: t, minutes: t.reduce((n, x) => n + x.m, 0), done: true, kept: true, week: week(d) })),
    ...now.sessions.map((s) => ({ ...s, done: plan.done.includes(s.day), kept: false, week: week(s.day) })),
  ] };
}

/** What is due: today's practice, the next one, and how many days were missed. */
export function whereNow({ sessions }, today) {
  const open = sessions.filter((s) => !s.done);
  return { today: sessions.find((s) => !s.kept && s.day === today) || null, next: open.find((s) => s.day > today) || null, missed: open.filter((s) => s.day < today).length };
}
/** How a kept plan stands today. kind: 'today' (open), 'done', 'next' or 'over'. */
function standsAt(plan, forms, today) {
  const now = whereNow(planOf(plan, forms), today);
  if (isOver(plan, today, forms) || !(now.today || now.next)) return { kind: 'over', words: 'over' };
  if (!now.today) return { kind: 'next', day: now.next.day, words: `next on ${dayWords(now.next.day, { weekday: 'short', month: 'short', day: 'numeric' })}` };
  return now.today.done ? { kind: 'done', words: 'done for today' } : { kind: 'today', minutes: now.today.minutes, words: `today, about ${now.today.minutes} minutes` };
}
/** The same in a few words, for the list of plans: "today, about 18 minutes", "done for today", "next on Mon, Dec 28", "over". */
export const standWords = (plan, forms, today) => standsAt(plan, forms, today).words;
/** One line about the only plan, for the home page: what comes next. */
export function nextWords(plan, forms, today) {
  const { kind, words } = standsAt(plan, forms, today);
  return kind === 'over' ? 'My practice plan is over: make the next one' : `My practice plan: ${words}`;
}
/**
 * The same line for all plans of a browser: one that is still open today counts more than one that is done.
 * @returns {{before: string, name: string, after: string, id: number}} name: may be cut if the line is too long; id: the plan that the line is about, or 0
 */
export function homeLine(plans, forms, today) {
  const line = (before, name = '', after = '', id = 0) => ({ before, name, after, id });
  if (plans.length === 1) return line(nextWords(plans[0].plan, forms, today));
  const all = plans.map(({ id, plan }) => ({ id, plan, ...standsAt(plan, forms, today) })), open = all.filter((p) => p.kind === 'today');
  if (open.length === 1) return line('Practice today: ', open[0].plan.choice.name || shortName(forms.find((f) => f.id === leading(open[0].plan.choice)[0])), `, about ${open[0].minutes} minutes`, open[0].id);
  if (open.length) return line(`Practice today: ${open.length} plans, about ${open.reduce((n, p) => n + p.minutes, 0)} minutes`);
  const [first] = all.filter((p) => p.kind === 'done').concat(all.filter((p) => p.kind === 'next').sort((a, b) => (a.day < b.day ? -1 : 1)));
  return line(first ? `My practice plans: ${first.words}` : 'My practice plans are over: make a new one');
}

export const setDone = (plan, day, on) => ({ ...plan, done: on ? [...new Set([...plan.done, day])].sort() : plan.done.filter((d) => d !== day) });

/** The rest spread again from today on, also for a changed choice. What is done stays done: a day that was checked before its date counts as today.
 *  apart: a part that was done after a missed one is not learned again. Plans that were spread before this rule do not have it: their open days, and the
 *  checkmarks on them, belong to the days as they were worked out then. */
export function spreadAgain(plan, today, forms, choice = plan.choice) {
  const done = planOf(plan, forms).sessions.filter((s) => s.done).map((s) => ({ d: s.day > today ? today : s.day, t: s.tasks })).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const next = done.some((s) => s.d === today) ? addDays(today, 1) : today, start = choice.from > next ? choice.from : next;   // a first day that is still to come stays
  return { ...newPlan(choice, plan), start, kept: done, ...(done.length && { apart: true }) };
}

/** Is there nothing left to do in it? The day has come, or, without a date, every day is checked off. What comes next is a new plan, without the old days. */
export const isOver = (plan, today, forms) => (plan.choice.aim === 'none' ? planOf(plan, forms).sessions.every((s) => s.done) : plan.choice.date <= today);

/** The forms of a plan that is over, for the next one: what was learned or mended in it, and then done as a whole, is known now. */
export function afterwards(plan, forms) {
  const entries = sorted(plan.choice.forms), of = new Map(forms.map((f) => [f.id, f])), done = planOf(plan, forms).sessions.filter((s) => s.done).map((s) => ({ d: s.day, t: s.tasks }));
  const parts = Object.fromEntries(entries.map(([id]) => [id, partsByNumber(id, of.get(id).moves)]));
  return Object.fromEntries(standing(entries, parts, {}, done, 0, true).map((f) => [f.id, f.runs && f.steps > 1 ? 'known' : f.state]));
}

/** The movements somebody was not sure about in "Test yourself", kept with the plan until the next test of that form. */
export function setMarks(plan, id, numbers) {
  const { marks = {}, looked = {}, ...rest } = plan, { [id]: old, ...others } = marks, { [id]: day, ...days } = looked, list = [...new Set(numbers)].sort((a, b) => a - b), next = list.length ? { ...others, [id]: list } : others;
  return Object.keys(next).length ? { ...rest, marks: next, ...(Object.keys(days).length && { looked: days }) } : rest;
}
/** New marks stand at the top of the next practice, whatever it has, until that day is checked off (looked: on which day that was). Taking the checkmark back brings them back. */
export function setLooked(plan, day, on) {
  if (!plan.marks) return plan;
  const { looked = {}, ...rest } = plan, days = Object.fromEntries(Object.keys(plan.marks).map((id) => [id, looked[id] || (on ? day : '')]).filter(([, d]) => d && (on || d !== day)));
  return Object.keys(days).length ? { ...rest, looked: days } : rest;
}
/** The forms whose marked movements stand at the top of this day. A line of the day may name them already, and the short, easy day before the test brings nothing more. */
export function topMarks({ marks = {}, looked = {} }, { day, tasks, done }) {
  if (tasks.some((t) => t.k === 'easy')) return [];
  const named = tasks.filter((t) => t.k === 'mend').flatMap((t) => t.f);
  return Object.keys(marks).filter((id) => !named.includes(id) && (done ? looked[id] === day : !looked[id]));
}

/** Does the next day that is still open name the marked movements of this form? On the easy day before the test it does not. */
export function namesMarks(plan, id, today, forms) {
  const next = plan.marks?.[id] && planOf(plan, forms).sessions.find((s) => !s.done && s.day >= today);
  return Boolean(next) && !next.tasks.some((t) => t.k === 'easy');
}

/* ---------- storage ---------- */

const KINDS = [...Object.keys(TAKES), 'trial', 'easy'], WORD_GROUPS = Object.entries(WORDS).flatMap(([org, groups]) => groups.map((group) => `${org}:${group}`));
/** A task that was done, rebuilt from known values only. */
function readTask(raw) {
  if (!raw || !KINDS.includes(raw.k) || !Array.isArray(raw.f) || !Number.isInteger(raw.m) || raw.m < 1 || raw.m > 30) return null;
  const task = { k: raw.k, f: raw.f.filter((id) => FORM_IDS.includes(id)), m: raw.m };
  if (['learn', 'join', 'detail'].includes(raw.k)) { if (task.f.length !== 1 || !Number.isInteger(raw.p) || raw.p < 1 || raw.p > PART_STARTS[task.f[0]].length) return null; task.p = raw.p; }
  if (raw.k === 'words') { if (!WORD_GROUPS.includes(raw.w)) return null; task.w = raw.w; }
  return ['words', 'easy'].includes(raw.k) || task.f.length ? task : null;
}
/** A plan from the storage, rebuilt from known values only; null if it is none. */
function readOne(raw) {
  const choice = readChoice(raw?.choice);
  if (!choice || !isDay(raw.start) || !Array.isArray(raw.kept) || !Array.isArray(raw.done)) return null;
  const kept = raw.kept.slice(0, 400).filter((s) => isDay(s?.d) && Array.isArray(s.t)).map((s) => ({ d: s.d, t: s.t.map(readTask).filter(Boolean) })).filter((s) => s.t.length);
  const plan = { ...newPlan(choice, { code: typeof raw.code === 'string' && /^[a-z\d]{1,8}$/.test(raw.code) && raw.code }), start: raw.start, kept, done: [...new Set(raw.done.filter(isDay))].sort(), ...(raw.apart === true && { apart: true }) };
  const marks = raw.marks && typeof raw.marks === 'object' ? Object.keys(choice.forms).filter((id) => Object.hasOwn(raw.marks, id) && Array.isArray(raw.marks[id])) : [];
  const read = marks.reduce((p, id) => setMarks(p, id, raw.marks[id].filter((n) => Number.isInteger(n) && n > 0 && n < 100)), plan);
  const looked = Object.fromEntries(Object.keys(read.marks || {}).filter((id) => isDay(raw.looked?.[id])).map((id) => [id, raw.looked[id]]));
  return Object.keys(looked).length ? { ...read, looked } : read;
}
const IDS = Array.from({ length: MOST_PLANS }, (_, i) => i + 1);
/** All plans of a browser, the one that was open last first: [{ id, plan }]. That one stands alone under the name from the time when there could be only one:
 *  a tab that is still open from then reads and writes it there, without a number, and knows nothing of the others. They stand under MORE_KEY. */
export function readPlans(text, others = null) {
  const parse = (json) => { try { const raw = JSON.parse(json); return raw?.version === 1 ? raw : null; } catch { return null; } }, more = parse(others)?.more, plans = [];
  for (const raw of [parse(text), ...(Array.isArray(more) ? more : [])]) {
    const plan = readOne(raw), id = IDS.includes(raw?.id) ? raw.id : 0;
    if (plan && !(id && plans.some((p) => p.id === id))) plans.push({ id, plan });   // the same number twice: another tab is just writing, and the first is the new one
  }
  for (const one of plans) one.id = one.id || IDS.find((id) => !plans.some((p) => p.id === id)) || 0;
  return plans.filter((p) => p.id);
}
export const readPlan = (text) => readPlans(text)[0]?.plan || null;

/** The plans of this browser. state: 'ok', 'refused' (nothing can be kept) or 'broken' (what stands there cannot be read; it stays until a new plan replaces it).
 *  Every change reads all plans again first, so that two tabs with two plans do not undo each other. */
export function createPlanStore(source = () => globalThis.localStorage) {
  let state = 'ok';
  const all = () => {
    let kept = [];
    try { kept = [STORAGE_KEY, MORE_KEY].map((key) => source().getItem(key)); } catch { state = 'refused'; return []; }
    const plans = readPlans(...kept);
    state = !plans.length && kept.some((text) => text !== null) ? 'broken' : 'ok';
    return plans;
  };
  const write = (plans) => {
    const [first, ...more] = plans.map(({ id, plan }) => ({ id, ...plan })), text = (value) => value && JSON.stringify({ version: 1, ...value });
    const put = (key, value) => { if (value) source().setItem(key, value); else source().removeItem(key); };
    let before = null;
    try {
      before = source().getItem(MORE_KEY);
      put(MORE_KEY, text(more.length && { more })); put(STORAGE_KEY, text(first));
      state = 'ok'; return true;
    } catch {
      try { put(MORE_KEY, before); } catch { /* it is as it was */ }
      state = 'refused'; return false;
    }
  };
  return {
    get state() { return state; },
    all,
    /** The plan that was open last. */
    load: () => all()[0]?.plan || null,
    /** A number for one more plan, or 0 if there are as many as fit. */
    free() { const taken = all().map((p) => p.id); return IDS.find((id) => !taken.includes(id)) || 0; },
    /** Keeps a plan under its number, or in the place of the one that was open last. It is the open one now. */
    save(plan, id) { const plans = all(), at = id || plans[0]?.id || 1; return write([{ id: at, plan }, ...plans.filter((p) => p.id !== at)]); },
    /** Takes out one plan, or all. */
    clear: (id) => write(id ? all().filter((p) => p.id !== id) : []),
  };
}

/* ---------- words ---------- */

/** "Taegeuk 4" for Taegeuk Sa Jang, as the lessons' numbers are known; other forms have only their name. */
export const shortName = (form) => numberName(form.id) || form.name;
export const listed = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`);
/** The form that stands for a plan: of several the one to learn, then one with gaps, then the last. */
const leading = ({ forms }) => { const list = sorted(forms); return list.find(([, s]) => s === 'new') || list.find(([, s]) => s === 'gaps') || list[list.length - 1]; };
/** What a plan is called without a name: "Taegeuk 2, new", "Taegeuk 4, with Taegeuk 1 to 3", "Koryo, with 8 more forms". */
export function formsTitle(choice, forms) {
  const [id, state] = leading(choice), nameOf = (one) => shortName(forms.find((f) => f.id === one)), name = nameOf(id), others = sorted(choice.forms).map(([one]) => one).filter((one) => one !== id);
  if (!others.length) return name + { new: ', new', gaps: ', with gaps', known: '' }[state];
  const [series, ...rest] = [id, ...others].map((one) => /^(.+) (\d+)$/.exec(nameOf(one)) || []), numbers = rest.map(([, , n]) => Number(n));
  const row = series[1] && rest.every(([, kind]) => kind === series[1]) && numbers.every((n, i) => !i || n === numbers[i - 1] + 1);
  return `${name}, with ${row ? `${series[1]} ${numbersInWords(numbers)}` : others.length === 1 ? '1 more form' : `${others.length} more forms`}`;
}
export const planTitle = (choice, forms) => choice.name || formsTitle(choice, forms);
/** Numbers that follow each other, as [first, last]. */
function runsOf(numbers) {
  const runs = [];
  for (const n of numbers) { const run = runs[runs.length - 1]; if (run && run[1] === n - 1) run[1] = n; else runs.push([n, n]); }
  return runs;
}
/** "1 to 3, 7, and 9" */
export function numbersInWords(numbers) {
  return listed(runsOf(numbers).flatMap(([a, b]) => (a === b ? [String(a)] : b === a + 1 ? [String(a), String(b)] : [`${a} to ${b}`])));
}
const movements = (numbers) => `${numbers.length === 1 ? 'movement' : 'movements'} ${numbersInWords(numbers)}`;
/** The marked movements of a form, each with its part of the lesson: "Taegeuk 3, part 1 (movements 1, 2, and 4), part 3 (movement 14)". */
function markedParts(form, numbers) {
  const parts = partsByNumber(form.id, form.moves).map((part) => [part.n, numbers.filter((n) => n >= part.first && n <= part.last)]).filter(([, own]) => own.length);
  return parts.flatMap(([n, own], i) => [...(i ? [', '] : []), { href: `/${form.id}.html?part=${n}#player`, text: i ? `part ${n}` : `${shortName(form)}, part ${n}` }, ` (${movements(own)})`]);
}
/** The line at the top of a day (topMarks): the marked movements of these forms, or null if there are none that the forms have. */
export function topLine(ids, marks, forms) {
  const own = ids.map((id) => [forms.find((f) => f.id === id), marks[id]]).map(([form, numbers]) => [form, numbers.filter((n) => n <= form.moves)]).filter(([, numbers]) => numbers.length);
  return own.length ? ['Begin with what you were not sure about, about 5 minutes more: ', ...own.flatMap(([form, numbers], i) => [...(i ? ['; '] : []), ...markedParts(form, numbers)])] : null;
}
const GROUP_WORDS = { counting: 'counting', commands: 'the commands', 'dojang-words': 'the words of the dojang', tenets: 'the tenets' };

/** The day before: where the list of things to bring is. */
const PACK = { tournament: '/first-tournament.html#ft-s4', test: '/belt-test.html#bt-s4' };

/** A task in words, as pieces: a text, a link { href, text }, or an explanation { text } that a long plan leaves out on paper.
 *  A link { onScreen, href, text } stands on the page only, with the words before it: not on paper, in the calendar or on My learning (lasting).
 *  marks: the movements somebody was not sure about, by form; without them the plan is not kept in this browser. */
export function taskWords({ k, f, p, w }, forms, aim = 'test', marks = null) {
  const of = (id) => forms.find((x) => x.id === id), form = f.length ? of(f[0]) : null, name = form && shortName(form);
  const links = (href) => f.flatMap((id, i) => [...(i ? [', '] : []), { href: href(id), text: shortName(of(id)) }]), lesson = (id) => `/${id}.html?pose=1#player`, text = (id) => `/companions/${id}.html#test`;
  const notSure = (before) => f.filter((id) => unsure(id).length).map((id, i) => `${i ? '; ' : `${before}Not sure last time: `}${shortName(of(id))}, ${movements(unsure(id))}`);
  const unsure = (id) => (marks?.[id] || []).filter((n) => n <= of(id).moves), pack = PACK[aim] ? ['Then ', { href: PACK[aim], text: 'pack your things' }, ' and rest.'] : ['Then pack your things and rest.'];
  const like = aim === 'tournament' ? 'like the tournament' : aim === 'test' ? 'like a test' : 'like at a test';
  switch (k) {
    case 'learn': { const part = partsByNumber(form.id, form.moves)[p - 1]; return ['Learn ', { href: `/${form.id}.html?part=${p}#player`, text: `${name}, part ${p}` }, ` (movements ${part.first} to ${part.last})`]; }
    case 'join': return ['Repeat from memory', { text: ', then look up only what you forgot' }, ': ', p === 1 ? { href: `/${form.id}.html?part=1#player`, text: `${name}, part 1` } : { href: `/${form.id}.html?moves=1-${partsByNumber(form.id, form.moves)[p - 1].last}#player`, text: `${name}, parts 1 ${p === 2 ? 'and' : 'to'} ${p} together` },
      { onScreen: '. Practice the order: ', href: `/next-move.html?form=${form.id}&part=${p}`, text: 'What comes next?' }];
    case 'first': return ['First time the whole form, with the lesson and then without it: ', ...links(lesson)];
    case 'whole': return ['Whole form from memory', { text: ', then look up only what you forgot' }, ': ', ...links(lesson), ...notSure('. ')];
    case 'self': return ['“Test yourself”, movement by movement: ', ...links(text)];
    case 'check': return ['Find the gaps with “Test yourself”', { text: '. Mark every movement you are not sure about, and write down its number' + (marks ? ', or press “Keep for my practice plan” below the list' : '') }, ': ', ...links(text)];
    case 'mend': return f.length === 1 && unsure(f[0]).length ? ['Practice what you were not sure about: ', ...markedParts(form, unsure(f[0]))] : ['Practice the parts that had gaps', { text: '. Find them by the numbers you wrote down, under “Practice” in the lesson' }, ': ', ...links((id) => `/${id}.html#player`)];
    case 'detail': return ['Slowly, with clean stances: ', { href: `/${form.id}.html?part=${p}#player`, text: `${name}, part ${p}` }];
    case 'theory': return ['Answer the ', { href: `/theory.html?org=${form.category}&form=${form.id}`, text: `theory questions for ${name}` }];
    case 'words': { const [org, group] = w.split(':'); return ['Practice the Korean words: ', { href: `/words.html?group=${group}&org=${org}`, text: GROUP_WORDS[group] }]; }
    case 'trial': return [`Trial run, ${like}: `, ...links(lesson), f.length > 1 ? '. One after the other, in front of someone. If you slip, go on.' : '. Once, in front of someone. If you slip, go on.', ...notSure(' ')];
    case 'draw': return [`Trial run, ${like}: `, { href: `/form-draw.html?list=own&forms=${f.join('.')}&n=2`, text: 'let the page draw two of your forms' }, '. Do them in front of someone. If you slip, go on.'];
    case 'easy': return f.length ? ['Short and easy: ', ...links(lesson), '. Once, calmly. ', ...pack] : ['Short and easy: one or two forms that you choose, once, calmly. ', ...pack];
    default: return [];
  }
}
/** The lines of a day. Parts that are looked at closely share one line, wherever they stand. A form with marked movements has a line of its own. */
export function linesOf(tasks, forms, aim, marks) {
  const lines = [], close = [], apart = (task) => (task.k === 'mend' && marks ? [...task.f.filter((id) => marks[id]).map((id) => [id]), task.f.filter((id) => !marks[id])].filter((f) => f.length).map((f) => ({ ...task, f })) : [task]);
  const mended = tasks.filter((t) => t.k === 'mend').flatMap((t) => t.f);   // the day has a line for these already
  for (const task of tasks.flatMap(apart)) {
    const words = taskWords(task, forms, aim, marks && task.k === 'whole' ? { ...marks, ...Object.fromEntries(mended.map((id) => [id, null])) } : marks);
    if (task.k !== 'detail') lines.push(words);
    else if (close.length) close.push(' and ', ...words.slice(1));
    else { close.push(...words); lines.push(close); }
  }
  return lines;
}
/** A line without what only the page has. */
export const lasting = (pieces) => pieces.filter((piece) => !piece.onScreen);
export const plainWords = (pieces) => lasting(pieces).map((piece) => piece.text ?? piece).join('');

/** The choice in one line: "Belt test on Saturday, February 6 · 9 forms · 4 days a week, up to 20 minutes". start: the first of the four weeks without a date.
 *  all: the list of forms, if the title of the plan (planTitle) stands above the line. The form is then named in one of the two. */
export function choiceWords({ forms, aim, goal, date, days, minutes, from, name }, start = from, all = null) {
  const count = sorted(forms).length, which = all && name ? formsTitle({ forms }, all) : count > 1 ? `${count} forms` : all ? '' : '1 form', weeks = `weeks from ${dayWords(start, { month: 'long', day: 'numeric' })}`;
  return `${goal ? `${AIMS[goal]}, no date yet · four ${weeks}` : aim === 'none' ? `Four ${weeks}, no date` : `${AIMS[aim]} on ${dayWords(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`}${which && ` · ${which}`} · ${days.length} days a week, up to ${minutes} minutes`;
}
