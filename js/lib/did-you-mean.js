/* "Did you mean Taegeuk Il Jang?": what the forms library says when a search
   finds no form's name. It asks, with a link, or says what the library has or
   lacks; the search itself is never changed. Three answers are possible:
     { missing, sure } a form that exists but is not in the library yet
     { range, forms }  what the library has of a style, for a number (“Taegeuk 9”)
                       or a kind (“ITF black belt patterns”) that is not there
     { forms, series } the closest names, or a whole numbered series
   The whole search is compared, never word by word: “palgwe il jang” is not
   Taegeuk Il Jang. A longer search counts only if it has a form's full name
   in it (“koryo tutorial”).

   A search for a technique or a stance gets a link to the technique finder
   instead, and only when a lesson has one of that name. */
import { normalize, plain, SMALL_WORDS, saysStyle, readQuery, countedForms, exactNameMatches, matchesQuery, matchRank, firstForms } from './catalog.js';
import { TECHNIQUES, KOREAN_NAMES, OTHER_NAMES, STANCES } from './technique-names.js';
import { spelled, asOne } from './move-names.js';
import { titleOf } from './form-name.js';

/** Real forms that are not in the library, so that a search for one is not answered with a form that merely sounds alike
 *  (So-San is one letter from Do-San), and other common spellings. A form that is added to the library must leave this list; a test checks that. */
export const NOT_HERE = Object.freeze({
  Palgwe: ['palgwae', 'palgue', '팔괘'],
  'Toi-Gye': ['toigae', 'toegye', 'toygye', '퇴계'], 'Hwa-Rang': ['화랑'], 'Choong-Moo': ['chungmu', 'choongmu', 'chungmoo', '충무'],
  'Kwang-Gae': ['gwanggae', 'kwangae', '광개'], 'Po-Eun': ['포은'], 'Ge-Baek': ['gaebaek', 'gyebaek', 'kaebaek', 'kyebaek', 'gebek', '계백'], 'Eui-Am': ['uiam', '의암'],
  'Choong-Jang': ['chungjang', '충장'], Juche: ['joochae', '주체'], 'Ko-Dang': ['godang', '고당'], 'Sam-Il': ['삼일'], 'Yoo-Sin': ['yusin', 'yooshin', 'yushin', '유신'],
  'Choi-Yong': ['choeyong', '최영'], 'Yon-Gae': ['yeongae', '연개'], 'Ul-Ji': ['eulji', '을지'], 'Moon-Moo': ['munmu', '문무'], 'So-San': ['seosan', '서산'],
  'Se-Jong': ['세종'], 'Tong-Il': ['통일'],
  Chonkwon: ['cheongwon', 'cheonkwon', 'chunkwon', 'chongwon', 'chungwon', '천권'], Hansu: ['hansoo', '한수'], Ilyeo: ['ilyo', '일여'],
  'In Wha': ['inhwa'], 'Choong Jung': ['chungjung'], 'Shim Jun': ['simjun'], 'Jung Yul': ['chungyul', 'joongyul'], 'Chung San': ['choongsan'], 'Sok Bong': [], 'Chung Hae': [], 'Jhang Soo': ['jangsoo'],
  'Chul Joon': [], 'Jeong Seung': ['jungseung'],
  'Pyung-Ahn': ['pyongahn', 'pyungan', 'pyongan', 'pinan', '평안'],
  // New poomsae made for competition. Bigak: Kukkiwon's journal, 10(2), 2019, as “Beegak” (kci.go.kr ART002481799). All four, by their Korean names:
  // a study of 2019 on the new poomsae of the Asian Taekwondo Union (kci.go.kr ART002453627).
  Bigak: ['beegak', 'bikak', '비각'], Himchari: ['힘차리'], Saebyeol: ['saebyul', 'saebyol', '새별'], Nareusya: ['narsha', 'nareusha', '나르샤'],
  Kicho: ['gicho', '기초'], Kibon: ['gibon', '기본'], 'Saju Jirugi': ['사주지르기'], 'Saju Makgi': ['사주막기'],
});
const MISSING = new Map(Object.entries(NOT_HERE).flatMap(([name, other]) => [name, ...other].map((spelling) => [normalize(spelling), name])));

/** Letters that are wrong, missing, extra or swapped with their neighbour. */
export function letterDistance(a, b) {
  let before = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row; row = next;
  }
  return row[b.length];
}

