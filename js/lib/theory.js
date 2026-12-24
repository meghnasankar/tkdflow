/* The questions of "Theory questions for your belt test" (theory.html). Every question is made here from data/theory.json
   (scripts/build-theory.mjs) and the word list (data/glossary.json), so a fact that is corrected there corrects its question.
   Also here: which questions make a round, their four answers, and the sheet for paper. No page in this file. */
import { clash, title } from './move-quiz.js';
import { alsoCalled, choicesFor, groupWords, shuffle, tooClose } from './word-practice.js';

export const ROUND = 10;
/** What is asked, in the order of a grading sheet. The page doesn't show these; the tests use them to see that each comes up. */
export const KINDS = Object.freeze({
  wt: ['count', 'sign', 'sign-of', 'sign-name', 'meaning', 'line', 'test', 'first', 'last', 'kihap', 'word', 'counting', 'history'],
  itf: ['count', 'number', 'meaning', 'person', 'belt', 'first', 'last', 'word', 'counting', 'tenets', 'tenet', 'oath', 'colors', 'history'],
});

/** “5”, “11 and 30”, “5, 10, and 23” */
const listed = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')}, and ${list.at(-1)}`);
/** “Taegeuk 3 (Sam Jang)”: students know the form by its number, and the lesson has the name. Other forms have only a name. */
export function shortName(form) {
  const number = form.id.match(/^taegeuk-(\d)$/);
  return number ? `Taegeuk ${number[1]} (${form.name.replace('Taegeuk ', '')})` : form.name;
}
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const text = (answer) => ({ text: answer });
const three = (list, random) => shuffle(list, random).slice(0, 3);

/** An English name as the word pages show it: with the lessons' own name where that is another one. */
/** The lessons’ name in parentheses. Where it is the name of another word too (a flying kick is a “front kick” there), `means` says what this one is. */
const english = (t) => ({ text: t.means ? `${t.english} (${t.means})` : t.lesson ? `${t.english} (in the lessons: ${t.lesson})` : t.english });
/* A figure in the Hangul (3보맞서기 for “Sambo Matsogi”) tells which “three” is right, so it waits for the answer, as on the word page. */
const figured = (t) => /\d/.test(t.hangul || ''), hangul = (t) => (figured(t) ? undefined : t.hangul || undefined);
const korean = (t) => ({ text: t.term, ko: hangul(t) });
/** `say` of a question: the Korean words that can be heard with its answer. */
const spoken = (t) => ({ name: t.term, ko: t.hangul });
/** “Naeryeo-makgi, or Arae-makgi (in the lessons)”: both are right. Among four answers to choose from, each has one name. */
const names = (t) => ({ ...korean(t), or: t.alias && { text: t.alias.term, ko: t.alias.hangul, note: t.alias.lessons ? ' (in the lessons)' : '' } });
/** What a style calls a technique of its lessons, as a word of the list. In ITF the word that has the lessons' name beside its own comes first: what the
    lessons call an outside block is a side block there, and “outside block” is another one. */
function techniqueIn(terms, org) {
  const same = (a, b) => a.toLowerCase().replace(/[ -]/g, '') === b.toLowerCase().replace(/[ -]/g, '');
  return (name) => (org === 'itf' && (terms.find((t) => t.lesson && same(t.lesson, name)) || terms.find((t) => same(t.english, name)))) || { english: title(name) };
}

/* ── the questions about one form ──
   topic: two questions of one topic never come in one round, because one gives the other away. */
