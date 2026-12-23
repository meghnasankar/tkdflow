/* Read-and-print companion: the optional Print buttons and "Test yourself"
   appear only when this script runs, and the browser's print dialog opens only
   on a click. Without JavaScript, the browser's own Print works the same. */
import { setUpTest } from '../lib/test-yourself.js';

for (const button of document.querySelectorAll('[data-print]')) {
  button.hidden = false;
  button.addEventListener('click', () => window.print());
}
for (const button of document.querySelectorAll('[data-test-yourself]')) setUpTest(button);
