/* The page “Call the moves”: the real drill.html and its script in the small test DOM. The test owns the time and has a stand-in for the
   voice of the device, which can be missing, never start, or never say that it has ended. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { hush } from '../js/lib/say-korean.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), html = read('drill.html'), css = read('css/drill.css');
const KEY = 'tkdflow.drill.v1', real = { setTimeout, clearTimeout, setInterval, clearInterval };
const turn = async () => { for (let i = 0; i < 8; i++) await new Promise((done) => setImmediate(done)); };

let close = null, hook = null;   // hook: what stands in the page before its script runs
/** `voices`: the languages of the device; `needs`: ms until a word is over; `starts: false`: the voice never begins, `dead`: only those of these languages don't. */
async function page(t, { url = '/drill.html', voices = ['en-US', 'ko-KR'], needs = 700, starts = true, dead = [], kept = null, storage = true, local = true, missing = false } = {}) {
  close?.();   // one page at a time, and each leaves the globals as they were
  const env = installDom({ url: `https://tkdflow.com${url}` }), { doc, win } = env;
  if (kept) globalThis.localStorage.setItem(KEY, JSON.stringify(kept));
  const names = ['performance', 'navigator', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'speechSynthesis', 'SpeechSynthesisUtterance', 'fetch', 'history', 'Image', 'AudioContext', 'localStorage'];
  const before = names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  close = () => { close = null; hush(); for (const [name, d] of before) if (d) Object.defineProperty(globalThis, name, d); else delete globalThis[name]; env.restore(); };
  t.after(() => close?.());
  let now = 1000, timers = [], ids = 0; const said = [], locks = []; let tones = 0;
  put('performance', { now: () => now });
  const add = (fn, ms, every) => { timers.push({ id: ++ids, at: now + Math.max(0, ms || 0), fn, every }); return ids; }, drop = (id) => { timers = timers.filter((x) => x.id !== id); };
  put('setTimeout', (fn, ms) => add(fn, ms)); put('clearTimeout', drop); put('setInterval', (fn, ms) => add(fn, ms, ms)); put('clearInterval', drop);
  put('navigator', { clipboard: { async writeText(text) { api.copied = text; } }, wakeLock: { request: async () => { const lock = { on: true, addEventListener() {}, release: async () => { lock.on = false; } }; locks.push(lock); return lock; } } });
  let now1 = null; const synth = { paused: false, get speaking() { return Boolean(now1); }, pending: false, getVoices: () => voices.map((lang) => ({ lang, localService: local, name: lang, voiceURI: lang })), addEventListener() {}, cancel() { now1 = null; },
    speak(u) { now1 = u; said.push({ at: now, text: u.text, lang: u.lang }); if (!api.starts || api.dead.includes(u.lang)) return; add(() => { if (now1 !== u) return; u.onstart(); if (needs !== null) add(() => { if (now1 === u) { now1 = null; u.onend(); } }, needs); }, 50); } };
  put('speechSynthesis', synth); put('SpeechSynthesisUtterance', class { constructor(text) { this.text = text; } });
  class Sound { constructor() { this.currentTime = 0; } async resume() {} createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }; } createOscillator() { tones++; return { frequency: {}, connect() {}, start() {}, stop() {} }; } }
  put('AudioContext', Sound); put('Image', class {}); win.scrollTo = (x, y) => { api.y = y; };
  put('fetch', async (file) => (missing ? { ok: false, status: 503 } : { ok: true, status: 200, headers: { get: () => null }, text: async () => read(String(file).slice(1)) }));
  // As in a browser: each entry keeps its own scrollRestoration, and with “auto” the old place in the page comes back a moment after popstate.
  const steps = [null], spots = [{ mode: 'auto', y: 0 }]; let place = 0, address = url;
  put('history', { get state() { return steps[place]; }, get scrollRestoration() { return spots[place].mode; }, set scrollRestoration(mode) { spots[place].mode = mode; },
    pushState(s) { spots[place].y = api.y; spots.splice(place + 1); spots.push({ ...spots[place] }); steps.splice(place + 1); steps.push(s); place++; }, replaceState(s, _t, to) { steps[place] = s; if (to) address = to; }, back() { place--; const spot = spots[place]; win.dispatchEvent(env.event('popstate', { state: steps[place] })); add(() => { if (spot.mode === 'auto') api.y = spot.y; }, 5); } });
  if (!storage) Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('refused'); }, configurable: true });
  parseInto(doc, doc.body, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
  hook?.(env);
  const $ = (id) => doc.getElementById(id);
  for (const id of ['dr-end-title', 'dr-setup']) $(id).scrollIntoView = () => { api.y = id; };   // where the window stands: a number, or what was brought into it
  for (const select of ['dr-pace', 'dr-minutes']) $(select).value = select === 'dr-pace' ? '6' : '5';
  const api = {
    y: 0,
    env, doc, $, said, locks, starts, dead, copied: '', text: (id) => $(id).textContent, tones: () => tones, now: () => now, address: () => address, kept: () => JSON.parse(globalThis.localStorage.getItem(KEY)), back: () => globalThis.history.back(),
    pass(seconds, { asleep = false } = {}) { const end = now + seconds * 1000; while (!asleep) { const due = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); if (due.every) due.at = now + due.every; else drop(due.id); due.fn(); } now = end; },
    press(id) { const el = typeof id === 'string' ? $(id) : id; assert.ok(el && !el.hidden && !el.disabled, `${id} can be pressed`); el.click(); },
    start() { $('dr-setup').dispatchEvent(env.event('submit', { bubbles: true })); },
    key(key, target = doc.activeElement || doc.body) { const e = env.event('keydown', { bubbles: true, key }); target.dispatchEvent(e); return e; },
    set(id, value) { const el = $(id); if (value === true) { for (const other of doc.querySelectorAll('input')) if (other.getAttribute('name') === el.getAttribute('name') && el.getAttribute('type') === 'radio') other.checked = false; el.checked = true; } else if (value === false) el.checked = false; else el.value = value; el.dispatchEvent(env.event('change', { bubbles: true })); },
    visible(on) { doc.visibilityState = on ? 'visible' : 'hidden'; doc.dispatchEvent(env.event('visibilitychange')); },
    phase: () => $('dr-board').dataset.phase, open: () => !$('dr-board').hidden && doc.documentElement.classList.contains('dr-open'),
    calls: () => said.filter(({ text }) => !['Ready', '준비'].includes(text)),
  };
  await import(`../js/pages/drill.js?run=${Math.random()}`); await turn();
  return api;
}
const begin = async (t, options) => { const p = await page(t, options); p.pass(3.2); p.start(); return p; };

