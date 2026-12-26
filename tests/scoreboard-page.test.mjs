/* The scoreboard page itself: the real scoreboard.html and its script in the small test DOM. The test owns the time: performance.now(),
   Date.now() and the timers move only when it says so, and the sound, the screen lock and the history are simple stand-ins that write
   down what they are asked. No browser is involved: sizes and colors are not checked here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('scoreboard.html');
const flush = () => new Promise((done) => setImmediate(done));
const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, dateNow: Date.now };

/** Opens the page. `session` and `state` are what a reload leaves behind; `storage: false` refuses sessionStorage. */
async function page(t, { session = {}, state = null, storage = true, full = false, date = 1e12, audio = true } = {}) {
  const env = installDom({ url: 'https://tkdflow.com/scoreboard.html', session }), { doc, win } = env;
  parseInto(doc, doc.body, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
  const $ = (id) => doc.getElementById(id), put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  let now = 1000, timers = [], ids = 0;
  const saved = ['performance', 'navigator'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  put('performance', { now: () => now }); Date.now = () => date + now - 1000;
  put('setTimeout', (fn, wait) => { timers.push({ id: ++ids, at: now + Math.max(0, wait), fn }); return ids; });
  put('clearTimeout', (id) => { timers = timers.filter((x) => x.id !== id); });
  const locks = [], tones = [], contexts = [];
  put('navigator', { wakeLock: { request: async () => { const lock = { released: false, release: async () => { lock.released = true; } }; locks.push(lock); return lock; } } });
  class Context {
    constructor() { contexts.push(this); this.state = 'suspended'; this.began = now; this.destination = {}; }
    get currentTime() { return (now - this.began) / 1000; }
    resume() { if (this.state !== 'running') { this.state = 'running'; this.onstatechange?.(); } return Promise.resolve(); }
    createGain() { const out = { on: true, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, disconnect() { out.on = false; } }; return out; }
    createOscillator() { const tone = { frequency: {}, connect(out) { tone.out = out; }, start: (at) => { tone.at = at - this.currentTime + now / 1000; }, stop() {} }; tones.push(tone); return tone; }
  }
  if (audio) win.AudioContext = Context;
  win.scrollTo = () => {}; win.scrollY = 0;
  const steps = [null, ...(state ? [state] : [])]; let place = steps.length - 1;
  const go = (by) => { place += by; win.dispatchEvent(env.event('popstate', { state: steps[place] })); };
  put('history', { get state() { return steps[place]; }, pushState(s) { steps.splice(place + 1); steps.push(s); place += 1; }, replaceState(s) { steps[place] = s; }, back: () => go(-1), forward: () => go(1) });
  if (!storage) Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('refused'); }, configurable: true });
  if (full) doc.fullscreenEnabled = true;
  for (const dialog of [$('sb-note'), $('sb-more')]) { dialog.showModal = () => { dialog.setAttribute('open', ''); }; dialog.close = () => dialog.removeAttribute('open'); Object.defineProperty(dialog, 'open', { get: () => dialog.hasAttribute('open') }); }
  t.after(() => {
    env.restore(); put('setTimeout', real.setTimeout); put('clearTimeout', real.clearTimeout); Date.now = real.dateNow;
    for (const [name, d] of saved) Object.defineProperty(globalThis, name, d);
  });
  await import(`../js/pages/scoreboard.js?run=${Math.random()}`);
  const said = []; let last = '';
  const listen = () => { const text = $('sb-say').textContent; if (text !== last) { last = text; if (text) said.push(text); } };
  const api = {
    env, doc, $, locks, contexts, said, text: (id) => $(id).textContent, open: () => doc.documentElement.classList.contains('sb-open'),
    /** Lets time pass. With `asleep` no timer fires on the way, as on a page that the phone has put aside. */
    pass(seconds, { asleep = false } = {}) {
      const end = now + seconds * 1000;
      while (!asleep) { const due = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!due) break; timers = timers.filter((x) => x !== due); now = Math.max(now, due.at); due.fn(); listen(); }
      now = end;
    },
    press(id) { const el = typeof id === 'string' ? $(id) : id; assert.ok(el && !el.hidden && !el.disabled, `${id} can be pressed`); el.click(); listen(); },
    point(side, kind) { api.press(doc.querySelectorAll('.sb-point').find((b) => b.dataset.side === side && b.dataset.kind === kind)); },
    key(key, more = {}) { const e = env.event('keydown', { bubbles: true, key, ...more }); (doc.activeElement || doc.body).dispatchEvent(e); listen(); return e; },
    choose(dialog, words) { api.press($(dialog).querySelectorAll('button').find((b) => b.textContent.includes(words))); },
    set(id, value) { const el = $(id); if (value === true || value === false) { el.checked = value; } else el.value = value; el.dispatchEvent(env.event('change', { bubbles: true })); },
    scores: () => `${$('sb-blue-score').textContent}:${$('sb-red-score').textContent}`,
    visible(on) { doc.visibilityState = on ? 'visible' : 'hidden'; doc.dispatchEvent(env.event('visibilitychange')); listen(); },
    tones: () => tones.filter((x) => x.out.on).map((x) => Math.round(x.at * 10) / 10), now: () => now / 1000, session: () => globalThis.sessionStorage.getItem('tkdflow.scoreboard.v1'),
  };
  return api;
}
/** Opens the board and waits a moment: for half a second a press counts for nothing, because it can be the second half of a double tap. */
const begin = async (t, options) => { const p = await page(t, options); p.press('sb-open'); p.pass(0.6); return p; };

