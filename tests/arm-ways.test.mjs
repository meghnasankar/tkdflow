/* The ways of the hands in the Kukkiwon and World Taekwondo forms, where an official text says it. The end of a move doesn't show any of this:
   - high block: the fist goes up before the elbow and stays within one fist of the trunk and the face (Korean competition rules 2026, p. 42);
   - middle outward block, also with the knife hand and with both hands: half way out the tip of the fist or of the fingers passes in a slight curve as
     high as the upper lip (the same, pp. 41 and 42);
   - punch with a step: the other arm is stretched out toward the target first (World Taekwondo's guidelines, pp. 23 and 24; Korean rules, p. 44);
   - backfist to the front: the striking arm passes inside the other one (Korean rules, pp. 44 and 47);
   - high punch: the elbow brushes the side of the body (Korean rules, p. 44; German poomsae cards 2025, p. 4);
   - elbow strike: the elbow ends on the middle line at the height of the jaw, the fist close to the body (guidelines, p. 30; Korean rules, p. 48; German cards, pp. 8 and 13);
   - spearhand thrust: the palm presses down while the fingertips go straight out over it (Korean rules, pp. 44 and 47; German cards, p. 7).
   What the texts take for granted is measured too: no hand goes into the sleeve of the other arm, and the arm that is drawn back stays at the side.
   The poses are written down one by one from the lessons, apart from the rules in js/animation/techniques.js. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {motions} from './helpers/detailed-avatar.mjs';
import {handsInSleeves} from './helpers/hand-in-sleeve.mjs';
import {add, norm, rotY, scale, sub} from '../js/animation/motion-math.js';
import {HAND_CLEAR, torsoRadius} from '../js/animation/torso.js';
import {narratedMotion} from '../js/animation/narrated-motion.js';

const FIST = .10, HALF = .05, LIP = .655, CHIN = .585;   // m: how wide a fist is, half of it, and where the figure's upper lip and chin are above the hips
const other = side => side === 'left' ? 'right' : 'left', cm = v => (v * 100).toFixed(0);

/** The way into a pose: both hands and elbows as the chest sees them, from the wind-up on (x toward the side that does the technique, y up from the hips, z ahead). */
function strike(id, n) {
  const m = motions[id], c = m.CHAPTERS[n - 1], plan = m.referencePlans[n - 1], last = plan.actions.at(-1), side = last.side === 'both' ? last.leadSide : last.side, s = side === 'left' ? 1 : -1, N = 200, all = [];
  for (let k = 0; k <= N; k++) {
    const p = m.poseAtTime(c.start + (c.at - c.start) * k / N), seen = yaw => v => { const [x, y, z] = rotY(sub(v, p.pelvis), -yaw); return [s * x, y, z]; };
    const arm = (a, own) => { const wrist = own(a.wrist), elbow = own(a.elbow), way = norm(sub(wrist, elbow)); return {wrist, elbow, way, fist: add(wrist, scale(way, .09)), tip: add(wrist, scale(way, a.open > .5 ? .17 : .10)), shoulder: own(a.shoulder)}; };
    const at = seen(p.chestYaw), line = seen(plan.after.facing);
    all.push({p, me: arm(p.arms[side], at), it: arm(p.arms[other(side)], at), aimed: {me: arm(p.arms[side], line), it: arm(p.arms[other(side)], line)}});
  }
  // Between the two halves of a move the hands hardly move: that is the wind-up.
  const speed = k => ['me', 'it'].reduce((sum, a) => sum + Math.hypot(...sub(all[k + 1][a].wrist, all[k - 1][a].wrist)), 0);
  let ready = 60; for (let k = 60; k <= 136; k++) if (speed(k) < speed(ready)) ready = k;
  return all.slice(ready);
}
const bend = a => 180 - Math.acos(Math.min(1, Math.max(-1, norm(sub(a.elbow, a.shoulder)).reduce((sum, v, i) => sum + v * a.way[i], 0)))) * 180 / Math.PI;   // 180 is a straight arm
/** The free space between a fist and the trunk or the head beside it; nothing is measured in front of the neck and the slope of the shoulders. */
function room([x, y, z]) {
  if (y < .44) return Math.hypot(x, z) - (torsoRadius(Math.atan2(x, z), y) - HAND_CLEAR) - HALF;
  return y > .56 ? Math.hypot(x, z - .045) - .115 - HALF : 0;
}
/* The Kukkiwon forms' high blocks (Jitae 9 and Taebaek 10 with the open hand), front backfists and spearhand thrusts. */
const HIGH = {'taegeuk-1': [12, 15], 'taegeuk-2': [14, 15], 'taegeuk-5': [24, 27], jitae: [3, 6, 9, 15], taebaek: [10]}, BACKFIST = {'taegeuk-4': [20], 'taegeuk-5': [9, 12, 14, 33], 'taegeuk-8': [34, 38]}, SPEARHAND = {'taegeuk-4': [3, 5], taebaek: [32]};
function each(poses, check) { for (const [id, list] of Object.entries(poses)) for (const n of list) check(strike(id, n), `${id} ${n}`); }