test('one press starts the first moves: ready, three-two-one, then the name in both languages with its picture, and the screen stays on', async (t) => {
  const p = await page(t); p.pass(3.2);
  assert.ok(p.$('dr-wait').hidden && !p.$('dr-setup').hidden); assert.match(p.text('dr-few'), /^22 moves/); assert.equal(p.text('dr-voice'), '');
  p.start(); assert.equal(p.said[0].text, 'Ready', 'in the press itself: Safari speaks only then'); assert.equal(p.said[0].at, p.now());
  assert.ok(p.open() && p.$('dr-page').hidden); assert.equal(p.text('dr-count'), '3'); assert.equal(p.doc.activeElement.id, 'dr-board-title');
  p.pass(1.1); assert.equal(p.text('dr-count'), '2'); p.pass(2); assert.ok(p.$('dr-count').hidden); p.pass(1.5);
  assert.deepEqual(p.calls().map((x) => x.lang), ['en-US', 'ko-KR']); assert.ok(p.text('dr-names').includes(p.calls()[0].text) && p.text('dr-names').includes(p.calls()[1].text));
  assert.match(p.$('dr-pictures').querySelector('img').getAttribute('src'), /^\/assets\/techniques\/[a-z-]+\.webp$/); assert.match(p.text('dr-state'), /^Move 1 · WT moves · 4:5\d left$/); assert.equal(p.text('dr-said'), '', 'a screen reader does not talk over the voice');
  await turn(); assert.deepEqual(p.locks.map((x) => x.on), [true]); assert.equal(p.tones(), 0);
});

test('nothing is said after Pause, End, Esc or the browser’s Back', async (t) => {
  for (const stop of [(p) => p.press('dr-pause'), (p) => p.press('dr-see'), (p) => p.key(' '), (p) => p.press('dr-stop'), (p) => p.key('Escape'), (p) => p.back(), (p) => p.visible(false)]) {
    const p = await begin(t); p.pass(3.3); assert.equal(p.calls().length, 1); stop(p); const n = p.said.length; p.pass(60); assert.equal(p.said.length, n, String(stop)); assert.equal(globalThis.speechSynthesis.speaking, false);
    await turn(); assert.ok(p.locks.every((x) => !x.on), 'the screen may go dark');
    if (p.open()) { assert.equal(p.phase(), 'paused'); assert.match(p.text('dr-state'), /^Paused/); assert.equal(p.text('dr-pause'), 'Go on'); p.press('dr-pause'); p.pass(3.4); assert.ok(p.calls().length > 1); }
  }
});

test('the space bar presses the button that has the focus, and pauses everywhere else; the arrow keys go back and on', async (t) => {
  const p = await begin(t); p.pass(3.3);
  assert.ok(p.key(' ').defaultPrevented); assert.equal(p.phase(), 'paused'); p.key(' '); assert.equal(p.phase(), 'count'); p.pass(3.2);
  p.$('dr-skip').focus(); assert.ok(!p.key(' ').defaultPrevented, 'the browser presses it'); assert.equal(p.phase(), 'move');
  const first = p.text('dr-names'); p.key('ArrowRight'); assert.notEqual(p.text('dr-names'), first); p.key('ArrowLeft'); assert.equal(p.text('dr-names'), first);
});

test('without a voice of the device: one sentence says so, a tone sounds, and a screen reader gets the name', async (t) => {
  for (const [options, words] of [[{ voices: [] }, /^This device has no voice of its own/], [{ local: false }, /^This device has no voice of its own/], [{ url: '/drill.html?say=ko', voices: ['en-US'] }, /^This device has no Korean voice, so the words are shown and a short tone sounds\.$/]]) {
    const p = await page(t, options); p.pass(3.2); assert.match(p.text('dr-voice'), words); p.start(); p.pass(3.2);
    assert.deepEqual(p.said, []); assert.equal(p.tones(), 4, 'three numbers and a move'); assert.ok(p.text('dr-said').length > 3); const n = p.tones(); p.press('dr-pause'); p.pass(30); assert.equal(p.tones(), n);
  }
  const p = await begin(t, { voices: ['en-US'] }); assert.match(p.text('dr-voice'), /only the English name is called/); p.pass(8); assert.ok(p.calls().every((x) => x.lang === 'en-US')); assert.equal(p.tones(), 0);
});

