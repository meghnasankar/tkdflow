/* The questions of "Which move is this?": every one that can be asked, in every style, is gone through here. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLASHES, EXTRA, KINDS, NOT_ASKED, ROUND, STANCES, STYLES, TECHNIQUES, clash, inWordsInstead, kindOf, lessonLink, makeRound, moveShowing, movesOf, namesBeside, optionsFor, questionsOf, withArticle } from '../js/lib/move-quiz.js';
import { FILE, LEFT_OUT, buildMoveQuiz, render, saysName } from '../scripts/build-move-quiz.mjs';
import { anglesOf, lessonMotion, loadClip, timeline } from '../js/animation/move-clip.js';
import { createFormMotion } from '../js/animation/form-motion.js';
import { IMPACT, driveStart } from '../js/animation/technique-timing.js';
import { lessonPoses } from '../scripts/build-technique-index.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = JSON.parse(read(FILE)), moves = movesOf(data), all = questionsOf(moves), inWords = questionsOf(moves, { words: true });
const formsOf = (style) => data.forms.filter((f) => f.style === style).map((f) => f.id);
/** The same "random" numbers in every run. */
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const CHOICES = [['taegeuk-1', 'taegeuk-2', 'taegeuk-3'], ...Object.keys(STYLES).map(formsOf), ...data.forms.map((f) => [f.id])];

test('the list of moves is made from the lessons as they are now', () => {
  assert.equal(read(FILE), render(buildMoveQuiz()));
  assert.deepEqual(data.forms.map((f) => f.id), JSON.parse(read('data/forms.json')).map((f) => f.id));
  assert.ok(all.length > 1000 && inWords.length > 400, `${all.length} questions, ${inWords.length} in words`);
});

test('every question of every style has one right name and three wrong ones of the same style and kind', () => {
  const random = seeded(1);
  for (const [list, words] of [[all, false], [inWords, true]]) for (const q of list) {
    const { style } = q.move, own = new Set([...moves.filter((m) => m.style === style).flatMap((m) => [m.technique, m.stance]), ...(EXTRA[style]?.[q.kind] || [])]);
    for (const forms of [[q.move.form], formsOf(style)]) for (let i = 0; i < 4; i++) {
      const options = optionsFor(q, moves, forms, random), what = `${q.id}${words ? ' in words' : ''}: ${options}`;
      assert.equal(new Set(options).size, 4, what); assert.ok(options.includes(q.answer), what);
      for (const name of options) { assert.ok(own.has(name), `${what}: ${name} is not a name of this style`); assert.equal(kindOf(name), q.kind, what); }
      for (const a of options) for (const b of options) assert.ok(a === b || !clash(a, b, style), `${what}: ${a} and ${b} could both be right`);
    }
  }
});

test('names that mean the same, or are part of each other, never stand together', () => {
  for (const [a, b] of [['low block', 'knifehand low block'], ['outside block', 'outside high block'], ['outside block', 'knifehand block'], ['inside block', 'palm block'], ['diamond block', 'high block'], ['back stance', 'fixed stance'],
    ['walking stance', 'low stance'], ['side kick', 'turning side kick'], ['front kick', 'jump front kick'], ['backfist', 'assisted backfist'], ['hammerfist', 'side punch'],
    ['knifehand high block', 'outside block'], ['knifehand high block', 'knifehand side block'], ['pulling backfist', 'pulling uppercut'], ['bull block', 'high block'], ['hooking block', 'knifehand block'], ['reverse knifehand block', 'upward palm block']]) {
    assert.ok(clash(a, b, 'wt') && clash(b, a, 'wt'), `${a} / ${b}`);
    assert.ok(all.filter((q) => q.answer === a && (q.move.style === 'wt' || !a.startsWith('knifehand high'))).every((q) => !namesBeside(q, moves).includes(b)), `${b} beside ${a}`);
  }
  assert.ok(!clash('low block', 'high block') && !clash('outside block', 'knifehand high block', 'ata') && !clash('front kick', 'side kick') && !clash('middle punch', 'high punch') && !clash('front stance', 'back stance'));
  const known = new Set([...Object.keys(TECHNIQUES), ...Object.values(STANCES), ...Object.values(EXTRA).flatMap((kinds) => Object.values(kinds).flat())]);
  for (const [why, list] of CLASHES) { assert.ok(why.length > 20, 'the reason is written down'); for (const name of list.split(', ')) assert.ok(known.has(name), `${name} is spelled as in the lessons`); }
});

