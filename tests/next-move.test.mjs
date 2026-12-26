/* "What comes next?": the questions (data/next-move.json), each of them, and the rounds made of them (js/lib/next-move.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { FILE, apart, buildNextMove, movesOf, render, sideOf, techniqueOf, wrongFor } from '../scripts/build-next-move.mjs';
import { companion, lessonMotion, lessons } from '../scripts/build-companions.mjs';
import { linkedPart, partsOf } from '../js/lib/form-parts.js';
import { ROUND, addressOf, answer, asked, formsOf, fromAddress, inWords, knownAtOnce, lastStudied, linkWords, makeRound, missed, moveAt, picture, placeWords, poseLink, stepLink, total, turnWords, usable } from '../js/lib/next-move.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = JSON.parse(read(FILE)), forms = formsOf(data), formOf = (id) => forms.find((form) => form.id === id);
/** The same numbers in each run. */
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

test('the file is made from the lessons: every form, every pose, with the words and the count of the text version', () => {
  assert.equal(read(FILE), render(buildNextMove()));
  assert.deepEqual(forms.map((f) => f.id), lessons().map((f) => f.id)); assert.equal(forms.length, 23);
  for (const lesson of lessons()) companion(lesson).rows.forEach((row, i) => {
    const move = formOf(lesson.id).moves[i];
    assert.deepEqual([move.n, move.label, move.name, move.also, move.turn, move.kihap, move.say], [row.n, row.label, row.name, row.also, row.turn, row.kihap, row.say]);
    assert.ok(existsSync(new URL(`..${picture(formOf(lesson.id), row.n)}`, import.meta.url)));
  });
});

test('all 23 forms, every place: three answers in different words, and only one of them follows this move anywhere in the form', () => {
  let questions = 0;
  for (const lesson of lessons()) {
    const form = formOf(lesson.id), moves = movesOf(lesson), key = (n) => `${sideOf(moves[n - 1])} ${techniqueOf(moves[n - 1])}`, words = (n) => inWords(moveAt(form, n));
    for (let n = 2; n <= form.moves.length; n++) {
      const { pairs } = moveAt(form, n), where = `${form.id} ${n}`;
      assert.ok(pairs.length >= 2, `${where}: another question when it comes again`);
      const following = moves.filter((move) => move.n > 1 && key(move.n - 1) === key(n - 1)).map((move) => move.n);
      for (const pair of pairs) {
        questions++;
        const three = [n, ...pair]; assert.equal(three.length, 3);
        assert.equal(new Set(three.map((x) => words(x).toLowerCase())).size, 3, `${where}: ${three.map(words).join(' / ')}`);
        assert.ok(!three.includes(1), `${where}: the ready position at the start is never an answer`);
        for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.ok(apart(moves[three[a] - 1], moves[three[b] - 1], form.style), `${where}: ${words(three[a])} / ${words(three[b])} are too much alike`);
        for (const wrong of pair) for (const right of following) {
          assert.notEqual(words(wrong), words(right), `${where}: ${words(wrong)} follows the same move at ${right}`);
          assert.ok(apart(moves[wrong - 1], moves[right - 1], form.style), `${where}: ${words(wrong)} is like ${words(right)}, which follows at ${right}`);
        }
      }
    }
  }
  assert.ok(questions > 3000);
});

test('what may stand side by side: the other side and another direction, but not two names for nearly the same picture', () => {
  const move = (name, turn = '', more = {}) => ({ name, also: '', turn, unsaid: false, ...more });
  assert.ok(apart(move('Left low block', 'Turn left 90°'), move('Right low block', 'Turn right 180°'), 'wt'));
  assert.ok(apart(move('Left low block', 'Turn left 90°'), move('Left low block', 'Turn right 90°'), 'wt'));
  assert.ok(apart(move('Left low block'), move('Left low block', 'Turn right 90°'), 'wt'));
  assert.ok(!apart(move('Left low block', 'Turn left 90°'), move('Left low block', 'Turn left 270°'), 'wt'), 'only the size of the turn differs');
  assert.ok(!apart(move('Left low block', 'Turn left 180°'), move('Left low block', 'Turn right 180°'), 'wt'), 'both end facing the same way');
  assert.ok(!apart(move('Left side kick', '', { unsaid: true }), move('Left side kick', 'Turn left 90°'), 'wt'), 'she turns there too, and the words do not say so');
  assert.ok(!apart(move('Left low block', 'Turn left 90°'), move('Low block + middle punch', 'Turn left 90°'), 'wt'), 'the second begins with the first');
  assert.ok(!apart(move('Left measuring punch'), move('Left middle punch'), 'itf')); assert.ok(!apart(move('Left inside block'), move('Left backfist'), 'wt'));
  assert.ok(!apart(move('Right #2 front kick'), move('Right #4 front kick'), 'ata')); assert.ok(!apart(move('Left punch', '', { also: 'middle punch' }), move('Left reverse punch', '', { also: 'middle punch' }), 'ata'));
});

