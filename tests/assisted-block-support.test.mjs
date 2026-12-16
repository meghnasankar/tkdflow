/* The palm-supported block (Sipjin) is supported by the other hand's open palm ("support it with your palm"). The palm sits
   at the inside of the blocking arm's elbow, 8 to 14 cm from the joint at the posed skeleton the lesson pages draw. This
   pins where it is today, not where it belongs: on the drawn meshes a third of the palm lies in the blocking sleeve, and
   the DTaF book puts the palm against the outer side of the blocking wrist (EMA's curriculum: at the elbow; a separate
   change). Until 9 December every assisted block was supported by an open palm here; the assisted blocks are now
   supported by a fist: tests/assisted-support.test.mjs. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {add, sub} from '../js/animation/motion-math.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = (raw.forms ?? raw).filter(f => f.id !== 'taegeuk-1');
const len = a => Math.hypot(...a), unit = a => a.map(v => v / len(a));

test('the palm-supported block’s palm sits at the blocking arm’s elbow', () => {
  let blocks = 0;
  for (const f of forms) {
    const m = createFormMotion(json(`data/lessons/${f.id}.json`));
    m.referencePlans.forEach((plan, i) => {
      const a = (plan.actions || []).find(x => x.type === 'palm-assisted-outside-block');
      if (!a) return;
      const p = m.poseAtTime(m.CHAPTERS[i].at), support = p.arms[a.side === 'left' ? 'right' : 'left'];
      const hand = add(support.wrist, unit(sub(support.wrist, support.elbow)).map(v => v * .07)), d = len(sub(hand, p.arms[a.side].elbow));
      assert.ok(d < .14 && d > .08, `${f.id} pose ${i + 1}: the supporting palm is ${(d * 100).toFixed(0)} cm from the blocking elbow`);
      blocks++;
    });
  }
  assert.equal(blocks, 3, `palm-supported blocks checked: ${blocks}`);
});
