/* “Find the mistake”: its data and sources, its rounds, and the real page with its script in the small test DOM. The pictures themselves are measured in
   tests/mistake-pictures.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { px, styled } from './helpers/window-style.mjs';
import { apart, fitting, makeRound, ROUND } from '../js/lib/find-the-mistake.js';
import { mistakes, pictureFile } from '../scripts/mistake-pairs.mjs';
import { output } from '../scripts/build-mistakes.mjs';
import { basics, pageFile, sourcesOf } from '../scripts/build-basics.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const FILE = 'find-the-mistake.html', html = read(FILE), { pairs, groups } = mistakes(), data = basics(), KEY = 'tkdflow.find-the-mistake.v1';
const main = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7), list = main.match(/<!-- mistakes -->([^]*)<!-- \/mistakes -->/)[1];
const byId = (id) => pairs.find((p) => p.id === id);

/* ── the pairs ── */

test('16 to 24 pairs from stances, hands and kicks, each with a source and a page, and the page names them', () => {
  assert.ok(pairs.length >= 16 && pairs.length <= 24, `${pairs.length}`); assert.equal(new Set(pairs.map((p) => p.id)).size, pairs.length);
  for (const g of groups) assert.ok(pairs.filter((p) => p.group === g.id).length >= 6, g.id);
  for (const pair of pairs) {
    const technique = data.techniques.find((t) => t.slug === pair.technique); assert.ok(technique, pair.id); assert.ok(pair.ask.startsWith(technique.name), `${pair.id}: ${pair.ask}`);
    assert.ok(sourcesOf(pair.from).length); for (const [id, pages] of sourcesOf(pair.from)) { assert.ok(data.sources[id], `${pair.id}: ${id}`); assert.ok(pages.length && pages.every(Number.isInteger), `${pair.id}: page of ${id}`); }
    // A mistake that the technique's page has stands in the same words there, with a source both name.
    if (pair.mistake) { const same = technique.mistakes.find((m) => m.text === pair.mistake); assert.ok(same, `${pair.id}: ${pair.mistake}`); assert.ok(sourcesOf(same.from).some(([id]) => sourcesOf(pair.from).some(([own]) => own === id)), pair.id); }
    const item = list.match(new RegExp(`<li id="pair-${pair.id}"[^]*?</li>`))[0], source = item.match(/<p class="fm-from">([^<]*)/)[1];
    for (const [id, pages] of sourcesOf(pair.from)) assert.ok(source.includes(`${data.sources[id].publisher}, page ${pages.join(' and ')}`), `${pair.id}: ${source}`);
  }
  assert.equal(output(), html, 'npm run sync'); assert.match(list, /<h3>Sources<\/h3>/); assert.match(list, /p_2026\.pdf#page=39/);
});

test('what is said is one short sentence each, without giving the answer away in the question', () => {
  for (const { id, ask, say } of pairs) {
    for (const [name, text] of Object.entries(say)) { assert.match(text, /^[A-Z][^!]*\.$/, `${id} ${name}`); assert.ok(text.split(' ').length <= 22, `${id} ${name}: ${text}`); if (name !== 'why') assert.equal(text.match(/\.(\s|$)/g).length, 1, `${id} ${name}: one sentence`); }
    assert.doesNotMatch(ask, /\b(bent|lean|short|narrow|long|knee|heel|toes|weight|eyes|wrist|elbow|fist)\b/i, `${id}: ${ask}`);
  }
});

test('the page says whose rules these are, and what is different for ITF and ATA students, that it is about looking, and what is kept', () => {
  const about = main.match(/id="fm-about-title"[^]*?<\/section>/)[0];
  for (const said of [/WT \(Kukkiwon\)/, /ITF and ATA schools stand and strike differently/, /about looking/, /href="\/techniques\.html#basics"/, /no points/, /this tab until you close it/]) assert.match(about, said);
  assert.doesNotMatch(main, /instructor (?:has )?(?:checked|approved)|score|ranking/i);
});

test('without JavaScript all pairs stand there as a list with their sentences; with it, none of its pictures loads before it is needed', () => {
  const css = read('css/find-the-mistake-noscript.css'); assert.match(main, /<noscript><link rel="stylesheet" href="\/css\/find-the-mistake-noscript\.css">/); assert.match(css, /#fm-every\[hidden\] \{ display: block !important; \}/);
  assert.match(main, /<section class="fm-every" id="fm-every"[^>]* hidden>/);
  for (const pair of pairs) {
    const item = list.match(new RegExp(`<li id="pair-${pair.id}"[^]*?</li>`))[0], text = item.replace(/<[^>]+>/g, ' ');
    for (const said of Object.values(pair.say)) assert.ok(text.includes(said), `${pair.id}: ${said}`);
    assert.ok(item.indexOf(pictureFile(pair, 'wrong')) < item.indexOf(pictureFile(pair, 'right')), 'the right one comes last');
    assert.ok(item.includes(`href="/${pageFile({ slug: pair.technique })}"`)); assert.ok(item.includes(`href="/${pair.form}.html?pose=${pair.pose}#player"`));
  }
  const images = main.match(/<img[^>]*>/g); assert.equal(images.length, 2 * pairs.length + 2);
  for (const image of images) { assert.match(image, /width="360" height="450"/, 'room is kept for it'); if (/ src=/.test(image)) assert.match(image, /loading="lazy"/, image); }
});

/* ── on the pages of the techniques ── */

test('on the page of a technique the pair stands beside the mistake it shows: “Not like this” and “Right”, one pair a page, on paper too', () => {
  const shown = pairs.filter((p) => p.page); assert.ok(shown.length >= 8);
  assert.equal(new Set(shown.map((p) => p.technique)).size, shown.length, 'one on a page');
  for (const t of data.techniques) {
    const page = read(pageFile(t)), pair = shown.find((p) => p.technique === t.slug), section = page.match(/<section aria-labelledby="bt-mistakes-title">[^]*?<\/section>/)[0];
    assert.equal((page.match(/class="mp-two"/g) || []).length, pair ? 1 : 0, t.slug); assert.equal(page.includes('/css/mistake-pairs.css'), !!pair, t.slug);
    if (!pair) continue;
    const line = section.match(/<li>[^]*?<\/li>/g).find((li) => li.includes('mp-two')); assert.ok(line.startsWith(`<li>${pair.mistake}`), `${t.slug}: ${line.slice(0, 90)}`);
    assert.match(line, /Not like this<\/strong>[^]*Right<\/strong>/); assert.ok(section.includes(`href="/find-the-mistake.html?move=${t.slug}"`));
  }
  const print = read('css/basic-print.css').split('@media print')[1]; assert.match(print, /print-color-adjust: exact/); assert.match(print, /\.mp-two \{[^}]*break-inside: avoid/); assert.match(print, /\.mp-two img \{[^}]*print-color-adjust: exact/); assert.doesNotMatch(print, /\.mp-(?:two|wrong|right)[^{]*\{[^}]*display: none/, 'the pictures and their names are printed');
});

/* ── ways to it ── */

test('the ways to the page: practice, footer, the list of guides, near the head of the technique finder, and the end of “Which move is this?”; and back', () => {
  const link = 'href="/find-the-mistake.html"', inside = (file) => read(file).match(/<main[^]*<\/main>/)[0];
  for (const file of ['practice.html', 'techniques.html']) assert.ok(inside(file).includes(link), file);
  const finder = inside('techniques.html'); assert.ok(finder.indexOf(link) < finder.indexOf('id="basics"'));
  assert.ok(read('layout/footer.html').includes(link)); assert.ok(JSON.parse(read('data/community.json')).posts.some((p) => p.url === FILE));
  assert.ok(inside('move-quiz.html').match(/id="mq-result"[^]*<\/section>/)[0].includes(link)); assert.match(inside('move-quiz.html'), /href="\/find-the-mistake\.html">[^<]*\(WT\)<\/a>/, 'after a round with ITF or ATA forms the link says that this game is about WT');
  assert.match(main.match(/id="fm-result"[^]*<\/section>/)[0], /href="\/move-quiz\.html"/);
  const asked = read('scripts/build-search-index.mjs').match(/'find-the-mistake\.html': \[([^\]]*)\]/)[1].split(','); assert.ok(asked.length <= 5);
});

/* ── a round ── */

test('a round has eight pairs, mixed from all groups or from one, never the same move twice in a row, and the next round brings others', () => {
  const kind = (item) => byId(item.id).group, move = (item) => byId(item.id).ask.split(',')[0]; let left = 0, all = 0;
  for (let n = 0; n < 300; n++) {
    const items = makeRound(pairs); assert.equal(items.length, ROUND); assert.equal(new Set(items.map((i) => i.id)).size, ROUND);
    assert.deepEqual(['stances', 'hands', 'kicks'].map((g) => items.filter((i) => kind(i) === g).length), [3, 3, 2]);
    items.forEach((item, i) => { if (i) assert.notEqual(move(item), move(items[i - 1])); left += item.right === 0; all += 1; });
    const following = makeRound(pairs, { avoid: items.map((i) => i.id) }); assert.ok(following.every((i) => !items.some((old) => old.id === i.id)), 'the next round has none of these');
    for (const g of groups) { const only = makeRound(pairs, { group: g.id }); assert.ok(only.every((i) => kind(i) === g.id)); assert.equal(only.length, Math.min(ROUND, pairs.filter((p) => p.group === g.id).length)); }
  }
  assert.ok(left > 0.42 * all && left < 0.58 * all, `the right one is on the left ${left} times of ${all}`);
  assert.deepEqual(apart([{ ask: 'A' }, { ask: 'A' }, { ask: 'B' }]).map((p) => p.ask), ['A', 'B', 'A']);
});

test('a kept round is only used if it still makes sense', () => {
  const items = makeRound(pairs).map((i, n) => (n < 2 ? { ...i, picked: 0 } : i)), fine = { group: 'all', at: 2, items };
  assert.equal(fitting(fine, pairs), fine); assert.ok(fitting({ ...fine, seen: items.map((i) => i.id) }, pairs)); assert.equal(fitting({ ...fine, seen: 5 }, pairs), null);
  for (const bad of [null, {}, { ...fine, at: 3 }, { ...fine, at: 9 }, { ...fine, at: '2' }, { ...fine, group: 'x' }, { ...fine, items: [] }, { ...fine, items: [{ id: 'gone', right: 0, picked: 0 }] }, { ...fine, items: [...items.slice(0, 7), { ...items[7], right: 2 }] }]) assert.equal(fitting(bad, pairs), null);
});

/* ── the page ── */

async function page(t, { session = {}, state = null, storage = true, group = 'all', search = '' } = {}) {
  const env = installDom({ url: `https://tkdflow.com/${FILE}${search}`, session }), { doc, win } = env; parseInto(doc, doc.body, main);
  const $ = (id) => doc.getElementById(id), names = ['history', 'scrollTo', 'Image'], saved = names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]), asked = [];
  t.after(() => { env.restore(); for (const [n, d] of saved) if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; });
  const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  const radios = $('fm-setup').querySelectorAll('input'); let on = radios.find((r) => r.value === group);
  for (const radio of radios) Object.defineProperty(radio, 'checked', { get: () => radio === on, set(value) { if (value) on = radio; }, configurable: true });
  const steps = [state]; let place = 0;
  put('scrollTo', () => {}); put('Image', class { set src(value) { asked.push(value); } });
  put('history', { get state() { return steps[place]; }, pushState(s) { steps.splice(place + 1); steps.push(s); place += 1; }, back() { place -= 1; win.dispatchEvent(env.event('popstate', {})); } });
  if (!storage) Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('refused'); }, configurable: true });
  await import(`../js/pages/find-the-mistake.js?run=${Math.random()}`);
  const picks = $('fm-picks').querySelectorAll('button');
  const api = {
    event: (type) => env.event(type, {}),
    doc, $, picks, asked, state: () => steps[place], back: () => globalThis.history.back(), round: () => JSON.parse(globalThis.sessionStorage.getItem(KEY)).round,
    /** The pair on the screen, and where its right picture is, read from the pictures. */
    now() { const [a] = picks.map((b) => b.querySelector('img').getAttribute('src')), pair = pairs.find((p) => a.includes(`/${p.id}-`)); return { pair, right: a.endsWith('-right.webp') ? 0 : 1 }; },
    press(what) { const el = typeof what === 'string' ? $(what) : what; assert.ok(el && !el.hidden && !el.closest('[hidden]'), `${what} is on the page`); el.click(); },
    answer(good = true) { const { right } = api.now(); api.press(picks[good ? 1 - right : right]); },   // the question asks for the picture with the mistake
    key(key, target = doc.body, more = {}) { target.dispatchEvent(env.event('keydown', { bubbles: true, cancelable: true, key, target, ...more })); },
    start() { $('fm-setup').dispatchEvent(env.event('submit', { bubbles: true, cancelable: true })); },
  };
  return api;
}