test('turns are said in words that a child knows, in every form; only the two that have no such name keep their degrees, and answers side by side never sound the same', () => {
  assert.deepEqual(['Turn left 90°', 'Turn right 180°', 'Turn left 270°', 'Turn right 360°', 'Turn right 45°', 'Turn left 135°', ''].map(turnWords),
    ['Quarter turn left', 'Half turn right', 'Three-quarter turn left', 'Full turn right', 'Small turn right (45°)', 'More than a quarter turn left (135°)', '']);
  assert.equal(inWords({ name: 'Left low block', also: '', turn: 'Turn left 90°' }), 'Left low block, quarter turn left');
  let turns = 0;
  for (const form of forms) for (const move of form.moves) {
    if (move.turn) { turns++; assert.match(turnWords(move.turn), /^(Quarter|Half|Three-quarter|Full) turn (left|right)$|^(Small|More than a quarter) turn (left|right) \((45|135)°\)$/, `${form.id} ${move.n}: ${move.turn}`); }
    for (const pair of move.pairs) { const said = [move.n, ...pair].map((n) => inWords(moveAt(form, n))); assert.equal(new Set(said).size, 3, `${form.id} ${move.n}: ${said.join(' | ')}`); }
  }
  assert.ok(turns > 200, `${turns} turns`);
});

test('wrong answers are mistakes that people make: the same move with the other side or another turn is offered wherever the form has it, unless that is the move just done', () => {
  for (const lesson of lessons()) {
    const form = formOf(lesson.id), moves = movesOf(lesson);
    for (let n = 2; n < form.moves.length; n++) {
      const same = wrongFor(moves, n - 1, form.style).filter((move) => techniqueOf(move) === techniqueOf(moves[n - 1]) && !(sideOf(move) === sideOf(moves[n - 2]) && techniqueOf(move) === techniqueOf(moves[n - 2])));
      if (same.length) assert.ok(moveAt(form, n).pairs.some((pair) => pair.some((x) => techniqueOf(moves[x - 1]) === techniqueOf(moves[n - 1]))), `${form.id} ${n}`);
    }
  }
});

test('the place that stands beside the question does not tell the answer, and the forms have the names of the other pages', () => {
  const { moves } = formOf('taegeuk-3');
  assert.deepEqual([moves[2].place, moves[3].place, moves[1].place], ['Movement 2 (1 of 3)', 'Movement 2 (2 of 3)', 'Movement 1']);
  for (const form of forms) for (const { place } of form.moves) assert.match(place, /^(Movements? [\d–]+( \(\d of \d\))?|Ready.*|End.*|Return.*)$/, `${form.id}: ${place}`);
  assert.equal(formOf('taegeuk-3').name, 'Taegeuk 3 (Sam Jang)'); assert.equal(formOf('koryo').name, 'Koryo');
});

test('a part asks its own movements, picture by picture; the ready position is given and the return to it is the last question', () => {
  for (const form of forms) {
    const { poses } = lessonMotion(lessons().find((f) => f.id === form.id)), parts = partsOf(form.id, poses);
    assert.deepEqual(form.parts.map(({ n, words }) => [n, words]), parts.map(({ n, words }) => [n, words]));
    assert.deepEqual(form.parts.flatMap(({ n }) => asked(form, n)), asked(form, 0), `${form.id}: the parts together are the form`);
    assert.equal(asked(form, 0)[0], 2); assert.equal(asked(form, 0).length, form.moves.length - 1); assert.match(moveAt(form, asked(form, 0).at(-1)).name, /Return to ready/);
    for (const { n } of form.parts) assert.ok(asked(form, n).length <= 16, `${form.id} part ${n}: a short round`);
  }
  assert.deepEqual(asked(formOf('taegeuk-1'), 3).slice(1, 3).map((n) => moveAt(formOf('taegeuk-1'), n).name), ['Right front kick', 'Right middle punch'], 'a movement with two pictures is two questions, in order');
});

test('from the start: the order of the form. Mixed: ten different places, and others the next time', () => {
  const form = formOf('koryo'), start = makeRound(form, { part: 2, way: 'start' }, dice());
  assert.deepEqual(start.map((item) => item.n), asked(form, 2)); for (const { n, options } of start) { assert.equal(new Set(options).size, 3); assert.ok(options.includes(n)); }
  const mixed = makeRound(form, { part: 0, way: 'mixed' }, dice()).map((item) => item.n), more = makeRound(form, { part: 0, way: 'mixed' }, dice(3), mixed).map((item) => item.n);
  assert.equal(new Set(mixed).size, ROUND); assert.notDeepEqual(mixed, [...mixed].sort((a, b) => a - b)); assert.ok(more.every((n) => !mixed.includes(n)));
  const chonJi = formOf('chon-ji'), steps = makeRound(chonJi, { part: 0, way: 'mixed' }, dice()).map(({ n }) => inWords(moveAt(chonJi, n - 1)) + inWords(moveAt(chonJi, n)));
  assert.equal(new Set(steps).size, ROUND, 'not the same step twice');
  const places = new Set(); for (let i = 0; i < 40; i++) places.add(makeRound(form, { part: 1, way: 'start' }, dice(i + 1))[0].options.indexOf(2)); assert.equal(places.size, 3, 'the right answer stands at every place');
});

