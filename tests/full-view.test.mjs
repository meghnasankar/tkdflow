/* "Full screen" of the three games (js/lib/full-view.js): the real pages and their scripts in the small test DOM, with a history that goes back and forward. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { styled } from './helpers/window-style.mjs';

register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  if (!/animation\\/move-view\\.js$/.test(s)) return next(s, c);
  return { url: 'data:text/javascript,' + encodeURIComponent('export const createMoveView = (...a) => globalThis.__quizView(...a);'), shortCircuit: true };
}`));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const until = async (ok, what) => { for (let i = 0; i < 1000; i++) { if (ok()) return; await new Promise((done) => setTimeout(done, 5)); } assert.fail(`never happened: ${what}`); };
const GAMES = {
  'next-move': { url: '/next-move.html?form=taegeuk-1&part=1', id: 'nm', round: 'nm-round', stop: 'nm-stop', step: 'next', told: (p) => !p.$('nm-told').hidden, focus: ['nm-question', 'nm-verdict'] },
  'move-quiz': { url: '/move-quiz.html?form=taegeuk-1', id: 'mq', round: 'mq-quiz', stop: 'mq-leave', step: 'quiz', told: (p) => p.$('mq-answers').querySelectorAll('button').some((b) => b.dataset.mark), focus: ['mq-question', 'mq-question'] },
  'find-the-mistake': { url: '/find-the-mistake.html', id: 'fm', round: 'fm-quiz', stop: 'fm-leave', step: 'round', told: (p) => p.$('fm-picks').querySelectorAll('button').some((b) => b.dataset.mark), focus: ['fm-question', 'fm-question'] },
};

/** Opens a game. `mouse`: a computer, which has a real full screen to give. `kept` is what a reload leaves. */
async function open(t, name, { mouse = false, kept = null } = {}) {
  const game = GAMES[name], html = read(`${name}.html`), env = installDom({ url: `https://tkdflow.com${game.url}`, session: kept?.session || {} }), { doc, win } = env, root = doc.documentElement;
  parseInto(doc, doc.body, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
  const names = ['history', 'fetch', 'scrollTo', 'scrollBy', 'innerHeight', 'Image', '__quizView', 'matchMedia'], saved = names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]);
  t.after(async () => { await new Promise((done) => setTimeout(done, 60)); env.restore(); for (const [n, d] of saved) if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; });
  const put = (n, value) => Object.defineProperty(globalThis, n, { value, configurable: true, writable: true }), $ = (id) => doc.getElementById(id);
  for (const group of ['nm-way', 'mq-ask', 'fm-group']) {   // one of the choices at a time, as a browser keeps it
    const radios = doc.querySelectorAll('input').filter((r) => r.getAttribute('type') === 'radio' && r.getAttribute('name') === group); let on = radios.find((r) => r.hasAttribute('checked')) || radios[0];
    for (const radio of radios) Object.defineProperty(radio, 'checked', { get: () => radio === on, set(value) { if (value) on = radio; }, configurable: true });
  }
  put('scrollTo', () => {}); put('Image', class { set src(_) {} }); put('__quizView', () => { throw new Error('no WebGL'); });
  put('matchMedia', (query) => ({ matches: mouse && /hover: hover/.test(query), addEventListener() {}, removeEventListener() {} }));
  put('fetch', async (file) => ({ ok: true, status: 200, headers: new Headers(), text: async () => read(new URL(file, 'https://tkdflow.com').pathname.slice(1)) }));
  const steps = kept?.steps || [null]; let place = steps.length - 1;
  const go = (by) => { if (!(place + by in steps)) return; place += by; win.dispatchEvent(env.event('popstate', { state: steps[place] })); };
  put('history', { get state() { return steps[place]; }, pushState(s) { steps.splice(place + 1); steps.push(s); place += 1; }, replaceState(s) { steps[place] = s; }, go, back: () => go(-1), forward: () => go(1) });
  const clock = performance.now, late = { ms: 0 }; performance.now = () => clock.call(performance) + late.ms; t.after(() => { performance.now = clock; });
  const real = { asked: 0, ended: 0 }, changed = () => doc.dispatchEvent(env.event('fullscreenchange', {}));
  root.requestFullscreen = async () => { real.asked += 1; doc.fullscreenElement = root; changed(); }; doc.exitFullscreen = async () => { real.ended += 1; doc.fullscreenElement = null; changed(); };
  await import(`../js/pages/${name}.js?full=${Math.random()}`);
  const p = {
    env, doc, $, game, real, steps: () => steps.slice(0, place + 1), back: () => go(-1), forward: () => go(1), full: () => root.classList.contains('full-view'), told: () => game.told(p),
    count: () => $(`${game.id}-count`).textContent, at: () => (!$(game.round).hidden ? 'round' : !$(`${game.id}-result`).hidden ? 'end' : 'choice'),
    press(what) { const el = typeof what === 'string' ? $(what) : what; assert.ok(el && !el.closest('[hidden]'), `${what} is on the page`); el.click(); },
    /** False: the page has used the key, so the browser does not scroll with it. */
    key(key, more = {}) { return doc.body.dispatchEvent(env.event('keydown', { bubbles: true, cancelable: true, key, target: doc.body, ...more })); },
    later(ms) { late.ms += ms; }, toEnd() { for (let i = 0; i < 90 && p.at() === 'round'; i++) p.key('PageDown'); assert.equal(p.at(), 'end'); },
    /** What the browser does by itself when Escape is pressed in its real full screen: the page gets no key. */
    browserEnds() { doc.fullscreenElement = null; changed(); },
    kept: () => ({ steps: steps.slice(0, place + 1), session: Object.fromEntries([`tkdflow.${name}.v1`].map((k) => [k, globalThis.sessionStorage.getItem(k)])) }),
  };
  await until(() => kept || !$(`${game.id}-setup`).hidden, 'the choice is there'); return p;
}

