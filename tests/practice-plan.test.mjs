/* The practice plan for several forms until a date: what comes on which day, days that were missed, the address, what the browser keeps, the calendar file and the page. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { installDom, settle } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { parseCalendar } from './helpers/ics.mjs';
import { lessonPoses } from '../scripts/build-technique-index.mjs';
import { partsOf } from '../js/lib/form-parts.js';
import { readAddress as readDraw } from '../js/lib/form-draw.js';
import { planCalendar } from '../js/lib/practice-calendar.js';
import { prepareSite, searchSite } from '../js/lib/site-search.js';
import { qrCode, qrPath } from '../js/lib/qr.js';
import { AIMS, LESSON_SECONDS, afterwards, choiceWords, isOver, nextWords, linesOf, MINUTES, STATES, STORAGE_KEY, MORE_KEY, USUAL, addDays, addressOf, choiceProblem, setLooked, topLine, topMarks, usualDays, createPlanStore, dayNumber, isDay, localDay, newPlan, partsByNumber, plainWords, planOf, practiceDays, readAddress, readPlan, setDone, spreadAgain, taskWords, whereNow, workOut, MOST_PLANS, cleanName, formsTitle, namesMarks, numbersInWords, planTitle, readPlans, sameChoice, setMarks, homeLine, linkOf, standWords, aimOf, withGoal } from '../js/lib/practice-plan.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), json = (p) => JSON.parse(read(p));
const forms = json('data/forms.json'), ids = forms.map((f) => f.id), of = (id) => forms.find((f) => f.id === id);
const FROM = '2026-12-24', all = (state, list = ids) => Object.fromEntries(list.map((id) => [id, state])), WT = ids.slice(0, 8);
const choice = (over = {}) => ({ forms: { koryo: 'new', ...all('known', WT) }, aim: 'test', date: '2027-02-06', days: [1, 3, 5, 6], minutes: 20, from: FROM, ...over });
const work = (over, options = {}) => workOut(choice(over), { forms, ...options });
const RUNS = ['first', 'whole', 'self', 'trial', 'easy', 'draw'], whole = (t) => ['first', 'whole', 'self', 'trial'].includes(t.k);
const memory = (init = {}) => { const data = new Map(Object.entries(init)); return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => { data.set(k, String(v)); }, removeItem: (k) => { data.delete(k); } }; };

/** Many different choices, the same ones each time. */
function* choices() {
  let seed = 7; const next = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let i = 0; i < 260; i++) {
    const count = [1, 1, 2, 4, 9, 23][next(6)], list = [...ids].sort(() => next(3) - 1).slice(0, count), days = [0, 1, 2, 3, 4, 5, 6].sort(() => next(3) - 1).slice(0, 2 + next(5)).sort();
    const aim = Object.keys(AIMS)[next(3)];
    yield choice({ forms: Object.fromEntries(list.map((id) => [id, STATES[next(3)]])), aim, date: aim === 'none' ? '' : addDays(FROM, 1 + next(90)), days, minutes: MINUTES[next(3)] });
  }
}

test('the parts by number are those of the lessons', () => {
  for (const f of forms) assert.deepEqual(partsByNumber(f.id, f.moves), partsOf(f.id, lessonPoses(f).map(({ pose }) => pose)).map(({ n, first, last }) => ({ n, first, last })), f.id);
});

test('for every choice: parts in order and before the first whole run, nothing new at the end, never longer than chosen, only on chosen days', () => {
  for (const c of choices()) {
    const { sessions, left, partly } = workOut(c, { forms }), name = JSON.stringify(c), learned = {}, seen = new Set();
    assert.deepEqual(workOut(c, { forms }), { sessions, left, partly, late: null }, 'the same plan for the same choice');
    const all = practiceDays(c, c.from), calm = all.slice(-(all.length < 3 ? 1 : Math.min(6, Math.max(2, Math.round(all.length / 6)))));   // a sixth of the days, at least two
    sessions.forEach((s, i) => {
      assert.ok(s.minutes <= c.minutes && s.minutes > 0 && s.minutes === s.tasks.reduce((n, t) => n + t.m, 0), `${name} ${s.day}`);
      assert.ok(s.tasks.length <= (c.minutes === 30 ? 7 : 6), `${name}: ${s.tasks.length} lines`);
      const dayBefore = c.date && s.day === addDays(c.date, -1);
      assert.ok(c.days.includes(new Date(`${s.day}T12:00:00Z`).getUTCDay()) || dayBefore, name);
      assert.ok(s.day >= c.from && (!c.date || s.day < c.date), name);
      if (i) assert.ok(s.day > sessions[i - 1].day);
      for (const t of s.tasks) {
        for (const id of t.f) { assert.ok(c.forms[id] && !left.includes(id), `${name}: ${id}`); seen.add(id); }
        if (t.k === 'learn') { assert.equal(c.forms[t.f[0]], 'new'); assert.equal(t.p, (learned[t.f[0]] || 0) + 1, name); learned[t.f[0]] = t.p; assert.ok(!calm.includes(dayNumber(s.day)), `${name}: new on ${s.day}`); }
        if (t.k === 'join' || (t.k === 'detail' && c.forms[t.f[0]] === 'new')) assert.ok(t.p <= learned[t.f[0]], name);
        if (RUNS.includes(t.k)) for (const id of t.f) if (c.forms[id] === 'new') assert.equal(learned[id], partsByNumber(id, of(id).moves).length, `${name}: ${id} as a whole before all its parts`);
      }
    });
    for (const id of Object.keys(c.forms)) assert.ok(seen.has(id) || left.includes(id), `${name}: nothing is said about ${id}`);
    if (partly) assert.equal(learned[partly.id], partly.to);
    if (c.date && sessions.length) assert.ok(sessions[sessions.length - 1].day === addDays(c.date, -1) && sessions[sessions.length - 1].minutes <= 6, `${name}: the day before is there, and short`);
  }
});

test('nobody does a new form as a whole for the first time in front of others: the first whole run comes before the trial run, the draw and the last day', () => {
  // Every form alone and with all forms before it, two or four practice days a week, for three days up to six weeks ahead.
  let plans = 0;
  for (const f of forms) for (const over of [{}, all('known', ids.slice(0, ids.indexOf(f.id)).filter((id) => of(id).category === f.category))]) for (const days of [[1, 3, 5, 6], [2, 4]]) for (const minutes of [10, 20, 30]) for (let ahead = 3; ahead <= 42; ahead += 3) {
    const c = choice({ forms: { ...over, [f.id]: 'new' }, date: addDays(FROM, ahead), days, minutes }), { sessions, left, partly, late } = workOut(c, { forms }), tasks = sessions.flatMap((s) => s.tasks), name = JSON.stringify(c);
    if (tasks.filter((t) => t.k === 'learn').length < partsByNumber(f.id, f.moves).length) { assert.ok(partly || left.includes(f.id), name); continue; }
    const first = tasks.findIndex((t) => t.k === 'first' && t.f.includes(f.id)), show = tasks.findIndex((t) => ['trial', 'draw', 'easy'].includes(t.k));
    assert.ok(first >= 0, `${name}: the whole form has no day`); assert.ok(show < 0 || first < show || late === f.id, `${name}: ${tasks.map((t) => t.k)}`); plans += 1;
  }
  assert.ok(plans > 1000, String(plans));
  // Also with half an hour: at most two new parts on one day.
  for (const c of choices()) for (const s of workOut(c, { forms }).sessions) assert.ok(s.tasks.filter((t) => t.k === 'learn').length <= (c.minutes === 10 ? 1 : 2), s.day);
});

test('the last sixth of the days brings nothing new, however tight the time is', () => {
  for (let days = 22; days <= 80; days += 1) for (const count of [5, 10, 14]) {
    const c = choice({ forms: all('new', ids.slice(0, count)), date: addDays(FROM, days), minutes: 20, days: [1, 2, 3, 4, 5, 6] }), dates = practiceDays(c, FROM), calm = dates.slice(-Math.min(6, Math.max(2, Math.round(dates.length / 6))));
    for (const s of workOut(c, { forms }).sessions) assert.ok(!s.tasks.some((t) => t.k === 'learn') || !calm.includes(dayNumber(s.day)), `${days} days, ${count} forms: new on ${s.day}`);
  }
});

test('a new part comes again on the next practice day; the whole form after a day and then at growing distances', () => {
  const { sessions } = work({ forms: { koryo: 'new', ...all('known', WT) } });
  sessions.forEach((s, i) => { for (const t of s.tasks) if (t.k === 'learn') assert.ok(sessions[i + 1].tasks.some((x) => (x.k === 'join' && x.p === t.p) || (x.k === 'first' && x.f.includes('koryo'))), s.day); });
  const runs = (id) => sessions.filter((s) => s.tasks.some((t) => whole(t) && t.f.includes(id))).map((s) => dayNumber(s.day)), gaps = (list) => list.slice(1).map((d, i) => d - list[i]);
  const learned = dayNumber(sessions.filter((s) => s.tasks.some((t) => t.k === 'learn')).pop().day);
  assert.equal(runs('koryo')[0] - learned, 2, 'the first whole run: the practice day after the last part');
  const known = gaps(runs('taegeuk-1')).slice(0, 3);
  assert.ok(known[0] >= 3 && known[1] >= known[0] && known[2] >= known[0], String(known));
});

test('a form with gaps: find them, practice them the next time, then the whole form', () => {
  const { sessions } = work({ forms: { 'taegeuk-3': 'gaps' }, aim: 'tournament', date: '2027-01-07', minutes: 10 }), kinds = sessions.map((s) => s.tasks.filter((t) => t.k !== 'words').map((t) => t.k));
  assert.deepEqual([kinds[0], kinds[1], kinds[2][0]], [['check'], ['mend'], 'whole']);
  assert.deepEqual(kinds.slice(-2), [['trial'], ['easy']]);
});

test('the parts with gaps come on three days, before anything that only fills the time, and the student is told to write down what to look for', () => {
  const plan = { forms: { 'taegeuk-3': 'gaps' }, aim: 'tournament', date: '2027-01-07', minutes: 10 }, { sessions } = work(plan), at = (list, k) => list.flatMap((s, i) => (s.tasks.some((t) => t.k === k) ? [i] : []));
  assert.deepEqual(at(sessions, 'mend'), [1, 2, 3]); assert.deepEqual(at(sessions, 'whole').slice(0, 1), [2], 'the first whole run stays where it was');
  const total = (k) => sessions.flatMap((s) => s.tasks).filter((t) => t.k === k).reduce((n, t) => n + t.m, 0); assert.ok(total('mend') > total('words'), `${total('mend')} and ${total('words')} minutes`);
  // The marks of “Test yourself” are gone when the tab is closed, so the next day needs the numbers on paper.
  const words = (k) => plainWords(taskWords({ k, f: ['taegeuk-3'], m: 5 }, forms)); assert.match(words('check'), /write down its number/); assert.match(words('mend'), /the numbers you wrote down/);
  // What was done counts after the days are spread again.
  let kept = newPlan(choice(plan)); for (const s of sessions.slice(0, 3)) kept = setDone(kept, s.day, true);
  assert.equal(planOf(spreadAgain(kept, '2026-12-29', forms), forms).sessions.filter((s) => !s.done).flatMap((s) => s.tasks).filter((t) => t.k === 'mend').length, 1);
  // Practicing the parts again does not bring the whole form back sooner.
  const often = work({ ...plan, days: [1, 2, 3, 4, 5, 6], minutes: 20 }).sessions.filter((s) => s.tasks.some(whole)).map((s) => dayNumber(s.day)); assert.ok(often[1] - often[0] >= 3, String(often));
  // Several forms with gaps, and time for them: each one three times, never twice on a day.
  const many = work({ forms: all('gaps', WT.slice(0, 3)) }).sessions.map((s) => s.tasks.filter((t) => t.k === 'mend').flatMap((t) => t.f)); for (const ids of many) assert.equal(new Set(ids).size, ids.length);
  for (const id of WT.slice(0, 3)) assert.equal(many.flat().filter((x) => x === id).length, 3, id);
});

test('the minutes hold beside the real length of the lessons', () => {
  assert.deepEqual(Object.keys(LESSON_SECONDS).sort(), [...ids].sort());
  const minutesOf = (over, k) => work(over).sessions.flatMap((s) => s.tasks).filter((t) => t.k === k && t.f.length === 1).map((t) => t.m), lengths = [];
  for (const f of forms) {
    const { duration, chapters } = json(`data/narration/${f.id}.json`), over = { forms: { [f.id]: 'new' }, date: '2027-03-06' }; lengths.push(duration);
    assert.ok(Math.abs(LESSON_SECONDS[f.id] - duration) < 1, `${f.id}: ${duration}`);
    const [first] = minutesOf(over, 'first'); assert.ok(first * 60 >= duration + 60 && first <= 10, `${f.id}: the lesson once and a minute without it, in ${first} minutes`);
    for (const { poses: [from, to] } of partsOf(f.id, lessonPoses(f).map(({ pose }) => pose))) {   // a part with the lesson twice, and as long without it
      const part = (chapters[to + 1]?.start ?? duration) - chapters[from].start; assert.ok(minutesOf(over, 'learn')[0] * 60 >= part * 4 && minutesOf(over, 'detail')[0] * 60 >= part * 2, `${f.id}: ${part}`);
    }
  }
  // Nobody has time to play whole lessons for the forms that are repeated: the words say what to look at instead.
  for (const task of [{ k: 'whole', f: ['koryo'] }, { k: 'join', f: ['koryo'], p: 5 }]) assert.match(plainWords(taskWords(task, forms)), /from memory, then look up only what you forgot: /);
  assert.deepEqual([Math.min(...lengths), Math.max(...lengths)].map((s) => Math.round(s / 60)), read('practice-plan.html').match(/A whole lesson plays for about (\d) to (\d) minutes/).slice(1).map(Number));
});

test('a plan is over when its day has come, or without a date when all is checked off; what was learned in it is known for the next one', () => {
  const finish = (plan) => planOf(plan, forms).sessions.reduce((p, s) => setDone(p, s.day, true), plan), plan = finish(newPlan(choice({ forms: { koryo: 'new', 'taegeuk-3': 'gaps', 'taegeuk-1': 'known' } })));
  assert.deepEqual(['2027-02-05', '2027-02-06', '2027-06-01'].map((day) => isOver(plan, day, forms)), [false, true, true]);
  const open = newPlan(choice({ aim: 'none', date: '' })); assert.deepEqual([isOver(open, '2027-06-01', forms), isOver(finish(open), FROM, forms)], [false, true]);
  assert.deepEqual(afterwards(plan, forms), { koryo: 'known', 'taegeuk-1': 'known', 'taegeuk-3': 'known' });
  assert.deepEqual(afterwards({ ...plan, done: plan.done.slice(0, 2) }, forms), { koryo: 'new', 'taegeuk-1': 'known', 'taegeuk-3': 'gaps' }, 'two days are not enough');
});