test('before the answer: two pictures of one pair, a question without a hint, and descriptions that say something is held back', async (t) => {
  const p = await page(t); assert.ok(p.$('fm-wait').hidden && !p.$('fm-setup').hidden && p.$('fm-quiz').hidden && !p.$('fm-show-line').hidden);
  assert.deepEqual(p.asked, []); assert.ok(p.picks.every((b) => !b.querySelector('img').getAttribute('src')), 'no picture before Start');
  p.start(); const { pair } = p.now();
  assert.ok(p.$('fm-page').hidden && !p.$('fm-quiz').hidden); assert.equal(p.$('fm-count').textContent, 'Pair 1 of 8 · WT rules'); assert.equal(p.doc.activeElement, p.$('fm-question'));
  assert.ok(p.$('fm-question').textContent.endsWith(`${pair.ask}. Where is the mistake?`));
  assert.deepEqual(p.picks.map((b) => b.querySelector('img').getAttribute('src').replace(/.*-(\w+)\.webp/, '$1')).sort(), ['right', 'wrong']);
  p.picks.forEach((b, i) => { assert.equal(b.querySelector('img').getAttribute('alt'), `Picture ${i + 1}. What is different is told after the answer.`); assert.equal(b.querySelector('.fm-mark').textContent, ''); });
  assert.equal(p.$('fm-said').textContent, ''); assert.ok(!p.$('fm-hint').hidden && p.$('fm-told').hidden); assert.match(p.$('fm-hint').textContent, /about looking/); assert.equal(p.$('fm-words').getAttribute('href'), `/techniques/${pair.technique}.html#bt-check-title`);
  assert.match(read(`techniques/${pair.technique}.html`), /id="bt-check-title"/); assert.deepEqual(p.asked, [], 'only this pair is asked for');
});