test('a voice that never starts: a tone takes over for the rest, and the drill goes on', async (t) => {
  // “Ready” and the first move are tried; a third try would only make the tone late.
  const url = '/drill.html?say=en', p = await begin(t, { starts: false, url }); assert.ok(p.$('dr-mute').hidden); p.pass(21); assert.equal(p.said.length, 2); assert.ok(p.tones() >= 3); assert.equal(p.text('dr-mute'), 'The voice did not start. A tone sounds instead.'); assert.ok(!p.$('dr-mute').hidden); assert.equal(p.phase(), 'move'); assert.match(p.text('dr-state'), /^Move [34]/);
  const q = await begin(t, { url }); q.pass(1); q.starts = false; q.pass(4.5); assert.equal(q.calls().length, 1); assert.equal(q.tones(), 1, 'the word is late, so a tone sounds instead'); assert.ok(q.text('dr-said').length > 3); q.pass(18); assert.equal(q.calls().length, 2); assert.ok(q.tones() >= 3);
  // “Go on” is a new press, so the voice gets a new chance.
  q.press('dr-pause'); q.starts = true; const n = q.said.length; q.press('dr-pause'); assert.equal(q.said.length, n + 1); assert.ok(q.$('dr-mute').hidden); q.pass(3.4); assert.equal(q.calls().length, 3);
  const r = await begin(t, { starts: false }); r.pass(21); assert.equal(r.said.length, 4, 'with two languages, two tries for each'); assert.equal(r.text('dr-mute'), 'The voice did not start. A tone sounds instead.');
});

test('one late start does not silence the drill: the next move is called again, and nothing on the screen says otherwise', async (t) => {
  const p = await begin(t, { starts: false }); p.pass(2.5); assert.equal(p.said.length, 1); p.starts = true; p.pass(18); assert.ok(p.calls().length >= 5); assert.equal(p.tones(), 0); assert.ok(p.$('dr-mute').hidden);
  const q = await begin(t); q.pass(1); q.starts = false; q.pass(4.5); assert.equal(q.tones(), 1); q.starts = true; const n = q.calls().length; q.pass(12); assert.ok(q.calls().length >= n + 3); assert.equal(q.tones(), 1);
});

test('when only one of the two voices does not start, the other one goes on alone, and a line says so', async (t) => {
  for (const [dead, other, words] of [['ko-KR', 'en-US', 'The Korean voice did not start. Only the English name is called.'], ['en-US', 'ko-KR', 'The English voice did not start. Only the Korean name is called.']]) {
    const p = await begin(t, { dead: [dead] }); p.pass(22); assert.equal(p.text('dr-mute'), words); assert.ok(!p.$('dr-mute').hidden);
    const n = p.said.length, tones = p.tones(); p.pass(20); const later = p.said.slice(n); assert.ok(later.length >= 3 && later.every((x) => x.lang === other), dead); assert.equal(p.tones(), tones);
  }
});

test('a voice that never says that it has ended does not stop the drill, and two words are never read at once', async (t) => {
  const p = await begin(t, { needs: null, url: '/drill.html?pace=4&say=en' }); p.pass(60); const calls = p.calls(); assert.ok(calls.length >= 4);
  assert.ok(calls.every((x, i) => !i || x.at - calls[i - 1].at >= 4000));
});

test('a voice that begins and never ends takes little more time than the words need', async (t) => {
  // “Roundhouse kick” was counted like fifteen Korean syllables: one move stood for 14 seconds instead of 4
  const p = await begin(t, { needs: null, url: '/drill.html?pace=4' }); p.pass(63); const calls = p.calls().filter((x) => x.lang === 'en-US'); assert.ok(calls.length >= 6, `${calls.length} moves in a minute`);
});

test('a drill that has not all its moves says so in the folded line: who comes from the page of a kick reads which one is called', async (t) => {
  const p = await page(t, { url: '/drill.html?only=back-kick' }); assert.equal(p.text('dr-moves-title'), 'Add or take out single moves: only back kick'); assert.equal(p.text('dr-few'), '1 move in this drill.');
  const q = await page(t); assert.equal(q.text('dr-moves-title'), 'Add or take out single moves');
  const boxes = q.$('dr-moves-list').querySelectorAll('input'), press = (box) => { box.checked = !box.checked; box.dispatchEvent(q.env.event('change', { bubbles: true })); };
  press(boxes[0]); assert.equal(q.text('dr-moves-title'), 'Add or take out single moves: 21 chosen'); press(boxes[0]); assert.equal(q.text('dr-moves-title'), 'Add or take out single moves');
});

