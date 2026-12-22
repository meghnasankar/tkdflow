/* The drawn feet (the detailed avatar's own mesh, posed with its real skin weights): the toes bend at the ball, no sole sinks into the
   floor, a front kick strikes with the ball of the foot, and in a turn the stepping foot stays on its own side of the standing one. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {av, apply, forms, motions, footVerts, posed, restPositions, poseTime} from './helpers/detailed-avatar.mjs';
import {sub, dot, norm, rotY} from '../js/animation/motion-math.js';

const SIDES = [['left', 'L'], ['right', 'R']], other = s => s === 'left' ? 'right' : 'left', RAISED = .15;
/* Each foot's skin by how far ahead of the ankle it is on the foot at rest: the ball (7 to 13.5 cm) and the toes beyond it. */
const rest = restPositions('skin'), parts = Object.fromEntries(SIDES.map(([, S]) => {
  const {ankle, flat} = av.toes.find(t => t.S === S), at = i => rest[i].clone().sub(ankle).applyQuaternion(flat).z;
  return [S, {ball: footVerts[S].filter(i => at(i) >= .07 && at(i) < .135), toes: footVerts[S].filter(i => at(i) >= .15), heel: footVerts[S].filter(i => at(i) < -.03)}];
}));
const heights = list => list.map(i => posed('skin', i).y), low = list => Math.min(...heights(list)), high = list => Math.max(...heights(list));
/* The same pose with stiff feet, as they were drawn before: the toes in line with the sole. */
function stiffen() { for (const t of av.toes) t.bone.quaternion.identity(); av.root.updateMatrixWorld(true); }
const onBall = l => (l.pitch || 0) > 3 && l.ankle[1] < RAISED;

test('a foot that rests on its ball has the ball and the flat toes on the floor, in every held stance; stiff toes would be in it (negative control)', () => {
  for (const [, S] of SIDES) assert.ok(parts[S].toes.length > 12 && parts[S].ball.length >= 8, `${parts[S].toes.length} toe and ${parts[S].ball.length} ball vertices`);
  let feet = 0, stiff = 0;
  for (const {id} of forms) motions[id].CHAPTERS.forEach((c, i) => {
    const m = motions[id], p = m.poseAtTime(poseTime(m, i)), raised = SIDES.filter(([side]) => onBall(p.legs[side]));
    if (!raised.length) return;
    apply(p);
    for (const [side, S] of raised) {
      const where = `${id} pose ${i + 1} ${side}`, mm = v => (v * 1000).toFixed(1) + ' mm'; feet++;
      assert.ok(Math.abs(low(parts[S].ball)) <= .004, `${where}: the ball is ${mm(low(parts[S].ball))} off the floor`);
      assert.ok(low(parts[S].toes) >= -.004 && low(parts[S].toes) <= .008, `${where}: the toes are ${mm(low(parts[S].toes))} off the floor`);
      assert.ok(high(parts[S].toes) <= .045, `${where}: the toes point up (${mm(high(parts[S].toes))})`);
    }
    stiffen(); for (const [, S] of raised) if (low(parts[S].toes) < -.01) stiff++;
  });
  assert.ok(feet >= 30, `${feet} feet on their balls`);
  assert.ok(stiff > feet * .8, `stiff toes go into the floor in ${stiff} of ${feet}`);
});

test('no sole goes into the floor at any moment of any lesson', () => {
  let looked = 0;
  for (const {id} of forms) {
    const m = motions[id];
    for (let t = .03; t < m.DURATION; t += 1 / 12) {
      const p = m.poseAtTime(t), near = SIDES.filter(([s]) => p.legs[s].ankle[1] < .3 && (p.legs[s].ankle[1] > .0702 || (p.legs[s].pitch || 0) > 0)); if (!near.length) continue;   // (flat feet: see foot-pitch and detailed-avatar)
      apply(p);
      for (const [s, S] of near) { looked++; const y = low(footVerts[S]); assert.ok(y >= -.005, `${id} pose ${m.indexAtTime(t) + 1} at ${t.toFixed(2)} s: the ${s} sole is ${(-y * 1000).toFixed(1)} mm in the floor`); }
    }
  }
  assert.ok(looked > 9000, `${looked} moments of a raised, landing or tipped foot`);
});

