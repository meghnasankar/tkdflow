/* Referee practice scenarios: deterministic exchanges between Chung (blue) and Hong (red), each with its rule profile,
   round clock, sensor and judge evidence, and the facts the decision rests on. The movement is authored so the
   contact (or the miss, the line crossing, the fall) is visible and is checked by tests/referee.test.mjs. */
import {add, sub, scale, norm, len, dot, clamp, rotY, minimumJerk, BODY} from '../animation/motion-math.js';
import {stance, shifted, pivoted, solveFighter, stateAt, pastBoundary, strikePoint, headCentre, trunkSurface, trunkNormal, toBody, distanceToTarget, bodyGap, ownRoom, segmentGap, footPoint, footTurn, TRUNK, HEAD, FOOT, THIGH, forward, leftOf, FIST} from './fighter.js';

/* Make the strike point of `limb` land exactly on `strike`: move the hand or foot by the remaining error, or, when the
   limb is at full reach, the whole body (pelvis and feet). Deterministic: a fixed number of passes. Steps are halved
   after the first few, because a near-horizontal leg turns its knee as the foot moves and the heel can overshoot. */
function landOn(state, limb, strike) {
  const [kind, side] = limb.split(':');
  for (let pass = 0; pass < 48; pass++) {
    const pose = solveFighter(state), err = scale(sub(strike, strikePoint(pose, limb)), pass < 4 ? 1 : .5);
    if (len(err) < 1e-4) break;
    if (kind === 'fist') { const w = state.handsWorld[side], reach = len(sub(add(w, err), pose.arms[side].shoulder));
      if (reach < .52) state.handsWorld[side] = add(w, err); else { for (const k of ['pelvis']) state[k] = add(state[k], [err[0], 0, err[2]]); for (const f of Object.values(state.feet)) f.pos = add(f.pos, [err[0], 0, err[2]]); state.handsWorld[side] = add(w, err); } }
    else { const f = state.feet[side], l = pose.legs[side], reach = len(sub(add(f.pos, err), l.hip));
      if (reach < .86) f.pos = add(f.pos, err); else { state.pelvis = add(state.pelvis, [err[0], 0, err[2]]); const o = state.feet[side === 'left' ? 'right' : 'left']; o.pos = add(o.pos, [err[0], 0, err[2]]); f.pos = add(f.pos, err); } }
  }
  return state;
}

export const ARENA = Object.freeze({apothem: 4.0});            // the boundary line: an octagon 8 m across its flats
const flat = v => norm([v[0], 0, v[2]]);
const yawOf = d => Math.atan2(d[0], d[2]) * 180 / Math.PI;

/* The point on a fighter's scoring area facing `from`, pushed in by `depth` (negative depth stops short). */
function surfacePoint(pose, region, from, depth = .012) {
  if (region === 'head') { const c = headCentre(pose), d = norm(sub(from, c)); return add(c, scale(d, HEAD.radius - depth)); }
  // The trunk protector: the shell point facing `from` (in plan), a little toward its height, around the solar plexus.
  const f = toBody(pose, from), a = Math.atan2(f[0], f[2] - TRUNK.axisZ);
  return trunkSurface(pose, a, Math.min(.30, Math.max(.12, TRUNK.aimY + .3 * (f[1] - TRUNK.aimY))), depth);
}

/* ── Kicks ──
   A kick is planned from its moment of contact. The striking surface of the drawn foot (fighter.js FOOT: the instep for a
   turning kick, the heel for back and spinning kicks) lands `depth` into the target with the leg nearly straight; the
   kicker stands where that leg reaches from, turned as the technique turns, the support foot under the hips, the kicking
   hip lifted and the trunk leaning away for a high kick. Of the places the technique can land (a side of the head
   protector, never its open face; the front or side of the trunk protector; the outside of the thigh on the kicking leg's
   side), the planner takes the one where the kicker's leg and body stay clearest of the defender's drawn body (fighter.js
   bodyGap) all through the kick, the rest of the foot out of the target, so the leg passes round the guard instead of
   through it. The foot's path in and out is bent round the defender (stateAt `via`). */
const RAD = Math.PI / 180, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const wrap = d => ((d % 360) + 540) % 360 - 180;
const rotZ = (v, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
/* turn: the leg's heading from the hips' facing toward the kicking side (degrees); chest: the chest turned back from the
   hips toward the target; lean: + forward, − back; tilt/chestTilt: the kicking hip lifted and the trunk tilted away from
   the leg (degrees) for kicks to the head; spin: the body turns its back through the kick (toward the kicking side) and
   completes the turn to land facing the defender again. */
const TECH = Object.freeze({
  roundhouse: {surface: 'instep', sweep: true, wrap: 10, turn: 70, chest: 35, lean: -12, high: {lean: -16, tilt: 22, chestTilt: 30}},
  back: {surface: 'heel', sweep: false, turn: 180, chest: 35, lean: 22, spin: true, strike: .24},
  spin: {surface: 'heel', sweep: true, turn: 140, chest: 10, lean: 18, spin: true, strike: .24, high: {lean: 20, tilt: 22, chestTilt: 22}}
});
/* The defender's head protector at azimuth `az` (degrees round from the face toward the defender's left) and elevation
   `el`: the point `depth` inside it and the outward normal. Its face is open (about 70° wide), so kicks land at |az| ≥ 50. */
function headTarget(dp, az, el, depth) {
  const n = rotY([Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD)], (dp.chestYaw ?? dp.yaw) + (dp.headYaw || 0));
  return {point: add(headCentre(dp), scale(n, HEAD.radius - depth)), normal: n};
}
/* The trunk protector at angle `a` (radians round its axis from the front, + toward the defender's left) and height `y`:
   the point `depth` inside the shell, along the shell's own normal there. */
function trunkTarget(dp, a, y, depth) {
  const n = trunkNormal(dp, a, y); return {point: sub(trunkSurface(dp, a, y, 0), scale(n, depth)), normal: n};
}
/* A defender's thigh a little above the knee, on the side facing `from` turned `az` degrees round it (level). */
function thighTarget(dp, side, from, az, depth) {
  const l = dp.legs[side], m = add(l.hip, scale(sub(l.knee, l.hip), .6)), n = rotY(flat(sub(from, m)), az);
  return {point: add(m, scale(n, THIGH - depth)), normal: n};
}
/* The striking foot's axes for a leg along `t` landing on a surface with outward normal `n`: a turning kick's foot lies
   along the surface the way the leg comes in, wrapped a little round the target (`wrap` degrees), with the instep on it,
   so neither the toes nor the trouser cuff at the ankle go in; a heel strike puts the sole flat on it, the toes down. */
function strikeFoot(kind, t, n) {
  const w = (TECH[kind].wrap || 0) * RAD;
  if (TECH[kind].surface === 'instep') { const along = norm(sub(t, scale(n, dot(t, n)))), fwd = norm(sub(scale(along, Math.cos(w)), scale(n, Math.sin(w)))); return {fwd, up: norm(add(scale(n, -1), scale(fwd, dot(n, fwd))))}; }
  if (kind === 'back') return {fwd: norm(add([0, -1, 0], scale(n, n[1]))), up: n};
  return {fwd: norm(sub(t, scale(n, dot(t, n)))), up: n};   // a hook's foot points along the leg, its sole on the target
}
/* The leg for a target: its direction `t` (hip to ankle, `Lh` long), the ankle and hip, and the foot's turn. A sweeping
   kick's leg comes in `into` degrees off the target's surface (0: passing square to its normal; `tangent` picks the
   side); a thrust drives along the normal. The leg rises at whatever angle puts the hip (lifted by the pelvis's `tilt`)
   at the stance's height. */
