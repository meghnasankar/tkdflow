/* "Practice plan for a test or tournament" (practice-plan.html): which form comes on which day. No page in this file, tested in Node.

   A choice says which forms, how well each is known, the day of the test, the days of the week and the minutes. The plan is worked out from it again
   each time, so the same choice always gives the same plan, and only the choice and what is done has to be kept.
   A day is written as 2027-02-06 and counted as a whole number: no clock and no time zone can move it. */
import { FORM_IDS } from './learning-model.js';
import { PART_STARTS } from './form-parts.js';
import { numberName } from './form-draw.js';

export const STORAGE_KEY = 'tkdflow.practicePlan.v1';
/** How well somebody knows a form, as in the address: new, with gaps, known. */
export const STATES = Object.freeze(['new', 'gaps', 'known']);
export const AIMS = Object.freeze({ test: 'Belt test', tournament: 'Tournament', none: 'No date yet' });
export const MINUTES = Object.freeze([10, 20, 30]);
export const DAYS_A_WEEK = Object.freeze({ least: 2, most: 6 });
/** Without a date a plan is four weeks long. With one, it begins at most twelve weeks before: a longer one would not fit on two sheets. */
const WITHOUT_DATE = 28, LONGEST = 84, FARTHEST = 366;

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
export function choiceProblem({ forms, aim, date, days }, today) {
  if (!sorted(forms).length) return 'forms';
  if (!enoughDays(days)) return 'days';
  if (aim === 'none') return '';
  if (!isDay(date)) return 'date';
  const ahead = dayNumber(date) - dayNumber(today);
  return ahead < 0 ? 'past' : ahead === 0 ? 'today' : ahead > FARTHEST ? 'far' : '';
}

/** A choice from the browser's storage, rebuilt from known values only; null if it is none. */
function readChoice(raw) {
  if (!raw || typeof raw !== 'object' || !raw.forms || typeof raw.forms !== 'object') return null;
  const forms = Object.fromEntries(sorted(raw.forms)), days = cleanDays(raw.days);
  if (!Object.keys(forms).length || !enoughDays(days) || !Object.hasOwn(AIMS, raw.aim) || !MINUTES.includes(raw.minutes) || !isDay(raw.from) || (raw.aim !== 'none' && !isDay(raw.date))) return null;
  return { forms, aim: raw.aim, date: raw.aim === 'none' ? '' : raw.date, days, minutes: raw.minutes, from: raw.from };
}

/* ---------- the address ---------- */

/** A plan as an address: forms, date, days and minutes, nothing about the person and nothing about what is done. */
export function addressOf({ forms, aim, date, days, minutes, from }) {
  const list = sorted(forms), params = STATES.map((state) => [state, list.filter(([, s]) => s === state).map(([id]) => id).join('.')]).filter(([, ids]) => ids);
  params.push(['for', aim], ...(aim === 'none' ? [] : [['date', date]]), ['days', days.join('')], ['minutes', minutes], ['from', from]);
  return `?${params.map(([key, value]) => `${key}=${value}`).join('&')}`;
}

/**
 * What an address asks for. Anything unknown is left out.
 * @returns {{choice: object, whole: boolean, over: boolean}|null} null: it asks for nothing. whole: a plan somebody sent; otherwise only some fields to begin with.
 *   A plan that has begun already starts today for the one who opens it. over: its day has passed.
 */
export function readAddress(search, today) {
  const params = new URLSearchParams(String(search).slice(0, 2000)), forms = {};
  for (const state of STATES) for (const id of (params.get(state) || '').split('.')) if (FORM_IDS.includes(id)) forms[id] = state;
  if (!Object.keys(forms).length && !params.has('for')) return null;
  const aim = Object.hasOwn(AIMS, params.get('for') ?? '') ? params.get('for') : 'test', date = isDay(params.get('date')) && aim !== 'none' ? params.get('date') : '';
  const days = cleanDays((params.get('days') || '').split('').map(Number)), minutes = Number(params.get('minutes')), asked = params.get('from');
  const choice = { forms, aim, date, days: enoughDays(days) ? days : [...USUAL.days], minutes: MINUTES.includes(minutes) ? minutes : USUAL.minutes, from: isDay(asked) && asked > today && dayNumber(asked) - dayNumber(today) <= FARTHEST ? asked : today };
  if (choice.date && choice.from >= choice.date) choice.from = today;
  const problem = choiceProblem(choice, today), over = problem === 'past' || problem === 'today';
  return { choice: over ? { ...choice, date: '' } : choice, whole: params.has('from') && !problem, over };
}
/** Where the form begins: Monday, Wednesday, Friday and Saturday, 20 minutes. */
export const USUAL = Object.freeze({ days: Object.freeze([1, 3, 5, 6]), minutes: 20 });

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

