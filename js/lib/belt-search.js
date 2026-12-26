/* Which belts a search asks for: “green belt”, “what do I need for my blue belt”, “6th geup”, “orange belt ata”. The pages of the belts (belts/*.html)
   are found by the list of the belts, not by their text: it is not in the search index, because it says what the lessons there already say.
   Every word has to be understood, or nothing is answered: “white belt tournament” and “how long until yellow belt” ask for something else. */
import { BELTS } from './belt-list.js';
import { SMALL_WORDS, nth, plain } from './catalog.js';

const ORGANIZATIONS = { wt: 'WT', itf: 'ITF', ata: 'ATA' };
/** “Yellow belt with a green stripe”, as people say it. The red and black belt of young black belts goes by its grade. */
export const beltWords = ({ color, stripe, half }) => (half ? 'Poom belt' : `${color[0].toUpperCase()}${color.slice(1)} belt${stripe ? ` with a ${stripe} stripe` : ''}`);
/** The heading of its page. */
export const beltTitle = (belt) => `${beltWords(belt)} (${ORGANIZATIONS[belt.org]}): what to learn`;

const COLORS = new Set(BELTS.flatMap(({ color, half }) => [color, half]).filter(Boolean));
const STYLES = { wt: 'wt', kukkiwon: 'wt', poomsae: 'wt', taegeuk: 'wt', itf: 'itf', pattern: 'itf', patterns: 'itf', tul: 'itf', ata: 'ata', songahm: 'ata' };
const GRADES = new Set(['gup', 'dan', 'degree', 'poom', 'grade']);
/** What may stand beside the belt. */
const AROUND = new Set(('belt belts form forms technique techniques move moves kick kicks block blocks stance stances punch punches strike strikes test tests testing requirement requirements required curriculum syllabus level levels rank color ' +
  'student students beginner beginners kid kids child children son sons daughter daughters practice training learning lesson lessons').split(' '));
/** Small words that ask for something else than what to learn. */
const ELSE = new Set('order mean means meaning vs versus or why when where who many'.split(' '));

const ofGrade = (belt, [n, kind]) => (kind === 'dan' || kind === 'degree' ? belt.id === 'wt-black' && n < 10 : kind === 'poom' ? belt.id === 'wt-poom' && n < 5
  : new RegExp(`^${nth(n)} ${kind === 'gup' ? 'ge?up' : kind}$`).test(belt.grade));

/** The belts with a page that a search asks for, the plain color before the one with a stripe; an empty list if it asks for something else. */
export function beltsAsked(text) {
  const words = plain(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], colors = [], grades = [], saysBelt = words.includes('belt');
  let org = '', stripe = '';
  for (const [i, word] of words.entries()) {
    const number = /^(\d{1,2})(?:st|nd|rd|th)?$/.exec(word)?.[1], striped = /^([a-z]*)stripe$/.exec(word);   // plain() writes “greenstripe”
    if (ELSE.has(word)) return [];
    if (number && GRADES.has(words[i + 1])) grades.push([Number(number), words[i + 1]]);
    else if (COLORS.has(word)) colors.push(word);
    else if (striped) stripe = striped[1] || 'any';
    else if (Object.hasOwn(STYLES, word)) org = STYLES[word];
    else if (!GRADES.has(word) && !SMALL_WORDS.has(word) && !AROUND.has(word)) return [];
  }
  // “8th grade” alone is a class at school.
  if (colors.length > 2 || (grades.some(([, kind]) => kind === 'grade') && org !== 'ata' && !saysBelt)) return [];
  const [color, second = stripe === 'any' ? '' : stripe] = colors, poom = words.includes('poom') && saysBelt;
  if (!color && !stripe && !grades.length && !poom) return [];
  const ofColor = (belt) => (second ? (!color || belt.color === color) && [belt.stripe, belt.half].includes(second)
    : !color || (belt.half ? belt.half === color : belt.color === color)) && (stripe !== 'any' || belt.stripe);
  return BELTS.filter((belt) => belt.page && (!org || belt.org === org) && ofColor(belt) && grades.every((grade) => ofGrade(belt, grade)) && (!poom || belt.id === 'wt-poom'))
    .sort((a, b) => (stripe || second ? 0 : Boolean(a.stripe || a.half) - Boolean(b.stripe || b.half)));
}
