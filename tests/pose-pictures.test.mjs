/* The pictures of the poses (assets/poses) and the pages and charts they are on: every pose has its picture and its arrow, the pictures are
   small, up to date and loaded late, and on paper none is missing or cut. What the pictures look like was checked by eye (docs/pose-pictures.md). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { FREE, OWN_SIDE, RECORD, pictures, problems } from '../scripts/build-pose-pictures.mjs';
import { FOLDER, LOOK, pictureFile } from '../scripts/pose-picture-look.mjs';
import { lessonMotion } from '../scripts/build-companions.mjs';
import { titleOf } from '../js/lib/form-name.js';
import { floorPlan } from '../js/lib/floor-plan.js';
import { readMap } from '../js/lib/floor-words.js';
import { fetchPictures, printPage, choosePaper } from '../js/lib/print-chart.js';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';

const url = (p) => new URL('../' + p, import.meta.url), read = (p) => readFileSync(url(p), 'utf8');
const forms = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl), list = pictures(), known = JSON.parse(read(RECORD)).pictures;

test('every pose of every lesson has a picture that is up to date, and there is no picture without a pose', () => {
  assert.equal(list.length, 748);
  assert.deepEqual(problems({ list }), [], 'run: node scripts/build-pose-pictures.mjs, and look at the new pictures');
  assert.deepEqual(readdirSync(url(FOLDER)).sort(), forms.map((f) => f.id).sort());
  const { check, sync } = JSON.parse(read('package.json')).scripts;
  assert.match(check, /build-pose-pictures\.mjs --check/);
  assert.ok(sync.indexOf('build-move-quiz.mjs') > 0 && sync.indexOf('build-move-quiz.mjs') < sync.indexOf('build-pose-pictures.mjs'), 'the side of most pictures comes from the quiz');
});

test('a changed pose, a changed or lost picture, a figure at the border and a stray file are each found, and only they', () => {
  const some = list.filter((p) => p.form === 'chon-ji'), there = some.map((p) => `chon-ji/${p.n}.webp`), ask = (o) => problems({ list: some, known, there, ...o }).map((p) => p.id);
  assert.deepEqual(ask({}), []);
  assert.deepEqual(ask({ list: some.map((p) => (p.n === 4 ? { ...p, inputs: 'other' } : p)) }), ['chon-ji:4']);
  const image = (form, n) => (n === 5 ? null : readFileSync(url(pictureFile(form, n === 6 ? 7 : n))));
  assert.deepEqual(ask({ image }), ['chon-ji:5', 'chon-ji:6']);
  const edges = structuredClone(known); edges['chon-ji'][8][2][0] = FREE - 1;
  assert.deepEqual(ask({ known: edges }), ['chon-ji:9']);
  assert.deepEqual(ask({ there: [...there, 'chon-ji/99.webp'] }), [`${FOLDER}/chon-ji/99.webp`]);
  // Another side is another picture; another drawing of the figure changes all of them.
  const form = forms.find((f) => f.id === 'chon-ji'), redrawn = pictures([form], 'other');
  assert.ok(redrawn.every((p, i) => p.inputs !== some[i].inputs && p.from === some[i].from));
});

test('the pictures are WebP of one size, each below 10 KB and all together below 6 MB', () => {
  let sum = 0;
  for (const { form, n } of list) {
    const file = readFileSync(url(pictureFile(form, n))), where = `${form} ${n}`;
    assert.equal(file.toString('latin1', 0, 4) + file.toString('latin1', 8, 16), 'RIFFWEBPVP8X', where);
    assert.deepEqual([file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1], [LOOK.width, LOOK.height], where);
    assert.ok(file.length < 10240, `${where}: ${file.length}`); sum += file.length;
  }
  assert.ok(sum < 6e6, String(sum));
});

test('the figure fills the picture, and it is never the same picture twice in a row for two poses of different names', () => {
  for (const f of forms) {
    const { poses } = lessonMotion(f);
    known[f.id].forEach(([, made, [, top, , bottom]], i) => {
      assert.ok(bottom - top > 250, `${f.id} ${i + 1}: ${bottom - top} px high`);
      if (i && poses[i].name !== poses[i - 1].name) assert.notEqual(made, known[f.id][i - 1][1], `${f.id} ${i + 1}`);
    });
  }
  for (const id of Object.keys(OWN_SIDE)) assert.ok(list.some((p) => `${p.form}:${p.n}` === id), `${id} is a pose`);
});

const rowOf = /<li id="pose-(\d+)">(?:<p class="cp-part[^"]*">.*?<\/p>)?<p class="cp-fig" aria-hidden="true"><img src="([^"]+)" width="(\d+)" height="(\d+)" loading="lazy" alt=""><span>(.)\uFE0E<\/span><\/p><p class="cp-head"><b class="cp-no">/gu;
const ARROWS = { 0: '↑', 45: '↖', 90: '←', 135: '↙', 180: '↓', [-135]: '↘', [-90]: '→', [-45]: '↗' };

test('each text version has the picture of each pose beside its words, loaded late, with its room kept free, and silent for a screen reader', () => {
  for (const f of forms) {
    const rows = [...read(`companions/${f.id}.html`).matchAll(rowOf)], { poses } = lessonMotion(f);
    assert.equal(rows.length, poses.length, f.id);
    rows.forEach(([, n, src, width, height], i) => {
      assert.equal(Number(n), i + 1); assert.equal(src, `/assets/poses/${f.id}/${i + 1}.webp`); assert.ok(statSync(url(src.slice(1))).size > 0);
      assert.deepEqual([width, height], ['320', '400']);
    });
  }
});

test('the arrow is the way the stance faces: the same as in the lesson’s list of poses and at the end of each movement on the floor pattern', () => {
  for (const f of forms) {
    const ways = [...read(`companions/${f.id}.html`).matchAll(rowOf)].map((m) => m[5]), { poses, plans } = lessonMotion(f);
    // (Taegeuk Il Jang draws ↕ for its two ready positions.)
    poses.forEach((pose, i) => { if (pose.dir !== '↕') assert.equal(ways[i], pose.dir, `${f.id} ${i + 1}: the lesson`); });
    const plan = floorPlan({ poses, plans });
    for (const place of [plan.start, ...plan.moves, plan.end]) assert.equal(ways[place.last], ARROWS[Math.round(place.facing / 45) * 45], `${f.id} ${place.last + 1}: the floor pattern`);
  }
});

test('the page says what the pictures and arrows show, also where the body does not face the way of the arrow', () => {
  const angle = (a) => Math.abs((((a + 180) % 360) + 360) % 360 - 180), named = {};
  for (const f of forms) {
    const [, note] = /<p class="cp-note cp-fig-note">([^<]*)<\/p>/.exec(read(`companions/${f.id}.html`)), { poses, plans } = lessonMotion(f);
    assert.ok(note.startsWith('Each picture shows the end of a move, seen from a side that shows it well. The arrow is the way your stance faces: ↑ is the way you face at the start, and ← is to your left.'), f.id);
    named[f.id] = (/\(movements? ([^)]*)\) the body is turned away: there the arrow is the way the kick goes\.$/.exec(note)?.[1].match(/\d+/g) || []).map(Number);
    const turned = new Set();
    plans.forEach(({ after, kickYaw }, i) => {
      const away = angle(after.yaw - after.facing) > 70, where = `${f.id} ${i + 1}`;
      if (away) { for (const number of poses[i].official) turned.add(number); assert.match(poses[i].name, /side kick/i, where); assert.ok(angle(kickYaw - after.facing) < 1, `${where}: the kick goes the way of the arrow`); }
    });
    assert.deepEqual(named[f.id], [...turned], `${f.id}: the movements in the note`);
  }
  assert.deepEqual(named.koryo, [2, 6, 18, 23]); assert.deepEqual(named.jitae, [23], 'in the side kick of movement 21 the body faces the way of the arrow'); assert.deepEqual(named['taegeuk-1'], []);
  assert.match(readMap({ steps: [] }), /the way your stance faces there\. In most side kicks it shows the way the kick goes\./);
  assert.match(read('companions.html'), /as a picture chart and as text/);
});

/** The page of a lesson with a print that is only counted, and pictures that have not loaded. */
function open(id = 'koryo') {
  const env = installDom({ url: `https://tkdflow.com/companions/${id}.html` }), html = read(`companions/${id}.html`), main = env.el('main', { id: 'main' });
  env.doc.body.append(main);
  parseInto(env.doc, main, html.slice(html.indexOf('<!-- companion -->'), html.indexOf('<!-- /companion -->')));
  const $ = (s) => env.doc.querySelector(s), page = { env, $, printed: 0, images: env.doc.querySelectorAll('.cp-fig img'), button: $('.cp-actions [data-print]') };
  env.win.print = () => { page.printed++; };
  page.load = (img, type = 'load') => { img.complete = true; img.naturalWidth = 320; img.dispatchEvent(env.event(type)); };
  page.fire = (type) => env.win.dispatchEvent(env.event(type));
  page.choose = (kind) => { for (const each of ['pictures', 'large', 'words']) $(`#cp-paper-${each}`).checked = each === kind; $('#cp-paper').dispatchEvent(env.event('change')); };
  return page;
}

