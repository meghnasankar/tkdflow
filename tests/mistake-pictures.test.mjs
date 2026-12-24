/* The pictures of “Find the mistake” (layout/mistakes.json, assets/mistakes/): measured on the two poses each pair is drawn from. The right one keeps
   the rule of the sources, the wrong one breaks it, and nothing else is different. docs/find-the-mistake.md. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { posesOfPair } from '../scripts/mistake-poses.mjs';
import { mistakes, pictureFile } from '../scripts/mistake-pairs.mjs';
import { LOOK, problems, shots } from '../scripts/render-mistake-pictures.mjs';
import { motionOf } from '../scripts/build-basics.mjs';
import { add, clamp, dot, scale, sub } from '../js/animation/motion-math.js';
import { FIST, HEIGHTS, MARKS, SIZES } from './helpers/sourced-measures.mjs';
import { bones, differences, measures, solePoints } from './helpers/pose-measures.mjs';
import { handsInSleeves } from './helpers/hand-in-sleeve.mjs';

const { pairs } = mistakes(), at = (f) => new URL(`../${f}`, import.meta.url);
const posed = new Map(pairs.map((pair) => { const p = posesOfPair(pair), stance = { ...p.stance, kicks: p.plan.kick?.side }; return [pair.id, { ...p, stance, is: measures(p.right, stance), was: measures(p.wrong, stance) }]; }));
const cm = ([a, b]) => [100 * a, 100 * b], wt = SIZES.wt, mark = (name, [lo, hi]) => cm([MARKS[name] + lo, MARKS[name] + hi]);

/* What each pair is about: the measure, what the sources allow for it (tests/helpers/sourced-measures.mjs, or the words of the source), and the
   other measures that cannot stay as they are when this one changes. */
const ABOUT = {
  'front-knee': ['rear knee bent', wt.front.rearBend, ['lead knee bent', 'rear knee inward', 'weight in front', 'hips high']],
  'front-foot': ['rear foot turned out', wt.front.rearTurn, ['step long', 'room between the feet']],   // the heel stays, the rest of the foot swings around it
  'front-short': ['step long', cm(wt.front.overall), ['lead knee bent', 'weight in front', 'hips high']],
  'front-narrow': ['room between the feet', cm(wt.front.gap), ['lead knee inward']],
  'front-lean': ['trunk forward', [-6, 6], []],
  'walk-long': ['step long', cm(wt.walking.overall), ['hips high']],
  'back-weight': ['weight in front', [0, 40], ['lead knee bent', 'rear knee bent', 'rear knee inward', 'hips high']],   // 30 percent in front
  'horse-knees': ['lead knee inward', [-6, 6], ['rear knee inward']],
  'horse-feet': ['lead foot turned out', wt.horse.leadTurn, ['rear foot turned out', 'step long', 'room between the feet', 'lead knee inward', 'rear knee inward']],
  'tiger-heel': ['lead heel up', [40, 60], ['lead knee bent', 'lead knee inward', 'weight in front']],
  'low-hip': ['left hand ahead', [-6, 10], ['left hand to its side', 'left hand high', 'left elbow high', 'left elbow ahead', 'left arm bent']],
  'low-side': ['right hand ahead', [26, 60], ['right hand to its side', 'right hand high', 'right elbow to its side', 'right elbow ahead', 'right arm bent']],
  'high-back': ['right hand ahead', [12, 30], ['right hand to its side', 'right hand high', 'right elbow to its side', 'right elbow high', 'right arm bent']],
  'high-aside': ['right hand to its side', [-5, 18], ['right hand ahead', 'right elbow to its side', 'right elbow high', 'right elbow ahead', 'right arm bent']],
  'in-short': ['left hand to its side', [-6, 6], ['left elbow high', 'left elbow ahead', 'left arm bent']],
  'out-elbow': ['right elbow high', [0, 28], ['right elbow to its side', 'right elbow ahead']],
  'punch-up': ['left hand high', mark('solar', HEIGHTS.wt['middle-punch'].by), ['left hand ahead', 'left elbow to its side', 'left elbow high', 'left elbow ahead', 'left arm bent']],
  'punch-wrist': ['left wrist bent', [0, 10], []],
  'kick-toes': ['lead toes pulled back', [40, 70], []],
  'kick-heel': ['rear heel up', [-3, 3], ['weight in front', 'hips high']],
  'kick-lean': ['trunk forward', [-10, 10], []],
  'side-heel': ['rear foot turned out', [120, 180], ['rear knee bent', 'rear knee inward', 'weight in front']],
  'side-toes': ['heel over toes', [1, 30], ['lead heel up', 'lead foot turned out', 'sole turned']],
  'side-gaze': ['head turned', [50, 80], []],
};

