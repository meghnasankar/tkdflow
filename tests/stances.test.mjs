/* Stances hold the shape their sources describe (js/animation/stances.js; sources in docs/IMPROVEMENTS-2026-11-18.md,
   22 December), measured on the joints every lesson draws:
   - a leg the stance calls straight is straight: ready, closed and walking stances on both legs, a front stance's rear leg;
   - a bent knee bends as far as the stance says, over its own foot;
   - the feet are the stance's own distance apart, the rear foot turned out;
   - on the way through a step both legs stay within reach of their feet, so nothing floats or snaps straight.
   Every leg used to bend about 41° in every stance, standing ready stances included, with the hips midway between the feet. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import * as T1 from '../js/animation/taegeuk-1-motion.js';
import {STANCES, STRAIGHT, legReach, stancePelvis, stanceShape} from '../js/animation/stances.js';
import {BODY, rotY, sub} from '../js/animation/motion-math.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const forms = json('data/forms.json'), data = id => json(`data/lessons/${id}.json`), deg = 180 / Math.PI, len = v => Math.hypot(...v);
const flex = l => { const a = sub(l.hip, l.knee), b = sub(l.ankle, l.knee); return 180 - Math.acos(Math.max(-1, Math.min(1, a.reduce((s, x, i) => s + x * b[i], 0) / len(a) / len(b)))) * deg; };
const other = s => (s === 'left' ? 'right' : 'left'), wrap = a => ((a % 360) + 540) % 360 - 180;

/* Every held stance: which leg leads, how far each knee bends, and where the feet are, in the stance's own directions. */
const held = [];
for (const f of forms) {
  if (f.id === 'taegeuk-1') continue;
  const d = data(f.id), m = createFormMotion(d), tradition = d.tradition || 'wt';
  m.referencePlans.forEach((p, i) => {
    const e = p.entry, air = (p.actions || []).some(a => /kick|knee-strike|bending-ready/.test(a.type));
    if (air || (e && e.stance === 'crane')) return;
    const pose = m.poseAtTime(m.CHAPTERS[i].at), stance = e ? e.stance || 'front' : null, shape = stance && stanceShape(tradition, e.shape ?? (stance === 'cross' ? e.step ? 'cross-front' : 'cross-rear' : stance)),   // (a cross stance: behind, stamped or in front)
      feet = p.after.feet, lead = p.after.lead ?? 'left';
    const facing = p.after.facing ?? p.after.yaw, at = side => feet[side].flat ?? feet[side].pos,   // (a foot on its ball: where it would stand flat)
      d2 = rotY(sub(at(lead), at(other(lead))), -facing);
    held.push({where: `${f.id} pose ${i + 1}`, tradition, stance, shape, lead, pose, feet, facing, length: d2[2], width: d2[0] * (lead === 'left' ? 1 : -1), bend: {lead: flex(pose.legs[lead]), rear: flex(pose.legs[other(lead)])}});
  });
}
const of = (...names) => held.filter(h => names.includes(h.stance));

test('every tradition has its own sourced shape for each stance its lessons use', () => {
  for (const [name, set] of Object.entries(STANCES)) for (const [k, s] of Object.entries(set)) {
    assert.ok(s.length >= 0 && s.length < 1.1 && Math.abs(s.width) < 1, `${name} ${k}: foot distances`);
    for (const leg of ['lead', 'rear']) assert.ok(s.knee[leg] >= STRAIGHT && s.knee[leg] <= 90, `${name} ${k}: the ${leg} knee`);
  }
  assert.ok(held.length > 550, `held stances checked: ${held.length}`);
  assert.ok(STANCES.itf.walking.length > STANCES.wt.walking.length + .1, 'the ITF walking stance is a long stance, not a step');
});

test('standing and walking stances stand on straight legs', () => {
  const ready = held.filter(h => h.stance === null), upright = [...ready, ...of('parallel', 'closed', 'wide-parallel'), ...of('walking').filter(h => h.tradition === 'wt')];
  assert.ok(ready.length >= 22 && upright.length > 60, `${upright.length} upright stances`);
  for (const h of upright) for (const leg of ['lead', 'rear']) assert.ok(h.bend[leg] <= 14, `${h.where} (${h.stance ?? 'ready'}): the ${leg} knee bends ${h.bend[leg].toFixed(0)}°`);
});

