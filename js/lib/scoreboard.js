/* Round timer and scoreboard: the official rounds, the clock, the points, and what the rule books say about a score. Pure functions,
   tested in Node; js/pages/scoreboard.js shows them. A match is one plain object that these functions change. Times are milliseconds,
   and `now` always comes from the page's clock: nothing counts ticks, so a round has its full length however seldom a page may look. */

export const SIDES = ['blue', 'red'];
export const SIDE_NAMES = { blue: 'Blue', red: 'Red' };
export const other = (side) => (side === 'blue' ? 'red' : 'blue');

/* USA Taekwondo: Kyorugi Competition Rules effective January 1, 2027, Article 7, p. 20.
   World Taekwondo: Competition Rules in force as of November 1, 2026, Article 7, p. 25. Seconds. */
export const PRESETS = {
  'usa-aspiring': { book: 'usa', rounds: 3, round: 60, rest: 30 },
  'usa-cadet': { book: 'usa', rounds: 3, round: 90, rest: 30 },
  'usa-senior': { book: 'usa', rounds: 3, round: 120, rest: 60 },
  wt: { book: 'wt', rounds: 3, round: 120, rest: 60 },
};
export const ROUND_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const ROUND_TIMES = [15, 20, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 270, 300, 360, 420, 480, 540];
export const REST_TIMES = [0, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300];
export const NAME_LENGTH = 20;

/* Points: Article 12.3 in both books (WT p. 33, USA Taekwondo p. 27). A Gam-jeom is a penalty: its point goes to the other side. */
export const KINDS = {
  punch: { points: 1, words: 'punch to the trunk' },
  trunk: { points: 2, words: 'kick to the trunk' },
  head: { points: 3, words: 'kick to the head' },
  'turn-trunk': { points: 4, words: 'turning kick to the trunk' },
  'turn-head': { points: 6, words: 'turning kick to the head' },
  gamjeom: { points: 1, words: 'Gam-jeom' },
};

export const LAST_SECONDS = 10000;
const GOLDEN = 60, INJURY = 60000;

/* ── Setup ── */

/** A setup with only known values, whatever came in from the form or from storage. */
export function cleanSetup(raw = {}) {
  const preset = Object.hasOwn(PRESETS, raw.preset) ? PRESETS[raw.preset] : null, pick = (list, value, fallback) => (list.includes(Number(value)) ? Number(value) : fallback);
  const times = preset || { rounds: pick(ROUND_COUNTS, raw.rounds, 3), round: pick(ROUND_TIMES, raw.round, 60), rest: pick(REST_TIMES, raw.rest, 30) };
  const name = (side) => String(raw.names?.[side] ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH);
  return {
    preset: preset ? raw.preset : 'own', rounds: times.rounds, round: times.round, rest: times.rest,
    points: raw.points !== false, system: raw.system === 'sum' ? 'sum' : 'rounds', names: { blue: name('blue'), red: name('red') },
  };
}

export function newMatch(setup) {
  const s = cleanSetup(setup);
  return {
    setup: s, round: 1, phase: 'round',              // round: its clock stands or runs · rest · over: no rest follows · end: the person ended the match
    clock: { left: s.round * 1000, since: null },    // since: when it was started, or null while it stands
    cuts: {},                                        // what was left on the clock when each round was closed
    injury: null, golden: false, log: [], next: 1,
    decided: {}, grounds: {},                        // winners of rounds that the person chose, and the rule it was for: see decision()
    winner: null, why: '', cutShort: false,          // cutShort: the match was already won when it was ended inside another round, which does not count
    passed: [],                                      // notes answered with "go on"
  };
}

/* ── Clock ── */

