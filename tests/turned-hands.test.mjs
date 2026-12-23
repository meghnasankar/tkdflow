/* Hands, on the drawn meshes: the shipped avatar posed by the real poser at every held pose of all 23 lessons. Checked here
   (docs/IMPROVEMENTS-2026-11-18.md, 9 and 22 December):
   - Each hand faces the way its sources describe, both hands of every technique, kick and ready stance. The directions are
     written down in tests/helpers/hand-facing.mjs, apart from the code that places the hands. A palm-heel block or strike also
     shows its fingers raised and tipped the described way.
   - The drawn wrist keeps its width. The poser shares the roll with the forearm (avatar-core.js FOREARM_TWIST); when the hand
     took it alone, the wrist, weighted about half to each bone, kept a quarter to a third of its width at 150–160° and under
     three quarters at 90°. The sleeve round the elbow, where the elbow helper takes half of the forearm's share, keeps its
     width too; only a few of its vertices near the elbow are drawn in.
   - Referee practice's push rests thumbs-up fists on the protector (it showed thumbs-down fists).
   - The fallback avatar, shown when the detailed one can't load, faces every hand, turned or not, turns every foot and leans hips
     and chest as the detailed one does.
   The palm is the hand bone's palm side, calibrated from a closed fist (the folded fingertips lie on it); the thumb edge runs
   across the knuckles from the little finger's to the index finger's, square to the hand. Widths are distances from the drawn
   arm's axis, through the posed shoulder, elbow and wrist bones (the poser draws the lesson's joints 9 mm higher, apply.lift). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE, av, apply, meshes, meta, boneIndex, motions, forms, json} from './helpers/detailed-avatar.mjs';
import {described, turnFrom} from './helpers/hand-facing.mjs';
import {facing, turn, world} from './helpers/drawn-hand.mjs';
import {rotY} from '../js/animation/motion-math.js';

const names = meta.bones.map(b => b.name);
const v = new THREE.Vector3();
/* The rings that blend two bones: the wrist's skin (weighted to both forearm and hand) and, round the elbow, the sleeve
   (cloth weighted to the elbow helper; the skin there is the forearm's alone, and the upper arm has none under the sleeve). */
const ring = (mesh, S, test) => { const g = meshes[mesh].geometry.attributes, out = [];
  for (let i = 0; i < g.position.count; i++) { const w = {}; for (let k = 0; k < 4; k++) { const n = names[g.skinIndex.getComponent(i, k)]; w[n] = (w[n] || 0) + g.skinWeight.getComponent(i, k); } if (test(w, S)) out.push(i); }
  return out; };
const RINGS = Object.fromEntries(['L', 'R'].map(S => [S, {
  wrist: {mesh: 'skin', verts: ring('skin', S, (w, S) => (w[`fore.${S}`] || 0) > .2 && (w[`hand.${S}`] || 0) > .2)},
  elbow: {mesh: 'cloth', verts: ring('cloth', S, (w, S) => (w[`elbow.${S}`] || 0) > .2)},
}]));
/* A point's distance from the arm's axis (shoulder to elbow to wrist, whichever segment is nearer). */
const seg = (q, A, B) => { const d = B.map((x, i) => x - A[i]), t = Math.max(0, Math.min(1, q.reduce((s, x, i) => s + (x - A[i]) * d[i], 0) / d.reduce((s, x) => s + x * x, 0))); return Math.hypot(...q.map((x, i) => x - (A[i] + d[i] * t))); };
const axisDistance = (q, a) => Math.min(seg(q, a.shoulder, a.elbow), seg(q, a.elbow, a.wrist));
/* Each vertex's distance from the drawn arm's axis at a pose: shoulder to elbow to wrist where the posed bones put them. */
const radii = (p, side, mesh, verts) => {
  apply(p); av.root.updateMatrixWorld(true);
  const S = side === 'left' ? 'L' : 'R', arm = {shoulder: world(`upper.${S}`).toArray(), elbow: world(`fore.${S}`).toArray(), wrist: world(`hand.${S}`).toArray()};
  return verts.map(i => { meshes[mesh].getVertexPosition(i, v); return axisDistance([v.x, v.y, v.z], arm); });
};
/* Mean distance of a ring from the arm's axis. */
function width(p, side, which) {
  const {mesh, verts} = RINGS[side === 'left' ? 'L' : 'R'][which];
  return radii(p, side, mesh, verts).reduce((s, r) => s + r, 0) / verts.length;
}
/* The sleeve round the elbow: cloth carrying forearm or elbow-helper weight. */
const SLEEVE = Object.fromEntries(['L', 'R'].map(S => [S, ring('cloth', S, (w, S) => (w[`fore.${S}`] || 0) + (w[`elbow.${S}`] || 0) > .05)]));
/* Every held hand of every lesson, with the way its sources describe (tests/helpers/hand-facing.mjs). */
const cases = forms.flatMap(({id}) => {
  const m = motions[id], ways = described(m, id === 'taegeuk-1' ? {} : json(`data/lessons/${id}.json`));
  return m.CHAPTERS.flatMap((ch, i) => { const p = m.poseAtTime(ch.at); return ['left', 'right'].map(side => ({id, n: i + 1, side, p, way: ways[i][side]})); });
});
const label = c => `${c.id} pose ${c.n} (${c.side}, ${c.way.type} ${c.way.role}, roll ${Math.round(c.p.arms[c.side].roll)})`;
/* Degrees a palm may turn away from the described way: words name a direction, not a degree. */
const NEAR = 32, POINT = 26, angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI;