test('too little time: what cannot be learned to its end waits, what is known stays, and the page can say so', () => {
  const week = work({ forms: all('new'), date: '2026-12-31' });
  assert.equal(week.sessions.length, 4); assert.equal(week.left.length, 22); assert.ok(!week.left.includes('taegeuk-1'), 'the first form of the list is learned');
  const known = work({ forms: all('known'), date: '2026-12-31' }); assert.ok(known.left.length > 0 && known.left.length < 12);
  assert.deepEqual(work({ forms: { koryo: 'new' }, date: '2026-12-31', minutes: 10 }).partly, { id: 'koryo', to: 2 });
  const oneDay = work({ forms: { koryo: 'new', 'taegeuk-8': 'known' }, date: '2026-12-25' });
  assert.deepEqual(oneDay.sessions.map((s) => [s.day, s.tasks.map((t) => [t.k, t.f])]), [[FROM, [['easy', ['taegeuk-8']]]]]); assert.deepEqual(oneDay.left, ['koryo']);
  assert.deepEqual(work({ forms: { koryo: 'new' }, date: '2026-12-25' }), { sessions: [], left: ['koryo'], partly: null, late: null });
  assert.deepEqual(work({ date: '2026-12-01' }), { sessions: [], left: [], partly: null, late: null }, 'a day that has passed');
  const long = work({ date: '2027-12-01' }); assert.equal(long.sessions[0].day >= addDays('2027-12-01', -84), true, 'at most twelve weeks');
});

test('days of the calendar: leap day, change of the clocks, other time zones', () => {
  assert.ok(isDay('2028-02-29') && !isDay('2027-02-29') && !isDay('2027-13-01') && !isDay('2027-2-1') && !isDay(null) && !isDay('1999-01-01'));
  assert.equal(addDays('2028-02-28', 1), '2028-02-29'); assert.equal(addDays('2027-03-13', 1), '2027-03-14'); assert.equal(addDays('2027-03-14', 1), '2027-03-15');
  const leap = work({ from: '2028-02-14', date: '2028-03-11', days: [2, 5] }).sessions.map((s) => s.day); assert.ok(leap.includes('2028-02-29')); assert.equal(new Set(leap).size, leap.length);
  // The same choice in three places of the world, over the change of the clocks on March 14 and 28.
  const code = `import {workOut,localDay} from './js/lib/practice-plan.js';import {readFileSync} from 'node:fs';const forms=JSON.parse(readFileSync('data/forms.json'));
    console.log(JSON.stringify([workOut(${JSON.stringify(choice({ from: '2027-03-01', date: '2027-04-03' }))},{forms}),localDay(new Date('2027-03-14T11:30:00Z'))]))`;
  const at = (TZ) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: new URL('..', import.meta.url), env: { ...process.env, TZ }, encoding: 'utf8' }));
  const [york, auckland, honolulu] = ['America/New_York', 'Pacific/Auckland', 'Pacific/Honolulu'].map(at);
  assert.deepEqual(york[0], auckland[0]); assert.deepEqual(york[0], honolulu[0]); assert.deepEqual([york[1], auckland[1], honolulu[1]], ['2027-03-14', '2027-03-15', '2027-03-14']);
});

test('missed days: the rest is spread over the days that are left, and nothing that was learned comes as new', () => {
  let plan = newPlan(choice()); const before = planOf(plan, forms).sessions;
  for (const s of before.slice(0, 3)) plan = setDone(plan, s.day, true);
  const today = '2027-01-10'; assert.equal(whereNow(planOf(plan, forms), today).missed, before.filter((s) => s.day < today).length - 3);
  plan = spreadAgain(plan, today, forms); const after = planOf(plan, forms);
  assert.equal(whereNow(after, today).missed, 0); assert.equal(after.sessions.filter((s) => s.done).length, 3);
  assert.deepEqual(after.sessions.filter((s) => !s.done).flatMap((s) => s.tasks).filter((t) => t.k === 'learn').map((t) => t.p), [4, 5, 6]);
  assert.ok(after.sessions.filter((s) => !s.done).every((s) => s.day >= today && s.day < '2027-02-06'));
  assert.deepEqual(after.left, []); assert.deepEqual(readPlan(JSON.stringify({ version: 1, ...plan })), plan, 'it survives the storage');
  // Done today, and a day done early: both count, and the new plan begins tomorrow.
  const first = planOf(plan, forms).sessions.find((s) => !s.done); plan = setDone(plan, first.day, true);
  const again = spreadAgain(plan, first.day, forms); assert.equal(again.start, addDays(first.day, 1)); assert.equal(again.kept.length, 4);
  const early = spreadAgain(setDone(newPlan(choice()), before[2].day, true), FROM, forms); assert.equal(early.kept[0].d, FROM); assert.equal(early.start, addDays(FROM, 1));
  assert.deepEqual(planOf(spreadAgain(newPlan(choice()), '2027-03-01', forms), forms).sessions, [], 'after the day nothing is left');
  assert.ok(planOf(spreadAgain(newPlan(choice({ aim: 'none', date: '' })), '2027-03-01', forms), forms).sessions.length > 10, 'without a date, four weeks from today');
});

test('the address gives the same choice back; anything else in it is left out', () => {
  for (const c of choices()) { const asked = readAddress(addressOf(c), FROM); assert.deepEqual(asked, { choice: c, whole: true, over: false }); }
  assert.equal(addressOf(choice()), `?new=koryo&known=${WT.join('.')}&for=test&date=2027-02-06&days=1356&minutes=20&from=2026-12-24`);
  assert.equal(readAddress('', FROM), null); assert.equal(readAddress('?new=nonsense.constructor.__proto__', FROM), null);
  const plain = readAddress('?new=koryo', FROM); assert.equal(plain.whole, false); assert.deepEqual(plain.choice, { forms: { koryo: 'new' }, aim: 'test', date: '', days: [1, 3, 4, 6], minutes: 20, from: FROM }, 'December 24 is a Thursday');
  assert.equal(readAddress('?for=tournament', FROM).choice.aim, 'tournament');
  for (const bad of ['days=9', 'days=0123456', 'days=11', 'minutes=9999', 'minutes=-10', 'for=constructor', 'date=2027-02-30', 'date=<b>', 'from=9999-99-99']) {
    const { choice: c } = readAddress(`?known=koryo&date=2027-02-06&from=${FROM}&${bad}`.replace(/(date=2027-02-06&)(.*date=)/, '$2').replace(/from=2026-12-24&(from=)/, '$1'), FROM);
    assert.ok(MINUTES.includes(c.minutes) && c.days.length >= 2 && c.days.length <= 6 && Object.hasOwn(AIMS, c.aim) && (c.date === '' || isDay(c.date)) && c.from === FROM, bad);
  }
  assert.doesNotThrow(() => readAddress(`?new=${'koryo.'.repeat(1e5)}`, FROM));
  assert.equal(readAddress(addressOf(choice()), '2027-01-05').choice.from, '2027-01-05', 'a plan that has begun begins today for whoever opens it');
  const over = readAddress(addressOf(choice()), '2027-02-06'); assert.deepEqual([over.whole, over.over, over.choice.date], [false, true, '']);
  assert.deepEqual(['2026-12-23', FROM, '2028-06-01', '', '2027-01-01'].map((date) => choiceProblem(choice({ date }), FROM)), ['past', 'today', 'far', 'date', '']);
  assert.equal(choiceProblem(choice({ forms: {} }), FROM), 'forms'); assert.equal(choiceProblem(choice({ days: [1] }), FROM), 'days');
});

test('storage: refused, full, broken', () => {
  const plan = setDone(newPlan(choice()), '2026-12-25', true), good = memory(), store = createPlanStore(() => good);
  assert.ok(store.save(plan)); assert.deepEqual(store.load(), plan); assert.ok(store.clear()); assert.equal(store.load(), null); assert.equal(store.state, 'ok');
  const refused = createPlanStore(() => { throw new Error('refused'); }); assert.equal(refused.load(), null); assert.equal(refused.save(plan), false); assert.equal(refused.state, 'refused');
  const full = createPlanStore(() => ({ getItem: () => null, setItem() { throw new Error('full'); } })); assert.equal(full.load(), null); assert.equal(full.save(plan), false); assert.equal(full.state, 'refused');
  const whole = JSON.parse(JSON.stringify({ version: 1, ...plan }));
  for (const text of ['', '{', 'null', '[]', '{"version":2}', JSON.stringify({ ...whole, start: 'x' }), JSON.stringify({ ...whole, choice: { ...whole.choice, forms: { x: 'new' } } }), JSON.stringify({ ...whole, choice: { ...whole.choice, minutes: 1e9 } })]) {
    const broken = createPlanStore(() => memory({ [STORAGE_KEY]: text })); assert.equal(broken.load(), null, text); assert.equal(broken.state, 'broken', text);
  }
  const odd = readPlan(JSON.stringify({ ...whole, done: ['2026-12-25', 5, null, '<b>'], kept: [{ d: '2026-12-24', t: [{ k: 'learn', f: ['koryo'], p: 99, m: 5 }, { k: 'whole', f: ['koryo', 'x'], m: 3 }, { k: '__proto__', f: [], m: 1 }] }, null] }));
  assert.deepEqual([odd.done, odd.kept], [['2026-12-25'], [{ d: '2026-12-24', t: [{ k: 'whole', f: ['koryo'], m: 3 }] }]]);
  assert.doesNotThrow(() => planOf(odd, forms));
});

test('every link of every task leads to something that exists', () => {
  const groups = json('data/glossary.json').groups.map((g) => g.id), draws = json('data/form-draws.json'), order = json('data/next-move.json').forms, kinds = new Set();
  for (const c of choices()) for (const s of workOut(c, { forms }).sessions) for (const t of s.tasks) {
    kinds.add(t.k); const pieces = taskWords(t, forms, c.aim); assert.ok(plainWords(pieces).length > 10); assert.doesNotMatch(plainWords(pieces), /undefined|null|!/);
    for (const { href } of pieces.filter((p) => p.href)) {
      const url = new URL(href, 'https://tkdflow.com'), file = url.pathname.slice(1); assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), href);
      if (url.hash === '#player') assert.match(read(file), /id="player"/);
      if (file === 'next-move.html') assert.ok(order.find((f) => f.id === url.searchParams.get('form')).parts[url.searchParams.get('part') - 1], href);
      else if (url.searchParams.has('part')) assert.match(read(file), new RegExp(`value="part-${url.searchParams.get('part')}"`), href);
      if (url.searchParams.has('group')) assert.ok(groups.includes(url.searchParams.get('group')), href);
      if (file === 'form-draw.html') { const asked = readDraw(url.search, draws, ids); assert.deepEqual([asked.list, asked.count, asked.forms.length], ['own', 2, t.f.length]); }
    }
  }
  assert.deepEqual([...kinds].sort(), ['check', 'detail', 'draw', 'easy', 'first', 'join', 'learn', 'mend', 'self', 'theory', 'trial', 'whole', 'words']);
});

test('parts looked at closely share one line of the day', () => {
  const lines = linesOf([{ k: 'detail', f: ['koryo'], p: 1, m: 4 }, { k: 'whole', f: ['taegeuk-1'], m: 3 }, { k: 'detail', f: ['taegeuk-2'], p: 3, m: 4 }], forms, 'test').map(plainWords);
  assert.deepEqual(lines, ['Slowly, with clean stances: Koryo, part 1 and Taegeuk 2, part 3', 'Whole form from memory, then look up only what you forgot: Taegeuk 1']);
});

test('the calendar file has the days still to come and the test', () => {
  const plan = planOf(setDone(newPlan(choice()), '2026-12-25', true), forms), { events } = parseCalendar(planCalendar(plan, choice(), forms, '2026-12-25', new Date('2026-12-25T10:00:00Z')));
  assert.equal(events.length, plan.sessions.length); assert.equal(events[0].start, '2026-12-26'); assert.equal(events[events.length - 1].start, '2027-02-06');
  assert.equal(planCalendar({ sessions: [] }, choice(), forms, FROM), null);
  // Two children, two plans, one calendar: no entry of the one may replace an entry of the other. The same plan saved twice does replace itself.
  const ids = (c) => [...planCalendar(planOf(newPlan(c), forms), c, forms, FROM).matchAll(/^UID:(.*?)\r?$/gm)].map((m) => m[1]);
  const one = ids(choice()), other = ids(choice({ forms: { 'do-san': 'new' } }));
  assert.ok(one.length > 10 && other.length > 10); assert.equal(one.filter((id) => other.includes(id)).length, 0); assert.deepEqual(ids(choice()), one); assert.equal(new Set(one).size, one.length);
});

test('a part that was missed comes again, also when the part after it is already checked off', () => {
  const c = choice({ forms: { 'taegeuk-2': 'new' }, days: [1, 3, 5, 6], date: '2027-01-23', from: '2026-12-25' });
  let mine = newPlan(c); const learning = (plan) => plan.sessions.flatMap((s) => s.tasks.filter((t) => t.k === 'learn').map((t) => [s.day, t.p]));
  const before = learning(planOf(mine, forms)); assert.deepEqual(before.slice(0, 3).map(([, p]) => p), [1, 2, 3], JSON.stringify(before));
  mine = setDone(mine, before[0][0], true); mine = setDone(mine, before[2][0], true);   // the second day was missed
  const after = learning(planOf(spreadAgain(mine, before[2][0], forms), forms)), missed = after.filter(([, p]) => p === 2).at(-1);
  assert.ok(missed && missed[0] > before[2][0], `part 2 comes after ${before[2][0]}: ${JSON.stringify(after)}`);
});

/* ---------- the page ---------- */
const html = read('practice-plan.html'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7);
let run = 0;
async function open(query = '', { storage = memory(), confirm = () => true, today } = {}) {
  const env = installDom({ url: `https://tkdflow.com/practice-plan.html${query}`, fetch: async (url) => new Response(read(String(url).slice(1))) }), before = ['localStorage', 'confirm', 'navigator', 'Date'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { if (storage) return storage; throw new DOMException('refused', 'SecurityError'); } });
  globalThis.confirm = confirm; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  if (today) { const Real = Date; globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [`${today}T12:00:00`])); } static now() { return new Real(`${today}T12:00:00`).getTime(); } }; }
  parseInto(env.doc, env.doc.body, main);
  await import(`../js/pages/practice-plan.js?run=${++run}`); await settle(6);
  const $ = (id) => env.doc.getElementById(id), fire = (el, type = 'change') => el.dispatchEvent(env.event(type, { bubbles: true }));
  return { ...env, $, fire, storage, all: () => readPlans(storage.getItem(STORAGE_KEY), storage.getItem(MORE_KEY)), kept: () => readPlan(storage.getItem(STORAGE_KEY)), tick: (key) => { const box = env.doc.querySelector(`[data-fk="${key}"]`); box.checked = !box.checked; fire(box); }, text: (id) => $(id).textContent.replace(/\u00a0/g, ' '),
    done: () => { env.restore(); for (const [k, d] of before) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } };
}

