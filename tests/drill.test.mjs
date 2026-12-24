/* Call the moves, without a browser: what can be called (scripts/build-drill.mjs) and the rules of the drill (js/lib/drill.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FILE, NOT_CALLED, buildDrill, render } from '../scripts/build-drill.mjs';
import { lessonPoses } from '../scripts/build-technique-index.mjs';
import { STORE, USUAL, choiceFrom, chosen, clock, createBag, createDrill, fromAddress, koreanCount, movesFor, put, tally, toAddress, wordsOf } from '../js/lib/drill.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const data = JSON.parse(read(FILE)), basics = JSON.parse(read('layout/basics.json')), forms = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl);
const choose = (more) => choiceFrom({ ...USUAL, ...more }, data), formOf = (id) => data.forms.find((f) => f.id === id);
const listOf = (more) => { const choice = choose(more); return chosen(movesFor(data, choice), choice); };

test('data/drill.json is what the lessons say today, and it stays small', () => {
  assert.equal(read(FILE), render(buildDrill())); assert.ok(read(FILE).length < 70000);
  assert.deepEqual(data.forms.map((f) => f.id), forms.map((f) => f.id));
});

test('the first moves are the four groups of Find a technique, without those for the later forms and without the jump', () => {
  const beginners = basics.techniques.filter((t) => !t.later && !t.figure.move);
  assert.deepEqual(data.first.map((m) => m.slug), beginners.map((t) => t.slug));
  assert.deepEqual(data.groups.map((g) => g.name), basics.groups.map((g) => g.name));
  const all = listOf({ set: 'first' }), { more } = movesFor(data, choose({}));
  for (const later of basics.techniques.filter((t) => t.later && t.group !== 'stances')) assert.ok(more.some((m) => m.ko === later.hangul), `${later.name} can be added`);
  assert.equal(all.length, beginners.length - 1); assert.ok(!all.some((m) => m.jump || /jump/i.test(m.name)));
  // Of the four kicks the target kick has to be chosen.
  for (const kind of ['stance', 'block', 'hand', 'kick']) { const some = listOf({ set: 'first', part: kind }); assert.ok(some.length >= 3 && some.every((m) => m.kind === kind), kind); }
});

test('the back kick and the axe kick are in no ready set, can be added in a WT drill, and only there', () => {
  const slugs = ['back-kick', 'axe-kick']; assert.deepEqual(data.extra.map((m) => m.slug), slugs);
  assert.ok(!listOf({ set: 'first' }).some((m) => slugs.includes(m.id))); assert.ok(!data.first.some((m) => slugs.includes(m.slug)));
  for (const more of [{ set: 'first' }, { set: 'form', form: 'taegeuk-3' }]) {
    const added = listOf({ ...more, with: slugs }).filter((m) => slugs.includes(m.id)); assert.equal(added.length, 2);
    for (const m of added) { assert.equal(m.kind, 'kick'); assert.ok(m.ko && m.roman && m.steps[0].side === 'right'); assert.ok(existsSync(new URL(`..${m.steps[0].img}`, import.meta.url)) && existsSync(new URL(`..${m.steps[0].href}`, import.meta.url))); }
  }
  for (const form of ['dan-gun', 'songahm-2']) assert.ok(!movesFor(data, choose({ set: 'form', form })).more.some((m) => slugs.includes(m.id)), form);
});

test('the moves of a form: each once, every pose of the form is there or left out for a reason, and the name is the lesson’s', () => {
  for (const form of forms) {
    const { moves } = formOf(form.id), poses = lessonPoses(form), ids = moves.map((m) => m.id);
    assert.equal(new Set(ids).size, ids.length, `${form.id} has a move twice`); assert.ok(moves.length >= 3, form.id);
    assert.ok(moves.every((m) => !NOT_CALLED.test(m.name)), form.id);
    for (const m of moves) {
      const { pose } = poses[m.n - 1];
      if (form.category === 'ata') assert.ok(pose.name.replace(/#\d /, '').toLowerCase().includes(m.name.toLowerCase()), `${form.id} ${m.name}: ${pose.name}`);
      if (form.category === 'itf' && m.ko) assert.ok(pose.korean.endsWith(m.ko) && !/서기/.test(m.ko), `${form.id} ${m.ko}`);
      if (form.category === 'itf') assert.ok(m.roman && pose.roman.endsWith(m.roman) && !/ So /.test(m.roman), `${form.id} ${m.roman}`);
      if (form.category === 'wt') assert.ok(m.ko && m.roman, `${form.id} ${m.name} has its Korean name`);
      if (m.side) assert.match(`${pose.name} ${pose.korean}`.toLowerCase(), m.side === 'left' ? /left|왼/ : /right|오른/, `${form.id} ${m.name}`);
    }
  }
  assert.deepEqual(formOf('taegeuk-1').moves.map((m) => m.name), ['Low block', 'Middle punch', 'Inside block', 'High block', 'Front kick']);
});

test('ITF and ATA: only their own words, and never a move of another style to add', () => {
  const names = (id) => formOf(id).moves.map((m) => m.name);
  assert.ok(names('dan-gun').includes('Rising block') && !names('dan-gun').includes('High block'));
  assert.ok(names('dan-gun').includes('Knifehand guarding block')); assert.ok(names('do-san').includes('Fingertip thrust'));
  assert.ok(names('songahm-2').includes('Round kick') && !names('songahm-2').includes('Roundhouse kick'));
  // The ITF's own word stands in every name that has one, and our word beside it.
  for (const form of forms.filter((f) => f.category === 'itf')) for (const m of formOf(form.id).moves) {
    const word = lessonPoses(form)[m.n - 1].pose.itf.split(', ')[0];
    if (word && !/stance/i.test(word)) { assert.ok(m.name.toLowerCase().endsWith(word), `${m.name}: ${word}`); assert.ok(m.also, m.name); }
  }
  for (const form of data.forms) for (const set of ['form', 'runs']) {
    const { own, more, style } = movesFor(data, choose({ set, form: form.id })), known = new Set(data.forms.filter((f) => f.style === form.style).flatMap((f) => f.moves.map((m) => m.name)));
    if (form.style === 'wt') for (const m of [...data.first, ...data.extra]) known.add(m.name);
    assert.equal(style, form.style);
    for (const m of [...own, ...more]) for (const step of m.steps) assert.ok(known.has(step.name), `${form.id}: ${step.name}`);
    assert.equal(new Set([...own, ...more].map((m) => m.id)).size, own.length + more.length);
  }
});

test('two or three in a row stand like that in the form, one pose after the other, without a turn that is known', () => {
  for (const form of forms) {
    const poses = lessonPoses(form), { runs, moves } = formOf(form.id);
    assert.ok(runs.length >= 3, form.id);
    for (const { id, steps } of runs) {
      assert.ok(steps.length === 2 || steps.length === 3); assert.equal(id, String(steps[0].n));
      steps.forEach((step, i) => {
        assert.ok(moves.some((m) => m.id === step.id));
        if (!i) return;
        // The next pose, the same pose with its second move, or the pose after a technique that has two.
        const gap = step.n - steps[i - 1].n, twice = gap === 2 && poses[step.n - 2].pose.korean === poses[step.n - 3].pose.korean;
        assert.ok(gap === 0 || gap === 1 || twice, `${form.id} ${id}: pose ${steps[i - 1].n}, then ${step.n}`);
      });
    }
  }
  assert.deepEqual(formOf('taegeuk-1').runs[2].steps.map((s) => `${s.side} ${s.id}`), ['left high-block', 'right front-kick', 'right middle-punch']);
});

test('two or three in a row: each step has the Korean name of its own pose, also where the fist is the other one than at the first pose of the move', () => {
  let other = 0;
  for (const form of forms.filter((f) => f.category === 'itf')) {
    const poses = lessonPoses(form), { own } = movesFor(data, choose({ set: 'runs', form: form.id }));
    for (const step of own.flatMap((run) => run.steps)) {
      const { pose } = poses[step.n - 1], first = formOf(form.id).moves.find((m) => m.id === step.id), bare = pose.roman.replace(/^\w+ So /, '');
      assert.equal(step.roman, bare, `${form.id} ${step.n}`); assert.equal(step.ko || '', pose.korean.replace(/^\S+서기 /, ''), `${form.id} ${step.n}`);
      if (step.roman !== first.roman) other++;
    }
  }
  assert.ok(other >= 6);
  const names = (id, n) => movesFor(data, choose({ set: 'runs', form: id })).own.flatMap((run) => run.steps).find((step) => step.n === n).roman;
  assert.equal(names('do-san', 16), 'Ap Joomuk Kaunde Baro Jirugi'); assert.equal(names('won-hyo', 22), 'Ap Joomuk Kaunde Bandae Jirugi'); assert.equal(names('yul-gok', 17), 'Sonbadak Kaunde Bandae Golcho Makgi');
});

test('no ready set has a jump; it can be added, and then it is called', () => {
  for (const form of data.forms) for (const set of ['form', 'runs']) assert.ok(!listOf({ set, form: form.id }).some((m) => m.jump), `${form.id} ${set}`);
  const choice = choose({ set: 'form', form: 'taegeuk-8' }), moves = movesFor(data, choice), jump = moves.own.find((m) => m.jump);
  assert.ok(jump); assert.ok(chosen(moves, put(moves, choice, jump.id, true)).includes(jump));
  assert.deepEqual(put(moves, put(moves, choice, jump.id, true), jump.id, false), choice);
});

test('a move can be taken out and added, and only that is kept', () => {
  const choice = choose({ set: 'form' }), moves = movesFor(data, choice), more = moves.more[0];
  const less = put(moves, choice, 'low-block', false), plus = put(moves, less, more.id, true);
  assert.deepEqual([less.without, plus.with], [['low-block'], [more.id]]);
  assert.deepEqual(chosen(moves, plus).map((m) => m.id), ['middle-punch', 'inside-block', 'high-block', 'front-kick', more.id]);
  assert.deepEqual(put(moves, put(moves, plus, 'low-block', true), more.id, false), choice);
});

test('the choice goes into the address and comes back out of it; nonsense there changes nothing', () => {
  const choice = choose({ set: 'form', form: 'do-san', without: ['backfist'], with: ['low-block'], say: 'ko', pace: 12, minutes: 0, sides: 'called', next: true, screen: 'light' });
  assert.deepEqual(fromAddress(toAddress(choice), data), choice);
  assert.equal(toAddress(choose({})), '?set=first'); assert.deepEqual(fromAddress('?set=first', data), { ...USUAL });
  assert.equal(fromAddress('', data), null); assert.equal(fromAddress('?utm=1', data), null);
  assert.deepEqual(fromAddress('?set=__proto__&form=%3Cb%3E&pace=0.01&minutes=-1&say=constructor&without=..%2F..&with=%3Cimg%3E&next=yes&sides=', data), { ...USUAL });
  assert.deepEqual(choiceFrom({ pace: '', minutes: null, with: 'x', without: [1, {}] }, data), { ...USUAL, minutes: 0 });
  assert.equal(STORE, 'tkdflow.drill.v1');
});

test('every move comes once before one comes again, and never the same twice in a row unless it is the only one', () => {
  let seed = 7; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const size of [2, 3, 5, 21]) {
    const items = Array.from({ length: size }, (_, i) => i), draw = createBag(items, random), got = Array.from({ length: size * 200 }, draw);
    for (let i = 0; i < got.length; i += size) assert.equal(new Set(got.slice(i, i + size)).size, size);
    assert.ok(got.every((x, i) => x !== got[i - 1]), `${size} moves`);
  }
  const one = createBag(['a'], random); assert.deepEqual([one(), one(), one()], ['a', 'a', 'a']);
});

/** A drill with a clock of its own. `voice` is how long the voice needs, or null if it never says that it is through. */
function make(more = {}, { voice = 500, random = () => .4 } = {}) {
  const choice = choose({ set: 'form', pace: 4, minutes: 2, ...more }), moves = movesFor(data, choice), log = [], shown = [];
  let now = 0, talk = null, ended = null;
  const drill = createDrill({
    moves: chosen(moves, choice), begin: moves.begin, choice, style: moves.style, random, show: (s) => shown.push(s), over: (how) => { ended = how; },
    call: (entry, done) => { log.push({ at: now, entry }); talk = voice === null ? null : { at: now + voice, done }; }, hush: () => { talk = null; },
  });
  const pass = (seconds, step = 100) => { for (const end = now + seconds * 1000; now < end && !ended;) { now += step; if (talk && now >= talk.at) { const { done } = talk; talk = null; done(); } drill.tick(now); } };
  return { drill, log, shown, pass, get ended() { return ended; }, now: () => now, sleep(s) { now += s * 1000; drill.tick(now); } };
}

