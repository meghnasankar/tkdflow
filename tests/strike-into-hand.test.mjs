/* A strike into the open hand meets the hand, measured on the drawn hands (the avatar's own bones, posed as the lesson pages pose it):
   - an elbow target strike (Taegeuk 5 and 7, Taebaek, Pyongwon, Yul-Gok) drives the elbow up to chest height in front of the body, into
     the open palm waiting there and facing it (the palm has waited 21–28 cm away from it, and later lay under it, facing up; the elbow
     once stopped low at the belly);
   - a supported elbow strike (Taegeuk 5's turning one, Koryo's to the side) has its fist resting in the other palm;
   - a plain one (Taegeuk 8) has the other fist at its hip;
   - a target punch's fist reaches the open hand (Koryo's once ended 62 cm from it). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../vendor/three/three.module.js';
import {createFormMotion} from '../js/animation/form-motion.js';
import {createAvatarCore} from '../js/animation/avatar-core.js';
import {rotY, sub} from '../js/animation/motion-math.js';
import {facing} from './helpers/drawn-hand.mjs';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = (raw.forms ?? raw).filter(f => f.id !== 'taegeuk-1');
const other = s => s === 'left' ? 'right' : 'left', len = a => Math.hypot(...a), mid = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cm = v => (v * 100).toFixed(0);
const bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url)), core = createAvatarCore(THREE);
const av = core.buildAvatar(json('assets/animation/avatar-v2.json'), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), apply = core.createPoser(av);
const at = name => { const v = new THREE.Vector3(); av.skeleton.bones.find(b => b.name === name).getWorldPosition(v); return v.toArray(); };
/* The striking arm's elbow and knuckles and the other hand's palm, as drawn; the elbow also from the pelvis, the way the chest faces. */
function drawn(pose, side) {
  apply(pose); const S = side === 'left' ? 'L' : 'R', O = S === 'L' ? 'R' : 'L', elbow = at('fore.' + S), body = rotY(sub(elbow, [pose.pelvis[0], pose.pelvis[1] + apply.lift, pose.pelvis[2]]), -(pose.chestYaw ?? pose.yaw));
  return {elbow, body, knuckles: mid(at('index1.' + S), at('middle2.' + S), .5), palm: mid(at('hand.' + O), at('middle1.' + O), .6)};
}
function strikes(match) {
  const out = [];
  for (const f of forms) {
    const data = json(`data/lessons/${f.id}.json`), m = createFormMotion(data);
    m.referencePlans.forEach((plan, i) => {
      const a = (plan.actions || []).find(match); if (!a) return;
      const p = m.poseAtTime(m.CHAPTERS[i].at); out.push({where: `${f.id} pose ${i + 1}`, a, itf: data.tradition === 'itf', p, d: drawn(p, a.side)});
    });
  }
  return out;
}
/* How far the open palm is turned away from the striking elbow (degrees). */
function palmOff(p, side, d) { const v = rotY(sub(d.elbow, d.palm), -(p.chestYaw ?? p.yaw)), {palm} = facing(p, other(side)); return Math.acos(v.reduce((n, x, k) => n + x * palm[k], 0) / len(v)) * 180 / Math.PI; }
const kind = ({a, itf}) => a.mode === 'side' || a.assisted ? 'supported' : a.detail === 'target' || a.targetHand || itf ? 'target' : 'plain';

test('an elbow strike lands as its movement says: into the open palm, its fist in the other palm, or with the other fist at the hip', () => {
  const all = strikes(a => a.type === 'elbow-strike' && a.mode !== 'rising'), seen = {target: 0, supported: 0, plain: 0};
  for (const s of all) {
    const k = kind(s), {elbow, body, knuckles, palm} = s.d; seen[k]++;
    if (k === 'target') {   // (the elbow's own thickness and the palm's are about 7 cm of this)
      assert.ok(len(sub(elbow, palm)) < .095, `${s.where}: the elbow is ${cm(len(sub(elbow, palm)))} cm from the middle of the open palm`);
      assert.ok(palmOff(s.p, s.a.side, s.d) < 20, `${s.where}: the palm is turned ${palmOff(s.p, s.a.side, s.d).toFixed(0)}° away from the elbow`);
    }
    if (k === 'supported') assert.ok(len(sub(knuckles, palm)) < .075, `${s.where}: the knuckles are ${cm(len(sub(knuckles, palm)))} cm from the middle of the palm`);
    if (k === 'plain') assert.ok(s.p.arms[other(s.a.side)].open === 0 && len(sub(elbow, palm)) > .4, `${s.where}: the other fist stays at its hip`);
    if (s.a.mode === 'side') assert.ok(body[1] > .28 && Math.abs(body[0]) > .3, `${s.where}: the elbow goes out to the side (${body[0].toFixed(2)} m), at the solar plexus (${body[1].toFixed(2)} m up)`);
    // Into the open palm at the solar plexus (.27 m above the hips) in the poomsae (KTA 2026, Koryo and Taegeuk 5); at the shoulder (.455)
    // in the ITF patterns, and with the other palm on the fist or the other fist at the hip.
    else { const low = k === 'target' && !s.itf; assert.ok((low ? body[1] > .22 && body[1] < .36 : body[1] > .40) && body[2] > .20, `${s.where}: the elbow is at ${body[1].toFixed(2)} m up and ${body[2].toFixed(2)} m forward`); }
  }
  assert.ok(seen.target >= 9 && seen.supported >= 4 && seen.plain >= 2, `elbow strikes checked: ${JSON.stringify(seen)}`);
});

test('a target punch’s fist reaches the open hand, also when it punches to the side', () => {
  const all = strikes(a => a.type === 'target-punch');
  for (const s of all) assert.ok(len(sub(s.d.knuckles, s.d.palm)) < .075, `${s.where}: the knuckles are ${cm(len(sub(s.d.knuckles, s.d.palm)))} cm from the middle of the palm`);
  assert.ok(all.length >= 2, `target punches checked: ${all.length}`);
});

test('the measure sees a palm that waits beside the elbow (negative control)', () => {
  const s = strikes(a => a.type === 'elbow-strike' && a.detail === 'target')[0], o = other(s.a.side), p = structuredClone(s.p);
  // The hand where it used to wait: in front of the middle of the forearm, about a hand's length short of the elbow.
  const back = sub(s.p.arms[s.a.side].wrist, s.p.arms[s.a.side].elbow).map(v => v * .5); for (const k of ['elbow', 'wrist']) p.arms[o][k] = p.arms[o][k].map((v, i) => v + back[i]);
  const d = drawn(p, s.a.side); assert.ok(len(sub(d.elbow, d.palm)) > .13, `moved to the forearm it is ${cm(len(sub(d.elbow, d.palm)))} cm away`);
  // The same hand turned over 60° about its forearm no longer faces the elbow.
  const turned = {...s.p, arms: {...s.p.arms, [o]: {...s.p.arms[o], roll: (s.p.arms[o].roll || 0) + 60}}}; assert.ok(palmOff(turned, s.a.side, drawn(turned, s.a.side)) > 20, 'a palm turned aside is seen');
});