test('the page: choose, make the plan, check off, miss days, spread again', async () => {
  const storage = memory(); let p = await open('', { storage, today: FROM });
  try {
    assert.ok(p.$('pp-plan').hidden && !p.$('pp-setup').hidden);
    p.$('pp-setup').dispatchEvent(p.event('submit', {})); assert.match(p.text('pp-problem'), /Choose at least one form/);
    p.$('pp-form').value = 'koryo'; p.fire(p.$('pp-form')); assert.match(p.text('pp-count'), /^1 form chosen/);
    for (const v of ['one', 'all']) p.$(`pp-reach-${v}`).checked = v === 'all'; p.fire(p.$('pp-reach-all')); assert.match(p.text('pp-count'), /^9 forms chosen/);
    p.$('pp-date').validity = { badInput: true }; p.$('pp-setup').dispatchEvent(p.event('submit', {})); assert.match(p.text('pp-problem'), /^This date is not complete/); assert.ok(p.doc.activeElement === p.$('pp-date')); p.$('pp-date').validity = { badInput: false };
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].filter((day) => p.$(`pp-day-${day}`).checked), [1, 3, 4, 6], 'today is a Thursday'); for (const day of [5, 4]) press(p, `pp-day-${day}`);
    for (const day of [1, 3]) { p.$(`pp-day-${day}`).checked = false; p.fire(p.$(`pp-day-${day}`)); }
    p.$('pp-day-5').checked = false; p.fire(p.$('pp-day-5')); assert.equal(p.$('pp-day-5').checked, true, 'at least two days stay'); assert.match(p.text('pp-days-said'), /at least two/);
    for (const day of [1, 3]) { p.$(`pp-day-${day}`).checked = true; p.fire(p.$(`pp-day-${day}`)); }
    p.$('pp-date').value = '2027-02-06'; p.$('pp-setup').dispatchEvent(p.event('submit', {}));
    assert.ok(!p.$('pp-plan').hidden && p.$('pp-setup').hidden); assert.ok(p.doc.activeElement === p.$('pp-plan-title'));
    assert.equal(p.text('pp-sum'), 'Belt test on Saturday, February 6, 2027 · 9 forms · 4 days a week, up to 20 minutes · begins on Friday, December 25'); assert.deepEqual(p.kept(), newPlan(choice(), { code: p.kept().code }));
    assert.match(p.text('pp-today'), /No practice today.*Next: Friday, December 25/); assert.equal(p.location.search, '', 'the address says nothing about the plan');
  } finally { p.done(); }
  p = await open('', { storage, today: '2026-12-25' });
  try { assert.match(p.text('pp-today'), /^Todayabout \d+ minutes\. Warm up first, and stop if something hurts\./); p.tick('today'); assert.match(p.text('pp-today'), /^Today’s practice is done/); assert.doesNotMatch(p.text('pp-today'), /Warm up first/); assert.deepEqual(p.kept().done, ['2026-12-25']); assert.equal(p.doc.querySelector('[data-fk="day:2026-12-25"]').checked, true, 'the list shows it too'); } finally { p.done(); }
  p = await open('', { storage, today: '2027-01-04' });
  try {
    assert.match(p.text('pp-today'), /5 practice days are not checked off/); p.doc.querySelector('[data-fk="spread"]').click();
    assert.doesNotMatch(p.text('pp-today'), /not checked off/); assert.match(p.text('pp-said'), /spread over the days that are left/); assert.equal(p.kept().start, '2027-01-04'); assert.equal(p.kept().kept.length, 1);
    assert.match(p.text('pp-today'), /Koryo, part 2/, 'part 1 is learned');
    // Changed choices keep what is done.
    p.$('pp-change').click(); p.$('pp-minutes-30').checked = true; p.fire(p.$('pp-minutes-30')); p.$('pp-date').value = '2027-02-06'; p.$('pp-setup').dispatchEvent(p.event('submit', {}));
    assert.equal(p.kept().choice.minutes, 30); assert.equal(p.kept().kept.length, 1);
    p.$('pp-delete').click(); assert.equal(storage.getItem(STORAGE_KEY), null); assert.ok(!p.$('pp-setup').hidden);
  } finally { p.done(); }
});

test('the page: a plan from a link replaces nothing by itself', async () => {
  const own = newPlan(choice({ forms: { 'do-san': 'new' } })), storage = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...own }) }); let p = await open(addressOf(choice()), { storage, today: FROM });
  try {
    assert.equal(p.text('pp-plan-title'), 'A plan somebody sent you: Koryo, with 8 more forms'); assert.equal(p.doc.querySelectorAll('#pp-plan input[type="checkbox"]').length, 0); assert.deepEqual(p.kept(), own); assert.ok(p.$('pp-plans').hidden);
    p.$('pp-got-use').click(); const used = newPlan(choice(), { code: p.kept().code }); assert.deepEqual(p.kept(), used); assert.equal(p.location.search, ''); assert.equal(p.text('pp-plan-title'), 'Your plan: Koryo, with 8 more forms');
    assert.deepEqual(p.all().map((k) => k.plan), [used, own], 'the own plan is still there'); assert.equal(p.$('pp-plans').hidden, false);
  } finally { p.done(); }
  p = await open('?new=yul-gok', { storage: memory(), today: FROM });
  try { assert.ok(!p.$('pp-setup').hidden); assert.match(p.text('pp-count'), /^1 form/); assert.equal(p.$('pp-new-yul-gok').checked, false, 'the link does not know how well somebody knows it'); } finally { p.done(); }
});

test('the page: a link that names a form or a purpose leaves the own plan as it is', async () => {
  const own = setDone(newPlan(choice()), '2026-12-25', true), text = JSON.stringify({ version: 1, ...own }), go = (query, today = '2026-12-26', storage = memory({ [STORAGE_KEY]: text })) => open(query, { storage, today });
  for (const query of ['?new=koryo', '?for=tournament', addressOf(choice({ from: '2026-10-01', date: '2026-12-01' }))]) {
    const p = await go(query); try { assert.ok(!p.$('pp-plan').hidden && p.$('pp-setup').hidden, query); assert.match(p.text('pp-sum'), /9 forms/); assert.match(p.text('pp-said'), /own plan|already have a plan/); assert.equal(p.storage.getItem(STORAGE_KEY), text); } finally { p.done(); }
  }
  let p = await go('?new=keumgang');
  try {
    assert.ok(!p.$('pp-setup').hidden); assert.match(p.text('pp-over'), /already have a plan\. Keumgang is added/); assert.match(p.text('pp-count'), /^10 forms chosen/); assert.equal(p.$('pp-date').value, '2027-02-06'); assert.equal(p.$('pp-known-taegeuk-4').checked, true);
    p.$('pp-setup').dispatchEvent(p.event('submit', {})); assert.deepEqual(p.kept().choice.forms, { ...own.choice.forms, keumgang: 'new' }); assert.equal(p.kept().kept.length, 1, 'what is done stays');
  } finally { p.done(); }
  p = await go('?new=keumgang', '2027-02-10'); try { assert.match(p.text('pp-count'), /^1 form chosen/, 'the old plan is over: the link begins a new one'); assert.equal(p.text('pp-setup-title'), 'Make a new plan'); } finally { p.done(); }
});

test('the page: after the day of the plan a new one begins without the old days', async () => {
  let plan = newPlan(choice()); for (const s of planOf(plan, forms).sessions) plan = setDone(plan, s.day, true);
  const p = await open('', { storage: memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...plan }) }), today: '2027-06-01' });
  try {
    assert.match(p.text('pp-today'), /The day has passed.*takes the place of this one/); assert.equal(p.text('pp-change'), 'Make a new plan'); p.$('pp-change').click();
    assert.equal(p.$('pp-known-koryo').checked, true, 'Koryo was learned'); assert.equal(p.$('pp-date').value, ''); assert.equal(p.text('pp-make'), 'Make my plan');
    p.$('pp-form').value = 'keumgang'; p.fire(p.$('pp-form')); p.$('pp-date').value = '2027-07-01'; p.$('pp-setup').dispatchEvent(p.event('submit', {}));
    assert.deepEqual([p.kept().start, p.kept().kept, p.kept().done], ['2027-06-01', [], []]); assert.match(p.text('pp-weeks'), /^Week 1Jun/); assert.doesNotMatch(p.text('pp-weeks'), /Dec/); assert.equal(p.text('pp-change'), 'Change the plan');
  } finally { p.done(); }
});

test('the page: without a date the days go on from today, and the words say so', async () => {
  const p = await open('', { storage: memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...setDone(newPlan(choice({ aim: 'none', date: '' })), '2026-12-25', true) }) }), today: '2027-01-18' });
  try {
    assert.match(p.text('pp-sum'), /^Four weeks from December 25, no date ·/); assert.match(p.text('pp-today'), /go on from today\. The plan is then four weeks long again/); assert.doesNotMatch(p.text('pp-today'), /days that are left/);
    const button = p.doc.querySelector('[data-fk="spread"]'); assert.equal(button.textContent, 'Go on from today'); button.click();
    assert.match(p.text('pp-said'), /four weeks long, from Monday, January 18/); assert.match(p.text('pp-sum'), /^Four weeks from January 18, no date ·/); assert.equal(planOf(p.kept(), forms).sessions.at(-1).day <= '2027-02-14', true);
  } finally { p.done(); }
  assert.match(choiceWords(choice({ aim: 'none', date: '' })), /^Four weeks from December 24/);
});

test('the page: whoever changes a plan that the list cannot show finds the boxes for single forms open, and reads what the list does', async () => {
  const p = await open('', { storage: memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...newPlan(choice({ forms: { koryo: 'new', ...all('known', WT.slice(3)) } })) }) }), today: FROM });
  try {
    p.$('pp-change').click(); assert.ok(p.$('pp-single').open && !p.$('pp-replaces').hidden); assert.equal(p.$('pp-form').getAttribute('aria-describedby'), 'pp-replaces');
    p.$('pp-one-keumgang').checked = true; p.fire(p.$('pp-one-keumgang')); assert.match(p.text('pp-count'), /^7 forms chosen/);
    p.$('pp-delete').click(); assert.ok(!p.$('pp-single').open && p.$('pp-replaces').hidden, 'nothing is chosen in a first plan');
  } finally { p.done(); }
});

test('the page: on a day without practice the next one can be checked off early, and a second press takes back that one and not the day after', async () => {
  const today = addDays(FROM, 1), kept = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...newPlan(choice({ forms: { 'taegeuk-3': 'new' }, days: [1, 4], from: FROM })) }) }), p = await open('', { storage: kept, today });
  const box = () => p.doc.querySelector('#pp-today input'), press = () => { box().checked = !box().checked; p.fire(box()); }, done = () => JSON.parse(kept.getItem(STORAGE_KEY)).done;
  try {
    assert.match(p.text('pp-today'), /No practice today\. If you want to begin earlier, do this and check it off\.Next: Monday, December 28/); assert.equal(box().checked, false);
    press(); assert.deepEqual(done(), ['2026-12-28']); assert.equal(box().checked, true, 'the box says what was pressed'); assert.match(p.text('pp-today'), /Done ahead of time: Monday, December 28/); assert.match(p.text('pp-today'), /Next: Thursday, December 31/);
    press(); assert.deepEqual(done(), [], 'the same day, taken back'); assert.equal(box().checked, false); assert.match(p.text('pp-today'), /Next: Monday, December 28/);
  } finally { p.done(); }
  // With a contrast theme the background color goes: what is chosen has another sign.
  assert.match(read('css/practice-plan.css'), /@media \(forced-colors: active\) \{ \.pp-pick input:checked \+ span \{ forced-color-adjust: none; border-color: Highlight; background: Highlight; color: HighlightText; \} \}/);
});

test('one line for the home page: today, done, the next day, or that it is over', () => {
  const plan = newPlan(choice({ forms: { koryo: 'new' }, days: [1, 4] })), first = planOf(plan, forms).sessions[0];
  assert.equal(first.day, FROM); assert.equal(nextWords(plan, forms, FROM), `My practice plan: today, about ${first.minutes} minutes`);
  assert.equal(nextWords(setDone(plan, FROM, true), forms, FROM), 'My practice plan: done for today');
  assert.equal(nextWords(setDone(plan, FROM, true), forms, addDays(FROM, 1)), 'My practice plan: next on Mon, Dec 28');
  assert.equal(nextWords(plan, forms, '2027-02-06'), 'My practice plan is over: make the next one');
});

test('the page: the list shows the form that is chosen already, alone or with all before it; then the boxes stay closed', async () => {
  const reach = (p) => ['one', 'all'].filter((v) => p.$(`pp-reach-${v}`).checked), kept = (over) => ({ storage: memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...newPlan(choice(over)) }) }), today: FROM });
  for (const [search, env, value, how] of [['?new=songahm-2', { today: FROM }, 'songahm-2', 'one'], ['', kept({ forms: { 'taegeuk-1': 'known', 'taegeuk-2': 'known', 'taegeuk-3': 'new' } }), 'taegeuk-3', 'all'], ['', kept({ forms: { koryo: 'gaps' } }), 'koryo', 'one'],
    ['', kept({ forms: { 'taegeuk-1': 'known', 'taegeuk-3': 'new' } }), '', 'one']]) {
    const p = await open(search, env);
    try {
      if (!search) p.$('pp-change').click();
      assert.equal(p.$('pp-form').value, value, search || value); assert.deepEqual(reach(p), [how]); assert.equal(p.$('pp-single').open, !value); assert.equal(p.$('pp-replaces').hidden, Boolean(value));
    } finally { p.done(); }
  }
});

test('on paper: the general plan as long as there is none of one’s own, boxes to check off also in a plan somebody sent, and nothing that has to be pressed', async () => {
  const paper = read('css/practice-plan.css').split('@media print {')[1];
  assert.match(paper, /body:has\(#pp-plan\[hidden\]\) :is\(\.page-hero, \.pp-first, \.pp-text\) \{ display: block !important; \}/); assert.match(paper, /\.pp-press \{ display: none; \}/); assert.match(paper, /\.pp-box \{ display: inline-block;/);
  const plan = { forms: all('new', WT), aim: 'test', date: '2027-01-14', days: [1, 3, 5, 6], minutes: 20 }, p = await open(addressOf({ ...choice(plan), from: FROM }), { today: FROM });
  try {
    assert.equal(p.doc.querySelectorAll('#pp-weeks .pp-box').length, p.doc.querySelectorAll('#pp-weeks .pp-day').length); assert.equal(p.doc.querySelectorAll('#pp-weeks input').length, 0);
    assert.match(p.text('pp-fit'), /press “Change the plan”/); assert.match(p.doc.querySelector('#pp-fit .pp-press').textContent, /press/);
  } finally { p.done(); }
});

test('on paper a long plan leaves out the explanations, so that two sheets are enough', async () => {
  const p = await open(addressOf(choice()), { today: FROM });
  try { assert.ok([...p.doc.querySelectorAll('.pp-aside')].some((el) => el.textContent === ', then look up only what you forgot')); } finally { p.done(); }
  const css = read('css/practice-plan.css'); assert.match(css.slice(css.indexOf('@media print')), /\.pp-many \.pp-aside \{ display: none; \}/);
});

test('the page: refused storage, another tab, and a kept plan that cannot be read', async () => {
  let p = await open(addressOf(choice()), { storage: null, today: FROM });
  try { p.$('pp-got-use').click(); assert.match(p.text('pp-kept'), /does not keep your plan/); p.tick('day:2026-12-25'); assert.equal(p.doc.querySelector('[data-fk="day:2026-12-25"]').checked, true); p.tick('day:2026-12-26'); assert.equal(p.doc.querySelector('[data-fk="day:2026-12-25"]').checked, true, 'the first checkmark is still there'); assert.match(p.location.search, /^\?new=koryo/, 'a reload finds the choices'); } finally { p.done(); }
  const storage = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...newPlan(choice()) }) }); p = await open('', { storage, today: FROM });
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...setDone(newPlan(choice()), '2026-12-25', true) })); p.tick('day:2026-12-26'); assert.deepEqual(p.kept().done, ['2026-12-25', '2026-12-26'], 'the checkmark of the other tab stays');
    const other = newPlan(choice({ minutes: 10 })); storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...other })); p.tick('day:2026-12-28'); assert.deepEqual(p.kept(), other); assert.match(p.text('pp-said'), /changed in another tab/);
  } finally { p.done(); }
  // Full: the browser still has the old plan, but what is on the page counts.
  const full = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...newPlan(choice()) }) }); full.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; p = await open('', { storage: full, today: FROM });
  try { p.tick('day:2026-12-25'); p.tick('day:2026-12-26'); assert.deepEqual(['25', '26'].map((d) => p.doc.querySelector(`[data-fk="day:2026-12-${d}"]`).checked), [true, true]); assert.match(p.text('pp-kept'), /does not keep your plan/); } finally { p.done(); }
  const broken = memory({ [STORAGE_KEY]: '{' }); p = await open('', { storage: broken, today: FROM });
  try { assert.match(p.text('pp-over'), /cannot be read/); assert.equal(broken.getItem(STORAGE_KEY), '{'); } finally { p.done(); }
});

