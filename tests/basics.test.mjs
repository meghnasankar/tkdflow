/* The pages of the basic techniques (techniques/*.html): they are in step with layout/basics.json, every sentence has a text behind it, what the
   steps say is what the figure does, every linked pose shows the technique, and the figure comes, stops and stays away as on the quiz page. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { register } from 'node:module';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { allSources, basics, firstForm, isOwn, motionOf, outputs, pageFile, posesOf, renderPage, saidOf, sourcesOf, stillFile } from '../scripts/build-basics.mjs';
import { problems } from '../scripts/render-basic-stills.mjs';
import { buildTechniqueIndex, groupKey, lessonPoses } from '../scripts/build-technique-index.mjs';
import { kickClip } from '../js/animation/sparring-kicks.js';
import { lessonMotion } from '../js/animation/move-clip.js';
import { prepareSite, searchSite } from '../js/lib/site-search.js';

register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  if (!/animation\\/move-view\\.js$/.test(s)) return next(s, c);
  return { url: 'data:text/javascript,' + encodeURIComponent('export const createMoveView = (...a) => globalThis.__view(...a);'), shortCircuit: true };
}`));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const data = basics(), { techniques } = data, bySlug = (slug) => techniques.find((t) => t.slug === slug);
const region = (html) => html.slice(html.indexOf('<!-- basic -->'), html.indexOf('<!-- /basic -->'));
const until = async (ok, what) => { for (let i = 0; i < 1000; i++) { if (ok()) return; await new Promise((done) => setTimeout(done, 5)); } assert.fail(`never happened: ${what}`); };

test('the pages, their entries and the overview are what the data file says', () => {
  for (const [file, text] of outputs(data)) assert.equal(read(file), text, `${file} is out of date (npm run sync)`);
  assert.deepEqual(readdirSync(new URL('../techniques/', import.meta.url)).sort(), techniques.map((t) => `${t.slug}.html`).sort());
  const { scripts } = JSON.parse(read('package.json')), order = scripts.sync.split(' && ');
  assert.ok(order.indexOf('node scripts/build-basics.mjs') >= 0 && order.indexOf('node scripts/build-basics.mjs') < order.indexOf('node scripts/sync-layout.mjs'));
  assert.ok(scripts.check.includes('node scripts/build-basics.mjs --check'));
});

test('every technique has its name three times, four to six steps, three or four points for the mirror, and its mistakes', () => {
  for (const t of techniques) {
    const html = region(read(pageFile(t)));
    assert.match(t.hangul, /^[가-힣 ]+$/); assert.ok(html.includes(`<h1>${t.called || t.name}</h1>`) && html.includes(`<span lang="ko">${t.hangul}</span> · ${t.roman}`), t.slug);
    assert.ok(t.steps.length >= 4 && t.steps.length <= 6 && t.check.length >= 3 && t.check.length <= 4 && t.mistakes.length, t.slug);
    assert.ok(html.indexOf('Learn it with an instructor') < html.indexOf('id="bt-figure"') && html.indexOf('id="bt-figure"') < html.indexOf('Step by step'), 'care, figure, steps');
    for (const { text } of saidOf(t)) assert.ok(html.replaceAll('&quot;', '"').includes(text), `${t.slug}: ${text}`);
  }
});

test('every sentence has an official text with its page behind it, and the page links to all of them', () => {
  for (const t of techniques) {
    const html = read(pageFile(t));
    for (const said of [t.use, ...t.steps, ...(t.part ? [...t.part.steps, t.part.check] : []), ...t.check, ...t.mistakes]) assert.ok(sourcesOf(said.from).length || said.from === 'figure', `${t.slug}: ${said.text}`);
    for (const mistake of t.mistakes) assert.ok(sourcesOf(mistake.from).length, `a mistake that no text names: ${mistake.text}`);
    // A step without a text may only say which foot steps; for the rest it has to say itself that it is the figure's way.
    for (const step of t.steps) if (step.from === 'figure') assert.match(step.text, /figure|^Start with your|^Start in a|^Step forward with|^Stand (?:in|with)/, `${t.slug}: ${step.text}`);
    for (const said of t.schools) if (!said.from) assert.match(said.text, /don’t say/);
    const sources = allSources(t, data); assert.ok(sources.length >= 3, t.slug);
    for (const s of sources) if (s.web) assert.ok(html.includes(`<a href="${s.url}" target="_blank" rel="noopener noreferrer"><cite>${s.title}</cite></a>`), `${t.slug}: ${s.id}`); else { assert.ok(s.pages.length && s.pages.every((n) => n > 0), s.id); for (const n of s.pages) assert.ok(html.includes(`<a href="${s.url}${s.printed ? '' : `#page=${n}`}" target="_blank" rel="noopener noreferrer">${n - (s.before || 0)}</a>`), `${t.slug}: ${s.id} ${n}`); }
  }
  assert.throws(() => allSources({ ...techniques[0], use: { text: '', from: 'nobody 3' } }, data), /not in the list/);
});

/* ── what the steps say is what the figure does ── */
const DEG = 180 / Math.PI, around = (value, want, by, what) => assert.ok(Math.abs(value - want) <= by, `${what}: ${value.toFixed(2)}, not about ${want}`);
const angle = (a, b, c) => { const u = a.map((v, i) => v - b[i]), v = c.map((w, i) => w - b[i]); return Math.acos(u.reduce((sum, x, i) => sum + x * v[i], 0) / Math.hypot(...u) / Math.hypot(...v)) * DEG; };
/** The figure of a page at a part (0 to 1) of its move: meters to its left, up and to the front of its hips; the turn of the feet to the front. */
function figure(slug, part) {
  const { form, pose, turn: _ } = bySlug(slug).figure, motion = motionOf(form), { start, duration } = motion.CHAPTERS[pose - 1], face = motion.referencePlans[pose - 1].after.facing;
  const p = motion.movementSampler(pose - 1)(start + part * duration), a = face / DEG;
  const seen = ([x, y, z]) => { const dx = x - p.pelvis[0], dz = z - p.pelvis[2]; return [dx * Math.cos(a) - dz * Math.sin(a), y, dx * Math.sin(a) + dz * Math.cos(a)]; };
  const side = (s) => {
    const arm = p.arms[s], leg = p.legs[s], wrist = seen(arm.wrist), elbow = seen(arm.elbow), long = Math.hypot(...wrist.map((v, i) => v - elbow[i]));
    return { shoulder: seen(arm.shoulder), elbow, wrist, fist: wrist.map((v, i) => v + (v - elbow[i]) / long * 0.09), bend: angle(arm.shoulder, arm.elbow, arm.wrist), open: arm.open || 0, roll: arm.roll,
      foot: seen(leg.ankle), kneeAt: seen(leg.knee), knee: 180 - angle(leg.hip, leg.knee, leg.ankle), out: ((leg.yaw - face + 540) % 360) - 180, heel: leg.pitch || 0 };
  };
  return { left: side('left'), right: side('right'), chest: p.chestYaw - face, hip: p.pelvis[1], kneeUp: Math.max(p.legs.left.knee[1], p.legs.right.knee[1]) };
}
const FOOT = 0.26;
test('a length in feet can’t be taken for the measure of 12 inches', () => {
  for (const t of techniques) for (const { text } of saidOf(t)) assert.doesNotMatch(text, /\b(?:one|two|three|\d+) (?:feet|foot)\b/, `${t.slug}: ${text}`);
  assert.match(bySlug('horse-stance').steps[1].text, /as long as two of your own feet/);
});
test('two pages don’t call the same bend by different names', () => {
  const bend = (slug, side) => figure(slug, 1)[side].bend; around(bend('knifehand-strike', 'left'), bend('palm-block', 'right'), 5, 'the two elbows');
  for (const { text } of saidOf(bySlug('knifehand-strike'))) assert.doesNotMatch(text, /little bent/);
});
test('the stances: length, width, feet and knees', () => {
  const walk = figure('walking-stance', 1); assert.ok(walk.right.foot[2] > walk.left.foot[2]);
  around((walk.right.foot[2] - walk.left.foot[2]) / FOOT, 2, 0.4, 'about one foot between the toes and the heel'); for (const s of ['left', 'right']) assert.ok(walk[s].knee < 12, 'straight');
  around(walk.right.out, 0, 2, 'front foot'); assert.ok(Math.abs(walk.left.out) > 10 && Math.abs(walk.left.out) <= 31);
  const front = figure('front-stance', 1), long = front.right.foot[2] - front.left.foot[2]; around(long / (walk.right.foot[2] - walk.left.foot[2]), 1.5, 0.15, 'one and a half steps');
  assert.ok(front.right.knee > 30 && front.left.knee < 12); around(Math.abs(front.left.out), 30, 2, 'back foot'); around(front.left.heel, 0, 2, 'back heel');
  const back = figure('back-stance', 1); assert.ok(back.left.foot[2] > back.right.foot[2]); around(back.left.out, 0, 2, 'front foot'); around(back.right.out, -90, 2, 'back foot to the right');
  assert.ok(back.right.knee > back.left.knee && back.left.knee > 15); around(back.left.heel, 0, 2, 'front heel');
  const horse = figure('horse-stance', 1); around((horse.left.foot[0] - horse.right.foot[0]) / FOOT, 2.2, 0.3, 'two feet between them'); for (const s of ['left', 'right']) { around(horse[s].out, 0, 2, 'straight ahead'); assert.ok(horse[s].knee > 45); }
  const tiger = figure('tiger-stance', 1); assert.ok(tiger.left.foot[2] > tiger.right.foot[2] && tiger.left.heel > 40); around(tiger.right.out, -30, 2, 'back foot'); around(tiger.right.heel, 0, 2, 'back heel');
});
test('the hands: where they start, their way and where they stop', () => {
  let from = figure('low-block', 0.5), to = figure('low-block', 1);
  around(from.right.fist[0], from.left.shoulder[0], 0.12, 'at the other shoulder'); around(from.right.fist[1], from.left.shoulder[1], 0.1, 'as high as it'); assert.ok(from.left.fist[1] < from.left.elbow[1] && from.left.fist[2] > 0.3, 'the other arm in front of the belly');
  assert.ok(to.right.bend > 150); around(to.right.fist[0], to.right.foot[0], 0.12, 'above the thigh'); assert.ok(to.left.fist[2] < 0.1, 'the other fist at the hip');
  from = figure('inward-block', 0.5); to = figure('inward-block', 1);
  assert.ok(from.left.fist[0] > from.left.shoulder[0] + 0.2 && from.left.fist[1] > from.left.shoulder[1] && from.left.elbow[1] < from.left.wrist[1]); around(from.left.bend, 85, 12, 'a corner');
  around(to.left.wrist[0], 0, 0.06, 'the middle'); around(to.left.fist[1], to.left.shoulder[1], 0.06, 'as high as the shoulder'); around(to.left.bend, 105, 15, 'a corner or a little wider');
  from = figure('palm-block', 0.5); to = figure('palm-block', 1);
  assert.ok(from.right.fist[0] < -0.2 && from.right.fist[1] > from.right.shoulder[1], 'up and to the side'); assert.ok(figure('palm-block', 0).left.foot[2] > figure('palm-block', 0).right.foot[2] && to.left.foot[2] < to.right.foot[2], 'the left foot goes back');
  around(to.right.wrist[0], 0, 0.08, 'the middle'); assert.ok(to.right.wrist[1] < to.right.shoulder[1] - 0.15 && to.right.wrist[1] > 1, 'below the breastbone'); around(to.right.bend, 105, 15.5, 'a corner or a little wider');
  from = figure('middle-punch', 0.4); to = figure('middle-punch', 1);
  assert.ok(from.left.fist[2] < 0.12 && from.left.fist[1] < 1.05, 'at the hip'); assert.ok(to.right.fist[2] < 0.15 && to.right.fist[1] < 1.05, 'the other fist at the hip');
  for (const part of [0, 0.2, 0.4]) {   // the other arm is stretched out at the target until the punch begins
    const { right } = figure('middle-punch', part); assert.ok(right.bend > 150 && right.fist[2] > 0.6, 'stretched out'); around(right.fist[0], 0, 0.05, 'in front of the middle'); around(right.fist[1], to.left.fist[1], 0.05, 'as high as the punch');
  }
  const [begin, end] = [0, 1].map((part) => figure('middle-punch', part)); for (const s of ['left', 'right']) around(begin[s].foot[2], end[s].foot[2], 0.03, 'no step'); assert.ok(end.right.foot[2] - end.left.foot[2] > 0.7 && end.right.knee > 30 && end.left.knee < 12, 'a front stance'); assert.ok(to.left.bend > 150); around(to.left.fist[0], 0, 0.05, 'the middle');
  for (let part = 0.4; part <= 1; part += 0.05) {   // how far beside the shoulder, seen from the chest
    const { left, chest } = figure('middle-punch', part), [x, , z] = left.elbow.map((v, i) => v - left.shoulder[i]), beside = x * Math.cos(chest / DEG) - z * Math.sin(chest / DEG);
    assert.ok(beside < 0.14, `the elbow stays within a hand’s width of the side, also at ${part.toFixed(2)}: ${beside.toFixed(2)}`);
  }
  from = figure('knifehand-strike', 0.5); to = figure('knifehand-strike', 1);
  assert.ok(from.left.fist[0] > 0.25 && from.left.fist[1] > from.left.shoulder[1] + 0.1, 'beside the head'); around(to.left.wrist[0], 0, 0.06, 'the middle'); assert.ok(to.left.fist[1] > to.left.shoulder[1] && to.left.fist[1] < to.left.shoulder[1] + 0.14, 'neck'); around(to.left.bend, 118, 15, 'still bent');
});
const reach = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), LIP = 0.225;   // (the upper lip is about 22 cm above the shoulders)
const PARTS = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 1], wayOf = (slug) => PARTS.map((part) => figure(slug, part));
const atHip = (arm, what) => assert.ok(arm.fist[2] < 0.1 && arm.fist[1] < arm.shoulder[1] - 0.4, `${what}: the other fist at the hip`);
test('the high block: from the belt up close to the body and the face, the fist first', () => {
  const [from, ...way] = wayOf('high-block'), to = way.at(-1);
  assert.ok(from.right.fist[0] > 0.1, 'across'); around(from.right.fist[1], to.left.fist[1], 0.05, 'as low as the belt'); around(from.left.fist[1], from.left.shoulder[1], 0.08, 'the other arm as high as the shoulders');
  for (const { right } of way) if (right.fist[1] > 1.1 && right.fist[1] < 1.7) assert.ok(right.fist[2] < 0.32, `the fist is close to her at ${right.fist[1].toFixed(2)}`);
  // The elbow waits until the fist has gone by, and stays below it from there.
  const fine = Array.from({ length: 51 }, (_, k) => figure('high-block', 0.5 + k / 100).right), passed = fine.findIndex((arm) => arm.fist[1] > arm.elbow[1]), risen = fine[passed].elbow[1] - fine[0].elbow[1];
  assert.ok(risen < 0.08, `the elbow has gone up ${(risen * 100).toFixed(0)} cm before the fist is above it`); for (const arm of fine.slice(passed)) assert.ok(arm.fist[1] > arm.elbow[1], 'the fist stays above the elbow');
  around(to.right.wrist[0], 0, 0.06, 'the middle of the forehead'); assert.ok(to.right.wrist[1] > to.right.shoulder[1] + 0.25); around(to.right.wrist[2], 0.25, 0.04, 'a fist in front of it'); atHip(to.left, 'high block');
});
test('the outward blocks: from the other elbow in a curve as high as the lip, then down to the shoulder', () => {
  for (const [slug, s, o] of [['outward-block', 'right', 'left'], ['knifehand-block', 'left', 'right'], ['double-knifehand-block', 'right', 'left']]) {
    const [from, ...way] = wayOf(slug), to = way.at(-1), open = slug === 'outward-block' ? 0 : 0.08, tip = (arm) => arm.fist.map((v, i) => v + (v - arm.wrist[i]) / 0.09 * open);   // the fingers are longer than the fist
    assert.ok(Math.sign(from[s].fist[0]) !== Math.sign(to[s].fist[0]), `${slug}: it starts on the other side`);
    if (slug.startsWith('double')) { around(from[s].fist[1], 0.97, 0.04, 'in front of the belt'); around(from[o].fist[1], from[o].shoulder[1], 0.08, 'the other hand as high as the shoulder'); assert.ok(from[o].bend < 120, 'bent'); }
    else { assert.ok(reach(from[s].wrist, from[o].elbow) < 0.23, `${slug}: near the elbow`); around(from[o].fist[1], from[o].shoulder[1], 0.08, 'the other arm as high as the shoulders'); }
    around(Math.max(...way.map((p) => tip(p[s])[1])) - to[s].shoulder[1], LIP, 0.06, `${slug}: the top of the curve`);
    around(tip(to[s])[1], to[s].shoulder[1], 0.07, `${slug}: as high as the shoulder`); around(to[s].bend, 105, 15, 'a corner or a little wider'); assert.ok(to[s].elbow[1] < to[s].wrist[1], 'the elbow points down');
    if (slug.startsWith('double')) { const [x, , z] = to[o].wrist, turned = to.chest / DEG; around(x * Math.cos(turned) - z * Math.sin(turned), 0, 0.05, 'the other hand in front of the middle of the chest, which is turned'); assert.ok(z * Math.cos(turned) + x * Math.sin(turned) > 0.2 && to[o].wrist[1] < to[o].shoulder[1] - 0.12 && to[o].wrist[1] > 1.1); } else atHip(to[o], slug);
  }
  assert.ok(figure('outward-block', 0).right.foot[2] > 0.4); around(figure('outward-block', 0).right.foot[2], figure('outward-block', 1).right.foot[2], 0.02, 'no step');
});
test('the spearhand: one hand presses while the other thrusts, and the elbow ends on its back', () => {
  const [from, ...way] = wayOf('spearhand-thrust'), to = way.at(-1);
  assert.ok(from.right.fist[2] < 0.22 && from.right.fist[1] < 1, 'at the hip'); assert.ok(from.left.fist[1] > from.left.shoulder[1] - 0.1, 'in front of the chest');
  const done = (p, s) => reach(p[s].wrist, from[s].wrist) / reach(to[s].wrist, from[s].wrist), middle = way.filter((p) => done(p, 'right') > 0.25 && done(p, 'right') < 0.75);
  assert.ok(middle.length && middle.every((p) => p.left.wrist[1] < from.left.wrist[1] - 0.03 && p.left.wrist[1] > to.left.wrist[1] - 0.06), 'halfway the other hand is on its way down');
  around(to.right.fist[0], 0, 0.06, 'the middle'); assert.ok(to.right.bend > 145 && to.right.fist[1] < to.right.shoulder[1] - 0.1); assert.ok(to.left.fist[1] < to.right.elbow[1] && reach(to.left.fist, to.right.elbow) < 0.16, 'under the elbow');
});
test('the backfist: under the other armpit, up between that arm and the body, to the lip', () => {
  const [from, ...way] = wayOf('backfist'), to = way.at(-1);
  assert.ok(from.right.fist[0] > 0.15 && from.right.fist[1] < from.left.shoulder[1] - 0.1 && from.left.fist[1] > from.right.fist[1] + 0.1, 'under the armpit, below the other arm');
  for (const p of way.slice(0, 4)) assert.ok(p.right.fist[2] < p.left.fist[2] + 0.05, 'between the other arm and the body');
  around(to.right.fist[0], 0, 0.05, 'the middle'); around(to.right.fist[1] - to.right.shoulder[1], LIP, 0.08, 'as high as the lip'); around(to.right.bend, 100, 10, 'a little wider than a corner'); atHip(to.left, 'backfist');
});
test('the elbow strike: the fist waits at the hip and stays close, the elbow comes around to the jaw', () => {
  const [from, ...way] = wayOf('elbow-strike'), to = way.at(-1); atHip(from.right, 'elbow strike');
  assert.ok(Math.min(...way.map((p) => p.right.elbow[0])) < from.right.elbow[0] - 0.1, 'around the side'); for (const p of way) assert.ok(Math.hypot(p.right.fist[0], p.right.fist[2]) < 0.4, 'the fist stays close');
  around(to.right.elbow[0], 0, 0.05, 'the middle'); around(to.right.elbow[1] - to.right.shoulder[1], 0.14, 0.03, 'as high as the jaw'); assert.ok(to.right.elbow[2] > to.right.shoulder[2] + 0.15, 'to the front');
});
const SOFT = 0.27, overHip = (p, y) => y - p.hip;   // (the soft spot below the breastbone is about 27 cm above the hips)
test('the high punch and the palm strike: from the hip straight to the face or the chin, while the other hand goes back', () => {
  let [from, ...way] = wayOf('high-punch'), to = way.at(-1);
  assert.ok(from.right.fist[1] < 1.05 && from.right.fist[2] < 0.25, 'at the hip'); for (const part of [0.5, 0.55, 0.6]) { const { left } = figure('high-punch', part); assert.ok(left.bend > 140 && left.fist[2] > 0.5, 'the other arm is out'); assert.ok(left.fist[1] - left.shoulder[1] > 0.13 && left.fist[1] - left.shoulder[1] < 0.27, 'as high as the face'); }
  around(to.right.fist[0], 0, 0.05, 'the middle'); around(to.right.fist[1] - to.right.shoulder[1], 0.19, 0.06, 'the face'); assert.ok(to.right.bend > 150); atHip(to.left, 'high punch'); assert.ok(to.right.foot[2] > to.left.foot[2] + 0.7, 'the right foot in front');
  [from, ...way] = wayOf('palm-strike'); to = way.at(-1);
  assert.ok(from.left.fist[1] < 1 && from.left.fist[2] < 0.25, 'at the hip'); assert.ok(from.right.bend < 125 && from.right.fist[2] > 0.3, 'the other arm is bent in front');
  around(to.left.wrist[0], 0, 0.06, 'the middle'); around(to.left.wrist[1] - to.left.shoulder[1], 0.13, 0.05, 'the heel of the hand at the chin'); assert.ok(to.left.open > 0.95); atHip(to.right, 'palm strike'); assert.ok(to.left.foot[2] > to.right.foot[2] + 0.7 && to.right.knee < 12, 'a front stance with a straight back leg');
});
test('the knee strike: open hands reach out with bent elbows, the knee is above the hip, and fists end below it', () => {
  const from = figure('knee-strike', 0.5), to = figure('knee-strike', 1);
  for (const s of ['left', 'right']) { assert.ok(from[s].open > 0.95, 'open'); assert.ok(from[s].fist[1] > from[s].shoulder[1] + 0.1 && from[s].fist[2] > 0.4 && from[s].bend < 150, 'as if they took hold of a head'); assert.equal(to[s].open, 0, 'fists'); assert.ok(to[s].fist[1] < to.kneeUp - 0.1 && to[s].fist[2] > 0.25, 'below the knee, beside the shin'); }
  assert.ok(to.right.kneeAt[1] > to.hip + 0.1, 'clearly higher than the hip'); assert.ok(to.left.fist[0] > to.right.foot[0] && to.right.fist[0] < to.right.foot[0], 'one on each side'); around(to.left.heel, 0, 2, 'the standing heel');
});
test('the uppercuts: two fists from the hips to the ribs, and one slow fist past the chest to the chin', () => {
  let from = figure('double-uppercut', 0.6), to = figure('double-uppercut', 1);
  for (const s of ['left', 'right']) { assert.ok(from[s].fist[2] < 0.12 && from[s].fist[1] < 1, 'at the hip'); around(overHip(to, to[s].fist[1]), SOFT, 0.06, 'the ribs'); assert.ok(to[s].bend > 95 && to[s].bend < 125, 'a little wider than a right angle'); }
  around(to.right.out, -45, 2, 'the front foot'); assert.ok(to.left.heel > 30 && to.left.foot[2] < to.right.foot[2], 'the left foot behind on its ball');
  from = figure('pulling-uppercut', 0.4); to = figure('pulling-uppercut', 1);
  around(overHip(from, from.right.fist[1]), SOFT, 0.06, 'it starts below the breastbone'); let low = 0; for (const p of wayOf('pulling-uppercut')) { assert.ok(p.right.fist[1] >= low - 0.01, 'only up'); low = p.right.fist[1]; }
  around(to.right.fist[0], 0, 0.05, 'the middle'); assert.ok(to.right.fist[1] > to.right.shoulder[1] && to.right.bend < 100, 'the chin'); assert.ok(reach(to.left.fist, to.right.shoulder) < 0.24, 'the other fist at the shoulder');
  const { duration } = motionOf('taegeuk-8').CHAPTERS[10]; assert.ok(duration >= 7 && duration <= 10, `slow: ${duration}`);
});
test('the scissor block and the opening block: the arms cross in front of the chest and end as high as the steps say', () => {
  let from = figure('scissor-block', 0.6), middle = figure('scissor-block', 0.7), to = figure('scissor-block', 1);
  assert.ok(reach(from.left.fist, from.right.shoulder) < 0.25, 'the left fist at the right shoulder'); assert.ok(from.right.fist[0] > 0, 'the right fist on the left side'); around(from.left.elbow[1] - from.right.fist[1], 0.1, 0.05, 'one fist below the left elbow'); around(from.right.roll, figure('outward-block', 0.45).right.roll, 10, 'the palm up, as before the single outward block'); assert.ok(reach(middle.left.wrist, middle.right.wrist) < 0.2 && middle.left.wrist[2] > 0.3, 'they pass each other in front of the chest');
  around(to.right.fist[1], to.right.shoulder[1], 0.05, 'the shoulder'); assert.ok(to.right.fist[0] < 0 && to.right.fist[0] > to.right.shoulder[0] - 0.06, 'not outside the body'); around(to.right.bend, 95, 15, 'bent'); around(to.left.fist[0], to.left.foot[0], 0.08, 'above the thigh'); assert.ok(to.left.fist[1] < 1);
  around(figure('scissor-block', 0).left.foot[2], to.left.foot[2], 0.04, 'no step');
  middle = figure('opening-block', 0.7); to = figure('opening-block', 1);
  assert.ok(reach(middle.left.wrist, middle.right.wrist) < 0.2, 'crossed'); assert.ok(middle.left.wrist[2] > middle.right.wrist[2] + 0.05, 'the left arm is on the outside'); assert.ok(to.left.foot[2] > to.right.foot[2] + 0.7);
  for (const s of ['left', 'right']) { around(to[s].fist[1], to[s].shoulder[1], 0.05, 'the shoulders'); around(Math.abs(to[s].fist[0]), Math.abs(to[s].shoulder[0]), 0.06, 'as far apart as the shoulders'); assert.ok(to[s].elbow[1] < to[s].wrist[1] - 0.1, 'the elbow points down'); }
});
test('the diamond block: the arms cross, one goes up to the forehead and one down to the side, slowly, on one bent leg', () => {
  const from = figure('diamond-block', 0.4), to = figure('diamond-block', 1);
  assert.ok(reach(from.right.fist, from.left.shoulder) < 0.4 && from.right.fist[0] > 0.1, 'the right fist near the left shoulder'); assert.ok(from.left.fist[1] < 1 && from.left.fist[0] < 0, 'the left fist low in front of the belly');
  around(to.left.wrist[0], 0, 0.06, 'the middle of the forehead'); assert.ok(to.left.wrist[1] > to.left.shoulder[1] + 0.28); around(to.left.wrist[2], 0.25, 0.04, 'a fist in front of it'); assert.ok(to.right.fist[1] < 0.95, 'low'); around(to.right.fist[0], -0.28, 0.05, 'beside the body, as in the low block to the side');
  assert.ok(to.left.knee > 45 && to.right.kneeAt[2] > 0.25, 'the standing knee is bent, the other one points to the front');
  const { duration } = motionOf('keumgang').CHAPTERS[18]; assert.ok(duration >= 7 && duration <= 11, `slow: ${duration}`);
});
test('the cross stance and the crane stance: feet, knees and heels', () => {
  const cross = figure('cross-stance', 1), crane = figure('crane-stance', 1), horse = figure('horse-stance', 1);
  assert.ok(figure('cross-stance', 0.7).left.foot[2] > figure('cross-stance', 0.7).right.foot[2]); around(cross.left.out, 45, 2, 'the front foot'); around(cross.left.heel, 0, 2, 'its heel'); assert.ok(cross.right.heel > 35, 'the back foot on its ball'); assert.ok(cross.right.foot[2] < cross.left.foot[2] - 0.12, 'behind'); for (const s of ['left', 'right']) assert.ok(cross[s].knee > 45, 'bent');
  around(crane.right.knee, horse.right.knee, 10, 'as low as a horse stance'); around(crane.right.out, 0, 2, 'straight ahead'); around(crane.left.foot[1], crane.right.kneeAt[1], 0.12, 'the foot at the knee'); assert.ok(crane.left.kneeAt[2] > 0.3, 'the knee to the front'); around(crane.left.kneeAt[1], crane.hip, 0.15, 'the thigh nearly level');
});
test('the kick: the hand waits far from the face, the knee comes first, the foot swings in and touches the hand', () => {
  const to = figure('target-kick', 1), parts = [0.5, 0.6, 0.7, 0.8].map((part) => figure('target-kick', part));
  for (const p of parts) assert.ok(p.left.bend > 145 && p.left.fist[2] > 0.4, 'the arm is almost straight');
  // Whoever holds the hand close to the face kicks at the face.
  assert.match(bySlug('target-kick').steps[0].text, /well away from it.*arm is almost straight/);
  for (const p of parts) assert.ok(Math.hypot(...p.left.fist.map((v, i) => v - to.left.fist[i])) < 0.05, 'the target hand does not move');
  assert.ok(parts[0].right.knee > 130, 'folded'); assert.ok(Math.min(...parts.map((p) => p.right.foot[0])) < to.right.foot[0] - 0.2, 'from the outside'); assert.ok(to.right.foot[1] > 1.4); around(to.left.heel, 0, 2, 'the standing heel');
});

