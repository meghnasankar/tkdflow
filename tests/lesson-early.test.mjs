/* How a lesson starts: what it asks for first, what it gets ready while the 3D library is on its way, when the sound is loaded, and
   what is left when the library does not arrive. The real player runs in the small DOM; only the WebGL view is replaced. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { register } from 'node:module';
import { installDom, settle } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { createFormMotion } from '../js/animation/form-motion.js';
import { framingPoints, framingInSlices, fitDistance } from '../js/animation/camera-rig.js';
import { MEDIA } from '../js/animation/media.js';
import { loadJSON, earlyFetch } from '../js/lib/data.js';
import { namesFile } from '../js/lib/move-names.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const LESSONS = JSON.parse(read('data/forms.json')).map((f) => f.lessonUrl), VIEW = 'js/animation/lesson-view.js';
const early = (html) => html.match(/<script defer src="\/js\/load-check\.js" data-early="([^"]+)"><\/script>/)?.[1].split(' ') ?? [];
/** Every file a module needs before it can run (what it imports, and what that imports). */
function needs(start) {
  const seen = new Set();
  (function walk(p) {
    if (seen.has(p)) return; seen.add(p);
    for (const [, from, bare] of read(p).matchAll(/(?:^|[;\n])\s*(?:import|export)\s[^'"();]*?from\s*['"]([^'"]+)['"]|(?:^|[;\n])\s*import\s*['"]([^'"]+)['"]/g)) walk(new URL(from ?? bare, `file:///${p}`).pathname.slice(1));
  })(start);
  return seen;
}

test('each of the 23 lessons names what it is going to load, and nothing else', () => {
  const library = needs(VIEW); assert.ok(library.has('vendor/three/three.core.js'), 'the 3D library is part of the view');
  for (const file of LESSONS) {
    const id = file.replace('.html', ''), html = read(file), names = early(html).map((n) => n.slice(1)), own = needs(html.match(/<script type="module" src="\/(js\/pages\/[^"]+)"/)[1]);
    for (const name of names) assert.ok(existsSync(new URL(`../${name}`, import.meta.url)), `${file}: ${name}`);
    const koreanNames = namesFile(JSON.parse(read('data/forms.json')).find((f) => f.id === id).category);
    const data = [...(id === 'taegeuk-1' ? [] : [`data/lessons/${id}.json`]), ...(koreanNames ? [koreanNames.slice(1)] : []), `data/narration/${id}.json`, MEDIA.avatar.json.slice(1), MEDIA.avatar.bin.slice(1)];
    assert.deepEqual(names.filter((n) => !n.endsWith('.js')), data, file);
    const modules = names.filter((n) => n.endsWith('.js'));
    for (const name of modules) assert.ok(library.has(name) && !own.has(name), `${file}: ${name} belongs to the view alone`);
    for (const name of library) if (!own.has(name) && read(name).length > 5000) assert.ok(modules.includes(name), `${file}: ${name} is large and would be asked for late`);
    assert.ok(!own.has('vendor/three/three.module.js') && !own.has(VIEW), `${file}: the page does not wait for the 3D library`);
  }
});

test('load-check asks for the data once and keeps the answers for the script; a file that did not arrive is asked for again', async () => {
  const env = installDom({ url: 'https://tkdflow.com/koryo.html' }), web = globalThis.fetch, asked = [];
  const answers = { '/data/a.json': ['{"a":1}'], '/data/lost.json': [null, '{"b":2}'], '/data/busy.json': ['503', '{"c":3}'], '/assets/b.bin': ['bytes'] };
  globalThis.fetch = async (url) => { asked.push(url); const next = answers[url].shift(); if (next === null) throw new TypeError('Failed to fetch'); return next === '503' ? new Response('', { status: 503 }) : new Response(next); };
  try {
    env.doc.currentScript = { dataset: { early: '/data/a.json /data/lost.json /data/busy.json /assets/b.bin /vendor/c.js' } };
    new Function('addEventListener', 'document', 'window', 'fetch', read('js/load-check.js'))(() => {}, env.doc, globalThis, globalThis.fetch);
    assert.deepEqual(env.doc.head.children.filter((c) => c.tagName === 'LINK').map((l) => [l.rel, l.href.replace('https://tkdflow.com', '')]), [['modulepreload', '/vendor/c.js']]);
    assert.deepEqual(asked, ['/data/a.json', '/data/lost.json', '/data/busy.json', '/assets/b.bin']);
    assert.deepEqual(await loadJSON('/data/a.json'), { a: 1 }); assert.equal(await (await earlyFetch('/assets/b.bin')).text(), 'bytes');
    assert.equal(asked.length, 4, 'both were there already');
    assert.deepEqual(await loadJSON('/data/lost.json'), { b: 2 }); assert.deepEqual(await loadJSON('/data/busy.json'), { c: 3 }); assert.equal(asked.length, 6);
    answers['/data/a.json'].push('{"a":4}'); assert.deepEqual(await loadJSON('/data/a.json'), { a: 4 }, 'an answer is used once');
  } finally { globalThis.fetch = web; delete globalThis.earlyFiles; env.restore(); }
});

test('an early request that never answers does not make the page wait longer than its own limit', async () => {
  globalThis.earlyFiles = new Map([['/data/a.json', new Promise(() => {})]]);
  try { await assert.rejects(loadJSON('/data/a.json', { timeoutMs: 40 }), (e) => e.kind === 'timeout'); assert.equal(globalThis.earlyFiles.size, 0, 'the next attempt asks by itself'); }
  finally { delete globalThis.earlyFiles; }
});

test('the framing worked out in slices is the same, and the page gets a turn in between', async () => {
  for (const id of ['chon-ji', 'koryo']) {
    const motion = createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))), whole = framingPoints(motion.poseAtTime, motion.DURATION);
    let clock = 0, turns = 0;
    const sliced = await framingInSlices(motion.poseAtTime, motion.DURATION, { slice: 30, now: () => (clock += 7), pause: async () => { turns++; } });
    assert.deepEqual(sliced, whole, id); assert.ok(turns > 100, `${id}: ${turns} turns`);
    for (const aspect of [.6, 1, 1.8]) assert.equal(fitDistance(sliced.whole, aspect), fitDistance(whole.whole, aspect));
  }
});

