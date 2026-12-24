/* The legs in a kick and in a step, over the whole way, against the official texts. The held poses are measured in the older tests too.
   Sources (the pages are the printed ones): World Taekwondo Federation, Poomsae Scoring Guidelines (pp. 33–35: the standing foot pivots on its ball
   during a front kick, its toes point backward at the end of a roundhouse and a side kick, a roundhouse kick circles level); Korea Taekwondo Association, Competition Rules 2026 (p. 38 and 40: a step brushes the
   floor, the ball of the foot first; p. 45: heel turned in advance is a mistake, the heel of a side kick is higher than the toes); German Taekwondo Union,
   Poomsae Cards 2025 (pp. 4–5: the standing foot of a front kick 45 to 90 degrees). ITF and ATA keep their own way: no text of theirs says this. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forms, motions} from './helpers/detailed-avatar.mjs';
import {add, footAxes, scale, sub} from '../js/animation/motion-math.js';

const other = {left: 'right', right: 'left'}, turn = (a, b) => ((b - a) % 360 + 540) % 360 - 180, flat = v => Math.hypot(v[0], v[2]);
const point = (l, z) => { const {fwd, up} = footAxes(l); return add(l.ankle, add(scale(fwd, z), scale(up, -.07))); }, ball = l => point(l, .10), heel = l => point(l, -.055);   // on the sole
const heading = p => Math.atan2(p[0], p[2]) * 180 / Math.PI;
const ways = (id, want) => { const m = motions[id]; return m.referencePlans.flatMap((plan, i) => want(plan) ? [{where: `${id} ${plan.entry?.n ?? i} (${i})`, index: i, plan, at: u => m.poseAtTime(plan.start + u * (m.CHAPTERS[i].at - plan.start))}] : []); };
const all = (tradition, want) => forms.filter(f => (f.organization === 'WT') === (tradition === 'wt')).flatMap(f => ways(f.id, want));
const front = p => p.kick && /front/.test(p.kick.type), side = p => p.kick && /side/.test(p.kick.type), round = p => p.kick && /roundhouse/.test(p.kick.type);
const line = p => Array.from({length: 101}, (_, k) => p.at(k / 100));
/* How far the standing foot points away from the kick, outward, and how far its ball has moved since the kicking foot left the floor. */
function standing({plan, at}) {
  const foot = plan.moving, S = other[foot], end = at(1), out = S === 'left' ? 1 : -1, hip = end.legs[foot].hip, aim = heading(sub(end.legs[foot].ankle, hip)), poses = line({at});
  const off = poses.findIndex((p, k) => k > 4 && p.legs[foot].ankle[1] > .25), before = out * turn(aim, poses[off].legs[S].yaw), after = out * turn(aim, end.legs[S].yaw);
  const spot = ball(end.legs[S]); return {before, after, pivot: Math.max(...poses.slice(off).filter(p => p.legs[S].ankle[1] < .08).map(p => flat(sub(ball(p.legs[S]), spot))))};
}

test('Kukkiwon front kick: the standing foot turns 45 to 90 degrees out, on its ball, and not before the kicking foot is up', () => {
  const kicks = all('wt', front); assert.equal(kicks.length, 52);
  for (const k of kicks) { const {before, after, pivot} = standing(k);
    assert.ok(after > 40 && after < 91, `${k.where}: it points ${after.toFixed(0)}° out`); assert.ok(before < 35 || Math.abs(after - before) < 1, `${k.where}: turned ${before.toFixed(0)}° in advance`);
    assert.ok(pivot < .012, `${k.where}: its ball slides ${(pivot * 100).toFixed(1)} cm`); }
  assert.ok(kicks.filter(k => { const {before, after} = standing(k); return after - before > 20; }).length > 40, 'most of them turn during the kick');
});

/* Heel turned in advance is a mistake (KTA, p. 45), and the step-by-step page says it as its fourth step: the foot turns while the lower leg goes out. */
test('Kukkiwon front kick: the standing foot waits until the knee is up', () => {
  const kicks = all('wt', p => front(p) && p.entry?.actions.filter(a => /kick/.test(a.type)).length === 1); assert.ok(kicks.length > 45);   // two kicks in one movement: the standing foot has just come down
  for (const k of kicks) {
    const S = other[k.plan.moving], poses = line(k), leg = i => poses[i].legs[k.plan.moving], yaw = i => poses[i].legs[S].yaw, lift = poses.findIndex((p, i) => i > 4 && leg(i).ankle[1] > .25);
    const folded = poses.reduce((c, p, i) => i > lift && bend(leg(i)) > bend(leg(c)) ? i : c, lift);
    assert.ok(Math.abs(turn(yaw(lift), yaw(folded))) < 4, `${k.where}: it has turned ${Math.abs(turn(yaw(lift), yaw(folded))).toFixed(0)}° while the knee is still coming up`);
  }
});

