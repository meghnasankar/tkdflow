/* The pairs of “Find the mistake”, read from layout/mistakes.json, and the two pictures of one of them side by side in HTML. The page find-the-mistake.html
   (scripts/build-mistakes.mjs) and the pages of the basic techniques (scripts/build-basics.mjs) both use it. */
import { readFileSync } from 'node:fs';

export const DATA = 'layout/mistakes.json', WIDTH = 360, HEIGHT = 450;
export const mistakes = () => JSON.parse(readFileSync(new URL(`../${DATA}`, import.meta.url), 'utf8'));
export const pictureFile = (pair, which) => `assets/mistakes/${pair.id}-${which}.webp`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The mistake first and the right way last: that is the one to remember. The words stand under the pictures, so a picture's own text only says what it is. */
export function twoPictures(pair) {
  const one = (which, head) => `<figure class="mp-${which}"><img src="/${pictureFile(pair, which)}" width="${WIDTH}" height="${HEIGHT}" loading="lazy" alt="${esc(pair.ask)}, ${which === 'right' ? 'done right' : 'with the mistake'}"><figcaption><strong>${head}</strong> <span class="mp-text">${esc(pair.say[which])}</span></figcaption></figure>`;
  return `<div class="mp-two">${one('wrong', '<span aria-hidden="true">✗</span> Not like this')}${one('right', '<span aria-hidden="true">✓</span> Right')}</div>`;
}
