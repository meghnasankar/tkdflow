/* "Theory questions for your belt test": the questions for every style, form and way (500 rounds each), the sheet for paper, the data they are
   made from, and the real page with its script in the small test DOM. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { installDom, settle } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { KINDS, ROUND, allQuestions, answerText, answered, askAs, isDone, keptRound, makeRound, makeSheet, mark, missedOf, placeOf, questionsFor, seeded, startRound, scrollFor } from '../js/lib/theory.js';
import { clash } from '../js/lib/move-quiz.js';
import { groupWords, tooClose } from '../js/lib/word-practice.js';
import { buildTheory, outputs } from '../scripts/build-theory.mjs';
import { companion } from '../scripts/build-companions.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = JSON.parse(read('data/theory.json')), glossary = JSON.parse(read('data/glossary.json')), facts = JSON.parse(read('data/theory-facts.json')), library = JSON.parse(read('data/forms.json'));
const forms = data.forms, each = (fn) => { for (const form of forms) fn(form, questionsFor(data, glossary, form.org, form.id)); };
const rowsOf = new Map(library.filter((f) => f.lessonUrl).map((f) => [f.id, companion(f).rows]));
const find = (org, form, id) => questionsFor(data, glossary, org, form).find((q) => q.id === id);

/* ---------- the questions ---------- */
test('500 rounds for every style, form and way: ten questions, one right answer, four different ones, no empty text', () => {
  each((form, questions) => {
    const by = new Map(questions.map((q) => [q.id, q])), random = seeded(form.moves * 7 + form.id.length); assert.equal(by.size, questions.length, `${form.id}: every question has its own id`);
    for (const way of ['say', 'choose']) {
      const kinds = new Set();
      for (let n = 0; n < 500; n++) {
        const round = makeRound(questions, { way }, random); assert.equal(round.length, ROUND);
        assert.equal(new Set(round.map((q) => q.topic)).size, ROUND, `${form.id}: no question gives another one away`);
        assert.ok(round.filter((q) => q.group === 'own').length >= 3, `${form.id}: most about the own form`);
        for (const q of round) {
          kinds.add(q.kind); const asked = askAs(q, way, random), all = asked.options || asked.answers;
          assert.ok([asked.ask, asked.why, asked.link.text, ...all.map((a) => a.text)].every((s) => s && s.trim() && !/\bundefined\b|\bnull\b|\bNaN\b|\[object/.test(s)), `${q.id}: ${JSON.stringify(asked)}`);
          if (way === 'say') continue;
          const names = all.map((a) => a.text.toLowerCase()); assert.equal(names.length, 4, q.id); assert.equal(new Set(names).size, 4, `${q.id}: ${names}`);
          assert.equal(all[asked.right], asked.answers[0]); assert.equal(all[asked.right].text, (by.get(q.id).choose?.answer || q.answer).text);
        }
      }
      const place = forms.filter((f) => f.org === form.org).indexOf(form), expected = KINDS[form.org].filter((kind) => questions.some((q) => q.kind === kind && q.ways.includes(way)));
      assert.deepEqual([...kinds].sort(), [...expected].sort(), `${form.id}, ${way}: each kind comes up`);
      if (place === forms.filter((f) => f.org === form.org).length - 1) assert.deepEqual([...kinds].sort(), [...KINDS[form.org]].sort(), `${form.org}: with the last form every kind there is`);
    }
  });
});

test('a wrong answer is clearly wrong: counted again from the lessons, the forms library and the word list', () => {
  const by = new Map(forms.map((f) => [f.id, f])), number = (s) => s.match(/\d+/g).map(Number), random = seeded(11);
  const terms = Object.fromEntries(['wt', 'itf'].map((org) => [org, groupWords(glossary, org).flatMap((g) => g.terms)]));
  each((form, questions) => {
    for (const q of questions.filter((x) => x.ways.includes('choose'))) for (let n = 0; n < 12; n++) {
      const { options, right } = askAs(q, 'choose', random), wrong = options.filter((_, i) => i !== right).map((o) => o.text), good = options[right].text, own = by.get(q.form);
      if (q.kind === 'count') { assert.equal(Number(good), library.find((f) => f.id === q.form).moves); assert.ok(!wrong.includes(good)); if (q.form === 'taegeuk-1') assert.ok(!wrong.includes('20'), 'whoever counts every technique comes to 20'); }
      if (q.kind === 'kihap') {
        const true_ = rowsOf.get(q.form).filter((r) => r.kihap).map((r) => number(r.label)[0]); assert.deepEqual(number(good), true_, q.id);
        for (const w of wrong) { assert.equal(number(w).length, true_.length); assert.ok(number(w).every((m) => m > 1 && m <= own.moves && true_.every((k) => Math.abs(k - m) > 1)), `${q.id}: ${w}`); }
        const every = wrong.flatMap(number); assert.equal(new Set(every).size, every.length);
      }
      if (q.kind === 'first' || q.kind === 'last') for (const w of wrong) assert.ok(!clash(w.toLowerCase(), good.toLowerCase(), form.org), `${q.id}: ${w} beside ${good}`);
      if (q.kind === 'belt') { const gup = (s) => number(s)[0]; for (const w of wrong) assert.ok(Math.abs(gup(w) - gup(good)) > 1, `${q.id}: ${w}`); }
      if (q.kind === 'word') {
        const all = terms[form.org], term = all.find((t) => `word:${t.id}` === q.topic), named = (s) => all.filter((t) => (q.id.endsWith(':ko') ? t.term === s : s === t.english || s === `${t.english} (${t.means || `in the lessons: ${t.lesson}`})`));
        for (const w of wrong) { assert.ok(named(w).length, `${q.id}: ${w}`); assert.ok(named(w).some((t) => !tooClose(t, term)), `${q.id}: ${w}`); }
        if (q.id.endsWith(':ko')) assert.equal(all.filter((t) => data.words[form.org][t.id] !== undefined && t.english === term.english).length, 1, `${q.id}: only one word for it`);
      }
      if (/^sign/.test(q.kind)) { const pairs = [['Heaven and light', 'Fire'], ['Lake', 'Water'], ['Keon', 'Gon'], ['Taegeuk 1', 'Taegeuk 3'], ['Taegeuk 2', 'Taegeuk 6'], ['Taegeuk 1', 'Taegeuk 8']]; for (const w of wrong) for (const pair of pairs) assert.ok(!(pair.some((p) => good.startsWith(p)) && pair.some((p) => w.startsWith(p))) || good === w, `${q.id}: ${w} beside ${good}`); }
      if (q.kind === 'tenets') { const real = terms.itf.filter((t) => glossary.groups.find((g) => g.id === 'tenets').words.includes(t.id)).map((t) => t.english); assert.ok(real.includes(good)); assert.ok(wrong.every((w) => !real.includes(w))); }
      if (q.kind === 'number') assert.ok(!(['Do-San', 'Joong-Gun'].includes(good) && wrong.some((w) => ['Do-San', 'Joong-Gun'].includes(w))), 'a whole life and an age are too close');
    }
  });
});

test('every link leads to a place that exists', () => {
  const seen = new Set(), pages = new Map(), page = (file) => { if (!pages.has(file)) pages.set(file, read(file)); return pages.get(file); };
  each((form, questions) => { for (const q of questions) seen.add(q.link.href); });
  assert.ok(seen.size > 150);
  for (const href of seen) {
    const [, file, query, anchor] = href.match(/^\/([\w-]+\.html)(\?[^#]*)?(?:#(.+))?$/) || assert.fail(href);
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), href);
    if (anchor) assert.ok(page(file).includes(`id="${anchor}"`), href);
    if (query?.startsWith('?pose=')) assert.ok(Number(query.slice(6)) <= rowsOf.get(file.replace('.html', '')).length, href);
    if (query?.startsWith('?list=')) assert.ok(read('data/form-draws.json').includes(`"${query.slice(6)}"`), href);
  }
});

test('the words fit the level: nobody is asked a word of a later form, and an ITF student no word that only the Kukkiwon has', () => {
  const ids = (org, form) => questionsFor(data, glossary, org, form).filter((q) => q.kind === 'word').map((q) => q.topic.slice(5));
  assert.ok(ids('itf', 'chon-ji').includes('hana') && !ids('itf', 'chon-ji').includes('sonkal-taerigi') && ids('itf', 'dan-gun').includes('sonkal-taerigi'));
  assert.ok(!ids('itf', 'joong-gun').includes('poomsae') && !ids('wt', 'jitae').includes('ye-ui'));
  assert.ok(!ids('wt', 'taegeuk-1').includes('hwangso-makgi') && ids('wt', 'jitae').includes('hwangso-makgi'));
  for (const org of ['wt', 'itf']) { const all = forms.filter((f) => f.org === org); all.slice(1).forEach((f, i) => { const now = new Set(ids(org, f.id)); assert.ok(ids(org, all[i].id).every((id) => now.has(id)), `${f.id} has the words of ${all[i].id}`); }); }
  assert.equal(questionsFor(data, glossary, 'itf', 'chon-ji').some((q) => q.kind === 'belt'), false, 'the first pattern has no one belt');
});

test('in ITF the first and the last technique have their ITF names, and never the name of another ITF technique', () => {
  const terms = groupWords(glossary, 'itf').flatMap((g) => g.terms), same = (a, b) => a.toLowerCase().replace(/[ -]/g, '') === b.toLowerCase().replace(/[ -]/g, ''), random = seeded(17); let renamed = 0;
  for (const form of forms.filter((f) => f.org === 'itf')) for (const kind of ['first', 'last']) {
    const q = find('itf', form.id, `${form.id}:${kind}`); if (!q) continue;
    const inLesson = form[kind].name, term = terms.find((t) => t.lesson && same(t.lesson, inLesson)); if (term) renamed += 1;
    assert.equal(q.answer.text, term ? `${term.english} (in the lessons: ${term.lesson})` : q.answer.text.split(' (')[0], q.id); assert.ok(same(term?.english || inLesson, q.answer.text.split(' (')[0]), `${q.id}: ${q.answer.text}`);
    for (let n = 0; n < 60; n++) {
      const { ask, options, right, why } = askAs(q, 'choose', random), all = options.map((o) => o.text);
      assert.ok(all.every((name) => !name.includes('(')), `${q.id}: no answer stands out by a second name`); assert.equal(ask.includes('ITF name'), !!term); if (term) assert.ok(why.includes(`“${term.lesson}”`), why);
      // Every name shown that is the lessons' name of one ITF technique must not be another one's own: “Outside block” is Yop Makgi in the lessons, but Bakat Makgi in ITF.
      for (const name of all) assert.ok(!terms.some((t) => t.lesson && same(t.lesson, name) && !same(t.english, name)), `${q.id}: ${name}`);
      const good = terms.find((t) => same(t.english, all[right])); for (const name of all.filter((_, i) => i !== right)) { const other = terms.find((t) => same(t.english, name)); if (good && other) assert.ok(!tooClose(good, other), `${q.id}: ${name} beside ${all[right]}`); }
    }
  }
  assert.ok(renamed >= 3);
});

test('Hangul with a figure in it (2보맞서기) waits for the answer', () => {
  const random = seeded(23), figured = glossary.terms.filter((t) => t.org === 'itf' && /\d/.test(t.hangul)); assert.equal(figured.length, 3); let seen = 0;
  each((form, questions) => { for (const q of questions.filter((x) => x.kind === 'word')) for (const way of ['say', 'choose']) for (let n = 0; n < 4; n++) {
    const asked = askAs(q, way, random), term = figured.find((t) => q.topic === `word:${t.id}`);
    assert.doesNotMatch([asked.ko, ...(asked.options || []).map((o) => o.ko)].join(' '), /\d/, `${form.id} ${q.id}`); assert.equal(asked.late, term?.hangul, q.id); if (term) seen += 1;
  } });
  assert.ok(seen > 0); for (let number = 1000; number < 1300; number++) for (const q of makeSheet(questionsFor(data, glossary, 'itf', 'joong-gun'), { number, size: 20 })) assert.doesNotMatch(q.ko || '', /\d/);
});

test('the wrong answers for a word are from its group or the one nearest to it, however few words the level has', () => {
  const near = { 'form-blocks': 'blocks', 'taegeuk-forms': 'training' }, random = seeded(29);
  each((form, questions) => {
    const groups = groupWords(glossary, form.org), groupsOf = (name, isKorean) => groups.filter((g) => g.terms.some((t) => (isKorean ? t.term === name : name === t.english || name === `${t.english} (${t.means || `in the lessons: ${t.lesson}`})`))).map((g) => g.id);
    for (const q of questions.filter((x) => x.kind === 'word')) {
      const own = groups.find((g) => g.terms.some((t) => `word:${t.id}` === q.topic)).id;
      for (let n = 0; n < 4; n++) for (const { text } of askAs(q, 'choose', random).options) assert.ok(groupsOf(text, q.id.endsWith(':ko')).some((id) => id === own || id === near[own]) || (/geumgang/i.test(text) && /geumgang/.test(q.id)), `${form.id} ${q.id}: ${text}`);
    }
  });
});

test('some answers in full, as a grading sheet has them', () => {
  const is = (org, form, id, ask, answer) => { const q = find(org, form, id), a = askAs(q, 'say'); assert.equal(a.ask, ask); assert.equal(answerText(a.answers), answer); };
  is('itf', 'do-san', 'do-san:count', 'How many movements does Do-San have?', '24');
  is('itf', 'do-san', 'do-san:person', 'Which person is Do-San named after?', 'Ahn Chang-Ho');
  is('itf', 'do-san', 'do-san:number', 'What do the 24 movements of Do-San stand for?', 'His whole life');
  is('itf', 'do-san', 'do-san:belt', 'What is the typical belt for Do-San?', 'Yellow with a green stripe (7th gup)');
  is('itf', 'chon-ji', 'tenets:all', 'Name the five tenets of Taekwon-Do.', 'Courtesy; Integrity; Perseverance; Self-control; Indomitable spirit');
  is('wt', 'koryo', 'koryo:kihap', 'On which movements of Koryo do you shout the kihap?', 'Movements 11 and 30');
  is('wt', 'koryo', 'koryo:test', 'Which form is always part of the Kukkiwon’s test for the 2nd poom or dan?', 'Koryo');
  is('wt', 'koryo', 'koryo:meaning', 'What does the name Koryo stand for?', 'The Goryeo Kingdom');
  is('wt', 'keumgang', 'keumgang:line', 'What does the line on the floor of Keumgang look like?', 'The character for “mountain”');
  is('itf', 'do-san', 'do-san:first', 'What is the first technique of Do-San?', 'Side block (in the lessons: Outside block)');
  is('itf', 'dan-gun', 'dan-gun:first', 'What is the first technique of Dan-Gun?', 'Guarding block (in the lessons: Knifehand block)');
  is('itf', 'yul-gok', 'yul-gok:last', 'What is the last technique of Yul-Gok?', 'Double forearm block (in the lessons: Assisted block)');
  is('wt', 'taegeuk-3', 'taegeuk-3:sign', 'What does the sign of Taegeuk 3 (Sam Jang) stand for?', 'Fire');
  is('wt', 'taegeuk-1', 'counting:all', 'Count from 1 to 10 in Korean.', 'Hana, Dul, Set, Net, Daseot, Yeoseot, Ilgop, Yeodeol, Ahop, Yeol');
});

test('another Korean name for the same technique is right too: on the screen, in the explanation and on paper', () => {
  const both = 'Naeryeo-makgi, or Arae-makgi (in the lessons)', q = find('wt', 'taegeuk-1', 'word:naeryeo-makgi:ko'), said = askAs(q, 'say'), chosen = askAs(q, 'choose');
  assert.deepEqual([answerText(said.answers), answerText(said.full), answerText(chosen.full)], [both, both, both]);
  assert.deepEqual(said.answers[0].or, { text: 'Arae-makgi', ko: '아래막기', note: ' (in the lessons)' });
  // Among four answers a longer one would give itself away: each has one name, and the other one comes with the explanation.
  assert.equal(chosen.options[chosen.right].text, 'Naeryeo-makgi'); assert.ok(chosen.options.every((o) => !o.or));
  assert.match(chosen.why, /Also called Arae-makgi, the name in the lessons\.$/); assert.doesNotMatch(said.why, /Also called/, 'the answer has just said it');
  assert.match(askAs(find('wt', 'taegeuk-1', 'word:naeryeo-makgi:en'), 'say').why, /Also called Arae-makgi, the name in the lessons\.$/);
  assert.equal(answerText(askAs(find('wt', 'taegeuk-1', 'word:an-makgi:ko'), 'say').answers), 'An-makgi, or Momtong-makgi');
  assert.equal(answerText(askAs(find('wt', 'koryo', 'word:ageumson-ap-chigi:ko'), 'say').answers), 'Ageumson-ap-chigi, or Kaljaebi (in the lessons)');
});

test('blue, red and the penalty are no commands: they are asked as words of a match', () => {
  const asks = new Map(data.forms.filter((f) => f.org === 'wt').flatMap((f) => questionsFor(data, glossary, 'wt', f.id)).map((q) => [q.id, q.ask]));
  for (const [id, term, english] of [['chung', 'Chung', 'Blue'], ['hong', 'Hong', 'Red'], ['gam-jeom', 'Gam-jeom', 'Penalty']]) {
    assert.equal(asks.get(`word:${id}:en`), `In a match, what does “${term}” mean?`); assert.equal(asks.get(`word:${id}:ko`), `In a match, which word means “${english}”?`);
  }
  assert.equal(asks.get('word:kal-yeo:en'), 'What does the command “Kal-yeo” mean?');
});

test('a command is asked as a command, and no name that means two words is asked from English', () => {
  assert.equal(find('wt', 'taegeuk-1', 'word:ba-ro:ko').ask, 'Which command means “Return”?'); assert.equal(find('wt', 'taegeuk-1', 'word:ba-ro:en').ask, 'What does the command “Ba-ro” mean?');
  // The lessons call ITF's side block an outside block, and ITF has another block of that name.
  assert.equal(find('itf', 'do-san', 'word:bakkat-makgi:ko'), undefined); assert.ok(find('itf', 'do-san', 'word:bakkat-makgi:en')); assert.ok(find('itf', 'do-san', 'word:yop-makgi:ko'));
});

/* ---------- where the facts come from ---------- */
test('the facts are made from the site: a corrected one corrects the question', () => {
  for (const [file, next] of outputs()) assert.equal(read(file), next, `${file} is stale (run: npm run sync)`);
  const built = buildTheory(); assert.deepEqual(JSON.parse(JSON.stringify(built)), data);
  assert.ok(library.filter((f) => f.lessonUrl && f.category !== 'ata').every((f) => forms.some((x) => x.id === f.id)), 'every WT and ITF lesson');
  const changed = JSON.parse(JSON.stringify(data)); changed.forms.find((f) => f.id === 'do-san').moves = 25;
  assert.equal(askAs(questionsFor(changed, glossary, 'itf', 'do-san').find((q) => q.id === 'do-san:count'), 'say').answers[0].text, '25');
  assert.deepEqual(data.colors.map((c) => c.color), ['White', 'Yellow', 'Green', 'Blue', 'Red', 'Black']); assert.equal(data.oath.length, 5);
});

test('the short answers about names and numbers say the same as the longer texts', () => {
  const notes = JSON.parse(read('data/form-notes.json')).forms;
  for (const f of library.filter((x) => x.lessonUrl && notes[x.id].asked)) {
    const { asked, text } = notes[f.id], long = `${f.description} ${text}`; assert.ok(asked.stands, f.id);
    if (asked.who) assert.ok(long.includes(asked.who), f.id);
    assert.equal(!!asked.number, /movements stand for/.test(text), `${f.id}: a meaning of the number only where the text has one`); assert.equal(!!asked.number, !!asked.numberOf);
    if (asked.line) assert.ok(asked.line.match(/[a-z]{4,}/gi).filter((w) => !['character'].includes(w)).every((w) => notes[f.id].line.text.includes(w)), `${f.id}: ${asked.line}`);
    const words = asked.stands.toLowerCase().match(/[a-z]{5,}|\d{4}/g).filter((w) => !['worked'].includes(w)); for (const w of words) assert.ok(long.toLowerCase().includes(w), `${f.id}: “${w}” is in the text`);
  }
});

test('what stands only in the facts file has its sources, and its wrong answers are on no list of right ones', () => {
  assert.ok(facts.listed.length >= 3); for (const s of facts.listed) { assert.match(s.url, /^https:\/\//); assert.ok(s.title && s.where); }
  const page = read('theory.html'); for (const s of facts.listed) assert.ok(page.includes(`href="${s.url}"`), s.url);
  const belts = read('belt-test.html'); for (const w of facts.notInOath) assert.ok(!belts.includes(w.slice(3)) && !data.oath.includes(w), w);
  for (const w of facts.notTenets) assert.ok(!glossary.terms.some((t) => t.org === 'itf' && (t.english === w || t.plain?.toLowerCase().includes(w.toLowerCase()) && glossary.groups.find((g) => g.id === 'tenets').words.includes(t.id))), w);
  for (const q of data.history) { assert.ok(read('history.html').includes(q.answer), q.answer); assert.equal(q.wrong.length >= 3 && !q.wrong.includes(q.answer), true); }
});

/* ---------- a round ---------- */
test('a new round starts with what was not known, then asks what has not been asked yet', () => {
  const questions = questionsFor(data, glossary, 'itf', 'do-san'), random = seeded(5), base = { org: 'itf', form: 'do-san', way: 'choose' };
  for (let n = 0; n < 60; n++) {
    const round = startRound(questions, base, random), by = new Map(questions.map((q) => [q.id, q]));
    for (let i = 0; !isDone(round) && i < 40; i++) { const q = by.get(round.items[round.at].id); mark(round, q, i >= 10 || i % 3 !== 0, random); round.at += 1; }
    const missed = missedOf(round); assert.equal(missed.length, 4); assert.equal(answered(round).length, 10); assert.equal(round.items.length, 14, 'each comes again once');
    const next = startRound(questions, { ...base, last: round }, random); assert.deepEqual(next.items.slice(0, 4).map((i) => i.id).sort(), [...missed].sort());
    assert.ok(next.items.slice(4).filter((i) => round.asked.includes(i.id)).length <= 2, 'the rest is new'); assert.equal(next.items.length, 10);
    const only = startRound(questions, { ...base, last: round, only: missed }, random); assert.deepEqual(only.items.map((i) => i.id).sort(), [...missed].sort()); assert.equal(placeOf(only), 'Question 1 of 4');
    const other = startRound(questionsFor(data, glossary, 'itf', 'dan-gun'), { ...base, form: 'dan-gun', last: round }, random); assert.equal(other.items.length, 10);
  }
});

/** What one student is asked in so many rounds after each other, everything known. */
function sitting(org, form, rounds, random) {
  const questions = questionsFor(data, glossary, org, form), by = new Map(questions.map((q) => [q.id, q])), out = []; let last = null;
  for (let n = 0; n < rounds; n++) { last = startRound(questions, { org, form, way: 'say', last }, random); for (const i of last.items) i.known = true; last.at = last.items.length; out.push(last.items.map((i) => by.get(i.id))); }
  return out;
}
test('words of earlier levels come up too: 20 rounds have many different words, the new ones first and not in every place', () => {
  const random = seeded(31);
  for (const form of forms) for (let n = 0; n < 3; n++) {
    const rounds = sitting(form.org, form.id, 20, random), words = rounds.map((r) => r.filter((q) => q.kind === 'word')), place = forms.filter((f) => f.org === form.org).indexOf(form);
    assert.ok(new Set(words.flat().map((q) => q.topic)).size >= 45, `${form.id}: ${new Set(words.flat().map((q) => q.topic)).size} words`);
    if (!place || !questionsFor(data, glossary, form.org, form.id).some((q) => q.kind === 'word' && q.own)) continue;   // Taegeuk 2 brings no new word
    assert.ok(new Set(words.flat().filter((q) => !q.own).map((q) => q.topic)).size >= 25, `${form.id}: words of earlier levels`); assert.ok(words[0].some((q) => q.own), `${form.id}: a new word in the first round`);
    assert.ok(words[0].some((q) => !q.own), `${form.id}: and an earlier one`);
  }
});

test('ITF: tenets, oath, colors, history and counting take turns, and a sheet of 20 always asks about the tenets', () => {
  const random = seeded(37), subject = (q) => (q.kind === 'tenet' ? 'tenets' : q.kind);
  for (const form of forms.filter((f) => f.org === 'itf')) {
    for (let n = 0; n < 10; n++) {
      const rounds = sitting('itf', form.id, 8, random), all = (some) => some.flat().filter((q) => q.group === 'all');
      for (const r of rounds) assert.ok(all([r]).length >= 2, form.id); assert.equal(new Set(all(rounds.slice(0, 3)).map(subject)).size, 5, `${form.id}: each within three rounds`);
      assert.ok(rounds.flat().some((q) => q.id === 'tenets:all'), `${form.id}: the five tenets`);
      const belts = form.belt.toLowerCase(), color = all(rounds).find((q) => q.kind === 'colors'); assert.ok(belts.includes(color.id.slice(6)), `${form.id}: the color of the own belt first, not ${color.id}`);
    }
    for (let number = 1000; number < 1200; number++) assert.ok(makeSheet(questionsFor(data, glossary, 'itf', form.id), { number, size: 20 }).some((q) => /^tenet/.test(q.id)), `${form.id}, sheet ${number}`);
  }
});

test('only a round that still makes sense is taken from the history', () => {
  const questions = questionsFor(data, glossary, 'wt', 'koryo'), round = startRound(questions, { org: 'wt', form: 'koryo', way: 'choose' }, seeded(3)), copy = () => JSON.parse(JSON.stringify(round));
  assert.ok(keptRound(copy(), questions));
  const spoiled = [(r) => { r.items[0].id = 'gone'; }, (r) => { r.items[1].options.pop(); }, (r) => { r.items[2].options[r.items[2].right].text = 'Old answer'; }, (r) => { r.at = 99; }, (r) => { delete r.items; }, (r) => { r.asked = 1; }];
  for (const spoil of spoiled) { const r = copy(); spoil(r); assert.equal(keptRound(r, questions), null, String(spoil)); }
  assert.equal(keptRound(null, questions), null);
});

/* ---------- on paper ---------- */
test('a sheet has as many answers as questions, and its number brings the same sheet again', () => {
  each((form, questions) => {
    for (const size of [10, 20]) for (let number = 1000; number < 1040; number++) {
      const sheet = makeSheet(questions, { number, size }); assert.equal(sheet.length, size, form.id); assert.equal(new Set(sheet.map((q) => q.id)).size, size);
      for (const q of sheet) { assert.ok(q.ask && q.lines >= 1 && answerText(q.answers).trim(), q.id); assert.equal(q.options, undefined); }
      if (number < 1005) assert.deepEqual(makeSheet(questions, { number, size }), sheet);
    }
  });
  assert.notDeepEqual(makeSheet(questionsFor(data, glossary, 'itf', 'do-san'), { number: 1, size: 10 }), makeSheet(questionsFor(data, glossary, 'itf', 'do-san'), { number: 2, size: 10 }));
});

test('all questions of a belt to read: each one once with its answer, by topic, and nothing left out', () => {
  each((form, questions) => {
    const { total, topics } = allQuestions(questions, forms), rows = topics.flatMap((t) => t.questions), ids = rows.map((q) => q.id), org = groupWords(glossary, form.org);
    assert.equal(rows.length, total); assert.equal(new Set(ids).size, total, form.id); assert.equal(new Set(topics.map((t) => t.title)).size, topics.length);
    assert.equal(topics[0].questions.every((q) => q.id.startsWith(`${form.id}:`)), true, `${form.id}: the own form comes first`);
    assert.ok(topics.every((t) => t.title && t.questions.length) && rows.every((q) => q.ask && q.answers.length && q.answers.every((a) => a.text)), form.id);
    for (const q of questions.filter((x) => x.ways.includes('say'))) assert.ok(ids.includes(q.id) || (q.kind === 'word' && ids.includes(q.id.replace(/:ko$/, ':en'))) || (q.kind === 'counting' && ids.includes('counting:all')), `${form.id}: ${q.id}`);
    for (const t of topics) for (const q of t.questions.filter((x) => x.id.startsWith('word:'))) assert.ok(org.find((g) => g.title === t.title).terms.some((w) => `word:${w.id}:en` === q.id), `${q.id} stands under its own heading`);
  });
  const itf = allQuestions(questionsFor(data, glossary, 'itf', 'chon-ji'), forms).topics;
  for (const title of ['Chon-Ji', 'Tenets and student oath', 'Belt colors', 'History', 'Counting to ten']) assert.ok(itf.some((t) => t.title === title), title);
  assert.ok(itf.flatMap((t) => t.questions).some((q) => /\d/.test(q.ko || '')), 'Hangul with a figure in it is shown: here it gives nothing away');
});

/* ---------- the page ---------- */
const html = read('theory.html'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7); let run = 0;
async function open(t, query = '', { state = null, style = '', lost = false, refused = false } = {}) {
  const env = installDom({ url: `https://tkdflow.com/theory.html${query}`, fetch: async (url) => (lost ? new Response('', { status: 404 }) : new Response(read(String(url).replace('https://tkdflow.com', '').slice(1)))) });
  const saved = ['history', 'scrollTo', 'scrollBy', 'innerHeight', 'print', 'getComputedStyle', 'localStorage'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  t.after(() => { env.restore(); for (const [name, d] of saved) if (d) Object.defineProperty(globalThis, name, d); else delete globalThis[name]; });
  put('scrollTo', () => {}); put('scrollBy', () => {}); put('getComputedStyle', () => ({ display: 'flex' })); put('innerHeight', 700);
  const steps = [state], urls = [`/theory.html${query}`]; let place = 0; env.printed = 0; env.win.print = () => { env.printed += 1; }; env.win.innerHeight = 700;
  const copy = (s) => JSON.parse(JSON.stringify(s));
  put('history', { get state() { return steps[place]; }, pushState(s, _, u = urls[place]) { steps.splice(place + 1); urls.splice(place + 1); steps.push(copy(s)); urls.push(u); place += 1; }, replaceState(s, _, u = urls[place]) { steps[place] = copy(s); urls[place] = u; }, back() { place -= 1; env.win.dispatchEvent(env.event('popstate', { state: steps[place] })); } });
  const writes = []; const store = { getItem: (k) => (k === 'tkdflow.wordStyle.v1' ? style || null : null), setItem: (k, v) => writes.push([k, v]), removeItem() {} };
  for (const target of [globalThis, env.win]) Object.defineProperty(target, 'localStorage', { configurable: true, get() { if (refused) throw new Error('refused'); return store; } });
  parseInto(env.doc, env.doc.body, main);
  const radios = env.doc.querySelectorAll('input'), on = { 'th-org': null, 'th-way': radios.find((r) => r.id === 'th-way-say') };   // one of a pair at a time, as a browser keeps it
  for (const radio of radios) Object.defineProperty(radio, 'checked', { configurable: true, get: () => on[radio.getAttribute('name')] === radio, set(v) { if (v) on[radio.getAttribute('name')] = radio; } });
  await import(`../js/pages/theory.js?run=${++run}`); await settle(20);
  const $ = (id) => env.doc.getElementById(id), text = (id) => $(id).textContent;
  const all = (id) => $(id).querySelectorAll('button');
  return Object.assign(env, { $, text, writes, steps, url: () => urls[place], state: () => steps[place], back: () => globalThis.history.back(), choices: () => all('th-answers'), actions: () => all('th-after'),
    choose(id) { $(id).checked = true; $(id).dispatchEvent(env.event('change', { bubbles: true })); }, select(id, v) { $(id).value = v; $(id).dispatchEvent(env.event('change', { bubbles: true })); },
    start() { $('th-setup').dispatchEvent(env.event('submit', { bubbles: true, cancelable: true })); }, key(key, target = env.doc.body, more = {}) { target.dispatchEvent(env.event('keydown', { bubbles: true, key, target, ...more })); },
    right: () => { const r = steps[place].theory, i = r.items[r.at]; return i.right; } });
}

test('page: the address chooses style and form, else the style of the word pages; without either only the style is asked', async (t) => {
  let p = await open(t, '?org=itf&form=do-san'); assert.ok(p.$('th-wait').hidden && !p.$('th-setup').hidden && !p.$('th-rest').hidden); assert.equal(p.$('th-form').value, 'do-san'); assert.ok(p.$('th-org-itf').checked);
  assert.deepEqual(p.writes, [], 'an address is not a choice to remember');
  p.choose('th-org-wt'); assert.equal(p.$('th-form').value, 'taegeuk-1'); assert.equal(p.url(), '/theory.html?org=wt&form=taegeuk-1'); assert.deepEqual(p.writes, [['tkdflow.wordStyle.v1', 'wt']]);
  p.select('th-form', 'koryo'); assert.equal(p.url(), '/theory.html?org=wt&form=koryo');
  p = await open(t, '?form=won-hyo'); assert.equal(p.$('th-form').value, 'won-hyo'); assert.ok(p.$('th-org-itf').checked);
  p = await open(t, '', { style: 'itf' }); assert.equal(p.$('th-form').value, 'chon-ji');
  for (const query of ['', '?org=ata', '?org=constructor&form=<b>', '?form=songahm-1']) { p = await open(t, query, { refused: query !== '' }); assert.ok(p.$('th-rest').hidden && !p.$('th-setup').hidden && !p.$('th-first').hidden, query); p.start(); assert.ok(p.$('th-round').hidden, 'nothing starts without a style'); }
});

test('before a style is chosen, one line says what comes after it: start, or print the questions with answers', () => {
  assert.match(read('theory.html'), /<p id="th-first">Choose the style and the form\. Then you can start, or print the questions with answers\.<\/p>/);
});

test('page: a link to the sheets waits for the style, and then leads to them once', async (t) => {
  const p = await open(t, '#th-print-title'), to = () => p.doc.scrolls.filter((s) => s.element === p.$('th-print-title')).length;
  assert.equal(to(), 0, 'nothing is there yet'); p.choose('th-org-itf'); assert.equal(to(), 1); p.choose('th-org-wt'); assert.equal(to(), 1);
  assert.match(read('practice.html'), /href="\/theory\.html#th-print-title"/);
});

test('page: say it, then look; what was not known comes again and is listed with its link', async (t) => {
  const p = await open(t, '?org=itf&form=do-san'); p.start();
  assert.ok(!p.$('th-round').hidden && p.$('th-room').hidden && p.$('th-about').hidden); assert.equal(p.text('th-place'), 'Question 1 of 10'); assert.equal(p.doc.activeElement, p.$('th-question')); assert.equal(p.actions().length, 0);
  const missed = [];
  for (let i = 0; i < 10; i++) {
    const asked = p.text('th-question').replace(/^Question \d+ of 10\. /, ''); assert.equal(p.choices()[0].textContent, 'Show the answer'); p.choices()[0].click();
    assert.equal(p.doc.activeElement.className, 'th-answer'); assert.deepEqual(p.actions().map((b) => b.textContent), ['I knew it', 'Not yet']); assert.equal(p.$('th-after').querySelectorAll('a').length, 1);
    const not = i === 2 || i === 6; if (not) missed.push(asked); p.actions()[not ? 1 : 0].click();
  }
  assert.equal(p.text('th-place'), 'Again: 2 questions left'); p.choices()[0].click(); p.actions()[1].click(); assert.equal(p.text('th-place'), 'Again: 2 questions left', 'still not known: once more');
  for (let i = 0; i < 2; i++) { p.choices()[0].click(); p.actions()[0].click(); }
  assert.ok(!p.$('th-done').hidden); assert.equal(p.text('th-done-title'), 'You knew 8 of 10'); assert.equal(p.doc.activeElement, p.$('th-done-title'));
  const items = p.$('th-missed').querySelectorAll('li').filter((li) => li.querySelector('.th-was')); assert.deepEqual(items.map((li) => li.children[0].textContent), missed); assert.ok(items.every((li) => li.querySelector('a').getAttribute('href').startsWith('/')));
  p.$('th-again').click(); assert.equal(p.text('th-place'), 'Question 1 of 2'); for (let i = 0; i < 2; i++) { p.choices()[0].click(); p.actions()[0].click(); }
  assert.equal(p.text('th-done-title'), 'You knew 2 of 2'); assert.ok(p.$('th-missed').hidden && p.$('th-again').hidden); p.$('th-new').click(); assert.equal(p.text('th-place'), 'Question 1 of 10');
  assert.deepEqual(p.writes, [], 'nothing is stored');
});

test('page: four answers with the keys 1 to 4, the right one marked by a sign, and a second tap that does nothing', async (t) => {
  const p = await open(t, '?org=wt&form=koryo'); p.choose('th-way-choose'); p.start(); assert.equal(p.choices().length, 4);
  p.key('Enter'); assert.equal(p.actions().length, 0, 'no way on without an answer'); p.key('1', p.doc.body, { ctrlKey: true }); assert.equal(p.actions().length, 0, 'a shortcut of the browser is no answer');
  let right = p.right(); p.key(String(right + 1)); assert.match(p.doc.activeElement.textContent, /^Right\. /); assert.match(p.choices()[right].textContent, /✓ \(right answer\)$/); assert.ok(p.choices().every((b) => b.disabled));
  p.choices()[(right + 1) % 4].dispatchEvent(p.event('click', { bubbles: true })); assert.equal(p.state().theory.items[0].known, true, 'the first answer counts');
  p.key('Enter'); assert.equal(p.text('th-place'), 'Question 2 of 10');
  const wrong = p.choices().find((b, i) => i !== p.right()); wrong.dispatchEvent(p.event('click', { bubbles: true, detail: 1 })); assert.equal(p.actions().length, 0, 'the second tap of a double tap answers nothing');
  await new Promise((done) => setTimeout(done, 420)); right = p.right(); wrong.dispatchEvent(p.event('click', { bubbles: true, detail: 1 }));
  assert.match(p.doc.activeElement.textContent, /^Not this one\. .*comes again\.$/); assert.match(wrong.textContent, /✗ \(your answer\)$/); assert.match(p.choices()[right].textContent, /✓ \(right answer\)$/);
  p.$('th-stop').click(); await new Promise((done) => setTimeout(done, 420)); assert.equal(p.text('th-done-title'), '1 of 2 right');
});

test('page: the Hangul that would give an answer away stands with the explanation, marked as Korean', async (t) => {
  const p = await open(t, '?org=itf&form=won-hyo'); p.choose('th-way-choose'); let seen = 0;
  for (let i = 0; i < 80 && !seen; i++) {
    if (p.$('th-round').hidden) { if (p.$('th-done').hidden) p.start(); else p.$('th-new').click(); }
    const sparring = /Two-step sparring|Ibo Matsogi/.test(p.text('th-question')); if (sparring) assert.doesNotMatch(p.text('th-question') + p.text('th-answers'), /2보/);
    p.key(String(p.right() + 1)); const ko = p.$('th-after').querySelectorAll('.th-ko'); assert.equal(ko.some((s) => s.textContent === '2보맞서기' && s.getAttribute('lang') === 'ko'), sparring); if (sparring) seen += 1;
    p.key('Enter');
  }
  assert.ok(seen, 'it came');
});

test('page: the list at the end has the ITF name and the name in the lesson', async (t) => {
  const p = await open(t, '?org=itf&form=do-san'); p.choose('th-way-choose');
  for (let i = 0; i < 40; i++) {
    p.start(); while (p.text('th-place').startsWith('Question')) { const q = p.text('th-question'), right = p.right(), side = q.includes('first technique of Do-San'); p.key(String((side ? (right + 1) % 4 : right) + 1)); if (side) { assert.match(p.text('th-after'), /The answer is “Side block\.”/, '“Outside block” in the explanation is not the answer'); p.$('th-stop').click(); assert.match(p.text('th-missed'), /Side block \(in the lessons: Outside block\)/); return; } p.key('Enter'); if (p.$('th-round').hidden) break; }
    p.$('th-change').click();
  }
  assert.fail('the question never came');
});

test('the Stop button keeps its word on one line beside a long place in the round', () => {
  const rule = read('css/theory.css').match(/^\.th-stop \{([^}]*)\}/m)[1]; assert.match(rule, /flex: none/); assert.match(rule, /white-space: nowrap/);
});

test('page: Back closes a round, and a round comes back after a look at a lesson', async (t) => {
  let p = await open(t, '?org=itf&form=do-san'); p.choose('th-way-choose'); p.start(); p.key(String(p.right() + 1)); const state = p.state(), after = state.theory.items[1].id;
  p.back(); assert.ok(p.$('th-round').hidden && !p.$('th-room').hidden && !p.$('th-about').hidden); assert.equal(p.url(), '/theory.html?org=itf&form=do-san');
  p.start(); assert.equal(p.steps.length, 2, 'no pile of steps'); p.$('th-stop').click(); assert.ok(!p.$('th-setup').hidden && !p.$('th-room').hidden, 'Stop without an answer closes it');
  p = await open(t, '?org=itf&form=do-san', { state }); assert.ok(!p.$('th-round').hidden); assert.equal(p.text('th-place'), 'Question 2 of 10'); assert.equal(p.state().theory.items[1].id, after);
  p = await open(t, '?org=itf&form=do-san', { state: { theory: { org: 'itf', form: 'do-san', items: [{}] } } }); assert.ok(p.$('th-round').hidden && !p.$('th-setup').hidden, 'a broken one is left alone');
});

test('page: the sheet is ready before the button is pressed, and new questions bring a new number', async (t) => {
  const p = await open(t, '?org=itf&form=do-san'), lists = () => p.$('th-sheet').querySelectorAll('ol').map((ol) => ol.children.length), number = () => p.text('th-sheet').match(/Sheet (\d+)/)[1];
  assert.deepEqual(lists(), [10, 10]); assert.match(p.text('th-sheet'), /Theory questions: Do-San \(ITF\)/); assert.ok(p.$('th-sheet').querySelectorAll('.th-line').length >= 10); assert.ok(p.text('th-print-text').includes(number()));
  const first = p.text('th-sheet'); p.select('th-size', '20'); assert.deepEqual(lists(), [20, 20]); p.select('th-size', '10'); assert.equal(p.text('th-sheet'), first, 'the same number, the same sheet');
  p.$('th-print').click(); assert.equal(p.printed, 1); assert.equal(p.text('th-sheet'), first); p.$('th-mix').click(); assert.notEqual(p.text('th-sheet'), first); assert.match(p.text('th-print-said'), new RegExp(number()));
  p.select('th-form', 'won-hyo'); assert.match(p.text('th-sheet'), /Won-Hyo/); assert.ok(p.doc.documentElement.classList.contains('th-paper')); p.start(); assert.ok(!p.doc.documentElement.classList.contains('th-paper'), 'in a round the browser prints the round');
});

test('page: on paper the last sheet of a list has at least three questions: they are one box with the address below them', async (t) => {
  for (const f of forms) {
    const p = await open(t, `?org=${f.org}&form=${f.id}&all=1`), list = p.$('th-all-list'), end = list.querySelector('.th-all-end'), asks = (el) => el.querySelectorAll('dt').map((dt) => dt.textContent);
    assert.equal(list.children.at(-1), end, f.id); assert.ok(asks(end).length >= 3 && asks(end).length <= 5, `${f.id}: ${asks(end).length}`); assert.ok(end.querySelector('#th-all-foot'), f.id);
    const { total, topics } = allQuestions(questionsFor(data, glossary, f.org, f.id), forms); assert.equal(asks(list).length, total, f.id);
    assert.deepEqual(asks(end), asks(list).slice(-asks(end).length), 'in the same order'); assert.equal(list.querySelectorAll('h3').length, topics.length, `${f.id}: each heading once`);
  }
});

test('page: a sheet with many lines to write on is set closer, so that its questions stay on one page', async (t) => {
  const p = await open(t, '?org=itf&form=yul-gok'); let full = 0;
  for (let n = 0; n < 60; n++) { const list = p.$('th-sheet').querySelector('ol'), lines = p.$('th-sheet').querySelectorAll('.th-line').length; assert.ok(lines <= 16, String(lines)); assert.equal(list.classList.contains('is-full'), lines > 12); if (lines > 12) full += 1; p.$('th-mix').click(); }
  assert.ok(full > 0); assert.match(read('css/theory.css'), /\.is-full \.th-line/);
});

test('page: “All … questions and answers” is a link to an address one can send, which opens the list alone', async (t) => {
  let p = await open(t, '?org=itf&form=do-san'); const total = allQuestions(questionsFor(data, glossary, 'itf', 'do-san'), forms).total, link = () => p.$('th-all-link').href;
  assert.equal(p.text('th-all-link'), `All ${total} questions and answers`); assert.equal(link(), '/theory.html?org=itf&form=do-san&all=1'); assert.ok(p.$('th-all').hidden && !p.$('th-setup').hidden);
  assert.ok(main.indexOf('id="th-start"') < main.indexOf('id="th-all-link"'), 'the practice stays first');
  p.select('th-form', 'chon-ji'); assert.equal(link(), '/theory.html?org=itf&form=chon-ji&all=1'); assert.notEqual(p.text('th-all-link'), `All ${total} questions and answers`);
  p = await open(t, '?org=itf&form=do-san&all=1');
  assert.ok(!p.$('th-all').hidden && ['th-room', 'th-about', 'th-round', 'th-done', 'th-sheet'].every((id) => p.$(id).hidden)); assert.equal(p.text('th-all-title'), `Do-San: all ${total} questions and answers`); assert.match(p.doc.title, /^Do-San: all /);
  const rows = p.$('th-all-list').querySelectorAll('dt'); assert.equal(rows.length, total); assert.equal(p.$('th-all-list').querySelectorAll('dd').length, total);
  assert.ok(p.$('th-all-list').querySelectorAll('dd').every((d) => d.textContent.trim())); assert.match(p.text('th-all-list'), /How many movements does Do-San have\?24/); assert.ok(p.$('th-all-list').querySelector('[lang]'));
  assert.equal(p.$('th-all-back').href, '/theory.html?org=itf&form=do-san'); assert.equal(p.text('th-all-foot'), 'https://tkdflow.com/theory.html?org=itf&form=do-san&all=1'); assert.deepEqual(p.writes, []); assert.equal(p.state(), null);
  assert.ok(!p.doc.documentElement.classList.contains('th-paper'), 'the sheet with lines is not what prints here'); p.$('th-all-print').click(); assert.equal(p.printed, 1);
  p = await open(t, '?all=1'); assert.ok(p.$('th-all').hidden && !p.$('th-setup').hidden, 'without a style the page asks for it');
  p = await open(t, '?all=1', { style: 'wt' }); assert.match(p.text('th-all-title'), /^Taegeuk 1 \(Il Jang\): all \d+/);
  const css = read('css/theory.css'); assert.match(css, /\.th-all dl div \{[^}]*break-inside: avoid/, 'no question is parted from its answer');
  // Safari does not keep a heading with what follows it, so the heading and its first question are one box that no sheet ends in.
  p = await open(t, '?org=itf&form=do-san&all=1'); const heads = p.$('th-all-list').querySelectorAll('h3'); assert.ok(heads.length > 5);
  for (const head of heads) { assert.equal(head.parentNode.className, 'th-all-top'); assert.equal(head.parentNode.querySelectorAll('dt').length, 1, head.textContent); }
  assert.match(css, /\.th-all-top, \.th-all-end \{ break-inside: avoid; \}/); assert.match(css.slice(css.indexOf('@media print')), /\.th-all \.th-buttons \{ display: none; \}/);
});

test('page: files that do not arrive are named, with a way to load them again', async (t) => {
  const p = await open(t, '?org=itf', { lost: true }); assert.ok(p.$('th-setup').hidden && !p.$('th-wait').hidden); assert.match(p.text('th-wait'), /did not arrive/); assert.ok(p.$('th-wait').classList.contains('load-failed'));
  assert.match(main, /<noscript>[^]*companions\.html[^]*glossary\.html/, 'without scripts the answers can still be read');
});

test('the ways to the page: belt test, words, moves, the foot of each page, and the search', async () => {
  const { prepareSite, searchSite } = await import('../js/lib/site-search.js'), site = prepareSite(JSON.parse(read('data/search-index.json')));
  for (const q of ['theory test', 'theory questions', 'grading questions', 'belt test questions', 'itf theory', 'all theory questions', 'theory answers']) assert.ok(searchSite(site, q).groups.some((g) => g.items.slice(0, 3).some((i) => i.href === '/theory.html')), q);
  for (const file of ['words.html', 'move-quiz.html', 'belt-test.html']) assert.match(read(file).split('<main')[1].split('</main>')[0], /href="\/theory\.html/, file);
  assert.match(read('layout/footer.html'), /href="\/theory\.html"/); assert.match(read('sitemap.xml'), /theory\.html/);
  assert.match(read('about.html'), /this browser remembers it\. <a href="\/theory\.html">The theory questions<\/a> use the same choice/, 'the privacy text names the page');
  assert.match(main, /Schools ask different things/); assert.equal((main.match(/Schools ask different things/g) || []).length, 1, 'said once');
});

test('after an answer the page goes as far as it has to, and the answer itself stays in the window', () => {
  // a window of 256 px (400 % zoom) with a header of 69: the answer from 200 to 260, the text and the buttons to 520
  assert.equal(scrollFor(200, 520, 81, 240), 119, 'too long for the window: the answer stands at the top');
  assert.equal(scrollFor(200, 300, 81, 240), 60, 'the end comes into view'); assert.equal(scrollFor(100, 200, 81, 240), 0, 'all of it is there');
  assert.equal(scrollFor(-40, 200, 81, 240), -121, 'an answer above the window comes back');
});

test('the usual belt of the first form is the one its lesson names', () => {
  const usual = Object.fromEntries(data.forms.map((f) => [f.id, f.usual])), first = library.filter((f) => f.first && usual[f.id]);
  assert.ok(first.length >= 2); for (const f of first) assert.ok(f.first.learned.startsWith(usual[f.id]), `${f.id}: ${usual[f.id]}`);
});
