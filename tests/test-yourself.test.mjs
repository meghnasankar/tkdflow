/* "Test yourself" on the text versions of the lessons: the real pages and the real page script on the small test DOM. A hidden pose must
   be hidden for everyone, showing it must say it once and leave the focus alone, and leaving the test must give the page back. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { addDays, localDay } from '../js/lib/practice-plan.js';
import { nextHidden, parseSaved, scrollNeeded, lineUp, testSheet } from '../js/lib/test-yourself.js';
import { testLabels } from '../js/lib/place-words.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const lessons = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl).map((f) => f.id);
let run = 0;
const KEY = 'tkdflow.test-yourself.koryo';
const visible = (el) => { for (let n = el; n?.tagName; n = n.parentNode) if (n.hidden) return false; return true; };
const same = (a, b, what) => assert.ok(a === b, `${what} (got ${a?.id || a?.className || a?.tagName})`);

async function open(id = 'koryo', { session = {}, type = 'navigate', referrer = '', refused = false, hash = '', local } = {}) {
  const env = installDom({ url: `https://tkdflow.com/companions/${id}.html${hash}`, session });
  env.doc.referrer = referrer;
  if (local) Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: local });
  const html = read(`companions/${id}.html`), main = env.el('main', { id: 'main' });
  env.doc.body.append(main);
  parseInto(env.doc, main, html.slice(html.indexOf('<!-- companion -->'), html.indexOf('<!-- /companion -->')));
  const before = snapshot(main);
  const scrolls = [];
  Object.assign(env.win, { innerHeight: 660, scrollBy: (x, y) => scrolls.push(y), print() {} });
  if (refused) Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  const timing = performance.getEntriesByType;
  performance.getEntriesByType = (t) => (t === 'navigation' ? [{ type }] : []);
  await import(`../js/pages/companion.js?run=${++run}`);   // a new address, so that the page script runs for this page
  const toggle = env.doc.querySelector('[data-test-yourself]');
  performance.getEntriesByType = timing;
  // As a browser does once the scripts have run: it goes to the fragment, and the focus is gone.
  if (location.hash) { env.doc.scrolls.push({ element: env.doc.querySelector(location.hash), options: 'fragment' }); env.doc.activeElement = env.doc.body; }
  const $ = (sel) => env.doc.querySelector(sel);
  return {
    env, main, before, scrolls, toggle, $, count: env.doc.querySelectorAll('.cp-poses li[id]').length,
    row: (n) => $(`#pose-${n}`), button: (n) => $(`#pose-${n} .cp-pose-btn`), mark: (n) => $(`#pose-${n} .cp-mark`),
    sees: (n) => ['.cp-name', '.cp-say', '.cp-turn', '.cp-kihap'].filter((s) => $(`#pose-${n} ${s}`) && visible($(`#pose-${n} ${s}`))),
    choose(value) { const c = $(`#cp-test input[value="${value}"]`); c.checked = true; c.dispatchEvent(env.event('change', { bubbles: true })); },
    saved: () => JSON.parse(sessionStorage.getItem(KEY)),
  };
}
/** What a reader of the pose list gets: the text and links that are not hidden. */
function snapshot(main) {   // (the first line of a printed sheet stands on paper only)
  const out = [], walk = (n) => { if (n.hidden || n.classList?.contains('cp-sheet-line')) return; if (n.tagName === 'A') out.push(n.getAttribute('href')); if (n.data !== undefined) out.push(n.data); (n.childNodes || []).forEach(walk); };
  walk(main.querySelector('.cp-poses'));
  return out.join('|');
}

test('each lesson: starting the test hides name, instruction, turn and kihap of every pose and leaves only the number of the movement; stopping gives all back', async () => {
  for (const id of lessons) {
    const p = await open(id);
    assert.ok(visible(p.toggle), `${id}: the button appears`);
    p.toggle.click();
    for (let n = 1; n <= p.count; n++) {
      assert.deepEqual(p.sees(n), [], `${id} pose ${n}: nothing of the answer is there`);
      assert.ok(!visible(p.$(`#pose-${n} .cp-head`)), `${id} pose ${n}: no Korean name either`);
      assert.ok(!visible(p.$(`#pose-${n} .cp-fig`)), `${id} pose ${n}: the picture would tell the move, and its arrow the turn`);
      const label = p.$(`#pose-${n} .cp-head a`).textContent, said = p.button(n).textContent;
      if (label.includes('(')) assert.match(said, /^Movement \d+ \(\d of \d\)$/, `${id} pose ${n}: “${label}” does not tell the kick or the punch`);
      else assert.equal(said, label, `${id} pose ${n}`);
      assert.doesNotMatch(p.mark(n).getAttribute('aria-label'), /kick|punch|block|strike/, `${id} pose ${n}: nor does the name of its other button`);
      assert.equal(p.button(n).getAttribute('aria-expanded'), 'false');
      assert.ok(visible(p.button(n)) && !visible(p.mark(n)), `${id} pose ${n}: no mark before it is shown`);
    }
    p.toggle.click();
    assert.equal(snapshot(p.main), p.before, `${id}: the page reads as before`);
    assert.ok(['#cp-test', '#cp-bar', '#cp-result'].every((s) => p.$(s).hidden), `${id}: nothing of the test is left`);
    p.env.restore();
  }
});

