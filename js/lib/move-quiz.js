/* The questions of "Which move is this?" (move-quiz.html): what may be asked, which names may stand beside each other, and a round of
   ten. No page and no figure here. data/move-quiz.json (scripts/build-move-quiz.mjs) has the movements, taken from the lessons. */

export const ROUND = 10;
export const KINDS = Object.freeze({ block: 'Blocks', hand: 'Punches and strikes', kick: 'Kicks', stance: 'Stances' });
export const STYLES = Object.freeze({ wt: 'WT / Kukkiwon', itf: 'ITF', ata: 'ATA' });

/* The techniques that are asked, by the lessons' own names. One that is not here is never asked, so a new lesson can't bring in a
   question that nobody has looked at. */
const names = (kind, list) => list.split(', ').map((name) => [name, kind]);
export const TECHNIQUES = Object.freeze(Object.fromEntries([
  ...names('block', 'low block, high block, inside block, outside block, outside high block, knifehand block, double knifehand block, knifehand low block, '
    + 'double knifehand low block, knifehand high block, knifehand side block, inside knifehand block, reverse knifehand block, palm block, upward palm block, '
    + 'pressing block, assisted block, assisted inside block, assisted high side block, palm assisted outside block, low side block, low opening block, '
    + 'knifehand low opening block, opening block, ridgehand opening block, wedging block, scissor block, cross low block, knifehand cross low block, '
    + 'x rising block, diamond block, diamond middle block, mountain block, opening mountain block, bull block, twin low block, twin forearm block, '
    + 'twin knifehand block, u shape block, inner forearm outward block, forearm guarding block, circular block, hooking block'),
  ...names('hand', 'middle punch, high punch, side punch, target punch, fork punch, angle punch, twin vertical punch, diamond front punch, double uppercut, '
    + 'pulling uppercut, backfist, assisted backfist, pulling backfist, hammerfist, target hammerfist, knifehand strike, knifehand inward strike, '
    + 'swallow strike, arc hand strike, palm strike, spearhand, low upturned spearhand, elbow strike, upward elbow, double side elbow, knee break'),
  ...names('kick', 'front kick, side kick, roundhouse kick, crescent kick, turning side kick, jump front kick, knee strike'),
]));
/* In the lessons, but not asked. */
export const NOT_ASKED = Object.freeze({
  'small hinge': 'a way to get ready for the next move, not a technique of its own',
  'large hinge': 'a way to get ready for the next move, not a technique of its own',
  'grasp chamber': 'a way to get ready for the next move, not a technique of its own',
  'covered ready': 'a ready position', 'diamond ready': 'a ready position', 'bending ready': 'a ready position',
  tongmilgi: 'a slow push with a Korean name', 'rock pushing': 'a slow push that is neither a block nor a strike',
  'wrist turn': 'a small turn of the hand that the figure hardly shows', 'wrist release': 'a small turn of the hand that the figure hardly shows',
  'knifehand turnover grab': 'a turn of the wrist that ends in a grip; the figure alone does not show what it holds',
  'target grab': 'a hand held out for the next strike', 'measuring punch': 'looks exactly like a middle punch; only its slow pace differs',
  'lifting block': 'ends with the forearm in front of the body, where several names fit',
  'left stance': 'a parallel stance with one foot turned out, in one form only', 'right stance': 'a parallel stance with one foot turned out, in one form only',
  'wide-parallel stance': 'a parallel stance with the feet farther apart: between two names',
  'ridgehand guard': 'looks like a double knifehand block; only the palms are turned',
});

/* The names of the stances, by the names the figure's poses use (js/animation/form-motion.js). */
export const STANCES = Object.freeze({ walking: 'walking stance', front: 'front stance', back: 'back stance', horse: 'horse stance', cat: 'cat stance', cross: 'cross stance',
  closed: 'closed stance', parallel: 'parallel stance', crane: 'one-leg stance', fixed: 'fixed stance', low: 'low stance', 'rear-foot': 'rear-foot stance' });

/* Names for wrong answers only, where a style's lessons here have fewer than four that can stand together.
   ITF: both are in the list of kicks of kidokwan.org and in the patterns at homepages.physik.uni-muenchen.de/~k2.
   ATA: the new kick of In Wha 1 (purple belt) on ATA's own form sheet; the ready stance is the first pose of each ATA lesson. */
export const EXTRA = Object.freeze({ itf: { kick: ['turning kick', 'crescent kick'] }, ata: { kick: ['inner crescent kick'], stance: ['ready stance'] } });

/* Names that never stand beside each other, because a careful student could defend both. Any two names of one line clash, in the
   styles named at its end or in every style.
   Besides these, a name never stands beside a longer one that has all its words ("Low block" and "Knifehand low block"). */
