/* "Take this to another phone or computer" (learning.html): what this browser keeps for somebody without an account, as a link, and back.

   Everything stands in the address after the "#": browsers do not send that part to a server, so TKDflow never gets it. A list too long for a
   link goes into a file with the same letters. How they are written is described in docs/saved-learning.md.

   Everything read from an address or a file is untrusted: anyone can write any. Nothing is taken as it stands: tidy() rebuilds each part from known
   values with the checks that its own page uses, and what is only a code here (an event, a word) is looked up in the site's own lists.
   Adding never deletes: of two places in a form the later one counts, and everything else is put together. */
import { FORM_IDS, createBrowserLearningStore, learningRecord } from './learning-model.js';
import { MOST_PLANS, createPlanStore, dayNumber, dayText, isDay, linkOf, newCode, planCode, planTitle, readPlans, shortName, codeOf } from './practice-plan.js';
import { LESSON_CODES, MAX_LINK, checksum, fromLetters, toLetters } from './school-link.js';
import { addForm, addLevel, countText, createPlannerStore, formCount, validateLevels } from './school-planner.js';
import { createChecklistStore } from './tournament-guide.js';
import { createPlanStore as createBeltStore, planKey } from './belt-test.js';
import { createDaysStore } from './form-days.js';
import { beltWords, formWords } from './belt-choice.js';
import { createBeltStore as createMyBelt } from './my-belt.js';
import { BELTS } from './belt-list.js';
import { createSavedStore } from './saved-events.js';
import { STORE_KEY as WORDS_KEY, createList } from './word-practice.js';
import { STORE_KEY as REFEREE_KEY, createProgress } from '../referee/progress.js';

/** Every name under which the site keeps something, and whether it goes along (tests/carry.test.mjs: a new name needs a decision here). */
export const TAKEN = Object.freeze(['tkdflow.learning.browser.v1', 'tkdflow.formDays.v1', 'tkdflow.practicePlan.v1', 'tkdflow.practicePlan.more.v1', 'tkdflow.savedEvents.v1',
  'tkdflow.wordPractice.v1', 'tkdflow.refereePractice.v1', 'tkdflow.beltTestPlan.v1', 'tkdflow.tournamentChecklist.v1', 'tkdflow.schoolForms.v1', 'tkdflow.myBelt.v1']);
export const LEFT = Object.freeze({
  'tkdflow.player.v1': 'how this device plays a lesson: a tablet on a stand is set differently from a phone',
  'tkdflow.warmUp.v1': 'one choice, made again with one press',
  'tkdflow.wordStyle.v1': 'one choice, made again with one press',
  'tkdflow.drill.v1': 'the choices of one exercise; its page has a link of its own for them',
  'tkdflow.test-yourself.': 'gone with the tab; the marks that are kept for a practice plan go along with the plan',
  'tkdflow.today.v1': 'the steps of one practice, thrown away the next day, and what was chosen for it, made again with a few presses',
  'tkdflow.move-quiz.v1': 'a round in this tab',
  'tkdflow.next-move.v1': 'a round in this tab',
  'tkdflow.find-the-mistake.v1': 'a round in this tab',
  'tkdflow.scoreboard.v1': 'a match in this tab, with names of other people',
  'tkdflow.ageScreen.v1': 'belongs to the account',
  'tkdflow.returnTo.v1': 'belongs to the account',
});

/* ---------- values as bytes ---------- */

/** Words that come often have a number: their place in this list. Links that were made are read with it: never change the order and never take one out;
 *  new words come at the end, 64 at most. A word that is not here is written out. */
const WORDS = ['forms', 'days', 'plans', 'events', 'words', 'referee', 'belt', 'tournament', 'school', 'choice', 'aim', 'date', 'minutes', 'from', 'name', 'start', 'kept', 'done', 'code', 'marks', 'apart',
  'k', 'f', 'm', 'p', 'w', 'd', 't', 'new', 'gaps', 'known', 'test', 'none', 'learn', 'join', 'first', 'whole', 'self', 'check', 'mend', 'detail', 'theory', 'draw', 'trial', 'easy',
  'cancelled', 'postponed', 'any', 'all:both', 'all:forms', 'all:sparring', 'wears'];
