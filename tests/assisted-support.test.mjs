/* An assisted technique's supporting fist, on the drawn meshes: the shipped avatar posed by the real poser at each held
   pose. What it should do (js/animation/form-motion.js SUPPORT_FIST; the sources and how much each says:
   docs/IMPROVEMENTS-2026-11-18.md, 9 December):
   - it is not buried in the blocking (or striking) arm's sleeve;
   - it stands upright with the thumb side on top (the ATA double block, in the Songahm forms), faces palm down (Pyongwon's
     assisted high side block) or faces palm up (the rest), and the turn, shared with the forearm, leaves the drawn wrist its
     width;
   - its forearm lies about level (in the ATA block it angles up from an elbow kept down), a fist's width in front of the
     body, and the fist sits where each source puts it;
   - a fist that ends palm up crosses the wind-up palm down (or waits palm up at the hip) and turns over on its way out.
   The sleeve is the blocking arm's cloth (triangles whose corners all belong to its upper arm, elbow or forearm), closed with
   a fan over each opening; a hand skin vertex is inside when the sleeve winds round it (generalized winding number). Heights
   are above the pose's pelvis point (about 7 cm above the hip joints): there the shoulders are 46 cm up, the solar plexus
   about 28 cm and mid-sternum about 35. Sipjin's palm-supported block has its own test
   (tests/assisted-block-support.test.mjs). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE, av, apply, meshes, meta, boneIndex, motions, forms} from './helpers/detailed-avatar.mjs';
import {BODY, add, rotX, rotY, solveTwoBone} from '../js/animation/motion-math.js';

const names = meta.bones.map(b => b.name);
const dominant = mesh => { const a = mesh.geometry.attributes, out = []; for (let i = 0; i < a.position.count; i++) { let w = -1, b = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; b = a.skinIndex.getComponent(i, k); } } out.push(names[b]); } return out; };
const DS = dominant(meshes.skin), DC = dominant(meshes.cloth);
const pick = (D, re) => D.flatMap((b, i) => re.test(b) ? [i] : []);
const HAND = Object.fromEntries(['L', 'R'].map(S => [S, pick(DS, new RegExp(`^(hand|index\\d|middle\\d|ring\\d|pinky\\d|thumb\\d)\\.${S}$`))]));
const JACKET = pick(DC, /^(pelvis|chest)$/);
/* The wrist's blended skin: vertices weighted to both the forearm and the hand. */
const WRIST = Object.fromEntries(['L', 'R'].map(S => {
  const g = meshes.skin.geometry.attributes, out = [];
  for (let i = 0; i < g.position.count; i++) { let f = 0, h = 0; for (let k = 0; k < 4; k++) { const w = g.skinWeight.getComponent(i, k), b = names[g.skinIndex.getComponent(i, k)]; if (b === 'fore.' + S) f += w; if (b === 'hand.' + S) h += w; } if (f > .2 && h > .2) out.push(i); }
  return [S, out];
}));
const clothTris = (() => { const ix = meshes.cloth.geometry.index, t = []; for (let f = 0; f < ix.count; f += 3) t.push([ix.getX(f), ix.getX(f + 1), ix.getX(f + 2)]); return t; })();
/* Each arm's sleeve as a closed surface: its triangles, plus a fan from each open loop's centroid. */
const SLEEVE = Object.fromEntries(['L', 'R'].map(S => {
  const re = new RegExp(`^(upper|fore|elbow)\\.${S}$`), tris = clothTris.filter(t => t.every(i => re.test(DC[i])));
  const edges = new Set(tris.flatMap(([a, b, c]) => [`${a},${b}`, `${b},${c}`, `${c},${a}`])), next = new Map();
  for (const [a, b, c] of tris) for (const [u, v] of [[a, b], [b, c], [c, a]]) if (!edges.has(`${v},${u}`)) next.set(v, u);
  const loops = [], seen = new Set();
  for (const s of next.keys()) { if (seen.has(s)) continue; const loop = []; for (let c = s; !seen.has(c) && next.has(c); c = next.get(c)) { seen.add(c); loop.push(c); } if (loop.length >= 3) loops.push(loop); }
  return [S, {tris, loops, verts: [...new Set(tris.flat())]}];
}));
const v = new THREE.Vector3();
const world = n => av.bones[boneIndex[n]].getWorldPosition(new THREE.Vector3());
const turn = n => av.bones[boneIndex[n]].getWorldQuaternion(new THREE.Quaternion());
const segDist = (p, a, b) => { const d = b.map((x, i) => x - a[i]), t = Math.max(0, Math.min(1, p.reduce((s, x, i) => s + (x - a[i]) * d[i], 0) / (d.reduce((s, x) => s + x * x, 0) || 1))); return Math.hypot(...p.map((x, i) => x - (a[i] + d[i] * t))); };
const solidAngle = (a, b, c) => { const la = Math.hypot(...a), lb = Math.hypot(...b), lc = Math.hypot(...c), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  return 2 * Math.atan2(det, la * lb * lc + dot(a, b) * lc + dot(a, c) * lb + dot(b, c) * la); };
/* The palm's direction in each hand bone's own frame, from a closed fist: the folded fingertips lie on the palm side. */
const PALM = {};
function palmAxis(p, side) {
  const S = side === 'left' ? 'L' : 'R';
  if (PALM[S]) return PALM[S];
  apply({...p, arms: {...p.arms, [side]: {...p.arms[side], open: 0, roll: 0}}}); av.root.updateMatrixWorld(true);
  const b = meta.bones[boneIndex[`middle3.${S}`]], len = new THREE.Vector3(...b.tail).distanceTo(new THREE.Vector3(...b.head));
  const tip = world(`middle3.${S}`).add(new THREE.Vector3(0, len, 0).applyQuaternion(turn(`middle3.${S}`)));
  const along = world(`middle1.${S}`).sub(world(`hand.${S}`)).normalize(), t = tip.sub(world(`middle1.${S}`));
  return PALM[S] = t.sub(along.clone().multiplyScalar(t.dot(along))).normalize().applyQuaternion(turn(`hand.${S}`).invert());
}
/* Mean distance of the wrist's blended skin from the forearm's axis, at a pose. */
function wristRadius(p, side) {
  const S = side === 'left' ? 'L' : 'R', a = p.arms[side];
  apply(p); av.root.updateMatrixWorld(true);
  const d = a.wrist.map((x, i) => x - a.elbow[i]), L = Math.hypot(...d), u = d.map(x => x / L); let sum = 0;
  for (const i of WRIST[S]) { meshes.skin.getVertexPosition(i, v); const q = [v.x - a.elbow[0], v.y - a.elbow[1], v.z - a.elbow[2]], t = q[0] * u[0] + q[1] * u[1] + q[2] * u[2]; sum += Math.hypot(q[0] - u[0] * t, q[1] - u[1] * t, q[2] - u[2] * t); }
  return sum / WRIST[S].length;
}
/* The supporting fist at a pose: how much of it is inside the other arm's sleeve, its gap to that sleeve, which way the
   palm and the thumb side face, how much of its wrist's width is left, and where the fist, its wrist, its forearm and the
   other arm's elbow are (chest frame, x toward that arm). */