/** One spelling for what sounds alike: Korean names are written in many ways (Taeguk, Tae Kook), and people type what they hear (dough san, gee tay). */
export function soundKey(name) {
  return name.replace(/^kn/, 'n').replace(/ough|oe|oa|eo/g, 'o').replace(/oo|ou|eu/g, 'u').replace(/ae|ay|ai|ei/g, 'e').replace(/ee|ea|ie/g, 'i')
    .replace(/ck|c(?!h)|q/g, 'k').replace(/g(?=[ie])/g, 'j').replace(/ch/g, 'j').replace(/sh/g, 's').replace(/([aeiou])h(?![aeiouy])/g, '$1')
    .replace(/k/g, 'g').replace(/t/g, 'd').replace(/p/g, 'b').replace(/(.)\1+/g, '$1');
}

/** How far a search is from a name: 0 is the name, 0.5 sounds the same, 1 or 2 have as many wrong letters, 1.5 has one other sound, Infinity is something
 *  else. Short names allow fewer: every four-letter word is near some other. */
function distance(typed, name) {
  if (typed === name) return 0;
  if (typed.length < 5 || !/^[a-z]+$/.test(typed)) return Infinity;
  // No name is written with a plain c: it is a k (“coryo”), or a ch without its h (“con ji”).
  const letters = Math.min(letterDistance(typed, name), letterDistance(typed.replace(/c(?!h)/g, 'k'), name));
  const a = soundKey(typed), b = soundKey(name), sounds = letterDistance(a, b);
  if (sounds === 0 && a.length > 3) return 0.5;
  if (letters <= (typed.length < 8 ? 1 : 2)) return letters;
  return sounds === 1 && Math.min(a.length, b.length) > 5 ? 1.5 : Infinity;
}

/** The closest answer to a search, or null. */
export function suggestion(forms, q) {
  const { tokens, n, series, style, form, several, rest, words } = readQuery(q);
  const jang = tokens.includes('jang') || tokens.includes('장');
  const together = (list) => list.filter((word) => !jang || word.length > 2).join('');   // “tegeuk i jang”: which jang is not clear, but Taegeuk is
  const typed = together(words), whole = together(rest);                                 // a small word may be a part of a name: “you shin”, “do son”
  // Every run of whole words, so that a full name is also seen inside a longer search. (“pal gwe il jang” and “choong jang tul” have words in their names
  // that mean something else in a series' name.)
  const runsOf = (list) => new Set(list.flatMap((_, i) => [1, 2, 3].map((len) => list.slice(i, i + len).join('')))), runs = runsOf(words);
  const longest = [...runsOf(series ? rest : tokens)].filter((run) => MISSING.has(run)).sort((a, b) => b.length - a.length)[0];   // “moves in hwa rang” is not about In Wha
  const missing = MISSING.get(longest) || MISSING.get(normalize(q));
  if (missing) return { missing, sure: true };

  /** One form of a numbered style, all of it, or what the style has. */
  const numbered = (category) => {
    const all = countedForms(forms, category);
    if (n === null && !(several && !words.length)) return { series: true, forms: all };
    return all[n - 1] ? { forms: [all[n - 1]] } : { range: true, forms: series ? all : forms.filter((f) => f.category === category) };
  };
  if (!series && !words.length && (n !== null || several)) {   // “itf pattern 7”, “yee jang”, “9th form”, “poomsae 1-8”
    return style || jang ? numbered(style || 'wt') : form ? { range: true, forms } : null;
  }
  if (!series && !words.length) return null;

  const names = forms.filter((f) => !countedForms(forms, f.category).includes(f) || f.category === 'itf')
    .flatMap((f) => [f.name, f.koreanName, ...(f.aliases || [])].map((name) => ({ name: normalize(name), found: { forms: [f] } })));
  const inside = names.filter(({ name }) => runs.has(name)).flatMap(({ found }) => found.forms);
  if (series) {
    const told = numbered(series);
    return told.range ? told : { ...told, forms: [...new Set([...told.forms, ...inside])] };   // “koryo and taegeuk 8”, “taegeuk and koryo”
  }
  if (inside.length) return { forms: [...new Set(inside)] };
  for (const [category, spellings] of [['wt', ['taegeuk', 'taeguk', 'taegook']], ['ata', ['songahm', 'songham']]]) names.push(...spellings.map((name) => ({ name, found: numbered(category), counted: true })));

  let best = Infinity, found = [];
  for (const item of names) {
    if (!item.counted && n !== null) continue;                                              // a number belongs to a numbered form
    const d = Math.min(distance(typed, item.name), distance(whole, item.name));
    if (d > best || d === Infinity) continue;
    if (d < best) { best = d; found = []; }
    found.push(item.found);
  }
  // A form that is not here and is closer than any that is: “gay baek” is Ge-Baek, not Taebaek. By itself it has to be very close: “jungle” is no form.
  const absent = [...MISSING].map(([spelling, name]) => ({ name, d: Math.min(distance(typed, spelling), distance(whole, spelling)) })).sort((a, b) => a.d - b.d)[0];
  if (absent.d < best && absent.d <= 1) return { missing: absent.name, sure: false };
  const forms_ = [...new Set(found.flatMap((x) => x.forms))];
  if (!found.length) return null;
  return found.length === 1 || forms_.length === found[0].forms.length ? found[0] : forms_.length <= 3 ? { forms: forms_ } : null;
}

