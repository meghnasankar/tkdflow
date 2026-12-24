/* How the arms get ready, where an official text says it. The end of a move doesn't show any of this:
   - before an opening block the arms cross with the arm on the side of the moving foot outside (Korean competition rules 2026, p. 57; German poomsae cards 2025, p. 4),
     and for a knifehand or ridgehand block it is the open hands that cross (Korean rules, p. 43);
   - before both elbows strike to the sides, the arm on the side the performer goes to is the lower one (German cards, pp. 21 and 23; the Korean rules, p. 60, only say
     that the hands cross and must not change places);
   - Taegeuk 6's twisting block begins with crossed arms (Korean rules, p. 50);
   - a scissor block begins as the two single blocks do (Korean rules, p. 51): the fist that blocks outward about one fist below the other elbow, palm up, and not at the
     height of the hip bone (p. 41; the guidelines of World Taekwondo, p. 19, have it near the elbow), the other fist at the opposite shoulder;
   - a fork punch begins with both fists at one hip (Korean rules, p. 63);
   - Sipjin's low cross block begins with the open hands crossed at the hip, not from both sides, and the crossed hands don't change places (Korean rules, p. 63);
   - in Taebaek the wrist turns the attack aside, the hand turns over and takes hold (Korean rules, p. 59; Danish book of 1999, photos 6-1, 7-1, 8-1).
   Sipjin 30 still opens the arms a second time, where the texts only close the hands: the recorded voice says to spread the forearms. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motions, json} from './helpers/detailed-avatar.mjs';
import {facing} from './helpers/drawn-hand.mjs';
import {add, norm, scale, sub, rotY} from '../js/animation/motion-math.js';

/** Every moment of the way into a pose: the share of the way, the pose, and both wrists as the chest sees them (x to the performer's left, y up from the hips, z ahead). */
function way(id, n) {
  const m = motions[id], c = m.CHAPTERS[n - 1], out = [];
  for (let k = 0; k <= 120; k++) {
    const p = m.poseAtTime(c.start + (c.at - c.start) * k / 120), own = v => rotY(sub(v, p.pelvis), -p.chestYaw);
    out.push({share: k / 120, p, left: own(p.arms.left.wrist), right: own(p.arms.right.wrist)});
  }
  return out;
}
/** The moment between the two halves of a move, when the hands are wound up: they hardly move there. */
function ready(moments) {
  const speed = k => ['left', 'right'].reduce((n, side) => n + Math.hypot(...sub(moments[k + 1][side], moments[k - 1][side])), 0);
  let best = 36; for (let k = 36; k <= 78; k++) if (speed(k) < speed(best)) best = k;   // (30 to 65 % of the way)
  return moments[best];
}
const plans = function* () { for (const [id, m] of Object.entries(motions)) for (const [i, plan] of (m.referencePlans || []).entries()) for (const a of plan.actions || []) yield {id, n: i + 1, a, key: `${id} ${i + 1}`}; };

/* Written down pose by pose from the texts, apart from the rule in js/animation/techniques.js. */
const OUTSIDE = {
  'taegeuk-6 18': 'left', 'taegeuk-7 19': 'left', 'taegeuk-7 23': 'right', 'koryo 24': 'right', 'koryo 27': 'left', 'keumgang 2': 'left', 'keumgang 13': 'left', 'keumgang 14': 'left', 'keumgang 23': 'right', 'keumgang 24': 'right',
  'taebaek 2': 'left', 'taebaek 6': 'right', 'pyongwon 2': 'left', 'pyongwon 15': 'right', 'pyongwon 28': 'left', 'sipjin 8': 'right', 'sipjin 17': 'left', 'sipjin 28': 'left', 'sipjin 29': 'left', 'sipjin 30': 'left',
};
test('before an opening block the arm on the side of the moving foot is outside', () => {
  const seen = [];
  for (const {id, n, a, key} of plans()) {
    if (!(/opening-(mountain-)?block$/.test(a.type) || a.mode === 'opening')) continue; seen.push(key);
    const at = ready(way(id, n)), out = OUTSIDE[key], ins = out === 'left' ? 'right' : 'left';
    assert.ok(out, `${key}: ${a.type} is new, look up which arm is outside`);
    assert.ok(Math.abs(at.left[0] - at.right[0]) < .2 && at[out][2] - at[ins][2] > .08, `${key}: the ${out} wrist is ${((at[out][2] - at[ins][2]) * 100).toFixed(0)} cm farther out than the ${ins} one`);
  }
  assert.deepEqual(seen.sort(), Object.keys(OUTSIDE).sort());
});