function support(p, workSide) {
  const o = workSide === 'left' ? 'right' : 'left', S = o === 'left' ? 'L' : 'R', B = workSide === 'left' ? 'L' : 'R', s = workSide === 'left' ? 1 : -1;
  const palmLocal = palmAxis(p, o), arm = p.arms[workSide];
  const wristWidth = wristRadius(p, o) / wristRadius({...p, arms: {...p.arms, [o]: {...p.arms[o], roll: 0}}}, o);
  apply(p); av.root.updateMatrixWorld(true);
  const yaw = p.chestYaw ?? p.yaw, chest = q => { const c = rotY([q[0] - p.pelvis[0], q[1] - p.pelvis[1], q[2] - p.pelvis[2]], -yaw); return [s * c[0], c[1], c[2]]; };
  const dir = q => { const c = rotY(q, -yaw); return [s * c[0], c[1], c[2]]; };
  const C = meshes.cloth, P = new Float64Array(C.geometry.attributes.position.count * 3);
  for (let i = 0; i < P.length / 3; i++) { C.getVertexPosition(i, v); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; }
  const at = i => [P[3 * i], P[3 * i + 1], P[3 * i + 2]], SL = SLEEVE[B];
  const caps = SL.loops.map(l => { const c = [0, 0, 0]; for (const i of l) for (let k = 0; k < 3; k++) c[k] += P[3 * i + k] / l.length; return c; });
  const winding = q => { const g = x => [x[0] - q[0], x[1] - q[1], x[2] - q[2]]; let w = 0;
    for (const [a, b, c] of SL.tris) w += solidAngle(g(at(a)), g(at(b)), g(at(c)));
    SL.loops.forEach((l, k) => { for (let j = 0; j < l.length; j++) w += solidAngle(g(at(l[j])), g(at(l[(j + 1) % l.length])), g(caps[k])); });
    return w / (4 * Math.PI); };
  const sense = Math.sign(winding(arm.elbow.map((x, k) => (x + arm.wrist[k]) / 2))) || 1;
  let inside = 0, deepest = 0, gap = 9; const sum = [0, 0, 0];
  for (const i of HAND[S]) {
    meshes.skin.getVertexPosition(i, v); const q = [v.x, v.y, v.z]; chest(q).forEach((x, k) => { sum[k] += x; });
    const near = Math.min(segDist(q, arm.shoulder, arm.elbow), segDist(q, arm.elbow, arm.wrist));
    if (near > .12) { gap = Math.min(gap, near - .08); continue; }
    let d = 9; for (const j of SL.verts) d = Math.min(d, Math.hypot(P[3 * j] - q[0], P[3 * j + 1] - q[1], P[3 * j + 2] - q[2]));
    if (sense * winding(q) > .5) { inside++; deepest = Math.max(deepest, d); } else gap = Math.min(gap, d);
  }
  const fist = sum.map(x => x / HAND[S].length), slices = new Map();
  for (const i of JACKET) { const q = chest(at(i)), k = Math.round(q[1] / .02); slices.set(k, Math.max(slices.get(k) ?? -9, q[2])); }
  const palm = palmLocal.clone().applyQuaternion(turn(`hand.${S}`)), along = world(`middle1.${S}`).sub(world(`hand.${S}`)).normalize();
  // The thumb side across the knuckles (little finger's knuckle to index finger's), square to the hand: in a closed fist the
  // thumb itself folds over the palm side, so its bones are no guide to which way the fist stands.
  const knuckles = world(`index1.${S}`).sub(world(`pinky1.${S}`)), thumbSide = knuckles.sub(along.clone().multiplyScalar(knuckles.dot(along))).normalize();
  const sup = p.arms[o], fore = dir(sup.wrist.map((x, i) => x - sup.elbow[i]));
  return {inside, share: inside / HAND[S].length, deepest, gap: inside ? -deepest : gap, fist, wrist: chest(sup.wrist), elbow: chest(arm.elbow),
    inFront: fist[2] - (slices.get(Math.round(fist[1] / .02)) ?? 0), wristWidth,
    tilt: Math.asin(fore[1] / Math.hypot(...fore)) * 180 / Math.PI, offShoulders: Math.atan2(Math.abs(fore[2]), Math.abs(fore[0])) * 180 / Math.PI,
    palm: dir([palm.x, palm.y, palm.z]), thumb: dir([thumbSide.x, thumbSide.y, thumbSide.z]), along: dir([along.x, along.y, along.z])};
}
const KINDS = new Set(['assisted-block', 'assisted-inside-block', 'assisted-high-side-block', 'assisted-backfist']);
const cases = [];
for (const f of forms) {
  if (f.id === 'taegeuk-1') continue;
  const m = motions[f.id];
  m.referencePlans.forEach((plan, i) => { for (const a of plan.actions || []) if (KINDS.has(a.type)) cases.push({id: f.id, n: i + 1, a, m, i, p: m.poseAtTime(m.CHAPTERS[i].at)}); });
}
const ata = c => c.id.startsWith('songahm');   // the ATA forms: their assisted block is the double block
const label = c => `${c.id} pose ${c.n} (${c.a.side} ${c.a.type}${c.a.height ? ', ' + c.a.height : ''}${c.a.otherHand ? ', ' + c.a.otherHand : ''})`;
const measured = new Map(cases.map(c => [c, support(c.p, c.a.side)]));
const cm = x => (x * 100).toFixed(1) + ' cm';

