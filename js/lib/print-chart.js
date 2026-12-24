/* A text version on paper: as a chart with a picture of every pose, the same in large print, in words only, or as a list of the names. The pictures of a page load
   as the reader comes near them; paper has no “near”, so all of them have to be there before the page is printed. */

import { h } from './dom.js';

const PATIENCE = 8000;   // ms: after that the page prints with the pictures it has
const LOADING = 'Getting the pictures…';

const imagesOf = (chart) => [...chart.querySelectorAll('.cp-fig img')];
const isThere = (img) => img.complete && img.naturalWidth > 0, hasFailed = (img) => img.complete && !img.naturalWidth;

/* While the test is on, the page prints as a sheet to fill in, without pictures. */
const wantsChart = (chart) => !!chart && !chart.classList.contains('is-test') && !['words', 'large-words', 'names'].some((kind) => document.querySelector(`#cp-paper-${kind}`)?.checked);

/** A chart needs its pictures. One or two that cannot be loaded leave an empty place; with more, or while some are still on their way, the
    words are the better print. */
export function canPrintChart(chart) {
  const images = imagesOf(chart), lost = images.filter((img) => !isThere(img));
  return lost.every(hasFailed) && lost.length * 10 <= images.length;
}

/** Asks for every picture of the chart now, also again for those that failed. Gives those that are not there yet. */
export function fetchPictures(chart) {
  const waiting = imagesOf(chart).filter((img) => !isThere(img));
  for (const img of waiting) {
    img.loading = 'eager';
    if (hasFailed(img)) img.setAttribute('src', img.getAttribute('src'));   // nothing more would come from it otherwise, and Print would wait in vain
  }
  return waiting;
}

// How many poses stand in a row, and how many rows on a sheet at most: css/companion.css
const LAYOUT = { chart: { row: 6, rows: 5 }, large: { row: 3, rows: 3 } };
/** How many rows each sheet gets. In large print the title and the notes fill a part of the first sheet: it gets a row less where that costs no
 *  sheet more, and always with the note about ATA's names (`noted`). No row stands alone on the last sheet: the sheet before gives it one. */
export function sheetRows(poses, kind, noted = false) {
  const { row, rows: most } = LAYOUT[kind], rows = Math.ceil(poses / row), first = kind === 'large' && (noted || rows % most) ? most - 1 : most;
  const sheets = [first, ...Array(Math.max(0, Math.ceil((rows - first) / most))).fill(most)], last = sheets.length - 1;
  sheets[last] -= sheets.reduce((a, b) => a + b) - rows;
  if (last && sheets[last] === 1) { sheets[last - 1]--; sheets[last]++; }
  return sheets;
}

/* “Names only”: a row for each pose, on one sheet in the largest letters that fit there on Letter (wide and low) and on A4 (narrow and high). css/companion.css
   makes the rows as high as they are here. A few millimeters stay free for browsers that print a little larger. */
