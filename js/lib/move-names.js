/* The Korean names of the movements, from data/names-wt.json and data/names-itf.json. The lessons, the text versions and the technique
   finder all take them from here, so that a pose has the same name everywhere. */

import { loadJSON } from './data.js';
import { normalize } from './catalog.js';

/** The file with the names of a style. The Songahm forms (ata) have none: no source for their Korean names was found. */
export const namesFile = (style) => (['wt', 'itf'].includes(style) ? `/data/names-${style}.json` : null);

/** For a lesson page. A lesson without these names is still a lesson, so it does not wait for them for long. */
export async function loadNames(style) {
  if (!namesFile(style)) return null;
  try { return await loadJSON(namesFile(style), { timeoutMs: 4000 }); } catch { return null; }
}

/**
 * The poses of a lesson with their names: korean (Hangul), roman (the same in our letters) and itf (the ITF's English word, where ours means
 * something else to an ITF student). WT names are listed by pose, as the page counts. ITF names are listed by movement, as the booklets count;
 * there the ready stance has an entry of its own. `ownFirst`: an ITF class knows a move by the ITF's name, so its line begins with that one.
 */
export function withNames(poses, names, id) {
  const list = names?.poses?.[id] ?? {}, byMovement = 'ready' in list;
  return poses.map((pose, i) => {
    const [korean, roman, itf] = list[!byMovement ? i + 1 : i === 0 ? 'ready' : pose.official?.[0]] ?? [];
    return { ...pose, korean: korean || '', roman: roman || '', itf: itf || '', ownFirst: byMovement };
  });
}

/** What stands under the English name, piece by piece; only the Hangul is Korean text for a screen reader. A pose of two techniques has each Hangul
 *  name beside its own reading, for people who cannot tell the Hangul apart. An ITF line begins with the ITF's name (`own`: a page can give it a line
 *  of its own); the Hangul and the ITF's English word follow it. */
export function nameLine({ itf, korean, roman, ownFirst }) {
  if (ownFirst && roman) return [{ text: roman, own: true }, korean && { text: ' ' }, korean && { text: korean, lang: 'ko' }, itf && { text: ` (ITF: ${itf})` }].filter(Boolean);
  const hangul = (korean || '').split(' · ');
  return (roman || '').split(' · ').flatMap((name, i) => [
    i > 0 && { text: ' · ' }, hangul[i] && { text: hangul[i], lang: 'ko' }, hangul[i] && name && { text: ' ' }, name && { text: name }]).filter(Boolean);
}
/** The other way round: { korean, roman, itf } from such a line in a page. Without Hangul the whole line is one text. */
export function readNameLine(line) {
  const letters = [...(line?.childNodes || [])].filter((node) => !node.tagName).map((node) => node.textContent).join('').replace(/\s+/g, ' ').trim();
  const [, roman, itf = ''] = /^(.*?)(?: ?\(ITF: (.*)\))?$/.exec(letters);
  return { korean: [...(line?.querySelectorAll('[lang]') || [])].map((name) => name.textContent).join(' · '), roman, itf };
}

/** A text as searches compare it, with one spelling for the ways to write a Korean sound in our letters: makgi and makki, sogi and seogi,
 *  Chukyo and Chookyo, Kiokja and Giokja, gubi and kubi. Word by word, so that “double uppercut” has no “eu” in it. */
export const spelled = (text) => String(text ?? '').split(/[\s-]+/).map((word) => normalize(word).replace(/eo/g, 'o').replace(/oo|eu/g, 'u').replace(/makk/g, 'makg').replace(/chak/g, 'chag').replace(/giok/g, 'kiok').replace(/kubi/g, 'gubi')).join('');

/** Whether a word is one of a Korean name in our letters, or some of its words written together. A part of a word does not count: “palm” is not
 *  Palmok, the forearm, and “son” is not Sonkal. */
export function inLetters(name, word) {
  const words = name.split(/[\s-]+/).map(spelled).filter(Boolean);
  return words.some((_, i) => words.slice(i).some((_, j) => words.slice(i, i + j + 1).join('') === word));
}

/** The words of a search, with those put together that are one word of `ones`: “ap gubi” is Apgubi. */
export function asOne(words, ones) {
  const out = [];
  for (let i = 0; i < words.length;) {
    const n = [3, 2].find((many) => i + many <= words.length && ones.has(words.slice(i, i + many).join(''))) || 1;
    out.push(words.slice(i, i + n).join(''));
    i += n;
  }
  return out;
}

/** One word for all kicks or all blocks asks for the list of them, not for the page about one (“punch” is also a name of the middle punch). */
export const ALL_OF_A_KIND = new Set(['kick', 'punch', 'block', 'strike', 'stance', 'chagi', 'makgi', 'jireugi', 'chigi', 'seogi', 'sogi', 'move', 'technique']);