function ofForm(form, all, called) {
  const name = shortName(form), pose = (n, label = `See it in the lesson of ${form.name}`) => ({ href: `${form.url}?pose=${n}#player`, text: label });
  const lesson = { href: form.url, text: `Open the lesson of ${form.name}` }, about = { href: `${form.url}#about-form`, text: `Read about ${form.name}` };
  const out = [], place = all.indexOf(form), others = all.filter((f) => f !== form);
  const add = (kind, topic, q) => out.push({ id: `${form.id}:${kind}`, kind, topic: `${form.id}:${topic}`, form: form.id, ...q });

  add('count', 'count', { ask: `How many movements does ${name} have?`, answer: text(String(form.moves)), why: `${form.name} has ${form.moves} movements.`, link: lesson,
    wrong: (random) => three([...new Set(others.map((f) => f.moves))].filter((n) => n !== form.moves && n !== ALSO_COUNTED[form.id]), random).map((n) => text(String(n))) });
  if (form.sign) {
    const { sign } = form, why = sign.why.replace('Its sign', `The sign of ${form.name}`), link = { href: `/glossary.html?org=wt#${sign.at}`, text: 'Read it in the word list' };
    const apart = others.filter((f) => f.sign && !SIGNS_ALIKE.some((pair) => pair.includes(f.id) && pair.includes(form.id)));
    add('sign', 'sign', { ask: `What does the sign of ${name} stand for?`, answer: text(sign.means), why, link, wrong: (random) => three(apart, random).map((f) => text(f.sign.means)) });
    add('sign-of', 'sign', { ask: `Which Taegeuk form has the sign for “${sign.means.toLowerCase()}”?`, answer: text(name), why, link, wrong: (random) => three(apart, random).map((f) => text(shortName(f))) });
    add('sign-name', 'sign', { ask: `What is the name of the sign of ${name}?`, answer: text(sign.name), why, link, wrong: (random) => three(apart, random).map((f) => text(f.sign.name)) });
  }
  if (form.stands) {
    const { stands, who, number, numberOf, why, more } = form.stands, named = others.filter((f) => f.stands);
    const told = why.includes(String(form.moves)) ? 'count' : 'meaning';   // the sentence about Chon-Ji also has the number of movements
    add('meaning', told, { ask: `What does the name ${name} stand for?`, answer: text(stands), why: more ? `${why} ${more}` : why, link: about, wrong: (random) => three(named, random).map((f) => text(f.stands.stands)) });
    // “Joong-Gun is named after Ahn Joong-Gun” would be no question.
    if (who && !who.includes(form.name)) add('person', 'meaning', { ask: `Which person is ${name} named after?`, answer: text(who), why, link: about,
      wrong: (random) => three([...named.map((f) => f.stands.who).filter((w) => w && w !== who), ...named.filter((f) => PEOPLE.includes(f.id)).map((f) => f.name)], random).map(text) });
    if (number) add('number', 'count', { ask: `What do the ${form.moves} movements of ${name} stand for?`, answer: text(number), why: `ITF teaches that the ${form.moves} movements of ${form.name} stand for ${numberOf}.`, link: about,
      // Only three patterns have such a number, too few for four answers. Turned around, it works. Do-San and Joong-Gun never stand together here: a life and an age are too close.
      choose: { ask: `In which pattern does the number of movements stand for ${numberOf}?`, answer: text(form.name) },
      wrong: (random) => three(named.filter((f) => !(LIVES.includes(f.id) && LIVES.includes(form.id))), random).map((f) => text(f.name)) });
  }
  // The name of Keumgang is that of a mountain, and so is its line: one gives the other away.
  if (form.line) add('line', 'meaning', { ask: `What does the line on the floor of ${name} look like?`, answer: text(form.line.is), why: form.line.why, link: about, wrong: (random) => three(others.filter((f) => f.line), random).map((f) => text(f.line.is)) });
  // The first pattern is learned as a white belt or with the first stripe, so it isn't asked. The belt right beside the usual one is never a wrong answer: schools differ by one.
  if (form.belt && place) add('belt', 'belt', { ask: `What is the typical belt for ${name}?`, answer: text(form.belt), why: `${form.name} is usually learned with this belt: ${lower(form.belt)}. Schools can differ.`, link: lesson,
    wrong: (random) => three(others.filter((f) => Math.abs(all.indexOf(f) - place) > 1), random).map((f) => text(f.belt)) });
  if (form.test) add('test', 'test', { ask: `Which form is always part of the Kukkiwon’s test for the ${form.test.name}?`, answer: text(name), why: `The Kukkiwon’s test for the ${form.test.name} always has ${form.name}. Another form is drawn.`,
    link: { href: `/form-draw.html?list=${form.test.list}`, text: 'See what is drawn for this test' }, wrong: (random) => three(others.filter((f) => f.stands), random).map((f) => text(shortName(f))) });
  for (const [kind, end] of [['first', form.first], ['last', form.last]]) {
    if (!end) continue;
    const t = called(end.name), ask = `What is the ${kind} technique of ${name}?`;
    /* With both names the right answer would often be the longest of the four, so there the style's own name stands alone. */
    add(kind, kind, { ask, answer: english(t), why: `${t.lesson ? `The lessons here call it “${t.lesson}”` : 'In the lesson'}: “${end.line}”`, link: pose(end.n),
      choose: t.lesson && { ask: `${ask} Choose its ITF name.`, answer: text(t.english), full: english(t) }, wrong: (random) => apartNames(end, form.org, called, random).map((w) => text(w.english)) });
  }
  if (form.kihap) {
    const on = form.kihap.map((k) => k.movement), many = on.length > 1, say = (list) => text(`Movement${many ? 's' : ''} ${listed(list)}`);
    add('kihap', 'kihap', { ask: `On which movement${many ? 's' : ''} of ${name} do you shout the kihap?`, answer: say(on), why: `The kihap comes with ${listed(form.kihap.map((k) => `the ${lower(k.name)} of movement ${k.movement}`))}.`,
      link: pose(form.kihap[0].pose), wrong: (random) => otherPlaces(on, form.moves, random).map(say) });
  }
  return out;
}
/** Whoever counts every technique of this form comes to another number (the lesson tells it), so that is never a wrong answer. */
const ALSO_COUNTED = { 'taegeuk-1': 20 };
/* The signs of these forms stand for things too close to each other (light, water), or their names are written almost the same (Geon and Gon). */
const SIGNS_ALIKE = [['taegeuk-1', 'taegeuk-3'], ['taegeuk-2', 'taegeuk-6'], ['taegeuk-1', 'taegeuk-8']];
const PEOPLE = ['dan-gun', 'won-hyo'], LIVES = ['do-san', 'joong-gun'];
/** Three names that are clearly not the technique, and where possible not almost the same as each other either: two of a kind would stand out. */
function apartNames({ name: right, wrong }, org, called, random) {
  const mixed = shuffle(wrong.filter((name) => !tooClose(called(name), called(right))), random), out = [];
  for (const name of mixed) if (out.length < 3 && !out.some((n) => clash(n, name, org))) out.push(name);
  return [...out, ...mixed.filter((name) => !out.includes(name))].slice(0, 3).map(called);
}
/** Three other places for a shout: as many movements as in the right answer, none of them used twice or right beside a true one. */
function otherPlaces(on, moves, random) {
  const free = shuffle(Array.from({ length: moves - 1 }, (_, i) => i + 2).filter((n) => on.every((k) => Math.abs(k - n) > 1)), random);
  return [0, 1, 2].map((i) => free.slice(i * on.length, (i + 1) * on.length).sort((a, b) => a - b));
}