export const leftAt = (clock, now) => (clock.since === null ? clock.left : Math.max(0, clock.left - (now - clock.since)));
export const runs = (m) => (m.injury || m.clock).since !== null;
const hold = (clock, now) => { clock.left = leftAt(clock, now); clock.since = null; };
export const isGolden = (m) => m.golden && m.round > m.setup.rounds;
const isLast = (m) => m.round >= m.setup.rounds + (m.golden ? 1 : 0);
export const isOver = (m) => m.phase === 'end' || (m.phase === 'over' && isLast(m));
/** How many rounds are over. */
const closed = (m) => (m.phase === 'round' || m.cutShort ? m.round - 1 : m.round);
const fullTime = (m) => (m.phase === 'rest' ? (isGolden({ ...m, round: m.round + 1 }) ? GOLDEN : m.setup.rest) : isGolden(m) ? GOLDEN : m.setup.round) * 1000;
export const isFresh = (m) => m.phase === 'round' && m.clock.since === null && m.clock.left === fullTime(m);
/** The next round is ready, and nothing has happened in it yet. */
const isWaiting = (m) => m.round > 1 && isFresh(m) && !m.log.some((e) => e.round === m.round);
export const hasStarted = (m) => m.log.length > 0 || m.round > 1 || !isFresh(m);

export function start(m, now) { if (m.phase === 'round' && !m.injury && m.clock.since === null && m.clock.left > 0) m.clock.since = now; }
export function stop(m, now) { if (m.phase === 'round') hold(m.clock, now); }

/** Seconds given back or taken away, because the clock was stopped or started late. */
export function correct(m, seconds, now) {
  if (m.injury || !['round', 'rest'].includes(m.phase)) return;
  m.clock.left = Math.min(fullTime(m), Math.max(0, leftAt(m.clock, now) + seconds * 1000));
  if (m.clock.since !== null) m.clock.since = now;
}

/** The round is over at the moment `at`; its rest starts then, not when somebody notices. */
function close(m, at, cut) {
  m.cuts[m.round] = cut;
  const rest = !isLast(m) && m.setup.rest > 0;
  m.phase = rest ? 'rest' : 'over';
  m.clock = { left: rest ? m.setup.rest * 1000 : 0, since: rest ? at : null };
}
export function endRound(m, now) { if (m.phase === 'round') { m.injury = null; close(m, now, leftAt(m.clock, now)); } }

/** The next round, ready and waiting for a press. */
export function nextRound(m) {
  if (m.phase === 'round' || isLast(m)) return;
  m.round += 1; m.phase = 'round'; m.winner = null; m.why = ''; m.cutShort = false;
  m.clock = { left: fullTime(m), since: null };
}
export const hasNext = (m) => m.phase !== 'round' && !isLast(m);

export const cutAt = (m, round) => m.cuts[round] || 0;
/** The round that can be opened again, or null: the one just closed, also while the next one only waits, because a dispute can last longer than the rest. */
export const lastClosed = (m) => (m.phase !== 'round' ? m.round : isWaiting(m) ? m.round - 1 : null);
/** Back into that round, with the time it had left. */
export function reopen(m) {
  const round = lastClosed(m);
  if (!round) return;
  if (round <= m.setup.rounds) m.golden = false;   // the golden round was only planned
  m.round = round; m.phase = 'round'; m.clock = { left: cutAt(m, round), since: null }; m.injury = null; m.winner = null; m.why = ''; m.cutShort = false;
  decideRound(m, round, null);
}
/** The round that is on, or else the last closed one, from its start, with or without the points entered in it. */
export function resetRound(m, { points = false } = {}) {
  reopen(m); m.injury = null; m.clock = { left: fullTime(m), since: null };
  if (!points) return;
  m.log = m.log.filter((e) => e.round !== m.round);
  m.passed = m.passed.filter((id) => !id.startsWith(`${m.round}:`));
}

/** One minute for an injury: WT Article 19.1.2, p. 55; USA Taekwondo Article 19.1.2, p. 46. The round's clock stands meanwhile. */
export function startInjury(m, now) { if (m.phase === 'round') { hold(m.clock, now); m.injury = { left: INJURY, since: now }; } }
export function endInjury(m) { m.injury = null; }

/** Brings the match up to `now` and returns what happened since the last look, oldest first. */
export function advance(m, now) {
  const events = [];
  if (m.injury && m.injury.since !== null && leftAt(m.injury, now) === 0) { m.injury = { left: 0, since: null }; events.push('injury-over'); }
  while (m.clock.since !== null && leftAt(m.clock, now) === 0) {
    const at = m.clock.since + m.clock.left;
    if (m.phase === 'round') { close(m, at, 0); events.push('round-over'); } else { nextRound(m); events.push('rest-over'); }
  }
  return events;
}