test('the board opens over the page, Back closes it, and the match stays', async (t) => {
  const p = await page(t);
  assert.equal(p.$('sb-setup').hidden, false); assert.equal(p.$('sb-board').hidden, true);
  p.press('sb-open'); p.pass(0.6);
  assert.ok(p.open()); assert.equal(p.$('sb-board').hidden, false);
  assert.equal(p.doc.activeElement.id, 'sb-main');
  p.press('sb-main'); p.point('blue', 'head'); p.pass(5);
  history.back();
  assert.ok(!p.open()); assert.equal(p.$('sb-board').hidden, true);
  assert.equal(p.doc.activeElement.id, 'sb-back');
  assert.match(p.text('sb-resume-text'), /^A match is on the board\. Round 1 of 3, 0:55 on the clock\. Blue 3, Red 0\.$/);
  p.pass(5);
  assert.match(p.text('sb-resume-text'), /0:50/, 'the clock runs on');
  history.forward();
  assert.ok(p.open()); assert.equal(p.text('sb-time'), '0:50');
  p.press('sb-close');
  assert.ok(!p.open(), 'the Setup button goes the same way back');
});

test('the time is right after a page slept, and the next round waits', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(12.4);
  assert.equal(p.text('sb-time'), '0:48');
  p.pass(30, { asleep: true }); p.visible(true);
  assert.equal(p.text('sb-time'), '0:18');
  p.pass(300, { asleep: true }); p.visible(true);
  assert.equal(p.text('sb-state'), 'Round 2 of 3: ready');
  p.pass(60);
  assert.equal(p.text('sb-time'), '1:00');
});

test('buttons enter points, Undo takes them back, and the last entry is shown in words', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(17);
  p.point('blue', 'turn-head'); p.point('red', 'trunk'); p.point('red', 'gamjeom');
  assert.equal(p.scores(), '7:2');
  assert.equal(p.text('sb-line'), 'Last entry: Red, Gam-jeom, +1 for Blue (Round 1, 0:43 left)');
  assert.equal(p.text('sb-red-meta'), 'Won 0 · Gam-jeom 1');
  p.press('sb-undo'); p.press('sb-undo');
  assert.equal(p.scores(), '6:0');
  p.press('sb-undo');
  assert.ok(p.$('sb-undo').disabled);
});

test('a screen reader hears the score, ten seconds and the end once, and never the seconds', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.point('red', 'head'); p.said.length = 0;
  p.pass(49); assert.deepEqual(p.said, []);
  p.pass(2); assert.deepEqual(p.said, ['10 seconds left.']);
  const words = p.$('sb-say').childNodes[0];
  p.pass(8); assert.equal(p.$('sb-say').childNodes[0], words, 'written once, not again every second');
  p.pass(5); assert.deepEqual(p.said.slice(1), ['Time. Round 1 is over: Blue 0, Red 3. Red wins the round. Rest: 30 seconds.']);
  assert.equal(p.$('sb-time').getAttribute('role'), 'timer');
  assert.equal(p.$('sb-time').getAttribute('aria-labelledby'), 'sb-state');
  assert.equal(p.$('sb-time').getAttribute('aria-live'), null);
});

test('a press on Stop that comes just after the end does not skip the rest', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(60.3);
  assert.equal(p.text('sb-main'), 'Skip the rest');
  p.press('sb-main');
  assert.equal(p.text('sb-state'), 'Rest, then round 2');
  p.pass(1.5); p.press('sb-main');
  assert.equal(p.text('sb-state'), 'Round 2 of 3: ready');
});

test('after the rest and after an injury the next press counts at once: the tone has just called for it', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(60 + 30.1);
  assert.equal(p.text('sb-state'), 'Round 2 of 3: ready');
  p.press('sb-main'); p.pass(3);
  assert.equal(p.text('sb-time'), '0:57', 'pressed a tenth of a second after the rest, the clock of round 2 runs');
  p.press('sb-injury'); p.pass(60.1); p.press('sb-main');
  assert.equal(p.text('sb-main'), 'Go on'); assert.equal(p.text('sb-time'), '0:57');
});

