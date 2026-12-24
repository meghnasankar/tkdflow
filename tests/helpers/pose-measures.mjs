/* What can be measured on one pose of the figure, for the pairs of “Find the mistake”: in degrees and in centimeters, seen from the way the stance
   faces. Two poses that differ in one thing differ in the measures of that thing only. */
import { BODY, add, dot, footAxes, len, norm, rotX, rotY, rotZ, scale, sub } from '../../js/animation/motion-math.js';
import { SOLE_POINTS } from './foot-contact.mjs';

const SIDES = ['left', 'right'], other = (side) => (side === 'left' ? 'right' : 'left'), sign = (side) => (side === 'left' ? 1 : -1), DEG = 180 / Math.PI;
const FEET = [[-0.03, -0.06], [0.07, -0.06], [0.07, 0.1], [-0.03, 0.1], [0.01, 0.2]];   // the outline of a sole around its ankle, as in tests/sourced-measures.test.mjs: to the foot’s outside, ahead
const round = (a) => ((a % 360) + 540) % 360 - 180;
const bendOf = (a, b, c) => Math.acos(Math.max(-1, Math.min(1, dot(norm(sub(b, a)), norm(sub(c, b)))))) * DEG;
/** A point in the chest's own frame: it stays where it is when the trunk moves with the arm. */
const inChest = (pose, p) => rotZ(rotX(rotY(sub(p, pose.pelvis), -pose.chestYaw), -(pose.lean || 0)), -(pose.chestTilt || 0));
/** Points of the sole in the room: heel, ball and front. */
export const solePoints = (leg) => Object.fromEntries(Object.entries(SOLE_POINTS).map(([name, p]) => { const { left, up, fwd } = footAxes(leg); return [name, add(leg.ankle, add(add(scale(left, p[0]), scale(up, p[1])), scale(fwd, p[2])))]; }));

/** { name: number }. `lead` is the front leg, for a kick the kicking one: `kicks` says which. */
export function measures(pose, { facing, lead, kicks }) {
  const front = kicks || lead, legs = { lead: pose.legs[front], rear: pose.legs[other(front)] }, out = {};
  const seen = (v) => rotY(v, -facing), ankles = seen(sub(legs.lead.ankle, legs.rear.ankle)), sole = { lead: solePoints(legs.lead), rear: solePoints(legs.rear) };
  for (const [role, leg] of Object.entries(legs)) {
    const side = role === 'lead' ? front : other(front), axes = footAxes(leg), knee = sub(leg.knee, scale(add(leg.hip, leg.ankle), 0.5));
    out[`${role} knee bent`] = bendOf(leg.hip, leg.knee, leg.ankle);
    out[`${role} foot turned out`] = round(leg.yaw - facing) * sign(side);
    out[`${role} heel up`] = Math.asin(Math.max(-1, Math.min(1, (sole[role].heel[1] - sole[role].ball[1]) / len(sub(sole[role].heel, sole[role].ball))))) * DEG;
    // Only a knee that is bent points somewhere.
    out[`${role} knee inward`] = len([knee[0], 0, knee[2]]) > 0.05 ? round(leg.yaw - Math.atan2(knee[0], knee[2]) * DEG) * sign(side) : 0;
    out[`${role} toes pulled back`] = leg.toes || 0;
    if (kicks && role === 'lead') out['heel over toes'] = (sole.lead.heel[1] - sole.lead.front[1]) * 100, out['sole turned'] = Math.atan2(axes.left[1], axes.up[1]) * DEG;
  }
  // A stance is as long as from the hindmost point of the rear foot to the front toes, and as wide as the room between the inside edges. A foot on its ball counts where it would stand flat.
  const outline = (role) => { const leg = legs[role], own = sign(role === 'lead' ? front : other(front)), flat = sub(sole[role].ball, rotY([0, 0, BODY.ballOffset], leg.yaw)); return FEET.map(([across, ahead]) => seen(sub(add(flat, rotY([across * own, 0, ahead], leg.yaw)), legs.rear.ankle))); };
  const [ahead, behind] = [outline('lead'), outline('rear')], hips = seen(sub(pose.pelvis, legs.rear.ankle));
  if (!kicks) out['step long'] = (Math.max(...ahead.map((q) => q[2])) - Math.min(...behind.map((q) => q[2]))) * 100;
  if (!kicks) out['room between the feet'] = (Math.min(...ahead.map((q) => q[0] * sign(front))) - Math.max(...behind.map((q) => q[0] * sign(front)))) * 100;
  out['weight in front'] = 100 * hips[2] / ankles[2];
  out['hips high'] = pose.pelvis[1] * 100;
  out['trunk forward'] = pose.lean || 0; out['trunk sideways'] = pose.chestTilt || 0; out['trunk turned'] = round(pose.chestYaw - facing);
  out['head turned'] = round(pose.headYaw || 0);
  for (const side of SIDES) {
    const arm = pose.arms[side], wrist = inChest(pose, arm.wrist), elbow = inChest(pose, arm.elbow);
    out[`${side} hand to its side`] = wrist[0] * sign(side) * 100; out[`${side} hand high`] = wrist[1] * 100; out[`${side} hand ahead`] = wrist[2] * 100;
    out[`${side} elbow to its side`] = elbow[0] * sign(side) * 100; out[`${side} elbow high`] = elbow[1] * 100; out[`${side} elbow ahead`] = elbow[2] * 100;
    out[`${side} arm bent`] = bendOf(arm.shoulder, arm.elbow, arm.wrist); out[`${side} wrist bent`] = Math.abs(arm.bend || 0); out[`${side} fingers`] = 10 * (arm.open || 0);
  }
  return out;
}
/** The names of the measures in which two poses differ by more than 1 degree or 1 cm. */
export const differences = (a, b) => Object.keys(a).filter((name) => Math.abs(a[name] - b[name]) > 1);
/** Every bone of arms and legs, in m. */
export const bones = (pose) => SIDES.flatMap((s) => { const a = pose.arms[s], l = pose.legs[s]; return [len(sub(a.shoulder, a.elbow)), len(sub(a.elbow, a.wrist)), len(sub(l.hip, l.knee)), len(sub(l.knee, l.ankle))]; });
