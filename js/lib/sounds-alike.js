/* How near a word that somebody typed is to a name: for “Did you mean …?” in the forms library and the search (did-you-mean.js) and in the word
   list (js/pages/glossary.js). */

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
export function distance(typed, name) {
  if (typed === name) return 0;
  if (typed.length < 5 || !/^[a-z]+$/.test(typed)) return Infinity;
  // No name is written with a plain c: it is a k (“coryo”), or a ch without its h (“con ji”).
  const letters = Math.min(letterDistance(typed, name), letterDistance(typed.replace(/c(?!h)/g, 'k'), name));
  const a = soundKey(typed), b = soundKey(name), sounds = letterDistance(a, b);
  if (sounds === 0 && a.length > 3) return 0.5;
  if (letters <= (typed.length < 8 ? 1 : 2)) return letters;
  return sounds === 1 && Math.min(a.length, b.length) > 5 ? 1.5 : Infinity;
}

/** The things whose names are nearest to a search that found nothing, best first, at most three: [{ names: ['Charyot', …], … }] and “chariot” give the one
 *  with Charyot. The whole search is compared with a whole name, so that “hook kick” is not every kick. */
export function nearest(things, q) {
  const letters = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''), typed = letters(q);
  if (typed.length < 3) return [];
  // A short word counts only if it sounds the same: every one of them is one letter from some other.
  const from = (name) => (typed.length < 5 ? (typed[0] === name[0] && soundKey(typed) === soundKey(name) ? 0.5 : Infinity) : distance(typed, name));
  const rated = things.map((thing) => ({ thing, d: Math.min(...thing.names.map((name) => from(letters(name)))) })).filter(({ d }) => d < Infinity);
  const best = Math.min(...rated.map(({ d }) => d));
  return rated.filter(({ d }) => d === best).slice(0, 3).map(({ thing }) => thing);
}
