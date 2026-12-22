/* Hands and forearms keep clear of the legs on the way, in every lesson, at the pace the page plays them. The arms and legs are bars of about
   their drawn size: forearm and hand 4 cm, the trouser leg 12.5 cm at the hip to 9.5 at the knee, the shin 6 to 4.5. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motions, forms, json} from './helpers/detailed-avatar.mjs';
import {narratedMotion} from '../js/animation/narrated-motion.js';
import {add, sub, scale, dot, clamp} from '../js/animation/motion-math.js';

/* The least distance between two bars, and how far along the second it is. */
function gap(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), D = a * e - b * b;
  let s = D > 1e-9 ? clamp((b * f - c * e) / D, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  return {d: Math.hypot(...sub(add(p1, scale(d1, s)), add(p2, scale(d2, t)))), t};
}
/* How deep a hand or forearm is in a leg (m; the root of the thigh, inside the hip, aside). */
function depth(p) {
  let most = 0;
  for (const s of ['left', 'right']) {
    const a = p.arms[s], tip = add(a.wrist, scale(sub(a.wrist, a.elbow), (a.open > .5 ? .16 : .09) / .27));
    for (const l of ['left', 'right']) for (const [from, to, r0, r1, root] of [[p.legs[l].hip, p.legs[l].knee, .125, .095, .04], [p.legs[l].knee, p.legs[l].ankle, .058, .045, -1]]) for (const [c, d, r] of [[a.wrist, tip, .036], [a.elbow, a.wrist, .042]]) {
      const g = gap(c, d, from, to); if (g.t >= root) most = Math.max(most, r + r0 + (r1 - r0) * g.t - g.d);
    }
  }
  return most;
}
const LIMIT = .02;

test('no hand or forearm goes through a leg at any moment of any lesson', () => {
  let looked = 0;
  for (const {id} of forms) {
    const m = narratedMotion(motions[id], json(`data/narration/${id}.json`), id);
    for (let t = .01; t < m.DURATION; t += 1 / 20) { const d = depth(m.poseAtTime(t)); looked++; assert.ok(d <= LIMIT, `${id} pose ${m.indexAtTime(t) + 1} at ${t.toFixed(2)} s: ${(d * 100).toFixed(1)} cm into a leg`); }
  }
  assert.ok(looked > 80000, `${looked} moments`);
});

test('the check sees a hand in a thigh (negative control)', () => {
  const p = motions['taegeuk-1'].poseAtTime(0), l = p.legs.left, middle = scale(add(l.hip, l.knee), .5), a = p.arms.left;
  assert.ok(depth(p) <= LIMIT, 'the ready stance is clear');
  assert.ok(depth({...p, arms: {...p.arms, left: {...a, wrist: middle, elbow: add(middle, [0, .27, 0])}}}) > .10, 'a fist in the thigh is seen');
});