test('without JavaScript the general plan is there, and nothing that does not work', () => {
  for (const id of ['pp-plan', 'pp-setup']) assert.match(main, new RegExp(`id="${id}"[^>]* hidden>`));
  assert.match(main, /<noscript>[^]*?href="#pp-general"/); assert.match(main, /Your instructor’s plan comes first/);
  const general = main.slice(main.indexOf('id="pp-general"')); assert.ok((general.match(/<li>/g) || []).length >= 7);
  for (const url of ['https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5780548/', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5476736/']) assert.ok(general.includes(`href="${url}"`));
  assert.deepEqual([...main.slice(main.indexOf('id="pp-form"'), main.indexOf('</select>')).matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]), ids);
});

test('ways to the page', () => {
  const link = (page, href) => assert.ok(read(page).includes(`href="${href}"`), `${page}: ${href}`);
  link('belt-test.html', '/practice-plan.html'); link('first-tournament.html', '/practice-plan.html?for=tournament'); link('koryo.html', '/practice-plan.html?new=koryo'); link('about.html', '/practice-plan.html');
  assert.ok(json('data/community.json').posts.some((post) => post.url === 'practice-plan.html'));
  const site = prepareSite(json('data/search-index.json'));
  for (const q of ['practice plan', 'how to learn a form in two weeks', 'plan for black belt test', 'learn all taegeuk forms']) assert.match(searchSite(site, q).groups.find((g) => g.id === 'pages')?.items[0].href || '', /^\/practice-plan\.html/, q);
});

test('the page: the list of my school, up to a level; its last level is new, the ones before are known', async () => {
  const school = JSON.stringify({ version: 1, rev: 1, levels: [{ label: 'White belt', forms: [{ lesson: 'chon-ji' }] }, { label: 'Yellow belt', forms: [{ lesson: 'dan-gun' }, { name: 'Our own form' }] }] }), storage = memory({ 'tkdflow.schoolForms.v1': school });
  let p = await open('', { storage, today: FROM });
  try {
    assert.equal(p.$('pp-school').hidden, false); assert.match(p.text('pp-level'), /White belt \(1 form\).*Yellow belt \(2 forms\)/);
    p.$('pp-level').value = '1'; p.$('pp-take').click(); assert.match(p.text('pp-count'), /^2 forms chosen\. .* takes the last form as new and the forms before it as known\.$/); assert.equal(storage.getItem('tkdflow.schoolForms.v1'), school, 'only read');
  } finally { p.done(); }
  p = await open('', { today: FROM }); try { assert.equal(p.$('pp-school').hidden, true); } finally { p.done(); }
});

/* ---------- a first day, a name, several plans, the paper, and what was not sure ---------- */
const stored = (first, ...more) => ({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...first }), ...(more.length && { [MORE_KEY]: JSON.stringify({ version: 1, more }) }) }), submit = (p) => p.$('pp-setup').dispatchEvent(p.event('submit', {}));
const press = (p, id) => { const el = p.$(id); if (el.type === 'radio') for (const other of p.doc.querySelectorAll(`#${el.parentNode.parentNode.id} input`)) other.checked = other === el; else el.checked = !el.checked; p.fire(el); }, type = (p, id, value) => { p.$(id).value = value; p.fire(p.$(id), 'input'); };
const yellow = choice({ forms: { 'taegeuk-2': 'new' }, date: '2027-02-20', from: '2027-01-04', name: 'Yellow belts' }), child = choice({ forms: { 'taegeuk-3': 'gaps' }, aim: 'tournament', date: '2027-01-16' });

test('a first day that is still to come: the plan, the link, a changed plan and the calendar file keep it', () => {
  const plan = newPlan(yellow), { sessions } = planOf(plan, forms); assert.equal(sessions[0].day, '2027-01-04');
  assert.deepEqual(readAddress(addressOf(yellow), FROM), { choice: yellow, whole: true, over: false });
  assert.equal(parseCalendar(planCalendar({ sessions }, yellow, forms, FROM)).events[0].start, '2027-01-04');
  // One day done early, then the rest spread again: it does not begin tomorrow.
  const again = spreadAgain(setDone(plan, '2027-01-04', true), FROM, forms); assert.equal(again.start, '2027-01-04'); assert.ok(planOf(again, forms).sessions.filter((s) => !s.done).every((s) => s.day >= '2027-01-04'));
  const problem = (over) => choiceProblem({ ...yellow, ...over }, FROM);
  assert.deepEqual([problem({}), problem({ from: '2026-12-23' }), problem({ from: '2027-02-20' }), problem({ from: '2027-03-01' }), problem({ from: '2027-02-30' }), problem({ aim: 'none', date: '', from: '2028-06-01' }), problem({ from: FROM })], ['', 'begun', 'order', 'order', 'begun', 'late', '']);
});

test('the page: “Start on” is today unless another day is chosen; a past one or one after the test is refused; whoever opens the link reads when it begins', async () => {
  let p = await open('?new=taegeuk-2', { today: FROM });
  try {
    assert.equal(p.$('pp-from').value, FROM); assert.equal(p.$('pp-from').getAttribute('min'), FROM); p.$('pp-date').value = '2027-02-20';
    for (const [day, words] of [['2026-12-01', /first day has passed/], ['2027-02-21', /start before the day itself/]]) { p.$('pp-from').value = day; submit(p); assert.match(p.text('pp-problem'), words); assert.ok(p.doc.activeElement === p.$('pp-from')); }
    p.$('pp-from').value = '2027-01-04'; submit(p); assert.equal(p.kept().start, '2027-01-04'); assert.match(p.text('pp-sum'), /begins on Monday, January 4$/); assert.match(p.text('pp-today'), /Next: Monday, January 4/);
    // The day can be changed as long as it is still to come, also when something was done early.
    p.$('pp-change').click(); assert.equal(p.$('pp-from').value, '2027-01-04'); assert.equal(p.$('pp-from-field').hidden, false); p.$('pp-back').click(); p.tick('day:2027-01-04'); p.$('pp-change').click(); assert.equal(p.$('pp-from-field').hidden, false); submit(p); assert.equal(p.kept().choice.from, '2027-01-04'); assert.equal(p.kept().start, '2027-01-04');
    // The test is moved to before that day: no empty plan, but the question for another first day.
    p.$('pp-change').click(); p.$('pp-date').value = '2027-01-03'; submit(p); assert.match(p.text('pp-problem'), /start before the day itself/); assert.ok(p.doc.activeElement === p.$('pp-from')); assert.ok(p.$('pp-from-field').nextElementSibling === p.$('pp-problem'), 'the words stand where the page goes'); assert.equal(p.kept().choice.date, '2027-02-20', 'nothing is changed yet');
    p.$('pp-from').value = '2026-12-26'; submit(p); assert.equal(p.$('pp-plan').hidden, false); assert.equal(p.kept().choice.from, '2026-12-26'); assert.deepEqual(p.kept().kept.map((s) => s.d), [FROM], 'what was done early stays');
    const left = planOf(p.kept(), forms).sessions.filter((s) => !s.done).map((s) => s.day); assert.equal(left[0], '2026-12-26'); assert.equal(left[left.length - 1], '2027-01-02');
  } finally { p.done(); }
  p = await open(addressOf(yellow), { today: FROM }); try { assert.match(p.text('pp-got-text'), /^It begins on Monday, January 4\./); } finally { p.done(); }
  // Once the first day has come, the plan goes on and there is none to choose.
  p = await open('', { storage: memory(stored(setDone(newPlan(yellow), '2027-01-04', true))), today: '2027-01-05' });
  try { p.$('pp-change').click(); assert.equal(p.$('pp-from-field').hidden, true); press(p, 'pp-minutes-30'); submit(p); assert.equal(p.kept().choice.from, '2027-01-04'); assert.equal(p.kept().start, '2027-01-05'); } finally { p.done(); }
});

/** What the button “Calendar file” gives. */
async function calendarOf(p) {
  const make = URL.createObjectURL, drop = URL.revokeObjectURL; let file = null;
  URL.createObjectURL = (blob) => { file = blob; return 'blob:plan'; }; URL.revokeObjectURL = () => {};
  try { p.$('pp-calendar').click(); return parseCalendar(await file.text()).events; } finally { URL.createObjectURL = make; URL.revokeObjectURL = drop; }
}
test('a new plan says that the calendar can remind; once a day is done, and beside a plan that somebody sent, the line is away', async () => {
  let p = await open('?new=taegeuk-2', { today: FROM });
  try { p.$('pp-date').value = '2027-02-20'; submit(p); assert.equal(p.$('pp-remind').hidden, false); assert.match(p.text('pp-remind'), /calendar can remind you\. Press “Calendar file”/); p.tick('day:2026-12-24'); assert.equal(p.$('pp-remind').hidden, true); } finally { p.done(); }
  p = await open(addressOf(yellow), { today: FROM }); try { assert.equal(p.$('pp-remind').hidden, true); } finally { p.done(); }
});
test('the calendar entries of a plan keep their marks when the plan is changed; another plan has others', async () => {
  const storage = memory(), uids = async (p) => (await calendarOf(p)).filter((e) => /practice, about/.test(e.SUMMARY)).map((e) => e.UID), left = (a, b) => a.filter((uid) => !b.includes(uid)).length;
  let p = await open('?new=taegeuk-2', { storage, today: FROM }), first;
  try {
    p.$('pp-date').value = '2027-02-20'; submit(p); first = await uids(p); assert.ok(first.length > 25); assert.match(p.text('pp-copied'), /delete the old days from your calendar first/);
    for (const [id, value] of [['pp-name', 'Mia'], ['pp-date', '2027-02-27']]) { p.$('pp-change').click(); p.$(id).value = value; submit(p); assert.ok(left(first, await uids(p)) <= 1, `${id}: only the last day before the test can fall away`); }
    p.tick('day:2026-12-24'); p.$('pp-change').click(); p.$('pp-one-taegeuk-1').checked = true; p.fire(p.$('pp-one-taegeuk-1')); submit(p); assert.ok(left(await uids(p), first) <= 5, 'one more form, with a day done: only the days of the added week are new');
    p.$('pp-another').click(); p.$('pp-form').value = 'taegeuk-2'; p.fire(p.$('pp-form')); p.$('pp-date').value = '2027-02-20'; submit(p); assert.equal(left(first, await uids(p)), first.length, 'the same choice for a second child');
  } finally { p.done(); }
  // A family that opens the link again, or keeps the plan later, does not get everything twice.
  p = await open(addressOf(yellow), { today: FROM }); try { first = await uids(p); p.$('pp-got-use').click(); assert.deepEqual(await uids(p), first); } finally { p.done(); }
  p = await open(addressOf(yellow), { today: '2027-01-06' }); try { assert.ok((await uids(p)).some((uid) => first.includes(uid))); } finally { p.done(); }
  // A plan from before there were several has no code: its entries are those of the files that were saved then, and they stay when the plan is changed.
  for (const done of [false, true]) {
    p = await open('', { storage: memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...newPlan(choice()) }) }), today: FROM });
    try { assert.match((await uids(p))[0], /^practice-in0g6l-2026-12-25@/); if (done) p.tick('day:2026-12-25'); p.$('pp-change').click(); p.$('pp-date').value = '2027-02-13'; submit(p); assert.match((await uids(p))[0], done ? /^practice-in0g6l-/ : /^practice-in0g6l-2026-12-25@/); assert.equal(p.kept().code, 'in0g6l'); } finally { p.done(); }
  }
  for (const code of ['', 'x'.repeat(9), 'A\nB', 7, ['ab'], null]) assert.equal('code' in readPlan(JSON.stringify({ version: 1, ...newPlan(choice()), code })), false);
});

test('the page: another link in the same tab that differs only in the name after the “#” is read again', async () => {
  const p = await open(addressOf({ ...yellow, name: 'Mia' }), { today: FROM }); let loaded = 0; p.location.reload = () => { loaded += 1; };
  try {
    p.location.hash = '#main'; p.win.dispatchEvent(p.event('hashchange', {})); assert.equal(loaded, 0, 'a link inside the page');
    p.location.hash = '#name=Ben'; p.win.dispatchEvent(p.event('hashchange', {})); assert.equal(loaded, 1);
  } finally { p.done(); }
});

