/* Back stances and L-stances (and the ITF fixed stance) turn the rear foot outward, about 75°, and the rear knee bends over
   it. They used to turn it 75° inward, toward the front foot (form-motion.js: rearYaw took the lead leg's sign), so the rear
   knee, which bends over its own toes, fell about 21 cm inward across the front leg in 110 held legs of 20 lessons
   (docs/IMPROVEMENTS-2026-11-18.md, 9 December). Checked at every held moment of these stances, kicks excepted (a kick
   pivots the supporting foot). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motions, forms} from './helpers/detailed-avatar.mjs';

const D = Math.PI / 180;
/* How far a leg's foot turns away from the other leg (degrees, + outward), and how far its knee sits outward of the
   hip-to-ankle line (metres, + outward), in the body's frame. */
function leg(p, side) {
  const by = p.yaw * D, s = side === 'left' ? 1 : -1, out = [s * Math.cos(by), 0, -s * Math.sin(by)], fwd = [Math.sin(by), 0, Math.cos(by)];
  const l = p.legs[side], f = [Math.sin(l.yaw * D), 0, Math.cos(l.yaw * D)];
  const turn = Math.atan2(f[0] * out[0] + f[2] * out[2], f[0] * fwd[0] + f[2] * fwd[2]) / D;
  const ha = l.ankle.map((x, k) => x - l.hip[k]), t = l.knee.map((x, k) => x - l.hip[k]).reduce((a, x, k) => a + x * ha[k], 0) / ha.reduce((a, x) => a + x * x, 0);
  const off = l.knee.map((x, k) => x - (l.hip[k] + ha[k] * t));
  return {turn, knee: off[0] * out[0] + off[2] * out[2]};
}
const held = [];
for (const fm of forms) {
  const m = motions[fm.id];
  m.referencePlans?.forEach((plan, i) => {
    const stance = plan.entry?.stance ?? plan.stance;
    if (stance !== 'back' && stance !== 'fixed') return;
    if ((plan.actions || []).some(a => /kick/.test(a.type))) return;
    const p = m.poseAtTime(m.CHAPTERS[i].at);
    for (const side of ['left', 'right']) held.push({where: `${fm.id} pose ${i + 1} ${side}`, ...leg(p, side)});
  });
}

test('back stances and L-stances are in the lessons', () => {
  assert.ok(held.length >= 200, `${held.length} legs`);
});

test('no foot in a back stance or L-stance turns in toward the other leg', () => {
  const bad = held.filter(l => l.turn < -20).map(l => `${l.where} (${l.turn.toFixed(0)}°)`);
  assert.deepEqual(bad, []);
});

test('no knee in a back stance or L-stance falls inward across the other leg', () => {
  const bad = held.filter(l => l.knee < -.05).map(l => `${l.where} (${(l.knee * 100).toFixed(0)} cm in)`);
  assert.deepEqual(bad, []);
});