test('a missed question comes again at the end with other answers until it is right, and counts as missed once', () => {
  const form = formOf('taegeuk-1'), round = { items: makeRound(form, { part: 1, way: 'start' }, dice()), at: 0 }, count = round.items.length, wrong = (item) => item.options.find((x) => x !== item.n);
  assert.equal(placeWords(round), `Question 1 of ${count}`);
  answer(round, form, wrong(round.items[0]), dice()); assert.equal(round.items.length, count + 1); assert.equal(round.items.at(-1).n, 2); assert.notDeepEqual([...round.items.at(-1).options].sort(), [...round.items[0].options].sort());
  for (round.at = 1; round.at < count; round.at++) answer(round, form, round.items[round.at].n);
  assert.equal(placeWords(round), 'Once more: 1 of 1'); answer(round, form, wrong(round.items[round.at]), dice()); round.at++; assert.equal(placeWords(round), 'Once more: 2 of 2'); answer(round, form, 2);
  assert.equal(round.items.length, count + 2); assert.equal(total(round), count); assert.equal(knownAtOnce(round), count - 1); assert.deepEqual(missed(round), [2]);
});

test('the links lead to the pose, and to a lesson that repeats just the step: every one is a part the lesson knows', () => {
  for (const lesson of lessons()) {
    const form = formOf(lesson.id), { poses } = lessonMotion(lesson), parts = partsOf(form.id, poses);
    for (let n = 2; n <= form.moves.length; n++) {
      const link = stepLink(form, n), found = linkedPart(link.slice(link.indexOf('?'), link.indexOf('#')), { parts, poses });
      assert.ok(found.range || found.part, link); assert.equal(poseLink(form, n), `/${form.id}.html?pose=${n}#player`);
      if (n === form.moves.length) assert.equal(found.part, parts.at(-1));
    }
  }
  assert.equal(stepLink(formOf('taegeuk-1'), 6), '/taegeuk-1.html?moves=4-6#player'); assert.equal(stepLink(formOf('taegeuk-1'), 2), '/taegeuk-1.html?moves=1-1#player');
});

test('the words above the links at the end say what each link does: the return to ready opens the whole last part', () => {
  for (const form of forms) {
    const end = form.moves.length;
    assert.match(linkWords(form, [2]), /^This place .* The link .* just this step\.$/); assert.match(linkWords(form, [2, 3]), /^These places .* Each link .* just this step\.$/);
    assert.match(linkWords(form, [end]), /The link .* last part/); assert.doesNotMatch(linkWords(form, [end]), /just this step/, form.id);
    assert.match(linkWords(form, [2, end]), /just this step, but the one for the return to ready repeats the whole last part\.$/);
  }
});

test('an address opens a form and a part; without one the form studied last, else the first, and its first part', () => {
  assert.deepEqual(fromAddress('?form=taegeuk-3&part=2', forms, 'koryo'), { form: 'taegeuk-3', part: 2, way: 'start' });
  assert.deepEqual(fromAddress('?form=koryo&part=all&way=mixed', forms), { form: 'koryo', part: 0, way: 'mixed' });
  assert.deepEqual(fromAddress('', forms, 'koryo'), { form: 'koryo', part: 1, way: 'start' }); assert.deepEqual(fromAddress('?form=<b>&part=99&way=x', forms), { form: 'taegeuk-1', part: 1, way: 'start' });
  for (const choice of [{ form: 'do-san', part: 5, way: 'mixed' }, { form: 'songahm-1', part: 0, way: 'start' }]) assert.deepEqual(fromAddress(addressOf(choice), forms), choice);
  const record = (form_id, studied_at) => ({ form_id, saved: false, practised: false, last_pose: 3, pose_count: 20, studied_at, updated_at: studied_at });
  const storage = (more = {}) => { const box = { ...more, 'tkdflow.learning.browser.v1': JSON.stringify({ version: 1, records: [record('koryo', '2026-11-20T10:00:00Z'), record('do-san', '2026-11-22T10:00:00Z')] }) }; Object.defineProperty(box, 'getItem', { value: (key) => box[key] ?? null }); return box; };
  assert.equal(lastStudied(() => storage()), 'do-san'); assert.equal(lastStudied(() => storage({ 'sb-x-auth-token': '1' })), '', 'with an account it can be somebody else’s');
  assert.equal(lastStudied(() => { throw new Error('refused'); }), '');
});

test('a round that this tab kept goes on only if all of it still makes sense', () => {
  const form = formOf('koryo'), round = () => ({ choice: { form: 'koryo', part: 1, way: 'start' }, items: makeRound(form, { part: 1, way: 'start' }, dice()), at: 0 });
  assert.ok(usable(round(), forms));
  for (const spoil of [(r) => { r.choice.form = 'x'; }, (r) => { r.at = 3; }, (r) => { r.items[0].options = [2, 3, 3]; }, (r) => { r.items[0].n = 400; }, (r) => { r.items = []; }, (r) => { r.items[0].picked = 51; }]) { const r = round(); spoil(r); assert.ok(!usable(r, forms), String(spoil)); }
  assert.ok(!usable(null, forms));
});