function legFor(kind, side, target, Lh, pelvisY, tangent, tilt, into = 0) {
  const T = TECH[kind], n = target.normal, S = target.point, sx = side === 'left' ? 1 : -1, p = FOOT[T.surface], out = side === 'left' ? -p[0] : p[0];
  const hipY = pelvisY + rotZ([sx * BODY.hipOffset[0], BODY.hipOffset[1], 0], tilt)[1];
  let e = Math.asin(clamp((S[1] - hipY) / (Lh + .12), -.9, .9)), plan = null;
  for (let it = 0; it < 12; it++) {
    let dh;
    if (T.sweep) {
      const L = Math.hypot(n[0], n[2]); if (L < .3) return null;
      const u = [n[0] / L, 0, n[2] / L], c = (-Math.sin(into * RAD) - Math.sin(e) * n[1]) / (Math.cos(e) * L); if (Math.abs(c) > .95) return null;
      dh = add(scale(u, c), scale([-u[2], 0, u[0]], tangent * Math.sqrt(1 - c * c)));
    } else dh = scale(flat(n), -1);
    const t = [dh[0] * Math.cos(e), Math.sin(e), dh[2] * Math.cos(e)], ax = strikeFoot(kind, t, n), left = cross(ax.up, ax.fwd);
    const ankle = sub(S, add(add(scale(left, out), scale(ax.up, p[1])), scale(ax.fwd, p[2]))), s = (ankle[1] - hipY) / Lh;
    if (Math.abs(s) > .95) return null;
    plan = {t, ankle, hip: sub(ankle, scale(t, Lh)), foot: footTurn(ax.fwd, ax.up)};
    const e2 = Math.asin(s); if (Math.abs(e2 - e) < 1e-7) break; e = e2;
  }
  return plan;
}
/* The kicker's whole state at contact for a leg plan. */
function strikeBody(kind, side, plan, A0, region, target, pelvisY) {
  const T = TECH[kind], H = region === 'head' && T.high || {}, sx = side === 'left' ? 1 : -1, support = side === 'left' ? 'right' : 'left', th = flat(plan.t);
  const tilt = sx * (H.tilt || 0), chestTilt = sx * (H.chestTilt || 0);
  let yaw = yawOf(th) - sx * T.turn;
  yaw = T.spin ? A0.yaw + sx * (((sx * (yaw - A0.yaw)) % 360 + 360) % 360) : A0.yaw + wrap(yaw - A0.yaw);
  const pelvis = sub(plan.hip, rotY(rotZ([sx * BODY.hipOffset[0], BODY.hipOffset[1], 0], tilt), yaw));
  // The support foot stands under its hip; when the hips ride high it rises onto the ball of the foot (heel up).
  const sHip = add(pelvis, rotY(rotZ([-sx * BODY.hipOffset[0], BODY.hipOffset[1], 0], tilt), yaw)), sp = add([sHip[0], BODY.ankleHeight, sHip[2]], scale(th, T.surface === 'instep' ? .05 : -.07));   // under the kicker's weight: a turning kick's leg goes out in front of it
  const reach = BODY.thigh + BODY.shin - .02, over = sHip[1] - Math.sqrt(Math.max(0, reach ** 2 - (sHip[0] - sp[0]) ** 2 - (sHip[2] - sp[2]) ** 2)) - BODY.ankleHeight;
  const rise = clamp(over, 0, .07), heelUp = Math.asin(rise / .14) / RAD; sp[1] += rise;
  const chestYaw = yaw + sx * T.chest, look = yawOf(flat(sub(target.point, pelvis)));
  // Where the kneecap faces: the way the hips do in a turning kick and a spinning hook (a low turning kick's along the leg and up);
  // straight down in a back kick.
  const pole = kind === 'back' ? [0, -1, 0] : kind === 'spin' ? add(forward(yaw), [0, -.2, 0]) : target.point[1] < .9 ? add(th, [0, .3, 0]) : forward(yaw);
  // Guard: a turning kick swings the kicking side's arm down and the other guards the face; a back or spinning kick keeps
  // both up, the kicking side's in front of the face, clear of the folding knee.
  const hands = T.surface === 'instep' ? {[side]: [sx * .34, .18, .02], [support]: [-sx * .08, .46, .22]} : {[side]: [sx * .14, .48, .20], [support]: [-sx * .13, .46, .27]}, elbowOut = T.surface === 'instep' ? 1.2 : .8;
  return {
    pelvis: [pelvis[0], pelvisY, pelvis[2]], yaw, chestYaw, lean: H.lean ?? T.lean, tilt, chestTilt, headYaw: clamp(wrap(look - chestYaw), -75, 75),
    feet: {[side]: {pos: plan.ankle, ...plan.foot, pole}, [support]: {pos: sp, yaw: yaw + (T.surface === 'instep' ? 0 : sx * 15), pitch: heelUp}}, hands, elbowOut, open: {left: 0, right: 0}
  };
}
const TARGET_PARTS = {head: ['head', 'neck'], trunk: ['trunk', 'chest'], 'below-waist': ['thigh.L', 'thigh.R']};
/* How clear a kicker's pose is of the defender: the bodies (at contact the striking foot, and the shin above it, on the
   target excepted: an instep lands with the leg along the target, its trouser cuff beside it), and at contact the rest
   of the foot, which stays out of the target (only the striking surface goes in, by `depth`). */
export function kickClearance(ap, dp, side, region, depth, contact) {
  const k = side === 'left' ? 'L' : 'R', parts = TARGET_PARTS[region];
  let g = bodyGap(ap, dp, (a, b) => contact && (a === 'foot.' + k || a === 'shin.' + k) && parts.includes(b)).gap;
  if (contact) {
    for (const q of FOOT.hull) g = Math.min(g, distanceToTarget(dp, region, footPoint(ap.legs[side], side, q)) + depth + .004);
    // The lower shin lands with the instep: its loose trouser cuff (about 6 cm out from the shin toward the target, as
    // drawn) may press up to 2.5 cm into the target, as cloth does, but no further.
    const l = ap.legs[side];
    const past = (u, r) => distanceToTarget(dp, region, add(l.ankle, scale(sub(l.knee, l.ankle), u))) - r + .025;
    // (on the round head the cuff's edge, 2 cm above the ankle and up to 7.8 cm out, is what meets it, and a full kick lands 4 mm deeper than the planned one: measured on the drawn trousers)
    // (and too deep there counts three times, or the foot's own few millimetres hide it)
    if (region === 'head') { const c = past(.05, .086); g = Math.min(g, c < 0 ? 3 * c : c); } else for (let j = 0; j <= 3; j++) g = Math.min(g, past(.08 * j, .06));
  }
  return g;
}
/* The keys of a kick from its strike: chamber (the support foot already where it kicks from, skipping there off the
   floor; the body turning; the kicking knee up, the foot tucked on the kicking side), the strike (the foot swinging out
   round the defender and onto the target from outside it), a snap back off the target, the knee folding back in (the
   foot leaving the way it came), and the landing back in the starting stance about the support foot, which stays on the
   spot it kicked from, turning on its ball (a spinning kick completes its turn); the kicking foot comes down behind, round the standing leg.
   `shape` places the tucked foot (forward, to the kicking side, below the hip) and bends the foot's path in, out and
   down (how far to the kicking side, and up). */
