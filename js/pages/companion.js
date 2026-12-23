/* Read-and-print companion: the optional Print buttons and "Test yourself"
   appear only when this script runs, and the browser's print dialog opens only
   on a click. Without JavaScript, the browser's own Print prints the picture chart. */
import { setUpTest } from '../lib/test-yourself.js';
import { choosePaper, printPage } from '../lib/print-chart.js';

for (const button of document.querySelectorAll('[data-print]')) {
  button.hidden = false;
  button.addEventListener('click', () => printPage(button));
}
for (const paper of document.querySelectorAll('.cp-paper')) choosePaper(paper);
for (const button of document.querySelectorAll('[data-test-yourself]')) setUpTest(button);
