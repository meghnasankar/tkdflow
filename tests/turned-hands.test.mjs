/* Turned hands, on the drawn meshes: the shipped avatar posed by the real poser at every held pose of every lesson whose
   hand carries a roll. Checked here (docs/IMPROVEMENTS-2026-11-18.md, 9 December):
   - Each hand faces the way its sources describe. A roll of -sign(side)·r turns a palm up (supinates) and +sign(side)·r
     turns it down; every turned hand except the wrist turn used to have the sign backwards, so the uppercuts ended thumb
     down (the pulling uppercuts' palms toward the opponent, the double uppercuts' out, forward and down) and the upturned
     spear-hands palm out and down.
   - The drawn wrist keeps its width. The poser shares the roll with the forearm (avatar-core.js FOREARM_TWIST); when the hand
     took it alone, the wrist, weighted about half to each bone, kept a quarter to a third of its width at 150–160° and under
     three quarters at 90°. The sleeve round the elbow, where the elbow helper takes half of the forearm's share, keeps its
     width too; only a few of its vertices near the elbow are drawn in.
   - Referee practice's push rests thumbs-up fists on the protector (it showed thumbs-down fists).
   - The fallback avatar, shown when the detailed one can't load, faces every hand, turned or not, as the detailed one does.
   Directions are in the chest frame with x toward the hand's own side (out), y up and z forward. The palm is the hand bone's
   palm side, calibrated from a closed fist (the folded fingertips lie on it); the thumb edge runs across the knuckles from
   the little finger's to the index finger's, square to the hand. Widths are distances from the drawn arm's axis, through
   the posed shoulder, elbow and wrist bones (the poser draws the lesson's joints 9 mm higher, apply.lift). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE, av, apply, meshes, meta, boneIndex, motions, forms} from './helpers/detailed-avatar.mjs';
import {rotY} from '../js/animation/motion-math.js';

const names = meta.bones.map(b => b.name);
const world = n => av.bones[boneIndex[n]].getWorldPosition(new THREE.Vector3());
const turn = n => av.bones[boneIndex[n]].getWorldQuaternion(new THREE.Quaternion());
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
const PALM = {};
function palmAxis(p, side) {
  const S = side === 'left' ? 'L' : 'R'; if (PALM[S]) return PALM[S];
  apply({...p, arms: {...p.arms, [side]: {...p.arms[side], open: 0, roll: 0}}}); av.root.updateMatrixWorld(true);
  const b = meta.bones[boneIndex[`middle3.${S}`]], len = new THREE.Vector3(...b.tail).distanceTo(new THREE.Vector3(...b.head));
  const tip = world(`middle3.${S}`).add(new THREE.Vector3(0, len, 0).applyQuaternion(turn(`middle3.${S}`)));
  const along = world(`middle1.${S}`).sub(world(`hand.${S}`)).normalize(), t = tip.sub(world(`middle1.${S}`));
  return PALM[S] = t.sub(along.clone().multiplyScalar(t.dot(along))).normalize().applyQuaternion(turn(`hand.${S}`).invert());
}
/* Which way a hand's palm and thumb edge face at a pose (chest frame, x toward the hand's own side). */
function facing(p, side) {
  const S = side === 'left' ? 'L' : 'R', local = palmAxis(p, side); apply(p); av.root.updateMatrixWorld(true);
  const s = side === 'left' ? 1 : -1, dir = q => { const c = rotY([q.x, q.y, q.z], -(p.chestYaw ?? p.yaw)); return [s * c[0], c[1], c[2]]; };
  const along = world(`middle1.${S}`).sub(world(`hand.${S}`)).normalize(), k = world(`index1.${S}`).sub(world(`pinky1.${S}`));
  return {palm: dir(local.clone().applyQuaternion(turn(`hand.${S}`))), thumb: dir(k.sub(along.clone().multiplyScalar(k.dot(along))).normalize())};
}
/* What each turned technique's hand should do at its held moment, after its sources. */
const EXPECT = {
  'double-uppercut': ['palm up (turned over, jeocheo)', f => f.palm[1] >= .9],
  'pulling-uppercut': ['palm up and toward the face (turned over)', f => f.palm[1] >= .6 && f.palm[2] <= -.5],
  'low-upturned-spearhand': ['palm up (turned over)', f => f.palm[1] >= .75],
  // These three raise the hand with the fingers well up, so no roll turns the palm fully up.
  'reverse-knifehand-block': ['thumb edge leading out, palm turned up', f => f.thumb[0] >= .85 && f.palm[1] >= .4],
  'ridgehand-opening-block': ['thumb edges leading out, palms toward the performer', f => f.thumb[0] >= .9 && f.palm[2] <= -.7],
  'ridgehand-guard': ['front hand: thumb edge leading out, palm turned up', f => f.thumb[0] >= .8 && f.palm[1] >= .6],
  'wrist-turn': ['open, palm down', (f, a) => a.open >= .99 && f.palm[1] <= -.7],
};
/* Every held hand that carries a roll, with the technique that turned it: the pose's own, or for a kick that keeps the
   block's hands (Joong-Gun 3 and 6), the block's. A turned hand with no technique here is reported. */