const NUMBER = 0x80, WORD = 0x80, LESSON = 0xc0, NOTHING = 0xe0, NO = 0xe1, YES = 0xe2, LARGE = 0xe3, DAY = 0xe4, TEXT = 0xe5, LIST = 0xe6, THINGS = 0xe7;
const FIRST_DAY = dayNumber('2000-01-01'), DEEPEST = 9;

export function pack(value, out = []) {
  const large = (n) => { for (; n >= 128; n = Math.floor(n / 128)) out.push(n % 128 + 128); out.push(n); };
  if (typeof value === 'boolean') out.push(value ? YES : NO);
  else if (Number.isSafeInteger(value) && value >= 0) { if (value < NUMBER) out.push(value); else { out.push(LARGE); large(value); } }
  else if (typeof value === 'string') {
    if (WORDS.includes(value)) out.push(WORD + WORDS.indexOf(value));
    else if (LESSON_CODES.includes(value) && LESSON_CODES.indexOf(value) < NOTHING - LESSON) out.push(LESSON + LESSON_CODES.indexOf(value));
    else if (isDay(value)) { const n = dayNumber(value) - FIRST_DAY; out.push(DAY, n >> 8, n & 255); }
    else { const bytes = new TextEncoder().encode(value); out.push(TEXT); large(bytes.length); for (const byte of bytes) out.push(byte); }
  }
  else if (Array.isArray(value)) { out.push(LIST); large(value.length); for (const one of value) pack(one, out); }
  else if (value && typeof value === 'object') { const all = Object.entries(value).filter(([, one]) => one !== undefined); out.push(THINGS); large(all.length); for (const [key, one] of all) { pack(key, out); pack(one, out); } }
  else out.push(NOTHING);
  return out;
}
/** Throws if the bytes are no value. A number of entries that is not there runs into the end of the bytes at once. */
export function unpack(bytes) {
  let at = 0;
  const next = () => { if (at >= bytes.length) throw new Error('cut'); return bytes[at++]; };
  const large = () => { let n = 0; for (let by = 1; ; by *= 128) { const byte = next(); n += (byte & 127) * by; if (!Number.isSafeInteger(n) || by > 2 ** 49) throw new Error('number'); if (byte < 128) return n; } };
  const value = (deep) => {
    if (deep > DEEPEST) throw new Error('deep');
    const tag = next();
    if (tag < NUMBER) return tag;
    if (tag < LESSON) { if (!WORDS[tag - WORD]) throw new Error('newer'); return WORDS[tag - WORD]; }
    if (tag < NOTHING) { if (!LESSON_CODES[tag - LESSON]) throw new Error('newer'); return LESSON_CODES[tag - LESSON]; }
    switch (tag) {
      case NOTHING: return null;
      case NO: return false;
      case YES: return true;
      case LARGE: return large();
      case DAY: return dayText(FIRST_DAY + next() * 256 + next());
      case TEXT: { const size = large(); if (at + size > bytes.length) throw new Error('cut'); return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes.slice(at, at += size))); }
      case LIST: { const all = []; for (let n = large(); n > 0; n--) all.push(value(deep + 1)); return all; }
      // (Object.fromEntries makes a plain entry also of a name like "__proto__".)
      case THINGS: { const all = []; for (let n = large(); n > 0; n--) { const key = value(deep + 1); if (typeof key !== 'string') throw new Error('name'); all.push([key, value(deep + 1)]); } return Object.fromEntries(all); }
      default: throw new Error('newer');
    }
  };
  const all = value(0);
  if (at !== bytes.length) throw new Error('more');
  return all;
}

/* ---------- what goes along ---------- */

const ITEM = /^[a-z0-9][a-z0-9-]{1,59}$/, VIEW = /^(all|school|usatkd|aau|atu|ata):(both|forms|sparring)$/;
const BELT_IDS = [...FORM_IDS, ...BELTS.filter((belt) => !belt.forms.length).map((belt) => belt.id)];   // a belt whose form has no lesson has a checklist of its own
const BELT_VIEWS = new Set(['', ...BELT_IDS].flatMap((id) => [planKey(id), planKey(id, true)]));
const MOST = { items: 200, codes: 1000, day: 40 };
/** Times are kept as minutes since saved learning began. */
const BEGAN = Date.UTC(2026, 10, 1), MINUTE = 60000;
const minutesOf = (time) => { const n = Math.floor((Date.parse(time) - BEGAN) / MINUTE); return n > 0 ? n : 0; };
/** A time after tomorrow comes from a wrong clock or a wrong hand. It must not win against a real one for ever. */
const timeOf = (minutes, now) => { const at = BEGAN + minutes * MINUTE; return Number.isSafeInteger(minutes) && minutes > 0 && at < now.getTime() + 864e5 ? new Date(at).toISOString() : null; };
/** The number that stands for the name of an event, a word or a referee scene: shorter than the name, and it can only mean something that the site has itself. */
export const codeFor = (id) => parseInt(codeOf(id), 36) % 2 ** 28;

