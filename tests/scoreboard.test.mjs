import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as sb from '../js/lib/scoreboard.js';

/* The rules and the clock of the scoreboard, without a browser. `at` is the page's clock in milliseconds. */

const s = (seconds) => seconds * 1000;
const enter = (m, list, now = 0) => { for (const [side, kind, times = 1] of list) for (let i = 0; i < times; i += 1) sb.addEntry(m, side, kind, now); };
/** Plays a round to the end of its time with these entries, and leaves the rest. */
function play(m, list = [], now = 0) {
  sb.start(m, now); enter(m, list, now); sb.advance(m, now + sb.leftAt(m.clock, now)); return m;
}
const nextWith = (m, list) => { sb.nextRound(m); return play(m, list); };

test('the official rounds are those of Article 7', () => {
  const times = (id) => { const { rounds, round, rest } = sb.newMatch({ preset: id }).setup; return [rounds, round, rest]; };
  assert.deepEqual(times('usa-aspiring'), [3, 60, 30]);
  assert.deepEqual(times('usa-cadet'), [3, 90, 30]);
  assert.deepEqual(times('usa-senior'), [3, 120, 60]);
  assert.deepEqual(times('wt'), [3, 120, 60]);
});

test('your own rounds go from 1 to 9, from 0:15 to 9:00, with a rest from 0:00 to 5:00', () => {
  assert.deepEqual([sb.ROUND_COUNTS[0], sb.ROUND_COUNTS.at(-1)], [1, 9]);
  assert.deepEqual([sb.ROUND_TIMES[0], sb.ROUND_TIMES.at(-1)], [15, 540]);
  assert.deepEqual([sb.REST_TIMES[0], sb.REST_TIMES.at(-1)], [0, 300]);
  const own = sb.cleanSetup({ preset: 'own', rounds: '9', round: '15', rest: '0', names: { blue: `  Mia\n ${'x'.repeat(40)}` } });
  assert.deepEqual([own.rounds, own.round, own.rest], [9, 15, 0]);
  assert.equal(own.names.blue.length, sb.NAME_LENGTH);
  assert.ok(own.names.blue.startsWith('Mia x'));
  const odd = sb.cleanSetup({ preset: '__proto__', rounds: 99, round: -1, rest: 'x' });
  assert.deepEqual([odd.preset, odd.rounds, odd.round, odd.rest, odd.system, odd.points], ['own', 3, 60, 30, 'rounds', true], 'unknown values become usual ones');
});

test('the clock follows the time that went by, not how often somebody looked', () => {
  const m = sb.newMatch({ preset: 'wt' });
  sb.start(m, 5000);
  assert.equal(sb.leftAt(m.clock, 5000 + 47123), s(120) - 47123);
  sb.stop(m, 5000 + 47123); sb.stop(m, 5000 + 90000);
  assert.equal(m.clock.left, s(120) - 47123, 'a second stop changes nothing');
  sb.start(m, 200000); sb.start(m, 210000);
  assert.equal(sb.leftAt(m.clock, 211000), s(120) - 47123 - 11000, 'a second start changes nothing');
});

test('the rest begins when the round ended, runs by itself, and the next round waits for a press', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(m, 0);
  assert.deepEqual(sb.advance(m, 59999), []);
  assert.deepEqual(sb.advance(m, 72000), ['round-over'], 'looked at 12 seconds late');
  assert.equal(m.phase, 'rest');
  assert.equal(sb.leftAt(m.clock, 72000), s(18), 'the rest has been running for 12 seconds');
  assert.deepEqual(sb.advance(m, 95000), ['rest-over']);
  assert.deepEqual([m.round, m.phase, m.clock.since, m.clock.left], [2, 'round', null, s(60)]);
  assert.deepEqual(sb.advance(m, 900000), [], 'nothing runs until somebody starts round 2');
});

test('a page that slept through round and rest finds the next round waiting', () => {
  const m = sb.newMatch({ preset: 'wt' });
  sb.start(m, 0);
  assert.deepEqual(sb.advance(m, s(3600)), ['round-over', 'rest-over']);
  assert.deepEqual([m.round, sb.stateWords(m, s(3600))], [2, 'Round 2 of 3: ready']);
});

