/* “Practice now”: the steps (js/lib/today.js), the part of practice.html, and the line that leads through the pages of the steps (js/today-line.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { installDom, settle } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { createTodayStore, fromAddress, goOnAt, kicksIn, LENGTHS, makePractice, nextPart, partsFor, TODAY_KEY } from '../js/lib/today.js';
import { BELTS } from '../js/lib/belt-list.js';
import { chosen, fromAddress as drillFrom, movesFor } from '../js/lib/drill.js';
import { KICKS } from '../js/lib/form-kicks.js';
import { titleOf } from '../js/lib/form-name.js';
import { createPlanStore, newPlan } from '../js/lib/practice-plan.js';
import { buildDrill, KICKS_FILE, renderKicks } from '../scripts/build-drill.mjs';
import { kindOfGroup, lessonPoses } from '../scripts/build-technique-index.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const forms = JSON.parse(read('data/forms.json')).filter((form) => form.lessonUrl), DAY = '2026-12-24';
const mainOf = (page) => { const html = read(page); return html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7); };
const memory = (init = {}) => { const m = new Map(Object.entries(init)); return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const choices = forms.flatMap((form) => [0, ...partsFor(form.id).map(({ n }) => n)].map((part) => ({ form: { id: form.id, name: form.name }, part })));

/* ── the steps ── */
test('every practice has steps whose minutes add up and begins with the warm-up; from 10 minutes on it has four to six and ends with cooling down', () => {
  for (const minutes of LENGTHS) for (const choice of [{}, ...choices]) {
    const { steps } = makePractice({ minutes, ...choice }, DAY), what = `${minutes} ${choice.form?.id} ${choice.part}`;
    if (minutes === 5) { assert.equal(steps.length, 2, what); assert.equal(steps[0].href, '/warm-up.html?length=short'); assert.doesNotMatch(steps[1].href, /warm-up/, 'the warm-up and one exercise'); }
    else { assert.ok(steps.length >= 4 && steps.length <= 6, what); assert.equal(steps.at(-1).href, '/warm-up.html#wu-after'); }
    assert.equal(steps.reduce((sum, step) => sum + step.minutes, 0), minutes, what);
    assert.match(steps[0].href, /^\/warm-up\.html\?length=(short|full)$/);
    assert.ok(steps.every((step) => step.minutes > 0 && !step.done && existsSync(new URL(`..${step.href.split(/[?#]/)[0]}`, import.meta.url))), what);
    assert.equal(new Set(steps.map((step) => step.name)).size, steps.length, `${what}: no name twice`);
  }
});
test('each step opens its page with settings that the page knows', () => {
  const drill = read('js/lib/drill.js') + read('js/pages/drill.js') + read('drill.html');
  for (const minutes of LENGTHS) for (const choice of [{}, ...choices]) for (const { href } of [true, false].flatMap((kicks) => makePractice({ minutes, ...choice, kicks }, DAY).steps)) {
    const url = new URL(href, 'https://x.test'), get = (key) => url.searchParams.get(key), id = url.pathname.slice(1, -5);
    if (id === 'drill') { assert.ok(['2', '5', '10'].includes(get('minutes')), href); assert.ok(drill.includes(get('set'))); if (get('part')) assert.match(get('part'), /^(stance|block|kick|hand)$/); }
    else if (id === 'next-move') assert.ok(get('part') === 'all' || partsFor(get('form')).some(({ n }) => String(n) === get('part')), href);
    else if (get('moves')) { const last = Number(/^1-(\d+)$/.exec(get('moves'))[1]); assert.ok(partsFor(id).some((part) => part.last === last), href); }
    else if (get('part')) assert.ok(partsFor(id).some(({ n }) => String(n) === get('part')), href);
  }
});
test('the kicks are counted in the lessons: each pose that has one, in the part where its movement stands; the lists of Your first class say the same', () => {
  assert.equal(read(KICKS_FILE), renderKicks(buildDrill())); assert.deepEqual(Object.keys(KICKS).sort(), forms.map((form) => form.id).sort());
  for (const form of forms) {
    const kicks = lessonPoses(form).slice(1, -1).flatMap(({ pose, techniques }) => techniques.filter((name) => kindOfGroup(name) === 'kicks').map(() => pose.official[0]));
    assert.equal(kicksIn(form.id), kicks.length, form.id); assert.notEqual(kicks.length, 1, `${form.id}: the page says “kicks”`);
    for (const { n, first, last } of partsFor(form.id)) assert.equal(kicksIn(form.id, n, n), kicks.filter((at) => at >= first && at <= last).length, `${form.id}, part ${n}`);
  }
  const list = (word) => [...new RegExp(`<li><strong>${word}[^]*?</li>`).exec(read('first-class.html'))[0].matchAll(/href="\/([a-z0-9-]+)\.html"/g)].map((m) => m[1]);
  for (const [word, n] of [['No kick', 0], ['Two kicks', 2], ['Four kicks', 4]]) for (const id of list(word)) assert.equal(kicksIn(id), n, id);
});
test('without kicks: the same steps in the same minutes, but none has a kick: not the warm-up, not the calls. A form says how many it has and what to do there', () => {
  const data = JSON.parse(read('data/drill.json'));
  for (const minutes of LENGTHS) for (const choice of [{}, ...choices]) {
    const { steps, kicks } = makePractice({ minutes, ...choice, kicks: false }, DAY), usual = makePractice({ minutes, ...choice }, DAY).steps, what = `${minutes} ${choice.form?.id} ${choice.part}`;
    assert.equal(kicks, false); assert.deepEqual(steps.map((step) => step.minutes), usual.map((step) => step.minutes), what);
    assert.match(steps[0].href, /^\/warm-up\.html\?length=(short|full)&kicks=no$/, what);
    // js/pages/drill.js then has a word for careful knees beside the stances.
    if (!choice.form) { const first = (all) => all.filter((step) => step.href.includes('?set=first')).map((step) => step.href.endsWith('&kicks=no')); assert.ok(first(steps).length && first(steps).every(Boolean), what); assert.ok(!first(usual).some(Boolean), what); }
    for (const { href, name } of steps.filter((step) => step.href.startsWith('/drill.html'))) {
      const calls = drillFrom(href.split('.html')[1], data), called = chosen(movesFor(data, calls), calls);
      assert.ok(called.length >= 3 && called.every((move) => move.kind !== 'kick'), `${what}: ${href}`); assert.notEqual(name, 'Kicks');
    }
    if (!choice.form) continue;
    const { id } = choice.form, lesson = steps[1], n = choice.part ? kicksIn(id, choice.part, choice.part) : kicksIn(id);
    assert.match(lesson.how, n ? new RegExp(`Where its ${n === 1 ? 'kick comes' : `${n} kicks come`}, only step, or kick low\\.$`) : /There are no kicks in it\.$/, what);
    assert.ok(usual.every((step) => !/kick/.test(step.how)), 'nothing about it for everybody else');
  }
  const about = (choice) => makePractice({ minutes: 10, kicks: false, ...choice }, DAY).about;
  assert.deepEqual([about({}), about({ form: { id: 'koryo', name: 'Koryo' }, part: 2 }), about({ form: { id: 'chon-ji', name: 'Chon-Ji' } })], ['Stances, blocks and punches', 'Koryo, part 2, without kicks', 'Chon-Ji'], 'Chon-Ji has none');
});
test('a link can choose the form, the minutes and “without kicks”; anything else in the address counts for nothing', () => {
  assert.deepEqual(fromAddress('?form=koryo&minutes=10&kicks=no'), { form: 'koryo', minutes: 10, kicks: false }); assert.deepEqual(fromAddress('?minutes=5'), { minutes: 5 }); assert.deepEqual(fromAddress('?x=1&kicks=no'), { kicks: false });
  for (const other of ['', '?form=', '?form=Koryo', '?form=constructor', '?form=../koryo', '?minutes=7', '?minutes=010', '?minutes=1e1', '?kicks=yes', '?part=2&day=2026-01-01']) assert.equal(fromAddress(other), null, other);
  for (const { id } of forms) assert.deepEqual(fromAddress(`?form=${id}`), { form: id });
  // The advice for careful knees leads to a practice that is chosen already.
  const knees = /<details[^>]* id="fc-knees">[^]*?<\/details>/.exec(read('first-class.html'))[0], [, query] = /href="\/practice\.html(\?[^"#]+)#pr-today"/.exec(knees); assert.deepEqual(fromAddress(query.replaceAll('&amp;', '&')), { minutes: 10, kicks: false });
});
test('the parts are those of the lessons: the numbers on the page are the same', () => {
  for (const { id } of forms) for (const { n, first, last } of partsFor(id)) assert.ok(new RegExp(`Part ${n}: movements? ${first}(?: (?:to|and) ${last})?(?!\\d)`).test(read(`${id}.html`)), `${id} ${n}: ${first} to ${last}`);
});
test('the next part comes from what the browser knows: days checked off, the place in the lesson, or part 1', () => {
  assert.equal(nextPart('taegeuk-2'), 1);
  assert.equal(nextPart('taegeuk-2', { days: [1] }), 2);
  assert.equal(nextPart('taegeuk-2', { record: { last_pose: 1 } }), 1);
  assert.equal(nextPart('taegeuk-2', { record: { practised: true, last_pose: 3 } }), 0, 'known: the whole form');
  assert.equal(nextPart('taegeuk-2', { record: { last_pose: 999 } }), 0, 'seen to its end');
  const middle = nextPart('taegeuk-2', { record: { last_pose: 12 } }); assert.ok(middle > 1, String(middle));
  // The last practice: the whole form stays the whole form. A part stays only where nothing says how far somebody has come.
  assert.deepEqual([nextPart('taegeuk-2', { last: 0, record: { last_pose: 1 }, days: [1] }), nextPart('taegeuk-2', { last: 2 }), nextPart('taegeuk-2', { last: 1, days: [1] }), nextPart('taegeuk-2', { last: 9 })], [0, 2, 2, 1]);
});
test('the steps are kept for their day only, the choice for the next practice; what is broken or refused does not stop anybody', () => {
  const source = memory(), store = createTodayStore(() => source), practice = makePractice({ minutes: 10, form: { id: 'koryo', name: 'Koryo' }, part: 2, kicks: false }, DAY), choice = { v: 1, day: DAY, minutes: 10, form: 'koryo', part: 2, kicks: false, about: 'Koryo, part 2, without kicks' };
  assert.ok(store.save(practice)); assert.deepEqual(store.load(DAY), practice);
  assert.equal(store.load('2026-12-25'), null); assert.deepEqual(JSON.parse(source.getItem(TODAY_KEY)), { ...choice, begun: false }, 'the steps are thrown away on the next day'); assert.deepEqual(store.last(), { ...choice, begun: false });
  assert.equal(store.load('2026-12-26'), null); assert.deepEqual(store.last(), { ...choice, begun: false }, 'and the choice stays, however often the page is opened');
  store.save({ ...practice, steps: practice.steps.map((step, i) => ({ ...step, done: i === 0 })) }); store.clear(); assert.deepEqual(store.last(), { ...choice, begun: true }); assert.equal(store.load(DAY), null);
  // A practice from before the choice was kept: today it goes on, on the next day it is thrown away as it was then.
  const { form, part, kicks, ...old } = practice; store.save(old); assert.deepEqual(store.load(DAY), old); assert.equal(store.last(), null); assert.equal(store.load('2026-12-25'), null); assert.equal(source.getItem(TODAY_KEY), null);
  for (const wrong of [{ minutes: 7 }, { form: 'constructor' }, { part: 9 }, { form: '', part: 2 }, { about: 3 }]) { store.save({ ...choice, ...wrong }); assert.equal(store.last(), null, JSON.stringify(wrong)); }
  for (const bad of ['{', '{"v":1}', JSON.stringify({ ...practice, about: undefined }), JSON.stringify({ ...practice, at: 'x' }), JSON.stringify({ ...practice, steps: [{ ...practice.steps[0], href: 'https://example.com/' }] }), JSON.stringify({ ...practice, steps: [{ ...practice.steps[0], href: '//example.com/a.html' }] })]) { source.setItem(TODAY_KEY, bad); assert.equal(store.load(DAY), null, bad); }
  const refused = createTodayStore(() => { throw new Error('refused'); }); assert.equal(refused.load(DAY), null); assert.equal(refused.last(), null); assert.equal(refused.save(practice), false); refused.clear();
});
test('go on: the step that is open, else the next one that is not done, else none', () => {
  const steps = (...done) => done.map((d) => ({ done: Boolean(d) }));
  assert.deepEqual([goOnAt({ steps: steps(0, 0, 0), at: 0 }), goOnAt({ steps: steps(1, 0, 0), at: 0 }), goOnAt({ steps: steps(0, 1, 1), at: 2 }), goOnAt({ steps: steps(1, 1, 1), at: 2 })], [0, 1, 0, -1]);
});

