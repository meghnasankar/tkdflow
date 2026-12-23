/* What a lesson page (scripts/sync-layout.mjs) and its text version (scripts/build-companions.mjs) both say about a form:
   the typical belt, from data/forms.json, and for the ITF patterns what name and number stand for, from data/form-notes.json. */
import { readFileSync } from 'node:fs';

const notes = JSON.parse(readFileSync(new URL('../data/form-notes.json', import.meta.url), 'utf8')).forms;

/** The library's belt label inside a sentence: “White Belt, Yellow Stripe (9th Gup)” is “white with a yellow stripe (9th gup)”,
 *  “1st Dan+” is “black (1st dan or higher)” and “Pre-Dan” is “red (pre-dan, the last grade before black belt)”. */
export function typicalBelt(form) {
  if (/ Dan\+$/.test(form.beltLabel)) return `${form.belt} (${form.beltLabel.replace(' Dan+', ' dan or higher')})`;
  if (form.beltLabel === 'Pre-Dan') return `${form.belt} (pre-dan, the last grade before black belt)`;
  return form.beltLabel.toLowerCase().replace(/ belt\b/, '').replace(/, (\w+) stripe/, ' with a $1 stripe');
}

/** The line about the belt: what it says, and the words. The first form of a style is named as that, so that a white belt sees “this one is mine”. */
export const beltLine = (form) => (form.first ? [form.first.title, `usually learned as a ${form.first.learned}`] : ['Typical belt', typicalBelt(form)]);

/** The same in as few words as fit on one line of a phone, after “usually”: “1st dan black belt”, “white belt, yellow stripe”, “red belt”. */
export function usualBelt(form) {
  if (/ Dan\+$/.test(form.beltLabel)) return `${form.beltLabel.replace(' Dan+', ' dan')} ${form.belt} belt`;
  if (form.beltLabel === 'Pre-Dan') return `${form.belt} belt`;
  return form.beltLabel.toLowerCase().replace(/ \(.*\)$/, '');
}

/** Name and number of a pattern, after the library's sentence about its name; null for the forms without such a note. */
export const aboutName = (form) => (notes[form.id] ? `${form.description} ${notes[form.id].text}` : null);
export const nameSources = (form) => notes[form.id]?.sources || [];
