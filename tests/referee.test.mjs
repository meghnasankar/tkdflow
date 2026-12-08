/* Referee practice: the decisions match an independent table written from the rule texts; the 3D exchanges show
   what the decision rests on (contact lands on the scoring area at the stated time, a miss misses, a foot crosses the
   boundary, a fighter falls); every scenario is deterministic and answerable from its text alone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PROFILES, CITES, decide, countAfter} from '../js/referee/rules.js';
import {SCENARIOS, ARENA, KICKS, KICK_PLANS, planKick} from '../js/referee/scenarios.js';
import {solveFighter, stateAt, strikePoint, distanceToTarget, forward, leftOf, pastBoundary, trunkShellPoint, trunkRadius, trunkTop, toBody, TRUNK, bodyGap, selfGap, footPoint} from '../js/referee/fighter.js';
import {trunkProtector, placeProtector, protectorBottoms} from '../js/referee/arena.js';
import {framing, cameraFor, project, legacyCamera, PRESETS, HOME, ZOOM} from '../js/referee/framing.js';
import {BODY, len, sub} from '../js/animation/motion-math.js';

/* Written from WT Art. 12–14 (Nov 2026) and AAU Art. 9, 11, 22, 23 (eff. 11-01-2026), independently of rules.js. */
const EXPECTED = {
  'wt-trunk-kick': {blue: 2, red: 0}, 'wt-head-kick': {blue: 3, red: 0}, 'wt-punch': {blue: 1, red: 0},
  'wt-turning-trunk': {blue: 4, red: 0}, 'wt-turning-head': {blue: 6, red: 0}, 'wt-no-pss': {blue: 0, red: 0},
  'wt-hand-head': {blue: 1, red: 0}, 'wt-hand-head-last10': {blue: 1, red: 0}, 'wt-below-waist': {blue: 1, red: 0},
  'wt-boundary': {blue: 1, red: 0}, 'wt-boundary-last10': {blue: 2, red: 0}, 'wt-pushed-out': {blue: 0, red: 1},
  'wt-turning-then-fall': {blue: 4, red: 0}, 'aau-grassroot-head-touch': {blue: 0, red: 1},
  'aau-grassroot-head-miss': {blue: 0, red: 0}, 'aau-youth-turning-head': {blue: 3, red: 0}
};
const pose = (s, who, t) => solveFighter(stateAt(s.keys[who], t));
/* Mesh crossings for the drawn-mesh tests: triangle sets are flat lists of [x, y, z] corners, three per triangle; every
   edge of A is tested against the triangles of B near it (found with a 2 cm grid). */
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const segTri = (p, q, a, b, c) => { const e1 = sub3(b, a), e2 = sub3(c, a), d = sub3(q, p), h = cross3(d, e2), det = dot3(e1, h); if (Math.abs(det) < 1e-14) return false;
  const f = 1 / det, s = sub3(p, a), u = f * dot3(s, h); if (u < 0 || u > 1) return false; const k = cross3(s, e1), w = f * dot3(d, k); if (w < 0 || u + w > 1) return false; const r = f * dot3(e2, k); return r > 0 && r < 1; };
function crossings(A, B) {
  const cell = .02, grid = new Map(), key = (x, y, z) => `${x},${y},${z}`, c = x => Math.floor(x / cell);
  for (let t = 0; t < B.length; t += 3) { const lo = [0, 1, 2].map(j => c(Math.min(B[t][j], B[t + 1][j], B[t + 2][j]))), hi = [0, 1, 2].map(j => c(Math.max(B[t][j], B[t + 1][j], B[t + 2][j])));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(t); } }
  let n = 0;
  for (let t = 0; t < A.length; t += 3) for (const [p, q] of [[A[t], A[t + 1]], [A[t + 1], A[t + 2]], [A[t + 2], A[t]]]) {
    const lo = [0, 1, 2].map(j => c(Math.min(p[j], q[j]))), hi = [0, 1, 2].map(j => c(Math.max(p[j], q[j]))), seen = new Set();
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (const b of grid.get(key(x, y, z)) || []) { if (seen.has(b)) continue; seen.add(b); if (segTri(p, q, B[b], B[b + 1], B[b + 2])) n++; } }
  return n;
}

test('16 scenarios across the three dated profiles, each with exactly one correct answer from the rules', () => {
  assert.equal(SCENARIOS.length, 16);
  assert.deepEqual(new Set(SCENARIOS.map(s => s.profile)), new Set(Object.keys(PROFILES)));
  assert.deepEqual(SCENARIOS.map(s => s.id).sort(), Object.keys(EXPECTED).sort());
  for (const s of SCENARIOS) {
    const d = decide(s.profile, s.facts);
    assert.deepEqual({blue: d.blue, red: d.red}, EXPECTED[s.id], s.id);
    assert.equal(s.options.filter(o => o.outcome.blue === d.blue && o.outcome.red === d.red).length, 1, `${s.id}: one correct option`);
    assert.ok(s.options.length >= 3, s.id);
    for (const a of d.awards) assert.match(a.cite, /Art\. [\d.–]+.*printed pp?\. \d+/, `${s.id}: cites article and printed page`);
  }
});

