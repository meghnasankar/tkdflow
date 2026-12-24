/* What a lesson page (scripts/sync-layout.mjs) and its text version (scripts/build-companions.mjs) both say about a form:
   the typical belt, from data/forms.json, for the ITF patterns what name and number stand for, from data/form-notes.json, and where the
   Korean names of the movements are from (data/names-wt.json, data/names-itf.json). */
import { readFileSync } from 'node:fs';
import { namesFile } from '../js/lib/move-names.js';

const json = (path) => JSON.parse(readFileSync(new URL(`..${path}`, import.meta.url), 'utf8'));
const notes = json('/data/form-notes.json').forms;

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

/** The names of the movements in a form's style, as js/lib/move-names.js reads them; null for the Songahm forms. */
const NAMES = Object.fromEntries(['wt', 'itf', 'ata'].map((style) => [style, namesFile(style) && json(namesFile(style))]));
export const moveNames = (form) => NAMES[form.category];

/** Where the Korean names of a form are from: a few sentences, and the sources that its names use. */
export function namesNote(form) {
  const names = moveNames(form), school = 'Your school may use other words.';
  if (!names) return { text: 'The movements have no Korean names here, because we found no source for them.', sources: [] };
  const poses = Object.values(names.poses[form.id]);
  if (form.category === 'itf') {
    const { booklets, hangul, english } = names.sources, other = names.otherwise[form.id];
    return {
      text: `The Korean names follow the booklet of ITF Germany for this pattern, some of them shortened; the Korean letters are those of ITF Japan, where it prints the same name. ${other ? `${other.text} ` : ''}“ITF:” marks the ITF’s own English word where ours is another one. ${school}`,
      sources: [booklets[form.id], english, hangul, ...(other ? [names.sources[other.source]] : [])],
    };
  }
  const plain = (ko) => ko.split(' · ').map((name) => name.replace(/^(?:왼|오른) /, ''));
  const used = poses.flatMap(([ko]) => plain(ko)).map((ko) => names.names[ko][1]);
  return {
    text: `The Korean names and their spelling are those of Kukkiwon’s book of technical terms, or of the other texts below. ${poses.length < json('/data/form-facts.json').forms[form.id].studyPoses ? 'A pose without one has no name in them that is certain. ' : ''}${names.explained[form.id] ? `${names.explained[form.id]} ` : ''}${school}`,
    sources: Object.entries(names.sources).filter(([key]) => used.some((source) => source.includes(key))).map(([, source]) => source),
  };
}