test('front, side and roundhouse kick: the knee comes first, the foot goes its way, the standing foot turns with the kick', () => {
  const way = (slug, side) => { const at = (part) => figure(slug, part), other = side === 'left' ? 'right' : 'left', sign = side === 'left' ? -1 : 1; return { at, foot: (part) => at(part)[side].foot, bend: (part) => at(part)[side].knee, out: (part) => sign * at(part)[other].out, stands: at(1)[other] }; };
  const front = way('front-kick', 'right'), side = way('side-kick', 'left'), round = way('roundhouse-kick', 'right');
  for (const [kick, most] of [[front, 12], [side, 18], [round, 18]]) { assert.ok(kick.bend(0.55) > 130 && kick.bend(1) < 18, 'folded, then stretched'); assert.ok(kick.stands.knee < most, 'the standing leg'); around(kick.stands.heel, 0, 2, 'its heel is on the floor'); }
  assert.ok(figure('front-kick', 0).left.foot[2] > figure('front-kick', 0).right.foot[2] && figure('side-kick', 0).right.foot[2] > figure('side-kick', 0).left.foot[2] && figure('roundhouse-kick', 0).left.foot[2] > figure('roundhouse-kick', 0).right.foot[2], 'which foot starts in front');
  around(front.out(0.45), 0, 8, 'not before the knee is up'); around(front.out(1), 45, 2, 'half of a right angle'); around(side.out(1), 140, 2, 'side kick'); around(round.out(1), 135, 2, 'roundhouse kick');
  for (const part of [0.6, 0.7, 0.8, 1]) around(front.foot(part)[0], front.foot(1)[0], 0.06, 'straight to the front');
  for (const part of [0.68, 0.72, 0.76]) { around(round.foot(part)[1], round.foot(1)[1], 0.05, 'level'); assert.ok(round.foot(part)[0] < -0.1, 'from the side'); }
  const shoulder = figure('front-kick', 1).left.shoulder[1]; assert.ok(front.foot(1)[1] > 1 && front.foot(1)[1] < shoulder - 0.2, 'at the height of the belly'); assert.ok(round.foot(1)[1] > figure('roundhouse-kick', 1).left.shoulder[1], 'at the height of the face');
});

