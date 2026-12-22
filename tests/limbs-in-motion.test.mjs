/* Limbs on the way from pose to pose, in all 23 lessons: what the held poses can't show.
   - No arm goes through the other, or more than the cloth into it. Four moves had one slide through a forearm for an instant, near the
     start or the end.
   - The chest winds up before a hand technique and comes round with it.
   - The legs, thighs included, brush by no more than their cloth.
   - The head turns no further on the chest than a neck does, 65°.
   - A foot turns about its shin no further than a bent knee and an ankle let it, 60°.
   - A foot off the floor hangs from the ankle. It used to be held flat in a step, folded up to 31° from the shin.
   Arms and legs are lines and bars of about their drawn size. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motions, forms, json} from './helpers/detailed-avatar.mjs';
import {narratedMotion} from '../js/animation/narrated-motion.js';
import {add, sub, scale, dot, norm, clamp, footAxes, rotY} from '../js/animation/motion-math.js';

const sides = ['left', 'right'], deg = c => Math.acos(clamp(c, -1, 1)) * 180 / Math.PI, square = (v, n) => sub(v, scale(n, dot(v, n)));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* Where two bars come nearest: how far along each, the way from the first to the second, and the line square to both. */
function nearest(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), D = a * e - b * b;
  let s = D > 1e-9 ? clamp((b * f - c * e) / D, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  return {s, t, way: sub(add(p2, scale(d2, t)), add(p1, scale(d1, s))), n: cross(norm(d1), norm(d2))};
}
/* Every move of a lesson on its own clock, 60 times a second while it moves. */
function* moments(id) {
  const m = motions[id];
  for (let i = 1; i < m.CHAPTERS.length; i++) { const c = m.CHAPTERS[i]; for (let t = c.start; t <= c.at + .02; t += 1 / 60) yield {where: `${id} pose ${i + 1} at ${((t - c.start) / (c.at - c.start)).toFixed(2)} of the way`, i, first: t === c.start, p: m.poseAtTime(t)}; }
}

/* The deepest pair beyond what the held poses at the two ends of the move have. */
const deepest = (now, held) => Object.entries(now).map(([k, d]) => [k, d - held[k]]).reduce((a, b) => b[1] > a[1] ? b : a);
const heldBy = (a, b) => Object.fromEntries(Object.keys(a).map(k => [k, Math.max(0, a[k], b[k])]));

/* ── arms ── the forearms with their hands, and each forearm against the other upper arm */
const arm = a => ({upper: [a.shoulder, a.elbow], fore: [a.elbow, add(a.wrist, scale(norm(sub(a.wrist, a.elbow)), a.open > .5 ? .15 : .085))]});
/* The side each pair crosses on, or null where they don't cross; the arms went through each other when it changes while they cross. */
function crossed(p) {
  const L = arm(p.arms.left), R = arm(p.arms.right);
  return [[L.fore, R.fore], [L.fore, R.upper], [L.upper, R.fore]].map(([a, b]) => { const g = nearest(...a, ...b); return g.s > 0 && g.s < 1 && g.t > 0 && g.t < 1 && Math.hypot(...g.n) > .1 ? {n: g.n, d: dot(g.way, g.n)} : null; });
}
const through = (was, now) => was.some((b, k) => b && now[k] && dot(b.n, now[k].n) > 0 && b.d * now[k].d < 0);
/* How deep each part of one arm is in each part of the other: the sleeves and hands as bars. (A hand lying on a sleeve is inside its bar.) */
const ARM = {upper: .058, fore: .048, hand: .035}, parts = a => ({upper: [add(a.shoulder, scale(sub(a.elbow, a.shoulder), .35)), a.elbow], fore: [a.elbow, a.wrist], hand: [a.wrist, add(a.wrist, scale(norm(sub(a.wrist, a.elbow)), a.open > .5 ? .15 : .085))]});
function arms(p) { const L = parts(p.arms.left), R = parts(p.arms.right), out = {}; for (const a in ARM) for (const b in ARM) out[`${a} and ${b}`] = ARM[a] + ARM[b] - Math.hypot(...nearest(...L[a], ...R[b]).way); return out; }

