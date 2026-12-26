/* The page of "What comes next?": the real next-move.html and its script in the small test DOM. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { asked, formsOf, inWords, moveAt, stepLink, turnWords } from '../js/lib/next-move.js';
import { BELT_KEY } from '../js/lib/my-belt.js';
import { makePractice, TODAY_KEY } from '../js/lib/today.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('next-move.html'), forms = formsOf(JSON.parse(read('data/next-move.json'))), KEY = 'tkdflow.next-move.v1', PLAN = 'tkdflow.practicePlan.v1';
const until = async (ok, what) => { for (let i = 0; i < 1000; i++) { if (ok()) return; await new Promise((done) => setTimeout(done, 5)); } assert.fail(`never happened: ${what}`); };

let close = null;
async function page(t, { url = '/next-move.html', session = {}, local = {}, plan = null, state = null, storage = true, missing = false, line = false } = {}) {
  close?.();
  const env = installDom({ url: `https://tkdflow.com${url}`, session }), { doc, win } = env, asked = [];
  if (plan) globalThis.localStorage.setItem(PLAN, JSON.stringify(plan));
  for (const [key, value] of Object.entries(local)) globalThis.localStorage.setItem(key, JSON.stringify(value));
  if (line) parseInto(doc, doc.body, '<nav class="today-line"></nav>');   // js/today-line.js has put its line there before the page's own script runs
  parseInto(doc, doc.body, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
  const saved = ['history', 'fetch', 'scrollTo', 'Image'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  close = () => { close = null; env.restore(); for (const [name, d] of saved) if (d) Object.defineProperty(globalThis, name, d); else delete globalThis[name]; };
  t.after(() => close?.());
  const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }), $ = (id) => doc.getElementById(id);
  /* One of the two ways at a time, as a browser keeps it. */
  const ways = [$('nm-way-start'), $('nm-way-mixed')]; let on = ways[0];
  for (const radio of ways) Object.defineProperty(radio, 'checked', { get: () => radio === on, set(value) { if (value) on = radio; }, configurable: true });
  put('scrollTo', () => {}); win.scrollTo = globalThis.scrollTo;
  put('Image', class { set src(value) { asked.push(value); } });
  const steps = [state], urls = [url]; let place = 0;
  put('history', { get state() { return steps[place]; }, pushState(s, _, u = urls[place]) { steps.splice(place + 1); urls.splice(place + 1); steps.push(s); urls.push(u); place += 1; }, replaceState(s, _, u = urls[place]) { steps[place] = s; urls[place] = u; }, back() { place -= 1; win.dispatchEvent(env.event('popstate', { state: steps[place] })); } });
  put('fetch', async (file) => { if (missing) throw new TypeError('gone'); return { ok: true, status: 200, headers: new Headers(), text: async () => read(new URL(file, 'https://tkdflow.com').pathname.slice(1)) }; });
  if (!storage) Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('refused'); }, configurable: true });
  await import(`../js/pages/next-move.js?run=${Math.random()}`);
  const api = {
    env, doc, $, asked, url: () => urls[place], text: (id) => $(id).textContent, buttons: () => $('nm-answers').querySelectorAll('button'),
    round: () => JSON.parse(globalThis.sessionStorage.getItem(KEY)).round, item: () => api.round().items[api.round().at],
    press(what) { const el = typeof what === 'string' ? $(what) : what; assert.ok(el && !el.closest('[hidden]'), `${what} is on the page`); el.click(); },
    answer(good = true) { const { n } = api.item(); api.press(api.buttons().find((b) => (Number(b.dataset.n) === n) === good)); },
    key(key, target = doc.body) { target.dispatchEvent(env.event('keydown', { bubbles: true, key, target })); },
    start() { $('nm-setup').dispatchEvent(env.event('submit', { bubbles: true, cancelable: true })); },
    finish() { while ($('nm-result').hidden) { if ($('nm-told').hidden) api.answer(); api.press('nm-next'); } },
  };
  return api;
}
/** What the page's own style sheet says for one selector in a window of this size: the last word for each property. */
const css = read('css/next-move.css').replace(/\/\*[^]*?\*\//g, '');
function styled(selector, width, height) {
  const found = {}, take = (text) => { for (const [, names, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (names.split(',').some((name) => name.trim() === selector)) for (const line of body.split(';')) { const at = line.indexOf(':'); if (at > 0) found[line.slice(0, at).trim()] = line.slice(at + 1).trim(); } };
  const fits = (query) => query.split(',').some((one) => [...one.matchAll(/\(([^)]*)\)/g)].every(([, test]) => { const [, side, what, px] = /^(min|max)-(width|height): (\d+)px$/.exec(test) || []; return side && (side === 'min' ? (what === 'width' ? width : height) >= px : (what === 'width' ? width : height) <= px); }));
  for (const [, query, inside, plain] of css.matchAll(/@(?:media|supports) ([^{]+)\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}|([^{}@]+\{[^{}]*\})/g)) if (plain) take(plain); else if (fits(query)) take(inside);
  return found;
}
const ready = (p) => until(() => !p.$('nm-setup').hidden, 'the choice is there');
const begin = async (t, options) => { const p = await page(t, options); await ready(p); p.start(); return p; };

test('an address opens the form and the part, ready to start; Start asks for the first move of the part', async (t) => {
  const p = await page(t, { url: '/next-move.html?form=taegeuk-3&part=2' }); await ready(p);
  assert.equal(p.$('nm-form').value, 'taegeuk-3'); assert.equal(p.$('nm-part').value, '2'); assert.equal(p.text('nm-length'), '6 questions.');
  p.start(); const form = forms.find((f) => f.id === 'taegeuk-3');
  assert.equal(p.item().n, form.parts[1].first); assert.match(p.text('nm-count'), /^Question 1 of 6$/); assert.equal(p.url(), '/next-move.html?form=taegeuk-3&part=2');
  assert.match(p.text('nm-before-words'), /You just did.*Left knifehand strike/); assert.equal(p.buttons().length, 3); assert.ok(p.$('nm-page').hidden && !p.$('nm-round').hidden);
});

test('“Which form?” begins with the form of the visitor’s belt; the address and an open round of this tab go before it, a round that is over and the form studied last come after it', async (t) => {
  const studied = { 'tkdflow.learning.browser.v1': { version: 1, records: [{ form_id: 'koryo', saved: false, practised: false, last_pose: 3, pose_count: 20, studied_at: '2026-11-20T10:00:00Z', updated_at: '2026-11-20T10:00:00Z' }] } };
  const belt = (id, form) => ({ [BELT_KEY]: { belt: id, ...(form && { form }) } }), items = [{ n: 3, options: moveAt(forms.find((f) => f.id === 'taegeuk-2'), 3).pairs[0].concat(3) }];
  const kept = { [KEY]: JSON.stringify({ v: 1, round: { choice: { form: 'taegeuk-2', part: 2, way: 'mixed' }, items, at: 0, only: false } }) };
  const over = { [KEY]: JSON.stringify({ v: 1, round: { choice: { form: 'taegeuk-2', part: 2, way: 'mixed' }, items: [{ ...items[0], picked: 3 }], at: 1, only: false } }) };
  for (const [what, wants, options] of [
    ['nothing known', 'taegeuk-1 1', {}], ['studied last', 'koryo 1', { local: studied }], ['the belt', 'dan-gun 1', { local: { ...studied, ...belt('itf-yellow') } }], ['another form of the school', 'taegeuk-4 1', { local: belt('wt-green', 'taegeuk-4') }],
    ['a belt of ATA', 'songahm-1 1', { local: belt('ata-white') }], ['a belt whose form has no lesson: the last one before it', 'joong-gun 1', { local: { ...studied, ...belt('itf-red') } }], ['the address', 'do-san 1', { url: '/next-move.html?form=do-san', local: belt('itf-yellow') }],
    ['the round of this tab', 'taegeuk-2 2', { session: kept, local: belt('itf-yellow') }], ['the address before that', 'do-san 1', { url: '/next-move.html?form=do-san', session: kept, local: belt('itf-yellow') }],
    // A round that is over is one of the things practiced last: a belt goes before it, but the part and the way stay if it was with the form of this belt.
    ['a round that is over', 'taegeuk-2 2', { session: over, local: studied }], ['the belt before that', 'dan-gun 1', { session: over, local: belt('itf-yellow') }], ['over, with the form of the belt', 'taegeuk-2 2', { session: over, local: belt('wt-yellow-green') }]]) {
    const p = await page(t, options); await until(() => !p.$('nm-setup').hidden, 'the choice'); assert.equal(`${p.$('nm-form').value} ${p.$('nm-part').value}`, wants, what);
    if (options.session) assert.ok(p.$('nm-way-mixed').checked === wants.startsWith('taegeuk-2'), what);
  }
});

test('a screen reader is put on the question, which names the move before it; each answer has its full words, and the pictures have none', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-3&part=2' }), form = forms.find((f) => f.id === 'taegeuk-3');
  assert.equal(p.doc.activeElement, p.$('nm-question')); assert.equal(p.text('nm-question'), 'Question 1 of 6. You just did: Left knifehand strike. What comes next?');
  assert.equal(p.$('nm-before-words').closest('[aria-hidden="true"]') !== null, true, 'the same words are not read twice');
  for (const b of p.buttons()) { const move = moveAt(form, Number(b.dataset.n)); assert.equal(b.querySelector('.nm-words').textContent, move.name + (move.turn ? `, ${turnWords(move.turn)}` : '')); assert.equal(b.querySelector('img').getAttribute('alt'), ''); }
  assert.doesNotMatch(html.match(/<section class="nm-round"[^]*?<\/section>/)[0], /role="status"|aria-live/);
});

test('right: one word, the move, and Next; the page waits for the visitor', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }); p.answer();
  assert.match(p.text('nm-verdict'), /^Yes: Left low block, Quarter turn left\.$/); assert.equal(p.text('nm-more'), ''); assert.equal(p.doc.activeElement, p.$('nm-verdict')); assert.ok(p.$('nm-ask').hidden);
  await new Promise((done) => setTimeout(done, 1800)); assert.equal(p.round().at, 0); p.press('nm-next'); assert.equal(p.round().at, 1); assert.equal(p.doc.activeElement, p.$('nm-question'));
});

