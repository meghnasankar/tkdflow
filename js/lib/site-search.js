/* One search for the whole site: pure functions over data/search-index.json (scripts/build-search-index.mjs), used by search.html and tested in
   Node. The forms, the misspelled names and the events are searched by the rules their own pages have (catalog.js, did-you-mean.js, events.js);
   techniques, words and pages are compared here the way the library compares names: case, accents, spaces and hyphens do not count.

   Every answer has a rank, lower first:
     0 its name is exactly the words   1 its name begins with them   2 one name has them all   3 its names have them together (with its page's)
     4 its text has the words side by side   5 one paragraph has them all   6 its text has them all   7 as the beginning of longer words
   A group stands where its best answer stands, but a page with just this name comes first (inOrder). A wish for the Korean word (koreanFor), a
   fact about one form (formFact) and “form 10” (countedOn) are read before the search, and so are questions about a form (judgedForm, aboutForm,
   firstWith). The events come later and always below. */
import { normalize, plain, beltLabels, applyState, exactNameMatches, matchRank, firstForms, firstItfForm, nth, readQuery, saysStyle, SMALL_WORDS, STYLE_TERMS, SIGN_WORDS, signName, DEFAULT_STATE, BELTS, CARDINALS } from './catalog.js';
import { answerFor, wording, techniqueFor, letterDistance, soundKey } from './did-you-mean.js';
import { nearest } from './sounds-alike.js';
import { ALL_OF_A_KIND } from './move-names.js';
import { numberName, titleOf } from './form-name.js';
import { pictureWords, placeIndex, placeText } from './saved-place.js';
import { beltTitle, beltsAsked } from './belt-search.js';

export const MAX_QUERY = 80;
export const INDEX_URL = '/data/search-index.json';
export const SHOWN = 4;                 // answers of a group before “Show all”, or the link to the page that has the rest
const PER_PAGE = 2;                     // parts of one page: a long guide must not push the others out
export const SOURCES = /^(?:Sources|Credits)\b/;   // a list of links answers nothing: the index has only the name of such a part (scripts/build-search-index.mjs)

/** Shape check of the index (null when it is fine). */
export function indexProblem(data) {
  if (data?.version !== 1) return 'unsupported version';
  return ['forms', 'techniques', 'stances', 'words', 'pages', 'guides'].find((key) => !Array.isArray(data[key])) || null;
}

/* ── words ── */

