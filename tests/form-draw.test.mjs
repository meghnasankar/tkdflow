/* Draw a form: the official lists, an even draw, the address, and the page. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom, settle } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { FIRST_LIST, OWN, addressOf, drawForms, drawsProblem, formsById, formsUpTo, inWords, listForBelt, listOf, progressWords, randomBelow, readAddress, readShown, sameIn } from '../js/lib/form-draw.js';
import { STORAGE_KEY } from '../js/lib/school-planner.js';
import { titleOf } from '../js/lib/form-name.js';
import { BELTS } from '../js/lib/belt-list.js';
import { prepareSite, searchSite } from '../js/lib/site-search.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), json = (p) => JSON.parse(read(p));
const data = json('data/form-draws.json'), lessons = json('data/forms.json'), ids = lessons.map((f) => f.id), names = formsById(lessons, data);
const page = read('form-draw.html'), guide = read('first-tournament.html');
const group = (id) => data.groups.find((g) => g.id === id), lists = data.groups.flatMap((g) => g.lists.map((l) => listOf(data, { list: l.id })));
const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([,.;:])/g, '$1').trim();

/** The same "random" numbers in every run, so that a test of chance never fails by chance. */
function seeded(seed = 1) {
  let a = seed;
  return { getRandomValues(box) { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; box[0] = (t ^ (t >>> 14)) >>> 0; return box; } };
}

/* Typed from the rules a second time, not copied from the data. T = Taegeuk; the names in the order of the Kukkiwon. */
const T = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => `taegeuk-${a + i}`), BLACK = ['koryo', 'keumgang', 'taebaek', 'pyongwon', 'sipjin', 'jitae', 'chonkwon', 'hansu', 'ilyeo'], B = (n) => BLACK.slice(0, n);
const COLOR = { yellow: T(1, 2), green: T(1, 4), blue: T(3, 6), red: T(4, 8) };
const AGE = { '12-14': [...T(4, 8), ...B(3)], '15-17': [...T(5, 8), ...B(4)], '18-40': [...T(7, 8), ...B(6)], '41-50': ['taegeuk-8', ...B(7)], 51: B(8) };
const RULES = {
  usatkd: { ...COLOR, '6-11': [...T(4, 8), ...B(2)], ...AGE },   // Art. 8.1 and 8.2, pp. 16–17
  aau: { ...COLOR, '6-11': [...T(4, 8), ...B(2)], ...AGE },      // Ch. 6, Art. 3.3, p. 95
  wt: AGE,                                                       // Art. 8, pp. 14–15
};
// Table 3, p. 23: what one form is drawn from, and the one that everyone shows.
const TEST = { '1-poom': [T(1, 8)], '1-dan': [T(1, 7), 'taegeuk-8'], 2: [T(1, 8), 'koryo'], 3: [[...T(1, 8), ...B(1)], 'keumgang'], 4: [[...T(1, 8), ...B(2)], 'taebaek'], 5: [[...T(1, 8), ...B(3)], 'pyongwon'],
  6: [BLACK.slice(2, 5), 'jitae'], 7: [BLACK.slice(3, 6), 'chonkwon'], 8: [BLACK.slice(4, 7), 'hansu'], 9: [BLACK.slice(5, 8), 'ilyeo'] };

