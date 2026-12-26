/* The rounds of “Find the mistake” (find-the-mistake.html): which pairs are asked, in which order, and on which side the right picture stands. No page here. */
export const GROUPS = ['stances', 'hands', 'kicks'], ROUND = 8, SHARE = { stances: 3, hands: 3, kicks: 2 };

export function shuffled(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** One pair in a round: `right` is the place of the right picture, 0 or 1, `picked` the place that was chosen as the one with the mistake. */
export const itemOf = (id, random = Math.random) => ({ id, right: random() < 0.5 ? 0 : 1, picked: null });

/**
 * A round of eight pairs, or of all that a group has. Pairs of the last round (`avoid`) come only if there are not enough others.
 * @param {{id:string, group:string, ask:string}[]} pairs
 */
export function makeRound(pairs, { group = 'all', avoid = [], random = Math.random } = {}) {
  const pick = (name, count) => { const all = shuffled(pairs.filter((p) => p.group === name), random); return [...all.filter((p) => !avoid.includes(p.id)), ...all.filter((p) => avoid.includes(p.id))].slice(0, count); };
  const chosen = group === 'all' ? GROUPS.flatMap((name) => pick(name, SHARE[name])) : pick(group, ROUND);
  return apart(shuffled(chosen, random)).map((p) => itemOf(p.id, random));
}
/** Two pairs of one move do not follow each other, as far as that is possible. */
export function apart(list) {
  const left = [...list], out = [], move = (p) => p.ask.split(',')[0], count = (name) => left.filter((p) => move(p) === name).length;
  while (left.length) {
    const others = left.filter((p) => !out.length || move(p) !== move(out[out.length - 1])), from = others.length ? others : left;
    const next = from.reduce((best, p) => (count(move(p)) > count(move(best)) ? p : best));   // the move that is left most often goes first
    out.push(next); left.splice(left.indexOf(next), 1);
  }
  return out;
}
/** A round from the time when the question was “Which one is right?”: the answer that was right then is the other picture now, and so is the one that was not. */
export const turned = (old) => ({ ...old, items: old.items.map((item) => (item.picked === null ? item : { ...item, picked: 1 - item.picked })) });
/** A round kept in the tab, if every part of it still makes sense, else null. */
export function fitting(old, pairs) {
  const place = (n) => n === 0 || n === 1, known = new Set(pairs.map((p) => p.id));
  if (!old || !Array.isArray(old.items) || !old.items.length || !['all', ...GROUPS].includes(old.group)) return null;
  if (old.seen !== undefined && !Array.isArray(old.seen)) return null;
  if (!Number.isInteger(old.at) || old.at < 0 || old.at > old.items.length) return null;
  return old.items.every((item, i) => item && known.has(item.id) && place(item.right) && (place(item.picked) || (item.picked === null && i >= old.at))) ? old : null;
}
