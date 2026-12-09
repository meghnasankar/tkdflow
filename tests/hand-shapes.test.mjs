/* A held technique shows the hand its name says: knife-hand, spear-hand, ridge-hand, palm and pushing techniques with an
   open hand, punches and fist strikes with a closed fist. Only the technique's own hand or hands are checked (a
   palm-assisted block blocks with a fist and supports with the palm). Pyongwon's tongmilgi ("bring both open hands
   together") used to push with one open hand and one fist. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = (raw.forms ?? raw).filter(f => f.id !== 'taegeuk-1');
const opens = t => /knifehand|spearhand|ridgehand|^palm-(?!assisted)|swallow|tongmilgi|rock-pushing|target-grab/.test(t) && !/punch|fist|hammer/.test(t);
const fists = t => /punch|backfist|hammerfist|uppercut/.test(t) && !/knifehand|palm|ridgehand|spear/.test(t);

test('a held technique shows the hand its name says (open or fist)', () => {
  let hands = 0;
  for (const f of forms) {
    const m = createFormMotion(json(`data/lessons/${f.id}.json`));
    m.referencePlans.forEach((plan, i) => {
      const p = m.poseAtTime(m.CHAPTERS[i].at);
      for (const a of plan.actions || []) {
        const want = opens(a.type) ? 'open' : fists(a.type) && a.handShape !== 'open' ? 'fist' : null;
        if (!want) continue;
        for (const side of a.side === 'both' ? ['left', 'right'] : [a.side]) {
          const open = (p.arms[side]?.open ?? 0) >= .5;
          assert.equal(open ? 'open' : 'fist', want, `${f.id} pose ${i + 1} (${a.type}) ${side} hand`);
          hands++;
        }
      }
    });
  }
  assert.ok(hands > 300, `hands checked: ${hands}`);
});