export const CLASHES = Object.freeze([
  ['The forearm moves outward in all of these. Only the other arm, the height or the side of the arm differs.',
    'outside block, outside high block, assisted block, inner forearm outward block, circular block, forearm guarding block, reverse knifehand block, palm assisted outside block, assisted high side block'],
  ['An outward block with the edge of the open hand is an outside block too.', 'outside block, knifehand block, double knifehand block, knifehand side block, reverse knifehand block'],
  ['In Taegeuk 6 a knifehand high block goes outward beside the face. (ATA raises it above the head, where nobody takes it for an outside block.)', 'outside block, double knifehand block, knifehand side block, knifehand high block', 'wt'],
  ['The fist of an outside block can end at the height of the face, which makes it a high block too. It does in all the ITF and ATA lessons here.', 'outside block, high block'],
  ['These end at the height of the face in the ITF and ATA lessons.', 'assisted block, high block', 'itf ata'],
  ['This one ends at the height of the face in the ATA lessons.', 'inner forearm outward block, high block', 'ata'],
  ['The arms are the same. Only the hands are open or closed.', 'assisted block, double knifehand block'],
  ['The arms are the same. Only the hands are open or closed.', 'forearm guarding block, knifehand block'],
  ['The arms are the same. Only the hands are open or closed.', 'twin forearm block, twin knifehand block'],
  ['The arms are the same. Only the hands are open or closed.', 'outside high block, knifehand high block'],
  ['The arm moves the same way. Only the hand is a fist, a palm or a knifehand.', 'inside block, palm block, inside knifehand block'],
  ['One arm of a diamond block is a high block, the other a low one.', 'diamond block, high block'],
  ['One arm of a diamond block is a high block, the other a low one.', 'diamond block, low block'],
  ['One arm of a diamond block is a high block, the other a low one.', 'diamond block, low side block'],
  ['One arm is a high block, the other an outward one.', 'diamond middle block, high block'],
  ['One arm is a high block, the other an outward one.', 'diamond middle block, outside block'],
  ['One arm is a high block, the other an outward one.', 'twin forearm block, high block'],
  ['One arm is a high block, the other an outward one.', 'twin forearm block, outside block'],
  ['One arm is a high block, the other an outward one.', 'twin forearm block, inner forearm outward block'],
  ['One arm is a high block, the other an outward one.', 'twin knifehand block, high block'],
  ['One arm of a scissor block blocks low, the other outward.', 'scissor block, low block'],
  ['One arm of a scissor block blocks low, the other outward.', 'scissor block, outside block'],
  ['One arm of a scissor block blocks low, the other outward.', 'scissor block, assisted block'],
  ['Both arms end at the height of the head.', 'mountain block, bull block, opening mountain block, outside high block'],
  ['Both forearms open to the sides. Only the height differs.', 'mountain block, opening block'],
  ['An X rising block is a high block with both arms.', 'x rising block, high block'],
  ['A bull block raises both forearms above the head, as a high block raises one.', 'bull block, high block'],
  ['Both arms of a wedging block open outward at the height of the face.', 'wedging block, high block'],
  ['Both arms of a wedging block open outward at the height of the face.', 'wedging block, outside block'],
  ['A twin vertical punch is a high punch with both fists at once.', 'twin vertical punch, high punch'],
  ['A twin vertical punch is a punch with both fists at once. How high it ends is hard to see in the figure.', 'twin vertical punch, middle punch'],
  ['A fork punch is a middle punch with both fists at once.', 'fork punch, middle punch'],
  ['A hooking block is made with one open hand and a stretched arm. Where its palm faces is hard to see in the figure.', 'hooking block, knifehand block'],
  ['One palm faces up in front of the body at the end of both.', 'reverse knifehand block, upward palm block'],
  ['One hand is high and the other low in all of these.', 'u shape block, pressing block, twin knifehand block, twin forearm block'],
  ['One hand is high and the other low in all of these.', 'u shape block, high block'],
  ['The lower hand of a pressing block is low as well.', 'pressing block, low block'],
  ['The upper hand of a pressing block has its palm up as well.', 'pressing block, upward palm block'],
  ['All of these can be called a punch to the middle.', 'middle punch, side punch, target punch, angle punch, diamond front punch'],
  ['Both fists go forward. Only the height and the turn of the fists differ.', 'fork punch, double uppercut, twin vertical punch'],
  ['Both fists are up in front of the body.', 'double uppercut, pulling uppercut'],
  ['The arm is much the same. Only the part of the hand or fist that hits differs, or what the other hand does.',
    'backfist, hammerfist, target hammerfist, assisted backfist, pulling backfist, knifehand strike, arc hand strike, palm strike, swallow strike'],
  ['One hand pulls, the other fist stands in front of the face. Only the place of the pulling hand differs.', 'pulling backfist, pulling uppercut'],
  ['A stretched arm out to the side, with a fist.', 'hammerfist, side punch'],
  ['All of these are strikes with the elbow.', 'elbow strike, upward elbow, double side elbow'],
  ['An open hand goes low in both.', 'knee break, low upturned spearhand'],
  ['Long, half-turned stances. Only the weight and the length differ.', 'back stance, fixed stance, rear-foot stance'],
  ['Wide and even stances. Only the turn of the feet differs.', 'fixed stance, horse stance'],
  ['A low stance is a longer walking stance.', 'walking stance, low stance'],
]);
const LINES = CLASHES.map(([, list, style]) => ({ names: new Set(list.split(', ')), style }));
const partOf = (a, b) => { const has = new Set(b.split(' ')); return a.split(' ').every((word) => has.has(word)); };
/** May these two names not be offered together in this style? */
export const clash = (a, b, style) => partOf(a, b) || partOf(b, a) || LINES.some((line) => (!line.style || line.style.includes(style)) && line.names.has(a) && line.names.has(b));

