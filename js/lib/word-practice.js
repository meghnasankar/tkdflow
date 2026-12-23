/* Practice the words: which words a group has, which wrong answers are fair, the order the words come in, and the list of
   words to look at again. js/pages/words.js shows it; scripts/build-glossary.mjs uses the same groups for the glossary. */

export const STORE_KEY = 'tkdflow.wordPractice.v1';

/** The groups of data/glossary.json in their order, each with its words. A word that no group names still has a place: the last group. */
export function groupWords(data) {
  const byId = new Map(data.terms.map((t) => [t.id, t])), named = new Set(data.groups.flatMap((g) => g.words));
  const groups = data.groups.map(({ words, ...g }) => ({ ...g, terms: words.map((id) => byId.get(id)).filter(Boolean) }));
  const rest = data.terms.filter((t) => !named.has(t.id));
  return rest.length ? [...groups, { id: 'more', title: 'More words from the forms', note: null, terms: rest }] : groups;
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
  for (const t of [...shuffle(own.terms, random), ...shuffle(others, random)]) {
    if (wrong.length === 3) break;
    if (t !== term && !tooClose(t, term) && !wrong.some((w) => w.english === t.english)) wrong.push(t);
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
    clear() { save([]); },
  };
}