test('every list is the one in the rules, with its document and its place there', () => {
  for (const [id, want] of Object.entries(RULES)) assert.deepEqual(Object.fromEntries(group(id).lists.map((l) => [l.id.slice(id.length + 1), [...l.from].sort()])), Object.fromEntries(Object.entries(want).map(([k, v]) => [k, [...v].sort()])), id);
  assert.deepEqual(Object.fromEntries(group('kukkiwon').lists.map((l) => [l.id.slice(9), l.always ? [l.from, l.always] : [l.from]])), TEST);
  assert.deepEqual(group('usatkd').counts.concat(group('aau').counts), [2, 1, 2, 1], 'one or two forms a round'); assert.deepEqual(group('wt').counts, [2], 'always two');
  assert.deepEqual(group('kukkiwon').lists.map((l) => listOf(data, { list: l.id }).counts[0]), [2, 1, 1, 1, 1, 1, 1, 1, 1, 1], 'both are drawn only for the 1st poom');
  for (const g of data.groups) { assert.match(g.source.url, /^https:\/\//); assert.match(g.source.place, /Art\. .*p/); assert.ok(g.source.edition && g.rule.endsWith('.'), g.id); }
  for (const l of lists) { assert.equal(new Set(l.from).size, l.from.length, l.id); assert.ok([...l.from, l.always].filter(Boolean).every((id) => names.has(id)), l.id); assert.ok(!l.from.includes(l.always), `${l.id}: the form that is always shown is not drawn as well`); }
  assert.deepEqual(Object.keys(data.noLesson).filter((id) => ids.includes(id)), [], 'a form with a lesson leaves the list of those without');
  assert.equal(drawsProblem(data), null); for (const bad of [null, {}, { version: 1, groups: [], noLesson: {} }, { version: 1, noLesson: {}, groups: [{ id: 'x', name: 'x', counts: [1], lists: [{ id: 'y', name: 'y', from: [] }] }] }]) assert.ok(drawsProblem(bad));
});

const section = (id) => page.slice(page.indexOf(`aria-labelledby="fd-${id}"`), page.indexOf('</section>', page.indexOf(`aria-labelledby="fd-${id}"`)));
const rows = (html) => [...html.matchAll(/<tr><th scope="row">([\s\S]*?)<\/tr>/g)].map(([, row]) => row.split(/<\/t[hd]>/).map(plain).filter(Boolean));

test('without JavaScript the page has every list as text, the same as the draw uses, with rule and source', () => {
  const row = (l) => [[l.name.replace(/^Black belt, a/, 'A'), l.note].filter(Boolean).join(' '), inWords(l.from, names)];
  for (const id of ['usatkd', 'wt']) assert.deepEqual(rows(section(id)).map(([a, b]) => [a.replace(/^Black belt, a/, 'A'), b]), group(id).lists.map(row), id);
  assert.deepEqual(rows(section('kukkiwon')), group('kukkiwon').lists.map((l) => (l.always ? [...row(l), titleOf(names.get(l.always))] : [row(l)[0], `${row(l)[1]}: two are drawn`, 'None'])));
  assert.match(plain(section('aau')), /The lists are the same as those of USA Taekwondo above/); assert.deepEqual(group('aau').lists.map((l) => l.from), group('usatkd').lists.map((l) => l.from));
  assert.match(plain(section('aau')), /no line for black belts of ages 8–9/);
  for (const g of data.groups) { const text = plain(section(g.id)); for (const part of [g.rule, g.source.title, g.source.edition, g.source.place]) assert.ok(text.includes(part), `${g.id}: ${part}`); assert.ok(section(g.id).includes(`href="${g.source.url.replace(/&/g, '&amp;')}"`), g.id); }
  assert.match(page, /<noscript><p[^>]*>The draw needs JavaScript/); assert.match(page, /December 24, 2026/); assert.equal(data.checked, '2026-12-24');
  assert.match(read('css/form-draw.css'), /@media \(scripting: enabled\) \{ \.fd-room \{ min-height/, 'no empty room without scripts');
  assert.match(plain(section('others')), /ITF: patterns are drawn at tournaments too[\s\S]*ATA: nothing is drawn/);
});

test('what the page says about real events agrees with the rules on it', () => {
  // Cut-off events leave out earlier forms (USATKD Art. 7, 1.2.7 and 1.2.9; AAU Ch. 6, Art. 4.2), so "drawn anew each time" is not true for every event.
  assert.match(group('usatkd').rule, /the forms of the round before are left out/); assert.match(group('aau').rule, /no form comes twice/);
  assert.match(group('aau').rule, /the semifinal and the final always have two forms/, 'AAU handbook, p. 96: 1 or 2 forms, then 2 and 2');
  const fair = plain(page.slice(page.indexOf('id="fd-fair"'), page.indexOf('</main>'))), note = plain(page.match(/id="fd-practice-note">([^<]*)/)[1]);
  assert.doesNotMatch(fair, /every draw is new, as at a real event/); assert.match(fair, /some leave out the forms of earlier rounds/);
  assert.doesNotMatch(note, /real draw does not/); assert.match(note, /own rules/);
});

test('the tournament guide shows the same lists, and leads here where it says that forms are drawn', () => {
  const at = guide.indexOf('id="ft-belt-forms"'), belts = guide.slice(at, guide.indexOf('</section>', at)), [color, age] = belts.split('ft-ages');
  const shown = [...color.matchAll(/class="belt belt-(\w+)">([\s\S]*?)<\/tr>/g)].map(([, belt, row]) => [`usatkd-${belt}`, [...row.matchAll(/href="\/([\w-]+)\.html"/g)].map((m) => m[1])]);
  assert.deepEqual(shown, group('usatkd').lists.slice(0, 4).map((l) => [l.id, l.from]));
  assert.deepEqual([...age.matchAll(/<th scope="row">(\d+)–(\d+)<\/th><td>([\s\S]*?)<\/td>/g)].map(([, a, b, cell]) => [`usatkd-${a}-${b}`, plain(cell)]), group('usatkd').lists.slice(4, 7).map((l) => [l.id, inWords(l.from, names)]));
  assert.match(age, /<th scope="row">Adults<\/th><td>[^<]*<a href="\/form-draw\.html#fd-usatkd">/);
  assert.match(belts, /are drawn from your list[\s\S]{0,700}<a href="\/form-draw\.html">Practice the draw<\/a>/);
});

test('20,000 draws of each list: every form comes up equally often, and two in one draw are never the same', () => {
  for (const practice of [false, true]) for (const list of [...lists, { ...listOf(data, { list: OWN, forms: ids }), counts: [1, 2] }]) for (const count of list.counts) {
    const source = seeded(7), below = (n) => randomBelow(n, source), times = new Map(list.from.map((id) => [id, 0])), N = 20000;
    let had = [], last = [];
    for (let i = 0; i < N; i++) {
      const next = drawForms(list.from, count, { practice, had, last, below });
      assert.equal(next.drawn.length, count); assert.equal(new Set(next.drawn).size, count, `${list.id}: two different forms`);
      for (const id of next.drawn) times.set(id, times.get(id) + 1);
      had = next.had; last = next.drawn;
    }
    // Five standard deviations: a fair draw is outside once in more than a million, a form that is favored by 5 % always.
    const p = count / list.from.length, far = 5 * Math.sqrt(N * p * (1 - p)) + 1;
    for (const [id, n] of times) assert.ok(Math.abs(n - N * p) <= far, `${list.id}, ${count}, ${practice ? 'practice' : 'real'}: ${id} ${n} times, not about ${Math.round(N * p)}`);
  }
});

test('the numbers come from the browser’s own source, and those that would favor small ones are thrown away', () => {
  const given = [2 ** 32 - 1, 2 ** 32 - 2, 13], source = { getRandomValues: (box) => { box[0] = given.shift(); } };
  assert.equal(randomBelow(10, source), 3, '4294967295 and 4294967294 are beyond the last full ten'); assert.equal(given.length, 0);
  const seen = new Set(Array.from({ length: 500 }, () => randomBelow(5))); assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4]);
  assert.doesNotMatch(read('js/lib/form-draw.js') + read('js/pages/form-draw.js'), /Math\.random/);
});

test('practice goes through the whole list before a form comes again; without it, a form may repeat', () => {
  for (const [from, count] of [[T(1, 8), 1], [T(1, 8), 2], [T(1, 7), 2], [T(1, 3), 2], [T(1, 2), 1]]) {
    const source = seeded(3), below = (n) => randomBelow(n, source); let had = [], last = [], row = [];
    for (let i = 0; i < 400; i++) {
      const next = drawForms(from, count, { practice: true, had, last, below }); row.push(...next.drawn);
      if (from.length > count * 2) assert.ok(!next.drawn.some((id) => last.includes(id)), `${from.length} forms, ${count}: not one of the two on the screen`);
      had = next.had; last = next.drawn;
    }
    for (let i = 0; i + from.length <= row.length; i += from.length) assert.equal(new Set(row.slice(i, i + from.length)).size, from.length, `${from.length} forms, ${count} a draw: once through the list`);
  }
  const source = seeded(5), real = Array.from({ length: 200 }, () => drawForms(T(1, 4), 1, { had: T(1, 4), last: ['taegeuk-1'], below: (n) => randomBelow(n, source) }).drawn[0]);
  assert.ok(real.some((id, i) => id === real[i - 1]));
  assert.deepEqual(drawForms(['koryo'], 2, { practice: true, had: ['koryo'], last: ['koryo'] }).drawn, ['koryo'], 'one form on the list gives one');
  assert.equal(progressWords(T(1, 8), T(1, 2), 1), 'Still to come from this list: 6 of 8.'); assert.match(progressWords(T(1, 8), T(1, 8), 1), /^All 8 forms/); assert.equal(progressWords(['koryo'], [], 1), 'This list has only one form.');
});

test('the address: written, read back the same, and harmless when it is old or made up', () => {
  const all = lists.flatMap((l) => l.counts.flatMap((count) => [true, false].map((practice) => ({ list: l.id, forms: [], count, practice }))));
  for (const choice of [...all, { list: OWN, forms: ['taegeuk-3', 'koryo', 'chon-ji'], count: 2, practice: false }, { list: OWN, forms: [], count: 1, practice: true }, { list: OWN, forms: ids, count: 1, practice: true }]) assert.deepEqual(readAddress(addressOf(choice, data), data, ids), choice);
  assert.equal(addressOf({ list: 'wt-51', forms: [], count: 2, practice: true }, data), '?list=wt-51'); assert.equal(addressOf({ list: OWN, forms: ['koryo', 'jitae'], count: 2, practice: true }, data), '?list=own&forms=koryo.jitae&n=2');
  const usual = { list: FIRST_LIST, forms: [], count: 2, practice: true };
  for (const bad of ['', '?', '?list=', '?list=constructor', '?list=__proto__&forms=koryo', '?list=<img src=x>', '?n=99', '?n=-1', '?n=NaN', '?list=usatkd', '?draw=maybe', '?list=%E0%A4%A']) assert.deepEqual(readAddress(bad, data, ids), usual, bad);
  assert.deepEqual(readAddress(`?list=own&forms=koryo.koryo.nothing.<b>.hansu..taegeuk-1${'.x'.repeat(5000)}&n=3`, data, ids), { list: OWN, forms: ['taegeuk-1', 'koryo'], count: 1, practice: true });
  assert.equal(sameIn(group('aau'), 'usatkd-15-17'), 'aau-15-17'); assert.equal(sameIn(group('wt'), 'usatkd-yellow'), 'wt-12-14'); assert.equal(sameIn(group('kukkiwon'), OWN), 'kukkiwon-1-poom');
  const list = listOf(data, { list: 'kukkiwon-3' });
  assert.deepEqual(readShown({ drawn: ['koryo'], had: ['koryo', 'x'], times: 4 }, list), { drawn: ['koryo'], had: ['koryo'], always: 'keumgang', times: 4 });
  for (const bad of [null, 5, {}, { drawn: 'koryo' }, { drawn: [] }, { drawn: ['hansu'] }, { drawn: ['koryo', 'koryo'] }, { drawn: T(1, 3) }]) assert.equal(readShown(bad, list), null);
});

/* ---------- the page ---------- */
const main = page.slice(page.indexOf('<main'), page.indexOf('</main>') + 7);
let run = 0;
async function open(t, query, { state = null, saved = null, lost = false, refused = false } = {}) {
  const env = installDom({ url: `https://tkdflow.com/form-draw.html${query}`, fetch: async (url) => (lost ? new Response('', { status: 404 }) : new Response(read(String(url).slice(1)))) });
  const { innerHeight } = globalThis; globalThis.innerHeight = 700;
  t.after(() => { globalThis.innerHeight = innerHeight; env.restore(); });
  const { history } = env; history.state = state;
  for (const name of ['pushState', 'replaceState']) { const real = history[name].bind(history); history[name] = (s, x, url) => { real(s, x, url); history.state = s; }; }
  env.writes = 0; const { setItem } = localStorage; if (saved) setItem(STORAGE_KEY, saved);
  for (const store of [localStorage, sessionStorage]) store.setItem = () => { env.writes += 1; };
  if (refused) Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('refused'); } });
  parseInto(env.doc, env.doc.body, main);
  await import(`../js/pages/form-draw.js?run=${++run}`); await settle(6);
  env.$ = (id) => env.doc.getElementById(id);
  env.change = (id, value) => { const el = env.$(id); if (typeof value === 'boolean') el.checked = value; else el.value = value; el.dispatchEvent(env.event('change', { bubbles: true })); };
  env.cards = () => env.$('fd-cards').children.map((c) => c.querySelector('h2').textContent);
  return env;
}