const SHAPE = Object.freeze({cf: .22, cl: 0, cd: .16, pu: .7, kp: .3, vl: 0, vu: 0, vn: .32, ol: 0, rd: 0, rcd: null, rpu: null, ll: 0});
const COCK = .40, DROP = .18, THRUST = .06;   // m and s: how far a back kick's heel drives straight at its target, from how far below it, and for how long
function kickKeys(kind, side, A0, best, tc, approach, recover, land, shape = SHAPE, speed = 1.7, through = 0) {
  const T = TECH[kind], sx = side === 'left' ? 1 : -1, support = side === 'left' ? 'right' : 'left', strike = structuredClone(best.st), {target} = best, n = target.normal, th = flat(best.plan.t), t = best.plan.t;
  const s0 = A0.feet[support].pos, sp = strike.feet[support].pos, spYaw = strike.feet[support].yaw, stood = yaw => { const p = pivoted(sp, spYaw, yaw); return [p[0], BODY.ankleHeight, p[2]]; }, run = Math.hypot(sp[0] - s0[0], sp[2] - s0[2]), {cf, cl, cd, pu, kp, vl, vu, vn, ol, rd, rcd, rpu, ll} = {...SHAPE, ...shape};
  if (T.surface === 'instep' && target.point[1] < .9) strike.feet[side] = {...strike.feet[side], pole: add(th, [0, kp, 0])};   // a low kick's knee: `kp` up
  // In between, the body is part way there; the trunk leans away early (by the chamber), so the protector clears the knee.
  const at = (u, yaw) => { const s = structuredClone(strike); s.yaw = yaw; s.chestYaw = yaw + sx * T.chest * u; s.lean = strike.lean * Math.min(1, 1.6 * u); s.tilt = strike.tilt * u; s.chestTilt = strike.chestTilt * u;
    s.pelvis = add(scale(A0.pelvis, 1 - u), scale(strike.pelvis, u)); s.pelvis[1] = .95; return s; };
  // The tucked foot, in a key's own body frame: forward (toward the target for a turning kick, the body's front for a
  // spinning one), out to the kicking side, below the hip; the knee points along it and up.
  const tuck = (s, ahead, down = cd, up = pu) => { const hip = add(s.pelvis, rotY([sx * BODY.hipOffset[0], BODY.hipOffset[1], 0], s.yaw)), out = scale(leftOf(s.yaw), sx), d = add(scale(ahead, cf), scale(out, cl));
    return {pos: add(hip, add(d, [0, -down, 0])), pole: add(norm(add(d, [0, .001, 0])), [0, up, 0])}; };
  // By the chamber a back kick has turned its back to the target (the leg then drives straight back), a spinning hook is
  // two-thirds round (it keeps turning through the kick), a turning kick's hips are part way over.
  const turned = kind === 'back' ? .9 : T.spin ? .65 : .6, chamber = at(kind === 'back' ? .85 : .6, A0.yaw + (strike.yaw - A0.yaw) * turned), ct = tuck(chamber, T.spin ? forward(chamber.yaw) : th);
  chamber.feet[side] = kind === 'spin' ? {...ct, yaw: chamber.yaw, pitch: 40, roll: 0} : T.spin ? {...strike.feet[side], ...ct} : {...ct, yaw: yawOf(th), pitch: 35, roll: 0};
  chamber.feet[support] = {...chamber.feet[support], yaw: chamber.yaw + sx * Math.min(35, Math.abs(strike.feet[support].yaw - chamber.yaw)), pitch: 0};
  chamber.feet[support].pos = stood(chamber.feet[support].yaw);   // it turns on its ball from here on
  const aside = [sx * .34, .33, .18]; if (T.surface === 'instep') chamber.hands = {...chamber.hands, [side]: aside};   // that arm goes down and comes up beside the protector
  if (run > .05) chamber.feet[support] = {...chamber.feet[support], arc: Math.min(.06, Math.max(.02, .18 * run))};
  const side0 = scale(leftOf(strike.yaw), sx), lift = [0, vu, 0];
  const via = {[side]: add(T.sweep ? add(target.point, add(scale(n, vn), scale(t, -.10))) : sub(target.point, scale(t, .30)), add(scale(side0, vl), lift))};
  // Folding back in, the trunk comes up from its lean as the knee comes in.
  const rechamber = at(.7, strike.yaw + (T.spin ? sx * (kind === 'back' ? 20 : 50) : (A0.yaw - strike.yaw) * (through ? -.25 : .3))); rechamber.pelvis = [...strike.pelvis]; rechamber.pelvis[1] = .95; rechamber.feet[support] = {...strike.feet[support]}; rechamber.lean = strike.lean * .5; if (T.surface === 'instep') rechamber.hands = {...rechamber.hands, [side]: aside};
  // The leg folds back the way it kicked (`rd` 0), out to its own side (1) or in front of the body (2), or (3) a spinning
  // kick's leg sweeps on through and drops, nearly straight, to the floor's height of a knee.
  const rt = rd === 3 ? {pos: add([strike.feet[side].pos[0], .45, strike.feet[side].pos[2]], scale(add(t, [0, -t[1], 0]), -.25)), pole: [0, -.3, 0]}
                      : tuck(rechamber, [th, scale(leftOf(rechamber.yaw), sx), forward(rechamber.yaw)][rd], rcd ?? cd, rpu ?? pu);
  rechamber.feet[side] = kind === 'spin' ? {...rt, yaw: rechamber.yaw, pitch: 40, roll: 0} : T.spin ? {...strike.feet[side], ...rt} : {...rt, yaw: yawOf(th), pitch: 35, roll: 0};
  const out = {[side]: add(target.point, add(add(scale(n, .25), scale(t, -.15)), scale(side0, ol)))};
  const ls = support === 'left' ? 1 : -1, landYaw = A0.yaw + (T.spin ? sx * 360 : 0), f0 = forward(landYaw), l0 = leftOf(landYaw);
  const spot = stood(landYaw - ls * 15), base = sub(sub(spot, scale(f0, .26)), scale(l0, ls * .09)), landed = stance({x: base[0], z: base[2], yaw: landYaw, lead: support});
  landed.feet[support] = {...landed.feet[support], pos: spot}; landed.feet[side] = {...landed.feet[side], arc: .03, pole: forward(landed.feet[side].yaw)};   // the knee over its foot as that comes down
  const down = ll ? {[side]: add(scale(add(rechamber.feet[side].pos, landed.feet[side].pos), .5), add(scale(l0, -ls * ll), [0, .08, 0]))} : null;
  // The knee snaps back from the moment of contact (`snap`): the foot comes off the target at speed, then folds in.
  const watch = s => { const d = sub(target.point, s.pelvis), w = wrap(yawOf(flat(d)) - s.chestYaw); s.headYaw = clamp(w, -75, 75); return s; };
  landed.tilt = 0; landed.chestTilt = 0;   // upright as the foot comes down, not after
  watch(rechamber); watch(landed);
  const WHEEL = 35, wheel = kind === 'spin' ? (() => { const s = structuredClone(strike), o = add(sp, rotY([0, 0, BODY.ballOffset], spYaw)), d = -sx * WHEEL, about = p => { const q = rotY([p[0] - o[0], 0, p[2] - o[2]], d); return [o[0] + q[0], p[1], o[2] + q[2]]; };
    s.yaw += d; s.chestYaw += d; s.pelvis = about(s.pelvis); for (const f of Object.values(s.feet)) { f.pos = about(f.pos); f.yaw += d; if (f.pole) f.pole = rotY(f.pole, d); }
    // The hips go straight from the chamber to where they are at contact, as fast before this key as after it (they swung 10 cm past that place and back).
    const before = 1.7 / ((T.strike ?? .17) - .07), after = speed / (.07 * 1.7), pelvis = add(scale(chamber.pelvis, before / (before + after)), scale(strike.pelvis, after / (before + after)));
    s.feet[side].pos = add(s.feet[side].pos, sub(pelvis, s.pelvis)); s.pelvis = pelvis; return s; })() : null;
  // Into the chamber; then the strike, the foot at its fastest as it lands (`speed` times the segment's average); it stays on the
  // target for a sixtieth of a second and the knee snaps it back. A spinning hook has its leg out 35 degrees before the target,
  // and the body's turn carries it in. The leg swings from its hip all the way, except for the low kick, whose foot follows a path.
  const low = target.point[1] < .9, path = low ? {via} : {swing: side, onShin: kind !== 'back'}, tRe = tc + recover * (kind === 'spin' ? .5 : kind === 'back' ? .55 : .4), tLand = tc + recover + land;
  const keys = [{t: 0, state: A0}, {t: tc - approach, state: A0}, {t: tc - (T.strike ?? .17) - (wheel ? .07 * (1.7 / speed - 1) : 0), state: chamber}];
  // A back kick is a thrust: the heel comes up behind a folded knee, below its target, and drives straight up into it. (Swung all
  // the way from the hip it rose in front of the defender, stopped, and dropped onto the protector.)
  const cocked = kind === 'back' ? (() => { const s = at(.85, strike.yaw); Object.assign(s, {pelvis: [...strike.pelvis], lean: strike.lean, chestYaw: strike.chestYaw, headYaw: strike.headYaw, feet: structuredClone(strike.feet)});
    s.feet[side].pos = add(strike.feet[side].pos, add(scale(flat(n), COCK), [0, -DROP, 0])); return s; })() : null;
  if (cocked) keys.push({t: tc - THRUST, state: cocked, ease: 'strike', ...path}, {t: tc, state: strike, ease: 'linear'});
  else if (wheel) keys.push({t: tc - .07 * 1.7 / speed, state: wheel, ease: 'strike', settle: true, ...path}, {t: tc, state: strike, ease: 'linear', ...path});
  else keys.push({t: tc, state: strike, strike: side, speed, ...path});
  // A kick that hits nothing (`through`, metres) doesn't stop on the spot: the foot swings on across, the hips
  // turning on with it (or the thigh would press into the trunk), and folds in from there.
  if (through) keys.push({t: tRe, state: rechamber, snap: side, via: {[side]: add(strike.feet[side].pos, scale(norm(cross([0, 1, 0], th)), -sx * through))}});
  else keys.push({t: tc + 1 / 60, state: strike}, {t: tRe, state: rechamber, snap: side, ...(kind === 'spin' || low ? {via: out} : path)});
  // A spinning kick turns on round to face the defender with the folded leg kept under its own hip (half way, a key), so
  // the foot comes down behind on its own side instead of cutting across the standing leg.
  if (T.spin) { const mid = at(.5, (rechamber.yaw + landYaw) / 2); mid.pelvis = add(scale(rechamber.pelvis, .5), scale(landed.pelvis, .5)); mid.lean = rechamber.lean * .4; mid.tilt = 0; mid.chestTilt = 0;
    const midYaw = (rechamber.feet[support].yaw + landed.feet[support].yaw) / 2; mid.feet[support] = {...rechamber.feet[support], pos: stood(midYaw), yaw: midYaw, pitch: 0}; mid.feet[side] = {...tuck(mid, forward(mid.yaw)), yaw: mid.yaw, pitch: 30, roll: 0};
    keys.push({t: (tRe + tLand) / 2, state: watch(mid)}); }
  keys.push({t: tLand, state: landed, ...(down ? {via: down} : {})});
  return keys;
}
/* The smallest clearance over part of a kick's motion, 60 times a second (as finely as the tests look; at 30 a thigh
   pressing into the kicker's own body between two samples went unseen): from the defender (the striking foot on its
   target excepted at contact) and from the kicker's own body (a raised knee may press the protector by up to 5 cm); a
   frame either side of contact, the whole foot is off the target (it comes in onto it and snaps straight off). */
function pathClearance(keys, dp, side, region, depth, tc, t0 = keys[2].t - .1, t1 = keys[keys.length - 1].t, thrust = null) {
  let g = 9, over = 0, bad = 0, knee = null;
  const frame = (t, near) => { const ap = solveFighter(stateAt(keys, t)), other = kickClearance(ap, dp, side, region, depth, Math.abs(t - tc) < .031), own = ownRoom(ap, side);
    let f = Math.min(other, own);
    // A knee doesn't whip: over 18 cm in a sixtieth of a second (11 m/s) counts against a path.
    if (!near) { const k = ap.legs[side].knee; if (knee) over += Math.max(0, len(sub(k, knee)) - .18); knee = k; }
    if (near) for (const q of FOOT.hull) f = Math.min(f, 3 * (distanceToTarget(dp, region, footPoint(ap.legs[side], side, q)) - .01));
    g = Math.min(g, f); over += Math.max(0, -f); if (other < -.03 || own < 0) bad++; };
  for (let t = t0; t <= t1 + 1e-9; t += 1 / 60) frame(t, false);
  for (const t of [tc - 1 / 30, tc + 1 / 30]) if (t >= t0 && t <= t1) frame(t, true);
  // A thrust goes straight in: over its last 50 ms the heel travels at the target, not across it.
  if (thrust && tc - .05 >= t0 && tc <= t1) { const limb = `heel:${side}`, v = sub(strikePoint(solveFighter(stateAt(keys, tc)), limb), strikePoint(solveFighter(stateAt(keys, tc - .05)), limb)), f = dot(norm(flat(v)), thrust) * Math.hypot(v[0], v[2]) / len(v); if (f < .8) bad += 10 * (.8 - f); }
  // Every frame that overlaps counts, not only the worst: the clearest path has the least overlap in all, then the
  // largest smallest gap.
  return Math.min(g, .05) - 2 * over - bad;
}
/* The kick plans, as planKick finds them (tests/referee.test.mjs checks they are exactly what it finds), so the arena
   doesn't search when it loads. */