test('no arm goes through the other at any moment of any move, nor more than 2.5 cm further into it than the held poses have it', () => {
  let looked = 0, control = 0;
  for (const {id} of forms) { let was = null, held;
    for (const {where, i, first, p} of moments(id)) {
      const now = crossed(p); if (was && !first) { looked++; assert.ok(!through(was, now), `${where}: one arm goes through the other`); } was = now;
      if (first) { const c = motions[id].CHAPTERS[i]; held = heldBy(arms(p), arms(motions[id].poseAtTime(c.at))); }
      const [pair, d] = deepest(arms(p), held); assert.ok(d < .025, `${where}: ${pair} are ${(d * 100).toFixed(1)} cm in each other`);
      // Negative control: the left arm carried 8 cm toward the right one.
      const l = p.arms.left, toward = norm(sub(p.arms.right.elbow, l.elbow)); if (deepest(arms({...p, arms: {...p.arms, left: {...l, elbow: add(l.elbow, scale(toward, .08)), wrist: add(l.wrist, scale(toward, .08))}}}), held)[1] > .025) control++;
    }
  }
  assert.ok(looked > 60000, `${looked} moments`); assert.ok(control > 2000, `8 cm nearer, only ${control} moments are seen`);
});

test('the check sees a forearm that slides through the other (negative control)', () => {
  // The crossed ready of the low X-block, and the under arm carried straight up through the one above it.
  const m = motions['taegeuk-7'], i = m.referencePlans.findIndex(p => p.actions.some(a => a.type === 'cross-low-block')), p = m.poseAtTime(m.CHAPTERS[i].at), at = lift => ({...p, arms: {...p.arms, left: {...p.arms.left, elbow: add(p.arms.left.elbow, [0, lift, 0]), wrist: add(p.arms.left.wrist, [0, lift, 0])}}});
  assert.ok(crossed(p)[0], 'the forearms are crossed'); let seen = 0; for (let k = -10; k < 10; k++) if (through(crossed(at(k * .02)), crossed(at((k + 1) * .02)))) seen++;
  assert.equal(seen, 1);
});

/* ── legs ── how deep they are in each other: thighs, shins and feet as bars; the cloth is about 2 cm thick on either side */
const THIGH = .075, SHIN = .055, FOOT = .036;
function legs(p) {
  const [L, R] = sides.map(s => { const l = p.legs[s], {fwd, up} = footAxes(l); return {thigh: [add(l.hip, scale(sub(l.knee, l.hip), .3)), l.knee], shin: [l.knee, l.ankle], foot: [add(l.ankle, add(scale(fwd, -.04), scale(up, -.035))), add(l.ankle, add(scale(fwd, .15), scale(up, -.045)))]}; });
  const size = {thigh: THIGH, shin: SHIN, foot: FOOT}, out = {};
  for (const a of Object.keys(size)) for (const b of Object.keys(size)) out[`${a} and ${b}`] = (a === 'thigh' && b === 'thigh' ? .9 : 1) * (size[a] + size[b]) - Math.hypot(...nearest(...L[a], ...R[b]).way);
  return out;
}

test('the legs pass each other: they brush by no more than the cloth, 5.5 cm at the very most and over 2 cm in few moves', () => {
  let moves = 0, frames = 0, control = 0; const brushes = new Set();
  for (const {id} of forms) {
    const m = motions[id]; let held, last = -1;
    for (const {where, i, p} of moments(id)) {
      if (i !== last) { last = i; moves++; const c = m.CHAPTERS[i]; held = heldBy(legs(m.poseAtTime(c.start)), legs(m.poseAtTime(c.at))); }
      const [pair, d] = deepest(legs(p), held); assert.ok(d < .055, `${where}: ${pair} are ${(d * 100).toFixed(1)} cm in each other`);
      if (d > .02) { frames++; brushes.add(`${id} ${i}`); }
      // Negative control: the same move with the left leg carried 8 cm toward the right one.
      const toward = norm(square(sub(p.legs.right.hip, p.legs.left.hip), [0, 1, 0])), l = p.legs.left; if (deepest(legs({...p, legs: {...p.legs, left: {...l, knee: add(l.knee, scale(toward, .08)), ankle: add(l.ankle, scale(toward, .08))}}}), held)[1] > .055) control++;
    }
  }
  assert.ok(moves > 700, `${moves} moves`); assert.ok(brushes.size <= 16 && frames / 60 < 5, `${brushes.size} moves brush over 2 cm deep, ${(frames / 60).toFixed(1)} s in all`);
  assert.ok(control > 3000, `8 cm nearer, only ${control} moments are seen`);
});