test('after the answer both stay: the mistake is marked and told, the right one comes last with what it is good for, and the links lead on', async (t) => {
  const p = await page(t); p.start();
  for (const good of [true, false]) {
    const { pair, right } = p.now(); p.answer(good); const said = p.$('fm-said').textContent;
    assert.ok(said.startsWith(`${good ? 'Yes' : 'No'}, the mistake is in picture ${2 - right}.`), said); assert.equal(p.$('fm-said').querySelector('.fm-verdict').classList.contains('is-right'), good); assert.ok(said.indexOf(pair.say.wrong) > 0 && said.indexOf(pair.say.right) > said.indexOf(pair.say.wrong), 'the right one last'); assert.ok(said.endsWith(pair.say.why + (pair.say.elsewhere || '')), said);
    p.picks.forEach((b, i) => {
      const side = i === right ? 'right' : 'wrong'; assert.equal(b.dataset.mark, side); assert.equal(b.querySelector('.fm-mark').textContent, side === 'right' ? '✓ Right' : '✗ Mistake', 'not by color alone');
      assert.ok(b.querySelector('img').getAttribute('src').endsWith(`${side}.webp`)); assert.equal(b.querySelector('img').getAttribute('alt'), `Picture ${i + 1}. ${side === 'right' ? 'Right' : 'The mistake'}: ${pair.say[side]}`); assert.equal(b.getAttribute('aria-disabled'), 'true');
    });
    assert.deepEqual(p.$('fm-links').querySelectorAll('a').map((a) => a.getAttribute('href')), [`/techniques/${pair.technique}.html`, `/${pair.form}.html?pose=${pair.pose}#player`]);
    assert.equal(p.doc.activeElement, p.$('fm-next')); const { picked, id } = p.round().items[p.round().at]; p.picks[1 - picked].click(); assert.equal(p.round().items.find((i) => i.id === id).picked, picked, 'the first answer counts');
    assert.equal(p.asked.length, good ? 2 : 4, 'only the next pair is fetched ahead'); p.press('fm-next'); assert.ok(p.asked.slice(-2).includes(p.picks[0].querySelector('img').getAttribute('src')));
  }
  assert.match(main, /<div class="fm-said" id="fm-said" role="status"><\/div>/, 'it is there before it speaks, so that a screen reader says it once'); assert.equal((main.match(/role="status"/g) || []).length, 3);
});