test('three, two, one, then a move every four seconds; the drill ends when its time is over and the last move had its own', () => {
  const p = make(); p.drill.start(0); assert.equal(p.drill.state.count, 3); p.pass(1.1); assert.equal(p.drill.state.count, 2); p.pass(1); assert.equal(p.drill.state.count, 1); assert.equal(p.log.length, 0);
  p.pass(1); assert.equal(p.log.length, 1); p.pass(200);
  assert.deepEqual(p.ended, { finished: true }); assert.equal(p.log.length, 30);
  assert.ok(p.log.every(({ at }, i) => !i || Math.abs(at - p.log[i - 1].at - 4000) <= 100)); assert.equal(p.now(), p.log[29].at + 4000);
  assert.equal(tally(p.drill.called).reduce((n, x) => n + x.times, 0), 30);
  const calm = p.shown.filter((s) => s.phase === 'move'); assert.ok(calm.every((s, i) => !i || s.entry !== calm[i - 1].entry || s.share <= calm[i - 1].share), 'the line only gets shorter');
});

test('until it is stopped: it goes on, and End ends it', () => {
  const p = make({ minutes: 0 }); p.drill.start(0); p.pass(1200); assert.equal(p.ended, null); assert.ok(p.log.length > 290); assert.equal(p.drill.state.toGo, null);
  p.drill.end(); assert.deepEqual(p.ended, { finished: false }); const n = p.log.length; p.drill.tick(p.now() + 100); p.drill.next(); p.drill.back(); p.drill.goOn(p.now()); assert.equal(p.log.length, n);
});