/* ── trunk ── A hand technique is driven by the turn of the trunk: the chest winds up against the hips first, the striking shoulder back for a
   punch or an inward block, the blocking one forward for an outward one, and comes round as the hand goes out. */
test('the chest winds up before a hand technique, further round from the hips than at either end of the move', () => {
  let moves = 0, wound = 0;
  for (const {id} of forms) { const m = motions[id]; m.referencePlans.forEach((plan, i) => {
    if (!i || !plan.coil) return; moves++; const c = m.CHAPTERS[i], s = Math.sign(plan.coil), twist = t => { const p = m.poseAtTime(t); return s * ((p.chestYaw ?? p.yaw) - p.yaw); }, ends = Math.max(twist(c.start), twist(c.at)); let most = -90;
    for (let k = 1; k < 60; k++) most = Math.max(most, twist(c.start + (c.at - c.start) * k / 60)); if (most > ends + 4) wound++;   // (going straight from one end to the other, it would not be past either)
  }); }
  assert.ok(moves > 450 && wound > .85 * moves, `it winds up in ${wound} of ${moves} moves`);
});

/* ── neck, knees and ankles ── at the pace the page plays them */
/* The turn of a foot about its shin, from the way the knee bends (null: a straight knee, or a foot pointed along the shin). */
function footTurn(l) {
  const shin = norm(sub(l.knee, l.ankle)), thigh = norm(sub(l.knee, l.hip)); if (deg(-dot(shin, thigh)) < 15) return null;
  const foot = square(footAxes(l).fwd, shin); return Math.hypot(...foot) < .3 ? null : deg(dot(norm(square(thigh, shin)), norm(foot)));
}
/* The angle between shin and foot where the whole sole is at least 1.5 cm off the floor (null: it stands, or rests on its ball or heel). */
function hanging(l) {
  const {fwd, up} = footAxes(l); if (Math.min(...[-.055, .165].map(z => add(l.ankle, add(scale(fwd, z), scale(up, -.075)))[1])) < .015) return null;
  return deg(dot(norm(sub(l.knee, l.ankle)), fwd));
}

test('necks, knees and ankles stay within a person’s range all the way: head 65° on the chest, foot 60° about the shin, a lifted foot hanging', () => {
  const seen = {head: 0, turn: 0, hang: 0}, control = {turn: 0, hang: 0};
  for (const {id} of forms) {
    const m = narratedMotion(motions[id], json(`data/narration/${id}.json`), id);
    for (let t = 0; t < m.DURATION; t += 1 / 30) {
      const p = m.poseAtTime(t), where = () => `${id} pose ${m.indexAtTime(t) + 1} at ${t.toFixed(2)} s`; seen.head++;
      assert.ok(Math.abs(p.headYaw) < 65.5, `${where()}: the head is turned ${Math.abs(p.headYaw).toFixed(0)}° on the chest`);
      for (const s of sides) {
        const l = p.legs[s], turn = footTurn(l), hang = hanging(l);
        // Negative control: the foot turned 45° further.
        if (turn !== null) { seen.turn++; assert.ok(turn < 60.5, `${where()}: the ${s} foot is turned ${turn.toFixed(0)}° about its shin`); if (Math.max(...[45, -45].map(d => footTurn({...l, yaw: l.yaw + d}) ?? 0)) >= 60.5) control.turn++; }
        // Negative control: the foot held level, as it was in every step.
        if (hang !== null) { seen.hang++; assert.ok(hang > 62, `${where()}: the lifted ${s} foot is folded to ${hang.toFixed(0)}° from its shin`); if (deg(dot(norm(sub(l.knee, l.ankle)), rotY([0, 0, 1], l.yaw))) <= 62) control.hang++; }
      }
    }
  }
  assert.ok(seen.head > 100000 && seen.turn > 100000 && seen.hang > 20000, JSON.stringify(seen));
  assert.ok(control.turn > 10000 && control.hang > 10000, `seen by the controls: ${JSON.stringify(control)} of ${JSON.stringify(seen)}`);
});