export const KICK_PLANS = Object.freeze({
  'blue-roundhouse-trunk': {target: {at: 'trunk', a: 1.2, y: .15}, Lh: .8, pelvisY: 1, tangent: -1, into: 20, shape: {cf: .3, cl: .15, cd: .25, pu: .2, kp: .3, vl: 0, vu: 0, vn: .2, ol: 0, rd: 0, rcd: null, rpu: null, ll: 0}},
  'blue-roundhouse-head': {target: {at: 'head', az: 70, el: -10}, Lh: .87, pelvisY: 1.04, tangent: -1, into: 25, shape: {cf: .15, cl: .15, cd: .25, pu: .2, kp: .3, vl: 0, vu: 0, vn: .2, ol: 0, rd: 0, rcd: null, rpu: null, ll: 0}},
  'blue-back-trunk': {target: {at: 'trunk', a: .45, y: .23}, Lh: .87, pelvisY: .95, tangent: 1, into: 0, shape: {cf: .15, cl: .3, cd: .48, pu: .2, kp: .3, vl: 0, vu: 0, vn: .2, ol: 0, rd: 0, rcd: .5, rpu: null, ll: .15}},
  'blue-spin-head': {target: {at: 'head', az: -80, el: -10}, Lh: .87, pelvisY: 1.04, tangent: 1, into: 15, shape: {cf: .15, cl: .15, cd: .38, pu: .2, kp: .3, vl: 0, vu: 0, vn: .2, ol: 0, rd: 2, rcd: null, rpu: -.2, ll: 0}},
  'red-roundhouse-thigh': {target: {at: 'thigh', leg: 'left', az: 80}, Lh: .8, pelvisY: 1, tangent: -1, into: 0, shape: {cf: .15, cl: 0, cd: .38, pu: .2, kp: .3, vl: 0, vu: 0, vn: .35, ol: 0, rd: 0, rcd: null, rpu: null, ll: 0}}
});
/* Where a kick lands: a spec names the place on the target (the head protector at an azimuth and elevation, the trunk
   protector at an angle and height, or a thigh at an azimuth round it); this is that point `depth` in and its normal. */
function targetOf(dp, A0, spec, depth) {
  if (spec.at === 'head') return headTarget(dp, spec.az, spec.el, depth);
  if (spec.at === 'trunk') return trunkTarget(dp, spec.a, spec.y, depth);
  return thighTarget(dp, spec.leg, A0.pelvis, spec.az, depth);
}
/* The strike of a kick plan at a depth: the same place on the target, leg length, hip height and approach. */
export function strikeFor({A0, D, side, kind, region}, plan, depth) {
  const dp = solveFighter(D), sx = side === 'left' ? 1 : -1, H = region === 'head' && TECH[kind].high || {};
  const target = targetOf(dp, A0, plan.target, depth), leg = legFor(kind, side, target, plan.Lh, plan.pelvisY, plan.tangent, sx * (H.tilt || 0), plan.into);
  if (!leg) throw new Error(`the ${kind} kick plan doesn't reach its target`);
  return {target, plan: leg, st: strikeBody(kind, side, leg, A0, region, target, plan.pelvisY)};
}
/* A kick with leg `side` from attacker state A0 to defender state D (static during the strike), contact at tc, landing
   `depth` into the target (negative: short of it), as the named plan in KICK_PLANS lays it out (planKick finds it). */
export const KICKS = [];
function kick(args) {
  const {A0, side, kind, tc, depth = .012, approach = TECH[kind].spin ? .6 : .45, recover = .55, land = .25, plan: name, speed, through} = args;
  KICKS.push({name, args: {...args, depth}});
  const plan = KICK_PLANS[name] ?? planKick(args), best = strikeFor(args, plan, depth);
  return {keys: kickKeys(kind, side, A0, best, tc, approach, recover, land, plan.shape, speed, through), push: scale(flat(best.target.normal), -1), strike: best.target.point, limb: `${TECH[kind].surface}:${side}`};
}
const r3 = v => Math.round(v * 1000) / 1000;
/* The planner: of the places the technique can land, with leg lengths .80–.87 m, hip heights and approaches, the strike
   whose leg and body stay clearest of the defender (near the line between the fighters, with room between them); then,
   for its whole motion from the chamber to the landing, the clearest shape of the path, a part at a time (where the
   foot tucks, how it swings in, comes out and comes down), clear of the defender and of the kicker's own body. Run by
   the tests, which check that KICK_PLANS holds exactly what it finds. */
export function planKick({A0, D, side, kind, region, tc, approach = TECH[kind].spin ? .6 : .45, recover = .55, land = .25}) {
  const T = TECH[kind], dp = solveFighter(D), facing = flat(sub(D.pelvis, A0.pelvis)), baseYaw = yawOf(facing), sx = side === 'left' ? 1 : -1, depth = .008;
  const support = side === 'left' ? 'right' : 'left', across = [-facing[2], 0, facing[0]], args = {A0, D, side, kind, region}, thrust = kind === 'back' ? facing : null;
  // Which of the defender's sides the kick lands on: a turning kick lands on the side facing the kicking leg, a spinning
  // hook on the other side. A low turning kick lands on the outside of the defender's leg on that side, the first thing
  // in its path (the other leg's thigh is behind it).
  const sideSign = Math.sign(dot(scale(leftOf(baseYaw), sx), leftOf(dp.chestYaw ?? dp.yaw))) * (kind === 'spin' ? -1 : 1);
  // To the trunk: from the middle of the protector up. (Its lowest strip was clearest of the elbow, but a foot on the bottom binding looks like a kick to the belt.)
  const targets = [];
  if (region === 'head') for (const az of [50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150].slice(0, kind === 'spin' ? 11 : 8)) for (const el of [-10, 0, 10, 20, 30]) targets.push({at: 'head', az: sideSign * az, el});
  else if (region === 'trunk') for (const a of (T.sweep ? [-.2, 0, .2, .4, .6, .8, 1.0, 1.2].map(v => r3(sideSign * v)) : [-.45, -.3, -.15, 0, .15, .3, .45])) for (const y of [.15, .19, .23, .27]) targets.push({at: 'trunk', a, y});
  else for (const az of [0, 20, 40, 60, 80]) targets.push({at: 'thigh', leg: sideSign > 0 ? 'left' : 'right', az: sideSign * az});
  const score = f => Math.min(f.gap, .05) - .06 * f.off + .05 * f.room;
  const tryOne = plan => {
    let b; try { b = strikeFor(args, plan, depth); } catch { return null; }
    const ap = solveFighter(b.st), sl = ap.legs[support];
    if (len(sub(sl.hip, sl.ankle)) > BODY.thigh + BODY.shin - .01) return null;   // the support leg can't reach the floor
    if (dot(sub(b.st.pelvis, dp.pelvis), facing) > -.5) return null;               // the kicker stays on its own side
    const off = Math.abs(dot(sub(b.st.pelvis, A0.pelvis), across)), room = Math.min(.3, Math.hypot(b.st.pelvis[0] - dp.pelvis[0], b.st.pelvis[2] - dp.pelvis[2]) - .5);
    return {plan, b, off, room, gap: kickClearance(ap, dp, side, region, depth, true)};
  };
  const tangents = T.sweep ? [1, -1] : [1], intos = !T.sweep ? [0] : region === 'head' ? [0, 15, 25, 35] : [0, 20, 40];
  const Lhs = kind === 'back' ? [.87] : [.80, .835, .87], heights = region === 'head' ? [.95, .98, 1.01, 1.04] : [.95, .975, 1.0];
  // Coarse: every place on the target with a middling leg and hip height; then the best places in full.
  const coarse = targets.map(target => { let b = null; for (const tangent of tangents) for (const into of intos.slice(0, 2)) { const f = tryOne({target, Lh: .835, pelvisY: heights[2], tangent, into}); if (f && (!b || score(f) > score(b))) b = f; } return b; }).filter(Boolean);
  coarse.sort((a, b) => score(b) - score(a));
  const found = [];
  for (const c of coarse.slice(0, 6)) for (const Lh of Lhs) for (const pelvisY of heights) for (const tangent of tangents) for (const into of intos) { const f = tryOne({target: c.plan.target, Lh, pelvisY, tangent, into}); if (f) found.push(f); }
  if (!found.length) throw new Error(`no ${kind} kick to the ${region} fits`);
  found.sort((a, b) => score(b) - score(a));
  // Then, for the few best strikes, the shape of the path a part at a time (where the foot tucks, how it swings in, comes
  // out and comes down), and of those the kick whose whole motion stays clearest.
  const K = i => k => k[i].t;
  let best = null;
  for (const f of found.slice(0, 4)) {
    let shape = {...SHAPE};
    const tryShape = (variants, t0, t1) => { let top = null;
      for (const v of variants) { const sh = {...shape, ...v}, keys = kickKeys(kind, side, A0, f.b, tc, approach, recover, land, sh), g = pathClearance(keys, dp, side, region, depth, tc, t0(keys), t1(keys), thrust);
        if (!top || g > top.g + 1e-4) top = {g, sh}; }
      shape = top.sh; };
    // A low kick chambers low (the tucked foot at least 38 cm under the hip): the knee has no need to rise, and a high
    // knee only presses into the kicker's own protector. A turning kick to the trunk or head chambers high (the tucked
    // foot at most 25 cm under the hip), the knee brought up toward the height it kicks at, as the kick is taught.
    const tucks = region === 'below-waist' ? [.38, .5] : T.surface === 'instep' ? [.25] : kind === 'back' ? [.38, .48, .58] : [.25, .38];
    tryShape([.15, .30].flatMap(cf => [0, .15, .30].flatMap(cl => tucks.flatMap(cd => [.2, .7].map(pu => ({cf, cl, cd, pu}))))), () => tc - approach, k => k[k.length - 1].t);
    tryShape([0, .2, .4, .6].flatMap(vl => [0, .15, .3].flatMap(vu => [.2, .35].flatMap(vn => (T.surface === 'instep' ? [.3, 0, -.3] : [.3]).map(kp => ({vl, vu, vn, kp}))))), () => tc - (T.strike ?? .17), () => tc + recover * .4);
    tryShape([0, .2, .4].flatMap(ol => [0, 1, 2].flatMap(rd => [null, .25, .5].flatMap(rcd => [null, -.2, .7].map(rpu => ({ol, rd, rcd, rpu}))))), () => tc, k => k[k.length - 1].t);
    tryShape([0, .15, .3].map(ll => ({ll})), () => tc + recover * .4, k => k[k.length - 1].t);
    const keys = kickKeys(kind, side, A0, f.b, tc, approach, recover, land, shape), g = Math.min(f.gap, pathClearance(keys, dp, side, region, depth, tc, undefined, undefined, thrust)), sc = g - .06 * f.off + .05 * f.room;
    if (!best || sc > best.sc + 1e-6) best = {plan: f.plan, shape, sc};
  }
  return {...best.plan, shape: best.shape};
}
/* A stepping punch with hand `side` from attacker state A0 to defender state D (static during the strike), contact at tc.
   The rear foot shuffles up behind the lead foot, then the lead foot steps in as the fist lands, from the distance where
   the punching arm is extended with its elbow still a little bent (shoulder to fist PUNCH_REACH), so the two fighters' trunks, legs and guards stay
   apart. Afterwards the attacker pushes back off the lead foot into stance over the rear foot. Every foot that moves
   steps (lifts); none slides along the floor. A punch to the head lands on the side of the head protector, which is
   open at the face. */