test('1 and 2 answer, Enter goes on; not with Ctrl, not while a key is held, and Enter on a button stays the button’s', async (t) => {
  const p = await page(t); p.key('1'); p.start(); p.key('Enter'); assert.equal(p.round().at, 0);
  p.key('1', p.doc.body, { ctrlKey: true }); p.key('2', p.doc.body, { repeat: true }); p.key('3'); assert.equal(p.round().items[0].picked, null);
  p.key('2'); assert.equal(p.round().items[0].picked, 1); p.key('1'); assert.equal(p.round().items[0].picked, 1);
  p.key('Enter', p.$('fm-next')); assert.equal(p.round().at, 0, 'the button does it itself'); p.key('Enter'); assert.equal(p.round().at, 1);
  p.key('1'); assert.equal(p.round().items[1].picked, 0);
});

test('the end lists what was missed, with the right picture and links, and no points; the missed ones or a new round follow', async (t) => {
  const p = await page(t, { group: 'kicks' }); assert.match(p.$('fm-few').textContent, /6 pairs of kicks/); p.start(); const missed = [];
  for (let i = 0; i < 6; i++) { const good = i !== 1 && i !== 4; if (!good) missed.push(p.now().pair); p.answer(good); assert.equal(p.$('fm-next').textContent, i < 5 ? 'Next' : 'Finish'); p.press('fm-next'); }
  assert.ok(p.$('fm-quiz').hidden && !p.$('fm-result').hidden); assert.equal(p.doc.activeElement, p.$('fm-result-title')); assert.equal(p.$('fm-result-title').textContent, 'Look at these once more'); assert.match(p.$('fm-result-text').textContent, /^In these pairs you missed the mistake\./);
  const items = p.$('fm-missed').querySelectorAll('li'); assert.equal(items.length, 2); assert.doesNotMatch(p.$('fm-result').textContent.replace(/Taegeuk \d/g, ''), /\d/, 'no points');
  items.forEach((li, i) => { assert.equal(li.querySelector('img').getAttribute('src'), `/assets/mistakes/${missed[i].id}-right.webp`); assert.ok(li.textContent.includes(`${missed[i].say.right}The mistake was: ${missed[i].say.wrong}`), 'the right way comes first'); assert.deepEqual(li.querySelectorAll('a').map((a) => a.getAttribute('href')), [`/techniques/${missed[i].technique}.html`, `/${missed[i].form}.html?pose=${missed[i].pose}#player`]); });
  p.press('fm-retry'); assert.deepEqual(p.round().items.map((i) => i.id).sort(), missed.map((m) => m.id).sort()); p.answer(); p.press('fm-next'); p.answer(); p.press('fm-next');
  assert.equal(p.$('fm-result-title').textContent, 'You found every mistake'); assert.ok(p.$('fm-retry').hidden && p.$('fm-missed').hidden); p.press('fm-new'); assert.equal(p.round().items.length, 6); assert.equal(p.round().group, 'kicks');
});