test('the settings that most people leave alone are folded, and their line says what is set; Start comes right after the choice of moves', async (t) => {
  const p = await page(t), now = () => p.text('dr-set-now'); p.pass(3.2); assert.equal(now(), 'English and Korean, 6 seconds a move, 5 minutes');
  assert.ok(html.indexOf('id="dr-set"') < html.indexOf('id="dr-start"') && !/<details[^>]*id="dr-set"[^>]* open/.test(html)); const folded = html.match(/<details class="dr-moves dr-set"[^]*?<\/details>/)[0];
  for (const id of ['dr-say-both', 'dr-pace', 'dr-minutes', 'dr-sides', 'dr-next-on', 'dr-light']) assert.ok(folded.includes(`id="${id}"`), id); for (const id of ['dr-voice', 'dr-safe', 'dr-few']) assert.ok(!folded.includes(`id="${id}"`), `${id} is always in sight`);
  const change = (id, value) => { p.set(id, value); p.$(id).dispatchEvent(p.env.event('change', { bubbles: true })); };
  change('dr-say-ko', true); change('dr-minutes', '0'); change('dr-sides-called', true); change('dr-light', true); assert.equal(now(), 'Korean, 6 seconds a move, until i stop it, left and right called, light screen'.replace(' i ', ' I '));
  const q = await page(t, { url: '/drill.html?set=runs&form=koryo&pace=8&minutes=2&say=en&sides=called' }); q.pass(3.2); assert.equal(q.text('dr-set-now'), 'English, 8 seconds a move, 2 minutes', 'a piece of a form has its sides already');
});

test('the second tap of a double tap neither pauses the drill that has just begun nor presses what stands there after it; keys are never held back', async (t) => {
  const p = await page(t); p.pass(3.2); const tap = (id) => { const e = p.env.event('click', { bubbles: true, detail: 1 }); e.detail = 1; p.$(id).dispatchEvent(e); };
  p.start(); p.pass(.15); tap('dr-see'); assert.notEqual(p.phase(), 'paused'); p.pass(.5); tap('dr-see'); assert.equal(p.phase(), 'paused', 'a tap on purpose does'); tap('dr-pause'); assert.notEqual(p.phase(), 'paused');
  p.pass(4); tap('dr-stop'); assert.ok(!p.open()); p.pass(.15); tap('dr-again'); assert.ok(!p.open(), 'End twice does not begin again'); p.pass(.5); tap('dr-again'); assert.ok(p.open());
  p.key(' '); assert.equal(p.phase(), 'paused', 'a key at once');
});

test('at the end: how many, what was called with a way to each page, and Again', async (t) => {
  const p = await begin(t, { url: '/drill.html?set=form&form=taegeuk-1&minutes=2&pace=4&say=en' }); p.pass(130);
  assert.ok(!p.open()); assert.equal(p.text('dr-end-title'), '30 moves called'); assert.equal(p.doc.activeElement.id, 'dr-end-title'); assert.equal(p.said.at(-1).text, 'Stop'); assert.ok(p.$('dr-room').hidden);
  const items = p.$('dr-called').querySelectorAll('li'); assert.equal(items.length, 5); assert.ok(items.every((li) => / 6 times$/.test(li.textContent)));
  assert.ok(items.map((li) => li.querySelector('a').getAttribute('href')).includes('/taegeuk-1.html?pose=2#player'));
  p.press('dr-again'); assert.ok(p.open()); p.key('Escape'); assert.ok(!p.$('dr-setup').hidden && !p.$('dr-room').hidden, 'ended before a move: the choice again');
  p.start(); p.pass(4); p.press('dr-stop'); assert.equal(p.text('dr-end-title'), '1 move called'); p.press('dr-change'); assert.ok(p.$('dr-end').hidden && !p.$('dr-room').hidden); assert.equal(p.doc.activeElement.id, 'dr-set-form');
});

test('after the drill the window stands at the result, not where Start was: at its end, with End, Esc and the browser’s Back', async (t) => {
  for (const [how, stop] of [['its end', (p) => p.pass(130)], ['End', (p) => p.press('dr-stop')], ['Esc', (p) => p.key('Escape')], ['Back', (p) => p.back()]]) {
    const p = await page(t, { url: '/drill.html?minutes=2&pace=4' }); p.pass(3.2); p.y = 944; p.start(); assert.equal(p.y, 0); p.pass(4); stop(p); p.pass(1);
    assert.equal(p.y, 'dr-end-title', how);
    p.press('dr-again'); p.pass(4); p.press('dr-stop'); p.pass(1); assert.equal(p.y, 'dr-end-title', `${how}, then Again`);
    p.press('dr-change'); assert.equal(p.y, 'dr-setup'); assert.equal(globalThis.history.scrollRestoration, 'auto', 'the choice is an ordinary page again');
  }
});

test('two or three in a row: a line below the time says how long a piece gets', async (t) => {
  const p = await page(t); assert.equal(p.text('dr-pace-note'), ''); p.set('dr-set-runs', true); assert.equal(p.text('dr-pace-note'), 'A piece of two moves gets 9 seconds, a piece of three 12.');
  p.set('dr-pace', '4'); assert.equal(p.text('dr-pace-note'), 'A piece of two moves gets 6 seconds, a piece of three 8.'); assert.match(html, /<select id="dr-pace" aria-describedby="dr-pace-note">/);
  p.set('dr-set-first', true); assert.equal(p.text('dr-pace-note'), '');
});

