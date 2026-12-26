/* The warm-up page (warm-up.html): the routine, the clock, the figure's moves, the sheet of paper and the ways to the page. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { register } from 'node:module';
import { installDom, settle } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { changesAtOnce, measured } from './helpers/letter-size.mjs';
import { px, styled } from './helpers/window-style.mjs';
import { LEAD, createRun, createTone, totalOf } from '../js/lib/warm-up.js';
import { MOVES, warmUpClip } from '../js/animation/warm-up-moves.js';
import { BODY, footAxes } from '../js/animation/motion-math.js';
import { SOLE_TIP } from '../js/animation/stances.js';
import { problems, stillFile } from '../scripts/render-warm-up-stills.mjs';
import { prepareSite, searchSite } from '../js/lib/site-search.js';

/* The figure needs a browser. A test that wants her puts a stand-in at globalThis.__view; without one there is no 3D here. */
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  if (!/animation\\/move-view\\.js$/.test(s)) return next(s, c);
  return { url: 'data:text/javascript,' + encodeURIComponent('export const createMoveView = (...a) => globalThis.__view(...a);'), shortCircuit: true };
}`));
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = read('warm-up.html'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7);
const plain = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const section = (id) => main.match(new RegExp(`<section [^>]*id="${id}"[^]*?</section>`))[0];
const steps = [...section('wu-steps').matchAll(/<li class="wu-step"([^>]*)>([^]*?)<\/li>/g)].map(([, attributes, body]) => ({
  id: /data-step="(\w+)"/.exec(attributes)[1], seconds: Number(/data-seconds="(\d+)"/.exec(attributes)[1]), short: /data-short/.test(attributes), body,
  name: plain(/<h3 id="wu-step-\w+">([^]*?)<\/h3>/.exec(body)[1]), says: plain(/class="wu-say">([^]*?)<\/span>/.exec(body)[1]),
}));

/* ── 1. the routine ── */
test('eight to ten steps of 30 to 45 seconds, about six minutes, each with what to do, how it feels, an easier way and a picture', () => {
  assert.ok(steps.length >= 8 && steps.length <= 10); assert.equal(new Set(steps.map((s) => s.id)).size, steps.length);
  for (const s of steps) {
    assert.ok(s.seconds >= 30 && s.seconds <= 45, s.id); assert.ok(s.body.includes(`<p class="wu-time">${s.seconds} seconds</p>`), s.id);
    assert.match(s.body, /<strong>Feels like:<\/strong> \S/); assert.match(s.body, /<strong>Easier:<\/strong> \S/);
    assert.ok(s.says.length <= 50, `${s.id}: short enough to be read from the mat`);
    const picture = /<img src="\/([^"]+)" alt="([^"]+)" width="480" height="480"/.exec(s.body); assert.equal(picture[1], stillFile(s.id)); assert.ok(existsSync(new URL('../' + picture[1], import.meta.url))); assert.match(picture[2], /^The figure /);
  }
  const all = totalOf(steps); assert.ok(all >= 360 && all <= 390, `${all} seconds: never less than the six minutes of the page’s source`);
  assert.match(plain(main), /6 minutes 10 steps/); assert.equal(steps.length, 10);
  assert.equal(steps.filter((s) => s.short).length * 30, 180); assert.match(plain(main), /3 minutes 6 steps/);
});
test('first the whole body, then joints, then low kicks and a stance; nothing that hops, bounces, circles the neck or holds a stretch', () => {
  assert.deepEqual(steps.map((s) => s.id), ['march', 'jog', 'arms', 'heels', 'knees', 'hips', 'bends', 'swings', 'kicks', 'stances']);
  assert.equal(steps.find((s) => s.short).id, 'march');
  const words = plain(section('wu-steps'));
  assert.doesNotMatch(words, /\b(neck|head|bounce|jump|hop|hold the stretch|stretch for)\b/i);
  assert.match(steps[1].body, /Keep marching\. Do that on a hard floor too\./); assert.match(steps[8].body, /lower than your belt, and do not snap the knee/);
  for (const id of ['heels', 'knees', 'hips', 'bends', 'swings', 'kicks']) assert.match(steps.find((s) => s.id === id).body, /Hold on to a|hold on to a/, id);
});

test('who hears or reads only the sentence for the mat is told to change sides, and as often as the figure does it', () => {
  const says = (id) => steps.find((s) => s.id === id).says, all = plain(section('wu-steps'));
  for (const id of ['knees', 'hips', 'kicks', 'stances']) assert.match(says(id), /Change (sides|legs)\.$/, id);
  assert.match(says('heels'), /then the other/); assert.match(says('swings'), /^Three .*, then the other leg\.$/); assert.match(says('arms'), /three circles forward, three back/);
  assert.doesNotMatch(all, /halfway/i, 'she changes after three, not in the middle of the step');
  const peaks = (values) => values.filter((v, i) => i && i < values.length - 1 && v > values[i - 1] && v >= values[i + 1]);
  const swings = samples('swings'), ahead = (side, part) => peaks(part.map((p) => p.legs[side].ankle[2] - p.pelvis[2])).filter((z) => z > .15).length;
  assert.deepEqual([ahead('left', swings.slice(0, 301)), ahead('right', swings.slice(300))], [3, 3]);
  const arms = samples('arms'), round = (part) => peaks(part.map((p) => -p.arms.left.wrist[1])).length; assert.deepEqual([round(arms.slice(0, 301)), round(arms.slice(300))], [3, 3], 'three times past the lowest point');
});

/* ── 4. and 5. after practice, and when not to ── */
test('after practice: three calm stretches of 20 seconds without bouncing; before them stands when to stop and when to ask', () => {
  const after = section('wu-after'); assert.equal(after.match(/<li>/g).length, 3); assert.match(plain(after), /about 20 seconds, on both sides\. .*never pain\. Do not bounce/);
  const care = plain(section('wu-care')), stop = section('wu-go').slice(0, section('wu-go').indexOf('id="wu-start"'));
  // The NHS, the British Heart Foundation and Harvard Health, all linked on the page, name these people and these signs.
  assert.match(care, /Stop if something hurts, if your chest hurts, if you can’t catch your breath, or if you feel dizzy or unwell/);
  assert.match(care, /pregnant, .*heart problem, asthma or another health problem\? Were you injured or ill, .*long time since you did any sport\? Then ask your doctor first/);
  assert.match(plain(section('wu-sources')), /ourselves, from the pages below\. None of them has exactly this routine, and no doctor or physical therapist has checked it\./, 'who made it');
  assert.match(plain(main), /Make room around you\. Put your phone where you can see it and will not step on it/);
  // Start is on the first screen of a phone: the shortest warning and the way to the whole one stand above it, and the whole one before the steps.
  assert.match(plain(stop), /Stop if something hurts\. Children: tell an adult\. Ill, injured, pregnant, or no sport for a long time\? Read this first/); assert.match(stop, /href="#wu-care"/);
  assert.ok(main.indexOf('id="wu-start"') < main.indexOf('id="wu-care"') && main.indexOf('id="wu-care"') < main.indexOf('id="wu-steps"')); assert.match(care, /^Ill, injured, pregnant, or no sport for a long time\?/);
  assert.doesNotMatch(plain(main), /prevents? injur|protects? you|safe for everyone|!/i, 'no medical promise');
});
test('whoever is pregnant reads what two health services say, with both links, and gets no list of exercises from us; the sheet for the wall stays one sheet', () => {
  const care = section('wu-care'), line = /<p id="wu-pregnant">([^]*?)<\/p>/.exec(care)[1], links = [...line.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(line.replace(/<[^>]+>/g, ''), 'If you are pregnant: Ask your doctor or midwife before you practice. Britain’s NHS and the U.S. Office on Women’s Health advise against sports in which your belly can be hit, and against those in which you can fall. The NHS names martial arts, so ask about forms too.');
  assert.deepEqual(links, ['https://www.nhs.uk/best-start-in-life/pregnancy/exercising-in-pregnancy', 'https://womenshealth.gov/pregnancy/youre-pregnant-now-what/staying-healthy-and-safe']);
  for (const url of links) assert.ok(section('wu-sources').includes(`href="${url}"`), url);
  assert.ok(care.indexOf('Then ask your doctor first') < care.indexOf('id="wu-pregnant"') && care.indexOf('id="wu-pregnant"') < care.indexOf('For everybody:'));
  assert.match(read('css/warm-up.css'), /#wu-pregnant, #wu-print \{ scroll-margin-top: 84px; \}/, 'a link lands on it, clear of the header');
  assert.match(read('css/warm-up-print.css'), /\.wu-care h2, #wu-pregnant \{ display: none; \}/); assert.match(plain(care), /Are you pregnant, .*Then ask your doctor first/, 'which the paper keeps');
  const site = prepareSite(JSON.parse(read('data/search-index.json')));
  for (const q of ['pregnant', 'pregnancy', 'taekwondo pregnancy', 'taekwondo while pregnant', 'exercise during pregnancy', 'training while pregnant', 'can I train when pregnant']) assert.equal(searchSite(site, q).groups[0]?.items[0].href, '/warm-up.html#wu-care', q);
  for (const q of ['training for kids', 'exercise for kids', 'during class']) assert.ok(!searchSite(site, q).groups.some((group) => group.items.some((item) => item.href === '/warm-up.html#wu-care')), `${q} is another question`);
});
test('the sources stand on the page as links', () => {
  const hosts = [...section('wu-sources').matchAll(/href="https:\/\/([^/"]+)/g)].map((m) => m[1]);
  for (const host of ['www.nhs.uk', 'www.bhf.org.uk', 'www.health.harvard.edu', 'www.worldtaekwondo.org', 'www.connecticutchildrens.org', 'www.orthoinfo.org']) assert.ok(hosts.includes(host), host);
  assert.match(plain(section('wu-sources')), /None of them has exactly this routine/); assert.match(plain(section('wu-why')), /3-minute version is our own choice/);
});

test('how long: the least that health services advise, and the longer time for sports, each with its source', () => {
  assert.match(plain(section('wu-why')), /at least 5 or 6 minutes\. For sports, a children’s hospital advises about 15 to 20\./); assert.doesNotMatch(plain(main), /up to 15/);
  assert.match(section('wu-sources'), /15 to 20 minutes for sports, and the newer studies:<\/strong> <a href="https:\/\/www\.connecticutchildrens\.org\//);
  assert.match(section('wu-sources'), /Hip openers, one leg after the other:<\/strong> <a href="https:\/\/news\.childrensmercy\.org\/stretch-it-out\/">[^<]*<\/a>, and <a href="https:\/\/www\.wakemed\.org\//, 'two sources that describe the move');
});

/* ── 2. the clock ── */
const THREE = [{ seconds: 45 }, { seconds: 30 }, { seconds: 40 }];
function clocked() { let now = 5000; return { run: createRun(THREE, () => now), pass: (s) => { now += s * 1000; } }; }
test('3-2-1, then step by step to the end, answered from the time alone', () => {
  const { run, pass } = clocked();
  const counts = []; for (let i = 0; i < 3; i++) { counts.push(run.at().count); assert.equal(run.at().phase, 'ready'); pass(1); }
  assert.deepEqual(counts, [3, 2, 1]); assert.deepEqual(run.at(), { phase: 'step', index: 0, count: 45, share: 0 });
  pass(44.5); assert.equal(run.at().count, 1); pass(.5); assert.deepEqual([run.at().index, run.at().count], [1, 30]);
  pass(50); assert.deepEqual([run.at().index, run.at().count], [2, 20], 'a phone that slept through a change shows the right step');
  pass(3600); assert.equal(run.at().phase, 'done');
});
test('pause holds the clock; Next begins the next step; Back begins this step again, and at its start the one before', () => {
  const { run, pass } = clocked();
  pass(LEAD + 10); run.pause(); pass(600); assert.equal(run.paused, true); assert.equal(run.at().count, 35); run.go(); run.go(); pass(5); assert.equal(run.at().count, 30);
  run.next(); assert.deepEqual([run.at().index, run.at().count], [1, 30]); pass(10); run.back(); assert.deepEqual([run.at().index, run.at().count], [1, 30]);
  pass(1); run.back(); assert.deepEqual([run.at().index, run.at().count], [0, 45]); run.back(); assert.equal(run.at().index, 0);
  run.pause(); run.next(); pass(60); assert.deepEqual([run.at().index, run.at().count], [1, 30], 'also while it stands'); run.go(); run.next(); run.next(); assert.equal(run.at().phase, 'done');
  const early = clocked(); early.run.next(); assert.deepEqual([early.run.at().phase, early.run.at().index], ['step', 0]);
});
test('the tone is soft: rounded notes that swell and fade, two for a change and three at the end; without a sound device nothing breaks', () => {
  const notes = [];
  class Sound {
    constructor() { this.state = 'suspended'; this.currentTime = 1; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createOscillator() { const note = { frequency: {}, connect() {}, start() {}, stop() {} }; notes.push(note); return note; }
    createGain() { const peaks = []; return { gain: { setValueAtTime() {}, linearRampToValueAtTime: (v, at) => { peaks.push([v, at]); notes.at(-1).peaks = peaks; } }, connect() {} }; }
  }
  const tone = createTone({ Sound }); tone.play(); assert.equal(notes.length, 0, 'not before a press has allowed it');
  tone.allow(); tone.play(); assert.equal(notes.length, 2); tone.play(true); assert.equal(notes.length, 5);
  for (const n of notes) { assert.equal(n.type, 'sine'); assert.ok(n.frequency.value < 800); assert.equal(n.peaks.at(-1)[0], 0); assert.ok(n.peaks.at(-1)[1] - n.peaks[0][1] > .5); }
  const none = createTone({ Sound: class { constructor() { throw new Error('no device'); } } }); none.allow(); none.play();
});

/** The page's own module in a small DOM, with a clock that the test turns. The figure can't come here (no 3D), so the pictures stay. */
async function page(t, { stored, refuse = false, query = '' } = {}) {
  const env = installDom({ url: `https://tkdflow.com/warm-up.html${query}` }), { doc } = env, $ = (id) => doc.getElementById(id);
  parseInto(doc, doc.body, main);
  const before = ['navigator', 'performance', 'setInterval', 'clearInterval', 'AudioContext', 'localStorage', 'getComputedStyle'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]), realDate = Date.now;
  const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  let now = 1e6, awake = 1e6, ticks = []; const locks = [], notes = [];
  put('performance', { now: () => awake }); Date.now = () => now;
  put('setInterval', (fn) => { ticks.push(fn); return ticks.length; }); put('clearInterval', () => { ticks = []; });
  put('navigator', { wakeLock: { request: async () => { const lock = { held: true, addEventListener() {}, release: async () => { lock.held = false; } }; locks.push(lock); return lock; } } });
  put('AudioContext', class { constructor() { this.state = 'running'; this.currentTime = 0; } createOscillator() { notes.push(now); return { frequency: {}, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }; } });
  if (stored) localStorage.setItem('tkdflow.warmUp.v1', stored);
  if (refuse) Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('refused'); }, configurable: true });
  const dialog = $('wu-run'); Object.defineProperty(dialog, 'open', { get: () => dialog.hasAttribute('open') });
  dialog.showModal = () => dialog.setAttribute('open', ''); dialog.close = () => { dialog.removeAttribute('open'); dialog.dispatchEvent(env.event('close')); };
  t.after(async () => { await settle(5); env.restore(); Date.now = realDate; for (const [k, d] of before) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } });
  const said = [], speaker = $('wu-said'), own = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Object.getPrototypeOf(speaker)), 'textContent');
  Object.defineProperty(speaker, 'textContent', { get() { return own.get.call(this); }, set(v) { own.set.call(this, v); if (v) said.push(v); } });
  await import(`../js/pages/warm-up.js?run=${Math.random()}`);
  return { env, doc, $, said, notes, locks, dialog, text: (id) => $(id).textContent, held: () => locks.filter((l) => l.held).length,
    pass(seconds) { for (let left = seconds; left > 0; left -= .2) { now += 200; awake += 200; for (const fn of [...ticks]) fn(); } },
    sleep(seconds) { now += seconds * 1000; },   // the page's own clock stands meanwhile, as on an iPhone
    choose(id) { for (const other of ['wu-full', 'wu-short']) $(other).checked = other === id; $(id).dispatchEvent(env.event('change')); } };
}
test('Start leads through all ten steps, says each one once, sounds at each change, keeps the screen on, and says when it is done', async (t) => {
  const p = await page(t); assert.equal(p.$('wu-start').disabled, false); assert.equal(p.$('wu-late'), null);
  p.$('wu-start').click(); await settle(2);
  assert.equal(p.dialog.open, true); assert.equal(p.doc.activeElement.id, 'wu-pause'); assert.equal(p.text('wu-count'), 'Get ready'); assert.equal(p.text('wu-clock'), '3'); assert.equal(p.held(), 1);
  assert.equal(p.text('wu-name'), 'March in place'); assert.equal(p.text('wu-does'), steps[0].says); assert.equal(p.text('wu-next'), 'Next: Easy jog in place'); assert.equal(p.text('wu-easy'), 'Easier: Take smaller steps.'); assert.equal(p.$('wu-still').getAttribute('src'), '/assets/warm-up/march.webp');
  p.pass(LEAD + .4); assert.equal(p.text('wu-count'), 'Step 1 of 10'); assert.equal(p.text('wu-clock'), '45'); assert.equal(p.notes.length, 2);
  p.pass(totalOf(steps) + 1); await settle(1);
  assert.deepEqual(p.said, [...steps.map((s, i) => `Step ${i + 1} of 10: ${s.name}. ${s.says}`), 'Done. Start your practice now. Go slowly at first.']);
  assert.equal(p.notes.length, 10 * 2 + 3); assert.equal(p.$('wu-over').hidden, false); assert.equal(p.$('wu-tools').hidden, true); assert.equal(p.text('wu-easy'), ''); assert.equal(p.doc.activeElement.id, 'wu-close'); assert.equal(p.held(), 0);
  assert.equal((main.match(/role="status"|aria-live/g) || []).length, 1, 'only one place speaks by itself'); assert.match(main, /id="wu-stage" aria-hidden="true"/);
  assert.deepEqual([...p.$('wu-over').querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')]), [['What to practice now', '/practice.html#pr-now'], ['For after practice', '#wu-after']]);
  p.$('wu-close').click(); assert.equal(p.dialog.open, false); p.$('wu-start').click(); assert.equal(p.text('wu-name'), 'March in place'); assert.equal(p.$('wu-over').hidden, true);
});
test('during a practice the focus at the end is on the way to the next step', async (t) => {
  const p = await page(t); p.$('wu-to-practice').setAttribute('data-next', ''); p.$('wu-start').click(); p.pass(LEAD + totalOf(steps) + 1); assert.equal(p.doc.activeElement.id, 'wu-to-practice');
});
test('“Once more” at the end begins again in the open view, with the same choice', async (t) => {
  const p = await page(t); p.choose('wu-short'); p.$('wu-start').click(); p.pass(LEAD + totalOf(steps) + 1); assert.equal(p.$('wu-over').hidden, false);
  let opened = 0; p.dialog.showModal = () => { opened++; }; const said = p.said.length; p.$('wu-more').click(); await settle(1);
  assert.equal(opened, 0, 'a view that is open cannot be opened again'); assert.equal(p.dialog.open, true); assert.equal(p.$('wu-over').hidden, true); assert.equal(p.$('wu-tools').hidden, false); assert.equal(p.doc.activeElement.id, 'wu-pause'); assert.equal(p.text('wu-clock'), '3'); assert.equal(p.held(), 1);
  p.pass(LEAD + .4); assert.equal(p.text('wu-count'), 'Step 1 of 6'); assert.equal(p.said.length, said + 1);
});
test('the second tap of a double tap and an Enter that is held down do not pause what has just begun', async (t) => {
  const p = await page(t), tap = (el) => { const e = p.env.event('click', { bubbles: true }); e.detail = 1; el.dispatchEvent(e); };
  p.$('wu-start').click(); p.pass(.2); tap(p.$('wu-words')); assert.equal(p.text('wu-pause'), 'Pause'); assert.equal(p.held(), 1);
  p.pass(.6); tap(p.$('wu-words')); assert.equal(p.text('wu-pause'), 'Go on', 'a tap on purpose does'); tap(p.$('wu-pause'));
  const held = p.env.event('keydown', { bubbles: true, cancelable: true, key: 'Enter' }); held.repeat = true; assert.equal(p.$('wu-pause').dispatchEvent(held), false);
  const once = p.env.event('keydown', { bubbles: true, cancelable: true, key: 'Enter' }); assert.equal(p.$('wu-pause').dispatchEvent(once), true);
  p.pass(1); p.$('wu-end').click(); assert.equal(p.dialog.open, false); let through = 0; p.doc.body.addEventListener('click', () => { through++; }); p.pass(.2); tap(p.$('wu-start')); assert.equal(through, 0, 'End twice presses nothing on the page'); assert.equal(p.dialog.open, false);
});
test('a press on Pause or anywhere on the view stops clock and screen lock; Next, Back and End work; after a sleep the right step is there', async (t) => {
  const p = await page(t); p.$('wu-start').click(); await settle(2); p.pass(LEAD + 5.1);
  p.$('wu-pause').click(); const at = p.text('wu-clock'); p.pass(20); await settle(1); assert.equal(p.text('wu-clock'), at); assert.equal(p.text('wu-pause'), 'Go on'); assert.equal(p.held(), 0);
  p.$('wu-words').click(); assert.equal(p.text('wu-pause'), 'Pause'); p.$('wu-words').click(); assert.equal(p.text('wu-pause'), 'Go on'); assert.equal(p.doc.activeElement.id, 'wu-pause'); p.$('wu-pause').click(); await settle(1);
  p.$('wu-skip').click(); assert.equal(p.text('wu-name'), 'Easy jog in place'); p.$('wu-back').click(); assert.equal(p.text('wu-name'), 'March in place');
  p.sleep(80); p.doc.dispatchEvent(p.env.event('visibilitychange')); assert.equal(p.text('wu-name'), 'Arm circles'); await settle(1); assert.equal(p.held(), 1); assert.ok(p.locks.length >= 3, 'asked for again');
  p.$('wu-end').click(); await settle(1); assert.equal(p.dialog.open, false); assert.equal(p.held(), 0); const said = p.said.length; p.pass(100); assert.equal(p.said.length, said);
});
test('the short form: six steps of 30 seconds, also in the list; the choice is kept and nothing else, and a browser that keeps nothing still works', async (t) => {
  const p = await page(t); p.choose('wu-short');
  const shown = () => p.doc.querySelectorAll('.wu-step').filter((s) => !s.hidden).map((s) => s.dataset.step);
  assert.deepEqual(shown(), steps.filter((s) => s.short).map((s) => s.id)); assert.ok(p.doc.querySelectorAll('.wu-step').filter((s) => !s.hidden).every((s) => s.querySelector('.wu-time').textContent === '30 seconds'));
  assert.match(p.text('wu-sum'), /^Six steps, three minutes/); assert.equal(localStorage.getItem('tkdflow.warmUp.v1'), 'short');
  p.$('wu-start').click(); p.pass(LEAD + 180.5); assert.equal(p.text('wu-name'), 'Done'); assert.equal(p.said.length, 7); p.$('wu-close').click();
  p.choose('wu-full'); assert.equal(shown().length, 10); assert.equal(p.doc.querySelector('.wu-time').textContent, '45 seconds'); assert.equal(localStorage.getItem('tkdflow.warmUp.v1'), 'full');
  assert.equal((read('js/pages/warm-up.js').match(/setItem\(/g) || []).length, 1);
});
test('a link can name the length, for a step of “Practice now”; the kept choice stays, and another word changes nothing', async (t) => {
  const full = await page(t, { stored: 'short', query: '?length=full' }); assert.equal(full.$('wu-short').checked, false); assert.match(full.text('wu-sum'), /^Ten/);
});
test('the short length can be named too', async (t) => { const p = await page(t, { query: '?length=short' }); assert.equal(p.$('wu-short').checked, true); });
test('a length that does not exist leaves the kept one', async (t) => { const p = await page(t, { stored: 'short', query: '?length=9' }); assert.equal(p.$('wu-short').checked, true); });
test('a practice without kicks: the step with the slow, low kicks is left out, the numbers stay true, and one press puts it back', async (t) => {
  const p = await page(t, { query: '?length=short&kicks=no' }), ids = () => p.doc.querySelectorAll('.wu-step').filter((s) => !s.hidden).map((s) => s.dataset.step), label = () => p.$('wu-full').nextElementSibling.textContent, time = () => p.doc.querySelectorAll('.wu-step').filter((s) => !s.hidden).reduce((sum, s) => sum + parseInt(s.querySelector('.wu-time').textContent, 10), 0);
  assert.deepEqual(ids(), ['march', 'arms', 'heels', 'knees', 'hips', 'bends']); assert.equal(time(), 180); assert.match(p.text('wu-sum'), /^Six steps, three minutes/); assert.equal(p.$('wu-no-kicks').hidden, false); assert.equal(label(), '6 minutes 9 steps');
  p.$('wu-start').click(); p.pass(LEAD + 180.5); assert.equal(p.text('wu-name'), 'Done'); assert.ok(!p.said.some((words) => /kick/i.test(words))); p.$('wu-close').click();
  p.choose('wu-full'); assert.deepEqual(ids(), steps.map((s) => s.id).filter((id) => id !== 'kicks')); assert.match(p.text('wu-sum'), /^Nine steps, about six minutes/); assert.ok(time() >= 330 && time() <= 390, String(time()));
  p.$('wu-with-kicks').click(); assert.equal(ids().length, 10); assert.match(p.text('wu-sum'), /^Ten steps/); assert.equal(label(), '6 minutes 10 steps'); assert.equal(p.$('wu-no-kicks').hidden, true); assert.equal(p.doc.activeElement, p.$('wu-steps-title'));
  assert.equal(localStorage.getItem('tkdflow.warmUp.v1'), 'full', 'only the length is kept');
  const usual = await page(t, { query: '?length=short' }); assert.equal(usual.$('wu-no-kicks').hidden, true); assert.ok(usual.doc.querySelectorAll('.wu-step').some((s) => !s.hidden && s.dataset.step === 'kicks'));
});
test('the kept choice is there again, and a refused storage does not stop the page', async (t) => {
  const p = await page(t, { stored: 'short' }); assert.equal(p.$('wu-short').checked, true); assert.match(p.text('wu-sum'), /^Six/);
});
test('storage refused: Start still works', async (t) => {
  const p = await page(t, { refuse: true }); p.choose('wu-short'); p.$('wu-start').click(); assert.equal(p.dialog.open, true); assert.equal(p.text('wu-next'), 'Next: Arm circles');
});

test('letters at 200 % on a small phone: the words get more of the window than usual, nothing is cut off, and the easier way is never larger than the sentence', async (t) => {
  const small = { width: 320, height: 568 }, rows = (letters) => styled(read('css/warm-up.css'), '.wu-run[open]', { ...small, letters })['grid-template-rows'], least = (letters) => px(/minmax\((max\([^)]*\)|\d+px), 1fr\)/.exec(rows(letters))[1], { ...small, letters });
  assert.equal(least(16), 160); assert.equal(least(32), 224, 'the picture gives up some of its height, down to 110 px'); assert.match(rows(32), /^auto minmax\(110px, 34%\)/);
  for (const [wide, high] of [[296, least(32)], [351, 150]]) {   // upright, and a narrow strip as on a phone held sideways
    const p = await page(t), box = p.$('wu-words'), ids = ['wu-name', 'wu-does', 'wu-easy']; for (const [key, value] of [['clientWidth', wide], ['clientHeight', high]]) Object.defineProperty(box, key, { configurable: true, get: () => value });
    const [, does, easy] = ids.map((id) => measured(p.$(id), wide, true)); globalThis.getComputedStyle = (el) => ({ fontSize: el.style.fontSize || '22px' }); p.$('wu-start').click(); p.$('wu-skip').click();
    for (const { id } of steps) {
      const said = `${wide} x ${high}, ${id}: ${does.wanted()} and ${easy.wanted()} px`; assert.ok(ids.reduce((sum, one) => sum + p.$(one).offsetHeight, 2 * 8) <= high, `${said}: nothing is cut off`);
      assert.ok(easy.wanted() <= does.wanted() && easy.wanted() >= 16, said); p.$('wu-skip').click();
    }
  }
});

/* The box between the clock and the buttons: on a phone, and on a computer or a TV of 1280 x 720. `least` is what the style sheet gives the easier way there. */
for (const [where, wide, high, least, large, sentence] of [['a phone', 378, 285, 16, 36, 26], ['a large screen', 740, 430, 22, 70, 48]]) test(`with reduced motion too, name, sentence and the easier way are as large as they fit on ${where}, at every step`, async (t) => {
  const p = await page(t), css = read('css/warm-up.css'), box = p.$('wu-words'), get = (key, value) => Object.defineProperty(box, key, { configurable: true, get: () => value });
  get('clientWidth', wide); get('clientHeight', high); assert.equal(p.$('wu-easy').parentNode, box, 'right under the sentence, and measured with it');
  const ids = ['wu-name', 'wu-does', 'wu-easy'], [name, does, easy] = ids.map((id) => measured(p.$(id), wide, changesAtOnce(css, `.${id}`)));
  globalThis.getComputedStyle = (el) => ({ fontSize: el.style.fontSize || `${least}px` });
  p.$('wu-start').click();
  for (let i = 0; i < steps.length; i++) {
    for (const one of [name, does, easy]) one.settle();   // the short transition is over; now what stands there is measured as it is
    const said = `${steps[i].id}: ${name.wanted()}, ${does.wanted()} and ${easy.wanted()} px`;
    assert.ok(ids.every((id) => p.$(id).scrollWidth <= wide) && ids.reduce((sum, id) => sum + p.$(id).offsetHeight, 2 * 8) <= high, `${said}: nothing is cut off`);
    assert.ok(name.wanted() > large && does.wanted() > sentence, `${said}: large`); assert.ok(easy.wanted() >= least && easy.wanted() >= does.wanted() / 2, `${said}: the easier way can be read from the mat`);
    if (!i) p.$('wu-skip').click();   // over 3-2-1
    p.$('wu-skip').click();
  }
});

/* ── a remote for slides, for a class ── */
const keyOf = (p) => (key, more = {}) => p.doc.activeElement.dispatchEvent(p.env.event('keydown', { bubbles: true, cancelable: true, key, target: p.doc.activeElement, ...more }));   // false: the page has used it
test('a remote goes to the next step and back while the steps run; the space bar goes on pausing, and before Start, at the end and with Ctrl the keys stay the browser’s', async (t) => {
  const p = await page(t), key = keyOf(p); p.$('wu-full').focus(); for (const one of ['PageDown', 'ArrowRight', '.', 'b']) assert.equal(key(one), true, `${one} before Start`); assert.equal(p.dialog.open, false); assert.equal(p.doc.querySelector('.dark-screen').hidden, true);
  p.$('wu-start').click(); p.pass(LEAD + 5); assert.equal(key('PageDown'), false); assert.equal(p.text('wu-name'), 'Easy jog in place'); assert.equal(p.text('wu-clock'), '30');
  assert.equal(key('PageDown', { repeat: true }), false); assert.equal(p.text('wu-name'), 'Easy jog in place', 'a key held down goes one step only');
  key('ArrowRight'); assert.equal(p.text('wu-name'), 'Arm circles'); key('PageUp'); assert.equal(p.text('wu-name'), 'Easy jog in place'); key('ArrowLeft'); assert.equal(p.text('wu-name'), 'March in place');
  for (const more of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) assert.equal(key('PageDown', more), true); assert.equal(p.text('wu-name'), 'March in place'); assert.equal(key(' '), true, 'the space bar is the button’s'); assert.equal(p.doc.activeElement.id, 'wu-pause');
  for (let i = 0; i < 10; i++) key('PageDown'); assert.equal(p.text('wu-name'), 'Done'); assert.equal(key('PageDown'), true); assert.equal(key('.'), true); assert.equal(p.doc.querySelector('.dark-screen').hidden, true);
  assert.match(plain(main), /Tap anywhere to pause\. A remote for slides goes to the next step and back, and its black key makes the screen dark\./);
});
test('the black key makes the view dark and stops the clock; any key or press makes it light, does nothing else, and the clock goes on', async (t) => {
  const p = await page(t), key = keyOf(p), sheet = p.doc.querySelector('.dark-screen'), dark = () => !sheet.hidden; assert.ok(p.dialog.contains(sheet), 'an open view lies above everything outside of it');
  p.$('wu-start').click(); p.pass(LEAD + 5.1); const at = p.text('wu-clock');
  for (const black of ['.', 'b', 'B']) {
    assert.equal(key(black), false); assert.ok(dark()); assert.match(sheet.textContent, /Press any key or the screen to go back/); key(black, { repeat: true }); key('Shift'); assert.ok(dark(), 'held a little too long'); p.pass(10); assert.equal(p.text('wu-clock'), at, 'the clock stands');
    assert.equal(key(black === '.' ? 'PageDown' : 'Escape'), false); assert.ok(!dark()); assert.equal(p.text('wu-name'), 'March in place'); assert.equal(p.dialog.open, true); assert.equal(p.text('wu-pause'), 'Pause', 'it goes on');
  }
  key('.'); sheet.click(); assert.ok(!dark()); assert.equal(p.text('wu-pause'), 'Pause', 'the press on the dark screen is no press on the view'); p.pass(1.2); assert.notEqual(p.text('wu-clock'), at);
  const tap = (el) => el.dispatchEvent(p.env.event('click', { bubbles: true, cancelable: true, detail: 1 })); key('.'); tap(sheet); tap(p.dialog); assert.equal(p.text('wu-pause'), 'Pause', 'nor is the second one of a double tap'); p.pass(.5); tap(p.dialog); assert.equal(p.text('wu-pause'), 'Go on', 'a later one is'); tap(p.dialog); assert.equal(p.text('wu-pause'), 'Pause');
  p.$('wu-pause').click(); key('.'); key('.'); assert.ok(!dark()); assert.equal(p.text('wu-pause'), 'Go on', 'what was paused before stays paused');
  p.$('wu-pause').click(); key('.'); p.dialog.close(); assert.ok(!dark()); p.$('wu-start').click(); assert.ok(!dark()); assert.equal(p.text('wu-pause'), 'Pause');
  const own = read('css/warm-up.css').replace(/\/\*[^]*?\*\//g, ''), lesson = read('css/lesson.css'), rule = (css) => css.match(/\n\.dark-screen \{[^}]*\}/)[0]; assert.equal(rule(own), rule(lesson), 'as in the lessons'); assert.match(own, /\.dark-screen\[hidden\] \{ display: none; \}/);
});

/* ── 3. the figure ── */
/** A stand-in for the view, as move-view.js behaves: a new move plays unless it is paused. It is made only when the test lets it come. */
function figure(t) {
  const seen = { playing: false, shown: null, resting: null, come: null }; let paused = false;
  globalThis.__view = () => ({ show(clip) { seen.shown = clip.id; seen.playing = !paused; }, play(on) { paused = !on; seen.playing = on; }, rest(on) { seen.resting = on; } });
  t.after(() => { delete globalThis.__view; });
  return seen;
}
const arrived = async (seen) => { for (let i = 0; i < 400 && !seen.shown; i++) await settle(1); assert.ok(seen.shown, 'the figure came'); };
test('Pause stops the figure and “Go on” moves her again; pressed before she has come, she comes standing still', async (t) => {
  const seen = figure(t), p = await page(t);
  p.$('wu-start').click(); assert.equal(seen.shown, null, 'still on her way'); p.$('wu-pause').click(); await arrived(seen);
  assert.equal(seen.shown, 'warm-up:march'); assert.equal(seen.playing, false, 'the clock stands, and so does she'); assert.equal(seen.resting, false);
  p.$('wu-skip').click(); assert.equal(seen.shown, 'warm-up:march', 'over 3-2-1'); p.$('wu-skip').click(); assert.equal(seen.shown, 'warm-up:jog'); assert.equal(seen.playing, false, 'the next step waits too');
  p.$('wu-pause').click(); assert.equal(seen.playing, true); p.$('wu-pause').click(); assert.equal(seen.playing, false);
});
test('a figure that comes in time moves at once; one that comes after the end is not drawn', async (t) => {
  const seen = figure(t), p = await page(t); p.$('wu-start').click(); await arrived(seen); assert.equal(seen.playing, true); assert.equal(seen.resting, false);
  const late = figure(t), q = await page(t); q.$('wu-start').click(); q.pass(LEAD + totalOf(steps) + 1); assert.equal(q.text('wu-name'), 'Done'); await arrived(late); assert.equal(late.resting, true);
});

const LEGS = ['left', 'right'], sole = (leg, z) => { const { fwd, up } = footAxes(leg); return leg.ankle.map((v, i) => v + fwd[i] * z - up[i] * BODY.ankleHeight); };
const samples = (name, n = 600) => { const clip = warmUpClip(name); return Array.from({ length: n + 1 }, (_, i) => clip.sample(clip.duration * i / n)); };
test('every step has a move that goes round without a cut, stands still where the picture was taken, and has its picture up to date', () => {
  assert.deepEqual(Object.keys(MOVES), steps.map((s) => s.id));
  for (const name of Object.keys(MOVES)) {
    const clip = warmUpClip(name), a = clip.sample(0), b = clip.sample(clip.duration - 1e-6), points = (p) => [p.pelvis, ...LEGS.flatMap((s) => [p.legs[s].knee, p.legs[s].ankle, p.arms[s].elbow, p.arms[s].wrist])];
    points(a).forEach((p, i) => assert.ok(Math.hypot(...p.map((v, k) => v - points(b)[i][k])) < .002, `${name}: no cut`));
    assert.equal(clip.time.length, Infinity); assert.equal(clip.time.at(Infinity), MOVES[name].still * MOVES[name].seconds); assert.ok(Math.abs(clip.time.at(clip.duration * 2.25) - clip.duration * .25) < 1e-9);
  }
  assert.deepEqual(problems(), [], 'run: node scripts/render-warm-up-stills.mjs, and look at the pictures');
});
test('no foot goes through the floor or slides on it, and no joint jumps', () => {
  for (const name of Object.keys(MOVES)) {
    const all = samples(name), dt = MOVES[name].seconds / 600;
    for (const side of LEGS) {
      let slid = 0;
      all.forEach((p, i) => {
        const ball = sole(p.legs[side], BODY.ballOffset); assert.ok(ball[1] > -.002 && sole(p.legs[side], -.05)[1] > -.002, `${name}: ${side} foot at ${i}`);
        if (!i) return;
        const was = sole(all[i - 1].legs[side], BODY.ballOffset); if (ball[1] < .003 && was[1] < .003) slid += Math.hypot(ball[0] - was[0], ball[2] - was[2]);
        for (const [now, then] of [[p.legs[side].knee, all[i - 1].legs[side].knee], [p.legs[side].ankle, all[i - 1].legs[side].ankle], [p.arms[side].wrist, all[i - 1].arms[side].wrist], [p.pelvis, all[i - 1].pelvis]]) assert.ok(Math.hypot(...now.map((v, k) => v - then[k])) / dt < 3, `${name}: ${side} at ${i}`);
      });
      assert.ok(slid < .006, `${name}: ${side} foot slides ${(slid * 100).toFixed(1)} cm`);
    }
  }
});
test('the moves are what the words say: a foot always stands, bends are small, swings and kicks stay low, a hand meets the other knee, the stance is a front stance', () => {
  const top = (name, of) => Math.max(...samples(name).map(of)), hip = (p) => p.pelvis[1] + BODY.hipOffset[1];
  for (const name of Object.keys(MOVES)) for (const p of samples(name, 200)) assert.ok(Math.min(...LEGS.map((s) => Math.min(sole(p.legs[s], SOLE_TIP)[1], sole(p.legs[s], -.05)[1]))) < .004, `${name}: never both feet in the air`);
  const heights = samples('bends').map((p) => p.pelvis[1]); assert.ok(Math.max(...heights) - Math.min(...heights) <= .101, 'ten centimeters, as the source has it');
  assert.ok(top('swings', (p) => Math.max(...LEGS.map((s) => p.legs[s].ankle[1])) - hip(p) * .5) < 0, 'below half the height of the hip');
  assert.ok(top('kicks', (p) => Math.max(...LEGS.map((s) => p.legs[s].ankle[1])) - hip(p) * .72) < 0); assert.ok(top('knees', (p) => Math.max(...LEGS.map((s) => p.legs[s].knee[1])) - hip(p)) < .01);
  for (const side of LEGS) assert.ok(Math.min(...samples('knees').map((p) => Math.hypot(...p.legs[side].knee.map((v, k) => v - p.arms[side === 'left' ? 'right' : 'left'].wrist[k])))) < .16, 'the opposite hand');
  const long = Math.max(...samples('stances').map((p) => Math.abs(p.legs.left.ankle[2] - p.legs.right.ankle[2]))); assert.ok(long > .7 && long < .95);
});
test('the figure is asked for at Start only, with reduced motion she stands, and without her the picture stays', () => {
  const js = read('js/pages/warm-up.js');
  assert.doesNotMatch(js.match(/^import .*$/gm).join('\n'), /animation/); assert.match(js, /await Promise\.all\(\[import\('\.\.\/animation\/move-view\.js'\), import\('\.\.\/animation\/warm-up-moves\.js'\)\]\)/);
  assert.match(js, /const moveOn = \(on\) => \{ if \(!calm\(\)\) view\?\.play\(on\); \};/); assert.match(js, /onError: noFigure/); assert.match(js, /function noFigure\(\) \{[^}]*\$\('wu-still'\)\.hidden = false; \}/);
});

/* ── 6. on paper, and without JavaScript ── */
test('on paper: steps, stretches, when to stop and the address, on one sheet; no buttons, clock or sources', () => {
  assert.match(html, /<link rel="stylesheet" href="\/css\/warm-up-print\.css">/); assert.match(html, /<body data-page="practice" data-paper="own">/);
  const css = read('css/warm-up-print.css'), gone = /\n  (\.navbar[^{]+)\{ display: none !important; \}/.exec(css)[1];
  for (const name of ['.navbar', '.footer', '.wu-go', '.wu-run', '.wu-paper-tools', '#wu-sources']) assert.ok(gone.includes(name), name);
  for (const name of ['.wu-care', '#wu-after', '.wu-list', '.wu-address']) assert.ok(!gone.includes(name) && css.includes(name), name);
  assert.match(css, /\.wu-list \{ grid-template-columns: repeat\(2,/); assert.match(css, /break-inside: avoid/); assert.match(css, /\.wu-address \{ display: block;/);
  assert.match(main, /<p class="wu-address">https:\/\/tkdflow\.com\/warm-up\.html<\/p>/);
  assert.doesNotMatch(main, /loading="lazy"/, 'Safari prints a picture only if it has come already');
});
test('without JavaScript the routine is there as text, the page says so, and nothing is offered that does not work', () => {
  const note = /<noscript>([^]*?)<\/noscript>/.exec(main)[1]; assert.match(note, /css\/warm-up-noscript\.css/); assert.match(note, /JavaScript, which is off in this browser/); assert.doesNotMatch(note, /style=/);
  assert.match(read('css/warm-up-noscript.css'), /\.wu-choice, #wu-about, \.wu-wait, \.wu-paper-tools \{ display: none; \}/); assert.match(main, /id="wu-start" disabled>/);
  assert.match(read('js/load-check.js'), /#wu-go/, 'a lost script is told');
});
test('the view: large targets, visible focus, whole words, a phone on its side, contrast themes', () => {
  const css = read('css/warm-up.css');
  assert.match(css, /\.wu-button \{[^}]*min-height: 52px;/); assert.match(css, /\.wu-end \{[^}]*min-height: 44px; \}/); assert.match(css, /\.wu-run :focus-visible \{ outline: 3px solid var\(--gold\)/);
  assert.match(css, /@media \(orientation: landscape\) and \(max-height: 560px\)/); assert.match(css, /@media \(forced-colors: active\)/); assert.doesNotMatch(css, /:has\(|dvh|svh/);
});

/* ── 7. the ways to it ── */
test('where the site says “warm up”, it leads here; and the search finds the page for what people type', () => {
  const own = (file) => { const page = read(file); return page.includes('<main') ? page.slice(page.indexOf('<main'), page.indexOf('</main>')) : page; };   // the footer has the link on every page
  for (const file of ['practice-plan.html', 'belt-test.html', 'first-class.html', 'start-here.html', 'first-tournament.html', 'practice.html', 'layout/footer.html']) assert.match(own(file), /href="\/warm-up\.html"/, file);
  assert.match(main, /id="wu-start"[^>]*>Start<\/button>\s*<p class="wu-wall"><a href="#wu-print">Print it for the wall<\/a><\/p>/, 'the first screen leads to the button far below');
  assert.match(read('practice.html'), /<h2 id="pr-class">For a class<\/h2>\s*<ul>\s*<li><a href="\/warm-up\.html">Warm up together, with a clock, or print it for the wall<\/a>/); assert.ok(JSON.parse(read('data/community.json')).posts.some((p) => p.url === 'warm-up.html'));
  const site = prepareSite(JSON.parse(read('data/search-index.json')));
  for (const q of ['warm up', 'stretching', 'warming up', 'cool down']) assert.match(searchSite(site, q).groups.flatMap((g) => g.items).slice(0, 2).map((i) => i.href).join(' '), /\/warm-up\.html/, q);
});
