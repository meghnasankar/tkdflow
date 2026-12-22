/* Sipjin's palm-supported block (poses 3, 12 and 21), on the drawn meshes. The open hand lies along the blocking forearm with its middle
   fingertip at the wrist, neither short of it nor past it, barely touching: KTA 2026 rules, Sipjin criteria, p. 62; the Danish
   federation's poomsae book, p. 85; NBTKDA; Kukkiwon's Sipjin video (docs/IMPROVEMENTS-2026-11-18.md, 22 December). One curriculum (EMA)
   puts it at the elbow, where this lesson used to. The assisted blocks supported by a fist have their own test:
   tests/assisted-support.test.mjs. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE, av, apply, meshes, meta, motions} from './helpers/detailed-avatar.mjs';
import {BODY, add, dot, norm, scale, solveTwoBone, sub} from '../js/animation/motion-math.js';

const names = meta.bones.map(b => b.name), v = new THREE.Vector3(), deg = 180 / Math.PI;
const vertsOf = (mesh, re) => { const g = mesh.geometry.attributes, out = []; for (let i = 0; i < g.position.count; i++) { let w = -1, b = 0; for (let k = 0; k < 4; k++) { const x = g.skinWeight.getComponent(i, k); if (x > w) { w = x; b = g.skinIndex.getComponent(i, k); } } if (re.test(names[b])) out.push(i); } return out; };
const HAND = {}, TIP = {}, ARM = {};
for (const S of ['L', 'R']) { HAND[S] = vertsOf(meshes.skin, new RegExp(`^(hand|index\\d|middle\\d|ring\\d|pinky\\d|thumb\\d)\\.${S}$`)); TIP[S] = vertsOf(meshes.skin, new RegExp(`^middle3\\.${S}$`)); ARM[S] = [['cloth', vertsOf(meshes.cloth, new RegExp(`^(upper|fore|elbow)\\.${S}$`))], ['skin', vertsOf(meshes.skin, new RegExp(`^(fore|hand)\\.${S}$`))]]; }
const points = (mesh, list) => list.map(i => { mesh.getVertexPosition(i, v); return [v.x, v.y, v.z]; });
const cm = x => (x * 100).toFixed(1) + ' cm';

/* Where the supporting hand is on the blocking forearm: `tip`, the middle fingertip along it (0 at the wrist, positive past it toward the
   fist); `gap`, the hand to the drawn arm at its nearest; `deep`, how far a hand point is inside the forearm (against its axis); `turn`,
   between the hand and the forearm. */
function measure(p, blocking) {
  const o = blocking === 'left' ? 'right' : 'left', S = o === 'left' ? 'L' : 'R', B = blocking === 'left' ? 'L' : 'R', a = p.arms[blocking];
  apply(p); av.root.updateMatrixWorld(true);
  const axis = norm(sub(a.wrist, a.elbow)), long = Math.hypot(...sub(a.wrist, a.elbow)), hand = points(meshes.skin, HAND[S]), tips = points(meshes.skin, TIP[S]);
  // The fingertip: the skin of the middle finger's last joint furthest from the wrist; the hand runs from the one to the other.
  const from = p.arms[o].wrist, reach = q => Math.hypot(...sub(q, from)), far = Math.max(...tips.map(reach)), end = tips.filter(q => reach(q) > far - .006);
  const finger = scale(end.reduce((s, q) => add(s, q), [0, 0, 0]), 1 / end.length), own = norm(sub(finger, from)), tip = dot(sub(finger, a.wrist), axis);
  const arm = [...points(meshes.cloth, ARM[B][0][1]), ...points(meshes.skin, ARM[B][1][1])];
  let gap = 9, deep = 0;
  for (const q of hand) {
    for (const r of arm) gap = Math.min(gap, Math.hypot(...sub(q, r)));
    const t = dot(sub(q, a.elbow), axis); if (t < 0 || t > long) continue;
    // the drawn sleeve or skin at that place on the forearm, on that side of it
    const out = sub(sub(q, a.elbow), scale(axis, t)), far = Math.hypot(...out), dir = scale(out, 1 / (far || 1)); let skin = 0;
    for (const r of arm) { const w = sub(r, a.elbow), u = dot(w, axis); if (Math.abs(u - t) > .02) continue; const side = sub(w, scale(axis, u)), l = Math.hypot(...side); if (dot(side, dir) > .9 * l) skin = Math.max(skin, l); }
    if (skin) deep = Math.max(deep, skin - far);
  }
  return {tip, gap, deep, turn: Math.acos(Math.min(1, dot(own, axis))) * deg};
}
const m = motions.sipjin, poses = type => m.referencePlans.flatMap((plan, i) => (plan.actions || []).filter(a => a.type === type).map(a => ({n: i + 1, side: a.side, p: m.poseAtTime(m.CHAPTERS[i].at)}))), blocks = poses('palm-assisted-outside-block');
const problems = r => [r.tip < -.035 && `the fingertip stops ${cm(-r.tip)} short of the wrist`, r.tip > .015 && `the fingertip is ${cm(r.tip)} past the wrist`, r.gap > .02 && `the hand is ${cm(r.gap)} off the forearm`, r.deep > .015 && `the hand is ${cm(r.deep)} deep in the sleeve`, r.turn > 40 && `the hand lies ${r.turn.toFixed(0)}° across the forearm`].filter(Boolean);

test('the supporting palm lies along the blocking forearm, its fingertip at the wrist', () => {
  assert.deepEqual(blocks.map(b => b.n), [3, 12, 21]);
  for (const b of blocks) { const r = measure(b.p, b.side); assert.deepEqual(problems(r), [], `sipjin pose ${b.n}`); }
});

test('the check sees the hand at the elbow, or past the wrist (negative controls)', () => {
  const b = blocks[0], o = b.side === 'left' ? 'right' : 'left', a = b.p.arms[o], block = b.p.arms[b.side], axis = norm(sub(block.wrist, block.elbow));
  const moved = by => { const ik = solveTwoBone(a.shoulder, add(a.wrist, scale(axis, by)), BODY.upperArm, BODY.forearm, a.elbow); return measure({...b.p, arms: {...b.p.arms, [o]: {...a, elbow: ik.joint, wrist: ik.end}}}, b.side); };
  assert.match(problems(moved(-.14)).join(), /short of the wrist/, 'the hand at the elbow, as this lesson used to have it');
  assert.match(problems(moved(.07)).join(), /past the wrist/);
});

test('in the wrist turn that follows, the supporting fingertips are on the back of the turned wrist', () => {
  // KTA 2026, p. 62, and the Danish book: the other hand rises on to the back of the wrist (palm down, on top) and stays until the thrust.
  const turns = poses('wrist-turn'); assert.deepEqual(turns.map(b => b.n), [4, 13, 22]);
  const wrong = (p, side) => { const r = measure(p, side), o = side === 'left' ? 'right' : 'left', above = p.arms[o].wrist[1] - p.arms[side].wrist[1]; return [(r.tip < 0 || r.tip > .07) && `the fingertip is ${cm(r.tip)} from the wrist`, r.gap > .02 && `the hand floats ${cm(r.gap)} off it`, r.deep > .015 && `the hand is ${cm(r.deep)} deep in it`, above < .02 && `the upper wrist is only ${cm(above)} higher`].filter(Boolean); };
  for (const b of turns) assert.deepEqual(wrong(b.p, b.side), [], `sipjin pose ${b.n}`);
  assert.notDeepEqual(wrong(blocks[0].p, blocks[0].side), [], 'the check sees the hand of the block before, still under the forearm (negative control)');
});