export const inLastSeconds = (m, now) => !m.injury && m.phase === 'round' && !isFresh(m) && leftAt(m.clock, now) <= LAST_SECONDS;

/** The tones that are due from now on, in seconds: they are handed to the sound system ahead of time, so a busy or hidden page is not late. */
export function tonePlan(m, now) {
  const clock = m.injury || m.clock;
  if (clock.since === null) return [];
  const left = leftAt(clock, now), plan = [];
  if (left > LAST_SECONDS) plan.push({ in: (left - LAST_SECONDS) / 1000, tone: 'soon' });
  plan.push({ in: left / 1000, tone: m.phase === 'rest' && !m.injury ? 'ready' : 'over' });
  return plan;
}

/** performance.now(), plus the time a phone was asleep: some browsers leave that out. Call look(true) when the page comes back. */
export function pageClock(perf, date) {
  let extra = 0, seenPerf = perf(), seenDate = date();
  return {
    now: () => perf() + extra,
    look(back) {
      const p = perf(), d = date(), lost = (d - seenDate) - (p - seenPerf);
      if (back && lost > 1000) extra += lost;
      seenPerf = p; seenDate = d;
    },
  };
}

/* ── Points ── */

export function addEntry(m, side, kind, now) {
  const entry = { n: m.next++, round: m.round, side, kind, points: KINDS[kind].points, left: m.phase === 'round' ? leftAt(m.clock, now) : cutAt(m, m.round), late: m.phase !== 'round' };
  m.log.push(entry);
  return entry;
}
export const undo = (m) => m.log.pop() || null;
/** A Gam-jeom in the last 10 seconds gives 1 or 2 points. Whatever was chosen, the question does not come again. */
export function setGamjeom(m, n, points) {
  const e = m.log.find((x) => x.n === n);
  if (!e) return;
  e.points = points;
  if (!m.passed.includes(lateId(e))) m.passed.push(lateId(e));
}
export const isLateGamjeom = (e) => e.kind === 'gamjeom' && e.left <= LAST_SECONDS;
const lateId = (e) => `${e.round}:late-${e.n}`;
export const scorer = (e) => (e.kind === 'gamjeom' ? other(e.side) : e.side);

/** Points, Gam-jeom and points from turning kicks of one round, or of all rounds before a golden round. */
export function tally(m, round = null) {
  const t = { blue: 0, red: 0, gamjeom: { blue: 0, red: 0 }, turning: { blue: 0, red: 0 }, punches: { blue: 0, red: 0 } };
  for (const e of m.log) {
    if (round === null ? e.round > m.setup.rounds : e.round !== round) continue;
    t[scorer(e)] += e.points;
    if (e.kind === 'gamjeom') t.gamjeom[e.side] += 1;
    if (e.kind.startsWith('turn-')) t.turning[e.side] += e.points;
    if (e.kind === 'punch') t.punches[e.side] += 1;
  }
  return t;
}
/** What the big numbers show: this round where rounds are won one by one and in a golden round, else all rounds. */
export const shown = (m) => tally(m, m.setup.system === 'rounds' || isGolden(m) ? m.round : null);
const ahead = (t) => (t.blue === t.red ? null : t.blue > t.red ? 'blue' : 'red');
/** Whether the reason for a choice is still there: an entry may have been taken back since. A choice from the list has no such reason and stays. */
const HOLDS = {
  gap: (m, round, side) => { const t = tally(m, round); return t[side] - t[other(side)] >= 15; },
  penalties: (m, round, side) => firstPenalized(m, 5, round) === other(side),
  tie: (m, round) => ahead(tally(m, round)) === null,
};
/** The winner of a round that the person chose, or null when the points decide. */
export function decision(m, round) {
  const side = m.decided[round], holds = HOLDS[m.grounds[round]];
  return side && (!holds || holds(m, round, side)) ? side : null;
}
export const roundWinner = (m, round) => decision(m, round) || ahead(tally(m, round));
export function roundsWon(m) {
  const won = { blue: 0, red: 0 };
  for (let r = 1; r <= Math.min(closed(m), m.setup.rounds); r += 1) { const w = roundWinner(m, r); if (w) won[w] += 1; }
  return won;
}
export function decideRound(m, round, side, ground = '') {
  delete m.decided[round]; delete m.grounds[round];
  if (SIDES.includes(side)) m.decided[round] = side;
  if (SIDES.includes(side) && ground) m.grounds[round] = ground;
}
export function endMatch(m, side, why, now) {
  const waiting = isWaiting(m), inside = m.phase === 'round' && !waiting;
  if (waiting) m.round -= 1;   // the match ended with the round before
  if (inside) m.cuts[m.round] = leftAt(m.clock, now);
  m.injury = null; m.cutShort = inside && why === 'rounds';
  m.phase = 'end'; m.clock = { left: 0, since: null }; m.winner = side; m.why = why;
}
/** One minute of rest, then one minute in which the first 2 points win: WT Article 7.1.1, p. 25, and Article 15.1 to 15.3, p. 43. */
export function addGoldenRound(m, now) { m.golden = true; m.phase = 'rest'; m.clock = { left: GOLDEN * 1000, since: now }; }