test('the jump front kick: the first foot stays up, the second one kicks higher in the air, and the landing is a step ahead on the ball of the foot', () => {
  const { form, pose } = bySlug('jump-front-kick').figure, motion = motionOf(form), { duration } = motion.CHAPTERS[pose - 1], sample = motion.movementSampler(pose - 1), { start } = motion.CHAPTERS[pose - 1];
  const way = Array.from({ length: 321 }, (_, k) => { const p = sample(start + k / 320 * duration); return { right: p.legs.right, left: p.legs.left, hips: p.pelvis[1] }; }), last = way.at(-1), top = way.findIndex((p) => p.left.ankle[1] > 1.5);
  assert.ok(way[0].right.ankle[1] > 1 && way[0].left.ankle[1] < 0.1, 'it starts with the first kick already out'); assert.ok(way.slice(0, top).every((p) => p.right.ankle[1] > 0.2), 'the right foot is not put down before the second kick');
  assert.ok(way.slice(0, top + 1).some((p) => p.left.ankle[1] > 0.2 && p.right.ankle[1] > 0.2), 'both feet are in the air'); assert.ok(last.left.ankle[1] > way[0].right.ankle[1] + 0.3, 'the second kick is the higher one');
  const land = way.findIndex((p, k) => k > top && p.right.ankle[1] < 0.13), step = Math.hypot(last.right.ankle[0] - way[0].left.ankle[0], last.right.ankle[2] - way[0].left.ankle[2]);
  assert.ok(land > top && way[land].right.pitch > 3, 'the ball of the foot first'); assert.ok(step > 0.25 && step < 0.6, `about one step: ${step.toFixed(2)} m`); assert.ok(last.left.ankle[1] > 1, 'it stops before the left foot comes down');
  assert.ok(Math.min(...way.slice(land).map((p) => p.hips)) < last.hips - 0.05, 'the knee bends');
  assert.deepEqual(posesOf(bySlug('jump-front-kick')).map((f) => [f.form.id, f.poses]), [['taegeuk-8', [5, 28]]]);
  assert.match(read('techniques/jump-front-kick.html'), /Ask your instructor to watch you from the side\./); assert.match(read('techniques/jump-front-kick.html').match(/<p class="bt-care">(.*)<\/p>/)[1], /isn’t slippery, with lots of room and nothing hard near you/);
});

