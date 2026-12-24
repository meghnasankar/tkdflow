/* “Practice now”: the steps (js/lib/today.js), the part of practice.html, and the line that leads through the pages of the steps (js/today-line.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { installDom, settle } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { createTodayStore, goOnAt, LENGTHS, makePractice, nextPart, partsFor, TODAY_KEY } from '../js/lib/today.js';
import { titleOf } from '../js/lib/form-name.js';
import { createPlanStore, newPlan } from '../js/lib/practice-plan.js';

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
  for (const minutes of LENGTHS) for (const choice of [{}, ...choices]) for (const { href } of makePractice({ minutes, ...choice }, DAY).steps) {
    const url = new URL(href, 'https://x.test'), get = (key) => url.searchParams.get(key), id = url.pathname.slice(1, -5);
    if (id === 'drill') { assert.ok(['2', '5', '10'].includes(get('minutes')), href); assert.ok(drill.includes(get('set'))); if (get('part')) assert.match(get('part'), /^(stance|block|kick)$/); }
    else if (id === 'next-move') assert.ok(get('part') === 'all' || partsFor(get('form')).some(({ n }) => String(n) === get('part')), href);
    else if (get('moves')) { const last = Number(/^1-(\d+)$/.exec(get('moves'))[1]); assert.ok(partsFor(id).some((part) => part.last === last), href); }
    else if (get('part')) assert.ok(partsFor(id).some(({ n }) => String(n) === get('part')), href);
  }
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
});
test('the practice is kept for its day only; what is broken or refused does not stop anybody', () => {
  const source = memory(), store = createTodayStore(() => source), practice = makePractice({ minutes: 10 }, DAY);
  assert.ok(store.save(practice)); assert.deepEqual(store.load(DAY), practice);
  assert.equal(store.load('2026-12-25'), null); assert.equal(source.getItem(TODAY_KEY), null, 'thrown away on the next day');
  for (const bad of ['{', '{"v":1}', JSON.stringify({ ...practice, about: undefined }), JSON.stringify({ ...practice, at: 'x' }), JSON.stringify({ ...practice, steps: [{ ...practice.steps[0], href: 'https://example.com/' }] }), JSON.stringify({ ...practice, steps: [{ ...practice.steps[0], href: '//example.com/a.html' }] })]) { source.setItem(TODAY_KEY, bad); assert.equal(store.load(DAY), null, bad); }
  const refused = createTodayStore(() => { throw new Error('refused'); }); assert.equal(refused.load(DAY), null); assert.equal(refused.save(practice), false); refused.clear();
});
test('go on: the step that is open, else the next one that is not done, else none', () => {
  const steps = (...done) => done.map((d) => ({ done: Boolean(d) }));
  assert.deepEqual([goOnAt({ steps: steps(0, 0, 0), at: 0 }), goOnAt({ steps: steps(1, 0, 0), at: 0 }), goOnAt({ steps: steps(0, 1, 1), at: 2 }), goOnAt({ steps: steps(1, 1, 1), at: 2 })], [0, 1, 0, -1]);
});

/* ── practice.html ── */
let run = 0;
async function page(url, storage, { line = true, script = '' } = {}) {
  const env = installDom({ url: `https://tkdflow.com${url}`, fetch: async (u) => new Response(read(String(u).slice(1))) }), Real = Date, before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { if (storage) return storage; throw new Error('refused'); } });
  globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [`${DAY}T12:00:00`])); } static now() { return new Real(`${DAY}T12:00:00`).getTime(); } };
  const holder = env.el('script'); env.doc.body.append(holder);
  const rest = env.el('div'); env.doc.body.append(rest); parseInto(env.doc, rest, mainOf(url.slice(1).split(/[?#]/)[0]));
  env.doc.currentScript = holder; env.doc.readyState = 'complete';
  let watch; const seen = [];
  if (line) new Function('document', 'location', 'localStorage', 'addEventListener', 'IntersectionObserver', read('js/today-line.js'))(env.doc, env.location, storage || { getItem() { throw new Error('refused'); }, setItem() { throw new Error('refused'); } }, env.win.addEventListener.bind(env.win), class { constructor(f) { watch = f; } observe(el) { seen.push(el); } });
  if (script) { await import(`../js/pages/${script}.js?today=${++run}`); await settle(12); }
  const $ = (id) => env.doc.getElementById(id), kept = () => JSON.parse(storage.getItem(TODAY_KEY));
  return { ...env, $, kept, seen, reach: () => watch([{ isIntersecting: true }]), line: () => env.doc.querySelector('.today-line'), done: () => { env.restore(); globalThis.Date = Real; if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete globalThis.localStorage; } };
}
const words = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const practiceIn = (choice, more = {}) => memory({ [TODAY_KEY]: JSON.stringify({ ...makePractice(choice, DAY), ...more }) });
const TWO = { minutes: 20, form: { id: 'taegeuk-2', name: 'Taegeuk 2' }, part: 1 };

test('without JavaScript practice.html is the list it was: the new part is hidden in the page itself', () => {
  assert.match(mainOf('practice.html'), /<section [^>]*id="pr-today"[^>]* hidden>/); assert.match(mainOf('practice.html'), /<h2 id="pr-now">Exercises<\/h2>/);
});
test('the forms to choose are those with a lesson, after “I have no form yet”', () => {
  const options = [.../<select id="pt-form">([^]*?)<\/select>/.exec(read('practice.html'))[1].matchAll(/<option value="([^"]*)">([^<]*)</g)].map((m) => [m[1], m[2]]);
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
    p.$('pt-other').click(); assert.equal(storage.getItem(TODAY_KEY), null); assert.ok(p.$('pt-open').hidden && !p.$('pt-make').hidden);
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
    try { const box = p.doc.querySelector('[data-today="end"]'); assert.equal(box.hidden, false); assert.equal(words(box), `Next step: ${next}`); assert.ok(p.seen.includes(box)); assert.equal(p.kept().steps[at].done, false); p.reach(); assert.equal(p.kept().steps[at].done, true); } finally { p.done(); }
  }
  const quiz = await page('/move-quiz.html', practiceIn({ minutes: 30 }, { at: 4 })); try { assert.equal(words(quiz.doc.querySelector('[data-today="end"]')), 'Next step: Cool down'); } finally { quiz.done(); }
  const lesson = await page('/taegeuk-2.html?part=1', practiceIn(TWO, { at: 1 }));
  try { assert.equal(words(lesson.$('lesson-offer')), 'Next step Call the moves'); assert.equal(words(lesson.doc.querySelector('[data-today="player"]')), 'Next step: Call the moves'); lesson.line().querySelector('button').onclick(); assert.notEqual(lesson.$('lesson-offer').getAttribute('href'), '/drill.html?set=form&form=taegeuk-2&minutes=2', 'after leaving, the lesson has its own link again'); } finally { lesson.done(); }
});
test('the home page leads to it with one line', () => { assert.equal(read('index.html').match(/href="\/practice\.html#pr-today"/g).length, 1); });