test('point values, who decides, and the penalty rules are the dated rulebooks’, not guesses', () => {
  const W = f => decide('wt-2026', {attacker: 'blue', contact: true, clock: 30, ...f});
  assert.equal(W({technique: 'punch', target: 'trunk', pss: true, judges: true}).blue, 1);
  assert.equal(W({technique: 'punch', target: 'trunk', pss: true, judges: false}).blue, 0, 'a punch needs the judges too');
  assert.equal(W({technique: 'kick', target: 'trunk', pss: true}).blue, 2);
  assert.equal(W({technique: 'kick', target: 'head', pss: true}).blue, 3);
  assert.equal(W({technique: 'turning-kick', target: 'trunk', pss: true, judges: true}).blue, 4);
  assert.equal(W({technique: 'turning-kick', target: 'head', pss: true, judges: true}).blue, 6);
  assert.equal(W({technique: 'turning-kick', target: 'trunk', pss: false, judges: true}).blue, 0, 'no turning bonus without a PSS score');
  const t = W({technique: 'turning-kick', target: 'head', pss: true, judges: true});
  assert.deepEqual(t.awards.map(a => [a.by, a.points]), [['PSS', 3], ['judges', 3]], 'PSS scores the kick; judges add the turning points');
  // Gam-jeom: one point to the opponent; two only for boundary, falling or avoiding in the last ten seconds.
  const pen = (act, clock) => decide('wt-2026', {clock, penalties: [{on: 'red', act}]});
  assert.equal(pen('boundary', 40).blue, 1); assert.equal(pen('boundary', 10).blue, 2); assert.equal(pen('boundary', 11).blue, 1);
  assert.equal(pen('fall', 5).blue, 2); assert.equal(pen('avoiding', 9).blue, 2);
  for (const act of ['push', 'below-waist', 'hand-to-head', 'misconduct']) assert.equal(pen(act, 3).blue, 1, `${act} is not doubled in the last ten seconds`);
  assert.equal(pen('boundary', 30).awards[0].by, 'referee');
  // AAU youth: light head kick 3, no turning bonus to the head; turning trunk still 4.
  const Y = f => decide('aau-youth', {attacker: 'blue', contact: true, pss: true, judges: true, clock: 30, ...f});
  assert.equal(Y({technique: 'turning-kick', target: 'head'}).blue, 3);
  assert.equal(Y({technique: 'turning-kick', target: 'trunk'}).blue, 4);
  // AAU Grassroot: any head touch is misconduct (opponent +1); a miss is a possible verbal warning only.
  const G = f => decide('aau-grassroot', {attacker: 'blue', pss: true, clock: 30, ...f});
  assert.deepEqual([G({technique: 'kick', target: 'head', contact: true}).blue, G({technique: 'kick', target: 'head', contact: true}).red], [0, 1]);
  const miss = G({technique: 'kick', target: 'head', contact: false});
  assert.deepEqual([miss.blue, miss.red], [0, 0]); assert.match(miss.warnings[0].why, /verbal warning/);
  for (const p of Object.values(PROFILES)) { assert.match(p.name, /2026/); assert.match(p.source.url, /^https:\/\//); }
  assert.match(CITES['wt-2026'].last10, /Other prohibited acts are not doubled/);
  // Exceptions are explained, not silently skipped: the fall after a scoring turning kick and the pushed-out contestant.
  for (const id of ['wt-turning-then-fall', 'wt-pushed-out']) { const s = SCENARIOS.find(x => x.id === id), d = decide(s.profile, s.facts); assert.ok(d.warnings.some(w => w.label === 'No penalty' && /printed pp?\. [0-9, ]*39/.test(w.cite)), id); }
});

test('each exchange shows what the decision rests on: contact on the scoring area at the stated moment', () => {
  for (const s of SCENARIOS.filter(s => s.contact)) {
    const c = s.contact, at = t => distanceToTarget(pose(s, c.on, t), c.region, strikePoint(pose(s, c.by, t), c.limb));
    const d = at(s.tc);
    assert.ok(d <= .005 && d > -.04, `${s.id}: strike ${(d * 100).toFixed(1)} cm from ${c.region} at ${s.tc} s`);
    assert.ok(at(s.tc - .25) > .08, `${s.id}: clearly apart a quarter second before`);
    // Nothing reaches the target earlier than the stated moment (it is the first contact).
    for (let t = 0; t < s.tc - .05; t += 1 / 60) assert.ok(at(t) > .005, `${s.id}: earlier contact at ${t.toFixed(2)} s`);
    // The defender's protector is the right colour side of the exchange: the attacker is the other fighter.
    assert.notEqual(c.by, c.on);
  }
  for (const s of SCENARIOS.filter(s => s.miss)) {
    let closest = 9; for (let t = 0; t <= s.duration; t += 1 / 60) closest = Math.min(closest, distanceToTarget(pose(s, s.miss.on, t), s.miss.region, strikePoint(pose(s, s.miss.by, t), s.miss.limb)));
    assert.ok(closest >= s.miss.clearance, `${s.id}: the head kick passes ${(closest * 100).toFixed(1)} cm away`);
  }
});

test('boundary, push and fall scenarios happen when the text says, and only the right fighter crosses', () => {
  for (const s of SCENARIOS.filter(s => s.boundary)) {
    let first = null; for (let t = 0; t <= s.duration; t += 1 / 120) if (first === null && pastBoundary(pose(s, s.boundary.fighter, t).legs[s.boundary.side], ARENA.apothem) > 0) first = t;
    assert.ok(first !== null && Math.abs(first - s.tc) < .05, `${s.id}: foot crosses at ${first?.toFixed(2)} s (stated ${s.tc})`);
    const otherSide = s.boundary.fighter === 'red' ? 'blue' : 'red';
    for (let t = 0; t <= s.duration; t += 1 / 30) for (const side of ['left', 'right']) assert.ok(pastBoundary(pose(s, otherSide, t).legs[side], ARENA.apothem) < 0, `${s.id}: ${otherSide} stays inside`);
  }
  const pushed = SCENARIOS.find(s => s.push);
  assert.ok(pushed.push.to - pushed.push.from >= .99, 'a prolonged push, not one quick push');
  const fall = SCENARIOS.find(s => s.fall);
  assert.ok(pose(fall, fall.fall.fighter, fall.fall.by).pelvis[1] < .5, 'the fall puts the fighter down');
  assert.ok(pose(fall, fall.fall.fighter, fall.tc).pelvis[1] > .85, 'still up at the kick');
});

test('the fighters are physically consistent: bone lengths, feet on or above the floor, no overlapping bodies', () => {
  for (const s of SCENARIOS) for (let t = 0; t <= s.duration; t += 1 / 30) {
    const b = pose(s, 'blue', t), r = pose(s, 'red', t);
    assert.ok(len(sub([b.pelvis[0], 0, b.pelvis[2]], [r.pelvis[0], 0, r.pelvis[2]])) > .4, `${s.id} t=${t.toFixed(2)}: bodies overlap`);
    for (const p of [b, r]) for (const side of ['left', 'right']) {
      const l = p.legs[side], a = p.arms[side];
      assert.ok(Math.abs(len(sub(l.knee, l.hip)) - BODY.thigh) < 1e-6 && Math.abs(len(sub(l.ankle, l.knee)) - BODY.shin) < 1e-6, `${s.id} leg lengths`);
      assert.ok(Math.abs(len(sub(a.elbow, a.shoulder)) - BODY.upperArm) < 1e-6, `${s.id} arm length`);
      assert.ok(l.ankle[1] >= BODY.ankleHeight - .002, `${s.id} t=${t.toFixed(2)}: a foot below the floor`);
      assert.ok([...l.hip, ...l.knee, ...l.ankle, ...a.wrist].every(Number.isFinite));
    }
  }
});

test('replays are deterministic: the same time always gives the same pose, in any order', () => {
  for (const s of SCENARIOS) {
    const times = Array.from({length: 40}, (_, i) => i * s.duration / 39), first = times.map(t => JSON.stringify(pose(s, 'blue', t)) + JSON.stringify(pose(s, 'red', t)));
    const shuffled = [...times.keys()].sort((a, b) => Math.sin(a * 77) - Math.sin(b * 77));
    for (const i of shuffled) assert.equal(JSON.stringify(pose(s, 'blue', times[i])) + JSON.stringify(pose(s, 'red', times[i])), first[i]);
  }
});

test('every scenario can be answered from its text alone, with the clock and evidence stated', () => {
  for (const s of SCENARIOS) {
    assert.ok(s.steps.length >= 2 && s.steps.every(x => x.length > 20), s.id);
    assert.ok(Number.isFinite(s.clock) && s.clock > 0 && s.clock < 120, s.id);
    assert.ok(s.evidence.pss && s.evidence.judges, s.id);
    if (s.clock <= 10) assert.match(s.steps.join(' ') + s.title, /\b(6|8) seconds\b/, `${s.id} says it is in the last ten seconds`);
    if (s.facts.pss === false && s.facts.contact && s.facts.technique === 'kick') assert.match(s.evidence.pss, /no valid hit/i, `${s.id} states the sensor result`);
  }
});

test('the page: text alternative, controls, rule sources, real course links and no certification claim', () => {
  const html = readFileSync(new URL('../referee.html', import.meta.url), 'utf8'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  for (const id of ['rf-canvas', 'rf-steps', 'rf-evidence-title', 'rf-options', 'rf-feedback', 'rf-play', 'rf-replay', 'rf-speed', 'rf-scrub']) assert.match(main, new RegExp(`id="${id}"`));
  assert.match(main, /<option value="0.25" selected>0.25×<\/option>/, 'slow motion by default');
  assert.match(main, /aria-live="polite"/);
  assert.match(main, /Practice only\.<\/strong> This is not referee certification or an official interpretation/);
  assert.match(main, /not affiliated with World Taekwondo or AAU Taekwondo/);
  for (const url of ['https://www.usatkd.org/usatkd-university-kyorugi-referee-courses', 'https://aausports.org/taekwondo/', 'https://www.worldtaekwondo.org/inside/documents/rar/list', PROFILES['wt-2026'].source.url, PROFILES['aau-youth'].source.url]) assert.ok(main.includes(url), url);
  assert.doesNotMatch(main, /\b(certif(y|ied|ication) (you|program)|earn (a|your) (licen[cs]e|qualification)|official WT|endorsed)\b/i);
  assert.doesNotMatch(main, /<script(?! type="module" src=)/);
  const pages = JSON.parse(readFileSync(new URL('../layout/pages.json', import.meta.url), 'utf8')).pages;
  assert.ok(pages.some(p => p.file === 'referee.html' && p.sitemap));
});

test('the referee guide covers the officiating basics with article and page references, and links into practice', () => {
  const html = readFileSync(new URL('../referee-guide.html', import.meta.url), 'utf8'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  for (const id of ['rg-officials', 'rg-sequence', 'rg-scoring', 'rg-penalties', 'rg-commands', 'rg-stoppages', 'rg-aau', 'rg-training']) {
    const sec = main.slice(main.indexOf(`id="${id}"`), main.indexOf('</section>', main.indexOf(`id="${id}"`)));
    assert.ok(sec.length > 200, id); assert.match(sec, /(WT|AAU) Arts?\. [\d.–]+.*?p\. \d+/, `${id} cites article and page`);
  }
  // The scoring table is the dated rule: 1, 2, 3, 4, 6; and the last-ten-seconds doubling is limited.
  const table = main.slice(main.indexOf('<caption>Valid points'), main.indexOf('</table>', main.indexOf('<caption>Valid points')));
  assert.deepEqual([...table.matchAll(/<td>(\d)<\/td>/g)].map(m => m[1]), ['1', '2', '3', '4', '6']);
  assert.match(main, /only these give the opponent two points: crossing the boundary line, falling down, and running away or avoiding/);
  assert.match(main, /Every other penalty stays at one/);
  // Each practice link opens a real scenario.
  const ids = new Set(SCENARIOS.map(s => s.id)), links = [...main.matchAll(/href="\/referee\.html\?scenario=([a-z0-9-]+)"/g)].map(m => m[1]);
  assert.ok(links.length >= 12); for (const id of links) assert.ok(ids.has(id), id);
  // No medical or return-to-play instructions of its own, and no certification claim.
  assert.doesNotMatch(main, /\b\d+\s*days\b|SCAT|concussion assessment|return to (play|training) (after|in)/i);
  assert.match(main, /This guide gives no medical or return-to-play advice/);
  assert.match(main, /isn’t referee certification/);
  for (const url of [PROFILES['wt-2026'].source.url, PROFILES['aau-youth'].source.url, 'https://www.usatkd.org/usatkd-university-kyorugi-referee-courses']) assert.ok(main.includes(url), url);
});

test('the guide and the practice arena are easy to find: footer, tournament guide, resources and each other', () => {
  const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  assert.match(read('layout/footer.html'), /href="\/referee-guide\.html">Referee guide<\/a>[\s\S]*href="\/referee\.html">Referee practice<\/a>/);
  assert.match(read('first-tournament.html'), /href="\/referee-guide\.html">referee guide<\/a>[\s\S]*href="\/referee\.html">3D referee practice<\/a>/);
  assert.match(read('referee.html'), /href="\/referee-guide\.html"/); assert.match(read('referee-guide.html'), /href="\/referee\.html"/);
  const posts = JSON.parse(read('data/community.json')).posts;
  for (const url of ['referee-guide.html', 'referee.html']) assert.ok(posts.some(p => p.url === url && p.category === 'Competitions'), url);
  const pages = JSON.parse(read('layout/pages.json')).pages;
  for (const file of ['referee.html', 'referee-guide.html']) assert.ok(pages.some(p => p.file === file && p.sitemap), file);
});

test('Referee training is a top-navigation section: one header link to the guide, which opens with the 3D practice action', () => {
  const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const header = read('layout/header.html'), links = [...header.matchAll(/<li><a href="([^"]+)" data-nav="([a-z-]+)">([^<]+)<\/a><\/li>/g)].map(m => [m[1], m[2], m[3]]);
  assert.deepEqual(links.map(l => l[2]), ['Home', 'Forms Library', 'Community', 'Events', 'Referee training']);
  assert.deepEqual(links.at(-1), ['/referee-guide.html', 'referee', 'Referee training']);
  // Both referee pages belong to the section (marked current there, and only there); Events keeps its own pages.
  const pages = JSON.parse(read('layout/pages.json')).pages;
  assert.deepEqual(pages.filter(p => p.key === 'referee').map(p => p.file).sort(), ['referee-guide.html', 'referee.html']);
  for (const p of pages) {
    const html = read(p.file), nav = html.slice(html.indexOf('<nav class="site-nav"'), html.indexOf('</nav>', html.indexOf('<nav class="site-nav"')));
    assert.equal((nav.match(/data-nav="referee"/g) || []).length, 1, p.file);
    assert.equal(/<a href="\/referee-guide\.html" data-nav="referee" class="active" aria-current="page">/.test(nav), p.key === 'referee', p.file);
    if (p.key === 'referee') assert.match(html, /<body data-page="referee">/, p.file);
  }
  const guide = read('referee-guide.html'), hero = guide.slice(guide.indexOf('<div class="page-hero">'), guide.indexOf('</div></div>', guide.indexOf('<div class="page-hero">')));
  assert.match(hero, /<h1>[^<]+<\/h1>[\s\S]*<a class="btn btn-primary" href="\/referee\.html">Practice in the 3D arena<\/a>/);
});

test('AAU youth divisions don’t inherit WT’s count or its fall exception for turning kicks to the head', () => {
  const f = {attacker: 'blue', technique: 'turning-kick', target: 'head', contact: true, pss: true, judges: true, clock: 30, fall: {by: 'blue', afterScoringTurningKick: true, target: 'head'}};
  const wt = decide('wt-2026', f), youth = decide('aau-youth', f);
  assert.deepEqual([wt.blue, wt.red], [6, 0], 'WT: 6 points, and the fall after a scoring turning kick is not penalised');
  assert.ok(wt.warnings.some(w => w.label === 'No penalty' && /Explanation ii \(printed p\. 39\)/.test(w.cite)));
  assert.deepEqual([youth.blue, youth.red], [3, 1], 'AAU youth: 3 points, and Gam-jeom for the fall');
  assert.match(youth.awards.find(a => a.to === 'red').cite, /AAU Art\. 22\.4\.3–22\.4\.4 \(printed p\. 60\).*Gam-jeom for falling is given after a turning kick to the head/);
  assert.ok(!youth.warnings.some(w => w.label === 'No penalty'), 'no WT exception carried over');
  const late = decide('aau-youth', {...f, clock: 6});
  assert.equal(late.red, 2, 'a fall is one of the acts that gives two points in the last ten seconds');
  // A fall that is not after a scoring turning kick is a Gam-jeom everywhere; unsettled cases are refused, not guessed.
  assert.equal(decide('wt-2026', {clock: 30, fall: {by: 'red', afterScoringTurningKick: false}}).blue, 1);
  assert.throws(() => decide('aau-youth', {clock: 30, fall: {by: 'blue', afterScoringTurningKick: true, target: 'trunk'}}), /not modelled/);
  // Counts: WT counts after any knock-down; AAU youth has none for head kicks (that kick is excessive) and keeps trunk counts.
  assert.equal(countAfter('wt-2026', 'head').count, true);
  const head = countAfter('aau-youth', 'head'), trunk = countAfter('aau-youth', 'trunk');
  assert.deepEqual([head.count, head.excessive], [false, true]); assert.match(head.cite, /AAU Art\. 22\.3\.7 \(printed p\. 60\): there are no 8-counts for any head kick, even a legal one/);
  assert.equal(trunk.count, true); assert.match(trunk.cite, /AAU Art\. 22\.3\.9 \(printed p\. 60\)/);
  // The existing WT scenario still clears its fall through the profile, not by hand.
  const fall = SCENARIOS.find(s => s.id === 'wt-turning-then-fall');
  assert.ok(fall.facts.fall && !fall.facts.cleared, 'the fall is decided by the rules, not pre-cleared in the scenario');
  // The guide spells out both distinctions next to the AAU table and points to them from the WT fall and count rules.
  const html = readFileSync(new URL('../referee-guide.html', import.meta.url), 'utf8'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  const youthNote = main.slice(main.indexOf('id="rg-aau-youth"'), main.indexOf('</ul>', main.indexOf('id="rg-aau-youth"')));
  assert.match(youthNote, /no 8-count for any kick to the head, even a legal one; a head kick strong enough to need an 8-count is excessive contact/);
  assert.match(youthNote, /Strong kicks to the trunk still follow the standard knock-down procedure\. <span class="rg-ref">AAU Art\. 22\.3\.7 and 22\.3\.9, p\. 60<\/span>/);
  assert.match(youthNote, /falls after a turning kick to the head gets a Gam-jeom for falling[\s\S]*AAU Art\. 22\.4\.3–22\.4\.4, p\. 60/);
  assert.match(main, /falls after scoring with a turning kick \(not after a turning kick to the head in AAU youth divisions: <a href="#rg-aau-youth">/);
  assert.match(main, /WT Art\. 18\.1, p\. 51; Explanation #2, p\. 53<\/span> AAU youth safety divisions have no count for head kicks: <a href="#rg-aau-youth">/);
});

test('the trunk protector is one continuous shell over the jacket, and the shell drawn is the surface that scores', async () => {
  // Proportions of a youth/adult hogu, not an oversized sphere: about 41–44 cm across, 32 cm tall at the front,
  // cut lower at the sides for the arms, with a flat front panel.
  const width = 2 * Math.max(...TRUNK.rows.map(r => r[1]));
  assert.ok(width > .38 && width < .46, `width ${width}`);
  assert.ok(trunkTop(0) - TRUNK.bottom > .29 && trunkTop(0) - TRUNK.bottom < .34, 'front height');
  assert.ok(trunkTop(Math.PI / 2) < trunkTop(0) - .1, 'armholes at the sides');
  for (const y of [.1, .2, .3]) assert.ok(Math.abs(trunkRadius(y, .3) * Math.cos(.3) - trunkRadius(y, 0)) < .006, `flat front at ${y}`);
  // The drawn shell (every vertex, placed exactly as the arena places it) lies on the scoring surface, in every scenario pose.
  const group = trunkProtector(0xc8102e), shell = group.children.find(c => c.name === 'trunk-protector-shell');
  assert.equal(group.children.filter(c => /binding/.test(c.name)).length, 2, 'bound top and bottom edges');
  const P = shell.geometry.attributes.position, {Vector3} = await import('../vendor/three/three.module.js'), v = new Vector3();
  for (const s of SCENARIOS) for (const who of ['blue', 'red']) for (const t of [0, s.tc, s.duration]) {
    const p = pose(s, who, t); placeProtector(group, p); group.updateMatrixWorld(true);
    let worst = 0; for (let i = 0; i < P.count; i += 7) { v.fromBufferAttribute(P, i).applyMatrix4(shell.matrixWorld); worst = Math.max(worst, Math.abs(distanceToTarget(p, 'trunk', [v.x, v.y, v.z]))); }
    assert.ok(worst < .002, `${s.id} ${who} t=${t}: drawn shell ${(worst * 100).toFixed(2)} cm off the scoring surface`);
  }
  // The real jacket (the shipped avatar, skinned on the CPU) stays inside the shell through every exchange, and the
  // front panel stands about 2 cm proud of it, so the protector reads as one piece outside the dobok.
  const {av, apply, meshes, meta, THREE} = await import('./helpers/detailed-avatar.mjs');
  const cloth = meshes.cloth, g = cloth.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, limb = /^(upper|fore|hand|elbow|shoulder|index|middle|ring|pinky|thumb|thigh|shin|foot)/;
  const torso = []; for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (limb.test(meta.bones[si.getComponent(i, k)].name)) w += sw.getComponent(i, k); if (w < .3) torso.push(i); }
  const q = new THREE.Vector3(); let poked = 0, worst = -1, where = '', front = [];
  for (const s of SCENARIOS) for (const who of ['blue', 'red']) for (let t = 0; t <= s.duration + 1e-9; t += .1) {
    const p = pose(s, who, t); apply(p); av.root.updateMatrixWorld(true);
    for (const i of torso) {
      cloth.getVertexPosition(i, q).applyMatrix4(cloth.matrixWorld);
      const b = toBody(p, [q.x, q.y, q.z]), a = Math.atan2(b[0], b[2] - TRUNK.axisZ);
      if (b[1] < TRUNK.bottom + .01 || b[1] > trunkTop(a) - .01) continue;
      const sd = distanceToTarget(p, 'trunk', [q.x, q.y, q.z]);
      if (sd > .002) poked++; if (sd > worst) { worst = sd; where = `${s.id} ${who} t=${t.toFixed(1)}`; }
      if (t === 0 && Math.abs(b[0]) < .03 && b[2] > TRUNK.axisZ) front.push(sd);
    }
  }
  assert.equal(poked, 0, `jacket through the protector: worst ${(worst * 100).toFixed(1)} cm at ${where}`);
  const gap = -Math.max(...front);
  assert.ok(gap > .012 && gap < .035, `front panel ${(gap * 100).toFixed(1)} cm over the jacket`);
});

test('the arena can be inspected without pinching, and Next scenario takes focus to the new heading', () => {
  const html = readFileSync(new URL('../referee.html', import.meta.url), 'utf8'), js = readFileSync(new URL('../js/pages/referee.js', import.meta.url), 'utf8');
  const arena = readFileSync(new URL('../js/referee/arena.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../css/referee.css', import.meta.url), 'utf8');
  for (const [z, label] of [['in', 'Zoom in'], ['out', 'Zoom out'], ['reset', 'Reset view']]) assert.match(html, new RegExp(`<button type="button" class="btn btn-ghost btn-sm" data-zoom="${z}">${label}</button>`));
  assert.match(html, /role="group" aria-label="Zoom"/);
  assert.match(arena, /zoom\(factor\) \{ setZoom\(view\.zoom \* factor\); \}/); assert.match(arena, /resetView\(\) \{ Object\.assign\(view, HOME\)/);
  assert.match(html, /<div class="rf-head" id="rf-head">[\s\S]*?<h2 id="rf-title" tabindex="-1">/, 'the heading can take focus');
  assert.match(js, /h\.focus\(\{preventScroll: true\}\); \$\('rf-head'\)\.scrollIntoView\(\{block: 'start'/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.rf-head \{[^}]*scroll-margin-top: 84px/, 'clears the sticky header');
  const first = SCENARIOS[0];
  assert.equal(first.id, 'wt-trunk-kick'); assert.match(first.steps.join(' '), /lands on Hong’s red trunk protector at 1\.50 s/);
  assert.doesNotMatch(JSON.stringify(SCENARIOS), /blue-and-red/);
});

test('the camera keeps both whole fighters in the picture: default, Reset view, every preset and plain orbiting', async () => {
  const aspect = 16 / 9, LIMIT = .97;    // the canvas is always 16:9
  // 1. Landmarks (soles, ankles, knees, hands, head and trunk protectors) of both fighters at every 1/30 s, for the
  //    default view, every preset and an orbit sweep at zoom 1.
  const views = [HOME, ...Object.values(PRESETS).map(p => ({...p, zoom: 1}))];
  for (let az = 0; az < 360; az += 30) for (const el of [2, 16, 40, 70]) views.push({azimuth: az, elevation: el, zoom: 1});
  for (const s of SCENARIOS) {
    const frame = framing(s);
    for (const v of views) {
      const cam = cameraFor(frame, v, aspect);
      for (const p of frame.points) { const [x, y, z] = project(p, cam.position, cam.target, aspect); assert.ok(z > .3 && Math.abs(x) <= .9 && Math.abs(y) <= .9, `${s.id} az ${v.azimuth} el ${v.elevation}: landmark at ${x.toFixed(2)}, ${y.toFixed(2)}`); }
    }
  }
  // 2. Independently, the real meshes: the shipped avatar skinned on the CPU (skin, dobok, belt, hair) for each
  //    fighter, plus the drawn trunk protector and the head protector, through every exchange, from the views a viewer
  //    gets without zooming in. The old camera (4.6 m from the pelvises' midpoint) fails this check.
  const {av, apply, meshes, THREE} = await import('./helpers/detailed-avatar.mjs');
  const parts = ['skin', 'cloth', 'black', 'hair'].map(n => meshes[n]), v3 = new THREE.Vector3(), group = trunkProtector(0x1d4fd8);
  const shell = group.children[0], SP = shell.geometry.attributes.position;
  const bodyPoints = p => {
    apply(p); av.root.updateMatrixWorld(true); placeProtector(group, p); group.updateMatrixWorld(true);
    const out = [];
    for (const m of parts) for (let i = 0; i < m.geometry.attributes.position.count; i += 3) { m.getVertexPosition(i, v3).applyMatrix4(m.matrixWorld); out.push([v3.x, v3.y, v3.z]); }
    for (let i = 0; i < SP.count; i += 5) { v3.fromBufferAttribute(SP, i).applyMatrix4(shell.matrixWorld); out.push([v3.x, v3.y, v3.z]); }
    return out;
  };
  const presetViews = [HOME, PRESETS.side, PRESETS.referee, PRESETS.above].map(v => ({zoom: 1, ...v}));
  let legacyWorst = 0, legacyAt = '', checked = 0;
  for (const s of SCENARIOS) {
    const frame = framing(s), times = [];
    for (let t = 0; t < s.duration; t += .4) times.push(t);
    times.push(s.tc, s.duration); if (s.fall) times.push(s.fall.by);
    for (const t of times) {
      const poses = {blue: pose(s, 'blue', t), red: pose(s, 'red', t)};
      const pts = [...bodyPoints(poses.blue), ...bodyPoints(poses.red)];
      for (const v of presetViews) {
        const cam = cameraFor(frame, v, aspect);
        let worst = 0; for (const p of pts) { const [x, y] = project(p, cam.position, cam.target, aspect); worst = Math.max(worst, Math.abs(x), Math.abs(y)); checked++; }
        assert.ok(worst <= LIMIT, `${s.id} t=${t.toFixed(2)} az ${v.azimuth} el ${v.elevation}: body reaches ${worst.toFixed(3)} of the picture edge`);
        const old = legacyCamera(poses, v);
        for (const p of pts) { const [x, y] = project(p, old.position, old.target, aspect), m = Math.max(Math.abs(x), Math.abs(y)); if (m > legacyWorst) { legacyWorst = m; legacyAt = `${s.id} t=${t.toFixed(2)} az ${v.azimuth}`; } }
      }
    }
  }
  assert.ok(checked > 1e6, 'the meshes were really checked');
  assert.ok(legacyWorst > 1.05, `the old camera cropped a fighter (worst ${legacyWorst.toFixed(3)} at ${legacyAt}); this check must catch it`);
  // 3. The arena uses exactly this framing: presets and Reset view return to zoom 1; only zooming in on purpose can crop.
  const arena = readFileSync(new URL('../js/referee/arena.js', import.meta.url), 'utf8');
  assert.match(arena, /const cam = cameraFor\(frameFit, view, camera\.aspect\);/);
  assert.match(arena, /load\(s\) \{ scenario = s; frameFit = framing\(s\);/);
  assert.match(arena, /setView\(name\) \{ if \(PRESETS\[name\]\) Object\.assign\(view, PRESETS\[name\], \{zoom: 1\}\)/);
  assert.match(arena, /resetView\(\) \{ Object\.assign\(view, HOME\)/);
  assert.equal(HOME.zoom, 1); assert.ok(ZOOM.min < 1 && ZOOM.max > 1);
  const zoomedOut = cameraFor(framing(SCENARIOS[0]), {...HOME, zoom: ZOOM.min}, aspect);
  assert.ok(zoomedOut.distance < 9.5, 'zooming out stays inside the fog');
});

/* The push is checked on the drawn meshes, not a fist proxy: the rig's hand reaches ~15 cm past the wrist, so a
   wrist + 7 cm point says nothing about whether the drawn hand touches. Every skin vertex of each of Blue's hands is posed
   exactly as the arena draws it and measured against Red's trunk protector: through the whole push both hands touch it
   (closest vertex within 5 mm) and none is inside. Negative controls: the same hands moved 2 cm toward Red, or 2 cm away,
   must fail, so the gate can see both a buried hand and a hand that never arrives. */
test('push: both of the pusher\'s drawn hands rest on the protector for the whole push, never inside it', async () => {
  const THREE = await import('../vendor/three/three.module.js'), {createAvatarCore} = await import('../js/animation/avatar-core.js');
  const meta = JSON.parse(readFileSync(new URL('../assets/animation/avatar-v2.json', import.meta.url))), bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url));
  const core = createAvatarCore(THREE), av = core.buildAvatar(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), poser = core.createPoser(av), names = meta.bones.map(b => b.name);
  let skin = null; av.root.traverse(o => { if (o.isSkinnedMesh && o.name === 'skin') skin = o; });
  const a = skin.geometry.attributes, HAND = /^(hand|index\d|middle\d|ring\d|pinky\d|thumb\d)\.([LR])$/, side = new Map();
  for (let i = 0; i < a.position.count; i++) { let w = -1, bi = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; bi = a.skinIndex.getComponent(i, k); } } const m = HAND.exec(names[bi]); if (m) side.set(i, m[2]); }
  const hands = p => { poser(p); av.root.updateMatrixWorld(true); const out = {L: [], R: []}, v = new THREE.Vector3();
    for (const [i, s] of side) { v.fromBufferAttribute(a.position, i); skin.applyBoneTransform(i, v); v.applyMatrix4(skin.matrixWorld); out[s].push([v.x, v.y, v.z]); } return out; };
  const pushed = SCENARIOS.find(s => s.push), gate = (r, pts) => { const d = pts.map(q => distanceToTarget(r, 'trunk', q)); return {min: Math.min(...d), ok: Math.min(...d) >= 0 && Math.min(...d) <= .005}; };
  let frames = 0;
  for (let t = pushed.push.from; t <= pushed.push.to + 1e-9; t += 1 / 30) {
    const b = pose(pushed, 'blue', t), r = pose(pushed, 'red', t), h = hands(b), fwd = forward(b.yaw);
    for (const s of ['L', 'R']) {
      const g = gate(r, h[s]); assert.ok(g.ok, `push ${t.toFixed(2)} s hand.${s}: closest skin ${(g.min * 1000).toFixed(1)} mm from the protector (must be 0–5 mm)`);
      for (const k of [.02, -.02]) assert.ok(!gate(r, h[s].map(q => q.map((c, j) => c + fwd[j] * k))).ok, `control: hand.${s} moved ${k * 100} cm must fail`);
    }
    frames++;
  }
  assert.ok(frames >= 30, 'every frame of the one-second push');
});

/* Kick footwork, measured on the drawn poses: a foot on the floor stays put. From contact until the kick has landed
   (tc .. tc + 0.8 s) the kicker's planted feet slide at most 2 cm in all (the support foot pivots, it doesn't glide back),
   a kicker who falls included (the standing foot scraped 20 cm as the fall began), and the kicker lands clear of the
   defender: no kicker foot within 0.4 m of a defender foot, now or at the clip's end. */
test('kicks: no planted foot glides along the floor after contact, and the kicker lands clear of the defender\'s feet', () => {
  const kicks = SCENARIOS.filter(s => /^(instep|ball|heel)/.test((s.contact || s.miss)?.limb || ''));
  assert.ok(kicks.length >= 9, 'every kick scenario is checked');
  const planted = BODY.ankleHeight + .015, h = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  for (const s of kicks) {
    const by = (s.contact || s.miss).by, other = by === 'blue' ? 'red' : 'blue';
    let slide = 0;
    for (const side of ['left', 'right']) { let prev = null;
      for (let t = s.tc; t <= s.tc + .8 + 1e-9; t += 1 / 240) { const a = pose(s, by, t).legs[side].ankle; if (prev && prev[1] <= planted && a[1] <= planted) slide += h(a, prev); prev = a; } }
    assert.ok(slide <= .02, `${s.id}: the kicker's planted feet slide ${(slide * 100).toFixed(1)} cm after contact (at most 2 cm)`);
    for (const t of [s.tc + .8, s.duration]) {
      if (s.fall && t >= s.fall.by) continue;
      const a = pose(s, by, t), d = pose(s, other, t);
      for (const x of ['left', 'right']) for (const y of ['left', 'right']) assert.ok(h(a.legs[x].ankle, d.legs[y].ankle) >= .4, `${s.id} at ${t.toFixed(2)} s: kicker's ${x} foot ${h(a.legs[x].ankle, d.legs[y].ankle).toFixed(2)} m from the defender's ${y} foot`);
    }
  }
});

/* Punches, on the drawn meshes: at contact the striking hand's skin, posed exactly as the arena draws it, touches the
   target (its closest vertex within 5 mm of the surface) and is not buried in it (at most 25 mm into the padding); a
   frame before and after, it is off the target, so it lands at the stated moment (a fist easing to a stop on the
   surface touched 33 ms early). The old fist point 7 cm past the wrist put the drawn fist 72–86 mm inside. */
test('punches: the drawn fist lands on the protector or head protector at the stated moment, not buried in it', async () => {
  const THREE = await import('../vendor/three/three.module.js'), {createAvatarCore} = await import('../js/animation/avatar-core.js');
  const meta = JSON.parse(readFileSync(new URL('../assets/animation/avatar-v2.json', import.meta.url))), bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url));
  const core = createAvatarCore(THREE), av = core.buildAvatar(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), poser = core.createPoser(av), names = meta.bones.map(b => b.name);
  let skin = null; av.root.traverse(o => { if (o.isSkinnedMesh && o.name === 'skin') skin = o; });
  const a = skin.geometry.attributes, HAND = /^(hand|index\d|middle\d|ring\d|pinky\d|thumb\d)\.([LR])$/, side = new Map();
  for (let i = 0; i < a.position.count; i++) { let w = -1, bi = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; bi = a.skinIndex.getComponent(i, k); } } const m = HAND.exec(names[bi]); if (m) side.set(i, m[2]); }
  const punches = SCENARIOS.filter(s => /^fist/.test(s.contact?.limb || ''));
  assert.ok(punches.length >= 3, 'every punch scenario is checked');
  const deepestAt = (s, t) => { const c = s.contact, other = c.by === 'blue' ? 'red' : 'blue', S = c.limb.endsWith('left') ? 'L' : 'R', d = pose(s, other, t);
    poser(pose(s, c.by, t)); av.root.updateMatrixWorld(true); let deepest = 9; const v = new THREE.Vector3();
    for (const [i, sd] of side) { if (sd !== S) continue; v.fromBufferAttribute(a.position, i); skin.applyBoneTransform(i, v); v.applyMatrix4(skin.matrixWorld); deepest = Math.min(deepest, distanceToTarget(d, c.region, [v.x, v.y, v.z])); }
    return deepest; };
  for (const s of punches) {
    const c = s.contact, deepest = deepestAt(s, s.tc);
    assert.ok(deepest <= .005, `${s.id}: the fist reaches the ${c.region} (closest skin ${(deepest * 1000).toFixed(1)} mm from it)`);
    assert.ok(deepest >= -.025, `${s.id}: the fist is not buried (${(-deepest * 1000).toFixed(1)} mm into the ${c.region}, at most 25 mm)`);
    for (const t of [s.tc - 1 / 30, s.tc + 1 / 30]) assert.ok(deepestAt(s, t) > 0, `${s.id}: the fist is off the ${c.region} at ${t.toFixed(3)} s`);
  }
});

/* Kicks, on the drawn meshes: at contact the striking foot's skin (instep, heel or ball as the technique lands), posed
   exactly as the arena draws it, touches the target (closest vertex within 5 mm of the surface) and is not buried in it
   (at most 25 mm in); a frame before and after, it is off the target. The old strike point inside the foot put the drawn
   toes 76–123 mm into the protector, head protector or thigh. */
test('kicks: the drawn foot lands on the target, not buried in it, and comes straight off', async () => {
  const THREE = await import('../vendor/three/three.module.js'), {createAvatarCore} = await import('../js/animation/avatar-core.js');
  const meta = JSON.parse(readFileSync(new URL('../assets/animation/avatar-v2.json', import.meta.url))), bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url));
  const core = createAvatarCore(THREE), av = core.buildAvatar(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), poser = core.createPoser(av), names = meta.bones.map(b => b.name);
  let skin = null, cloth = null; av.root.traverse(o => { if (o.isSkinnedMesh && o.name === 'skin') skin = o; if (o.isSkinnedMesh && o.name === 'cloth') cloth = o; });
  const a = skin.geometry.attributes, FOOTB = /^foot\.([LR])$/, side = new Map(), cuff = new Map(), ca = cloth.geometry.attributes;
  const dom = (g, i) => { let w = -1, bi = 0; for (let k = 0; k < 4; k++) { const x = g.skinWeight.getComponent(i, k); if (x > w) { w = x; bi = g.skinIndex.getComponent(i, k); } } return names[bi]; };
  for (let i = 0; i < a.position.count; i++) { const m = FOOTB.exec(dom(a, i)); if (m) side.set(i, m[1]); }
  for (let i = 0; i < ca.position.count; i++) { const m = /^(shin|foot)\.([LR])$/.exec(dom(ca, i)); if (m) cuff.set(i, m[2]); }
  const kicks = SCENARIOS.filter(s => /^(instep|heel|ball)/.test(s.contact?.limb || ''));
  assert.ok(kicks.length >= 9, 'every kick scenario is checked');
  const deepestAt = (s, t) => { const c = s.contact, S = c.limb.endsWith('left') ? 'L' : 'R', d = pose(s, c.on, t); poser(pose(s, c.by, t)); av.root.updateMatrixWorld(true);
    let deepest = 9; const v = new THREE.Vector3();
    for (const [i, sd] of side) { if (sd !== S) continue; v.fromBufferAttribute(a.position, i); skin.applyBoneTransform(i, v); v.applyMatrix4(skin.matrixWorld); deepest = Math.min(deepest, distanceToTarget(d, c.region, [v.x, v.y, v.z])); }
    return deepest; };
  for (const s of kicks) {
    const d = deepestAt(s, s.tc);
    assert.ok(d <= .005, `${s.id}: the foot reaches the ${s.contact.region} (closest skin ${(d * 1000).toFixed(1)} mm from it)`);
    assert.ok(d >= -.025, `${s.id}: the foot is not buried (${(-d * 1000).toFixed(1)} mm into the ${s.contact.region}, at most 25 mm)`);
    for (const t of [s.tc - 1 / 30, s.tc + 1 / 30]) assert.ok(deepestAt(s, t) > 0, `${s.id}: the foot is off the ${s.contact.region} at ${t.toFixed(3)} s`);
    // The trouser leg over the striking foot lands with it: its loose cuff may press into the target as cloth does, by at
    // most 25 mm (the skin of the foot is checked above).
    const c = s.contact, S = c.limb.endsWith('left') ? 'L' : 'R', dd = pose(s, c.on, s.tc); poser(pose(s, c.by, s.tc)); av.root.updateMatrixWorld(true);
    let trouser = 9; const v = new THREE.Vector3();
    for (const [i, sd] of cuff) { if (sd !== S) continue; cloth.getVertexPosition(i, v); v.applyMatrix4(cloth.matrixWorld); trouser = Math.min(trouser, distanceToTarget(dd, c.region, [v.x, v.y, v.z])); }
    assert.ok(trouser >= -.025, `${s.id}: the trouser leg goes ${(-trouser * 1000).toFixed(1)} mm into the ${c.region} (at most 25 mm)`);
  }
});

/* The kick plans are what the planner finds: where each kick lands, the leg's reach, the hip height, the approach and the
   shape of the foot's path, chosen for clearance from the defender and from the kicker's own body (the arena loads the
   stored plans instead of searching). Through every kick, the two fighters' drawn bodies (fighter.js capsules round the
   dobok and gear) stay apart, the striking foot and shin on the target at contact excepted (the drawn trouser cuff there
   is checked on the mesh above), and the kicking leg stays clear of
   the kicker's own standing leg, arms, head and protector (a raised knee may press the protector by up to 5 cm). */
test('kicks: the stored plans are the planner\'s, and the legs clear the defender and the kicker\'s own body', () => {
  const names = new Set(KICKS.map(k => k.name));
  assert.deepEqual([...names].sort(), Object.keys(KICK_PLANS).sort(), 'every kick has a stored plan, and every plan is used');
  for (const name of names) assert.deepEqual(planKick(KICKS.find(k => k.name === name).args), KICK_PLANS[name], `${name}: the stored plan is the planner's`);
  const parts = {head: ['head', 'neck'], trunk: ['trunk', 'chest'], 'below-waist': ['thigh.L', 'thigh.R']};
  for (const s of SCENARIOS.filter(s => /^(instep|heel)/.test((s.contact || s.miss)?.limb || ''))) {
    const c = s.contact || s.miss, side = c.limb.split(':')[1], k = side === 'left' ? 'L' : 'R';
    for (let t = s.tc - .45; t <= s.tc + .8 + 1e-9; t += 1 / 60) {
      if (s.fall && t > s.tc + .3) break;
      const a = pose(s, c.by, t), d = pose(s, c.on, t), at = s.contact && Math.abs(t - s.tc) < .031;
      const g = bodyGap(a, d, (x, y) => at && (x === 'foot.' + k || x === 'shin.' + k) && parts[c.region].includes(y));
      assert.ok(g.gap > -.03, `${s.id} at ${t.toFixed(3)} s: ${g.a} ${(-g.gap * 100).toFixed(1)} cm into the defender's ${g.b}`);
      const own = selfGap(a, side);
      assert.ok(own.gap > -.05, `${s.id} at ${t.toFixed(3)} s: the kicking ${own.a} ${(-own.gap * 100).toFixed(1)} cm into the kicker's own ${own.b}`);
    }
  }
});

/* Each kick swings the way its technique does, measured on the striking point over the last 50 ms before contact in the
   kicker's starting frame: a turning (roundhouse) kick's instep comes round from the kicking side and lands moving
   across toward the kicker's other side, on the side of the target that faces the kicking leg; a spinning hook's heel
   sweeps on round toward the kicking side; a back kick's heel drives out at the target. The first planned low kick came
   back outward onto the inside of the thigh (0.89 of its motion toward the kicking side), which this catches. */
test('kicks: every foot swings onto its target the way its technique does', () => {
  const kicks = SCENARIOS.filter(s => /^(instep|heel)/.test((s.contact || s.miss)?.limb || ''));
  assert.ok(kicks.length >= 10, 'every kick scenario is checked');
  for (const s of kicks) {
    const c = s.contact || s.miss, [surface, side] = c.limb.split(':'), sx = side === 'left' ? 1 : -1, a0 = pose(s, c.by, 0);
    const kind = surface === 'instep' ? 'turning' : /back kick/i.test(s.title) ? 'back' : /spinning kick/i.test(s.title) ? 'spinning' : null;
    assert.ok(kind, `${s.id}: a turning, back or spinning kick`);
    const v = sub(strikePoint(pose(s, c.by, s.tc), c.limb), strikePoint(pose(s, c.by, s.tc - .05), c.limb)), L = leftOf(a0.yaw), F = forward(a0.yaw);
    const k = sx * (v[0] * L[0] + v[2] * L[2]) / len(v), f = (v[0] * F[0] + v[2] * F[2]) / len(v);
    if (kind === 'turning') assert.ok(k <= -.5, `${s.id}: the instep lands moving across from the kicking side (${k.toFixed(2)} of its motion toward that side)`);
    if (kind === 'spinning') assert.ok(k >= .3, `${s.id}: the heel sweeps on round toward the kicking side (${k.toFixed(2)} of its motion)`);
    if (kind === 'back') assert.ok(f >= .7, `${s.id}: the heel drives out at the target (${f.toFixed(2)} of its motion forward)`);
  }
});

/* Walking: no fighter skates. A foot is planted while its ankle is within 1.5 cm of standing height; over a whole
   exchange it moves at most 10 cm along the floor while planted (fighters step: a moving foot lifts). The published
   boundary and push exchanges slid the feet 0.7–3.4 m. A fall too: the standing foot pivots where it is (it scraped
   24 cm in all when the fallen pose was placed from the landing stance). */
test('fighters step instead of gliding: planted feet hardly move along the floor in any exchange', () => {
  const planted = BODY.ankleHeight + .015, dt = 1 / 240;
  for (const s of SCENARIOS) for (const who of ['blue', 'red']) {
    let slide = 0;
    for (const side of ['left', 'right']) { let prev = null;
      for (let t = 0; t <= s.duration + 1e-9; t += dt) { const a = pose(s, who, t).legs[side].ankle; if (prev && prev[1] <= planted && a[1] <= planted) slide += Math.hypot(a[0] - prev[0], a[2] - prev[2]); prev = a; } }
    assert.ok(slide <= .10, `${s.id}: ${who}'s planted feet slide ${(slide * 100).toFixed(1)} cm along the floor (at most 10 cm)`);
  }
});

/* The two fighters' legs never pass through each other: in every exchange their thighs, shins and feet (fighter.js
   capsules round the trousers as drawn) stay apart, pressing at most 3 cm as cloth does, as the kick check allows; a
   kick's striking foot and shin on a thigh at contact excepted (the kick tests check that landing). Checked at 120 Hz.
   Walking in step, the pusher's lead knee swung 5.8 cm into the pushed fighter's (the drawn trousers crossed in eight
   frames), and a stepping punch's lead foot hopped again as the fist snapped back, its knee 4.2 cm into the defender's. */
test('the fighters\' legs never pass through each other', () => {
  const leg = n => /^(thigh|shin|foot)\./.test(n);
  for (const s of SCENARIOS) {
    const c = s.contact, k = /^(instep|heel|ball)/.test(c?.limb || '') ? (c.limb.endsWith('left') ? 'L' : 'R') : null, by = c?.by ?? 'blue', on = by === 'blue' ? 'red' : 'blue';
    for (let t = 0; t <= s.duration + 1e-9; t += 1 / 120) {
      const at = k && Math.abs(t - s.tc) < .031, g = bodyGap(pose(s, by, t), pose(s, on, t), (a, b) => !(leg(a) && leg(b)) || (at && (a === 'foot.' + k || a === 'shin.' + k)));
      assert.ok(g.gap > -.03, `${s.id} at ${t.toFixed(3)} s: the ${by === 'blue' ? 'blue' : 'red'} ${g.a} ${(-g.gap * 100).toFixed(1)} cm into the other fighter's ${g.b}`);
    }
  }
});

/* Every foot a key sets on the floor gets there: the leg reaches it (the drawn ankle within 1 cm of its spot), so no
   foot hangs in the air or trails behind a body that has moved on. The stepping punch's lunge carried the hips beyond
   the planted rear foot's reach (it hung 11–14 cm off the floor), and the first stepping walk stretched strides beyond
   the legs (feet up to 10 cm short of their spots). A fall included. */
test('every foot a key puts on the floor reaches it', () => {
  for (const s of SCENARIOS) for (const who of ['blue', 'red']) for (let t = 0; t <= s.duration + 1e-9; t += 1 / 120) {
    const st = stateAt(s.keys[who], t), p = solveFighter(st);
    for (const side of ['left', 'right']) { const q = st.feet[side].pos; if (q[1] > BODY.ankleHeight + .03) continue;
      const a = p.legs[side].ankle, d = Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]);
      assert.ok(d <= .01, `${s.id} at ${t.toFixed(3)} s: ${who}'s ${side} foot is ${(d * 100).toFixed(1)} cm from its spot on the floor (the leg can't reach it)`); }
  }
});