test('without a list in the address the draw begins with the color of the told belt; a list in the address and a belt without one change nothing', () => {
  const first = (id) => listForBelt(data, BELTS.find((belt) => belt.id === id));
  for (const [id, want] of [['wt-yellow', 'yellow'], ['wt-yellow-green', 'yellow'], ['wt-green-blue', 'green'], ['wt-blue-red', 'blue'], ['wt-red', 'red'], ['wt-red-black', 'red']]) assert.equal(first(id), `usatkd-${want}`, id);
  for (const id of ['wt-white', 'wt-white-yellow', 'wt-poom', 'wt-black', 'itf-yellow', 'itf-red', 'ata-camo']) assert.equal(first(id), FIRST_LIST, id); assert.equal(listForBelt(data, null), FIRST_LIST);
  assert.equal(readAddress('', data, ids, 'usatkd-blue').list, 'usatkd-blue'); assert.equal(readAddress('?list=wt-51', data, ids, 'usatkd-blue').list, 'wt-51'); assert.equal(readAddress('?list=old', data, ids, 'usatkd-blue').list, 'usatkd-blue');
  assert.match(read('js/pages/form-draw.js'), /listForBelt\(data, createBeltStore\(\)\.read\(\)\)/);
});
test('page: one press draws two forms with name, Hangul, picture and links, and says it once', async (t) => {
  const env = await open(t, '?list=usatkd-green'), { $ } = env;
  assert.ok($('fd-wait').hidden && !$('fd-setup').hidden && !$('fd-panel').hidden); assert.deepEqual(env.cards(), []); assert.equal($('fd-said').textContent, '');
  assert.equal($('fd-words').textContent, 'On this list: Taegeuk 1 to 4.'); assert.ok($('fd-rule').textContent.includes(group('usatkd').rule));
  $('fd-panel').rect = { top: 420, bottom: 1100 }; $('fd-draw').focus(); $('fd-draw').click(); assert.equal(env.doc.scrolls.at(-1).element, $('fd-panel'), 'the forms are brought into view');
  $('fd-panel').rect = { top: 80, bottom: 690 };
  const drawn = env.cards(); assert.equal(drawn.length, 2); assert.equal($('fd-said').textContent, `Draw 1: ${drawn.join(' and ')}`); assert.equal($('fd-said').getAttribute('role'), 'status');
  assert.equal(env.doc.activeElement, $('fd-draw'), 'the keyboard stays on the button'); assert.equal($('fd-draw').textContent, 'Draw again');
  const form = lessons.find((f) => titleOf(f) === drawn[0]), card = $('fd-cards').children[0];
  assert.equal(card.querySelector('img').getAttribute('src'), form.thumbnail.src); assert.ok(card.textContent.includes(form.koreanName) && card.textContent.includes(`Taegeuk ${form.id.slice(-1)}`));
  assert.deepEqual(card.querySelectorAll('a').map((a) => a.href), [`/${form.id}.html?pose=1#player`, `/companions/${form.id}.html#test`]);
  assert.match(read(`companions/${form.id}.html`), /id="test"/); assert.match(read(`${form.id}.html`), /id="player"/);
  $('fd-draw').click(); assert.equal(new Set([...drawn, ...env.cards()]).size, 4, 'the other two of the four'); assert.match($('fd-said').textContent, /^Draw 2: /); assert.match($('fd-progress').textContent, /^All 4 forms/);
  assert.equal(env.doc.scrolls.length, 1, 'what is in view stays where it is'); assert.equal(env.writes, 0, 'nothing is stored');
});

