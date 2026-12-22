/* Details that the sources settle and that nothing else holds in place:
   - a stance that a pose's note or its spoken line names is the one drawn;
   - the arrow beside each move points the way the performer faces, diagonals too (Do-San's and Yul-Gok's pointed the wrong way);
   - the open hand under a thrusting spear hand touches the sleeve and isn't in it;
   - feet that close stand side by side, touching;
   - in a bending ready stance the standing foot is turned with the body, 75° out to its own side;
   - Taegeuk 7's covered fist rises only after the feet have closed;
   - Koryo's low target strike comes down in one large circle, with the feet already together (KTA rules 2026, Koryo). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motions, forms, json, apply, av, posed, weightsOf, meshes} from './helpers/detailed-avatar.mjs';
import {sub, rotY} from '../js/animation/motion-math.js';

const each = function* () { for (const {id} of forms) for (let i = 1; i < motions[id].referencePlans.length; i++) { const m = motions[id], plan = m.referencePlans[i]; if (!plan.returning) yield {id, i, m, plan, before: m.referencePlans[i - 1], where: `${id} pose ${i + 1}`, held: () => m.poseAtTime(m.CHAPTERS[i].at)}; } };
const NAMED = /\b(front|walking|back|horse|cat|cross|closed|crane|bending ready|fixed|low|parallel|rear foot|L)[- ]stances?\b/gi;
const DRAWN = {'bending ready': 'crane', 'rear foot': 'rear-foot', l: 'back'}, drawn = plan => String(plan.entry?.stance ?? plan.after.stance ?? '').replace('wide-', '');

test('a stance named in a note or a spoken line is the one drawn, or the one the move leaves', () => {
  const said = {note: 0, voice: 0}, voices = Object.fromEntries(forms.map(f => [f.id, json(`data/narration/${f.id}.json`).cues]));
  for (const {id, i, m, plan, before, where} of each()) for (const [kind, text] of [['note', m.POSES[i].desc], ['voice', voices[id][i].text]]) {
    const names = [...text.matchAll(NAMED)].map(x => x[1].toLowerCase()).map(n => DRAWN[n] ?? n); if (!names.length) continue; said[kind]++;
    assert.ok(names.includes(drawn(plan)), `${where}: the ${kind} says “${text}”, a ${drawn(plan)} stance is drawn`);
    for (const n of names) assert.ok(n === drawn(plan) || n === drawn(before), `${where}: the ${kind} says “${text}”, drawn is a ${drawn(plan)} stance after a ${drawn(before)} one`);
  }
  assert.ok(said.note > 550 && said.voice > 400, JSON.stringify(said));
});

test('the arrow beside each move points the way the performer faces', () => {
  const ARROWS = {'↑': 0, '↖': 45, '←': 90, '↙': 135, '↓': 180, '↘': 225, '→': 270, '↗': 315}, used = new Set();
  for (const {id, i, m, plan, where} of each()) {
    if (id === 'taegeuk-1') continue;   // (its arrows are written by hand: the way of each line)
    const arrow = m.POSES[i].dir, off = Math.abs((((plan.after.facing ?? plan.after.yaw) - ARROWS[arrow]) % 360 + 540) % 360 - 180); used.add(arrow);
    assert.ok(off <= 22.5, `${where}: ${arrow}, ${off.toFixed(0)}° from the way she faces`);
  }
  assert.equal(used.size, 8);
});

/* How near the drawn hand (its skin beyond the wrist) comes to the cloth of the other sleeve, and how deep it is in it: how much nearer
   the arm's own bones it is than the cloth beside it. */
const PART = S => new RegExp(`^(hand|index|middle|ring|pinky|thumb)\\d?\\.${S}$`), share = (name, v, re) => Object.entries(weightsOf(name, v)).reduce((n, [b, x]) => n + (re.test(b) ? x : 0), 0);
const some = (name, re, step) => { const out = []; for (let v = 0; v < meshes[name].geometry.attributes.position.count; v += step) if (share(name, v, re) > .6) out.push(v); return out; };
const HANDS = {L: some('skin', PART('L'), 2), R: some('skin', PART('R'), 2)}, SLEEVES = {L: some('cloth', /^(upper|fore)\.L$/, 1), R: some('cloth', /^(upper|fore)\.R$/, 1)};
const toLine = (q, a, b) => { const d = sub(b, a), u = Math.max(0, Math.min(1, sub(q, a).reduce((n, v, k) => n + v * d[k], 0) / d.reduce((n, v) => n + v * v, 0))); return Math.hypot(...q.map((v, k) => v - a[k] - u * d[k])); };
function handToSleeve(p, side) {
  apply(p); av.root.updateMatrixWorld(true); const S = side === 'left' ? 'L' : 'R', a = p.arms[side === 'left' ? 'right' : 'left'], bones = q => Math.min(toLine(q, a.shoulder, a.elbow), toLine(q, a.elbow, a.wrist));
  const at = (name, i) => { const v = posed(name, i); return [v.x, v.y - (apply.lift || 0), v.z]; }, cloth = SLEEVES[S === 'L' ? 'R' : 'L'].map(i => at('cloth', i)); let gap = 9, deep = 0;
  for (const v of HANDS[S]) { const h = at('skin', v); let near = 9, c = null; for (const q of cloth) { const d = Math.hypot(h[0] - q[0], h[1] - q[1], h[2] - q[2]); if (d < near) { near = d; c = q; } } gap = Math.min(gap, near); deep = Math.max(deep, bones(c) - bones(h)); }
  return {gap, deep};
}
test('the open hand under a thrusting spear hand touches the sleeve, and isn’t in it', () => {
  let seen = 0, control = 0;
  for (const {plan, where, held} of each()) {
    const a = plan.actions.find(x => x.type === 'spearhand' && x.orientation !== 'palm-down'); if (!a) continue; seen++;
    const p = held(), o = a.side === 'left' ? 'right' : 'left', {gap, deep} = handToSleeve(p, o); assert.ok(gap < .015, `${where}: the hand is ${(gap * 100).toFixed(1)} cm below the sleeve`); assert.ok(deep < .012, `${where}: the hand is ${(deep * 100).toFixed(1)} cm in the sleeve`);
    // Negative controls: the hand 4 cm lower, and 4 cm higher as it was.
    const moved = y => handToSleeve({...p, arms: {...p.arms, [o]: {...p.arms[o], elbow: p.arms[o].elbow.map((v, k) => v + (k === 1 ? y : 0)), wrist: p.arms[o].wrist.map((v, k) => v + (k === 1 ? y : 0))}}}, o); if (moved(-.04).gap >= .015 && moved(.04).deep >= .012) control++;
  }
  assert.ok(seen >= 9, `${seen} spear hands`); assert.equal(control, seen, 'the measure sees a hand 4 cm off, either way');
});