/* A stepping punch's lead foot lands with the fist and stays down while the fist snaps back; it next lifts to push back
   out into stance. (The snap key had copied the landing step, so the foot hopped 5.6 cm straight after landing.) */
test('punches: the stepping foot stays planted as the fist snaps back', () => {
  const punches = SCENARIOS.filter(s => /^fist/.test(s.contact?.limb || ''));
  assert.ok(punches.length >= 3, 'every punch scenario is checked');
  for (const s of punches) {
    const by = s.contact.by;
    for (let t = s.tc; t <= s.tc + .05 + 1e-9; t += 1 / 240) for (const side of ['left', 'right']) {
      const y = pose(s, by, t).legs[side].ankle[1];
      assert.ok(y <= BODY.ankleHeight + .005, `${s.id} at ${t.toFixed(3)} s: the ${side} foot is ${((y - BODY.ankleHeight) * 100).toFixed(1)} cm off the floor`);
    }
  }
});

/* Punches, on the drawn meshes: the punching arm goes past the defender's guard, not through it. Both fighters are posed
   exactly as the arena draws them; every edge of the punching arm's skin and sleeve triangles (all three corners on that
   arm's bones) is tested against the defender's arm triangles, and the other way round, from 0.15 s before contact to
   0.1 s after, 120 times a second. The trunk punch's planner judged its target on the arm before the fist was placed
   exactly; the arm as it landed then crossed the lead guard's sleeve for eight frames at impact. Capsules can't judge
   this: round loose sleeves they overlap by 4 cm where the drawn sleeves only touch. */
