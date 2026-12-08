/* Sparring fighters for the referee practice arena: a small pose solver that produces the same pose format the
   lesson character's poser reads (avatar-core.js), keyframe interpolation, and the scoring-target geometry
   (trunk protector, head) and striking points used both to draw contact and to test it. */
import {BODY, add, sub, scale, dot, len, norm, rotY, rotX, solveTwoBone, softArmTarget, minimumJerk, clamp} from '../animation/motion-math.js';

const SIDES = ['left', 'right'], sign = s => (s === 'left' ? 1 : -1);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const forward = yaw => rotY([0, 0, 1], yaw);
export const leftOf = yaw => rotY([1, 0, 0], yaw);
const rotZ = (v, deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };

/* Scoring areas, in the fighter's body frame (x left, y up, z forward from the pelvis), turned by the chest's side tilt,
   lean and yaw (in that order, as the poser turns the chest).
   The trunk protector (hogu) is a moulded shell around the front, ribs and back, fitted to the lesson character's
   jacket by ray-casting its skinned mesh: about 2 cm of padding in front, a squarer front (exponent 6) and a rounder
   back (3.5), around a vertical axis 4 cm in front of the pelvis, from just above the belt to under the collarbones,
   with the top cut lower at the sides for the arms. Each row: height, half-width, front depth, back depth. The same
   shell is drawn in the arena and used to score contact, so what lands visibly on the protector is what scores.
   The head protector is a sphere. */
export const TRUNK = Object.freeze({
  axisZ: .04, bottom: .045, top: Object.freeze({side: .22, front: .36, back: .32}), nFront: 6, nBack: 3.5, aimY: .22,
  rows: Object.freeze([[.045, .205, .14, .19], [.12, .198, .145, .158], [.20, .202, .15, .168], [.26, .222, .155, .178], [.30, .222, .158, .178], [.38, .19, .15, .168]].map(Object.freeze))
});
export const HEAD = Object.freeze({centre: [0, .70, .05], radius: .13});
// The trouser leg round the thigh as drawn: 10–11 cm from the bone 60% of the way down to the knee (referee/tools/limbradii.mjs).
export const THIGH = .11;
const bodyPoint = (pose, p) => add(pose.pelvis, rotY(rotX(rotZ(p, pose.chestTilt || 0), pose.lean || 0), pose.chestYaw ?? pose.yaw));
export const toBody = (pose, p) => rotZ(rotX(rotY(sub(p, pose.pelvis), -(pose.chestYaw ?? pose.yaw)), -(pose.lean || 0)), -(pose.chestTilt || 0));
export const trunkCentre = pose => bodyPoint(pose, [0, TRUNK.aimY, TRUNK.axisZ]);
export const headCentre = pose => bodyPoint(pose, HEAD.centre);

/* The shell's top edge at angle a (radians about the axis, 0 = straight ahead, positive to the fighter's left). */
export function trunkTop(a) {
  const c = Math.cos(a), {side, front, back} = TRUNK.top;
  return side + (front - side) * Math.max(0, c) ** 2 + (back - side) * Math.max(0, -c) ** 2;
}
/* Distance from the axis to the shell's outer surface at height y and angle a. */
export function trunkRadius(y, a) {
  const r = TRUNK.rows, yy = clamp(y, r[0][0], r[r.length - 1][0]);
  let i = 1; while (i < r.length - 1 && yy > r[i][0]) i++;
  const u = (yy - r[i - 1][0]) / (r[i][0] - r[i - 1][0]), at = k => r[i - 1][k] + (r[i][k] - r[i - 1][k]) * u;
  const front = Math.cos(a) >= 0, w = at(1), d = front ? at(2) : at(3), n = front ? TRUNK.nFront : TRUNK.nBack;
  return 1 / ((Math.abs(Math.sin(a)) / w) ** n + (Math.abs(Math.cos(a)) / d) ** n) ** (1 / n);
}
/* A point on the shell (body frame) at angle a and height fraction v (0 = bottom edge, 1 = top edge), pushed out by `out`. */
export function trunkShellPoint(a, v, out = 0, bottom = TRUNK.bottom) {   // `bottom`: where the drawn edge starts (arena: a vest riding up)
  const y = bottom + (trunkTop(a) - bottom) * v, r = trunkRadius(y, a) + out;
  return [Math.sin(a) * r, y, TRUNK.axisZ + Math.cos(a) * r];
}
/* The world point on a fighter's trunk protector at angle a and height y (body frame), `depth` metres into it. */
export function trunkSurface(pose, a, y, depth = 0) {
  const yy = clamp(y, TRUNK.bottom, trunkTop(a)), r = trunkRadius(yy, a) - depth;
  return bodyPoint(pose, [Math.sin(a) * r, yy, TRUNK.axisZ + Math.cos(a) * r]);
}