test('a voice that takes longer than the time for a move is not cut off: two seconds are left after it', () => {
  const p = make({}, { voice: 6000 }); p.drill.start(0); p.pass(40);
  assert.ok(p.log.length > 3); p.log.slice(1).forEach(({ at }, i) => assert.ok(Math.abs(at - p.log[i].at - 8000) <= 200, `${at - p.log[i].at}`));
});

test('nothing is called after Pause or End; going on counts again and calls the same move once more, with all of its time', () => {
  const p = make(); p.drill.start(0); p.pass(6); const move = p.log[0].entry; p.drill.pause(); p.pass(60); assert.equal(p.log.length, 1); assert.equal(p.drill.state.phase, 'paused');
  p.drill.next(); p.drill.back(); p.pass(10); assert.equal(p.log.length, 1, 'other moves are only shown while it rests');
  p.drill.goOn(p.now()); assert.equal(p.drill.state.phase, 'count'); const at = p.now(); p.pass(3.1); assert.equal(p.log.length, 2); assert.equal(p.log[1].entry, move); assert.ok(p.log[1].at - at >= 3000);
  p.pass(3.7); assert.equal(p.log.length, 2); p.pass(.4); assert.equal(p.log.length, 3);
  assert.equal(p.drill.called.length, 2, 'a move that was called twice for a pause counts once'); p.drill.end(); p.pass(20); assert.equal(p.log.length, 3);
  const q = make(); q.drill.start(0); q.pass(1); q.drill.pause(); q.pass(20); assert.equal(q.log.length, 0, 'also while it counts');
});

