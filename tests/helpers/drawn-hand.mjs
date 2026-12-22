/* Which way the hands of the drawn (detailed) avatar face at a pose, measured on its posed bones. The palm is the hand bone's palm side,
   calibrated from a closed fist: the folded fingertips lie on it. */
import {THREE, av, apply, boneIndex, meta} from './detailed-avatar.mjs';
import {rotY} from '../../js/animation/motion-math.js';
export const world = n => av.bones[boneIndex[n]].getWorldPosition(new THREE.Vector3());
export const turn = n => av.bones[boneIndex[n]].getWorldQuaternion(new THREE.Quaternion());
const PALM = {};
function palmAxis(p, side) {
  const S = side === 'left' ? 'L' : 'R'; if (PALM[S]) return PALM[S];
  apply({...p, arms: {...p.arms, [side]: {...p.arms[side], open: 0, roll: 0}}}); av.root.updateMatrixWorld(true);
  const b = meta.bones[boneIndex[`middle3.${S}`]], len = new THREE.Vector3(...b.tail).distanceTo(new THREE.Vector3(...b.head));
  const tip = world(`middle3.${S}`).add(new THREE.Vector3(0, len, 0).applyQuaternion(turn(`middle3.${S}`)));
  const along = world(`middle1.${S}`).sub(world(`hand.${S}`)).normalize(), t = tip.sub(world(`middle1.${S}`));
  return PALM[S] = t.sub(along.clone().multiplyScalar(t.dot(along))).normalize().applyQuaternion(turn(`hand.${S}`).invert());
}
/* Which way a hand's palm, thumb edge and length face at a pose, in the chest's own frame (x to the performer's left). */
export function facing(p, side) {
  const S = side === 'left' ? 'L' : 'R', local = palmAxis(p, side); apply(p); av.root.updateMatrixWorld(true);
  const dir = q => rotY([q.x, q.y, q.z], -(p.chestYaw ?? p.yaw));
  const along = world(`middle1.${S}`).sub(world(`hand.${S}`)).normalize(), k = world(`index1.${S}`).sub(world(`pinky1.${S}`));
  return {palm: dir(local.clone().applyQuaternion(turn(`hand.${S}`))), thumb: dir(k.sub(along.clone().multiplyScalar(k.dot(along))).normalize()), along: dir(along)};
}