test('feet that close stand side by side, and touch', () => {
  let seen = 0;
  for (const {plan, where, held} of each()) { if (drawn(plan) !== 'closed') continue; seen++; const {left, right} = held().legs, d = rotY(sub(left.ankle, right.ankle), -left.yaw); assert.ok(Math.abs(left.yaw - right.yaw) < .5 && Math.abs(d[2]) < .005 && Math.abs(d[0] - .06) < .005, `${where}: ${d.map(v => (v * 100).toFixed(1)).join(', ')} cm apart, turned ${(left.yaw - right.yaw).toFixed(1)}°`); }
  assert.ok(seen >= 5, `${seen} closed stances`);
});

test('in a bending ready stance the standing foot is turned with the body, 75° out to its own side', () => {
  let seen = 0, stayed = 0;
  for (const {plan, before, where, held} of each()) {
    const a = plan.actions.find(x => x.type === 'bending-ready'); if (!a) continue; seen++;
    const o = a.side === 'left' ? 'right' : 'left', out = yaw => ((((yaw - plan.after.facing) * (o === 'left' ? 1 : -1)) % 360) + 540) % 360 - 180, turned = out(held().legs[o].yaw);
    assert.ok(Math.abs(turned - 75) < 3, `${where}: the standing foot is turned ${turned.toFixed(0)}° out`);
    if (Math.abs(out(before.after.feet[o].yaw) - 75) >= 3) stayed++;   // (a foot left as it stood before the move, as Yul-Gok's was after a half turn)
  }
  assert.ok(seen >= 4 && stayed >= 3, `${seen} bending ready stances, ${stayed} of them wrong with the foot left as it stood`);
});

/* A movement's moments, 60 a second: how far on it is (0 to 1), how far the feet still have to go, and the wrists from the hips. */
function track(m, i) { const c = m.CHAPTERS[i], end = m.poseAtTime(c.at), out = []; for (let k = 0, n = Math.round((c.at - c.start) * 60); k <= n; k++) { const p = m.poseAtTime(c.start + (c.at - c.start) * k / n); out.push({u: k / n, open: ['left', 'right'].map(s => p.arms[s].open), feet: Math.max(...['left', 'right'].map(s => Math.hypot(...sub(p.legs[s].ankle, end.legs[s].ankle)))), hands: ['left', 'right'].map(s => rotY(sub(p.arms[s].wrist, p.pelvis), -(p.chestYaw ?? p.yaw)))}); } return out; }

test('Taegeuk 7’s covered fist rises only after the feet have closed', () => {
  const m = motions['taegeuk-7'], i = m.referencePlans.findIndex(p => p.actions.some(a => a.type === 'covered-ready')); assert.ok(i > 0, 'the covered fist is there');
  const way = track(m, i), closed = way.find(x => x.feet < .01).u, low = way.reduce((a, b) => b.hands[0][1] + b.hands[1][1] < a.hands[0][1] + a.hands[1][1] ? b : a).u; assert.ok(closed < low, `the feet are together at ${closed.toFixed(2)}, the hands start up at ${low.toFixed(2)}`);
});

test('Koryo’s low target strike: feet together first, then both hands from above the head out to the sides and down', () => {
  const m = motions.koryo, i = m.referencePlans.findIndex(p => p.actions.some(a => a.type === 'target-hammerfist' && a.level === 'low')); assert.ok(i > 0, 'the strike is there');
  const way = track(m, i), closed = way.find(x => x.feet < .01).u, top = way.reduce((a, b) => b.hands[0][1] + b.hands[1][1] > a.hands[0][1] + a.hands[1][1] ? b : a), down = way.filter(x => x.u > top.u), wide = down.reduce((a, b) => b.hands[0][0] - b.hands[1][0] > a.hands[0][0] - a.hands[1][0] ? b : a);
  assert.ok(top.hands.every(h => h[1] > .75), 'the hands go up above the head'); assert.ok(closed <= down.find(x => x.hands[0][1] < top.hands[0][1] - .05).u, `the feet are together at ${closed.toFixed(2)}`);
  assert.ok(wide.hands[0][0] > .45 && wide.hands[1][0] < -.45, `at their widest the wrists are ${wide.hands.map(h => h[0].toFixed(2)).join(' and ')} m out`);
  assert.ok(wide.open.every(o => o > .9) && Math.min(...way.at(-1).open) < .1, `both hands are open on the way round, and one closes to strike: ${wide.open.map(o => o.toFixed(2)).join(', ')}`);
});