/** What this browser keeps, as the parts of a link: only parts that have something in them. */
export function collect(source = () => globalThis.localStorage) {
  const json = (key) => { try { return JSON.parse(source().getItem(key)); } catch { return null; } }, all = {};
  const put = (name, value) => { if (Array.isArray(value) ? value.length : Object.keys(value).length) all[name] = value; };
  put('forms', createBrowserLearningStore(source).read().map((r) => [r.form_id, (r.saved ? 1 : 0) + (r.practised ? 2 : 0), minutesOf(r.studied_at), minutesOf(r.updated_at), ...(r.last_pose === null ? [] : [r.last_pose, r.pose_count])]));
  const days = createDaysStore(source);
  put('days', Object.fromEntries(FORM_IDS.map((id) => [id, days.read(id)]).filter(([, list]) => list.length)));
  put('plans', createPlanStore(source).all().map(({ plan }) => plan));
  put('events', [...createSavedStore(source).read().values()].map(({ id, start, end, year, status }) => [codeFor(id), start, end, year, ...(status ? [status] : [])]));
  const words = json(WORDS_KEY), answers = json(REFEREE_KEY);
  put('words', (Array.isArray(words) ? words : []).filter((id) => typeof id === 'string').map(codeFor));
  const scenes = Object.entries(answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {}).filter(([, right]) => typeof right === 'boolean');
  if (scenes.length) put('referee', [true, false].map((was) => scenes.filter(([, right]) => right === was).map(([id]) => codeFor(id))));
  put('belt', views(json('tkdflow.beltTestPlan.v1')?.contexts, (key) => BELT_VIEWS.has(key)));
  put('tournament', views(json('tkdflow.tournamentChecklist.v1')?.contexts, (key) => VIEW.test(key)));
  // A form is the name of a lesson, or a list with the visitor's own name in it.
  put('school', createPlannerStore(source).load().list.levels.map((l) => [l.label, ...l.forms.map((f) => (f.kind === 'lesson' ? f.lesson : [f.name]))]));
  const belt = createMyBelt(source).read();
  put('wears', belt ? [belt.id, ...(belt.form !== (belt.forms[0] || '') ? [belt.form] : [])] : []);
  return all;
}

const listOf = (value, most) => (Array.isArray(value) ? value.slice(0, most) : []);
const entriesOf = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : []);
const once = (list) => [...new Set(list)];
const codes = (value) => once(listOf(value, MOST.codes).filter((n) => Number.isSafeInteger(n) && n >= 0));
/** Checkmarks of a checklist: { view: [items] }. */
const views = (value, isView) => Object.fromEntries(entriesOf(value).filter(([key]) => isView(key)).map(([key, list]) => [key, once(listOf(list, MOST.items).filter((id) => typeof id === 'string' && ITEM.test(id)))]).filter(([, list]) => list.length));

