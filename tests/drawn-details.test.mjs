/* Small things that caught the eye in playback, measured on the detailed avatar as the page plays it: the belt ends swing instead of
   snapping and hang beside a raised leg, the head never whips round, and the jacket's inside does not show at the shoulders (and is
   drawn light where it does show). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE, core, av, apply, forms, motions, meshes, meta, binary, json, posed, posedAll, restPositions, poseTime} from './helpers/detailed-avatar.mjs';
import {world} from './helpers/drawn-hand.mjs';
import {narratedMotion} from '../js/animation/narrated-motion.js';

const paged = Object.fromEntries(forms.map(({id}) => [id, narratedMotion(motions[id], json(`data/narration/${id}.json`), id)]));
const ends = ['belt-end.L', 'belt-end.R'].map(name => av.skeleton.bones.find(b => b.name === name));

/* The furthest a belt end turns from one frame to the next (degrees), 60 frames a second, from `from` to `to`; `rate` 2 = played twice as fast. */
function beltTurn(m, from, to, rate = 1) {
  let last = null, most = 0;
  for (let t = from; t <= to; t += rate / 60) { apply(m.poseAtTime(t)); const now = ends.map(b => b.quaternion.clone()); if (last) most = Math.max(most, ...now.map((q, i) => q.angleTo(last[i]) * 180 / Math.PI)); last = now; }
  return most;
}
test('the belt ends swing clear of a kicking or lifted leg and never snap: at most 30° in one frame', () => {
  let moves = 0;
  for (const {id} of forms) {
    const m = paged[id], plans = motions[id].referencePlans; if (!plans) continue;
    plans.forEach((plan, i) => {
      if (!i || !(plan.kick || ['left', 'right'].some(s => plan.before.feet[s].pos[1] > .15 || plan.after.feet[s].pos[1] > .15))) return;
      const from = m.CHAPTERS[i].start, to = Math.min(m.DURATION, m.CHAPTERS[i].at ?? m.CHAPTERS[i + 1]?.start ?? m.DURATION); moves++;
      const most = beltTurn(m, from, to); assert.ok(most <= (plan.leap ? 60 : 30),   // (in a jump the thigh under it comes up at the body's real pace)
        `${id} pose ${i + 1}: a belt end turns ${most.toFixed(0)}° in one frame`);
    });
  }
  assert.ok(moves > 110, `${moves} kicks and lifted legs`);
  const kick = motions.koryo.referencePlans.findIndex(p => p.kick), c = paged.koryo.CHAPTERS[kick];
  assert.ok(beltTurn(paged.koryo, c.start, c.at ?? paged.koryo.CHAPTERS[kick + 1].start, 6) > 30, 'the same kick six times as fast is seen to snap (negative control)');
});

/* How much of each belt end the drawn trouser legs hide (0 to 1): points about a centimeter apart over the end's front, each compared with the
   trouser surface at the same place along and around the thigh. */