/** The words of a text as they are compared: “School’s knife-hand” is school, knife, hand. */
export const wordsOf = (text) => String(text ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase()
  .replace(/['’]s(?![\p{L}\p{N}])/gu, '').replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) || [];
/** One and several are the same word: kicks, punches. */
const oneOf = (word) => (/^[a-z]{4,}$/.test(word) ? word.replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1') : word);
/** Every search asks this again for each word of the site: it is worked out once. */
const singles = new Map();
const single = (word) => { let one = singles.get(word); if (one === undefined) singles.set(word, one = oneOf(word)); return one; };
/** What people type, and what the pages say. */
const SAME = [
  ['uniform', 'dobok'], ['tournament', 'competition'], ['kid', 'child', 'children'], ['yell', 'shout', 'kihap'], ['sparring', 'gyeorugi', 'kyorugi', 'kyeorugi'],
  ['cost', 'price', 'fee'], ['login', 'signin'], ['signup', 'register'], ['email', 'mail'], ['headgear', 'helmet'], ['delete', 'deletion'], ['tie', 'tied'],
  ['hurt', 'pain', 'ache', 'sore'], ['pregnant', 'pregnancy'],
  ['center', 'centre'],   // the search reads British spelling as American (below), but the name of a place keeps its own
];
const sameAs = new Map(SAME.flatMap((group) => group.map((word) => [word, group])));
sameAs.set('gi', ['gi', 'uniform', 'dobok']);   // not the other way round: “uniform” is no question about the ITF word Guk Gi, self-control
sameAs.set('returning', ['returning', 'return', 'back']);   // nor here: “back” is a side of the body too

/** British spelling, read as the one the pages have. The names of events keep theirs: searchEvents asks for what was typed first. */
const BRITISH = [[/colour/gi, 'color'], [/\bcentre/gi, 'center'], [/\b(de|of)fence/gi, '$1fense'], [/\bpractis/gi, 'practic'], [/\bgrey/gi, 'gray'], [/\bfavourit/gi, 'favorit'], [/\blicence/gi, 'license'],
  [/\borganis/gi, 'organiz'], [/\bmemoris/gi, 'memoriz'], [/\bjudgement/gi, 'judgment'], [/\bprogramme\b/gi, 'program'],
  // And two words of parents: “my daughter is nervous” is the question about a child, and a bout is a match.
  [/\b(my|our|his|her) (?:little |young |younger |older )?(?:son|daughter|kids?|boy|girl|grandson|granddaughter|grandchild)\b/gi, '$1 child'], [/\bbout(s?)\b/gi, (all, s) => (s ? 'matches' : 'match')],
  [/\bhyong(s?)\b/gi, 'hyung$1']];   // another spelling of the same word
const american = (text) => BRITISH.reduce((said, [british, ours]) => said.replace(british, ours), text);
/** Words that ask how something began. Beside them “taekwondo” tells what is meant: its founder is not the one of this site. */
const BEGAN = new Set(['founder', 'founders', 'founded', 'found', 'inventor', 'invented', 'creator', 'created', 'began', 'begun', 'started', 'origin', 'origins']);

/** “Get started” asks for the beginning of one's own training, and not for that of taekwondo (“how did taekwondo get started”). */
const getsStarted = (words, i) => /^get(?:s|ting)?$/.test(words[i]) && words[i + 1] === 'started' && !words.includes('did');

/** The places of the words that make one of the `names` together: “do” and “san” in “do san tul”. */
function placesIn(words, names) {
  const at = new Set();
  words.forEach((_, i) => { for (const len of [1, 2, 3]) if (names.has(words.slice(i, i + len).join(''))) for (let j = i; j < Math.min(i + len, words.length); j++) at.add(j); });
  return at;
}
/** The words that tell what is asked for: “what is a back stance” asks for “back stance”, and “taekwondo timer” for “timer”. `names` are those of the
 *  forms and the Korean words: a small word in one of them counts (“Do San”, “An Makgi”). */
export function readAsked(q, names = new Set()) {
  const typed = String(q ?? '').slice(0, MAX_QUERY), text = american(typed), all = wordsOf(text.replace(/\btae[\s-]*kwon[\s-]*do\b|\btkd\b/gi, 'taekwondo'));
  const named = placesIn(all, names);
  let telling = all.filter((word, i) => named.has(i) || getsStarted(all, i) || !SMALL_WORDS.has(word));
  const tells = telling.length > 0;   // “the” and “how to” say nothing yet
  if (!tells) telling = all;
  if (telling.some((word) => word !== 'taekwondo' && word !== 'para') && !all.some((word, i) => BEGAN.has(word) && !getsStarted(all, i - 1))) telling = telling.filter((word) => word !== 'taekwondo');   // “para taekwondo” is no parallel stance
  const typing = /[\p{L}\p{N}]$/u.test(text);   // the last word may not be finished
  return {
    text: text.trim(), typed: typed.trim(), whole: all.join(''), telling, tells,
    begins: [all, telling].map((list) => ({ typed: list.join(''), one: list.length === 1 })),   // the beginning of a name, as it was typed: “ages” is not “Ageumson”
    wholes: [...new Set([all.join(''), telling.join(''), telling.map(single).join('')])].filter(Boolean),
    words: telling.map((word, i) => ({ word, one: single(word), same: (sameAs.get(single(word)) || []).map(single), last: typing && i === telling.length - 1 })),
  };
}

const korean = (word) => !/^[a-z0-9]/.test(word);
/** Whether a word of a text is the word asked for, or (with `begins`) begins with it. */
function isWord(said, asked, begins = false) {
  const one = single(said);
  if (one === asked.one || said === asked.word || asked.same.includes(one)) return true;
  if (korean(asked.word)) return said.includes(asked.word);
  return begins && asked.word.length >= (asked.last ? 3 : 4) && said.startsWith(asked.one.length > 3 ? asked.one : asked.word);
}

/** A single short word is not written over several words from a small one on: “ATU” is not “At USA …”, and “ATA” is not “at a time” (but “dosan” is
 *  “Do-San”). */
const noRun = (typed, from) => typed.length < 5 && SMALL_WORDS.has(from);

/* ── names ── */

const nameOf = (text) => {
  const words = wordsOf(text);
  return { whole: words.join(''), single: words.map(single).join(''), words, tails: words.map((_, i) => words.slice(i).join('')) };
};
/** Whether a name's words from one place on begin with what was typed, written in one or in two: “knifeh” for “knife hand”. `one`: a single word was
 *  typed. */
const runsOn = (name, from, typed, one) => Boolean(name.tails[from]?.startsWith(typed)) && !(one && typed.length > name.words[from].length && noRun(typed, name.words[from]));
/** Written in one or in two, a word of a name is the same: “knifehand”, “knife hand”. One letter is a word only by itself (“U shape block”), and so is a small
 *  word: the “an” of “an chagi” is not the beginning of “and”. */
const nameHas = (name, asked) => name.words.some((word) => isWord(word, asked))
  || (korean(asked.word) ? name.whole.includes(asked.word) : asked.word.length > 1 && !SMALL_WORDS.has(asked.word) && name.tails.some((_, i) => runsOn(name, i, asked.word, true)));
export function nameRank(names, asked) {
  if (names.some((name) => asked.wholes.some((whole) => name.whole === whole || name.single === whole))) return 0;
  if (names.some((name) => asked.begins.some(({ typed, one }) => typed.length > 1 && runsOn(name, 0, typed, one)))) return 1;
  if (names.some((name) => asked.words.every((word) => nameHas(name, word)))) return 2;
  return asked.words.every((word) => names.some((name) => nameHas(name, word))) ? 3 : Infinity;
}

/* ── texts ── */

/** Whether the words stand side by side in a line, written in any way: “point gap”, “head gear” for “headgear” (but not “at a” for “ATA”). */
function sideBySide(words, asked) {
  const one = asked.telling.length === 1;
  return asked.wholes.some((whole) => words.some((_, i) => {
    let run = '';
    for (let j = i; j < words.length && run.length < whole.length && !(j > i && one && noRun(whole, words[i])); j++) run += words[j];
    return run === whole || single(run) === whole;
  }));
}
/** The line with the most of the words, for a part that was found by its name. */
function nearestLine(lines, asked) {
  const score = lines.map((words) => asked.words.filter((word) => words.some((said) => isWord(said, word))).length);
  return score.indexOf(Math.max(...score));
}
/** How well a part's text answers, and which line does it best. The words may also stand in the names of the part and its page (“referee guide
 *  penalties”), but one of them has to be its own. */
function textRank(part, asked) {
  const all = (words, begins) => asked.words.every((word) => words.some((said) => isWord(said, word, begins)));
  const { lines, around } = part, best = (test) => lines.findIndex(test);
  let line = best((words) => sideBySide(words, asked));
  if (line >= 0) return { rank: 4, line };
  line = best((words) => all(words));
  if (line >= 0) return { rank: 5, line };
  for (const begins of [false, true]) {
    const own = best((words) => asked.words.some((word) => words.some((said) => isWord(said, word, begins))));
    if (own >= 0 && all([...lines.flat(), ...around], begins)) return { rank: begins ? 7 : 6, line: own };
  }
  return { rank: Infinity, line: -1 };
}

const EXCERPT = 150;
/** The sentence that was found, cut to a line or two around the first word asked for: a list of { text, hit }. */
export function excerpt(line, asked) {
  const said = [...line.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ from: m.index, to: m.index + m[0].length, word: wordsOf(m[0])[0] || '' }));
  const whole = said.filter(({ word }) => asked.words.some((a) => isWord(word, a))), hits = whole.length ? whole : said.filter(({ word }) => asked.words.some((a) => isWord(word, a, true)));
  let from = 0, to = line.length;
  if (line.length > EXCERPT) {
    const first = hits[0]?.from ?? 0, start = first < EXCERPT * 0.6 ? 0 : first - 50;
    from = start ? said.find((w) => w.from >= start).from : 0;
    if (line.length - from > EXCERPT) to = said.filter((w) => w.to <= from + EXCERPT).at(-1)?.to ?? from + EXCERPT;
  }
  const out = [], add = (text, hit) => { if (text) out.push({ text, hit }); };
  let at = from;
  for (const hit of hits.filter((h) => h.from >= from && h.to <= to)) { add(line.slice(at, hit.from), false); add(line.slice(hit.from, hit.to), true); at = hit.to; }
  add(line.slice(at, to), false);
  if (from) out.unshift({ text: '… ', hit: false });
  if (to < line.length) out.push({ text: ' …', hit: false });
  return out;
}

/** How people ask for the events of a place or an organization: “Texas”, “Texas tournaments”, “events in Texas”. */
const askedOf = (place) => place.flatMap((name) => [name, `${name} tournaments`, `${name} events`, `${name} calendar`, `events in ${name}`]);

/** The pages that show one technique step by step, by the names of the technique. The page's own name counts before the others it goes by (“crescent kick” is on the page of the target kick). */
function stepPages(pages) {
  const found = new Map(), all = pages.filter((page) => page.url.startsWith(STEPS));
  for (const names of [([, own]) => [own], ([, , ...others]) => others]) for (const page of all) for (const name of names(page.parts[0].also || [])) {
    if (name && !found.has(normalize(name))) found.set(normalize(name), { href: page.url, text: page.title.replace(/ in taekwondo$/, '') });
  }
  return found;
}
/** The index with everything prepared that each search needs. */
export function prepareSite(index) {
  const part = (p, title, also = []) => ({ ...p, names: [title, ...also].filter(Boolean).map(nameOf), raw: p.text.split('\n'), lines: p.text.split('\n').map(wordsOf) });
  // “Common mistakes” stands on every technique page: such a heading alone does not say which page is meant.
  const onPages = {};
  for (const page of index.pages) for (const title of new Set(page.parts.slice(1).map((p) => p.title))) onPages[title] = (onPages[title] || 0) + 1;
  const pages = index.pages.map((page) => ({ ...page, parts: page.parts.map((p, i) => ({ ...part(p, i ? p.title : page.title, page.place ? askedOf(page.place) : p.also), repeated: i > 0 && onPages[p.title] > 4, around: wordsOf(`${page.title} ${p.above || ''} ${p.title}`) })) }));
  return {
    forms: index.forms,
    spokenNames: new Set([...index.forms.map((f) => f.name), ...index.words.flatMap((w) => [w.term, w.itf]).filter((name) => name && wordsOf(name).length > 1)].map((name) => nameOf(name).whole)),   // “I” (two) alone stays a small word
    names: new Map(index.forms.map((f) => [f.id, f.name])),
    techniques: index.techniques.map(([key, poses, ids, ours]) => ({ key, poses, ours, lessons: ids.split(' '), names: [nameOf(key)] })),
    stances: index.stances.map(([key, ids, ours]) => ({ key, ours, lessons: ids.split(' '), names: [nameOf(key)] })),
    words: index.words.map((w) => ({ ...w, names: [w.term, w.hangul, w.english, ...w.names].filter(Boolean).map(nameOf) })),
    pages,
    steps: stepPages(index.pages),
    guides: index.guides.map((g) => ({ ...g, parts: [{ ...part(g, g.title), at: '', around: wordsOf(g.title) }] })),
  };
}

/* ── groups ── */

const byRank = (a, b) => a.rank - b.rank || (b.weight || 0) - (a.weight || 0) || a.at - b.at;
const group = (id, title, found, all = null) => {
  if (!found.length) return null;
  const items = found.map((item, at) => ({ ...item, at })).sort(byRank);
  return { id, title, total: items.length, best: items[0].rank, items, all };
};
const link = (page, q, more = {}) => `${page}?${new URLSearchParams({ q, ...more })}`;
const sentence = (s) => s[0].toUpperCase() + s.slice(1);

/** What a form says about itself, without the technique in its picture: that would make every fifth form an answer to “side kick”. */
const formWords = (f) => wordsOf([f.meaning, f.series, f.organization, ...(STYLE_TERMS[f.category] || []), ...(signName(f) ? SIGN_WORDS : []), 'forms', ...beltLabels(f), `${f.belt} belt`, f.difficultyLabel, f.description, ...(f.tags || [])].join(' '));
/** The words beside a form's whole name (“poomsae” in “koryo poomsae”), or null if its name is not there. */
function besideName(form, said) {
  const names = [form.name, form.koreanName, form.id, ...(form.aliases || [])].map(normalize);
  for (const len of [4, 3, 2, 1]) for (let i = 0; i + len <= said.length; i++) if (names.includes(said.slice(i, i + len).join(''))) return [...said.slice(0, i), ...said.slice(i + len)];
  return null;
}
/** On paper: every lesson has a picture chart and a text to read and print. */
const ON_PAPER = /\b(?:(?:in )?(?:larger?|big(?:ger)?)[ -](?:print|letters|type|font|text)|companions?|(?:print(?:able)? )?sheets?|pdfs?|print(?:able|outs?|ed|ing|s)?|worksheets?|handouts?|charts?|posters?)\b/gi;
const ITS_MOVES = /\b(?:(?:all|of|the) )*(?:moves?|movements?|techniques?)\b/gi;
const LARGE = /\b(?:larger?|big(?:ger)?)[ -](?:print|letters|type|font|text)\b/i;
/** The forms that “taegeuk 1 pdf”, “printable koryo” or “koryo moves chart” asks for, or null. */
function onPaper(site, text) {
  if (text.search(ON_PAPER) < 0) return null;
  const bare = text.replace(ON_PAPER, ' ').replace(ITS_MOVES, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:of|for) (?:the )?/i, ''), ids = bare ? exactNameMatches(site.forms, bare) : null;
  const forms = ids ? site.forms.filter((form) => ids.has(form.id) && form.lessonUrl) : [];
  return forms.length && forms.length < 9 ? forms : null;   // “printable forms” and “poomsae pdf” ask for the page that has them all
}
/** “Taegeuk 4 names list”, “list of moves koryo pdf”: the names of one form to print. A question without a word for paper has the list in the lesson, and
 *  one for large print or a chart wants the moves with their pictures, unless it says “names” or “list”. */
const WITH_PICTURES = new RegExp(`${LARGE.source}|\\b(?:charts?|posters?)\\b`, 'i'), NAMES_OR_LIST = /\b(?:names?|lists?)\b/i;
const NAMES_LIST = /\bnames\b.*\blist\b|\blist\b.*\bnames\b/i, OF_NAMES = /\b(?:names?|moves?|movements?|techniques?)\b/i;
const AROUND_NAMES = new RegExp(`${ON_PAPER.source}|\\b(?:names?|techniques?|lists?|all|its|and|korean|english|order)\\b|\\b(?:of|the|for|in|to|with|movements?|moves?|form|pattern|poomsae)\\b`, 'gi');
const namesOnPaper = (site, text) => (NAMES_LIST.test(text) || (OF_NAMES.test(text) && text.search(ON_PAPER) >= 0 && (NAMES_OR_LIST.test(text) || !WITH_PICTURES.test(text))) ? oneForm(site, text, AROUND_NAMES) : null);
/** What a judge or an examiner sees: every lesson has a part about it. */
const JUDGED = /\b(?:mistakes?|errors?|judg(?:es?|ed|ing)|examiners?|deductions?|differences?|criteria|scor(?:es?|ed|ing))\b/gi;
const AROUND_JUDGED = /\b(?:common|typical|usual|frequent|what|do|does|are|is|the|in|on|at|of|for|to|with|how|looks?|looking|points?|poomsae|form|pattern)\b|\?/gi;
/** The form that “koryo mistakes” or “what do judges look for in taegeuk 4” asks about, or null. */
function judgedForm(site, text) {
  const rest = text.replace(JUDGED, ' ');
  if (rest === text) return null;
  const bare = rest.replace(AROUND_JUDGED, ' ').replace(/\s+/g, ' ').trim(), ids = bare ? exactNameMatches(site.forms, bare) : null;
  const forms = ids ? site.forms.filter((form) => ids.has(form.id) && form.lessonUrl) : [];
  return forms.length === 1 ? forms[0] : null;
}
/* A question about a form, and not only its name: “what does koryo mean”, “koryo floor line”, “what is new in taegeuk 5”. The words of the question are
   taken away, and what is left has to be a form. */
const ABOUT = [
  { words: ['line', 'lines', 'floor', 'diagram', 'yeonmuseon'], sign: 'line', says: 'the line on the floor', at: 'about-form' },
  { words: ['new', 'introduced', 'techniques', 'moves', 'time'], sign: 'new', says: 'what is new in it', at: 'new-in-form' },
  { words: ['learn', 'learning', 'memorize', 'memorizing', 'remember', 'remembering', 'forget', 'practice', 'practicing', 'plan', 'part', 'parts', 'piece', 'step', 'steps', 'by', 'fast', 'faster', 'quickly', 'long', 'take', 'takes', 'days', 'weeks', 'best', 'way'], says: 'learn it part by part', at: 'learn-days',
    note: 'A plan for some days: one part again and again, then the next' },
  { words: ['mean', 'means', 'meaning', 'stand', 'stands', 'represent', 'represents', 'symbolize', 'symbolizes', 'symbol', ...SIGN_WORDS, 'named', 'after'], says: 'what it means', at: 'about-form' },
];
const oneOrTwo = (names) => (names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', '));
/** “In 20 days”, “a 10-minute plan”, “part 2”: such a number is no form and no movement. */
const TIME = /\bparts? \d\b|\b(?:in |for )?(?:\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten)[ -](?:minutes?|min|hours?|days?|weeks?|months?)\b/gi;
/** “Geon” alone can only be the sign of Taegeuk 1. The names of the other signs begin other words too (“gam” is in Gam-jeom), so they need the word trigram beside them. */
const SIGN_ALONE = /^\W*[gk]eon\W*$/i;
function aboutForm({ forms, spokenNames }, typed) {
  const whole = SIGN_ALONE.test(typed.text) ? readAsked(`${typed.text} trigram`, spokenNames) : typed;
  const asked = whole.text.search(TIME) < 0 ? whole : readAsked(`${whole.text.replace(TIME, ' ')} plan`, spokenNames), said = wordsOf(asked.text);
  for (const { words, sign, says, at, note: told } of ABOUT) {
    if (!(sign ? said.includes(sign) : said.some((word) => words.includes(word)))) continue;
    const name = asked.telling.filter((word) => !words.includes(word)).join(' '), signed = name && said.some((word) => SIGN_WORDS.includes(word)) && forms.filter((f) => signName(f) === normalize(plain(name)));
    const ids = signed?.length ? new Set(signed.map((f) => f.id)) : name && exactNameMatches(forms, name);   // “jin trigram” is Taegeuk 4
    const found = ids ? forms.filter((f) => ids.has(f.id) && f.lessonUrl && (sign !== 'line' || f.line)) : [];
    if (found.length !== 1) continue;   // “taegeuk meaning” asks for all eight
    const [form] = found, note = { line: form.line, new: oneOrTwo(form.news.map(([news]) => news)) }[sign] || told || form.description;
    return [{ kind: 'about', form, rank: 0, title: `${titleOf(form)}: ${says}`, ko: form.koreanName, href: `/${form.lessonUrl}#${at}`, note }];
  }
  return [];
}
/** “Which form has the first knifehand block”: in each style the form in which it comes for the first time, at that pose. */
const FIRST_TIME = /\b(?:which|what|when|where|in)\b.*\bfirst\b|\bfirst (?:form|poomsae|pattern|tul|time)\b.*\b(?:with|has|for)\b/i;
const NO_TECHNIQUE = ['first', 'time', 'form', 'forms', 'poomsae', 'pattern', 'patterns', 'tul', 'use', 'used', 'come', 'comes', 'appear', 'appears', 'learned', 'taught', 'new'];
function firstWith({ forms }, asked) {
  if (!FIRST_TIME.test(asked.text)) return [];
  const words = asked.telling.filter((word) => !NO_TECHNIQUE.includes(word)), wanted = words.length && readAsked(words.join(' '));
  if (!wanted) return [];
  const best = new Map();
  for (const form of forms) for (const [name, pose] of form.news) {
    const rank = nameRank([nameOf(name)], wanted), so = best.get(form.category);
    if (rank < 3 && !(so?.rank <= rank)) best.set(form.category, { rank, form, name, pose });
  }
  return [...best.values()].map(({ form, name, pose }) => ({ kind: 'about', form, rank: 0, title: `${titleOf(form)}: ${name.toLowerCase()}`, ko: form.koreanName, href: `/${form.lessonUrl}?pose=${pose}#player`,
    note: `For the first time in the ${form.organization} forms here, at ${placeText(form.id, pose - 1)}` }));
}
const lessonItem = (form, rank) => ({ kind: 'lesson', form, rank, title: titleOf(form), ko: form.koreanName, href: `/${form.lessonUrl || `forms.html?q=${encodeURIComponent(form.name)}`}`,
  note: [...(form.first ? [form.first.title, `usually learned as a ${form.first.learned}`] : [form.organization, form.beltLabel]), `${form.moves} movements`].join(' · '), more: form.lessonUrl ? { href: `/companions/${form.id}.html`, text: 'Read or print' } : null });
