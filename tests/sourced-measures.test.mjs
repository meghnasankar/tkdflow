/* Every held stance is the size its sources give, and every common punch and block ends at the height they give, measured on the
   joints the lessons draw against a table written apart from the engine (helpers/sourced-measures.mjs). The recorded poses in
   foot-contact and detailed-avatar change with every deliberate edit, so a wrong height or length could be recorded as the new
   truth; this test is what says that it is wrong. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apply, av, footVerts, forms, json, meshes, motions, posed, posedAll, weightsOf} from './helpers/detailed-avatar.mjs';
import {footPoint} from './helpers/foot-contact.mjs';
import {facing as palmOf} from './helpers/drawn-hand.mjs';
import {FOOT, HEIGHT, HEIGHTS, MARKS, PREPARED, SHOULDERS, SIZES, SOURCES} from './helpers/sourced-measures.mjs';
import {BODY, add, rotY, scale, sub} from '../js/animation/motion-math.js';

const deg = 180 / Math.PI, len = v => Math.hypot(...v), other = s => (s === 'left' ? 'right' : 'left'), turn = a => ((a % 360) + 540) % 360 - 180;
const angle = (a, b, c) => { const u = sub(a, b), v = sub(c, b); return Math.acos(Math.max(-1, Math.min(1, u.reduce((s, x, i) => s + x * v[i], 0) / len(u) / len(v)))) * deg; };
const SOLE = {heel: -.06, toe: .20, inner: -.03, outer: .07};   // the drawn foot around its ankle, m

/* The sizes of a held stance, in its own directions, from the drawn legs. A foot on its ball is measured where it would stand flat. */
export function sizes(pose, lead, facing) {
  const legs = {lead: pose.legs[lead], rear: pose.legs[other(lead)]}, s = lead === 'left' ? 1 : -1, at = {};
  for (const k of ['lead', 'rear']) {
    const l = legs[k], ball = footPoint(l, [0, -BODY.ankleHeight, BODY.ballOffset]), flat = sub(ball, rotY([0, 0, BODY.ballOffset], l.yaw)), o = (k === 'lead' ? s : -s);
    const p = (side, along) => { const q = rotY(add(flat, rotY([side * o, 0, along], l.yaw)), -facing); return {across: q[0] * s, along: q[2]}; };   // across: towards the lead foot's side
    at[k] = {ankle: p(0, 0), heel: p(.02, SOLE.heel), toe: p(.01, SOLE.toe), small: p(.065, .13), middle: p(.015, .06), points: [p(SOLE.inner, SOLE.heel), p(SOLE.outer, SOLE.heel), p(SOLE.outer, .1), p(SOLE.inner, .1), p(.01, SOLE.toe)],
      turn: turn(l.yaw - facing) * o, bend: 180 - angle(l.hip, l.knee, l.ankle), up: l.ankle[1] - BODY.ankleHeight};
  }
  const a = at.lead, b = at.rear, along = k => a[k].along - b[k].along, hips = rotY(sub(pose.pelvis, legs.rear.ankle), -facing)[2], base = a.ankle.along - b.ankle.along;
  return {overall: a.toe.along - Math.min(...b.points.map(q => q.along)), toes: along('toe'), smallToes: along('small'), heels: along('ankle'),
    gap: Math.min(...a.points.map(q => q.across)) - Math.max(...b.points.map(q => q.across)), insteps: Math.abs(a.middle.across - b.middle.across), edges: Math.max(...a.points.map(q => q.across)) - Math.min(...b.points.map(q => q.across)),
    leadTurn: a.turn, rearTurn: b.turn, square: Math.abs(turn(legs.lead.yaw - legs.rear.yaw)), leadBend: a.bend, rearBend: b.bend, leadUp: a.up, rearUp: b.up, share: Math.abs(base) > .15 ? hips / base : .5, rearHip: rotY(sub(legs.rear.hip, legs.rear.ankle), -facing)[2]};
}
/* The hand's points and the arm, from the drawn joints. A closed hand ends 9.5 cm past the wrist, an open one 18. */
export function hand(pose, side) {
  const a = pose.arms[side], dir = scale(sub(a.wrist, a.elbow), 1 / len(sub(a.wrist, a.elbow))), on = d => add(a.wrist, scale(dir, d)), fist = on(.05);
  const thigh = Math.min(...['left', 'right'].map(s => { const l = pose.legs[s], d = sub(l.knee, l.hip), k = Math.max(.3, Math.min(1, sub(fist, l.hip).reduce((t, x, i) => t + x * d[i], 0) / d.reduce((t, x) => t + x * x, 0))), r = .105 - .03 * k; return len(sub(fist, add(l.hip, scale(d, k)))) - r - .045; }));   // skin to skin
  return {wrist: a.wrist, elbow: a.elbow, fist, tip: on(.095), fingers: on(.18), arm: angle(a.shoulder, a.elbow, a.wrist), thigh};
}
const held = [];
for (const {id} of forms) {
  const m = motions[id], tradition = id === 'taegeuk-1' ? 'wt' : json(`data/lessons/${id}.json`).tradition || 'wt';
  m.referencePlans.forEach((p, i) => {
    const stance = p.entry?.stance || (p.entry ? 'front' : null), acts = p.actions || [], pose = m.poseAtTime(m.CHAPTERS[i].at);
    held.push({where: `${id} pose ${i + 1}`, tradition, stance, shape: p.entry?.shape, plan: p, acts, pose, lead: p.after.lead ?? 'left', facing: p.after.facing ?? p.after.yaw, oneLeg: acts.some(a => /kick|knee-strike|bending-ready/.test(a.type)) || stance === 'crane'});
  });
}
const within = (v, [lo, hi]) => v >= lo - 1e-6 && v <= hi + 1e-6;