/* ── the words, and what is asked of everybody ── */
/** Where the lessons have another word for it, the word list says so in a note. (Its Korean letters stay in the word list.) */
const noted = (t) => (t.note && t.lesson ? ` ${t.note.text.replace(/ \([\p{Script=Hangul}\s]+\)/gu, '')}` : '');
function ofWords(groups, every, org, levels) {
  const out = [], times = new Map();
  const heard = groups.flatMap((g) => g.terms), again = new Set(heard.map((t) => t.lesson).filter(Boolean));   // the lessons' name of one word can be the name of another
  for (const t of heard) times.set(t.english, (times.get(t.english) || 0) + 1);
  /* A group with only a few words so far takes its wrong answers from its later words and, if that is not enough, from the group nearest to it, not from numbers and commands. */
  const words = (id) => every.find((g) => g.id === id)?.terms || [], enough = (terms) => terms.length >= 6;
  const beside = (g) => (enough(g.terms) ? g.terms : enough(words(g.id)) ? words(g.id) : [...words(g.id), ...words(NEAREST[g.id])]);
  for (const group of groups) for (const t of group.terms) {
    const near = [{ terms: beside(group) }, ...groups.filter((g) => g !== group)];
    const link = { href: `/glossary.html?org=${org}#${t.id}`, text: 'Read it in the word list' }, q = { kind: 'word', heading: group.title, say: [t, t.alias].filter((x) => x?.hangul).map(spoken), topic: `word:${t.id}`, level: levels[t.id], link, late: figured(t) ? t.hangul : undefined };
    // “Chung” is a word that the referee says in a match, and no command: nobody does anything at it.
    const command = group.id === 'commands' && !NO_COMMAND.includes(t.id), match = NO_COMMAND.includes(t.id);
    const why = `${t.term} means “${t.english}.”${t.lesson ? ` In the lessons: “${t.lesson}.”` : ''}${t.plain ? ` ${t.plain}` : ''}${noted(t)}`, whole = [why, alsoCalled(t)].filter(Boolean).join(' '), others = (show) => (random) => choicesFor(t, near, random).filter((c) => c !== t).map(show);
    out.push({ ...q, id: `word:${t.id}:en`, ask: match ? `In a match, what does “${t.term}” mean?` : command ? `What does the command “${t.term}” mean?` : `What does “${t.term}” mean?`, ko: hangul(t), answer: english(t), why: whole, wrong: others(english) });
    // “One” is both Hana and Il: from English to Korean such a word would have two right answers. So would ITF's “Outside block”: the lessons give that name to its side block.
    if (times.get(t.english) === 1 && !(org === 'itf' && again.has(t.english))) out.push({ ...q, id: `word:${t.id}:ko`, ask: match ? `In a match, which word means “${t.english}”?` : command ? `Which command means “${t.english}”?` : `What is “${t.english}” in Korean?`, answer: names(t), why, choose: { answer: korean(t), full: names(t), why: whole }, wrong: others(korean) });
  }
  return out;
}
/** Words of the group of commands that are none: the two sides, and the penalty. */
const NO_COMMAND = ['chung', 'hong', 'gam-jeom'];
const NEAREST = { 'form-blocks': 'blocks', 'taegeuk-forms': 'training' };
function ofCounting(groups, org) {
  const words = groups.find((g) => g.id === 'counting').terms, link = { href: `/glossary.html?org=${org}#g-counting`, text: 'See the numbers in the word list' }, why = `You count: ${words.map((t) => t.term.toLowerCase()).join(', ')}.`;
  const base = { kind: 'counting', heading: groups.find((g) => g.id === 'counting').title, topic: 'counting', why, link };
  return [{ ...base, id: 'counting:all', ask: 'Count from 1 to 10 in Korean.', say: [{ name: 'all ten', ko: words.map((t) => t.hangul) }], list: words.map(korean), lines: 3 },
    ...words.slice(1).map((t, i) => ({ ...base, id: `counting:${t.id}`, say: [spoken(t)], ask: `You count in Korean. What comes after “${words[i].term}”?`, answer: korean(t), wrong: (random) => three(words.filter((w) => w !== t && w !== words[i]), random).map(korean) }))];
}
function ofItf(data, groups) {
  const tenets = groups.find((g) => g.id === 'tenets').terms, link = { href: '/glossary.html?org=itf#g-tenets', text: 'Read about the five tenets' }, colors = { href: '/belt-test.html#bt-itf-colors', text: 'Read about the belt colors' }, theory = { href: '/belt-test.html#bt-itf-theory', text: 'Read about the student oath' };
  const five = `The five tenets are ${listed(tenets.map((t) => t.english.toLowerCase()))}.`;
  return [
    { id: 'tenets:all', kind: 'tenets', topic: 'tenets', ask: 'Name the five tenets of Taekwon-Do.', list: tenets.map((t) => text(t.english)), lines: 3, why: 'Tenets are the rules for how to behave.', link },
    ...tenets.map((t) => ({ id: `tenets:${t.id}`, kind: 'tenets', topic: 'tenets', ways: ['choose'], ask: 'Which of these is one of the five tenets?', answer: text(t.english), why: five, link, wrong: (random) => three(data.notTenets, random).map(text) })),
    ...tenets.map((t) => ({ id: `tenet:${t.id}`, say: [spoken(t)], kind: 'tenet', topic: 'tenets', ask: `What does the tenet “${t.english.toLowerCase()}” ask of you?`, answer: text(t.plain), why: `In Korean this tenet is called ${t.term}.`, link,
      choose: { ask: `Which tenet asks this of you? ${t.plain}`, answer: text(t.english) }, wrong: (random) => three(tenets.filter((o) => o !== t), random).map((o) => text(o.english)) })),
    { id: 'oath:all', kind: 'oath', topic: 'oath', ask: 'What do students promise in the student oath?', list: data.oath.map(text), lines: 5, why: 'These are not the exact words. Learn those from your school.', link: theory },
    ...data.oath.map((promise, i) => ({ id: `oath:${i}`, kind: 'oath', topic: 'oath', ways: ['choose'], ask: 'Which of these do students promise in the student oath?', answer: text(promise), why: `Students promise ${listed(data.oath.map(lower))}.`, link: theory, wrong: (random) => three(data.notInOath, random).map(text) })),
    ...data.colors.map(({ color, means }) => ({ id: `color:${color.toLowerCase()}`, kind: 'colors', topic: `color:${color}`, ask: `What does the belt color ${color.toLowerCase()} stand for?`, answer: text(means), why: `The ${color.toLowerCase()} belt: “${means}.”`, link: colors,
      wrong: (random) => three(data.colors.filter((c) => c.color !== color), random).map((c) => text(c.means)) })),
  ];
}