test('every assisted block and backfist the lessons draw is checked, and the ATA blocks are marked as such', () => {
  const kinds = {}; for (const c of cases) kinds[c.a.type] = (kinds[c.a.type] ?? 0) + 1;
  assert.deepEqual(kinds, {'assisted-block': 9, 'assisted-inside-block': 1, 'assisted-high-side-block': 2, 'assisted-backfist': 1});
  assert.deepEqual(cases.filter(c => c.a.otherHand === 'chest-center').map(c => `${c.id} ${c.n}`), cases.filter(ata).map(c => `${c.id} ${c.n}`));
  assert.equal(cases.filter(ata).length, 3);
});

test('the supporting fist is not buried in the blocking arm\'s sleeve (drawn meshes)', () => {
  for (const [c, r] of measured) assert.ok(r.share <= .01 && r.deepest <= .015, `${label(c)}: ${r.inside} of the fist's skin vertices (${(r.share * 100).toFixed(1)}%) are inside the sleeve, up to ${cm(r.deepest)} deep`);
});

test('the supporting fist faces as described: upright in the ATA block, palm down in Pyongwon, palm up elsewhere', () => {
  for (const [c, r] of measured) {
    const f = r.palm.map(x => x.toFixed(2)), t = r.thumb.map(x => x.toFixed(2));
    if (ata(c)) assert.ok(r.thumb[1] >= .9 && Math.abs(r.palm[1]) <= .3, `${label(c)}: should stand upright, thumb side on top; palm ${f}, thumb side ${t}`);
    else if (c.a.type === 'assisted-high-side-block') assert.ok(r.palm[1] <= -.97, `${label(c)}: should face palm down; palm ${f}`);
    else assert.ok(r.palm[1] >= .95, `${label(c)}: should face palm up; palm ${f}`);
  }
});