/* ── What the rules say ── */

const BOOKS = { usa: 'USA Taekwondo’s rules', wt: 'World Taekwondo’s rules' };
const bookOf = (m) => PRESETS[m.setup.preset]?.book || 'both';
/** Both books write their rules for single rounds only for best of three. */
const outsideBooks = (m) => m.setup.system === 'rounds' && m.setup.rounds !== 3;
const rules = (m) => (BOOKS[bookOf(m)] || 'World Taekwondo’s and USA Taekwondo’s rules') + (outsideBooks(m) ? ' for best of three' : '');
const cite = (m, wt, usa) => ({ wt: `World Taekwondo, ${wt}`, usa: `USA Taekwondo, ${usa}`, both: `World Taekwondo, ${wt}; USA Taekwondo, ${usa}` })[bookOf(m)];
const wins = (side) => `${SIDE_NAMES[side]} wins`;
const seniors = (m) => `The rules leave the point gap out in the semifinals and finals of ${bookOf(m) === 'usa' ? 'the World Class senior' : 'the senior'} division.`;

/** The side that was first to have `count` Gam-jeom, in one round or in all. */
function firstPenalized(m, count, round = null) {
  const n = { blue: 0, red: 0 };
  for (const e of m.log) if (e.kind === 'gamjeom' && (round === null ? e.round <= m.setup.rounds : e.round === round) && (n[e.side] += 1) === count) return e.side;
  return null;
}

/* Each rule looks at the match and returns a note or null. `id` starts with the round, so that a note answered with "go on" stays away
   for that round. `actions` are what the person may choose; nothing happens by itself. */