function lessons(site, asked) {
  const { forms } = site, printed = onPaper(site, asked.text), large = LARGE.test(asked.text);
  const judged = judgedForm(site, asked.text);
  if (judged) return group('lessons', 'Form lessons', [{ kind: 'lesson', form: judged, rank: 0, title: `${titleOf(judged)}: common mistakes, and what judges look at`, ko: judged.koreanName, href: `/${judged.lessonUrl}#judged`,
    note: 'What counts at a tournament, and the usual mistakes', more: { href: `/${judged.lessonUrl}`, text: 'Open the lesson' } }]);
  const named = namesOnPaper(site, asked.text);
  if (named) return group('lessons', 'Form lessons', [{ kind: 'lesson', form: named, rank: 0, title: `${titleOf(named)}: names only`, ko: named.koreanName, href: `/companions/${named.id}.html#names`,
    note: `The name of every move in order${named.category === 'ata' ? '' : ', in English and Korean'}, to print`, more: { href: `/${named.lessonUrl}`, text: 'Open the lesson' } }]);
  if (printed) return group('lessons', 'Form lessons', printed.map((form) => ({ kind: 'lesson', form, rank: 0, title: `${titleOf(form)}: ${large ? 'large print' : 'picture chart and text'}`, ko: form.koreanName, href: `/companions/${form.id}.html${large ? '#large' : ''}`,
    note: large ? 'Big letters and pictures, to print' : 'Every movement with its picture and its words, to read or print, also in large print', more: { href: `/${form.lessonUrl}`, text: 'Open the lesson' } })));
  const fact = placeIn(site, asked, (form) => lessonItem(form, 0)) || formFact(site, asked, (form) => lessonItem(form, 0)) || countedOn(site, asked, (form) => lessonItem(form, 0));
  if (fact) return { ...group('lessons', 'Form lessons', fact), told: true };
  const told = [...aboutForm(site, asked), ...firstWith(site, asked)], only = told.length === 1 ? new Set([told[0].form.id]) : null;
  if (told.length > 1) return group('lessons', 'Form lessons', told);
  const q = only ? told[0].form.name : asked.text, exact = exactNameMatches(forms, q), item = lessonItem;
  const said = wordsOf(plain(q));
  // A grade as the cards write it: “ninth kup” and “gup 9” are “9th gup”. “The 8 trigrams” are the trigrams, and “Geon” is Keon.
  const read = ['gup', 'trigrams', 'keon'].some((word) => said.includes(word)) ? readAsked(plain(q).replace(/\b(\d{1,2})(?= gup\b)/g, (n) => nth(Number(n))), site.spokenNames) : asked;
  const found = applyState(forms, { ...DEFAULT_STATE, q }).flatMap((form) => {
    const own = formWords(form), beside = besideName(form, said)?.filter((word) => !SMALL_WORDS.has(word));
    // Its whole name, and what a school calls it or what it says about itself: this form is meant. The last word may not be finished (“do san tu”).
    if (!exact && beside?.every((word) => saysStyle(word) || own.some((w) => w.startsWith(word)))) return [item(form, 1)];
    const rank = exact ? 0 : matchRank(form, q);
    if (rank < 2 || (rank === 2 && read.words.every(({ word }) => word.length > 2))) return [item(form, rank === 2 ? 3 : rank)];
    // Its text: by whole words here, or “ring” would find every form with “during”.
    if (!read.words.every((word) => own.some((said) => isWord(said, word, true)))) return [];
    const whole = read.words.every((word) => own.some((said) => isWord(said, word)));   // “yell” is not “yellow”
    return [item(form, !whole ? 7 : asked.words.length > 1 && asked.telling.includes('belt') ? 1 : 5)];
  });
  // Who asks as a beginner gets the first form of each style, before the others.
  const starts = firstForms(forms, q), tul = firstItfForm(forms, { ...DEFAULT_STATE, q });
  if (starts.length) return group('lessons', 'Form lessons', [...starts.map((form) => ({ ...item(form, exact ? 0 : 1),
    // ITF has no pattern for the 10th gup, and the word is mostly theirs.
    ...(form === tul ? { note: 'ITF white belts (10th gup) learn single exercises first. This is the first pattern, for the 9th gup.' } : {}) })),
  ...found.filter((i) => !starts.includes(i.form)).map((i) => ({ ...i, rank: Math.max(i.rank, 1) }))], { href: link('/forms.html', q), text: 'in the forms library' });
  return group('lessons', 'Form lessons', [...told, ...found], { href: link('/forms.html', q), text: 'in the forms library' });
}

/** The pages that say what to learn for one belt. */
const belts = (site, asked) => group('belts', 'What to learn for a belt', beltsAsked(asked.text).map((belt) => ({ rank: 2, title: beltTitle(belt), href: belt.page,
  note: `${belt.grade} · ${oneOrTwo(belt.forms.map((id) => numberName(id) || site.names.get(id)))}` })));