test('the second tap of a double tap never presses what has just appeared under it, a link neither; a key is never held back', async (t) => {
  const p = await page(t), real = performance.now; let now = 1000; performance.now = () => now; t.after(() => { performance.now = real; });
  const tap = (el) => { const event = p.event('click'); Object.assign(event, { bubbles: true, detail: 1 }); return el.dispatchEvent(event); };
  p.start(); now += 150; tap(p.picks[0]); assert.equal(p.round().items[0].picked, null, 'Start twice answers nothing');
  now += 500; tap(p.picks[p.now().right]); assert.notEqual(p.round().items[0].picked, null, 'a tap on purpose does');
  now += 150; tap(p.$('fm-next')); assert.equal(p.round().at, 0, 'the explanation stays'); now += 500; tap(p.$('fm-next')); assert.equal(p.round().at, 1);
  now += 150; tap(p.picks[0]); assert.equal(p.round().items[1].picked, null, 'Next twice answers nothing');
  for (let i = 1; i < 8; i++) { p.answer(); p.press('fm-next'); }
  assert.ok(!p.$('fm-result').hidden); const kept = JSON.stringify(p.round()), link = p.$('fm-result').querySelector('a[href="/move-quiz.html"]');
  now += 150; for (const id of ['fm-retry', 'fm-new', 'fm-change']) tap(p.$(id)); assert.ok(!p.$('fm-result').hidden, 'Finish twice: the end stays'); assert.equal(JSON.stringify(p.round()), kept);
  assert.equal(tap(link), false, 'no other page is opened'); assert.equal(tap(p.$('fm-missed').querySelector('a')), false);
  now += 500; assert.equal(tap(link), true); tap(p.$('fm-new')); assert.equal(p.round().at, 0); assert.ok(!p.$('fm-quiz').hidden);
});

