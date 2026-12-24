/* "Find a technique": pure filtering over the static technique index, shared
   by the page and the Node tests. No network, storage or account access.

   Matching is lexical. Groups keep the lessons' own wording; a search for
   "low block" also lists "knifehand low block" as its own group (shown after
   the exact group) without claiming the two are the same technique. A query
   that is exactly a form's name, id, Korean name or listed spelling selects
   that form, so "Koryeo" or "Songahm #1" do not match unrelated poses.

   A search for a stance ("back stance", "L-stance", "뒷굽이") finds the poses in
   that stance, whatever they are called; the page says so beside each of them.
   "Back stance block" finds the blocks in it. The short name of a style ("itf
   side kick") is a word of each of its poses.

   A visitor who knows no name begins with a kind (?kind=kicks): kindCards()
   says what to show then. With words as well, the search stays in that kind.

   Spoken instructions are opt-in (?cues=1). When the visitor ticks the box and
   the lesson's own cue text has loaded, a pose also matches if each search
   word is found in its name OR in its spoken instruction; a pose found only
   through its instruction is marked so the page can show that exact text.
   Without the data (loading, failed) results stay named-technique only. */
import { normalize } from './catalog.js';
import { spelled, inLetters, asOne, ALL_OF_A_KIND } from './move-names.js';
import { STANCE_NAMES, OTHER_NAMES } from './technique-names.js';

export const STYLES = Object.freeze(['wt', 'itf', 'ata']);
/** The kinds, as in layout/basics.json, with the words for one and for more of them. */
export const KINDS = Object.freeze({ kicks: ['kick', 'kicks'], blocks: ['block', 'blocks'], hands: ['punch or strike', 'punches and strikes'], stances: ['stance', 'stances'] });
export const DEFAULT_FINDER = Object.freeze({ q: '', style: '', form: '', cues: false, kind: '' });
export const ROW_LIMIT = 10;        // rows per form inside a group until “Show all”
export const MAX_QUERY = 80;
export const CUES_URL = '/data/technique-cues.json';
export const CUES_MAX_LENGTH = 200000; // characters; the file is about 60 KB
const CUE_KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*:[1-9]\d{0,2}$/;
const CUE_MAX_TEXT = 600, CUE_MAX_COUNT = 2000;

/** Read ?q=&style=&form=&cues=&kind= strictly. Unknown values are ignored (only
 *  cues=1 turns spoken instructions on); a form outside the chosen style is
 *  dropped (the style is the broader choice). */
export function parseFinderState(search, forms) {
  let p;
  try { p = new URLSearchParams(typeof search === 'string' ? search : ''); } catch { return { ...DEFAULT_FINDER }; }
  const style = STYLES.includes(p.get('style')) ? p.get('style') : '';
  const chosen = forms.find((f) => f.id === p.get('form'));
  const form = chosen && (!style || chosen.style === style) ? chosen.id : '';
  return { q: (p.get('q') || '').slice(0, MAX_QUERY), style, form, cues: p.get('cues') === '1', kind: Object.hasOwn(KINDS, p.get('kind') || '') ? p.get('kind') : '' };
}

