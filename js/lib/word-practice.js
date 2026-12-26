/* Practice the words: which words a group has, which wrong answers are fair, the order the words come in, and the list of
   words to look at again. js/pages/words.js shows it; scripts/build-glossary.mjs uses the same groups for the glossary. */

export const STORE_KEY = 'tkdflow.wordPractice.v1';
/** The styles that have words here, by their name in an address (?org=). ATA has no list that is open to everyone. */
export const STYLES = Object.freeze({ wt: 'WT / Kukkiwon', itf: 'ITF' });
const STYLE_KEY = 'tkdflow.wordStyle.v1';
/** “Both” in the word list is a choice too, so it is kept: the style of the visitor's belt must not take its place the next time. */
export const BOTH = 'both';
const kept = (storage) => { try { return storage.getItem(STYLE_KEY); } catch { return null; } };

/** The style a visitor chose on one of the two word pages, or ''. A browser that keeps nothing has none. */
export function savedStyle(storage) {
  const org = kept(storage);
  return Object.hasOwn(STYLES, org) ? org : '';
}
/** The style that a word page begins with when its address names none: the one chosen there before, else that of the visitor's belt (js/lib/my-belt.js).
    ATA has no words here, so its belts change nothing. `hasBoth`: the page can show both styles, as the word list does. */
export function firstStyle(storage, belt, { hasBoth = false } = {}) {
  const chosen = savedStyle(storage);
  if (chosen || (hasBoth && kept(storage) === BOTH)) return chosen;
  return Object.hasOwn(STYLES, belt) ? belt : '';
}
export function saveStyle(storage, org) {
  try { if (org) storage.setItem(STYLE_KEY, org); else storage.removeItem(STYLE_KEY); } catch { /* the address still has it */ }
}

/** A word as one style writes it, or null if the style does not have it. ITF's names take the place of the Kukkiwon's; what only the Kukkiwon says
    of a word (its pages, its other names, a pose of a WT form) goes. */
export function inStyle(t, org) {
  if (org !== 'itf') return t.org === 'itf' ? null : t;
  if (t.org === 'itf') return t;
  return t.itf ? { ...t, pages: [], refs: [], alias: undefined, note: undefined, spellings: undefined, elsewhere: undefined, example: null, ...t.itf } : null;
}

/** Another Korean name for the same technique is right too, and a student who learned it in a lesson has to see that. */
export const alsoCalled = (t) => (t.alias ? `Also called ${t.alias.term}${t.alias.lessons ? ', the name in the lessons' : ''}.` : '');

/** The groups of data/glossary.json in their order, each with its words; with a style only that style's words, and no empty group. A word that no
    group names still has a place: the last group. */
export function groupWords(data, org = '') {
  const terms = org ? data.terms.map((t) => inStyle(t, org)).filter(Boolean) : data.terms;
  const byId = new Map(terms.map((t) => [t.id, t])), named = new Set(data.groups.flatMap((g) => g.words));
  const groups = data.groups.map(({ words, itf, ...g }) => ({ ...g, ...(org === 'itf' ? itf : {}), terms: words.map((id) => byId.get(id)).filter(Boolean) }));
  const rest = terms.filter((t) => !named.has(t.id));
  if (rest.length) groups.push({ id: 'more', title: 'More words from the forms', note: null, terms: rest });
  return groups.filter((g) => g.terms.length);
}

/** The words that are new for one belt, where a source says so: [{ id: 'gup-9', title, terms }]. Only the ITF's grading sheets do; nothing for WT. */
export function gradeWords(data, org, words = groupWords(data, org).flatMap((g) => g.terms)) {
  if (!data.grades || data.grades.org !== org) return [];
  const byId = new Map(words.map((t) => [t.id, t]));
  return data.grades.list.map(({ words: ids, id, title }) => ({ id, title, terms: ids.map((w) => byId.get(w)).filter(Boolean) }));
}