test('a forearm block that ends at the height of the face never has “High block” beside it, nor the other way round', () => {
  const outward = ['outside-block', 'assisted-block', 'inner-forearm-outward-block'], checked = new Set();
  for (const { id, style } of data.forms.filter((f) => f.id !== 'taegeuk-1')) JSON.parse(read(`data/lessons/${id}.json`)).sequence.forEach((step, i) => {
    if (step.actions.length !== 1 || !outward.includes(step.actions[0].type) || step.actions[0].height !== 'high') return;
    const q = all.find((x) => x.id === `${id}:${i + 2}`); assert.equal(q.answer, step.actions[0].type.replaceAll('-', ' ')); checked.add(q.id);
    assert.ok(!namesBeside(q, moves).includes('high block'), q.id); assert.ok(clash('high block', q.answer, style));
  });
  for (const id of ['do-san:2', 'yul-gok:33', 'yul-gok:38', 'songahm-1:7', 'songahm-2:2', 'songahm-2:7']) assert.ok(checked.has(id), id);
});

test('every technique and stance of the lessons is either asked or left out for a written reason', () => {
  const forms = JSON.parse(read('data/forms.json')), seen = new Set(forms.flatMap((form) => lessonPoses(form).slice(1, -1).flatMap((pose) => pose.techniques)));
  const stances = new Set(forms.filter((form) => form.id !== 'taegeuk-1').flatMap((form) => createFormMotion(JSON.parse(read(`data/lessons/${form.id}.json`))).referencePlans.filter((plan) => !plan.kick).map((plan) => plan.entry?.stance).filter(Boolean)));
  for (const name of seen) assert.ok(TECHNIQUES[name] || NOT_ASKED[name], `${name} is new: look at it as the page shows it, then add it to js/lib/move-quiz.js`);
  for (const name of Object.keys(TECHNIQUES)) { assert.ok(!NOT_ASKED[name], name); assert.ok(all.some((q) => q.answer === name), `${name} is asked somewhere`); }
  for (const name of stances) assert.ok(STANCES[name] || NOT_ASKED[`${name} stance`], `the stance ${name} has a name`);
  for (const [id, why] of Object.entries(LEFT_OUT)) { assert.ok(why); assert.ok(!all.some((q) => q.id === id), `${id} is left out: ${why}`); }
});

test('the words of a question never contain its answer, nor any other of its four names', () => {
  const random = seeded(2);
  for (const q of inWords) {
    assert.ok(q.move.words.length > 15 && /^[A-Z].*\.$/.test(q.move.words), `${q.id}: ${q.move.words}`);
    for (const name of [q.answer, ...optionsFor(q, moves, [q.move.form], random)]) assert.ok(!saysName(q.move.words, name), `${q.id}, ${name}: ${q.move.words}`);
  }
  assert.ok(!inWords.some((q) => q.kind === 'stance'), 'a sentence names the stance it is about');
  assert.ok(!inWords.some((q) => q.answer === 'hooking block'), '“Redirect an attack with your open hand” fits other blocks too');
  assert.ok(saysName('Turn left. Sweep your left arm down for a low block.', 'low block'), 'the check sees a name');
});