/* The trunk protector's outward normal (world) at angle a and height y: square to the shell itself, which on the flat
   front is not the direction out from its axis. */
export function trunkNormal(pose, a, y) {
  const P = (aa, yy) => { const r = trunkRadius(yy, aa); return [Math.sin(aa) * r, yy, TRUNK.axisZ + Math.cos(aa) * r]; }, h = 1e-4;
  const da = sub(P(a + h, y), P(a - h, y)), dy = sub(P(a, y + h), P(a, y - h)), n = norm(cross(da, dy)), body = sub(bodyPoint(pose, n), pose.pelvis);
  return body;
}
/* Signed distance (metres) from a point to a fighter's scoring area: negative inside. For the trunk protector it is
   measured from the shell's axis (exact on the flat front, close elsewhere) and past its top and bottom edges. */
export function distanceToTarget(pose, region, p) {
  if (region === 'head') return len(sub(p, headCentre(pose))) - HEAD.radius;
  if (region === 'trunk') {
    const q = toBody(pose, p), dx = q[0], dz = q[2] - TRUNK.axisZ, a = Math.atan2(dx, dz), top = trunkTop(a);
    const radial = Math.hypot(dx, dz) - trunkRadius(clamp(q[1], TRUNK.bottom, top), a);
    const vert = q[1] < TRUNK.bottom ? TRUNK.bottom - q[1] : q[1] > top ? q[1] - top : 0;
    return vert ? (radial > 0 ? Math.hypot(radial, vert) : vert) : radial;
  }
  if (region === 'below-waist') {   // either thigh: the drawn trouser leg, a capsule from hip to knee (radius THIGH)
    return Math.min(...SIDES.map(s => { const l = pose.legs[s], d = sub(l.knee, l.hip), u = clamp(dot(sub(p, l.hip), d) / dot(d, d), 0, 1); return len(sub(p, add(l.hip, scale(d, u)))) - THIGH; }));
  }
  throw new Error('unknown region ' + region);
}

/* The point that strikes: the fist for punches; for kicks a point on the drawn foot's surface: the instep (turning
   kicks), the heel (back and spinning kicks) or the ball of the foot (front kicks). */
