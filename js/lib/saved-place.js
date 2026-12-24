/* The name of a place that is stored as the number of a pose, for pages that have not loaded the lesson: My learning, questions and answers, the search. */
import { PLACES } from './form-places.js';
import { ofTotal, placeName } from './place-words.js';

const placesOf = (form) => (Object.hasOwn(PLACES, form) ? PLACES[form].split('|') : []);
const labelOf = (place) => (place ? `Movement${place.includes('–') ? 's' : ''} ${place}` : null);

/** “movement 10 (kick)”, “the ready position”; '' for a place that the form does not have. `index` is 0-based. */
export function placeText(form, index) {
  const places = placesOf(form);
  return index in places ? placeName(labelOf(places[index]), index) : '';
}
/** The other way around: the 0-based place of “10 (kick)” or, where the word belongs to several pictures of the movement, of the first of them. -1: there is none. */
export function placeIndex(form, number, word) {
  const places = placesOf(form), asked = `${number} (${word}`;
  return places.findIndex((place) => place === `${asked})` || place.startsWith(`${asked} `));
}
/** The words that tell the pictures of a movement apart: “kick”, “punch”, … */
export const pictureWords = () => [...new Set(Object.values(PLACES).flatMap((places) => [...places.matchAll(/\(([a-z ]+?)(?: \d of \d)?\)/g)].map((m) => m[1])))];
/** The same with the number of movements, for somebody who goes on from there: “movement 10 of 18 (kick)”. */
export function placeOfTotal(form, index) {
  const places = placesOf(form), label = labelOf(places[index]);
  return label ? placeName(ofTotal(label, parseInt(places.at(-2).split('–').at(-1), 10)), index) : placeText(form, index);
}