test('a device that slept, or a page that was put aside, pauses instead of racing through what it missed', () => {
  const p = make(); p.drill.start(0); p.pass(5); p.sleep(300); assert.equal(p.drill.state.phase, 'paused'); assert.equal(p.log.length, 1); assert.ok(p.drill.state.total < 5000);
  const q = make(); q.drill.start(0); q.pass(12, 1000); assert.equal(q.drill.state.phase, 'move', 'a slow clock is no sleep');
});

test('Back calls the move before again, Next the one that was announced', () => {
  const p = make(); p.drill.start(0); p.pass(4); const { entry: first, coming } = p.drill.state; p.drill.next(); assert.equal(p.drill.state.entry, coming); p.drill.back(); assert.equal(p.drill.state.entry, first);
  assert.deepEqual(p.log.map((x) => x.entry), [first, coming, first]); p.drill.back(); assert.equal(p.log.length, 3, 'there is nothing before the first');
});

test('left and right by turns for each move: said only where that was chosen, and the picture turns with it', () => {
  for (const sides of ['turns', 'called']) {
    const p = make({ sides, minutes: 10 }); p.drill.start(0); p.pass(400); const by = new Map();
    for (const { entry } of p.log) { if (!by.has(entry.id)) by.set(entry.id, []); by.get(entry.id).push(entry.steps[0]); }
    for (const [id, steps] of by) {
      assert.ok(steps.length > 5); assert.ok(steps.every((s, i) => !i || s.side !== steps[i - 1].side), id);
      const own = formOf('taegeuk-1').moves.find((m) => m.id === id).side; assert.ok(steps.every((s) => s.mirrored === (s.side !== own)));
      for (const { names, side } of steps) { assert.equal(/^(Left|Right) /.test(names.en), sides === 'called'); if (sides === 'called') { assert.ok(names.en.startsWith(side === 'left' ? 'Left ' : 'Right ')); assert.ok(names.ko.startsWith(side === 'left' ? '왼 ' : '오른 ')); assert.ok(names.roman.startsWith(side === 'left' ? 'Wen-' : 'Oreun-')); } }
    }
  }
  const itf = make({ form: 'joong-gun', sides: 'called' }); itf.drill.start(0); itf.pass(60);
  assert.ok(itf.log.some(({ entry }) => entry.steps[0].names.roman.startsWith('Orun ')) && !itf.log.some(({ entry }) => /Oreun/.test(entry.steps[0].names.roman)), 'the ITF writes it Orun');
  const runs = make({ set: 'runs', sides: 'called' }); runs.drill.start(0); runs.pass(30); const run = runs.log.find(({ entry }) => entry.id === '12').entry;
  assert.deepEqual(run.steps.map((s) => s.names.en), ['Left high block', 'Right front kick', 'Right middle punch']); assert.equal(run.form, 'Taegeuk 1');
  assert.equal(wordsOf(run, 'both')[1].text, '왼 얼굴막기, 오른 앞차기, 오른 몸통 지르기');
});