test('without a rest, and after the last round, the board waits', () => {
  const m = sb.newMatch({ preset: 'own', rounds: 2, round: 30, rest: 0, points: false });
  play(m);
  assert.deepEqual([m.phase, sb.runs(m), sb.isOver(m), sb.mainButton(m).label], ['over', false, false, 'Go to round 2']);
  nextWith(m, []);
  assert.ok(sb.isOver(m));
  assert.deepEqual(sb.mainButton(m), { do: 'again', label: 'Start again' });
  sb.nextRound(m);
  assert.equal(m.round, 2, 'there is no round 3');
});

test('a second can be given back or taken away, standing and running, within the round', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.correct(m, 1, 0);
  assert.equal(m.clock.left, s(60), 'not more than the full round');
  sb.start(m, 0); sb.correct(m, 1, 10000);
  assert.equal(sb.leftAt(m.clock, 10000), s(51)); assert.ok(sb.runs(m));
  sb.stop(m, 11000); sb.correct(m, -1, 11000);
  assert.equal(m.clock.left, s(49));
  m.clock.left = 400; sb.correct(m, -1, 11000);
  assert.equal(m.clock.left, 0);
  assert.deepEqual(sb.mainButton(m), { do: 'close', label: 'End round 1' });
});

test('the minute for an injury does not disturb the time of the round', () => {
  const m = sb.newMatch({ preset: 'wt' });
  sb.start(m, 0); sb.startInjury(m, 30000);
  assert.equal(sb.leftAt(m.injury, 45000), s(45));
  assert.deepEqual(sb.advance(m, 100000), ['injury-over'], 'said once, and the round did not go on');
  assert.deepEqual(sb.advance(m, 200000), []);
  assert.equal(sb.mainButton(m).do, 'injury-end');
  sb.endInjury(m);
  assert.deepEqual([m.clock.left, sb.runs(m), sb.stateWords(m, 200000)], [s(90), false, 'Round 1 of 3: stopped'], 'the round waits for a press');
});

test('a round can be started over, with or without its points, and a closed one taken back', () => {
  const m = sb.newMatch({ preset: 'wt' });
  play(m, [['blue', 'head']]); sb.nextRound(m);
  sb.start(m, 0); enter(m, [['red', 'punch']]);
  sb.resetRound(m);
  assert.deepEqual([m.clock.left, m.log.length, m.round], [s(120), 2, 2]);
  sb.resetRound(m, { points: true });
  assert.deepEqual(m.log.map((e) => e.round), [1], 'only the points of this round are cleared');
  sb.start(m, 0); sb.endRound(m, 20000);
  assert.equal(m.phase, 'rest');
  sb.reopen(m);
  assert.deepEqual([m.round, m.phase, m.clock.left], [2, 'round', s(100)]);
});

test('the last ten seconds and the tones are known ahead of time', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  assert.deepEqual(sb.tonePlan(m, 0), []);
  sb.start(m, 0);
  assert.deepEqual(sb.tonePlan(m, 20000), [{ in: 30, tone: 'soon' }, { in: 40, tone: 'over' }]);
  assert.deepEqual(sb.tonePlan(m, 55000), [{ in: 5, tone: 'over' }]);
  assert.deepEqual([sb.inLastSeconds(m, 49999), sb.inLastSeconds(m, 50000)], [false, true]);
  sb.advance(m, 60000);
  assert.deepEqual(sb.tonePlan(m, 60000), [{ in: 20, tone: 'soon' }, { in: 30, tone: 'ready' }]);
});

test('time that a phone was asleep is added when the page comes back', () => {
  let perf = 100, date = 1e12;
  const clock = sb.pageClock(() => perf, () => date);
  clock.look(false);
  perf += 2000; date += 32000; clock.look(true);
  assert.equal(clock.now(), 32100, 'the browser clock had stood for 30 seconds');
  perf += 5000; date += 5400; clock.look(true);
  assert.equal(clock.now(), 37100, 'small differences are left alone');
});