test('it goes on by itself only if that was chosen, and never after a wrong answer', async (t) => {
  const p = await page(t, { url: '/next-move.html?form=taegeuk-1&part=1' }); await ready(p); p.$('nm-auto').checked = true; p.start();
  p.answer(false); await new Promise((done) => setTimeout(done, 1800)); assert.equal(p.round().at, 0); p.press('nm-next');
  p.answer(); await until(() => p.round().at === 2, 'the next question comes'); assert.ok(!p.$('nm-ask').hidden);
});

test('wrong: the right move with its sentence, a link to its pose and what was chosen; the question comes again before the end', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }), form = forms[0]; p.answer(false); const { picked } = p.item();
  assert.match(p.text('nm-verdict'), /^No, this comes next: Left low block/); assert.ok(p.text('nm-more').includes(moveAt(form, 2).say)); assert.ok(p.text('nm-more').includes(`You chose: ${inWords(moveAt(form, picked))}.`));
  assert.equal(p.$('nm-more').querySelector('a').getAttribute('href'), '/taegeuk-1.html?pose=2#player');
  for (let i = 0; i < 5; i++) { p.press('nm-next'); if (i < 4) p.answer(); } assert.equal(p.text('nm-count'), 'Once more: 1 of 1'); assert.equal(p.item().n, 2);
  p.finish(); assert.equal(p.text('nm-result-title'), 'You knew 4 of 5 at once'); assert.equal(p.doc.activeElement, p.$('nm-result-title'));
  const links = p.$('nm-missed').querySelectorAll('a'); assert.equal(links.length, 1); assert.equal(links[0].getAttribute('href'), stepLink(form, 2));
  p.press('nm-only'); assert.deepEqual(p.round().items.map((item) => item.n), [2]); p.finish(); assert.equal(p.text('nm-result-title'), 'You knew 1 of 1 at once'); assert.ok(p.$('nm-only').hidden);
});