test('when the page has just loaded, with a round open or not, the first tap counts', async (t) => {
  const items = makeRound(pairs), real = performance.now; performance.now = () => 1000; t.after(() => { performance.now = real; });
  const p = await page(t, { session: { [KEY]: JSON.stringify({ v: 2, round: { group: 'all', items, at: 0 } }) }, state: { round: true } });
  const event = p.event('click'); Object.assign(event, { bubbles: true, detail: 1 }); p.picks[0].dispatchEvent(event); assert.equal(p.round().items[0].picked, 0);
});

test('Enter that is held presses only one button, not the next one that gets the focus', async (t) => {
  const p = await page(t), enter = (target, repeat) => { const event = p.event('keydown'); Object.assign(event, { bubbles: true, key: 'Enter', repeat }); return target.dispatchEvent(event); };   // true: the browser presses the button
  p.start(); assert.equal(enter(p.picks[0], false), true); p.answer();
  assert.equal(enter(p.$('fm-next'), true), false, 'the explanation stays'); assert.equal(enter(p.$('fm-next'), false), true);
  p.press('fm-leave'); assert.equal(enter(p.$('fm-start'), true), false, 'Stop does not start a new round');
});

test('after the missed ones were looked at again, the next round still has none of the pairs just played', async (t) => {
  for (let n = 0; n < 8; n++) {
    await t.test(`round ${n + 1}`, async (u) => {
      let p = await page(u); p.start(); const first = p.round().items.map((i) => i.id);
      const play = (bad) => { for (let i = 0, all = p.round().items.length; i < all; i++) { p.answer(i >= bad); p.press('fm-next'); } };
      play(3); p.press('fm-retry'); play(1); p.press('fm-retry'); play(0); assert.match(p.$('fm-result-text').textContent, /The next one has other pairs/);
      // After a reload too, and from the choice as well as from the end.
      if (n % 2) { p = await page(u, { session: { [KEY]: JSON.stringify({ v: 2, round: p.round() }) }, state: n % 4 === 1 ? { round: true } : null }); }
      if (n % 4 === 3) p.start(); else p.press('fm-new');
      assert.equal(p.round().items.length, 8); assert.deepEqual(p.round().items.filter((i) => first.includes(i.id)), []);
    });
  }
});