for (const [name, { id, round, stop, step, focus }] of Object.entries(GAMES)) {
  test(`${name}: “Start in full screen” begins a round there; Escape, the button and Back lead to the same question on the page, and Forward into it again`, async (t) => {
    const p = await open(t, name); p.press(`${id}-start-full`);
    assert.ok(p.full()); assert.equal(p.at(), 'round'); assert.deepEqual(p.steps(), [null, { [step]: true }, { [step]: true, study: true }]); assert.equal(p.doc.activeElement, p.$(focus[0]), 'the question is read first');
    assert.equal(p.$(`${id}-full`).querySelector('.fv-word').textContent, 'Leave full screen');
    p.key('PageDown'); p.key('PageDown'); const count = p.count(); assert.match(count, /\b2\b/); assert.ok(!p.told());
    p.key('Escape'); assert.ok(!p.full()); assert.equal(p.at(), 'round'); assert.equal(p.count(), count); assert.ok(!p.told(), 'nothing was answered'); assert.equal(p.steps().length, 2); assert.equal(p.$(`${id}-full`).querySelector('.fv-word').textContent, 'Full screen');
    p.press(`${id}-full`); assert.ok(p.full()); p.press(`${id}-full`); assert.ok(!p.full()); assert.equal(p.count(), count); assert.equal(p.steps().length, 2);
    p.press(`${id}-full`); p.back(); assert.ok(!p.full()); assert.equal(p.at(), 'round'); assert.equal(p.count(), count); p.forward(); assert.ok(p.full()); assert.equal(p.at(), 'round');
    p.back(); p.press(stop); assert.equal(p.at(), 'choice'); assert.equal(p.steps().length, 1); p.forward(); assert.equal(p.at(), 'round'); assert.ok(!p.full());
  });

  test(`${name}: a remote in full screen: the answer, the next question, and with Page Up the answer before; on the page Page Up and the arrows do nothing`, async (t) => {
    const p = await open(t, name); p.press(`${id}-start-full`); const first = p.count();
    p.key('PageDown'); assert.ok(p.told()); assert.equal(p.count(), first); p.key('ArrowRight'); assert.ok(!p.told()); const second = p.count(); assert.notEqual(second, first);
    p.key('PageUp'); assert.ok(p.told()); assert.equal(p.count(), first, 'it says which question this is'); assert.equal(p.doc.activeElement, p.$(focus[1]));
    p.key('ArrowLeft'); assert.equal(p.count(), first); assert.ok(p.told()); p.key('PageDown'); assert.equal(p.count(), second); assert.ok(!p.told(), 'the question that waited is still open');
    p.key('Escape'); p.key('ArrowRight'); p.key('PageUp'); p.key('ArrowLeft'); assert.equal(p.count(), second); assert.ok(!p.told()); p.key('PageDown'); assert.ok(p.told(), 'a remote works on the page as before');
  });

  test(`${name}: the end of a round is in full screen too, and from there the choice comes without it`, async (t) => {
    const p = await open(t, name); p.press(`${id}-start-full`); for (let i = 0; i < 60 && p.at() === 'round'; i++) p.key('PageDown');
    assert.equal(p.at(), 'end'); assert.ok(p.full()); const out = p.$(`${id}-result`).querySelector('[data-full="end"]'); assert.equal(out.textContent.trim(), 'Leave full screen');
    out.focus(); p.press(out); assert.ok(!p.full()); assert.equal(p.at(), 'end'); assert.equal(p.doc.activeElement, p.$(`${id}-result-title`), 'the button is gone, the heading has the focus');
    p.forward(); assert.ok(p.full()); p.press(`${id}-change`); assert.equal(p.at(), 'choice'); assert.ok(!p.full()); assert.equal(p.steps().length, 1);
  });

  test(`${name}: at the end of a round the next press of a remote starts the next one, but never the press that ended the round, its double, or a key held down`, async (t) => {
    const p = await open(t, name), big = () => p.$(`${id}-result`).querySelectorAll('.btn-primary').find((b) => !b.hidden); p.press(`${id}-start-full`); p.toEnd(); const before = p.kept().session;
    p.later(300); assert.equal(p.key('PageDown'), false); assert.equal(p.at(), 'end', 'pressed twice by mistake'); p.later(5000); p.key('PageDown', { repeat: true }); assert.equal(p.at(), 'end', 'held down'); assert.deepEqual(p.kept().session, before);
    p.key('PageUp'); assert.equal(p.at(), 'round'); assert.ok(p.told(), 'the back key shows the last answer again'); p.key('PageDown'); assert.equal(p.at(), 'end'); p.key('ArrowRight'); assert.equal(p.at(), 'end', 'the end has just come once more');
    p.later(1200); const pressed = [], main = big();
    // During a practice js/today-line.js puts its own bright link before the buttons of the game.
    const box = p.$(`${id}-result`).querySelector('[data-today]') || p.doc.createElement('div'), way = p.doc.createElement('a'); box.setAttribute('data-today', 'end'); box.hidden = false; way.className = 'btn btn-primary'; way.setAttribute('href', '/warm-up.html#wu-after'); box.append(way); p.$(`${id}-result`).prepend(box);
    for (const b of p.$(`${id}-result`).querySelectorAll('button, a')) b.addEventListener('click', () => pressed.push(b)); p.key('ArrowRight');
    assert.deepEqual(pressed, [main], 'the big button, and only that one'); assert.equal(p.at(), 'round'); assert.ok(!p.told()); assert.match(p.count(), /\b1\b/); assert.ok(p.full()); assert.equal(p.doc.activeElement, p.$(focus[0]));
  });

  test(`${name}: at the end the remote scrolls first if the big button is below the window; on the page it counts only after a round with a remote`, async (t) => {
    const p = await open(t, name), moved = []; globalThis.scrollBy = (x, y) => moved.push(y); globalThis.innerHeight = 600; p.press(`${id}-start`); p.toEnd(); p.later(2000);
    const big = p.$(`${id}-result`).querySelectorAll('.btn-primary').find((b) => !b.hidden); big.getBoundingClientRect = () => ({ bottom: 900 }); assert.equal(p.key('PageDown'), false); assert.equal(p.at(), 'end'); assert.equal(moved.length, 1); assert.ok(moved[0] > 300 && moved[0] < 600);
    big.getBoundingClientRect = () => ({ bottom: 420 }); assert.equal(p.key('PageDown', { ctrlKey: true }), true, 'another tab'); assert.equal(p.key('PageUp'), true, 'on the page Page Up scrolls'); assert.equal(p.at(), 'end'); p.key('PageDown'); assert.equal(p.at(), 'round'); assert.ok(!p.full());
    await t.test('without a remote', async (u) => {
      const q = await open(u, name); q.press(`${id}-start`); for (let i = 0; i < 90 && q.at() === 'round'; i++) { q.key('1'); q.key('Enter'); } assert.equal(q.at(), 'end'); q.later(2000);
      assert.equal(q.key('PageDown'), true, 'it scrolls the list of what was missed'); assert.equal(q.at(), 'end');
    });
  });

  test(`${name}: a page that is loaded again in full screen comes back there, with its question and its number`, async (t) => {
    let kept, count;
    await t.test('before', async (u) => { const p = await open(u, name); p.press(`${id}-start-full`); p.key('PageDown'); p.key('PageDown'); p.key('PageDown'); count = p.count(); assert.ok(p.told()); kept = p.kept(); });
    await t.test('after', async (u) => { const p = await open(u, name, { kept }); await until(() => p.at() === 'round', 'the round goes on'); assert.ok(p.full()); assert.ok(p.told()); assert.equal(p.count(), count); p.key('Escape'); assert.ok(!p.full()); assert.equal(p.count(), count); });
  });

  test(`${name}: on a computer the browser’s own full screen comes with it, and its Escape ends both; a phone is never asked for it`, async (t) => {
    const p = await open(t, name, { mouse: true }); p.press(`${id}-start`); assert.equal(p.real.asked, 0); p.press(`${id}-full`); await until(() => p.real.asked === 1, 'asked'); assert.ok(p.full());
    p.browserEnds(); assert.ok(!p.full()); assert.equal(p.at(), 'round'); assert.equal(p.steps().length, 2); p.press(`${id}-full`); await until(() => p.real.asked === 2, 'asked again'); p.press(`${id}-full`); assert.ok(!p.full()); await until(() => p.real.ended === 1, 'ended with the view');
    await t.test('a phone', async (u) => { const q = await open(u, name); q.press(`${id}-start-full`); assert.ok(q.full()); assert.equal(q.real.asked, 0); });
  });
}

