/* Hands never pass through the performer's own body. Measured on the drawn meshes: the shipped avatar, posed by the real
   poser exactly as each lesson plays (with its narration timing), held poses and every movement between them. The torso
   is that frame's posed jacket (cloth whose dominant bone is the pelvis or chest), taken as an ellipse every 2 cm of
   height in the chest frame (half-width, front, back); a hand or forearm skin vertex more than 1 cm inside counts. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE, av, apply, meshes, meta, motions, forms, json, poseTime} from './helpers/detailed-avatar.mjs';
import {narratedMotion} from '../js/animation/narrated-motion.js';
import {TORSO, CHAMBER} from '../js/animation/torso.js';
import {BODY, add, rotX, rotY, solveTwoBone} from '../js/animation/motion-math.js';

const names = meta.bones.map(b => b.name);
const dominant = mesh => { const a = mesh.geometry.attributes, out = []; for (let i = 0; i < a.position.count; i++) { let w = -1, b = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; b = a.skinIndex.getComponent(i, k); } } out.push(names[b]); } return out; };
const jacket = dominant(meshes.cloth).flatMap((b, i) => b === 'pelvis' || b === 'chest' ? [i] : []);
const limbs = dominant(meshes.skin).flatMap((b, i) => /^(hand|index\d|middle\d|ring\d|pinky\d|thumb\d|fore)\.[LR]$/.test(b) ? [i] : []);
const v = new THREE.Vector3();
function posedTorso(p) {
  apply(p); av.root.updateMatrixWorld(true);
  const yaw = p.chestYaw ?? p.yaw, body = () => rotY([v.x - p.pelvis[0], v.y - p.pelvis[1], v.z - p.pelvis[2]], -yaw), slices = new Map();
  for (const i of jacket) { meshes.cloth.getVertexPosition(i, v); const q = body(), k = Math.round(q[1] / .02); let s = slices.get(k); if (!s) slices.set(k, s = {a: 0, f: -9, b: 9}); s.a = Math.max(s.a, Math.abs(q[0])); s.f = Math.max(s.f, q[2]); s.b = Math.min(s.b, q[2]); }
  return {slices, body};
}
/* Hand and forearm skin vertices more than 1 cm inside the posed jacket. */
function buried(p) {
  const {slices, body} = posedTorso(p); let n = 0;
  for (const i of limbs) { meshes.skin.getVertexPosition(i, v); const q = body(), s = slices.get(Math.round(q[1] / .02)); if (!s) continue; const front = q[2] >= 0 ? s.f : -s.b; if (Math.hypot(q[0] / Math.max(.02, s.a - .01), q[2] / Math.max(.02, front - .01)) < 1) n++; }
  return n;
}
const narrated = Object.fromEntries(forms.map(f => [f.id, narratedMotion(motions[f.id], json(`data/narration/${f.id}.json`), f.id)]));
const LIMIT = 10;   // vertices: a buried fist is thousands, a hand brushing the jacket about a hundred

test('the torso the hands keep clear of describes the shipped jacket in every held pose', () => {
  const widths = TORSO.map(() => ({a: [], f: [], b: []}));
  for (const m of Object.values(motions)) for (let i = 0; i < m.CHAPTERS.length; i++) {
    const {slices} = posedTorso(m.poseAtTime(poseTime(m, i)));
    TORSO.forEach((t, j) => { const s = slices.get(Math.round(t.y / .02)); if (s) { widths[j].a.push(s.a); widths[j].f.push(s.f); widths[j].b.push(-s.b); } });
  }
  const median = x => [...x].sort((p, q) => p - q)[x.length >> 1];
  TORSO.forEach((t, j) => { for (const k of ['a', 'f', 'b']) {
    const m = median(widths[j][k]);
    assert.ok(t[k] >= m - .01 && t[k] <= m + .03, `torso ${k} at ${t.y} m: table ${t[k]} against the jacket's ${m.toFixed(3)} m (median of ${widths[j][k].length} held poses)`);
  } });
});

test('no hand or forearm passes through the performer\'s own jacket in any lesson, held or moving (drawn meshes)', () => {
  let frames = 0;
  for (const [id, m] of Object.entries(narrated)) {
    const times = [...m.CHAPTERS.map(c => c.at ?? c.start)];
    for (let t = 0; t <= m.DURATION; t += .2) times.push(t);
    for (const t of times) {
      const n = buried(m.poseAtTime(t)); frames++;
      assert.ok(n <= LIMIT, `${id} at ${t.toFixed(2)} s (pose ${m.indexAtTime(t) + 1}): ${n} hand or forearm vertices are inside the body`);
    }
  }
  assert.ok(frames > 20000, `frames checked: ${frames}`);
});

test('the check sees a fist buried in the hip, and the same fist chambered on the hip is clear (negative control)', () => {
  const p = motions['taegeuk-2'].poseAtTime(0), chest = q => add(p.pelvis, rotY(rotX(q, p.lean || 0), p.chestYaw ?? p.yaw));
  const withLeftHand = place => {
    const a = p.arms.left, ik = solveTwoBone(a.shoulder, chest(place), BODY.upperArm, BODY.forearm, chest([.30, .10, -.45]));
    return {...p, arms: {...p.arms, left: {...a, elbow: ik.joint, wrist: ik.end}}};
  };
  assert.ok(buried(withLeftHand([.15, .05, 0])) > 500, 'a fist 15 cm from the center line (the old reaction place) is inside the hip');
  assert.ok(buried(withLeftHand([CHAMBER[0] + .015, CHAMBER[1], CHAMBER[2] + .02])) <= LIMIT, 'the chamber on the side of the hip is clear');
});