test('a page tells you to learn the move slowly only if it can be done slowly: a jump can’t', () => {
  for (const t of techniques) assert.equal(/slowly/.test(read(pageFile(t)).match(/<p class="bt-care">(.*)<\/p>/)[1]), t.slug !== 'jump-front-kick', t.slug);
});

test('the finder leads to the page from its group, and to the jump front kick also from the one of Songahm 3, which says what differs', () => {
  const html = read('techniques.html'), group = (id) => html.split(`id="t-${id}"`)[1].split('</details>')[0], link = 'href="/techniques/jump-front-kick.html"';
  assert.ok(group('front-kick').includes(`${link}>How to do a jump front kick</a></p>`));
  assert.ok(group('jump-front-kick').includes(`${link}>How to do a jump front kick</a> (two kicks in one jump, as in Taegeuk 8)</p>`));
});

test('every kick page says at the top what to kick, and that nobody is near: the air, or your own hand if that is the target', () => {
  const kicks = techniques.filter((t) => t.group === 'kicks'); assert.ok(kicks.length >= 4);
  for (const t of kicks) {
    const top = read(pageFile(t)).match(/<p class="bt-care">(.*)<\/p>/)[1], ownHand = /your own open hand is the target/.test(t.use.text);
    assert.match(top, /nobody near you, and don’t snap the knee straight/, t.slug);
    assert.equal(/into the air/.test(top), !ownHand, `${t.slug}: ${top}`); assert.equal(/only your own hand/.test(top), ownHand, `${t.slug}: ${top}`);
  }
  assert.deepEqual(kicks.filter((t) => /your own hand/.test(t.care)).map((t) => t.slug), ['target-kick']);
});

