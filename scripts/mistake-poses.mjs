/* The two poses of a pair of “Find the mistake”: the right one is the end of a move in a lesson, as it is there. The wrong one is made from it with the
   lessons' own tools: a stance with other measures, a hand at another place, a trunk that leans. Bones keep their length, feet stay on the floor and
   knees and elbows bend the way they can. docs/find-the-mistake.md says what `wrong` in layout/mistakes.json can hold. */
import { BODY, add, dot, footTurn, footAxes, len, norm, rotX, rotY, rotZ, scale, solveTwoBone, sub } from '../js/animation/motion-math.js';
import { armJoints, armPlaces } from '../js/animation/arm-motion.js';
import { stancePelvis, stanceShape, tipHeel, withinReach } from '../js/animation/stances.js';
import { motionOf } from './build-basics.mjs';

const SIDES = ['left', 'right'], RAD = Math.PI / 180, sign = (side) => (side === 'left' ? 1 : -1), other = (side) => (side === 'left' ? 'right' : 'left');
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Out of the chest's own frame (x to the left, z ahead) into the room, and back. */
const chestAt = (pose) => ({
  out: (v) => add(pose.pelvis, rotY(rotX(rotZ(v, pose.chestTilt || 0), pose.lean || 0), pose.chestYaw)),
  into: (v) => rotZ(rotX(rotY(sub(v, pose.pelvis), -pose.chestYaw), -(pose.lean || 0)), -(pose.chestTilt || 0)),
});
const hipOf = (pose, side) => { const o = [sign(side) * BODY.hipOffset[0], BODY.hipOffset[1], 0]; return add(pose.pelvis, rotY(pose.tilt ? rotZ(o, pose.tilt) : o, pose.yaw)); };

/** A leg from its hip to its foot, the knee over the toes, or turned `inward` degrees from there. */
function legTo(pose, side, foot, inward = 0) {
  const hip = hipOf(pose, side), ahead = rotY([0, 0, 1], foot.yaw - sign(side) * inward), { joint: knee, end: ankle } = solveTwoBone(hip, foot.pos, BODY.thigh, BODY.shin, add(hip, scale(ahead, 0.6)));
  return { hip, knee, ankle, yaw: foot.yaw, pitch: foot.pitch || 0, lateral: norm(cross(norm(sub(knee, hip)), norm(sub(ankle, knee)))) };
}
/** Where a foot would stand with its sole on the floor: a heel that is up only tips it. */
const flat = (leg) => (leg.pitch > 0 ? sub(leg.ankle, tipHeel([0, 0, 0], leg.yaw, leg.pitch)) : leg.ankle);

/** The stance with some of its measures changed. The lead foot stays where it is; `rear` and `lead` say which one is meant. */
function standOtherwise(pose, plan, { tradition, stance, lead, facing }, { length = 0, width = 0, turn = {}, knee = {}, heel = {}, inward = {}, hips }) {
  const own = stanceShape(tradition, stance), rear = other(lead), role = (side) => (side === lead ? 'lead' : 'rear');
  const shape = { ...own, length: own.length + length, width: own.width + width, turn: { lead: own.turn.lead + (turn.lead || 0), rear: own.turn.rear + (turn.rear || 0) }, knee: { ...own.knee, ...knee } };
  const before = Object.fromEntries(SIDES.map((s) => [s, { pos: flat(pose.legs[s]), yaw: pose.legs[s].yaw }]));
  const feet = Object.fromEntries(SIDES.map((s) => [s, { pos: s === rear ? sub(before[s].pos, rotY([sign(lead) * width, 0, length], facing)) : before[s].pos, yaw: before[s].yaw + sign(s) * (turn[role(s)] || 0) }]));
  // The hips move by as much as the changed stance asks for, or as `hips` says (to the lead foot's side, up, ahead).
  const by = sub(stancePelvis(feet, shape, lead, facing, pose.yaw), stancePelvis(before, own, lead, facing, pose.yaw));
  pose.pelvis = add(add(pose.pelvis, by), hips ? rotY([sign(lead) * hips[0], hips[1], hips[2]], facing) : [0, 0, 0]);
  for (const s of SIDES) {
    const tip = heel[role(s)] ?? (pose.legs[s].pitch || 0), foot = { ...feet[s], pitch: tip, pos: tip > 0 ? tipHeel(feet[s].pos, feet[s].yaw, tip) : feet[s].pos };
    pose.legs[s] = { foot, inward: (own.in?.[role(s)] || 0) + (inward[role(s)] || 0) };
  }
  pose.pelvis = withinReach(pose.pelvis, Object.fromEntries(SIDES.map((s) => [s, pose.legs[s].foot])), pose.yaw, pose.tilt);
  for (const s of SIDES) pose.legs[s] = legTo(pose, s, pose.legs[s].foot, pose.legs[s].inward);
}

