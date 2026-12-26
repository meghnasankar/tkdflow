/* Forms catalogue: search, filters, sorting, facet counts and URL state.
   Pure functions — used by forms.html and the home page, tested in Node. */
import { titleOf } from './form-name.js';

export const ORGS = Object.freeze([
  { id: 'all', label: 'All styles' },
  { id: 'wt', label: 'WT / Kukkiwon' },
  { id: 'itf', label: 'ITF' },
  { id: 'ata', label: 'ATA / Songahm' },
]);
export const BELTS = Object.freeze(['all', 'white', 'orange', 'yellow', 'green', 'blue', 'red', 'black']);
export const LEVELS = Object.freeze([
  { id: 'all', label: 'Any difficulty' },
  { id: '1', label: 'Beginner' }, { id: '2', label: 'Beginner+' }, { id: '3', label: 'Intermediate' },
  { id: '4', label: 'Advanced' }, { id: '5', label: 'Expert' },
]);
export const SORTS = Object.freeze([
  { id: 'curriculum', label: 'Belt order' },
  { id: 'name', label: 'Name (A–Z)' },
  { id: 'difficulty-asc', label: 'Difficulty (low → high)' },
  { id: 'difficulty-desc', label: 'Difficulty (high → low)' },
  { id: 'moves-asc', label: 'Movements (fewest first)' },
  { id: 'moves-desc', label: 'Movements (most first)' },
]);

export const DEFAULT_STATE = Object.freeze({ q: '', org: 'all', belt: 'all', level: 'all', lesson: false, sort: 'curriculum' });

/** Lowercase, remove accents, spaces, hyphens and all punctuation (so
 *  “Songahm #1”, “Cheon-Ji” and “Taegeuk 1” compare by letters and digits).
 *  Hangul syllables are kept after recomposition. */