test('a press that began while the button still said something else counts for nothing', async (t) => {
  const p = await begin(t), down = () => p.$('sb-main').dispatchEvent(p.env.event('pointerdown', { bubbles: true }));
  p.press('sb-main'); p.pass(60 + 29.9);
  assert.equal(p.text('sb-main'), 'Skip the rest');
  down(); p.pass(0.2);
  assert.equal(p.text('sb-main'), 'Start round 2');
  p.press('sb-main'); p.pass(2);
  assert.equal(p.text('sb-time'), '1:00', 'the finger went down on “Skip the rest”');
  down(); p.press('sb-main'); p.pass(2);
  assert.equal(p.text('sb-time'), '0:58', 'the next press starts the round');
});

test('two fingers at once: both count, once each, and one that moves the page or leaves its button does not', async (t) => {
  const p = await begin(t), at = new Map();
  p.doc.elementFromPoint = (x) => at.get(x);
  const button = (side, kind) => p.doc.querySelectorAll('.sb-point').find((b) => b.dataset.side === side && b.dataset.kind === kind);
  const finger = (type, id, el, over = el) => { at.set(id, over); const e = p.env.event(type, { bubbles: true, cancelable: true, changedTouches: [{ identifier: id, target: el, clientX: id, clientY: 0 }] }); el.dispatchEvent(e); return e; };
  const blue = button('blue', 'trunk'), red = button('red', 'head');
  finger('touchstart', 1, blue); finger('touchstart', 2, red);
  assert.equal(p.scores(), '0:0');
  assert.ok(finger('touchend', 1, blue).defaultPrevented, 'the browser sends no click as well');
  assert.ok(finger('touchend', 2, red).defaultPrevented);
  assert.equal(p.scores(), '2:3');
  finger('touchstart', 3, p.$('sb-time')); finger('touchstart', 4, p.$('sb-main')); finger('touchend', 4, p.$('sb-main'));
  assert.equal(p.text('sb-main'), 'Stop', 'with a finger resting on the clock');
  assert.ok(!finger('touchend', 3, p.$('sb-time')).defaultPrevented);
  finger('touchstart', 5, blue); finger('touchend', 5, blue, p.$('sb-time'));
  finger('touchstart', 6, blue); finger('touchcancel', 6, blue); finger('touchend', 6, blue);
  finger('touchstart', 7, blue); p.env.win.scrollY = 40; finger('touchend', 7, blue);
  assert.equal(p.scores(), '2:3', 'slid off, taken away by the browser, moved the page');
});

test('the second half of a double tap on “Open the board” presses nothing, and a key held down presses once', async (t) => {
  const p = await page(t);
  p.press('sb-open'); p.pass(0.13); p.press('sb-main'); p.point('blue', 'gamjeom');
  assert.equal(p.text('sb-main'), 'Start round 1'); assert.equal(p.scores(), '0:0');
  p.pass(0.4); p.press('sb-main');
  assert.equal(p.text('sb-main'), 'Stop');
  assert.ok(p.key('Enter', { repeat: true }).defaultPrevented, 'Enter held down does not press the button again and again');
  assert.ok(!p.key('Enter').defaultPrevented);
});

test('keys: space for the clock, letters for the points, and the letters can be turned off', async (t) => {
  const p = await begin(t);
  p.doc.activeElement = p.doc.body;
  assert.ok(p.key(' ').defaultPrevented); assert.equal(p.text('sb-main'), 'Stop');
  p.key(' ', { repeat: true }); assert.equal(p.text('sb-main'), 'Stop', 'a key held down counts once');
  p.key('t'); p.key('L'); p.key('U'); p.key('u', { repeat: true });
  assert.equal(p.scores(), '7:2');
  p.key('r', { metaKey: true }); p.key('p', { ctrlKey: true });
  assert.equal(p.scores(), '7:2', 'the browser’s own shortcuts stay free');
  p.key('Backspace'); assert.equal(p.scores(), '7:0');
  p.press('sb-list'); p.key('q'); p.press('sb-more-close');
  assert.equal(p.scores(), '7:0', 'nothing is entered behind the open list');
  p.press('sb-list'); p.set('sb-more-keys', false); p.press('sb-more-close'); p.key('q');
  assert.equal(p.scores(), '7:0');
  assert.ok(p.$('sb-board').classList.contains('sb-keys-off'), 'and the letters are no longer shown');
  p.pass(3); p.key(' '); assert.equal(p.text('sb-main'), 'Go on', 'space still works');
});

test('the space bar presses the button the keyboard stands on, not the clock as well', async (t) => {
  const p = await begin(t);
  p.$('sb-undo').disabled = false; p.$('sb-list').focus();
  assert.ok(!p.key(' ').defaultPrevented);
  assert.equal(p.text('sb-main'), 'Start round 1');
});

