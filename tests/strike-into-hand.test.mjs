/* A strike into the open hand meets the hand, at the level of the posed skeleton (the poses the lesson pages draw):
   - a turning elbow strike drives the elbow up to chest height in front of the body, into the open hand waiting there
     (the elbow used to stop low at the belly, 23 cm from the hand reaching past it);
   - a target punch's fist reaches the open hand (Koryo's punches to the side used to end 62 cm from the target hand, the
     fist beside the far shoulder and the open hand in front of the chest). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {rotY, sub} from '../js/animation/motion-math.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = (raw.forms ?? raw).filter(f => f.id !== 'taegeuk-1');
const other = s => s === 'left' ? 'right' : 'left', len = a => Math.hypot(...a);

function strikes(match) {
  const out = [];
  for (const f of forms) {
    const m = createFormMotion(json(`data/lessons/${f.id}.json`));
    m.referencePlans.forEach((plan, i) => {
      const a = (plan.actions || []).find(match);
      if (a) out.push({id: f.id, pose: i + 1, side: a.side, p: m.poseAtTime(m.CHAPTERS[i].at)});
    });
  }
  return out;
}

test('a turning elbow strike lands in the open hand, at chest height in front of the body', () => {
  const all = strikes(a => a.type === 'elbow-strike' && a.mode !== 'rising');
  for (const {id, pose, side, p} of all) {
    const elbow = p.arms[side].elbow, hand = p.arms[other(side)].wrist, body = rotY(sub(elbow, p.pelvis), -(p.chestYaw ?? p.yaw));
    assert.ok(len(sub(elbow, hand)) < .12, `${id} pose ${pose}: the elbow is ${(len(sub(elbow, hand)) * 100).toFixed(0)} cm from the open hand`);
    assert.ok(body[1] > .40 && body[2] > .20, `${id} pose ${pose}: the elbow is at ${body[1].toFixed(2)} m up and ${body[2].toFixed(2)} m forward`);
  }
  assert.ok(all.length >= 15, `turning elbow strikes checked: ${all.length}`);
});

test('a target punch’s fist reaches the open hand, also when it punches to the side', () => {
  const all = strikes(a => a.type === 'target-punch');
  for (const {id, pose, side, p} of all) {
    const d = len(sub(p.arms[side].wrist, p.arms[other(side)].wrist));
    assert.ok(d < .08, `${id} pose ${pose}: the fist is ${(d * 100).toFixed(0)} cm from the open hand`);
  }
  assert.ok(all.length >= 2, `target punches checked: ${all.length}`);
});