test('Print waits until every picture is there, also those never scrolled to, and says so meanwhile', async () => {
  const p = open(), label = p.button.textContent;
  choosePaper(p.$('#cp-paper'));
  p.load(p.images[0]);
  const done = printPage(p.button);
  assert.equal(p.printed, 0, 'no sheet with empty places');
  assert.equal(p.button.textContent, 'Getting the pictures…');
  assert.ok(p.images.slice(1).every((img) => img.loading === 'eager')); assert.notEqual(p.images[0].loading, 'eager');
  printPage(p.button);   // an impatient second press
  p.images.slice(1).forEach((img, i) => p.load(img, i === 3 ? 'error' : 'load'));   // one that does not come holds nothing up
  await done;
  assert.equal(p.printed, 1); assert.equal(p.button.textContent, label);
  printPage(p.button); assert.equal(p.printed, 2, 'with all pictures there it prints at once');
  p.env.restore();
});

test('the print command of the browser cannot wait: while pictures are missing it prints the words and says so, and it starts no loading', () => {
  const p = open(), chart = p.$('.cp-main'), is = (name) => chart.classList.contains(name);
  choosePaper(p.$('#cp-paper'));
  p.images.slice(1).forEach((img) => p.load(img));
  p.fire('beforeprint');
  assert.ok(!is('prints-chart') && is('lacks-pictures'), 'one picture is on its way: words, not an empty place');
  assert.notEqual(p.images[0].loading, 'eager', 'Safari prints blank sheets when loading starts here');
  p.fire('afterprint');
  assert.ok(is('prints-chart') && !is('lacks-pictures'), 'the choice is as it was');
  p.fire('beforeprint');   // a browser that does not say when it is done
  p.load(p.images[0]); p.fire('beforeprint');
  assert.ok(is('prints-chart') && !is('lacks-pictures'), 'all there: the chart');
  p.fire('afterprint');
  p.images[0].naturalWidth = 0; p.choose('words'); p.fire('beforeprint');
  assert.ok(!is('prints-chart') && !is('lacks-pictures'), '“Words only” was the choice, so nothing is missing');
  p.fire('afterprint'); p.choose('pictures'); chart.classList.add('is-test'); p.fire('beforeprint');
  assert.ok(!is('lacks-pictures'), 'the test sheet has no pictures');
  const css = read('css/companion.css'), print = css.slice(css.indexOf('@media print'));
  assert.match(css.slice(0, css.indexOf('@media print')), /\.cp-lacks,[^{}]*\{ display: none; \}/); assert.match(print, /\.lacks-pictures \.cp-lacks \{ display: block;/);
  assert.match(p.$('.cp-lacks').textContent, /press the button “Print this sheet”/); assert.equal(p.button.textContent, 'Print this sheet');
  p.env.restore();
});

test('a picture that failed is asked for again at each press, so Print does not wait in vain; one leaves an empty place, many give the words', async () => {
  const p = open(), chart = p.$('.cp-main'), fail = (img) => { img.complete = true; img.naturalWidth = 0; };
  choosePaper(p.$('#cp-paper'));
  p.images.forEach((img) => p.load(img)); fail(p.images[6]);
  let asked = 0;
  const set = p.images[6].setAttribute.bind(p.images[6]);
  p.images[6].setAttribute = (name, value) => { set(name, value); if (name === 'src') { asked++; queueMicrotask(() => p.images[6].dispatchEvent(p.env.event('error'))); } };
  for (const press of [1, 2]) {
    const late = Symbol('late'), done = printPage(p.button);
    assert.notEqual(await Promise.race([done, new Promise((r) => { setTimeout(r, 500, late); })]), late, `press ${press}`);
    assert.equal(p.printed, press); assert.equal(asked, press);
  }
  assert.equal(p.images[6].getAttribute('src'), '/assets/poses/koryo/7.webp');
  p.fire('beforeprint'); assert.ok(chart.classList.contains('prints-chart'), 'one of 52');
  p.images.slice(0, 20).forEach(fail);
  p.fire('beforeprint'); assert.ok(!chart.classList.contains('prints-chart') && chart.classList.contains('lacks-pictures'), '20 of 52');
  p.env.restore();
});

test('“Words only” prints at once, loads no picture and takes the chart away; “With pictures” brings it back', () => {
  const p = open(), chart = p.$('.cp-main');
  assert.ok(p.$('#cp-paper').hidden, 'without a script there is no choice: the chart is printed');
  assert.ok(chart.classList.contains('prints-chart'));
  choosePaper(p.$('#cp-paper')); assert.ok(!p.$('#cp-paper').hidden);
  p.choose('words'); assert.ok(!chart.classList.contains('prints-chart'));
  printPage(p.button); assert.equal(p.printed, 1); assert.ok(p.images.every((img) => img.loading !== 'eager'));
  p.choose('pictures'); assert.ok(chart.classList.contains('prints-chart'));
  assert.equal(fetchPictures(chart).length, 52);
  p.env.restore();
});

test('the chart on paper: six fixed columns that no browser cuts, black words, and the choice keeps its room before the script runs', () => {
  const css = read('css/companion.css'), print = css.slice(css.indexOf('@media print')), CHART = '.cp-main.prints-chart:not(.is-test)';
  const rule = (selector) => { const at = print.indexOf(`  ${selector} {`); assert.ok(at > 0, selector); return print.slice(at, print.indexOf('}', at)); };
  const li = rule(`${CHART} .cp-poses li[id]`), mm = (text, name) => Number(new RegExp(`${name}: (?:0 )?([\\d.]+)mm`).exec(text)[1]);
  assert.match(li, /display: inline-block/); assert.match(rule('.cp-poses li'), /break-inside: avoid/);
  assert.match(rule(`${CHART} .cp-poses`), /display: block;.*orphans: 1; widows: 1/, 'a last row may stand alone, so no sheet stays half empty');
  const side = Number(/@page \{ margin: \d+mm (\d+)mm; \}/.exec(print)[1]), column = mm(li, 'width') + 2 * mm(li, 'margin') + 0.8;   // the space between two poses
  for (const [paper, width] of [['A4', 210], ['Letter', 215.9]]) assert.equal(Math.floor((width - 2 * side) / column), 6, paper);
  const img = rule(`${CHART} .cp-fig img`); assert.match(img, /object-fit: cover/, 'not stretched');
  const shown = LOOK.width * mm(img, 'height') / mm(img, 'width'), strip = (LOOK.height - shown) / 2;   // cut off above and below
  for (const f of forms) known[f.id].forEach(([, , [, top, , bottom]], i) => assert.ok(top >= strip && bottom <= LOOK.height - strip, `${f.id} ${i + 1}: the figure is cut on paper`));
  // Taegeuk Yi Jang and Songahm 2 have 25 poses: five rows with four lines of words below the head (27 mm) fit on Letter, the lower sheet.
  const [, size, line] = /font-size: ([\d.]+)pt; line-height: ([\d.]+)/.exec(rule(`${CHART} .cp-poses`)).map(Number), row = mm(img, 'height') + 4 * size * line * 25.4 / 72 + Number(/margin: 0 [\d.]+mm ([\d.]+)mm/.exec(li)[1]);
  assert.ok(27 + 5 * row <= 279.4 - 20, `${27 + 5 * row} mm`);
  assert.match(rule('.cp-paper, .cp-paper[hidden], .cp-fig, .cp-fig-note'), /display: none !important/, 'words only and the test sheet have no pictures');
  assert.match(css, /\.cp-paper\[hidden\] \{ display: flex !important; visibility: hidden; \}/);
});

test('on paper each turn stands with its pose, and a second sheet names the form', () => {
  const css = read('css/companion.css'), print = css.slice(css.indexOf('@media print'));
  const hidden = [...print.matchAll(/([^{}]+)\{[^}]*display: none[^}]*\}/g)].map((m) => m[1]).join();
  assert.ok(!/\.cp-turn/.test(hidden), 'Keumgang 17 and 18 differ only in the full turn'); assert.match(hidden, /\.prints-chart:not\(\.is-test\) \.cp-say/);
  assert.match(print, /\.cp-meta\[data-form\]::after \{ content: attr\(data-form\)/);
  for (const f of forms) {
    const metas = [...read(`companions/${f.id}.html`).matchAll(/<p class="cp-meta"(?: data-form="([^"]+)")?>/g)].map((m) => m[1]);
    assert.deepEqual(metas, lessonMotion(f).poses.map((_, i) => (i >= 30 && i % 6 === 0 ? titleOf(f) : undefined)), f.id);
  }
});

test('on the page the arrow stands below the picture, where it covers no foot', () => {
  const whole = read('css/companion.css'), css = whole.slice(0, whole.indexOf('@media print')), rule = /\.cp-fig span \{([^}]*)\}/.exec(css)[1];
  assert.match(rule, /display: block/); assert.doesNotMatch(rule, /position|margin/);
  assert.doesNotMatch(css.replace(rule, ''), /\.cp-fig span \{[^}]*position: absolute/);
});