test('a front stance, and the ITF walking stance, has a straight rear leg and a bent front knee over the front foot', () => {
  const long = [...of('front', 'low'), ...of('walking').filter(h => h.tradition === 'itf')];
  assert.ok(long.length > 200, `${long.length} long stances`);
  for (const h of long) {
    assert.ok(h.bend.rear <= 14, `${h.where}: the rear knee bends ${h.bend.rear.toFixed(0)}°`);
    assert.ok(h.bend.lead >= 28 && h.bend.lead <= 70, `${h.where}: the front knee bends ${h.bend.lead.toFixed(0)}°`);
    const l = h.pose.legs[h.lead], ahead = rotY(sub(l.knee, l.ankle), -h.facing)[2];   // the knee against the front foot (heel 6 cm behind the ankle, toes 20 cm ahead)
    assert.ok(ahead >= -.08 && ahead <= .20, `${h.where}: the front knee is ${(ahead * 100).toFixed(0)} cm ahead of its ankle`);
  }
});

test('every stance keeps its feet as far apart as its shape says, and its knees bent as far', () => {
  for (const h of held) if (h.shape) {
    assert.ok(Math.abs(h.length - h.shape.length) <= .045, `${h.where} (${h.stance}): ${(h.length * 100).toFixed(0)} cm long, not ${(h.shape.length * 100).toFixed(0)}`);
    assert.ok(Math.abs(h.width - h.shape.width) <= .045, `${h.where} (${h.stance}): ${(h.width * 100).toFixed(0)} cm wide, not ${(h.shape.width * 100).toFixed(0)} (minus: crossed)`);
    for (const leg of ['lead', 'rear']) assert.ok(Math.abs(h.bend[leg] - h.shape.knee[leg]) <= 12, `${h.where} (${h.stance}): the ${leg} knee bends ${h.bend[leg].toFixed(0)}°, not ${h.shape.knee[leg]}°`);
  }
});

test('Taegeuk Il Jang uses the same stances', () => {
  const FRONT = [5, 10, 17, 18], KICK = [12, 15];
  T1.CHAPTERS.forEach((c, i) => {
    if (KICK.includes(i)) return;
    const b = Object.values(T1.poseAtTime(c.at).legs).map(flex).sort((x, y) => x - y);
    assert.ok(b[0] <= 14, `pose ${i + 1}: the straighter knee bends ${b[0].toFixed(0)}°`);
    assert.ok(FRONT.includes(i) ? b[1] >= 28 && b[1] <= 60 : b[1] <= 14, `pose ${i + 1}: the other knee bends ${b[1].toFixed(0)}°`);
  });
});

test('no foot is pulled off its place by a leg that is too short, in any frame', () => {
  for (const f of forms) {
    const m = f.id === 'taegeuk-1' ? T1 : createFormMotion(data(f.id));
    for (let t = 0; t <= m.DURATION; t += 1 / 15) { const p = m.poseAtTime(t); for (const s of ['left', 'right']) { const l = p.legs[s]; assert.ok(len(sub(l.ankle, l.hip)) <= BODY.thigh + BODY.shin - 2e-4, `${f.id} ${t.toFixed(2)} s: the ${s} leg is at full stretch`); } }
  }
});

test('the hips follow from the legs: a stance solved for its own feet bends each knee as asked, and the check sees a crouch (negative control)', () => {
  for (const [name, set] of Object.entries(STANCES)) for (const [k, s] of Object.entries(set)) {
    const feet = {left: {pos: [s.width / 2, .07, s.length]}, right: {pos: [-s.width / 2, .07, 0]}}, pelvis = stancePelvis(feet, s, 'left', 0);
    for (const [side, leg] of [['left', 'lead'], ['right', 'rear']]) {
      const hip = [pelvis[0] + (side === 'left' ? 1 : -1) * BODY.hipOffset[0], pelvis[1] + BODY.hipOffset[1], pelvis[2]], d = len(sub(hip, feet[side].pos));
      if (!s.half && s.length && (s.share === undefined || (s.share > .5) === (leg === 'lead'))) assert.ok(   // (with the weight on one foot, that leg sets the height)
        Math.abs(d - legReach(s.knee[leg])) < .004, `${name} ${k}: the ${leg} leg reaches ${d.toFixed(3)} m, its knee asks for ${legReach(s.knee[leg]).toFixed(3)}`);
    }
  }
  // The published ready stance: the hips 84 cm above the ankles on 89 cm legs.
  const crouch = {hip: [0, .91, 0], knee: [0, .4905, .157], ankle: [0, .07, 0]};
  assert.ok(flex(crouch) > 35, `the old ready stance bends ${flex(crouch).toFixed(0)}°`);
});
