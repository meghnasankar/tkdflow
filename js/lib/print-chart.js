/* A text version on paper: as a chart with a picture of every pose, or in words only. The pictures of a page load as the reader comes near
   them; paper has no “near”, so all of them have to be there before the page is printed. */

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

/** The choice beside the Print button: “With pictures” or “Words only”. */
export function choosePaper(paper) {
  const chart = document.querySelector('.cp-main');
  const apply = () => { chart.classList.toggle('prints-chart', !paper.querySelector('#cp-paper-words').checked); chart.classList.remove('lacks-pictures'); };
  paper.addEventListener('change', apply);
  // The print command of the browser itself does not wait. Asking for the pictures here would be too late, and Safari then prints blank sheets.
  window.addEventListener('beforeprint', () => {
    apply();
    if (!wantsChart(chart) || canPrintChart(chart)) return;
    chart.classList.remove('prints-chart');
    chart.classList.add('lacks-pictures');   // the words then say how to get the chart
  });
  window.addEventListener('afterprint', apply);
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