test('each held hand of the 23 lessons faces the way its sources describe', () => {
  const wrong = [], kinds = new Set(); let heels = 0;
  for (const c of cases) {
    assert.ok(c.way, `${c.id} pose ${c.n} ${c.side}: no direction is written down for this hand`); kinds.add(`${c.way.type} ${c.way.role}`);
    const f = facing(c.p, c.side), off = turnFrom(f, c.way.want); if (!(off <= NEAR)) wrong.push(`${label(c)}: ${off.toFixed(0)}° from ${c.way.words}`);
    if (c.way.fingers) { const to = angle(f.along, c.way.point); heels++; if (!(to <= POINT)) wrong.push(`${label(c)}: the fingers are ${to.toFixed(0)}° from ${c.way.fingers}`); }
  }
  assert.deepEqual(wrong, []); assert.ok(cases.length > 1450, `${cases.length} hands`); assert.ok(kinds.size > 150, `${kinds.size} kinds of hand`); assert.equal(heels, 12, 'palm-heel blocks and strikes');   // (15 until Taebaek 11, 13 and 15 became what the Korean rules describe, a hand that turns over and takes hold)
});

test('the facing check sees a hand turned 75° either way, or the opposite way (negative controls)', () => {
  for (const c of cases) {
    const a = c.p.arms[c.side], with_ = roll => turnFrom(facing({...c.p, arms: {...c.p.arms, [c.side]: {...a, roll}}}, c.side), c.way.want);
    if (c.way.fingers) { const g = facing({...c.p, arms: {...c.p.arms, [c.side]: {...a, bend: 0}}}, c.side); assert.ok(angle(g.along, c.way.point) > POINT, `${label(c)}: with a straight wrist the fingers should not pass`); }
    // A palm pushed flat ahead of a wrist bent right back faces along the forearm however that turns: there the straight wrist is the control.
    if (a.bend >= 60 && !c.way.fingers) { assert.ok(!(turnFrom(facing({...c.p, arms: {...c.p.arms, [c.side]: {...a, bend: 0}}}, c.side), c.way.want) <= NEAR), `${label(c)}: with a straight wrist the palm should not pass`); continue; }
    for (const by of [-75, 75]) {
      const q = {...c.p, arms: {...c.p.arms, [c.side]: {...a, roll: a.roll + by}}}, g = facing(q, c.side), off = c.way.fingers ? angle(g.along, c.way.point) : turnFrom(g, c.way.want);
      assert.ok(off > (c.way.fingers ? POINT : NEAR), `${label(c)}: turned ${by}° it is still only ${off.toFixed(0)}° off`);
    }
    // The sign of the turn: with it backwards (as every hand but the wrist turns once was) none of the clearly turned hands passes.
    if (!c.way.fingers && Math.abs(a.roll) >= 50 && Math.abs(a.roll) <= 145) { const off = with_(-a.roll); assert.ok(off > NEAR, `${label(c)}: the opposite turn is only ${off.toFixed(0)}° off`); }
  }
});