test('the points are those of Article 12.3, and a Gam-jeom counts for the other side', () => {
  const m = sb.newMatch({ preset: 'wt' });
  assert.deepEqual(Object.values(sb.KINDS).map((k) => k.points), [1, 2, 3, 4, 6, 1]);
  enter(m, [['blue', 'punch'], ['blue', 'trunk'], ['blue', 'head'], ['blue', 'turn-trunk'], ['blue', 'turn-head']]);
  assert.equal(sb.shown(m).blue, 16);
  enter(m, [['blue', 'gamjeom']]);
  assert.deepEqual([sb.shown(m).blue, sb.shown(m).red, sb.shown(m).gamjeom.blue], [16, 1, 1]);
  assert.equal(sb.entryWords(m.log.at(-1)), 'Blue, Gam-jeom, +1 for Red');
});

test('undo takes back one entry after the other', () => {
  const m = sb.newMatch({ preset: 'wt' });
  enter(m, [['blue', 'punch'], ['red', 'head'], ['red', 'gamjeom']]);
  assert.deepEqual([sb.undo(m).kind, sb.undo(m).kind], ['gamjeom', 'head']);
  assert.deepEqual([sb.shown(m).blue, sb.shown(m).red], [1, 0]);
  sb.undo(m);
  assert.equal(sb.undo(m), null);
});

test('an entry says when it was made, also after the round', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(m, 0); const early = sb.addEntry(m, 'red', 'turn-head', 17200);
  sb.advance(m, 60000); const late = sb.addEntry(m, 'blue', 'trunk', 63000);
  assert.equal(`${sb.entryTime(m, early)}: ${sb.entryWords(early)}`, 'Round 1, 0:43 left: Red, turning kick to the head, +6');
  assert.equal(sb.entryTime(m, late), 'Round 1, after the round');
  assert.deepEqual([sb.shown(m).blue, sb.shown(m).red], [2, 6], 'it still counts for round 1');
});

test('best of three: every round starts at 0, two rounds win the match, and the person ends it', () => {
  const m = play(sb.newMatch({ preset: 'wt' }), [['blue', 'head']]);
  assert.equal(sb.statusLine(m), 'Round 1 is over: Blue 3, Red 0. Blue wins the round.');
  sb.nextRound(m);
  assert.equal(sb.shown(m).blue, 0);
  play(m, [['blue', 'punch']]);
  const note = sb.advice(m);
  assert.equal(note.text, 'Blue has won 2 rounds: the match is decided.');
  assert.equal(m.phase, 'rest', 'nothing happens by itself');
  sb.answer(m, note.actions[0], 0);
  assert.deepEqual(sb.result(m), { side: 'blue', text: 'Blue wins, 2 rounds to 0.' });
});

test('a decided match can go on, and a round that was cut short does not count', () => {
  const m = nextWith(play(sb.newMatch({ preset: 'wt' }), [['blue', 'head']]), [['blue', 'head']]);
  sb.nextRound(m); sb.start(m, 0); enter(m, [['red', 'head']]);
  sb.answer(m, sb.advice(m).actions[0], 5000);
  assert.equal(sb.result(m).text, 'Blue wins, 2 rounds to 0.');
  sb.reopen(m); m.passed.push(sb.advice(m).id);
  assert.equal(sb.advice(m), null);
  sb.start(m, 5000); sb.advance(m, s(500));
  assert.equal(sb.result(m).text, 'Blue wins, 2 rounds to 1.');
});

test('15 points in a round end it in best of three, 14 do not, and "Go on" is kept for that round', () => {
  const m = sb.newMatch({ preset: 'wt' });
  sb.start(m, 0); enter(m, [['blue', 'turn-head', 2], ['blue', 'trunk']]);
  assert.equal(sb.advice(m), null);
  enter(m, [['blue', 'punch']]);
  const note = sb.advice(m);
  assert.equal(note.text, 'Blue leads by 15 in this round: under World Taekwondo’s rules the round ends by point gap.');
  assert.match(note.cite, /^World Taekwondo, Article 16, .*p\. 47$/);
  assert.ok(sb.runs(m), 'the clock runs on');
  m.passed.push(note.id); enter(m, [['blue', 'punch']]);
  assert.equal(sb.advice(m), null);
  m.passed = []; sb.answer(m, sb.advice(m).actions[0], 30000);
  assert.deepEqual([m.phase, sb.roundsWon(m).blue, sb.cutAt(m, 1)], ['rest', 1, s(90)]);
});