test('ITF and ATA front kick: the standing foot does not turn out', () => {
  const kicks = all('own', front); assert.equal(kicks.length, 16);
  for (const k of kicks) { const {before, after} = standing(k); assert.ok(after - before < 1, `${k.where}: it turns ${(after - before).toFixed(0)}° out`); }
});

/* Both texts that say it want the toes of the standing foot backward at the end (guidelines, pp. 34 and 35): more so than sideways, 135 degrees. Its leg is straight there (the same
   pages; cards, p. 5): the knee bends no more than it does in the figure's other straight legs. */
const bend = l => { const u = sub(l.knee, l.hip), v = sub(l.ankle, l.knee); return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
const backward = k => { const {after, pivot} = standing(k), knee = bend(k.at(1).legs[other[k.plan.moving]]); assert.ok(knee < 18, `${k.where}: the standing knee is bent ${knee.toFixed(0)}°`); assert.ok(after > 130, `${k.where}: the standing foot points ${after.toFixed(0)}° away from the kick`); assert.ok(pivot < .012, `${k.where}: its ball slides ${(pivot * 100).toFixed(1)} cm`); };

test('Kukkiwon side kick: the heel of the kicking foot is higher than its toes, and the standing foot points backward', () => {
  const kicks = all('wt', side); assert.equal(kicks.length, 18);
  for (const k of kicks) { const l = k.at(1).legs[k.plan.moving], low = Math.asin(-footAxes(l).fwd[1]) * 180 / Math.PI; assert.ok(low > 8 && low < 16, `${k.where}: the toes are ${low.toFixed(0)}° below the heel`); backward(k); }
});

test('Kukkiwon roundhouse kick: the knee comes up first, then the foot travels level to its target, and the standing foot points backward', () => {
  const kicks = all('wt', round); assert.equal(kicks.length, 2);
  for (const k of kicks) { backward(k);
    const poses = line(k).map(p => p.legs[k.plan.moving]), end = poses[100].ankle; let way = 0, n = 100;
    while (way < .4) { way += Math.hypot(...sub(poses[n].ankle, poses[n - 1].ankle)); n--; }
    const heights = poses.slice(n).map(l => l.ankle[1]), rise = Math.max(...heights) - Math.min(...heights);
    assert.ok(rise < .04, `${k.where}: over its last 40 cm the foot rises ${(rise * 100).toFixed(1)} cm`);
    assert.ok(poses[n].knee[1] > poses[n].hip[1] - .02, `${k.where}: the knee is up before the foot swings`);
    assert.ok(flat(sub(poses[n].ankle, end)) > .3, `${k.where}: it swings, it does not only arrive`);
  }
});

/* A step: the foot goes more than 60 cm over the floor. Not a landing after a kick, not a stamp (it is raised first), not a foot that stays on its ball. */
const step = p => !p.kick && p.moving && !['cat', 'crane'].includes(p.entry?.stance);
function walked({plan, at}) {
  const s = plan.moving, poses = Array.from({length: 401}, (_, k) => at(k / 400).legs[s]), way = l => flat(sub(ball(l), ball(poses[0]))), whole = way(poses[400]);
  const down = f => 401 - [...poses].reverse().findIndex(l => f(l)[1] > .004), high = Math.max(...poses.filter(l => way(l) > .3 * whole && flat(sub(ball(l), ball(poses[400]))) > .3 * whole).map(l => ball(l)[1]));
  return {whole, high, ball: down(ball), heel: down(heel)};
}

test('Kukkiwon steps: the foot passes low, as if it brushed the floor, and its ball comes down before its heel', () => {
  const steps = all('wt', step).filter(s => !motions[s.where.split(' ')[0]].referencePlans[s.index - 1]?.kick).map(s => ({...s, ...walked(s)})).filter(s => s.whole > .6 && s.high < .2 && s.ball < 401);
  assert.ok(steps.length > 130, `${steps.length} steps`);
  for (const s of steps) { assert.ok(s.high < .06, `${s.where}: the ball passes ${(s.high * 100).toFixed(1)} cm up`); assert.ok(s.heel >= s.ball, `${s.where}: ball at ${s.ball}, heel at ${s.heel} of 400`); }
  const first = steps.filter(s => s.heel - s.ball >= 6).length; assert.ok(first > .9 * steps.length, `the ball is clearly first in ${first} of ${steps.length}`);
});

test('Kukkiwon kicks: the kicking foot also comes down on its ball first', () => {
  const landings = all('wt', p => step({...p, moving: 'left'})).filter(s => { const last = motions[s.where.split(' ')[0]].referencePlans[s.index - 1]; return last?.kick && !s.plan.stamp && !/cross/.test(s.plan.entry?.stance ?? '') && (s.foot = last.moving); });
  let first = 0, late = 0; for (const s of landings) { const w = walked({plan: {moving: s.foot}, at: s.at}); if (w.heel < w.ball) late++; if (w.heel - w.ball >= 4) first++; }
  assert.ok(landings.length > 45, `${landings.length} landings`); assert.equal(late, 0, 'no heel first'); assert.ok(first > .8 * landings.length, `the ball is clearly first in ${first} of ${landings.length}`);
});
