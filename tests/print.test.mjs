/* Paper: large print and the lines that begin each sheet of a form, letters that grow with the reader's choice, the way to the sheets, and the
   print style of every page that has none of its own. How the sheets look was checked by eye on real PDFs (docs/pose-pictures.md). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { canPrintChart, choosePaper, namesSheets, printPage, sheetRows } from '../js/lib/print-chart.js';
import { titleOf } from '../js/lib/form-name.js';
import { prepareSite, searchSite } from '../js/lib/site-search.js';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const forms = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl), pages = JSON.parse(read('layout/pages.json')).pages;
const partOf = (css) => css.slice(css.indexOf('\n@media print'));
const sheetCss = read('css/companion.css'), print = partOf(sheetCss), general = partOf(read('styles.css'));
const ruleIn = (css, selector) => { const at = css.indexOf(`  ${selector} {`); assert.ok(at >= 0, selector); return css.slice(at, css.indexOf('}', at)); };
const LARGE = '.cp-main.prints-large:not(.is-test)', CHART = '.cp-main.prints-chart:not(.is-test)';

function open(id, hash = '') {
  const env = installDom({ url: `https://tkdflow.com/companions/${id}.html${hash}` }), html = read(`companions/${id}.html`), main = env.el('main', { id: 'main' });
  env.doc.body.append(main);
  parseInto(env.doc, main, html.slice(html.indexOf('<!-- companion -->'), html.indexOf('<!-- /companion -->')));
  const $ = (s) => env.doc.querySelector(s), has = (s, name) => $(s).classList.contains(name);
  const choose = (kind) => { for (const each of ['pictures', 'large', 'large-words', 'words', 'names']) $(`#cp-paper-${each}`).checked = each === kind; $('#cp-paper').dispatchEvent(env.event('change')); };
  return { env, $, has, choose, all: (s) => env.doc.querySelectorAll(s) };
}

test('the rows of a form are shared out so that no sheet has a single one', () => {
  assert.deepEqual(sheetRows(25, 'large'), [3, 3, 3]); assert.deepEqual(sheetRows(20, 'large'), [2, 3, 2]); assert.deepEqual(sheetRows(28, 'large'), [2, 3, 3, 2]);
  assert.deepEqual(sheetRows(25, 'large', true), [2, 3, 2, 2], 'the note about ATA’s names takes a row of the first sheet'); assert.deepEqual(sheetRows(20, 'large', true), [2, 3, 2]);
  assert.deepEqual(sheetRows(31, 'chart'), [4, 2]); assert.deepEqual(sheetRows(25, 'chart'), [5]); assert.deepEqual(sheetRows(52, 'chart'), [5, 4]);
  for (const [kind, row, most] of [['chart', 6, 5], ['large', 3, 3]]) for (let poses = row * 2; poses < 80; poses++) {
    const sheets = sheetRows(poses, kind);
    if (kind === 'large') { assert.equal(sheets.length, Math.ceil(poses / 9), `${poses}: the smaller first sheet costs none`); if (sheets.length * 3 > Math.ceil(poses / 3)) assert.equal(sheets[0], 2, `${poses}`); }
    assert.equal(sheets.reduce((a, b) => a + b), Math.ceil(poses / row), `${kind} ${poses}`); assert.ok(sheets.every((n) => n > 1 && n <= most), `${kind} ${poses}: ${sheets}`);
  }
});

test('“Large print” stands among the choices on every sheet page, and prints the chart larger', () => {
  for (const f of forms) {
    const labels = [...read(`companions/${f.id}.html`).matchAll(/<input type="radio" id="cp-paper-([\w-]+)" name="cp-paper"[^>]*>\s*([^<]+)</g)].map((m) => [m[1], m[2].trim()]);
    assert.deepEqual(labels, [['pictures', 'With pictures'], ['large', 'Large print, with pictures'], ['large-words', 'Large print, words only'], ['words', 'Words only'], ['names', 'Names only']], f.id);
    assert.match(read(`companions/${f.id}.html`), /<span class="cp-paper-help">The sheets with “words only” have the instruction for each movement\. For a sheet to fill in, press “Test yourself” below\.<\/span><\/fieldset>/, f.id);
  }
  const p = open('koryo');
  choosePaper(p.$('#cp-paper')); assert.ok(p.has('.cp-main', 'prints-chart') && !p.has('.cp-main', 'prints-large'));
  p.choose('large'); for (const part of ['.cp-main', '.cp-hero']) assert.ok(p.has(part, 'prints-chart') && p.has(part, 'prints-large'), part);
  p.$('.cp-main').classList.add('is-test'); p.env.win.dispatchEvent(p.env.event('beforeprint')); assert.ok(!p.has('.cp-hero', 'prints-large') && !p.has('.cp-hero', 'prints-chart'), 'the test sheet is not “Sheet 1 of 6”');
  p.$('.cp-main').classList.remove('is-test'); p.choose('large'); assert.ok(p.has('.cp-hero', 'prints-large'));
  p.choose('words'); for (const part of ['.cp-main', '.cp-hero']) assert.ok(!p.has(part, 'prints-chart') && !p.has(part, 'prints-large'), part);
  p.env.restore();
});

test('“Large print, words only”: 18 points and more, one column, no picture to wait for, and every instruction', () => {
  const p = open('koryo'); let printed = 0; globalThis.window.print = () => { printed += 1; };
  try {
    choosePaper(p.$('#cp-paper')); p.choose('large-words');
    for (const part of ['.cp-main', '.cp-hero']) assert.ok(p.has(part, 'prints-large-words') && !['chart', 'large', 'names'].some((kind) => p.has(part, `prints-${kind}`)), part);
    printPage(p.$('[data-print]')); assert.equal(printed, 1, 'at once'); p.choose('words'); assert.ok(!p.has('.cp-main', 'prints-large-words'));
  } finally { p.env.restore(); }
  const large = '.cp-main.prints-large-words:not(.is-test)';
  assert.match(ruleIn(print, `${large} .cp-poses`), /font-size: 1\.5rem/); for (const [, size] of print.matchAll(/prints-large-words[^{]*\{[^}]*font-size: ([\d.]+)rem/g)) assert.ok(size * 12 >= 14, `${size}rem`);
  assert.match(ruleIn(print, `${large} > :not(.cp-note):not(.cp-print-url):not(.cp-code):not(.cp-poses)`), /display: none/);
});

/* ── names only ── */
const NAMES = '.cp-main.prints-names:not(.is-test)';
const namesOf = (p) => p.all('.cp-poses li[id]').map((li) => [li.querySelector('.cp-no'), li.querySelector('.cp-name'), li.querySelector('.cp-ko') || li.querySelector('.cp-also')].map((e) => e?.textContent || ''));