test('a round has ten questions of what was asked for, each move once, and no answer twice in a row', () => {
  const random = seeded(3);
  for (const forms of CHOICES) for (const ask of ['all', ...Object.keys(KINDS)]) for (const words of [false, true]) {
    const { items, filled } = makeRound(moves, { forms, ask, words }, random), questions = items.map((item) => (words ? inWords : all).find((q) => q.id === item.id)), what = `${forms} ${ask} ${words}`;
    assert.equal(items.length, ROUND, what); assert.ok(questions.every(Boolean), what);
    assert.equal(new Set(questions.map((q) => q.move.id)).size, ROUND, `${what}: each move once`);
    assert.ok(questions.every((q) => forms.includes(q.move.form)), what);
    if (ask !== 'all') assert.equal(filled, questions.some((q) => q.kind !== ask), `${what}: the page says that other moves are mixed in`);
    const answers = questions.map((q) => q.answer), most = Math.max(...answers.map((a) => answers.filter((b) => b === a).length));
    if (most <= ROUND / 2) assert.ok(questions.every((q, i) => !i || q.answer !== questions[i - 1].answer), `${what}: ${questions.map((q) => q.answer)}`);
  }
  const first = makeRound(moves, { forms: CHOICES[0] }, random).items.map((item) => all.find((q) => q.id === item.id));
  assert.ok(new Set(first.map((q) => q.answer)).size >= 8 && new Set(first.map((q) => q.kind)).size === 4, 'the first round of a beginner has some of everything');
});

test('a new round prefers moves the last one did not have', () => {
  const random = seeded(4), forms = formsOf('wt'), one = makeRound(moves, { forms, ask: 'block' }, random).items.map((item) => item.id);
  const two = makeRound(moves, { forms, ask: 'block', avoid: one }, random).items.map((item) => item.id);
  assert.ok(two.filter((id) => one.includes(id)).length <= 2, 'only a block that exists once can come again');
});

test('in words, a question the words give away makes room for one that they don’t, and is kept for the way back', () => {
  const random = seeded(5), usable = (item) => inWords.some((q) => q.id === item.id), moveOf = (item) => all.find((q) => q.id === item.id).move.id;
  let swapped = 0;
  for (const forms of CHOICES) for (const ask of ['all', ...Object.keys(KINDS)]) {
    const { items } = makeRound(moves, { forms, ask }, random), before = [...items], what = `${forms} ${ask}`;
    for (let at = 0; at < ROUND; at++) {
      const item = inWordsInstead(at, items, moves, { forms, ask }, random);
      if (usable(before[at])) assert.equal(item, before[at], what); else { swapped++; assert.equal(item.was, before[at], what); }
      assert.ok(usable(item) && forms.includes(moveOf(item).split(':')[0]), `${what}: ${item.id}`); items[at] = item;
      assert.ok(items.every((x, i) => i <= at || x === before[i]), 'the ones to come are left alone');
    }
    assert.equal(new Set(items.map(moveOf)).size, ROUND, `${what}: each move once`);
  }
  assert.ok(swapped > 300, `${swapped} were swapped`);
});

test('a wrong name leads to a pose that shows it, in the same style and if possible the same form', () => {
  for (const q of all) for (const name of namesBeside(q, moves)) {
    const shows = moveShowing(name, q, moves);
    if (!shows) { assert.ok(EXTRA[q.move.style][q.kind].includes(name), `${name} beside ${q.id}`); continue; }
    assert.equal(shows.style, q.move.style); assert.equal(q.kind === 'stance' ? shows.stance : shows.technique, name);
  }
  for (const form of JSON.parse(read('data/forms.json')).filter((f) => f.category === 'ata')) {
    const q = all.find((x) => x.move.form === form.id && x.kind === 'stance' && namesBeside(x, moves).includes('ready stance'));
    assert.equal(lessonLink(moveShowing('ready stance', q, moves)), `/${form.id}.html?pose=1#player`); assert.match(JSON.stringify(lessonPoses(form)[0]), /ready stance/i, 'and that pose is one');
  }
  const q = all.find((x) => x.id === 'koryo:2'); assert.equal(lessonLink(q.move), '/koryo.html?pose=2#player');
  assert.equal(moveShowing('low block', q, moves).form, 'koryo');
  assert.deepEqual(['low block', 'upward elbow', 'x rising block', 'u shape block', 'one-leg stance'].map(withArticle), ['a low block', 'an upward elbow', 'an X rising block', 'a U shape block', 'a one-leg stance']);
});