test('a name: on the plan, in the link after the “#”, in the calendar; from a link only a short plain line is taken', async () => {
  const address = addressOf({ ...yellow, name: 'Mia & Ben (Tue.)' }); assert.match(address, /^\?new=taegeuk-2&[^#]*from=2027-01-04#name=/, 'a server never gets what stands after the #'); assert.match(address, /[\dA-F]$/, 'nothing at its end that a message would cut off'); assert.equal(readAddress(address, FROM).choice.name, 'Mia & Ben (Tue.)');
  assert.deepEqual(['  a\n b ', 'x'.repeat(99), '\u200b\u200d', null, {}, '\u202egnp', '\ud83d'].map(cleanName), ['a b', 'x'.repeat(40), '', '', '', 'gnp', '']); assert.doesNotThrow(() => readAddress('?new=koryo&for=test#name=%E0%A4%A', FROM));
  assert.deepEqual([planTitle(yellow, forms), formsTitle(yellow, forms), formsTitle(child, forms), formsTitle(choice(), forms), formsTitle(choice({ forms: { koryo: 'known', 'taegeuk-1': 'known' } }), forms)], ['Yellow belts', 'Taegeuk 2, new', 'Taegeuk 3, with gaps', 'Koryo, with 8 more forms', 'Koryo, with 1 more form']);
  const file = (c, code) => parseCalendar(planCalendar(planOf(newPlan(c, { code }), forms), c, forms, FROM)).events, one = file(yellow, 'a1'), other = file({ ...yellow, name: 'Green belts' }, 'b2');
  assert.match(one[0].SUMMARY, /^Yellow belts: Taekwondo practice, about \d+ minutes$/); assert.equal(one[one.length - 1].SUMMARY, 'Yellow belts: Belt test'); assert.ok(!one.some((e) => other.some((o) => o.UID === e.UID)), 'two plans stand side by side in a calendar');
  let p = await open('?new=taegeuk-2', { today: FROM });
  try {
    p.$('pp-date').value = '2027-02-20'; submit(p); assert.equal(p.text('pp-plan-title'), 'Your plan: Taegeuk 2, new'); assert.equal(p.$('pp-blank').hidden, false); assert.ok(!('name' in p.kept().choice)); assert.doesNotMatch(p.text('pp-sum'), /1 form/);
    p.$('pp-change').click(); p.$('pp-name').value = ' Yellow  belts '; submit(p); assert.equal(p.kept().choice.name, 'Yellow belts'); assert.equal(p.text('pp-plan-title'), 'Your plan: Yellow belts'); assert.match(p.text('pp-sum'), /· Taegeuk 2, new ·/); assert.equal(p.$('pp-blank').hidden, true, 'an empty line only where there is no name');
  } finally { p.done(); }
  p = await open(addressOf({ ...yellow, name: '<img src=x>' }), { today: FROM }); try { assert.equal(p.text('pp-plan-title'), 'A plan somebody sent you: <img src=x>'); assert.equal(p.$('pp-plan').querySelector('img'), null); } finally { p.done(); }
  assert.match(main, /The name is kept only in this browser and in the link to the plan\. Everyone who has the link can read it\./);
});

test('a tab that is still open from the time of one plan writes only that one: the others stay, and so do all numbers', () => {
  const box = memory(stored({ id: 2, ...newPlan(yellow) }, { id: 1, ...newPlan(choice()) }, { id: 3, ...newPlan(child) })), store = createPlanStore(() => box), numbers = () => store.all().map(({ id, plan }) => [id, plan.done.length]);
  const { id, ...known } = JSON.parse(box.getItem(STORAGE_KEY)); assert.equal(id, 2); assert.ok(!('more' in known));
  box.setItem(STORAGE_KEY, JSON.stringify({ ...known, done: ['2027-01-06'] })); assert.deepEqual(numbers(), [[2, 1], [1, 0], [3, 0]]);
  box.removeItem(STORAGE_KEY); assert.deepEqual(numbers(), [[1, 0], [3, 0]], 'it deleted its plan'); store.save(store.load(), 1); assert.equal(JSON.parse(box.getItem(STORAGE_KEY)).id, 1); assert.deepEqual(numbers(), [[1, 0], [3, 0]]);
  // Another tab has written the one name and not yet the other: the plan that was open is not shown twice.
  box.setItem(MORE_KEY, JSON.stringify({ version: 1, more: [{ id: 1, ...newPlan(choice()) }, { id: 3, ...newPlan(child) }] })); assert.deepEqual(numbers(), [[1, 0], [3, 0]]);
  // The browser refuses the second of the two: nothing is lost.
  const before = [STORAGE_KEY, MORE_KEY].map((key) => box.getItem(key)), tight = { getItem: (key) => box.getItem(key), removeItem: (key) => box.removeItem(key), setItem: (key, text) => { if (key === STORAGE_KEY) throw new Error('full'); box.setItem(key, text); } }, full = createPlanStore(() => tight);
  assert.equal(full.save(newPlan(yellow), 3), false); assert.equal(full.state, 'refused'); assert.deepEqual([STORAGE_KEY, MORE_KEY].map((key) => box.getItem(key)), before);
  for (const [first, more, state, count] of [['{', '{', 'broken', 0], [null, '{', 'broken', 0], ['{', before[1], 'ok', 2], [before[0], '{', 'ok', 1], [null, null, 'ok', 0]]) {
    const odd = createPlanStore(() => ({ getItem: (key) => (key === STORAGE_KEY ? first : more) })); assert.equal(odd.all().length, count); assert.equal(odd.state, state);
  }
});

test('several plans in the storage: an old one is the first, six at most, each change leaves the others alone', () => {
  const old = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...newPlan(choice()) }) }), a = createPlanStore(() => old), b = createPlanStore(() => old);
  assert.deepEqual(a.all(), [{ id: 1, plan: newPlan(choice()) }]); assert.equal(a.free(), 2);
  a.save(newPlan(yellow), 2); b.save(setDone(newPlan(choice()), '2026-12-25', true), 1);   // two tabs
  assert.deepEqual(a.all().map(({ id, plan }) => [id, plan.done.length]), [[1, 1], [2, 0]]); assert.deepEqual(a.load(), b.load()); assert.deepEqual(readPlan(old.getItem(STORAGE_KEY)), a.load(), 'the one that was open last');
  while (a.free()) a.save(newPlan(child), a.free()); assert.equal(a.all().length, MOST_PLANS); assert.equal(MOST_PLANS, 6);
  a.clear(2); assert.equal(a.free(), 2); assert.equal(a.all().length, 5); for (const { id } of a.all()) a.clear(id); for (const key of [STORAGE_KEY, MORE_KEY]) assert.equal(old.getItem(key), null);
  const odd = memory(stored({ ...newPlan(choice()), id: 3 }, { id: 3, ...newPlan(yellow) }, { id: 'x', choice: {} }, null, ...Array(9).fill({ id: 99, ...newPlan(child) }))); assert.deepEqual(createPlanStore(() => odd).all().map((p) => p.id), [3, 1, 2, 4, 5, 6]);
});

test('the page: a second plan stands beside the first; open, print and delete each of them', async () => {
  const storage = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...setDone(newPlan(yellow), '2027-01-04', true) }) }), asked = []; let printed = 0; const p = await open('', { storage, today: FROM, confirm: (t) => { asked.push(t); return true; } }), row = (id, key) => p.doc.querySelector(`[data-fk="plan:${id}:${key}"]`);
  p.win.print = () => { printed += 1; };
  try {
    assert.ok(p.$('pp-plans').hidden, 'no list for one plan'); p.$('pp-another').click(); assert.equal(p.text('pp-setup-title'), 'Make another plan'); assert.equal(p.text('pp-count'), ''); assert.equal(p.$('pp-name').value, '');
    p.$('pp-form').value = 'taegeuk-4'; p.fire(p.$('pp-form')); p.$('pp-date').value = '2027-02-20'; submit(p);
    assert.deepEqual(p.all().map(({ id, plan }) => [id, planTitle(plan.choice, forms), plan.done.length]), [[2, 'Taegeuk 4, new', 0], [1, 'Yellow belts', 1]]); assert.match(p.text('pp-plans-list'), /Yellow belts.*Taegeuk 4, new/); assert.equal(row(2, 'open'), null, 'it is open'); assert.equal(row(1, 'open').getAttribute('aria-label'), 'Open: Yellow belts');
    row(1, 'open').click(); assert.equal(p.text('pp-plan-title'), 'Your plan: Yellow belts'); assert.equal(p.kept().choice.name, 'Yellow belts', 'also after a reload'); assert.ok(p.doc.activeElement === p.$('pp-plan-title'));
    p.tick('day:2027-01-06'); assert.deepEqual(p.all().map(({ plan }) => plan.done.length), [2, 0], 'a checkmark belongs to its plan');
    row(2, 'print').click(); assert.equal(printed, 1); assert.equal(p.text('pp-plan-title'), 'Your plan: Taegeuk 4, new');
    row(1, 'delete').click(); assert.match(asked[0], /“Yellow belts” and its checkmarks/); assert.equal(p.all().length, 1); assert.equal(p.text('pp-plan-title'), 'Your plan: Taegeuk 4, new'); assert.ok(p.$('pp-plans').hidden); assert.ok(p.doc.activeElement === p.$('pp-plan-title'));
    p.$('pp-delete').click(); assert.equal(storage.getItem(STORAGE_KEY), null); assert.equal(p.$('pp-setup').hidden, false);
  } finally { p.done(); }
});

test('the page: with six plans there is no room for a seventh, and it says so; a refused storage offers no second one', async () => {
  const six = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, ...newPlan({ ...yellow, name: `Group ${i + 1}` }) })); let p = await open('', { storage: memory(stored(...six)), today: FROM });
  try { assert.ok(p.$('pp-another').hidden && !p.$('pp-plans-full').hidden); assert.equal(p.doc.querySelectorAll('.pp-plans-one').length, 6); } finally { p.done(); }
  p = await open(addressOf(child), { storage: memory(stored(...six)), today: FROM }); try { assert.ok(p.$('pp-got-use').hidden); assert.match(p.text('pp-got-text'), /already keeps six plans/); assert.equal(p.all().length, 6); } finally { p.done(); }
  p = await open(addressOf(child), { storage: null, today: FROM }); try { p.$('pp-got-use').click(); assert.ok(p.$('pp-another').hidden && p.$('pp-plans').hidden); assert.match(p.text('pp-plan-title'), /^Your plan: Taegeuk 3/); } finally { p.done(); }
});

test('the page: another tab makes, changes or deletes a plan', async () => {
  const storage = memory(stored({ id: 1, ...newPlan(yellow) }, { id: 2, ...newPlan(child) })), other = createPlanStore(() => storage), p = await open('', { storage, today: FROM }), told = () => { const e = p.event('storage', {}); e.key = STORAGE_KEY; e.newValue = storage.getItem(STORAGE_KEY); p.win.dispatchEvent(e); };
  try {
    other.save(setDone(newPlan(child), '2026-12-25', true), 2); told(); assert.equal(p.text('pp-plan-title'), 'Your plan: Yellow belts', 'the open one stays open here'); p.tick('day:2027-01-04'); assert.deepEqual(p.all().map(({ id, plan }) => [id, plan.done.length]), [[1, 1], [2, 1]]);
    other.clear(1); told(); assert.equal(p.text('pp-plan-title'), 'Your plan: Taegeuk 3, with gaps');
  } finally { p.done(); }
  // A first plan is being made here while the other tab makes one: neither takes the place of the other.
  const empty = memory(), q = await open('?new=koryo', { storage: empty, today: FROM });
  try { createPlanStore(() => empty).save(newPlan(yellow)); const e = q.event('storage', {}); e.key = STORAGE_KEY; e.newValue = empty.getItem(STORAGE_KEY); q.win.dispatchEvent(e); q.$('pp-date').value = '2027-03-01'; submit(q); assert.equal(q.all().length, 2); } finally { q.done(); }
});

test('the page: a lesson’s link opens the plan that has the form, or offers a separate one', async () => {
  const storage = memory(stored({ id: 1, ...newPlan(yellow) }, { id: 2, ...newPlan(child) })); let p = await open('?new=taegeuk-3', { storage, today: FROM });
  try { assert.equal(p.text('pp-plan-title'), 'Your plan: Taegeuk 3, with gaps'); } finally { p.done(); }
  p = await open('?plan=2', { storage, today: FROM }); try { assert.equal(p.text('pp-plan-title'), 'Your plan: Taegeuk 3, with gaps'); assert.equal(p.location.search, ''); } finally { p.done(); }
  p = await open('?new=taegeuk-4', { storage, today: FROM });
  try { assert.match(p.text('pp-over'), /“Make a separate plan”/); p.$('pp-separate').click(); assert.match(p.text('pp-count'), /^1 form chosen/); p.$('pp-date').value = '2027-02-20'; submit(p); assert.equal(p.all().length, 3); assert.deepEqual(p.kept().choice.forms, { 'taegeuk-4': 'new' }); } finally { p.done(); }
});

test('the paper leads back to this plan: its code holds the link, the browser that keeps the plan finds it with its checkmarks, another one can take its days', async () => {
  const storage = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, ...setDone(newPlan(yellow), '2027-01-04', true) }) }), link = `https://tkdflow.com/practice-plan.html${addressOf(yellow)}`; let p = await open('', { storage, today: '2027-01-05' });
  try {
    assert.equal(p.$('pp-code').querySelectorAll('path')[1].getAttribute('d'), qrPath(qrCode(link)).path);
    for (const place of ['practice-plan', 'forms', 'companions', 'theory', 'words', 'belt-test']) assert.ok(p.text('pp-paper').includes(`tkdflow.com/${place}.html`), place);
  } finally { p.done(); }
  p = await open(addressOf(yellow), { storage, today: '2027-01-20' }); try { assert.equal(p.text('pp-plan-title'), 'Your plan: Yellow belts'); assert.match(p.text('pp-said'), /already keeps this plan/); assert.equal(p.all().length, 1); assert.deepEqual(p.kept().done, ['2027-01-04']); } finally { p.done(); }
  p = await open(addressOf(yellow), { today: '2027-01-20' });
  try {
    assert.match(p.text('pp-weeks'), /Mon, Jan 4/); p.$('pp-got-use').click(); assert.equal(p.kept().start, '2027-01-04');
  } finally { p.done(); }
  assert.ok(sameChoice({ ...yellow, from: '2027-01-10' }, { ...yellow, from: '2027-01-20' }, '2027-01-20')); assert.ok(!sameChoice(yellow, { ...yellow, from: '2027-01-11' }, FROM), 'a later first day is another plan'); assert.ok(!sameChoice(yellow, { ...yellow, name: 'Green belts' }, FROM));
  // Too many forms for a code that a phone can read from paper: none is printed.
  p = await open(addressOf(choice({ forms: all('known'), name: '태권도'.repeat(12) })), { today: FROM }); try { assert.equal(p.$('pp-code').children.length, 0); } finally { p.done(); }
});

test('what was not sure in “Test yourself” is named on the next days, with its part of the lesson, and stays when the days are spread again', () => {
  assert.deepEqual([[1, 2, 4], [1, 2, 3, 7, 9], [5]].map(numbersInWords), ['1, 2, and 4', '1 to 3, 7, and 9', '5']);
  let plan = setMarks(newPlan(child), 'taegeuk-3', [4, 2, 1, 10, 2]); assert.deepEqual(plan.marks, { 'taegeuk-3': [1, 2, 4, 10] }); assert.deepEqual(readPlan(JSON.stringify({ version: 1, ...plan })), plan);
  const words = (tasks, marks = plan.marks) => linesOf(tasks, forms, 'tournament', marks).map(plainWords), mend = { k: 'mend', f: ['taegeuk-2', 'taegeuk-3'], m: 10 }, whole = { k: 'whole', f: ['taegeuk-3'], m: 3 };
  assert.deepEqual(words([mend]), ['Practice what you were not sure about: Taegeuk 3, part 1 (movements 1, 2, and 4), part 2 (movement 10)', 'Practice the parts that had gaps. Find them by the numbers you wrote down, under “Practice” in the lesson: Taegeuk 2']);
  assert.match(words([whole])[0], /Not sure last time: Taegeuk 3, movements 1, 2, 4, and 10$/); assert.doesNotMatch(words([whole, mend])[0], /Not sure/, 'once a day is enough'); assert.match(words([{ ...whole, k: 'trial' }])[0], /If you slip, go on\. Not sure last time: Taegeuk 3, movements 1, 2, 4, and 10$/, 'the trial run is often the last time');
  assert.doesNotMatch(plainWords(taskWords({ k: 'check', f: ['taegeuk-3'], m: 5 }, forms)), /Keep for/, 'a plan that is not kept here'); assert.match(words([{ k: 'check', f: ['taegeuk-3'], m: 5 }], {})[0], /press “Keep for my practice plan”/);
  plan = spreadAgain(plan, FROM, forms); assert.deepEqual(plan.marks['taegeuk-3'], [1, 2, 4, 10]); assert.equal('marks' in setMarks(plan, 'taegeuk-3', []), false);
  for (const marks of [{ koryo: [1] }, { 'taegeuk-3': ['1', -1, 1.5, 1e9] }, 'x', { 'taegeuk-3': 'x' }]) assert.equal('marks' in readPlan(JSON.stringify({ version: 1, ...newPlan(child), marks })), false);
});

test('“they stand at the top” is only said when the next open day shows them', () => {
  const near = setMarks(newPlan(choice({ forms: { 'taegeuk-1': 'known' }, days: [1, 2, 3, 4, 5, 6], date: '2026-12-27' })), 'taegeuk-1', [1]), names = (plan, today, id = 'taegeuk-1') => namesMarks(plan, id, today, forms);
  assert.equal(names(near, FROM), true); assert.equal(names(near, '2026-12-26'), false, 'only the easy day is left'); assert.equal(names(setDone(setDone(near, FROM, true), '2026-12-25', true), FROM), false, 'all but the easy day is done');
  assert.equal(names(setMarks(near, 'taegeuk-1', []), FROM), false);
  // Against the page's own lines, for many plans and each of their days.
  for (const state of STATES) for (const length of [7, 12, 20, 35, 56]) for (const minutes of MINUTES) {
    const plan = setMarks(newPlan(choice({ forms: { 'taegeuk-1': state }, minutes, date: addDays(FROM, length) })), 'taegeuk-1', [1]);
    for (const s of planOf(plan, forms).sessions) {
      const lines = [topLine(topMarks(plan, s), plan.marks, forms), ...linesOf(s.tasks, forms, 'test', plan.marks)].filter(Boolean).map(plainWords);
      assert.equal(names(plan, s.day), lines.some((l) => /what you were not sure about/.test(l)), `${state} ${length} ${minutes} ${s.day}`); assert.ok(lines.filter((l) => /what you were not sure about/.test(l)).length < 2, 'said once');
    }
  }
});