test('a tap or key on a row shows the pose, says it once and leaves the focus; the same row hides it again', async () => {
  const p = await open();
  p.toggle.click();
  p.button(2).focus();
  let said = 0;
  const status = p.$('#cp-status'), text = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Object.getPrototypeOf(status)), 'textContent');
  Object.defineProperty(status, 'textContent', { get: () => text.get.call(status), set: (v) => { if (v) said++; text.set.call(status, v); } });
  p.button(2).click();
  same(p.env.doc.activeElement, p.button(2), 'focus stays on the row');
  assert.deepEqual(p.sees(2), ['.cp-name', '.cp-say', '.cp-turn']);
  assert.deepEqual(p.sees(3), [], 'only this one');
  assert.equal(p.button(2).getAttribute('aria-expanded'), 'true');
  assert.equal(status.getAttribute('role'), 'status');
  assert.equal(status.textContent, 'Movement 1: Double knifehand block. Turn left 90°. Turn left into a back stance. Extend the front knifehand while the other hand guards your body.');
  assert.equal(said, 1, 'one message');
  p.button(2).click();
  assert.deepEqual(p.sees(2), []);
  assert.equal(status.textContent, '', 'no old answer left to read');
  assert.equal(p.$('#cp-next').textContent, 'Show movement 1', 'it is the next one again');
  p.env.restore();
});

test('only the names: the rest stays readable, a tap anywhere on the row shows the name, and only the name is said', async () => {
  const p = await open();
  p.toggle.click();
  p.choose('names');
  assert.deepEqual(p.sees(2), ['.cp-say', '.cp-turn']);
  p.$('#pose-2 .cp-say').click();
  assert.deepEqual(p.sees(2), ['.cp-name', '.cp-say', '.cp-turn']);
  assert.equal(p.$('#cp-status').textContent, 'Movement 1: Double knifehand block.');
  p.$('#pose-2 .cp-say').click();
  assert.deepEqual(p.sees(2), ['.cp-name', '.cp-say', '.cp-turn'], 'a tap on the text of a shown pose does not take it away');
  p.choose('all');
  assert.deepEqual(p.sees(2), ['.cp-name', '.cp-say', '.cp-turn'], 'shown stays shown');
  assert.deepEqual(p.sees(3), []);
  p.env.restore();
});

test('all the words: only the picture stays, so nothing tells the name; the choice “only the names” says what still does', async () => {
  const p = await open(); p.toggle.click(); p.choose('words');
  assert.deepEqual(p.sees(2), []); assert.ok(visible(p.$('#pose-2 .cp-fig')), 'the picture is there'); assert.equal(p.saved().hide, 'words');
  assert.ok(p.$('.cp-main').classList.contains('hides-all'), 'the sheet of paper has no pictures: only numbers and lines');
  p.button(2).click(); assert.deepEqual(p.sees(2), ['.cp-name', '.cp-say', '.cp-turn']); assert.deepEqual(p.sees(3), []);
  p.choose('all'); assert.ok(!visible(p.$('#pose-3 .cp-fig')));
  assert.match(p.$('label[for="cp-hide-names"]').textContent, /the instruction stays, and it tells a part of the answer/); assert.match(p.$('#cp-test').textContent, /The sheet itself has no pictures/);
  p.env.restore();
});

test('the picture alone is a hint for the next pose: a second press takes it away, the next pose has none, and showing the pose shows both', async () => {
  const p = await open(), hint = p.$('#cp-hint'), next = p.$('#cp-next'), picture = (n) => visible(p.$(`#pose-${n} .cp-fig`));
  p.toggle.click();
  next.click();   // pose 1 is shown
  assert.ok(picture(1) && !picture(2));
  hint.focus();
  hint.click();
  assert.ok(picture(2) && !picture(3), 'only the pose that is asked for');
  assert.deepEqual(p.sees(2), [], 'its words stay hidden');
  assert.equal(hint.getAttribute('aria-pressed'), 'true');
  assert.equal(p.$('#cp-status').textContent, 'The picture is shown: movement 1.');
  assert.equal(p.button(2).getAttribute('aria-expanded'), 'false', 'the pose still counts as hidden');
  same(p.env.doc.activeElement, hint, 'focus stays on the button');
  hint.click();
  assert.ok(!picture(2)); assert.equal(hint.getAttribute('aria-pressed'), 'false');
  hint.click(); next.click();
  assert.ok(picture(2)); assert.deepEqual(p.sees(2), ['.cp-name', '.cp-say', '.cp-turn']);
  assert.ok(!picture(3), 'the hint is for one pose'); assert.equal(hint.getAttribute('aria-pressed'), 'false');
  assert.equal(p.$('#pose-3 img').loading, 'eager', 'the next picture is on its way'); assert.notEqual(p.$('#pose-4 img').loading, 'eager');
  p.choose('names');
  assert.ok(picture(3) && picture(20), 'with only the names hidden the pictures ask the question');
  assert.ok(!visible(hint));
  for (const n of [3, 20]) assert.ok(!p.sees(n).includes('.cp-name'));
  p.env.restore();
});