const someLessons = (site, ids) => {
  const names = ids.map((id) => numberName(id) || site.names.get(id)), shown = names.length > 4 ? names.slice(0, 3) : names;
  return `${names.length} lesson${names.length === 1 ? '' : 's'}: ${shown.join(', ')}${names.length > shown.length ? ` and ${names.length - shown.length} more` : ''}`;
};
const asksHow = (asked) => /^\s*how (?:to|do|can|should)\b/i.test(asked.text);
/** “Kick”, “blocks”: one word for all of a kind. */
const asksKind = (asked) => asked.telling.length === 1 && ALL_OF_A_KIND.has(asked.words[0].one);
function techniques(site, asked) {
  // Geumgang-makgi is the name of a block, not “makgi in Keumgang.”
  const own = site.words.some((w) => nameRank(w.names, asked) === 0), told = own && techniqueFor(site.forms, asked.text)?.place ? null : techniqueFor(site.forms, asked.text), words = told ? readAsked(told.words) : asked, found = [];
  // “Kick” asks for all of them, so each one leads to its page “How to do a …” too. Who names a single kick finds that page by itself. ATA's numbered kicks have none.
  const steps = (...names) => (asksKind(asked) && names.map((name) => name && site.steps.get(normalize(name))).find(Boolean)) || undefined;
  if (told?.place) found.push({ rank: 0, weight: 1e6, title: sentence(told.words) + told.place, href: told.href, note: 'Every movement with it. Each link opens the lesson there.' });
  for (const t of site.techniques) {
    if (t.key.startsWith('#') && !words.telling.some((word) => t.key[1] === word)) continue;   // “front kick” asks for all of them, not for each of ATA's numbers
    const rank = nameRank(t.names, words);
    if (rank < 4) found.push({ rank, weight: t.poses, title: sentence(t.key), href: link('/techniques.html', t.key), note: `${t.poses === 1 ? 'Once' : `${t.poses} times`} in ${someLessons(site, t.lessons)}${t.ours && !t.key.includes(t.ours) ? `. ATA’s name for our “${t.ours}”` : ''}`, more: t.key.startsWith('#') ? undefined : steps(t.key, t.ours) });
  }
  const held = [];
  for (const s of site.stances) {
    const rank = nameRank(s.names, words);
    if (rank < 4) held.push({ rank, weight: s.lessons.length, title: sentence(s.key), href: link('/techniques.html', s.key), note: `Every movement in it, in ${someLessons(site, s.lessons)}${s.ours ? `. ATA’s name for our “${s.ours}”` : ''}`, more: steps(s.key, s.ours) });
  }
  // “Ap chagi”, “아래막기” or “sitting stance”: the finder knows more names than the index has. A word that is exactly that comes first.
  if (told && !found.length && !held.length) return group('techniques', 'Techniques', [{ rank: 3, last: true, title: sentence(told.words), href: told.href, note: 'Every movement with it. Each link opens the lesson there.' }]);
  // The finder knows a stance by its whole name: “horse” alone finds nothing there.
  const typed = !found.length && held.length ? held[0].title.toLowerCase() : words.telling.map((w, i) => (site.techniques.some((t) => nameHas(t.names[0], { ...words.words[i], one: w, same: [] })) ? w : words.words[i].one)).join(' ');
  return group('techniques', 'Techniques', [...found, ...held], { href: told?.href || link('/techniques.html', typed), text: 'in the technique finder' });
}

function words(site, asked) {
  const found = site.words.flatMap((w) => {
    const rank = nameRank(w.names, asked);
    return rank < 4 ? [{ rank, title: w.term, ko: w.hangul, href: `/glossary.html#${w.id}`, itf: w.org === 'ITF', word: w, note: w.english + (w.org ? ` (${w.org})` : w.itf ? `. ITF: ${w.itf}` : '') }] : [];
  });
  return group('words', 'Taekwondo words', found, { href: link('/glossary.html', asked.words.map(({ one }) => one).join(' ')), text: 'in the glossary' });
}

const STEPS = '/techniques/', OWN_NAMES = 6;   // the pages that show one technique step by step, and how many of its names are its own: title, “how to do a …”, English, Korean
/** The rank of a part by its names: also “referee guide penalties”, where the page's name has the other words. */
function partRank(page, part, asked) {
  const named = nameRank(part.names, asked), own = named + (part.repeated && named < 3 ? 1 : 0);   // one behind a part with a name of its own
  if (own < 4 || !asked.words.some((word) => part.names.some((name) => nameHas(name, word)))) return own;
  return nameRank([...part.names, ...page.parts[0].names], asked);
}
/** “What is ITF” asks what it is, and not for its tournaments: without one of these words the page with an organization's events comes after the parts
 *  that explain it. */
const EVENT_WORDS = ['tournament', 'event', 'calendar'];
function places(list, asked) {
  const forEvents = asked.words.some((word) => EVENT_WORDS.some((said) => isWord(said, word, true)));
  return list.flatMap((page) => {
    const parts = page.parts.flatMap((part, at) => {
      const named = partRank(page, part, asked), text = textRank(part, asked);
      const { rank, line } = named < 4 ? { rank: named, line: text.line >= 0 ? text.line : nearestLine(part.lines, asked) } : text;
      if (rank === Infinity) return [];
      const typed = part.names.some((name) => name.whole === asked.whole);
      const main = at === 0, demoted = SOURCES.test(part.title) ? 4 : 0, least = page.organization && !forEvents ? 3 : 0;
      // “What is a form” in just these words comes before “form”, and before a part that is only named by the word itself.
      return [{ rank: Math.max(rank + demoted, least), weight: (main ? 1 : 0) + (main && asksHow(asked) && page.url.startsWith(STEPS) ? 1 : 0) + (typed ? 2 : 0), typed, name: page.url.startsWith(STEPS) && main ? part.also.slice(1, 5) : null, titled: main && nameRank(part.names.slice(0, 1), asked) < 3, step: page.url.startsWith(STEPS), own: nameRank(part.names.slice(0, OWN_NAMES), asked) === 0, title: main ? page.title : [part.above, part.title].filter(Boolean).join(': '), page: main ? '' : page.title, href: page.url + (part.at ? `#${part.at}` : ''), excerpt: excerpt(part.raw[line] || '', asked) }];
    });
    return parts.sort((a, b) => a.rank - b.rank || b.weight - a.weight).filter((p, i, all) => all.findIndex((o) => o.href === p.href) === i).slice(0, PER_PAGE);
  });
}

/** What the library has of a style (“The library has the first 6 ITF patterns”, “Did you mean Songahm 1 to 3?”) answers a question about its forms: every other word is a belt or a
 *  grade, or there is a number beside a word for a form (“Taegeuk 9”). “ITF tournament” and “poomsae scoring” ask for something else. */
const GRADES = new Set([...BELTS.slice(1), 'belt', 'color', 'gup', 'dan', 'degree', 'poom', 'grade', 'beginner', 'beginners', 'intermediate', 'advanced']);
function asksForForms(q) {
  const { n, tokens, words } = readQuery(q);
  return words.every((word) => GRADES.has(word)) || (n !== null && n < 30 && tokens.some((word) => saysStyle(word) && !['wt', 'itf', 'ata', 'kukkiwon'].includes(word)));
}

/** What TKDflow has no page about, though people ask for it and single words of the question stand somewhere. The
 *  second says nothing any more once the glossary has that word. The fourth is a question that TKDflow can answer
 *  instead: where to look for a school. */
const NO_PAGE = [
  [/\b(?:class|classes|schools?|dojangs?|dojos?|gyms?|clubs?)\b.*\b(?:near|nearby|close to)\b/i, 'TKDflow has no list of schools or classes near you.', '', 'find a school'],
  [/\bcount(?:ing)?\b.*\bkorean\b|\bkorean\b.*\b(?:numbers?|count(?:ing)?)\b|\bnumbers?\b.*\bkorean\b/i, 'TKDflow has no page with the Korean numbers.', 'hana'],
];