test('the fifth Gam-jeom in a round loses it in best of three, whatever the points say', () => {
  const m = sb.newMatch({ preset: 'usa-senior' });
  sb.start(m, 0); enter(m, [['blue', 'turn-head', 2], ['blue', 'gamjeom', 4]]);
  assert.equal(sb.advice(m), null);
  enter(m, [['blue', 'gamjeom']]);
  const note = sb.advice(m);
  assert.equal(note.text, 'Blue has 5 Gam-jeom in this round: under USA Taekwondo’s rules Red wins the round.');
  assert.equal(note.cite, 'USA Taekwondo, Article 14.7.1, p. 32');
  sb.answer(m, note.actions[0], 0);
  assert.equal(sb.roundsWon(m).red, 1, 'Blue has 12 points to 5');
});

test('all rounds added up: 20 points count from the end of round 2, ten Gam-jeom at once', () => {
  const m = sb.newMatch({ preset: 'wt', system: 'sum' });
  play(m, [['red', 'turn-head', 4]]);
  assert.equal(sb.advice(m), null, '24 points after round 1 are not enough');
  sb.nextRound(m); sb.start(m, 0);
  assert.equal(sb.advice(m), null, 'nor during round 2');
  sb.advance(m, s(120));
  assert.equal(sb.advice(m).text, 'Red leads by 24: under World Taekwondo’s rules the match ends by point gap.');
  sb.answer(m, sb.advice(m).actions[0], 0);
  assert.equal(sb.result(m).text, 'Red wins by point gap, 24 to 0.');

  const near = nextWith(play(sb.newMatch({ preset: 'wt', system: 'sum' }), [['red', 'turn-head', 3]]), [['red', 'punch']]);
  assert.equal(sb.advice(near), null, 'a lead of 19 is not enough');
  enter(near, [['red', 'punch']]);
  assert.match(sb.advice(near).text, /^Red leads by 20:/);

  const n = play(sb.newMatch({ preset: 'usa-senior', system: 'sum' }), [['red', 'gamjeom', 6]]);
  sb.nextRound(n); sb.start(n, 0); enter(n, [['red', 'gamjeom', 3]]);
  assert.equal(sb.advice(n), null);
  enter(n, [['red', 'gamjeom']]);
  assert.equal(sb.advice(n).text, 'Red has 10 Gam-jeom: under USA Taekwondo’s rules Blue wins the match.');
});

test('two rounds added up: only USA Taekwondo’s rules name the point gap, from the end of round 1', () => {
  const m = play(sb.newMatch({ preset: 'own', rounds: 2, round: 60, rest: 30, system: 'sum' }), [['blue', 'turn-head', 4]]);
  assert.match(sb.advice(m).text, /under USA Taekwondo’s rules/);
  assert.match(sb.advice(m).cite, /^USA Taekwondo/);
  const four = nextWith(play(sb.newMatch({ preset: 'own', rounds: 4, round: 60, rest: 30, system: 'sum' }), [['blue', 'turn-head', 4]]), []);
  assert.equal(sb.advice(four), null, 'the books have no number for four rounds');
});

test('a tied round names the first criteria of superiority and leaves the decision open', () => {
  const m = play(sb.newMatch({ preset: 'wt' }), [['red', 'trunk', 2], ['blue', 'turn-trunk']]);
  const note = sb.advice(m);
  assert.equal(note.text, 'Round 1 is tied, 4 to 4. The rules look first at the points from turning kicks: Blue 4, Red 0.');
  assert.ok(note.more.some((t) => t.includes('who scored first') && t.includes('Red in your list')));
  assert.deepEqual(sb.roundsWon(m), { blue: 0, red: 0 });
  sb.answer(m, note.actions[0], 0);
  assert.deepEqual([sb.roundsWon(m).blue, sb.advice(m)], [1, null]);
  sb.decideRound(m, 1, 'red'); assert.equal(sb.roundsWon(m).red, 1, 'the choice can be changed');
});