export function finderQuery(state) {
  const p = new URLSearchParams();
  if (state.q.trim()) p.set('q', state.q.trim().slice(0, MAX_QUERY));
  if (state.style) p.set('style', state.style);
  if (state.form) p.set('form', state.form);
  if (state.cues) p.set('cues', '1');
  if (state.kind) p.set('kind', state.kind);
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const isFiltered = (state) => Boolean(state.q.trim() || state.style || state.form || state.kind);

/** Forms whose own name, id, Korean name or listed spelling is the whole query. */
export function exactForms(model, q) {
  const whole = normalize(q);
  if (!whole) return [];
  return model.forms.filter((f) => f.terms.some((t) => normalize(t) === whole)).map((f) => f.id);
}

const FORM_WORD = /^(?:songahm|songham|taeg[a-z]+|jang|jahng|송암|태극)$/i;
/** ATA counts its kicks: “#2 front kick”. Such a number belongs to the kick, and is not the “2” in “Taegeuk 2”; beside a form's name it is the
 *  number of the form (“Songahm #2”, “Taegeuk Il Jang #1”). Returns the kicks' numbers and the other words. */
export function kickNumbers(q) {
  const numbers = [];
  const rest = q.replace(/(\S*)(\s*)#\s*([1-9])(?!\d)(?=\s*(\S*))/g, (all, before, space, n, after) => {
    if (FORM_WORD.test(before) || FORM_WORD.test(after)) return all;
    numbers.push(`#${n} `);
    return `${before} `;
  });
  return { numbers, rest };
}

/** Shape check for data/technique-cues.json (null when valid). Bounded: key
 *  format, count and text length are capped so a bad file cannot flood the page. */
export function cuesProblem(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'expected an object';
  if (data.version !== 1) return 'unsupported version';
  const cues = data.cues;
  if (!cues || typeof cues !== 'object' || Array.isArray(cues)) return 'expected a cues object';
  const entries = Object.entries(cues);
  if (!entries.length || entries.length > CUE_MAX_COUNT) return 'unexpected number of cues';
  for (const [key, text] of entries) {
    if (!CUE_KEY.test(key)) return `bad cue key "${key.slice(0, 40)}"`;
    if (typeof text !== 'string' || !text.trim() || text.length > CUE_MAX_TEXT) return `bad cue text for ${key}`;
  }
  return null;
}

/** Validated cue data → Map("<form>:<n>" → { text, hay }), normalised once. */
export function prepareCues(data) {
  return new Map(Object.entries(data.cues).map(([key, text]) => [key, { text, hay: spelled(text) }]));
}

/* A stance's names in each style, as words to compare: { back: [{ name: 'L-stance', words: ['l', 'stance'], whole: 'lstance' }, …] } */
const HELD = Object.fromEntries(Object.entries(STANCE_NAMES).map(([style, stances]) => [style, Object.fromEntries(Object.entries(stances).map(([key, names]) => [key,
  names.map((name) => { const words = name.split(/[\s-]+/).map(spelled); return { name, words, whole: words.join('') }; })]))]));
const ALL_STANCES = Object.values(HELD).flatMap((stances) => Object.values(stances)), ALL_HELD = ALL_STANCES.flat();
/** “Middle” and “low” are heights too: “middle punch stance” does not ask for ATA's middle stance. Such a name counts only as a whole. */
const isHeight = ({ words }) => words.length === 2 && ['middle', 'low'].includes(words[0]);
const HEIGHT_NAMES = new Set(ALL_HELD.filter(isHeight).map(({ whole }) => whole));
const ONE_WORD = new Set(ALL_HELD.filter((item) => item.words.length === 1).map(({ whole }) => whole));   // Apgubi, 뒷굽이
const isStanceWord = (word) => ['stance', 'stances', 'sogi', '서기'].includes(word);
/** “Horse” or “ho” is in “horse stance”. A name without “stance” in it counts only as a whole: “ap” is not Apgubi. */
const begins = (item, w) => !isHeight(item) && item.words.some(isStanceWord) && item.words.some((word) => !isStanceWord(word) && (w.length > 1 ? word.startsWith(w) : word === w));

/** Puts “low stance” or “middle stance” together as one word where it is the name of a stance. Beside another stance the word is a height: “front low
 *  stance”. So it is after “stance” if the technique follows: “stance low block” asks for low blocks, “stance low itf” for the stance. `places` are the
 *  words of styles and forms; `turned` takes “stance low” for the stance in any case. */