// The front of the drawn closed fist, measured on the shipped avatar: 163–169 mm past the wrist along the forearm
// (referee/tools/fistprobe.mjs). A shorter point would aim every punch about 9 cm into its target.
export const FIST = .165;
// The drawn foot, measured on the shipped avatar in its own frame (referee/tools/footshape.mjs; [outward, up, forward] from
// the ankle, metres, for the right foot; the left mirrors it): the sole lies 6.5–7 cm below the ankle (7.5–8 cm when the foot is flexed for a heel strike), the heel reaches
// 7 cm back and the toes 19 cm forward, the top of the forefoot is 1.5–3.5 cm below the ankle, and the forefoot sits 3 cm
// to the outside of the ankle. A strike point inside the foot (the old 'ball', 11 cm along the foot's axis) let the toes
// land 9–12 cm inside the target.
export const FOOT = Object.freeze({
  instep: Object.freeze([-.03, -.015, .10]), ball: Object.freeze([-.03, -.066, .14]), heel: Object.freeze([-.005, -.078, -.04]),
  hull: Object.freeze([[0, -.07, -.065], [-.005, -.078, -.04], [-.03, -.075, .14], [-.035, -.05, .185], [-.03, -.02, .15], [-.03, -.015, .10], [-.005, .03, .05]].map(Object.freeze))
});
/* A foot's axes in the world: its yaw, pitch and roll turn the foot as the avatar's poser does (Euler YXZ). */
export function footAxes(f) {
  const R = v => rotY(rotX(rotZ(v, f.roll || 0), f.pitch || 0), f.yaw || 0);
  return {left: R([1, 0, 0]), up: R([0, 1, 0]), fwd: R([0, 0, 1])};
}
/* A point of the drawn foot ([outward, up, forward] as in FOOT) in the world, for a leg or a foot state at `ankle`. */
export function footPoint(f, side, p, ankle = f.ankle ?? f.pos) {
  const a = footAxes(f), out = side === 'left' ? -p[0] : p[0];
  return add(ankle, add(add(scale(a.left, out), scale(a.up, p[1])), scale(a.fwd, p[2])));
}
/* The foot yaw, pitch and roll whose forward and up axes are `fwd` and (as near as possible, at right angles) `up`. */
export function footTurn(fwd, up) {
  const f = norm(fwd), yaw = Math.atan2(f[0], f[2]) * 180 / Math.PI, pitch = -Math.asin(clamp(f[1], -1, 1)) * 180 / Math.PI;
  const a = footAxes({yaw, pitch, roll: 0}), roll = Math.atan2(-dot(up, a.left), dot(up, a.up)) * 180 / Math.PI;
  return {yaw, pitch, roll};
}
export function strikePoint(pose, limb) {
  const [kind, side] = limb.split(':');
  if (kind === 'fist') { const a = pose.arms[side]; return add(a.wrist, scale(norm(sub(a.wrist, a.elbow)), FIST)); }
  return footPoint(pose.legs[side], side, FOOT[kind]);
}