test('the round stays in this tab: after a reload it goes on, Back and Stop lead to the choice, and refused storage does no harm', async (t) => {
  const p = await page(t); p.start(); p.answer(); p.press('fm-next'); const kept = JSON.stringify({ v: 2, round: p.round() });
  p.press('fm-leave'); assert.ok(!p.$('fm-page').hidden && p.$('fm-quiz').hidden); assert.match(p.$('fm-resume-text').textContent, /pair 2 of 8/); p.press('fm-back'); assert.match(p.$('fm-count').textContent, /2 of 8/); p.back(); assert.ok(!p.$('fm-page').hidden);
  await t.test('reload within the round', async (u) => { const q = await page(u, { session: { [KEY]: kept }, state: { round: true } }); assert.ok(!q.$('fm-quiz').hidden); assert.match(q.$('fm-count').textContent, /2 of 8/); });
  await t.test('opened again', async (u) => { const q = await page(u, { session: { [KEY]: kept } }); assert.ok(q.$('fm-quiz').hidden && !q.$('fm-resume').hidden); });
  await t.test('broken', async (u) => { const q = await page(u, { session: { [KEY]: '{"v":2,"round":{"items":[1]}}' }, state: { round: true } }); assert.ok(!q.$('fm-setup').hidden && q.$('fm-resume').hidden); });
  await t.test('refused', async (u) => { const q = await page(u, { storage: false }); q.start(); q.answer(); q.press('fm-next'); assert.match(q.$('fm-count').textContent, /2 of 8/); });
});

test('a round from the time when the question asked for the right picture goes on, and what was found then is found now', async (t) => {
  const items = makeRound(pairs).map((item, i) => (i < 4 ? { ...item, picked: i === 1 ? 1 - item.right : item.right, ...(i === 2 && { shown: true }) } : item)), old = { group: 'all', items, at: 3, seen: items.map(({ id }) => id) };   // the second pair was missed, the third shown by a remote, the fourth is answered and still on the screen
  const p = await page(t, { session: { [KEY]: JSON.stringify({ v: 1, round: old }) }, state: { round: true } });
  assert.match(p.$('fm-count').textContent, /^Pair 4 of 8/); assert.match(p.$('fm-said').textContent, /^Yes, the mistake is in picture/); p.press('fm-next');
  for (let i = 4; i < 8; i++) { p.answer(); p.press('fm-next'); }
  assert.deepEqual(p.$('fm-missed').querySelectorAll('img').map((image) => image.getAttribute('src')), [`/assets/mistakes/${items[1].id}-right.webp`]);
  // It is kept as a round of today, so a second reload does not turn it once more.
  const { v, round } = JSON.parse(globalThis.sessionStorage.getItem(KEY)); assert.equal(v, 2); const q = await page(t, { session: { [KEY]: JSON.stringify({ v, round }) }, state: { round: true } }); assert.equal(q.$('fm-missed').querySelectorAll('li').length, 1);
  const unknown = await page(t, { session: { [KEY]: JSON.stringify({ v: 3, round }) }, state: { round: true } }); assert.ok(!unknown.$('fm-setup').hidden && unknown.$('fm-resume').hidden, 'a round of another kind is left alone');
});

test('a remote shows the picture with the mistake, and says nothing about who found it', async (t) => {
  const p = await page(t); p.start(); const { right } = p.now(); p.key('PageDown');
  assert.equal(p.round().items[0].picked, 1 - right); assert.equal(p.round().items[0].shown, true); assert.ok(p.$('fm-said').textContent.startsWith(`The mistake is in picture ${2 - right}.`)); assert.equal(p.picks[1 - right].dataset.mark, 'wrong');
  for (let i = 0; i < 40 && p.$('fm-result').hidden; i++) p.key('PageDown'); assert.equal(p.$('fm-result-title').textContent, 'The end of the round'); assert.ok(p.$('fm-missed').hidden);
});