test('the right picture keeps the rule, the wrong one breaks it clearly, and nothing else is different', () => {
  assert.deepEqual(Object.keys(ABOUT), pairs.map((pair) => pair.id), 'a new pair says here what is measured');
  for (const { id } of pairs) {
    const { is, was } = posed.get(id), [what, [lo, hi], follows] = ABOUT[id], out = Math.max(lo - was[what], was[what] - hi);
    assert.ok(is[what] >= lo && is[what] <= hi, `${id}, right: ${what} ${is[what].toFixed(1)}, not ${lo} to ${hi}`);
    assert.ok(out >= (/ (bent|out|up|back|forward|turned|inward|toes)/.test(what) ? 8 : 3), `${id}, wrong: ${what} ${was[what].toFixed(1)}, allowed is ${lo} to ${hi}`);
    assert.deepEqual(differences(is, was).filter((name) => name !== what && !follows.includes(name)), [], `${id}: something else is different too`);
  }
});

test('the right picture is the lesson’s own pose, in all its measures: a stance as long, as wide and as deep as the sources say', () => {
  for (const pair of pairs) {
    const { right, plan, is, stance } = posed.get(pair.id), motion = motionOf(pair.form), { start, duration } = motion.CHAPTERS[pair.pose - 1], { t, ...end } = motion.movementSampler(pair.pose - 1)(start + duration);
    assert.deepEqual(right, end, pair.id);
    if (plan.kick) continue;
    const want = wt[stance.stance], shown = { leadTurn: is['lead foot turned out'], rearTurn: is['rear foot turned out'], leadBend: is['lead knee bent'], rearBend: is['rear knee bent'], share: is['weight in front'] / 100 };
    for (const [name, value] of Object.entries(shown)) if (want[name]) assert.ok(value >= want[name][0] - 0.5 && value <= want[name][1] + 0.5, `${pair.id}: ${name} ${value.toFixed(1)}`);
  }
});

/* The least distance between two bars, and how far along the second it is. */
function gap(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), D = a * e - b * b;
  let s = D > 1e-9 ? clamp((b * f - c * e) / D, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  return { d: Math.hypot(...sub(add(p1, scale(d1, s)), add(p2, scale(d2, t)))), t };
}
/** How deep an arm is in a leg, in the trunk or in the head, or one shin in the other, m. */
function depth(p) {
  let most = 0; const { left, right } = p.legs, middle = scale(add(p.arms.left.shoulder, p.arms.right.shoulder), 0.5), trunk = [add(p.pelvis, [0, 0.02, 0]), sub(middle, scale(sub(middle, p.pelvis), 0.25))];
  const head = add(middle, scale(sub(middle, p.pelvis), 0.5));
  for (const s of ['left', 'right']) {
    const a = p.arms[s], tip = add(a.wrist, scale(sub(a.wrist, a.elbow), (a.open > 0.5 ? 0.16 : 0.09) / 0.27));
    for (const [c, d, r] of [[a.wrist, tip, 0.036], [a.elbow, a.wrist, 0.042]]) {
      for (const leg of [left, right]) for (const [from, to, r0, r1, root] of [[leg.hip, leg.knee, 0.125, 0.095, 0.04], [leg.knee, leg.ankle, 0.058, 0.045, -1]]) { const g = gap(c, d, from, to); if (g.t >= root) most = Math.max(most, r + r0 + (r1 - r0) * g.t - g.d); }
      most = Math.max(most, r + 0.1 - gap(c, d, ...trunk).d, r + 0.09 - gap(c, d, head, add(head, [0, 0.05, 0])).d);
    }
  }
  return Math.max(most, 0.09 - gap(left.knee, left.ankle, right.knee, right.ankle).d);
}