test('page: a test of the Kukkiwon shows what was drawn and what is always shown; a form without a lesson says so', async (t) => {
  const env = await open(t, '?list=kukkiwon-8'), { $ } = env;
  assert.ok($('fd-counts').hidden); $('fd-draw').click();
  const [drawn, always] = $('fd-cards').children; assert.match(drawn.textContent, /^(?:천권)?Drawn/); assert.match(always.textContent, /Always in this test/); assert.equal(env.cards()[1], 'Hansu');
  assert.match(always.textContent, /한수[\s\S]*There is no lesson for this form on TKDflow yet/); assert.equal(always.querySelectorAll('img').length, 0);
  assert.ok(always.querySelectorAll('a').every((a) => a.href.startsWith('https://www.kukkiwon.or.kr/')));
});

test('page: another list is a step for Back, which brings the draw back; ticks and numbers are not steps', async (t) => {
  const env = await open(t, '?list=usatkd-red'), { $, history } = env;
  $('fd-draw').click(); const drawn = env.cards(), before = history.state;
  env.change('fd-group', 'aau'); assert.equal(env.location.search, '?list=aau-red'); assert.deepEqual(env.cards(), []); assert.equal(history.entries.length, 2);
  env.change('fd-count-1', true); assert.equal(env.location.search, '?list=aau-red&n=1'); assert.equal(history.entries.length, 2);
  env.change('fd-practice', false); assert.equal(env.location.search, '?list=aau-red&n=1&draw=real'); $('fd-draw').click(); assert.equal(env.cards().length, 1); assert.equal($('fd-progress').textContent, '');
  env.location.search = '?list=usatkd-red'; history.state = before; env.win.dispatchEvent(env.event('popstate'));
  assert.deepEqual(env.cards(), drawn); assert.equal($('fd-group').value, 'usatkd'); assert.equal($('fd-times').textContent, 'Draw 1'); assert.equal($('fd-said').textContent, '', 'an old draw is not announced again');
  assert.equal(env.writes, 0);
});