const lesson = async (id) => createFormMotion(JSON.parse(read(`data/lessons/${id}.json`)));
const places = (pose) => JSON.stringify([pose.pelvis, pose.arms, pose.legs], (key, x) => (typeof x === 'number' ? Math.round(x * 1e6) + 0 : x));
test('one movement by itself is exactly the lesson’s movement, and ends in its finished pose', async () => {
  const motion = await lesson('koryo');
  for (const n of [2, 4, 16, 30]) for (const landed of [false, true]) {   // 4 is a kick straight out of a kick: in the quiz it begins where the leg is folded
    const clip = await loadClip({ form: 'koryo', n, turn: 45, landed }, lesson), { start, duration } = motion.CHAPTERS[n - 1];
    for (let i = 0; i <= 8; i++) assert.equal(places(clip.sample(clip.duration * i / 8)), places(motion.poseAtTime(start + clip.from + clip.duration * i / 8)), `koryo ${n}, ${i}/8`);
    assert.equal(clip.from > 0, landed && n === 4); assert.equal(clip.duration, duration - clip.from); assert.equal(clip.facing, motion.referencePlans[n - 1].after.facing);
  }
});

test('in the quiz no figure begins in the kick before: both feet are on the floor when a block, a strike or a stance is asked, and all of the technique is still to come', async () => {
  const stands = ({ ankle, pitch = 0 }) => Math.min(ankle[1], ankle[1] - Math.sin(pitch * Math.PI / 180) * .16) < .1, long = ({ hip, ankle }) => Math.hypot(...hip.map((x, i) => x - ankle[i]));
  let seen = 0, legs = 0;
  for (const form of new Set(all.map((q) => q.move.form))) {
    const motion = form === 'taegeuk-1' ? await import('../js/animation/taegeuk-1-motion.js') : await lesson(form), read = async () => motion;
    for (const n of new Set(all.filter((q) => q.move.form === form).map((q) => q.move.n))) {
      const plan = motion.referencePlans[n - 1]; if (!plan.lands && !plan.onOneLeg) continue;   // (the others begin on both feet anyway)
      const clip = await loadClip({ form, n, landed: true }, read), first = clip.sample(0).legs, up = ['left', 'right'].filter((side) => !stands(first[side])), asked = all.filter((q) => q.move.form === form && q.move.n === n), { start, duration } = motion.CHAPTERS[n - 1]; seen++;
      if (up.length) {
        legs++; for (const q of asked) assert.ok(q.kind === 'kick' || q.answer === 'one-leg stance', `${q.id}: ${q.answer} begins on one leg`);
        assert.ok(long(first[up[0]]) < .72, `${form}:${n} begins with a leg that is folded, not with the end of a kick`);
      }
      assert.equal(places(clip.sample(clip.duration)), places(motion.movementSampler(n - 1)(start + duration)), `${form}:${n} ends as in the lesson`);
      assert.ok(clip.from <= duration * (plan.leap ? 1 : driveStart(duration, 1, !!plan.kick, IMPACT)), `${form}:${n} shows the technique from its start`); assert.ok(clip.time.finish > 2.5, 'and slowly');
      for (let s = 0, last = null; s < .5; s += 1 / 30) { const { pelvis } = clip.sample(clip.time.at(s)); if (last) assert.ok(Math.hypot(...pelvis.map((x, i) => x - last[i])) < .06, `${form}:${n} no jump at ${s.toFixed(2)}`); last = pelvis; }
    }
  }
  assert.ok(seen > 110, `${seen} of them`); assert.ok(legs < 20, `${legs} begin on one leg because that is the move`);
  assert.match(read('js/pages/move-quiz.js'), /loadClip\(\{[^}]*landed: true \}\)/); assert.doesNotMatch(read('js/pages/basic.js'), /landed/, 'the page of a technique says in words what its figure comes from');
});