test('a tied match added up goes to a golden round: from 0 to 0, first to 2 points', () => {
  let m = sb.newMatch({ preset: 'wt', system: 'sum' });
  play(m, [['blue', 'trunk'], ['red', 'trunk']]); nextWith(m, []); nextWith(m, []);
  const tie = sb.advice(m);
  assert.match(tie.text, /tied, 2 to 2: .* a golden round of one minute decides/);
  sb.answer(m, tie.actions[0], 0);
  assert.equal(sb.stateWords(m, 0), 'Rest, then the golden round');
  sb.reopen(m); sb.advance(m, 0); sb.endRound(m, 0);
  assert.equal(sb.advice(m).id, tie.id, 'going back into round 3 takes the plan back');
  sb.answer(m, sb.advice(m).actions[0], 0);
  assert.deepEqual(sb.advance(m, s(60)), ['rest-over']);
  assert.deepEqual([sb.roundName(m), m.clock.left, sb.shown(m).blue], ['Golden round', s(60), 0]);
  sb.start(m, 0); enter(m, [['red', 'gamjeom']]);
  assert.equal(sb.advice(m), null, 'one Gam-jeom is not enough');
  enter(m, [['red', 'gamjeom']]);
  assert.match(sb.advice(m).text, /^Blue has 2 points in the golden round/);
  sb.answer(m, sb.advice(m).actions[0], 0);
  assert.equal(sb.result(m).text, 'Blue wins in the golden round.');

  m = sb.newMatch({ preset: 'own', rounds: 1, round: 60, rest: 30, system: 'sum' });
  play(m); sb.answer(m, sb.advice(m).actions[0], 0); sb.nextRound(m); play(m, [['red', 'punch']]);
  assert.match(sb.advice(m).text, /^Nobody has 2 points .* a punch in it: Blue 0, Red 1\.$/);
  assert.equal(sb.result(m).side, null);
});

test('a Gam-jeom in the last 10 seconds may give 2 points, but stays one Gam-jeom', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(m, 0); sb.addEntry(m, 'red', 'gamjeom', 49000);
  assert.equal(sb.advice(m), null);
  sb.addEntry(m, 'red', 'gamjeom', 52000);
  const note = sb.advice(m);
  assert.match(note.text, /^Gam-jeom in the last 10 seconds: 2 points for Blue if Red crossed the line, fell or avoided the fight\.$/);
  sb.answer(m, note.actions[0], 0);
  const t = sb.shown(m);
  assert.deepEqual([t.blue, t.gamjeom.red, sb.advice(m)], [3, 2, null]);
});

test('the question about a late Gam-jeom stays until it is answered, whatever is entered after it', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(m, 0); const first = sb.addEntry(m, 'red', 'gamjeom', 52000);
  sb.addEntry(m, 'blue', 'punch', 53000);
  assert.equal(sb.advice(m).id, `1:late-${first.n}`, 'a point after it does not take the question away');
  const second = sb.addEntry(m, 'red', 'gamjeom', 54000);
  assert.equal(sb.advice(m).id, `1:late-${second.n}`, 'the newest is asked first');
  assert.ok(sb.advice(m).more[0].includes('0:06 left'), 'and the question says which one it means');
  sb.advance(m, 60000);
  assert.equal(m.phase, 'rest');
  m.passed.push(sb.advice(m).id);
  const note = sb.advice(m);
  assert.equal(note.id, `1:late-${first.n}`, 'then the one before, also in the rest');
  sb.answer(m, note.actions[0], 60000);
  assert.deepEqual([sb.advice(m), sb.shown(m).blue, sb.shown(m).gamjeom.red], [null, 4, 2]);
  sb.setGamjeom(m, first.n, 1);
  assert.deepEqual([sb.shown(m).blue, sb.advice(m)], [3, null], 'changed back in the list, it is not asked again');
});

test('a closed round can be opened again while the next one only waits', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  assert.equal(sb.lastClosed(m), null);
  sb.start(m, 0); enter(m, [['blue', 'head']]); sb.endRound(m, 48000); sb.advance(m, s(500));
  assert.deepEqual([m.round, sb.isFresh(m), sb.lastClosed(m)], [2, true, 1]);
  sb.reopen(m);
  assert.deepEqual([m.round, m.phase, m.clock.left], [1, 'round', s(12)], 'with the time it had left');
  sb.endRound(m, 0); sb.nextRound(m); sb.resetRound(m, { points: true });
  assert.deepEqual([m.round, m.clock.left, m.log.length], [1, s(60), 0], 'or from its start');
  play(m); sb.nextRound(m); enter(m, [['red', 'punch']]);
  assert.equal(sb.lastClosed(m), null, 'not once something was entered in the next round');
  sb.undo(m); sb.start(m, 0);
  assert.equal(sb.lastClosed(m), null, 'nor once its clock was started');
});