test('punches: the punching arm passes the defender\'s guard without going through it (drawn meshes)', async () => {
  const THREE = await import('../vendor/three/three.module.js'), {createAvatarCore} = await import('../js/animation/avatar-core.js');
  const meta = JSON.parse(readFileSync(new URL('../assets/animation/avatar-v2.json', import.meta.url))), bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url));
  const core = createAvatarCore(THREE), av = core.buildAvatar(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), poser = core.createPoser(av), names = meta.bones.map(b => b.name);
  const ARM = /^(shoulder|upper|elbow|fore|hand|index\d|middle\d|ring\d|pinky\d|thumb\d)\.([LR])$/, meshes = [];
  av.root.traverse(o => { if (o.isSkinnedMesh && (o.name === 'skin' || o.name === 'cloth')) meshes.push(o); });
  // Each mesh's arm triangles, by side.
  const arms = meshes.map(m => { const g = m.geometry, a = g.attributes, idx = g.index.array, out = {L: [], R: []};
    const side = i => { let w = -1, bi = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; bi = a.skinIndex.getComponent(i, k); } } return ARM.exec(names[bi])?.[2]; };
    for (let t = 0; t < idx.length; t += 3) { const s0 = side(idx[t]); if (s0 && side(idx[t + 1]) === s0 && side(idx[t + 2]) === s0) out[s0].push(idx[t], idx[t + 1], idx[t + 2]); }
    return out; });
  // The posed triangles (world space) of the given sides, as flat coordinates.
  const posed = (p, sides) => { poser(p); av.root.updateMatrixWorld(true); const v = new THREE.Vector3(), out = [];
    meshes.forEach((m, k) => { const cache = new Map(), at = i => { let q = cache.get(i); if (!q) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); cache.set(i, q = [v.x, v.y, v.z]); } return q; };
      for (const s of sides) { const list = arms[k][s]; for (let j = 0; j < list.length; j++) out.push(at(list[j])); } });
    return out; };
  const punches = SCENARIOS.filter(s => /^fist/.test(s.contact?.limb || ''));
  assert.ok(punches.length >= 3, 'every punch scenario is checked');
  for (const s of punches) {
    const c = s.contact, S = c.limb.endsWith('left') ? 'L' : 'R';
    for (let t = s.tc - .15; t <= s.tc + .1 + 1e-9; t += 1 / 120) {
      const A = posed(pose(s, c.by, t), [S]), D = posed(pose(s, c.on, t), ['L', 'R']), n = crossings(A, D) + crossings(D, A);
      assert.equal(n, 0, `${s.id} at ${t.toFixed(3)} s: the punching arm crosses the defender's arms (${n} edge crossings)`);
    }
  }
});