/** The parts of a link, rebuilt from known values only. */
export function tidy(raw, now = new Date()) {
  const forms = new Map(), days = {};
  for (const one of listOf(raw?.forms, 100)) {
    if (!Array.isArray(one)) continue;
    const [form_id, bits, studied, updated, last_pose = null, pose_count = null] = one;
    const row = learningRecord({ form_id, saved: (bits & 1) === 1, practised: (bits & 2) === 2, last_pose, pose_count, studied_at: timeOf(studied, now), updated_at: timeOf(updated, now) });
    if (row && (row.saved || row.practised || row.last_pose !== null)) forms.set(row.form_id, row);
  }
  for (const [id, list] of entriesOf(raw?.days)) { const done = once(listOf(list, MOST.day).filter((n) => Number.isInteger(n) && n > 0 && n <= MOST.day)); if (FORM_IDS.includes(id) && done.length) days[id] = done; }
  const plans = readPlans(null, JSON.stringify({ version: 1, more: listOf(raw?.plans, MOST_PLANS) })).map(({ plan }) => plan);
  const events = new Map();
  for (const one of listOf(raw?.events, MOST.codes)) {
    if (!Array.isArray(one) || !Number.isSafeInteger(one[0])) continue;
    const [code, start, end, year, status] = one, dated = isDay(start) && isDay(end) && end >= start;
    events.set(code, { code, start: dated ? start : null, end: dated ? end : null, year: Number.isInteger(year) ? year : null, status: ['cancelled', 'postponed'].includes(status) ? status : undefined });
  }
  const [right, wrong] = listOf(raw?.referee, 2).map(codes);
  const levels = listOf(raw?.school, 1000).map((level) => { const [label, ...list] = listOf(level, 1000); return { label, forms: list.map((form) => (Array.isArray(form) ? { name: form[0] } : { lesson: form })) }; });
  return {
    forms: [...forms.values()], days, plans, events: [...events.values()], words: codes(raw?.words),
    referee: { right: right || [], wrong: (wrong || []).filter((n) => !right.includes(n)) },
    belt: views(raw?.belt, (key) => BELT_VIEWS.has(key)), tournament: views(raw?.tournament, (key) => VIEW.test(key)),
    school: (levels.length && validateLevels(levels).list) || { levels: [] },
    wears: createMyBelt(() => ({ getItem: () => JSON.stringify({ belt: raw?.wears?.[0], form: raw?.wears?.[1] }) })).read(),   // a belt of the list, with a form of its style, or null
  };
}

/* ---------- the link and the file ---------- */

export const PREFIX = '#take=', FILE_NAME = 'tkdflow-my-learning.txt';
/** The largest list of a school alone has about 105 KB, and letters need a third more. */
export const MAX_FILE = 400 * 1024;
const FILE_LINE = 'TKDflow, My learning. Open this file at tkdflow.com/learning.html on the other phone or computer.';

/** The letters of everything: "1.<letters>.<check>", as in the link to a school's list. */
export function lettersOf(all) {
  const bytes = pack(all);
  return `1.${toLetters(bytes)}.${checksum(bytes)}`;
}
/** The link, or '' if it has more characters than some apps and programs can send. */
export const carryLink = (all, origin) => { const link = `${origin}/learning.html${PREFIX}${lettersOf(all)}`; return link.length > MAX_LINK ? '' : link; };
export const carryFile = (all) => `${FILE_LINE}\n${PREFIX}${lettersOf(all)}\n`;

/** @returns {{data: object}|{problem: 'broken'|'newer'}} Never throws. */
function readLetters(text, now) {
  // What a mail program or a sentence around the link can add: line breaks inside it, a period or a bracket after it.
  const [, version, letters, sum] = /^(\d{1,4})\.([\w-]*)\.([0-9a-f]{4})(?![0-9a-z])/i.exec(text.replace(/%(?:20|0[ad])|\s/gi, '')) || [];
  if (!version) return { problem: 'broken' };
  if (version !== '1') return { problem: 'newer' };
  try {
    const bytes = fromLetters(letters);
    if (checksum(bytes) !== sum.toLowerCase()) return { problem: 'broken' };
    const data = tidy(unpack(bytes), now);
    return isEmpty(data) ? { problem: 'broken' } : { data };
  } catch (e) { return { problem: e.message === 'newer' ? 'newer' : 'broken' }; }
}
/** The part of an address after the "#": null if it holds nothing to take along. */
export function readCarryHash(hash, now = new Date()) {
  const text = String(hash || '');
  if (!text.startsWith(PREFIX)) return null;
  return text.length > 2 * MAX_LINK ? { problem: 'broken' } : readLetters(text.slice(PREFIX.length), now);   // longer than any link made here
}
export function readCarryFile(text, now = new Date()) {
  const at = String(text).indexOf(PREFIX);
  return at < 0 || text.length > MAX_FILE ? { problem: 'broken' } : readLetters(text.slice(at + PREFIX.length), now);
}