test('every letter on the page is the key that works', async (t) => {
  const p = await begin(t);
  for (const b of p.doc.querySelectorAll('.sb-point')) {
    p.key(b.querySelector('kbd').textContent);
    const e = JSON.parse(p.session()).match.log.at(-1);
    assert.deepEqual([e.side, e.kind], [b.dataset.side, b.dataset.kind]);
  }
  const rows = p.$('sb-points').querySelectorAll('tr').slice(1).map((tr) => tr.querySelectorAll('kbd').map((k) => k.textContent)), keys = (side) => p.$(`sb-${side}-points`).querySelectorAll('kbd').map((k) => k.textContent);
  assert.deepEqual(rows, keys('blue').map((k, i) => [k, keys('red')[i]]), 'the table shows the same letters');
});

test('the sound begins with a press, its tones are placed ahead, and the switch takes them away', async (t) => {
  const p = await page(t);
  assert.equal(p.contexts.length, 0, 'nothing before the visitor pressed something');
  p.press('sb-open'); p.pass(1); p.press('sb-main'); const start = p.now();
  const at = (...list) => list.map((x) => Math.round((start + x) * 10) / 10);
  assert.deepEqual(p.tones(), at(50, 50.2, 60));
  p.pass(20); p.press('sb-minus');
  assert.deepEqual(p.tones(), at(49, 49.2, 59), 'a corrected clock moves the tones');
  p.press('sb-main'); assert.deepEqual(p.tones(), [], 'no tone from a stopped clock');
  p.press('sb-main'); assert.equal(p.tones().length, 3);
  p.doc.dispatchEvent(p.env.event('pointerdown')); p.press('sb-sound');
  assert.equal(p.text('sb-sound'), 'Sound off'); assert.deepEqual(p.tones(), []);
  p.doc.dispatchEvent(p.env.event('pointerdown')); p.press('sb-sound');
  assert.equal(p.text('sb-sound'), 'Sound on'); assert.equal(p.tones().length, 3);
});

test('without Web Audio the page works and shows no sound button', async (t) => {
  const p = await begin(t, { audio: false });
  assert.ok(p.$('sb-sound').hidden);
  p.press('sb-main'); p.pass(3); assert.equal(p.text('sb-time'), '0:57');
});

test('the screen is kept on only while a clock runs, and asked for again when the page comes back', async (t) => {
  const p = await begin(t);
  await flush(); assert.equal(p.locks.length, 0);
  p.press('sb-main'); await flush(); assert.equal(p.locks.length, 1);
  p.point('blue', 'punch'); await flush(); assert.equal(p.locks.length, 1, 'not once more for every entry');
  p.locks[0].released = true; p.visible(false); await flush(); p.visible(true); await flush();
  assert.equal(p.locks.length, 2);
  p.press('sb-main'); await flush(); assert.ok(p.locks[1].released);
});

test('a reload keeps the match, the clock and the open board', async (t) => {
  const p = await page(t);
  p.set('sb-name-blue', 'Mia'); p.press('sb-open'); p.pass(0.6); p.press('sb-main'); p.pass(10); p.point('blue', 'turn-trunk'); p.pass(2);
  const stored = p.session();
  p.env.restore();
  const q = await page(t, { session: { 'tkdflow.scoreboard.v1': stored }, state: { sb: true }, date: 1e12 + 15600 });
  assert.ok(q.open());
  assert.equal(q.text('sb-time'), '0:45', 'the clock was started 15 seconds ago');
  assert.equal(q.scores(), '4:0'); assert.equal(q.text('sb-blue-who'), 'Mia');
  const r = await page(t, { session: { 'tkdflow.scoreboard.v1': stored } });
  assert.ok(!r.open()); assert.equal(r.$('sb-resume').hidden, false, 'coming back by a link offers the match');
});

test('the page works where storage is refused', async (t) => {
  const p = await begin(t, { storage: false });
  p.press('sb-main'); p.point('red', 'head'); p.pass(4);
  assert.deepEqual([p.scores(), p.text('sb-time')], ['0:3', '0:56']);
});