const parts = (text) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const holds = (a, b) => parts(b).every((w) => parts(a).includes(w));
/** What a word can be called in English: the source's name, and the lessons' name where that is another one. Both are right. */
const names = (t) => [t.english, t.lesson].filter(Boolean);
/** Could a learner call both right? “Fist” also fits “Back fist”, and the lessons call two blocks “Mountain block”; other pairs that mean
    nearly the same are named in the data (near). */
export function tooClose(a, b) {
  return names(a).some((x) => names(b).some((y) => holds(x, y) || holds(y, x))) || !!a.near?.includes(b.id) || !!b.near?.includes(a.id);
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** The right word and three wrong ones, mixed. The wrong ones come from the word's own group; from the others only if it is too small. */
export function choicesFor(term, groups, random = Math.random) {
  const own = groups.find((g) => g.terms.includes(term)), others = groups.filter((g) => g !== own).flatMap((g) => g.terms), wrong = [];
  // “Geumgang block” is Geumgang-makgi: a Korean word that the English name has too would tell the answer. Other words with it come first.
  const told = (term.term || '').toLowerCase().split(/[\s-]+/).filter((part) => part.length > 3 && term.english.toLowerCase().includes(part)), same = (t) => told.some((part) => (t.term || '').toLowerCase().includes(part));
  const mine = shuffle(own.terms, random), rest = shuffle(others, random);
  for (const t of [...mine.filter(same), ...rest.filter(same), ...mine, ...rest]) {
    if (wrong.length === 3) break;
    if (t !== term && !wrong.includes(t) && !tooClose(t, term) && !wrong.some((w) => w.english === t.english)) wrong.push(t);
  }
  return shuffle([term, ...wrong], random);
}

/** One round: every word once in a mixed order, then the ones not known again, until each was known. */
export function createRound(terms, random = Math.random) {
  const queue = shuffle(terms, random), total = queue.length, first = new Map();   // first: word → known the first time it came
  let at = 0;
  return {
    get term() { return queue[at] || null; },
    /** “Word 3 of 10”; on the second pass how many are left, because that number can grow. */
    get place() {
      const left = queue.length - at;
      return at < total ? `Word ${at + 1} of ${total}` : `Again: ${left} ${left === 1 ? 'word' : 'words'} left`;
    },
    /** Says whether this was the first time the word came. */
    answer(knew) {
      const term = queue[at], isFirst = !first.has(term);
      if (isFirst) first.set(term, knew);
      if (!knew) queue.push(term);
      return isFirst;
    },
    get more() { return at + 1 < queue.length; },
    next() { at += 1; return queue[at] || null; },
    get tried() { return first.size; },
    get total() { return total; },
    get again() { return [...first].filter(([, knew]) => !knew).map(([term]) => term); },
  };
}

/** The words that were not known, kept as a list of ids in this browser. Anything else found there is ignored, and a browser that
    keeps nothing still has the list until the page is left (kept: false). */
export function createList(storage, ids) {
  let list = [], kept = true;
  const read = () => {
    let saved;
    try { saved = JSON.parse(storage.getItem(STORE_KEY)); } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
    return Array.isArray(saved) ? ids.filter((id) => saved.includes(id)) : [];
  };
  const save = (next) => {
    list = next;
    try { if (next.length) storage.setItem(STORE_KEY, JSON.stringify(next)); else storage.removeItem(STORE_KEY); kept = true; } catch { kept = false; }
  };
  try { list = read(); storage.setItem(STORE_KEY + ':probe', '1'); storage.removeItem(STORE_KEY + ':probe'); } catch { kept = false; }
  return {
    get ids() { return [...list]; },
    get kept() { return kept; },
    /** A word known the first time it comes leaves the list; one that was not known joins it. Another tab may have changed the list. */
    mark(id, knew) {
      if (kept) try { list = read(); } catch { /* the list of this visit goes on */ }
      save(ids.filter((x) => (x === id ? !knew : list.includes(x))));
    },
    /** Takes these words off the list: those of one style, while the other's stay. */
    clear(gone = ids) {
      if (kept) try { list = read(); } catch { /* the list of this visit */ }
      save(list.filter((id) => !gone.includes(id)));
    },
  };
}