const NOTES = [
  function lateGamjeom(m) {
    // Not only the last entry: in these seconds the next hit often comes before there is time to answer.
    const e = m.log.filter((x) => isLateGamjeom(x) && x.points === 1 && x.round === m.round && !m.passed.includes(lateId(x))).pop();
    if (!e) return null;
    const [by, to] = [SIDE_NAMES[e.side], SIDE_NAMES[other(e.side)]];
    return {
      id: lateId(e), text: `Gam-jeom in the last 10 seconds: 2 points for ${to} if ${by} crossed the line, fell or avoided the fight.`,
      more: [`${entryTime(m, e)}: ${entryWords(e)}.`, 'It still counts as one Gam-jeom. Every other penalty gives 1 point, also in the last 10 seconds.'],
      cite: cite(m, 'Article 12.3.5.1, p. 33', 'Article 12.3.5.1, p. 28'),
      actions: [{ do: 'double', n: e.n, label: 'Make it 2 points' }], pass: 'Leave it at 1 point',
    };
  },
  function goldenPoint(m) {
    if (!isGolden(m)) return null;
    const t = tally(m, m.round), side = goldenWinner(m);
    return side ? {
      id: `${m.round}:golden-${side}`, text: `${SIDE_NAMES[side]} has ${t[side]} points in the golden round: under ${rules(m)} the match is won.`,
      more: ['The first to have 2 points in the golden round wins. Two Gam-jeom against the other side give 2 points as well.'],
      cite: cite(m, 'Article 15.3, p. 43', 'Article 15.3, p. 36'), actions: [{ do: 'end', side, why: 'golden', label: `End the match: ${wins(side)}` }],
    } : null;
  },
  function goldenTie(m) {
    if (!isGolden(m) || m.phase !== 'over' || goldenWinner(m)) return null;
    const golden = tally(m, m.round), before = { blue: 0, red: 0 }, all = tally(m), gam = (s) => all.gamjeom[s] + golden.gamjeom[s];
    for (let r = 1; r <= m.setup.rounds; r += 1) { const w = ahead(tally(m, r)); if (w) before[w] += 1; }
    return {
      id: `${m.round}:golden-tie`, text: `Nobody has 2 points after the golden round. The rules look first at who scored with a punch in it: ${pair(golden.punches)}.`,
      more: ['If that decides nothing, these follow, in this order:', 'more hits counted by the electronic gear in the golden round',
        `more of the first rounds won: ${pair(before)}`, `fewer Gam-jeom in all rounds: ${pair({ blue: gam('blue'), red: gam('red') })}`, 'the decision of the referee and the judges'],
      cite: cite(m, 'Article 15.4, p. 43', 'Article 15.4, p. 36'), actions: SIDES.map((side) => ({ do: 'end', side, why: 'choice', label: wins(side) })), pass: 'Leave it open',
    };
  },
  function penaltiesInRound(m) {
    const loser = m.setup.system === 'rounds' && !decision(m, m.round) && firstPenalized(m, 5, m.round);
    if (!loser) return null;
    const side = other(loser), open = m.phase === 'round';
    if (!open && roundWinner(m, m.round) === side) return null;
    return {
      id: `${m.round}:five-${loser}`, text: `${SIDE_NAMES[loser]} has 5 Gam-jeom in this round: under ${rules(m)} ${SIDE_NAMES[side]} wins the round.`,
      more: ['This holds in the best-of-three system, whatever the points are.'], cite: cite(m, 'Article 14.7.1, p. 37', 'Article 14.7.1, p. 32'),
      actions: [{ do: open ? 'close' : 'decide', round: m.round, side, ground: 'penalties', label: `${open ? 'End the round: ' : ''}${wins(side)}${open ? '' : ` round ${m.round}`}` }],
    };
  },
  function gapInRound(m) {
    if (m.setup.system !== 'rounds' || m.phase !== 'round') return null;
    const t = tally(m, m.round), side = ahead(t), gap = Math.abs(t.blue - t.red);
    return gap >= 15 ? {
      id: `${m.round}:gap-${side}`, text: `${SIDE_NAMES[side]} leads by ${gap} in this round: under ${rules(m)} the round ends by point gap.`,
      more: ['In the best-of-three system a lead of 15 points ends the round.', seniors(m)],
      cite: cite(m, 'Article 16, Explanation 3, p. 47', 'Article 16, Explanation 1.3, p. 40'),
      actions: [{ do: 'close', round: m.round, side, ground: 'gap', label: `End the round: ${wins(side)}` }],
    } : null;
  },
  function penaltiesInMatch(m) {
    const loser = m.setup.system === 'sum' && !isGolden(m) && firstPenalized(m, 10);
    if (!loser || (isOver(m) && ahead(tally(m)) === other(loser))) return null;
    return {
      id: `0:ten-${loser}`, text: `${SIDE_NAMES[loser]} has 10 Gam-jeom: under ${rules(m)} ${SIDE_NAMES[other(loser)]} wins the match.`,
      more: ['The Gam-jeom of all rounds count together, whatever the points are.'], cite: cite(m, 'Article 14.7 and 14.8, p. 37', 'Article 14.7, p. 32'),
      actions: [{ do: 'end', side: other(loser), why: 'penalties', label: `End the match: ${wins(other(loser))}` }],
    };
  },
  function gapInMatch(m) {
    // Three rounds: from the end of the second. Two rounds: from the end of the first, which only USA Taekwondo writes down. No other number is in the rules.
    const from = { 2: 1, 3: 2 }[m.setup.rounds];
    if (m.setup.system !== 'sum' || !from || closed(m) < from || isOver(m) || isGolden(m)) return null;
    const t = tally(m), side = ahead(t), gap = Math.abs(t.blue - t.red), two = m.setup.rounds === 2;
    return gap >= 20 ? {
      id: `0:gap-${side}`, text: `${SIDE_NAMES[side]} leads by ${gap}: under ${two ? BOOKS.usa : rules(m)} the match ends by point gap.`,
      more: [`A lead of 20 points ends the match from the end of round ${from} on.`, seniors(m)],
      cite: two ? 'USA Taekwondo, Article 16, Explanation 1.3, p. 40' : cite(m, 'Article 16, Explanation 3, p. 47', 'Article 16, Explanation 1.3, p. 40'),
      actions: [{ do: 'end', side, why: 'gap', label: `End the match: ${wins(side)}` }],
    } : null;
  },
  function tiedRound(m) {
    if (m.setup.system !== 'rounds' || m.phase === 'round' || roundWinner(m, m.round)) return null;
    const t = tally(m, m.round), first = m.log.find((e) => e.round === m.round && e.kind !== 'gamjeom');
    return {
      id: `${m.round}:tie`, text: `Round ${m.round} is tied, ${t.blue} to ${t.red}. The rules look first at the points from turning kicks: ${pair(t.turning)}.`,
      more: ['If that decides nothing, these follow, in this order:', `who scored first with the electronic gear, without Gam-jeom${first ? `: ${SIDE_NAMES[first.side]} in your list` : ''}`,
        'more hits without points, counted by the electronic gear', 'the first of these hits', 'the decision of the judges, or of the judges and the referee'],
      cite: cite(m, 'Article 15.5, p. 43', 'Article 15.5, p. 36'), actions: SIDES.map((side) => ({ do: 'decide', round: m.round, side, ground: 'tie', label: `${wins(side)} round ${m.round}` })), pass: 'Decide later',
    };
  },
  function matchWon(m) {
    if (m.setup.system !== 'rounds' || isOver(m)) return null;
    const won = roundsWon(m), need = Math.floor(m.setup.rounds / 2) + 1, side = SIDES.find((s) => won[s] >= need);
    return side ? {
      id: `0:won-${side}`, text: `${SIDE_NAMES[side]} has won ${won[side]} rounds: the match is decided.`,
      more: [`Who wins ${need} of ${m.setup.rounds} rounds wins the match. You can still go on with round ${closed(m) + 1}, for practice.`],
      cite: outsideBooks(m) ? null : cite(m, 'Article 16, Explanation 2, p. 47', 'Article 16, Explanation 1.2, p. 40'), actions: [{ do: 'end', side, why: 'rounds', label: `End the match: ${wins(side)}` }],
    } : null;
  },
  function tiedMatch(m) {
    if (m.setup.system !== 'sum' || m.golden || m.phase !== 'over' || !isLast(m)) return null;
    const t = tally(m);
    return t.blue === t.red ? {
      id: `${m.round}:sum-tie`, text: `The match is tied, ${t.blue} to ${t.red}: under ${rules(m)} a golden round of one minute decides.`,
      more: ['It starts at 0 to 0, and the first to have 2 points wins.', 'World Taekwondo gives one minute of rest before it. You can skip the rest.'],
      cite: cite(m, 'Article 7.1.1, p. 25, and Article 15.1 to 15.3, p. 43', 'Article 15.1 to 15.3, p. 36'),
      actions: [{ do: 'golden', label: 'Play the golden round' }, ...SIDES.map((side) => ({ do: 'end', side, why: 'choice', label: wins(side) }))], pass: 'Leave it a tie',
    } : null;
  },
];
const goldenWinner = (m) => { const t = tally(m, m.round), side = ahead(t); return side && t[side] >= 2 ? side : null; };
const pair = (t) => `Blue ${t.blue}, Red ${t.red}`;