const boneAt = name => av.skeleton.bones.findIndex(b => b.name === name), THIGHS = ['thigh.L', 'thigh.R'].map(boneAt), SHINS = ['shin.L', 'shin.R'].map(boneAt);
const strips = (() => {   // the front of an end is a flat strip from the knot to its tip, found by its four corners
  const at = meshes.black.geometry.attributes.position, corner = q => { let best = -1, d = 1; for (let i = 0; i < at.count; i++) { const e = Math.hypot(at.getX(i) - q[0], at.getY(i) - q[1], at.getZ(i) - q[2]); if (e < d) { d = e; best = i; } } assert.ok(d < .004, 'a corner of the belt end is where it was'); return best; };
  return [[[-.003, .958, .168], [.037, .962, .168], [.063, .703, .168], [.023, .699, .168]], [[-.039, .962, .168], [0, .957, .168], [-.031, .699, .168], [-.070, .704, .168]]].map(quad => quad.map(corner));
})(), GRID = Array.from({length: 26 * 4}, (_, n) => { const u = (n % 4 + .5) / 4, v = (Math.floor(n / 4) + .5) / 26; return [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v]; });
const trousers = (() => { const g = meshes.cloth.geometry.attributes, out = [[], []]; for (let i = 0; i < g.position.count; i += 2) { const w = [0, 0]; for (let k = 0; k < 4; k++) for (const j of [0, 1]) if ([THIGHS[j], SHINS[j]].includes(g.skinIndex.getComponent(i, k))) w[j] += g.skinWeight.getComponent(i, k); for (const j of [0, 1]) if (w[j] > .25) out[j].push(i); } return out; })();
function hiddenEnds() {
  av.root.updateMatrixWorld(true); av.skeleton.update(); const CELL = .02, ABOVE = -.12;
  const legs = ['L', 'R'].map((S, j) => {
    const hip = world(`thigh.${S}`), along = world(`shin.${S}`).sub(hip), long = along.length(); along.normalize(); const x = new THREE.Vector3(1, 0, 0).addScaledVector(along, -along.x).normalize(), y = along.clone().cross(x);
    const round = p => { const q = p.clone().sub(hip), a = q.dot(x), b = q.dot(y); return {u: q.dot(along), turn: Math.atan2(b, a), r: Math.hypot(a, b)}; }, rows = new Map();
    for (const i of trousers[j]) { const c = round(posed('cloth', i)); if (c.u < ABOVE || c.u > long) continue; const k = Math.round(c.u / CELL); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(c); }
    // How far under the cloth a point is (below 0: outside it); null where there is no cloth beside it.
    return p => { const {u, turn, r} = round(p); if (u < ABOVE || u > long || r > .3) return null; let sum = 0, n = 0; const k = Math.round(u / CELL);
      for (let q = k - 2; q <= k + 2; q++) for (const c of rows.get(q) ?? []) { const d = c.turn - turn, side = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * r, up = Math.abs(c.u - u); if (side > .04 || up > .04) continue; const w = 1 / (1e-4 + side * side + up * up); sum += c.r * w; n += w; }
      return n ? sum / n - r : null; };
  });
  return strips.map(quad => { const corners = quad.map(i => posed('black', i)); return GRID.filter(w => { const p = new THREE.Vector3(); corners.forEach((c, k) => p.addScaledVector(c, w[k])); return legs.some(under => under(p) > .002); }).length / GRID.length; });
}
/* The same, once for each shape of the legs and the belt ends: the forms repeat their stances. */
const looked = new Map();
function hidden(p) {
  apply(p); av.root.updateMatrixWorld(true); const back = world('pelvis'), turn = new THREE.Quaternion().setFromRotationMatrix(av.skeleton.bones[boneAt('pelvis')].matrixWorld).invert();
  const key = [...['thigh.L', 'shin.L', 'thigh.R', 'shin.R'].flatMap(n => world(n).sub(back).applyQuaternion(turn).toArray()), ...ends.flatMap(b => b.quaternion.toArray())].map(v => Math.round(v * 50)).join();
  if (!looked.has(key)) looked.set(key, Math.max(...hiddenEnds())); return looked.get(key);
}
/* A belt end lies on a thigh until that is raised too high for it; then it slips off, away from the leg, and hangs beside it on the other
   thigh. (In deep stances the drawn trousers are wider than the thigh, and hid up to four fifths of an end that lay on the thigh alone.) */