test('the end leads on: the next part, and after the last one the whole form, mixed', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=2' }); p.finish(); assert.equal(p.text('nm-on'), 'Next part'); p.press('nm-on');
  assert.deepEqual(p.round().choice, { form: 'taegeuk-1', part: 3, way: 'start' }); assert.match(p.url(), /part=3/);
  p.finish(); assert.equal(p.text('nm-on'), 'The whole form, mixed'); p.press('nm-on'); assert.deepEqual(p.round().choice, { form: 'taegeuk-1', part: 0, way: 'mixed' }); assert.equal(p.round().items.length, 10);
  p.finish(); assert.ok(p.$('nm-on').hidden); assert.ok(p.$('nm-ways').querySelectorAll('a').some((a) => a.getAttribute('href') === '/move-quiz.html?form=taegeuk-1'));
});

test('keys: 1 to 3 answer, Enter goes on; a button that has the focus is not pressed twice', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }); p.key('4'); assert.equal(p.item().picked, undefined);
  p.key(String(p.item().options.indexOf(2) + 1)); assert.equal(p.item().picked, 2); p.key('Enter', p.$('nm-next')); assert.equal(p.round().at, 0); p.key('Enter'); assert.equal(p.round().at, 1);
});

test('a remote for slides shows the answer, and the next press goes on; what was shown does not count and does not come again', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }), all = p.round().items.length; p.key('PageDown'); assert.equal(p.round().at, 0);
  assert.equal(p.item().picked, p.item().n); assert.equal(p.item().shown, true); assert.match(p.$('nm-verdict').textContent, /^This comes next: /); assert.equal(p.$('nm-told').hidden, false);
  p.key('PageDown', p.$('nm-next')); assert.equal(p.round().at, 1);
  p.key('1'); p.key('PageDown', p.$('nm-next')); assert.equal(p.round().at, 2, 'after an answer it goes on at once');
  const p2 = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }); for (let i = 0; i < all * 2; i++) p2.key('PageDown'); assert.equal(p2.$('nm-result').hidden, false);
  assert.equal(p2.$('nm-result-title').textContent, 'The end of the round'); assert.equal(p2.$('nm-result-text').textContent, 'Now do it standing up, without looking.'); assert.equal(p2.$('nm-missed').hidden, true);
});