test('a turned hand keeps the drawn wrist, and the sleeve round the elbow, at their width', () => {
  for (const c of cases) {
    const zero = {...c.p, arms: {...c.p.arms, [c.side]: {...c.p.arms[c.side], roll: 0}}};
    const w = width(c.p, c.side, 'wrist') / width(zero, c.side, 'wrist'), e = width(c.p, c.side, 'elbow') / width(zero, c.side, 'elbow');
    assert.ok(w >= .75, `${label(c)}: the wrist keeps ${(w * 100).toFixed(0)}% of its width`);
    assert.ok(e >= .8, `${label(c)}: the sleeve round the elbow keeps ${(e * 100).toFixed(0)}% of its width`);
  }
});

test('the forearm\'s share of the turn dents the sleeve round the elbow only slightly', () => {
  // Cloth that blends the upper arm (unturned), the elbow helper (half turned) and the forearm draws in toward the arm when
  // the forearm turns. At the shared .5 at most 36 of a sleeve's 415–430 vertices lose more than 30% of their distance from
  // the arm (by up to 3.2 cm, near the elbow), which close-ups show only as a slight flattening of the elbow's point. A share
  // of .6 puts 50 there and visibly narrows the point of the elbow; .7 puts 66.
  for (const c of cases) {
    const S = c.side === 'left' ? 'L' : 'R', a = c.p.arms[c.side], zero = {...c.p, arms: {...c.p.arms, [c.side]: {...a, roll: 0}}};
    const now = radii(c.p, c.side, 'cloth', SLEEVE[S]), rest = radii(zero, c.side, 'cloth', SLEEVE[S]), dented = now.filter((r, k) => r < .7 * rest[k]).length;
    assert.ok(dented <= 40, `${label(c)}: ${dented} sleeve vertices drawn in by more than 30%`);
  }
});