/** What to say beside the count, or null: nothing when the words are in a form's name, or when a form that is meant already comes first (“taegeuk green
 *  belt”, but not “taegeuk su jang”, where the number is wrong). (“do son” finds forms that have those letters somewhere in their text, with Do-San among the last.)
 *  The whole name of a form that is not here is always answered: “Choong Jung” also finds Joong-Gun, by two of its spellings. A search for a
 *  technique gets its link instead (“koryo front kick”). A white belt who is shown the form that is meant is not asked about it (“white belt taegeuk 1”).
 *  The other filters play no part. */
export function answerFor(forms, q) {
  if (!String(q ?? '').trim()) return null;
  const exact = exactNameMatches(forms, q), found = forms.filter((f) => (exact ? exact.has(f.id) : matchesQuery(f, q))), { tokens, words, style, count } = readQuery(q);
  if (exact && found.length && count > found.length) return { range: true, forms: found };   // “24 ITF patterns”: these are the ones the library has
  if (found.length && ![tokens, words].some((said) => MISSING.has(said.join(''))) && (exact || found.some((f) => matchRank(f, q) < 3))) return null;
  const told = suggestion(forms, q) || (style ? { range: true, forms: forms.filter((f) => f.category === style) } : null);   // “itf black belt patterns”
  const starts = firstForms(forms, q);
  if (starts.length && told?.forms && starts.every((f) => told.forms.includes(f))) return null;
  const meant = found.length && told?.forms?.includes(found[0]) && !(told.series && /\bjang\b/i.test(q));
  return meant || (told?.forms && techniqueFor(forms, q)) ? null : told;
}

/** An answer in words: a list of texts and links, where a link is the { text } to show and the search ({ q }) it makes. */
export function wording(told) {
  if (told.missing) return [told.sure ? `${told.missing} is not in the library yet.` : `Did you mean ${told.missing}? It is not in the library yet.`];
  const { forms, range, series } = told, listed = (category) => {
    const counted = countedForms(forms, category).length, others = range ? forms.filter((f) => f.category === category).length - counted : 0;
    if (category === 'itf') return { text: `the first ${counted} ITF patterns`, q: 'ITF patterns' };
    if (category === 'ata') return { text: `Songahm 1 to ${counted}`, q: 'Songahm' };
    return others ? { text: `Taegeuk 1 to ${counted} and ${others} black belt poomsae`, q: 'poomsae' } : { text: `Taegeuk 1 to ${counted}`, q: 'Taegeuk' };
  };
  const all = [...new Set(forms.map((f) => f.category))].map(listed);
  if (range) return ['The library has ', ...all.flatMap((part, i) => [...(i ? [i === all.length - 1 ? ' and ' : ', '] : []), part]), '.'];
  const whole = series ? countedForms(forms, forms[0].category) : [], parts = [...all.slice(0, series ? 1 : 0), ...forms.filter((f) => !whole.includes(f)).map((f) => ({ text: titleOf(f), q: f.name }))];
  return ['Did you mean ', ...parts.flatMap((part, i) => [...(i ? [i === parts.length - 1 ? ' or ' : ', '] : []), part]), '?'];
}

const inWords = (names) => Object.entries(names).map(([name, lessons]) => ({ words: name.split(/[\s-]+/).map(spelled), lessons: lessons.split(' ') }));
/** Another name (“target kick”) with the lessons of the one it is for. */
const others = (names) => Object.fromEntries(Object.entries(OTHER_NAMES).filter(([, ours]) => names[ours]).map(([name, ours]) => [name, names[ours]]));
const strictly = (names, how) => inWords(names).map((name) => ({ ...name, strict: true, ...how }));
// A Korean name in our letters has to be typed in whole words: “do son” is Do-San, and not the beginning of Sonkal. Another name counts only as a whole, in its own order.
const KNOWN = [...inWords(TECHNIQUES), ...strictly(KOREAN_NAMES), ...strictly(others(TECHNIQUES), { whole: true })], HELD = [...inWords(STANCES), ...strictly(others(STANCES), { whole: true })];
/** The names that have every asked word: as a word, its beginning or a longer part (“hand” in “knifehand”), or as whole words written together
 *  (“frontkick”). “Gup” is not in “pulling uppercut”, and one letter is no beginning (“l stance”). */