test('a high block goes up close to the body and the face, the fist before the elbow', () => {
  each({'taegeuk-1': [12, 15], 'taegeuk-2': [14, 15], 'taegeuk-5': [24, 27], jitae: [3, 6, 9, 15]}, (way, key) => {
    const up = way.filter(({me}) => me.fist[1] > .25 && me.fist[1] < .70), far = Math.max(...up.map(({me}) => room(me.fist)));
    assert.ok(far < FIST * 1.25, `${key}: on its way up the fist is ${cm(far)} cm from the body`);
    for (const {me} of up) if (me.fist[1] > .36 && me.fist[1] < .64) assert.ok(me.fist[1] > me.elbow[1] - .01, `${key}: the elbow (${cm(me.elbow[1])}) is above the fist (${cm(me.fist[1])})`);
  });
});

test('an outward block passes in a slight curve as high as the upper lip', () => {
  each({'taegeuk-3': [12, 14], 'taegeuk-4': [2, 4, 11, 12, 15], 'taegeuk-5': [15, 17], 'taegeuk-6': [4, 7, 23, 26, 27, 28], 'taegeuk-8': [14, 18, 22, 32, 36], koryo: [2, 8], taebaek: [31], pyongwon: [9, 22], jitae: [2, 5, 12, 37, 39]}, (way, key) => {
    const top = Math.max(...way.map(({me}) => me.tip[1])), end = way.at(-1).me.tip[1], middle = way.find(({me}) => me.fist[0] > 0).me;
    assert.ok(Math.abs(top - LIP) < .04, `${key}: the tip of the hand passes at ${cm(top)} cm, the upper lip is at ${cm(LIP)}`);
    assert.ok(top - end > .15, `${key}: from there it comes down only ${cm(top - end)} cm`);
    assert.ok(middle.tip[1] > .5 && middle.way[1] > .3, `${key}: before the middle of the body the hand points up (${middle.way[1].toFixed(2)})`);
  });
});

/* Most of an outward block's way lies before its highest place. Passed at half time, the hand was fast too early and crept (0.7 to 1 m/s) while its swish
   was heard, which is loudest just before the impact. */