const turnedBy = (m, i, side) => {
  for (let k = i; k >= 0; k--) {
    const acts = m.referencePlans[k].actions || [];
    for (const a of acts) if (EXPECT[a.type] && (a.type === 'double-uppercut' || a.type === 'ridgehand-opening-block' || (a.side === 'both' ? (a.leadSide ?? 'right') : a.side) === side)) return a.type;
    if (!acts.some(a => a.type.includes('kick'))) return null;   // only a kick carries the previous technique's hands
  }
  return null;
};
const cases = [], unexplained = [];
for (const fm of forms) {
  if (fm.id === 'taegeuk-1') continue;
  const m = motions[fm.id];
  m.referencePlans.forEach((plan, i) => {
    const p = m.poseAtTime(m.CHAPTERS[i].at);
    for (const side of ['left', 'right']) {
      if (Math.abs(p.arms[side].roll || 0) < 20) continue;
      const type = turnedBy(m, i, side);
      if (type) cases.push({id: fm.id, n: i + 1, type, side, p}); else unexplained.push(`${fm.id} pose ${i + 1} ${side} (roll ${p.arms[side].roll})`);
    }
  });
}
const label = c => `${c.id} pose ${c.n} (${c.side} ${c.type}, roll ${c.p.arms[c.side].roll})`;
const fmt = x => x.map(y => y.toFixed(2)).join(', ');

test('every turned hand in the lessons is checked', () => {
  assert.deepEqual(unexplained, [], 'turned hands with no expected facing');
  const kinds = {}; for (const c of cases) kinds[c.type] = (kinds[c.type] ?? 0) + 1;
  assert.deepEqual(kinds, {'double-uppercut': 6, 'pulling-uppercut': 4, 'low-upturned-spearhand': 2, 'reverse-knifehand-block': 4, 'ridgehand-opening-block': 2, 'ridgehand-guard': 1, 'wrist-turn': 3});
});

test('each turned hand faces the way its sources describe', () => {
  for (const c of cases) {
    const f = facing(c.p, c.side), [what, ok] = EXPECT[c.type];
    assert.ok(ok(f, c.p.arms[c.side]), `${label(c)}: should be ${what}; palm ${fmt(f.palm)}, thumb edge ${fmt(f.thumb)}`);
  }
});

test('the facing check sees a turn in the wrong direction (negative control)', () => {
  // The same hands turned the other way round (the way main turned all but the wrist turns): every one must fail.
  for (const c of cases) {
    const a = c.p.arms[c.side], q = {...c.p, arms: {...c.p.arms, [c.side]: {...a, roll: -a.roll}}};
    assert.ok(!EXPECT[c.type][1](facing(q, c.side), a), `${label(c)}: the opposite turn should not pass`);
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

test('the fallback avatar faces every hand as the detailed one does', async () => {
  // The procedural avatar shown when the detailed one can't load (js/animation/avatar.js) rests every hand 68° further palm
  // down about the forearm, turned or not; its roll allows for that (WRIST_OFFSET), or every hand would face 68° off.
  const saved = {Image: globalThis.Image, document: globalThis.document}, ctx = new Proxy({}, {get: () => () => ({}), set: () => true});
  globalThis.document = {createElement: () => ({width: 0, height: 0, getContext: () => ctx})};   // it draws cloth textures
  globalThis.Image = class { constructor() { this.width = 64; this.height = 64; } set src(_) { queueMicrotask(() => this.onload?.()); } };
  try {
    const {createProceduralAvatar} = await import('../js/animation/avatar.js');
    const P = await new Promise((resolve, reject) => { const a = createProceduralAvatar({onReady: () => resolve(a), onError: reject}); });
    const wrists = {}; P.root.traverse(o => { if (/^(left|right)-wrist$/.test(o.name)) wrists[o.name] = o; });
    const fallback = (p, side) => {
      P.applyPose(p); P.root.updateMatrixWorld(true);
      const q = wrists[`${side}-wrist`].getWorldQuaternion(new THREE.Quaternion()), s = side === 'left' ? 1 : -1;
      const dir = u => { u.applyQuaternion(q); const k = rotY([u.x, u.y, u.z], -(p.chestYaw ?? p.yaw)); return [s * k[0], k[1], k[2]]; };
      return {palm: dir(new THREE.Vector3(0, -1, 0)), thumb: dir(new THREE.Vector3(0, 0, 1))};
    };
    // Every held hand of every lesson, turned or not.
    let held = 0;
    for (const fm of forms) {
      const m = motions[fm.id];
      m.CHAPTERS.forEach((ch, i) => {
        const p = m.poseAtTime(ch.at ?? ch.start);
        for (const side of ['left', 'right']) {
          const f = fallback(p, side), d = facing(p, side), off = Math.acos(Math.min(1, f.palm.reduce((t, x, k) => t + x * d.palm[k], 0))) * 180 / Math.PI;
          assert.ok(off <= 10, `${fm.id} pose ${i + 1} ${side} (roll ${p.arms[side].roll || 0}): the fallback's palm faces ${off.toFixed(0)}° away from the detailed avatar's`);
          held++;
        }
      });
    }
    assert.ok(held > 1400, `only ${held} held hands were checked`);
    for (const c of cases) {
      const f = fallback(c.p, c.side);
      assert.ok(EXPECT[c.type][1](f, c.p.arms[c.side]), `${label(c)}: the fallback's hand should be ${EXPECT[c.type][0]}; palm ${fmt(f.palm)}, thumb edge ${fmt(f.thumb)}`);
    }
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