test('the technique runs at half speed, then the finished pose stands', () => {
  const time = timeline({ duration: 3, drive: .4, impact: .8 }), speed = (s) => (time.at(s + .01) - time.at(s)) / .01;
  assert.equal(time.at(0), 0); assert.equal(time.at(time.finish), 3); assert.equal(time.at(time.length), 3);
  assert.ok(time.length - time.finish >= 1, 'a pause'); assert.ok(Math.abs(speed(1.2 + .5) - .5) < 1e-6, 'half speed'); assert.ok(speed(.5) >= .9, 'the way there is not drawn out');
  for (let s = 0, last = 0; s <= time.length; s += .05) { assert.ok(time.at(s) >= last - 1e-9 && time.at(s) - last < .1, `no jump at ${s}`); last = time.at(s); }
  const slow = timeline({ duration: 9, drive: .1, slow: true }); assert.ok(slow.finish <= 4.01, 'a move of nine seconds does not take eighteen'); assert.equal(slow.at(slow.length), 9);
});

test('the buttons turn on in the direction the question starts from', () => {
  assert.deepEqual(anglesOf({ facing: 90, turn: 45 }), { start: 135, front: 105, side: 180, back: 270 });
  assert.deepEqual(anglesOf({ facing: 0, turn: -10 }), { start: -10, front: -10, side: -90, back: 180 });
});

test('only the last few lessons stay in memory, and one that did not arrive is asked for again', async () => {
  const asked = [], from = async (id) => { asked.push(id); if (id === 'lost' && asked.filter((x) => x === 'lost').length === 1) throw new Error('gone'); return { id }; };
  for (const id of ['a', 'b', 'c', 'a', 'd', 'a', 'b']) await lessonMotion(id, from);
  assert.equal(asked.join(''), 'abcdb', 'the oldest one made room');
  await assert.rejects(lessonMotion('lost', from)); await new Promise((done) => setImmediate(done));
  assert.equal((await lessonMotion('lost', from)).id, 'lost');
});

test('on a projector or a TV the answers are written for the back of the room', () => {
  const css = read('css/move-quiz.css'), big = css.match(/@media \(min-width: 1500px\) and \(min-height: 840px\) and \(orientation: landscape\) \{([^]*?)\n\}/)?.[1] || '';
  const grows = css.match(/@media \(min-width: 768px\) and \(min-height: 600px\) \{([^]*?)\n@media/)[1];
  // clamp(least, min(share of the width, share of the height), most), in rem of 16 px
  const size = (rule, w, h) => { const [least, vw, vh, most] = grows.split(`${rule} {`)[1].match(/font-size: clamp\(([\d.]+)rem, min\(([\d.]+)vw, ([\d.]+)vh\), ([\d.]+)rem\)/).slice(1).map(Number); return Math.min(most * 16, Math.max(least * 16, Math.min(vw * w / 100, vh * h / 100))); };
  assert.ok(size('.mq-name', 1920, 1080) >= 30, 'the answers'); assert.ok(size('.mq-line > *', 1920, 1080) >= 32, 'the question');
  assert.ok(size('.mq-name', 1024, 768) >= 22, 'a tablet in front of a class'); assert.ok(size('.mq-key', 1024, 768) > size('.mq-name', 1024, 768));
  assert.doesNotMatch(big, /\.mq-(?:name|key) \{/, 'nothing takes that back on a TV');
  assert.ok(css.indexOf(big) > css.indexOf('@media (min-width: 1000px)'), 'it comes after the rule for laptops, which would win otherwise');
});