test('the numbers 1, 2, 3 stand on the pictures of every screen, so that a class can call them out', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }); assert.deepEqual(p.buttons().map((b) => b.querySelector('.nm-key').textContent), ['1', '2', '3']);
  assert.doesNotMatch(css, /\.nm-key \{[^}]*display: none/); assert.match(css.slice(0, css.indexOf('@media (hover: hover) and (pointer: fine)')), /\.nm-key \{[^}]*font-size: 1\.05rem/);
});

const planOf = (form, marks) => ({ version: 1, choice: { forms: { [form]: 'new' }, aim: 'none', date: '', days: [1, 3], minutes: 20, from: '2026-12-24' }, start: '2026-12-24', kept: [], done: [], ...(marks && { marks: { [form]: marks } }) });
const toPlan = (p) => p.doc.querySelector('.cp-to-plan'), keptMarks = () => JSON.parse(globalThis.localStorage.getItem(PLAN)).marks;
test('missed places go into the practice plan with one press, never by themselves, and the marks that are there stay', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-3&part=2', plan: planOf('taegeuk-3', [2, 19]) }), form = forms.find((f) => f.id === 'taegeuk-3'), number = moveAt(form, p.item().n).numbers[0];
  p.answer(false); p.press('nm-next'); p.finish(); await until(() => toPlan(p), 'the button is there');
  assert.deepEqual(keptMarks(), { 'taegeuk-3': [2, 19] }, 'nothing without the press'); assert.equal(toPlan(p).textContent, 'Keep for my practice plan'); p.press(toPlan(p));
  assert.deepEqual(keptMarks(), { 'taegeuk-3': [2, number, 19].sort((a, b) => a - b) }); assert.match(p.$('nm-plan').querySelector('[role="status"]').textContent, /^Kept in your practice plan: movements 2/);
});
test('nothing missed, no plan, or a plan with other forms: nothing is offered, and no marks are taken out', async (t) => {
  let p = await begin(t, { url: '/next-move.html?form=taegeuk-3&part=2', plan: planOf('taegeuk-3', [2]) }); p.finish(); await until(() => toPlan(p), 'loaded'); assert.ok(p.$('nm-plan').hidden && toPlan(p).hidden); assert.deepEqual(keptMarks(), { 'taegeuk-3': [2] });
  for (const plan of [null, planOf('koryo')]) { p = await begin(t, { url: '/next-move.html?form=taegeuk-3&part=2', plan }); p.answer(false); p.press('nm-next'); p.finish(); await new Promise((done) => setTimeout(done, 60)); assert.equal(toPlan(p), null); assert.equal(p.$('nm-plan').children.length, 0); }
});