/** Back, Forward or a link inside the page, as the browser does it: the address and the state of that step, then popstate. */
const step = (env, url, state = null) => { const { pathname, search, hash } = new URL(url, env.location.href); Object.assign(env.location, { pathname, search, hash }); env.history.state = state; env.win.dispatchEvent(env.event('popstate')); };

test('page: a link inside the page (the rule, the skip link) leaves the forms and the pass through the list as they are', async (t) => {
  const env = await open(t, '?list=usatkd-red'), { $, history } = env;
  $('fd-draw').click(); const first = env.cards(), old = history.state; $('fd-draw').click(); const drawn = env.cards(), left = $('fd-progress').textContent;
  step(env, $('fd-source').firstElementChild.getAttribute('href'));
  assert.deepEqual(env.cards(), drawn); assert.equal($('fd-times').textContent, 'Draw 2'); assert.equal($('fd-progress').textContent, left); assert.equal($('fd-draw').textContent, 'Draw again');
  assert.deepEqual(history.state?.drawn.map((id) => titleOf(names.get(id))), drawn, 'the new step remembers them, for Back from a lesson'); assert.equal(env.location.hash, '#fd-usatkd', 'the address keeps the place on the page');
  $('fd-draw').click(); const third = env.cards(); assert.equal($('fd-times').textContent, 'Draw 3'); assert.equal(new Set([...first, ...drawn, ...third]).size, 5, 'all five have come up');
  step(env, '?list=usatkd-red', old); assert.deepEqual(env.cards(), third, 'back at the top of the same list, the newest draw stays');
});