const OUTSIDE = .2, LEAVING = .1;   // m: how far out the punching hand's way home, and its way out, is drawn (it goes half as far)
const PUNCH_REACH = .52 + FIST;   // m, shoulder to the front of the fist (the arm is .57 m to the wrist; reaching further, the guarding hands and sleeves meet)
function punch({A0, D, side, region, tc, depth = .012}) {
  const dp = solveFighter(D), facing = flat(sub(D.pelvis, A0.pelvis)), yaw = yawOf(facing), sx = side === 'left' ? 1 : -1;
  const lead = side === 'left' ? 'right' : 'left', rear = side, ls = lead === 'left' ? 1 : -1, f = forward(yaw), l = leftOf(yaw);
  const across = (side === 'right' ? 1 : -1) * 50 * Math.PI / 180;   // the punching hand crosses to the defender's other side
  // The strike stance for a target: at the distance where the arm is almost straight.
  const stanceFor = strike => {
    const at = r => { const pelvis = sub([strike[0], .93, strike[2]], scale(facing, r)), s = stance({x: pelvis[0], z: pelvis[2], yaw, lead});
      s.chestYaw = yaw - sx * 25; s.headYaw = sx * 25; s.elbowOut = .5; s.handsWorld = {[side]: sub(strike, scale(norm(sub(strike, add(pelvis, [0, .45, 0]))), FIST))}; return s; };
    let lo = .3, hi = 1.4; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (len(sub(strike, solveFighter(at(m)).arms[side].shoulder)) < PUNCH_REACH) lo = m; else hi = m; }
    return at((lo + hi) / 2);
  };
  // How far the punching forearm and fist pass from the defender's arms (capsules round the jacket sleeves as drawn at
  // their widest, referee/tools/limbradii.mjs: forearm 8.5 cm with the cuff, fist 5 cm, upper arm 10 cm, elbow 11 cm), so
  // the sleeves don't brush.
  const clearance = s => { const a = solveFighter(s).arms[side], fist = strikePoint(solveFighter(s), `fist:${side}`); let m = 9;
    for (const k of ['left', 'right']) { const g = dp.arms[k], gf = add(g.wrist, scale(norm(sub(g.wrist, g.elbow)), FIST));
      for (const [p0, p1, r0] of [[a.elbow, a.wrist, .085], [a.wrist, fist, .05]]) for (const [q0, q1, r1] of [[g.shoulder, g.elbow, .10], [g.elbow, g.elbow, .11], [g.elbow, g.wrist, .085], [g.wrist, gf, .05]]) m = Math.min(m, segmentGap(p0, p1, q0, q1) - r0 - r1); }
    return m; };
  let strike;
  if (region === 'head') strike = surfacePoint(dp, 'head', add(headCentre(dp), rotY([Math.sin(across), .05, Math.cos(across)], (D.chestYaw ?? D.yaw) + (D.headYaw || 0))), depth);
  else {   // the trunk point the punch reaches past the guard: the clearest of the protector's front, nearest its centre,
    // judged on the arm as it lands (after landOn places the fist exactly), not on the rough stance before it: the rough
    // stance said the forearm only touched the lead elbow where the landed arm went 7 cm into it (the sleeves crossed)
    let best = null;
    for (let ai = -6; ai <= 6; ai++) for (const y of [.10, .12, .14, .18, .22, .26]) { const a = ai * .1, p = trunkSurface(dp, a, y, depth), c = clearance(landOn(stanceFor(p), `fist:${side}`, p)), score = Math.min(c, .04) - .02 * Math.abs(a);
      if (!best || score > best.score) best = {p, score}; }
    strike = best.p;
  }
  const hitStance = stanceFor(strike);
  const step = d => Math.min(.06, Math.max(.025, .1 * d));
  // Shuffle: the rear foot comes up behind the lead foot (keeping its side), the hips half way.
  const shuffle = structuredClone(A0), rearTo = add(A0.feet[lead].pos, add(scale(f, -.16), scale(l, -ls * .22)));
  shuffle.feet[rear] = {...shuffle.feet[rear], pos: [rearTo[0], BODY.ankleHeight, rearTo[2]], arc: step(Math.hypot(rearTo[0] - A0.feet[rear].pos[0], rearTo[2] - A0.feet[rear].pos[2]))};
  shuffle.pelvis = add(A0.pelvis, scale(f, .5 * Math.hypot(rearTo[0] - A0.feet[rear].pos[0], rearTo[2] - A0.feet[rear].pos[2])));
  // Step and punch: the lead foot steps in, a little to its own side so it lands beside the defender's lead foot, not on
  // it; the rear foot stays where the shuffle put it.
  const hit = hitStance;
  hit.feet[rear] = {...hit.feet[rear], pos: [...shuffle.feet[rear].pos]};
  hit.feet[lead] = {...hit.feet[lead], pos: add(hit.feet[lead].pos, scale(l, ls * .16))};
  hit.feet[lead].arc = step(Math.hypot(hit.feet[lead].pos[0] - A0.feet[lead].pos[0], hit.feet[lead].pos[2] - A0.feet[lead].pos[2]));
  landOn(hit, `fist:${side}`, strike);
  hit.feet[rear].pos = [...shuffle.feet[rear].pos];   // landOn may nudge the body to land the fist; the rear foot stays planted
  // Out: the lead foot pushes back into stance over the planted rear foot.
  const r0 = hit.feet[rear].pos, base = add(add(r0, scale(f, .30)), scale(l, ls * .13)), out = stance({x: base[0], z: base[2], yaw, lead});
  out.feet[lead].arc = step(Math.hypot(out.feet[lead].pos[0] - hit.feet[lead].pos[0], out.feet[lead].pos[2] - hit.feet[lead].pos[2]));
  // The fist drives in at speed: the lead foot lands 50 ms before contact with the fist 6 cm short, and the fist goes on
  // at a steady pace (a punch doesn't slow to a stop at the surface), so it touches at the stated moment, not before.
  // It snaps back off the target, then the attacker pushes back out. Once landed the lead foot stays planted (a copied
  // step `arc` would hop it 5–6 cm, its knee swinging into the defender's lead leg).
  const back = d => add(hit.handsWorld[side], scale(norm(sub(solveFighter(hit).arms[side].shoulder, strike)), d));
  const drive = structuredClone(hit); delete hit.feet[lead].arc;
  const snap = structuredClone(hit); snap.handsWorld[side] = back(.05);
  // The other fist guards the face, right in front of this one, so this one leaves and comes home round the outside of it
  // (straight out and back it went through it).
  const guarded = solveFighter(shuffle).arms[side].wrist, round = {[side]: add(solveFighter(out).arms[side].wrist, scale(l, sx * OUTSIDE))};
  const leaving = {[side]: add(scale(add(guarded, drive.handsWorld[side]), .5), scale(l, sx * LEAVING))};
  return {keys: [{t: 0, state: A0}, {t: tc - .6, state: A0}, {t: tc - .28, state: shuffle}, {t: tc, state: drive, drive: side, handVia: leaving}, {t: tc + .05, state: snap}, {t: tc + .45, state: out, handVia: round}], strike, limb: `fist:${side}`};
}

const BLUE0 = stance({x: 0, z: -.75, yaw: 0}), RED0 = stance({x: 0, z: .75, yaw: 180});
/* A puncher starts at punching range, 30 cm nearer than a kicker: from there the shuffle and the step in keep both feet
   on the floor as the fist lands (from kicking range the lunge carried the hips past the planted rear foot's reach, and
   that foot hung up to 14 cm off the floor). */
const BLUE_NEAR = shifted(BLUE0, 0, .3), RED_NEAR = shifted(RED0, 0, -.3);
/* A head kick scores because the guard on that side is down: Hong has dropped the lead hand to the side (a turning kick
   to the head lands on that side) or the rear hand (a spinning kick lands on the other side), so the kicking leg passes
   over it. */
const LOW = {lead: [.28, .15, .14], rear: [-.29, .15, .12]};
const RED_LEAD_LOW = stance({x: 0, z: .75, yaw: 180, hands: {left: LOW.lead, right: [-.12, .42, .24]}});
const RED_REAR_LOW = stance({x: 0, z: .75, yaw: 180, hands: {left: [.11, .44, .30], right: LOW.rear}});
const still = (s, d = 4) => [{t: 0, state: s}, {t: d, state: s}];
/* The struck fighter gives the way the blow goes, at once and over planted feet: the hips shift `far` along `way` (into the body
   where it landed), quickest as it lands; the trunk leans and tilts with them, and a head hit from the side turns away. */