test('the belt ends lie on the trouser legs or hang beside them; the legs hide no more than a quarter of one, except in passing', () => {
  let poses = 0, straight = 0, moves = 0, through = 0; const STEP = .1;
  for (const {id} of forms) {
    const m = motions[id];
    m.CHAPTERS.forEach((c, i) => {
      const held = hidden(m.poseAtTime(poseTime(m, i))); poses++; assert.ok(held <= .25, `${id} pose ${i + 1}: ${(held * 100).toFixed(0)}% of a belt end is in a trouser leg`);
      if (i % 9 === 0) { for (const b of ends) b.quaternion.identity(); if (Math.max(...hiddenEnds()) > .25) straight++; }
      if (!i || c.at === undefined) return; moves++;
      for (let t = c.start; t < c.at; t += STEP) if (hidden(m.poseAtTime(t)) > .25) through += STEP;
    });
  }
  assert.ok(poses > 740 && moves > 700 && through < 13, `${moves} moves: more than a quarter of a belt end is in a leg for ${through.toFixed(1)} s in all`);
  // (20 of 84 since the hips open in a Kukkiwon front kick: that takes one thigh out from behind an end that hangs straight)
  assert.ok(straight >= 20, `ends that hang straight down from the knot would be hidden in ${straight} of ${Math.ceil(poses / 9)} poses (negative control)`);
});

/* The fastest the head turns, in degrees a second. */
function headSpeed(m, rate = 1) {
  let last = null, most = 0;
  for (let t = 0; t <= m.DURATION; t += rate / 30) { const p = m.poseAtTime(t), y = (p.chestYaw ?? p.yaw) + (p.headYaw || 0); if (last !== null) most = Math.max(most, Math.abs(((y - last) % 360 + 540) % 360 - 180) * 30); last = y; }
  return most;
}
test('the head turns no faster than 240° a second in any lesson', () => {
  for (const {id} of forms) { const v = headSpeed(paged[id]); assert.ok(v <= 240, `${id}: ${v.toFixed(0)}° a second`); }
  assert.ok(headSpeed(paged['taegeuk-6'], 2) > 300, 'played twice as fast, it is seen to whip round (negative control)');
});

/* How much of the jacket's inside is seen round a shoulder (cm²): looked at from five directions over a 32 cm square in 1 cm steps, the
   steps whose nearest cloth is a back face. The collar's own inside, meant to be seen, is left out. */