/** The one note that matters now, or null. `aside` says so when the books do not cover this number of rounds. */
export function advice(m) {
  if (!m.setup.points || m.phase === 'end') return null;
  const note = NOTES.map((rule) => rule(m)).find((n) => n && !m.passed.includes(n.id));
  if (!note) return null;
  const count = m.setup.rounds === 1 ? 'one round' : `${m.setup.rounds} rounds`;
  const aside = outsideBooks(m) && !note.id.includes(':late-') ? `The rules describe this only for best of three. For ${count} the board follows the same idea.` : '';
  return { pass: 'Go on', aside, ...note };
}
/** What the person chose in a note. */
export function answer(m, action, now) {
  if (action.do === 'double') setGamjeom(m, action.n, 2);
  if (action.do === 'close' || action.do === 'decide') decideRound(m, action.round, action.side, action.ground);
  if (action.do === 'close' && action.round === m.round) endRound(m, now);   // the time may have run out while the question was open
  if (action.do === 'end') endMatch(m, action.side, action.why, now);
  if (action.do === 'golden') addGoldenRound(m, now);
}

/* ── Words ── */

/** 90,000 → "1:30". A part of a second still counts as one, so 0:00 is shown only when the time is up. */
export function clockText(ms) { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
export function timeWords(seconds) {
  const m = Math.floor(seconds / 60), s = seconds % 60, n = (v, word) => (v ? `${v} ${word}${v === 1 ? '' : 's'}` : '');
  return [n(m, 'minute'), n(s, 'second')].filter(Boolean).join(' ') || 'none';
}
export const roundName = (m, round = m.round) => (round > m.setup.rounds ? 'Golden round' : `Round ${round}`);
export const entryWords = (e) => `${SIDE_NAMES[e.side]}, ${KINDS[e.kind].words}, +${e.points}${e.kind === 'gamjeom' ? ` for ${SIDE_NAMES[other(e.side)]}` : ''}`;
export const entryTime = (m, e) => `${roundName(m, e.round)}, ${e.late ? 'after the round' : `${clockText(e.left)} left`}`;

/** The line over the clock. */
export function stateWords(m, now) {
  if (m.injury) return `Injury time. ${roundName(m)} stands at ${clockText(m.clock.left)}`;
  if (m.phase === 'rest') return m.golden ? 'Rest, then the golden round' : `Rest, then round ${m.round + 1}`;
  if (m.phase !== 'round') return isOver(m) ? (m.setup.points ? 'The match is over' : 'All rounds are done') : `${roundName(m)} is over`;
  const name = isGolden(m) ? 'Golden round' : `Round ${m.round} of ${m.setup.rounds}`;
  if (m.clock.since !== null) return inLastSeconds(m, now) ? `${name}: last 10 seconds` : name;
  return `${name}: ${isFresh(m) ? 'ready' : 'stopped'}`;
}

/** Who won, once the match is over: { side, text }. */
export function result(m) {
  if (!isOver(m) || !m.setup.points) return null;
  const won = roundsWon(m), all = tally(m), byRounds = m.setup.system === 'rounds', t = byRounds ? won : all;
  const side = m.phase === 'end' ? m.winner : isGolden(m) ? goldenWinner(m) : ahead(t);
  if (!side && isGolden(m)) return { side: null, text: `No winner yet: ${pair(tally(m, m.round))} in the golden round.` };
  if (!side) return { side: null, text: byRounds ? `No winner yet: rounds won ${pair(won)}.` : `No winner yet: ${pair(all)}.` };
  const [a, b] = [t[side], t[other(side)]], count = byRounds ? `${a} ${a === 1 ? 'round' : 'rounds'} to ${b}` : `${a} to ${b}`;
  const how = { gap: `by point gap, ${count}`, golden: 'in the golden round', penalties: `because ${SIDE_NAMES[other(side)]} has 10 Gam-jeom`, choice: 'by decision' }[m.why || (isGolden(m) ? 'golden' : '')];
  return { side, text: how ? `${wins(side)} ${how}.` : `${wins(side)}, ${count}.` };
}

/** The score of one round in words, with its winner where every round has one. */
export function roundWords(m, round) {
  const w = m.setup.system === 'rounds' ? roundWinner(m, round) : null;
  return `${pair(tally(m, round))}.${w ? ` ${wins(w)} the round.` : ''}`;
}
/** What the line under the clock says when no rule has anything to say. */
export function statusLine(m) {
  const res = result(m), last = m.log[m.log.length - 1];
  if (res) return res.text;
  if (isOver(m)) return 'Press Start again for the same rounds.';
  if (!m.setup.points) return m.phase === 'rest' ? `${roundName(m)} is over. The next one waits for you.` : '';
  // Added up, the line gives the same total as the big numbers.
  if (m.phase !== 'round') return m.setup.system === 'sum' ? `${roundName(m)} is over. All rounds so far: ${pair(tally(m))}.` : `${roundName(m)} is over: ${roundWords(m, m.round)}`;
  return last ? `Last entry: ${entryWords(last)} (${entryTime(m, last)})` : 'No points yet.';
}

/** What the big button does in this state. */
export function mainButton(m) {
  if (m.injury) return { do: 'injury-end', label: 'End injury time' };
  if (m.phase === 'rest') return { do: 'next', label: 'Skip the rest' };
  if (m.phase !== 'round') return isOver(m) ? (m.setup.points ? { do: 'more', label: 'Result and list' } : { do: 'again', label: 'Start again' }) : { do: 'next', label: `Go to round ${m.round + 1}` };
  if (m.clock.since !== null) return { do: 'stop', label: 'Stop' };
  if (m.clock.left === 0) return { do: 'close', label: `End ${roundName(m).toLowerCase()}` };
  return { do: 'start', label: isFresh(m) ? `Start ${roundName(m).toLowerCase()}` : 'Go on' };
}

/* ── Kept over a reload ── */

const VERSION = 1;
/** The match as text. The clocks are stored with what is left and the time of day, because performance.now() starts again with the page. */
export function pack(m, now, date, options) {
  const clock = (c) => c && { left: leftAt(c, now), runs: c.since !== null };
  return JSON.stringify({ v: VERSION, date, options, match: { ...m, clock: clock(m.clock), injury: clock(m.injury) } });
}
/** The stored match, its clocks as far on as the time that went by; null when the text is not one of ours. */
export function unpack(text, now, date) {
  try {
    const saved = JSON.parse(text), m = saved.match, fresh = newMatch(m.setup), gone = Math.max(0, date - saved.date);
    const number = (v) => Number.isFinite(v) && v >= 0, whole = (v) => Number.isInteger(v) && v > 0;
    const clock = (c) => ({ left: c.left, since: c.runs && c.left > 0 ? now - gone : null });
    const entry = (e) => whole(e.n) && whole(e.round) && SIDES.includes(e.side) && Object.hasOwn(KINDS, e.kind) && whole(e.points) && e.points <= 6 && number(e.left);
    if (saved.v !== VERSION || !Number.isFinite(saved.date) || JSON.stringify(fresh.setup) !== JSON.stringify(m.setup)) return null;
    if (!whole(m.round) || m.round > fresh.setup.rounds + 1 || !['round', 'rest', 'over', 'end'].includes(m.phase) || !number(m.clock.left)) return null;
    if (!m.log.every(entry) || !whole(m.next) || !m.passed.every((id) => typeof id === 'string') || (m.injury && !number(m.injury.left))) return null;
    const only = (list, good) => Object.fromEntries(Object.entries(list).filter(([round, v]) => whole(Number(round)) && good(v)));
    const match = {
      ...fresh, round: m.round, phase: m.phase, clock: clock(m.clock), cuts: only(m.cuts, number), injury: m.injury ? clock(m.injury) : null, golden: m.golden === true,
      log: m.log.map(({ n, round, side, kind, points, left, late }) => ({ n, round, side, kind, points, left, late: late === true })), next: m.next,
      decided: only(m.decided, (v) => SIDES.includes(v)), grounds: only(m.grounds, (v) => Object.hasOwn(HOLDS, v)), winner: SIDES.includes(m.winner) ? m.winner : null, why: typeof m.why === 'string' ? m.why : '', cutShort: m.cutShort === true, passed: [...m.passed],
    };
    return { match, options: { sound: saved.options?.sound !== false, keys: saved.options?.keys !== false } };
  } catch { return null; }
}