/* The arm that blocks outward in each scissor block. */
const SCISSORS = {'taegeuk-7 15': 'left', 'taegeuk-7 16': 'right', 'taegeuk-7 17': 'right', 'taegeuk-7 18': 'left', 'taebaek 36': 'right', 'taebaek 40': 'left'};
test('a scissor block begins as an outward block and a low block do', () => {
  const seen = [];
  for (const {id, n, a, key} of plans()) {
    if (a.type !== 'scissor-block') continue; seen.push(key);
    const {p} = ready(way(id, n)), side = SCISSORS[key], other = side === 'left' ? 'right' : 'left', fist = arm => add(arm.wrist, scale(norm(sub(arm.wrist, arm.elbow)), .09));
    const out = fist(p.arms[side]), low = fist(p.arms[other]), below = p.arms[other].elbow[1] - out[1], palm = facing(p, side).palm;
    assert.ok(below > .05 && below < .15, `${key}: the fist that blocks outward starts ${(below * 100).toFixed(0)} cm below the other elbow`);
    assert.ok(Math.hypot(...sub(out, p.arms[other].elbow)) < .22, `${key}: it is near that elbow`);
    assert.ok(palm[1] > .7, `${key}: its palm looks up (${palm.map(v => v.toFixed(2))})`);
    assert.ok(Math.hypot(...sub(low, p.arms[side].shoulder)) < .25, `${key}: the other fist is at the opposite shoulder`);
  }
  assert.deepEqual(seen.sort(), Object.keys(SCISSORS).sort());
});

test('before a knifehand or ridgehand opening block it is the open hands that cross', () => {
  const seen = [];
  for (const {id, n, a, key} of plans()) {
    if (!/^(knifehand-low|ridgehand)-opening-block$/.test(a.type)) continue; seen.push(key);
    const {p} = ready(way(id, n));
    for (const side of ['left', 'right']) assert.ok(p.arms[side].open > .9, `${key}: the ${side} hand is ${(p.arms[side].open * 100).toFixed(0)} % open where the arms cross`);
  }
  assert.deepEqual(seen.sort(), ['pyongwon 2', 'sipjin 28', 'sipjin 29', 'taebaek 2', 'taebaek 6']);
});

test('before both elbows strike to the sides, the arm on the side the performer goes to is the lower one', () => {
  const LOWER = {'pyongwon 14': 'right', 'pyongwon 27': 'left', 'sipjin 11': 'right', 'sipjin 20': 'left'}, seen = [];
  for (const {id, n, a, key} of plans()) {
    if (a.type !== 'double-side-elbow') continue; seen.push(key);
    const at = ready(way(id, n)), low = LOWER[key], up = low === 'left' ? 'right' : 'left', gap = at[up][1] - at[low][1];
    assert.ok(gap > .08, `${key}: the ${low} wrist is ${(gap * 100).toFixed(0)} cm lower`);
  }
  assert.deepEqual(seen.sort(), Object.keys(LOWER).sort());
});

test('Taegeuk 6’s twisting blocks begin with crossed arms', () => {
  for (const n of [8, 19]) { const at = ready(way('taegeuk-6', n)), past = at.right[0] - at.left[0]; assert.ok(past > .1, `pose ${n}: the wrists are ${(past * 100).toFixed(0)} cm past each other`); }
});