/* A raised knee doesn't go through the kicker's own protector: the vest rides up over the thigh (arena.js
   protectorBottoms), as a real one does. On the drawn meshes, through every kick (0.45 s before contact to 0.8 s after,
   60 times a second; a fall after the kick, to the end), no edge of either thigh's trouser triangles crosses the drawn
   protector (shell and both bindings, placed exactly as the arena places it), nor the other way round; standing, the
   protector doesn't move. With the fixed protector the kicking thigh's trousers went through it in 47–98 frames of a
   kick at 120 Hz; in the old fallen pose, a deep squat, the standing thigh's went through it too. */
test('kicks: a raised knee lifts the kicker\'s own protector instead of going through it (drawn meshes)', async () => {
  for (const s of SCENARIOS) for (const who of ['blue', 'red']) assert.ok(protectorBottoms(pose(s, who, 0)).every(b => b === TRUNK.bottom), `${s.id} ${who}: the protector moves while standing`);
  const THREE = await import('../vendor/three/three.module.js'), {createAvatarCore} = await import('../js/animation/avatar-core.js');
  const meta = JSON.parse(readFileSync(new URL('../assets/animation/avatar-v2.json', import.meta.url))), bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url));
  const core = createAvatarCore(THREE), av = core.buildAvatar(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), poser = core.createPoser(av), names = meta.bones.map(b => b.name);
  let cloth = null; av.root.traverse(o => { if (o.isSkinnedMesh && o.name === 'cloth') cloth = o; });
  const g = cloth.geometry, a = g.attributes, idx = g.index.array, dom = i => { let w = -1, bi = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; bi = a.skinIndex.getComponent(i, k); } } return names[bi]; };
  const thigh = {L: [], R: []}; for (let t = 0; t < idx.length; t += 3) for (const S of ['L', 'R']) if ([0, 1, 2].every(j => dom(idx[t + j]) === 'thigh.' + S)) thigh[S].push(idx[t], idx[t + 1], idx[t + 2]);
  const vest = trunkProtector(0x1d4fd8), v = new THREE.Vector3();
  const placed = () => { const out = []; for (const m of vest.children) { const P = m.geometry.attributes.position, I = m.geometry.index.array; for (let j = 0; j < I.length; j++) { v.fromBufferAttribute(P, I[j]).applyMatrix4(m.matrixWorld); out.push([v.x, v.y, v.z]); } } return out; };
  const kicks = SCENARIOS.filter(s => /^(instep|heel|ball)/.test((s.contact || s.miss)?.limb || ''));
  assert.ok(kicks.length >= 10, 'every kick scenario is checked');
  for (const s of kicks) {
    const c = s.contact || s.miss;
    for (let t = s.tc - .45; t <= (s.fall ? s.duration : s.tc + .8) + 1e-9; t += 1 / 60) {
      const p = pose(s, c.by, t); poser(p); av.root.updateMatrixWorld(true); placeProtector(vest, p); vest.updateMatrixWorld(true);
      const B = placed();
      for (const S of ['L', 'R']) {
        const A = []; for (const i of thigh[S]) { cloth.getVertexPosition(i, v); v.applyMatrix4(cloth.matrixWorld); A.push([v.x, v.y, v.z]); }
        const n = crossings(A, B) + crossings(B, A);
        assert.equal(n, 0, `${s.id} at ${t.toFixed(3)} s: the ${S === 'L' ? 'left' : 'right'} thigh's trousers go through the kicker's own protector (${n} edge crossings)`);
      }
    }
  }
});