/** Where each form stands after what is done already. */
function standing(entries, parts, orgs, kept, begin) {
  const states = entries.map(([id, state], place) => ({ id, state, place, org: orgs[id], parts: parts[id].length, learned: state === 'new' ? 0 : parts[id].length, steps: state === 'gaps' ? 0 : 2, mends: 0, mended: null, runs: 0, seen: null, due: begin, details: 0, theory: false }));
  for (const { d, t } of kept) for (const task of t) for (const id of task.f) { const f = states.find((s) => s.id === id); if (f) carryOut(f, task, dayNumber(d)); }
  return states;
}
/** A form after one task on a day. */
function carryOut(f, { k, p }, day) {
  if (k === 'theory') { f.theory = true; return; }
  if (k === 'detail') { f.details++; return; }
  if (k === 'draw') return;
  f.seen = day;
  if (k === 'learn') { if (p <= f.learned + 1) f.learned = Math.max(f.learned, Math.min(p, f.parts)); f.due = day + 1; }   // a part after a missed one does not count for the missed one: both come again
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
function run(entries, { parts, orgs, kept, days, minutes, dated, aim }) {
  let late = null;
  const forms = standing(entries, parts, orgs, kept, days[0]), quiet = days.length - quietDays(days.length), said = new Map();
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

    const open = () => forms.find((f) => !complete(f)), missing = forms.reduce((n, f) => n + f.parts - f.learned, 0);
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
 *   missed); kept: what was done before it
 * @returns {{sessions: {day: string, tasks: object[], minutes: number}[], left: string[], partly: {id: string, to: number}|null, late: string|null}}
 *   left: forms for which there is no time; partly: the one new form of which only the first parts fit; late: the new form that comes together only on the last day
 */
export function workOut(choice, { start = choice.from, kept = [], forms }) {
  const all = sorted(choice.forms), of = new Map(forms.map((f) => [f.id, f])), days = practiceDays(choice, start);
  if (!days.length) return { sessions: [], left: [], partly: null, late: null };
  const from = { parts: Object.fromEntries(all.map(([id]) => [id, partsByNumber(id, of.get(id).moves)])), orgs: Object.fromEntries(all.map(([id]) => [id, of.get(id).category])), kept, days, minutes: choice.minutes, dated: choice.aim !== 'none', aim: choice.aim };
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

/* ---------- a plan that is being carried out: { choice, start, kept, done } ---------- */

export const newPlan = (choice) => ({ choice, start: choice.from, kept: [], done: [] });

/** Everything the page shows: what was done before the days were spread again, then the days as they are now. */
export function planOf(plan, forms) {
  const now = workOut(plan.choice, { start: plan.start, kept: plan.kept, forms }), first = dayNumber(plan.kept[0]?.d ?? now.sessions[0]?.day ?? plan.start);
  const week = (day) => Math.floor((dayNumber(day) - first) / 7) + 1;
  return { ...now, sessions: [
    ...plan.kept.map(({ d, t }) => ({ day: d, tasks: t, minutes: t.reduce((n, x) => n + x.m, 0), done: true, kept: true, week: week(d) })),
    ...now.sessions.map((s) => ({ ...s, done: plan.done.includes(s.day), kept: false, week: week(s.day) })),
  ] };
}

/** What is due: today's practice, the next one, and how many days were missed. */
export function whereNow({ sessions }, today) {
  const open = sessions.filter((s) => !s.done);
  return { today: sessions.find((s) => !s.kept && s.day === today) || null, next: open.find((s) => s.day > today) || null, missed: open.filter((s) => s.day < today).length };
}
/** One line about a kept plan, for the home page: what comes next. */
export function nextWords(plan, forms, today) {
  const now = whereNow(planOf(plan, forms), today);
  if (isOver(plan, today, forms) || !(now.today || now.next)) return 'My practice plan is over: make the next one';
  if (!now.today) return `My practice plan: next on ${dayWords(now.next.day, { weekday: 'short', month: 'short', day: 'numeric' })}`;
  return now.today.done ? 'My practice plan: done for today' : `My practice plan: today, about ${now.today.minutes} minutes`;
}

export const setDone = (plan, day, on) => ({ ...plan, done: on ? [...new Set([...plan.done, day])].sort() : plan.done.filter((d) => d !== day) });

/** The rest spread again from today on, also for a changed choice. What is done stays done: a day that was checked before its date counts as today. */
export function spreadAgain(plan, today, forms, choice = plan.choice) {
  const done = planOf(plan, forms).sessions.filter((s) => s.done).map((s) => ({ d: s.day > today ? today : s.day, t: s.tasks })).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const start = done.some((s) => s.d === today) ? addDays(today, 1) : today;
  return { choice, start, kept: done, done: [] };
}

/** Is there nothing left to do in it? The day has come, or, without a date, every day is checked off. What comes next is a new plan, without the old days. */
export const isOver = (plan, today, forms) => (plan.choice.aim === 'none' ? planOf(plan, forms).sessions.every((s) => s.done) : plan.choice.date <= today);

/** The forms of a plan that is over, for the next one: what was learned or mended in it, and then done as a whole, is known now. */
export function afterwards(plan, forms) {
  const entries = sorted(plan.choice.forms), of = new Map(forms.map((f) => [f.id, f])), done = planOf(plan, forms).sessions.filter((s) => s.done).map((s) => ({ d: s.day, t: s.tasks }));
  const parts = Object.fromEntries(entries.map(([id]) => [id, partsByNumber(id, of.get(id).moves)]));
  return Object.fromEntries(standing(entries, parts, {}, done, 0).map((f) => [f.id, f.runs && f.steps > 1 ? 'known' : f.state]));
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
export function readPlan(text) {
  let raw = null;
  try { raw = JSON.parse(text); } catch { return null; }
  const choice = raw?.version === 1 ? readChoice(raw.choice) : null;
  if (!choice || !isDay(raw.start) || !Array.isArray(raw.kept) || !Array.isArray(raw.done)) return null;
  const kept = raw.kept.slice(0, 400).filter((s) => isDay(s?.d) && Array.isArray(s.t)).map((s) => ({ d: s.d, t: s.t.map(readTask).filter(Boolean) })).filter((s) => s.t.length);
  return { choice, start: raw.start, kept, done: [...new Set(raw.done.filter(isDay))].sort() };
}

/** The one plan of this browser. state: 'ok', 'refused' (nothing can be kept) or 'broken' (what stands there cannot be read; it stays until a new plan replaces it). */
export function createPlanStore(source = () => globalThis.localStorage) {
  let state = 'ok';
  return {
    get state() { return state; },
    load() {
      let text = null;
      try { text = source().getItem(STORAGE_KEY); } catch { state = 'refused'; return null; }
      const plan = text === null ? null : readPlan(text);
      state = text !== null && !plan ? 'broken' : 'ok';
      return plan;
    },
    save(plan) {
      try { source().setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...plan })); state = 'ok'; return true; } catch { state = 'refused'; return false; }
    },
    clear() { try { source().removeItem(STORAGE_KEY); state = 'ok'; return true; } catch { state = 'refused'; return false; } },
  };
}