export const title = (name) => name.charAt(0).toUpperCase() + name.slice(1);
const spoken = (name) => name.replace(/^[ux](?= )/, (letter) => letter.toUpperCase());   // "U shape block", "X rising block"
/** "a low block", "an outside block", "an X rising block" */
export const withArticle = (name) => `${/^(?:[aei]|o(?!ne)|up|x )/.test(name) ? 'an' : 'a'} ${spoken(name)}`;
/* What ATA's form sheets call these (sheetName in data/lessons/songahm-*.json; the stance: their column “Stance”). A number before a kick is left
   out, because the figure of one move alone does not show it. A punch is a reverse punch in one movement and not in the next. */
export const SHEET = Object.freeze({ 'assisted block': 'double outer forearm block', 'outside block': 'outer forearm block', 'inner forearm outward block': 'inner forearm block',
  'roundhouse kick': 'round kick', backfist: 'backfist strike', spearhand: 'vertical spearhand strike', 'horse stance': 'middle stance' });
const TWO_WORDS = Object.freeze({ 'middle punch': 'punch or reverse punch', 'high punch': 'punch or reverse punch' });
/** A name as a student of this style reads it: the word of the ATA sheet first, then ours in parentheses where it says something else. */
export function namesFor(name, style) {
  const sheet = style === 'ata' && Object.hasOwn(SHEET, name) ? SHEET[name] : '';
  return { name: sheet || name, also: sheet ? (sheet.includes(name) ? '' : name) : style === 'ata' && Object.hasOwn(TWO_WORDS, name) ? TWO_WORDS[name] : '' };
}
/** The same in one line: “double outer forearm block (assisted block)”. */
export const inOneLine = (name, style) => { const { name: first, also } = namesFor(name, style); return first + (also ? ` (${also})` : ''); };
export const kindOf = (name) => TECHNIQUES[name] || (name.endsWith(' stance') ? 'stance' : 'kick');

/** The data file as one flat list of movements, in the order of the lessons. */
export function movesOf(data) {
  return data.forms.flatMap((form, order) => form.moves.map(([n, technique, stance, turn, stanceTurn, line, words]) => ({
    id: `${form.id}:${n}`, form: form.id, formName: form.name, url: form.url, style: form.style, order, n, technique, stance, turn, stanceTurn, line,
    words: words === true ? line : words || '',
  })));
}
export const lessonLink = (move) => `${move.url}?pose=${move.n}#player`;

/** Every question there is: a movement, and whether its technique or its stance is asked. In words, only what the words don't give away. */
export function questionsOf(moves, { words = false } = {}) {
  const out = [];
  for (const move of moves) {
    if (move.technique && (!words || move.words)) out.push({ id: move.id, move, answer: move.technique, kind: kindOf(move.technique) });
    if (move.stance && !words) out.push({ id: `${move.id}:stance`, move, answer: move.stance, kind: 'stance' });
  }
  return out;
}

const mix = (list, random) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };

/** The names that can stand beside a question's answer: the same kind and style, those of the chosen forms first, and there the ones of the
 *  same form and its neighbors, which a student meets at the same time. */
export function namesBeside(question, moves, forms = []) {
  const { style, order } = question.move, of = question.kind === 'stance' ? 'stance' : 'technique', far = (m) => (forms.includes(m.form) ? 0 : 100) + Math.abs(m.order - order);
  const near = moves.filter((m) => m.style === style && m[of] && kindOf(m[of]) === question.kind).sort((a, b) => far(a) - far(b));
  return [...new Set([...near.map((m) => m[of]), ...(EXTRA[style]?.[question.kind] || [])])].filter((name) => !clash(name, question.answer, style));
}

/** The first `size` names that can all stand together, starting from the order given; null if there aren't enough. */
function together(list, size, style, taken = []) {
  if (taken.length === size) return taken;
  for (let i = 0; i < list.length; i++) {
    const found = together(list.slice(i + 1).filter((name) => !clash(name, list[i], style)), size, style, [...taken, list[i]]);
    if (found) return found;
  }
  return null;
}