const NAMES = { sizes: [16, 15, 14, 13, 12, 11, 10], papers: [{ width: 187, height: 253 }, { width: 181.5, height: 271 }], head: 17.5, rule: .2, line: 1.12, space: .06 };   // points; mm; then em
/** About how wide a text is in the site's font, in em. A little too much, for a browser that prints in another one. */
const WIDTHS = [[/[\u1100-\uD7A3]/, .9], [/[mwMW]/, .92], [/[A-Z#\d]/, .69], [/[ijlI .,:·]/, .3], [/[frt()]/, .39], [/-/, .47]];
const widthOf = (text) => [...text].reduce((sum, c) => sum + (WIDTHS.find(([letters]) => letters.test(c))?.[1] ?? .6), 0);
/** How many lines a name needs: a browser breaks it after a space or a hyphen. */
function linesOf(text, room) {
  let lines = 1, used = 0;
  for (const part of text.match(/[^ -]*[ -]?/g)) {
    const width = widthOf(part);
    if (used && used + widthOf(part.trimEnd()) > room) { lines += 1; used = 0; }
    used += width;
  }
  return lines;
}
/** How the names are laid out: the size of the letters in points, the widths of the columns with the numbers and the English names in em, the free space of each row in mm, and
    the first row of each sheet. A form that needs letters under 10 points for one sheet gets two, and the second begins where a part of the form begins.
    rows: no, name, korean, and `starts` where a part begins. */
export function namesSheets(rows) {
  const widest = (what) => Math.max(...rows.map((row) => widthOf(row[what]))) + .8, number = widest('no'), column = widest('name');
  /** What is left of the lower of the two papers, with these rows on it. */
  const left = (size, some) => {
    const em = size * .3528;
    return Math.min(...NAMES.papers.map(({ width, height }) => some.reduce((rest, { korean }) => (
      rest - (linesOf(korean, width / em - number - column) * NAMES.line + NAMES.space) * em - NAMES.rule), height - NAMES.head)));
  };
  const laid = (size, first) => {
    const sheets = first.map((from, i) => rows.slice(from, first[i + 1]));
    return { size, number, column, first, air: Math.min(2, ...sheets.map((some) => left(size, some) * .8 / some.length)) };
  };
  const one = NAMES.sizes.find((size) => left(size, rows) >= 0);
  if (one) return laid(one, [0]);
  const middle = rows.length / 2, starts = rows.map((_, i) => i).filter((i) => i && rows[i].starts).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  for (const size of NAMES.sizes) {
    const second = starts.find((i) => left(size, rows.slice(0, i)) >= 0 && left(size, rows.slice(i)) >= 0);
    if (second) return laid(size, [0, second]);
  }
  return { size: 11, number, column, first: [0], air: 0 };   // no form is so long: the browser would begin a new sheet where the paper ends
}
function markNames(chart) {
  const list = chart.querySelector('.cp-poses'), said = (li, name) => li.querySelector(name)?.textContent || '';
  const { size, number, column, air, first } = namesSheets([...list.querySelectorAll('li[id]')].map((li) => ({ no: said(li, '.cp-no').replace(/ \(.*$/, ''), name: said(li, '.cp-name') + (li.querySelector('.cp-name')?.dataset.count ? ' (1 of 2)' : ''), korean: said(li, '.cp-ko') || said(li, '.cp-also'), starts: !!li.querySelector('.cp-part') })));
  for (const [name, value] of [['size', `${size}pt`], ['number', `${number.toFixed(1)}em`], ['column', `${column.toFixed(1)}em`], ['air', `${(air / 2).toFixed(2)}mm`]]) list.style.setProperty(`--names-${name}`, value);
  if (first.length > 1) markSheets(chart, 'names', first);
}

/** Writes “Songahm 2 · Sheet 2 of 3” where each sheet begins. A browser can neither count the sheets nor repeat the name by itself,
    and Safari does not break a grid between two sheets. The lines are seen on paper only. */
function markSheets(chart, kind, first) {
  const list = chart.querySelector('.cp-poses'), rows = [...list.querySelectorAll('li[id]')], own = ` cp-on-${kind}`;
  const heading = document.querySelector('.cp-hero h1'), name = heading.childNodes[0].textContent.trim(), line = (n) => `Sheet ${n} of ${first.length}`;
  heading.parentNode.insertBefore(h('p', { class: 'cp-meta-line cp-sheet-no' + own, text: line(1) }), heading.nextSibling);
  first.forEach((row, i) => { if (i) list.insertBefore(h('li', { class: 'cp-sheet-line' + own, text: `${name} · ${line(i + 1)}` }), rows[row]); });
}
/** The first pose of each sheet of a chart. */
function firstPoses(poses, kind, noted) {
  let next = 0;
  return sheetRows(poses, kind, noted).map((rows) => { const first = next; next += rows * LAYOUT[kind].row; return first; });
}

/** The choice beside the Print button: “With pictures”, “Large print” with pictures or with all the words, “Words only” or “Names only”. */
export function choosePaper(paper) {
  const chart = document.querySelector('.cp-main'), hero = document.querySelector('.cp-hero'), chosen = (kind) => paper.querySelector(`#cp-paper-${kind}`).checked, count = chart.querySelectorAll('.cp-poses li[id]').length;
  const print = (...kinds) => {
    const sheet = chart.classList.contains('is-test');   // the head of the sheet to fill in is not the head of a chart
    for (const name of ['chart', 'large', 'large-words', 'names']) {
      chart.classList.toggle(`prints-${name}`, kinds.includes(name));
      hero.classList.toggle(`prints-${name}`, kinds.includes(name) && !sheet);
    }
  };
  const apply = () => {
    if (chosen('large') && !hero.querySelector('.cp-on-large')) markSheets(chart, 'large', firstPoses(count, 'large', !!chart.querySelector('.cp-sheet-note')));
    if (chosen('names') && !hero.querySelector('.cp-on-names')) markNames(chart);
    if (chosen('names')) print('names'); else if (chosen('large-words')) print('large-words'); else print(!chosen('words') && 'chart', chosen('large') && 'large');
    chart.classList.remove('lacks-pictures');
  };
  // The second sheet of a chart says which form it belongs to, and begins a row earlier where the last row would stand alone.
  const first = firstPoses(count, 'chart');
  if (first.length > 1) markSheets(chart, 'chart', first);
  paper.addEventListener('change', apply);
  // The print command of the browser itself does not wait. Asking for the pictures here would be too late, and Safari then prints blank sheets.
  window.addEventListener('beforeprint', () => {
    apply();
    if (!wantsChart(chart) || canPrintChart(chart)) return;
    print();
    chart.classList.add('lacks-pictures');   // the words then say how to get the chart
  });
  window.addEventListener('afterprint', apply);
  // A link to “Large print” ends in #large, one to the names in #names. Whoever comes back to the page finds the choice as it was left.
  if (['#large', '#names'].includes(location.hash) && globalThis.performance?.getEntriesByType?.('navigation')[0]?.type !== 'back_forward') paper.querySelector(`#cp-paper-${location.hash.slice(1)}`).checked = true;
  paper.hidden = false;
  apply();   // some browsers remember the choice when the page is opened again
}

/** Prints the page as soon as the pictures it needs are there. */
export function printPage(button) {
  const chart = document.querySelector?.('.cp-main'), waiting = wantsChart(chart) ? fetchPictures(chart) : [];
  if (!waiting.length) return window.print();
  if (button.getAttribute('aria-disabled') === 'true') return undefined;   // pressed twice
  const label = button.textContent, settled = (img) => new Promise((done) => { for (const type of ['load', 'error']) img.addEventListener(type, done, { once: true }); });
  button.setAttribute('aria-disabled', 'true');
  button.textContent = LOADING;
  return Promise.race([Promise.all(waiting.map(settled)), new Promise((done) => { setTimeout(done, PATIENCE); })]).then(() => {
    button.removeAttribute('aria-disabled');
    button.textContent = label;
    window.print();
  });
}