test('the choice: forms of all styles, single moves, the address and this browser', async (t) => {
  const p = await page(t); p.set('dr-set-form', true); assert.ok(p.$('dr-part-field').hidden && !p.$('dr-form-field').hidden); p.set('dr-form', 'chon-ji'); assert.match(p.text('dr-few'), /^3 moves/);
  const boxes = p.$('dr-moves-list').querySelectorAll('input'); boxes[0].checked = false; boxes[0].dispatchEvent(p.env.event('change', { bubbles: true })); assert.match(p.text('dr-few'), /^2 moves/);
  p.set('dr-sides-called', true); assert.equal(p.address(), '/drill.html?set=form&form=chon-ji&without=low-block&sides=called'); assert.deepEqual(p.kept().without, ['low-block']);
  p.press('dr-copy'); await turn(); assert.equal(p.copied, 'https://tkdflow.com/drill.html?set=form&form=chon-ji&without=low-block&sides=called');
  for (const box of p.$('dr-moves-list').querySelectorAll('input')) if (box.checked) { box.checked = false; box.dispatchEvent(p.env.event('change', { bubbles: true })); }
  assert.ok(p.$('dr-start').disabled); assert.match(p.text('dr-few'), /^Choose at least one move/); p.start(); assert.ok(!p.open());
  const again = await page(t, { kept: { set: 'runs', form: 'dan-gun', pace: 8 } }); assert.ok(again.$('dr-set-runs').checked); assert.equal(again.$('dr-form').value, 'dan-gun'); assert.equal(again.$('dr-pace').value, '8'); assert.equal(again.text('dr-turns-name'), 'Not called');
  const sent = await page(t, { kept: { set: 'runs', form: 'dan-gun' }, url: '/drill.html?set=form&form=koryo' }); assert.equal(sent.$('dr-form').value, 'koryo', 'a link counts more than what was kept');
});

test('Songahm forms have English names only, some ITF names no Hangul: one sentence says what is called', async (t) => {
  const p = await begin(t, { url: '/drill.html?set=form&form=songahm-1&say=ko' }); assert.match(p.text('dr-voice'), /English names only/); p.pass(3.3); assert.equal(p.calls()[0].lang, 'en-US');
  const q = await begin(t, { url: '/drill.html?set=form&form=do-san&say=ko' }); assert.match(q.text('dr-voice'), /no Korean spelling/); q.pass(70); assert.ok(q.tones() > 0 && q.calls().length > 0 && q.calls().every((x) => x.lang === 'ko-KR'));
  const r = await begin(t, { url: '/drill.html?set=form&form=dan-gun&say=ko' }); assert.equal(r.text('dr-voice'), ''); r.pass(50); assert.equal(r.tones(), 0, 'every move of Dan-Gun has its Korean name'); assert.ok(r.calls().some((x) => x.text === '손칼 가운데 밖으로 때리기'));
});

test('what comes next only for those who want it; two or three in a row have a picture each', async (t) => {
  let p = await begin(t); assert.ok(p.$('dr-coming').hidden);
  p = await begin(t, { url: '/drill.html?set=runs&form=taegeuk-1&next=1' }); assert.match(p.text('dr-coming'), /^Next: [A-Z][a-z ]+, [a-z]/); assert.ok(p.$('dr-pictures').querySelectorAll('img').length >= 2); assert.match(p.text('dr-state'), / · Taegeuk 1 · /);
});