/** Four names in a mixed order, one of them right. The wrong ones are mostly those a student of these forms meets first. */
export function optionsFor(question, moves, forms, random = Math.random) {
  const beside = namesBeside(question, moves, forms), near = beside.slice(0, 6);
  const wrong = together([...mix(near, random), ...beside.slice(6)], 3, question.move.style);
  return wrong && mix([question.answer, ...wrong], random);
}

/** A round: movements of the chosen forms, each at most once, with as many different answers as there are. If there is too little of the kind
 *  that was asked for (three kicks of two sorts), the rest comes from the other kinds; `filled` says so. */
export function makeRound(moves, { forms, ask = 'all', words = false, size = ROUND, avoid = [] }, random = Math.random) {
  const pool = questionsOf(moves.filter((m) => forms.includes(m.form)), { words }).filter((q) => namesBeside(q, moves, forms).length >= 3);
  const asked = pool.filter((q) => ask === 'all' || q.kind === ask), sorts = new Set(asked.map((q) => q.answer)).size;
  const chosen = [], used = new Set(), counts = new Map();
  /* One question more of each answer in turn, so that a form with thirty middle punches doesn't ask for ten of them. */
  const take = (from, most) => {
    const kinds = Object.keys(KINDS).filter((kind) => from.some((q) => q.kind === kind));
    for (let turn = 1; turn <= most && chosen.length < size; turn++) {
      const byKind = kinds.map((kind) => mix([...new Set(from.filter((q) => q.kind === kind).map((q) => q.answer))], random));
      for (let i = 0; chosen.length < size && byKind.some((list) => i < list.length); i++) for (const list of byKind) {
        const answer = list[i];
        if (!answer || chosen.length >= size || (counts.get(answer) || 0) >= turn) continue;
        const free = mix(from.filter((q) => q.answer === answer && !used.has(q.move.id)), random), pick = free.find((q) => !avoid.includes(q.id)) || free[0];
        if (!pick) continue;
        chosen.push(pick); used.add(pick.move.id); counts.set(answer, turn);
      }
    }
  };
  take(asked, sorts < 4 ? 3 : size);
  const own = chosen.length;
  if (own < size) take(pool.filter((q) => !asked.includes(q)), size);
  if (chosen.length < size) take(pool, size * 2);
  return { filled: ask !== 'all' && chosen.length > own, items: apart(mix(chosen, random)).map((q) => ({ id: q.id, options: optionsFor(q, moves, forms, random) })) };
}
/** Question `at` of a round, for asking it in words: itself, or another one if the words give it away, of a move and if possible a name that the
 *  round doesn't have. `was` keeps the first one for the way back to the figure. */
export function inWordsInstead(at, items, moves, { forms, ask }, random = Math.random) {
  const usable = new Map(questionsOf(moves, { words: true }).map((q) => [q.id, q])), item = items[at];
  if (usable.has(item.id)) return item;
  const every = new Map(questionsOf(moves).map((q) => [q.id, q])), others = items.filter((x) => x !== item).map((x) => every.get(x.id));
  const own = every.get(item.id).move, taken = new Set(others.map((q) => q.move)), times = (name) => others.filter((q) => q.answer === name).length;
  const rank = ({ move, answer, kind }) => (move === own ? 100 : 0) + 2 * times(answer) + (ask !== 'all' && kind !== ask ? 1 : 0);
  const [best] = makeRound(moves, { forms, ask, words: true, size: ROUND * 3 }, random).items.filter((x) => !taken.has(usable.get(x.id).move)).sort((a, b) => rank(usable.get(a.id)) - rank(usable.get(b.id)));
  return best ? { ...best, was: item } : item;
}
/* The same answer never twice in a row, where that can be helped: an answer that must come now, or it would be left over at the end, goes first. */
function apart(list) {
  const out = [], rest = [...list], left = (q) => rest.filter((x) => x.answer === q.answer).length;
  while (rest.length) {
    const free = rest.filter((q) => q.answer !== out.at(-1)?.answer), next = free.find((q) => left(q) > rest.length / 2) || free[0] || rest[0];
    out.push(...rest.splice(rest.indexOf(next), 1));
  }
  return out;
}

/** A movement that shows this name, for the line about a wrong answer: from the same form if it has one, else the first lesson that does. */
export function moveShowing(name, question, moves) {
  if (name === 'ready stance') return { ...question.move, n: 1, technique: '', stance: name };   // never asked, but every lesson begins with it
  const of = question.kind === 'stance' ? 'stance' : 'technique', all = moves.filter((m) => m.style === question.move.style && m[of] === name);
  return all.find((m) => m.form === question.move.form) || all[0] || null;
}
