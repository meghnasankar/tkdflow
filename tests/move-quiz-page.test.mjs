/* The page of "Which move is this?": the real move-quiz.html and its script in the small test DOM. Only the 3D view is a stand-in that
   writes down what it is asked; the movements it gets are the real ones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { clash, movesOf, namesFor, questionsOf } from '../js/lib/move-quiz.js';
import { BELT_KEY } from '../js/lib/my-belt.js';
import { lessonMotion } from '../js/animation/move-clip.js';
import { styled } from './helpers/window-style.mjs';

register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  if (!/animation\\/move-view\\.js$/.test(s)) return next(s, c);
  return { url: 'data:text/javascript,' + encodeURIComponent('export const createMoveView = (...a) => globalThis.__quizView(...a);'), shortCircuit: true };
}`));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('move-quiz.html'), questions = new Map(questionsOf(movesOf(JSON.parse(read('data/move-quiz.json')))).map((q) => [q.id, q]));
const until = async (ok, what) => { for (let i = 0; i < 2400; i++) { if (ok()) return; await new Promise((done) => setTimeout(done, 5)); } assert.fail(`never happened: ${what}`); };
const KEY = 'tkdflow.move-quiz.v1';

/** Opens the page. `view`: 'ready', 'late' (until page.arrive()), 'none' (no WebGL) or 'lost'. `state` and `session` are what a reload leaves. */
let close = null;
async function page(t, { url = '/move-quiz.html', view = 'ready', session = {}, belt = '', state = null, storage = true, missing = () => false } = {}) {
  await close?.(); for (const id of 'xyz') await lessonMotion(id, async () => ({}));   // the lessons kept from the page before make room
  const env = installDom({ url: `https://tkdflow.com${url}`, session }), { doc, win } = env;
  if (belt) globalThis.localStorage.setItem(BELT_KEY, JSON.stringify({ belt }));
  parseInto(doc, doc.body, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
  const $ = (id) => doc.getElementById(id), saved = ['history', 'fetch', 'scrollTo', '__quizView'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  const seen = { shown: [], calls: [], opts: null, ready: view === 'ready' };
  const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  /* What the page still has under way (the next movement, the view) comes to an end before the document is taken away. */
  close = async () => {
    close = null; await until(() => seen.opts || view === 'none' || missing('/data/move-quiz.json'), 'the view is made'); await new Promise((done) => setTimeout(done, 40));
    env.restore(); for (const [name, d] of saved) if (d) Object.defineProperty(globalThis, name, d); else delete globalThis[name];
  };
  t.after(() => close?.());
  /* One of the five choices at a time, as a browser keeps it. */
  const radios = $('mq-setup').querySelectorAll('input'); let on = radios.find((radio) => radio.value === 'all');
  for (const radio of radios) Object.defineProperty(radio, 'checked', { get: () => radio === on, set(value) { if (value) on = radio; }, configurable: true });
  put('scrollTo', () => {}); win.scrollTo = globalThis.scrollTo;
  const steps = [state], urls = [url]; let place = 0;
  const go = (by) => { place += by; win.dispatchEvent(env.event('popstate', { state: steps[place] })); };
  put('history', { get state() { return steps[place]; }, pushState(s, _, u = urls[place]) { steps.splice(place + 1); urls.splice(place + 1); steps.push(s); urls.push(u); place += 1; }, replaceState(s, _, u = urls[place]) { steps[place] = s; urls[place] = u; }, back: () => go(-1) });
  put('fetch', async (file) => { const path = String(file).replace(/^https:\/\/tkdflow\.com/, ''); if (missing(path)) throw new TypeError('gone'); return { ok: true, status: 200, headers: new Headers(), text: async () => read(path.slice(1)) }; });
  if (!storage) Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('refused'); }, configurable: true });
  put('__quizView', (canvas, opts) => {
    if (view === 'none') throw new Error('no WebGL');
    seen.opts = opts; if (view === 'ready') setTimeout(opts.onReady, 0); if (view === 'lost') setTimeout(() => opts.onError({ lost: true }), 0);
    return { get ready() { return seen.ready; }, playing: true, show(clip) { seen.shown.push(clip.id); seen.calls.push('show'); opts.onTurn('front'); }, look(name) { seen.calls.push(name); opts.onTurn(name); }, play(on) { this.playing = on; opts.onPlay(on); }, rest(on) { seen.calls.push(on ? 'rest' : 'draw'); } };
  });
  await import(`../js/pages/move-quiz.js?run=${Math.random()}`);
  const round = () => JSON.parse(globalThis.sessionStorage.getItem(KEY)).round, item = () => round().items[round().at], q = () => questions.get(item().id);
  const api = {
    env, doc, $, seen, round, item, q, text: (id) => $(id).textContent, url: () => urls[place], back: () => go(-1), set: (id, value) => { const el = $(id); if (value === true) el.checked = true; else el.value = value; el.dispatchEvent(env.event('change', { bubbles: true })); },
    arrive() { seen.ready = true; seen.opts.onReady(); }, buttons: () => $('mq-answers').querySelectorAll('button'),
    press(what) { const el = typeof what === 'string' ? $(what) : what; assert.ok(el && !el.hidden && !el.closest('[hidden]'), `${what} is on the page`); el.click(); },
    answer(good = true) { api.press(api.buttons().find((b) => (b.dataset.name === q().answer) === good)); },
    key(key, target = doc.body, more = {}) { target.dispatchEvent(env.event('keydown', { bubbles: true, key, target, ...more })); },
    start() { $('mq-setup').dispatchEvent(env.event('submit', { bubbles: true, cancelable: true })); },
  };
  return api;
}
const usable = (p) => until(() => !p.$('mq-setup').hidden, 'the choice is there');
const drawn = (p) => until(() => p.seen.shown.at(-1) === p.q().move.id && p.$('mq-loading').hidden, 'the figure shows the question');
const begin = async (t, options) => { const p = await page(t, options); await usable(p); p.start(); return p; };