test('page: after Back the link to copy is not the one of the other list, also when the copying ends later', async (t) => {
  const env = await open(t, '?list=usatkd-red'), { $ } = env, { clipboard } = navigator; let copied;
  t.after(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clipboard }));
  const may = (value) => Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
  may(undefined); env.change('fd-group', 'aau'); $('fd-copy').click(); await settle(4);
  assert.ok(!$('fd-copy-box').hidden && $('fd-url').value.endsWith('?list=aau-red') && $('fd-copied').textContent);
  step(env, '?list=usatkd-red'); assert.ok($('fd-copy-box').hidden); assert.equal($('fd-copied').textContent, '');
  may({ writeText: () => new Promise((done) => { copied = done; }) }); $('fd-copy').click(); await settle(4);
  step(env, '?list=aau-red'); copied(); await settle(4); assert.equal($('fd-copied').textContent, '', 'it was the link of the list before');
});

test('page: the ticks of my own list wait while Back and Forward show an official list', async (t) => {
  const env = await open(t, '?list=own&forms=koryo.jitae.taebaek'), { $ } = env;
  env.change('fd-group', 'wt'); step(env, '?list=own&forms=koryo.jitae.taebaek'); step(env, '?list=wt-12-14'); assert.equal(env.location.search, '?list=wt-12-14');
  env.change('fd-group', OWN); assert.equal(env.location.search, `?list=own&forms=${ids.filter((id) => ['koryo', 'jitae', 'taebaek'].includes(id)).join('.')}`); assert.equal($('fd-own-count').textContent, 'Forms on my list: 3');
  step(env, '?list=own'); assert.equal($('fd-own-count').textContent, 'Forms on my list: 0', 'an address of my own list is taken as it is');
});

