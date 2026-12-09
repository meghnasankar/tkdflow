/* At a held pose a fist may touch the other arm or the head, but never sits inside it. Measured with the capsules the
   referee practice uses round the drawn dobok (js/referee/fighter.js), where touching sleeves overlap by up to about 7 cm.
   Two fists were found inside the other arm on 9 December: the high assisted blocks' supporting hand (11.6 cm) and
   Won-Hyo's fist held in front of the opposite shoulder (8.4 cm). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {bodyCapsules, segmentGap} from '../js/referee/fighter.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = (raw.forms ?? raw).filter(f => f.id !== 'taegeuk-1');
const DEPTH = .08;

test('no held fist sits inside the other arm or the head', () => {
  let checks = 0;
  for (const f of forms) {
    const m = createFormMotion(json(`data/lessons/${f.id}.json`));
    m.CHAPTERS.forEach((c, i) => {
      const all = bodyCapsules(m.poseAtTime(c.at ?? c.start));
      for (const [k, o] of [['L', 'R'], ['R', 'L']]) {
        const fist = all.find(x => x.name === 'fist.' + k);
        for (const y of all.filter(x => x.name === 'upper.' + o || x.name === 'head')) {
          const depth = -(segmentGap(fist.a, fist.b, y.a, y.b) - fist.r - y.r);
          assert.ok(depth < DEPTH, `${f.id} pose ${i + 1} (${m.POSES[i].name}): fist.${k} is ${(depth * 100).toFixed(1)} cm into ${y.name}`);
          checks++;
        }
      }
    });
  }
  assert.ok(checks > 2000, `checks: ${checks}`);
});