function withHeightNames(words, places, turned) {
  for (let i = 0; i < words.length; i++) {
    const name = `${words[i]}stance`, next = words[i + 1];
    if (!HEIGHT_NAMES.has(name)) continue;
    // The stances that a word names. The “gun” of Joong-Gun is not Gunnun Sogi.
    const stancesOf = (w) => (!w || places.has(w) ? [] : ALL_STANCES.filter((items) => items.some((item) => w === item.whole || begins(item, w))));
    const noOther = (w) => stancesOf(w).every((items) => items.some(({ whole }) => whole === name));
    if (isStanceWord(next) && (/^(?:left|right)$/.test(words[i - 1]) || noOther(words[i - 1]))) return [...words.slice(0, i), name, ...words.slice(i + 2)];
    if (isStanceWord(words[i - 1]) && noOther(words[i - 2]) && (turned || words.slice(i + 1).every((w) => places.has(w)))) return [...words.slice(0, i - 1), name, ...words.slice(i + 1)];
    if (stancesOf(next).length && noOther(next)) return [...words.slice(0, i), name, ...words.slice(i + 1)];   // “low nachuo sogi” says it twice
  }
  return words;
}

/** Whether a search asks for a stance: its words, or null. “Front punch” does not; “front stance”, “apgubi”, “ap gubi” and “stance” do. */
export function askedStance(q, { places = new Set(STYLES), turned = false } = {}) {
  const [words, typed] = [/[\s-]+/, /\s+/].map((between) => asOne(q.trim().split(between).map(spelled).filter(Boolean).map((w) => (w === 'stances' ? 'stance' : w)), ONE_WORD));
  const named = withHeightNames(words, places, turned);
  if (named.some((w) => isStanceWord(w) || HEIGHT_NAMES.has(w))) return named;
  return typed.some((w) => ALL_HELD.some(({ whole }) => whole === w)) ? typed : null;
}

/** For one of its poses: { name, left }, the name of its stance that has the most of the asked words, and the words that are left for the technique;
 *  null if the search asks for another stance. */
function sayStance(asked, names = []) {
  let best = null;
  for (const item of names) {
    const left = asked.filter((w) => w !== item.whole && !isStanceWord(w) && !begins(item, w));
    const said = asked.some((w) => w === item.whole || begins(item, w));
    if (said && (!best || left.length < best.left.length)) best = { name: item.name, left };
  }
  const other = asked.some((w) => ALL_HELD.some((item) => w === item.whole || begins(item, w)));
  return best || (names.length && !other ? { name: names[0].name, left: asked.filter((w) => !isStanceWord(w)) } : null);   // “koryo stance”: any
}