test('a front kick strikes with the ball of the foot, the toes pulled back; with stiff toes they would land first (negative control)', () => {
  let kicks = 0, stiff = 0, knees = 0, flexed = 0;
  for (const {id} of forms) motions[id].referencePlans?.forEach((plan, i) => {
    const type = plan.kick?.type; if (!/front-kick|knee-strike/.test(type)) return;
    const m = motions[id], p = m.poseAtTime(plan.at), side = plan.moving, S = side === 'left' ? 'L' : 'R', l = p.legs[side], way = norm(sub(l.ankle, l.hip)), where = `${id} pose ${i + 1} (${type})`;
    const reach = list => Math.max(...list.map(k => dot(sub(posed('skin', k).toArray(), l.ankle), way)));
    apply(p);
    if (type === 'knee-strike') { knees++; assert.ok(l.pitch > 0 && low(parts[S].toes) < l.ankle[1] - .05, `${where}: the foot hangs from the raised knee`); return; }
    kicks++;
    assert.ok(reach(parts[S].ball) > reach(parts[S].toes) + .003, `${where}: the ball leads the toes by ${((reach(parts[S].ball) - reach(parts[S].toes)) * 1000).toFixed(0)} mm`);
    // With the foot bent back toward the shin the heel lands almost with the ball, a push with the heel (two of Taegeuk 8's kicks were drawn so).
    assert.ok(reach(parts[S].ball) > reach(parts[S].heel) + .08, `${where}: the ball leads the heel by ${((reach(parts[S].ball) - reach(parts[S].heel)) * 100).toFixed(1)} cm`);
    stiffen(); if (reach(parts[S].toes) > reach(parts[S].ball)) stiff++;
    const up = l.pitch; l.pitch = Math.max(-90, up - 45); apply(p); if (reach(parts[S].ball) < reach(parts[S].heel) + .08) flexed++; l.pitch = up;   // (negative control)
  });
  assert.ok(kicks >= 60 && knees >= 2, `${kicks} front kicks, ${knees} knee strikes`);
  assert.ok(stiff > kicks * .9, `stiff toes land first in ${stiff} of ${kicks}`);
  assert.ok(flexed > kicks * .9, `a foot bent back 45° more is seen in ${flexed} of ${kicks}`);
});

/* How far the stepping foot is on its own side of the standing one, as the hips face (m; negative: across, on the other side). */
function ownSide(m, plan, side, t) { const p = m.poseAtTime(t), r = rotY(sub(p.legs[side].ankle, p.legs[other(side)].ankle), -p.yaw); return (side === 'left' ? 1 : -1) * r[0]; }
function leastOwnSide(m, plan) { let least = Infinity; for (let t = plan.start; t <= plan.at; t += 1 / 30) least = Math.min(least, ownSide(m, plan, plan.moving, t)); return least; }

test('in a turning step the foot is drawn in and the hips come round with it: it never swings across the front of the body', () => {
  let turns = 0, waited = 0;
  for (const {id} of forms) {
    const m = motions[id]; if (!m.referencePlans) continue;
    m.referencePlans.forEach((plan, i) => {
      if (!i || !plan.moving || plan.kick || plan.footStages || Math.abs(plan.hipTurn) < 45 || SIDES.some(([s]) => plan.before.feet[s].pos[1] > RAISED || plan.after.feet[s].pos[1] > RAISED) || plan.entry?.stance === 'cross') return;
      const ends = Math.min(ownSide(m, plan, plan.moving, plan.start), ownSide(m, plan, plan.moving, plan.at), 0), least = leastOwnSide(m, plan); turns++; if (plan.wait) waited++;
      assert.ok(least >= ends - .12, `${id} pose ${i + 1}: the ${plan.moving} foot swings ${(-least * 100).toFixed(0)} cm across`);
    });
  }
  assert.ok(turns > 60 && waited >= 15, `${turns} turning steps, ${waited} of them with the hips waiting`);
  // Turned evenly from the start of the step, the leg swung across (negative control).
  for (const [id, pose] of [['taebaek', 6], ['koryo', 24], ['taegeuk-3', 22]]) {
    const m = motions[id], plan = m.referencePlans[pose - 1], wait = plan.wait; plan.wait = 0;
    const least = leastOwnSide(m, plan); plan.wait = wait;
    assert.ok(least < -.25, `${id} pose ${pose}, turned evenly: ${(-least * 100).toFixed(0)} cm across`);
  }
});