const cloth = meshes.cloth.geometry, index = cloth.index.array, rest = restPositions('cloth'), VIEWS = [[25, -5], [-25, 5], [0, 0], [60, 0], [-60, 0]];
const near = [], sleeve = new Set();
for (let t = 0; t < index.length; t += 3) {
  const v = [0, 1, 2].map(k => rest[index[t + k]]);
  if ((v[0].y + v[1].y + v[2].y) / 3 > 1 || Math.abs(v[0].x) > .22) near.push(t);
  if (v.every(p => Math.abs(p.x) > .10 && p.y > 1.12)) sleeve.add(t);
}
const others = Object.keys(meshes).filter(n => n !== 'cloth');
function insideSeen(p) {
  apply(p); const jacket = posedAll('cloth'), rest = others.map(n => [posedAll(n), meshes[n].geometry.index.array]), N = 32, HALF = .16, STEP = .01; let worst = 0;
  for (const side of ['left', 'right']) for (const [az, el] of VIEWS) {
    const a = (p.chestYaw + (side === 'left' ? az : -az)) * Math.PI / 180, e = el * Math.PI / 180, to = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), X = new THREE.Vector3(0, 1, 0).cross(to).normalize(), Y = to.clone().cross(X), O = new THREE.Vector3(...p.arms[side].shoulder);
    const depth = new Float32Array(N * N).fill(-9), back = new Uint8Array(N * N);
    const draw = (V, I, t, own) => {
      const q = [0, 1, 2].map(k => { const v = V[I[t + k]].clone().sub(O); return [v.dot(X), v.dot(Y), v.dot(to)]; }), area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
      const lo = i => Math.max(0, Math.ceil((Math.min(q[0][i], q[1][i], q[2][i]) + HALF) / STEP - .5)), hi = i => Math.min(N - 1, Math.floor((Math.max(q[0][i], q[1][i], q[2][i]) + HALF) / STEP - .5)); if (Math.abs(area) < 1e-9) return;
      for (let gy = lo(1); gy <= hi(1); gy++) for (let gx = lo(0); gx <= hi(0); gx++) {
        const x = (gx + .5) * STEP - HALF, y = (gy + .5) * STEP - HALF, w0 = ((q[1][0] - x) * (q[2][1] - y) - (q[2][0] - x) * (q[1][1] - y)) / area, w1 = ((q[2][0] - x) * (q[0][1] - y) - (q[0][0] - x) * (q[2][1] - y)) / area, w2 = 1 - w0 - w1; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * q[0][2] + w1 * q[1][2] + w2 * q[2][2], g = gy * N + gx; if (z > depth[g]) { depth[g] = z; back[g] = own && area < 0 && sleeve.has(t) ? 1 : 0; }
      }
    };
    for (const t of near) draw(jacket, index, t, true); for (const [V, I] of rest) for (let t = 0; t < I.length; t += 3) draw(V, I, t, false);
    worst = Math.max(worst, back.reduce((s, b) => s + b, 0));
  }
  return worst;
}
test('the jacket’s inside does not show at the shoulders in any held pose', () => {
  for (const {id} of forms) motions[id].CHAPTERS.forEach((c, i) => { const seen = insideSeen(motions[id].poseAtTime(poseTime(motions[id], i))); assert.ok(seen <= 30, `${id} pose ${i + 1}: ${seen} cm² of the jacket's inside`); });
  // With the skin weights as the file has them, before the chest's cloth is eased off the shoulder bones, a raised or crossed arm pulls it inside out (negative control).
  const weight = cloth.attributes.skinWeight.array, kept = weight.slice(), {skinWeight, vertices} = meta.groups.find(g => g.material === 'cloth');
  weight.set(new Uint8Array(binary, skinWeight, vertices * 4));
  try { for (const [id, pose] of [['joong-gun', 14], ['jitae', 17], ['taegeuk-4', 6]]) { const seen = insideSeen(motions[id].poseAtTime(poseTime(motions[id], pose - 1))); assert.ok(seen > 60, `${id} pose ${pose} with the shipped weights: ${seen} cm²`); } }
  finally { weight.set(kept); }
});

test('where a sleeve folds away from the chest, the inside of the jacket is drawn nearly as light as the outside', () => {
  // The hook rewrites three.js's own shader: if a later version words that differently, the armpits go dark again without any error.
  const jacket = meshes.cloth.material, plain = THREE.ShaderLib.physical.fragmentShader, shader = {fragmentShader: plain};
  assert.ok(jacket.isMeshStandardMaterial && jacket.side === THREE.DoubleSide, 'both faces of the cloth are drawn'); jacket.onBeforeCompile(shader);
  const light = shader.fragmentShader.indexOf('if (!gl_FrontFacing) outgoingLight = max(outgoingLight, diffuseColor.rgb * INSIDE);'), share = Number(/#define INSIDE (\.\d+)\n/.exec(shader.fragmentShader)?.[1]);
  assert.ok(!plain.includes('INSIDE') && share >= .6 && share <= .8, `the inside is at least ${share} as light as the cloth itself`);
  assert.ok(light > shader.fragmentShader.indexOf('vec3 outgoingLight =') && light < shader.fragmentShader.indexOf('#include <opaque_fragment>'), 'after the light is worked out, before it is written');
});

test('building an avatar leaves the file’s bytes alone, so a second one from the same bytes is the same', () => {
  const bytes = binary.slice(0), first = core.buildAvatar(meta, bytes), second = core.buildAvatar(meta, bytes);
  assert.deepEqual(new Uint8Array(bytes), new Uint8Array(binary));
  const weights = av => av.root.children.filter(c => c.isSkinnedMesh).map(m => [m.name, Buffer.from(m.geometry.attributes.skinWeight.array).toString('base64'), Buffer.from(m.geometry.attributes.skinIndex.array.buffer).toString('base64')]);
  assert.deepEqual(weights(first), weights(second));
});