/* ── the real player with a view that comes late, or not at all ── */
register(`data:text/javascript,${encodeURIComponent(`let n=0;export async function resolve(s,c,next){
 const fake=code=>({url:'data:text/javascript,'+encodeURIComponent(code+'//'+n++),shortCircuit:true});
 if(/animation\\/lesson-view\\.js$/.test(s))return fake('const t=globalThis.__early;await t.library;export function createLessonView(canvas,opts){if(t.broken)throw new Error("broken");t.opts=opts;return {draw(){t.draws++;},camera:null,get ready(){return false;},destroy(){}};}');
 if(/lib\\/(learning-ui|lesson-help-ui)\\.js$/.test(s))return fake('export function mountLessonLearning(o){globalThis.__early.player=o.player;} export function mountLessonHelp(){}');
 return next(s,c);}`)}`);
const koryo = createFormMotion(JSON.parse(read('data/lessons/koryo.json')));
async function lesson({ broken = false, before = () => {} } = {}) {
  const env = installDom({ url: 'https://tkdflow.com/koryo.html' }), html = read('koryo.html'); parseInto(env.doc, env.doc.body, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
  const web = globalThis.fetch; globalThis.fetch = async (url) => ({ ok: true, status: 200, text: async () => read(String(url).slice(1)) });
  Object.assign(globalThis, { requestAnimationFrame: (fn) => setTimeout(() => fn(performance.now()), 4), cancelAnimationFrame: clearTimeout, HTMLButtonElement: globalThis.HTMLElement, scrollY: 0, scrollTo() {} }); env.win.scrollTo = () => {};
  const $ = (i) => env.doc.getElementById(i), loads = [];
  for (const name of ['lesson-audio', 'lesson-effects']) Object.assign($(name), { readyState: 0, paused: true, muted: false, load() { loads.push(name); }, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } });
  let arrive, lose; const t = globalThis.__early = { broken, draws: 0, opts: null, library: new Promise((yes, no) => { arrive = yes; lose = no; }) }; t.library.catch(() => {});
  before($);
  const { mountLesson } = await import(`../js/pages/lesson-player.js?early=${Math.random()}`);
  await mountLesson({ POSES: koryo.POSES, LESSON: koryo.LESSON, MOTION: koryo });
  return { env, t, $, loads, arrive, lose, click: (el) => el.dispatchEvent(env.event('click', { bubbles: true })), wait: async (ok) => { for (let i = 0; i < 600 && !ok(); i++) await new Promise((r) => setTimeout(r, 5)); return Boolean(ok()); },
    /* The page waits before it goes back to the view: 350 ms, and 1.5 s after a button that is pressed several times in a row. That clock must not ring after the page of the test is gone. */
    async stop(clock = 360) { await new Promise((r) => setTimeout(r, clock)); await settle(2); globalThis.fetch = web; env.restore(); } };
}