test('marked movements stand at the top of the next practice until that day is checked off, whatever the day is about', async () => {
  const two = choice({ forms: { 'taegeuk-2': 'known', 'taegeuk-3': 'known' }, date: '2027-01-30' }), plan = setMarks(newPlan(two), 'taegeuk-3', [1, 2, 14]);
  const day = (p) => planOf(p, forms).sessions[0].day, first = day(plan), looked = setLooked(setDone(plan, first, true), first, true);
  assert.deepEqual(looked.looked, { 'taegeuk-3': first }); assert.deepEqual(readPlan(JSON.stringify({ version: 1, ...looked })), looked); assert.equal('looked' in setLooked(looked, first, false), false); assert.equal('looked' in setMarks(looked, 'taegeuk-3', [5]), false, 'marked again: at the top again');
  assert.deepEqual(setLooked(looked, '2027-01-02', true).looked, { 'taegeuk-3': first }, 'another day changes nothing'); assert.deepEqual(spreadAgain(looked, first, forms).looked, looked.looked);
  for (const bad of ['x', { koryo: first }, { 'taegeuk-3': 'x' }]) assert.equal('looked' in readPlan(JSON.stringify({ version: 1, ...plan, looked: bad })), false);
  const p = await open('', { storage: memory(stored(plan)), today: first }), top = () => p.$('pp-today').querySelector('li').textContent.replace(/\u00a0/g, ' '), LINE = 'Begin with what you were not sure about, about 5 minutes more: Taegeuk 3, part 1 (movements 1 and 2), part 3 (movement 14)';
  try {
    assert.equal(top(), LINE); assert.deepEqual([...p.$('pp-today').querySelectorAll('li')][0].querySelectorAll('a').map((a) => a.getAttribute('href')), ['/taegeuk-3.html?part=1#player', '/taegeuk-3.html?part=3#player']);
    assert.equal(p.text('pp-today').split('ot sure').length, 2, 'the same movements are not named twice');
    p.tick('today'); assert.equal(top(), LINE, 'the day that is done keeps it'); assert.deepEqual(p.kept().looked, { 'taegeuk-3': first });
    p.tick('today'); assert.equal('looked' in p.kept(), false); assert.equal(top(), LINE); p.tick('today');
  } finally { p.done(); }
  const next = planOf(looked, forms).sessions[1].day, q = await open('', { storage: p.storage, today: next }); try { assert.doesNotMatch(q.text('pp-today'), /Begin with/); } finally { q.done(); }
});

test('the link carries the marked movements, old links stay as they were, and the page says what a link has', async () => {
  const plan = setMarks(setMarks(newPlan(choice()), 'koryo', [1, 2, 3, 4, 14]), 'taegeuk-3', [7]), link = linkOf({ ...plan, choice: { ...plan.choice, name: 'Mia' } });
  assert.equal(link, `${addressOf(choice())}&marks=taegeuk-3.7&marks=koryo.1-4.14#name=Mia`.replace('taegeuk-3.7&marks=koryo.1-4.14', link.includes('marks=koryo.1-4.14&') ? 'koryo.1-4.14&marks=taegeuk-3.7' : 'taegeuk-3.7&marks=koryo.1-4.14'));
  assert.deepEqual(readAddress(link, FROM).marks, plan.marks); assert.equal(linkOf(newPlan(choice())), addressOf(choice())); assert.equal('marks' in readAddress(addressOf(choice()), FROM), false);
  for (const bad of ['keumgang.1', 'koryo', 'koryo.0.x.100.-3', 'constructor.1', 'koryo.9-3', '']) assert.equal('marks' in readAddress(`${addressOf(choice())}&marks=${bad}`, FROM), false, bad);
  assert.equal('marks' in readAddress('?new=koryo&marks=koryo.1', FROM), false, 'only with a whole plan');
  assert.equal(linkOf(plan, { marks: false }), addressOf(choice()), 'for the code on paper');
  const every = ids.reduce((q, id) => setMarks(q, id, Array.from({ length: of(id).moves }, (_, i) => i + 1).filter((n) => n % 2)), newPlan(choice({ forms: all('known'), name: '태권도'.repeat(13) }))); assert.deepEqual([readAddress(linkOf(every), FROM).marks, readAddress(linkOf(every), FROM).choice.name], [every.marks, every.choice.name], 'the longest link is read whole');
  let p = await open(link, { today: FROM });
  try { assert.match(p.text('pp-today'), /Begin with what you were not sure about.*Koryo, part 1/); p.$('pp-got-use').click(); assert.deepEqual(p.kept().marks, plan.marks); p.$('pp-copy').click(); await settle(3); assert.equal(p.$('pp-url').value, `https://tkdflow.com/practice-plan.html${link}`); assert.match(p.text('pp-kept'), /the movements you marked in “Test yourself”\. It has no checkmarks/); } finally { p.done(); }
  // The plan is kept here already: what is marked here stays, a form without marks gets those of the link.
  p = await open(link, { storage: memory(stored(setMarks(newPlan({ ...choice(), name: 'Mia' }), 'koryo', [9]))), today: FROM });
  try { assert.deepEqual(p.kept().marks, { koryo: [9], 'taegeuk-3': [7] }); assert.equal(p.all().length, 1); assert.match(p.text('pp-said'), /and the marked movements from the link\.$/); } finally { p.done(); }
});

test('whoever begins today practices today, unless somebody chose other days; the page says which day is the first', async () => {
  for (let i = 0; i < 7; i++) { const day = addDays(FROM, i), days = usualDays(day), n = new Date(`${day}T12:00:00Z`).getUTCDay(); assert.ok(days.includes(n) && days.length === 4, day); assert.ok(days.some((d) => !days.includes((d + 1) % 7)), day); }
  let p = await open('?new=taegeuk-2', { today: '2026-12-27' });   // a Sunday
  const days = () => [0, 1, 2, 3, 4, 5, 6].filter((d) => p.$(`pp-day-${d}`).checked);
  try {
    assert.deepEqual(days(), [0, 1, 3, 5]); assert.equal(p.text('pp-days-said'), '4 days a week. The first practice is today.');
    p.$('pp-from').value = '2026-12-29'; p.fire(p.$('pp-from')); assert.deepEqual(days(), [2, 3, 5, 6]); assert.equal(p.text('pp-days-said'), '4 days a week. The first practice is on Tuesday, December 29.');
    press(p, 'pp-day-2'); p.$('pp-from').value = '2026-12-27'; p.fire(p.$('pp-from')); assert.deepEqual(days(), [3, 5, 6], 'somebody has chosen'); assert.equal(p.text('pp-days-said'), '3 days a week. The first practice is on Wednesday, December 30.');
    press(p, 'pp-aim-none'); submit(p); assert.match(p.text('pp-sum'), /^Four weeks from December 30, no date/);
  } finally { p.done(); }
  p = await open('?new=taegeuk-2', { today: FROM }); try { for (const d of [4, 5]) press(p, `pp-day-${d}`); p.$('pp-date').value = '2027-02-20'; submit(p); assert.match(p.text('pp-sum'), /begins on Friday, December 25$/); } finally { p.done(); }
});

test('“How well do you know it?” has no answer before somebody gives one; nobody is stopped for it, and the page says what the plan does', async () => {
  let p = await open('', { today: FROM }); const answers = () => [...p.$('pp-states').querySelectorAll('input')].filter((box) => box.checked).map((box) => box.id);
  try {
    p.$('pp-form').value = 'taegeuk-3'; p.fire(p.$('pp-form')); assert.deepEqual(answers(), []); assert.match(p.text('pp-count'), /How well do you know it\? Without an answer, the plan takes it as new\.$/);
    press(p, 'pp-gaps-taegeuk-3'); assert.match(p.text('pp-count'), /know it\?$/);
    press(p, 'pp-reach-all'); assert.deepEqual(answers(), ['pp-gaps-taegeuk-3'], 'an answer stays'); assert.match(p.text('pp-count'), /takes the forms before it as known\.$/);
    p.$('pp-date').value = '2027-02-20'; submit(p); assert.equal(p.text('pp-problem'), ''); assert.deepEqual(p.kept().choice.forms, { 'taegeuk-1': 'known', 'taegeuk-2': 'known', 'taegeuk-3': 'gaps' }); assert.equal(p.text('pp-said'), '');
    p.$('pp-change').click(); assert.equal(answers().length, 3, 'a plan that is made has its answers');
  } finally { p.done(); }
  p = await open('?new=taegeuk-2', { today: FROM });
  try { p.$('pp-date').value = '2027-02-20'; submit(p); assert.deepEqual(p.kept().choice.forms, { 'taegeuk-2': 'new' }); assert.equal(p.text('pp-said'), 'The plan takes Taegeuk 2 as new. Do you know it already? Press “Change the plan”.'); } finally { p.done(); }
  assert.match(main, /<h1>[^<]*<\/h1><p>For a belt test, a tournament, or just for yourself, without a date\./);
});

test('the day before leads to the list of things to pack: the guide’s for a tournament, the belt test page’s for a test', () => {
  for (const [aim, page, id] of [['tournament', 'first-tournament.html', 'ft-s4'], ['test', 'belt-test.html', 'bt-s4']]) for (const f of [[], ['koryo']]) { assert.ok(taskWords({ k: 'easy', f, m: 3 }, forms, aim).some((piece) => piece.href === `/${page}#${id}` && piece.text === 'pack your things'), aim); assert.ok(read(page).includes(`id="${id}"`)); }
  assert.match(main, /Do you teach\? Make a plan for each belt, print it, or send the link to the families\./);
});