test('a note says what the rules say, and the person decides or goes on', async (t) => {
  const p = await page(t);
  p.set('sb-preset', 'wt'); p.press('sb-open'); p.pass(0.6); p.press('sb-main');
  p.point('red', 'turn-head'); p.point('red', 'turn-head'); assert.ok(p.$('sb-decide').hidden);
  p.point('red', 'head');
  assert.equal(p.text('sb-line'), 'Red leads by 15 in this round: under World Taekwondo’s rules the round ends by point gap.');
  assert.equal(p.text('sb-main'), 'Stop', 'the clock is left alone');
  assert.match(p.said.at(-1), /^Red, kick to the head, \+3\. Blue 0, Red 15\. Red leads by 15 .* The button Decide has the choices\.$/);
  p.press('sb-decide'); assert.match(p.text('sb-note-body'), /Article 16, Explanation 3, p\. 47/);
  p.choose('sb-note', 'Go on');
  assert.ok(p.$('sb-decide').hidden); p.point('red', 'punch'); assert.ok(p.$('sb-decide').hidden, 'it does not come again in this round');
  p.pass(120); p.pass(2); p.press('sb-main'); p.press('sb-main'); p.point('red', 'head');
  p.press('sb-list'); p.choose('sb-more', 'End round 2 now');
  assert.equal(p.text('sb-line'), 'Red has won 2 rounds: the match is decided.');
  p.press('sb-decide'); p.choose('sb-note', 'End the match: Red wins');
  assert.equal(p.text('sb-line'), 'Red wins, 2 rounds to 0.');
  assert.ok(p.doc.querySelector('.sb-red').classList.contains('is-winner'));
  assert.ok(p.doc.querySelectorAll('.sb-point').every((b) => b.disabled));
});

test('the focus is not lost when a note goes away', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(55); p.point('red', 'gamjeom');
  assert.match(p.text('sb-line'), /^Gam-jeom in the last 10 seconds/);
  p.$('sb-decide').focus(); p.press('sb-undo');
  assert.ok(p.$('sb-decide').hidden); assert.equal(p.doc.activeElement.id, 'sb-main');
});

test('the list has every entry with round and time, and a round’s winner can be changed', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(9); p.point('blue', 'trunk'); p.pass(52); p.pass(30); p.press('sb-main'); p.pass(4); p.point('red', 'head');
  p.press('sb-list');
  assert.deepEqual(p.$('sb-more-body').querySelectorAll('li').map((li) => li.textContent), ['Round 2, 0:56 left Red, kick to the head, +3', 'Round 1, 0:51 left Blue, kick to the trunk, +2']);
  assert.equal(p.text('sb-more-time'), '0:56', 'the time is in view while the list is open');
  p.set('sb-winner-1', 'red'); p.press('sb-more-close');
  assert.equal(p.text('sb-red-meta'), 'Won 1 · Gam-jeom 0');
});

test('the question about a late Gam-jeom waits, and the list can still change the entry in the next round', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(52); p.point('red', 'gamjeom'); p.point('blue', 'punch');
  assert.match(p.text('sb-line'), /^Gam-jeom in the last 10 seconds/); assert.equal(p.$('sb-decide').hidden, false);
  p.pass(8); assert.equal(p.$('sb-decide').hidden, false, 'also in the rest');
  p.pass(31); p.press('sb-main'); assert.equal(p.text('sb-main'), 'Stop');
  p.press('sb-list'); p.choose('sb-more', 'Make it 2 points');
  assert.match(p.text('sb-more-body'), /Red, Gam-jeom, \+2 for Blue/);
  assert.equal(p.$('sb-more-body').querySelectorAll('tbody tr')[0].querySelectorAll('td')[0].textContent, '3');
  p.choose('sb-more', 'Make it 1 point'); assert.match(p.text('sb-more-body'), /Red, Gam-jeom, \+1 for Blue/);
});

const tools = (p) => p.$('sb-more-tools').querySelectorAll('button').map((b) => b.textContent);
test('the open list keeps up when the round and the rest run out behind it', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.point('blue', 'head'); p.pass(50); p.press('sb-list');
  assert.deepEqual(tools(p), ['End round 1 now', 'Start round 1 over', 'New match, same settings']);
  p.$('sb-do-reset').focus(); p.pass(10.5);
  assert.deepEqual(tools(p), ['Back to round 1 (0:00 left)', 'Start round 1 over', 'New match, same settings']);
  assert.equal(p.doc.activeElement, p.$('sb-do-reset'), 'the keyboard keeps its place');
  assert.equal(p.text('sb-more-time'), 'Rest 0:30');
  p.choose('sb-more', 'Back to round 1'); assert.equal(p.text('sb-state'), 'Rest, then round 2', 'a press meant for the button that was there counts for nothing');
  p.pass(40); assert.equal(p.text('sb-state'), 'Round 2 of 3: ready');
  p.choose('sb-more', 'Back to round 1');
  assert.deepEqual([p.text('sb-state'), p.scores()], ['Round 1 of 3: stopped', '3:0']);
  assert.ok(!p.$('sb-more').hasAttribute('open'));
});