/* The fall after the back kick is a fall: the kicker goes down onto the seat with the fists braced on the floor behind
   the hips. On the drawn meshes, from 0.2 s after contact to the end, 120 times a second, no edge of either arm's skin
   or sleeve triangles crosses either leg's skin or trouser triangles, nor the other way round. While down (from the
   stated time of the fall to the end, 30 times a second), the seat and both fists rest on the floor (their lowest drawn
   points within 1.5 cm of it), nothing is more than 1 cm into it, and the jacket stays inside the protector. The fallen
   pose was a deep squat 42 cm up: only the feet touched the floor, and the arms, reaching for a floor they couldn't
   reach, hung inside the thighs (169 frames at 120 Hz). Leaning the torso far back instead pushed the jacket out
   through the vest, which turns about the pelvis while the avatar's chest turns about the spine above it. */
test('the fall: the kicker sits down onto the floor, fists braced behind, no arm through a leg (drawn meshes)', async () => {
  const s = SCENARIOS.find(x => x.fall), who = s.fall.fighter;
  const THREE = await import('../vendor/three/three.module.js'), {createAvatarCore} = await import('../js/animation/avatar-core.js');
  const meta = JSON.parse(readFileSync(new URL('../assets/animation/avatar-v2.json', import.meta.url))), bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url));
  const core = createAvatarCore(THREE), av = core.buildAvatar(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), poser = core.createPoser(av), names = meta.bones.map(b => b.name), meshes = [];
  av.root.traverse(o => { if (o.isSkinnedMesh && (o.name === 'skin' || o.name === 'cloth')) meshes.push(o); });
  // Each mesh's vertices by dominant bone; its triangles of each arm, each leg (all three corners on that limb) and the trunk.
  const ARM = /^(shoulder|upper|elbow|fore|hand|index\d|middle\d|ring\d|pinky\d|thumb\d)\.([LR])$/, LEG = /^(thigh|shin|foot)\.([LR])$/, FIST = /^(hand|index\d|middle\d|ring\d|pinky\d|thumb\d)\./;
  const parts = meshes.map(m => { const a = m.geometry.attributes, idx = m.geometry.index.array, dom = [], tris = {armL: [], armR: [], legL: [], legR: [], trunk: []};
    for (let i = 0; i < a.position.count; i++) { let w = -1, bi = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; bi = a.skinIndex.getComponent(i, k); } } dom.push(names[bi]); }
    const tag = i => { const r = ARM.exec(dom[i]) || LEG.exec(dom[i]); return r ? (ARM.test(dom[i]) ? 'arm' : 'leg') + r[2] : /^(pelvis|chest)$/.test(dom[i]) ? 'trunk' : null; };
    for (let t = 0; t < idx.length; t += 3) { const k = tag(idx[t]); if (k && tag(idx[t + 1]) === k && tag(idx[t + 2]) === k) tris[k].push(idx[t], idx[t + 1], idx[t + 2]); }
    return {dom, tris}; });
  const v = new THREE.Vector3(), vest = trunkProtector(0x1d4fd8);
  // The posed triangles of the named parts (flat corner lists) and, if asked, every vertex's height.
  const posed = (p, keys, heights = false) => { poser(p); av.root.updateMatrixWorld(true); const out = Object.fromEntries(keys.map(k => [k, []])), y = [];
    meshes.forEach((m, k) => { const cache = new Map(), at = i => { let q = cache.get(i); if (!q) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); cache.set(i, q = [v.x, v.y, v.z]); } return q; };
      for (const key of keys) for (const i of parts[k].tris[key]) out[key].push(at(i));
      if (heights) for (let i = 0; i < m.geometry.attributes.position.count; i++) y.push([parts[k].dom[i], at(i)[1]]); });
    return {out, y}; };
  for (let t = s.tc + .2; t <= s.duration + 1e-9; t += 1 / 120) {
    const {out: P} = posed(pose(s, who, t), ['armL', 'armR', 'legL', 'legR']);
    for (const A of ['armL', 'armR']) for (const L of ['legL', 'legR']) {
      const n = crossings(P[A], P[L]) + crossings(P[L], P[A]);
      assert.equal(n, 0, `${s.id} at ${t.toFixed(3)} s: the ${A === 'armL' ? 'left' : 'right'} arm goes through the ${L === 'legL' ? 'left' : 'right'} leg (${n} edge crossings)`);
    }
  }
  for (let t = s.fall.by; t <= s.duration + 1e-9; t += 1 / 30) {
    const p = pose(s, who, t), {out: P, y} = posed(p, ['trunk'], true), low = re => Math.min(...y.filter(([b]) => re.test(b)).map(([, h]) => h));
    assert.ok(low(/^pelvis$/) <= .015, `${s.id} at ${t.toFixed(2)} s: the seat is ${(low(/^pelvis$/) * 100).toFixed(1)} cm off the floor`);
    for (const S of ['L', 'R']) { const h = low(new RegExp(FIST.source + S + '$')); assert.ok(h <= .015, `${s.id} at ${t.toFixed(2)} s: the ${S === 'L' ? 'left' : 'right'} fist is ${(h * 100).toFixed(1)} cm off the floor`); }
    assert.ok(low(/./) >= -.01, `${s.id} at ${t.toFixed(2)} s: the body is ${(-low(/./) * 100).toFixed(1)} cm into the floor`);
    placeProtector(vest, p); vest.updateMatrixWorld(true);
    const B = []; for (const m of vest.children) { const Q = m.geometry.attributes.position, I = m.geometry.index.array; for (let j = 0; j < I.length; j++) { v.fromBufferAttribute(Q, I[j]).applyMatrix4(m.matrixWorld); B.push([v.x, v.y, v.z]); } }
    const n = crossings(P.trunk, B) + crossings(B, P.trunk);
    assert.equal(n, 0, `${s.id} at ${t.toFixed(2)} s: the jacket comes through the protector (${n} edge crossings)`);
  }
});