test('a run has more time than one move', () => {
  const p = make({ set: 'runs' }); p.drill.start(0); p.pass(60);
  p.log.slice(1).forEach(({ at }, i) => { const time = 4000 * (p.log[i].entry.steps.length === 3 ? 2 : 1.5); assert.ok(Math.abs(at - p.log[i].at - time) <= 100); });
});

test('the voice gets the language that was chosen; a name without Hangul is not read in Korean', () => {
  const entry = (more) => ({ steps: [{ names: { en: 'Low block', ko: '아래막기', roman: 'Arae-makgi', ...more } }] });
  assert.deepEqual(wordsOf(entry(), 'both').map((w) => w.text), ['Low block', '아래막기']); assert.deepEqual(wordsOf(entry(), 'en').map((w) => w.lang), ['en']); assert.deepEqual(wordsOf(entry(), 'ko').map((w) => w.lang), ['ko']);
  assert.deepEqual(wordsOf(entry({ ko: '' }), 'ko'), []); assert.deepEqual(wordsOf(entry({ ko: '', roman: '' }), 'ko').map((w) => w.lang), ['en'], 'ATA has English names only');
});

test('every picture and every page that the drill leads to is there', () => {
  const seen = new Set();
  for (const choice of [choose({}), ...data.forms.flatMap((f) => [choose({ set: 'form', form: f.id }), choose({ set: 'runs', form: f.id })])]) {
    const { own, more } = movesFor(data, choice); for (const step of [...own, ...more].flatMap((m) => m.steps)) { seen.add(step.img); seen.add(step.href.split(/[?#]/)[0]); }
  }
  for (const file of seen) assert.ok(existsSync(new URL(`..${file}`, import.meta.url)), file);
  assert.equal(clock(61000), '1:01');
});

test('the whole form, in order: every movement once, in the poses, sides and turns that the lesson has', () => {
  const asked = JSON.parse(read('data/next-move.json')).forms;
  for (const form of forms) {
    const poses = lessonPoses(form), own = listOf({ set: 'order', form: form.id }), rows = asked.find((f) => f.id === form.id).moves, last = Math.max(...rows.flatMap((row) => row[4]));
    assert.deepEqual(own.flatMap((entry) => entry.numbers), Array.from({ length: last }, (_, i) => i + 1), `${form.id}: 1 to ${last}, none twice`);
    const steps = own.flatMap((entry) => entry.steps); assert.ok(steps.every((step, i) => !i || step.n >= steps[i - 1].n), `${form.id} goes forward`);
    for (const { numbers, steps: some } of own) {
      assert.ok(some.length && some.every((step) => step.name && existsSync(new URL(`..${step.img}`, import.meta.url))), `${form.id} ${numbers}`);
      const of = rows.map((row, i) => [row, i + 1]).filter(([row]) => String(row[4]) === String(numbers));
      assert.deepEqual(some.map((step) => step.turn).filter(Boolean), of.map(([row]) => row[3]).filter(Boolean), `${form.id} ${numbers}: its turns`);
      for (const step of some) {
        const { pose } = poses[step.n - 1]; assert.ok(of.some(([, n]) => n === step.n));
        if (step.side) assert.match(`${pose.name} ${pose.korean}`.toLowerCase(), step.side === 'left' ? /left|왼/ : /right|오른/, `${form.id} ${numbers}`);
        if (form.category === 'itf' && step.roman) assert.ok(pose.roman.endsWith(step.roman), `${form.id} ${numbers}: ${step.roman}`);
      }
    }
  }
  assert.ok(listOf({ set: 'order', form: 'taegeuk-8' }).some((entry) => entry.steps.some((step) => step.jump)), 'a jump belongs to its form');
  assert.deepEqual(listOf({ set: 'order' })[4].steps.map((step) => `${step.turn} ${step.side} ${step.id}`), ['Turn left 90° left low-block', ' right middle-punch']);
});

test('the whole form ends by itself after its last movement, however long it takes; Next at the last one ends it too', () => {
  const p = make({ set: 'order', form: 'yul-gok' }); p.drill.start(0); p.pass(400);
  assert.deepEqual(p.ended, { finished: true }); assert.equal(p.log.length, 38); assert.ok(p.now() > 150000, 'the two minutes of the other sets do not count');
  assert.deepEqual(p.log.flatMap(({ entry }) => entry.numbers), Array.from({ length: 38 }, (_, i) => i + 1)); assert.equal(p.shown.at(-1).coming, undefined);
  assert.match(p.log[0].entry.steps[0].names.en, /^Left /, 'left and right belong to the form, whatever was chosen for the other sets');
  const q = make({ set: 'order' }); q.drill.start(0); q.pass(4); for (let i = 0; i < 15; i++) q.drill.next(); assert.equal(q.ended, null); q.drill.next(); assert.deepEqual(q.ended, { finished: true });
});

test('the voice says the turn before the name, or only counts in Korean; only a form in its order can be counted', () => {
  const p = make({ set: 'order' }); p.drill.start(0); p.pass(100); const [one, , three, , five] = p.log.map((x) => x.entry);
  assert.deepEqual(wordsOf(one, 'both').map((w) => w.text), ['Turn left, Left low block', '왼 아래막기']); assert.equal(wordsOf(three, 'en')[0].text, 'Turn right 180 degrees, Right low block');
  assert.deepEqual(wordsOf(one, 'count'), [{ lang: 'ko', text: '하나' }]); assert.equal(wordsOf(five, 'count')[0].text, '다섯, 여섯', 'two movements in one stance');
  assert.equal(choose({ set: 'form', say: 'count' }).say, 'both'); const choice = choose({ set: 'order', form: 'do-san', say: 'count', pace: 4 });
  assert.equal(toAddress(choice), '?set=order&form=do-san&say=count&pace=4'); assert.deepEqual(fromAddress(toAddress(choice), data), choice);
});

test('Korean numbers: one to ten as in the word list, and on to 38 with yeol, seumul and seoreun', () => {
  const { groups, terms } = JSON.parse(read('data/glossary.json')), words = groups.find((g) => g.id === 'counting').words.map((id) => terms.find((term) => term.id === id));
  words.forEach((word, i) => { assert.deepEqual(koreanCount(i + 1), { ko: word.hangul, roman: word.term }); assert.equal(koreanCount(i + 1, 'itf').roman, word.itf.term || word.term); });
  assert.deepEqual([11, 14, 20, 25, 30, 38].map((n) => koreanCount(n).ko), ['열하나', '열넷', '스물', '스물다섯', '서른', '서른여덟']); assert.deepEqual([11, 20, 38].map((n) => koreanCount(n).roman), ['Yeol hana', 'Seumul', 'Seoreun yeodeol']);
});

test('kicks for a beginner: the front kick first, more time, and the target kick only if it is chosen', () => {
  const kicks = choose({ part: 'kick' }), moves = movesFor(data, kicks); assert.equal(fromAddress('?set=first&part=kick', data).pace, 8); assert.equal(toAddress(fromAddress('?set=first&part=kick&pace=6', data)), '?part=kick&pace=6');
  assert.deepEqual(chosen(moves, kicks).map((m) => m.id), ['front-kick', 'side-kick', 'roundhouse-kick']);
  const more = put(moves, kicks, 'crescent-kick', true); assert.deepEqual(more.with, ['crescent-kick']); assert.equal(chosen(moves, more).length, 4); assert.deepEqual(put(moves, more, 'crescent-kick', false), kicks);
  for (const at of [0, .3, .6, .99]) { const p = make({ set: 'first', part: 'kick', with: ['crescent-kick'] }, { random: () => at }); p.drill.start(0); p.pass(40); assert.equal(p.log[0].entry.id, 'front-kick'); assert.equal(new Set(p.log.slice(0, 4).map((x) => x.entry.id)).size, 4); }
  assert.ok(chosen(movesFor(data, choose({})), choose({})).some((m) => m.id === 'crescent-kick'), 'all first moves are as they were');
});