/* ---------- words ---------- */

/** "Taegeuk 4" for Taegeuk Sa Jang, as the lessons' numbers are known; other forms have only their name. */
export const shortName = (form) => numberName(form.id) || form.name;
export const listed = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`);
const GROUP_WORDS = { counting: 'counting', commands: 'the commands', 'dojang-words': 'the words of the dojang', tenets: 'the tenets' };

/** A task in words, as pieces: a text, a link { href, text }, or an explanation { text } that a long plan leaves out on paper. */
export function taskWords({ k, f, p, w }, forms, aim = 'test') {
  const of = (id) => forms.find((x) => x.id === id), form = f.length ? of(f[0]) : null, name = form && shortName(form);
  const links = (href) => f.flatMap((id, i) => [...(i ? [', '] : []), { href: href(id), text: shortName(of(id)) }]), lesson = (id) => `/${id}.html?pose=1#player`, text = (id) => `/companions/${id}.html#test`;
  const like = aim === 'tournament' ? 'like the tournament' : aim === 'test' ? 'like a test' : 'like at a test';
  switch (k) {
    case 'learn': { const part = partsByNumber(form.id, form.moves)[p - 1]; return ['Learn ', { href: `/${form.id}.html?part=${p}#player`, text: `${name}, part ${p}` }, ` (movements ${part.first} to ${part.last})`]; }
    case 'join': return ['Repeat from memory', { text: ', then look up only what you forgot' }, ': ', p === 1 ? { href: `/${form.id}.html?part=1#player`, text: `${name}, part 1` } : { href: `/${form.id}.html?moves=1-${partsByNumber(form.id, form.moves)[p - 1].last}#player`, text: `${name}, parts 1 ${p === 2 ? 'and' : 'to'} ${p} together` }];
    case 'first': return ['First time the whole form, with the lesson and then without it: ', ...links(lesson)];
    case 'whole': return ['Whole form from memory', { text: ', then look up only what you forgot' }, ': ', ...links(lesson)];
    case 'self': return ['“Test yourself” with the text version: ', ...links(text)];
    case 'check': return ['Find the gaps with “Test yourself”', { text: '. Mark every pose you are not sure about, and write down its movement number' }, ': ', ...links(text)];
    case 'mend': return ['Practice the parts that had gaps', { text: '. Find them by the numbers you wrote down, under “Practice” in the lesson' }, ': ', ...links((id) => `/${id}.html#player`)];
    case 'detail': return ['Slowly, with clean stances: ', { href: `/${form.id}.html?part=${p}#player`, text: `${name}, part ${p}` }];
    case 'theory': return ['Answer the ', { href: `/theory.html?org=${form.category}&form=${form.id}`, text: `theory questions for ${name}` }];
    case 'words': { const [org, group] = w.split(':'); return ['Practice the Korean words: ', { href: `/words.html?group=${group}&org=${org}`, text: GROUP_WORDS[group] }]; }
    case 'trial': return [`Trial run, ${like}: `, ...links(lesson), f.length > 1 ? '. One after the other, in front of someone. If you slip, go on.' : '. Once, in front of someone. If you slip, go on.'];
    case 'draw': return [`Trial run, ${like}: `, { href: `/form-draw.html?list=own&forms=${f.join('.')}&n=2`, text: 'let the page draw two of your forms' }, '. Do them in front of someone. If you slip, go on.'];
    case 'easy': return f.length ? ['Short and easy: ', ...links(lesson), '. Once, calmly. Then pack your things and rest.'] : ['Short and easy: one or two forms that you choose, once, calmly. Then pack your things and rest.'];
    default: return [];
  }
}
/** The lines of a day. Parts that are looked at closely share one line, wherever they stand. */
export function linesOf(tasks, forms, aim) {
  const lines = [], close = [];
  for (const task of tasks) {
    const words = taskWords(task, forms, aim);
    if (task.k !== 'detail') lines.push(words);
    else if (close.length) close.push(' and ', ...words.slice(1));
    else { close.push(...words); lines.push(close); }
  }
  return lines;
}
export const plainWords = (pieces) => pieces.map((piece) => piece.text ?? piece).join('');

/** The choice in one line: "Belt test on Saturday, February 6 · 9 forms · 4 days a week, up to 20 minutes". start: the first of the four weeks without a date. */
export function choiceWords({ forms, aim, date, days, minutes, from }, start = from) {
  const count = sorted(forms).length;
  return `${aim === 'none' ? `Four weeks from ${dayWords(start, { month: 'long', day: 'numeric' })}, no date yet` : `${AIMS[aim]} on ${dayWords(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`} · ${count === 1 ? '1 form' : `${count} forms`} · ${days.length} days a week, up to ${minutes} minutes`;
}