/* Closest distance between segments p0-p1 and q0-q1. */
export function segmentGap(p0, p1, q0, q1) {
  const d1 = sub(p1, p0), d2 = sub(q1, q0), r = sub(p0, q0), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  if (a < 1e-12 && e < 1e-12) return len(r);
  if (a < 1e-12) return len(sub(p0, add(q0, scale(d2, clamp(f / e, 0, 1)))));
  const c = dot(d1, r);
  if (e < 1e-12) return len(sub(add(p0, scale(d1, clamp(-c / a, 0, 1))), q0));
  const b = dot(d1, d2), den = a * e - b * b;
  let s = den > 1e-12 ? clamp((b * f - c * e) / den, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  return len(sub(add(p0, scale(d1, s)), add(q0, scale(d2, t))));
}
/* The drawn body as capsules (segment a–b and radius r, metres) for keeping two fighters apart when an exchange is
   planned. The radii are the dobok and gear as drawn on the shipped avatar (referee/tools/limbradii.mjs: the trousers
   are about 10 cm round the thigh and the upper shin, 7.5 cm round the lower shin, the sleeves 5 cm round the forearm, opening to 8 cm at the
   cuff, and up to 10 cm round the elbow and upper arm); the trunk protector
   is its own exact shell (distanceToTarget), and the head protector a sphere. */
export function bodyCapsules(pose) {
  const P = p => bodyPoint(pose, p), out = [], c = (name, a, b, r) => out.push({name, a, b, r}), head = headCentre(pose);
  c('head', head, head, HEAD.radius);
  c('neck', P([0, .45, .01]), P([0, .56, .03]), .065);
  c('chest', P([-.06, .38, .02]), P([.06, .38, .02]), .14);
  c('hips', pose.legs.left.hip, pose.legs.right.hip, .115);
  for (const side of SIDES) {
    const a = pose.arms[side], l = pose.legs[side], k = side === 'left' ? 'L' : 'R', fp = q => footPoint(l, side, q);
    c('upper.' + k, a.shoulder, a.elbow, .08); c('upper.' + k, a.elbow, a.elbow, .095); c('fore.' + k, a.elbow, a.wrist, .075);
    c('fist.' + k, a.wrist, add(a.wrist, scale(norm(sub(a.wrist, a.elbow)), FIST - .045)), .045);
    c('thigh.' + k, l.hip, l.knee, .10); c('shin.' + k, l.knee, add(l.knee, scale(sub(l.ankle, l.knee), .7)), .095); c('shin.' + k, add(l.knee, scale(sub(l.ankle, l.knee), .7)), l.ankle, .075);
    c('foot.' + k, fp([0, -.035, -.035]), fp([-.03, -.04, .12]), .037); c('foot.' + k, fp([-.03, -.04, .12]), fp([-.035, -.045, .17]), .025);
  }
  return out;
}
/* How far apart two fighters' drawn bodies are (negative: overlapping), and which parts are closest. `skip(a, b)`
   leaves out a pair of parts (fighter A's part a, fighter B's part b; 'trunk' is the protector shell), such as the
   striking foot on its target at the moment of contact. */
export function bodyGap(A, B, skip = () => false) {
  const ca = bodyCapsules(A), cb = bodyCapsules(B); let best = {gap: Infinity, a: null, b: null};
  for (const x of ca) for (const y of cb) {
    if (skip(x.name, y.name)) continue;
    const g = segmentGap(x.a, x.b, y.a, y.b) - x.r - y.r; if (g < best.gap) best = {gap: g, a: x.name, b: y.name};
  }
  for (const [shellOf, parts, mine] of [[B, ca, true], [A, cb, false]]) for (const x of parts) {
    if (x.name === 'chest' || x.name === 'hips' || (mine ? skip(x.name, 'trunk') : skip('trunk', x.name))) continue;
    for (let k = 0; k <= 6; k++) {
      const g = distanceToTarget(shellOf, 'trunk', add(x.a, scale(sub(x.b, x.a), k / 6))) - x.r;
      if (g < best.gap) best = mine ? {gap: g, a: x.name, b: 'trunk'} : {gap: g, a: 'trunk', b: x.name};
    }
  }
  return best;
}

/* How clear a kicking leg (`side`) is of its own fighter's body: its shin and foot, and the half of the thigh toward the
   knee, against the standing leg, the arms, the head and the trunk (the protector shell and the chest above it). A
   knee raised to the chest may touch the protector, so a few centimetres of give are the caller's to allow. */
export function selfGap(pose, side) {
  const k = side === 'left' ? 'L' : 'R', o = side === 'left' ? 'R' : 'L', all = bodyCapsules(pose);
  const leg = all.filter(c => c.name === 'shin.' + k || c.name === 'foot.' + k).concat(all.filter(c => c.name === 'thigh.' + k).map(c => ({...c, a: add(c.a, scale(sub(c.b, c.a), .5))})));
  const rest = all.filter(c => ['thigh.' + o, 'shin.' + o, 'foot.' + o, 'upper.L', 'upper.R', 'fore.L', 'fore.R', 'fist.L', 'fist.R', 'head', 'neck', 'chest'].includes(c.name));
  let best = {gap: Infinity, a: null, b: null};
  for (const x of leg) {
    for (const y of rest) { const g = segmentGap(x.a, x.b, y.a, y.b) - x.r - y.r; if (g < best.gap) best = {gap: g, a: x.name, b: y.name}; }
    for (let j = 0; j <= 4; j++) { const g = distanceToTarget(pose, 'trunk', add(x.a, scale(sub(x.b, x.a), j / 4))) - x.r; if (g < best.gap) best = {gap: g, a: x.name, b: 'trunk'}; }
  }
  return best;
}

/* Fighter state → pose. State: pelvis [x, y, z], yaw, chestYaw (absolute), lean, tilt and chestTilt (the pelvis's and the
   chest's side tilt, degrees about their forward axis: + lifts the left side), feet {side: {pos, yaw, pitch, roll?, pole?}},
   hands {side: body-frame point} or handsWorld {side: world point}, open {side}, elbowOut. */
export function solveFighter(s) {
  const pelvis = s.pelvis, yaw = s.yaw, chestYaw = s.chestYaw ?? yaw, lean = s.lean || 0, tilt = s.tilt || 0, chestTilt = s.chestTilt || 0, legs = {}, arms = {};
  const body = {pelvis, yaw, chestYaw, lean, chestTilt};
  for (const side of SIDES) {
    const sx = sign(side), f = s.feet[side], hip = add(pelvis, rotY(rotZ([sx * BODY.hipOffset[0], BODY.hipOffset[1], 0], tilt), yaw));
    const pole = add(hip, scale(norm(f.pole || forward(f.yaw ?? yaw)), .6));
    const leg = solveTwoBone(hip, f.pos, BODY.thigh, BODY.shin, pole);
    let lateral = cross(norm(sub(leg.joint, hip)), norm(sub(leg.end, leg.joint)));
    lateral = len(lateral) < 1e-6 ? leftOf(yaw) : norm(lateral);
    legs[side] = {hip, knee: leg.joint, ankle: leg.end, yaw: f.yaw ?? yaw, pitch: f.pitch || 0, roll: f.roll || 0, lateral};
    const shoulder = bodyPoint(body, [sx * BODY.shoulderOffset[0], BODY.shoulderOffset[1], 0]);
    const want = s.handsWorld?.[side] || bodyPoint(body, s.hands[side]);
    const target = softArmTarget(shoulder, want, BODY.upperArm, BODY.forearm);
    const elbowPole = add(shoulder, rotY(rotZ([sx * (s.elbowOut ?? .5), -.8, -.2], chestTilt), chestYaw));
    const arm = solveTwoBone(shoulder, target, BODY.upperArm, BODY.forearm, elbowPole);
    arms[side] = {shoulder, elbow: arm.joint, wrist: arm.end, open: s.open?.[side] || 0, roll: s.roll?.[side] || 0, shape: s.open?.[side] ? 'knife' : null};
  }
  return {pelvis, yaw, chestYaw, lean, ...(tilt ? {tilt} : {}), ...(chestTilt ? {chestTilt} : {}), headYaw: s.headYaw || 0, breath: 0, arms, legs};
}

/* Keyframes [{t, state}] → state at time t, eased between keys (minimum jerk; a key marked `ease: 'linear'` is reached at
   a steady pace, so a walk's hips don't stop at every step), so every replay is identical. */
function mixValue(a, b, u) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mixValue(v, b[i], u));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? mixValue(a[k], b[k], u) : (u < .5 ? a[k] ?? b[k] : b[k] ?? a[k]); return o; }
  return u < .5 ? a : b;
}
/* A hand held at a world point in one key and in the body frame in the next blends through world space: the key that
   lacks the world point gets the wrist position its own pose gives, so the fist travels instead of jumping. */