test('each round keeps its own time left, also over a reload', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(m, 0); sb.endRound(m, 20000); sb.nextRound(m); sb.start(m, 0); sb.endRound(m, 50000);
  sb.resetRound(m);
  const back = sb.unpack(sb.pack(m, 0, 1, {}), 0, 1).match;
  assert.deepEqual([sb.lastClosed(back), sb.cutAt(back, 1)], [1, s(40)]);
});

test('a match ended while the next round only waits has all its rounds in the result', () => {
  const m = nextWith(play(sb.newMatch({ preset: 'wt' }), [['blue', 'head']]), [['blue', 'head']]);
  sb.nextRound(m);
  sb.answer(m, sb.advice(m).actions[0], 0);
  assert.equal(sb.result(m).text, 'Blue wins, 2 rounds to 0.');
});

test('a round won by a rule goes back to the points when the entries behind the rule are taken back', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(m, 0); enter(m, [['blue', 'turn-head', 2], ['blue', 'head']]);
  sb.answer(m, sb.advice(m).actions[0], 5000);
  assert.equal(sb.roundWinner(m, 1), 'blue');
  for (let i = 0; i < 3; i += 1) sb.undo(m);
  enter(m, [['red', 'punch']]);
  assert.equal(sb.statusLine(m), 'Round 1 is over: Blue 0, Red 1. Red wins the round.');
  assert.deepEqual(sb.roundsWon(sb.unpack(sb.pack(m, 0, 1, {}), 0, 1).match), { blue: 0, red: 1 }, 'also after a reload');

  const n = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(n, 0); enter(n, [['blue', 'turn-head'], ['blue', 'gamjeom', 5]]);
  sb.answer(n, sb.advice(n).actions[0], 5000);
  assert.equal(sb.roundWinner(n, 1), 'red');
  sb.undo(n);
  assert.equal(sb.roundWinner(n, 1), 'blue', 'four Gam-jeom do not lose a round');

  const tie = play(sb.newMatch({ preset: 'usa-aspiring' }), [['red', 'punch'], ['blue', 'punch']]);
  sb.answer(tie, sb.advice(tie).actions[0], 0);
  assert.equal(sb.roundWinner(tie, 1), 'blue');
  sb.undo(tie);
  assert.equal(sb.roundWinner(tie, 1), 'red', 'the round is not tied any more');
  sb.decideRound(tie, 1, 'blue');
  assert.equal(sb.roundWinner(tie, 1), 'blue', 'a winner chosen in the list stays');
});

test('an answer that comes after the round ran out does not end the next one', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring' });
  sb.start(m, 0); enter(m, [['blue', 'turn-head', 3]]);
  const note = sb.advice(m);
  sb.advance(m, s(500));
  sb.answer(m, note.actions[0], s(500));
  assert.deepEqual([m.round, m.phase, sb.roundsWon(m).blue], [2, 'round', 1]);
});

test('added up, the line after a round gives the total that the big numbers show', () => {
  const m = sb.newMatch({ preset: 'wt', system: 'sum' });
  play(m, [['blue', 'head', 3], ['blue', 'trunk']]); nextWith(m, [['red', 'punch']]);
  assert.deepEqual([sb.shown(m).blue, sb.shown(m).red], [11, 1]);
  assert.equal(sb.statusLine(m), 'Round 2 is over. All rounds so far: Blue 11, Red 1.');
  nextWith(m, [['red', 'head', 3], ['red', 'punch']]);
  sb.answer(m, sb.advice(m).actions[0], 0);
  assert.equal(sb.statusLine(m), 'Round 3 is over. All rounds so far: Blue 11, Red 11.');
  nextWith(m, [['red', 'punch']]); m.passed.push(sb.advice(m).id);
  assert.equal(sb.statusLine(m), 'No winner yet: Blue 0, Red 1 in the golden round.');
});

