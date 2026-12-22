/* A stepped stance never ends with its feet crossed: the left foot stays on the body's left of the right foot. A stance kept
   in place through an about-face used to keep its feet, which left the front foot on the wrong side and the legs crossed
   (Pyongwon pose 5, Taegeuk Pal Jang poses 11 and 13: 20 cm; Yul-Gok poses 16 to 18: 10 cm). Cross, closed and crane
   stances are left out: their feet are together or crossed by design. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {rotY, sub} from '../js/animation/motion-math.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = (raw.forms ?? raw).filter(f => f.id !== 'taegeuk-1');

test('no held stance has its feet crossed (the left foot on the body’s right)', () => {
  let stances = 0;
  for (const f of forms) {
    const m = createFormMotion(json(`data/lessons/${f.id}.json`));
    m.referencePlans.forEach((plan, i) => {
      const a = plan.after;
      if (!a?.feet || ['cross', 'closed', 'crane'].includes(a.stance)) return;
      const side = rotY(sub(a.feet.left.pos, a.feet.right.pos), -(a.facing ?? a.yaw))[0];   // across the way the stance faces (the hips may be half turned from it)
      assert.ok(side > -.02, `${f.id} pose ${i + 1} (${a.stance} stance): the left foot is ${(-side * 100).toFixed(0)} cm to the right of the right foot`);
      stances++;
    });
  }
  assert.ok(stances > 600, `stances checked: ${stances}`);
});