const has = (word, w) => (w.length > 1 ? word.startsWith(w) : word === w) || ((w.length > 3 || !/^[a-z]+$/.test(w)) && word.includes(w));
const named = (names, asked) => names.filter(({ words, strict, whole }) => (whole ? words.join(' ') === asked.join(' ')
  : asked.every((w) => words.some((word, i) => (strict ? word === w : has(word, w)) || words.slice(i).some((_, j) => words.slice(i, i + j + 1).join('') === w)))));
const aside = (w) => SMALL_WORDS.has(normalize(w)) || saysStyle(normalize(w)) || /^(?:left|right)$/i.test(w);   // “which form has a left side kick”
const HELD_WHOLE = new Set(HELD.map(({ words }) => words.join('')));
const holds = (asked) => asked.some((w) => ['stance', 'sogi', '서기'].includes(w)) || asOne(asked, HELD_WHOLE).some((w) => HELD_WHOLE.has(w));   // “apgubi” says it by itself, and so does “ap gubi”
/** The technique or stance a search asks for, as the technique finder should get it (without the side and the style, and “kicks” as “kick”; “#2” stays, ATA's
 *  number of a kick), or ''.
 *  Every other word must be in the name of one technique or, beside “stance” or “sogi”, of one stance, so the finder always has something to show. */
export function techniqueIn(q) {
  const known = (word) => [word, word.replace(/s$/i, ''), word.replace(/es$/i, '')].find((w) => named([...KNOWN, ...HELD], [spelled(w)]).length);
  const words = plain(q).replace(/(^|\s)(?:왼|오른)쪽?(?:\s+|(?=[가-힣]))/g, '$1').split(/\s+/).map((w) => (/^#[1-9]$/.test(w) ? w : w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))).filter((w) => w && !aside(w)).map((w) => known(w) || w);
  const asked = words.map(spelled), all = asked.join('');
  return all.length > (/[가-힣]/.test(all) ? 1 : 2) && (named(KNOWN, asked).length || (holds(asked) && named(HELD, asked).length)) ? words.join(' ') : '';
}
/** The technique finder, opened for those words, in one form, style or series if that is given. */
export const finderFor = (words, { series, ...where } = {}) => `/techniques.html?${new URLSearchParams({ q: series ? `${series} ${words}` : words, ...where })}`;
/** The link for a search that asks for a technique, or null: “side kick”, “which Taegeuk has a side kick”, “koryo side kick”. It opens the finder for
 *  the form or the style that is named, if the technique is in its lessons, and else for all of them; `place` says which. */
export function techniqueFor(forms, q) {
  const parts = plain(q).split(/[\s-]+/).filter(Boolean), asked = [];
  for (let i = 0; i < parts.length; i++) for (const len of [4, 3, 2, 1]) {
    const run = normalize(parts.slice(i, i + len).join('')), whole = /jang$/.test(run) ? [run, `taegeuk${run}`] : [run];
    const form = run && forms.find((f) => [f.id, f.name, f.koreanName, ...(f.aliases || [])].some((name) => whole.includes(normalize(name))));
    if (form) { asked.push(form); parts.splice(i, len, ''); break; }
  }
  const words = techniqueIn(parts.join(' ')), { series, style } = readQuery(parts.join(' '));
  if (!words) return null;
  const typed = words.split(' ').map(spelled), lessons = new Set([...named(KNOWN, typed), ...(holds(typed) ? named(HELD, typed) : [])].flatMap((name) => name.lessons));
  const among = asked.length ? asked : series ? countedForms(forms, series) : forms.filter((f) => f.category === style);
  if (asked.length > 1 || !among.some((f) => lessons.has(f.id))) return { words, place: '', href: finderFor(words) };
  if (asked.length) return { words, place: ` in ${asked[0].name}`, href: finderFor(words, { form: asked[0].id }) };
  const own = { wt: 'Taegeuk', ata: 'Songahm' }[series];   // in the finder the word itself finds these forms, and not the black belt ones
  return own ? { words, place: ` in the ${own} forms`, href: finderFor(words, { series: own }) }
    : { words, place: ` in ${{ wt: 'WT poomsae', itf: 'ITF patterns', ata: 'ATA forms' }[style]}`, href: finderFor(words, { style }) };
}