/** “Am I too old at 42”, “start taekwondo at 50”, “I am 45, can I start”: no page has the number, and all of them ask the same. */
const ADULT_AGE = /\b(?:(?:i am|i['’]?m|aged?) [2-9]\d(?! ?(?:min|hour|day|week|month))|[2-9]\d[- ]years?[- ]olds?)\b.*\b(?:start|begin|learn|join|try|do)\b|\btoo (?:old|late)\b.*\b[2-9]\d\b|\b[2-9]\d\b.*\btoo (?:old|late)\b|\b(?:start|begin|learn)(?:n?ing)?\b.*\bat (?:age |the age of )?[2-9]\d\b/i;

/* ── questions with one answer ── */

/** What stands around a name when only its Korean is asked for: [pattern, whether it says so by itself]. “Korean low block” does not: “Korean Open” is
 *  a tournament. */
const WISHES = [
  [/\s+in (?:the )?korean(?: language)?$/i, true], [/^(?:the )?korean (?:names?|words?|terms?|translations?|pronunciation) (?:of|for) (?:the |an? )?/i, true],
  [/^(?:how (?:to|do (?:you|i|we)|would you|is|are) )(?:say|pronounced?|spell) (?:the word )?/i, true], [/^pronunciation of /i, true], [/\s+pronunciation$/i, true], [/^how (?:is|are) (?=.* pronounced$)/i, true], [/\s+pronounced$/i, true],
  [/\s+korean (?:names?|words?|terms?|translations?|pronunciation)$/i, true], [/\s+korean$/i, false], [/^korean /i, false],
];
/** “How to say front kick in ko”: the last word is on its way to “Korean”. */
const HALF_KOREAN = /\s+in (?:the )?k(?:o(?:r(?:e(?:an?)?)?)?)?$/i;
/** “What is the Korean word for low block” asks for “low block”: { words, sure }, or null. */
export function koreanFor(text) {
  let words = text.replace(/[?!.\s]+$/, '').replace(/^(?:what(?:['’]?s| is| are| do you call)|tell me|name)\s+(?=.*korean)/i, '').trim(), sure = false, wish = false;
  for (let again = true; again;) {
    again = false;
    for (const [pattern, says] of WISHES) {
      const rest = words.replace(pattern, '').trim();
      if (rest !== words) { words = rest; wish = again = true; sure = sure || says; }
    }
  }
  if (sure) words = words.replace(HALF_KOREAN, '');
  return wish && wordsOf(words).some((word) => !SMALL_WORDS.has(word)) ? { words, sure } : null;
}
/** The one form that a text names when the words of the question are left out, or null. */
function oneForm(site, text, beside) {
  const bare = text.replace(beside, ' ').replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim(), ids = bare ? exactNameMatches(site.forms, bare) : null;
  return ids?.size === 1 ? site.forms.find((form) => ids.has(form.id) && form.lessonUrl) || null : null;
}
const OF_MOVES = /\b(?:all|of|the|for|in|movements?|moves?|poses?|names?|words?|terms?|techniques?)\b/gi;
const HOW_MANY = /\bhow many (?:movements?|moves|steps|poses|techniques)\b|\bnumber of (?:movements|moves|steps)\b|\S\s+(?:movements|moves)$/i, KIHAP = /\b(?:kihaps?|kiaps?|kiais?|yells?|shouts?)\b/i;
const AROUND = /\b(?:how|many|number|of|movements?|moves?|steps|poses|techniques|does|do(?![\s-]*san)|did|is|are|has|have|had|there|the|in|for|on|at|where|when|which|what|you|i|we|with|to|a|form|pattern|poomsae|kihaps?|kiaps?|kiais?|yells?|shouts?)\b/gi;
/** “Koryo movement 5”, “the last move of Koryo”: one of them. */
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'last'];
const ONE_MOVE = new RegExp(`\\b(?:movement|move|step|(pose)) (?:number |no\\.? ?|#)?(\\d{1,2})\\b|\\b(?:(\\d{1,2})(?:st|nd|rd|th)|(${ORDINALS.join('|')})) (?:movement|move|step|(pose))\\b`, 'i');
/** “Moves of Taegeuk 4” and “Taegeuk 4 step by step”: all of them. */
const ALL_MOVES = /\b(?:movements|moves|steps|poses|techniques|sequence)\b|\bstep[ -]by[ -]step\b/i;
const AROUND_ALL = new RegExp(`\\bstep[ -]by[ -]step\\b|\\b(?:all|each|every|list|names?|order|sequence|written|words)\\b|${AROUND.source}`, 'gi');
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
/** “How many movements does Koryo have” and “kihap Taegeuk 5”: the lesson, with the answer beside its name. */
function formFact(site, asked, lesson) {
  const count = HOW_MANY.test(asked.text), yell = KIHAP.test(asked.text);
  if (!count && !yell) return movesOf(site, asked, lesson);
  const form = oneForm(site, asked.text, AROUND);
  if (!form) return count ? movesOf(site, asked, lesson) : null;
  const at = (form.kihap || []).map(([movement, name]) => `movement ${movement} (${name})`), item = lesson(form);
  if (count && !yell) return [{ ...item, title: `${titleOf(form)}: ${form.moves} movements` }];
  return at.length ? [{ ...item, note: `Kihap at ${listed(at)}` }] : [{ ...item, note: `${item.note}. The lesson marks no kihap: ask your instructor where your school has one.` }];
}
/** One movement or pose of a form, or all its movements in order. */
/** “movement 10 (kick)”, “move 18 of 23, punch 2 of 2”: the words that the lessons put behind the number. */
const PICTURE = new RegExp(`^(?: of \\d{1,2})?,? ?\\(?((?:${pictureWords().join('|')})(?: \\d(?= of \\d))?)(?: of \\d)?\\)?(?![a-z])`, 'i');
function movesOf(site, { text: typed }, lesson) {
  const [said, before, ...rest] = ONE_MOVE.exec(typed) || [], [digits, counted, word, after] = rest;
  const behind = said ? typed.indexOf(said) + said.length : 0, [named, picture] = (said && PICTURE.exec(typed.slice(behind))) || ['', ''];
  const text = named ? typed.slice(0, behind) + typed.slice(behind + named.length) : typed;
  if (!said && (!ALL_MOVES.test(text) || /\b(?:learn|memori|remember|practic)/i.test(text))) return null;   // “learn Koryo step by step” asks for the plan
  const form = oneForm(site, said ? text.replace(said, ' ') : text, AROUND_ALL);
  if (!form) return null;
  const item = lesson(form), last = /^last$/i.test(word), n = last ? form.moves : Number(digits || counted) || ORDINALS.indexOf(word?.toLowerCase()) + 1;
  const pose = said && (before || after) && !last, place = pose ? placeText(form.id, n - 1) : '';
  const shown = picture && !pose ? placeIndex(form.id, n, picture.toLowerCase()) : -1;
  if (shown > 0) return [{ ...item, title: `${titleOf(form)}: ${placeText(form.id, shown)}`, href: `${item.href}?pose=${shown + 1}#player`, note: 'The lesson opens there.' }];
  if (place) return [{ ...item, title: `${titleOf(form)}: ${place}`, href: `${item.href}?pose=${n}#player`, note: 'The lesson opens there.' }];
  if (said && !pose && n > 0 && n <= form.moves) return [{ ...item, title: `${titleOf(form)}: movement ${n}${last ? ', the last one' : ''}`, href: `${item.href}?moves=${n}-${n}#player`, note: 'The lesson opens at this movement, and Play repeats it' }];
  return [{ ...item, title: `${titleOf(form)}: ${said ? '' : 'all '}${form.moves} movements${said ? '' : ' in order'}`, href: `${item.href}#moves-title`,
    note: `The list beside the player has each one with its English${form.category === 'ata' ? '' : ' and Korean'} name`, more: said ? item.more : { href: `/companions/${form.id}.html#names`, text: 'Print the names' } }];
}
const COUNTED = ['ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth'], TEN_ON = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen'];
/** What may stand around such a number: “what is the 10th WT form”, “which poomsae is number ten”. */
const AROUND_COUNTED = /\b(?:what|which|is|the|wt|kukkiwon|world taekwondo|taekwondo|number|no|form|poomsae)\b|[#?.]/gi;
/** “Form 10” with no style: WT's forms, counted on from Taegeuk 8. The number alone asks for it too, but not “10th” (a belt) or “nine”. */
function countedOn(site, asked, lesson) {
  const text = asked.text.toLowerCase(), left = text.replace(AROUND_COUNTED, ' ').trim(), named = /\b(?:form|poomsae)\b/.test(text), digits = /^(\d+)(st|nd|rd|th)?$/.exec(left);
  const n = COUNTED.includes(left) ? COUNTED.indexOf(left) + 9 : TEN_ON.includes(left) ? named && TEN_ON.indexOf(left) + 10 : digits && (named || !digits[2]) ? Number(digits[1]) : 0;
  const wt = site.forms.filter((form) => form.category === 'wt'), form = n > 8 ? wt[n - 1] : null;
  return form?.lessonUrl ? [{ ...lesson(form), note: `Only Taegeuk 1 to 8 have a number. Counted on, ${titleOf(form)} is the ${nth(n)} WT form.` }] : null;
}

/* ── a place in a form, in other words than “movement 12” ── */

/** “After movement 12”, “before the 5th move”, “movement 12, what is next”. */
const BESIDE_MOVE = /\b(after|before|follows) (?:the )?(?:(?:movement|move|step|number) |#)?(\d{1,2})(?:st|nd|rd|th)?(?: (?:movement|move|step))?\b|\b(?:movement|move|step) (\d{1,2})\b(?=.*\bnext\b)/i;
const AROUND_NEXT = /\b(?:what|which|comes?|goes|go|is|do(?![\s-]*san)|does|i|you|we|next|movement|move|step|the|a|in|of|for|on|right|form|pattern|poomsae|tul)\b/gi;
/** “Middle of Taegeuk 4”, “second half of Koryo”, “Koryo part 2”: the parts are those of the lesson. */
const SOME_PART = /\b(?:part|section) (\d)\b|\b(first|second|third|fourth|fifth|sixth|last|final) (part|section|half)\b|\b(middle|beginning|ending)\b|\b(start|end)(?: of\b|$)/i;
const AROUND_PART = /\b(?:i|we|always|keep|forget|forgot|forgetting|remember|can['’]?t|cannot|stuck|get|lost|am|at|in|from|of|the|only|just|practice|learn|repeat|show|play|me|my|how|to|does|do(?![\s-]*san)|go|goes|movements?|moves?|form|pattern|poomsae|tul)\b/gi;
const PLAYS = 'The lesson opens there, and Play repeats it';
/** The first and the last movement of what is asked for, and its name. */
function partOf({ parts, moves }, [, digit, ordinal, piece, place, edge]) {
  const ends = [...parts.slice(1).map((first) => first - 1), moves], some = (n) => ({ part: n, first: parts[n - 1], last: ends[n - 1], name: `part ${n}` });
  if (/half/i.test(piece)) {
    if (!/^(?:first|second|last)$/i.test(ordinal)) return null;
    const second = parts.slice(1).sort((a, b) => Math.abs(a - 1 - moves / 2) - Math.abs(b - 1 - moves / 2))[0];   // where a part begins, not in the middle of one
    return /first/i.test(ordinal) ? { first: 1, last: second - 1, name: 'the first half' } : { first: second, last: moves, name: 'the second half' };
  }
  if (/middle/i.test(place)) return { first: parts[1], last: ends.at(-2), name: 'the middle' };
  if (/^(?:last|final)$/i.test(ordinal) || /^end/i.test(place || edge)) return some(parts.length);
  const n = digit ? Number(digit) : ordinal ? ORDINALS.indexOf(ordinal.toLowerCase()) + 1 : 1;
  return n > 0 && n <= parts.length ? some(n) : null;
}
/** The lesson at the place that is asked for, or null. */
function placeIn(site, { text }, lesson) {
  const at = (form, query, title, note = PLAYS) => [{ ...lesson(form), title: `${titleOf(form)}: ${title}`, href: `/${form.lessonUrl}?${query}#player`, note }];
  const beside = BESIDE_MOVE.exec(text);
  if (beside) {
    const [said, way, one, other] = beside, form = oneForm(site, text.replace(said, ' '), AROUND_NEXT), n = Number(one || other);
    if (!form || n < 1 || n > form.moves) return null;
    if (/before/i.test(way)) return n > 1 ? at(form, `moves=${n - 1}-${n}`, `movement ${n - 1} comes before movement ${n}`) : at(form, 'pose=1', 'the ready position comes before movement 1', 'The lesson opens there.');
    return n < form.moves ? at(form, `moves=${n}-${n + 1}`, `movement ${n + 1} comes after movement ${n}`) : at(form, `moves=${n}-${n}`, `movement ${n} is the last one`, 'After it you go back to the ready position.');
  }
  const piece = SOME_PART.exec(text), whole = piece && oneForm(site, text.replace(piece[0], ' '), AROUND_PART), part = whole && partOf(whole, piece);
  if (part) return at(whole, part.part ? `part=${part.part}` : `moves=${part.first}-${part.last}`, `${part.name}, movements ${part.first} to ${part.last}`);
  // “Koryo 12 to 15”, “Koryo moves 12-15”.
  const [, whose, from, to] = /^(.*?\S)(?: (?:movements?|moves?|steps?))? #?(\d{1,2}) ?(?:-|–|to|until|through) ?(\d{1,2})$/i.exec(text) || [], some = whose && oneForm(site, whose, /(?!)/);
  if (some && Number(from) > 0 && Number(from) < Number(to) && Number(to) <= some.moves) return at(some, `moves=${Number(from)}-${Number(to)}`, `movements ${Number(from)} to ${Number(to)}`);
  // “Koryo 12”: the name is whole without the number, so that is a movement. “Taegeuk 4” is a form, and “Taegeuk 1 to 8” are eight.
  const [, name, digits] = /^(?!.*(?: (?:to|and|or|until|through|vs)|[-–,&]) \d+$)(.*\S) #?(\d{1,2})$/i.exec(text) || [], form = name && oneForm(site, name, /(?!)/), n = Number(digits);
  if (form && n > form.moves) return [{ ...lesson(form), note: `There is no movement ${n}: this form has ${form.moves}.` }];
  return form && n > 0 ? at(form, `moves=${n}-${n}`, `movement ${n}`) : null;
}
/** “What comes after a low block”, “next move after movement 12”: in one form its list has the answer, and without a form nobody can know. Then the
 *  page that asks for the order comes first, with a word about how to ask. Null: something else comes after something. */
const NEXT_AFTER = /^(?:what|which|(?:the )?next|(?:the )?(?:move|movement|step))\b.*\bafter (.+)$/i;
function nextAfter(site, { text }, options) {
  const thing = NEXT_AFTER.exec(text.replace(/[?.!]+$/, ''))?.[1];
  if (!thing) return null;
  const [said, , n] = BESIDE_MOVE.exec(text) || [], numbered = said && /move|step/i.test(text) && !text.replace(said, ' ').replace(AROUND_NEXT, ' ').replace(/[^\p{L}\p{N}]/gu, '');
  const told = said ? null : techniqueFor(site.forms, thing), form = told && new URLSearchParams(told.href.split('?')[1]).get('form');
  if (!numbered && !told) return null;
  if (form) {
    const f = site.forms.find(({ id }) => id === form), item = { ...lessonItem(f, 0), title: `${titleOf(f)}: all ${f.moves} movements in order`, href: `/${f.lessonUrl}#moves-title`, note: `Look for “${told.words}” in the list. The line below it is what comes next` };
    return { groups: [group('lessons', 'Form lessons', [item])], total: 1, note: null, empty: false };
  }
  const example = numbered ? (Number(n) < 30 ? `Koryo after movement ${n}` : 'Koryo after movement 12') : `What comes after ${told.words} in Taegeuk 1`;
  return { ...lookUp(site, 'what comes next', options), note: ['Every form has its own order. Write the name of the form too, for example ', { text: example, q: example }, '.'] };
}
/** “Low block #2”: ATA's form sheets number some kicks (“#2 front kick”), and no other technique has such a number. Then the rest is what is asked for. */
const NUMBERED = /\s*(?:#|\b(?:number|no\.?) )(\d{1,2})\b|\s(\d)$/i;
function withoutNumber(site, asked, options) {
  const [said, sharp, bare] = NUMBERED.exec(asked.text) || [], rest = said && asked.text.replace(said, ' ').replace(/\s+/g, ' ').trim(), told = rest && techniqueFor(site.forms, rest);
  if (!told || told.place || site.techniques.some((t) => nameRank(t.names, asked) < 4)) return null;
  const found = lookUp(site, rest, options);
  return found.total ? { ...found, note: [`There is no number ${sharp || bare} for “${rest}” here: only some kicks of the ATA forms are numbered.`] } : null;
}
/** “20 minutes”, “I only have half an hour”: somebody has this much time. “Practice now” and the practice plan ask for it. */
const TIME_ONLY = /^(?:(?:i|we|have|['’]?ve|got|only|just|a|for|in|with|practice|training|what|can|do|to) ?)*(?:[5-9]|\d\d|five|ten|fifteen|twenty|thirty|half an|an)[ -]?(?:min|mins|minutes?|hours?)(?: (?:a|per|day|every|practice|training|session|only|free|long|plan|of|time))*[?.]*$/i;

/** “Exercise every other day”, “train twice a week”: the practice plan asks on which days, and a part for parents says how often. */
const HOW_OFTEN = /^(?!.*\bhow\b).*\b(?:practic\w+|exercis\w+|train(?:ing)?|work ?outs?)\b.*\b(?:every (?:other|second|third) day|(?:once|twice|(?:\d|two|three|four|five|six) (?:times|days)) (?:a|per|every|each) week)\b/i;
/** “Belt test in three weeks”, “my tournament is in 10 days”: whoever has a date gets the plan for the days until then, and after it what the rest asks for.
 *  “Tournaments in two weeks” and “tournament next month” ask for the calendar. */
const DAYS_LEFT = /\b(?:in|within|only|have) (?:about |only )?(?:\d{1,2}|an?|one|two|three|four|five|six|seven|eight|nine|ten|a few|a couple of) (?:days?|weeks?|months?)(?: (?:left|time|away|from now))?\b|\b(?:\d{1,2}|an?|one|two|three|four|five|six|seven|eight|nine|ten) (?:days?|weeks?|months?) (?:left |away )?(?:until|till|to|before|left|away)\b/i;
const SOON = /\b(?:tomorrow|soon|(?:next|this) (?:week|month|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day))\b/i;
const THE_TEST = /^(?:(?:i|we|have|is|my|our|the|a|an|there|got|how|to|prepare|preparing|ready|get|for|until|next|first|1st|white|yellow|orange|green|blue|purple|brown|red|black|color|belt|dan|poom|promotion|taekwondo) )*(?:(test|exam|grading)|tournament|competition)(?: is)?$/i;
function beforeDate(site, { text }, options) {
  const days = DAYS_LEFT.exec(text), said = days || SOON.exec(text), rest = said && text.replace(said[0], ' ').replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim(), [thing, test] = (rest && THE_TEST.exec(rest)) || [];
  if (!thing || (!test && !days)) return null;
  const pages = (q) => lookUp(site, q, options).groups.filter((g) => g.id === 'pages').flatMap((g) => g.items);
  const plan = pages('practice plan').filter((item) => item.href === '/practice-plan.html'), about = pages(test ? 'belt test' : 'tournament guide').filter((item) => item.href !== '/practice-plan.html' && item.rank < 2);
  const items = days ? [...plan, ...about] : [...about, ...plan];
  return items.length ? { groups: [{ id: 'pages', title: 'Pages and guides', total: items.length, best: 0, items, all: null }], total: items.length, note: null, empty: false } : null;
}

/* ── the order of the groups ── */

/** The pages that come before the other groups. “Low block” asks for the page that shows it step by step, and “belt order” for the belts, not for the
 *  word Tti. */
function leaders(groups, asked, question) {
  const others = groups.filter((g) => g.id !== 'pages'), items = groups.find((g) => g.id === 'pages')?.items || [], several = asked.telling.length > 1;
  if (!question && asksKind(asked)) return [];   // “kick” asks for all kicks
  // A word that only ITF has (“Niunja Sogi”) comes before the page that shows WT's way, unless it is that page's own name too (“walking stance”).
  // So does a name that the lessons use themselves (“crescent kick”), and one that is not the ITF word's own (“inward block” for Anuro).
  const own = ({ word }) => nameRank([word.term, word.english].map(nameOf), asked) === 0;
  const onlyItf = !others.some((g) => g.id === 'techniques' && g.best === 0) && others.some((g) => g.items.some((item) => item.rank === 0 && item.itf && own(item)));
  // “Sparring” and “belt” are plain English: who types them wants to read about it, and the Korean word for it comes after the pages. (“Dobok” and “kihap” ask for the word.)
  const spoken = others.find((g) => g.id === 'words' && g.best === 0), english = spoken?.items.every(({ rank, word }) => rank > 0 || nameRank([word.term, word.hangul, word.itf, word.alias].filter(Boolean).map(nameOf), asked) > 0);
  if (!several && english && others.every((g) => g === spoken || g.best > 0) && items[0]?.rank === 0 && items.some((item) => item.typed)) return items.filter((item) => item.rank === 0 || (item.titled && item.rank < 3));
  return items.filter((item) => (item.rank === 0 ? (item.step ? item.own || !onlyItf : question || several || item.titled || (item.typed && (asked.text.includes(' ') || others.every((g) => g.best > 0))))
    : item.titled && several && item.rank < 3 && others.every((g) => g.best > item.rank)));
}
/** A name comes before a text, and a technique's name before a page's: “kick” asks for the kicks. Groups that are equally good keep their order. */
function inOrder(groups, asked) {
  const question = /^\s*(?:how|what|why)\b/i.test(asked.text), said = asked.text.includes(' '), pages = groups.find((g) => g.id === 'pages');
  // “What does poomsae mean” asks for the word, unless a page has just this question (“yellow belt meaning”).
  const meaning = /\bmean(?:s|ing)?\b/i.test(asked.text) && groups.some((g) => g.id === 'words' && g.best === 0) && !pages?.items.some((item) => item.rank === 0 && item.typed);
  const first = pages && !meaning ? leaders(groups, asked, question) : [], split = first.length && first.length < pages.total && groups.some((g) => g !== pages && g.best === 0);
  const rest = split ? pages.items.filter((item) => !first.includes(item)) : [];
  const lesson = groups.find((g) => g.id === 'lessons');
  const place = (g) => {
    if (g.id === 'belts') return lesson ? place(lesson) : 1.5;   // right behind the lessons for this belt; without them behind a word or a page with just this name
    // A form's whole name asks for its lesson, unless the question is what or how, or a page has just these words: “what is a form”, “white belt practice”.
    if (g.id === 'pages' && first.length) return first.some((item) => item.rank === 0 && (question || (item.typed && said))) ? -3 : 0;
    if (g.best === 0 && g.id === 'words' && meaning) return -2;
    if (g.best === 0 && g.id === 'lessons') return -1;
    if (g.best === 0 || (g.id === 'techniques' && g.best < 3)) return 1;
    return g.best > 3 ? 4 : g.items[0].last ? 3 : 2;
  };
  // What else the pages say stands below the other groups.
  return groups.flatMap((g) => (split && g === pages ? [{ ...g, items: first, total: first.length }, { ...g, id: 'more', title: 'More pages and guides', items: rest, total: rest.length, best: rest[0].rank }] : [g]))
    .sort((a, b) => place(a) - place(b));
}

/** Everything but the events. `groups` in the order they are shown; `note` is a line of texts and { text, q } links about a form's name that is
 *  misspelled or not here, or null. */
export function searchSite(site, q, options = {}) {
  const asked = readAsked(q, site.spokenNames), wish = koreanFor(asked.text);
  // Most wishes are clear before anything is looked up: only a page may have just these words.
  if (wish?.sure && !site.pages.some((page) => page.parts.some((part) => nameRank(part.names, asked) === 0))) { const korean = inKorean(site, wish, asked, options); if (korean) return korean; }
  const found = lookUp(site, q, options);
  // “Korean words” and “numbers in Korean” have a place of their own, and so have the “Korean stances”.
  return (wish && !wish.sure && !found.known && !found.groups.some((g) => g.id !== 'words' && g.best < 4) && inKorean(site, wish, asked, options)) || found;
}
/** The words with what each style says. The page of a technique may have a name that the glossary has only in parts (“Batangson-an-makgi”). */
function inBothStyles(spoken, groups) {
  const items = (spoken?.items || []).map((item) => {
    const { english, org, itf, alias, term } = item.word, also = alias ? `, also ${alias}` : '';
    return { ...item, note: org ? `${english} (${org}${also})` : `${english}. WT: ${term}${also}. ITF: ${itf || term}.` };
  });
  const page = groups.flatMap((g) => g.items).find((item) => item.name && item.own), [name, roman, , ko] = page?.name || [];
  if (page && !items.some((item) => item.rank === 0 && item.word.names.some(({ whole }) => whole === nameOf(roman).whole))) items.unshift({ kind: 'word', rank: 0, title: roman, ko, href: page.href, note: `${name[0].toUpperCase()}${name.slice(1)} (WT), shown step by step` });
  return items.length ? { id: 'words', title: 'Taekwondo words', best: items[0].rank, items, total: items.length, all: spoken?.all || null } : null;
}
/** Words for many words: “commands in Korean” asks for a list, and no list is missing. */
const COLLECTIVE = new Set([...ALL_OF_A_KIND, 'word', 'term', 'name', 'command', 'number', 'phrase', 'vocabulary', 'terminology']);
/** What the glossary has under another English word. Only for these wishes: “school” by itself asks for the pages about schools. */
const ALSO_SAID = { teacher: 'instructor', school: 'training hall', gym: 'training hall', begin: 'start' };
/** The numbers in “10”, “number ten” and “1 to 10”, or null when it asks for something else. */
function numbersIn(said) {
  const words = wordsOf(said).filter((word) => !/^(?:the|numbers?|from|to|and)$/.test(word)), numbers = words.map((word) => (/^\d+$/.test(word) ? Number(word) : CARDINALS.indexOf(word) + 1));
  return numbers.length && numbers.every((n, i) => n > 0 || /^\d+$/.test(words[i])) ? numbers : null;
}
/** Whether the last word may still be typed: nothing follows it, and a word of the glossary begins with it (“how to say f”). */
function unfinished(site, said, text) {
  const last = wordsOf(said).at(-1);
  return text.endsWith(said) && site.words.some((w) => w.names.some((name) => name.words.some((word) => word !== last && word.startsWith(last))));
}
/** The answer to a wish for the Korean of something: the lesson with the names of all moves, or the words, before anything else. */
function inKorean(site, { words: said, sure }, asked, options) {
  const form = oneForm(site, said, OF_MOVES), answer = (groups, note = null) => ({ asked, groups, total: groups.reduce((n, g) => n + g.total, 0), note, empty: false, known: true });
  const glossary = site.pages.find((page) => page.url === '/glossary.html');
  const page = (q, at = '') => group('pages', 'Pages and guides', places([{ ...glossary, parts: glossary.parts.filter((part, i) => !i || part.at === at) }], readAsked(q)).filter((item) => item.href === glossary.url + (at && `#${at}`)));
  const numbers = form ? null : numbersIn(said), one = numbers?.length === 1 && CARDINALS[numbers[0] - 1];
  if (numbers && !one) return answer([page('count to ten', 'g-counting')], numbers.some((n) => n < 1 || n > CARDINALS.length) ? ['The glossary has the Korean numbers from one to ten.'] : null);
  if (one) return answer([group('words', 'Taekwondo words', lookUp(site, one, options).groups.find((g) => g.id === 'words').items.filter((item) => item.rank === 0)), page('count to ten', 'g-counting')]);
  const meant = lookUp(site, ALSO_SAID[single(wordsOf(said).join(' '))] || said, options), spoken = inBothStyles(meant.groups.find((g) => g.id === 'words'), meant.groups);
  if (form) {
    const named = form.category === 'ata' ? 'The moves of the ATA’s forms have English names here: we found no source for Korean ones.' : `The list “All movements” has the Korean name of each move, as ${form.category === 'itf' ? 'ITF' : 'WT'} schools say it.`;
    const lesson = { ...lessonItem(form, 0), href: `/${form.lessonUrl}${form.category === 'ata' ? '' : '#moves-title'}`, note: named };
    return answer([group('lessons', 'Form lessons', [lesson]), spoken?.best < 2 ? spoken : null].filter(Boolean));
  }
  if (spoken && (sure ? spoken.best < 4 : spoken.best === 0)) {
    const beside = meant.groups.filter((g) => g.id !== 'words' && g.best < 4).map((g) => ({ ...g, items: g.items.filter((item) => item.href !== spoken.items[0].href) })).filter((g) => g.items.length);
    return answer([spoken, ...beside.map((g) => ({ ...g, total: g.items.length }))]);
  }
  if (!sure || meant.groups[0]?.items[0].href.startsWith('/glossary.html#')) return null;   // “count to ten” is a group of words
  const whole = lookUp(site, asked.text, options);
  if (whole.groups.some((g) => g.id === 'pages' && g.best < 4)) return whole;   // “commands in Korean” has a place of its own
  if (meant.asked.words.every(({ one: word }) => COLLECTIVE.has(word)) || unfinished(site, said, asked.text)) return answer([page('glossary')]);
  const better = betterSpelling(site, meant.asked, options);
  return answer([page('glossary')], better ? ['Did you mean ', { text: `${better} in Korean`, q: `${better} in Korean` }, '?']
    : [`We found no entry for “${said}” in the glossary. You can look through all its words.`]);
}
/** Every lesson has a part with the mistakes in its form, and only its name leads there (judgedForm). */
const ANY_MISTAKES = /^(?:common|typical|usual)?(?:mistakes?|errors?)$/, MISTAKES_NOTE = ['Every form has its own usual mistakes. Write the name of the form too, for example ', { text: 'Koryo mistakes', q: 'Koryo mistakes' }, '.'];
/** “Exercise during pregnancy”, “can I train while pregnant”: whatever else is asked, the advice comes first. */
const PREGNANT = / .*\bpregnan|\bpregnan\w* /i;
function lookUp(site, q, { accounts = true } = {}) {
  const asked = readAsked(q, site.spokenNames);
  if (asked.wholes.every((whole) => whole.length < (/^[a-z0-9]/.test(whole) ? 2 : 1))) return { asked, groups: [], total: 0, note: null, empty: true };
  if (ADULT_AGE.test(asked.text)) return { ...lookUp(site, 'too old', { accounts }), asked };
  if (PREGNANT.test(asked.text)) return { ...lookUp(site, 'pregnant', { accounts }), asked };
  if (TIME_ONLY.test(asked.text)) return { ...lookUp(site, 'what should i practice today', { accounts }), asked };
  const dated = beforeDate(site, asked, { accounts });
  if (dated) return { ...dated, asked };
  if (HOW_OFTEN.test(asked.text)) {
    const [plan, often] = ['practice plan', 'how often should i practice'].map((q) => lookUp(site, q, { accounts }).groups.find((g) => g.id === 'pages')?.items || []), items = [...plan.slice(0, 1), ...often.filter((item) => item.rank < 4 && item.href !== plan[0]?.href)];
    if (items.length) return { asked, groups: [{ id: 'pages', title: 'Pages and guides', total: items.length, best: 0, items, all: null }], total: items.length, note: null, empty: false };
  }
  // “Movement 12” of which form?
  const alone = /^(?:the )?(?:movement|move|step) #?(\d{1,2})$/i.exec(asked.text)?.[1], one = alone && `Koryo ${Number(alone) <= 30 ? Number(alone) : 12}`;
  if (alone) return { ...lookUp(site, 'all forms', { accounts }), note: ['Every form has its own numbers. Write the name of the form too, for example ', { text: one, q: one }, '.'], asked };
  const next = nextAfter(site, asked, { accounts });
  if (next) return { ...next, asked };
  const unnumbered = withoutNumber(site, asked, { accounts });
  if (unnumbered) return { ...unnumbered, asked };
  const none = NO_PAGE.find(([pattern, , word]) => pattern.test(asked.text) && !(word && site.words.some((w) => w.names.some((name) => name.whole === word))));
  if (none) return { ...(none[3] ? lookUp(site, none[3], { accounts }) : { groups: [], total: 0 }), asked, note: [none[1]], known: true };
  // “Tournaments” asks for the calendar, not for the page of each state: those answer only when their place is named.
  const names = (page) => page.place.some((name) => wordsOf(name).every((word) => word === 'taekwondo' || asked.words.some((a) => isWord(word, a, true))));
  const pages = site.pages.filter((page) => (accounts || !page.account) && (!page.place || names(page)));
  let groups = [
    lessons(site, asked), belts(site, asked), techniques(site, asked), words(site, asked), group('pages', 'Pages and guides', places(pages, asked)),
    group('community', 'Discussion guides', places(site.guides, asked), { href: link('/community.html', asked.telling.join(' ')), text: 'in the discussions' }),
  ].filter(Boolean);
  const said = onPaper(site, asked.text) || namesOnPaper(site, asked.text) || judgedForm(site, asked.text) || groups[0]?.told ? null : answerFor(site.forms, asked.text), told = (said?.range || (said?.series && groups.length && readQuery(asked.text).series)) && !asksForForms(asked.text) ? null : said;
  const direct = groups[0]?.items[0]?.kind === 'about';   // the question has its answer: nothing was misspelled
  const answer = direct ? null : told?.sure || !groups.some((g) => g.best < 2 && g.id !== 'lessons') ? told : null;
  // Beside a good answer, words that only happen to stand in the same text say nothing: “stances … back out” for “back stance”. And the name of a
  // form that is not here is no beginning of another word: “In Wha” is not “What scores”.
  const best = Math.min(...groups.map((g) => g.best)), last = best === 0 ? 4 : best < 5 ? 5 : 7;
  const counts = (item) => item.rank <= last && !(told?.sure && item.rank > 0 && item.rank < 4) && (asked.tells || !item.rank);
  if (!asked.tells) groups = groups.filter((g) => g.id !== 'lessons');
  groups = groups.map((g) => { const items = g.items.filter(counts); return { ...g, items, total: items.length }; }).filter((g) => g.total);
  // A form that is not here can have an answer all the same (“Palgwe”). Another spelling of its name finds that too, where it finds nothing itself (“pal gwe
  // sam jang”), and so does the name with a number or “forms” beside it.
  const name = normalize(answer?.missing || ''), only = name && !asked.wholes.includes(name) && (!groups.length || normalize(readQuery(asked.text).words.join('')) === name);
  const named = only ? lookUp(site, answer.missing, { accounts }) : null;
  if (named?.total) return { ...named, asked, note: wording(answer) };
  return { asked, groups: inOrder(groups, asked), total: groups.reduce((n, g) => n + g.total, 0), note: answer && asked.tells ? wording(answer) : asked.wholes.some((whole) => ANY_MISTAKES.test(whole)) ? MISTAKES_NOTE : null, empty: !asked.tells && !groups.length };
}

/* ── nothing found ── */

/** `known` is every word of the site: one of those is spelled right. `names` are the words a wrong one may be put right to, each with the number of
 *  names it is in: techniques, stances, the glossary, pages and what people type for them. A heading is a sentence, so only its longer words
 *  count: “hook kick” is not “took kick”, and a word from the text is no name at all. */
function vocabulary(site) {
  if (site.vocabulary) return site.vocabulary;
  const known = new Set(), names = new Map(), parts = site.pages.flatMap((p) => p.parts);
  const add = (word, shortest = 4) => { known.add(word); if (word.length >= shortest && /^[a-z]+$/.test(word) && !SMALL_WORDS.has(word)) names.set(word, (names.get(word) || 0) + 1); };
  for (const thing of [...site.techniques, ...site.stances, ...site.words]) for (const name of thing.names) for (const word of name.words) add(word);
  for (const part of parts) part.names.forEach((name, i) => { for (const word of name.words) add(word, part.at && !i ? 6 : 4); });
  for (const word of sameAs.keys()) add(word);
  for (const line of parts.flatMap((part) => part.lines)) for (const word of line) known.add(word);
  return (site.vocabulary = { known, names: [...names] });
}
/** “yelling” is “yell”, “scoring” is “score”, “hitting” is “hit”, if the site has that word. */
const withoutIng = (word, known) => (/^[a-z]{4,}ing$/.test(word) ? [word.slice(0, -3), `${word.slice(0, -3)}e`, word.slice(0, -4)].find((stem) => stem.length > 3 && known.has(stem)) : undefined);
/** The search with its misspelled words put right (“knifhand”, “tornament”, “side kik”), if that finds something, or null. */
export function betterSpelling(site, asked, options) {
  const { known, names } = vocabulary(site);
  let changed = false;
  const words_ = asked.telling.map((word) => {
    if (word.length < 3 || !/^[a-z]+$/.test(word) || known.has(word) || known.has(single(word))) return word;
    const sound = soundKey(word), short = word.length < 5, allowed = word.length < 8 ? 1 : 2;
    const near = names.map(([other, n]) => {
      const sounds = soundKey(other), d = Math.abs(other.length - word.length) > 2 ? Infinity : letterDistance(word, other);
      if (other[0] !== word[0] && sounds[0] !== sound[0]) return null;               // hardly anybody gets the first letter wrong
      // Every short word is near some other: there a letter may be missing or two swapped, but none is another one (“hana” is not “hand”).
      if (short && (d > 1 || (other.length === word.length ? [...other].sort().join('') !== [...word].sort().join('') : other.length < word.length) || (word.length < 4 && sounds !== sound))) return null;
      if (d > 1 && letterDistance(sound, sounds) > 1) return null;                   // “breathing” is not “breaking”
      if (word === `${other}e`) return null;                                         // “plane” is not “plan”: the e makes another word
      return d <= allowed ? { other, d, n } : !short && sounds === sound ? { other, d: 1.5, n } : null;
    }).filter(Boolean).sort((a, b) => a.d - b.d || b.n - a.n)[0]?.other || withoutIng(word, known);
    if (near) changed = true;
    return near || word;
  });
  const q = words_.join(' ');
  if (changed && searchSite(site, q, options).total) return q;
  return bySound(site, asked, names, options);
}
/** “Palmok daebi maki”: each word is one that the site has, so none is wrong by itself, but no name has them together. A whole name that sounds like it is
 *  meant, as in the glossary; or each word in the spelling that most names have (“arae maki” is “arae makgi”). */
function bySound(site, asked, names, options) {
  if (asked.telling.length < 2 || !asked.telling.every((word) => /^[a-z]+$/.test(word))) return null;
  const typed = asked.telling.join(' '), whole = nearest(site.words.flatMap((w) => w.names.map(({ words }) => ({ names: [words.join(' ')] }))), typed)[0]?.names[0];
  const usual = asked.telling.map((word) => { const sound = soundKey(word); return names.filter(([other]) => soundKey(other) === sound).sort((a, b) => b[1] - a[1])[0]?.[0] || word; }).join(' ');
  return [whole, usual].find((q) => q && q !== typed && searchSite(site, q, options).total) || null;
}
/** What is nearest to a whole wish that no page has in these words: the same without the words that the site does not know (“kitchen wall”), or without
 *  one of three or more (“exercise every other day”). Only a name counts, and the note says which word was left out. Null: nothing is near. */
export function nearestWish(site, asked, options) {
  const { known } = vocabulary(site), words = [...new Set(asked.telling)], heard = words.filter((word) => known.has(word) || known.has(single(word)) || sameAs.has(single(word)));
  const tries = heard.length < words.length ? [heard] : words.length > 2 && words.length < 6 ? words.map((_, i) => words.filter((__, j) => j !== i)) : [];
  let best = null;
  for (const some of tries.filter((list) => list.length && list.length * 2 >= words.length)) {
    const found = searchSite(site, some.join(' '), options), rank = found.groups[0]?.best;
    if (!found.known && !found.note && rank < 4 && !(best?.rank <= rank)) best = { rank, found, without: words.filter((word) => !some.includes(word)) };
  }
  if (!best) return null;
  const groups = best.found.groups.map((g) => { const items = g.items.filter((item) => item.rank < 4 && !item.last); return { ...g, items, total: items.length, all: null }; }).filter((g) => g.total);
  return { ...best.found, asked, groups, total: groups.reduce((n, g) => n + g.total, 0), note: [`No page has all of these words. These answers leave out ${listed(best.without.map((word) => `“${word}”`))}.`] };
}
/** The single words of a search that find something by themselves. */
export function singleWords(site, asked, options) {
  return asked.telling.length < 2 ? [] : [...new Set(asked.telling)].filter((word) => word.length > 2 && word !== 'near' && searchSite(site, word, options).total);
}

/* ── events ── */

/** The calendar's own search also looks inside words, which is right there. Here “ring” would bring every event with sparring, and “old” every world
 *  championship. */
function onlyInside(ev, words) {
  const said = wordsOf([ev.name, ev.location, ev.country, ev.organization, ev.organiserClass, ev.region, ev.kind, ...(ev.eventTypes || [])].join(' '));
  return words.some(({ word, one }) => said.some((w) => w.includes(one)) && !said.some((w) => w.startsWith(one) || word.startsWith(w)));
}
/** The coming events for a search, next one first. `lib` is events.js, which is loaded only when it is needed. */
export function searchEvents(lib, events, asked, now = new Date()) {
  if (!asked.tells) return null;
  const statuses = lib.eventStatuses(events, now), nearby = lib.asksNearby(asked.text);
  // A question (“when is the next tournament in Texas”) is asked again without its small words.
  for (const q of new Set([asked.typed, asked.text, asked.telling.join(' ')])) {
    const beside = lib.besideDays(q, now), others = beside === null ? null : wordsOf(beside);   // the 27 of "February 27" is no part of the name "Open 2027"
    const words = others ? asked.words.filter(({ word }) => others.includes(word)) : asked.words;
    const found = lib.filterEvents(events, { q }, now, statuses).filter((ev) => !onlyInside(ev, words));
    if (found.length || nearby) return { id: 'events', title: 'Coming events', total: found.length, nearby, items: found, all: { href: link('/competitions.html', q), text: 'in the events calendar' } };
  }
  return null;
}