test('page: my own list, ticked or taken from “My school’s forms”, which is only read', async (t) => {
  const saved = JSON.stringify({ version: 1, rev: 3, levels: [{ id: 'a1', label: 'Yellow', forms: [{ id: 'b1', kind: 'lesson', lesson: 'taegeuk-1' }, { id: 'b2', kind: 'custom', name: 'Palgwe 1' }] }, { id: 'a2', label: 'Green', forms: [{ id: 'b3', kind: 'lesson', lesson: 'chon-ji' }] }, { id: 'a3', label: 'Blue', forms: [{ id: 'b4', kind: 'lesson', lesson: 'koryo' }] }] });
  const env = await open(t, '?list=own', { saved }), { $ } = env, ticked = () => $('fd-own-forms').querySelectorAll('input').filter((i) => i.checked).map((i) => i.value);
  assert.equal($('fd-own-forms').querySelectorAll('input').length, 23); assert.ok($('fd-own-box').open && !$('fd-own').hidden && $('fd-list-field').hidden);
  for (let press = 0; press < 2; press++) {   // a second press says it again: the line is emptied first
    $('fd-draw').click(); assert.equal($('fd-said').textContent, ''); await new Promise((r) => setTimeout(r, 80)); assert.equal($('fd-said').textContent, 'Choose at least one form first.');
  }
  assert.deepEqual(env.cards(), []);
  assert.ok(!$('fd-school').hidden); $('fd-level').value = '1'; $('fd-take').click();
  assert.deepEqual(ticked(), ['taegeuk-1', 'chon-ji']); assert.equal(env.location.search, '?list=own&forms=taegeuk-1.chon-ji'); assert.equal($('fd-school-said').textContent, '2 forms are on your list now. One form has no lesson here and is left out.');
  $('fd-draw').click(); assert.equal(env.cards().length, 1); assert.equal($('fd-said').textContent, `Draw 1: ${env.cards()[0]}`);
  $('fd-clear').click(); assert.deepEqual(ticked(), []); assert.equal(env.location.search, '?list=own');
  assert.equal(env.writes, 0); assert.equal(localStorage.getItem(STORAGE_KEY), saved);
  assert.deepEqual(formsUpTo({ levels: [] }, 3), { forms: [], others: 0 });
});

test('page: no school list, refused storage and a lost file', async (t) => {
  await t.test('no list of the school: nothing is offered', async (t) => assert.ok((await open(t, '?list=own')).$('fd-school').hidden));
  await t.test('refused storage: the draw works', async (t) => { const env = await open(t, '?list=own&forms=koryo.jitae&n=2', { refused: true }); env.$('fd-draw').click(); assert.deepEqual(env.cards().sort(), ['Jitae', 'Koryo']); });
  await t.test('a lost file: the page says so and offers a reload', async (t) => {
    const { $ } = await open(t, '', { lost: true }); assert.ok($('fd-setup').hidden && !$('fd-wait').hidden); assert.match($('fd-wait').textContent, /The lists did not arrive\..*Reload the page/); assert.ok($('fd-wait').className.includes('load-failed'));
  });
});