/* ── practice.html ── */
let run = 0;
async function page(url, storage, { line = true, script = '', wait = null } = {}) {   // wait: until then no data arrives
  const env = installDom({ url: `https://tkdflow.com${url}`, fetch: async (u) => { await wait; return new Response(read(String(u).slice(1))); } }), Real = Date, before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { if (storage) return storage; throw new Error('refused'); } });
  globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [`${DAY}T12:00:00`])); } static now() { return new Real(`${DAY}T12:00:00`).getTime(); } };
  const holder = env.el('script'); env.doc.body.append(holder);
  const rest = env.el('div'); env.doc.body.append(rest); parseInto(env.doc, rest, mainOf(url.slice(1).split(/[?#]/)[0]));
  env.doc.currentScript = holder; env.doc.readyState = 'complete';
  for (const [, name, value] of (/<script src="\/js\/today-line\.js"( data-[^>]*)>/.exec(read(url.slice(1).split(/[?#]/)[0]))?.[1] || '').matchAll(/ data-([a-z]+)="([^"]*)"/g)) holder.dataset[name] = value;
  let watch; const seen = [];
  if (line) new Function('document', 'location', 'localStorage', 'addEventListener', 'IntersectionObserver', read('js/today-line.js'))(env.doc, env.location, storage || { getItem() { throw new Error('refused'); }, setItem() { throw new Error('refused'); } }, env.win.addEventListener.bind(env.win), class { constructor(f) { watch = f; } observe(el) { seen.push(el); } });
  if (script) { await import(`../js/pages/${script}.js?today=${++run}`); await settle(12); }
  const $ = (id) => env.doc.getElementById(id), kept = () => JSON.parse(storage.getItem(TODAY_KEY));
  return { ...env, $, kept, seen, reach: (target) => watch([{ isIntersecting: true, target }]), line: () => env.doc.querySelector('.today-line'), done: () => { env.restore(); globalThis.Date = Real; if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete globalThis.localStorage; } };
}
const words = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const practiceIn = (choice, more = {}) => memory({ [TODAY_KEY]: JSON.stringify({ ...makePractice(choice, DAY), ...more }) });
const TWO = { minutes: 20, form: { id: 'taegeuk-2', name: 'Taegeuk 2' }, part: 1 };

test('without JavaScript practice.html is the list it was: the new part is hidden in the page itself', () => {
  assert.match(mainOf('practice.html'), /<section [^>]*id="pr-today"[^>]* hidden>/); assert.match(mainOf('practice.html'), /<h2 id="pr-now">Exercises<\/h2>/);
});
test('the forms to choose are those with a lesson, after “I have no form yet”', () => {
  const options = [.../<select id="pt-form"[^>]*>([^]*?)<\/select>/.exec(read('practice.html'))[1].matchAll(/<option value="([^"]*)">([^<]*)</g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(options[0], ['', 'I have no form yet']); assert.deepEqual(options.slice(1).map(([id]) => id).sort(), forms.map((form) => form.id).sort());
  for (const [id, name] of options.slice(1)) assert.equal(name, titleOf(forms.find((form) => form.id === id)));
});
test('choose, get the steps, begin: the step is kept as open, and on coming back the page shows what is done', async () => {
  const storage = memory(); let p = await page('/practice.html', storage, { script: 'practice' });
  try {
    assert.equal(p.$('pr-today').hidden, false); assert.ok(p.$('pt-open').hidden && !p.$('pt-make').hidden && p.$('pt-plan').hidden); assert.equal(p.$('pt-part-field').hidden, true, 'without a form there is nothing to divide');
    p.$('pt-form').value = 'taegeuk-2'; p.$('pt-form').dispatchEvent(p.event('change', { bubbles: true }));
    assert.equal(p.$('pt-part-field').hidden, false); assert.equal(p.$('pt-part').disabled, false); assert.equal(p.$('pt-part').value, '1');
    p.$('pt-20').checked = true; p.$('pt-make').dispatchEvent(p.event('submit', { bubbles: true }));
    assert.ok(!p.$('pt-open').hidden && p.$('pt-make').hidden); assert.equal(words(p.$('pt-about')), 'Taegeuk 2, part 1: 5 steps, 20 minutes.'); assert.equal(p.$('pt-steps').children.length, 5);
    assert.equal(words(p.$('pt-go')), 'Begin with step 1: Warm up'); assert.equal(p.$('pt-go').getAttribute('href'), '/warm-up.html?length=full'); assert.deepEqual(p.kept(), makePractice(TWO, DAY));
  } finally { p.done(); }
  storage.setItem(TODAY_KEY, JSON.stringify({ ...p.kept(), at: 1, left: true, steps: p.kept().steps.map((step, i) => ({ ...step, done: i < 1 })) }));
  p = await page('/practice.html', storage, { script: 'practice' });
  try {
    assert.match(words(p.$('pt-about')), /1 of 5 done\.$/); assert.equal(words(p.$('pt-go')), 'Go on with step 2: Taegeuk 2, part 1'); assert.match(words(p.$('pt-steps').children[0]), /Done/);
    p.$('pt-go').onclick(); assert.ok(!p.kept().left, 'a practice that was left goes on');
    p.$('pt-other').click(); assert.equal(p.kept().steps, undefined, 'the steps are thrown away'); assert.ok(p.$('pt-open').hidden && !p.$('pt-make').hidden);
    assert.deepEqual([p.$('pt-form').value, p.$('pt-20').checked, p.$('pt-last').hidden], ['taegeuk-2', true, true], 'the same choice stands there, and nothing about a last time: that was today');
  } finally { p.done(); }
});
test('the choice of a part is there from the beginning only if this browser knows a form, so that nothing moves while the page loads', async () => {
  for (const [storage, hidden] of [[memory(), true], [memory({ 'tkdflow.learning.browser.v1': '[]' }), false], [null, true]]) { const p = await page('/practice.html', storage); try { assert.equal(p.$('pt-part-field').hidden, hidden); assert.equal(p.$('pr-today').hidden, false); } finally { p.done(); } }
});
test('5 minutes: two steps, why nothing cools down, and for the short warm-up the way to the longer one, which stays step 1', async () => {
  const storage = memory(); let p = await page('/practice.html', storage, { script: 'practice' });
  const show = (minutes) => { p.$(`pt-${minutes}`).checked = true; for (const other of LENGTHS) if (other !== minutes) p.$(`pt-${other}`).checked = false; p.$('pt-make').dispatchEvent(p.event('submit', { bubbles: true })); };
  try {
    show(5); assert.equal(words(p.$('pt-about')), 'Blocks: 2 steps, 5 minutes.'); assert.equal(p.$('pt-calm').hidden, false); assert.match(words(p.$('pt-calm')), /walk slowly/);
    p.$('pt-other').click(); show(20); assert.equal(p.$('pt-calm').hidden, true); assert.equal(p.$('pt-steps').querySelector('.pt-longer'), null, 'that is the 6-minute warm-up already');
    p.$('pt-other').click(); show(10); assert.equal(p.$('pt-calm').hidden, true);
    const longer = p.$('pt-steps').children[0].querySelector('.pt-longer a'); assert.equal(longer.getAttribute('href'), '/warm-up.html?length=full'); assert.equal(p.$('pt-steps').querySelectorAll('.pt-longer').length, 1);
    assert.equal(p.$('pt-often').hidden, false); assert.equal(p.$('pt-often').querySelector('a').getAttribute('href'), '/practice-plan.html');
  } finally { p.done(); }
  // The longer warm-up is the same step; the minutes of the short one would be wrong there.
  p = await page('/warm-up.html?length=full', storage); try { assert.match(words(p.line()), /^Step 1 of 5: Warm up\. Next: /); } finally { p.done(); }
  p = await page('/warm-up.html?length=short', storage); try { assert.match(words(p.line()), /^Step 1 of 5: Warm up, 3 minutes\. Next: /); } finally { p.done(); }
  // Only at its own address the page of a step folds the choice away, and from the menu, without an address, it takes that one. The room that is kept for it while the page loads has to know that.
  const drill = JSON.parse(storage.getItem(TODAY_KEY)).steps.find(({ href }) => href.startsWith('/drill.html')).href;
  for (const [url, own] of [[drill, true], ['/drill.html', true], ['/drill.html?set=form&form=taegeuk-3', false]]) { p = await page(url, storage); try { assert.equal(p.line().className.split(' ').includes('is-step'), own, url); } finally { p.done(); } }
  for (const [file, room] of [['drill', 'dr'], ['next-move', 'nm']]) { const css = read(`css/${file}.css`); assert.match(css, new RegExp(`\\.today-line\\.is-step ~ main \\.${room}-room \\{ min-height`)); assert.doesNotMatch(css, new RegExp(`\\.today-line ~ main \\.${room}-room`)); }
});
test('a browser that keeps nothing still shows the steps, and says so', async () => {
  const p = await page('/practice.html', null, { script: 'practice' });
  try { p.$('pt-20').checked = true; p.$('pt-make').dispatchEvent(p.event('submit', { bubbles: true })); assert.equal(p.$('pt-steps').children.length, 5); assert.match(words(p.$('pt-kept')), /does not keep the steps/); } finally { p.done(); }
});
test('whoever has a practice plan sees first what it has for today, and its form is chosen', async () => {
  const choice = { forms: { 'taegeuk-2': 'known', 'taegeuk-3': 'gaps' }, aim: 'none', date: '', days: [1, 3, 4, 6], minutes: 20, from: DAY, name: '' }, storage = memory();
  assert.ok(createPlanStore(() => storage).save(newPlan(choice)), 'the plan is kept');
  const p = await page('/practice.html', storage, { script: 'practice' });
  try {
    for (let i = 0; i < 40 && !p.$('pt-plan').querySelector('ul'); i++) await settle(5);
    assert.equal(p.$('pt-plan').hidden, false); assert.match(words(p.$('pt-plan')), /^Your plan for today: about \d+ minutes/); assert.equal(p.$('pt-plan').querySelector('a').getAttribute('href'), '/practice-plan.html');
    assert.equal(p.$('pt-form').value, 'taegeuk-3'); assert.equal(p.$('pt-part-field').hidden, false);
    p.$('pt-20').checked = true; p.$('pt-make').dispatchEvent(p.event('submit', { bubbles: true })); assert.equal(p.$('pt-often').hidden, true, 'there is a plan already'); p.$('pt-other').click(); assert.match(words(p.$('pt-lead')), /^Or a short practice without the plan/);
  } finally { p.done(); }
});

/* ── what stands there when the page opens ── */
const now = (p) => [LENGTHS.find((n) => p.$(`pt-${n}`).checked), p.$('pt-form').value, p.$('pt-part').value, p.$('pt-kicks').checked ? 'without kicks' : 'with kicks'], submit = (p) => p.$('pt-make').dispatchEvent(p.event('submit', { bubbles: true }));
/** What this browser keeps of a practice of an earlier day. */
const EARLIER = { v: 1, day: '2026-12-23', minutes: 10, form: 'koryo', part: 2, kicks: false, about: 'Koryo, part 2, without kicks', begun: true }, kept = (more = {}) => ({ [TODAY_KEY]: JSON.stringify({ ...EARLIER, ...more }) });
const BELT = { 'tkdflow.myBelt.v1': JSON.stringify({ belt: 'wt-green' }) }, STUDIED = { 'tkdflow.learning.browser.v1': JSON.stringify({ version: 1, records: [{ form_id: 'do-san', saved: true, last_pose: 1, pose_count: 25, practised: false, studied_at: '2026-12-20T10:00:00.000Z', updated_at: '2026-12-20T10:00:00.000Z' }] }) };
const PLAN = () => { const storage = memory(); createPlanStore(() => storage).save(newPlan({ forms: { 'taegeuk-2': 'known', 'taegeuk-3': 'gaps' }, aim: 'none', date: '', days: [1, 3, 4, 6], minutes: 20, from: DAY, name: '' })); return { 'tkdflow.practicePlan.v1': storage.getItem('tkdflow.practicePlan.v1') }; };

test('a link chooses for the visitor, and nothing begins by itself; as soon as there are steps, the address asks for nothing more', async () => {
  let p = await page('/practice.html?form=koryo&minutes=10&kicks=no&part=3#pr-today', memory(), { script: 'practice' });
  try {
    assert.deepEqual(now(p), [10, 'koryo', '1', 'without kicks']); assert.ok(p.$('pt-open').hidden && !p.$('pt-make').hidden && p.$('pt-last').hidden); assert.equal(p.location.search, '?form=koryo&minutes=10&kicks=no&part=3', 'a reload shows the same choice');
    submit(p); assert.equal(words(p.$('pt-about')), 'Koryo, part 1, without kicks: 4 steps, 10 minutes.'); assert.equal(p.location.pathname + p.location.search + p.location.hash, '/practice.html#pr-today', 'a reload shows the steps'); assert.equal(p.$('pt-room').textContent, 'move');
  } finally { p.done(); }
  p = await page('/practice.html?minutes=5', memory(), { script: 'practice' }); try { assert.deepEqual(now(p), [5, '', '0', 'with kicks'], 'each of the three alone too'); submit(p); assert.equal(p.$('pt-room').textContent, 'kick'); } finally { p.done(); }
  p = await page('/practice.html?minutes=7&form=nothing&kicks=1', memory(), { script: 'practice' }); try { assert.deepEqual(now(p), [20, '', '0', 'with kicks']); } finally { p.done(); }
});
test('a link for another form does not throw away the practice that is open: one press goes on with it', async () => {
  const storage = practiceIn(TWO, { at: 1 }), before = storage.getItem(TODAY_KEY); let p = await page('/practice.html?form=koryo#pr-today', storage, { script: 'practice' });
  try {
    assert.equal(now(p)[1], 'koryo'); assert.ok(p.$('pt-open').hidden && !p.$('pt-make').hidden); assert.equal(words(p.$('pt-last')), 'Still open: Taegeuk 2, part 1, 20 minutes. Go on with it'); assert.equal(storage.getItem(TODAY_KEY), before);
    p.$('pt-last-go').onclick(); assert.equal(words(p.$('pt-about')), 'Taegeuk 2, part 1: 5 steps, 20 minutes. 0 of 5 done.'); assert.ok(p.$('pt-last').hidden && p.$('pt-make').hidden); assert.equal(p.location.search, ''); assert.equal(storage.getItem(TODAY_KEY), before);
  } finally { p.done(); }
  p = await page('/practice.html?form=koryo', storage, { script: 'practice' }); try { submit(p); assert.match(words(p.$('pt-about')), /^Koryo, part 1: /, 'or the new one takes its place'); assert.equal(p.kept().form, 'koryo'); } finally { p.done(); }
  const through = practiceIn(TWO, { steps: makePractice(TWO, DAY).steps.map((step) => ({ ...step, done: true })) });
  p = await page('/practice.html?form=koryo', through, { script: 'practice' }); try { assert.equal(p.$('pt-last').hidden, true, 'one that is done is not open'); } finally { p.done(); }
});
test('the choice begins with the link, then the belt, then the last practice, then the form that was studied last, then the usual one; the minutes and the kicks stay as last time', async () => {
  for (const [query, init, want] of [
    ['?form=chon-ji', { ...kept(), ...BELT, ...STUDIED }, [10, 'chon-ji', '1', 'without kicks']], ['?minutes=30', { ...kept(), ...BELT }, [30, 'taegeuk-3', '1', 'without kicks']],
    ['', { ...kept(), ...BELT, ...STUDIED }, [10, 'taegeuk-3', '1', 'without kicks']], ['', { ...kept({ form: '', part: 0, kicks: true, about: 'Stances, blocks and kicks' }), ...BELT }, [10, 'taegeuk-3', '1', 'with kicks']],
    ['', { ...kept({ form: 'taegeuk-3', part: 2 }), ...BELT }, [10, 'taegeuk-3', '2', 'without kicks']], ['', { ...kept(), ...STUDIED }, [10, 'koryo', '2', 'without kicks']],
    ['', { ...BELT, ...STUDIED }, [20, 'taegeuk-3', '1', 'with kicks']], ['', STUDIED, [20, 'do-san', '1', 'with kicks']], ['', {}, [20, '', '0', 'with kicks']], ['', kept({ form: 'gone' }), [20, '', '0', 'with kicks']],
  ]) {
    const p = await page(`/practice.html${query}`, memory(init), { script: 'practice' }); try { assert.deepEqual(now(p), want, JSON.stringify([query, Object.keys(init)])); } finally { p.done(); }
  }
});
test('today’s form of a practice plan comes before the last one, a link and one’s own choice before the plan', async () => {
  for (const [query, own, want] of [['', false, 'taegeuk-3'], ['?form=chon-ji', false, 'chon-ji'], ['', true, 'taebaek']]) {
    let arrive; const wait = new Promise((done) => { arrive = done; }), p = await page(`/practice.html${query}`, memory({ ...kept(), ...PLAN() }), { script: 'practice', wait });
    try {
      assert.equal(p.$('pt-plan').querySelector('ul'), null, 'the plan is still on its way'); assert.equal(now(p)[1], query ? 'chon-ji' : 'koryo');
      if (own) { p.$('pt-form').value = 'taebaek'; p.$('pt-form').dispatchEvent(p.event('change', { bubbles: true })); }
      arrive();
      for (let i = 0; i < 40 && !p.$('pt-plan').querySelector('ul'); i++) await settle(5);
      assert.equal(now(p)[1], want); assert.equal(p.$('pt-last').hidden, true, 'the plan is there: no second line about yesterday');
    } finally { p.done(); }
  }
  // Whoever takes what stands there, and has the steps before the plan has come, finds the same choice again.
  let arrive; const wait = new Promise((done) => { arrive = done; }), p = await page('/practice.html', memory({ ...kept(), ...PLAN() }), { script: 'practice', wait });
  try {
    submit(p); arrive(); for (let i = 0; i < 40 && !p.$('pt-plan').querySelector('ul'); i++) await settle(5);
    assert.ok(!p.$('pt-open').hidden && p.$('pt-plan').hidden); p.$('pt-other').click(); assert.equal(now(p)[1], 'koryo');
  } finally { p.done(); }
});
test('“Without kicks” says how many kicks there are in the chosen part or form and what to do there, and leads to the advice for careful knees and to that for whoever is pregnant', async () => {
  const p = await page('/practice.html', memory(), { script: 'practice' }), says = () => words(p.$('pt-kicks-say')), change = (id) => p.$(id).dispatchEvent(p.event('change', { bubbles: true }));
  try {
    assert.equal(says(), ''); assert.equal(p.$('pt-kicks-more').hidden, true); assert.equal(p.$('pt-pregnant').hidden, true); assert.equal(p.$('pt-kicks-say').getAttribute('role'), 'status');
    p.$('pt-kicks').checked = true; change('pt-kicks'); assert.equal(says(), 'Then no step has kicks, and the warm-up has none either.'); assert.equal(p.$('pt-kicks-more').hidden, false); assert.equal(p.$('pt-kicks-more').getAttribute('href'), '/first-class.html#fc-knees');
    assert.equal(p.$('pt-pregnant').hidden, false); assert.equal(words(p.$('pt-pregnant')), 'Pregnant?'); assert.equal(p.$('pt-pregnant').getAttribute('href'), '/warm-up.html#wu-pregnant'); assert.match(read('warm-up.html'), /<p id="wu-pregnant">/);
    // The first part is chosen for a form that is new. The count is that of the part, and of the whole form only if that is chosen.
    for (const [id, first, part, second] of [['taegeuk-3', 'Part 1 of Taegeuk 3 has 2 kicks. Where one comes, only step, or kick low.', 0, 'Taegeuk 3 has 6 kicks. Where one comes, only step, or kick low.'],
      ['koryo', 'Part 1 of Koryo has 4 kicks. Where one comes, only step, or kick low.', 3, 'Part 3 of Koryo has one kick. Where it comes, only step, or kick low.'], ['chon-ji', 'Part 1 of Chon-Ji has no kicks.', 0, 'Chon-Ji has no kicks.']]) {
      p.$('pt-form').value = id; change('pt-form'); assert.equal(p.$('pt-part').value, '1'); assert.equal(says(), first); p.$('pt-part').value = String(part); change('pt-part'); assert.equal(says(), second);
    }
    p.$('pt-form').value = ''; change('pt-form'); submit(p); assert.deepEqual([...p.$('pt-steps').querySelectorAll('a')].map(words), ['Warm up', 'Stances', 'Blocks', 'Punches and strikes', 'Cool down']);
    p.$('pt-other').click(); p.$('pt-kicks').checked = false; change('pt-kicks'); assert.equal(says(), ''); assert.equal(p.$('pt-pregnant').hidden, true); submit(p); assert.ok(words(p.$('pt-steps')).includes('Kicks 5 minutes'));
  } finally { p.done(); }
});
test('on a later day one line names the last practice, and one press puts the same one together', async () => {
  let p = await page('/practice.html', memory({ [TODAY_KEY]: JSON.stringify({ ...makePractice({ minutes: 10, form: { id: 'taegeuk-3', name: 'Taegeuk 3' }, part: 1 }, '2026-12-23'), at: 1 }) }), { script: 'practice' });
  try {
    assert.equal(words(p.$('pt-last')), 'Last time: Taegeuk 3, part 1, 10 minutes. Same again Next: part 2'); assert.equal(p.$('pt-last').hidden, false);
    p.$('pt-last-go').onclick(); assert.deepEqual(p.kept(), makePractice({ minutes: 10, form: { id: 'taegeuk-3', name: 'Taegeuk 3' }, part: 1 }, DAY)); assert.ok(!p.$('pt-open').hidden && p.$('pt-last').hidden); assert.equal(p.doc.activeElement, p.$('pr-today-title'));
  } finally { p.done(); }
  // Not on the same day, not if the steps were only looked at, and not beside a link that chooses something.
  for (const [url, init] of [['/practice.html', kept({ day: DAY })], ['/practice.html', kept({ begun: false })], ['/practice.html?minutes=5', kept()], ['/practice.html', {}]]) { p = await page(url, memory(init), { script: 'practice' }); try { assert.equal(p.$('pt-last').hidden, true, url + JSON.stringify(init)); } finally { p.done(); } }
});
test('“Next: part 2” is the same practice with the next part of the form, after the last part with the whole form; without a form there is none', async () => {
  const last = (choice) => memory({ [TODAY_KEY]: JSON.stringify({ ...makePractice(choice, '2026-12-23'), at: 1 }) }), koryo = { id: 'koryo', name: 'Koryo' }, parts = partsFor('koryo').length;
  for (const [form, part, words2, next] of [[koryo, 1, 'Next: part 2', 2], [koryo, parts, 'Next: the whole form', 0], [koryo, 0, ''], [null, 0, '']]) {
    const p = await page('/practice.html', last({ minutes: 10, form, part, kicks: false }), { script: 'practice' });
    try {
      assert.deepEqual([p.$('pt-last-next').hidden, words(p.$('pt-last-next')), p.$('pt-last').classList.contains('has-next')], [!words2, words2, Boolean(words2)], `${form?.id} ${part}`);
      if (!words2) continue;
      p.$('pt-last-next').onclick(); assert.deepEqual(p.kept(), makePractice({ minutes: 10, form, part: next, kicks: false }, DAY)); assert.equal(p.$('pt-open').hidden, false);
    } finally { p.done(); }
  }
  // The end of a practice says what comes the next time.
  for (const [part, end] of [[1, ' Next time: part 2, movements 7 to 12.'], [partsFor('taegeuk-2').length, ' Next time: the whole form.'], [0, '']]) {
    const choice = { ...TWO, part }, p = await page('/practice.html', practiceIn(choice, { steps: makePractice(choice, DAY).steps.map((step) => ({ ...step, done: true })) }), { script: 'practice' });
    try { assert.equal(words(p.$('pt-about')), `All steps are done. That was your practice for today.${end}`); } finally { p.done(); }
  }
});
test('the belt before the last practice: the last one stays one press away; for a belt whose form has no lesson a line says why the page begins with another one', async () => {
  let p = await page('/practice.html', memory({ ...kept({ about: 'Koryo, part 2' }), ...BELT }), { script: 'practice' });
  try { assert.equal(now(p)[1], 'taegeuk-3'); assert.match(words(p.$('pt-last')), /^Last time: Koryo, part 2, 10 minutes\. Same again/); assert.equal(p.$('pt-form-say').textContent, ''); p.$('pt-last-go').onclick(); assert.equal(p.kept().form, 'koryo'); } finally { p.done(); }
  p = await page('/practice.html', memory({ 'tkdflow.myBelt.v1': '{"belt":"ata-camo"}' }), { script: 'practice' });
  try {
    assert.equal(now(p)[1], 'songahm-3'); assert.equal(words(p.$('pt-form-say')), 'Songahm 4 has no lesson here yet. The last ATA form with a lesson is Songahm 3.'); assert.equal(p.$('pt-form').getAttribute('aria-describedby'), 'pt-form-say');
    p.$('pt-form').value = 'koryo'; p.$('pt-form').dispatchEvent(p.event('change', { bubbles: true })); assert.equal(p.$('pt-form-say').textContent, '', 'not about a form that somebody has chosen');
  } finally { p.done(); }
});
test('a double tap on “Mark as done” does not open the step that comes to its place; the second press on a key does', async () => {
  const p = await page('/practice.html', practiceIn(TWO, { at: 1, steps: makePractice(TWO, DAY).steps.map((step, i) => ({ ...step, ...(i < 3 && { opened: true }) })) }), { script: 'practice' }), row = (i) => p.$('pt-steps').children[i];
  const tap = (el, detail) => { const event = Object.assign(p.event('click', { bubbles: true, cancelable: true }), { detail }); el.dispatchEvent(event); return event.defaultPrevented; };
  try {
    tap(row(0).querySelector('button'), 1); assert.equal(p.kept().steps[0].done, true); assert.equal(tap(row(1).querySelector('a'), 2), true, 'the second tap'); assert.equal(p.kept().at, 1);
    assert.equal(tap(row(1).querySelector('a'), 0), false, 'a key');
  } finally { p.done(); }
});
test('nothing moves while the page loads: what the small script shows first is what stands there in the end', async () => {
  const look = (p) => [p.$('pt-part-field').hidden, words(p.$('pt-form-say')), p.$('pt-last-next').hidden || words(p.$('pt-last-next')), p.$('pt-last').hidden || words(p.$('pt-last-say')), p.$('pt-last').classList.contains('has-next'), p.$('pt-start').classList.contains('is-without'), p.$('pr-today').classList.contains('has-open') || !p.$('pt-open').hidden, p.$('pt-plan').hidden];
  for (const [url, init] of [['', {}], ['', kept()], ['', kept({ begun: false, kicks: true })], ['', kept({ form: '', part: 0, kicks: true })], ['', kept({ day: DAY })], ['', BELT], ['', { ...kept({ form: '', part: 0 }), ...BELT }], ['', STUDIED], ['?form=koryo', {}], ['?kicks=no', {}], ['?minutes=10', kept()],
    ['', { [TODAY_KEY]: JSON.stringify(makePractice(TWO, DAY)) }], ['?form=koryo', { [TODAY_KEY]: JSON.stringify(makePractice(TWO, DAY)) }], ['', { [TODAY_KEY]: JSON.stringify({ ...makePractice(TWO, '2026-12-23'), at: 1 }) }], ['', { [TODAY_KEY]: JSON.stringify(makePractice(TWO, '2026-12-23')) }], ['', { [TODAY_KEY]: '{' }], ['', { ...kept(), ...PLAN() }],
    // What decides how many lines there are: the words of the second button, and the sentence about a belt whose form has no lesson here.
    ...[2, 5, 6].map((part) => ['', kept({ form: 'koryo', part, about: `Koryo, part ${part}` })]), ...['ata-camo', 'itf-red', 'itf-black', 'wt-poom', 'itf-white'].map((belt) => ['', { 'tkdflow.myBelt.v1': JSON.stringify({ belt }) }]),
    ['', { 'tkdflow.myBelt.v1': '{"belt":"ata-camo","form":"songahm-2"}' }], ['?form=songahm-3', { 'tkdflow.myBelt.v1': '{"belt":"ata-camo"}' }], ['?minutes=5', { 'tkdflow.myBelt.v1': '{"belt":"ata-camo"}' }]]) {
    let p = await page(`/practice.html${url}`, memory(init)), early; try { early = look(p); assert.ok(p.$('pt-put').disabled && p.$('pt-last-go').disabled, 'no button that does nothing yet'); } finally { p.done(); }
    p = await page(`/practice.html${url}`, memory(init), { script: 'practice' }); try { const end = look(p); assert.ok(!p.$('pt-put').disabled && !p.$('pt-last-go').disabled); if (!end[6]) assert.deepEqual(early, end, JSON.stringify([url, init])); else assert.equal(early[6], true, JSON.stringify([url, init])); } finally { p.done(); }
  }
  const data = /<script src="\/js\/today-line\.js" data-parts="([^"]*)" data-belts="([^"]*)"><\/script>/.exec(read('practice.html'));
  assert.deepEqual(data[1].split('|'), forms.map((form) => `${form.id}=${partsFor(form.id).length}`)); assert.equal(data[2].split('|').length, BELTS.filter((belt) => !belt.forms.length && belt.later.length).length);
  const css = read('css/practice.css'); assert.match(css, /\.pt-start\.is-without \.pt-small \{ width: 100%; min-height: 4\.1em; \}/); assert.match(css, /@media \(max-width: 389px\) \{ \.pt-start\.is-without \.pt-small \{ min-height: 5\.7em; \} \}/);
});
test('a step that was opened and left early is not done by itself: the list offers “Mark as done”', async () => {
  const p = await page('/practice.html', practiceIn(TWO, { at: 2, steps: makePractice(TWO, DAY).steps.map((step, i) => ({ ...step, done: i === 0, ...(i < 3 && { opened: true }) })) }), { script: 'practice' }), row = (i) => p.$('pt-steps').children[i];
  try {
    assert.deepEqual([0, 1, 2, 3, 4].map((i) => Boolean(row(i).querySelector('button'))), [false, true, true, false, false], 'not for a step that is done, and not for one that nobody has opened');
    assert.equal(words(row(1).querySelector('button')), 'Mark as done: Taegeuk 2, part 1'); row(1).querySelector('button').click();
    assert.deepEqual(p.kept().steps.map((step) => step.done), [true, true, false, false, false]); assert.match(words(p.$('pt-about')), /2 of 5 done\.$/); assert.equal(row(1).querySelector('button'), null); assert.equal(p.doc.activeElement, row(1).querySelector('a'), 'the focus stays at the step');
    assert.equal(words(p.$('pt-go')), 'Go on with step 3: Call the moves');
  } finally { p.done(); }
  const first = await page('/practice.html', practiceIn(TWO, { steps: makePractice(TWO, DAY).steps.map((step, i) => ({ ...step, ...(!i && { opened: true }) })) }), { script: 'practice' });
  try { assert.equal(words(first.$('pt-go')), 'Go on with step 1: Warm up'); } finally { first.done(); }
});

/* ── the line ── */
test('the line stands on the pages of the steps, under the header, and nowhere without a practice of today', async () => {
  for (const file of ['warm-up.html', 'drill.html', 'next-move.html', 'move-quiz.html', ...forms.map((form) => `${form.id}.html`)]) assert.match(read(file), /<\/header>\s*<script src="\/js\/today-line\.js"><\/script>\s*<!-- \/layout:header -->/, file);
  for (const storage of [memory(), null, practiceIn(TWO, { day: '2026-12-23' }), practiceIn(TWO, { left: true }), memory({ [TODAY_KEY]: '{' })]) {
    const p = await page('/warm-up.html', storage); try { assert.equal(p.line(), null); assert.ok([...p.doc.querySelectorAll('[data-today]')].every((el) => el.hidden)); assert.equal(words(p.$('wu-to-practice')), 'What to practice now'); } finally { p.done(); }
  }
});
test('it says which step this is and what comes next; “Next” marks this one done, “Leave” takes the line away', async () => {
  let p = await page('/taegeuk-2.html?part=1', practiceIn(TWO, { at: 1 }));
  try {
    assert.equal(words(p.line().querySelector('p')), 'Step 2 of 5: Taegeuk 2, part 1, 6 minutes. Next: Call the moves.'); assert.equal(p.line().getAttribute('aria-label'), 'Your practice');
    const next = p.line().querySelector('a'); assert.equal(next.getAttribute('href'), '/drill.html?set=form&form=taegeuk-2&minutes=2');
    next.onclick(); assert.deepEqual([p.kept().steps.map((step) => step.done), p.kept().at], [[false, true, false, false, false], 2]);
  } finally { p.done(); }
  p = await page('/taegeuk-2.html?part=1', practiceIn(TWO, { at: 1 }));
  try { p.line().querySelector('button').onclick(); assert.equal(p.line(), null); assert.equal(p.kept().left, true); assert.equal(p.kept().steps.length, 5, 'the steps stay on practice.html'); } finally { p.done(); }
});
test('at the end of the warm-up the way to the next step is the bright button, and only during a practice', async () => {
  const p = await page('/warm-up.html?length=full', practiceIn(TWO)), css = read('css/warm-up.css');
  try {
    assert.ok(p.$('wu-to-practice').hasAttribute('data-next')); p.line().querySelector('button').onclick(); assert.ok(!p.$('wu-to-practice').hasAttribute('data-next'), 'after leaving, Close is it again');
  } finally { p.done(); }
  assert.match(css, /\.wu-button\[data-next\] \{[^}]*background: var\(--white\)/); assert.match(css, /\.wu-button\[data-next\] ~ \.wu-pause \{[^}]*background: none/);
  assert.match(read('styles.css'), /\.today-end\[data-today="end"\]:not\(\[hidden\]\) ~ \* \.btn-primary \{ background: var\(--white\)/, 'the other exercises too');
});
test('the warm-up page is two steps: the address and the open step say which', async () => {
  let p = await page('/warm-up.html?length=full', practiceIn(TWO));
  try { assert.match(words(p.line()), /^Step 1 of 5/); assert.equal(words(p.$('wu-to-practice')), 'Next step: Taegeuk 2, part 1'); assert.equal(p.$('wu-to-practice').getAttribute('href'), '/taegeuk-2.html?part=1'); assert.equal(p.doc.querySelector('[data-today]').hidden, true); } finally { p.done(); }
  p = await page('/warm-up.html#wu-after', practiceIn(TWO, { at: 4 }));
  try { assert.match(words(p.line()), /^Step 5 of 5: Cool down, 3 minutes\. This is the last step\. ?Finish/); assert.equal(words(p.doc.querySelector('[data-today]')), 'Finish the practice'); assert.equal(p.doc.querySelector('[data-today]').querySelector('a').getAttribute('href'), '/practice.html#pr-today'); } finally { p.done(); }
});
test('a practice that is over has no line any more, only its last step still leads back to the list; one that comes to its end on this page keeps the way on', async () => {
  const over = () => practiceIn(TWO, { at: 4, steps: makePractice(TWO, DAY).steps.map((step) => ({ ...step, done: true, opened: true })) });
  for (const url of ['/warm-up.html', '/taegeuk-2.html', '/taegeuk-2.html?part=1', '/drill.html', '/next-move.html']) { const p = await page(url, over()); try { assert.equal(p.line(), null, url); assert.equal(p.location.search, url.split('?')[1] ? '?part=1' : '', url); assert.ok([...p.doc.querySelectorAll('[data-today]')].every((el) => el.hidden), url); } finally { p.done(); } }
  let p = await page('/warm-up.html#wu-after', over()); try { assert.match(words(p.line()), /^Step 5 of 5: Cool down.*Finish/); } finally { p.done(); }
  p = await page('/warm-up.html#wu-after', practiceIn(TWO, { at: 4, steps: makePractice(TWO, DAY).steps.map((step, i) => ({ ...step, done: i < 4 })) })); const box = p.doc.querySelector('[data-today]');
  try { p.reach(box); assert.ok(p.kept().steps.every((step) => step.done)); assert.equal(words(box), 'Finish the practice'); p.win.dispatchEvent(p.event('storage', { key: TODAY_KEY })); assert.ok(p.line(), 'done here and now: the way back to the list stays'); } finally { p.done(); }
});
test('from the menu, without an address, an exercise is the step that the line names, with its form; a page with an address of its own and a page without a practice stay as they are', async () => {
  for (const [url, at, want] of [['/next-move.html', 0, '?form=taegeuk-2&part=1'], ['/drill.html', 1, '?set=form&form=taegeuk-2&minutes=2'], ['/next-move.html?form=koryo', 3, '?form=koryo'], ['/drill.html?set=first', 2, '?set=first'], ['/warm-up.html', 0, ''], ['/taegeuk-2.html', 1, '']]) {
    const p = await page(url, practiceIn(TWO, { at })); try { assert.equal(p.location.search, want, url); assert.ok(p.line(), url); assert.equal(p.line().classList.contains('is-step'), Boolean(want) && !url.includes('?'), url); } finally { p.done(); }
  }
  const FREE = { minutes: 30 }, drills = makePractice(FREE, DAY).steps; assert.ok(drills.filter(({ href }) => href.startsWith('/drill.html')).length > 1);
  let p = await page('/drill.html', practiceIn(FREE, { at: 1, steps: drills.map((step, i) => ({ ...step, done: i < 2 })) })); try { assert.equal(p.location.pathname + p.location.search, drills[1].href, 'the one that is open'); } finally { p.done(); }
  p = await page('/move-quiz.html', practiceIn(FREE, { at: 4 })); try { assert.equal(p.location.search, ''); assert.ok(p.line().classList.contains('is-step')); } finally { p.done(); }
  for (const storage of [memory(), null, practiceIn(TWO, { left: true }), practiceIn(TWO, { day: '2026-12-23' })]) { const q = await page('/next-move.html', storage); try { assert.equal(q.location.search, ''); assert.equal(q.line(), null); } finally { q.done(); } }
});
test('two tabs with different steps leave each other alone: in answer to a change nothing is written, and the line stays the one of its page', async () => {
  const storage = practiceIn(TWO, { at: 0 }), p = await page('/warm-up.html?length=full', storage), other = (more) => { storage.setItem(TODAY_KEY, JSON.stringify({ ...p.kept(), ...more })); };
  try {
    other({ at: 2 }); let writes = 0; const { setItem } = storage; storage.setItem = (k, v) => { writes += 1; setItem(k, v); };
    for (let i = 0; i < 5; i++) p.win.dispatchEvent(p.event('storage', { key: TODAY_KEY }));
    assert.equal(writes, 0); assert.equal(p.kept().at, 2); assert.match(words(p.line()), /^Step 1 of 5/);
    p.line().querySelector('a').onclick(); assert.deepEqual([writes, p.kept().at, p.kept().steps.map((step) => step.done)], [1, 1, [true, false, false, false, false]]);
    storage.setItem = setItem; other({ left: true }); p.win.dispatchEvent(p.event('storage', { key: TODAY_KEY })); assert.equal(p.line(), null, 'left in the other tab');
  } finally { p.done(); }
});
test('two steps with the same address: the browser’s Back opens the one before, Forward the one after', async () => {
  const LONG = { minutes: 30, form: { id: 'taegeuk-1', name: 'Taegeuk 1' }, part: 1 }, steps = makePractice(LONG, DAY).steps; assert.equal(steps[1].href, steps[4].href);
  for (const [at, done, says, next] of [[2, 2, /^Step 2 of 6: Taegeuk 1, part 1, 8 minutes\. Next: Call the moves/, 2], [3, 4, /^Step 5 of 6: Taegeuk 1, part 1, once more, 5 minutes\. Next: Cool down/, 5], [5, 5, /^Step 5 of 6/, 5]]) {
    const p = await page('/taegeuk-1.html?part=1', practiceIn(LONG, { at, steps: steps.map((step, i) => ({ ...step, done: i < done })) }));
    try { assert.match(words(p.line()), says); assert.equal(p.line().querySelector('a').getAttribute('href'), steps[next].href); } finally { p.done(); }
  }
});
test('at the end of an exercise stands the way to the next step, and who sees that end has done the step', async () => {
  for (const [url, at, next] of [['/drill.html?set=form&form=taegeuk-2&minutes=2', 2, 'What comes next?'], ['/next-move.html?form=taegeuk-2&part=1', 3, 'Cool down']]) {
    const p = await page(url, practiceIn(TWO, { at }));
    try { const box = p.doc.querySelector('[data-today="end"]'); assert.equal(box.hidden, false); assert.equal(words(box), `Next step: ${next}`); assert.ok(p.seen.includes(box)); assert.equal(p.kept().steps[at].done, false); p.reach(box); assert.equal(p.kept().steps[at].done, true); } finally { p.done(); }
  }
  const quiz = await page('/move-quiz.html', practiceIn({ minutes: 30 }, { at: 4 })); try { assert.equal(words(quiz.doc.querySelector('[data-today="end"]')), 'Next step: Cool down'); } finally { quiz.done(); }
  const lesson = await page('/taegeuk-2.html?part=1', practiceIn(TWO, { at: 1 }));
  try { assert.equal(words(lesson.$('lesson-offer')), 'Next step Call the moves'); assert.equal(words(lesson.doc.querySelector('[data-today="player"]')), 'Next step: Call the moves'); lesson.line().querySelector('button').onclick(); assert.notEqual(lesson.$('lesson-offer').getAttribute('href'), '/drill.html?set=form&form=taegeuk-2&minutes=2', 'after leaving, the lesson has its own link again'); } finally { lesson.done(); }
});
test('an exercise that was ended early is not done: the way on says “Done” for whoever presses it, and the list knows that the step was opened', async () => {
  const p = await page('/drill.html?set=form&form=taegeuk-2&minutes=2', practiceIn(TWO, { at: 1 })), box = p.doc.querySelector('[data-today="end"]'), step = () => p.kept().steps[2];
  try {
    assert.deepEqual([p.kept().at, step().opened, step().done], [2, true, false], 'opened, as soon as its page is there');
    box.setAttribute('data-early', ''); p.reach(box); assert.equal(step().done, false); assert.equal(words(box), 'Done. Next step: What comes next?'); assert.equal(box.querySelector('a').getAttribute('href'), '/next-move.html?form=taegeuk-2&part=1');
    box.removeAttribute('data-early'); p.reach(box); assert.equal(step().done, true, '“Again”, and this time to the end'); assert.equal(words(box), 'Next step: What comes next?');
  } finally { p.done(); }
  const q = await page('/drill.html?set=form&form=taegeuk-2&minutes=2', practiceIn(TWO, { at: 2 })), end = q.doc.querySelector('[data-today="end"]');
  try { end.setAttribute('data-early', ''); q.reach(end); end.querySelector('a').onclick(); assert.deepEqual([q.kept().steps[2].done, q.kept().at], [true, 3]); } finally { q.done(); }
});
test('the home page leads to it with one line, and with one more for somebody whose belt it knows', () => {
  const home = read('index.html'), known = home.match(/<div class="hero-belt hero-belt-known" id="hero-belt-known" hidden>[^]*?<\/div>/)[0], links = (html) => html.match(/href="\/practice\.html#pr-today"/g).length;
  assert.equal(links(home.replace(known, '')), 1); assert.equal(links(known), 1);
});