test('the rule books are named for a number of rounds only where they cover it', () => {
  const five = sb.newMatch({ preset: 'own', rounds: 5, round: 60, rest: 0 });
  play(five, [['blue', 'head']]); nextWith(five, [['blue', 'head']]); nextWith(five, [['blue', 'head']]);
  const won = sb.advice(five);
  assert.match(won.more[0], /^Who wins 3 of 5 rounds/);
  assert.equal(won.cite, null);
  assert.match(won.aside, /only for best of three\. For 5 rounds the board follows the same idea/);
  sb.nextRound(five); sb.start(five, 0); five.passed.push(won.id); enter(five, [['blue', 'turn-head', 3]]);
  assert.match(sb.advice(five).text, /rules for best of three the round ends by point gap/);
  assert.ok(sb.advice(five).aside);
  const three = nextWith(play(sb.newMatch({ preset: 'own', rounds: 3, round: 60, rest: 0 }), [['blue', 'head']]), [['blue', 'head']]);
  assert.match(sb.advice(three).cite, /Article 16, Explanation 2, p\. 47; .*Explanation 1\.2, p\. 40/);
  assert.equal(sb.advice(three).aside, '');
});

test('every note can be passed, and none speaks without points', () => {
  const m = sb.newMatch({ preset: 'own', points: false });
  enter(m, [['blue', 'turn-head', 9]]);
  assert.equal(sb.advice(m), null);
  const n = play(sb.newMatch({ preset: 'wt' }), []);
  assert.ok(sb.advice(n).pass);
  n.passed.push(sb.advice(n).id);
  assert.equal(sb.advice(n), null);
});

test('a match comes back from storage with its clock as far on as the time that went by', () => {
  const m = sb.newMatch({ preset: 'usa-aspiring', names: { blue: 'Mia' } });
  sb.start(m, 1000); sb.addEntry(m, 'blue', 'head', 2000);
  const text = sb.pack(m, 11000, 5e11, { sound: false, keys: true });
  const back = sb.unpack(text, 300, 5e11 + 4000);
  assert.equal(sb.leftAt(back.match.clock, 300), s(46), '10 seconds before the reload and 4 during it');
  assert.deepEqual([back.match.log.length, back.match.setup.names.blue, back.options], [1, 'Mia', { sound: false, keys: true }]);
  const slept = sb.unpack(text, 300, 5e11 + s(70));
  assert.deepEqual(sb.advance(slept.match, 300), ['round-over']);
  assert.equal(sb.leftAt(slept.match.clock, 300), s(10));
});

test('storage that is not ours, or was changed, is left aside', () => {
  const m = sb.newMatch({ preset: 'wt' }); enter(m, [['blue', 'head']]);
  const good = JSON.parse(sb.pack(m, 0, 1, {}));
  assert.ok(sb.unpack(JSON.stringify(good), 0, 1));
  const broken = [(d) => { d.v = 9; }, (d) => { d.match.log[0].points = 500; }, (d) => { d.match.log[0].kind = 'toString'; }, (d) => { d.match.phase = 'x'; }, (d) => { d.match.round = 7; },
    (d) => { d.match.setup.round = 1; }, (d) => { d.match.clock = null; }, (d) => { d.match.log = {}; }, (d) => { d.date = null; }];
  for (const change of broken) { const d = structuredClone(good); change(d); assert.equal(sb.unpack(JSON.stringify(d), 0, 1), null, String(change)); }
  for (const text of [null, '', '{', '[]', 'null']) assert.equal(sb.unpack(text, 0, 1), null);
});

test('the page shows the same points and round times as the board uses', async () => {
  const html = await readFile(new URL('../scoreboard.html', import.meta.url), 'utf8');
  const button = (side, kind) => html.match(new RegExp(`data-side="${side}" data-kind="${kind}">.*?<b>([^<]+)</b> <span>([^<]+)</span>`));
  for (const side of sb.SIDES) for (const [kind, { points }] of Object.entries(sb.KINDS)) {
    const [, big, small] = button(side, kind);
    if (kind === 'gamjeom') assert.equal(`${big} ${small}`, `Gam-jeom +1 ${sb.SIDE_NAMES[sb.other(side)]}`); else assert.equal(big, `+${points}`);
  }
  for (const [id, p] of Object.entries(sb.PRESETS)) {
    const text = html.match(new RegExp(`<option value="${id}">([^<]+)</option>`))[1];
    assert.ok(text.endsWith(`${p.rounds} × ${sb.clockText(s(p.round))}, rest ${sb.clockText(s(p.rest))}`), text);
  }
});