const rock = (s, tc, far = .06, way = scale(forward(s.yaw), -1), head = false) => {
  const back = -dot(way, forward(s.yaw)), across = dot(way, leftOf(s.yaw)), r = structuredClone(s); r.pelvis = add(s.pelvis, scale(way, far));
  r.lean = -6 * back; r.tilt = 0; r.chestTilt = -7 * across; if (head) r.headYaw = (s.headYaw || 0) + 14 * across;
  return [{t: 0, state: s}, {t: tc, state: s}, {t: tc + .16, state: r, ease: 'hit'}, {t: tc + .95, state: s}]; };

function scenario(o) { return Object.freeze({duration: 3.2, ...o}); }

const kickRed = (kind, region, extra = {}) => kick({A0: BLUE0, D: RED0, side: 'right', kind, region, tc: 1.5, plan: `blue-${kind}-${region}`, ...extra});
const redFor = (kind, region) => region !== 'head' ? RED0 : kind === 'spin' ? RED_REAR_LOW : RED_LEAD_LOW;
const S = [];

/* ── WT, 1 November 2026 ── */
{ const k = kickRed('roundhouse', 'trunk'); S.push(scenario({
  id: 'wt-trunk-kick', profile: 'wt-2026', title: 'Roundhouse kick to the trunk', clock: 42, tc: 1.5,
  keys: {blue: k.keys, red: rock(RED0, 1.5, .06, k.push)}, contact: {by: 'blue', limb: k.limb, region: 'trunk', on: 'red'},
  evidence: {pss: 'Hong’s trunk protector registered a valid hit at 1.50 s.', judges: '—'},
  facts: {attacker: 'blue', technique: 'kick', target: 'trunk', contact: true, pss: true, judges: false, clock: 42},
  steps: ['Chung (blue) steps in with a right roundhouse kick.', 'The instep lands on Hong’s red trunk protector at 1.50 s.', 'The trunk PSS registers the impact.', 'Chung recovers to stance.'],
  options: [{label: 'Blue +1', outcome: {blue: 1, red: 0}}, {label: 'Blue +2', outcome: {blue: 2, red: 0}}, {label: 'Blue +4', outcome: {blue: 4, red: 0}}, {label: 'No points', outcome: {blue: 0, red: 0}}]
})); }
{ const k = kickRed('roundhouse', 'head', {depth: .010, D: redFor('roundhouse', 'head')}); S.push(scenario({
  id: 'wt-head-kick', profile: 'wt-2026', title: 'Roundhouse kick to the head', clock: 51, tc: 1.5,
  keys: {blue: k.keys, red: rock(redFor('roundhouse', 'head'), 1.5, .05, k.push, true)}, contact: {by: 'blue', limb: k.limb, region: 'head', on: 'red'},
  evidence: {pss: 'Hong’s head protector registered a valid hit at 1.50 s.', judges: '—'},
  facts: {attacker: 'blue', technique: 'kick', target: 'head', contact: true, pss: true, judges: false, clock: 51},
  steps: ['Chung (blue) raises a right roundhouse kick high.', 'The foot lands on Hong’s head protector at 1.50 s.', 'The head PSS registers the impact.'],
  options: [{label: 'Blue +2', outcome: {blue: 2, red: 0}}, {label: 'Blue +3', outcome: {blue: 3, red: 0}}, {label: 'Blue +6', outcome: {blue: 6, red: 0}}, {label: 'Red +1', outcome: {blue: 0, red: 1}}]
})); }
{ const p = punch({A0: BLUE_NEAR, D: RED0, side: 'right', region: 'trunk', tc: 1.3}); S.push(scenario({
  id: 'wt-punch', profile: 'wt-2026', title: 'Straight punch to the trunk', clock: 75, tc: 1.3, duration: 2.6,
  keys: {blue: p.keys, red: rock(RED0, 1.3, .04)}, contact: {by: 'blue', limb: p.limb, region: 'trunk', on: 'red'},
  evidence: {pss: 'Sensing gloves: impact detected on Hong’s trunk protector at 1.30 s.', judges: 'Corner judges: technique validated (2 of 3).'},
  facts: {attacker: 'blue', technique: 'punch', target: 'trunk', contact: true, pss: true, judges: true, clock: 75},
  steps: ['Chung (blue) steps in with a straight right punch.', 'The fist lands on Hong’s trunk protector at 1.30 s.', 'The sensing glove registers the impact and two of three corner judges validate the punch.'],
  options: [{label: 'Blue +1', outcome: {blue: 1, red: 0}}, {label: 'Blue +2', outcome: {blue: 2, red: 0}}, {label: 'No points (punches never score)', outcome: {blue: 0, red: 0}}]
})); }
{ const k = kickRed('back', 'trunk'); S.push(scenario({
  id: 'wt-turning-trunk', profile: 'wt-2026', title: 'Back kick to the trunk', clock: 33, tc: 1.5,
  keys: {blue: k.keys, red: rock(RED0, 1.5, .08, k.push)}, contact: {by: 'blue', limb: k.limb, region: 'trunk', on: 'red'},
  evidence: {pss: 'Hong’s trunk protector registered a valid hit at 1.50 s.', judges: 'Corner judges: turning kick confirmed; head and shoulders rotated with the kick.'},
  facts: {attacker: 'blue', technique: 'turning-kick', target: 'trunk', contact: true, pss: true, judges: true, clock: 33},
  steps: ['Chung (blue) spins, turning head and shoulders, into a back kick.', 'The heel lands on Hong’s trunk protector at 1.50 s.', 'The trunk PSS registers the impact; the judges confirm the turning kick.'],
  options: [{label: 'Blue +2', outcome: {blue: 2, red: 0}}, {label: 'Blue +3', outcome: {blue: 3, red: 0}}, {label: 'Blue +4', outcome: {blue: 4, red: 0}}, {label: 'Blue +6', outcome: {blue: 6, red: 0}}]
})); }
{ const k = kickRed('spin', 'head', {D: redFor('spin', 'head')}); S.push(scenario({
  id: 'wt-turning-head', profile: 'wt-2026', title: 'Spinning kick to the head', clock: 58, tc: 1.5,
  keys: {blue: k.keys, red: rock(redFor('spin', 'head'), 1.5, .05, k.push, true)}, contact: {by: 'blue', limb: k.limb, region: 'head', on: 'red'},
  evidence: {pss: 'Hong’s head protector registered a valid hit at 1.50 s.', judges: 'Corner judges: turning kick confirmed.'},
  facts: {attacker: 'blue', technique: 'turning-kick', target: 'head', contact: true, pss: true, judges: true, clock: 58},
  steps: ['Chung (blue) spins into a high turning kick.', 'The heel lands on Hong’s head protector at 1.50 s.', 'The head PSS registers the impact; the judges confirm the turning kick.'],
  options: [{label: 'Blue +3', outcome: {blue: 3, red: 0}}, {label: 'Blue +5', outcome: {blue: 5, red: 0}}, {label: 'Blue +6', outcome: {blue: 6, red: 0}}, {label: 'Blue +4', outcome: {blue: 4, red: 0}}]
})); }
{ const k = kickRed('roundhouse', 'trunk', {depth: .004, speed: 1}); S.push(scenario({
  id: 'wt-no-pss', profile: 'wt-2026', title: 'A light trunk kick the sensors don’t register', clock: 47, tc: 1.5,
  keys: {blue: k.keys, red: still(RED0)}, contact: {by: 'blue', limb: k.limb, region: 'trunk', on: 'red'},
  evidence: {pss: 'Trunk PSS: no valid hit registered (impact below the set level).', judges: '—'},
  facts: {attacker: 'blue', technique: 'kick', target: 'trunk', contact: true, pss: false, judges: false, clock: 47},
  steps: ['Chung (blue) reaches with a right roundhouse kick.', 'The foot touches Hong’s trunk protector at 1.50 s without force; Hong doesn’t move.', 'The trunk PSS registers no valid hit.'],
  options: [{label: 'Blue +2 (it touched the protector)', outcome: {blue: 2, red: 0}}, {label: 'No points', outcome: {blue: 0, red: 0}}, {label: 'The judges award 2', outcome: {blue: 2, red: 0}}]
})); }
{ const p = punch({A0: RED_NEAR, D: BLUE0, side: 'right', region: 'head', tc: 1.3}); S.push(scenario({
  id: 'wt-hand-head', profile: 'wt-2026', title: 'A punch to the head', clock: 36, tc: 1.3, duration: 2.6,
  keys: {red: p.keys, blue: rock(BLUE0, 1.3, .04)}, contact: {by: 'red', limb: p.limb, region: 'head', on: 'blue'},
  evidence: {pss: 'No PSS score (hand techniques to the head are not permitted).', judges: '—'},
  facts: {attacker: 'red', technique: 'hand-to-head', target: 'head', contact: true, pss: false, judges: false, clock: 36},
  steps: ['Hong (red) steps in with a right punch.', 'The fist hits Chung’s head protector at 1.30 s.'],
  options: [{label: 'Red +1', outcome: {blue: 0, red: 1}}, {label: 'Blue +1', outcome: {blue: 1, red: 0}}, {label: 'Red +3', outcome: {blue: 0, red: 3}}, {label: 'No decision', outcome: {blue: 0, red: 0}}]
})); }
{ const p = punch({A0: RED_NEAR, D: BLUE0, side: 'right', region: 'head', tc: 1.3}); S.push(scenario({
  id: 'wt-hand-head-last10', profile: 'wt-2026', title: 'A punch to the head with 6 seconds left', clock: 6, tc: 1.3, duration: 2.6,
  keys: {red: p.keys, blue: rock(BLUE0, 1.3, .04)}, contact: {by: 'red', limb: p.limb, region: 'head', on: 'blue'},
  evidence: {pss: 'No PSS score (hand techniques to the head are not permitted).', judges: '—'},
  facts: {attacker: 'red', technique: 'hand-to-head', target: 'head', contact: true, pss: false, judges: false, clock: 6},
  steps: ['With 6 seconds left in the round, Hong (red) steps in with a right punch.', 'The fist hits Chung’s head protector at 1.30 s.'],
  options: [{label: 'Blue +1', outcome: {blue: 1, red: 0}}, {label: 'Blue +2 (last ten seconds)', outcome: {blue: 2, red: 0}}, {label: 'Red +1', outcome: {blue: 0, red: 1}}]
})); }
{ const k = kick({A0: RED0, D: BLUE0, side: 'right', kind: 'roundhouse', region: 'below-waist', tc: 1.5, depth: .004, plan: 'red-roundhouse-thigh'}); S.push(scenario({
  id: 'wt-below-waist', profile: 'wt-2026', title: 'A kick to the thigh', clock: 64, tc: 1.5,
  keys: {red: k.keys, blue: rock(BLUE0, 1.5, .03, k.push)}, contact: {by: 'red', limb: k.limb, region: 'below-waist', on: 'blue'},
  evidence: {pss: 'No PSS score (below the trunk protector).', judges: '—'},
  facts: {attacker: 'red', technique: 'below-waist', target: null, contact: true, pss: false, judges: false, clock: 64},
  steps: ['Hong (red) kicks low with the right foot.', 'The foot strikes the outside of Chung’s left thigh at 1.50 s; Chung was not lowering into the kick.'],
  options: [{label: 'Blue +1', outcome: {blue: 1, red: 0}}, {label: 'Red +2', outcome: {blue: 0, red: 2}}, {label: 'No decision', outcome: {blue: 0, red: 0}}]
})); }
/* A fighter's walk from key time t0 to t1 in n steps, the feet taking turns: the hips travel the whole way smoothly
   (accelerating and slowing over the walk, steady between steps), and in each step one foot lifts and moves while the
   other stays planted, so no foot slides along the floor. The trailing foot (the rear one going forward, the lead one
   going back) steps first, so the stance shortens instead of stretching, and each step lands the foot where the stance
   puts it for the hips half a step on (the last two steps: the end stance): neither foot strays from under the hips by
   more than half a step's travel, and both legs always reach the floor. `body(p)` gives the state with the hips p of the
   way (0..1). Returns the keys after t0. */