test('the second tap of a double tap does not answer the next question', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }), tap = (el) => el.dispatchEvent(p.env.event('click', { bubbles: true, detail: 1 }));
  tap(p.buttons()[0]); assert.equal(p.item().picked, undefined, 'too soon after Start'); await new Promise((done) => setTimeout(done, 450)); tap(p.buttons()[0]); assert.ok(p.item().picked);
  tap(p.$('nm-next')); assert.equal(p.round().at, 0);
});

test('large letters: nothing limits the height of the answers, so the turn at their end is never cut off', () => {
  for (const [width, height] of [[320, 568], [402, 680], [430, 932], [660, 900], [750, 292], [768, 1024], [1280, 800]]) {
    const list = styled('.nm-answers', width, height), answer = styled('.nm-answer', width, height), words = styled('.nm-words', width, height);
    assert.equal(list.display, 'grid'); assert.equal(answer.overflow, 'hidden', 'what is too high would not be seen');
    for (const [name, rule] of Object.entries({ list, answer, words })) assert.ok(!rule.height && (rule['max-height'] || 'none') === 'none', `${name} at ${width} x ${height}`);
    assert.match(list['grid-auto-rows'], /^(auto|minmax\(96px, (1fr|auto)\))$/);
  }
});

test('in a tall window the answers are not stretched into empty cards', () => {
  for (const [width, height] of [[640, 900], [660, 900], [700, 700], [744, 1026], [767, 1000], [768, 1024], [1280, 1000]]) {
    const ask = styled('.nm-ask', width, height); assert.match(styled('.nm-answers', width, height)['grid-template-columns'], /repeat\(auto-fit, minmax\(min\(100%, max\(30%, 6\.5em\)\), 1fr\)\)/, 'three beside each other, and fewer before a word breaks');
    assert.equal(ask['align-content'], 'start', `${width} x ${height}`); assert.doesNotMatch(ask['grid-template-rows'], /fr/, `${width} x ${height}`);
  }
  assert.match(styled('.nm-round', 430, 932)['min-height'], /^min\(.*, 46rem\)$/, 'below each other they share the height, up to a limit that grows with the letters');
});

test('“Go on by itself” counts also if it is ticked or cleared while a round waits', async (t) => {
  let p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=1' }); p.answer(); p.press('nm-stop'); p.$('nm-auto').checked = true; p.press('nm-back'); assert.equal(p.round().auto, true);
  p.press('nm-next'); p.answer(); await until(() => p.round().at === 2, 'the next question comes by itself');
  const session = { [KEY]: globalThis.sessionStorage.getItem(KEY) };
  p = await page(t, { session }); await ready(p); assert.equal(p.$('nm-auto').checked, true, 'the choice shows how the open round goes on');
  p.$('nm-auto').checked = false; p.press('nm-back'); p.answer(); await new Promise((done) => setTimeout(done, 1800)); assert.equal(p.round().at, 2);
});