test('an outward block is still moving fast when its swish is heard', () => {
  for (const [id, list] of Object.entries({'taegeuk-3': [12, 14], 'taegeuk-4': [2, 4, 11, 12, 15], 'taegeuk-5': [15, 17], 'taegeuk-6': [4, 7, 23, 26, 27, 28], 'taegeuk-8': [14, 18, 22, 32, 36], koryo: [2, 8], taebaek: [31], pyongwon: [9, 22], jitae: [2, 5, 37, 39]})) {
    const m = narratedMotion(motions[id], JSON.parse(readFileSync(new URL(`../data/narration/${id}.json`, import.meta.url), 'utf8')), id);
    for (const n of list) {
      const last = m.referencePlans[n - 1].actions.at(-1), side = last.side === 'both' ? last.leadSide : last.side, {impact} = m.narration.effects.find(e => e.pose === n - 1 && e.type !== 'kihap');
      const fist = t => { const a = m.poseAtTime(t).arms[side]; return add(a.wrist, scale(norm(sub(a.wrist, a.elbow)), .09)); };
      const speed = Math.hypot(...sub(fist(impact - .09), fist(impact - .11))) / .02;
      assert.ok(speed > (id === 'jitae' && n < 9 ? .8 : 1.15), `${id} ${n}: the fist moves at ${speed.toFixed(2)} m/s`);   // (Jitae 2 and 5 take longer: a slow step into the back stance)
    }
  }
});

test('before a punch with a step the other arm is stretched out toward the target, and is pulled back from there', () => {
  const MIDDLE = {'taegeuk-1': [3, 5, 8, 10, 14, 17, 19], 'taegeuk-2': [3, 5, 20, 22, 24], 'taegeuk-3': [4, 8, 20, 24], 'taegeuk-4': [8], 'taegeuk-6': [13, 17], 'taegeuk-8': [9, 20, 24], taebaek: [4, 8, 35, 38, 42], jitae: [22, 34, 35]};
  const check = height => (way, key) => {
    const {it} = way[0].aimed, across = Math.max(...way.map(w => w.aimed.it.tip[0]));
    assert.ok(bend(it) > 145, `${key}: the other arm is bent (${bend(it).toFixed(0)} degrees)`);
    assert.ok(Math.abs(it.tip[0]) < .08 && Math.abs(it.tip[1] - height) < .08, `${key}: its fist is ${cm(it.tip[0])} cm beside the middle and ${cm(it.tip[1])} cm high`);
    assert.ok(across < .08, `${key}: on the way back it goes ${cm(across)} cm past the middle`);
  };
  each(MIDDLE, check(.30)); each({'taegeuk-2': [10, 13]}, check(.65));
});

// Taegeuk 3: a block and a punch follow each other directly; it costs points when the arm that blocked is stretched out for the punch (Korean rules, p. 46).
test('where the front foot only slides on after a block, the arm that blocked stays bent until it is drawn back', () => {
  each({'taegeuk-3': [13, 15], 'taegeuk-8': [3, 15]}, (way, key) => {
    const c = motions[key.split(' ')[0]], n = +key.split(' ')[1] - 1, {start, at} = c.CHAPTERS[n], side = other(c.referencePlans[n].actions.at(-1).side);
    const most = Math.max(...Array.from({length: 61}, (_, k) => { const a = c.poseAtTime(start + (at - start) * k / 60).arms[side]; return bend({...a, way: norm(sub(a.wrist, a.elbow))}); }));
    assert.ok(most < 120, `${key}: the arm that blocked is stretched to ${most.toFixed(0)} degrees`);
  });
});

test('a backfist to the front passes inside the other arm', () => {
  each(BACKFIST, (way, key) => {
    const past = way.find(({me, it}) => me.fist[1] > it.fist[1]), space = past.it.wrist[2] - past.me.wrist[2];
    assert.ok(space > .10, `${key}: where the fists pass each other the other one is ${cm(space)} cm farther out`);
  });
});

test('in a high punch the elbow brushes the side of the body', () => {
  each({'taegeuk-2': [10, 13]}, (way, key) => {
    const out = Math.max(...way.map(({me}) => me.elbow[0])) - way[0].me.elbow[0];
    assert.ok(out < .05, `${key}: the elbow goes ${cm(out)} cm out to the side`);
  });
});