/* Which way a palm faces is told by the turn of the forearm from the bend of the elbow (js/animation/techniques.js, rollFor). For an arm at another place it
   is worked out again, so that the hand looks the same way as before. */
const REST = { left: -22.3, right: -21.1 };
const elbowFrame = ({ shoulder, elbow, wrist }) => { const along = norm(sub(wrist, elbow)), n = norm(cross(sub(elbow, shoulder), along)); return { along, n, z: cross(n, along) }; };
export function palmOf(arm, side) { const { n, z } = elbowFrame(arm), t = (REST[side] - sign(side) * arm.roll) * RAD; return add(scale(n, sign(side) * Math.cos(t)), scale(z, Math.sin(t))); }
function rollTo(arm, side, palm) { const { n, z } = elbowFrame(arm); return -sign(side) * (Math.atan2(dot(palm, z), dot(palm, n) * sign(side)) / RAD - REST[side]); }
/** `v` turned the shortest way that takes the direction `a` to `b`. */
function carry(v, a, b) { const k = cross(a, b), c = dot(a, b), kv = cross(k, v); return add(add(v, kv), scale(cross(k, kv), 1 / Math.max(0.05, 1 + c))); }

/** An arm to another place. `by` moves the wrist (to the arm's own side, up, to where the stance faces), `elbow` is the way the elbow points from the line
    between shoulder and wrist, `roll` turns the hand further about the forearm, `bend` bends the wrist back. */
function reachOtherwise(arm, side, chest, turned, { by, elbow, roll = 0, bend }) {
  if (!by && !elbow) return { ...arm, roll: arm.roll + sign(side) * roll, ...(bend === undefined ? {} : { bend }) };   // only the hand
  const own = ([x, y, z]) => rotY([sign(side) * x, y, z], turned), wrist = add(chest.into(arm.wrist), own(by || [0, 0, 0])), shoulder = chest.into(arm.shoulder), was = chest.into(arm.elbow), palm = palmOf(arm, side), before = elbowFrame(arm).along;
  const aim = elbow ? own(elbow) : sub(was, scale(add(shoulder, wrist), 0.5)), places = armPlaces(side, armJoints(side, wrist, norm(aim)));
  const out = { ...arm, elbow: chest.out(places.elbow), wrist: chest.out(places.wrist), ...(bend === undefined ? {} : { bend }) };
  out.roll = rollTo(out, side, carry(palm, before, elbowFrame(out).along)) + sign(side) * roll;
  return out;
}