test('About tells what the plans keep and what a link holds', () => {
  const told = read('about.html').replace(/<[^>]*>/g, ''); for (const words of [/the name or group if you type one/, /the movements that you keep for it after “Test yourself”/, /a short code for its calendar entries/, /can keep six plans/, /The name stands after the “#”\. Browsers do not send that part/]) assert.match(told, words);
});

test('where parts are repeated, the page also leads to “What comes next?” with that part; paper, calendar and My learning stay as they were', () => {
  const data = JSON.parse(read('data/next-move.json')).forms, { sessions } = work({ forms: { 'taegeuk-3': 'new' }, date: '2027-01-24' }), joins = sessions.flatMap((s) => s.tasks).filter((t) => t.k === 'join');
  assert.ok(joins.length > 1);
  for (const task of joins) {
    const pieces = taskWords(task, forms), [, id, part] = /^\/next-move\.html\?form=([\w-]+)&part=(\d+)$/.exec(pieces.at(-1).href);
    assert.equal(id, task.f[0]); assert.equal(Number(part), task.p); assert.ok(data.find((f) => f.id === id).parts[part - 1], `${id} has no part ${part}`);
    assert.equal(pieces.at(-1).onScreen + pieces.at(-1).text, '. Practice the order: What comes next?'); assert.doesNotMatch(plainWords(pieces), /What comes next/);
  }
  const c = choice({ forms: { 'taegeuk-3': 'new' }, date: '2027-01-24' }), calendar = planCalendar(planOf(newPlan(c), forms), c, forms, FROM).replace(/\r?\n /g, '');
  assert.match(calendar, /Repeat from memory/); assert.doesNotMatch(calendar, /next-move/);
  assert.match(read('css/practice-plan.css').match(/@media print \{[^]*?display: none/)[0], /\.pp-screen,/);
});

/* ---------- a plan that is changed, a link that is late, several plans ---------- */
const green = choice({ forms: { ...all('known', WT.slice(0, 3)), 'taegeuk-4': 'new' }, date: '2027-01-30' }), learnt = (plan) => planOf(plan, forms).sessions.flatMap((s) => s.tasks.filter((t) => t.k === 'learn').map((t) => [s.day, t.p]));

test('the page: only the name changed, or nothing: the days, the checkmarks and the first day stay as they are', async () => {
  const plan = ['2026-12-25', '2026-12-26', '2026-12-30'].reduce((p, day) => setDone(p, day, true), newPlan(green));   // December 28 was missed
  for (const from of [plan, spreadAgain(plan, '2027-01-02', forms), newPlan(green), spreadAgain(newPlan(green), '2027-01-02', forms), setDone(spreadAgain(newPlan(green), '2027-01-02', forms), '2027-01-02', true)]) {
    const days = planOf(from, forms).sessions, p = await open('', { storage: memory(stored(from)), today: '2027-01-05' });
    try {
      p.$('pp-change').click(); submit(p); assert.deepEqual(p.kept(), from); assert.equal(p.text('pp-said'), 'Nothing is changed. The days stay as they were.');
      p.$('pp-change').click(); type(p, 'pp-name', 'Mia'); assert.ok(p.$('pp-again').hidden, 'no day is planned again'); submit(p); assert.equal(p.text('pp-said'), 'The name is changed. The days stay as they were.'); assert.equal(p.text('pp-plan-title'), 'Your plan: Mia');
      const { name, ...rest } = p.kept().choice; assert.deepEqual([name, { ...p.kept(), choice: rest }], ['Mia', from]); assert.deepEqual(planOf(p.kept(), forms).sessions, days);
      p.$('pp-change').click(); type(p, 'pp-name', ''); submit(p); assert.deepEqual(p.kept(), from, 'the name can go again');
    } finally { p.done(); }
  }
});

test('the page: the first day has passed and nothing is checked off: it stays, unless today is chosen; no other past day is taken', async () => {
  const storage = memory(stored(newPlan(green))); let p = await open('', { storage, today: '2026-12-29' });
  try {
    p.$('pp-change').click(); assert.deepEqual([p.$('pp-from').value, p.$('pp-from').getAttribute('min'), p.$('pp-from-field').hidden, p.$('pp-from-hint').hidden], [FROM, FROM, false, false]);
    assert.equal(p.text('pp-from-hint'), 'The plan began on December 24. To begin it again from the start, choose today.'); assert.equal(p.$('pp-from').getAttribute('aria-describedby'), 'pp-from-hint');
    for (const day of ['2026-12-23', '2026-12-26']) { type(p, 'pp-from', day); submit(p); assert.match(p.text('pp-problem'), /first day has passed/, day); assert.deepEqual(p.kept(), newPlan(green)); }
    type(p, 'pp-from', FROM); type(p, 'pp-date', '2027-02-06'); assert.ok(p.$('pp-again').hidden, 'nothing is checked off'); submit(p);
    assert.deepEqual([p.kept().start, p.kept().choice.from, p.kept().choice.date], [FROM, FROM, '2027-02-06']); assert.ok(learnt(p.kept()).some(([day, part]) => day < '2026-12-29' && part === 1), 'part 1 is behind the class'); assert.ok(learnt(p.kept()).every(([day, part]) => day < '2026-12-29' || part > 1));
    assert.equal(p.text('pp-said'), 'The plan is changed. If others have the old link or paper, give them the new one.');
    p.$('pp-change').click(); type(p, 'pp-from', '2026-12-29'); submit(p); assert.equal(p.kept().start, '2026-12-29'); assert.equal(learnt(p.kept())[0][1], 1); p.$('pp-change').click(); assert.ok(p.$('pp-from-hint').hidden, 'it begins today');
  } finally { p.done(); }
  // Spread again without a checkmark: the first day is the one from which the days are now, also in the link.
  const again = spreadAgain(newPlan(green), '2026-12-29', forms); assert.equal(readAddress(linkOf(again), FROM).choice.from, '2026-12-29');
  p = await open('', { storage: memory(stored(again)), today: '2027-01-02' }); try { p.$('pp-change').click(); assert.equal(p.$('pp-from').value, '2026-12-29'); } finally { p.done(); }
  // One more plan, and the next one after a plan that is over, begin today.
  p = await open('', { storage, today: '2026-12-31' }); try { p.$('pp-another').click(); assert.equal(p.$('pp-from').value, '2026-12-31'); assert.ok(p.$('pp-from-hint').hidden); } finally { p.done(); }
  p = await open('', { storage, today: '2027-06-01' }); try { p.$('pp-change').click(); assert.equal(p.$('pp-from').value, '2027-06-01'); assert.ok(p.$('pp-from-hint').hidden); } finally { p.done(); }
});

test('the page: some days are checked off: before the button stands what happens to the others, only when it does, and afterwards what to do with the old link', async () => {
  const again = 'Days that you checked off stay. All other days are planned again from today.', missed = ' Did you practice on a day that is not checked? Check it off first.', kept = (...days) => ({ storage: memory(stored(days.reduce((plan, day) => setDone(plan, day, true), newPlan(green)))) });
  let p = await open('', { ...kept('2026-12-25'), today: '2026-12-29' });
  try {
    p.$('pp-change').click(); assert.ok(p.$('pp-again').hidden); press(p, 'pp-minutes-30'); assert.equal(p.text('pp-again'), again + missed); assert.equal(p.$('pp-again').hidden, false);
    press(p, 'pp-minutes-20'); assert.ok(p.$('pp-again').hidden, 'as it was'); type(p, 'pp-date', '2027-02-06'); assert.equal(p.$('pp-again').hidden, false); submit(p);
    assert.equal(p.text('pp-said'), 'The plan is changed. The open days are planned again from today. If others have the old link or paper, give them the new one.'); assert.deepEqual([p.kept().start, p.kept().kept.map((s) => s.d)], ['2026-12-29', ['2026-12-25']]);
    p.$('pp-another-list').click(); assert.ok(p.$('pp-again').hidden, 'one more plan changes nothing');
  } finally { p.done(); }
  p = await open('', { ...kept('2026-12-25', '2026-12-26'), today: '2026-12-27' }); try { p.$('pp-change').click(); press(p, 'pp-day-0'); assert.equal(p.text('pp-again'), again, 'no day was missed'); } finally { p.done(); }
  p = await open('', { ...kept('2026-12-25'), today: '2026-12-25' }); try { p.$('pp-change').click(); press(p, 'pp-day-0'); assert.match(p.text('pp-again'), /planned again from tomorrow\.$/); submit(p); assert.match(p.text('pp-said'), /planned again from tomorrow\./); } finally { p.done(); }
  assert.ok(main.indexOf('id="pp-again"') > main.indexOf('id="pp-name"') && main.indexOf('id="pp-again"') < main.indexOf('id="pp-make"'));
});

test('a part that was checked off is not learned again when an earlier one was missed: that one is learned, then they are joined', () => {
  const start = newPlan(green), days = learnt(start), plan = [0, 1, 3].reduce((p, i) => setDone(p, days[i][0], true), start); assert.deepEqual(days.slice(0, 4).map(([, part]) => part), [1, 2, 3, 4]);
  const again = spreadAgain(plan, addDays(days[3][0], 1), forms), open = planOf(again, forms).sessions.filter((s) => !s.done), total = partsByNumber('taegeuk-4', of('taegeuk-4').moves).length;
  assert.deepEqual(open.flatMap((s) => s.tasks).filter((t) => t.k === 'learn').map((t) => t.p), Array.from({ length: total }, (_, i) => i + 1).filter((part) => part === 3 || part > 4));
  const third = open.findIndex((s) => s.tasks.some((t) => t.k === 'learn' && t.p === 3)), next = open.slice(third + 1).flatMap((s) => s.tasks).find((t) => t.k === 'join' || t.k === 'first'); assert.ok(next.k === 'first' ? total === 4 : next.p >= 4, JSON.stringify(next));
  assert.deepEqual(readPlan(JSON.stringify({ version: 1, ...again })), again, 'the browser keeps the rule with the plan');
  // A plan that was spread by an earlier version keeps the days it had then: its checkmarks belong to them.
  const { apart, ...older } = again; assert.equal(apart, true); assert.deepEqual(learnt(older).filter(([day]) => day >= again.start).map(([, part]) => part).slice(0, 2), [3, 4]); assert.deepEqual(readPlan(JSON.stringify({ version: 1, ...older })), older);
});

test('what a plan of several forms is called cannot be read as one form and another', () => {
  const called = (lead, others) => formsTitle({ forms: { ...all('known', others), [lead]: 'new' } }, forms);
  assert.deepEqual([called('taegeuk-4', WT.slice(0, 3)), called('taegeuk-2', ['taegeuk-1']), called('taegeuk-3', WT.slice(0, 2)), called('songahm-3', ['songahm-1', 'songahm-2']), called('taegeuk-5', ['taegeuk-1', 'taegeuk-3']), called('taegeuk-5', ['taegeuk-4', 'koryo']), called('koryo', WT), called('dan-gun', ['chon-ji'])],
    ['Taegeuk 4, with Taegeuk 1 to 3', 'Taegeuk 2, with Taegeuk 1', 'Taegeuk 3, with Taegeuk 1 and 2', 'Songahm 3, with Songahm 1 and 2', 'Taegeuk 5, with 2 more forms', 'Taegeuk 5, with 2 more forms', 'Koryo, with 8 more forms', 'Dan-Gun, with 1 more form']);
});

test('the page: a link that is opened after its first day has the days of the paper; it can start today instead, and go back', async () => {
  const p = await open(addressOf(green), { today: '2026-12-29' }), days = () => [...p.doc.querySelectorAll('#pp-weeks .pp-day strong')].map((el) => el.textContent), sent = planOf(newPlan(green), forms).sessions.length;
  try {
    assert.match(p.text('pp-got-text'), /^It began on Thursday, December 24\. Its days are the same as on the printed plan, unless the plan was changed later\./); assert.equal(days()[0], 'Fri, Dec 25'); assert.equal(days().length, sent);
    const other = p.$('pp-got-began'); assert.equal(other.hidden, false); assert.equal(other.textContent, 'Start it today instead'); assert.match(p.$('pp-got-use').className, /btn-primary/); other.focus(); other.click();
    assert.match(p.text('pp-got-text'), /^It starts today now\. Its days are not the same as on the printed plan\./); assert.equal(days()[0], 'Wed, Dec 30'); assert.equal(p.text('pp-said'), 'The plan starts today now.'); assert.ok(p.doc.activeElement === other);
    assert.equal(other.textContent, 'Back to the days as they were sent'); other.click(); assert.equal(days()[0], 'Fri, Dec 25'); assert.match(p.text('pp-got-text'), /^It began on/); assert.equal(other.textContent, 'Start it today instead');
    p.$('pp-got-use').click(); assert.equal(p.kept().start, FROM); assert.ok(p.doc.querySelector('[data-fk="spread"]'), 'whoever has not practiced can still spread the rest');
  } finally { p.done(); }
  const q = await open(addressOf(green), { today: '2026-12-29' }); try { q.$('pp-got-began').click(); q.$('pp-got-use').click(); assert.equal(q.kept().start, '2026-12-29'); } finally { q.done(); }
  // Before a practice day has passed there is nothing to choose.
  const early = await open(addressOf(green), { today: '2026-12-25' }); try { assert.ok(early.$('pp-got-began').hidden); assert.match(early.text('pp-got-text'), /^It begins today\./); } finally { early.done(); }
});

test('the page: the new link of a plan that was begun again, or spread again, is not taken for the old plan that a family keeps', async () => {
  const again = { ...green, from: '2026-12-29' }, opened = async (plan, link, today) => { const p = await open(link, { storage: memory(stored(plan)), today }); try { return p.$('pp-got').hidden ? 'kept' : 'new'; } finally { p.done(); } };
  assert.equal(linkOf(spreadAgain(newPlan(green), '2026-12-29', forms)), addressOf(again));
  for (const today of ['2026-12-28', '2026-12-29', '2026-12-31']) assert.equal(await opened(newPlan(green), addressOf(again), today), 'new', today);
  // The same plan is still found: by its own link, by the one from before it was spread, and by the old link when it was started later here.
  const spread = spreadAgain(newPlan(green), '2026-12-29', forms);
  for (const [plan, link] of [[newPlan(green), addressOf(green)], [spread, linkOf(spread)], [spread, addressOf(green)], [newPlan(again), addressOf(green)], [newPlan(again), addressOf(again)]]) for (const today of ['2026-12-29', '2026-12-31']) assert.equal(await opened(plan, link, today), 'kept', `${link} ${today}`);
});

test('the order of the page: today, the buttons with their line, then the weeks; what is said about making a plan is away when one is kept, from the beginning', async () => {
  const at = ['pp-plans-list', 'pp-another-list', 'pp-plan-title', 'pp-got', 'pp-said', 'pp-today', 'pp-print', 'pp-copy', 'pp-calendar', 'pp-change', 'pp-another', 'pp-delete', 'pp-copied', 'pp-weeks', 'pp-kept'].map((id) => main.indexOf(`id="${id}"`)); assert.deepEqual(at, [...at].sort((a, b) => a - b)); assert.ok(at[0] > 0);
  assert.match(html.split('</head>')[0], /<script src="\/js\/plan-early\.js"><\/script>/); assert.match(read('css/practice-plan.css'), /\.plan-kept \.pp-first \{ display: none; \}/);
  const early = (search, storage) => { const list = new Set(); new Function('document', 'location', 'localStorage', read('js/plan-early.js'))({ documentElement: { classList: { add: (c) => list.add(c) } } }, { search }, storage); return list.has('plan-kept'); };
  const refused = { getItem() { throw new Error('refused'); } }, inDays = (n) => ({ ...green, date: addDays(localDay(), n) });   // this file looks at the real clock
  const kept = memory(stored(newPlan(green))); assert.deepEqual([early('', kept), early('?plan=2', kept), early('?new=koryo', kept), early('', memory()), early('', refused)], [true, true, false, false, false]);
  // A whole plan that somebody sent opens as a plan too, also for somebody without one of their own; one whose day has come opens the choices, and so does a link that only names a form.
  for (const storage of [kept, memory(), refused]) assert.deepEqual([inDays(40), { ...green, aim: 'none', date: '' }, inDays(0), inDays(-3)].map((c) => early(addressOf(c), storage)).concat(early('?new=koryo&for=test&date=2099-01-01', storage)), [true, true, false, false, false]);
  assert.equal(early('?from=2026-12-24&for=none', memory()), false, 'without a form it is no plan');
  const p = await open('', { storage: kept, today: FROM }), away = () => p.doc.documentElement.classList.contains('plan-kept');
  try {
    assert.equal(away(), true); assert.equal(p.$('pp-another').hidden, false); p.$('pp-another').click(); assert.equal(away(), false); p.$('pp-form').value = 'taegeuk-2'; p.fire(p.$('pp-form')); p.$('pp-date').value = '2027-02-20'; submit(p); assert.equal(away(), true);
    assert.ok(p.$('pp-another').hidden && !p.$('pp-plans-more').hidden, 'with a list it stands under the list');
  } finally { p.done(); }
  const q = await open(addressOf(green), { today: FROM }), made = () => q.doc.documentElement.classList.contains('plan-kept');
  try { assert.equal(made(), true, 'nothing about making a plan stands above one that somebody sent'); q.$('pp-got-own').click(); assert.equal(made(), false, 'a plan of my own'); } finally { q.done(); }
  const r = await open(addressOf(green), { today: FROM }); try { r.$('pp-got-use').click(); assert.equal(r.doc.documentElement.classList.contains('plan-kept'), true); } finally { r.done(); }
});

test('the page: the list says how each plan stands today, and has its link; whoever prints or copies there stays there', async () => {
  const ben = { ...yellow, from: FROM, name: 'Ben' }, over = { ...child, date: '2026-12-24', from: '2026-12-01', name: 'Old' }, later = { ...yellow, name: 'Later' }, plans = [setDone(newPlan(green), '2026-12-25', true), newPlan(ben), newPlan(over), newPlan(later)];
  assert.deepEqual(plans.map((plan) => standWords(plan, forms, '2026-12-25')), ['done for today', `today, about ${planOf(newPlan(ben), forms).sessions.find((s) => s.day === '2026-12-25').minutes} minutes`, 'over', 'next on Mon, Jan 4']);
  const p = await open('', { storage: memory(stored(...plans.map((plan, i) => ({ id: i + 1, ...plan })))), today: '2026-12-25' }), copied = [], button = (id, key) => p.doc.querySelector(`[data-fk="plan:${id}:${key}"]`), last = () => p.$('pp-copied').closest('li'); let printed = '', scrolled = 0;
  globalThis.navigator.clipboard = { writeText: async (text) => { copied.push(text); } }; p.win.print = () => { printed = p.text('pp-plan-title'); }; p.$('pp-plan-title').scrollIntoView = () => { scrolled += 1; };
  try {
    assert.deepEqual([...p.doc.querySelectorAll('.pp-stands')].map((el) => el.textContent), plans.map((plan) => standWords(plan, forms, '2026-12-25')));
    button(2, 'copy').focus(); button(2, 'copy').click(); await settle(4); assert.deepEqual(copied, [`https://tkdflow.com/practice-plan.html${addressOf(ben)}`]); assert.equal(p.text('pp-copied'), 'Link to “Ben” copied. It opens this plan without your checkmarks.'); assert.ok(last() === button(2, 'copy').closest('li'), 'the words stand in the row'); assert.ok(p.doc.activeElement === button(2, 'copy')); assert.match(p.text('pp-plan-title'), /Taegeuk 4/, 'the open plan stays open');
    globalThis.navigator.clipboard.writeText = async () => { throw new Error('refused'); }; button(2, 'copy').click(); await settle(4); assert.equal(p.$('pp-copy-box').hidden, false); assert.equal(p.$('pp-url').value, copied[0]);
    const toggle = () => { const box = p.$('pp-today').querySelector('input'); box.checked = !box.checked; p.fire(box); }; toggle(); assert.ok(p.$('pp-copy-box').hidden && !last(), 'the box with Ben’s link does not move under the open plan'); assert.equal(p.text('pp-copied'), ''); toggle();
    globalThis.navigator.clipboard.writeText = async (text) => { copied.push(text); };
    button(4, 'print').focus(); button(4, 'print').click(); assert.equal(printed, 'Your plan: Later'); assert.ok(p.doc.activeElement === button(4, 'print')); assert.equal(scrolled, 0);
    p.$('pp-copy').click(); await settle(4); assert.equal(p.text('pp-copied'), 'Link copied. It opens this plan without your checkmarks.'); assert.ok(!last(), 'beside the button that was pressed'); assert.equal(copied[1], `https://tkdflow.com/practice-plan.html${addressOf(later)}`);
  } finally { p.done(); }
});

test('the line of the home page for several plans: one that is open today counts more than one that is done', () => {
  const ben = { ...green, name: 'Ben' }, day = '2026-12-25', about = (c) => planOf(newPlan(c), forms).sessions.find((s) => s.day === day).minutes, line = (...plans) => { const { before, name, after, id } = homeLine(plans.map((plan, i) => ({ id: i + 1, plan })), forms, day); return [before + name + after, id, name]; };
  const done = (c) => setDone(newPlan(c), day, true), later = (c) => newPlan({ ...c, days: [1, 2] }), over = newPlan({ ...green, from: '2026-12-01', date: '2026-12-20' });
  assert.deepEqual(line(newPlan(ben)), [nextWords(newPlan(ben), forms, day), 0, ''], 'one plan: as it was');
  assert.deepEqual(line(done(green), newPlan(ben)), [`Practice today: Ben, about ${about(ben)} minutes`, 2, 'Ben']); assert.deepEqual(line(newPlan(green), over, later(ben)), [`Practice today: Taegeuk 4, about ${about(green)} minutes`, 1, 'Taegeuk 4']);
  assert.deepEqual(line(newPlan(green), newPlan(ben), done(ben)), [`Practice today: 2 plans, about ${about(green) + about(ben)} minutes`, 0, '']);
  assert.deepEqual([line(done(green), done(ben)), line(later(ben), done(green)), line(later(green), later(ben)), line(over, over)].map(([text]) => text), ['My practice plans: done for today', 'My practice plans: done for today', 'My practice plans: next on Mon, Dec 28', 'My practice plans are over: make a new one']);
});

test('the page: words stand beside the date box while it is empty, because an iPhone shows nothing in it', async () => {
  let p = await open('', { today: FROM });
  try {
    assert.equal(p.$('pp-date-hint').hidden, false); assert.equal(p.text('pp-date-hint'), 'Press the box to choose the day. If you do not know it yet, leave the box empty. The plan is then four weeks long, and you can add the date later.'); assert.equal(p.$('pp-date').getAttribute('aria-describedby'), 'pp-date-hint');
    p.$('pp-date').value = '2027-02-20'; p.fire(p.$('pp-date')); assert.equal(p.$('pp-date-hint').hidden, true);
    p.$('pp-date').value = ''; p.fire(p.$('pp-date')); assert.equal(p.$('pp-date-hint').hidden, false);
    press(p, 'pp-aim-none'); assert.equal(p.$('pp-date-hint').hidden, true); press(p, 'pp-aim-test'); assert.equal(p.$('pp-date-hint').hidden, false);
  } finally { p.done(); }
  p = await open('', { storage: memory(stored(newPlan(green))), today: FROM }); try { p.$('pp-change').click(); assert.equal(p.$('pp-date-hint').hidden, true, 'a plan with a day'); } finally { p.done(); }
});

test('the page: without a plan the form of the chosen belt stands there first, as a guess; a link, a plan and one more plan have their own', async () => {
  const belt = { 'tkdflow.myBelt.v1': JSON.stringify({ belt: 'wt-green' }) }, now = (p) => [p.$('pp-form').value, p.text('pp-count')], guess = '1 form chosen. How well do you know it? Without an answer, the plan takes it as new.';
  assert.match(main, /<label for="pp-form">The form to learn or to show<\/label>/, 'also for somebody who shows it to nobody');
  let p = await open('', { storage: memory(belt), today: FROM });
  try {
    assert.deepEqual(now(p), ['taegeuk-3', guess]); assert.equal(p.kept(), null, 'nothing is kept before the button'); assert.ok(!p.$('pp-setup').hidden && p.$('pp-plan').hidden);
    p.$('pp-form').value = 'koryo'; p.fire(p.$('pp-form')); press(p, 'pp-aim-none'); submit(p); assert.deepEqual(Object.keys(p.kept().choice.forms), ['koryo'], 'easy to change');
    p.$('pp-another').click(); assert.equal(p.$('pp-form').value, '', 'one more plan is for something else'); p.$('pp-back').click(); p.$('pp-delete').click(); assert.deepEqual(now(p), ['taegeuk-3', guess], 'without a plan it is as in the beginning');
  } finally { p.done(); }
  for (const [query, storage, want] of [['?for=tournament', memory(belt), 'taegeuk-3'], ['?new=koryo', memory(belt), 'koryo'], ['', memory(), ''], ['', null, '']]) { p = await open(query, { storage, today: FROM }); try { assert.equal(p.$('pp-form').value, want, query); } finally { p.done(); } }
  p = await open('', { storage: memory({ ...belt, ...stored(newPlan(green)) }), today: FROM }); try { assert.ok(p.$('pp-setup').hidden); assert.deepEqual(p.kept().choice.forms, green.forms); } finally { p.done(); }
});

test('the page: the empty form says where a plan of another device is', async () => {
  const words = /^Did you make a plan on another device\? It stays in the browser there\. Open it there and copy its link, or scan the code on the printed plan\.$/;
  let p = await open('', { today: FROM }); try { assert.match(p.text('pp-elsewhere'), words); assert.equal(p.$('pp-elsewhere').hidden, false); assert.ok(p.$('pp-setup-title').nextElementSibling === p.$('pp-elsewhere')); } finally { p.done(); }
  p = await open('', { storage: memory(stored(newPlan(green))), today: FROM }); try { p.$('pp-change').click(); assert.ok(p.$('pp-elsewhere').hidden); } finally { p.done(); }
});

test('on paper nothing covers the code: its white border stays, and the box about what does not fit stands beside it', () => {
  const paper = read('css/practice-plan.css').split('@media print {')[1], rule = (name) => new RegExp(`\\n  \\.${name.replace(' ', '\\ ')} \\{([^}]*)\\}`).exec(paper)[1];
  assert.doesNotMatch(rule('pp-code svg'), /margin/, 'with -2mm the first row of squares was cut off: a code of 77 squares could not be read');
  assert.match(rule('pp-fit'), /display: flow-root/);
});

test('on paper the last line is the day itself, if there is a date', async () => {
  const lines = async (c) => { const p = await open(addressOf(c), { today: FROM }); try { const list = [...p.doc.querySelectorAll('#pp-weeks li')].filter((li) => /pp-(day|the-day)$/.test(li.className)); return [p.doc.querySelectorAll('.pp-the-day').length, list[list.length - 1].textContent]; } finally { p.done(); } };
  assert.deepEqual(await lines(green), [1, 'Sat, Jan 30: belt test']); assert.deepEqual(await lines(child), [1, 'Sat, Jan 16: tournament']); assert.equal((await lines(choice({ aim: 'none', date: '' })))[0], 0);
  const [screen, paper] = read('css/practice-plan.css').split('@media print {'); assert.match(screen, /\.pp-box, \.pp-the-day \{ display: none; \}/); assert.match(paper, /\.pp-the-day \{ display: block;/);
});

test('the page: whoever gives no date gets a plan at the first press; it keeps what it is for, says that it has no date, and takes the date later', async () => {
  const storage = memory(); let p = await open('?new=koryo', { storage, today: FROM });
  try {
    submit(p); assert.equal(p.text('pp-problem'), ''); assert.ok(!p.$('pp-plan').hidden && p.$('pp-setup').hidden, 'no refusal');
    assert.deepEqual([p.kept().choice.aim, p.kept().choice.goal, p.kept().choice.date], ['none', 'test', '']); assert.equal(p.text('pp-sum'), 'Belt test, no date yet · four weeks from December 24 · 4 days a week, up to 20 minutes');
    assert.equal(p.$('pp-undated').hidden, false); assert.equal(p.$('pp-undated').textContent, 'When you know the day: Add the date');
    // Nothing is changed as long as the box stays empty: also the answer “Belt test” is no change.
    p.$('pp-change').click(); assert.ok(p.$('pp-aim-test').checked && !p.$('pp-aim-none').checked && !p.$('pp-date-field').hidden); submit(p); assert.match(p.text('pp-said'), /^Nothing is changed\./);
    p.tick('today'); const done = p.kept().done;
    p.$('pp-add-date').click(); assert.ok(!p.$('pp-setup').hidden && p.doc.activeElement === p.$('pp-date'), 'at the box for the date'); assert.equal(p.$('pp-date').value, '');
    p.$('pp-date').value = '2027-02-06'; p.fire(p.$('pp-date')); assert.match(p.text('pp-again'), /^Days that you checked off stay\./); submit(p);
    assert.deepEqual([p.kept().choice.aim, 'goal' in p.kept().choice, p.kept().choice.date, p.kept().kept.map((s) => s.d)], ['test', false, '2027-02-06', done], 'what is done stays');
    assert.match(p.text('pp-sum'), /^Belt test on Saturday, February 6, 2027 ·/); assert.equal(p.$('pp-undated').hidden, true);
    // And back: the date is taken out again.
    p.$('pp-change').click(); p.$('pp-date').value = ''; p.fire(p.$('pp-date')); submit(p); assert.match(p.text('pp-sum'), /^Belt test, no date yet ·/);
  } finally { p.done(); }
  p = await open('?for=tournament&new=koryo', { today: FROM });
  try {
    submit(p); assert.match(p.text('pp-sum'), /^Tournament, no date yet ·/); assert.match(p.text('pp-weeks'), /Trial run, like the tournament:/); assert.doesNotMatch(p.text('pp-weeks'), /theory questions/, 'the days are those of a tournament');
    p.$('pp-another').click(); p.$('pp-form').value = 'taegeuk-2'; p.fire(p.$('pp-form')); press(p, 'pp-aim-none'); submit(p); assert.match(p.text('pp-sum'), /^Four weeks from December 24, no date ·/, 'a plan for nothing special is as it was'); assert.equal(p.$('pp-undated').hidden, true); assert.equal('goal' in p.kept().choice, false);
    assert.deepEqual([...p.doc.querySelectorAll('.pp-plans-one .pp-small')].map((el) => el.textContent), ['Tournament, no date yet', 'Open below · No date']);
  } finally { p.done(); }
});

test('the page: a date that is only half there is asked for, and nothing is made without it', async () => {
  const p = await open('?new=koryo', { today: FROM }), refused = () => { submit(p); assert.match(p.text('pp-problem'), /^This date is not complete\. .* delete what is in the box\.$/); assert.ok(p.doc.activeElement === p.$('pp-date')); assert.equal(p.$('pp-date-hint').hidden, true, 'not “leave the box empty” as well'); assert.equal(p.kept(), null); };
  try {
    p.$('pp-date').validity = { badInput: true }; refused(); assert.ok(p.$('pp-date-field').nextElementSibling === p.$('pp-problem'), 'the words stand below the box');   // “02/dd/yyyy”: the browser gives no value, but knows that something is typed
    p.$('pp-date').validity = { badInput: false }; p.$('pp-date').value = '0027-02-06'; refused();   // “02/06/27” is the year 27
    p.$('pp-date').value = '2027-02-06'; submit(p); assert.equal(p.kept().choice.date, '2027-02-06'); assert.equal(p.text('pp-problem'), '');
  } finally { p.done(); }
  const q = await open('?new=koryo', { today: FROM }); try { q.$('pp-date').validity = { badInput: true }; press(q, 'pp-aim-none'); assert.equal(q.text('pp-nodate'), 'For yourself, without a belt test or a tournament. The plan is then four weeks long.', 'who does not know the day yet has the box above, and keeps what the plan is for'); submit(q); assert.equal(q.kept().choice.aim, 'none', 'the box is away, and what stood in it does not count'); } finally { q.done(); }
});

test('a plan without its date yet goes through the address, the storage, the way to another device and an old tab', async () => {
  const c = withGoal(choice({ aim: 'tournament', date: '' })), { goal, ...plain } = c, plan = newPlan(c, { code: 'abc' });
  assert.deepEqual([c.aim, goal, aimOf(c), aimOf(plain), aimOf(choice())], ['none', 'tournament', 'tournament', 'none', 'test']); assert.deepEqual(withGoal({ ...c, aim: 'test', date: '2027-02-06' }), choice(), 'with a day there is no goal'); assert.equal('goal' in withGoal({ ...c, aim: 'none' }), false);
  assert.match(addressOf(c), /&for=none&goal=tournament&days=/); assert.doesNotMatch(addressOf(plain) + addressOf(choice()), /goal/, 'the other links are as they were');
  const asked = readAddress(addressOf(c), FROM); assert.ok(asked.whole); assert.deepEqual(asked.choice, c); assert.equal(choiceProblem(c, FROM), '');
  assert.equal(readAddress(addressOf(c).replace('tournament', 'party'), FROM).choice.goal, undefined); assert.equal(readAddress(`${addressOf(choice())}&goal=tournament`, FROM).choice.goal, undefined, 'a plan with a date has only its aim');
  assert.deepEqual(readPlan(JSON.stringify({ version: 1, ...plan })), plan); for (const [bad, want] of [[{ goal: 'party' }, plain], [{ aim: 'test', date: '2027-02-06', goal: 'tournament' }, choice()]]) assert.deepEqual(readPlan(JSON.stringify({ version: 1, ...plan, choice: { ...c, ...bad } })).choice, want);
  const { pack, unpack, tidy, mergePlans } = await import('../js/lib/carry.js'), [brought] = tidy(unpack(pack({ plans: [plan] }))).plans; assert.deepEqual(brought, plan); assert.equal(mergePlans([{ id: 1, plan }], [brought]).count.same, 1);
  // Before there were goals this was read as a plan without a date: the same days, and no plan is lost.
  assert.deepEqual(planOf(plan, forms).sessions.map((s) => s.day), planOf(newPlan(plain), forms).sessions.map((s) => s.day));
  const { events } = parseCalendar(planCalendar(planOf(plan, forms), c, forms, FROM)); assert.equal(events.length, planOf(plan, forms).sessions.length, 'no entry for a day that nobody knows');
});

test('the page for the belt test offers the forms of the plan for the test, also while that plan has no date', async () => {
  const { ownForms } = await import('../js/lib/belt-test.js'), ids = ['taegeuk-3', 'koryo'], tournament = newPlan(choice({ aim: 'tournament', forms: { koryo: 'new' } })), test = newPlan(withGoal(choice({ date: '', forms: { 'taegeuk-3': 'new' } })));
  const kept = { plan: JSON.stringify({ version: 1, id: 1, ...tournament }), more: JSON.stringify({ version: 1, more: [{ id: 2, ...test }] }) };
  assert.deepEqual([ownForms(kept, ids, false, FROM).forms, ownForms(kept, ids, true, FROM).forms], [['taegeuk-3'], ['koryo']]);
});

test('the page: a plan that somebody sent stands first, with one short line about warming up, and nobody reads there how to make one', async () => {
  const warm = 'Warm up first. If something hurts, stop.', title = main.indexOf('id="pp-plan-title"'), line = main.indexOf('id="pp-warm"');
  assert.ok(main.indexOf('id="pp-plan"') < title && title < line && line < main.indexOf('id="pp-got"')); assert.equal((main.slice(0, main.indexOf('id="pp-plan"')).match(/<p class="pp-first">/g) || []).length, 2, 'both paragraphs above the plan go with .plan-kept');
  let p = await open(addressOf({ ...green, date: '2027-01-30', from: FROM }), { today: FROM });
  try {
    assert.match(p.text('pp-plan-title'), /^A plan somebody sent you: /); assert.equal(p.$('pp-warm').hidden, false); assert.equal(p.text('pp-warm'), warm); assert.equal(p.$('pp-warm').querySelector('a').getAttribute('href'), '/warm-up.html');
    assert.doesNotMatch(p.text('pp-today'), /Warm up/, 'once is enough'); assert.match(p.text('pp-today'), /about \d+ minutes/); assert.equal(p.$('pp-undated').hidden, true);
    p.$('pp-got-use').click(); assert.equal(p.$('pp-warm').hidden, true); assert.match(p.text('pp-today'), /Warm up first, and stop if something hurts\./);
  } finally { p.done(); }
  p = await open(addressOf(withGoal(choice({ date: '' }))), { today: FROM });
  try { assert.match(p.text('pp-sum'), /^Belt test, no date yet/); assert.equal(p.$('pp-undated').hidden, true, 'it cannot be changed before it is used'); p.$('pp-got-use').click(); assert.equal(p.$('pp-undated').hidden, false); } finally { p.done(); }
  const paper = read('css/practice-plan.css').split('@media print {')[1]; assert.match(paper, /\.pp-first, \.pp-warm, \.pp-undated, [^{]*\{ display: none !important; \}/, 'on paper it is as before');
});