test('both poses are ones a body can have: bones keep their length, feet stand on the floor, joints bend their own way, nothing goes through anything', () => {
  for (const { id } of pairs) {
    const { right, wrong, plan, was } = posed.get(id);
    bones(wrong).forEach((long, i) => assert.ok(Math.abs(long - bones(right)[i]) < 1e-6, `${id}: a bone has another length`));
    for (const pose of [right, wrong]) for (const side of ['left', 'right']) {
      const low = Math.min(...Object.values(solePoints(pose.legs[side])).map((p) => p[1]));
      if (plan.kick?.side === side) assert.ok(low > 0.8, `${id}: the kicking foot`); else assert.ok(Math.abs(low) < 0.012, `${id}: ${side} foot ${(low * 100).toFixed(1)} cm over the floor`);
      const { knee, hip, ankle, yaw } = pose.legs[side], middle = scale(add(hip, ankle), 0.5), ahead = [Math.sin(yaw * Math.PI / 180), 0, Math.cos(yaw * Math.PI / 180)];
      if (plan.kick?.side !== side) assert.ok(dot(sub(knee, middle), ahead) > 0, `${id}: the ${side} knee bends backward`);
    }
    for (const role of ['lead', 'rear']) { assert.ok(was[`${role} knee bent`] < 100, id); assert.ok(Math.abs(was[`${role} knee inward`]) < 30, `${id}: a knee this far beside its foot is not possible`); }
    assert.ok(was['hips high'] > 80 && !(was['step long'] > 125), `${id}: a beginner’s mistake, not a split`);
    assert.ok(Math.abs(was['trunk forward']) < 40 && Math.abs(was['head turned']) < 80, id);
    assert.ok(depth(wrong) <= Math.max(0.02, depth(right) + 0.005), `${id}: ${(depth(wrong) * 100).toFixed(1)} cm into something, right ${(depth(right) * 100).toFixed(1)}`);
    const sleeves = handsInSleeves(wrong), before = handsInSleeves(right); for (const side of ['left', 'right']) assert.ok(sleeves[side] <= Math.max(1, before[side] + 0.3), `${id}: ${side} hand in the sleeve`);
  }
  const { right } = posed.get('low-hip'), into = structuredClone(right); into.arms.left.wrist = add(right.pelvis, [0, 0.15, 0]); assert.ok(depth(into) > 0.08, 'the check sees a hand in the belly');
});

test('both pictures of a pair have the same camera, light and size; none is larger than 12 KB, and all of them are up to date', () => {
  assert.deepEqual(problems(), []);
  for (const pair of pairs) {
    const [a, b] = shots(pair).map(({ pose, which, ...camera }) => camera); assert.deepEqual(a, b, pair.id);
    for (const which of ['right', 'wrong']) {
      const bytes = readFileSync(at(pictureFile(pair, which))); assert.ok(bytes.length < 12 * 1024, `${pair.id}: ${bytes.length}`);
      assert.equal(bytes.toString('latin1', 8, 16), 'WEBPVP8X'); assert.deepEqual([bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1], [LOOK.width, LOOK.height]);
    }
  }
  const files = readdirSync(at('assets/mistakes/')).sort(); assert.deepEqual(files, pairs.flatMap((pair) => ['right', 'wrong'].map((which) => pictureFile(pair, which).split('/').pop())).sort(), 'no picture is left over');
  assert.ok(existsSync(at('scripts/mistake-figure.mjs')));
});