/** Every question for a style and a form: the form itself, the forms before it, and the words and facts that a student meets up to there. */
export function questionsFor(data, glossary, org, formId) {
  const all = data.forms.filter((f) => f.org === org), at = all.findIndex((f) => f.id === formId), levels = data.words[org];
  const upTo = (list, level) => list.map((g) => ({ ...g, terms: g.terms.filter((t) => levels[t.id] <= level) })).filter((g) => g.terms.length), every = upTo(groupWords(glossary, org), all.length), groups = upTo(every, at);
  const called = techniqueIn(groupWords(glossary, org).flatMap((g) => g.terms), org), belt = all[at].belt?.toLowerCase() || '';
  const history = data.history.filter((q) => q.org === org && all.findIndex((f) => f.id === q.from) <= at)
    .map((q) => ({ id: `history:${q.id}`, kind: 'history', topic: `history:${q.event}`, ask: q.ask, answer: text(q.answer), why: q.why, link: { href: '/history.html#hi-timeline', text: 'See it in the timeline' }, wrong: (random) => three(q.wrong, random).map(text) }));
  return [...all.slice(0, at + 1).flatMap((f) => ofForm(f, all, called)), ...ofWords(groups, every, org, levels), ...ofCounting(groups, org), ...(org === 'itf' ? ofItf(data, groups) : []), ...history]
    .map((q) => ({ lines: 1, org, ...q, ways: q.ways || (q.wrong ? ['say', 'choose'] : ['say']), group: q.form ? (q.form === formId ? 'own' : 'earlier') : q.kind === 'word' ? 'word' : 'all', own: q.kind === 'colors' ? belt.includes(q.id.slice(6)) : q.level === at }));
}