test('storage refused, or the file with the moves lost: the page works, or says what is missing', async (t) => {
  const p = await begin(t, { storage: false }); p.pass(3.3); assert.equal(p.phase(), 'move');
  const q = await page(t, { missing: true }); assert.ok(q.$('dr-setup').hidden); assert.match(q.text('dr-wait'), /The moves could not load\..*Reload the page/); assert.ok(q.$('dr-wait').classList.contains('load-failed'));
  assert.match(read('js/load-check.js'), /#dr-wait/); assert.match(html, /<noscript><p class="dr-note">Calling the moves needs JavaScript/);
});

test('before Start one sentence about safety, tied to the button', () => {
  assert.match(html, /id="dr-safe"[^>]*>(?:<[^>]+>)?Before you start:<\/strong> <a href="\/warm-up\.html">warm up<\/a>, make sure there is <span id="dr-space">room to kick on all sides<\/span>, and stop if something hurts\./); assert.match(html, /id="dr-start" aria-describedby="dr-safe"/);
  assert.ok(html.indexOf('id="dr-safe"') < html.indexOf('id="dr-start"'));
});

test('nothing blinks, sizes have a fallback for older browsers, and sideways the words stand beside the picture', () => {
  assert.doesNotMatch(css.replace(/transition: none/g, ''), /animation|@keyframes|transition:/); assert.doesNotMatch(css, /:has\(|&\s/);
  assert.match(css, /--h: 100vh;[^]*@supports \(height: 100dvh\) \{ \.dr-board \{ --h: 100dvh; \} \}/); assert.match(css, /@media \(min-aspect-ratio: 1\/1\) \{\s*\.dr-see[^{]*\{ grid-template: minmax\(0, 1fr\) \/ minmax\(0, 1fr\) minmax\(0, 1\.25fr\)/);
  assert.match(css, /\.dr-board\[hidden\] \{ display: none; \}/); assert.match(css, /forced-colors: active\) \{[^]*\.dr-line span \{ forced-color-adjust: none; background: CanvasText; \}/);
});

test('less motion: the names have no transition at all, or the script would measure letters that still have their old size', () => {
  // styles.css gives every element 0.01 ms there. The children inherit the size and would each have a transition of their own.
  assert.match(read('styles.css'), /prefers-reduced-motion: reduce\)[^]*?\*, \*::before[^}]*transition-duration: 0\.01ms !important/);
  for (const [file, name] of [['css/drill.css', 'dr-names'], ['css/lesson.css', 'mat-name']]) assert.ok(read(file).split('\n').some((line) => line.startsWith(`.${name}, .${name} * { transition: none !important; }`)), file);
});

test('the ways to the page: Practice, footer, community card, Find a technique, the path for teachers, the practice plan', () => {
  for (const file of ['practice.html', 'layout/footer.html', 'techniques.html', 'start-here.html', 'practice-plan.html']) assert.match(file.startsWith('layout/') ? read(file) : read(file).replace(/<footer[^]*<\/footer>/, ''), /<a href="\/drill\.html">Call the moves/, file);
  assert.match(read('start-here.html').match(/id="sh-path-teacher"[^]*?<\/ol>/)[0], /\/drill\.html/); assert.match(read('techniques.html').match(/<ul class="tf-notes">[^]*?<\/ul>/)[0], /\/drill\.html/);
  assert.match(read('data/community.json'), /"url": "drill\.html"/);
});

const down = (p, n) => { for (let i = 0; i < n; i++) p.key('PageDown'); };
test('the whole form, in order: each movement with its number and its turn, then the page says that the form is over and offers it once more', async (t) => {
  const p = await page(t); p.pass(3.2); p.set('dr-set-order', true); assert.ok(p.$('dr-moves').hidden && p.$('dr-minutes-field').hidden && p.$('dr-sides').hidden && !p.$('dr-form-field').hidden && !p.$('dr-count-choice').hidden);
  assert.equal(p.text('dr-few'), '18 movements, about 2 minutes.'); assert.equal(p.address(), '/drill.html?set=order'); assert.doesNotMatch(p.text('dr-set-now'), /5 minutes/);
  p.start(); p.pass(3.3); assert.match(p.text('dr-state'), /^Movement 1 of 18 · /); assert.match(p.text('dr-names'), /^Turn left 90°Left low block/); assert.equal(p.calls()[0].text, 'Turn left, Left low block');
  down(p, 4); assert.match(p.text('dr-state'), /^Movements 5–6 of 18/); p.pass(200);
  assert.ok(!p.open()); assert.equal(p.text('dr-end-title'), 'The form is over'); assert.equal(p.said.at(-1).text, 'Return to ready. The form is over'); assert.equal(p.text('dr-again'), 'Once more');
  assert.deepEqual(p.$('dr-called').querySelectorAll('li').map((li) => Number(li.getAttribute('value'))), [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18]);
  p.press('dr-again'); assert.ok(p.open()); p.pass(4); p.press('dr-stop'); assert.equal(p.text('dr-end-title'), 'Ended at movement 1 of 18');
  p.press('dr-change'); p.set('dr-set-form', true); p.start(); p.pass(4); p.press('dr-stop'); assert.equal(p.text('dr-again'), 'Again');
});

test('only the count: Korean numbers, large, with the name below; without a Korean voice a tone; another set calls names again', async (t) => {
  const p = await begin(t, { url: '/drill.html?set=order&form=taegeuk-1&say=count' }); p.pass(3.3); assert.deepEqual(p.said.map((x) => x.text), ['준비', '하나']); down(p, 11);
  assert.match(p.text('dr-names'), /^14 Yeol net열넷Right front kick/); p.pass(120); assert.equal(p.said.at(-1).text, '바로'); assert.ok(p.said.every((x) => x.lang === 'ko-KR'));
  p.press('dr-change'); p.set('dr-set-form', true); assert.ok(p.$('dr-say-both').checked && p.$('dr-count-choice').hidden);
  const q = await begin(t, { url: '/drill.html?set=order&form=songahm-1&say=count', voices: ['en-US'] }); assert.match(q.text('dr-voice'), /no Korean voice, so the number is shown/); q.pass(3.4); assert.deepEqual(q.calls(), []); assert.equal(q.tones(), 4);
});

test('Page Down and Page Up, which a remote for slides sends, go on and back', async (t) => {
  const p = await begin(t); p.pass(3.3); const first = p.text('dr-names'); assert.ok(p.key('PageDown').defaultPrevented); assert.notEqual(p.text('dr-names'), first); p.key('PageUp'); assert.equal(p.text('dr-names'), first);
});

test('as a step of “Practice now” the page is headed with the step, Start comes before the choice, and the choice is folded', async (t) => {
  const { makePractice } = await import('../js/lib/today.js'), kept = JSON.stringify({ ...makePractice({ minutes: 20 }, '2026-12-24'), at: 1 });
  const step = async (url, line = true) => {
    // js/today-line.js has put its line there before this script runs
    const { parseInto: into } = await import('./helpers/mini-html.mjs'); hook = (env) => { globalThis.localStorage.setItem('tkdflow.today.v1', kept); if (line) into(env.doc, env.doc.body, '<nav class="today-line"></nav>'); };
    const p = await page(t, { url }); hook = null; p.pass(3.2); return p;
  };
  const p = await step('/drill.html?set=first&part=stance&minutes=2'), heading = p.doc.querySelector('.dr-hero h1'), form = p.$('dr-setup'), all = p.$('dr-change-all'), order = form.children.map((el) => el.id || el.className);
  assert.equal(heading.textContent, 'Stances, 2 minutes'); assert.deepEqual(order, ['dr-safe', 'dr-buttons', 'dr-few', 'dr-voice', 'dr-change-all']); assert.ok(!all.open); assert.ok(all.contains(p.$('dr-set-first')) && all.contains(p.$('dr-pace')) && all.contains(p.$('dr-copy')));
  p.start(); p.pass(4); p.press('dr-stop'); p.press('dr-change'); assert.ok(all.open, 'the choice is unfolded for the focus'); p.set('dr-part', 'block'); assert.equal(heading.textContent, 'Call the moves', 'with another choice it is not that step any more');
  for (const other of [await step('/drill.html'), await step('/drill.html?set=first&part=stance&minutes=2', false)]) { assert.equal(other.doc.querySelector('.dr-hero h1').textContent, 'Call the moves'); assert.equal(other.$('dr-change-all'), null); }
});

test('an end before the time is over is marked, so that a step of “Practice now” is not taken for done; a drill without a time has no early end', async (t) => {
  const early = (p) => p.$('dr-end').querySelector('[data-today]').hasAttribute('data-early');
  const p = await begin(t, { url: '/drill.html?set=first&part=stance&minutes=2' }); p.pass(4); p.press('dr-stop'); assert.match(p.text('dr-end-time'), /^Ended early/); assert.equal(early(p), true);
  p.press('dr-again'); p.pass(200); assert.match(p.text('dr-end-time'), /^Done/); assert.equal(early(p), false, 'the second time to its end');
  p.press('dr-change'); p.set('dr-minutes', '0'); p.start(); p.pass(20); p.press('dr-stop'); assert.equal(early(p), false, 'nobody has set a time: whoever ends it is through');
  p.press('dr-change'); p.set('dr-set-order', true); p.start(); p.pass(4); p.press('dr-stop'); assert.match(p.text('dr-end-title'), /^Ended at movement 1 of/); assert.equal(early(p), true, 'the form has its own end, whatever time was chosen before');
});
test('“Which form?” begins with the belt that somebody has chosen on this site, also after a new belt; an address goes before it', async (t) => {
  const { BELT_KEY } = await import('../js/lib/my-belt.js'), open = async (options, belt = 'wt-green') => { hook = () => { if (belt) globalThis.localStorage.setItem(BELT_KEY, JSON.stringify({ belt })); }; const p = await page(t, options); hook = null; return p.$('dr-form').value; };
  assert.equal(await open({}), 'taegeuk-3'); assert.equal(await open({}, ''), 'taegeuk-1'); assert.equal(await open({ kept: { set: 'first', form: 'taegeuk-1', say: 'ko' } }), 'taegeuk-3', 'only the language was chosen there');
  // The form of another day may be the one of the belt before: the page itself put it there.
  assert.equal(await open({ kept: { set: 'form', form: 'taegeuk-1' } }), 'taegeuk-3'); assert.equal(await open({ kept: { set: 'first', form: 'koryo' } }), 'taegeuk-3'); assert.equal(await open({ kept: { set: 'form', form: 'koryo' } }, ''), 'koryo', 'without a belt the last one');
  const few = (q) => Number(/\d+/.exec(q.text('dr-few'))[0]), all = few(await page(t, { kept: { set: 'form', form: 'taegeuk-3' } }));
  hook = () => globalThis.localStorage.setItem(BELT_KEY, '{"belt":"wt-blue"}'); const p = await page(t, { kept: { set: 'form', form: 'taegeuk-3', say: 'ko', pace: 12, without: ['low-block'] } }); hook = null;
  assert.equal(p.$('dr-form').value, 'taegeuk-5'); assert.ok(p.$('dr-set-form').checked && p.$('dr-say-ko').checked); assert.equal(p.$('dr-pace').value, '12'); assert.doesNotMatch(p.text('dr-moves'), /chosen/, 'what was taken out of the other form is no part of this one');
  p.set('dr-form', 'taegeuk-3'); assert.equal(few(p), all - 1, 'back to the form of the last time: the move that was taken out is still out'); p.set('dr-form', 'taegeuk-2'); p.set('dr-form', 'taegeuk-3'); assert.equal(few(p), all - 1); p.set('dr-set-order', true); p.set('dr-set-form', true); assert.equal(few(p), all - 1);
  assert.equal(await open({ url: '/drill.html?set=form' }), 'taegeuk-1', 'a link without a name means the first form'); assert.equal(await open({ url: '/drill.html?set=runs&form=do-san' }), 'do-san');
});

test('the first moves are WT moves: with an ITF or ATA belt the page begins with the form of that belt; an address, and what was changed in this tab, go before it', async (t) => {
  const { BELT_KEY } = await import('../js/lib/my-belt.js');
  const open = async (belt, options = {}) => { hook = () => { if (belt) globalThis.localStorage.setItem(BELT_KEY, JSON.stringify({ belt })); }; const p = await page(t, options); hook = null; p.pass(3.2); return p; };
  const now = (p) => [['first', 'order', 'form', 'runs'].find((set) => p.$(`dr-set-${set}`).checked), p.$('dr-form').value];
  for (const [belt, form] of [['itf-yellow', 'dan-gun'], ['ata-white', 'songahm-1']]) {
    const p = await open(belt); assert.deepEqual(now(p), ['form', form], belt); assert.ok(p.$('dr-part-field').hidden && !p.$('dr-form-field').hidden); p.start(); p.pass(3.3); assert.match(p.text('dr-state'), form === 'dan-gun' ? /^Move 1 · Dan-Gun · / : /^Move 1 · Songahm 1 · /);
  }
  for (const belt of ['', 'wt-green']) assert.equal(now(await open(belt))[0], 'first', belt);
  // The address of a step, a link, or what was changed here before the page was loaded again.
  for (const [url, set] of [['/drill.html?set=first&part=stance&minutes=2', 'first'], ['/drill.html?set=first', 'first'], ['/drill.html?set=order&form=chon-ji', 'order']]) assert.equal(now(await open('itf-yellow', { url }))[0], set, url);
  const p = await open('itf-yellow'); p.set('dr-set-first', true); assert.equal(now(await open('itf-yellow', { url: p.address(), kept: p.kept() }))[0], 'first');
  // Of what was chosen on another day everything stays that the belt says nothing about.
  const kept = { set: 'order', form: 'chon-ji', say: 'count', pace: 12, minutes: 2, screen: 'light' }, q = await open('itf-yellow', { kept }); assert.deepEqual(now(q), ['order', 'dan-gun']); assert.ok(q.$('dr-say-count').checked && q.$('dr-light').checked); assert.equal(q.$('dr-pace').value, '12');
  const own = await open('itf-yellow', { kept: { set: 'form', form: 'dan-gun', without: ['low-block'] } }), all = await open('itf-yellow', { kept: { set: 'first', part: 'kick', pace: 8, without: ['front-kick'] } });
  assert.match(own.text('dr-few'), /^5 moves/, 'a move that was taken out of this form stays out'); assert.match(all.text('dr-few'), /^6 moves/); assert.equal(all.$('dr-pace').value, '6', 'the longer time was the usual one of the kicks');
  // For whoever has told no belt.
  assert.match(html, /<select id="dr-part"><\/select><p class="dr-small">ITF or ATA\? Choose “Moves of my form, mixed”\.<\/p><\/div>/);
});

test('stances in a practice without kicks: room around you, one line for careful knees before Start, and beside every stance “Stand as high as you like”', async (t) => {
  const { makePractice } = await import('../js/lib/today.js'), practice = makePractice({ minutes: 20, kicks: false }, '2026-12-24'), href = (name) => practice.steps.find((step) => step.name === name).href;
  const open = async (url) => { const p = await page(t, { url }); p.pass(3.2); return p; }, safe = (p) => `${p.text('dr-space')}${p.$('dr-knees').hidden ? '' : ' + knees'}`;
  const p = await open(href('Stances')); assert.equal(safe(p), 'room around you + knees'); assert.equal(p.text('dr-knees'), 'Careful knees? Stand higher and bend them less.');
  assert.ok(p.$('dr-safe').contains(p.$('dr-knees')), 'a screen reader hears it with the button'); p.start();
  const seen = new Set(); for (let i = 0; i < 24; i++) { p.pass(4); seen.add(p.text('dr-names')); assert.ok(!p.$('dr-low').hidden && !p.$('dr-low').classList.contains('is-quiet')); assert.equal(p.text('dr-low'), 'Stand as high as you like.'); }
  assert.equal(seen.size, 5, 'all five stances'); p.key('Escape');
  // Another time for each move does not change what it is; kicks do.
  p.press('dr-change'); p.set('dr-pace', '8'); assert.equal(safe(p), 'room around you + knees'); assert.equal(safe(await open(p.address())), 'room around you + knees', 'loaded again');
  const q = await open(href('Stances')); q.set('dr-part', 'kick'); assert.equal(safe(q), 'room to kick on all sides'); q.start(); q.pass(3.3); assert.equal(q.text('dr-low'), 'Low is fine.');
  for (const name of ['Blocks', 'Punches and strikes']) { const other = await open(href(name)); assert.equal(safe(other), 'room around you', name); other.start(); other.pass(3.3); assert.ok(other.$('dr-low').hidden, name); }
  // Whoever practices stances with kicks is not told to stand high, and a link from before says what it said.
  const usual = await open('/drill.html?set=first&part=stance&minutes=2'); assert.equal(safe(usual), 'room around you'); usual.start(); usual.pass(3.3); assert.ok(usual.$('dr-low').hidden);
  assert.equal(safe(await open('/drill.html')), 'room to kick on all sides'); assert.equal(safe(await open('/drill.html?set=form&form=chon-ji')), 'room around you', 'Chon-Ji has no kick'); assert.equal(safe(await open('/drill.html?set=runs&form=taegeuk-1')), 'room to kick on all sides');
});

test('kicks: more time as soon as they are chosen, a time that somebody chose stays, and one line says that low is fine', async (t) => {
  const p = await page(t); p.pass(3.2); p.set('dr-part', 'kick'); assert.equal(p.$('dr-pace').value, '8'); assert.match(p.text('dr-few'), /^3 moves/); p.start(); p.pass(3.3);
  assert.match(p.text('dr-names'), /^Front kick/); assert.ok(!p.$('dr-low').hidden && !p.$('dr-low').classList.contains('is-quiet')); p.key('Escape'); p.press('dr-change'); p.set('dr-part', 'block'); assert.equal(p.$('dr-pace').value, '6'); p.start(); assert.ok(p.$('dr-low').hidden); p.key('Escape');
  p.set('dr-pace', '12'); p.set('dr-part', 'kick'); assert.equal(p.$('dr-pace').value, '12');
});