/* The fall is one movement. From 0.2 s after contact to the end, every millisecond: no joint (and no point 15 cm along
   either foot) moves more than 2 cm, and no angle of the body or head turns more than 3° (a jump at 60 frames a second);
   the standing foot stays turned within 60° of the body, pivoting with it. A knee pole and a head turn set in only one
   of two keys made the standing knee jump 35 cm and the head turn 75° at once, and the foot spun 220° the other way. */
test('the fall is one continuous movement: nothing jumps, and the standing foot pivots with the body', () => {
  const s = SCENARIOS.find(x => x.fall), who = s.fall.fighter, K = s.keys[who], c = s.contact, standing = c.limb.endsWith('left') ? 'right' : 'left';
  const points = p => [p.pelvis, ...['left', 'right'].flatMap(x => [p.legs[x].hip, p.legs[x].knee, p.legs[x].ankle, footPoint(p.legs[x], x, [0, 0, .15]), p.arms[x].shoulder, p.arms[x].elbow, p.arms[x].wrist])];
  const angles = st => [st.yaw, st.chestYaw ?? st.yaw, st.lean || 0, st.tilt || 0, st.chestTilt || 0, st.headYaw || 0];
  const wrap = d => ((d % 360) + 540) % 360 - 180;
  let prev = stateAt(K, s.tc + .2), prevP = points(solveFighter(prev));
  for (let i = 1; s.tc + .2 + i / 1000 <= s.duration + 1e-9; i++) {
    const t = s.tc + .2 + i / 1000, st = stateAt(K, t), P = points(solveFighter(st));
    const move = Math.max(...P.map((q, k) => len(sub(q, prevP[k])))), turn = Math.max(...angles(st).map((a, k) => Math.abs(a - angles(prev)[k])));
    assert.ok(move <= .02, `${s.id} at ${t.toFixed(3)} s: a joint moves ${(move * 100).toFixed(1)} cm in 1 ms`);
    assert.ok(turn <= 3, `${s.id} at ${t.toFixed(3)} s: the body or head turns ${turn.toFixed(1)}° in 1 ms`);
    const foot = Math.abs(wrap((st.feet[standing].yaw ?? st.yaw) - st.yaw));
    assert.ok(foot <= 60, `${s.id} at ${t.toFixed(3)} s: the standing foot is turned ${foot.toFixed(0)}° from the body`);
    prev = st; prevP = P;
  }
});