test('the units are this performer’s own: foot, shoulders, height and landmarks', () => {
  const m = motions['chon-ji'], p = m.poseAtTime(m.CHAPTERS[0].at); apply(p); av.root.updateMatrixWorld(true);
  const skin = posedAll('skin'), hips = p.pelvis[1], tall = Math.max(...posedAll('hair').map(q => q.y));
  assert.ok(Math.abs(tall - HEIGHT) < .02, `${tall.toFixed(3)} m tall`);
  const left = footVerts.L.map(i => posed('skin', i)), y = p.legs.left.yaw / deg, along = left.map(q => (q.x - p.legs.left.ankle[0]) * Math.sin(y) + (q.z - p.legs.left.ankle[2]) * Math.cos(y)), side = left.map(q => (q.x - p.legs.left.ankle[0]) * Math.cos(y) - (q.z - p.legs.left.ankle[2]) * Math.sin(y));
  for (const [name, drawn, want] of [['heel', Math.min(...along), SOLE.heel], ['toe', Math.max(...along), SOLE.toe], ['inner edge', Math.min(...side), SOLE.inner], ['outer edge', Math.max(...side), SOLE.outer]]) assert.ok(Math.abs(drawn - want) < .006, `${name}: ${drawn.toFixed(3)}`);
  assert.ok(Math.abs(SOLE.toe - SOLE.heel - FOOT) < .005);
  const wide = Math.max(...posedAll('cloth').filter(q => q.y > hips + .36 && q.y < hips + .46).map(q => Math.abs(q.x)));
  assert.ok(wide * 2 > SHOULDERS && wide * 2 < SHOULDERS + .10, `${(wide * 2).toFixed(2)} m across the shoulders`);
  const mean = name => { const v = posedAll(name); return v.reduce((s, q) => s + q.y, 0) / v.length - hips; };
  assert.ok(Math.abs(mean('iris') - MARKS.eyes) < .015, `eyes at ${mean('iris').toFixed(3)}`);
  assert.ok(Math.abs(BODY.shoulderOffset[1] - MARKS.shoulder) < .01);
  assert.ok(Math.max(...skin.map(q => q.y)) - hips > MARKS.forehead);
});

