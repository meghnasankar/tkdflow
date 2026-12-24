/* The back kick and the axe kick (js/animation/sparring-kicks.js), on the drawn figure: what their pages say she does, and what a body can do. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KICKS, kickClip} from '../js/animation/sparring-kicks.js';
import {BODY, dot, footAxes, norm} from '../js/animation/motion-math.js';
import {av, apply, footVerts, posed} from './helpers/detailed-avatar.mjs';
import {world} from './helpers/drawn-hand.mjs';

const sub = (a, b) => a.map((v, i) => v - b[i]), len = v => Math.hypot(...v), DEG = 180 / Math.PI, turnOf = d => ((d + 180) % 360 + 360) % 360 - 180;
const bend = l => 180 - Math.acos(Math.max(-1, Math.min(1, (BODY.thigh ** 2 + BODY.shin ** 2 - len(sub(l.hip, l.ankle)) ** 2) / (2 * BODY.thigh * BODY.shin)))) * DEG;
const times = (name, step = .05) => Array.from({length: Math.round(KICKS[name].seconds / step) + 1}, (_, i) => i * step);
const footPoint = (f, [x, y, z]) => { const a = footAxes(f); return f.ankle.map((v, i) => v + x * a.left[i] + y * a.up[i] + z * a.fwd[i]); };
const ball = f => footPoint(f, [0, -BODY.ankleHeight, BODY.ballOffset]);
/* The same measures of a foot as in limbs-in-motion.test.mjs: its turn about the shin from the way the knee bends, and its angle to the shin off the floor. */
const deg = c => Math.acos(Math.max(-1, Math.min(1, c))) * DEG, square = (v, n) => v.map((x, i) => x - dot(v, n) * n[i]);
function footTurn(l) {
  const shin = norm(sub(l.knee, l.ankle)), thigh = norm(sub(l.knee, l.hip)); if (deg(-dot(shin, thigh)) < 15) return null;
  const foot = square(footAxes(l).fwd, shin); return len(foot) < .3 ? null : deg(dot(norm(square(thigh, shin)), norm(foot)));
}
function hanging(l) { return Math.min(...[-.055, .165].map(z => footPoint(l, [0, -.075, z])[1])) < .015 ? null : deg(dot(norm(sub(l.knee, l.ankle)), footAxes(l).fwd)); }
/* How deep the legs are in each other: thighs, shins and feet as bars, their cloth about 2 cm thick. */
function through(p) {
  const bars = ['left', 'right'].map(s => { const l = p.legs[s], along = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u); return [[along(l.hip, l.knee, .3), l.knee, .0675], [l.knee, l.ankle, .055], [footPoint(l, [0, -.035, -.04]), footPoint(l, [0, -.045, .15]), .036]]; }); let most = -1;
  for (const [a, b, r] of bars[0]) for (const [c, d, q] of bars[1]) for (let i = 0; i <= 20; i++) for (let k = 0; k <= 20; k++) most = Math.max(most, r + q - len(a.map((v, n) => v + (b[n] - v) * i / 20 - c[n] - (d[n] - c[n]) * k / 20)));
  return most;
}
/* The middle of the drawn body's weight and the outline of the standing sole, as in balance.test.mjs. */
const TRUNK = [[.081, 'head', 'head', 0], [.497, 'pelvis', 'neck', .5]], LIMBS = [[.028, 'upper', 'fore', .44], [.022, 'fore', 'hand', .68], [.1, 'thigh', 'shin', .43], [.0465, 'shin', 'foot', .43], [.0145, 'foot', 'foot', 0]];
const middle = () => [...TRUNK, ...['L', 'R'].flatMap(S => LIMBS.map(([m, a, b, u]) => [m, `${a}.${S}`, `${b}.${S}`, u]))].reduce((c, [m, a, b, u]) => { const p = world(a).lerp(world(b), u); return [c[0] + m * p.x, c[1] + m * p.z]; }, [0, 0]);
/* The outline round some points on the floor, and how far a point is outside it (less than 0: inside). */
function outline(points) {
  const P = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), left = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = Q => { const h = []; for (const p of Q) { while (h.length > 1 && left(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half(P.reverse())];
}
function outside(p, H) {
  let inside = true, d = Infinity;
  H.forEach((a, i) => {
    const b = H[(i + 1) % H.length], e = [b[0] - a[0], b[1] - a[1]], w = [p[0] - a[0], p[1] - a[1]], u = Math.max(0, Math.min(1, (w[0] * e[0] + w[1] * e[1]) / (e[0] ** 2 + e[1] ** 2)));
    if (e[0] * w[1] - e[1] * w[0] < 0) inside = false; d = Math.min(d, Math.hypot(w[0] - u * e[0], w[1] - u * e[1]));
  });
  return inside ? -d : d;
}

for (const name of Object.keys(KICKS)) {
  const clip = kickClip(name);
  test(`${name}: the standing foot turns on its ball and never slides, sinks or leaves the floor`, () => {
    const from = ball(clip.sample(0).legs.left);
    for (const t of times(name)) {
      const p = clip.sample(t); assert.ok(len(sub(ball(p.legs.left), from)) < .002, `${t.toFixed(2)} s: the ball of the standing foot moved ${(len(sub(ball(p.legs.left), from)) * 100).toFixed(1)} cm`);
      apply(p); av.root.updateMatrixWorld(true);
      for (const S of ['L', 'R']) { const low = Math.min(...footVerts[S].map(v => posed('skin', v).y)); assert.ok(low > -.012, `${t.toFixed(2)} s: the ${S} foot is ${(-low * 100).toFixed(1)} cm in the floor`); if (S === 'L') assert.ok(low < .012, `${t.toFixed(2)} s: the standing foot is off the floor`); }
    }
  });
  test(`${name}: on one leg the weight is over the standing foot`, () => {
    let seen = 0, control = 0;
    for (const t of times(name, .1)) {
      const p = clip.sample(t); if (p.legs.right.ankle[1] < .45) continue;
      apply(p); av.root.updateMatrixWorld(true); seen++;
      const sole = outline(footVerts.L.map(v => posed('skin', v)).filter(v => v.y < .03).map(v => [v.x, v.z])), at = middle(), off = outside(at, sole);
      assert.ok(off < .025, `${t.toFixed(1)} s: the weight is ${(off * 100).toFixed(1)} cm beside the standing foot`);
      // Negative control: the same body 10 cm to the left, and 10 cm to the right.
      const y = p.legs.left.yaw / DEG; for (const d of [.1, -.1]) if (outside([at[0] + d * Math.cos(y), at[1] - d * Math.sin(y)], sole) >= .025) control++;
    }
    assert.ok(seen > 10, `${seen} moments on one leg`); assert.ok(control > 1.5 * seen, `only ${control} of ${2 * seen} would be caught 10 cm to the side`);
  });
  test(`${name}: knees bend the right way and never lock, the neck stays in its range, both fists stay up, and nothing jumps`, () => {
    let was = null;
    for (const t of times(name, .02)) {
      const p = clip.sample(t);
      for (const s of ['left', 'right']) {
        const l = p.legs[s], b = bend(l), a = p.arms[s]; assert.ok(b > 1.5 && b < 135, `${t.toFixed(2)} s: ${s} knee bent ${b.toFixed(0)}`);
        const turn = footTurn(l), hang = hanging(l);
        assert.ok(turn === null || turn < 60.5, `${t.toFixed(2)} s: the ${s} knee bends ${turn?.toFixed(0)}° away from where the toes point`);
        assert.ok(hang === null || hang > 62, `${t.toFixed(2)} s: the lifted ${s} foot is folded to ${hang?.toFixed(0)}° from its shin`);
        // in the chest's height, not hanging down: over the elbow, and near the shoulder
        assert.ok(a.wrist[1] > a.elbow[1] - .02 && len(sub(a.wrist, a.shoulder)) < .45, `${t.toFixed(2)} s: the ${s} fist is not up`);
      }
      assert.ok(Math.abs(p.headYaw) <= 65.01, `${t.toFixed(2)} s: the head turns ${p.headYaw.toFixed(0)}`);
      const deep = through(p); assert.ok(deep < .055, `${t.toFixed(2)} s: the legs are ${(deep * 100).toFixed(1)} cm in each other`);
      if (was) for (const s of ['left', 'right']) for (const [part, j] of [['legs', 'ankle'], ['legs', 'knee'], ['arms', 'wrist']]) { const v = len(sub(p[part][s][j], was[part][s][j])) / .02; assert.ok(v < 9, `${t.toFixed(2)} s: the ${s} ${j} jumps (${v.toFixed(1)} m/s)`); }
      was = p;
    }
    const a = clip.sample(0), z = clip.sample(KICKS[name].seconds); assert.ok(len(sub(a.pelvis, z.pelvis)) < .001 && len(sub(a.legs.right.ankle, z.legs.right.ankle)) < .001, 'the end is not the beginning');
  });
}

test('back kick: she looks first, turns her back to the target, and the heel goes straight to it at about belt height', () => {
  const {sample} = kickClip('back-kick'), look = p => Math.abs(turnOf(p.chestYaw + p.headYaw)), start = sample(0);
  assert.ok(look(start) < 5, 'she starts looking at the target');
  const lifted = times('back-kick').find(t => sample(t).legs.right.ankle[1] > .3), ready = sample(lifted), kick = sample(KICKS['back-kick'].still), leg = kick.legs.right;
  assert.ok(turnOf(ready.chestYaw + ready.headYaw) > 80 && ready.headYaw < -50, 'her head is over the right shoulder before the knee is up');
  assert.ok(Math.abs(turnOf(kick.yaw - 180)) < 15 && Math.abs(turnOf(kick.legs.left.yaw - 180)) < 15, 'her back is to the target, and the heel of the standing foot points to it');
  const heel = footPoint(leg, [0, -.07, -.05]), toes = footPoint(leg, [0, -.07, .15]); assert.ok(heel[2] > toes[2] && heel[1] > toes[1] + .1, 'the heel leads and the toes point down');
  assert.ok(leg.ankle[1] > .9 && leg.ankle[1] < 1.05 && leg.ankle[2] > 1.3 && Math.abs(leg.ankle[0] - leg.hip[0]) < .03, 'straight at the target, about as high as the belt');
  assert.ok(kick.lean > 30 && kick.lean < 55, 'the trunk leans, but not flat');
  for (const t of times('back-kick')) { const p = sample(t); if (p.legs.right.ankle[1] > .4 && bend(p.legs.right) > 100) assert.ok(Math.hypot(p.legs.right.knee[0] - p.legs.left.knee[0], p.legs.right.knee[2] - p.legs.left.knee[2]) < .4, `${t.toFixed(2)} s: the knees are far apart`); }
});

test('axe kick: the knee comes up first, the leg stretches upward and goes down in front, heel first, with the trunk upright', () => {
  const {sample} = kickClip('axe-kick'), T = times('axe-kick'), top = sample(KICKS['axe-kick'].still), high = Math.max(...T.map(t => sample(t).legs.right.ankle[1]));
  const folded = T.find(t => sample(t).legs.right.knee[1] > .9); assert.ok(bend(sample(folded).legs.right) > 80, 'the knee is bent as it comes up');
  assert.ok(Math.abs(top.legs.right.ankle[1] - high) < .001 && high > 1.35 && bend(top.legs.right) < 15 && bend(top.legs.right) > 4, `the still picture is the top (${high.toFixed(2)} m), the knee almost straight`);
  for (const t of T) assert.ok(Math.abs(sample(t).lean) < 10, 'the trunk stays upright');
  const down = T.filter(t => t > 2.8 && t < 3.15).map(t => sample(t).legs.right);
  assert.ok(down.length > 4 && down.every(l => bend(l) < 20 && footPoint(l, [0, -.07, .15])[1] > footPoint(l, [0, -.07, -.05])[1]), 'on the way down the leg stays long and the heel is under the toes');
  assert.ok(down.every((l, i) => !i || l.ankle[1] < down[i - 1].ankle[1]), 'it goes down without stopping');
  const lands = T.find(t => t > 3 && sample(t).legs.right.ankle[1] < .13), l = sample(lands).legs.right; assert.ok(l.pitch > 0 && l.ankle[2] > .5, 'it lands in front, on the ball first');
});

test('the clip goes through once and has the still picture as its last moment, so that Play works with reduced motion too', () => {
  for (const name of Object.keys(KICKS)) { const { time, duration } = kickClip(name); assert.equal(time.length, duration); assert.ok(duration < 8); assert.equal(time.at(1.5), 1.5); for (const end of [duration, Infinity]) assert.equal(time.at(end), KICKS[name].still); }
});
