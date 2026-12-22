/* Footwork and pace the sources spell out, checked on the movement itself: a foot that is moved across first and a turn that finishes on
   both feet (Do-San 3 and 11, Joong-Gun 13), and the ITF movements that are done as one (fast, continuous, connecting).
   Sources: dotaekwondo.net's pages for each pattern, which carry the Encyclopedia's text. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {sub} from '../js/animation/motion-math.js';

const data = id => JSON.parse(readFileSync(new URL(`../data/lessons/${id}.json`, import.meta.url), 'utf8'));
const turned = (a, b) => Math.abs(((b - a) % 360 + 540) % 360 - 180), DOWN = .085;   // (an ankle stands 7 cm over its sole)

/* When the foot that moves across is down again (0 to 1 of the movement), and how much of the body's turn is done by then. */
function landing(form, n) {
  const m = createFormMotion(form), plan = m.referencePlans.find(p => p.entry?.n === n), foot = plan.entry.footwork?.find(f => f.action === 'step-across')?.foot ?? plan.moving;
  const at = u => m.poseAtTime(plan.start + u * (plan.at - plan.start)), a = at(0), b = at(1); let lifted = false, down = 1;
  for (let u = 0; u <= 1; u += .01) { const y = at(u).legs[foot].ankle[1]; if (y > .12) lifted = true; else if (lifted && y < DOWN) { down = u; break; } }
  return {foot, down, share: turned(a.yaw, at(down).yaw) / turned(a.yaw, b.yaw), way: Math.hypot(...sub(at(down).legs[foot].ankle, a.legs[foot].ankle)), at};
}

test('Do-San 3 and 11 and Joong-Gun 13: the foot is moved across and set down, and the turn finishes on the balls of both feet', () => {
  for (const [id, n] of [['do-san', 3], ['do-san', 11], ['joong-gun', 13]]) {
    const {foot, down, share, way, at} = landing(data(id), n);
    assert.ok(way > .5, `${id} ${n}: the ${foot} foot moves ${(way * 100).toFixed(0)} cm`);
    assert.ok(down < .52 && share < .68, `${id} ${n}: the ${foot} foot is down at ${down.toFixed(2)}, with ${(share * 100).toFixed(0)}% of the turn done`);
    for (let u = down; u <= 1; u += .02) for (const s of ['left', 'right']) assert.ok(at(u).legs[s].ankle[1] < DOWN, `${id} ${n}: the ${s} foot stays down to the end (${u.toFixed(2)})`);
    const step = sub(at(1).legs[foot].ankle, at(down).legs[foot].ankle); assert.ok(Math.hypot(step[0], step[2]) < .16, `${id} ${n}: it only turns on its ball from there`);
  }
  const form = data('do-san'); for (const e of form.sequence) if (e.n === 3) delete e.footwork;
  const one = landing(form, 3); assert.ok(one.down > .65 && one.share > .9, `without the described footwork it lands at ${one.down.toFixed(2)}, the turn over (negative control)`);
});

test('ITF movements done as one say so, first and second of the pair, in the words of their pace, and no others do', () => {
  const PAIRS = {
    'dan-gun': [[13, 14, 'Continuous']], 'do-san': [[15, 16, 'Fast'], [19, 20, 'Fast']], 'won-hyo': [],
    'yul-gok': [[2, 3, 'Fast'], [5, 6, 'Fast'], [9, 10, 'Fast'], [13, 14, 'Fast'], [16, 17, 'Connecting'], [19, 20, 'Connecting']], 'joong-gun': [[15, 16, 'Fast'], [18, 19, 'Fast']], 'chon-ji': [],
  };
  for (const [id, pairs] of Object.entries(PAIRS)) {
    const m = createFormMotion(data(id)), notes = n => m.POSES.filter(p => p.official?.includes(n)).map(p => p.desc).join(' ');
    for (const [first, second, word] of pairs) {
      assert.match(notes(first), new RegExp(`${word}\\b.*next movement\\.`), `${id} ${first}`);
      assert.match(notes(second), new RegExp(`${word}\\b.*movement before\\.`), `${id} ${second}`);
    }
    const marked = m.POSES.filter(p => /joined to|straight after|no pause|one motion with/.test(p.desc)).flatMap(p => p.official);
    assert.deepEqual([...new Set(marked)].sort((a, b) => a - b), pairs.flatMap(p => p.slice(0, 2)), `${id}: no other movement claims it`);
  }
});