test('the ways to the page: tournament guide, belt test, forms library, every footer, and the site search', () => {
  assert.match(read('belt-test.html'), /data-item="alone"[^\n]*href="\/form-draw\.html\?list=own"/); for (const rank of ['poom', 'dan']) assert.match(read('belt-test.html'), new RegExp(`href="/form-draw\\.html\\?list=kukkiwon-1-${rank}">1st ${rank}</a>`));
  assert.match(read('forms.html'), /<ul class="hero-tools"[\s\S]*?href="\/form-draw\.html"[\s\S]*?<\/ul>/); assert.match(read('about.html'), /<footer[\s\S]*href="\/form-draw\.html">Draw a form</);
  const site = prepareSite(json('data/search-index.json'));
  for (const q of ['random poomsae', 'poomsae draw', 'which form will be drawn', 'draw a form']) assert.match(searchSite(site, q).groups.find((g) => g.id === 'pages')?.items[0].href || '', /^\/form-draw\.html/, q);
});

test('a hand and an eye: large button, 44 px, and nothing moves with reduced motion', () => {
  const css = read('css/form-draw.css');
  assert.match(css, /\.fd-draw \{[^}]*min-height: 60px/); assert.match(css, /\.fd-tick \{[^}]*min-height: 44px/); assert.match(css, /\.fd-links \.btn \{[^}]*min-height: 44px/);
  assert.match(css, /animation: fd-in \.2s/); assert.match(read('styles.css'), /prefers-reduced-motion: reduce[\s\S]*animation-duration: 0\.01ms !important/);
});

test('a phone on its side: the two syllables of a form without a picture stand beside each other', () => {
  const css = read('css/form-draw.css'), side = css.slice(css.indexOf('@media (max-height: 480px)'), css.indexOf('@media (min-width: 1400px)'));
  const box = Number(side.match(/\.fd-picture \{ flex: 0 1 ([\d.]+)rem/)[1]), letter = Number(side.match(/\.fd-no-picture \{ font-size: ([\d.]+)rem/)?.[1]);
  assert.ok(letter * 2 <= box, `two letters of ${letter}rem in ${box}rem`); assert.match(css, /\.fd-no-picture \{[^}]*white-space: nowrap/);
  for (const { koreanName } of Object.values(data.noLesson)) assert.equal(koreanName.length, 2);
});

test('the ring of the keyboard focus is white on the navy panel', () => {
  // The shadow of .btn-primary takes the place of the white halo in styles.css, and the blue ring alone has 2.4 to 1 on navy.
  assert.match(read('css/form-draw.css'), /\.fd-draw:focus-visible \{ outline-color: var\(--white\); \}/);
});

test('page: who was told to show Koryo for a first black belt learns which list that is', async (t) => {
  const env = await open(t, '?list=kukkiwon-1-dan'), { $ } = env, told = /Told to show Koryo and one Taegeuk form\? .* 2nd poom or dan\./;
  assert.ok(!$('fd-tip').hidden); assert.match($('fd-tip').textContent, told); assert.equal($('fd-list').getAttribute('aria-describedby'), 'fd-tip');
  env.change('fd-list', 'kukkiwon-1-poom'); assert.match($('fd-tip').textContent, told);
  for (const id of ['kukkiwon-2', 'kukkiwon-5']) { env.change('fd-list', id); assert.ok($('fd-tip').hidden && !$('fd-tip').textContent, id); }
  env.change('fd-group', 'usatkd'); assert.ok($('fd-tip').hidden);
  const second = data.groups.find((g) => g.id === 'kukkiwon').lists.find((l) => l.id === 'kukkiwon-2'); assert.equal(second.always, 'koryo'); assert.equal(second.from.length, 8);
});