test('a figure that moves otherwise is noticed by its still picture', () => {
  assert.deepEqual(problems(), [], 'run: node scripts/render-basic-stills.mjs, look at the pictures and read the page again');
  assert.deepEqual(problems([{ ...bySlug('low-block'), figure: { form: 'taegeuk-3', pose: 26, turn: 45 } }]), ['low-block']);
  for (const t of techniques) assert.ok(readFileSync(new URL(`../${stillFile(t)}`, import.meta.url)).length < 40000, 'small');
});

/* ── the forms ── */
test('every linked pose shows the technique, and none is left out by accident', () => {
  const forms = JSON.parse(read('data/forms.json')), used = [];
  for (const t of techniques.filter((x) => !isOwn(x))) {   // (the kicks for sparring are in no lesson: their own test is below)
    const links = [...region(read(pageFile(t))).matchAll(/href="\/([\w-]+)\.html\?pose=(\d+)#player"/g)].map(([, file, n]) => [forms.find((f) => f.lessonUrl === `${file}.html`), Number(n)]);
    assert.ok(links.length, t.slug);
    for (const [form, n] of links) {
      assert.equal(form.category, 'wt'); assert.ok(!t.except?.[form.id]?.includes(n), `${t.slug}: ${form.id} ${n}`);
      if (t.technique) assert.ok(lessonPoses(form)[n - 1].techniques.includes(groupKey(t.technique)), `${t.slug}: ${form.id} ${n}`);
      else { const plan = motionOf(form.id).referencePlans[n - 1]; assert.equal(plan.after.stance, t.stance, `${form.id} ${n}`); assert.ok(!plan.kick, `${form.id} ${n} ends on one leg`); }
    }
    const all = posesOf(t); used.push(all.length);
    assert.ok(all.some((f) => f.form.id === t.figure.form && f.poses.includes(t.figure.pose)), `${t.slug}: the figure's own pose is one of them`);
    for (const [form, numbers] of Object.entries(t.except || {})) { const has = lessonPoses(forms.find((f) => f.id === form)); for (const n of numbers) assert.ok(has[n - 1].techniques.includes(t.technique), `${t.slug}: ${form} ${n} needs no exception`); }
  }
  assert.ok(Math.max(...used) > 8, 'the longest lists are cut short'); assert.match(read('techniques/middle-punch.html'), /and \d+ more<\/span>/); assert.match(read('techniques/middle-punch.html'), /more WT forms have it too/);
});

