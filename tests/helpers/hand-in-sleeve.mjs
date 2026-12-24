/* How deep the drawn hands are in the sleeve of the other arm, from the shipped figure's own vertices. The arms' simple
   capsules (js/animation/arm-motion.js) don't show it: a sleeve hangs well below its forearm. A vertex is in the sleeve when
   the sleeve's triangles wind once round it; its depth is the way to the nearest vertex of the sleeve (cm). */
import {THREE, apply, av, meshes, meta} from './detailed-avatar.mjs';

const at = new THREE.Vector3(), names = meta.bones.map(b => b.name);
const share = (mesh, i, bones) => { const {skinIndex, skinWeight} = meshes[mesh].geometry.attributes; let sum = 0; for (let k = 0; k < 4; k++) if (bones.test(names[skinIndex.getComponent(i, k)])) sum += skinWeight.getComponent(i, k); return sum; };
function sleeveOf(S) {
  const index = meshes.cloth.geometry.index.array, bones = new RegExp(`^(fore|elbow|upper)\\w*\\.${S}$`), corners = [];
  for (let i = 0; i < index.length; i += 3) { const t = [index[i], index[i + 1], index[i + 2]]; if (t.every(v => share('cloth', v, bones) > .5)) corners.push(...t); }
  const ids = [...new Set(corners)], place = new Map(ids.map((v, i) => [v, 3 * i]));
  return {ids, corners: corners.map(v => place.get(v)), P: new Float64Array(3 * ids.length)};
}
function handOf(S) {
  const bones = new RegExp(`^(hand|index\\d|middle\\d|ring\\d|pinky\\d|thumb\\d)\\.${S}$`), out = [];
  for (let i = 0; i < meshes.skin.geometry.attributes.position.count; i++) if (share('skin', i, bones) > .5) out.push(i);
  return out;
}
const SLEEVES = {left: sleeveOf('L'), right: sleeveOf('R')}, HANDS = {left: handOf('L'), right: handOf('R')};

/** {left, right}: how deep (cm) that hand is in the other arm's sleeve in a lesson pose. Every `step`th vertex of the hand is looked at. */
export function handsInSleeves(pose, step = 4) {
  apply(pose); av.root.updateMatrixWorld(true);
  return Object.fromEntries(['left', 'right'].map(side => {
    const {ids, corners, P} = SLEEVES[side === 'left' ? 'right' : 'left'], lo = [9, 9, 9], hi = [-9, -9, -9];
    ids.forEach((v, i) => { meshes.cloth.getVertexPosition(v, at).toArray(P, 3 * i); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[3 * i + k]); hi[k] = Math.max(hi[k], P[3 * i + k]); } });
    let deep = 0;
    for (let j = 0; j < HANDS[side].length; j += step) {
      const {x, y, z} = meshes.skin.getVertexPosition(HANDS[side][j], at); if (x < lo[0] || x > hi[0] || y < lo[1] || y > hi[1] || z < lo[2] || z > hi[2]) continue;
      let round = 0;   // the solid angles of all triangles, halved
      for (let i = 0; i < corners.length; i += 3) {
        const a = corners[i], b = corners[i + 1], c = corners[i + 2], ax = P[a] - x, ay = P[a + 1] - y, az = P[a + 2] - z, bx = P[b] - x, by = P[b + 1] - y, bz = P[b + 2] - z, cx = P[c] - x, cy = P[c + 1] - y, cz = P[c + 2] - z;
        const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(cx * cx + cy * cy + cz * cz);
        round += Math.atan2(ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx), la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb);
      }
      if (Math.abs(round) < Math.PI) continue;
      let near = 9; for (let i = 0; i < P.length; i += 3) near = Math.min(near, (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2);
      deep = Math.max(deep, 100 * Math.sqrt(near));
    }
    return [side, deep];
  }));
}