test('the supporting wrist keeps its width', () => {
  // The forearm takes half of the turn (avatar-core.js FOREARM_TWIST); with the hand turned alone this wrist kept a third.
  for (const [c, r] of measured) assert.ok(r.wristWidth >= .75, `${label(c)}: the wrist keeps ${(r.wristWidth * 100).toFixed(0)}% of its width`);
});

test('the supporting fist sits where its sources put it', () => {
  for (const [c, r] of measured) {
    const at = label(c), {fist: F, wrist: W, elbow: E} = r;
    if (ata(c)) assert.ok(r.tilt >= 8 && r.tilt <= 25, `${at}: the elbow down at the side, the forearm angled up and across (${r.tilt.toFixed(0)}°)`);
    else assert.ok(Math.abs(r.tilt) <= 12, `${at}: the supporting forearm lies about level (${r.tilt.toFixed(0)}°)`);
    assert.ok(r.inFront >= .06 && r.inFront <= .16, `${at}: the fist is a fist's width in front of the body (${cm(r.inFront)})`);
    if (ata(c)) {   // ATA double block
      assert.ok(Math.abs(F[0]) <= .03 && F[1] >= .28 && F[1] <= .35 && r.gap >= .05, `${at}: at the center of the chest, clear of the arm (fist ${F.map(cm)}, gap ${cm(r.gap)})`);
    } else if (c.a.type === 'assisted-block' && c.a.height === 'high') {   // ITF double forearm block
      assert.ok(r.gap <= .01 && Math.abs(F[1] - E[1]) <= .03, `${at}: the fist touches the blocking elbow at its height (gap ${cm(r.gap)}, fist ${cm(F[1])}, elbow ${cm(E[1])} up)`);
    } else if (c.a.type === 'assisted-block') {   // Kukkiwon assisted blocks: the arm parallel with the shoulders
      assert.ok(r.offShoulders <= 15, `${at}: the supporting forearm runs along the shoulder line (${r.offShoulders.toFixed(0)}° off it)`);
      if (c.a.height === 'low') assert.ok(Math.abs(W[0]) <= .03 && F[1] >= .22 && F[1] <= .30, `${at}: the wrist on the center line, the fist at the solar plexus (wrist ${cm(W[0])} off, fist ${cm(F[1])} up)`);
      else assert.ok(Math.abs(W[1] - E[1]) <= .03 && r.gap >= .01 && r.gap <= .05, `${at}: the wrist at the blocking elbow's height, the fist short of the elbow (wrist ${cm(W[1])}, elbow ${cm(E[1])} up, gap ${cm(r.gap)})`);
    } else if (c.a.type === 'assisted-inside-block') {
      assert.ok(Math.abs(F[0]) <= .05 && F[1] >= .22 && F[1] <= .30, `${at}: at the solar plexus (fist ${F.map(cm)})`);
    } else if (c.a.type === 'assisted-high-side-block') {
      assert.ok(F[0] >= .05 && F[0] <= .13 && F[1] >= .22 && F[1] <= .30 && r.along[0] >= .8, `${at}: in front of the body halfway to the raised arm's shoulder, toward the raised arm (fist ${F.map(cm)}, pointing ${r.along.map(x => x.toFixed(2))})`);
    } else {   // assisted backfist: in front of the solar plexus, below the striking arm
      assert.ok(Math.abs(F[0]) <= .06 && F[1] >= .24 && F[1] <= .31 && F[1] < E[1], `${at}: in front of the solar plexus, below the striking elbow (fist ${F.map(cm)}, elbow ${E.map(cm)})`);
    }
  }
});

