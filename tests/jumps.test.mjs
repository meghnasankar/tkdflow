/* The jumps of the forms, on the figure's own joints: Taegeuk 8 movements 3 and 19 (two front kicks in one jump: the second one is out before
   the first foot is back on the floor), Songahm 3 movements 13 and 17, and Yul-Gok 36 (a jump into the cross stance). The first foot used to
   stand flat on the floor between the two kicks, and the body rose and sank as slowly as in a step. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import {narratedMotion} from '../js/animation/narrated-motion.js';
import {IMPACT} from '../js/animation/technique-timing.js';
import {timeline} from '../js/animation/move-clip.js';
import {anchorSlip, contacts} from './helpers/foot-contact.mjs';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const forms = json('data/forms.json').filter(f => f.id !== 'taegeuk-1'), motions = Object.fromEntries(forms.map(f => [f.id, createFormMotion(json(`data/lessons/${f.id}.json`))]));
const spoken = id => narratedMotion(motions[id], json(`data/narration/${id}.json`), id);
const JUMPS = [['taegeuk-8', 4, 'right'], ['taegeuk-8', 27, 'left'], ['songahm-3', 13, 'left'], ['songahm-3', 17, 'right'], ['yul-gok', 36, 'left']];   // form, plan, the foot that comes down first
const other = s => s === 'left' ? 'right' : 'left', sub = (a, b) => a.map((v, i) => v - b[i]), len = v => Math.hypot(...v);
const up = leg => !Object.keys(contacts(leg)).length;
const knee = l => 180 - Math.acos(sub(l.hip, l.knee).reduce((n, v, i) => n + v * sub(l.ankle, l.knee)[i], 0) / len(sub(l.hip, l.knee)) / len(sub(l.ankle, l.knee))) * 180 / Math.PI;
/* Every frame of a movement, with its time from the moment the technique lands. */
function film(m, plan, fps = 240) {
  const c = m.CHAPTERS[plan], hit = m.narration ? c.start + IMPACT * c.duration : c.start + IMPACT * (c.at - c.start), out = [];
  for (let t = c.start; t <= c.at + 1e-9; t += 1 / fps) out.push({s: t - hit, p: m.poseAtTime(t)});
  return out;
}
const flight = frames => frames.filter(f => up(f.p.legs.left) && up(f.p.legs.right));
/* The middle of the body's weight, from the joints (the shares as in balance.test.mjs). */
function middle(p) {
  const c = [0, 0, 0], put = (m, a, b, u) => a.forEach((v, i) => { c[i] += m * (v + (b[i] - v) * u); });
  put(.578, p.pelvis, [p.pelvis[0], p.pelvis[1] + .6, p.pelvis[2]], .55);
  for (const s of ['left', 'right']) { const l = p.legs[s], a = p.arms[s]; put(.1, l.hip, l.knee, .43); put(.0465, l.knee, l.ankle, .43); put(.0145, l.ankle, l.ankle, 0); put(.028, a.shoulder, a.elbow, .44); put(.022, a.elbow, a.wrist, .68); }
  return c;
}

test('the jumps are exactly these movements', () => {
  const found = Object.entries(motions).flatMap(([id, m]) => m.referencePlans.filter(p => p.leap).map(p => `${id} ${p.index}`));
  assert.deepEqual(found.sort(), JUMPS.map(([id, n]) => `${id} ${n}`).sort());
});

test('the voice says “lift off” in these movements and in no other: the first of the two kicks of Taegeuk 8 is thrown from the floor', () => {
  const said = forms.flatMap(f => json(`data/narration/${f.id}.json`).cues.filter(c => /lift off/i.test(c.text)).map(c => `${f.id} ${c.index}`));
  assert.deepEqual(said.sort(), JUMPS.map(([id, n]) => `${id} ${n}`).sort());
  for (const [plan, stands] of [[3, 'left'], [26, 'right']]) for (const {s, p} of film(spoken('taegeuk-8'), plan)) assert.ok(!up(p.legs[stands]), `pose ${plan + 1}: the ${stands} foot is off the floor at ${s.toFixed(2)} s`);
});

test('Taegeuk 8: no foot touches the floor between the two kicks once she has jumped, and the first foot is still up when the second kick is out', () => {
  const m = motions['taegeuk-8'];
  for (const [clock, w] of [['at its own pace', m], ['with the voice', spoken('taegeuk-8')]]) for (const [plan, first] of [[4, 'right'], [27, 'left']]) {
    const before = w.poseAtTime(w.CHAPTERS[plan - 1].at), frames = film(w, plan);
    assert.ok(before.legs[first].ankle[1] > .8, 'the first kick is out');
    for (const {s, p} of frames.filter(f => f.s <= 0)) assert.ok(p.legs[first].ankle[1] > .17, `${clock}, pose ${plan + 1}: the first foot is ${((p.legs[first].ankle[1] - .07) * 100).toFixed(0)} cm over the floor ${s.toFixed(2)} s before the second kick`);
    const out = frames.find(f => f.s >= 0).p; assert.ok(out.legs[other(first)].ankle[1] > 1.45 && knee(out.legs[other(first)]) < 25 && up(out.legs[first]), `${clock}: the second kick is out, high, in the air`);
  }
});