/* Widths measured in the site's font, in em: the bar has to hold them in one row, whatever the numbers are, or “Not sure” moves under the thumb. */
test('the bar keeps room for the longest labels from the start, and its three buttons stand in one row from 320 px on', () => {
  // Widths of the longest labels in em, with their borders, measured in a browser: “Show 24 (3 of 3)”, with “movement” on a wider screen, “Picture”, “Your list: 52”.
  const css = readFileSync(new URL('../css/companion.css', import.meta.url), 'utf8'), LABEL = { next: 8.1, wide: 13.7, hint: 3.75, 'to-list': 6.1 };
  const reserved = (id) => [...css.matchAll(new RegExp(`#cp-${id} \\{ min-width: calc\\(([\\d.]+)em \\+ 2 \\* var\\(--side\\)\\)`, 'g'))].map((m) => Number(m[1])), [wide, next] = reserved('next'), [list] = reserved('to-list');
  assert.ok(wide >= LABEL.wide && next >= LABEL.next && list >= LABEL['to-list'], `${wide} ${next} ${list}`);
  const word = Number(/@media \(max-width: ([\d.]+)em\) \{ #cp-next \{[^}]*\} \.cp-word \{ position: absolute; width: 1px; height: 1px; overflow: hidden;/.exec(css)[1]) * 16;
  const sides = [...css.matchAll(/@media \(max-width: ([\d.]+)em\) \{ \.cp-bar \{ --side: (\d+)px; \}/g)].map((m) => [m[1] * 16, Number(m[2])]), fonts = [...css.matchAll(/@media \(max-width: ([\d.]+)em\) \{[^@]*?\.cp-bar \.btn \{ font-size: ([\d.]+)rem; \}/g)].map((m) => [m[1] * 16, Number(m[2])]);
  assert.deepEqual([sides.length, fonts.length], [2, 2]);
  const at = (rules, width, usual) => rules.filter(([max]) => width <= max).at(-1)?.[1] ?? usual;
  for (const width of [320, 340, 352, 353, 360, 375, 384, 385, 390, 402, 412, 416, 417, 430, 480, 512, 513, 600]) {
    const side = at(sides, width, 12), font = 16 * at(fonts, width, .95);
    const needs = ((width <= word ? next : wide) + LABEL.hint + list) * font + 6 * side + 16;
    assert.ok(needs <= width - 32, `${width}: ${needs}`);
  }
});

test('during the test there is no choice for the paper: the test sheet has no pictures', async () => {
  const p = await open(), paper = p.$('#cp-paper');
  assert.ok(visible(paper));
  p.toggle.click(); assert.ok(!visible(paper));
  p.toggle.click(); assert.ok(visible(paper));
  p.env.restore();
});

test('the lower button goes through all hidden poses and keeps the focus; at the end it leads to the list', async () => {
  const p = await open(), next = p.$('#cp-next');
  p.toggle.click();
  next.focus();
  p.button(10).click();
  for (let i = 1; i < p.count; i++) {
    const n = i + 10 <= p.count ? i + 10 : i + 10 - p.count;
    if (n === 1) { assert.equal(next.textContent, 'Go to the start', 'from the end back to the front'); next.click(); }
    const asked = p.button(n).textContent;
    assert.equal(next.textContent, `Show ${n === 1 ? 'the start' : n === p.count ? 'the end' : asked.replace('Movement', 'movement')}`);
    assert.ok(p.row(n).classList.contains('is-next'));
    next.click();
    assert.ok(p.sees(n).includes('.cp-name'), `pose ${n}`);
    same(p.env.doc.activeElement, next, 'focus stays on the button');
  }
  assert.equal(next.textContent, 'Finish');
  next.click();
  same(p.env.doc.activeElement, p.$('#cp-result-title'), 'the list at the end');
  assert.match(p.$('#cp-result-text').textContent, /^You have seen every movement\. You have not marked a movement/);
  assert.doesNotMatch(p.main.textContent, /\d\s*%|well done|great|score/i, 'no score and no praise');
  p.env.restore();
});

test('marked poses are listed with the lesson link, can be gone through alone, and the list never tells a hidden name', async () => {
  const p = await open(), next = p.$('#cp-next');
  p.toggle.click();
  assert.deepEqual([p.$('#cp-to-list').textContent, p.$('#cp-to-list').disabled], ['Your list: 0', true], 'an empty list cannot be pressed');
  for (const n of [5, 3]) { p.button(n).click(); p.mark(n).click(); }
  assert.equal(p.mark(3).getAttribute('aria-pressed'), 'true');
  assert.equal(p.$('#cp-to-list').textContent, 'Your list: 2');
  assert.equal(p.$('#cp-to-list').disabled, false);
  const items = () => p.$('#cp-unsure').children.map((li) => [li.querySelector('a').getAttribute('href'), li.textContent]);
  assert.deepEqual(items(), [['/koryo.html?pose=3#player', 'Movement 2 (kick 1 of 2) · Right side kick'], ['/koryo.html?pose=5#player', 'Movement 2 (strike) · Right knifehand strike']]);
  p.$('#cp-again').click();
  same(p.env.doc.activeElement, p.button(3), 'at the first of them');
  assert.deepEqual(items().map((i) => i[1]), ['Movement 2 (1 of 3)', 'Movement 2 (3 of 3)']);
  assert.ok(p.sees(4).includes('.cp-name') && !p.sees(3).length && !p.sees(5).length, 'only these are hidden');
  next.click(); assert.equal(next.textContent, 'Go to movement 2 (3 of 3)');
  next.click(); assert.equal(next.textContent, 'Show movement 2 (3 of 3)');
  next.click(); assert.equal(next.textContent, 'See your list');
  p.mark(3).click();
  assert.deepEqual(items().map((i) => i[1]), ['Movement 2 (strike) · Right knifehand strike'], 'the mark can be taken away');
  p.$('#cp-stop').click();
  assert.ok(visible(p.$('#cp-unsure')), 'the list stays after the test');
  same(p.env.doc.activeElement, p.toggle, 'focus at the start button');
  p.$('#cp-clear').click();
  assert.ok(p.$('#cp-result').hidden);
  assert.deepEqual(p.saved().unsure, []);
  p.env.restore();
});

test('marked poses that are not neighbors: the button first goes to the next one, with the pose before it, and only then shows it', async () => {
  const p = await open('koryo', { session: { [KEY]: JSON.stringify({ unsure: [9, 18, 19] }) } }), next = p.$('#cp-next');
  p.$('#cp-bar').rect = { top: 600, bottom: 660, height: 60 };
  p.$('#cp-again').click();
  assert.equal(next.textContent, 'Show movement 6 (1 of 3)', 'the first one is in sight already');
  next.focus();
  next.click();
  assert.equal(next.textContent, 'Go to movement 10 (3 of 3)');
  p.row(17).rect = { top: 1880, bottom: 2053 }; p.row(18).rect = { top: 2061, bottom: 2111 };
  p.env.doc.scrolls.length = 0;
  next.click();
  assert.deepEqual(p.sees(18), [], 'the answer is not given yet');
  assert.deepEqual(p.env.doc.scrolls.map((s) => [s.element.id, s.options.block]), [['pose-17', 'start']], 'pose 17 is at the top, pose 18 after it');
  assert.equal(p.$('#cp-status').textContent, `Next is movement 10 (3 of 3). Before it: ${p.$('#pose-17 .cp-name').textContent}.`);
  same(p.env.doc.activeElement, next, 'focus stays on the button');
  assert.equal(next.textContent, 'Show movement 10 (3 of 3)');
  p.row(17).rect = { top: 80, bottom: 578 };
  p.row(18).rect = { top: 586, bottom: 694 };
  p.env.doc.scrolls.length = 0;
  p.button(9).click(); p.button(9).click();   // away from pose 18 and back again
  next.click();
  assert.deepEqual(p.env.doc.scrolls.map((s) => [s.element.id, s.options.block]), [['pose-18', 'end']], 'not room for both: the asked pose is in sight');
  assert.equal(p.row(18).style.scrollMarginBottom, '68px', 'above the bar, however high it is');
  next.click();
  assert.ok(p.sees(18).includes('.cp-name'));
  assert.equal(next.textContent, 'Show movement 11 (1 of 3)', 'the row right after is in sight: no extra tap');
  p.env.restore();
});

test('the lesson’s own link back to the text goes on with the test at the same place; a page opened from elsewhere does not', async () => {
  const session = () => ({ [KEY]: JSON.stringify({ on: true, hide: 'all', shown: Array.from({ length: 20 }, (_, i) => i + 1), unsure: [20], last: 20 }) });
  let p = await open('koryo', { session: session(), referrer: 'https://tkdflow.com/koryo.html?pose=20#player' });
  assert.equal(p.$('#cp-next').textContent, 'Show movement 11 (3 of 3)');
  assert.deepEqual(p.sees(21), []);
  same(p.env.doc.activeElement, p.button(21), 'at the place where the student left');
  assert.deepEqual(p.env.doc.scrolls.map((s) => s.element.id), ['pose-20'], 'with the pose before it');
  p.env.restore();
  p = await open('koryo', { session: { [KEY]: JSON.stringify({ on: true, shown: Array.from({ length: 52 }, (_, i) => i + 1), unsure: [20], last: 52 }) }, referrer: 'https://tkdflow.com/koryo.html' });
  same(p.env.doc.activeElement, p.$('#cp-result-title'), 'all seen: at the list');
  p.env.restore();
  p = await open('koryo', { session: { [KEY]: JSON.stringify({ on: false, unsure: [20] }) }, referrer: 'https://tkdflow.com/koryo.html' });
  assert.equal(snapshot(p.main), p.before, 'a test that was stopped stays stopped');
  p.env.restore();
  p = await open('koryo', { session: session(), type: 'reload', referrer: 'https://tkdflow.com/koryo.html' });
  assert.deepEqual([p.$('#cp-next').textContent, p.env.doc.scrolls.length], ['Show movement 11 (3 of 3)', 0], 'a reload leaves the place to the browser');
  p.env.restore();
  for (const referrer of ['https://tkdflow.com/companions.html', 'https://tkdflow.com/taegeuk-1.html', 'https://example.com/koryo.html']) {
    p = await open('koryo', { session: session(), referrer });
    assert.equal(snapshot(p.main), p.before, referrer);
    p.env.restore();
  }
});

test('the note does not promise a link in each number while the test is on', async () => {
  const p = await open(), says = () => visible(p.$('#cp-note-link'));
  assert.match(p.$('.cp-note').textContent, /own\. Each number links to the lesson, paused at that movement\.$/);
  assert.ok(says());
  p.toggle.click();
  assert.ok(!says());
  p.toggle.click();
  assert.ok(says());
  p.env.restore();
});

test('back from the lesson the test goes on; opened anew the page is readable and keeps the marks; without storage it works too', async () => {
  const session = { [KEY]: JSON.stringify({ on: true, hide: 'names', shown: [1, 2], unsure: [2], last: 2 }) };
  let p = await open('koryo', { session, type: 'back_forward' });
  assert.equal(p.$('#cp-next').textContent, 'Show movement 2 (1 of 3)');
  assert.deepEqual(p.sees(3), ['.cp-say']);
  p.env.restore();
  p = await open('koryo', { session });
  assert.equal(snapshot(p.main), p.before, 'everything is there to read');
  assert.equal(p.$('#cp-unsure').children.length, 1);
  p.env.restore();
  p = await open('koryo', { refused: true });
  p.toggle.click();
  p.$('#cp-next').click();
  assert.ok(p.sees(1).includes('.cp-name'));
  p.env.restore();
});

test('where the browser stores nothing, the list of marked poses does not promise that the marks stay', async () => {
  for (const refused of [false, true]) {
    const p = await open('koryo', { refused }), said = () => p.$('#cp-result-text').textContent;
    p.toggle.click(); p.button(1).click(); p.mark(1).click();
    assert.match(said(), refused ? /does not let the site store the marks: they are gone when you leave this page\.$/ : /The marks stay in this browser and are gone when you close this tab\.$/);
    p.env.restore();
  }
});

test('starting the test brings its heading to the top, so that the explanation is on the screen of a phone', async () => {
  const p = await open(), before = p.env.doc.scrolls.length;
  p.toggle.click();
  const moved = p.env.doc.scrolls.slice(before);
  assert.equal(moved.length, 1); same(moved[0].element, p.toggle.parentNode, 'the row with the heading'); assert.equal(moved[0].options.block, 'start');
  p.env.restore();
});

test('saved data that is broken or from another lesson is dropped', () => {
  for (const text of [null, '', '{', '[]', '7', 'null']) assert.deepEqual(parseSaved(text, 20), { on: false, hide: 'all', shown: new Set(), unsure: new Set(), last: 0 }, String(text));
  assert.deepEqual(parseSaved('{"on":true,"shown":[1,99,"2",0],"unsure":"3","last":21}', 20), { on: true, hide: 'all', shown: new Set([1]), unsure: new Set(), last: 0 });
  for (const hide of ['all', 'words', 'names']) assert.equal(parseSaved(JSON.stringify({ hide }), 20).hide, hide, 'the choice is there again after a reload'); assert.equal(parseSaved('{"hide":"x"}', 20).hide, 'all');
  assert.equal(nextHidden(3, new Set([3]), 2), 1, 'from the front again');
  assert.equal(nextHidden(3, new Set([1, 2, 3]), 0), 0);
});

test('the page moves only as far as needed: the pose and the next row above the bar, never under the header', () => {
  assert.equal(scrollNeeded({ top: 200, bottom: 400 }, { bottom: 460 }, 600), 0, 'in sight: no movement');
  assert.equal(scrollNeeded({ top: 400, bottom: 600 }, { bottom: 658 }, 600), 66);
  assert.equal(scrollNeeded({ top: 90, bottom: 310 }, { bottom: 370 }, 327), 10, 'low window: the pose counts more than the next row');
  assert.equal(scrollNeeded({ top: -300, bottom: -100 }, null, 600), -380, 'above: down to below the header');
});

test('going to a pose: the one before it on top; in a low window the asked pose counts more, but its start never goes under the header', () => {
  assert.deepEqual(lineUp({ top: 1880 }, { top: 2061, bottom: 2111 }, 500), ['before', 'start']);
  assert.deepEqual(lineUp({ top: 1000 }, { top: 1300, bottom: 1350 }, 240), ['pose', 'end']);
  assert.deepEqual(lineUp({ top: 1000 }, { top: 1300, bottom: 1900 }, 240), ['pose', 'start']);
});

test('a word that tells the answer becomes “1 of 2”, counted over all pictures of the movement', () => {
  assert.deepEqual(testLabels(['Ready position', 'Movement 1', 'Movement 14 (kick)', 'Movement 14 (punch 1 of 2)', 'Movement 14 (punch 2 of 2)', 'Movement 16 (kick)', 'Movement 16 (punch)', 'Movements 3–4', 'Return']),
    ['Ready position', 'Movement 1', 'Movement 14 (1 of 3)', 'Movement 14 (2 of 3)', 'Movement 14 (3 of 3)', 'Movement 16 (1 of 2)', 'Movement 16 (2 of 2)', 'Movements 3–4', 'Return']);
});

test('“movement” stands in a part of its own in the button, which a phone only reads out; the words keep a space between them', async () => {
  const p = await open('koryo'), next = p.$('#cp-next');
  p.toggle.click(); p.button(2).click();
  assert.equal(next.textContent, 'Show movement 2 (1 of 3)');
  assert.equal(next.querySelector('.cp-word').textContent, 'movement ');
  assert.match(read('css/companion.css'), /\.cp-bar \.btn-primary \{[^}]*gap: \.3em;/);
  p.env.restore();
});

test('the focus frame of a row stays inside it, so that it does not cover the name that appears below', () => {
  assert.match(read('css/companion.css'), /\.cp-pose-btn:focus-visible \{ outline-offset: -\d+px; \}/);
});

test('the test sheet prints the numbers and an empty line, also for poses already shown, and none of the answers', () => {
  const css = read('css/companion.css'), print = css.slice(css.indexOf('@media print'));
  const gone = [...print.matchAll(/([^{}]+)\{ display: none !important; \}/g)].flatMap((m) => m[1].split(',').map((s) => s.replace(/\/\*[\s\S]*?\*\//g, '').trim()));
  for (const s of ['.is-test .cp-head', '.is-test.hides-all .cp-meta', '.is-test.hides-all .cp-say', '.is-test .cp-row-actions', '.is-test .cp-sources', '.cp-test', '.cp-bar', '.cp-result', '.cp-poses-head .btn']) assert.ok(gone.includes(s), s);
  assert.match(print, /\.is-test \.cp-poses li\[id\]::after \{[^}]*border-bottom: 1px solid #000/);
  for (const id of lessons) assert.match(read(`companions/${id}.html`), /data-print hidden>Print the test sheet<\/button> <span>While the test is on, the page prints as a sheet to fill in/, `${id}: said next to the button`);
});

test('the test sheet has a line for name and date, and every form fits on one sheet with 7 mm or more for each move', () => {
  const css = read('css/companion.css'), print = css.slice(css.indexOf('@media print')), one = (s) => { const at = print.indexOf(`  ${s} {`); assert.ok(at > 0, s); return print.slice(at, print.indexOf('}', at)); };
  const [, most, room] = /height: min\((\d+)mm, calc\((\d+)mm \/ var\(--lines, 26\)\)\)/.exec(one('.is-test.hides-all .cp-poses li[id]::after')).map(Number);
  assert.ok(room <= 259 - 40, 'the head of the sheet needs up to 40 of the 259 mm that Letter has');
  for (const id of lessons) {
    const html = read(`companions/${id}.html`), count = html.match(/<li id="pose-\d+"/g).length, { long, lines, perSheet } = testSheet(count);
    assert.match(html, /<p class="cp-sheet cp-sheet-who"><span>Name<\/span> <span>Date<\/span><\/p>\n<p class="cp-sheet">Write down each move\./, id);
    assert.ok(Math.min(most, room / lines) >= 7, `${id}: ${room / lines} mm`); assert.ok(lines * (long ? 2 : 1) >= count, id); assert.equal(long, count > 25, id);
    // Only the names asked for: 20 poses fit on a sheet, and none is left with a few of them.
    const sheets = Math.ceil(count / perSheet), last = count - (sheets - 1) * perSheet; assert.ok(perSheet <= 20 && sheets === Math.ceil(count / 20) && last >= perSheet - 2, `${id}: ${sheets} sheets, ${last} on the last`);
  }
  assert.match(one('.is-test.hides-all .cp-poses.is-long'), /display: grid; grid-template-rows: repeat\(var\(--lines\), auto\); grid-auto-flow: column; grid-template-columns: 1fr 1fr; gap: 0 9mm;/);
  assert.doesNotMatch(print, /(^|[ {;])columns: \d/, 'Safari prints the columns of a text below each other');
  assert.match(one('.is-test .cp-poses li[id]::after'), /height: 7mm/); assert.match(one('.is-test:not(.hides-all) .cp-poses .begins-sheet'), /break-before: page/);
  assert.match(one('.cp-main.is-test'), /min-width: 181\.5mm/, 'Safari prints larger otherwise');
});

test('the page tells the sheet how many lines it has and where a new one begins', async () => {
  for (const id of ['koryo', 'taegeuk-1']) {
    const t = await open(id); const list = t.$('.cp-poses'), rows = [...t.env.doc.querySelectorAll('.cp-poses li[id]')], want = testSheet(rows.length);
    assert.equal(list.classList.contains('is-long'), want.long, id); assert.equal(list.style['--lines'], String(want.lines), id);
    assert.deepEqual(rows.flatMap((li, i) => (li.classList.contains('begins-sheet') ? [i] : [])), rows.map((_, i) => i).filter((i) => i && i % want.perSheet === 0), id);
    assert.deepEqual(rows.map((li) => li.dataset.sheet).filter(Boolean), id === 'koryo' ? ['Koryo · Sheet 2 of 3', 'Koryo · Sheet 3 of 3'] : [], 'sheets of a class get mixed up');
  }
  assert.match(read('css/companion.css').replace(/\s+/g, ' '), /\.is-test:not\(\.hides-all\) \.cp-poses \.begins-sheet::before \{ content: attr\(data-sheet\); flex: 0 0 100%;/);
});

test('letters that a reader has enlarged stay large on the test sheet: one column in the order of the form, and no sheet that ends early', async () => {
  const t = await open('koryo'), list = t.$('.cp-poses'), had = globalThis.getComputedStyle, seen = () => ['is-long', 'is-large'].map((c) => list.classList.contains(c));
  try {
    assert.deepEqual(seen(), [true, false]);
    for (const [size, want] of [['18px', [true, false]], ['20px', [false, true]], ['32px', [false, true]], ['16px', [true, false]]]) {
      globalThis.getComputedStyle = () => ({ fontSize: size });
      t.$('[data-test-yourself]').click();
      assert.deepEqual(seen(), want, size); assert.equal(Boolean(t.env.doc.querySelector('.begins-sheet')), !want[1], size);
    }
  } finally { globalThis.getComputedStyle = had; }
  const css = read('css/companion.css');   // the longest label, “Pose 32 Movement 18 (3)”, stays on one line in 13 em
  assert.match(css, /\.cp-poses\.is-large \.cp-pose-btn \{ width: 13em; \}/); assert.match(css, /\.cp-poses\.is-large li\[id\]::after \{ min-width: 40%; \}/);
});

test('the link in each lesson opens the text version ready for the test: every pose hidden, from the heading on', async () => {
  for (const id of lessons) {
    const html = read(`${id}.html`);
    // Both ways to the text version stand above the list of the poses, first the one to practice with.
    const links = [...html.matchAll(/<p class="move-panel-link"><a href="([^"]+)">([^<]+)<\/a><\/p>/g)].map((m) => ({ at: m.index, href: m[1], text: m[2] })), test = links.find((l) => l.href === `/companions/${id}.html#test`);
    const list = html.indexOf('id="move-list"'), text = links.find((l) => l.href === `/companions/${id}.html`);
    assert.equal(test?.text, 'Test yourself: say the next move', id);
    assert.equal(text?.text, 'Text version with pictures, to read or print', id);
    assert.ok(test.at < text.at && text.at < list, `${id}: above the poses, practice first`);
    assert.match(read(`companions/${id}.html`), /<div class="cp-poses-head" id="test"><h2 id="cp-poses-title">Movements<\/h2>/, `${id}: without JavaScript the link leads to the poses`);
  }
  const p = await open('koryo', { hash: '#test', referrer: 'https://tkdflow.com/koryo.html' });
  assert.ok(visible(p.$('#cp-test')) && visible(p.$('#cp-bar')));
  for (let n = 1; n <= p.count; n++) assert.deepEqual(p.sees(n), [], `pose ${n}`);
  assert.equal(p.$('#cp-next').textContent, 'Show the start');
  assert.equal(p.toggle.textContent, 'Stop the test');
  same(p.env.doc.activeElement, p.toggle, 'the keyboard starts at the heading of the poses');
  p.env.restore();
});

test('the link goes on with a test that is not finished, starts a finished one again and keeps the marks; after a reload a stopped test stays stopped', async () => {
  const saved = (o) => ({ [KEY]: JSON.stringify({ on: true, hide: 'all', shown: [1, 2], unsure: [2], last: 2, ...o }) }), link = { hash: '#test' };
  let p = await open('koryo', { ...link, session: saved({}) });
  assert.equal(p.$('#cp-next').textContent, 'Show movement 2 (1 of 3)');
  assert.ok(p.sees(2).length, 'what was shown is still there');
  same(p.env.doc.activeElement, p.button(3), 'at the question');
  assert.deepEqual(p.env.doc.scrolls.map((s) => s.element.id), ['pose-2'], 'with the pose before it, and the browser does not jump back up to the heading');
  p.env.restore();
  p = await open('koryo', { ...link, session: saved({ shown: Array.from({ length: 52 }, (_, i) => i + 1), last: 52 }) });
  assert.deepEqual([p.$('#cp-next').textContent, p.$('#cp-to-list').textContent], ['Show the start', 'Your list: 1']);
  p.env.restore();
  p = await open('koryo', { ...link, session: saved({ on: false }) });
  assert.equal(p.$('#cp-next').textContent, 'Show the start', 'after an earlier test was stopped');
  p.env.restore();
  for (const type of ['reload', 'back_forward']) {
    p = await open('koryo', { ...link, type, session: saved({ on: false }) });
    assert.ok(!visible(p.$('#cp-test')), type);
    p.env.restore();
  }
});

/* ---------- the practice plan ---------- */
const PLAN = 'tkdflow.practicePlan.v1', MORE = 'tkdflow.practicePlan.more.v1', plan = (forms, name) => ({ choice: { forms, aim: 'none', date: '', days: [1, 3], minutes: 20, from: '2026-12-24', ...(name && { name }) }, start: '2026-12-24', kept: [], done: [] });
async function withPlan(text, work, storage = {}, lists = true) {
  const data = Array.isArray(text) ? { [PLAN]: text[0], [MORE]: text[1] } : { [PLAN]: text }, before = globalThis.fetch, local = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, removeItem: (k) => { delete data[k]; }, ...storage };
  globalThis.fetch = async (url) => (lists ? new Response(read(String(url).slice(1))) : new Response('', { status: 503 }));
  const p = await open('koryo', { local }); for (let i = 0; i < 20; i++) await new Promise((done) => setTimeout(done, 5));   // the plan's file is loaded only now
  try { await work(p, () => JSON.parse(data[PLAN]), () => JSON.parse(data[MORE]).more); } finally { globalThis.fetch = before; }
}
const keep = (p) => p.$('button.cp-to-plan');

test('a plan with this form: the marked movements can be kept for it, and there is a way back; the other plans stay as they are', async () => {
  const green = plan({ 'taegeuk-1': 'new' }), mine = plan({ koryo: 'gaps' }, 'Mia');
  await withPlan([JSON.stringify({ version: 1, id: 1, ...green }), JSON.stringify({ version: 1, more: [{ id: 2, ...mine }] })], (p, kept, others) => {
    p.toggle.click(); assert.equal(keep(p).hidden, true, 'nothing is marked yet'); for (const place of ['#cp-test', '#cp-result']) assert.ok([...p.$(place).querySelectorAll('a')].some((a) => a.getAttribute('href') === '/practice-plan.html?plan=2'), place);
    for (const n of [1, 2, 3]) { p.button(n).click(); p.mark(n).click(); }
    const numbers = [...new Set([1, 2, 3].map((n) => Number(/\d+/.exec(p.$(`#pose-${n} .cp-head a`).textContent)?.[0])).filter(Boolean))];
    assert.equal(keep(p).hidden, false); keep(p).click(); assert.equal(kept().id, 2); assert.deepEqual(kept().marks, { koryo: numbers }, 'numbers of movements, not of poses'); assert.deepEqual(others(), [{ id: 1, ...green }]);
    const said = p.$('#cp-result [role="status"]'); assert.match(said.textContent, /^Kept in your practice plan for Mia: movement/); p.mark(2).click(); assert.equal(said.textContent, '', 'the marks are others now');
  });
  // Everything known the next time: the old marks can go.
  await withPlan(JSON.stringify({ version: 1, ...mine, marks: { koryo: [2] } }), (p, kept) => {
    p.toggle.click(); assert.equal(keep(p).hidden, true); for (let n = 1; n <= p.count; n++) p.button(n).click(); assert.match(keep(p).textContent, /^Take the old marks out/); keep(p).click(); assert.equal('marks' in kept(), false); assert.match(p.$('#cp-result [role="status"]').textContent, /no marked movements/);
  });
});

test('without a plan with this form nothing is offered; a browser that refuses to store says so', async () => {
  for (const text of [null, '{', JSON.stringify({ version: 1, ...plan({ 'taegeuk-1': 'new' }) })]) await withPlan(text, (p) => { p.toggle.click(); assert.ok(!keep(p)); });
  await withPlan(JSON.stringify({ version: 1, ...plan({ koryo: 'new' }) }), (p) => { p.toggle.click(); p.button(2).click(); p.mark(2).click(); keep(p).click(); assert.match(p.$('#cp-result [role="status"]').textContent, /could not be changed\. Write the numbers down/); }, { setItem() { throw new Error('full'); } });
});

test('a plan whose day has come takes no marks, and the page promises only what the plan does', async () => {
  const from = (n) => addDays(localDay(), n), dated = (n, name, more = {}) => ({ ...plan({ koryo: 'known' }, name), ...more, start: from(-20), choice: { ...plan({ koryo: 'known' }, name).choice, aim: 'test', date: from(n), days: [0, 1, 2, 3, 4, 5], from: from(-20) } });
  const mark = (p) => { p.toggle.click(); p.button(2).click(); p.mark(2).click(); keep(p).click(); return p.$('#cp-result [role="status"]').textContent; };
  // Two children on one phone: Ben's plan was open last, but his test was four days ago. The list of forms may not arrive.
  for (const lists of [true, false]) await withPlan([JSON.stringify({ version: 1, id: 1, ...dated(-4, 'Ben') }), JSON.stringify({ version: 1, more: [{ id: 2, ...dated(30, 'Mia') }] })], (p, kept, others) => {
    const said = mark(p); assert.match(said, /^Kept in your practice plan for Mia: movement/); assert.equal(/stands? at the top of your next practice/.test(said), lists, 'without the list nobody knows what comes');
    assert.equal(kept().id, 2); assert.ok(kept().marks.koryo.length); assert.ok(!('marks' in others()[0])); assert.ok([...p.$('#cp-result').querySelectorAll('a')].some((a) => a.getAttribute('href') === '/practice-plan.html?plan=2'));
  }, {}, lists);
  await withPlan(JSON.stringify({ version: 1, ...dated(-4, 'Ben') }), (p) => { p.toggle.click(); assert.ok(!keep(p), 'nothing to keep them for'); });
  // The test is tomorrow: only the short, easy day is left.
  await withPlan(JSON.stringify({ version: 1, ...dated(1) }), (p) => { const said = mark(p); assert.match(said, /^Kept in your practice plan: movement/); assert.match(said, /do not name (it|them), so practice (it|them) now\.$/); });
});