/** One foot by itself, for a kick: `turn` of the standing foot on its ball, `heel` its heel off the floor, `toes` pulled back, `spin` of the foot in the air about its shin. */
function footOtherwise(pose, side, { turn = 0, heel = 0, toes, spin = 0 }, facing) {
  const leg = pose.legs[side];
  if (turn || heel) {
    const ball = add(leg.ankle, rotY([0, 0, BODY.ballOffset], leg.yaw)), yaw = leg.yaw + sign(side) * turn, stands = sub(ball, rotY([0, 0, BODY.ballOffset], yaw)), foot = { pos: heel ? tipHeel(stands, yaw, heel) : stands, yaw, pitch: heel };
    if (heel) liftWith(pose, side, foot.pos, facing);
    pose.legs[side] = legTo(pose, side, foot);
  }
  if (toes !== undefined) pose.legs[side].toes = toes;
  if (spin) {
    const k = norm(sub(leg.ankle, leg.knee)), c = Math.cos(spin * RAD), sn = Math.sin(spin * RAD), turned = (v) => add(add(scale(v, c), scale(cross(k, v), sn)), scale(k, dot(k, v) * (1 - c))), { fwd, up } = footAxes(leg);
    Object.assign(pose.legs[side], footTurn(turned(fwd), turned(up)));
  }
}
/** Lifts the hips over a heel that comes up, up and a little along the kick, until both legs are as straight as before: only the heel is wrong. */
function liftWith(pose, side, ankle, facing) {
  const kicking = other(side), ends = { [side]: ankle, [kicking]: pose.legs[kicking].ankle }, was = Object.fromEntries(SIDES.map((s) => [s, len(sub(pose.legs[s].hip, pose.legs[s].ankle))])), hips = Object.fromEntries(SIDES.map((s) => [s, pose.legs[s].hip]));
  const move = ([up, ahead]) => rotY([0, up, ahead], facing), miss = (v) => SIDES.map((s) => len(sub(add(hips[s], move(v)), ends[s])) - was[s]);
  let v = [0, 0];
  for (let k = 0; k < 12; k++) {
    const m = miss(v), a = miss([v[0] + 1e-4, v[1]]).map((x, i) => (x - m[i]) / 1e-4), b = miss([v[0], v[1] + 1e-4]).map((x, i) => (x - m[i]) / 1e-4), d = a[0] * b[1] - a[1] * b[0];
    v = [v[0] - (m[0] * b[1] - m[1] * b[0]) / d, v[1] - (a[0] * m[1] - a[1] * m[0]) / d];
  }
  pose.pelvis = add(pose.pelvis, move(v));
  const leg = pose.legs[kicking], hip = hipOf(pose, kicking), { joint: knee } = solveTwoBone(hip, leg.ankle, BODY.thigh, BODY.shin, add(hip, scale(sub(leg.knee, scale(add(leg.hip, leg.ankle), 0.5)), 5)));
  pose.legs[kicking] = { ...leg, hip, knee, lateral: norm(cross(norm(sub(knee, hip)), norm(sub(leg.ankle, knee)))) };
}

/** Both poses of a pair: { right, wrong, plan, stance }. */
export function posesOfPair({ form, pose: n, wrong: change }) {
  const motion = motionOf(form), { start, duration } = motion.CHAPTERS[n - 1], plan = motion.referencePlans[n - 1], sampled = motion.movementSampler(n - 1)(start + duration), { t, ...right } = sampled;
  const stance = { tradition: plan.arms.tradition, stance: plan.after.stance, lead: plan.after.lead, facing: plan.after.facing }, wrong = structuredClone(right);
  if (change.stance) standOtherwise(wrong, plan, stance, change.stance);
  for (const s of SIDES) if (change.foot?.[s]) footOtherwise(wrong, s, change.foot[s], stance.facing);
  // The arms are part of the trunk: they come along wherever it goes, and are moved in its own frame.
  const arms = Object.fromEntries(SIDES.map((s) => [s, Object.fromEntries(['shoulder', 'elbow', 'wrist'].map((k) => [k, chestAt(right).into(right.arms[s][k])]))]));
  const { lean = 0, tilt = 0, turn = 0, head = 0 } = change.trunk || {};
  wrong.lean = (right.lean || 0) + lean; wrong.chestYaw = right.chestYaw + turn; wrong.headYaw = (right.headYaw || 0) + head - turn;
  if (tilt) wrong.chestTilt = (right.chestTilt || 0) + tilt;
  const chest = chestAt(wrong);
  for (const s of SIDES) {
    for (const k of ['shoulder', 'elbow', 'wrist']) wrong.arms[s][k] = chest.out(arms[s][k]);
    if (change[s]) wrong.arms[s] = reachOtherwise(wrong.arms[s], s, chest, stance.facing - right.chestYaw, change[s]);
  }
  return { right, wrong, plan, stance };
}