/** “Left #2 round kick” → “round kick”; of two moves in one picture the one that `key` names. */
function ownName(name, key) {
  const parts = name.replace(/#\d /g, '').split(' + ').map((part) => part.replace(/^(?:left|right) /i, '')), mine = parts.filter((part) => part.toLowerCase().includes(key));
  return (mine.length ? mine : parts).join(' + ');
}
/** The ITF's own word for a technique, without the stance that can stand beside it, and its name for a punch: with the arm of the leg that is
 *  bent more (Baro) or the other one (Bandae), as data/glossary.json has them. The WT's Baro is the other way round: the fist on the side of the back foot. */
export const itfWord = (itf) => (itf || '').split(', ').find((word) => !/stance\b/i.test(word)) || '';
export const punchName = (roman, key) => (!key.includes('punch') ? '' : /\bBaro Jirugi\b/.test(roman) ? 'obverse punch' : /\bBandae Jirugi\b|\bbaro-jireugi\b/.test(roman) ? 'reverse punch' : '');
/** Two moves in one picture: “low punch” is not in “Low block + middle punch”. Only who names one of them wholly can mean both. */
function nameToSearch(name, key, words) {
  const parts = name.split(' + ');
  const whole = parts.length > 1 && parts.some((part) => part.replace(/^(?:left|right) /i, '').split(' ').every((word) => words.includes(spelled(word))));
  return whole ? name : ownName(name, key);
}
/** What an entry was found by, if not by its own name: “Reverse punch” in the entry “Middle punch”. The name that is exactly the search, or else
 *  the most frequent one. */
function foundName(key, rows, words) {
  const asked = words.join(''), own = spelled(key), within = words.every((word) => own.includes(word));
  if (!words.length || asked === own) return '';
  const names = new Map();
  for (const r of rows) for (const name of new Set([ownName(r.name, key), itfWord(r.itf), punchName(r.roman, key)].filter(Boolean).map((one) => one.toLowerCase()))) {
    // “Round” is also in “Roundhouse kick”: there only a name that is exactly the search says more. “Punch” alone is no name of one technique.
    const exactly = spelled(name) === asked && !ALL_OF_A_KIND.has(name);
    if (exactly || (!within && words.every((word) => spelled(name).includes(word)))) names.set(name, (names.get(name) || 0) + 1 + (exactly ? rows.length : 0));
  }
  return [...names].sort(([, a], [, b]) => b - a)[0]?.[0] || '';
}
/** Every pose once, also where two groups have it. */
function counted(groups) {
  const poses = new Set(), forms = new Set();
  for (const g of groups) for (const f of g.forms) { forms.add(f.id); for (const r of f.rows) poses.add(`${f.id}:${r.n}`); }
  return { poses: poses.size, forms: forms.size };
}

/**
 * model: { forms: [{ id, name, style, terms[] }], groups: [{ key, kind, forms: [{ id, rows: [{ n, name, korean, roman, itf, stance }] }] }] }
 * expanded: Set of `${groupKey}|${formId}` whose rows are all shown.
 * cues: prepared spoken instructions (prepareCues), used only when state.cues
 *   is on; a row found only through its instruction is returned as a copy
 *   with `cue` set to the exact instruction text. A row found by its stance is
 *   a copy with `held`: [our word for the stance, the asked one if it is another].
 * turned: “stance low” is the low stance whatever follows; only for the second
 *   try of a search that found nothing.
 * Returns the groups to show (exact group-name match first; `open` only if it
 * is the one group found; `found`: the name it was found by, if that is not its
 * own), per form the
 * matching rows and how many are held back, and counts that count each
 * (form, pose) once even when a combined pose sits in two groups.
 */
export function selectView(model, state, { expanded = new Set(), cues = null, turned = false } = {}) {
  const styleOf = new Map(model.forms.map((f) => [f.id, f.style]));
  const formTerms = new Map(model.forms.map((f) => [f.id, f.terms.map(spelled).join('|')]));
  const whole = normalize(state.q);
  const exact = exactForms(model, state.q);
  const { numbers, rest: asked } = exact.length ? { numbers: [], rest: '' } : kickNumbers(state.q);
  const held = state.kind === 'stances', rest = held && asked.trim() && !askedStance(asked) ? `${asked} stance` : asked;   // among the stances, “back” is the back stance
  const words = rest.trim().split(/\s+/).map(spelled).filter(Boolean), bare = words.join('');
  const places = new Set([...STYLES, ...model.forms.flatMap((f) => f.terms.flatMap((t) => t.split(/[\s-]+/).map(spelled)))]);
  const stance = words.length ? askedStance(rest, { places, turned }) : null;
  // “Reverse punch” or “#2 round kick”: exactly the name of a pose, where a style has another word than the group.
  const called = (name) => spelled(name.replace(/^(?:left|right) /i, '').replace(/#\d /, '')) === bare;
  const useCues = Boolean(state.cues && cues && words.length);
  const formOk = (id) => (!state.style || styleOf.get(id) === state.style)
    && (!state.form || id === state.form) && (!exact.length || exact.includes(id));
  const poses = new Set(), forms = new Set(), named = new Set(), groups = [];
  const said = words.filter((w) => !places.has(w));
  for (const g of model.groups) {
    if (state.kind && !held && g.kind !== state.kind) continue;
    const key = normalize(g.key), shownForms = [];
    for (const f of g.forms) {
      if (!formOk(f.id)) continue;
      const rows = words.length || numbers.length ? f.rows.flatMap((r) => {
        if (!numbers.every((n) => r.name.includes(n))) return [];
        const hay = `${spelled(g.key)}|${spelled(nameToSearch(r.name, g.key, words))}|${spelled(r.korean)}|${spelled(r.itf)}|${spelled(punchName(r.roman, g.key))}|${formTerms.get(f.id)}`, has = (w) => hay.includes(w) || inLetters(r.roman, w) || w === styleOf.get(f.id);
        const names = HELD[styleOf.get(f.id)]?.[r.stance], stands = stance && names && sayStance(stance, names);
        if (stands && stands.left.every(has)) {
          named.add(`${f.id}:${r.n}`);
          return [normalize(r.name).includes(normalize(stands.name)) ? r : { ...r, held: [...new Set([names[0].name, stands.name])] }];
        }
        if (stance && names) return [];   // it is in another stance, whatever words its names share with the asked one
        if (words.every(has)) { named.add(`${f.id}:${r.n}`); return [r]; }
        const cue = useCues ? cues.get(`${f.id}:${r.n}`) : null;
        return cue && words.every((w) => has(w) || cue.hay.includes(w)) ? [{ ...r, cue: cue.text }] : [];
      }) : f.rows;
      if (!rows.length) continue;
      const all = expanded.has(`${g.key}|${f.id}`) || rows.length <= ROW_LIMIT;
      shownForms.push({ id: f.id, rows, shown: all ? rows : rows.slice(0, ROW_LIMIT), hidden: all ? 0 : rows.length - ROW_LIMIT });
      for (const r of rows) { poses.add(`${f.id}:${r.n}`); forms.add(f.id); }
    }
    if (shownForms.length) {
      groups.push({ key: g.key, exact: whole !== '' && (key === whole || (bare !== '' && shownForms.some((f) => f.rows.some((r) => called(r.name) || spelled(punchName(r.roman, g.key)) === bare)))), forms: shownForms,
        found: stance ? '' : foundName(g.key, shownForms.flatMap((f) => f.rows.filter((r) => !r.cue)), said),
        poses: shownForms.reduce((n, f) => n + f.rows.length, 0) });
    }
  }
  // “Stance low pressing block”: there is no low pressing block, so “low” is the stance.
  if (!groups.length && stance && !turned) return selectView(model, state, { expanded, cues, turned: true });
  const filtered = isFiltered(state);
  const ordered = [...groups.filter((g) => g.exact), ...groups.filter((g) => !g.exact)];
  for (const g of ordered) g.open = filtered && ordered.length === 1;
  const cueOnly = useCues ? [...poses].filter((p) => !named.has(p)).length : 0;
  return { groups: ordered, poses: poses.size, forms: forms.size, filtered, exactForms: exact, cueOnly };
}

/** The page that shows the searched technique or stance step by step, or null. pages: [{ names: [] }]. Only a whole name counts: “front stance” and
 *  “ap gubi”, but not “front”, and not “stance”, which asks for all of them. */
export function pageFor(pages, q) {
  const asked = normalize(q.replace(/^\s*how (?:to|do (?:you|i)) (?:do )?(?:an? |the )?/i, '').replace(/\b(?:in )?taekwondo\b/i, '')), one = asked.replace(/([^s])s$/, '$1');
  return !asked || ALL_OF_A_KIND.has(one) ? null : pages.find(({ names }) => names.some((name) => [asked, one].includes(normalize(name)))) || null;
}

/** The same for a search that finds no movement and is only the beginning of such a name: “axe”, “spinning back”. */
export function pageBegun(pages, q) {
  const asked = normalize(q);
  return asked.length < 3 ? null : pages.find(({ names }) => names.some((name) => normalize(name).startsWith(asked))) || null;
}

/** What people also write for a word of the lessons. */
const SAID_OTHERWISE = [[/\bx[ -]?block\b/i, 'cross block'], [/\bscissors\b/i, 'scissor'], [/\bpalm[ -]?heel\b/i, 'palm'], [/\bswallow form\b/i, 'swallow'], [/\bflying\b/i, 'jump']];
const wordByWord = (text) => ` ${text.split(/[\s-]+/).map(spelled).filter(Boolean).join(' ')} `;
const OTHERS = Object.entries(OTHER_NAMES).map(([name, ours]) => [wordByWord(name), ours]).sort(([a], [b]) => b.length - a.length);
/** The searches with the lessons' own words for this one: [what to look for, the lessons' name]. “Taegeuk 7 target kick” is their “crescent kick”. */
function inOurWords(q) {
  const text = wordByWord(q), [name, ours] = OTHERS.find(([other]) => text.includes(other)) || [];
  return [...(name ? [[text.replace(name, ` ${ours} `).trim(), ours]] : []), ...SAID_OTHERWISE.filter(([word]) => word.test(q)).map(([word, own]) => q.replace(word, own)).map((other) => [other, other])];
}
/** selectView(), and what people also call a technique: a search that is exactly such a name (“turning kick”) shows the technique first, above what
 *  has the words in its name (“turning side kick”). A search that finds nothing is made again with the lessons' word; `meant` is then that word. A
 *  search that finds nothing in its kind is made in all of them (`elsewhere`). */
export function findView(model, state, options) {
  const q = state.q.trim(), view = selectView(model, state, options);
  if (!q) return view;
  const [, ours] = OTHERS.find(([name]) => name === wordByWord(q)) || [], named = (g) => ({ ...g, exact: true, found: q.toLowerCase() });
  if (view.groups.length) {
    if (!ours || view.exactForms.length || view.groups.some((g) => g.exact || g.key === ours)) return view;
    const first = selectView(model, { ...state, q: ours }, options).groups.find((g) => g.key === ours);
    if (!first) return view;
    const groups = [named(first), ...view.groups].map((g) => ({ ...g, open: false }));
    return { ...view, ...counted(groups), groups, meant: ours };
  }
  for (const [other, meant] of inOurWords(q)) {
    const found = selectView(model, { ...state, q: other }, options);
    if (found.groups.length) return { ...found, groups: found.groups.map((g) => (g.key === ours ? named(g) : g)), meant };
  }
  if (!state.kind) return view;
  const all = findView(model, { ...state, kind: '' }, options);
  return all.groups.length ? { ...all, elsewhere: state.kind } : view;
}

const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/**
 * What stands on the page for a kind without words to search for: first the techniques that have a page of their own (`pages`: [{ href, kind,
 * names }], the overview of the basic techniques), then the others, each once. The pages show the WT way, so with ITF, ATA or one form chosen
 * every card leads to the lessons instead.
 * Returns { steps: pages, others: [{ name, note, form, n, forms, ask: a state, group: its key or '' }] }.
 */
export function kindCards(model, state, pages) {
  const { kind, style, form } = state, styleOf = new Map(model.forms.map((f) => [f.id, f.style])), ourWay = !form && (!style || style === 'wt');
  const found = new Map();
  const add = (key, group, name, f, rows, sheet) => {
    const item = found.get(key) || found.set(key, { group, name, sheet, styles: new Set(), forms: 0, form: f.id, n: rows[0].n }).get(key);
    item.styles.add(styleOf.get(f.id)); item.forms++;
  };
  for (const f of model.forms.filter((one) => (!style || one.style === style) && (!form || one.id === form))) {
    const mine = model.groups.map((g) => [g, g.forms.find((one) => one.id === f.id)?.rows]).filter(([, rows]) => rows);
    if (kind !== 'stances') { for (const [g, rows] of mine) if (g.kind === kind) add(g.key, g.key, g.key, f, rows, f.style === 'itf' ? itfWord(rows[0].itf) : ''); continue; }
    for (const [stance, names] of Object.entries(STANCE_NAMES[f.style])) {
      const rows = mine.flatMap(([, all]) => all.filter((r) => r.stance === stance)).sort((a, b) => a.n - b.n);
      // WT and the ITF call two different stances “walking stance”.
      const apart = names[0] === 'walking stance' && f.style === 'itf';
      if (rows.length) add(apart ? 'walking stance, itf' : names[0], '', apart ? 'walking stance (ITF)' : names[0], f, rows, f.style === 'itf' ? names[1] : '');
    }
  }
  const pageOf = (item) => (item.name === 'walking stance (ITF)' ? null : pages.find((p) => p.kind === kind && p.names.some((name) => normalize(name) === normalize(item.name))) || (item.group && model.groups.find((g) => g.key === item.group).page) || null);
  const cards = [...found.values()].map((item) => {
    const [only] = item.styles, theirs = item.styles.size === 1 && only !== 'wt', itf = item.name === 'walking stance (ITF)';
    const word = theirs && item.sheet && normalize(item.sheet) !== normalize(item.name) && !/ sogi$/i.test(item.sheet) ? `: ${item.sheet.toLowerCase().replace(/^l-/, 'L-').replace(/^x-/, 'X-')}` : '';
    return { name: sentence(item.name), note: theirs && !style ? `${only.toUpperCase()}${word}` : word && `ITF${word}`, form: item.form, n: item.n, forms: item.forms, page: pageOf(item), group: item.group,
      ask: { ...DEFAULT_FINDER, q: itf ? 'walking stance' : item.name, style: itf ? 'itf' : style, form } };
  });
  if (ourWay) return { steps: pages.filter((p) => p.kind === kind), others: cards.filter((card) => !card.page) };
  return { steps: [], others: [...cards.filter((card) => card.page), ...cards.filter((card) => !card.page)] };
}

/** How often a technique comes. (Not “movements”: a movement with two kicks counts twice.) */
export const timesWords = (n) => (n === 1 ? 'once' : `${n} times`);

/** Polite live summary. `cueStatus` ('idle' | 'loading' | 'ready' | 'error')
 *  only matters when the visitor asked for spoken instructions: until the data
 *  is in, the text says the results are named techniques only. */
export function summaryText(view, state, totals, cueStatus = 'idle') {
  if (state.kind && !state.q.trim()) {
    const { steps, others } = view.cards, n = steps.length + others.length, [one, many] = KINDS[state.kind], form = state.form && totals.nameOf?.(state.form);
    const where = form ? ` in ${form}` : state.style ? ` in the ${state.style.toUpperCase()} lessons` : '';
    return n ? `${n} ${n === 1 ? one : many}${where}.${steps.length ? ` ${steps.length === n ? 'Each has' : `The first ${steps.length} have`} a page that shows the steps.` : ''}` : `No ${many}${where}.`;
  }
  if (!view.filtered) return `${totals.groups} techniques from all ${totals.forms} lessons.`;   // as scripts/build-technique-index.mjs writes it into the page
  const searching = Boolean(state.cues && state.q.trim() && !view.exactForms.length);
  // ATA's sheets have a name of their own for one stance (the column “Stance”).
  const [ours, sheet] = Object.values(STANCE_NAMES.ata).find(([, name]) => name && askedStance(state.q)?.includes(spelled(name))) || [];
  const stance = (sheet ? ` “${sheet}” is ATA’s name for our “${ours}”.` : '') + (view.meant ? ` The lessons call it “${view.meant}”.` : '')
    + (!state.style && !state.form && view.groups.some((g) => g.forms.some((f) => f.rows.some((r) => r.held?.[0] === 'walking stance'))) ? ' WT’s walking stance is short, and ITF’s is long.' : '')
    + (/^(?:wt)?$/.test(state.style) && !state.form && view.groups.some((g) => g.found === 'reverse punch') ? ' Most WT lessons just say “middle punch.”' : '');   // only the sources of Taegeuk 1 name the fist
  const inKind = view.elsewhere ? `Not among the ${KINDS[view.elsewhere][1]}. ` : '', among = state.kind && !view.elsewhere ? ` among the ${KINDS[state.kind][1]}` : '';
  const namesOnly = searching && cueStatus !== 'ready'
    ? (cueStatus === 'error' ? ' Named techniques only: spoken instructions could not load.' : ' Named techniques only for now: spoken instructions are loading.')
    : '';
  if (!view.groups.length) {
    if (searching && cueStatus === 'ready') return `No movements match in technique names or spoken instructions.${stance}`;
    return `No movements match.${stance}${namesOnly}`;
  }
  const q = state.q.trim();
  const viaCues = searching && cueStatus === 'ready' && view.cueOnly ? ` (${view.cueOnly} only in spoken instructions)` : '';
  return `${inKind}Found ${timesWords(view.poses)} in ${view.forms} form${view.forms === 1 ? '' : 's'}`
    + `, ${view.groups.length} technique${view.groups.length === 1 ? '' : 's'}${q ? ` matching “${q}”` : ''}${among}${viaCues}.${stance}${namesOnly}`;
}

/** Canonical state: whatever a shared link of this state would read back. */
export const canonicalState = (state, forms) => parseFinderState(finderQuery(state), forms);

/** Whether the search box should be rewritten to show `q`. Text that differs
 *  only by surrounding spaces (a space typed before the next word) is left
 *  alone, so the box is never trimmed while someone is typing. */
export function shouldReplaceInput(value, q) {
  return String(value).trim().slice(0, MAX_QUERY) !== q;
}

/**
 * URL-backed state for the page.
 * - type(q): debounced; the newest text is held as the pending query and
 *   recorded with replaceState when the timer fires.
 * - choose(next): style/form/cues choices, submit and Clear add a history entry.
 *   A choice without its own `q` carries the newest pending query with it, so
 *   picking a filter right after typing never drops the typed words; an
 *   explicit `q` (Clear, submit) wins over anything pending.
 * - Back/Forward discards any pending text first, so a late timer can never
 *   overwrite the restored view.
 * `onChange(state)` renders. Browser objects are injected so the races can be
 * tested in Node.
 */
export function createFinderController({ win, forms, onChange, delay = 200, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let state = parseFinderState(win.location.search, forms), timer = null, pendingQ = null;
  const cancel = () => { if (timer !== null) clearTimer(timer); timer = null; pendingQ = null; };
  const record = (push) => {
    const url = `${win.location.pathname}${finderQuery(state)}`;
    if (url !== win.location.pathname + win.location.search) win.history[push ? 'pushState' : 'replaceState'](null, '', url);
  };
  const set = (next, push) => {
    cancel();
    state = canonicalState({ ...state, ...next }, forms);
    onChange(state);
    record(push);
  };
  return {
    get state() { return state; },
    get pending() { return pendingQ; },
    type(q) {
      if (timer !== null) clearTimer(timer);
      pendingQ = String(q).slice(0, MAX_QUERY);
      timer = setTimer(() => { const latest = pendingQ; timer = null; pendingQ = null; set({ q: latest }, false); }, delay);
    },
    choose(next) {
      const withQuery = pendingQ !== null && !Object.hasOwn(next, 'q') ? { ...next, q: pendingQ } : next;
      set(withQuery, true);
    },
    start() {
      win.addEventListener('popstate', () => { cancel(); state = parseFinderState(win.location.search, forms); onChange(state); });
      onChange(state);
      record(false); // normalise an invalid incoming link without adding history
    },
  };
}