function walk(body, t0, t1, n) {
  const s0 = body(0), dir = flat(sub(body(1).pelvis, s0.pelvis)), ahead = side => dot(sub(s0.feet[side].pos, s0.pelvis), dir);
  const first = ahead('left') <= ahead('right') ? 'left' : 'right', other = first === 'left' ? 'right' : 'left';
  const p = i => minimumJerk(Math.min(1, i / n)), at = {left: 0, right: 0}, keys = [];
  for (let i = 1; i <= n; i++) {
    const s = body(p(i)), foot = i % 2 ? first : other;
    at[foot] = i >= n - 1 ? 1 : (p(i) + p(i + 1)) / 2;
    for (const side of ['left', 'right']) s.feet[side] = {...s.feet[side], pos: [...body(at[side]).feet[side].pos]};
    s.feet[foot].arc = .05;
    keys.push({t: t0 + (t1 - t0) * i / n, state: s, ease: {step: i, of: n}});
  }
  return keys;
}
/* The first moment any part of a fighter's foot is over the boundary line (the scenario's stated moment is when it is). */
function firstCross(keys, side, from, to) {
  for (let t = from; t <= to + 1e-9; t += 1 / 240) if (pastBoundary(solveFighter(stateAt(keys, t)).legs[side], ARENA.apothem) > 0) return Math.round(t * 1000) / 1000;
  throw new Error('the foot never crosses the line');
}
/* Boundary crossings: near one side of the octagon (the line at z = 4.0). Red retreats with nobody pushing. */
function retreatOut(clock, id, title) {
  const near = 3.25, red0 = stance({x: 0, z: near, yaw: 180}), blue0 = stance({x: 0, z: near - 1.5, yaw: 0});
  // Red backs away in six short steps; Blue follows in two.
  const red = [{t: 0, state: red0}, {t: .6, state: red0}, ...walk(p => shifted(red0, 0, .55 * p), .6, 1.9, 6), {t: 3.2, state: shifted(red0, 0, .55)}];
  const blue = [{t: 0, state: blue0}, {t: .6, state: blue0}, ...walk(p => shifted(blue0, 0, .35 * p), .6, 1.9, 2), {t: 3.2, state: shifted(blue0, 0, .35)}];
  const crossT = firstCross(red, 'right', .6, 3.2);   // the rear foot reaches the line (checked in tests)
  return scenario({
    id, profile: 'wt-2026', title, clock, tc: crossT,
    keys: {red, blue},
    boundary: {fighter: 'red', side: 'right', line: ARENA.apothem},
    evidence: {pss: '—', judges: '—'},
    facts: {attacker: 'blue', technique: null, target: null, contact: false, pss: false, judges: false, clock, penalties: [{on: 'red', act: 'boundary', why: 'crossing the boundary line', cite: 'boundary'}]},
    steps: [`With ${clock} seconds left, Chung (blue) advances; nobody touches Hong (red).`, 'Hong backs away and the right (rear) foot crosses the boundary line.'],
    options: [{label: 'Blue +1', outcome: {blue: 1, red: 0}}, {label: 'Blue +2', outcome: {blue: 2, red: 0}}, {label: 'No penalty', outcome: {blue: 0, red: 0}}]
  });
}
S.push(retreatOut(40, 'wt-boundary', 'Stepping over the boundary line'));
S.push(retreatOut(8, 'wt-boundary-last10', 'Stepping over the line with 8 seconds left'));
{ // Prolonged push: Blue keeps both hands on Red and drives Red over the line.
  const near = 3.25, red0 = stance({x: 0, z: near, yaw: 180}), blue0 = stance({x: 0, z: near - 1.25, yaw: 0});
  // The rig has no wrist bend, so the hand continues the forearm line: the wrist target stops a hand length short of the
  // protector, so the hand rests on it (measured 0.2 to 3.7 mm clear) instead of going into it. Blue's left-lead
  // stance brings that shoulder closer, so its hand needs the longer set-back.
  const PUSH_SETBACK = {left: .1858, right: .1856};
  // A pushed fighter keeps her guard, a little wider so that the pusher's arms come in under it, and leans back with the first step (`leant`;
  // the hands, at another angle to the protector then, come 6 mm `nearer`).
  const redOpen = {...red0, chestYaw: red0.yaw, headYaw: 0, pelvis: [red0.pelvis[0], red0.pelvis[1] - .035, red0.pelvis[2]], hands: {left: [.25, .42, .20], right: [-.25, .40, .18]}}, leant = p => ({...redOpen, lean: -8 * Math.min(1, p * 6)}), nearer = p => .006 * Math.min(1, p * 6);   // 3.5 cm lower, as Blue: the trailing leg never runs out of length (1 cm lower its knee snapped straight in mid-stride)
  // Vertical fists (thumbs up): the knuckles, not the side of a drooping fist, rest on the protector. A roll of -sign(side)·r
  // turns a palm up, so thumbs up takes left -45°, right +45° here (±90° in the other sense had turned them thumbs down). The hands
  // arrive and leave straight on and off the protector, already rolled, so no finger sweeps through it.
  // This close the two lead legs are side by side, the knees 10 cm apart, and a knee bending to step swings into the
  // other fighter's: Blue's lead foot steps 22 cm wider for the push (out to its own side) and back in after it.
  const wide = (s, by = .22) => { s.feet.left = {...s.feet.left, pos: add(s.feet.left.pos, scale(leftOf(s.yaw), by))}; return s; };
  const push = (t, back = 0) => { const b = wide(shifted(blue0, 0, .55 + t * .7)); const r = solveFighter(shifted(leant(t), 0, t * .7)); b.chestYaw = b.yaw; b.headYaw = 0; b.elbowOut = .5; b.handsWorld = {left: trunkSurface(r, -.7, .17, nearer(t) - PUSH_SETBACK.left - back), right: trunkSurface(r, .7, .17, nearer(t) - PUSH_SETBACK.right - back)}; b.pelvis[1] -= .035; b.lean = 14; b.roll = {left: -45, right: 45}; return b; };
  // Blue steps in as the hands come up, pushes Red back 0.7 m in six short steps each, lets go and steps back in two.
  // Both fighters' hips move together (the same steps at the same moments), so the hands stay on the protector.
  const approach = walk(p => { const b = shifted(blue0, 0, .55 * p); return p < 1 ? b : push(0, .10); }, .2, .8, 2);
  const driven = walk(p => push(p), .9, 1.9, 6), backOff = walk(p => wide(shifted(blue0, 0, 1.25 - .45 * p), .22 * (1 - p)), 2.2, 3.2, 2);
  const blue = [{t: 0, state: blue0}, {t: .2, state: blue0}, ...approach, {t: .9, state: push(0)}, ...driven, {t: 2.2, state: push(1, .10)}, ...backOff];
  const red = [{t: 0, state: red0}, {t: .5, state: red0}, {t: .8, state: redOpen}, {t: .9, state: redOpen}, ...walk(p => shifted(leant(p), 0, .7 * p), .9, 1.9, 6), {t: 3.2, state: shifted(red0, 0, .7)}];
  S.push(scenario({
    id: 'wt-pushed-out', profile: 'wt-2026', title: 'Pushed over the line', clock: 25, tc: firstCross(red, 'right', .9, 3.2),
    keys: {blue, red},
    boundary: {fighter: 'red', side: 'right', line: ARENA.apothem}, push: {by: 'blue', on: 'red', from: .9, to: 1.9},
    evidence: {pss: '—', judges: '—'},
    facts: {attacker: 'blue', technique: null, target: null, contact: false, pss: false, judges: false, clock: 25, penalties: [{on: 'blue', act: 'push', why: 'pushing the opponent out of the boundary line with prolonged contact', cite: 'push'}], cleared: [{on: 'red', act: 'boundary', why: 'Hong crossed the line because of Chung’s prohibited push, so Hong gets no penalty', cite: 'boundary'}]},
    steps: ['Chung (blue) puts both hands on Hong’s (red) trunk protector at 0.90 s and keeps pushing.', 'Hong is driven backwards for a full second and the rear foot crosses the boundary line.'],
    options: [{label: 'Blue +1 (red crossed the line)', outcome: {blue: 1, red: 0}}, {label: 'Red +1', outcome: {blue: 0, red: 1}}, {label: 'No decision', outcome: {blue: 0, red: 0}}]
  }));
}
{ // A scoring back kick, then the kicker loses balance and falls: back onto the seat, on the floor, behind the standing
  // foot. That foot stays on the spot it kicked from (it doesn't scrape along the floor, as it did by 20 cm when the fallen
  // pose was placed from the landing stance) and pivots with the body as the spin ends square to the opponent. The
  // kicking leg comes down in front, nearly straight; the fighter sits back on fists braced on the floor behind the
  // hips. The fallen pose is set out in its own body frame: the seat 65 cm behind the standing foot, the kicking foot
  // 85 cm in front of the seat (a straighter leg keeps that thigh low as it swings round from the kick to the front,
  // under the protector's edge), and the torso leaning back only 10°: the drawn protector turns about the pelvis and
  // the avatar's chest about the spine above it, so a deeper lean pushes the jacket out through the front of the vest.
  // (The fallen pose was a deep squat 42 cm up: nothing but the feet touched the floor, and the hands, reaching for a
  // floor they couldn't reach, hung inside the thighs.)
  const k = kickRed('back', 'trunk'); const last = k.keys[k.keys.length - 1].state, iRe = k.keys.findIndex(q => q.t > 1.52), Y = last.yaw, stood = k.keys[iRe].state.feet.left, plant = pivoted(stood.pos, stood.yaw, Y + 35);   // turning on its ball as the hips go
  const at = (o, l, f, y) => { const p = add(add(o, scale(leftOf(Y), l)), scale(forward(Y), f)); p[1] = y; return p; }, knee = add([0, 1, 0], scale(forward(Y), .3));
  // Each field set in one of the two keys is set in the other, so it blends instead of snapping: the head turns back
  // from watching the kick, and the standing knee's aim goes from along its foot (the kick's key leaves it to the foot,
  // so it is written out there as the same) to up and out, knees apart, as the foot pivots 105° with the body. A pole
  // in the fallen key alone made that knee jump 35 cm as the fall began.
  const k5 = structuredClone(k.keys[iRe]); k5.state.feet.left.pole = forward(k5.state.feet.left.yaw); k5.state.lean = -5;   // already going over backwards
  const fallen = {...structuredClone(last), pelvis: at(plant, -.18, -.65, .185), chestYaw: Y, lean: -10, tilt: 0, chestTilt: 0, headYaw: 0, open: {left: 0, right: 0}};
  fallen.feet = {left: {pos: [...plant], yaw: Y + 35, pitch: 0, pole: add(knee, scale(leftOf(Y), .5))}, right: {pos: at(fallen.pelvis, -.17, .85, BODY.ankleHeight), yaw: Y - 15, pitch: 0, pole: knee}};
  fallen.hands = {left: toBody(fallen, at(fallen.pelvis, .28, -.25, .1)), right: toBody(fallen, at(fallen.pelvis, -.28, -.25, .1))};
  // The kicking foot travels with the body and comes down onto its spot, not along the floor: its path is bent through
  // a point 8 cm above the spot. (An `arc` step would set it down early, while the seat is still high, folding that
  // knee up into the protector.) Held there, it stays put.
  const down = {right: at(fallen.pelvis, -.17, .85, BODY.ankleHeight + .08)};
  const keys = [...k.keys.slice(0, iRe), k5, {t: 2.25, state: fallen, via: down, ease: 'fall', handVia: {left: [.5, .1, .3], right: [-.5, .2, -.1]}}, {t: 3.4, state: fallen}];
  S.push(scenario({
    id: 'wt-turning-then-fall', profile: 'wt-2026', title: 'A scoring back kick, then a fall', clock: 19, tc: 1.5, duration: 3.4,
    keys: {blue: keys, red: rock(RED0, 1.5, .08, k.push)}, contact: {by: 'blue', limb: k.limb, region: 'trunk', on: 'red'}, fall: {fighter: 'blue', by: 2.25},
    evidence: {pss: 'Hong’s trunk protector registered a valid hit at 1.50 s.', judges: 'Corner judges: turning kick confirmed.'},
    facts: {attacker: 'blue', technique: 'turning-kick', target: 'trunk', contact: true, pss: true, judges: true, clock: 19, fall: {by: 'blue', afterScoringTurningKick: true, target: 'trunk', why: 'Chung fell after scoring with a turning kick, so the fall is not penalized'}},
    steps: ['Chung (blue) spins into a back kick that lands on Hong’s trunk protector at 1.50 s; the PSS and judges confirm it.', 'Chung loses balance after the kick and goes down to the floor at 2.25 s.'],
    options: [{label: 'Blue +4', outcome: {blue: 4, red: 0}}, {label: 'Blue +4, Red +1 (fall)', outcome: {blue: 4, red: 1}}, {label: 'Blue +2, Red +1', outcome: {blue: 2, red: 1}}]
  }));
}