function withWorldHands(s, sides) {
  if (sides.every(k => s.handsWorld?.[k])) return s;
  const p = solveFighter(s), hw = {...(s.handsWorld || {})};
  for (const k of sides) if (!hw[k]) hw[k] = p.arms[k].wrist;
  return {...s, handsWorld: hw};
}
export function stateAt(keys, t) {
  if (t <= keys[0].t) return keys[0].state;
  for (let i = 1; i < keys.length; i++) if (t <= keys[i].t) {
    let a = keys[i - 1].state, b = keys[i].state; const sides = [...new Set([...Object.keys(a.handsWorld || {}), ...Object.keys(b.handsWorld || {})])];
    if (sides.length) { a = withWorldHands(a, sides); b = withWorldHands(b, sides); }
    const u = (t - keys[i - 1].t) / (keys[i].t - keys[i - 1].t), v = keys[i].ease === 'linear' ? u : minimumJerk(u), m = turnFeet(mixValue(a, b, v), a, b, v);
    return stepLift(keys[i].via ? viaFeet(m, a, b, keys[i].via, v) : m, keys[i - 1].state, keys[i].state, v);
  }
  return keys[keys.length - 1].state;
}
/* A foot turns between keys the short way (spherical interpolation of its whole turn), not angle by angle: a kicking foot
   whose yaw, pitch and roll all change, near pointing straight down or up, would otherwise spin about on the way. */
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
function footQuat(f) {
  const h = Math.PI / 360, q = (ax, d) => { const s = Math.sin(d * h), v = [0, 0, 0, Math.cos(d * h)]; v[ax] = s; return v; };
  return qmul(qmul(q(1, f.yaw || 0), q(0, f.pitch || 0)), q(2, f.roll || 0));
}
function footEuler(q, yawNear) {
  const [x, y, z, w] = q, m13 = 2 * (x * z + w * y), m23 = 2 * (y * z - w * x), m33 = 1 - 2 * (x * x + y * y), m21 = 2 * (x * y + w * z), m22 = 1 - 2 * (x * x + z * z), m31 = 2 * (x * z - w * y), m11 = 1 - 2 * (y * y + z * z);
  const d = 180 / Math.PI, pitch = Math.asin(clamp(-m23, -1, 1)) * d;
  let yaw, roll; if (Math.abs(m23) < .9999999) { yaw = Math.atan2(m13, m33) * d; roll = Math.atan2(m21, m22) * d; } else { yaw = Math.atan2(-m31, m11) * d; roll = 0; }
  yaw += 360 * Math.round((yawNear - yaw) / 360);
  return {yaw, pitch, roll};
}
function turnFeet(m, a, b, v) {
  let out = m;
  for (const side of SIDES) {
    const fa = a.feet[side], fb = b.feet[side];
    if (!(fa.roll || fb.roll || Math.abs((fa.pitch || 0) - (fb.pitch || 0)) > 45)) continue;   // plain steps: angle by angle, as always
    let qa = footQuat(fa), qb = footQuat(fb), c = qa.reduce((s, x, k) => s + x * qb[k], 0);
    if (c < 0) { qb = qb.map(x => -x); c = -c; }
    const th = Math.acos(Math.min(1, c)), sa = th < 1e-6 ? 1 - v : Math.sin((1 - v) * th) / Math.sin(th), sb = th < 1e-6 ? v : Math.sin(v * th) / Math.sin(th);
    const q = norm4(qa.map((x, k) => sa * x + sb * qb[k]));
    if (out === m) out = {...m, feet: {...m.feet}};
    out.feet[side] = {...m.feet[side], ...footEuler(q, m.feet[side].yaw)};
  }
  return out;
}
const norm4 = q => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); };
/* A key may bend its segment's path for a foot through a control point (`via: {side: [x, y, z]}`): the foot follows the
   quadratic curve from its last place to its new one, pulled toward that point. It sets off toward the point and arrives
   from its direction, so a kicking foot swings out round the defender's guard and comes in onto the target instead of
   cutting straight through. */