/** The question as the way of asking needs it. For “choose” it gets its four answers, mixed; `right` is the place of the right one. `late` is Hangul that waits for the answer,
    `full` the answer for the list at the end, where nothing can be given away any more. */
export function askAs(q, way, random = Math.random) {
  if (way !== 'choose') return { id: q.id, ask: q.ask, ko: q.ko, answers: q.list || [q.answer], full: q.list || [q.answer], why: q.why, late: q.late, link: q.link };
  const { ask, answer, why } = { ask: q.ask, answer: q.answer, why: q.why, ...q.choose }, options = shuffle([answer, ...q.wrong(random)], random);
  return { id: q.id, ask, ko: q.ko, answers: [answer], options, right: options.indexOf(answer), full: [q.choose?.full || answer], why, late: q.late, link: q.link };
}

/* How many of a round's ten come from where. What one of them lacks (the first form has none before it) the others fill. An ITF grading asks more that is
   the same for everybody: tenets, oath, colors, history. */
const SHARES = { wt: { own: 4, word: 3, earlier: 2, all: 1 }, itf: { own: 3, word: 3, earlier: 2, all: 2 } };
/* What is asked of everybody, by subject. “Name the five” and “what does this one ask of you” are both about the tenets. */
const subjectOf = (q) => (q.kind === 'tenet' ? 'tenets' : q.kind);
const tally = (list, key) => { const times = new Map(); for (const x of list) times.set(key(x), (times.get(key(x)) || 0) + 1); return (k) => times.get(k) || 0; };
/** A round: first what was not known the last time, then a mix, with what was asked least often first. `asked` has the id of each question of this sitting, as often as it came. */
export function makeRound(questions, { way = 'say', size = ROUND, missed = [], asked = [] } = {}, random = Math.random) {
  const by = new Map(questions.map((q) => [q.id, q])), before = asked.map((id) => by.get(id)).filter(Boolean);
  /* A word that was asked in one direction waits until the others had their turn. */
  const often = tally(before, (q) => q.id), oftenWord = tally(before, (q) => q.topic), turns = (q) => (q.group === 'word' ? oftenWord(q.topic) : often(q.id));
  const pool = shuffle(questions.filter((q) => q.ways.includes(way)), random).sort((a, b) => turns(a) - turns(b) || often(a.id) - often(b.id)), chosen = [], topics = new Set();
  const free = (q) => !topics.has(q.topic), take = (q) => { chosen.push(q); topics.add(q.topic); }, again = new Set(missed);
  for (const q of pool) if (again.has(q.id) && chosen.length < size && free(q)) take(q);
  const first = chosen.length;
  for (const [group, most] of Object.entries(SHARES[questions[0].org])) {
    const from = pool.filter((q) => q.group === group), places = Math.round(most * size / ROUND), here = (test = () => true) => chosen.filter((q) => q.group === group && test(q)).length;
    const room = (q) => chosen.length < size && here() < places && free(q);
    if (group === 'word') {
      /* New words of the student's own level first, but not in every place: a form can bring only three, and a test asks the earlier ones too. */
      const isNew = (q) => q.own && !turns(q);
      for (const q of from) if (isNew(q) && here((c) => c.own) < Math.round(places * 2 / 3) && room(q)) take(q);
      for (const q of [...from.filter((x) => !isNew(x)), ...from]) if (room(q)) take(q);
    } else if (group === 'all') {
      /* One subject after the other, the one that came least often first, so that the ten questions about counting don't crowd out the tenets. A long sheet always has those. */
      const had = tally([...before, ...chosen], subjectOf), hadKind = tally(before, (q) => q.kind);
      const subjects = shuffle([...new Set(from.map(subjectOf))], random).sort((a, b) => (places >= 4 && (b === 'tenets') - (a === 'tenets')) || had(a) - had(b));
      const listOf = (subject) => { const kinds = shuffle([...new Set(from.filter((q) => subjectOf(q) === subject).map((q) => q.kind))], random).sort((a, b) => hadKind(a) - hadKind(b));
        return kinds.flatMap((kind) => from.filter((q) => q.kind === kind).sort((a, b) => often(a.id) - often(b.id) || !!b.own - !!a.own)); };   // the color of the student's own belt before the others
      for (const allowed of [1, 2, 3]) for (const subject of subjects) { const next = listOf(subject).find(room); if (next && here((c) => subjectOf(c) === subject) < allowed) take(next); }
    } else {
      /* One kind after the other, so that a form with many facts doesn't ask for four of a sort. */
      for (const allowed of [1, 2, 3]) for (const q of from) if (here((c) => c.kind === q.kind) < allowed && room(q)) take(q);
    }
  }
  for (const q of [...pool.filter((x) => x.group !== 'all'), ...pool]) if (chosen.length < size && free(q)) take(q);
  return [...chosen.slice(0, first), ...shuffle(chosen.slice(first), random)];
}