test('a supporting fist that ends palm up crosses the wind-up palm down, or comes palm up from the hip, and turns over on its way out', () => {
  const halfway = c => { const {start, at} = c.m.CHAPTERS[c.i]; return c.m.poseAtTime(start + (at - start) / 2); };
  let turned = 0;
  for (const c of cases) {
    if (ata(c) || c.a.type === 'assisted-high-side-block') continue;   // these end upright, or palm down
    const p = halfway(c), up = support(p, c.a.side).palm[1], o = c.a.side === 'left' ? 'right' : 'left';
    if (c.a.type === 'assisted-inside-block') { assert.ok(up >= .2, `${label(c)}: the fist comes from the hip palm up and stays so (${up.toFixed(2)})`); continue; }
    assert.ok(up <= -.5, `${label(c)}: halfway into the move the supporting palm should face down (${up.toFixed(2)})`);
    // Negative control: the turn the fist ends with, already there halfway, does not face down.
    const early = support({...p, arms: {...p.arms, [o]: {...p.arms[o], roll: c.p.arms[o].roll}}}, c.a.side).palm[1];
    assert.ok(!(early <= -.5), `${label(c)}: the check sees a fist turned over too early (${early.toFixed(2)})`);
    turned++;
  }
  assert.equal(turned, 7);
});

test('the sleeve check sees a fist buried at the blocking elbow (negative control)', () => {
  // Taegeuk Pal Jang pose 2 with its supporting fist pushed on to the blocking elbow itself: most of it is then inside the left sleeve.
  const c = cases.find(x => x.id === 'taegeuk-8' && x.n === 2), p = c.p, yaw = p.chestYaw ?? p.yaw, a = p.arms.right, elbow = p.arms.left.elbow;
  let ik = {joint: a.elbow, end: a.wrist};
  for (let k = 0; k < 6; k++) {   // the fist's middle, 8.5 cm on from the wrist along the forearm, at the elbow
    const way = ik.end.map((x, j) => x - ik.joint[j]), far = Math.hypot(...way);
    ik = solveTwoBone(a.shoulder, elbow.map((x, j) => x - way[j] / far * .085), BODY.upperArm, BODY.forearm, add(p.pelvis, rotY(rotX([-.30, .10, -.45], p.lean || 0), yaw)));
  }
  const r = support({...p, arms: {...p.arms, right: {...a, elbow: ik.joint, wrist: ik.end}}}, 'left');
  assert.ok(r.share > .3, `a fist at the elbow should be seen as buried: ${(r.share * 100).toFixed(0)}% inside`);
});