/* Nothing in any exchange jumps. Every exchange, both fighters, every millisecond: where a joint (or a point 15 cm along a
   foot) moves more than 1 cm, or the body or head turns more than 1°, in that millisecond, the move is split into
   quarter-milliseconds. A real movement, however fast, spreads over them; a jump lands in one, because a jump keeps its
   size however finely it is sampled. Before, every kick's head turned up to 75° in one frame as the chamber began and
   its knee jumped up to 28 cm (fields set in one key and not the one before), and the head kicks' knee flipped 42 cm
   as it folded back (a knee aim blended along the leg line, where the bend is undefined). */
test('motion is continuous: in no exchange does a joint, a foot or the head jump from one frame to the next', () => {
  const points = p => [p.pelvis, ...['left', 'right'].flatMap(x => [p.legs[x].hip, p.legs[x].knee, p.legs[x].ankle, footPoint(p.legs[x], x, [0, 0, .15]), p.arms[x].shoulder, p.arms[x].elbow, p.arms[x].wrist])];
  const angles = st => [st.yaw, st.chestYaw ?? st.yaw, st.lean || 0, st.tilt || 0, st.chestTilt || 0, st.headYaw || 0];
  const move = (A, B) => Math.max(...A.map((q, k) => len(sub(q, B[k])))), turn = (a, b) => Math.max(...a.map((x, k) => Math.abs(x - b[k])));
  for (const s of SCENARIOS) for (const who of ['blue', 'red']) {
    const at = t => { const st = stateAt(s.keys[who], t); return {p: points(solveFighter(st)), a: angles(st)}; };
    let prev = at(0);
    for (let i = 1; i / 1000 <= s.duration + 1e-9; i++) {
      const t = i / 1000, now = at(t), d = move(now.p, prev.p), r = turn(now.a, prev.a);
      if (d > .01 || r > 1) {
        let q = prev, dq = 0, rq = 0;
        for (let j = 1; j <= 4; j++) { const c = j === 4 ? now : at(t - .001 + j * .00025); dq = Math.max(dq, move(c.p, q.p)); rq = Math.max(rq, turn(c.a, q.a)); q = c; }
        assert.ok(d <= .01 || dq <= .6 * d, `${s.id} ${who} at ${t.toFixed(3)} s: a joint jumps ${(dq * 100).toFixed(1)} cm in a quarter of a millisecond`);
        assert.ok(r <= 1 || rq <= .6 * r, `${s.id} ${who} at ${t.toFixed(3)} s: the body or head turns ${rq.toFixed(1)}° at once`);
      }
      prev = now;
    }
  }
});