test('“Names only” prints the list of the names and nothing of the chart, and waits for no picture', () => {
  const p = open('koryo'); let printed = 0;
  globalThis.window.print = () => { printed += 1; };
  try {
    choosePaper(p.$('#cp-paper')); p.choose('names');
    for (const part of ['.cp-main', '.cp-hero']) assert.ok(p.has(part, 'prints-names') && !p.has(part, 'prints-chart') && !p.has(part, 'prints-large'), part);
    assert.equal(canPrintChart(p.$('.cp-main')), false, 'the pictures are not there'); p.env.win.dispatchEvent(p.env.event('beforeprint'));
    assert.ok(p.has('.cp-main', 'prints-names') && !p.has('.cp-main', 'lacks-pictures')); printPage(p.$('[data-print]')); assert.equal(printed, 1, 'at once');
    p.choose('pictures'); assert.ok(!p.has('.cp-main', 'prints-names') && p.has('.cp-main', 'prints-chart'));
  } finally { p.env.restore(); }
  assert.match(ruleIn(print, `${NAMES} > :not(.cp-paper-note):not(.cp-print-url):not(.cp-sheet-note):not(.cp-code):not(.cp-poses)`), /display: none/);
  assert.match(ruleIn(print, `${NAMES} :is(.cp-sheet-more, .cp-part, .cp-meta, .cp-say)`), /display: none/);
  assert.match(ruleIn(print, '.cp-hero.prints-names .cp-on-names'), /display: block/);
  assert.match(ruleIn(print, `${NAMES} .cp-poses`), /font-size: var\(--names-size/); assert.match(ruleIn(print, `${NAMES} .cp-poses .cp-on-names`), /display: block;.*break-before: page/);
});

test('each form has its names on one sheet in at least 10 points, or on two that begin with a part of the form', () => {
  const two = [];
  for (const f of forms) {
    const p = open(f.id, '#names'), set = {}; p.$('.cp-poses').style.setProperty = (name, value) => { set[name] = value; }; choosePaper(p.$('#cp-paper')); assert.ok(p.$('#cp-paper-names').checked && p.has('.cp-main', 'prints-names'), `${f.id}: the address makes the choice`);
    const size = Number.parseFloat(set['--names-size']), lines = p.all('.cp-sheet-line.cp-on-names'), rows = p.all('.cp-poses li[id]');
    assert.ok(size >= 10 && size <= 16, `${f.id}: ${size}`); assert.match(set['--names-column'], /^\d+\.\dem$/); assert.match(set['--names-number'], /^\d+\.\dem$/);
    if (lines.length) {
      two.push(f.id); assert.ok(size >= 11, f.id); assert.deepEqual(lines.map((li) => li.textContent), [`${f.name} · Sheet 2 of 2`]);
      const all = [...p.$('.cp-poses').children].filter((li) => !li.classList.contains('cp-on-chart')), next = all[all.indexOf(lines[0]) + 1], at = rows.indexOf(next);
      assert.ok(next.querySelector('.cp-part'), `${f.id}: a part begins here`); assert.ok(at > rows.length * .35 && at < rows.length * .65, `${f.id}: ${at} of ${rows.length}`);
    } else assert.equal(p.$('.cp-hero .cp-on-names'), null, `${f.id}: “Sheet 1 of 1” says nothing`);
    assert.ok(namesOf(p).every(([no, name]) => no && name), f.id); if (f.category === 'ata') assert.equal(p.all('.cp-ko').length, 0, `${f.id}: no Korean column`);
    p.env.restore();
  }
  assert.deepEqual(two, ['yul-gok'], 'printed and looked at: all others fit on one sheet of Letter and of A4');
});

test('the names on paper say why a Korean name is missing, where one is, and nothing on the other sheets', () => {
  for (const f of forms) {
    const html = read(`companions/${f.id}.html`), note = /<span class="cp-paper-gaps">([^<]*)<\/span><\/p>/.exec(html)?.[1] || '', rows = [...html.matchAll(/<p class="cp-head">(.*?)<\/p>/g)].map((m) => m[1]);
    const empty = rows.some((row) => !row.includes('cp-ko')), letters = rows.some((row) => row.includes('cp-ko') && !row.includes('lang="ko"'));
    if (f.category === 'ata') { assert.equal(note, '', f.id); continue; }
    assert.equal(/Korean name (?:is missing|or)/.test(note), empty, `${f.id}: ${note}`); assert.equal(/Korean letters are missing/.test(note), letters, `${f.id}: ${note}`);
  }
  assert.match(read('companions/koryo.html'), /cp-paper-gaps/); assert.match(read('companions/taebaek.html'), /cp-paper-gaps">Movements 13 and 18, side kick \+ hammerfist: the Korean name is that of the kick alone\./);
  assert.match(print, /\.cp-main:not\(\.prints-names\) \.cp-paper-gaps \{ display: none; \}/);
});

test('longer names or more of them make the letters smaller, and a list that is too long for one sheet is cut only where a part begins', () => {
  const rows = (n, korean, every = 10) => Array.from({ length: n }, (_, i) => ({ no: String(i), name: 'Left middle punch', korean, starts: i % every === 0 }));
  const short = namesSheets(rows(20, '지르기 Jireugi')), more = namesSheets(rows(45, '지르기 Jireugi')), long = namesSheets(rows(45, '걷는서기 앞주먹 가운데 바로 찌르기 Gunnun So Ap Joomuk Kaunde Baro Jirugi and much more of it'));
  assert.equal(short.size, 16); assert.ok(more.size < short.size && more.size >= 10); assert.deepEqual([short.first, more.first], [[0], [0]]);
  assert.equal(long.first.length, 2); assert.equal(long.first[1] % 10, 0); assert.ok(long.size >= 10);
  for (const laid of [short, more, long]) assert.ok(laid.air >= 0 && laid.air <= 2, `${laid.air}`);
});

test('each sheet in large print says which form it is and how many sheets there are, once, before its first pose', () => {
  for (const f of forms) {
    const p = open(f.id);
    choosePaper(p.$('#cp-paper')); p.choose('large'); p.choose('words'); p.choose('large');
    const list = [...p.$('.cp-poses').children].filter((li) => !li.classList.contains('cp-on-chart')), poses = list.filter((li) => li.id).length, sheets = sheetRows(poses, 'large', f.category === 'ata');
    assert.equal(p.$('.cp-hero .cp-on-large').textContent, `Sheet 1 of ${sheets.length}`, f.id);
    const lines = list.flatMap((li, i) => (li.id ? [] : [[li.textContent, list[i + 1].id]])); let first = 1;
    assert.deepEqual(lines, sheets.slice(0, -1).map((rows, i) => { first += rows * 3; return [`${titleOf(f)} · Sheet ${i + 2} of ${sheets.length}`, `pose-${first}`]; }), f.id);
    p.env.restore();
  }
});

test('the second sheet of a chart says which form it belongs to, and begins a row earlier where the last row would stand alone', () => {
  for (const f of forms) {
    const p = open(f.id); choosePaper(p.$('#cp-paper'));
    const list = [...p.$('.cp-poses').children], poses = p.all('.cp-poses li[id]').length, lines = p.all('.cp-sheet-line.cp-on-chart');
    assert.deepEqual(lines.map((li) => `${li.textContent}, ${list[list.indexOf(li) + 1].id}`), poses > 30 ? [`${titleOf(f)} · Sheet 2 of 2, pose-${sheetRows(poses, 'chart')[0] * 6 + 1}`] : [], `${f.id}: ${poses}`);
    p.env.restore();
  }
  assert.match(ruleIn(print, '.cp-main.prints-chart:not(.is-test):not(.prints-large) .cp-poses .cp-on-chart'), /display: block;.*break-before: page/);
  // “2 (kick 1 of 2) Right side kick” took three lines below a picture, and then only four rows fit on a sheet of Letter: printed and looked at with all 23 forms.
  assert.match(ruleIn(print, '.cp-main:is(.prints-chart, .prints-names):not(.is-test) .cp-no-word'), /display: none/);
  // Two in a row with the same name (Koryo’s side kicks, low and then high) read like a misprint without a count.
  assert.match(ruleIn(print, '.cp-main:is(.prints-chart, .prints-names):not(.is-test) .cp-name[data-count]::after'), /content: " \(" attr\(data-count\) "\)"/);
  for (const file of readdirSync(new URL('../companions/', import.meta.url)).filter((f) => f.endsWith('.html'))) {
    const rows = [...read(`companions/${file}`).matchAll(/<b class="cp-no">(\d+)[^]*?class="cp-name"(?: data-count="(\d of \d)")?>([^<]*)</g)].map((m) => m.slice(1));
    rows.forEach(([no, count, name], k) => { const same = rows.filter((r) => r[0] === no && r[2] === name); assert.equal(count, same.length > 1 ? `${same.indexOf(rows[k]) + 1} of ${same.length}` : undefined, `${file} ${no} ${name}`); });
  }
  assert.equal([...read('companions/koryo.html').matchAll(/data-count="/g)].length, 4);
  assert.match(read('companions/koryo.html'), /<b class="cp-no">2<span class="cp-no-word"> \(kick 1 of 2\)<\/span><\/b>/); assert.match(read('companions/koryo.html'), /A movement with more than one technique has its number more than once\./);
});

test('large print: pictures at least 4.5 cm high, three in a row, number, name and turn in 18 points, notes and parts in 14, and room between the columns', () => {
  const mm = (text, name) => Number(new RegExp(`${name}: ([\\d.]+)mm`).exec(text)[1]), pt = (text) => Number(/font-size: ([\d.]+)pt/.exec(text)[1]);
  const img = ruleIn(print, `${LARGE} .cp-fig img`), li = ruleIn(print, `${LARGE} .cp-poses li[id]`), list = ruleIn(print, `${LARGE} .cp-poses`);
  assert.ok(mm(img, 'height') >= 45); assert.ok(Math.abs(mm(img, 'width') / mm(img, 'height') - 26.5 / 31.8) < .01, 'cut like the pictures of the chart, so no figure is');
  assert.equal(pt(list), 18);
  for (const s of ['.cp-part', '.cp-segment', '.cp-sheet-note', '.cp-print-url']) assert.ok(pt(new RegExp(`prints-large:not\\(\\.is-test\\) \\${s}(?:, [^{]*)? \\{[^}]*`).exec(print)[0]) >= 14, s);
  assert.match(ruleIn(print, `${LARGE} .cp-part, ${LARGE} .cp-part.is-right`), /top: 45\.7mm; left: 0; right: auto;/, 'below the picture: on it the words ran over her head and the arrow');
  assert.match(ruleIn(print, `${LARGE} .cp-part ~ .cp-head`), /margin-top: 5\.4mm/);
  for (const s of ['.cp-head', '.cp-turn', '.cp-meta', '.cp-name']) assert.doesNotMatch(print, new RegExp(`prints-large[^{}]*\\${s} \\{[^}]*font-size`), `${s} has the size of the list`);
  assert.match(ruleIn(print, `${CHART} .cp-head, ${CHART} .cp-meta`), /font-size: inherit/);
  const side = Number(/@page \{ margin: \d+mm (\d+)mm; \}/.exec(print)[1]), space = 1.7, between = Number(/margin: 0 ([\d.]+)mm/.exec(li)[1]), column = mm(li, 'width') + between + space;   // two margins, and the space between two poses
  for (const width of [210, 215.9]) assert.equal(Math.floor((width - 2 * side + space) / column), 3, `${width}`);
  assert.ok(between + space >= 6, 'no line is read on into the next column');
  assert.match(ruleIn(print, `${LARGE} .cp-poses .cp-on-large`), /display: block;.*break-before: page/);
  assert.match(ruleIn(print, CHART), /min-width: 181\.5mm/, 'Safari prints larger otherwise, and one picture of each row has no room');
  assert.match(sheetCss.slice(0, sheetCss.indexOf('@media print')), /\.cp-no, \.cp-sheet-no, \.cp-sheet-line \{ display: none; \}/, 'on the screen nothing of this is seen');
});

test('the number of the movement comes first and bold on all three sheets, and the number of the pose, which is another one, is not printed', () => {
  assert.match(ruleIn(print, '.cp-no'), /display: inline/); assert.match(ruleIn(print, '.cp-head a, .cp-page-note, .cp-meaning'), /display: none/);
  for (const f of forms) assert.match(read(`companions/${f.id}.html`), /<p class="cp-note cp-paper-note">The bold number is the number of the movement\./, f.id);
  assert.doesNotMatch(print, /\.cp-no(?![\w-])[^{}]*\{[^}]*(display: none|font-weight)/);
});

test('“Words only” prints all its words larger for a reader who has chosen larger letters, not the headings alone', () => {
  // Every size outside the charts, the test sheet and the space for a kihap counts in rem or em. A fixed one stays small.
  const fixed = [...print.matchAll(/\n {2}([^{}\n]+) \{([^}]*)\}/g)].filter(([, s, r]) => /font-size: [\d.]+(pt|px|mm)/.test(r) && !/prints-(chart|large|names)|is-test/.test(s)).map((m) => m[1]);
  assert.deepEqual(fixed, []);
  assert.match(ruleIn(print, 'body'), /font-size: [\d.]+rem/);
  assert.match(ruleIn(print, '.cp-floor'), /flex-wrap: wrap/, 'the words about the map go below it when they need the room');
  assert.match(ruleIn(print, '.cp-sources, .cp-floor p'), /break-inside: avoid/, 'no last sheet with a single line');
  assert.doesNotMatch(/\.cp-fig span \{[^}]*\}/.exec(sheetCss)[0], /(font-size|line-height): \d+px/, 'the arrow on the screen grows, too');
});

test('every lesson leads to its sheet in the row above the player, so that the player does not move down', () => {
  for (const f of forms) {
    const html = read(f.lessonUrl), row = /<div class="lesson-ways">(.*?)<\/div>/.exec(html);
    assert.ok(row && row.index < html.indexOf('class="player-card'), f.id);
    assert.deepEqual([...row[1].matchAll(/<a class="back-link(?: lesson-print)?" href="([^"]+)">(.*?)<\/a>/g)].map((m) => [m[1], m[2].replace(/<[^>]+>/g, '')]),
      [['/forms.html', '← Forms library'], ['#about-form', 'What it means'], [`/companions/${f.id}.html`, 'Print this form']], f.id);
  }
  const css = read('css/lesson.css'), link = /\.lesson-ways \.lesson-print \{([^}]*)\}/.exec(css)[1];
  assert.match(link, /min-width: 44px;/); assert.match(link, /height: 44px;/); assert.match(link, /flex-wrap: wrap;/); assert.match(link, /overflow: hidden;/, '“this form” leaves first, and is still said');
});

test('the links to the sheets say what a visitor gets there', () => {
  for (const file of ['index.html', 'forms.html', 'start-here.html', 'layout/footer.html']) {
    const links = [...read(file).matchAll(/<a[^>]* href="\/companions\.html"[^>]*>(.*?)<\/a>/g)].map((m) => m[1]);
    assert.ok(links.length, file); for (const text of links) assert.match(text, /^Print a form/, file);
  }
  assert.match(read('companions.html'), /<h1>Print a form, or read it<\/h1><p>Choose a form, then choose what to print:<\/p>\s*<ul class="cp-kinds" role="list">/);
});

test('“Print a form” names the kinds as the page of a form does, each with the sheets that it takes for all 23 forms', () => {
  const said = [...read('companions.html').matchAll(/<li><strong>([^<]+):<\/strong> ([^<]+)<\/li>/g)].map(([, kind, sheets]) => [kind, sheets]);
  assert.deepEqual(said, [['With pictures', '1 or 2 sheets of paper'], ['Large print, with pictures', '3 to 6 sheets'], ['Large print, words only', 'about 3 to 8 sheets'], ['Words only', 'about 3 to 6 sheets'], ['Names only', '1 sheet, or 2 for Yul-Gok']]);
  assert.deepEqual(said.map(([kind]) => kind), [...read('companions/koryo.html').matchAll(/<input type="radio"[^>]* name="cp-paper"[^>]*> ([^<]+)<\/label>/g)].map(([, kind]) => kind), 'in the same order');
  for (const [kind] of said) assert.ok(read('companions/koryo.html').includes(`> ${kind}</label>`), kind);
  // The chart, the large print and the names have a fixed place for every line, so every browser prints as many sheets as the page has lines “Sheet 1 of 2”.
  const count = Object.fromEntries(forms.map((f) => {
    const p = open(f.id); p.$('.cp-poses').style.setProperty = () => {}; choosePaper(p.$('#cp-paper')); p.choose('large'); p.choose('names');
    const sheets = ['chart', 'large', 'names'].map((kind) => 1 + p.all(`.cp-sheet-line.cp-on-${kind}`).length); p.env.restore(); return [f.id, sheets];
  }));
  const span = (i) => { const all = Object.values(count).map((sheets) => sheets[i]); return [Math.min(...all), Math.max(...all)]; };
  assert.deepEqual([span(0), span(1)], [[1, 2], [3, 6]]); assert.deepEqual(Object.keys(count).filter((id) => count[id][2] !== 1), ['yul-gok']); assert.equal(count['yul-gok'][2], 2);
  // Words flow, and each browser breaks the lines a little differently: counted on PDFs of all forms, for Letter and A4, and said with “about”.
});

test('the site search leads to the sheets for large print, big letters, sheets, printing and PDF', () => {
  const site = prepareSite(JSON.parse(read('data/search-index.json')));
  const first = (q) => searchSite(site, q).groups[0]?.items[0]?.href;
  for (const q of ['companion', 'companions', 'bigger letters', 'larger print', 'large font', 'large print', 'big letters', 'large letters', 'big print', 'print', 'sheet', 'sheets', 'PDF', 'print a form', 'form sheet', 'large print forms']) assert.equal(first(q), '/companions.html', q);
  for (const q of ['songahm 2 sheet', 'songahm 2 companion']) assert.equal(first(q), '/companions/songahm-2.html', q);
  // The names of one form as a list on paper. Without a word for paper the list stands in the lesson, with a way to the printed one.
  for (const [q, id] of [['taegeuk 4 names list', 'taegeuk-4'], ['korean names koryo to print', 'koryo'], ['list of moves koryo pdf', 'koryo'], ['do-san names pdf', 'do-san']]) assert.equal(first(q), `/companions/${id}.html#names`, q);
  assert.equal(searchSite(site, 'names of koryo moves').groups[0].items[0].more.href, '/companions/koryo.html#names'); assert.equal(first('koryo pdf'), '/companions/koryo.html');
  assert.doesNotMatch(searchSite(site, 'songahm 2 names pdf').groups[0].items[0].note, /Korean/, 'ATA’s names have no Korean ones beside them');
  // The moves in large print or on a chart are not the names, whose letters are the smallest of all for a long form. Who says “names” or “list” gets them.
  for (const q of ['large print koryo moves', 'koryo movements large print', 'large print of the moves of koryo', 'large print of koryo']) assert.equal(first(q), '/companions/koryo.html#large', q);
  for (const q of ['koryo moves chart', 'koryo moves poster', 'all moves of koryo poster']) assert.equal(first(q), '/companions/koryo.html', q);
  for (const q of ['koryo names large print', 'koryo moves pdf', 'koryo names chart']) assert.equal(first(q), '/companions/koryo.html#names', q);
  assert.equal(first('koryo moves'), '/koryo.html', 'nothing about paper'); assert.equal(first('moves in koryo'), '/koryo.html#moves-title');
  // Asked for in large print, the answer says so and opens the sheet with that choice made.
  for (const q of ['songahm 2 large print', 'songahm 2 in large letters', 'songahm 2 bigger letters']) {
    assert.equal(first(q), '/companions/songahm-2.html#large', q); assert.equal(searchSite(site, q).groups[0].items[0].title, 'Songahm 2: large print', q);
  }
});

test('a page without a print style of its own prints without header, footer and buttons; a page that has one says so on its body', () => {
  const styles = (html) => [...html.matchAll(/<link rel="stylesheet" href="\/([^"?]+)/g)].map((m) => m[1]).filter((f) => f !== 'styles.css' && existsSync(new URL('../' + f, import.meta.url)));
  let own = 0;
  for (const page of pages) {
    const html = read(page.file), has = styles(html).some((f) => read(f).includes('@media print'));
    assert.equal(/<body[^>]* data-paper="own"/.test(html), has, page.file); own += has && !page.file.startsWith('belts/');
  }
  assert.ok(own > 23 && own < pages.filter((page) => !page.file.startsWith('belts/')).length / 2, `${own}`);   // the pages of the belts share one style
  assert.match(read('companions/koryo.html'), /data-paper="own"/);
  const hidden = /body:not\(\[data-paper\]\) :is\(([^{]*)\) \{ display: none !important; \}/.exec(general)[1].split(', ');
  for (const s of ['.navbar', '.footer', '.skip-link', '.btn', 'button:not(.move-row)', 'input', 'select']) assert.ok(hidden.includes(s), s);
  // Nothing in this block may reach a page with a print style of its own, except the parts that only a lesson or the home page has.
  for (const [, s] of general.matchAll(/\n {2}([^{}\n/]+) \{/g)) for (const one of s.replace(/:is\(.*\)/, '').split(', ')) assert.match(one, /^(body:not\(\[data-paper\]\)|\.form-scroll|\.lesson-|\.player-card|\.move-|\.info-section)/, one);
});

test('no page prints the header and the footer of the site: a page with a print style of its own hides them itself', () => {
  const printed = (css) => css.split(/(?=@media print)/).slice(1).join('').replace(/\/\*[^]*?\*\//g, ''), sheets = (html) => [...html.matchAll(/<link rel="stylesheet" href="\/([^"?]+)/g)].map((m) => m[1]).filter((f) => f !== 'styles.css');
  let own = 0;
  for (const file of [...pages.map((page) => page.file), 'companions/koryo.html', 'techniques/front-kick.html']) {
    const html = read(file); if (!/<body[^>]* data-paper="own"/.test(html)) continue;
    const gone = [...sheets(html).map((f) => printed(read(f))).join('\n').matchAll(/([^{}]+)\{[^{}]*display: none/g)].map(([, selector]) => selector).join(','); own += 1;
    for (const part of [/(^|[\s,(])(\.navbar|header)\b/, /(^|[\s,(])(\.footer|footer)\b/, /\.skip-link/]) assert.match(gone, part, file);
  }
  assert.ok(own > 23, `${own}`);
});

test('the videos and the pages about refereeing print as text: nothing to filter, turn, play or jump with, and every video', () => {
  const gone = [...general.matchAll(/body:not\(\[data-paper\]\) :is\(([^{]*)\) \{ display: none !important; \}/g)].map((m) => m[1]).join(', ').split(', ');
  for (const [file, parts] of [['videos.html', ['vg-filters', 'vg-thumb', 'vg-jump']], ['referee.html', ['rf-bar-tools', 'rf-controls', 'rf-hint', 'rf-list']], ['referee-guide.html', ['rg-toc']]]) {
    assert.match(read(file), /<body data-page="\w+">/, file);
    for (const part of parts) { assert.match(read(file), new RegExp(`class="[^"]*\\b${part}\\b`), `${file}: ${part}`); assert.ok(gone.includes(`.${part}`), part); }
  }
  assert.match(general, /\.vg-card\[hidden\] \{ display: inline-block;/, 'also one that a filter hides on the screen');
  // The long table may go on on the next sheet. “table” makes the rule as strong as the one that keeps tables whole.
  assert.match(general, /\n {2}body:not\(\[data-paper\]\) table\.rg-table \{ break-inside: auto;/);
  assert.ok(general.indexOf('table.rg-table {') > general.indexOf(':is(li, table, tr'), 'and it comes later');
});

test('the word list prints like a dictionary, three words in a row, not as the cards of the screen: 12 sheets instead of 28', () => {
  const percent = (selector) => Number(/width: ([\d.]+)%/.exec(ruleIn(general, selector))[1]);
  assert.ok(percent('body:not([data-paper]) .gl-list:not(.gl-list-short) > *') + .8 < 100 / 3); assert.ok(percent('body:not([data-paper]) .gl-list-short > *') + .8 < 25);
  const entry = ruleIn(general, 'body:not([data-paper]) .gl-entry'), size = Number(/font-size: ([\d.]+)pt/.exec(entry)[1]);
  assert.ok(size >= 9 && size < 10, 'small, but not too small to read'); assert.match(entry, /border: 0; border-top: \.5pt solid/);
  assert.match(ruleIn(general, 'body:not([data-paper]) .gl-see'), /display: none/, 'paper cannot open a lesson');
  assert.match(read('glossary.html'), /<a [^>]*href="\/words\.html#short-list"[^>]*>[^<]*Short list to print/, 'and the short list, two sheets, is offered above the words');
});

test('a printed lesson has its whole list of poses, also from Study view', () => {
  assert.match(general, /\.move-panel, \.move-list \{ max-height: none !important; overflow: visible !important; \}/);
  assert.match(general, /\.lesson-top, \.move-panel, \.info-section \{ display: block !important; \}/, 'Study view hides them on the screen');
  const screen = read('css/lesson.css').replace(/\/\*[^]*?\*\//g, '');
  assert.match(screen, /\.move-list[^{}]*\{[^}]*(max-height|overflow)/, 'on the screen the list scrolls in its own box');
  assert.doesNotMatch(/\.player-card,[^{]*/.exec(general)[0], /\.move-(panel|list|row)[ ,]/);
  for (const f of forms) assert.match(read(f.lessonUrl), /id="move-list"/, f.id);
  // A sheet is as narrow as a small screen. The fade that shows on such a screen that the list goes on lay over the last movements on paper, white on white.
  const media = /@media ([^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g;
  assert.deepEqual([...screen.matchAll(media)].filter(([, , rules]) => /\.move-list-all \{ display: block/.test(rules)).map(([, query]) => query.trim()), ['screen and (max-width: 960px)']);
  assert.match(screen.replace(media, ''), /\.move-list-all \{ display: none; \}/);
});

test('on paper nothing is left of a choice that can only be made on a screen: “Practice now” without a practice, and the kinds of techniques', () => {
  const rule = /body:not\(\[data-paper\]\) :is\((\.nm-setup[^{]*)\) \{ display: none !important; \}/.exec(general)[1].split(', ');
  for (const s of ['.pt-make', '.pt.is-choice', '.tf-kinds', '.tf-all']) assert.ok(rule.includes(s), s);
  assert.match(read('practice.html'), /<section class="container pt" id="pr-today"/); assert.match(read('practice.html'), /class="pt-make"/);
  assert.match(read('techniques.html'), /class="tf-kinds"/); assert.match(read('techniques.html'), /class="tf-all"/);
});

test('the first lines of the sheets of one print never show in another: only a pose is laid out as a picture in a row', () => {
  // Without [id] the line “Sheet 2 of 2” of the chart stood in large print like an empty pose and pushed one row to another sheet.
  assert.doesNotMatch(print, /prints-(chart|large)[^{}]*\.cp-poses li \{/);
  for (const [, selector] of sheetCss.matchAll(/([^{}]*\.cp-poses li) \{[^}]*display:/g)) assert.fail(selector);
});

test('in large print the arrow stands at the edge of its own picture, and the kihap below it, never nearer to the next picture', () => {
  const mm = (text, name) => Number(new RegExp(`[ {]${name}: ([\\d.]+)mm`).exec(text)?.[1]);
  const width = mm(ruleIn(print, `${LARGE} .cp-fig img`), 'width'), arrow = ruleIn(print, `${LARGE} .cp-fig span`), left = mm(arrow, 'left');
  assert.ok(left >= width && left <= width + 2, `the arrow begins at ${left} mm, the picture ends at ${width} mm`);
  assert.doesNotMatch(arrow, /right:/);
  assert.doesNotMatch(ruleIn(print, `${LARGE} .cp-kihap`), /position|float/, 'a word in the text of its pose');
});

test('the choice of the sheet comes before the button that prints it, and a link to #large or #names makes it', () => {
  for (const f of forms) { const html = read(`companions/${f.id}.html`); assert.ok(html.indexOf('id="cp-paper-words"') < html.indexOf(' data-print hidden>Print this sheet<'), f.id); }
  for (const f of forms) assert.match(read('companions.html'), new RegExp(`<a href="/companions/${f.id}\\.html#large">large print</a> · <a href="/companions/${f.id}\\.html#names">names only</a>`), f.id);
  const plain = open('koryo'); choosePaper(plain.$('#cp-paper')); assert.ok(!plain.has('.cp-main', 'prints-large')); plain.env.restore();
  const asked = open('koryo', '#large'); choosePaper(asked.$('#cp-paper'));
  assert.ok(asked.$('#cp-paper-large').checked && asked.has('.cp-main', 'prints-large')); asked.env.restore();
});

/* The selectors in the general block that have a declaration. */
const generalWith = (declaration) => [...general.matchAll(/\n {2}body:not\(\[data-paper\]\) :is\((.*)\)( > \*)? \{([^}]*)\}/g)].filter((m) => m[3].includes(declaration)).map((m) => m[1].split(', ').map((one) => one + (m[2] || ''))).flat();

test('on an ordinary page no box is cut in two, and no heading or small line above one stays behind alone', () => {
  const whole = generalWith('break-inside: avoid'), kept = generalWith('break-after: avoid');
  for (const s of ['li', 'table', 'tr', 'figure', 'article', '.card', '.pair-card', '.gl-entry', '.founder-teaser', '.content-note', '.notice', 'h2']) assert.ok(whole.includes(s), s);
  for (const s of ['h2', 'h3', '.section-label', '.section-header', '.style-header']) assert.ok(kept.includes(s), s);
  assert.match(ruleIn(general, 'body:not([data-paper]) .section-label'), /display: block/, 'the rule does not hold for a box within a line');
});

test('on paper the lists of cards are no grids, because Safari cuts those wherever a sheet ends', () => {
  const blocks = generalWith('display: block; overflow: visible'), inLine = generalWith('display: inline-block');
  for (const s of ['.grid-3', '.forms-layout', '.forms-grid', '.form-scroll', '.gl-list', '.tb-list', '.pair-cards', '.route-cards', '.sh-paths', '.sh-styles', '.sh-tools', '.tf-groups', '.ss-list', '.bt-main', '.preview-layout']) assert.ok(blocks.includes(s), s);
  for (const s of ['.forms-grid', '.form-scroll', '.gl-list', '.tb-list', '.sh-glossary']) { assert.ok(inLine.includes(`${s} > *`), s); assert.ok(generalWith('orphans: 1; widows: 1').includes(s), `${s}: a row is one line`); }
  assert.ok(generalWith('padding-bottom: 0 !important').includes('main > :last-child'), 'the space below the last words would be an empty sheet');
});

test('a sheet of a page without a print style of its own says at its end where it is from; an event shows its official page', () => {
  const site = read('js/site.js'), css = read('styles.css');
  assert.match(site, /if \(!document\.body\.dataset\.paper\) document\.body\.append\?\.\(h\('p', \{ class: 'container paper-address' \}, `https:\/\/tkdflow\.com\$\{window\.location\?\.pathname \|\| '\/'\}`\)\);/);
  assert.match(css, /\n\.paper-address \{ display: none; \}\n@media print \{ \.paper-address \{ display: block;[^}]*\} \.ep-event h4 a\[href\^="http"\]::after \{ content: " \(" attr\(href\) "\)";/, 'not on the screen');
  for (const words of ['.on-screen', '.gl-groups', '.lesson-test-ways', 'details:not([open]):not(.tf-group)']) assert.ok(general.includes(words), `${words} stays off the paper`);
  assert.match(read('koryo.html'), /<span class="on-screen">Each name opens that movement in this lesson\.<\/span>/);
});
