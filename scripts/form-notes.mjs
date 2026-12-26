/* What a lesson page (scripts/sync-layout.mjs) and its text version (scripts/build-companions.mjs) both say about a form:
   the typical belt, from data/forms.json, what its name, its sign, the line on the floor and the number stand for, from data/form-notes.json, and
   where the Korean names of the movements are from (data/names-wt.json, data/names-itf.json). */
import { readFileSync } from 'node:fs';
import { namesFile } from '../js/lib/move-names.js';

const json = (path) => JSON.parse(readFileSync(new URL(`..${path}`, import.meta.url), 'utf8'));
const notes = json('/data/form-notes.json').forms;

/** The library's belt label inside a sentence: “White Belt, Yellow Stripe (9th Gup)” is “white with a yellow stripe (9th gup)”,
 *  and “1st Dan+” is “black (1st dan or higher)”. tests/belts.test.mjs compares every label with data/belts.json. */
export function typicalBelt(form) {
  if (/ Dan\+$/.test(form.beltLabel)) return `${form.belt} (${form.beltLabel.replace(' Dan+', ' dan or higher')})`;
  return form.beltLabel.toLowerCase().replace(/ belt\b/, '').replace(/, (\w+) stripe/, ' with a $1 stripe');
}

/** The line about the belt: what it says, and the words. The first form of a style is named as that, so that a white belt sees “this one is mine”. */
export const beltLine = (form) => (form.first ? [form.first.title, `usually learned as a ${form.first.learned}`] : ['Typical belt', typicalBelt(form)]);

/** The same in as few words as fit on one line of a phone, after “usually”: “1st dan black belt”, “white belt, yellow stripe”, “green belt”. */
export function usualBelt(form) {
  if (/ Dan\+$/.test(form.beltLabel)) return `${form.beltLabel.replace(' Dan+', ' dan')} ${form.belt} belt`;
  return form.beltLabel.toLowerCase().replace(/ \(.*\)$/, '');
}

/** The same for a list that a parent looks through who knows only the belt: “Yellow belt with a green stripe”, “Black belt, 1st dan or higher”. */
export function beltInFull(form) {
  const words = typicalBelt(form).replace(/^\w+(?: or \w+)?/, '$& belt').replace(/ \((\w+ dan or higher)\)$/, ', $1').replace(/ \(.*\)$/, '');
  return words[0].toUpperCase() + words.slice(1);
}

/** What a form's name means, after the library's sentence about it, and where that is from. */
export const aboutName = (form) => `${form.description} ${notes[form.id].text}`;
export const nameSources = (form) => notes[form.id].sources;
export const nameTitle = (form) => (form.category === 'itf' ? 'Name, number and belt' : 'Name and meaning');
/** What the line on the floor stands for, { sign, text }, and the sign of a Taegeuk form, “☰ Keon”; undefined where there is none. */
export const floorLine = (form) => notes[form.id].line;
export const signOf = (form) => notes[form.id].sign;
/** The character on the floor in its own language, for a screen reader. */
export const lineSign = ({ sign }) => `<span lang="${/\p{Script=Hangul}/u.test(sign) ? 'ko' : 'zh-Hant'}">${sign}</span>`;

const GLOSSARY = json('/data/glossary.json').terms;
/** What the word “Taegeuk” means, from the glossary, for the eight forms that have it in their name: { text, href }. */
export function seriesWord(form) {
  const term = GLOSSARY.find((t) => t.id === 'taegeuk');
  return signOf(form) ? { term: term.term, text: `means “${term.english[0].toLowerCase()}${term.english.slice(1)}.”`, href: `/glossary.html#${term.id}` } : undefined;
}
/** The word of the glossary for a technique, by its Korean name in Hangul (WT) or in our letters (ITF), without its side. An ITF name says stance,
 *  height and direction too: “Gunnun So Ap Palkup Bandae Taerigi” is an Ap Palkup Taerigi. So the longest word counts that has the same end
 *  and whose other parts stand in the name in the same order. */
export function glossaryTerm(style, hangul, roman) {
  const joined = (s) => s.replace(/\s/g, '');
  if (style === 'itf') {
    const name = (roman || '').split(' ');
    const fits = (term) => { const parts = term.split(' '); let n = 0; for (const word of name) if (word === parts[n]) n += 1; return n === parts.length && parts.at(-1) === name.at(-1); };
    return GLOSSARY.filter((t) => t.org === 'itf' && fits(t.term)).sort((a, b) => b.term.length - a.term.length)[0];
  }
  return style === 'wt' && hangul ? GLOSSARY.find((t) => t.org !== 'itf' && [t.hangul, t.alias?.hangul].some((word) => word && joined(word) === joined(hangul))) : undefined;
}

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
      text: `The Korean names follow the booklet of ITF Germany for this pattern, some of them shortened; the Korean letters are those of ITF Japan, where it prints the same name; the others we put together from words of our glossary. ${other ? `${other.text} ` : ''}“ITF:” marks the ITF’s own English word where ours is another one. ${school}`,
      sources: [booklets[form.id], english, hangul, ...(other ? [names.sources[other.source]] : [])],
    };
  }
  const plain = (ko) => ko.split(' · ').map((name) => name.replace(/^(?:왼|오른) /, ''));
  const used = poses.flatMap(([ko]) => plain(ko)).map((ko) => names.names[ko][1]);
  return {
    text: `The Korean names and their spelling are those of Kukkiwon’s book of technical terms, or of the other texts below. ${poses.length < json('/data/form-facts.json').forms[form.id].studyPoses ? 'Where a movement has no Korean name here, we found none that is certain. ' : ''}${names.explained[form.id] ? `${names.explained[form.id]} ` : ''}${school}`,
    sources: Object.entries(names.sources).filter(([key]) => used.some((source) => source.includes(key))).map(([, source]) => source),
  };
}

/** Whose names the movements of an ATA form have: said once above its poses. The first sentences also stand on the picture chart; null for the
 *  other styles. ATA's sheets and its kids manual use the numbers of the kicks and do not explain them. The voice mostly says what to do (“Block with your left forearm”); only
 *  where it says a name that the sheet has not does the note tell which one is meant. */
export function sheetNote(form) {
  if (form.category !== 'ata') return null;
  const voice = readFileSync(new URL(`../data/narration/${form.id}.json`, import.meta.url), 'utf8');
  const other = [['roundhouse kick', 'round kick'], ['horse stance', 'middle stance']].filter(([ours]) => voice.includes(ours)).map(([ours, sheet]) => `“${ours}” for the ${sheet}`);
  return {
    names: 'The names of the movements and the segments are from ATA’s form sheet. A name in parentheses is our usual one for the same movement.',
    more: `The voice tells you what to do and often leaves out the name. It says ${other.join(' and ')}. We found no ATA text that explains the numbers of the kicks, like “#2”. Ask your instructor.`,
  };
}