test('a question in the list stays while the rest runs out, and means the same round', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.point('blue', 'head'); p.pass(62); p.press('sb-list'); p.choose('sb-more', 'Start round 1 over');
  const focus = p.doc.activeElement;
  p.pass(40);
  assert.match(p.text('sb-more-tools'), /goes back to the start of round 1/); assert.equal(p.doc.activeElement, focus);
  p.choose('sb-more', 'Clear the points too');
  assert.deepEqual([p.text('sb-state'), p.scores()], ['Round 1 of 3: ready', '0:0']);
  p.press('sb-main'); p.pass(62); p.press('sb-list'); p.pass(40); p.press('sb-more-close');
  p.press('sb-list'); assert.ok(tools(p).includes('Back to round 1 (0:00 left)'), 'opened later, the list still offers the way back');
});

test('while a dialog is open, the end of the round is said inside it', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(40); const before = p.text('sb-say'); p.press('sb-list'); p.pass(21);
  assert.ok(p.$('sb-more').contains(p.$('sb-more-say'))); assert.equal(p.$('sb-more-say').getAttribute('role'), 'status');
  assert.match(p.text('sb-more-say'), /^Time\. Round 1 is over/); assert.equal(p.text('sb-say'), before, 'and not behind it as well');
  p.press('sb-more-close'); p.pass(40); assert.match(p.text('sb-say'), /^The rest is over/);
  p.press('sb-main'); for (let i = 0; i < 3; i += 1) p.point('red', 'turn-head');
  p.press('sb-decide'); p.pass(60);
  assert.ok(p.$('sb-note').contains(p.$('sb-note-say'))); assert.match(p.text('sb-note-say'), /^Time\. Round 2 is over/);
});

test('Undo asks before it changes a round that is over, and says what became of it', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.point('blue', 'trunk'); p.point('red', 'head'); p.pass(61); p.pass(31);
  assert.equal(p.text('sb-red-meta'), 'Won 1 · Gam-jeom 0');
  p.press('sb-undo');
  assert.match(p.text('sb-note'), /The last entry belongs to round 1, which is over\.Round 1, 1:00 left: Red, kick to the head, \+3\./);
  p.choose('sb-note', 'Keep it'); assert.equal(p.text('sb-red-meta'), 'Won 1 · Gam-jeom 0');
  p.press('sb-undo'); p.choose('sb-note', 'Take it back');
  assert.equal(p.text('sb-blue-meta'), 'Won 1 · Gam-jeom 0');
  assert.equal(p.text('sb-line'), 'Taken back: Red, kick to the head, +3 (Round 1, 1:00 left). Round 1 now: Blue 2, Red 0. Blue wins the round.');
  assert.equal(p.said.at(-1), 'Taken back: Red, kick to the head, +3, round 1. Round 1 now: Blue 2, Red 0. Blue wins the round.');
  p.press('sb-main'); assert.match(p.text('sb-line'), /^Last entry/, 'the line goes on with the next press');
  p.point('red', 'punch'); p.press('sb-undo');
  assert.ok(!p.$('sb-note').hasAttribute('open'), 'in the round itself it does not ask');
  assert.match(p.text('sb-line'), /^Taken back: Red, punch to the trunk, \+1/);
});

test('a name typed while a match is on is still there after a reload', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.press('sb-close'); p.set('sb-name-red', 'Leo');
  const q = await page(t, { session: { 'tkdflow.scoreboard.v1': p.session() }, state: { sb: true } });
  assert.equal(q.text('sb-red-who'), 'Leo');
});

test('starting a round over asks what to do with its points', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.point('blue', 'trunk'); p.pass(20);
  p.press('sb-list'); p.choose('sb-more', 'Start round 1 over'); p.choose('sb-more', 'Cancel');
  assert.equal(p.text('sb-main'), 'Stop');
  p.choose('sb-more', 'Start round 1 over'); p.choose('sb-more', 'Keep the points');
  assert.deepEqual([p.text('sb-time'), p.scores(), p.text('sb-main')], ['1:00', '2:0', 'Start round 1']);
  p.press('sb-list'); p.choose('sb-more', 'Start round 1 over'); p.choose('sb-more', 'Clear the points');
  assert.equal(p.scores(), '0:0');
});

test('a new match asks before it clears the one on the board', async (t) => {
  const p = await begin(t);
  p.point('blue', 'trunk'); p.press('sb-close'); p.press('sb-open');
  assert.equal(p.$('sb-confirm').hidden, false); assert.ok(!p.open());
  p.press('sb-confirm-no'); p.press('sb-back'); assert.equal(p.scores(), '2:0');
  p.press('sb-close'); p.press('sb-open'); p.press('sb-confirm-yes');
  assert.ok(p.open()); assert.equal(p.scores(), '0:0');
});

test('the injury minute stands in front of the round and gives its time back', async (t) => {
  const p = await begin(t);
  p.press('sb-main'); p.pass(15); p.press('sb-injury');
  assert.deepEqual([p.text('sb-time'), p.text('sb-state')], ['1:00', 'Injury time. Round 1 stands at 0:45']);
  p.pass(61); assert.equal(p.text('sb-time'), '0:00'); assert.equal(p.said.at(-1), 'The minute for the injury is over.');
  p.pass(1); p.press('sb-main');
  assert.deepEqual([p.text('sb-time'), p.text('sb-main')], ['0:45', 'Go on']);
});