test('the ways to a page: the finder, the glossary, the overview and the search', () => {
  const finder = read('techniques.html'), words = read('glossary.html'), site = prepareSite(JSON.parse(read('data/search-index.json')));
  assert.match(finder, /<a href="#basics">/); const overview = finder.slice(finder.indexOf('<!-- basics -->'), finder.indexOf('<!-- /basics -->'));
  for (const t of techniques) {
    const link = `href="/${pageFile(t)}"`; assert.ok(overview.includes(link), t.slug);
    const entry = words.slice(words.indexOf(`id="${t.glossary}"`)); assert.ok(entry.slice(0, entry.indexOf('</article>')).includes(link), `glossary: ${t.glossary}`);
    assert.ok(read(pageFile(t)).includes(`/glossary.html#${t.glossary}`));
    if (t.technique) { const group = finder.slice(finder.indexOf(`id="t-${t.technique.replaceAll(' ', '-')}"`)); assert.ok(group.slice(0, group.indexOf('</details>')).includes(link), t.technique); }
  }
  const jumps = [...overview.slice(0, overview.indexOf('<nav')).matchAll(/href="#(basics-[a-z]+)"[^>]*>([^<]+)</g)];
  assert.deepEqual(jumps.map(([, , name]) => name), ['Kicks', 'Blocks', 'Punches and strikes', 'Stances'], 'the kinds, before the long list');
  for (const [, id, name] of jumps) assert.ok(overview.includes(`<h3 id="${id}">${name}</h3>`), id);
  const first = (q) => searchSite(site, q).groups.find((g) => g.id === 'pages').items[0].href;
  for (const [asked, slug] of [['low block', 'low-block'], ['how to do a low block', 'low-block'], ['arae makgi', 'low-block'], ['아래막기', 'low-block'], ['momtong makgi', 'inward-block'], ['cat stance', 'tiger-stance'], ['crescent kick', 'target-kick'], ['ap seogi', 'walking-stance'], ['how to do a front kick', 'front-kick'], ['how to do a jump front kick', 'jump-front-kick'], ['flying kick', 'jump-front-kick'], ['ap chagi', 'front-kick'], ['yeop chagi', 'side-kick'], ['dollyeo chagi', 'roundhouse-kick']]) assert.equal(first(asked), `/techniques/${slug}.html`, asked);
  for (const [asked, group] of [['how to do a low block', 'pages'], ['How do I do a front stance?', 'pages'], ['low block', 'pages'], ['ap gubi', 'pages'], ['block', 'techniques']]) assert.equal(searchSite(site, asked).groups[0].id, group, asked);
  for (const [asked, slug] of [['high block', 'high-block'], ['how to do an elbow strike', 'elbow-strike'], ['eolgul makgi', 'high-block'], ['바깥막기', 'outward-block'], ['bakkat makgi', 'outward-block'], ['knifehand block', 'knifehand-block'], ['double knifehand block', 'double-knifehand-block'], ['spearhand', 'spearhand-thrust'], ['backfist', 'backfist'], ['palgup dollyeo chigi', 'elbow-strike']]) assert.equal(first(asked), `/techniques/${slug}.html`, asked);
  // The lists of poses and of texts are no answer of their own, and the index has to stay small.
  for (const page of JSON.parse(read('data/search-index.json')).pages.filter((p) => p.url.startsWith('/techniques/'))) assert.ok(page.parts.some((p) => p.at === 'bt-steps-title') && !page.parts.some((p) => /where|sources/.test(p.at)), page.url);
  for (const [asked, slug] of [['how to do a diamond block', 'diamond-block'], ['keumgang makki', 'diamond-block'], ['금강막기', 'diamond-block'], ['how to do a scissor block', 'scissor-block'], ['가위막기', 'scissor-block'], ['wedging block', 'opening-block'], ['hecheo makgi', 'opening-block'], ['how to do a high punch', 'high-punch'], ['eolgul jireugi', 'high-punch'], ['palm heel strike', 'palm-strike'], ['batangson chigi', 'palm-strike'], ['knee strike', 'knee-strike'], ['mureup chigi', 'knee-strike'], ['double uppercut', 'double-uppercut'], ['pulling uppercut', 'pulling-uppercut'], ['danggyeo jireugi', 'pulling-uppercut'], ['x stance', 'cross-stance'], ['kkoa seogi', 'cross-stance'], ['crane stance', 'crane-stance'], ['hakdari seogi', 'crane-stance'], ['학다리서기', 'crane-stance']]) assert.equal(first(asked), `/techniques/${slug}.html`, asked);
  // The mountain block has no page: the search leads to the lessons that show it.
  assert.equal(searchSite(site, 'how to do a mountain block').groups[0].items[0].href, '/techniques.html?q=mountain+block');
});