/* ---------- in words ---------- */

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const ticks = (part) => Object.values(part).reduce((n, list) => n + list.length, 0);
const LISTED = 6;
/** For each part how much is in it, and how to say so. */
function parts(data, forms) {
  const names = data.forms.map((r) => forms.find((f) => f.id === r.form_id)).filter(Boolean).map(shortName);
  const levels = data.school.levels, answers = data.referee.right.length + data.referee.wrong.length;
  return [
    ['forms', data.forms.length, () => `${many(data.forms.length, 'form')}${names.length <= LISTED ? `: ${names.join(', ')}` : ''}`],
    ['days', Object.keys(data.days).length, () => `Days checked off under “Learn it part by part” in ${many(Object.keys(data.days).length, 'lesson')}`],
    ['plans', data.plans.length, () => `${many(data.plans.length, 'practice plan')}: ${data.plans.map(({ choice }) => (choice.name ? `“${choice.name}”` : planTitle(choice, forms))).join('; ')}`],
    ['events', data.events.length, () => many(data.events.length, 'saved event')],
    ['words', data.words.length, () => `${many(data.words.length, 'Korean word')} to practice`],
    ['referee', answers, () => `Referee practice: ${many(answers, 'answer')}`],
    ['belt', ticks(data.belt), () => `Belt test checklist: ${many(ticks(data.belt), 'checkmark')}`],
    ['tournament', ticks(data.tournament), () => `First tournament checklists: ${many(ticks(data.tournament), 'checkmark')}`],
    ['school', levels.length, () => `My school’s forms: ${countText(levels.length, formCount(data.school))}`],
    ['wears', data.wears ? 1 : 0, () => `Belt: ${beltWords(data.wears)}${data.wears.form === (data.wears.forms[0] || '') ? '' : `, with ${formWords(data.wears.form)}`}`],
  ].filter(([, n]) => n);
}
/** What is in it, a line for each part: [{ part, text }]. The names of plans are somebody's own words: they are put on the page as text only. */
export const contents = (data, forms) => parts(data, forms).map(([part, , text]) => ({ part, text: text() }));
const isEmpty = (data) => !parts(data, []).length;

/* ---------- putting two together ---------- */

const time = (value) => Date.parse(value) || 0;
/** Two records of one form. The one that was studied later has the place and the date; a saved form and a practiced mark stay. */
export function mergeRecord(mine, theirs) {
  if (!mine) return theirs;
  const [last, other] = time(theirs.studied_at) > time(mine.studied_at) ? [theirs, mine] : [mine, theirs], place = last.last_pose === null ? other : last;
  const next = { ...mine, saved: mine.saved || theirs.saved, practised: mine.practised || theirs.practised, last_pose: place.last_pose, pose_count: place.pose_count, studied_at: last.studied_at || other.studied_at };
  return Object.keys(next).every((key) => next[key] === mine[key]) ? mine : { ...next, updated_at: time(theirs.updated_at) > time(mine.updated_at) ? theirs.updated_at : mine.updated_at };
}

/** The marked movements of both, and on which day they were practiced: from the side whose marks these are. */
const marksOf = (a, b) => {
  const marks = { ...a.marks, ...b.marks, ...a.marks }, days = Object.keys(marks).map((id) => [id, [a, b].map((one) => String(one.marks?.[id]) === String(marks[id]) && one.looked?.[id]).find(Boolean)]).filter(([, day]) => day);
  return { ...(Object.keys(marks).length && { marks }), ...(days.length && { looked: Object.fromEntries(days) }) };
};
const history = (plan) => new Set([...plan.kept.map((s) => s.d), ...plan.done]);
/** Whether `a` is `b`, gone on with: it has the days of `b` and more, or the same days and was spread again on a later day. */
const later = (a, b) => { const [now, before] = [history(a), history(b)]; return a.start >= b.start && [...before].every((day) => now.has(day)) && (now.size > before.size || a.start > b.start); };
const daysOf = ({ choice, start, kept, apart }, name = choice.name) => JSON.stringify([linkOf({ choice: { ...choice, name }, start, kept }), name || '', choice.from, start, kept, Boolean(apart)]);
/**
 * Plans from the other side among those that are here. The same days: the checkmarks of both, and the name that is brought. The same plan, gone on with on one side only: the later state.
 * Gone on with differently on both sides, or another plan: one more plan, as long as there is room.
 */