/* ── all of them, to read ── */
const HEADINGS = { tenets: 'Tenets and student oath', oath: 'Tenets and student oath', colors: 'Belt colors', history: 'History' };
/** Every question once with its answer, by topic: the form, the forms before it, what is asked of everybody, and the words by their groups. A word stands there
    in one direction, and what works only with four answers to choose from is left out. */
export function allQuestions(questions, forms) {
  const topics = new Map(), asked = questions.filter((q) => q.ways.includes('say') && !(q.kind === 'word' && q.id.endsWith(':ko')) && !(q.kind === 'counting' && q.id !== 'counting:all'));
  const titleOf = (q) => (q.form ? shortName(forms.find((f) => f.id === q.form)) : q.heading || HEADINGS[subjectOf(q)]);
  const place = { own: 0, earlier: 1, all: 2, word: 3 }, order = (q) => (q.kind === 'counting' ? 3 : place[q.group]);
  for (const q of [...asked].sort((a, b) => order(a) - order(b))) topics.set(titleOf(q), [...(topics.get(titleOf(q)) || []), { id: q.id, ask: q.ask, ko: q.ko || q.late, answers: q.list || [q.answer] }]);
  return { total: asked.length, topics: [...topics].map(([title, list]) => ({ title, questions: list })) };
}