test('a fork punch begins with both fists at one hip', () => {
  const seen = [];
  for (const {id, n, a, key} of plans()) {
    if (a.type !== 'fork-punch') continue; seen.push(key);
    const {left, right} = ready(way(id, n)), at = [left, right].map(v => v.map(x => (x * 100).toFixed(0)).join(', ')).join(' and ');
    assert.ok(left[0] * right[0] > 0 && Math.max(left[1], right[1]) < .25 && Math.hypot(...sub(left, right)) < .32, `${key}: the fists are at ${at} cm`);
  }
  assert.deepEqual(seen, ['sipjin 35', 'sipjin 38', 'sipjin 45', 'sipjin 46']);
});

/** Where the two forearms and hands cross, seen from above: how much higher the right one is there (null: they don't cross). */
function crossed({p, left, right}) {
  const line = (side, wrist) => { const e = rotY(sub(p.arms[side].elbow, p.pelvis), -p.chestYaw), d = sub(wrist, e), k = 1 + .15 / Math.hypot(...d); return [e, d.map(x => x * k)]; };   // (from the elbow to the fingertips)
  const [e, a] = line('left', left), [f, b] = line('right', right), r = sub(f, e), den = a[0] * b[2] - a[2] * b[0], u = (r[0] * b[2] - r[2] * b[0]) / den, v = (r[0] * a[2] - r[2] * a[0]) / den;
  return u > 0 && u < 1 && v > 0 && v < 1 ? f[1] + b[1] * v - e[1] - a[1] * u : null;
}
test('Sipjin’s low cross block begins with the hands crossed at one hip, and they stay crossed the same way', () => {
  const seen = [...plans()].filter(x => x.a.type === 'knifehand-cross-low-block').map(x => x.key); assert.deepEqual(seen, ['sipjin 43']);
  const all = way('sipjin', 43), {left, right, share} = ready(all), at = [left, right].map(v => v.map(x => (x * 100).toFixed(0)).join(', ')).join(' and ');
  assert.ok(left[0] < -.1 && right[0] < -.1 && Math.max(left[1], right[1]) < .25, `both wrists are at the right hip (${at} cm)`);
  for (const m of all) if (m.share >= share) { const over = crossed(m); assert.ok(over !== null && over > .05, `at ${(m.share * 100).toFixed(0)} % the left arm is ${over === null ? 'not crossed with' : 'not under'} the right one`); }
});

test('Taebaek 11, 13 and 15: the wrist turns the attack aside, then the open hand turns over and takes hold', () => {
  const notes = json('data/lessons/taebaek.json').sequence, cues = json('data/narration/taebaek.json').cues;
  for (const [n, side, step] of [[11, 'right', 6], [13, 'left', 7], [15, 'right', 8]]) {
    const s = side === 'left' ? 1 : -1, all = way('taebaek', n), out = m => s * m[side][0], held = all.at(-1), turned = ready(all);
    assert.ok(out(turned) < 0 && turned[side][2] < held[side][2] - .1, `pose ${n}: the hand comes round close before the chest, past the middle`);
    assert.ok(out(held) > .1 && held[side][2] > .35, `pose ${n}: it ends in front of its own shoulder`);
    const open = held.p.arms[side].open; assert.ok(open > .4 && open < .8, `pose ${n}: the fingers are half closed round the wrist (${open})`);
    assert.match(motions.taebaek.POSES[n - 1].name, /knifehand turnover grab/i);
    assert.equal(cues[n - 1].text.includes(`Press the attack away with your ${side} palm.`), true, 'the spoken line the note has to agree with');
    const [turns, pulls] = notes.find(e => e.n === step).notes; assert.match(turns, new RegExp(`${side} wrist.*palm presses the attack away.*takes hold`)); assert.match(pulls, new RegExp(`${side} hip`));
  }
});