export function mergePlans(mine, theirs) {
  const plans = mine.map((one) => ({ ...one })), count = { added: 0, updated: 0, same: 0, full: 0 };
  for (const plan of theirs) {
    const same = plans.filter((one) => planCode(one.plan) === planCode(plan)), twin = plans.find((one) => daysOf(one.plan) === daysOf(plan)) || same.find((one) => daysOf(one.plan, '') === daysOf(plan, '')), old = twin || same[0];
    let next = null;
    if (twin) next = { ...twin.plan, ...(plan.choice.name && { choice: { ...twin.plan.choice, name: plan.choice.name } }), done: once([...twin.plan.done, ...plan.done]).sort(), ...marksOf(twin.plan, plan) };
    else if (old && later(plan, old.plan)) next = { ...plan, ...marksOf(plan, { marks: Object.fromEntries(Object.entries(old.plan.marks || {}).filter(([id]) => plan.choice.forms[id])), looked: old.plan.looked }) };
    else if (old && later(old.plan, plan)) next = old.plan;
    if (next) {
      count[JSON.stringify(next) === JSON.stringify(old.plan) ? 'same' : 'updated']++;
      old.plan = next;
    } else {
      const id = Array.from({ length: MOST_PLANS }, (_, i) => i + 1).find((n) => !plans.some((one) => one.id === n));
      if (!id) { count.full++; continue; }
      plans.push({ id, plan: old ? { ...plan, code: newCode() } : plan }); count.added++;
    }
  }
  return { plans, count };
}

/** A level with the same name gets the forms that it does not have yet; other levels come after those that are here. */
export function mergeSchool(mine, theirs) {
  const count = { added: 0, updated: 0, same: 0, full: 0 };
  let list = mine;
  for (const level of theirs.levels) {
    let at = list.levels.find((l) => l.label === level.label), added = !at, more = false, full = false;
    if (!at) { const made = addLevel(list, level.label); if (made.error) { count.full++; continue; } list = made.list; at = made.level; }
    for (const form of level.forms) {
      const now = list.levels.find((l) => l.id === at.id).forms;
      if (now.some((f) => f.kind === form.kind && f.lesson === form.lesson && f.name === form.name)) continue;
      const made = addForm(list, at.id, form);
      if (made.error) full = true; else { list = made.list; more = true; }
    }
    count[added ? 'added' : full ? 'full' : more ? 'updated' : 'same']++;
  }
  return { list, count };
}

/* ---------- adding ---------- */

/** Which of the site's own lists are needed to find what a link has only a code for. */
export const needs = (data) => ({ events: data.events.length > 0, words: data.words.length > 0, scenes: data.referee.right.length + data.referee.wrong.length > 0 });

/**
 * Adds everything to what this browser keeps. lists: the site's own { events, words: ids, scenes: ids }.
 * @returns {{part: string, added: number, updated: number, same: number, full: number, gone: number, other: number, failed: boolean}[]}
 *   full: no room for it; gone: the site does not have it any more; other: another belt is kept here, and it stays; failed: the browser did not keep it.
 */