function viaFeet(m, a, b, via, v) {
  const out = {...m, feet: {...m.feet}};
  for (const [side, c] of Object.entries(via)) {
    const p0 = a.feet[side].pos, p1 = b.feet[side].pos;
    out.feet[side] = {...m.feet[side], pos: p0.map((x, k) => (1 - v) ** 2 * x + 2 * v * (1 - v) * c[k] + v * v * p1[k])};
  }
  return out;
}
/* A foot that a key marks with `arc` (metres) steps to it instead of sliding along the floor: it lifts off, travels, and is
   down at its new place by 80% of the segment (arriving with no speed), then stays put while the body settles. Only the
   segment that ends at that key moves the foot this way; nothing else changes. */
function stepLift(m, from, target, v) {
  let out = m;
  for (const side of ['left', 'right']) {
    const arc = target.feet?.[side]?.arc; if (!arc) continue;
    if (out === m) out = {...m, feet: {...m.feet}};
    // The foot is over its new place a little before it touches down (by 85% of its lift), so it sets down, not skids in.
    const q = Math.min(1, v / .8), hq = Math.min(1, q / .85), h = hq * hq * (3 - 2 * hq), a = from.feet[side].pos, b = target.feet[side].pos, f = out.feet[side];
    out.feet[side] = {...f, pos: [a[0] + (b[0] - a[0]) * h, f.pos[1] + arc * 4 * q * (1 - q), a[2] + (b[2] - a[2]) * h]};
  }
  return out;
}