for (const [id, plan, first] of JUMPS) test(`${id} pose ${plan + 1}: a jump that a body can do`, () => {
  const m = motions[id], frames = film(m, plan), air = flight(frames), a = air[0], b = air.at(-1), push = other(first), T = b.s - a.s;
  assert.ok(T > .36 && T < .56, `in the air for ${T.toFixed(2)} s`);
  assert.equal(air.length, frames.filter(f => f.s >= a.s && f.s <= b.s).length, 'once off the floor, off the floor until she lands');
  // Nothing holds the body up there: its middle follows g = 9.81 m/s² to within 1.5 cm, straight ahead at an even speed.
  const from = middle(a.p), to = middle(b.p), rise = Math.max(...air.map(f => middle(f.p)[1])) - from[1];
  for (const {s, p} of air) {
    const x = s - a.s, c = middle(p), free = [0, 1, 2].map(i => from[i] + (to[i] - from[i]) * x / T + (i === 1 ? 9.81 / 2 * x * (T - x) : 0));
    assert.ok(Math.abs(c[1] - free[1]) < .015 && Math.hypot(c[0] - free[0], c[2] - free[2]) < .025, `${(len(sub(c, free)) * 100).toFixed(1)} cm off a free fall at ${s.toFixed(2)} s`);
  }
  assert.ok(rise > .12, `the middle of the body rises ${(rise * 100).toFixed(0)} cm`);
  // Off a bent leg that stretches, and off its toes.
  const crouch = Math.max(...frames.filter(f => f.s < a.s && f.s > a.s - .5).map(f => knee(f.p.legs[push])));
  assert.ok(crouch > 60 && knee(a.p.legs[push]) < 40 && a.p.legs[push].pitch > 35, `knee ${crouch.toFixed(0)}, then ${knee(a.p.legs[push]).toFixed(0)} degrees`);
  // One foot after the other, the ball before the heel, and the knee gives way.
  const down = frames.find(f => f.s > b.s).p, rest = frames.at(-1).p; assert.ok(!up(down.legs[first]) && up(down.legs[push]) && down.legs[first].pitch > 12, `comes down on the ball of the ${first} foot (${down.legs[first].pitch.toFixed(0)} degrees)`);
  const give = Math.max(...frames.filter(f => f.s > b.s).map(f => knee(f.p.legs[first])));
  assert.ok(give > knee(down.legs[first]) + 10 && give > knee(rest.legs[first]) + 10, `the knee gives way to ${give.toFixed(0)} degrees`);
  // A foot that stands does not slide.
  for (const side of [first, push]) {
    const slip = frames.slice(1).reduce((n, f, i) => n + (anchorSlip(frames[i].p.legs[side], f.p.legs[side])?.slip || 0), 0);
    assert.ok(slip < .008, `the ${side} foot slides ${(slip * 1000).toFixed(1)} mm`);
  }
});

test('the two kicks of Taegeuk 8 take her about one step forward, into the front stance of the block', () => {
  for (const plan of [4, 27]) {
    const p = motions['taegeuk-8'].referencePlans[plan], next = motions['taegeuk-8'].referencePlans[plan + 1], way = p.kickYaw * Math.PI / 180, ahead = v => v[0] * Math.sin(way) + v[2] * Math.cos(way), stood = p.support, back = motions['taegeuk-8'].referencePlans[plan - 2].after.feet;
    const front = f => Math.max(ahead(f.left.pos), ahead(f.right.pos)), gain = front(next.after.feet) - front(back);
    assert.ok(gain > .5 && gain < 1.3, `${(gain * 100).toFixed(0)} cm forward`); assert.equal(next.moving, other(stood), 'the kicking foot steps down ahead');
  }
});

test('with the voice she draws the first kick back at once, listens with her knee up, and jumps at a real pace; without it nothing is waited for', () => {
  const m = spoken('taegeuk-8');
  for (const [plan, first] of [[4, 'right'], [27, 'left']]) {
    const c = m.CHAPTERS[plan], hit = c.start + IMPACT * c.duration, listening = m.poseAtTime(hit - 2);
    assert.ok(knee(listening.legs[first]) > 80 && listening.legs[first].knee[1] > .85, 'the knee is up');
    const later = m.poseAtTime(hit - 1.5); assert.ok(['hip', 'knee', 'ankle'].every(j => len(sub(later.legs[first][j], listening.legs[first][j])) < 1e-4), 'and she stands still');
    const w = middle(listening), foot = listening.legs[other(first)].ankle, toes = listening.legs[other(first)].yaw * Math.PI / 180, off = Math.hypot(w[0] - foot[0] - .03 * Math.sin(toes), w[2] - foot[2] - .03 * Math.cos(toes));
    assert.ok(off < .1, `her weight is over the standing foot (${(off * 100).toFixed(0)} cm)`);
    assert.ok(Math.abs(flight(film(m, plan)).length - flight(film(motions['taegeuk-8'], plan)).length) < 4, 'as long in the air as at its own pace');
    let t = c.start, shown = 0; while (t < hit) { const on = m.skipWait(t); if (on > t) t = on; else { t += 1 / 60; shown += 1 / 60; } }
    assert.ok(shown > 1.6 && shown < 2.1, `without the voice the second kick is out ${shown.toFixed(2)} s after the first`);
  }
});

test('by itself (“Which move is this?”) the whole jump is shown at half speed, landing included', () => {
  const {at, finish} = timeline({duration: 3, drive: .5, impact: .8, until: .95}), speed = s => (at(s + .01) - at(s)) / .01;
  assert.ok(Math.abs(speed(1) - 1) < 1e-6); for (const s of [1.6, 2.5, 3.3, 4.1]) assert.ok(Math.abs(speed(s) - .5) < 1e-6, `${s} s`);
  assert.ok(Math.abs(at(finish) - 3) < 1e-9);
});
