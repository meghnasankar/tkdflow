/* A held technique shows the hand its name says: knife-hand, spear-hand, ridge-hand, palm and pushing techniques with an
   open hand, punches and fist strikes with a closed fist. Only the technique's own hand or hands are checked (a
   palm-supported block blocks with a fist and supports with the palm; the supporting hands are checked below).
   Pyongwon's tongmilgi ("bring both open hands together") used to push with one open hand and one fist. */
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

/* The supporting hand of an assisted block (Kukkiwon geodeureo makgi, ITF double forearm block, ATA double block) and of
   Sipjin's assisted backfist (the Danish federation's book calls it "the assisting fist") is a fist; only the
   palm-supported block (sonbadak geodeureo makgi) supports with the open palm. All of them used to support with an open
   palm. Where each fist sits and which way it faces: tests/assisted-support.test.mjs. Other moves marked "assisted" in the
   lesson data keep their open hand on purpose: Taegeuk Sa Jang's spear-hands press the other palm under the elbow, and
   Taegeuk O Jang's elbow strikes drive into it. Taegeuk Chil Jang's assisted moves are drawn without a supporting hand so
   far. */
const SUPPORT = {'assisted-block': 'fist', 'assisted-inside-block': 'fist', 'assisted-high-side-block': 'fist', 'assisted-backfist': 'fist', 'palm-assisted-outside-block': 'palm'};

test('an assisted block or backfist is supported by a fist, the palm-supported block by the open palm', () => {
  const seen = {};
  for (const f of forms) {
    const m = createFormMotion(json(`data/lessons/${f.id}.json`));
    m.referencePlans.forEach((plan, i) => {
      const p = m.poseAtTime(m.CHAPTERS[i].at);
      for (const a of plan.actions || []) {
        const want = SUPPORT[a.type];
        if (!want) continue;
        const o = a.side === 'left' ? 'right' : 'left', hand = p.arms[o], open = (hand?.open ?? 0) >= .5;
        assert.equal(open ? hand.shape : 'fist', want, `${f.id} pose ${i + 1} (${a.side} ${a.type}) supporting ${o} hand`);
        seen[a.type] = (seen[a.type] ?? 0) + 1;
      }
    });
  }
  assert.deepEqual(seen, {'assisted-block': 9, 'assisted-inside-block': 1, 'assisted-high-side-block': 2, 'assisted-backfist': 1, 'palm-assisted-outside-block': 3});
});