/* ── state builders ── */
const GUARD = {left: [.11, .44, .30], right: [-.09, .40, .22]};
export function stance({x, z, yaw, lead = 'left', y = .93, twist = 25, lean = 0, hands = GUARD}) {
  const f = forward(yaw), l = leftOf(yaw), base = [x, 0, z], ls = lead === 'left' ? 1 : -1;
  const leadFoot = add(add(base, scale(f, .26)), scale(l, ls * .09)), rearFoot = add(add(base, scale(f, -.30)), scale(l, -ls * .13));
  return {
    pelvis: [x, y, z], yaw, chestYaw: yaw - ls * twist, lean,
    feet: {[lead]: {pos: [leadFoot[0], BODY.ankleHeight, leadFoot[2]], yaw: yaw - ls * 15, pitch: 0}, [lead === 'left' ? 'right' : 'left']: {pos: [rearFoot[0], BODY.ankleHeight, rearFoot[2]], yaw: yaw - ls * 45, pitch: 0}},
    hands: structuredClone(lead === 'left' ? hands : {left: [-hands.right[0], hands.right[1], hands.right[2]], right: [-hands.left[0], hands.left[1], hands.left[2]]}),
    open: {left: 0, right: 0}
  };
}
/* A copy of a state moved by (dx, dz) in world space. */
export function shifted(s, dx, dz, extra = {}) {
  const t = structuredClone(s); t.pelvis[0] += dx; t.pelvis[2] += dz;
  for (const side of SIDES) { t.feet[side].pos[0] += dx; t.feet[side].pos[2] += dz; }
  return Object.assign(t, extra);
}
/* Put a foot so that its strike point lands on `strike`, pointing along `dir` (pitch from dir's rise), knee toward `pole`. */
export function footAt(strike, dir, {pole, heel = false} = {}) {
  const d = norm(dir), yaw = Math.atan2(d[0], d[2]) * 180 / Math.PI;
  if (heel) return {pos: sub(strike, scale(d, .08)), yaw, pitch: -85, pole};
  const pitch = clamp(-Math.asin(clamp(d[1], -1, 1)) * 180 / Math.PI, -45, 60);
  return {pos: sub(strike, scale(rotY(rotX([0, 0, 1], pitch), yaw), .11)), yaw, pitch, pole};
}
/* The sole's furthest points (heel and toe tip) in world space, for boundary-line checks: any part of the foot counts. */
export function solePoints(leg) {
  const f = rotY([0, 0, 1], leg.yaw), a = leg.ankle;
  return [add(a, scale(f, .17)), add(a, scale(f, -.07))].map(p => [p[0], 0, p[2]]);
}
/* How far a foot is past an octagon boundary of the given apothem (positive: over the line). */
export function pastBoundary(leg, apothem) {
  let worst = -Infinity;
  for (const p of solePoints(leg)) for (let k = 0; k < 8; k++) { const n = rotY([0, 0, 1], k * 45); worst = Math.max(worst, dot(p, n) - apothem); }
  return worst;
}
export const SOLVER = {GUARD, SIDES};