test('Start alone gives a round from the first WT forms, with the first figure made beforehand', async (t) => {
  const p = await page(t); await usable(p);
  assert.equal(p.$('mq-forms').value, 'first'); await until(() => p.seen.shown.length === 1, 'the first figure is made while the choice is still open');
  p.start(); await drawn(p);
  assert.equal(p.round().items.length, 10); assert.ok(p.round().items.every((item) => /^taegeuk-[123]:/.test(item.id)));
  assert.ok(p.$('mq-page').hidden && !p.$('mq-quiz').hidden); assert.match(p.text('mq-count'), /1 of 10/); assert.equal(p.url(), '/move-quiz.html');
  assert.equal(p.seen.shown.length, 1, 'and it is not made again'); assert.equal(p.buttons().length, 4); assert.equal(p.doc.activeElement, p.$('mq-question'));
});

test('the answer is told in words, on the button, by the lesson’s sentence and with a link to the pose', async (t) => {
  const p = await begin(t, { url: '/move-quiz.html?form=koryo' }); await drawn(p);
  let q = p.q(); p.answer(true);
  assert.match(p.text('mq-verdict'), new RegExp(`^Right.*${q.answer}`, 'i')); assert.equal(p.buttons().find((b) => b.dataset.name === q.answer).dataset.mark, 'right');
  assert.equal(p.text('mq-lesson'), q.move.line); assert.deepEqual(p.$('mq-links').querySelectorAll('a').map((a) => a.getAttribute('href')), [`/koryo.html?pose=${q.move.n}#player`]);
  assert.match(p.text('mq-score'), /1/); assert.equal(p.doc.activeElement, p.$('mq-next'));
  p.press('mq-next'); await drawn(p); q = p.q();
  assert.equal(p.text('mq-verdict'), ''); assert.ok(p.$('mq-told').hidden && !p.$('mq-hint').hidden);
  p.answer(false); const { picked } = p.item();
  assert.match(p.text('mq-verdict'), new RegExp(`^No.*${q.answer}`, 'i'));
  assert.deepEqual(p.buttons().map((b) => b.dataset.mark), p.item().options.map((name) => (name === q.answer ? 'right' : name === picked ? 'wrong' : 'other')));
  const mine = p.buttons().find((b) => b.dataset.name === picked); assert.match(mine.textContent, /Your answer/, 'not by color alone');
  const [, other] = p.$('mq-links').querySelectorAll('a'); assert.ok(other.textContent.toLowerCase().includes(picked)); assert.match(other.getAttribute('href'), /\.html\?pose=\d+#player$/);
  p.press(mine); p.answer(true); assert.equal(p.item().picked, picked, 'the first answer counts'); assert.match(p.text('mq-score'), /1/);
});

test('the next movement is made ready as soon as there is an answer', async (t) => {
  const asked = [], p = await begin(t, { url: '/move-quiz.html?style=ata', missing: (path) => { asked.push(path); return false; } }); await drawn(p);
  const { items } = p.round(), here = items[0].id.split(':')[0], i = items.findIndex((item) => item.id.split(':')[0] !== here);
  for (let n = 0; n < i - 1; n++) { p.answer(); p.press('mq-next'); await drawn(p); }
  const lesson = `/data/lessons/${items[i].id.split(':')[0]}.json`; assert.ok(!asked.includes(lesson)); p.answer(); await until(() => asked.includes(lesson), 'the next lesson is on its way');
});

test('keys: 1 to 4 answer, Enter goes on, and a pressed button does not count twice', async (t) => {
  const p = await begin(t); await drawn(p);
  p.key('Enter'); assert.equal(p.round().at, 0, 'no way on without an answer');
  p.key('2', p.doc.body, { ctrlKey: true }); assert.equal(p.item().picked, undefined, 'a shortcut of the browser is no answer');
  p.key('3'); assert.equal(p.item().picked, p.item().options[2]);
  p.key('Enter', p.$('mq-next')); assert.equal(p.round().at, 0, 'the button does that by itself'); p.key('Enter'); assert.equal(p.round().at, 1);
});

test('a remote for slides shows the answer, and the next press goes on; what was shown does not count', async (t) => {
  const p = await begin(t); await drawn(p); p.key('PageDown'); assert.equal(p.round().at, 0); assert.equal(p.item().shown, true); assert.match(p.$('mq-verdict').textContent, /^It’s an? /); assert.equal(p.$('mq-score').textContent, '', 'no “0 right” for a whole class');
  p.key('PageDown', p.$('mq-next')); assert.equal(p.round().at, 1, 'also while Next has the focus'); assert.equal(p.$('mq-score').textContent, '', 'the next question has none either'); assert.match(p.$('mq-count').textContent, /^Question 2 of 10$/);
  for (let i = 0; i < 40 && p.$('mq-result').hidden; i++) p.key('PageDown'); assert.equal(p.$('mq-result').hidden, false); assert.equal(p.$('mq-result-title').textContent, 'The end of the round'); assert.equal(p.$('mq-missed').hidden, true);
});

test('the end of a round says only what is true: how many were right of those that were answered, and that the shown ones do not count', async (t) => {
  const play = async (how) => { const p = await begin(t); await drawn(p); for (const [i, one] of how.entries()) { const before = how.slice(0, i); assert.equal(p.text('mq-score'), before.includes('shown') ? '' : `${before.filter((x) => x === 'right').length} right`); if (one === 'shown') p.key('PageDown'); else p.answer(one === 'right'); p.press('mq-next'); } return [p.text('mq-result-title'), p.text('mq-result-text'), p]; };
  const right = Array(10).fill('right'), put = (at, one) => right.map((x, i) => (at.includes(i) ? one : x));
  const [title, text, p] = await play(put([6, 8], 'shown')); assert.equal(title, '8 of 8 right'); assert.equal(text, 'The answers that were shown don’t count. Now look for these moves in the lessons.');
  assert.doesNotMatch(p.text('mq-result'), /You know|You named/); assert.match(p.$('mq-result').querySelector('a[href="/find-the-mistake.html"]').textContent, /\(WT\)/, 'its rules are those of one style, whatever the round was about');
  assert.deepEqual((await play(put([9], 'shown').map((x, i) => (i === 3 ? 'wrong' : x)))).slice(0, 2), ['8 of 9 right', 'The answers that were shown don’t count. Look at these again:']);
  assert.deepEqual((await play(right)).slice(0, 2), ['10 of 10 right', 'You named every one.']);
});

test('on a low window beside the figure, after the answer only the pressed and the right name stay, so that “Next” is in the window; on others all four stay', () => {
  const sheet = read('css/move-quiz.css'), other = (width, height) => styled(sheet, '.mq-answer[data-mark="other"]', { width, height }).display;
  for (const [w, h] of [[667, 331], [750, 292], [812, 331]]) { assert.equal(other(w, h), 'none', `${w}x${h}`); assert.equal(styled(sheet, '.mq-next', { width: w, height: h })['align-self'], 'start', 'at the top of its row, beside two links'); }
  for (const [w, h] of [[844, 390], [390, 664], [320, 568], [1280, 800], [331, 340]]) assert.notEqual(other(w, h), 'none', `${w}x${h}`);
  assert.match(read('js/pages/move-quiz.js'), /'other'/, 'the mark that the style speaks of');
});

test('the four answers have the numbers 1 to 4 on every screen, so that a class can call them out', async (t) => {
  const p = await begin(t); assert.deepEqual(p.buttons().map((b) => b.querySelector('.mq-key').textContent), ['1', '2', '3', '4']);
  assert.doesNotMatch(read('css/move-quiz.css'), /\.mq-key \{[^}]*display: none/);
});

test('after a round that was left, the focus is on the first choice, which is on the screen', async (t) => {
  const p = await begin(t, { url: '/move-quiz.html?style=wt' }); await drawn(p);
  p.press('mq-leave'); await new Promise((done) => setTimeout(done, 5));
  assert.ok(p.$('mq-quiz').hidden && !p.$('mq-page').hidden); assert.equal(p.doc.activeElement, p.$('mq-forms'));
});

test('the end lists the missed ones; practicing them asks exactly those; a new round is another one', async (t) => {
  const p = await begin(t, { url: '/move-quiz.html?style=itf&ask=blocks' }); await drawn(p);
  assert.ok(p.round().items.every((item) => questions.get(item.id).kind === 'block'));
  const wrong = [];
  for (let i = 0; i < 10; i++) { const good = ![2, 5].includes(i); if (!good) wrong.push(p.item().id); p.answer(good); p.press('mq-next'); }
  assert.ok(p.$('mq-quiz').hidden && !p.$('mq-result').hidden); assert.match(p.text('mq-result-title'), /8 of 10/); assert.equal(p.doc.activeElement, p.$('mq-result-title'));
  assert.deepEqual(p.$('mq-missed').querySelectorAll('a').map((a) => a.getAttribute('href')), wrong.map((id) => `/${id.split(':')[0]}.html?pose=${id.split(':')[1]}#player`));
  p.press('mq-retry'); assert.deepEqual(p.round().items.map((item) => item.id).sort(), [...wrong].sort()); assert.ok(p.round().items.every((item) => !item.picked));
  for (let i = 0; i < 2; i++) { p.answer(); p.press('mq-next'); }
  assert.ok(p.$('mq-retry').hidden && p.$('mq-missed').hidden, 'nothing missed');
  p.press('mq-new'); assert.equal(p.round().items.length, 10); assert.ok(p.round().items.every((item) => questions.get(item.id).kind === 'block' && questions.get(item.id).move.style === 'itf'));
});

test('the address chooses the forms and the kind, and a choice made here is in the address afterwards', async (t) => {
  let p = await page(t, { url: '/move-quiz.html?form=koryo&ask=stances' }); await usable(p);
  assert.equal(p.$('mq-forms').value, 'koryo'); assert.ok(p.$('mq-ask-stance').checked);
  p.set('mq-forms', 'wt'); p.start(); assert.equal(p.url(), '/move-quiz.html?style=wt&ask=stances'); assert.ok(p.round().items.every((item) => item.id.endsWith(':stance')));
  p = await page(t, { url: '/move-quiz.html?form=nothing&style=%3Cb%3E&ask=constructor' }); await usable(p); assert.equal(p.$('mq-forms').value, 'first'); assert.ok(p.$('mq-ask-all').checked);
  p.set('mq-forms', 'taegeuk-1'); assert.equal(p.text('mq-few'), ''); p.set('mq-ask-kick', true); assert.match(p.text('mq-few'), /kicks/, 'one kick in this form: the page says that others are mixed in');
});

test('“Which forms?” begins with the form of the visitor’s belt; an address and an open round of this tab go before it, a round that is over comes after it', async (t) => {
  const item = { id: 'koryo:2', options: null }, q = questions.get('koryo:2'), others = [...new Set([...questions.values()].filter((x) => x.kind === q.kind && x.answer !== q.answer).map((x) => x.answer))].filter((name) => !clash(name, q.answer, 'wt')).slice(0, 3);
  item.options = [q.answer, ...others]; const session = { [KEY]: JSON.stringify({ v: 1, round: { choice: { forms: 'wt', ask: 'kick' }, items: [item], at: 0, words: false } }) };
  const over = (forms) => ({ [KEY]: JSON.stringify({ v: 1, round: { choice: { forms, ask: 'kick' }, items: [{ ...item, picked: q.answer }], at: 1, words: false } }) });
  for (const [what, wants, options] of [
    ['nothing known', 'first all', {}], ['the belt', 'joong-gun all', { belt: 'itf-blue' }], ['a belt of ATA', 'songahm-1 all', { belt: 'ata-white' }], ['a belt whose form has no lesson: the last one before it', 'joong-gun all', { belt: 'itf-red' }],
    ['the address', 'koryo all', { url: '/move-quiz.html?form=koryo', belt: 'itf-blue' }], ['a style in the address', 'wt all', { url: '/move-quiz.html?style=wt', belt: 'itf-blue' }], ['only a kind in the address', 'first kick', { url: '/move-quiz.html?ask=kicks', belt: 'itf-blue' }],
    ['the round of this tab', 'wt kick', { session, belt: 'itf-blue' }], ['a round that is over', 'wt kick', { session: over('wt') }], ['the belt before that', 'joong-gun all', { session: over('wt'), belt: 'itf-blue' }],
    ['over, with the form of the belt', 'joong-gun kick', { session: over('joong-gun'), belt: 'itf-blue' }]]) {
    const p = await page(t, { ...options }); await usable(p); assert.equal(`${p.$('mq-forms').value} ${['all', 'block', 'hand', 'kick', 'stance'].find((id) => p.$(`mq-ask-${id}`).checked)}`, wants, what);
  }
});

test('Back from a lesson finds the round as it was; Back from the round leads to the choice, which offers to go on', async (t) => {
  let p = await begin(t); await drawn(p); p.answer(); p.press('mq-next'); p.answer(false);
  const session = { [KEY]: globalThis.sessionStorage.getItem(KEY) }, { picked, id } = p.item();
  p = await page(t, { session, state: { quiz: true } }); await until(() => !p.$('mq-quiz').hidden, 'the round is open again');
  assert.equal(p.item().id, id); assert.match(p.text('mq-count'), /2 of 10/); assert.equal(p.buttons().find((b) => b.dataset.name === picked).dataset.mark, 'wrong');
  p = await page(t, { session }); await usable(p); assert.ok(p.$('mq-quiz').hidden, 'a visit by a link starts at the choice'); assert.match(p.text('mq-resume-text'), /2 of 10/);
  p.press('mq-back'); assert.equal(p.item().id, id); p.back(); assert.ok(p.$('mq-quiz').hidden && !p.$('mq-page').hidden && !p.$('mq-resume').hidden);
});

test('a stored round that no longer fits, or no storage at all, does no harm', async (t) => {
  const good = { choice: { forms: 'first', ask: 'all' }, at: 0, words: false, items: [{ id: 'taegeuk-1:2', options: ['low block', 'high block', 'inside block', 'outside block'] }] };
  for (const round of [null, { ...good, items: [] }, { ...good, at: 5 }, { ...good, items: [{ id: 'gone:3', options: ['a', 'b', 'c', 'd'] }] }, { ...good, items: [{ id: 'taegeuk-1:2', options: ['low block', 'high block'] }] }, { ...good, at: 1 }]) {
    const p = await page(t, { session: { [KEY]: JSON.stringify({ v: 1, round }) }, state: { quiz: true } }); await usable(p); assert.ok(p.$('mq-quiz').hidden && p.$('mq-resume').hidden, JSON.stringify(round));
  }
  const p = await page(t, { session: { [KEY]: JSON.stringify({ v: 1, round: good }) }, state: { quiz: true } }); await until(() => !p.$('mq-quiz').hidden, 'the good one opens');
  const q = await page(t, { storage: false }); await usable(q); q.start(); q.press(q.buttons()[0]); assert.ok(!q.$('mq-told').hidden); q.press('mq-next'); assert.match(q.text('mq-count'), /2 of 10/);
});

test('while the figure is on its way the question is there in words, if they don’t name the move', async (t) => {
  const p = await begin(t, { view: 'late' }); assert.ok(!p.$('mq-loading').hidden); assert.equal(p.buttons().length, 4);
  for (let i = 0; i < 10; i++) {
    const { move, kind, answer } = p.q(), text = `${p.text('mq-loading')} ${p.text('mq-said')}`;
    if (kind !== 'stance' && move.words) assert.ok(p.text('mq-loading').includes(move.words) && p.text('mq-said').includes(move.words)); else assert.ok(!text.toLowerCase().includes(answer), text);
    if (i < 9) { p.answer(); p.press('mq-next'); }
  }
  await until(() => p.seen.opts, 'the view is made'); p.arrive(); await drawn(p); assert.ok(!p.$('mq-canvas').classList.contains('is-waiting'));
});

test('“Read it instead” puts the lesson’s words in place of the figure, and back', async (t) => {
  const p = await begin(t, { url: '/move-quiz.html?ask=kicks&style=wt' }); await drawn(p); assert.equal(p.q().kind, 'kick');
  p.press('mq-swap'); assert.ok(p.q().move.words && p.q().kind !== 'stance', 'the words of most kicks name them, so another move is asked');
  assert.ok(!p.$('mq-words').hidden && p.$('mq-canvas').hidden && p.$('mq-views').hidden); assert.equal(p.text('mq-words-text'), p.q().move.words); assert.equal(p.text('mq-said'), '', 'not read out twice'); assert.equal(p.seen.calls.at(-1), 'rest');
  assert.equal(/name the kick, so here is another move/.test(p.text('mq-words')), !!p.item().was, 'the page says why it is another one');
  p.press('mq-swap'); await drawn(p); assert.ok(p.$('mq-words').hidden && !p.$('mq-canvas').hidden);
});

test('“Read it instead” does not change what the rest of the round asks', async (t) => {
  const p = await begin(t, { url: '/move-quiz.html?ask=stances&style=wt' }); await drawn(p); const before = p.round().items.map((item) => item.id);
  p.press('mq-swap'); assert.notEqual(p.item().id, before[0]); p.press('mq-swap'); assert.deepEqual(p.round().items.map((item) => item.id), before, 'back with the figure, back with the stances');
  p.answer(); p.press('mq-next'); p.press('mq-swap'); p.answer(); p.press('mq-next');
  assert.ok(p.round().words && p.q().move.words && p.q().kind !== 'stance', 'words stay on for the next question'); assert.match(p.text('mq-words'), /name the stance, so here is another move/);
  p.press('mq-swap'); await drawn(p); assert.equal(p.item().id, before[2]); assert.deepEqual(p.round().items.slice(3).map((item) => item.id), before.slice(3));
  const session = { [KEY]: globalThis.sessionStorage.getItem(KEY) }, again = await page(t, { session, state: { quiz: true } }); await until(() => !again.$('mq-quiz').hidden, 'a round with a swapped question is still good after a reload'); assert.equal(again.item().id, before[2]);
});

test('missed stances practiced again in words are never asked with the sentence that names them', async (t) => {
  const p = await begin(t, { url: '/move-quiz.html?ask=stances&style=wt' }); await drawn(p);
  for (let i = 0; i < 10; i++) { if (i === 9) p.press('mq-swap'); p.answer(i > 2); p.press('mq-next'); }
  p.press('mq-retry'); assert.equal(p.round().items.length, 3); for (let i = 0; i < 3; i++) { assert.equal(p.text('mq-words-text'), p.q().move.words); assert.ok(p.q().move.words); p.answer(); p.press('mq-next'); }
});

test('a round opened again where the figure is lost goes on in words', async (t) => {
  let p = await begin(t, { url: '/move-quiz.html?ask=stances&style=wt' }); await drawn(p); const session = { [KEY]: globalThis.sessionStorage.getItem(KEY) };
  p = await page(t, { session, view: 'none' }); await usable(p); await new Promise((done) => setTimeout(done, 40)); p.press('mq-back'); assert.ok(!p.$('mq-words').hidden && p.q().move.words); assert.equal(p.text('mq-words-text'), p.q().move.words);
});

test('a wrong “Ready stance” leads to the first pose of the lesson, which is one', async (t) => {
  const p = await begin(t, { url: '/move-quiz.html?style=ata&ask=stances' }), is = () => p.item().options.includes('ready stance') && p.q().answer !== 'ready stance';
  while (!is()) { p.answer(); assert.ok(p.round().at < 9, 'a question of the round offers it'); p.press('mq-next'); await drawn(p); }   // which questions a round has is left to chance
  await drawn(p); p.press(p.buttons().find((b) => b.dataset.name === 'ready stance')); const [, link] = p.$('mq-links').querySelectorAll('a');
  assert.equal(link.getAttribute('href'), `/${p.q().move.form}.html?pose=1#player`); assert.match(link.textContent, /ready stance/); assert.doesNotMatch(p.text('mq-links'), /have no/);
});

test('a form without any kick is not said to have a few', async (t) => {
  for (const form of ['chon-ji', 'dan-gun', 'keumgang']) for (const view of ['ready', 'none']) {
    assert.ok(!/kick/.test(read(`data/lessons/${form}.json`).match(/"sequence":[^]*/)[0].match(/"type":\s*"[^"]*"/g).join()), `${form} has no kick`);
    const p = await page(t, { url: `/move-quiz.html?form=${form}&ask=kicks`, view }); await usable(p); await new Promise((done) => setTimeout(done, 20)); assert.match(p.text('mq-few'), /^This form has no kicks/);
  }
});

test('without 3D, or when its files are lost, the words are the question and the page says why', async (t) => {
  for (const [view, why] of [['none', /browser/], ['lost', /did not arrive/]]) {
    const p = await begin(t, { view, url: '/move-quiz.html?ask=stances' }); await until(() => !p.$('mq-words').hidden, view);
    assert.match(p.text('mq-words'), why); assert.equal(p.text('mq-words-text'), p.q().move.words); assert.ok(p.$('mq-swap').hidden, 'there is no figure to go back to');
    for (let i = 0; i < 10; i++) { assert.ok(p.q().move.words); p.answer(); p.press('mq-next'); } assert.match(p.text('mq-result-title'), /10 of 10/);
  }
});

test('one lesson that does not arrive costs one question its figure, not the round', async (t) => {
  let gone = true; const p = await begin(t, { url: '/move-quiz.html?form=jitae&ask=stances', missing: (path) => gone && path.includes('/lessons/') });
  await until(() => !p.$('mq-words').hidden, 'words'); assert.match(p.text('mq-words'), /did not arrive/); gone = false; p.answer(); p.press('mq-next'); await drawn(p); assert.ok(p.$('mq-words').hidden);
  assert.ok(p.round().items.slice(1).every((item) => item.id.endsWith(':stance')), 'the others are still stances');
});

test('the buttons turn the figure and stop it, and say which one is on', async (t) => {
  const p = await begin(t); await drawn(p); const [front, side, back] = p.$('mq-views').querySelectorAll('button');
  p.press(side); assert.equal(p.seen.calls.at(-1), 'side'); assert.deepEqual([front, side, back].map((b) => b.getAttribute('aria-pressed')), ['false', 'true', 'false']); p.press(back); assert.equal(p.seen.calls.at(-1), 'back');
  p.press('mq-play'); assert.equal(p.text('mq-play'), 'Play'); p.press('mq-play'); assert.equal(p.text('mq-play'), 'Pause');
});

test('the list of questions is missing: the page says so and offers to load again; without JavaScript it leads to the list of techniques', async (t) => {
  const p = await page(t, { missing: () => true }); await until(() => p.$('mq-wait').classList.contains('load-failed') || /did not arrive/.test(p.text('mq-wait')), 'a message');
  assert.ok(p.$('mq-setup').hidden && p.$('mq-wait').querySelector('a'));
  assert.match(html, /<noscript>[^]*href="\/techniques\.html"[^]*<\/noscript>/); assert.match(html, /<form[^>]*id="mq-setup" hidden/); assert.match(html, /id="mq-quiz"[^>]* hidden/);
});

test('the choices have as many columns as their words have room for, so that large letters do not break them', () => {
  const [, columns] = read('css/move-quiz.css').match(/\.mq-ask-for \{[^}]*grid-template-columns: ([^;]+);/);
  assert.match(columns, /auto-fit/); assert.match(columns, /\dem\b/, 'the least width grows with the letters');
});

test('the figure’s files are asked for early, and all of them exist', () => {
  const early = html.match(/data-early="([^"]+)"/)[1].split(' ');
  for (const path of early) assert.ok(readFileSync(new URL(`..${path}`, import.meta.url)).length > 0, path);
  const needs = (path, found = new Set()) => { if (!found.has(path)) { found.add(path); for (const [, from] of read(path.slice(1)).matchAll(/^import [^;]*? from\s*['"](\.[^'"]+)['"]/gm)) needs(new URL(from, `https://x${path}`).pathname, found); } return found; };
  for (const path of [...needs('/js/animation/move-clip.js'), ...needs('/js/animation/move-view.js')]) if (!path.startsWith('/js/lib/')) assert.ok(early.includes(path), `${path} would only be asked for when the file before it has come`);
});

test('an answer about an ATA form has the word of the ATA sheet, and ours after it; the other styles have only ours', async (t) => {
  let both = 0;
  for (const form of ['songahm-2', 'koryo']) for (let i = 0; i < 2; i++) {
    const p = await page(t, { url: `/move-quiz.html?form=${form}` }); p.start(); await until(() => p.buttons().length === 4, 'four answers');
    for (const button of p.buttons()) {
      const { name, also } = namesFor(button.dataset.name, form === 'songahm-2' ? 'ata' : 'wt'), text = button.querySelector('.mq-name').textContent;
      assert.equal(text.toLowerCase(), (name + (also ? ` (${also})` : '')).toLowerCase()); both += Boolean(also);
      if (form === 'koryo') assert.equal(button.querySelector('.mq-also'), null);
    }
  }
  assert.ok(both > 0);
});
