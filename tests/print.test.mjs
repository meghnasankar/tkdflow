/* Paper: large print and the lines that begin each sheet of a form, letters that grow with the reader's choice, the way to the sheets, and the
   print style of every page that has none of its own. How the sheets look was checked by eye on real PDFs (docs/pose-pictures.md). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { choosePaper, sheetRows } from '../js/lib/print-chart.js';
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
  const choose = (kind) => { for (const each of ['pictures', 'large', 'words']) $(`#cp-paper-${each}`).checked = each === kind; $('#cp-paper').dispatchEvent(env.event('change')); };
  return { env, $, has, choose, all: (s) => env.doc.querySelectorAll(s) };
}

test('the rows of a form are shared out so that no sheet has a single one', () => {
  assert.deepEqual(sheetRows(25, 'large'), [3, 3, 3]); assert.deepEqual(sheetRows(20, 'large'), [3, 2, 2]); assert.deepEqual(sheetRows(28, 'large'), [3, 3, 2, 2]);
  assert.deepEqual(sheetRows(31, 'chart'), [4, 2]); assert.deepEqual(sheetRows(25, 'chart'), [5]); assert.deepEqual(sheetRows(52, 'chart'), [5, 4]);
  for (const [kind, row, most] of [['chart', 6, 5], ['large', 3, 3]]) for (let poses = row * 2; poses < 80; poses++) {
    const sheets = sheetRows(poses, kind);
    assert.equal(sheets.reduce((a, b) => a + b), Math.ceil(poses / row), `${kind} ${poses}`); assert.ok(sheets.every((n) => n > 1 && n <= most), `${kind} ${poses}: ${sheets}`);
  }
});

test('“Large print” stands between the other two choices on every sheet page, and prints the chart larger', () => {
  for (const f of forms) {
    const labels = [...read(`companions/${f.id}.html`).matchAll(/<input type="radio" id="cp-paper-(\w+)" name="cp-paper"[^>]*>\s*([^<]+)</g)].map((m) => [m[1], m[2].trim()]);
    assert.deepEqual(labels, [['pictures', 'With pictures'], ['large', 'Large print'], ['words', 'Words only']], f.id);
  }
  const p = open('koryo');
  choosePaper(p.$('#cp-paper')); assert.ok(p.has('.cp-main', 'prints-chart') && !p.has('.cp-main', 'prints-large'));
  p.choose('large'); for (const part of ['.cp-main', '.cp-hero']) assert.ok(p.has(part, 'prints-chart') && p.has(part, 'prints-large'), part);
  p.$('.cp-main').classList.add('is-test'); p.env.win.dispatchEvent(p.env.event('beforeprint')); assert.ok(!p.has('.cp-hero', 'prints-large') && !p.has('.cp-hero', 'prints-chart'), 'the test sheet is not “Sheet 1 of 6”');
  p.$('.cp-main').classList.remove('is-test'); p.choose('large'); assert.ok(p.has('.cp-hero', 'prints-large'));
  p.choose('words'); for (const part of ['.cp-main', '.cp-hero']) assert.ok(!p.has(part, 'prints-chart') && !p.has(part, 'prints-large'), part);
  p.env.restore();
});

test('each sheet in large print says which form it is and how many sheets there are, once, before its first pose', () => {
  for (const f of forms) {
    const p = open(f.id);
    choosePaper(p.$('#cp-paper')); p.choose('large'); p.choose('words'); p.choose('large');
    const list = [...p.$('.cp-poses').children].filter((li) => !li.classList.contains('cp-on-chart')), poses = list.filter((li) => li.id).length, sheets = sheetRows(poses, 'large');
    assert.equal(p.$('.cp-hero .cp-on-large').textContent, `Sheet 1 of ${sheets.length}`, f.id);
    const lines = list.flatMap((li, i) => (li.id ? [] : [[li.textContent, list[i + 1].id]])); let first = 1;
    assert.deepEqual(lines, sheets.slice(0, -1).map((rows, i) => { first += rows * 3; return [`${f.name} · Sheet ${i + 2} of ${sheets.length}`, `pose-${first}`]; }), f.id);
    p.env.restore();
  }
});

test('the chart with six in a row begins its second sheet earlier only where the last row would stand alone', () => {
  for (const f of forms) {
    const p = open(f.id); choosePaper(p.$('#cp-paper'));
    const poses = p.all('.cp-poses li[id]').length, alone = poses > 30 && poses <= 36;
    assert.deepEqual([...p.all('.cp-sheet-line.cp-on-chart')].map((li) => li.textContent), alone ? [`${f.name} · Sheet 2 of 2`] : [], `${f.id}: ${poses}`);
    p.env.restore();
  }
  assert.match(ruleIn(print, '.cp-main.prints-chart:not(.is-test):not(.prints-large) .cp-poses .cp-on-chart'), /display: block;.*break-before: page/);
});

test('large print: pictures at least 4.5 cm high, three in a row, number, name and turn in 16 points or more, and three rows fit on a sheet', () => {
  const mm = (text, name) => Number(new RegExp(`${name}: ([\\d.]+)mm`).exec(text)[1]), pt = (text) => Number(/font-size: ([\d.]+)pt/.exec(text)[1]);
  const img = ruleIn(print, `${LARGE} .cp-fig img`), li = ruleIn(print, `${LARGE} .cp-poses li[id]`), list = ruleIn(print, `${LARGE} .cp-poses`);
  assert.ok(mm(img, 'height') >= 45); assert.ok(Math.abs(mm(img, 'width') / mm(img, 'height') - 26.5 / 31.8) < .01, 'cut like the pictures of the chart, so no figure is');
  assert.ok(pt(list) >= 16 && pt(list) <= 18);
  for (const s of ['.cp-head', '.cp-turn', '.cp-meta', '.cp-name']) assert.doesNotMatch(print, new RegExp(`prints-large[^{}]*\\${s} \\{[^}]*font-size`), `${s} has the size of the list`);
  assert.match(ruleIn(print, `${CHART} .cp-head, ${CHART} .cp-meta`), /font-size: inherit/);
  const side = Number(/@page \{ margin: \d+mm (\d+)mm; \}/.exec(print)[1]), space = 1.6, column = mm(li, 'width') + 1.2 + space;   // two margins, and the space between two poses
  for (const width of [210, 215.9]) assert.equal(Math.floor((width - 2 * side + space) / column), 3, `${width}`);
  assert.match(ruleIn(print, `${LARGE} .cp-poses .cp-on-large`), /display: block;.*break-before: page/);
  assert.match(ruleIn(print, CHART), /min-width: 181\.5mm/, 'Safari prints larger otherwise, and one picture of each row has no room');
  assert.match(sheetCss.slice(0, sheetCss.indexOf('@media print')), /\.cp-no, \.cp-sheet-no, \.cp-sheet-line \{ display: none; \}/, 'on the screen nothing of this is seen');
});

test('the number of the movement comes first and bold on all three sheets, and the number of the pose, which is another one, is not printed', () => {
  assert.match(ruleIn(print, '.cp-no'), /display: inline/); assert.match(ruleIn(print, '.cp-head a, .cp-count, .cp-page-note'), /display: none/);
  for (const f of forms) assert.match(read(`companions/${f.id}.html`), /<p class="cp-note cp-paper-note">The bold number is the number of the movement\./, f.id);
  assert.doesNotMatch(print, /\.cp-no(?![\w-])[^{}]*\{[^}]*(display: none|font-weight)/);
});

test('“Words only” prints all its words larger for a reader who has chosen larger letters, not the headings alone', () => {
  // Every size outside the charts, the test sheet and the space for a kihap counts in rem or em. A fixed one stays small.
  const fixed = [...print.matchAll(/\n {2}([^{}\n]+) \{([^}]*)\}/g)].filter(([, s, r]) => /font-size: [\d.]+(pt|px|mm)/.test(r) && !/prints-(chart|large)|is-test/.test(s)).map((m) => m[1]);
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
  assert.match(read('companions.html'), /<h1>Print a form, or read it<\/h1><p>[^<]*the chart with pictures, large print with big letters and pictures, or the words only\./);
});

test('the site search leads to the sheets for large print, big letters, sheets, printing and PDF', () => {
  const site = prepareSite(JSON.parse(read('data/search-index.json')));
  const first = (q) => searchSite(site, q).groups[0]?.items[0]?.href;
  for (const q of ['companion', 'companions', 'bigger letters', 'larger print', 'large font', 'large print', 'big letters', 'large letters', 'big print', 'print', 'sheet', 'sheets', 'PDF', 'print a form', 'form sheet', 'large print forms']) assert.equal(first(q), '/companions.html', q);
  for (const q of ['songahm 2 sheet', 'songahm 2 companion']) assert.equal(first(q), '/companions/songahm-2.html', q);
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
    assert.equal(/<body[^>]* data-paper="own"/.test(html), has, page.file); own += has;
  }
  assert.ok(own > 23 && own < pages.length / 2, `${own}`);
  assert.match(read('companions/koryo.html'), /data-paper="own"/);
  const hidden = /body:not\(\[data-paper\]\) :is\(([^{]*)\) \{ display: none !important; \}/.exec(general)[1].split(', ');
  for (const s of ['.navbar', '.footer', '.skip-link', '.btn', 'button:not(.move-row)', 'input', 'select']) assert.ok(hidden.includes(s), s);
  // Nothing in this block may reach a page with a print style of its own, except the parts that only a lesson or the home page has.
  for (const [, s] of general.matchAll(/\n {2}([^{}\n/]+) \{/g)) for (const one of s.replace(/:is\(.*\)/, '').split(', ')) assert.match(one, /^(body:not\(\[data-paper\]\)|\.form-scroll|\.lesson-|\.player-card|\.move-|\.info-section)/, one);
});

test('a printed lesson has its whole list of poses, also from Study view', () => {
  assert.match(general, /\.move-panel, \.move-list \{ max-height: none !important; overflow: visible !important; \}/);
  assert.match(general, /\.lesson-top, \.move-panel, \.info-section \{ display: block !important; \}/, 'Study view hides them on the screen');
  const screen = read('css/lesson.css').replace(/\/\*[^]*?\*\//g, '');
  assert.match(screen, /\.move-list[^{}]*\{[^}]*(max-height|overflow)/, 'on the screen the list scrolls in its own box');
  assert.doesNotMatch(/\.player-card,[^{]*/.exec(general)[0], /\.move-(panel|list|row)[ ,]/);
  for (const f of forms) assert.match(read(f.lessonUrl), /id="move-list"/, f.id);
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

test('the choice of the sheet comes before the button that prints it, and a link to #large makes it', () => {
  for (const f of forms) { const html = read(`companions/${f.id}.html`); assert.ok(html.indexOf('id="cp-paper-words"') < html.indexOf(' data-print hidden>Print this sheet<'), f.id); }
  for (const f of forms) assert.match(read('companions.html'), new RegExp(`<a href="/companions/${f.id}\\.html#large">large print</a>`), f.id);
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
  assert.match(read('koryo.html'), /<span class="on-screen">Each name opens its pose in this lesson\.<\/span>/);
});
