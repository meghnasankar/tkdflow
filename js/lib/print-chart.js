/* A text version on paper: as a chart with a picture of every pose, the same in large print, or in words only. The pictures of a page load as the reader comes near
   them; paper has no “near”, so all of them have to be there before the page is printed. */

import { h } from './dom.js';

const PATIENCE = 8000;   // ms: after that the page prints with the pictures it has
const LOADING = 'Getting the pictures…';

const imagesOf = (chart) => [...chart.querySelectorAll('.cp-fig img')];
const isThere = (img) => img.complete && img.naturalWidth > 0, hasFailed = (img) => img.complete && !img.naturalWidth;

/* While the test is on, the page prints as a sheet to fill in, without pictures. */
const wantsChart = (chart) => !!chart && !chart.classList.contains('is-test') && !document.querySelector('#cp-paper-words')?.checked;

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
/** How many rows each sheet gets. No row stands alone on the last sheet: the sheet before gives it one. */
export function sheetRows(poses, kind) {
  const { row, rows: most } = LAYOUT[kind], rows = Math.ceil(poses / row), sheets = Array(Math.ceil(rows / most)).fill(most), last = sheets.length - 1;
  sheets[last] = rows - last * most;
  if (last && sheets[last] === 1) { sheets[last - 1]--; sheets[last]++; }
  return sheets;
}

/** Writes “Songahm 2 · Sheet 2 of 3” where each sheet begins. A browser can neither count the sheets nor repeat the name by itself,
    and Safari does not break a grid between two sheets. The lines are seen on paper only. */
function markSheets(chart, kind) {
  const list = chart.querySelector('.cp-poses'), rows = [...list.querySelectorAll('li[id]')], sheets = sheetRows(rows.length, kind), own = ` cp-on-${kind}`;
  const heading = document.querySelector('.cp-hero h1'), name = heading.childNodes[0].textContent.trim(), line = (n) => `Sheet ${n} of ${sheets.length}`;
  heading.parentNode.insertBefore(h('p', { class: 'cp-meta-line cp-sheet-no' + own, text: line(1) }), heading.nextSibling);
  sheets.slice(0, -1).reduce((first, count, i) => {
    const next = first + count * LAYOUT[kind].row;
    list.insertBefore(h('li', { class: 'cp-sheet-line' + own, text: `${name} · ${line(i + 2)}` }), rows[next]);
    return next;
  }, 0);
}

/** The choice beside the Print button: “With pictures”, “Large print” or “Words only”. */
export function choosePaper(paper) {
  const chart = document.querySelector('.cp-main'), hero = document.querySelector('.cp-hero'), chosen = (kind) => paper.querySelector(`#cp-paper-${kind}`).checked;
  const print = (...kinds) => {
    const sheet = chart.classList.contains('is-test');   // the head of the sheet to fill in is not the head of a chart
    for (const name of ['chart', 'large']) {
      chart.classList.toggle(`prints-${name}`, kinds.includes(name));
      hero.classList.toggle(`prints-${name}`, kinds.includes(name) && !sheet);
    }
  };
  const apply = () => {
    if (chosen('large') && !hero.querySelector('.cp-on-large')) markSheets(chart, 'large');
    print(!chosen('words') && 'chart', chosen('large') && 'large');
    chart.classList.remove('lacks-pictures');
  };
  // The rows of a chart fill the sheets by themselves. Only where the last row would stand alone does the second sheet begin a row earlier.
  const { row, rows } = LAYOUT.chart, count = chart.querySelectorAll('.cp-poses li[id]').length;
  if (Math.ceil(count / row) % rows === 1) markSheets(chart, 'chart');
  paper.addEventListener('change', apply);
  // The print command of the browser itself does not wait. Asking for the pictures here would be too late, and Safari then prints blank sheets.
  window.addEventListener('beforeprint', () => {
    apply();
    if (!wantsChart(chart) || canPrintChart(chart)) return;
    print();
    chart.classList.add('lacks-pictures');   // the words then say how to get the chart
  });
  window.addEventListener('afterprint', apply);
  // A link to “Large print” ends in #large. Whoever comes back to the page finds the choice as it was left.
  if (location.hash === '#large' && globalThis.performance?.getEntriesByType?.('navigation')[0]?.type !== 'back_forward') paper.querySelector('#cp-paper-large').checked = true;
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