export function normalize(text) {
  return String(text ?? '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

/** What each style calls its forms, so a search for the word a school uses
 *  (Kukkiwon “poomsae”, ITF “tul”/patterns, ATA Songahm) finds that style.
 *  Generic words such as “taekwondo” are left out: they would make short
 *  terms like “do” match every form. */
export const STYLE_TERMS = Object.freeze({
  wt: ['poomsae', 'Kukkiwon'],
  itf: ['tul', 'patterns', 'Chang Hon', 'Chang Hun'],
  ata: ['Songahm'],
});
/** What people call the sign of a Taegeuk form, and the names of the eight signs. The library's texts say only “sign”, and “ri” is in every “Series”:
 *  beside one of these words a name means the form that has that sign (“ri trigram”). */
export const SIGN_WORDS = Object.freeze(['trigram', 'trigrams', 'gwae', 'sign', 'signs']);
export const SIGN_NAMES = Object.freeze(['keon', 'tae', 'ri', 'jin', 'son', 'gam', 'gan', 'gon']);
/** The sign of a form, as the library's sentence about it names it: “jin”, or '' for a form without one. */
export const signName = (form) => normalize(/\bIts sign, (\p{L}+),/u.exec(form.description ?? '')?.[1]);
/** The color of a stripe stands apart from the belt's own: “yellow belt” is not Chon-Ji, for a white belt with a yellow stripe, and “yellow stripe”
 *  is not Do-San, for a yellow belt with a green one. */
const STRIPE = /, (\w+ Stripe)\b/;
const stripe = (label) => normalize(STRIPE.exec(label)?.[1]);
const STRIPE_COLOR = new RegExp(`^(?:${BELTS.slice(1).join('|')})str`);
/** The belts of a form one by one, as its label has them, with the grade as plain() writes it in a search: “Geup” is WT’s spelling, “Gup” ITF’s. “White or
 *  Yellow Belt (10th to 8th Geup)” are three: white, white with a yellow stripe, and yellow. So “white belt yellow stripe” finds Taegeuk 1, and “yellow
 *  belt stripe” does not. */
export function beltLabels({ beltLabel }) {
  const label = beltLabel.replace('Geup', 'Gup'), [, one, two, grade] = /^(\w+) or (\w+) Belt \((\d+)th to \d+th Gup\)$/.exec(label) || [];
  return one ? [`${one} Belt (${nth(grade)} Gup)`, `${one} Belt, ${two} Stripe (${nth(grade - 1)} Gup)`, `${two} Belt (${nth(grade - 2)} Gup)`] : [label];
}
function haystack(form, label) {
  return [form.id, form.name, form.koreanName, ...(form.aliases || []), form.meaning, form.series, form.organization,
    ...(STYLE_TERMS[form.category] || []),
    'forms', label.replace(STRIPE, ', Stripe'), / Belt\b/.test(label) ? '' : `${form.belt} belt`, `${form.difficultyLabel}s`, form.description, form.thumbnail?.alt, ...(form.tags || [])]
    .map(normalize).join('|');
}

/** “1st degree”, as well as “1st Dan”. Kept apart, because “gree”, on the way to “green”, would find every black belt form in it. */
const degree = (form) => [form.beltLabel, ...(form.tags || [])].map((text) => normalize(text.replace(/\bdan\b/i, 'degree'))).join('|');

export const CARDINALS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
/** A grade as the cards write it: 1st, 2nd, 8th. */
export const nth = (n) => `${n}${['st', 'nd', 'rd'][n - 1] || 'th'}`;
const ORGANIZATIONS = { world: 'WT', international: 'ITF', american: 'ATA' };
const asGrade = (word) => { const i = ORDINALS.indexOf(word.trim().toLowerCase()); return i < 0 ? word : nth(i + 1); };
/** What people type, and how the library's cards say it. The sport's name is left out: it tells no form from another. */
const SAID_SO = [
  [/\b(world|international|american)\s+(?:tae[\s-]*kwon[\s-]*do|tkd)(?:\s+(?:federation|association))?\b/gi, (_, whose) => ORGANIZATIONS[whose.toLowerCase()]],
  [/\bwtf\b/gi, 'WT'],                                                           // its name until 2017
  [/\b(founder of )?(?:tae[\s-]*kwon[\s-]*do|tkd)\b(?!(?:['’]s)? founder)(?:['’]s\b)?|태권도/gi, (all, founder) => (founder ? all : ' ')],   // Dan-Gun is not its founder
  [/\b(soo|su|karate|hapki)[\s-]+do\b/gi, '$1do'],                              // another art, and no question: “tang soo do forms”
  [/\b(?:kata|hyong)s?\b/gi, 'hyung'],
  [/\b(taegeuk|taeguk|taegook|songahm|songham|songam)s\b/gi, '$1 forms'],          // “the 8 taegeuks”
  [new RegExp(`\\b(${BELTS.slice(1).join('|')})[\\s-]+(str(?:i(?:pe?)?)?)[sd]?\\b`, 'gi'), '$1$2'], [/\bstripe[sd]\b/gi, 'stripe'],   // one word, also while it is typed: “yellow str”
  [/\b(?:8|eight)\s+(?=trigrams\b)/gi, ''],                                       // all of them, and not the one of Taegeuk 8
  [/^\s*geon\s*$|\bgeon(?=\s+(?:trigrams?|signs?|gwae)\b)|\b((?:trigrams?|signs?|gwae)\s+)geon\b/gi, (_, before = '') => `${before}Keon`],   // “Keon (also written Geon)”, as the glossary says; not in “Joong Geon”
  [/\bpre\s+dan\b/gi, 'pre-dan'],                                                 // as on a card
  [/-(?=(?:belts?|gup|kup|geup|keup|gub|kub)\b)/gi, ' '], [/(\d|st|nd|rd|th)-(?=(?:dan|degree)\b)/gi, '$1 '],   // “the yellow-belt form”, “8th-gup”, “1st-dan”
  [/\b([a-z]*)belts\b|\b([a-z]+)belt\b/gi, (_, many = '', one = '') => `${many}${one} belt`],   // “yellow belts”, “blackbelt”
  [/\bcolou?r(?:ed)?\b/gi, 'color'],
  [/\bright\s+(?=(?:forms?|poomsae|patterns?|for)\b)/gi, ''],                     // the one that is meant, and no side: “right for a beginner”
  [/(\p{L})['’]s(?![\p{L}\p{N}])/gu, '$1'],                                            // “Koryo’s meaning”
  [/(\d(?:st|nd|rd|th)?)[\s.-]*(?:gup|kup|geup|keup|gub|kub)\b/gi, '$1 gup'],     // “10. kup”, “8gup”
  [/\b(?:kup|geup|keup|gub|kub)\b/gi, 'gup'],
  [/(\d(?:st|nd|rd|th)? )?\bgup[\s.:#-]*(\d{1,2}(?:st|nd|rd|th)?)\b(?!\s*(?:dan|degree|gup)\b)/gi, (all, before, n) => (before ? all : `${n} gup`)],   // “gup 8”
  [/\b[a-z]+(?=\s+(?:gup|dan|degree)\b)/gi, asGrade],                           // “eighth kup” is “8th gup”
];
const reworded = (text, rules) => rules.reduce((said, [what, so]) => said.replace(what, so), text);
export const plain = (q) => reworded(String(q ?? '').normalize('NFC'), SAID_SO);
/** On the way to a grade: “eigh”, “eighth”, “eighth ku” and “8th ku” come before “8th kup”; and to a stripe: “yellow belt gre” and “yellow belt with a
 *  green” come before “yellow belt green stripe”. This is a second way to read a search, beside the plain one: “first k” is also on the way to “first
 *  kukkiwon form”. */
const onTheWayToStripe = (all, belt, typed) => { const word = typed.toLowerCase(), color = BELTS.slice(1).find((c) => c.startsWith(word)); return 'with'.startsWith(word) ? belt : color ? `${belt}${color}stripe` : all; };
const ON_THE_WAY = [
  [/^\s*[a-z]{3,}\s*$/i, (word) => (CARDINALS.includes(word.trim().toLowerCase()) ? word : ORDINALS.find((whole) => whole.startsWith(word.trim().toLowerCase())) || word)],
  [/\b[a-z]+(?=\s+(?:[gk]e?u?|da?|de(?:gr?|gre)?)$)|^\s*[a-z]+\s*$/gi, asGrade],
  [/\b((?:white|yellow|green|blue|red)\s+belt\s+)(?:with\s+)?(?:an?\s+)?([a-z]+)(?:\s+st?)?\s*$/i, onTheWayToStripe],
  [/(\d(?:st|nd|rd|th)?\s+)(?:ke?u?|geu?)$/i, '$1gu'],
];
const figure = (word) => String(CARDINALS.indexOf(word) + 1);
/** Words of a question that do not say which form: “what is the name of the yellow belt form”, “show me all black belt forms”. */
export const SMALL_WORDS = new Set(('the a an this that these those any some each every all i im id me my we us our you your he she his her him it its they them their ones r ' +
  'what whats which who how when where wheres why is are am be was were do does did can cant cannot could should would will has have had got vs versus ' +
  'of for with in on to from at by about as and or need needs want learn know show tell give find see get teach watch read like please help go goes ' +
  'name names called list number many kind kinds type types order mean means meaning there here').split(' '));
/** “Which form does my son need for yellow belt”. Only after “my”, “her” and such: “do son” is Do-San. */
const WHOSE = ['my', 'our', 'your', 'his', 'her', 'the', 'a'], FAMILY = new Set(['son', 'sons', 'daughter', 'daughters', 'kid', 'kids', 'child', 'children', 'student', 'students']);
const isNumber = (word) => /^\d+$/.test(word) || CARDINALS.includes(word);
/** “The 8 color belt forms” and “the 3 forms for yellow belt” say how many there are: it is the only number, there is a belt or a level, and more than one form. */
function isCount(words, i) {
  const last = words[i - 1], next = words[i + 1], kind = (word) => KINDS.has(word);
  return (kind(next) || ((namesStyle(next) || PLURALS.has(next)) && words.slice(i + 2).some(kind))) && words.filter(isNumber).length === 1 && !ORDINALS.includes(last) && !saysStyle(last)
    && words.slice(i + 1).some((word) => PLURALS.has(word) || word === 'poomsae');
}
/** Whether the word at a place says nothing about which form. “Do” is a part of Do-San (also “to san”, “how to do son”, or “do” and one more word;
 *  not in “how to do sam jang”), the word before “jang” is a number (“i jang”, and “am jang” for “sam jang”), and so is “one”, but not in “which one
 *  is it”. */
function isSmall(words, i) {
  const word = words[i], next = words[i + 1];
  if (word === 'one') return ['which', 'this', 'that', 'any', 'every', 'each', ...WHOSE].includes(words[words[i - 1] === 'belt' ? i - 3 : i - 1]);   // “the green belt one”
  if (word === 'do' || word === 'to') return words.length > 2 && (!/^s[aou]?[a-z]?$/.test(next) || words[i + 2] === 'jang');
  if (FAMILY.has(word)) return WHOSE.includes(words[i - 1]) && !SIGN_WORDS.includes(next);   // “the son trigram”
  if (word === 'u') return ['can', 'could', 'do', 'did', 'will', 'would', 'have'].includes(words[i - 1]);   // “can u show me”, but “u shape block”
  if (word === 'begin' || word === 'start') return words.some((other) => KINDS.has(other));   // “what form should a yellow belt begin with”; else it is the level
  if (isNumber(word)) return isCount(words, i);
  return SMALL_WORDS.has(word) && next !== 'jang';
}
/** The words to look for, and those that tell which form. One to eight alone are numbers: “eight” finds what “8” finds. (“Ten” is a word: Sipjin
 *  is about it.) */
function termsOf(q) {
  const all = plain(q).trim().split(/\s+/).map(normalize).filter(Boolean), figures = (terms) => (terms.length === 1 && CARDINALS.slice(0, 8).includes(terms[0]) ? [figure(terms[0])] : terms);
  return { all: figures(all), telling: figures(all.filter((_, i) => !isSmall(all, i))) };
}

/** The words of a form's names, its meaning and the technique in its picture, and each name written as one word (“dosan”). The technique counts only if
 *  what it is (“block”) is asked for: “high belt forms” are not about a high block, and “the forms I have left” not about a left one. */
function ownWords(form, telling) {
  const names = [form.name, form.koreanName, form.id, ...(form.aliases || [])];
  const shown = (String(form.thumbnail?.alt ?? '').split('performing ')[1] ?? '').split(' + ').filter((technique) => telling.includes(normalize(technique.split(' ').at(-1))));
  return [...names, form.meaning, ...shown].flatMap((text) => String(text ?? '').split(/[^\p{L}\p{N}]+/u)).concat(names).map(normalize).filter(Boolean);
}

/** Whether a form's text has every word of the search, or the form is what a whole question asks for. A question is understood completely or not at
 *  all: the small words are left out only if every other word is a style, a belt, a grade, a level or a number, or belongs to the form itself. Any
 *  other word would decide by chance: “what is the highest black belt form” would be Taebaek, whose text tells of the highest mountain in Korea. */
export function matchesQuery(form, q) {
  const said = plain(q), grade = reworded(said, ON_THE_WAY);
  return beltLabels(form).some((label) => finds(form, label, said) || (grade !== said && finds(form, label, grade)));
}
function finds(form, label, q) {
  const { all, telling } = termsOf(q), hay = haystack(form, label), asDegree = degree(form);
  // A number word after “form” or “belt” is a number (“black belt form one”), and one before a grade is that grade: “4 gup” is not any text with a 4,
  // and “8th dan” is not Dan-Gun, a pattern for the 8th gup.
  // A number alone beside a word for a form counts the forms: “what belt is taegeuk 8” is not Taegeuk 1, for the 10th to 8th gup. A poom is the dan of
  // a child: “1st poom” is Koryo, and not the 1st gup.
  // A style's short name is that style: “ata” is also in “Korea. Taebaek”.
  // “Poomsaes” and “poomsay” are in no text, and neither is “hyung”, the older word for a form: that one would make “yu” find them all.
  const says = (text) => hay.includes(text) || ((text === 'de' || text.includes('deg')) && asDegree.includes(text));
  const counts = (t, i, terms) => /^\d{1,2}$/.test(t) && [terms[i - 1], terms[i + 1]].some((word) => saysStyle(word) || FILLER.has(word));
  const sign = signName(form), asksSign = all.some((t) => SIGN_WORDS.includes(t)), isSign = (t, next) => asksSign && SIGN_NAMES.includes(t) && !/^g[eu]+k$/.test(next);   // not “tae geuk”
  const has = (t, i, terms) => (isSign(t, terms[i + 1]) ? sign === t : Object.hasOwn(STYLE_WORDS, t) ? form.category === STYLE_WORDS[t] : STRIPE_COLOR.test(t) ? stripe(label).startsWith(t)
    : /^\d{1,2}(?:st|nd|rd|th)?$/.test(t) && ['gup', 'dan', 'degree', 'poom'].includes(terms[i + 1]) && terms[i + 2] !== 'gun' ? says(nth(parseInt(t, 10)) + (terms[i + 1] === 'poom' ? 'dan' : terms[i + 1]))
    : counts(t, i, terms) ? haystack(form, '').includes(t)
    : says(CARDINALS.includes(t) && saysForm(terms[i - 1]) ? figure(t) : t) || STYLE_FORM_WORDS[t] === form.category || (t.length > 2 && ('hyungs'.startsWith(t) || (sign && SIGN_WORDS.some((word) => word.startsWith(t))))));
  if (all.every(has)) return true;
  if (telling.length === all.length || telling.every((t) => /^\d+$/.test(t))) return false;   // “1 to 3” says too little
  const own = ownWords(form, telling);
  return telling.every((t, i, terms) => (isSign(t, terms[i + 1]) || isFact(t, i === terms.length - 1) ? has(t, i, terms) : own.includes(t)));
}

/* Numbers as people say them: “Taegeuk one”, “first form”, “Songahm #2”, “Taeguk Il Jang”, “태극 일장”. */
const NUMBERS = { ...Object.fromEntries([CARDINALS, ORDINALS].flatMap((words) => words.map((word, i) => [word, i + 1]))), ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 };
/** Korean ones, read as numbers only beside a series’ name or “jang”. “I” alone could be one or two, so it is left to the names. */
const KOREAN_NUMBERS = { il: 1, ill: 1, eel: 1, 일: 1, ee: 2, yi: 2, yee: 2, e: 2, 이: 2, sam: 3, sahm: 3, 삼: 3, sa: 4, sah: 4, 사: 4, oh: 5, o: 5, 오: 5,
  yuk: 6, yook: 6, 육: 6, chil: 7, chill: 7, cheel: 7, 칠: 7, pal: 8, pahl: 8, 팔: 8, gu: 9, goo: 9, ku: 9, 구: 9, sip: 10, ship: 10, 십: 10 };
/** The two numbered series, by the spellings people use. */
const SERIES = { taegeuk: 'wt', taeguk: 'wt', taegook: 'wt', 태극: 'wt', songahm: 'ata', songham: 'ata', songam: 'ata', 송암: 'ata' };
const STYLE_WORDS = { wt: 'wt', kukkiwon: 'wt', itf: 'itf', changhon: 'itf', changhun: 'itf', ata: 'ata' };
const namesStyle = (word) => Object.hasOwn(SERIES, word) || Object.hasOwn(STYLE_WORDS, word);
/** Each style's own word for a form. It says which style is meant only where none is named: “ITF poomsae” are the ITF patterns. */
const STYLE_FORM_WORDS = { ...Object.fromEntries(['poomsae', 'poomse', 'poomsee', 'poomsay', 'pumsae', 'pumse', 'pumsay', 'poomsea', 'poomsaes', 'poomses', '품새'].map((word) => [word, 'wt'])),
  ...Object.fromEntries(['tul', 'tuls', 'pattern', 'patterns', '틀'].map((word) => [word, 'itf'])) };
const SAYS_FORM = new Set(['form', 'forms', 'hyung', 'hyungs']);
/** Words between two numbers: “1 to 3”, “1 and 3”, “1 vs 3”. */
const RANGE = new Set(['to', 'through', 'thru']), LINKS = new Set(['from', ...RANGE, 'and', 'or', 'v', 'vs', 'versus']);
const KINDS = new Set([...BELTS.slice(1), 'color', 'beginner', 'intermediate', 'advanced', 'expert']);
const FILLER = new Set(['num', 'no', 'jang', '장']), PLURALS = new Set(['forms', 'hyungs', 'patterns', 'tuls', 'poomsaes', 'poomses']);
/** After a number these say that it is a grade or an age, and some of them before it: “taegeuk 8th gup”, “taegeuk for my 7 year old”, “gup 8”. */
const GRADE_OR_AGE = new Set(['gup', 'dan', 'poom', 'degree', 'grade', 'year', 'years', 'yr', 'yrs', 'yo']), BEFORE_IT = new Set(['gup', 'grade', 'grades', 'age', 'ages', 'aged']);

const saysForm = (word) => word === 'belt' || SAYS_FORM.has(word) || Object.hasOwn(STYLE_FORM_WORDS, word);
/** What can be asked of every form: its style, belt, grade, level and number. Three letters are enough (“yel”), and one for the last word, which
 *  is still being typed: without that, “what is the yellow b” would find nothing for a moment. */
const FACTS = [...Object.keys(STYLE_WORDS), ...Object.keys(STYLE_FORM_WORDS), ...SAYS_FORM, ...BELTS.slice(1), 'belt', 'stripe', 'color', 'series', 'dan', 'gup', 'degree', 'predan', ...SIGN_WORDS,
  ...LEVELS.slice(1).map((level) => `${normalize(level.label)}s`), ...CARDINALS, ...ORDINALS];
const isFact = (word, last) => /^\d+(?:st|nd|rd|th)?$/.test(word) || STRIPE_COLOR.test(word) || FACTS.some((fact) => fact === word || ((last || word.length > 2) && fact.startsWith(word)));
/** Whether a word names a style, or is a word for a form. */
export const saysStyle = (word) => namesStyle(word) || Object.hasOwn(STYLE_FORM_WORDS, word) || SAYS_FORM.has(word);

/** A search taken apart: the number in it (none if it asks for all, or for several), all the numbers as first and last ones with the style each stands
 *  after (“1-3, 5” is 1 to 3 and 5 to 5, “first three” is 1 to 3), the series or style it names, whether it says “form”, the words that are left,
 *  and those with the small words between them (“in wha”). */
export function readQuery(q) {
  const tokens = [], dashed = new Set();   // the places after a dash: “Taegeuk 1 – Taegeuk 8”
  const said = plain(q).normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').normalize('NFC').toLowerCase().replace(/(태극|송암)(?=\S)/g, '$1 ');
  let end = 0;
  for (const found of said.matchAll(/\p{L}+|\p{N}+/gu)) {
    const word = found[0], joined = (tokens.at(-1) || '') + word, dash = /[-‐–—−~〜→>]/.test(said.slice(end, found.index));
    end = found.index + word.length;
    if (tokens.length && namesStyle(joined)) { tokens[tokens.length - 1] = joined; continue; }                  // “tae guk”, “song ahm”, “chang hon”
    if (/^\d+$/.test(tokens.at(-1)) && /^(?:st|nd|rd|th)$/.test(word)) { const n = tokens.pop(); tokens.push(ORDINALS[n - 1] || n); continue; }   // “1st” is “first”
    if (dash) dashed.add(tokens.length);
    if (/^[일이삼사오육칠팔구십]장$/.test(word)) tokens.push(word[0], '장');                                  // “일장”
    else if (/^.+(?:품새|틀)$/.test(word)) tokens.push(...word.split(/(?=품새$|틀$)/));                         // “고려품새”
    else tokens.push(word);
  }
  const series = SERIES[tokens.find((t) => Object.hasOwn(SERIES, t))] || null, plural = tokens.some((word) => PLURALS.has(word));
  const korean = series || tokens.includes('jang') || tokens.includes('장');
  const read = { tokens, n: null, count: null, numbers: [], series, style: null, form: false, all: tokens.includes('all'), several: false, each: false, rest: [], words: [] };
  const styles = new Set(), byWord = new Set();
  let to = false, at = null, before = null;   // whether the next number is a last one; the style that was named last; the number before
  for (const [i, t] of tokens.entries()) {
    const next = tokens[i + 1], last = tokens[i - 1], ordinal = ORDINALS.includes(t), small = isSmall(tokens, i);
    to ||= read.numbers.length > 0 && (dashed.has(i) || RANGE.has(t));
    if (t === 'v' && before) continue;                                                      // “1 v 2”: it is a five only by itself
    let n = small ? undefined : /^\d+$/.test(t) ? Number(t) : Object.hasOwn(NUMBERS, t) ? NUMBERS[t] : korean && Object.hasOwn(KOREAN_NUMBERS, t) ? KOREAN_NUMBERS[t] : undefined;
    if (n !== undefined) {
      // “For 4-6 year olds”, “8th and 7th gup”: the number before is a grade or an age too, if both are written alike (not “Taegeuk 1 – 8th gup”).
      const alike = before && before.ordinal === ordinal && (dashed.has(i) || LINKS.has(last));
      const grade = BEFORE_IT.has(last) || (GRADE_OR_AGE.has(next) && !(next === 'dan' && tokens[i + 2] === 'gun')) || Boolean(alike && before.grade);
      if (grade && alike && !before.grade) read.numbers.pop();
      before = { ordinal, grade };
      if (grade) { n = undefined; to = false; }
      else if (last === 'of' && read.numbers.length) continue;                              // “taegeuk 1 of 8”
    }
    // “All 8 Taegeuk”, “8 taegeuk forms”, “the 8 poomsae” and “8 forms of taegeuk” say how many there are. “All of Taegeuk 1-3” and “Taegeuk 8 forms” do not.
    const counted = !ordinal && !read.numbers.length && !dashed.has(i + 1) && !LINKS.has(next)
      && (last === 'all' || (plural && namesStyle(next)) || (PLURALS.has(next) && !tokens.slice(0, i).some(saysStyle))
        || (['the', 'last'].includes(last) && saysStyle(next) && !tokens.some((word) => word === 'form' || word === 'pattern')));
    if (n !== undefined && counted) { read.all = true; read.count = n; }
    else if (n !== undefined) {
      if (to && read.numbers.at(-1)[2] === at) n = [read.numbers.pop()[0], n].sort((a, b) => a - b); else n = [n, n];
      read.numbers.push([...n, at]);
      to = t === 'first' && isNumber(next);
    }
    else if (Object.hasOwn(STYLE_WORDS, t)) styles.add(at = STYLE_WORDS[t]);
    else if (Object.hasOwn(SERIES, t)) at = SERIES[t];
    else if (Object.hasOwn(STYLE_FORM_WORDS, t)) byWord.add(STYLE_FORM_WORDS[t]);
    else if (SAYS_FORM.has(t)) read.form = true;
    else if (!FILLER.has(t)) {
      read.rest.push(t);
      if (!small) read.words.push(t);
    }
  }
  const [first, second] = read.numbers;
  read.several = Boolean(second) || Boolean(first && first[0] !== first[1]);
  if (read.several) read.words = read.words.filter((word) => !LINKS.has(word)); else if (first) read.n = first[0];
  // “Taegeuk 1 and Songahm 2”: each number belongs to the style before it. No other search asks for two styles (“itf wt”).
  const [style = null, another] = styles.size ? styles : byWord, both = [...new Set([...tokens.filter((t) => Object.hasOwn(SERIES, t)).map((t) => SERIES[t]), ...styles])];
  read.each = both.length > 1 && read.several && read.numbers.every(([, , of]) => of) && both.every((name) => read.numbers.some(([, , of]) => of === name));
  if (!read.each && another) read.words.push(style, another);
  else if (!read.each && both.length > 1 && read.several) read.words.push(...both);
  else read.style = style;
  return read;
}

/** The forms a style counts: Taegeuk 1–8, Songahm 1–3 and the ITF patterns in their order. */
export const countedForms = (forms, category) => forms.filter((f) => f.category === category && (category !== 'wt' || f.id.startsWith('taegeuk-')));

/** Ids for forms asked for by number (“Taegeuk one”, “first form”, “patterns 1-3”) or for a whole style (“ata forms”, “taekwondo forms”), or
 *  null. Every word must be understood: “first black belt form” is an ordinary search. The set is empty for a number the library does not
 *  have (“Taegeuk 9”). */
function askedForms(forms, q) {
  const { n, count, numbers, series, style, form, all, each, words } = readQuery(q), asked = series || style;
  if (words.length || !(asked || form) || (!asked && n > 10)) return null;   // “form 2026”
  const ids = (list) => new Set(list.map((f) => f.id)), eight = countedForms(forms, 'wt');
  if (!numbers.length && count === eight.length && (asked || 'wt') === 'wt') return ids(eight);   // “the 8 forms of taekwondo”
  if (!numbers.length && series) return all ? ids(countedForms(forms, series)) : null;
  if (!numbers.length) return ids(forms.filter((f) => !style || f.category === style));
  const wanted = (category) => (_, i) => numbers.some(([from, to, of]) => (!each || of === category) && i + 1 >= from && i + 1 <= to);
  return ids((asked && !each ? [asked] : ['wt', 'itf', 'ata']).flatMap((category) => countedForms(forms, category).filter(wanted(category))));
}

/** Ids of forms whose name, id, Korean name or listed spelling is exactly the
 *  query (“Taegeuk Il Jang”, “Shipjin”, “태극 1장”), or null. When a visitor
 *  types a whole form name, short words in it (“Il”, “Ee”) must not pull in
 *  other forms that merely contain those letters. The same goes for a form
 *  asked for by its number, or a whole style. */
export function exactNameMatches(forms, q) {
  const wanted = normalize(plain(q));
  if (!wanted) return null;
  const ids = new Set(forms.filter((f) => [f.id, f.name, f.koreanName, ...(f.aliases || [])]
    .some((name) => normalize(name) === wanted)).map((f) => f.id));
  return ids.size ? ids : askedForms(forms, q);
}

/** How closely a matching form's own names fit a partial query, lower first:
 *  0 every word is a whole name word (“won” in “Won-Hyo”, “il jang” in
 *  “Taegeuk Il Jang” but not in “…Chil Jang”); 1 every word starts a name word
 *  (“song 2”, “tae”); 2 every word is inside a name; 3 found only in other text
 *  (meaning, description, belt). Names are the form's name, Korean name, id and
 *  listed spellings. */
export function matchRank(form, q) {
  const { all, telling } = termsOf(q), terms = telling.length ? telling : all;
  const names = [form.name, form.koreanName, form.id, ...(form.aliases || [])].map((n) => String(n ?? ''));
  const words = names.flatMap((n) => n.split(/[\s\-_/]+/).map(normalize)).filter(Boolean);
  if (!terms.length) return 3;
  if (terms.every((t) => words.includes(t))) return 0;
  if (terms.every((t) => words.some((w) => w.startsWith(t)))) return 1;
  if (terms.every((t) => names.some((n) => normalize(n).includes(t)))) return 2;
  return 3;
}

/** With a search and the default order, closest name matches come first; ties
 *  keep curriculum order. A chosen sort (name, difficulty, movements) is kept as is. */
export function ranksBySearch(state) {
  return Boolean(String(state.q || '').trim()) && (state.sort || DEFAULT_STATE.sort) === 'curriculum';
}

/** The colors a form is filed under. The first form of a style can have more than its own: schools teach Taegeuk Il Jang to white or to yellow belts. */
const beltsOf = (form) => [form.belt, ...(form.first?.belts || []).filter((belt) => belt !== form.belt)];

function passes(form, state, skip, { exact, starts }) {
  if (skip !== 'q' && !starts?.has(form.id) && (exact ? !exact.has(form.id) : !matchesQuery(form, state.q))) return false;
  if (skip !== 'org' && state.org !== 'all' && form.category !== state.org) return false;
  if (skip !== 'belt' && state.belt !== 'all' && !beltsOf(form).includes(state.belt)) return false;
  if (skip !== 'level' && state.level !== 'all' && String(form.difficulty) !== state.level) return false;
  if (skip !== 'lesson' && state.lesson && !form.lessonUrl) return false;
  return true;
}

/* The white belt's grade, also with others (“10th and 9th gup”) or as far as “10th”; and "white belt" as people type it, or that grade. */
const TENTH_GUP = /\b10(?:th)?(?:\s*(?:[,&/-]|and|or|to)\s*\d(?:th)?)*\s*gup\b|^\s*10th\s*$/i;
const WHITE_BELT = new RegExp(`\\bwhite(?:[\\s-]*belts?)?\\b|${TENTH_GUP.source}`, 'i');
/** The words that some form's text has. The color of a stripe counts only if a first form has it: “white belt black stripe” is none of the belts here, and asks for the first forms all the same. */
const knownWords = (forms, text) => text.split(/\s+/).filter((w) => (/stripe$/i.test(w) ? forms.filter((f) => f.first) : forms).some((f) => matchesQuery(f, w))).join(' ');

/** Ids of the first forms that a search for white belts asks for, or null. The fact is in data/forms.json (“first”): the text of Taegeuk Il Jang says
 *  yellow, and that of Chon-Ji the 9th gup. The other words still count: only the ITF one for “white belt patterns”, none for “white belt kick”. Words
 *  that no form's text has ("tkd", "my", "test") do not tell which form is meant, except after "white" alone ("white crane"). */
function startsFor(forms, q) {
  const said = plain(q), asked = WHITE_BELT.exec(said)?.[0];
  if (!asked) return null;
  const others = said.replace(asked, ' ').replace(/\bcurriculum\b|\bwith(?:\s+an?)?(?=\s+\w+stripe\b)/gi, ' ').trim(), rest = /^white$/i.test(asked) ? others : knownWords(forms, others);
  const exact = exactNameMatches(forms, rest);
  return new Set(forms.filter((f) => f.first && (exact ? exact.has(f.id) : matchesQuery(f, rest))).map((f) => f.id));
}
const understood = (forms, q) => ({ exact: exactNameMatches(forms, q), starts: startsFor(forms, q) });
/** The first forms stand before the others when somebody asks as a beginner. */
const asksAsBeginner = (q) => /\bbegin/i.test(plain(q)) || WHITE_BELT.test(plain(q));

/** The first form of each style, for a search by a beginner that finds them; else an empty list. */
export const firstForms = (forms, q) => (asksAsBeginner(q) ? applyState(forms, { ...DEFAULT_STATE, q }).filter((f) => f.first) : []);

/** What the results start with, in words, or ''. All three first forms may lead for any search (“first form”); one or two are named only to a beginner,
 *  because for “taegeuk” the first one leads as the closest name. `results` are the forms as they are shown, with the chosen style and filters. */
export function startingWith(forms, q, results) {
  const next = results.findIndex((f) => !f.first), lead = next < 0 ? results : results.slice(0, next);
  if (lead.length && lead.length === forms.filter((f) => f.first).length) return 'the first form of each style';
  return asksAsBeginner(q) ? lead.map((f) => `the ${f.first.title.replace(/^F/, 'f')}`).join(' and ') : '';
}

/** The first WT form, when it is shown to somebody who asks for white belts although its own color is yellow; else null. The page then says why. */
export function firstWtForm(forms, state) {
  if (state.belt !== 'white' && !WHITE_BELT.test(plain(state.q))) return null;
  return applyState(forms, state).find((f) => f.first && f.category === 'wt' && f.belt !== 'white') || null;
}

/** The first ITF pattern, when a search for the 10th gup shows it; else null. In ITF that grade learns no pattern yet, and Chon-Ji is for the next one. */
export function firstItfForm(forms, state) {
  return TENTH_GUP.test(plain(state.q)) ? applyState(forms, state).find((f) => f.first && f.category === 'itf') || null : null;
}

export function sortForms(forms, sort) {
  const list = forms.map((f, i) => ({ f, i }));
  const by = {
    curriculum: (a, b) => a.i - b.i,
    name: (a, b) => titleOf(a.f).localeCompare(titleOf(b.f)) || a.i - b.i,
    'difficulty-asc': (a, b) => a.f.difficulty - b.f.difficulty || a.i - b.i,
    'difficulty-desc': (a, b) => b.f.difficulty - a.f.difficulty || a.i - b.i,
    'moves-asc': (a, b) => a.f.moves - b.f.moves || a.i - b.i,
    'moves-desc': (a, b) => b.f.moves - a.f.moves || a.i - b.i,
  }[sort] || ((a, b) => a.i - b.i);
  return list.sort(by).map((x) => x.f);
}

/** Apply every filter, then sort. */
export function applyState(forms, state) {
  const asked = understood(forms, state.q), results = forms.filter((f) => passes(f, state, null, asked));
  if (asked.exact || !ranksBySearch(state)) return sortForms(results, state.sort);          // each of them is what was asked for: “all 8 Taegeuk”
  const beginner = asksAsBeginner(state.q);
  return results.map((f, i) => ({ f, i, r: beginner && f.first ? -1 : matchRank(f, state.q) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.f);
}

/** How many results each option of `facet` would give, keeping the other filters. */
export function facetCounts(forms, state, facet) {
  const asked = understood(forms, state.q), base = forms.filter((f) => passes(f, state, facet, asked));
  const keys = { org: (f) => [f.category], belt: beltsOf, level: (f) => [f.difficulty] }[facet];
  const counts = { all: base.length };
  for (const f of base) for (const k of keys(f)) counts[k] = (counts[k] || 0) + 1;
  return counts;
}

export function stateFromParams(params) {
  const p = params instanceof URLSearchParams ? params : new URLSearchParams(params);
  const pick = (key, allowed) => (allowed.includes(p.get(key)) ? p.get(key) : DEFAULT_STATE[key]);
  return {
    q: (p.get('q') || '').slice(0, 80),
    org: pick('org', ORGS.map((o) => o.id)),
    belt: pick('belt', BELTS),
    level: pick('level', LEVELS.map((l) => l.id)),
    lesson: p.get('lesson') === '1',
    sort: pick('sort', SORTS.map((s) => s.id)),
  };
}

export function stateToParams(state) {
  const p = new URLSearchParams();
  if (state.q.trim()) p.set('q', state.q.trim());
  for (const key of ['org', 'belt', 'level', 'sort']) if (state[key] !== DEFAULT_STATE[key]) p.set(key, state[key]);
  if (state.lesson) p.set('lesson', '1');
  return p;
}

export function isDefaultState(state) {
  return stateToParams(state).toString() === '';
}

/** Where a named form should take a visitor: its lesson, else its library entry. */
export function destinationFor(form) {
  return form.lessonUrl || `forms.html?q=${encodeURIComponent(form.name)}`;
}

/** Validate a forms.json record. Returns a problem string or null. */
export function formRecordProblem(f) {
  const str = ['id', 'name', 'koreanName', 'organization', 'category', 'series', 'belt', 'beltLabel', 'difficultyLabel', 'description'];
  for (const k of str) if (typeof f[k] !== 'string' || !f[k]) return `${f.id || '?'}: "${k}" must be a non-empty string`;
  if (!['wt', 'itf', 'ata'].includes(f.category)) return `${f.id}: unknown category ${f.category}`;
  if (!BELTS.includes(f.belt) || f.belt === 'all') return `${f.id}: unknown belt ${f.belt}`;
  if (!Number.isInteger(f.moves) || f.moves < 1) return `${f.id}: moves must be a positive integer`;
  if (!Number.isInteger(f.difficulty) || f.difficulty < 1 || f.difficulty > 5) return `${f.id}: difficulty must be 1–5`;
  if (!Array.isArray(f.tags)) return `${f.id}: tags must be a list`;
  if (f.aliases != null && (!Array.isArray(f.aliases) || f.aliases.length > 8
      || f.aliases.some((a) => typeof a !== 'string' || !a.trim() || a.length > 40))) return `${f.id}: aliases must be up to 8 short spellings`;
  if (f.first != null && !(['title', 'learned'].every((k) => typeof f.first[k] === 'string' && f.first[k]) && Array.isArray(f.first.belts) && f.first.belts.length
      && f.first.belts.every((belt) => belt !== 'all' && BELTS.includes(belt)) && Array.isArray(f.first.sources) && f.first.sources.length
      && f.first.sources.every((s) => s.title && /^https:\/\//.test(s.url)))) return `${f.id}: first needs title, belts, learned and sources`;
  if (f.lessonUrl != null && !/^[a-z0-9-]+\.html$/.test(f.lessonUrl)) return `${f.id}: lessonUrl must be a local page`;
  if (f.thumbnail != null && (f.thumbnail.src !== `/assets/forms/${f.id}.webp`
      || f.thumbnail.width !== 960 || f.thumbnail.height !== 540
      || typeof f.thumbnail.alt !== 'string' || !f.thumbnail.alt.trim())) {
    return `${f.id}: thumbnail must be a local 960 × 540 image with alternative text`;
  }
  if ('videos' in f || 'hasDiagram' in f) return `${f.id}: media counts/diagram flags need real assets`;
  if (!f.review || !['pending', 'approved'].includes(f.review.status)) return `${f.id}: review.status must be "pending" or "approved"`;
  if (f.review.status === 'approved' && !(f.review.reviewer && f.review.reviewedOn && f.review.source)) {
    return `${f.id}: an approved record needs reviewer, reviewedOn and source`;
  }
  return null;
}