test('the kicks for sparring: the page says that no lesson has them, shows a movement of their own, and every way leads to it', () => {
  const own = techniques.filter(isOwn), lessons = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl); assert.deepEqual(own.map((t) => t.slug), ['back-kick', 'axe-kick']);
  const site = prepareSite(JSON.parse(read('data/search-index.json'))), finder = read('techniques.html'), words = read('glossary.html');
  for (const t of own) {
    const html = region(read(pageFile(t))), name = t.name.toLowerCase();
    assert.ok(html.includes(`data-move="${t.slug}"`) && !/data-form|undefined|\?pose=/.test(html), t.slug); assert.equal(kickClip(t.figure.move).id, t.slug);
    assert.match(html, new RegExp(`No lesson on this site has an? ${name}\\.`)); assert.match(html, /no organization has checked them/); assert.doesNotMatch(html, /Where it comes in the WT forms|This is how WT \(Kukkiwon\) schools do it/);
    for (const form of lessons) for (const { pose, techniques: shown } of lessonPoses(form)) assert.ok(!shown.includes(name) && !`${pose.korean}`.includes(t.hangul), `${form.id} has it: then the page has to say so`);
    for (const said of t.where) for (const [href] of said.links) { const [file, id] = href.slice(1).split(/[?#]/); assert.ok(read(file).length); if (href.includes('#')) assert.ok(read(file).includes(`id="${id}"`), href); if (href.includes('scenario=')) assert.ok(read('js/referee/scenarios.js').includes(`id: '${id.split('=')[1]}'`), href); }
    assert.ok(finder.includes(`href="/${pageFile(t)}" data-kind="kicks" data-names="${t.name}|`)); assert.ok(words.includes(`href="/${pageFile(t)}"`)); assert.ok(read('sitemap.xml').includes(pageFile(t)));
  }
  for (const [asked, slug] of [['back kick', 'back-kick'], ['spinning back kick', 'back-kick'], ['how to do a back kick', 'back-kick'], ['dwi chagi', 'back-kick'], ['뒤차기', 'back-kick'], ['axe kick', 'axe-kick'], ['ax kick', 'axe-kick'], ['how to do an axe kick', 'axe-kick'], ['naeryeo chagi', 'axe-kick'], ['내려차기', 'axe-kick']]) {
    const [group] = searchSite(site, asked).groups; assert.equal(group.id, 'pages', asked); assert.equal(group.items[0].href, `/techniques/${slug}.html`, asked);
  }
  // What could hurt somebody has two texts behind it.
  for (const said of [bySlug('back-kick').steps[1], bySlug('back-kick').steps[2], bySlug('axe-kick').mistakes[0], bySlug('axe-kick').part.steps[0]]) assert.ok(sourcesOf(said.from).length >= 2, said.text);
});

test('it is “a low block” and “an elbow strike” in every place that names a page', () => {
  assert.match(read('techniques/elbow-strike.html'), /<title>How to do an elbow strike in taekwondo/); assert.match(read('techniques/low-block.html'), /<title>How to do a low block in taekwondo/);
  for (const file of ['techniques.html', 'glossary.html', 'data/search-index.json']) { const text = read(file); assert.match(text, /[Hh]ow to do an elbow strike/, file); assert.match(text, /[Hh]ow to do a low block/, file); assert.doesNotMatch(text, /[Hh]ow to do a [aeio]/, file); }
});

test('what a beginner needs stands first; the techniques of the later forms have a list of their own, in the order of the forms', () => {
  const finder = read('techniques.html'), overview = finder.slice(finder.indexOf('<!-- basics -->'), finder.indexOf('<!-- /basics -->')), parts = overview.split(/<h3[^>]*>/).slice(1);
  assert.deepEqual(parts.map((part) => part.split('</h3>')[0]), [...data.groups.map((g) => g.name), 'Kicks for sparring', 'For the later forms']);
  assert.deepEqual(parts.at(-2).match(/\/techniques\/[\w-]+(?=\.html)/g), ['/techniques/back-kick', '/techniques/axe-kick']); assert.equal(parts.at(-2).match(/No form in our lessons has it/g).length, 2);
  const slugs = (part) => [...part.matchAll(/href="\/techniques\/([\w-]+)\.html"/g)].map(([, slug]) => slug), late = techniques.filter((t) => t.later);
  data.groups.forEach((g, i) => assert.deepEqual(slugs(parts[i]), techniques.filter((t) => t.group === g.id && !t.later && !isOwn(t)).map((t) => t.slug)));
  assert.deepEqual(slugs(parts.at(-1)).sort(), late.map((t) => t.slug).sort());
  const index = buildTechniqueIndex(), order = index.forms.map((f) => f.id), firsts = slugs(parts.at(-1)).map((slug) => order.indexOf(firstForm(bySlug(slug), index).id)); assert.deepEqual(firsts, [...firsts].sort((a, b) => a - b));
  for (const t of late) assert.ok(order.indexOf(firstForm(t, index).id) >= order.indexOf('taegeuk-5'), t.slug);
  // Each of them says when it comes, and a black-belt technique for which dan.
  for (const t of late) { const form = firstForm(t, index).id, html = read(pageFile(t)); assert.match(html, t.when ? new RegExp(`it comes first in Taegeuk ${form.at(-1)}\\.`) : form.startsWith('taegeuk') ? new RegExp(`It comes first in Taegeuk ${form.at(-1)}\\.`) : /You learn it with \w+, usually as a \d\w\w dan\./, t.slug); }
  for (const slug of ['diamond-block', 'palm-strike', 'crane-stance']) assert.match(read(`techniques/${slug}.html`), /You learn it with Keumgang, usually as a 2nd dan\./); assert.match(read('keumgang.html'), /usually 2nd dan black belt/);
  assert.doesNotMatch(read('techniques/low-block.html'), /It comes first|You learn it with/);
});

test('“first in” is not said where an earlier form has a variant of the technique with a longer name, unless that form is named too', () => {
  const index = buildTechniqueIndex(), wt = index.forms.filter((f) => f.style === 'wt').map((f) => f.id), overview = read('techniques.html').split('<!-- basics -->')[1], told = [];
  for (const t of techniques.filter((x) => x.later && x.technique)) {
    const first = wt.indexOf(firstForm(t, index).id), before = new Set(index.groups.filter((g) => g.key.endsWith(` ${t.technique}`)).flatMap((g) => g.forms.map((f) => f.id)).filter((id) => wt.includes(id) && wt.indexOf(id) < first));
    const use = read(pageFile(t)).split('id="bt-use-title"')[1].split('</section>')[0], card = overview.split(`href="/${pageFile(t)}"`)[1].split('</li>')[0];
    for (const id of before) { told.push(`${t.slug} ${id}`); const name = id.replace(/^taegeuk-/, 'Taegeuk '); assert.ok(use.includes(name), `${t.slug}: the page doesn’t name ${name}`); assert.ok(card.includes(name), `${t.slug}: the card doesn’t name ${name}`); }
  }
  assert.ok(told.includes('opening-block taegeuk-6'));
});

test('the page of the cross stance says of which of the two stances a point about the heels is, and that the front one ends differently in a text', () => {
  const t = bySlug('cross-stance'); for (const { text } of [...t.check, ...t.mistakes]) if (/heel/.test(text)) assert.match(text, /^In the rear cross stance, /);
  assert.ok(t.schools.some((s) => /front cross stance/.test(s.text) && /flat/.test(s.text) && s.from === 'wtf 12'));
  // Koryo 30: the right foot has crossed in front. It is flat, and the other one is on its ball, as the page says.
  const m = motionOf('koryo'), { start, duration } = m.CHAPTERS[29], { left, right } = m.movementSampler(29)(start + duration).legs; assert.ok(Math.abs(right.pitch || 0) < 2 && left.pitch > 35);
});

test('a word of the glossary that belongs to more than one page leads to all of them', () => {
  const words = read('glossary.html'), entry = (id) => { const from = words.slice(words.indexOf(`id="${id}"`)); return from.slice(0, from.indexOf('</article>')); };
  for (const [id, slugs] of [['batangson', ['palm-block', 'palm-strike']], ['seogi', ['cross-stance', 'crane-stance']]]) for (const slug of slugs) assert.ok(entry(id).includes(`href="/techniques/${slug}.html"`), `${id}: ${slug}`);
});

/* ── the page ── */
test('nothing comes from another host, and the figure is only asked for by the page of a technique', () => {
  for (const t of techniques) {
    const html = read(pageFile(t));
    for (const [, tag, address] of html.replace(/<link rel="canonical"[^>]*>/, '').matchAll(/<(script|link|img|source|iframe|video|audio)\b[^>]*?(?:src|href)="([^"]+)"/g)) assert.match(address, /^\/(?!\/)/, `${t.slug}: ${tag}`);
    const early = html.match(/data-early="([^"]+)"/)[1].split(' '), quiz = read('move-quiz.html').match(/data-early="([^"]+)"/)[1].split(' ');
    assert.deepEqual(early.slice(1), quiz.filter((file) => file !== '/data/move-quiz.json'), 'the quiz’s files');
    assert.equal(early[0], isOwn(t) ? '/js/animation/sparring-kicks.js' : t.figure.form === 'taegeuk-1' ? '/js/animation/taegeuk-1-motion.js' : `/data/lessons/${t.figure.form}.json`);
    for (const file of early) assert.ok(read(file.slice(1)).length, file);
  }
  assert.doesNotMatch(read('js/pages/basic.js'), /^import [^\n]*animation/m); assert.doesNotMatch(read('techniques.html'), /animation\/|pages\/basic\.js/);
  assert.equal((read('techniques.html').match(/<img src="\/assets\/techniques\/[^>]* loading="lazy"/g) || []).length, techniques.length);
});

test('without JavaScript there are the picture, its description and all the text, and no button that does nothing', () => {
  for (const t of techniques) {
    const html = region(read(pageFile(t)));
    assert.match(html, new RegExp(`<img class="bt-still"[^>]*src="/${stillFile(t)}"[^>]*alt="[^"]{40,}"`)); assert.doesNotMatch(html.match(/<img class="bt-still"[^>]*>/)[0], /hidden|lazy/);
    for (const id of ['bt-canvas', 'bt-run', 'bt-views']) assert.match(html, new RegExp(`id="${id}"[^>]* hidden>`));
    assert.match(html, /<noscript><link rel="stylesheet" href="\/css\/basic-noscript\.css"><p class="bt-wait load-failed">The moving figure needs JavaScript/);
  }
  assert.match(read('css/basic-noscript.css'), /#bt-wait \{ display: none; \}/);
});

/** Opens the page of the low block. `view`: 'ready', 'none' (no WebGL), 'lost' (a file of hers) or 'gone' (the lesson). */
async function page(t, view = 'ready', slug = 'low-block') {
  for (const id of 'xyz') await lessonMotion(id, async () => ({}));   // the lesson kept from the page before makes room
  const env = installDom({ url: `https://tkdflow.com/techniques/${slug}.html` }), { doc } = env, html = read(`techniques/${slug}.html`), $ = (id) => doc.getElementById(id), calls = [];
  parseInto(doc, doc.body, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
  const put = { fetch: async (file) => { if (view === 'gone') throw new TypeError('gone'); return { ok: true, status: 200, headers: new Headers(), text: async () => read(String(file).replace(/^https:\/\/tkdflow\.com/, '').slice(1)) }; },
    IntersectionObserver: class { constructor(tell) { calls.scroll = (on) => tell([{ isIntersecting: on }]); } observe() {} },
    __view(canvas, opts) {
      if (view === 'none') throw new Error('no WebGL');
      setTimeout(() => (view === 'lost' ? opts.onError({ lost: true }) : opts.onReady()), 0);
      return { playing: true, show(clip) { calls.push(clip.id); opts.onTurn(''); }, look(name) { calls.push(name); opts.onTurn(name); }, play(on) { this.playing = on; opts.onPlay(on); }, slow(on) { calls.push(on ? 'slow' : 'fast'); }, rest(on) { calls.push(on ? 'rest' : 'draw'); } };
    } };
  const old = Object.keys(put).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const [name, value] of Object.entries(put)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  t.after(() => { env.restore(); for (const [name, d] of old) if (d) Object.defineProperty(globalThis, name, d); else delete globalThis[name]; });
  await import(`../js/pages/basic.js?run=${Math.random()}`);
  return { $, calls };
}
test('the figure takes the place of the picture; the buttons stop it, slow it down and turn it, and say which one is on', async (t) => {
  const { $, calls } = await page(t); assert.ok(!$('bt-still').hidden && $('bt-run').hidden);
  await until(() => !$('bt-run').hidden, 'the figure is there');
  assert.ok($('bt-still').hidden && $('bt-wait').hidden && !$('bt-canvas').hidden && !$('bt-canvas').classList.contains('is-waiting')); assert.equal(calls[0], 'taegeuk-3:28');
  const play = $('bt-play'), slow = $('bt-slow'), views = $('bt-views').querySelectorAll('button');
  play.click(); assert.equal(play.textContent, 'Play'); play.click(); assert.equal(play.textContent, 'Pause');
  slow.click(); assert.equal(calls.at(-1), 'slow'); assert.equal(slow.getAttribute('aria-pressed'), 'true'); slow.click(); assert.equal(calls.at(-1), 'fast'); assert.equal(slow.getAttribute('aria-pressed'), 'false');
  for (const [i, name] of ['front', 'side', 'back'].entries()) { views[i].click(); assert.equal(calls.at(-1), name); assert.deepEqual(views.map((b) => b.getAttribute('aria-pressed')), [0, 1, 2].map((n) => String(n === i))); }
  calls.scroll(false); assert.equal(calls.at(-1), 'rest', 'out of sight nothing is drawn'); calls.scroll(true); assert.equal(calls.at(-1), 'draw');
});
test('a kick for sparring brings its own movement and asks for no lesson; without her the line speaks of the kick', async (t) => {
  const { $, calls } = await page(t, 'ready', 'back-kick'); globalThis.fetch = () => assert.fail('no lesson is asked for');
  await until(() => !$('bt-run').hidden, 'the figure is there'); assert.equal(calls[0], 'back-kick');
  const none = await page(t, 'none', 'axe-kick'); await until(() => /can’t show/.test(none.$('bt-wait').textContent), 'a message'); assert.match(none.$('bt-wait').textContent, /This picture shows the kick\./);
});
for (const [view, says] of [['none', /can’t show the moving figure/], ['lost', /did not arrive.*Reload the page/], ['gone', /did not arrive.*Reload the page/]]) test(`the figure can't come (${view}): the picture stays and the line says why`, async (t) => {
  const { $ } = await page(t, view); await until(() => says.test($('bt-wait').textContent), 'a message');
  assert.ok(!$('bt-still').hidden && $('bt-canvas').hidden && $('bt-run').hidden && $('bt-views').hidden && !$('bt-wait').hidden);
});

test('half as fast is the view’s own pace, and a lost script is said on the page', () => {
  assert.match(read('js/animation/move-view.js'), /clock\+=step\*pace;/); assert.match(read('js/animation/move-view.js'), /slow\(value\)\{pace=value\?\.5:1;\}/);
  assert.match(read('js/load-check.js'), /#bt-wait/); assert.match(renderPage(techniques[0], data), /data-load-failed="The moving figure could not load\."/);
});

test('every page that can say “could not load” shows the link to reload with it, not twenty seconds later', () => {
  const known = read('js/load-check.js').match(/querySelectorAll\('([^']+)'\)\) \{\n    box/)[1].split(', ').map((id) => id.slice(1));
  const pages = readdirSync(new URL('../', import.meta.url)).filter((f) => f.endsWith('.html')).filter((f) => /data-load-failed=/.test(read(f)) && /\/js\/load-check\.js/.test(read(f)));
  assert.ok(pages.length > 25); for (const f of pages) assert.ok(known.some((id) => read(f).includes(`id="${id}"`)), `${f}: put its box into js/load-check.js`);
});

test('on a phone held sideways the whole figure and its buttons fit below the header while the steps are read', () => {
  const css = read('css/basic.css'), rule = css.slice(css.indexOf('@media (min-width: 640px) and (max-height: 430px)')).split('\n}\n')[0];
  const top = /\.bt-stage \{[^}]*position: sticky; top: calc\((\d+)px \+ (\d+)px\)/.exec(rule).slice(1).reduce((sum, n) => sum + Number(n), 0);
  const [least, header, room, most] = /\.bt-figure \{ aspect-ratio: auto; height: clamp\((\d+)px, calc\(var\(--window\) - (\d+)px - (\d+)px\), (\d+)px\)/.exec(rule).slice(1).map(Number);
  for (const window of [292, 340, 390, 430]) assert.ok(top + Math.min(most, Math.max(least, window - header - room)) <= window, `${window}px high`);
  assert.ok(least >= 3 * 44 + 2 * 4 + 2 * 6, 'three buttons on top of each other');
});
test('the figure is a square of the picture’s shape, and its buttons are a finger high', () => {
  const css = read('css/basic.css'); assert.match(css, /\.bt-figure \{[^}]*aspect-ratio: 1;/); assert.match(css, /\.bt-tool \{[^}]*min-height: 44px;/); assert.match(css, /\.bt-poses a \{[^}]*padding: 9px 0;/);
});

test('the links into the lessons say the movement, with the word of its picture; a screen reader hears the form too',()=>{
 const html=readFileSync(new URL('../techniques/front-kick.html',import.meta.url),'utf8'),line=html.split('\n').find(l=>l.includes('<span class="bt-form">Taegeuk 2 (Yi Jang)</span>'));
 const links=[...line.matchAll(/<a href="([^"]+)" aria-label="([^"]+)">([^<]+)<\/a>/g)].map(m=>m.slice(1));
 assert.deepEqual(links.slice(0,2),[['/taegeuk-2.html?pose=9#player','Taegeuk 2 (Yi Jang), movement 8 (kick)','Movements 8 (kick)'],['/taegeuk-2.html?pose=12#player','Taegeuk 2 (Yi Jang), movement 10 (kick)','10 (kick)']]);
});