test('while the 3D library is on its way the poses can be read and chosen; the sound waits for the performer', async () => {
  const p = await lesson();
  try {
    assert.ok(p.t.opts === null, 'no view yet'); assert.equal(p.env.doc.querySelectorAll('.move-row').length, koryo.POSES.length);
    // The counter gives one number, that of the movement; the ready position has none, at the start and at the end.
    const line = () => p.$('move-counter').textContent.split(' · ')[0], said = () => p.$('lesson-progress').getAttribute('aria-valuetext');
    assert.equal(line(), 'Ready'); assert.equal(p.$('pose-link').textContent, 'Link to the ready position');
    p.click(p.$('btn-last')); assert.equal(line(), 'End');
    p.click(p.env.doc.querySelectorAll('.move-row')[18]); assert.equal(line(), 'Movement 11 of 30 (kick)'); assert.match(said(), /movement 11 \(kick\)/); assert.doesNotMatch(said(), /pose \d/);
    assert.equal(p.$('pose-link').textContent, 'Link to movement 11 (kick)'); assert.ok(p.$('pose-link').getAttribute('href').endsWith('?pose=19#player'), 'the address keeps the pose');
    p.click(p.env.doc.querySelectorAll('.move-row')[0]);
    p.click(p.$('btn-next')); assert.match(p.$('move-counter').textContent, /^Movement 1 of 30\b/); assert.equal(p.$('move-name').textContent.startsWith(koryo.POSES[1].name), true);
    assert.equal(p.$('btn-play').disabled, true); assert.deepEqual(p.loads, []); assert.ok(!p.$('lesson-audio').src);
    p.arrive(); assert.equal(await p.wait(() => p.t.opts), true);
    assert.ok(p.t.opts.framing.whole.points.length > 100, 'the framing was ready before the view'); assert.deepEqual(p.loads, [], 'the library alone starts no sound');
    p.t.opts.onReady(); assert.deepEqual(p.loads, ['lesson-audio']); assert.equal(p.$('btn-play').disabled, false); assert.equal(p.$('character-loading').hidden, true);
    p.t.opts.onReady(); assert.equal(p.loads.length, 1, 'once');
  } finally { await p.stop(); }
});

test('the effects are fetched when the form plays, and not at all while they are off', async () => {
  const p = await lesson();
  try {
    p.arrive(); assert.equal(await p.wait(() => p.t.opts), true); p.t.opts.onReady(); p.click(p.$('btn-next')); p.click(p.$('frame-next')); p.click(p.$('effects-toggle'));
    p.click(p.$('btn-play')); assert.deepEqual(p.loads, ['lesson-audio'], 'off, and only the voice was asked for');
    p.click(p.$('effects-toggle')); assert.deepEqual(p.loads, ['lesson-audio', 'lesson-effects']); assert.match(p.$('lesson-effects').src, /koryo-effects/);
    p.click(p.$('btn-play')); p.click(p.$('btn-play')); assert.equal(p.loads.length, 2, 'once'); p.click(p.$('btn-play'));
  } finally { await p.stop(1520); }
});

test('a speed that was chosen before the script had arrived is used', async () => {
  for (const speed of ['0.25', '1']) {
    const p = await lesson({ before: ($) => { for (const o of $('speed').options) o.defaultSelected = o.value === '1'; $('speed').value = speed; } });
    try { assert.equal(p.t.player.rate, Number(speed)); assert.equal(p.$('speed').value, speed); } finally { await p.stop(); }
  }
});

test('back on a lesson that was left while its sound was on the way: the sound is asked for again, and only then', async () => {
  const p = await lesson(), back = (persisted) => p.env.win.dispatchEvent(p.env.event('pageshow', { persisted }));
  try {
    back(true); assert.deepEqual(p.loads, [], 'no sound was asked for yet');
    p.arrive(); assert.equal(await p.wait(() => p.t.opts), true); p.t.opts.onReady(); p.loads.length = 0;
    back(false); assert.deepEqual(p.loads, []);
    p.click(p.$('btn-play')); p.click(p.$('btn-play')); p.loads.length = 0;
    p.$('lesson-effects').readyState = 4; back(true); assert.deepEqual(p.loads, ['lesson-audio'], 'the effects had arrived');
  } finally { await p.stop(); }
});

test('without the 3D library the page says so, and the voice and the captions still play', async () => {
  const p = await lesson();
  try {
    p.lose(new Error('Failed to fetch dynamically imported module')); assert.equal(await p.wait(() => !p.$('btn-play').disabled), true);
    assert.match(p.$('character-loading').textContent, /The performer did not download\. You can still read every movement below\./); assert.match(p.$('character-loading').textContent, /Reload the page/);
    assert.equal(p.$('lesson-canvas').hidden, true); assert.deepEqual(p.loads, ['lesson-audio']); assert.equal(p.$('lesson-start').hidden, true);
  } finally { await p.stop(); }
});

test('a view that cannot be made leaves the words for a browser without 3D, not a page that loads for good', async () => {
  const p = await lesson({ broken: true });
  try {
    p.arrive(); assert.equal(await p.wait(() => !p.$('btn-play').disabled), true);
    assert.equal(p.$('character-loading').hidden, true); assert.equal(p.$('lesson-fallback').hidden, false);
  } finally { await p.stop(); }
});
