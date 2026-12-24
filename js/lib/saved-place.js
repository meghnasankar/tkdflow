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
/** The same with the number of movements, for somebody who goes on from there: “movement 10 of 18 (kick)”. */
export function placeOfTotal(form, index) {
  const places = placesOf(form), label = labelOf(places[index]);
  return label ? placeName(ofTotal(label, parseInt(places.at(-2).split('–').at(-1), 10)), index) : placeText(form, index);
}