test('a phone held sideways: in full screen the pictures are as large as outside of it, and after the answer the question makes room, so that Next stays in the window', async (t) => {
  const css = read('css/find-the-mistake.css'), rules = (at, ...names) => Object.assign({}, ...names.map((name) => styled(css, name, at))), hidden = (at) => styled(css, '.fm-quiz.is-told h2', at);
  for (const [width, height] of [[844, 390], [932, 430], [740, 360], [750, 292], [667, 375]]) {
    const at = { width, height }, what = `${width} x ${height}`, on = rules(at, '.fm-picks'), full = rules(at, '.fm-picks', '.full-view .fm-picks'), vars = { ...rules(at, '.fm-quiz', '.full-view .fm-quiz') };
    const usual = Math.min(px(on.width, at), px(on['max-width'], at)), large = px(full.width, at, vars), number = px(vars['--number'], at, vars);
    assert.ok(large >= usual - 3, `${what}: ${large.toFixed()} px in full screen, ${usual.toFixed()} px outside of it`);
    assert.ok((large - 8) / 2 * 5 / 4 + number * 1.2 + 14 <= height, `${what}: the numbers under the pictures are in the window`);
    assert.equal(rules(at, '.fm-quiz h2', '.full-view .fm-quiz h2')['grid-column'], '2', `${what}: the question stands beside the pictures`);
    assert.equal(hidden(at)['clip-path'], 'inset(50%)', what); assert.equal(hidden(at).display, undefined, 'a screen reader still has it');
  }
  const tiny = { width: 320, height: 568, letters: 32 }, big = px(rules(tiny, '.full-view .fm-quiz')['--big'], tiny), mark = px(rules(tiny, '.full-view .fm-mark')['font-size'], tiny, { '--big': `${big}px` });
  assert.ok(5.5 * mark <= (tiny.width - 24 - 8) / 2 - 6, `“✗ Mistake” is 5.5 letters wide with its edges and fits under a picture: ${mark.toFixed(1)} px`);
  for (const [width, height] of [[390, 664], [1024, 768], [1280, 720]]) assert.deepEqual(hidden({ width, height }), {}, `${width} x ${height}: there is room for it`);
  const p = await page(t); p.start(); const told = () => p.$('fm-quiz').classList.contains('is-told'); assert.equal(told(), false); p.answer(); assert.equal(told(), true); p.press('fm-next'); assert.equal(told(), false);
});

test('the page asks for the mistake everywhere, as its name does, and says what the keys do', () => {
  const said = [main, read('data/community.json'), read('layout/pages.json'), read('layout/social-cards.json'), read('js/pages/find-the-mistake.js'), read('move-quiz.html'), read('practice.html'), ...data.techniques.map((t) => read(pageFile(t)))];
  for (const text of said) assert.doesNotMatch(text, /which (?:one )?is right|and one is right/i);
  const keys = main.match(/<p class="fm-keys">[^]*?<\/p>/)[0].replace(/<[^>]+>/g, ''); for (const word of [/1 or 2 answers/, /Enter goes on/, /remote shows the answer, then goes on/, /back key shows the last answer again/]) assert.match(keys, word);
});

test('the button under the pairs shows and hides the whole list, and a picture that did not arrive can be loaded again', async (t) => {
  const p = await page(t), show = p.$('fm-show'); p.press(show); assert.ok(!p.$('fm-every').hidden); assert.equal(show.getAttribute('aria-expanded'), 'true'); p.press(show); assert.ok(p.$('fm-every').hidden); assert.equal(show.getAttribute('aria-expanded'), 'false');
  p.start(); const image = p.picks[0].querySelector('img'), src = image.getAttribute('src'); image.dispatchEvent(p.event('error')); assert.ok(!p.$('fm-lost').hidden); p.press('fm-again'); assert.ok(p.$('fm-lost').hidden); assert.equal(image.getAttribute('src'), src);
});

test('a link from the page of a technique offers a round with its own pairs only, and chooses it; the next round is of the same kind', async (t) => {
  const p = await page(t, { search: '?move=front-kick' }), mine = pairs.filter((x) => x.technique === 'front-kick'), radio = p.$('fm-move');
  assert.equal(radio.checked, true); assert.match(p.$('fm-setup').textContent, new RegExp(`Only front kick: ${mine.length} pairs`));
  for (const other of p.$('fm-setup').querySelectorAll('input')) if (other !== radio) other.checked = false;   // the test DOM has no groups of buttons
  p.start(); assert.deepEqual(p.round().items.map(({ id }) => id).sort(), mine.map(({ id }) => id).sort()); assert.equal(p.round().group, 'kicks');
  assert.ok(fitting(p.round(), pairs), 'the round is kept like any other');
  for (const search of ['', '?move=nothing', '?move=scissor-block']) assert.equal((await page(t, { search })).$('fm-move'), null, search);
});