test('clock only: your own rounds, no points anywhere', async (t) => {
  const p = await page(t);
  p.set('sb-use-points', false); p.set('sb-use-clock', true); p.set('sb-preset', 'own');
  assert.ok(p.$('sb-points-only').hidden); assert.equal(p.$('sb-own').hidden, false);
  p.set('sb-rounds', '2'); p.set('sb-round', '15'); p.set('sb-rest', '10');
  assert.match(p.text('sb-times'), /^2 rounds of 15 seconds, 10 seconds of rest\./);
  p.press('sb-open'); p.pass(0.6); assert.ok(p.$('sb-board').classList.contains('sb-only'));
  p.press('sb-main'); p.key('q'); p.key('Backspace'); p.pass(15); p.pass(10);
  assert.equal(p.text('sb-state'), 'Round 2 of 2: ready');
  p.press('sb-main'); p.key(' '); p.pass(1.5); p.press('sb-main'); p.pass(16); p.pass(1.1);
  assert.deepEqual([p.text('sb-state'), p.text('sb-main')], ['All rounds are done', 'Start again']);
  p.press('sb-main'); assert.equal(p.text('sb-state'), 'Round 1 of 2: ready');
});

test('clock only: the lowest row stands in the window too, on a laptop, on a large screen, on a phone held sideways and with large letters', () => {
  const css = read('css/scoreboard.css'), only = css.slice(css.indexOf('/* Clock only')), large = css.match(/\n@media \(min-width: 700px\) and \(min-height: 700px\) \{\n([^]*?)\n\}/)[1], of = (text, rule) => Number(text.match(rule)[1]);
  assert.match(only, /--time: max\(48px, min\(38vw, var\(--h\) - var\(--beside\) - 1\.6rem - 1\.25 \* max\(1rem, 3\.4vh\)\)\);/);
  assert.match(only, /\.sb-only \.sb-strip \{ height: auto; min-height: 1\.6rem;/); assert.match(only, /\.sb-only \.sb-state \{ font-size: max\(1rem, 3\.4vh\); \}/); assert.match(css, /\.sb-board p \{ color: inherit; line-height: 1\.25; \}/);
  const height = (name) => of(css, new RegExp(`\\n\\.sb-${name} \\{[^}]*min-height: (\\d+)px`)), above = of(css, /\n\.sb-state \{ padding: (\d+)px/), rows = height('tool') + height('small') + above;
  // What stands beside the time and does not grow with the letters: five rows with four gaps, and the edge.
  const small = { beside: of(only, /\.sb-only \{ --beside: (\d+)px/), fixed: rows + height('main') + 4 * of(css, /\n\.sb-board \{[^}]*; gap: (\d+)px/) + 2 * of(css, /\n\.sb-board \{[^}]*; padding: (\d+)px/) };
  const big = { beside: of(only, /@media \(min-width: 700px\) and \(min-height: 700px\) \{ \.sb-only \{ --beside: (\d+)px; \} \}/), fixed: rows + of(large, /\.sb-main \{ min-height: (\d+)px/) + 4 * of(large, /; gap: (\d+)px/) + 2 * of(large, /; padding: (\d+)px/) };
  for (const letters of [16, 24, 32]) for (const [wide, high] of [[1280, 720], [1366, 768], [1366, 640], [1280, 749], [1280, 800], [1920, 1080], [1920, 969], [1024, 700], [844, 390], [740, 360], [402, 680], [320, 568]]) {
    if (letters > 16 && high < 390) continue;   // there the time has its smallest size already, and the board can be moved
    const { beside, fixed } = wide >= 700 && high >= 700 ? big : small, lines = 1.6 * letters + 1.25 * Math.max(letters, .034 * high), time = Math.max(48, Math.min(.38 * wide, high - beside - lines));
    assert.ok(fixed + lines + time <= high, `${wide}x${high}, letters of ${letters} px: ${Math.round(fixed + lines + time)}`); assert.ok(time >= .3 * high || time === .38 * wide || high < 400, `${wide}x${high}: the time is still large, ${Math.round(time)}`);
  }
});

test('under the rounds of USA Taekwondo and World Taekwondo one line says what another school chooses', async (t) => {
  assert.match(html, /<option value="own">Your own<\/option>\s*<\/select>\s*<p class="sb-help" id="sb-times"><\/p>\s*<p class="sb-help">ITF or another school\? Choose “Your own”\.<\/p>/);
  const p = await page(t); p.set('sb-preset', 'own'); assert.equal(p.$('sb-own').hidden, false, 'and there it is');
});

test('the full-screen button is there only where the browser can do it', async (t) => {
  const p = await page(t); assert.ok(p.$('sb-full').hidden);
  const q = await page(t, { full: true }); assert.equal(q.$('sb-full').hidden, false);
});

test('nothing is sent or kept beyond the tab, and leaving the page is never held up', () => {
  const code = read('js/pages/scoreboard.js') + read('js/lib/scoreboard.js');
  for (const word of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'localStorage', 'document.cookie', 'beforeunload', 'supabase']) assert.ok(!code.includes(word), word);
});

test('without JavaScript the page says so and shows the points and the round times', () => {
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>')), hidden = [main.indexOf('id="sb-setup"'), main.indexOf('id="sb-board"')];
  assert.match(main, /<noscript><p[^>]*>The clock and the scoreboard need JavaScript/);
  assert.match(main, /<form[^>]*id="sb-setup" hidden>/); assert.match(main, /<section[^>]*id="sb-board"[^>]* hidden>/);
  const table = main.indexOf('Turning kick to the head</th><td>6</td>');
  assert.ok(table > main.indexOf('</form>') && table < hidden[1]);
  const css = read('css/scoreboard.css'), none = css.indexOf('@media (scripting: none)');
  assert.ok(none > 0 && css.slice(none).match(/\.sb-room \{ min-height/g).length === 1, 'the room kept for the form is given up last, on phones as well');
});

test('a wide table scrolls in a box of its own that the keyboard can reach', () => {
  const css = read('css/scoreboard.css'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  assert.match(css, /\.sb-scroll \{[^}]*overflow-x: auto/);
  const boxes = [...main.matchAll(/<div class="sb-scroll" role="region" aria-labelledby="([^"]+)" tabindex="0"><table class="sb-table">\s*<caption id="([^"]+)">/g)];
  assert.equal(boxes.length, main.split('<table').length - 1);
  for (const [, label, caption] of boxes) assert.equal(label, caption);
});

test('on a small phone held sideways each side has two buttons in a row, wide enough for a thumb', () => {
  const css = read('css/scoreboard.css'), sideways = [...css.matchAll(/@media \(orientation: landscape\) and \(min-width: (\d+)px\)(?: and \(max-width: (\d+)px\))? \{([\s\S]*?)\n\}/g)];
  const side = Number(css.match(/grid-template-columns: minmax\(0, ([\d.]+)fr\) repeat\(4, minmax\(0, 1fr\)\) minmax\(0, \1fr\)/)[1]);
  for (const width of [560, 568, 667, 724, 760, 761, 844]) {
    let columns = 0;   // the last rule that fits this width counts
    for (const [, from, to, body] of sideways) { const n = body.match(/\.sb-points \{ grid-template-columns: repeat\((\d)/); if (n && width >= from && width <= (to || 9999)) columns = Number(n[1]); }
    const wide = ((width - 12 - 5 * 14) * side / (2 * side + 4) - 12 - (columns - 1) * 6) / columns;
    assert.ok(wide >= 56, `${width}: ${wide}`);   // 56 px hold the word "Turning," as well
  }
});

test('buttons on the board are at least 48 px high, and Blue and Red lie apart', () => {
  const css = read('css/scoreboard.css');
  for (const [, px] of css.matchAll(/--row: (\d+)px/g)) assert.ok(Number(px) >= 48);
  assert.match(css, /\.sb-point \{[^}]*min-height: var\(--row\)/);
  for (const name of ['tool', 'small', 'main', 'decide']) for (const [, px] of css.matchAll(new RegExp(`\\.sb-${name} \\{[^}]*min-height: (\\d+)px`, 'g'))) assert.ok(Number(px) >= 48, name);
  assert.match(css, /grid-template-columns: 52px minmax\(0, 1fr\) 10px minmax\(0, 1fr\) 52px/, 'a gap between the sides');
  for (const side of ['Blue', 'Red']) assert.equal(html.split(`<span class="sr-only">${side} </span>`).length - 1, 6, 'every point button names its side');
});

test('the pages about sparring lead to the scoreboard, and About says what it keeps', () => {
  const link = '<a href="/scoreboard.html">round timer and scoreboard</a>';
  for (const page of ['referee.html', 'referee-guide.html', 'first-tournament.html']) assert.equal(read(page).split(link).length - 1, 1, page);
  const practice = read('referee.html');
  assert.ok(practice.indexOf(link) > practice.indexOf('id="rf-scenarios"'), 'below the practice, which keeps its place on the screen');
  assert.match(read('about.html'), /“Test yourself” on a form’s text version keeps your place and the poses you were not sure about, “Which move is this\?”, “What comes next\?” and “Find the mistake” keep your round, the theory questions keep theirs, and the scoreboard keeps the match and any names you type, in this browser tab until you close it\./);
});