test('mixed questions stay in the part that was chosen, and the choice does not say “anywhere”', async (t) => {
  const p = await page(t, { url: '/next-move.html?form=koryo&part=5&way=mixed' }); await ready(p); p.start(); const part = asked(forms.find((f) => f.id === 'koryo'), 5);
  assert.ok(p.round().items.every((item) => part.includes(item.n))); assert.match(html.match(/<label for="nm-way-mixed">([^<]*)</)[1], /^Mixed: (?!.*anywhere)/);
});

test('the end says what its links do, also for the return to ready', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=taegeuk-1&part=3' }), end = forms[0].moves.length;
  while (p.item().n !== end) { p.answer(); p.press('nm-next'); } p.answer(false); p.press('nm-next'); p.finish();
  assert.equal(p.$('nm-missed').querySelector('a').getAttribute('href'), '/taegeuk-1.html?part=3#player'); assert.match(p.text('nm-result-text'), /last part/); assert.doesNotMatch(p.text('nm-result-text'), /just this step/);
});

test('the pictures of the next question are asked for ahead, and no others', async (t) => {
  const p = await begin(t, { url: '/next-move.html?form=koryo&part=all' }), { items } = p.round(), first = new Set([0, 1].flatMap((i) => [items[i].n - 1, ...items[i].options]).map((n) => `/assets/poses/koryo/${n}.webp`));
  assert.deepEqual(new Set(p.asked), first);
});

test('a round stays in the tab: after a reload it goes on, by the button if the page is opened again; Back closes it', async (t) => {
  let p = await begin(t, { url: '/next-move.html?form=do-san&part=1' }); p.answer(); p.press('nm-next'); const session = { [KEY]: globalThis.sessionStorage.getItem(KEY) };
  p = await page(t, { session, state: { next: true } }); await until(() => !p.$('nm-round').hidden, 'the round goes on'); assert.equal(p.text('nm-count'), 'Question 2 of 4');
  p = await page(t, { session }); await ready(p); assert.match(p.text('nm-resume-text'), /Do-San, question 2 of 4/); p.press('nm-back'); assert.ok(!p.$('nm-round').hidden);
  let seen = null; p.$('nm-resume').scrollIntoView = (o) => { seen = o; };
  p.press('nm-stop'); assert.ok(!p.$('nm-page').hidden && p.$('nm-round').hidden); assert.equal(p.doc.activeElement, p.$('nm-form'));
  await new Promise((r) => setTimeout(r, 90)); assert.deepEqual(seen, { block: 'center', behavior: 'instant' }, 'the browser goes back to where Start was pressed: “Go on with it” stands above that');
});

