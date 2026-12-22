/* Balance, on the drawn figure: in every pose held on one leg (kicks, crane stances, bending ready stances) the middle of the body's
   weight is over the foot that carries it. The hips stood 4 cm further toward the raised leg, and the weight fell up to 6 cm beside the
   sole. The middle is worked out from the drawn bones with the usual shares of a person's weight in each part (D. Winter,
   Biomechanics and Motor Control of Human Movement); the sole is the outline of the drawn foot where it touches the floor. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {av, apply, footVerts, forms, motions, poseTime, posed} from './helpers/detailed-avatar.mjs';
import {world} from './helpers/drawn-hand.mjs';
/* part: its share of the weight, and where along it (from the first joint to the second) its own middle is */
const TRUNK = [[.081, 'head', 'head', 0], [.497, 'pelvis', 'neck', .5]], LIMBS = [[.028, 'upper', 'fore', .44], [.022, 'fore', 'hand', .68], [.1, 'thigh', 'shin', .43], [.0465, 'shin', 'foot', .43], [.0145, 'foot', 'foot', 0]];
function middle() {
  const parts = [...TRUNK, ...['L', 'R'].flatMap(S => LIMBS.map(([m, a, b, u]) => [m, `${a}.${S}`, `${b}.${S}`, u]))], total = parts.reduce((n, p) => n + p[0], 0);
  assert.ok(Math.abs(total - 1) < .001, `the parts weigh ${total}`);
  return parts.reduce((c, [m, a, b, u]) => { const p = world(a).lerp(world(b), u); return [c[0] + m * p.x, c[1] + m * p.z]; }, [0, 0]);
}
/* The outline round some points on the floor, and how far a point is outside it (less than 0: inside). */
function outline(points) {
  const P = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), left = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = Q => { const h = []; for (const p of Q) { while (h.length > 1 && left(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half(P.reverse())];
}
function outside(p, H) {
  let inside = true, d = Infinity;
  H.forEach((a, i) => {
    const b = H[(i + 1) % H.length], e = [b[0] - a[0], b[1] - a[1]], w = [p[0] - a[0], p[1] - a[1]], u = Math.max(0, Math.min(1, (w[0] * e[0] + w[1] * e[1]) / (e[0] ** 2 + e[1] ** 2)));
    if (e[0] * w[1] - e[1] * w[0] < 0) inside = false; d = Math.min(d, Math.hypot(w[0] - u * e[0], w[1] - u * e[1]));
  });
  return inside ? -d : d;
}

test('every pose held on one leg is in balance: the middle of the weight is over the standing foot, or within 2.5 cm of its edge', () => {
  let seen = 0, control = 0; const kinds = new Set();
  for (const f of forms) {
    const m = motions[f.id];
    m.referencePlans.forEach((plan, i) => {
      const p = m.poseAtTime(poseTime(m, i)), up = ['left', 'right'].find(s => p.legs[s].ankle[1] > .2), stand = up === 'left' ? 'right' : 'left';
      if (!up || p.legs[stand].ankle[1] > .09) return;   // (a jump kick is in the air; the jumps' own test holds those)
      apply(p); av.root.updateMatrixWorld(true); seen++; (plan.actions || []).forEach(a => kinds.add(a.type));
      const sole = outline(footVerts[stand === 'left' ? 'L' : 'R'].map(v => posed('skin', v)).filter(v => v.y < .03).map(v => [v.x, v.z])), at = middle(), off = outside(at, sole);
      assert.ok(off < .025, `${f.id} pose ${i + 1}: the weight is ${(off * 100).toFixed(1)} cm beside the standing foot`);
      // Negative control: the same body with its hips 5 cm further toward the raised leg, as they were.
      const hips = p.legs[up].hip.map((v, k) => v - p.legs[stand].hip[k]), n = Math.hypot(hips[0], hips[2]); if (outside([at[0] + .05 * hips[0] / n, at[1] + .05 * hips[2] / n], sole) >= .025) control++;
    });
  }
  assert.ok(seen > 110 && kinds.size >= 10, `${seen} poses: ${[...kinds].join(', ')}`);
  assert.ok(control > .7 * seen, `only ${control} of ${seen} poses would be caught 5 cm out`);
});