/* ── AAU, 1 November 2026 ── */
{ const k = kickRed('roundhouse', 'head', {depth: .006, speed: 1, D: redFor('roundhouse', 'head')}); S.push(scenario({
  id: 'aau-grassroot-head-touch', profile: 'aau-grassroot', title: 'Grassroot: a kick that touches the head', clock: 30, tc: 1.5,
  keys: {blue: k.keys, red: still(redFor('roundhouse', 'head'))}, contact: {by: 'blue', limb: k.limb, region: 'head', on: 'red'},
  evidence: {pss: 'Light touch on Hong’s head protector at 1.50 s.', judges: '—'},
  facts: {attacker: 'blue', technique: 'kick', target: 'head', contact: true, pss: true, judges: false, clock: 30},
  steps: ['In a Grassroot division, Chung (blue) throws a right roundhouse kick high.', 'The foot lightly touches Hong’s head protector at 1.50 s.'],
  options: [{label: 'Blue +3', outcome: {blue: 3, red: 0}}, {label: 'Red +1', outcome: {blue: 0, red: 1}}, {label: 'Verbal warning only', outcome: {blue: 0, red: 0}}]
})); }
// The same kick from further out: it would land on a head SHORT nearer than Hong's, so the foot sweeps past in front of the face, where
// the opening (Side) view shows the gap. (It stopped 10 cm to the side of the head, which from there looked like the touch.)
{ const SHORT = .24, k = kick({A0: shifted(BLUE0, 0, -SHORT), D: shifted(redFor('roundhouse', 'head'), 0, SHORT * -1), side: 'right', kind: 'roundhouse', region: 'head', tc: 1.5, plan: 'blue-roundhouse-head', depth: 0, through: .4}); S.push(scenario({
  id: 'aau-grassroot-head-miss', profile: 'aau-grassroot', title: 'Grassroot: a head kick that misses', clock: 44, tc: 1.5,
  keys: {blue: k.keys, red: still(redFor('roundhouse', 'head'))}, miss: {by: 'blue', limb: k.limb, region: 'head', on: 'red', clearance: .08},
  evidence: {pss: 'No contact.', judges: '—'},
  facts: {attacker: 'blue', technique: 'kick', target: 'head', contact: false, pss: false, judges: false, clock: 44},
  steps: ['In a Grassroot division, Chung (blue) throws a strong right roundhouse kick at head height.', 'The foot passes about 10 cm short of Hong’s head protector at 1.50 s; there is no contact.'],
  options: [{label: 'Red +1', outcome: {blue: 0, red: 1}}, {label: 'No points; the referee may give a verbal warning', outcome: {blue: 0, red: 0}}, {label: 'Blue +3', outcome: {blue: 3, red: 0}}]
})); }
{ const k = kickRed('spin', 'head', {depth: .006, speed: 1.1, D: redFor('spin', 'head')}); S.push(scenario({
  id: 'aau-youth-turning-head', profile: 'aau-youth', title: 'Youth color belt: a light spinning kick to the head', clock: 50, tc: 1.5,
  keys: {blue: k.keys, red: still(redFor('spin', 'head'))}, contact: {by: 'blue', limb: k.limb, region: 'head', on: 'red'},
  evidence: {pss: 'Light, controlled contact on Hong’s head protector at 1.50 s.', judges: 'Technical judge: turning kick.'},
  facts: {attacker: 'blue', technique: 'turning-kick', target: 'head', contact: true, pss: true, judges: true, clock: 50},
  steps: ['In a 12–17 color-belt Olympic-style division, Chung (blue) spins into a high turning kick.', 'The heel touches Hong’s head protector lightly, with control, at 1.50 s.'],
  options: [{label: 'Blue +3', outcome: {blue: 3, red: 0}}, {label: 'Blue +6', outcome: {blue: 6, red: 0}}, {label: 'Red +1', outcome: {blue: 0, red: 1}}]
})); }
export const SCENARIOS = Object.freeze(S);
export const scenarioById = id => SCENARIOS.find(s => s.id === id);