test('every held stance has the length, width, foot angles and knees its sources give', () => {
  const seen = new Map(), wrong = [];
  for (const h of held) {
    const want = !h.oneLeg && h.stance && SIZES[h.tradition][h.stance]; if (!want || h.shape) continue;
    const got = sizes(h.pose, h.lead, h.facing); seen.set(`${h.tradition} ${h.stance}`, (seen.get(`${h.tradition} ${h.stance}`) || 0) + 1);
    for (const [k, range] of Object.entries(want)) if (Array.isArray(range) && k !== 'from' && !within(got[k], range)) wrong.push(`${h.where} (${h.tradition} ${h.stance}): ${k} ${got[k].toFixed(2)}, not ${range.map(x => x.toFixed(2)).join('–')} (${want.from.map(f => SOURCES[f]).join(', ')})`);
    if (want.onBall && !(got[`${want.onBall}Up`] > .005)) wrong.push(`${h.where}: the ${want.onBall} heel is down`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(held.filter(h => !h.oneLeg && h.stance).length > 500 && seen.size >= 18, `${seen.size} kinds of stance: ${[...seen].map(x => x.join(' ')).join(', ')}`);
});

/* How far the drawn wrist is from the drawn head, skin to skin. */
const PART = {head: [], left: [], right: []};
for (let i = 0; i < meshes.skin.geometry.attributes.position.count; i++) { const w = weightsOf('skin', i); if ((w.head || 0) > .9) PART.head.push(i); for (const [s, S] of [['left', 'L'], ['right', 'R']]) if ((w[`fore.${S}`] || 0) > .2 && (w[`hand.${S}`] || 0) > .1) PART[s].push(i); }
function faceGap(pose, side) { apply(pose); av.root.updateMatrixWorld(true); const head = PART.head.map(i => posed('skin', i)); return Math.min(...PART[side].map(i => { const q = posed('skin', i); return Math.min(...head.map(h => h.distanceTo(q))); })); }
/* What is wrong with a finished technique: a list of sentences, empty when its hands are where the sources have them. */
function finish(h, a, pose = h.pose) {
  const want = HEIGHTS[h.tradition][a.type], wrong = []; if (!want || a.edge === 'inner' || a.detail === 'twisting') return null;
  const side = a.side === 'both' ? h.lead : a.side, m = hand(pose, side), o = hand(pose, other(side)), over = (p, mark) => p[1] - pose.pelvis[1] - MARKS[mark], cm = v => (v * 100).toFixed(0) + ' cm';
  const say = (what, got, range) => { if (!within(got, range)) wrong.push(`${h.where}, ${a.type}: ${what} ${got > 3 ? got.toFixed(0) : cm(got)}, not ${range.map(x => (x > 3 || x < -3 ? x.toFixed(0) : cm(x))).join(' to ')} (${want.from.map(f => SOURCES[f]).join(', ')})`); };
  if (want.point) say(`the ${want.point} over the ${want.mark}`, over(m[want.point], want.mark), want.by);
  if (want.arm) say('the elbow is at', m.arm, want.arm);
  if (want.between) say('the fist over the hips', m.fist[1] - pose.pelvis[1], want.between);
  if (want.face) say('the wrist from the head', faceGap(pose, side), want.face);
  if (want.thigh && h.stance === (h.tradition === 'itf' ? 'walking' : 'front')) say('the fist from the thigh', m.thigh, want.thigh);
  if (want.other) say(`the other ${want.other.point} over the ${want.other.mark}`, over(o[want.other.point], want.other.mark), want.other.by);
  return wrong;
}
// (Of two techniques in one movement the first is looked at when it lands, with the step.)
const landing = h => (h.plan.first ? {...h, pose: motions[h.where.split(' ')[0]].poseAtTime(h.plan.start + .46 * h.plan.duration)} : h);
const techniques = held.flatMap(h => h.acts.filter(a => !h.oneLeg && (a.side === 'both' || a.side) && finish(h, a)).map(a => [h.plan.first?.actions?.some(b => b.type === a.type && b.side === a.side) ? landing(h) : h, a]));

test('every common punch and block ends at the height, reach and elbow angle its sources give', () => {
  assert.deepEqual(techniques.flatMap(([h, a]) => finish(h, a)), []);
  assert.ok(techniques.length > 270, `${techniques.length} techniques`);
  // An arm carried a hand's width too high, too low or too close to the body is seen (negative control).
  const moved = (h, a, by) => { const side = a.side === 'both' ? h.lead : a.side, arm = h.pose.arms[side], d = rotY(by, h.facing); return {...h.pose, arms: {...h.pose.arms, [side]: {...arm, elbow: add(arm.elbow, scale(d, .5)), wrist: add(arm.wrist, d)}}}; };
  for (const by of [[0, .13, 0], [0, -.13, 0]]) { const missed = techniques.filter(([h, a]) => HEIGHTS[h.tradition][a.type].point && !finish(h, a, moved(h, a, by)).length); assert.deepEqual(missed.map(([h, a]) => `${h.where} ${a.type}`), [], `${by}`); }
});

/* What is wrong with the hands of a movement at a pose on its way, as a starting position: a list of sentences. */
function prepared(h, a, pose) {
  const want = PREPARED[a.type]; if (!want || h.tradition !== 'wt' || (want.edge === 'outer' && a.edge === 'inner') || a.path || a.assisted || a.mode) return null;
  const wrong = [], side = a.side === 'both' ? h.lead : a.side, s = side === 'left' ? 1 : -1, steps = Math.hypot(...sub(h.plan.after.feet.left.pos, h.plan.before.feet.left.pos)) + Math.hypot(...sub(h.plan.after.feet.right.pos, h.plan.before.feet.right.pos)) > .15;
  for (const [who, sd] of [['me', side], ['other', other(side)]]) {
    const w = want[who], m = hand(pose, sd), o = pose.arms[other(sd)], at = rotY(sub(m.wrist, pose.pelvis), -(pose.chestYaw ?? pose.yaw)), name = `${h.where}, ${a.type} drawn back: the ${who === 'me' ? 'working' : 'other'} hand`; if (who === 'other' && want.stepping && !steps) continue;
    const say = (what, got, range) => { if (!within(got, range)) wrong.push(`${name} ${what} ${got.toFixed(2)}, not ${range.map(x => x.toFixed(2)).join(' to ')}`); };
    if (w.height) say('is over the hips by', at[1], w.height);
    if (w.across) say('is across by', at[0] * s, w.across);
    if (w.ahead) say('is ahead by', at[2], w.ahead);
    if (w.arm) say('has its elbow at', m.arm, w.arm);
    if (w.near) { const [part, most] = w.near, p = part === 'otherShoulder' ? o.shoulder : part === 'otherElbow' ? o.elbow : add(o.shoulder, [0, -.12, 0]); say(`is from the ${part}`, len(sub(m.fist, p)) , [0, most]); }
    if (w.palm) { const up = palmOf(pose, sd).palm[1] * (w.palm === 'up' ? 1 : -1); say(`has its palm ${w.palm} by`, up, [.3, 1.01]); }
  }
  return wrong;
}

test('in the Kukkiwon forms the hands start where the scoring guidelines have them', () => {
  const list = held.flatMap(h => h.acts.filter(a => !a.phase && !h.plan.first && h.plan.entry?.spin !== true && (a.side === 'both' || a.side)).map(a => [h, a])).filter(([h, a]) => prepared(h, a, h.pose));
  // At some moment on the way both hands are there; if at none, say what was wrong at the best one.
  const wrong = list.flatMap(([h, a]) => { let best = null; for (let t = h.plan.start + .1; t < h.plan.at && best?.length !== 0; t += 1 / 30) { const x = prepared(h, a, motions[h.where.split(' ')[0]].poseAtTime(t)); if (!best || x.length < best.length) best = x; } return best; });
  assert.deepEqual(wrong, []);
  assert.ok(list.length > 120, `${list.length} techniques`);
  // The finished pose is not a wind-up: nearly every one is seen as wrong (negative control).
  const same = list.filter(([h, a]) => !prepared(h, a, h.pose).length); assert.deepEqual(same.map(([h, a]) => `${h.where} ${a.type}`), []);
});