export function addAll(data, lists = {}, source = () => globalThis.localStorage) {
  const results = [], report = (part, count, kept = true) => { if (Object.values(count).some(Boolean)) results.push({ part, added: 0, updated: 0, same: 0, full: 0, gone: 0, other: 0, ...count, failed: !kept }); };
  const storage = () => { try { return source(); } catch { return null; } };

  if (data.forms.length) {
    const store = createBrowserLearningStore(source), rows = new Map(store.read().map((r) => [r.form_id, r])), count = { added: 0, updated: 0, same: 0 };
    for (const theirs of data.forms) {
      const mine = rows.get(theirs.form_id), next = mergeRecord(mine, theirs);
      count[!mine ? 'added' : next === mine ? 'same' : 'updated']++;
      rows.set(theirs.form_id, next);
    }
    report('forms', count, store.write([...rows.values()]));
  }
  {
    const store = createDaysStore(source), count = { added: 0, same: 0 };
    let kept = true;
    for (const [id, days] of Object.entries(data.days)) {
      const mine = store.read(id), next = once([...mine, ...days]).sort((a, b) => a - b);
      if (next.length === mine.length) count.same++; else { count.added++; kept = store.keep(id, next) && kept; }
    }
    report('days', count, kept);
  }
  if (data.plans.length) {
    const store = createPlanStore(source), { plans, count } = mergePlans(store.all(), data.plans);
    // The store puts what it keeps last in front: written from the end, the plan that was open here stays the open one.
    report('plans', count, !(count.added || count.updated) || [...plans].reverse().every(({ id, plan }) => store.save(plan, id)));
  }
  if (data.events.length) {
    const store = createSavedStore(source), saved = store.read(), byCode = new Map((lists.events || []).map((ev) => [codeFor(ev.id), ev])), count = { added: 0, same: 0, gone: 0 };
    let kept = true;
    for (const { code, ...then } of data.events) {
      const ev = byCode.get(code);
      if (!ev) { count.gone++; continue; }
      if (saved.has(ev.id)) { count.same++; continue; }
      count.added++;
      kept = store.save({ ...ev, ...then }) && kept;   // the dates as they were when it was saved, so that a change is told here too
    }
    report('events', count, kept);
  }
  if (data.words.length) {
    const ids = lists.words || [], list = createList(storage(), ids), found = ids.filter((id) => data.words.includes(codeFor(id))), more = found.filter((id) => !list.ids.includes(id));
    for (const id of more) list.mark(id, false);
    report('words', { added: more.length, same: found.length - more.length, gone: data.words.length - found.length }, list.kept);
  }
  if (needs(data).scenes) {
    const ids = lists.scenes || [], store = createProgress(storage(), ids), { right, wrong } = data.referee, count = { added: 0, same: 0, gone: 0 };
    let kept = true;
    for (const code of [...right, ...wrong]) {
      const id = ids.find((one) => codeFor(one) === code);
      if (!id) count.gone++; else if (Object.hasOwn(store.answers, id)) count.same++; else { count.added++; kept = store.setResult(id, right.includes(code)) && kept; }
    }
    report('referee', count, kept);
  }
  for (const [part, store] of [['belt', createBeltStore(source, { known: null, ids: BELT_IDS })], ['tournament', createChecklistStore(source)]]) {
    const count = { added: 0, same: 0 }, last = store.last;
    let kept = true;
    for (const [key, items] of Object.entries(data[part])) {
      const mine = store.get(key), more = items.filter((id) => !mine.has(id));
      count.added += more.length; count.same += items.length - more.length;
      if (more.length) kept = store.set(key, [...mine, ...more]) && kept;
    }
    if (last && count.added) kept = store.set(last, store.get(last)) && kept;   // its page opens with the list that was changed last: the one from here
    report(part, count, kept);
  }
  if (data.school.levels.length) {
    const store = createPlannerStore(source), { list, count } = mergeSchool(store.load().list, data.school);
    report('school', count, !(count.added || count.updated) || store.save(list).saved);
  }
  if (data.wears) {
    // The same belt here with its usual form: the one that the school uses for it comes along.
    const store = createMyBelt(source), mine = store.read(), { id, form, forms: [usual = ''] } = data.wears;
    const same = mine?.id === id && (mine.form === form || form === usual), own = mine?.id === id && !same && mine.form === usual;
    report('wears', { [!mine ? 'added' : own ? 'updated' : same ? 'same' : 'other']: 1 }, Boolean(mine && !own) || store.keep(id, form));
  }
  return results;
}

const NAMES = { forms: ['Forms'], days: ['Learn it part by part'], plans: ['Practice plans', '/practice-plan.html'], events: ['Saved events', '/competitions.html?status=saved'], words: ['Korean words to practice', '/words.html'],
  referee: ['Referee practice', '/referee.html'], belt: ['Belt test checklist', '/belt-test.html'], tournament: ['First tournament checklists', '/first-tournament.html'], school: ['My school’s forms', '/school-forms.html'], wears: ['Belt'] };
/** One line for each part: { name, href, text }. */
export const resultLines = (results) => results.map(({ part, added, updated, same, full, gone, other, failed }) => ({
  name: NAMES[part][0], href: NAMES[part][1],
  text: part === 'wears' ? (failed ? 'this browser did not keep it' : added ? 'remembered here now' : updated ? 'the form that your school uses for it is remembered here now' : other ? 'not changed, because this browser has another one' : 'the same one is here already') : failed ? 'this browser did not keep them' : [added && `${added} added`, updated && `${updated} brought up to date`, same && `${same} here already`,
    full && (part === 'plans' ? `${full} not added: a browser keeps ${MOST_PLANS} plans. Delete one, then take them along again` : `${full} not added, or not all of it: the list here is full`),
    gone && `${gone} not added: no longer on TKDflow`].filter(Boolean).join(', '),
}));
