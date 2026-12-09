/* Knees and gaze in every lesson, at the level of the posed skeleton (the same poses the lesson pages draw):
   - a planted, bent stance leg's knee bends over its own toes, not across the foot (the knee direction carried through
     a lesson used to drift: 431 of 1,372 held stance legs were more than 30° off their foot);
   - a front kick's knee stays in the kick's own plane at the chamber and at the strike (it used to chamber up to 41 cm
     across the body);
   - at a kick's held moment the head looks along the kick, as far as the neck turns (some kicks looked away);
   - in a big turn the eyes lead: part way through, the head is nearer the new direction than the body is;
   - a hand technique aimed well to the side of the chest has the head looking toward it (it used to look ahead). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFormMotion} from '../js/animation/form-motion.js';
import * as T1 from '../js/animation/taegeuk-1-motion.js';
import {driveStart, IMPACT} from '../js/animation/technique-timing.js';
import {rotY, sub} from '../js/animation/motion-math.js';

const json = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const raw = json('data/forms.json'), forms = raw.forms ?? raw;
const motions = new Map(forms.map(f => [f.id, f.id === 'taegeuk-1' ? T1 : createFormMotion(json(`data/lessons/${f.id}.json`))]));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = a => Math.hypot(...a);
const wrap = a => ((a % 360) + 540) % 360 - 180, deg = r => r * 180 / Math.PI;

test('every planted, bent stance leg holds its knee over its own toes (within 30° of the way the foot points)', () => {
  let legs = 0;
  for (const [id, m] of motions) m.CHAPTERS.forEach((c, i) => {
    const p = m.poseAtTime(c.at ?? c.start);
    for (const side of ['left', 'right']) {
      const L = p.legs[side];
      if (L.ankle[1] > .15) continue;                        // a raised foot: a kick or a one-leg stance
      const thigh = sub(L.knee, L.hip), shin = sub(L.ankle, L.knee), bend = deg(Math.acos(Math.min(1, dot(thigh, shin) / len(thigh) / len(shin))));
      if (bend < 20) continue;
      const line = sub(L.ankle, L.hip), u = dot(thigh, line) / dot(line, line), off = sub(thigh, line.map(v => v * u)), knee = [off[0], 0, off[2]];
      if (len(knee) < 1e-4) continue;
      const yaw = (L.yaw ?? p.yaw) * Math.PI / 180, toes = [Math.sin(yaw), 0, Math.cos(yaw)];
      const angle = deg(Math.acos(Math.max(-1, Math.min(1, dot(knee, toes) / len(knee)))));
      legs++;
      assert.ok(angle <= 30, `${id} pose ${i + 1} ${side} knee ${angle.toFixed(0)}° off its foot`);
    }
  });
  assert.ok(legs > 1000, 'the check sees the lessons’ bent stance legs');
});

test('a front kick keeps its knee in the kick’s own plane at the chamber and at the strike', () => {
  let kicks = 0;
  for (const [id, m] of motions) {
    if (id === 'taegeuk-1') continue;                         // its own module bends the knee in the leg's plane by construction
    m.referencePlans.forEach((p, i) => {
      if (!p.kick || !/^(jump-)?front-kick$/.test(p.kick.type)) return;
      const side = p.kick.side, drive = driveStart(p.duration, 1, true), yaw = p.kickYaw;
      for (const u of [drive, IMPACT]) {
        const s = m.poseAtTime(p.start + u * p.duration), k = rotY(sub(s.legs[side].knee, s.legs[side].hip), -yaw), a = rotY(sub(s.legs[side].ankle, s.legs[side].hip), -yaw);
        assert.ok(Math.abs(k[0] - a[0]) < .02, `${id} pose ${i + 1} knee ${((k[0] - a[0]) * 100).toFixed(1)} cm out of the kick's plane`);
      }
      kicks++;
    });
  }
  assert.ok(kicks > 50, 'the check sees the front kicks');
});

test('at a kick’s held moment the head looks along the kick, as far as the neck turns', () => {
  let kicks = 0;
  for (const [id, m] of motions) {
    if (id === 'taegeuk-1') continue;
    m.referencePlans.forEach((p, i) => {
      if (!p.kick) return;
      const s = m.poseAtTime(m.CHAPTERS[i].at), chest = wrap(s.chestYaw - p.kickYaw), head = wrap(s.chestYaw + s.headYaw - p.kickYaw);
      assert.ok(Math.abs(head) <= Math.max(1, Math.abs(chest) - 65 + 1), `${id} pose ${i + 1} looks ${head.toFixed(0)}° away from its kick`);
      kicks++;
    });
  }
  assert.ok(kicks > 100, 'the check sees the kicks');
});

test('in a big turn the eyes lead: part way through, the head is nearer the new direction than the body', () => {
  let turns = 0;
  for (const [id, m] of motions) m.referencePlans.forEach((p, i) => {
    // Turns of 90–180° (past 180° "nearer" wraps round), without an authored gaze swinging across the turn.
    if (!i || p.returning || Math.abs(p.dyaw) < 90 || Math.abs(p.dyaw) > 180 || (p.footStages && id !== 'taegeuk-1') || p.before.headYaw || p.after.headYaw) return;
    const t = p.start + .3 * p.duration, s = m.poseAtTime(t), end = p.after.yaw ?? (p.before.yaw + p.dyaw);
    const body = Math.abs(wrap((s.chestYaw ?? s.yaw) - end)), head = Math.abs(wrap((s.chestYaw ?? s.yaw) + (s.headYaw || 0) - end));
    assert.ok(head < body - 5, `${id} pose ${i + 1}: head ${head.toFixed(0)}° from the new direction, body ${body.toFixed(0)}°`);
    turns++;
  });
  assert.ok(turns > 40, 'the check sees the turns');
});

test('a hand technique aimed well to the side of the chest has the head looking toward it, as far as the neck turns', () => {
  let techniques = 0;
  for (const [id, m] of motions) {
    if (id === 'taegeuk-1') continue;
    m.referencePlans.forEach((p, i) => {
      for (const a of p.actions || []) {
        if (a.heading === undefined || /kick|knee/.test(a.type)) continue;
        const s = m.poseAtTime(m.CHAPTERS[i].at), off = wrap(a.heading - s.chestYaw);
        if (Math.abs(off) < 60) continue;
        const look = wrap(s.chestYaw + (s.headYaw || 0) - a.heading);
        assert.ok(Math.abs(look) <= Math.max(30, Math.abs(off) - 65 + 5), `${id} pose ${i + 1} (${a.type}) looks ${look.toFixed(0)}° away from its technique`);
        techniques++;
      }
    });
  }
  assert.ok(techniques >= 25, `side techniques checked: ${techniques}`);
});