test('without storage a round works; without the file the page says so; without JavaScript it leads to the text versions', async (t) => {
  let p = await page(t, { storage: false }); await ready(p); p.start(); assert.equal(p.buttons().length, 3); p.key('1'); assert.ok(!p.$('nm-told').hidden);
  p = await page(t, { missing: true }); await until(() => /did not arrive/.test(p.text('nm-wait')), 'a message'); assert.ok(p.$('nm-setup').hidden);
  assert.match(html, /<noscript>[^]*href="\/companions\.html"[^]*<\/noscript>/); assert.match(html, /<form[^>]*id="nm-setup" hidden/); assert.match(read('js/load-check.js'), /#nm-wait/);
});

/** The parts of the choice in their order, and whether each stands in the fold. */
const PARTS = ['nm-form', 'nm-part', 'nm-way-start', 'nm-auto', 'nm-length', 'nm-start'], inside = (el) => el.children.flatMap((child) => [child, ...inside(child)]);
const order = (p) => inside(p.$('nm-setup')).filter(({ id }) => PARTS.includes(id)).map((el) => (el.closest('details') ? `(${el.id})` : el.id)).join(' ');
test('as a step of “Practice now” Start comes first, with what is asked about, and the choice is folded below; everywhere else nothing changes', async (t) => {
  const choice = { minutes: 20, form: { id: 'taegeuk-3', name: 'Taegeuk 3' }, part: 2 }, all = makePractice(choice, '2026-12-26'), at = all.steps.findIndex(({ href }) => href.startsWith('/next-move.html')), url = all.steps[at].href;
  const open = async (options) => { const p = await page(t, options); await ready(p); return p; }, practice = (more = {}) => ({ [TODAY_KEY]: { ...all, at, ...more } });
  const usual = 'nm-form nm-part nm-way-start nm-auto nm-start nm-length', p = await open({ url, local: practice(), line: true });
  assert.equal(order(p), 'nm-length nm-start (nm-form) (nm-part) (nm-way-start) (nm-auto)'); assert.ok(!p.$('nm-fold').hasAttribute('open')); assert.equal(p.$('nm-fold').querySelector('summary').textContent, 'Change something');
  assert.equal(p.text('nm-length'), '6 questions: Taegeuk 3 (Sam Jang), part 2, move by move.'); assert.equal(p.$('nm-form').value, 'taegeuk-3'); assert.equal(p.$('nm-part').value, '2');
  // what is chosen in the fold is what the sentence says and what Start asks
  p.$('nm-part').value = '0'; p.$('nm-way-mixed').checked = true; p.$('nm-setup').dispatchEvent(p.env.event('change', { bubbles: true })); assert.equal(p.text('nm-length'), '10 questions: Taegeuk 3 (Sam Jang), the whole form, mixed.');
  p.start(); assert.deepEqual(p.round().choice, { form: 'taegeuk-3', part: 0, way: 'mixed' });
  p.$('nm-resume').scrollIntoView = () => {}; p.press('nm-stop'); assert.equal(p.doc.activeElement, p.$('nm-start'), 'not on a field that is folded away');
  for (const [what, options] of [['no practice', { url }], ['its line is not there: it was left', { url, local: practice({ left: true }) }], ['other settings than those of the step', { url: '/next-move.html?form=koryo&part=1', local: practice(), line: true }],
    ['another step is open', { url, local: practice({ at: 0 }), line: true }], ['not readable', { url, local: { [TODAY_KEY]: 'x' }, line: true }]]) {
    const other = await open(options); assert.equal(order(other), usual, what); assert.equal(other.$('nm-fold'), null, what); assert.match(other.text('nm-length'), /^\d+ questions\.$/, what);
  }
});

test('beside the start for a class the page says what to choose and how two teams play', () => {
  const box = html.match(/<form class="nm-setup"[^]*?<\/form>/)[0], line = /<p class="nm-class">([^<]*)<\/p>/.exec(box);
  assert.ok(line.index > box.indexOf('id="nm-start-full"')); assert.match(line[1], /class.*the whole form, mixed.*[Tt]wo teams.*in turns.*on paper/, 'mixed: ten questions, while the whole form in its order can be “a long round”'); assert.match(html, /<option|id="nm-part"/);
});

test('the ways to it: practice, footer, resources, every lesson and text version with its form, and the end of “Which move is this?”', () => {
  assert.match(read('practice.html').match(/<main[^]*<\/main>/)[0], /href="\/next-move\.html"/); assert.match(read('layout/footer.html'), /href="\/next-move\.html"/); assert.match(read('data/community.json'), /"url": "next-move\.html"/);
  for (const { id, url } of forms) for (const file of [url.slice(1), `companions/${id}.html`]) assert.ok(read(file).match(/<main[^]*<\/main>/)[0].includes(`href="/next-move.html?form=${id}"`), file);
  assert.match(read('move-quiz.html').match(/<section[^>]*id="mq-result"[^]*?<\/section>/)[0], /id="mq-order" href="\/next-move\.html"/); assert.match(read('js/pages/move-quiz.js'), /\$\('mq-order'\)\.href/);
  assert.match(html.split('<main')[1], /href="\/move-quiz\.html"/);
});