/* ── how it looks ── */
const plain = (path) => read(path).replace(/\/\*[^]*?\*\//g, '');
/** The value of a length like max(1rem, min(2vw, 3vh)) in a window, in pixels. */
const px = (text, w, h, letters = 16) => Function('max', 'min', `return ${text.replace(/([\d.]+)rem/g, (_, n) => n * letters).replace(/([\d.]+)vw/g, (_, n) => n * w / 100).replace(/([\d.]+)vh/g, (_, n) => n * h / 100)}`)(Math.max, Math.min);

test('What comes next?: from an answer back to the one before, its line gets the focus anew, so that a screen reader reads the other words', async (t) => {
  const p = await open(t, 'next-move'), line = p.$('nm-verdict'), calls = []; p.press('nm-start-full'); for (let i = 0; i < 3; i++) p.key('PageDown');   // answer, question, answer
  assert.equal(p.doc.activeElement, line); const later = line.textContent, focus = line.focus;
  line.focus = function (how) { calls.push(p.doc.activeElement === line ? 'was there already' : 'anew'); return focus.call(this, how); };
  p.key('PageUp'); assert.notEqual(line.textContent, later); assert.deepEqual(calls, ['anew']); assert.equal(p.doc.activeElement, line);
});

test('from the back of a room: the numbers and the answers grow with the window, the numbers most, and both with the letters a visitor has chosen', () => {
  for (const name of Object.keys(GAMES)) {
    const css = plain(`css/${name}.css`), all = (what) => [...css.matchAll(new RegExp(`--${what}: (max\\([^;]+\\));`, 'g'))].map((m) => m[1]);
    assert.equal(all('big').length, 2, `${name}: for an upright and for a wide window`); assert.equal(all('number').length, 2);
    for (const [w, h] of [[1024, 768], [1280, 720], [1920, 1080]]) {
      const big = px(all('big')[1], w, h), number = px(all('number')[1], w, h);
      assert.ok(big >= h * .027, `${name} at ${w} x ${h}: words of ${big.toFixed(0)} px`); assert.ok(number >= h * .06, `${name} at ${w} x ${h}: numbers of ${number.toFixed(0)} px`); assert.ok(number > big * 1.8);
    }
    for (const what of ['big', 'number']) assert.ok(px(all(what)[0], 390, 664, 32) > px(all(what)[0], 390, 664) * 1.5, `${name}: larger letters stay larger`);
  }
});

test('very large letters on a phone: the way out and the numbers get a line of their own, so that no word has to break in the middle', () => {
  const css = { view: read('css/full-view.css'), next: read('css/next-move.css') };
  for (const width of [320, 390]) {
    const large = { width, height: 664, letters: 32 }, usual = { width, height: 664 };
    assert.equal(styled(css.view, '.full-view .fv-end', large).float, 'none', `${width}: nothing stands beside the title at the end`); assert.equal(styled(css.view, '.full-view .fv-end', usual).float, 'right');
    for (const part of ['p', '.fv-button']) { assert.equal(styled(css.next, `.full-view .nm-bar ${part}`, large)['grid-column'], '1 / -1', `${width}: ${part}`); assert.equal(styled(css.next, `.full-view .nm-bar ${part}`, usual)['grid-column'], undefined); }
    assert.equal(styled(css.next, '.full-view .nm-words', large)['grid-area'], '2 / 1 / 3 / 3', `${width}: the words of an answer have its whole width`); assert.equal(styled(css.next, '.full-view .nm-words', usual)['grid-area'], '1 / 3');
  }
});

test('the site around it steps aside only in full screen, every way in has a name, and its sign is not all that a screen reader gets', () => {
  const css = plain('css/full-view.css'); assert.match(css, /\.full-view :is\(\.navbar, \.skip-link, \.footer, \.today-line\) \{ display: none; \}/); assert.match(css, /html:not\(\.full-view\) :is\(\.sign-close, \.fv-end\), \.full-view \.sign-full \{ display: none; \}/);
  assert.doesNotMatch(css.match(/html:not\(\.full-view\) \.fv-button \.fv-word, [^}]*\}/)[0], /display: none|visibility: hidden/, 'the word is out of sight, not away');
  for (const [name, { id }] of Object.entries(GAMES)) {
    const html = read(`${name}.html`); assert.match(html, /<link rel="stylesheet" href="\/css\/full-view\.css">/); assert.ok(html.indexOf(`/css/${name}.css`) < html.indexOf('/css/full-view.css'));
    const start = html.match(new RegExp(`<button type="button"[^>]*id="${id}-start-full"[^]*?</button>`))[0], during = html.match(new RegExp(`<button type="button"[^>]*id="${id}-full"[^]*?</button>`))[0];
    assert.match(start.replace(/<svg[^]*?<\/svg>/g, '').replace(/<[^>]+>/g, ''), /^Start in full screen$/); assert.match(during.replace(/<svg[^]*?<\/svg>/g, '').replace(/<[^>]+>/g, ''), /^Full screen$/);
    for (const svg of (start + during).match(/<svg[^>]*>/g)) assert.match(svg, /aria-hidden="true"/);
    assert.match(html, /In class, “Full screen” makes[^<]*the next press goes on\. At the end, one more press starts the next round\./);
  }
});