/* ── a round under way: plain data, so that the browser's history can keep it ──
   items: { id, known } and, for four answers, { options, right, picked }. The first `total` items are the round; after them come the ones not known. */
const item = (q, way, random) => { const { options, right } = askAs(q, way, random); return options ? { id: q.id, options, right } : { id: q.id }; };
export function startRound(questions, { org, form, way, last = null, only = null }, random = Math.random) {
  const same = last && last.org === org && last.form === form, asked = same ? [...last.asked] : [];
  const chosen = only ? shuffle(questions.filter((q) => only.includes(q.id)), random) : makeRound(questions, { way, missed: same ? missedOf(last) : [], asked }, random);
  return { org, form, way, at: 0, total: chosen.length, items: chosen.map((q) => item(q, way, random)), asked: [...asked, ...chosen.map((q) => q.id)] };
}
export const isDone = (round) => round.at >= round.items.length;
/** “Question 3 of 10”; for the ones that come again how many are left, because that number can grow. */
export function placeOf({ at, total, items }) {
  const left = items.length - at;
  return at < total ? `Question ${at + 1} of ${total}` : `Again: ${left} ${left === 1 ? 'question' : 'questions'} left`;
}
/** Marks the question that stands there. One that was not known comes again at the end, with its answers in another order. */
export function mark(round, question, known, random = Math.random) {
  const here = round.items[round.at]; if (here.known !== undefined) return;
  here.known = known;
  if (!known) round.items.push(item(question, round.way, random));
}
/** What counts is the first time a question came. */
export const answered = (round) => round.items.slice(0, round.total).filter((i) => i.known !== undefined);
export const missedOf = (round) => answered(round).filter((i) => !i.known).map((i) => i.id);
/** A round from the browser's history, if every question of it still is as it was; else null. */
export function keptRound(round, questions) {
  try {
    const byId = new Map(questions.map((q) => [q.id, q]));
    const fits = (i) => { const q = byId.get(i.id); if (!q.ways.includes(round.way)) return false; if (round.way !== 'choose') return true; return i.options.length === 4 && i.options[i.right].text === (q.choose?.answer || q.answer).text; };
    return round.total > 0 && round.total <= round.items.length && round.at >= 0 && round.at <= round.items.length && Array.isArray(round.asked) && round.items.every(fits) ? round : null;
  } catch { return null; }
}

/* ── on paper ── */
/** The same numbers for the same seed, so that a sheet and its answers can be printed again by their number. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** A sheet to write on, with as many answers as questions. */
export function makeSheet(questions, { number, size }) {
  return makeRound(questions, { way: 'say', size }, seeded(number)).map((q) => ({ ...askAs(q, 'say'), lines: q.lines }));
}
export const sheetNumber = (random = Math.random) => 1000 + Math.floor(random() * 9000);
/** An answer in one line: “Naeryeo-makgi, or Arae-makgi (in the lessons)”. */
const oneLine = ({ text: said, or }) => (or ? `${said}, or ${or.text}${or.note}` : said);
export const answerText = (answers) => answers.map(oneLine).join(answers.length > 1 && answers.some((a) => a.text.includes(' ')) ? '; ' : ', ');

/** How far the page has to go so that a text from `from` to `to` (measured in the window) is seen between `top` and `height`. A text that is longer
    than that stands with its beginning at the top. */
export const scrollFor = (from, to, top, height) => Math.min(from - top, Math.max(to - height, 0));
