/* An assisted block is supported by the other hand (the narration: "supported by the other hand"): the supporting hand
   sits at the inside of the blocking arm's elbow, at the posed skeleton the lesson pages draw: near enough to touch it (it
   used to wait in front of the belly, 17 to 26 cm away), not inside it (the high blocks' hand was once 6 cm from the
   elbow joint, inside the sleeve). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {add, sub} from '../js/animation/motion-math.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = (raw.forms ?? raw).filter(f => f.id !== 'taegeuk-1');
const len = a => Math.hypot(...a), unit = a => a.map(v => v / len(a));

test('an assisted block’s supporting hand sits at the blocking arm’s elbow', () => {
  let blocks = 0;
  for (const f of forms) {
    const m = createFormMotion(json(`data/lessons/${f.id}.json`));
    m.referencePlans.forEach((plan, i) => {
      const a = (plan.actions || []).find(x => x.type === 'assisted-block' || x.type === 'palm-assisted-outside-block');
      if (!a) return;
      const p = m.poseAtTime(m.CHAPTERS[i].at), support = p.arms[a.side === 'left' ? 'right' : 'left'];
      const hand = add(support.wrist, unit(sub(support.wrist, support.elbow)).map(v => v * .07)), d = len(sub(hand, p.arms[a.side].elbow));
      assert.ok(d < .14 && d > .08, `${f.id} pose ${i + 1}: the supporting hand is ${(d * 100).toFixed(0)} cm from the blocking elbow`);
      blocks++;
    });
  }
  assert.ok(blocks >= 12, `assisted blocks checked: ${blocks}`);
});