test('an elbow strike comes round level and ends at the height of the jaw', () => {
  each({'taegeuk-5': [16, 18], 'taegeuk-8': [33, 37]}, (way, key) => {
    const {me} = way.at(-1).aimed, near = way.at(-1).me;
    assert.ok(me.elbow[1] > CHIN && me.elbow[1] < LIP && Math.abs(me.elbow[0]) < .03, `${key}: the elbow is ${cm(me.elbow[1])} cm high and ${cm(me.elbow[0])} cm beside the middle`);
    assert.ok(near.wrist[2] < .28, `${key}: the wrist is ${cm(near.wrist[2])} cm in front of the middle of the body`);
    const above = Math.max(...way.map(w => w.me.wrist[1] - w.me.elbow[1]).filter((_, k) => way[k].me.wrist[1] > .2));
    assert.ok(above < .02, `${key}: the fist is lifted ${cm(above)} cm above the elbow`);
  });
});

test('in a spearhand thrust the palm presses down while the fingertips go out over it', () => {
  each(SPEARHAND, (way, key) => {
    const first = way[0], last = way.at(-1), half = way.find(({me}) => me.wrist[2] > (first.me.wrist[2] + last.me.wrist[2]) / 2);
    const down = first.it.wrist[1] - half.it.wrist[1];
    assert.ok(first.it.wrist[1] > .33, `${key}: the pressing hand begins ${cm(first.it.wrist[1])} cm high`);
    assert.ok(down > .08 && down < first.it.wrist[1] - .1, `${key}: half way out it has pressed ${cm(down)} cm down`);
    assert.ok(half.me.wrist[1] > half.it.wrist[1], `${key}: the thrusting hand is not above it`);
    assert.ok(last.me.elbow[1] > last.it.wrist[1], `${key}: the elbow is not above the pressing hand`);
  });
});

test('the fingertips go straight from the hip to the height of the solar plexus', () => {
  each(SPEARHAND, (way, key) => {
    const from = way[0].me.wrist, line = sub(way.at(-1).me.wrist, from), long = Math.hypot(...line), along = scale(line, 1 / long);
    for (const {me} of way) {
      const d = sub(me.wrist, from), t = d.reduce((sum, v, i) => sum + v * along[i], 0), off = Math.hypot(...sub(d, scale(along, t)));
      assert.ok(off < .035, `${key}: ${cm(t)} cm along its way the hand is ${cm(off)} cm beside the straight line`);
      if (t > .1 * long) assert.ok(me.way[1] < .25, `${key}: the forearm points up (${me.way[1].toFixed(2)})`);
    }
  });
});

test('the arm that is drawn back stays close to the side, the same on the left and on the right', () => {
  for (const [name, poses] of Object.entries({'high block': HIGH, backfist: BACKFIST})) {
    const wide = {left: [], right: []};
    each(poses, (way, key) => {
      if (key === 'taebaek 10') return;   // (its other hand punches)
      const end = way.at(-1).it, elbow = Math.max(...way.map(({it}) => -it.elbow[0])), fist = Math.max(...way.map(({it}) => -it.fist[0])), [id, n] = key.split(' '), last = motions[id].referencePlans[n - 1].actions.at(-1);
      assert.ok(elbow + end.elbow[0] < .045 && fist + end.fist[0] < .045, `${key}: on the way the elbow is ${cm(elbow)} cm out (${cm(-end.elbow[0])} at the hip), the fist ${cm(fist)} (${cm(-end.fist[0])})`);
      wide[last.side].push(elbow);
    });
    assert.ok(Math.abs(Math.max(...wide.left) - Math.max(...wide.right)) < .015, `${name}: the elbow goes ${cm(Math.max(...wide.left))} cm out in one on the left and ${cm(Math.max(...wide.right))} cm in one on the right`);
  }
});

test('no hand goes into the sleeve of the other arm', () => {
  for (const poses of [HIGH, BACKFIST, SPEARHAND]) each(poses, (way, key) => {
    for (let k = 0; k < way.length; k += 2) for (const [side, deep] of Object.entries(handsInSleeves(way[k].p))) assert.ok(deep < 1.1, `${key}: the ${side} hand is ${deep.toFixed(1)} cm in the other sleeve`);
  });
});