test('the fallback avatar faces every hand, turns every foot and leans hips and chest as the detailed one does', async () => {
  // The procedural avatar shown when the detailed one can't load (js/animation/avatar.js) rests every hand 68° further palm
  // down about the forearm, turned or not; its roll allows for that (WRIST_OFFSET), or every hand would face 68° off.
  const saved = {Image: globalThis.Image, document: globalThis.document}, ctx = new Proxy({}, {get: () => () => ({}), set: () => true});
  globalThis.document = {createElement: () => ({width: 0, height: 0, getContext: () => ctx})};   // it draws cloth textures
  globalThis.Image = class { constructor() { this.width = 64; this.height = 64; } set src(_) { queueMicrotask(() => this.onload?.()); } };
  try {
    const {createProceduralAvatar} = await import('../js/animation/avatar.js');
    const P = await new Promise((resolve, reject) => { const a = createProceduralAvatar({onReady: () => resolve(a), onError: reject}); });
    const wrists = {}, ankles = {}, trunk = {}; P.root.traverse(o => { if (/^(left|right)-wrist$/.test(o.name)) wrists[o.name] = o; if (/^(left|right)-ankle$/.test(o.name)) ankles[o.name] = o; if (/^(pelvis|chest)$/.test(o.name)) trunk[o.name] = o; });
    const fallback = (p, side) => {
      P.applyPose(p); P.root.updateMatrixWorld(true);
      const q = wrists[`${side}-wrist`].getWorldQuaternion(new THREE.Quaternion());
      const dir = u => { u.applyQuaternion(q); return rotY([u.x, u.y, u.z], -(p.chestYaw ?? p.yaw)); };
      return {palm: dir(new THREE.Vector3(0, -1, 0)), thumb: dir(new THREE.Vector3(0, 0, 1))};
    };
    // How far a drawn foot is turned from one that stands flat and points ahead: the detailed avatar's against the first ready position.
    apply(motions['taegeuk-1'].poseAtTime(0)); av.root.updateMatrixWorld(true);
    const flat = Object.fromEntries(['L', 'R'].map(S => [S, turn(`foot.${S}`).invert()]));
    const footOff = side => turn(`foot.${side === 'left' ? 'L' : 'R'}`).multiply(flat[side === 'left' ? 'L' : 'R']).angleTo(ankles[`${side}-ankle`].getWorldQuaternion(new THREE.Quaternion())) * 180 / Math.PI;
    // How far the hips or the chest are turned from those of the first ready position, the detailed avatar's against the fallback's.
    P.applyPose(motions['taegeuk-1'].poseAtTime(0)); P.root.updateMatrixWorld(true); const q = part => trunk[part].getWorldQuaternion(new THREE.Quaternion());
    const upright = Object.fromEntries(['pelvis', 'chest'].map(part => [part, {detailed: turn(part).invert(), fallback: q(part).invert()}])), trunkOff = part => turn(part).multiply(upright[part].detailed).angleTo(q(part).multiply(upright[part].fallback)) * 180 / Math.PI;
    // Every held hand of every lesson, turned or not, and every foot, the kicking ones among them.
    let held = 0, raised = 0, steepest = {tilt: 0};
    for (const fm of forms) {
      const m = motions[fm.id];
      m.CHAPTERS.forEach((ch, i) => {
        const p = m.poseAtTime(ch.at ?? ch.start); if (Math.abs(p.tilt || 0) > Math.abs(steepest.tilt)) steepest = p;
        for (const side of ['left', 'right']) {
          const f = fallback(p, side), d = facing(p, side), off = Math.acos(Math.min(1, f.palm.reduce((t, x, k) => t + x * d.palm[k], 0))) * 180 / Math.PI;
          assert.ok(off <= 10, `${fm.id} pose ${i + 1} ${side} (roll ${p.arms[side].roll || 0}): the fallback's palm faces ${off.toFixed(0)}° away from the detailed avatar's`);
          held++;
        }
        apply(p); av.root.updateMatrixWorld(true); P.applyPose(p); P.root.updateMatrixWorld(true);
        for (const side of ['left', 'right']) {
          const off = footOff(side); if (p.legs[side].ankle[1] > .3) raised++;
          assert.ok(off <= 3, `${fm.id} pose ${i + 1} ${side} foot: the fallback's points ${off.toFixed(0)}° away from the detailed avatar's`);
        }
        for (const part of ['pelvis', 'chest']) { const off = trunkOff(part); assert.ok(off <= 3, `${fm.id} pose ${i + 1}: the fallback's ${part} is ${off.toFixed(0)}° away from the detailed avatar's`); }
      });
    }
    assert.ok(held > 1400 && raised > 100, `only ${held} held hands and ${raised} raised feet were checked`);
    // Negative control: a foot whose roll is left out, as the fallback's was in side kicks, is caught.
    const kick = motions['taegeuk-4'].poseAtTime(motions['taegeuk-4'].CHAPTERS[8].at), side = kick.legs.left.ankle[1] > kick.legs.right.ankle[1] ? 'left' : 'right';
    apply(kick); av.root.updateMatrixWorld(true); P.applyPose({...kick, legs: {...kick.legs, [side]: {...kick.legs[side], roll: 0}}}); P.root.updateMatrixWorld(true);
    assert.ok(footOff(side) > 20, `a side kick without the foot's roll is ${footOff(side).toFixed(0)}° off`);
    // And hips or a chest that stay level, as both did, in the kick that leans them most.
    apply(steepest); av.root.updateMatrixWorld(true); P.applyPose({...steepest, tilt: 0, chestTilt: 0}); P.root.updateMatrixWorld(true);
    for (const part of ['pelvis', 'chest']) assert.ok(trunkOff(part) > 10, `the steepest kick without its lean: the ${part} is ${trunkOff(part).toFixed(0)}° off`);
  } finally { globalThis.Image = saved.Image; globalThis.document = saved.document; }
});

test('referee practice\'s push rests thumbs-up fists on the protector', async () => {
  // Blue pushes Red out with vertical fists, thumb side up, knuckles on the trunk protector (js/referee/scenarios.js).
  const {SCENARIOS} = await import('../js/referee/scenarios.js'), {solveFighter, stateAt} = await import('../js/referee/fighter.js');
  const s = SCENARIOS.find(x => x.push);
  for (let t = s.push.from; t <= s.push.to + 1e-9; t += .25) {
    const b = solveFighter(stateAt(s.keys.blue, t)); apply(b); av.root.updateMatrixWorld(true);
    for (const S of ['L', 'R']) {
      const along = world(`middle1.${S}`).sub(world(`hand.${S}`)).normalize(), k = world(`index1.${S}`).sub(world(`pinky1.${S}`)), thumb = k.sub(along.clone().multiplyScalar(k.dot(along))).normalize();
      assert.ok(thumb.y >= .9, `push ${t.toFixed(2)} s hand.${S}: the thumb side points ${thumb.y.toFixed(2)} up`);
    }
  }
});
