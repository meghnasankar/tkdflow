/* Referee practice: the decisions match an independent table written from the rule texts; the 3D exchanges show
   what the decision rests on (contact lands on the scoring area at the stated time, a miss misses, a foot crosses the
   boundary, a fighter falls); every scenario is deterministic and answerable from its text alone. */
import test from 'node:test';
import {Worker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PROFILES, CITES, decide, countAfter} from '../js/referee/rules.js';
import {SCENARIOS, ARENA, KICKS, KICK_PLANS} from '../js/referee/scenarios.js';
import {carried, moving, paceAt, solveFighter, stateAt, strikePoint, distanceToTarget, forward, leftOf, pastBoundary, trunkShellPoint, trunkRadius, trunkTop, toBody, TRUNK, HEAD, FOOT, bodyGap, selfGap, footPoint, headCentre} from '../js/referee/fighter.js';
import {addHeadGear, contactMarker, trunkProtector, placeProtector, protectorBottoms} from '../js/referee/arena.js';
import {framing, cameraFor, project, legacyCamera, PRESETS, HOME, ZOOM} from '../js/referee/framing.js';
import {BODY, add, len, norm, scale, sub, rotY} from '../js/animation/motion-math.js';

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
    assert.doesNotMatch([PROFILES[s.profile].name, s.title, ...s.steps, s.evidence.pss, s.evidence.judges].join(' '), /permitted|allowed|prohibited|legal|foul|penalt|gam-jeom|point|\+\d|no head contact/i, `${s.id}: nothing above the question gives the rule away`);
    if (s.id.startsWith('wt-hand-head')) assert.equal(s.evidence.pss, 'No PSS score.', `${s.id}: the reason belongs to the answer`);
    if (s.clock <= 10) assert.match(s.steps.join(' ') + s.title, /\b(6|8) seconds\b/, `${s.id} says it is in the last ten seconds`);
    if (s.facts.pss === false && s.facts.contact && s.facts.technique === 'kick') assert.match(s.evidence.pss, /no valid hit/i, `${s.id} states the sensor result`);
  }
});

test('the page: text alternative, controls, rule sources, real course links and no certification claim', () => {
  const html = readFileSync(new URL('../referee.html', import.meta.url), 'utf8'), main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  for (const id of ['rf-canvas', 'rf-steps', 'rf-evidence-title', 'rf-options', 'rf-feedback', 'rf-play', 'rf-replay', 'rf-speed', 'rf-scrub']) assert.match(main, new RegExp(`id="${id}"`));
  assert.match(main, /<option value="0.25" selected>0.25×<\/option>/, 'slow motion by default');
  for (const id of ['rf-play', 'rf-replay']) assert.match(main, new RegExp(`id="${id}" disabled>`), 'nothing to play until the fighters are there');
  const js = readFileSync(new URL('../js/pages/referee.js', import.meta.url), 'utf8');
  assert.match(js, /onReady\(\) \{ \$\('rf-status'\)\.textContent = ''; \$\('rf-play'\)\.disabled = \$\('rf-replay'\)\.disabled = false; \}/);
  assert.match(js, /\n  \$\('rf-play'\)\.disabled = \$\('rf-replay'\)\.disabled = true;[^\n]*\n  try \{\n    arena = createArena\(/, 'off before the arena starts, whatever the browser kept from the last visit');
  assert.match(main, /<h2 id="rf-title" tabindex="-1" data-load-failed="[^"]+">/, 'the heading of the question is in sight');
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
  for (const id of ['rg-officials', 'rg-sequence', 'rg-scoring', 'rg-penalties', 'rg-winning', 'rg-commands', 'rg-stoppages', 'rg-aau', 'rg-training']) {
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

test('the referee guide says how a round and a match are won, and what AAU does differently', () => {
  const html = readFileSync(new URL('../referee-guide.html', import.meta.url), 'utf8'), start = html.indexOf('id="rg-winning"');
  assert.ok(start > html.indexOf('id="rg-penalties"') && start < html.indexOf('id="rg-commands"'), 'after the penalties it counts');
  assert.match(html, /<li><a href="#rg-winning">How a round and a match are won<\/a><\/li>/);
  const text = html.slice(start, html.indexOf('</section>', start)).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
  const [, best, added, aau] = text.split(/ (?=Best of three Winner)| (?=Points of all rounds added together Winner)| (?=What AAU does differently)/);
  // World Taekwondo, best of three: rounds won, 15 points, five Gam-jeom, and the order for a tied round.
  assert.match(best, /wins more rounds\. WT Art\. 12\.4\.1, p\. 33/);
  assert.match(best, /15 points ahead in a round[^.]*\. This does not apply in the semi-finals and finals of the senior division\. WT Art\. 16 Explanation #3, p\. 47/);
  assert.match(best, /five Gam-jeom in one round give that round to the opponent\. WT Art\. 14\.7\.1, p\. 37/);
  assert.match(best, /there is no extra round[\s\S]*Art\. 15\.5, p\. 43 more points from turning kicks; the first to score through the sensors, not counting points from a Gam-jeom; if nobody scored through the sensors, more hits that the sensors registered; the first registered hit; the referee and judges decide/);
  // Points added together: 20 points, ten Gam-jeom and the golden round.
  assert.match(added, /20 points ahead at the end of the second round, or at any time in the third, ends the match/);
  assert.match(added, /ten Gam-jeom in the match lose it\. WT Art\. 14\.7–14\.8, p\. 37/);
  assert.match(added, /golden round of one minute\. Earlier points no longer count\. The first to score two points wins, and so does a contestant whose opponent gets two Gam-jeom\.[\s\S]*WT Art\. 7\.1\.1, p\. 25; Art\. 15\.1–15\.4, p\. 43/);
  assert.match(aau, /only the best of three[\s\S]*AAU Art\. 6, p\. 40; Art\. 11\.8, p\. 44; Art\. 13\.4, p\. 49/);
  assert.doesNotMatch(aau, /Two things differ/);
  assert.match(aau, /60 seconds for all color belts and most black belts\. In World Class black belt divisions, 90 seconds at ages 12 to 17, and 120 or 90 seconds at ages 18 to 32\./);
  assert.match(aau, /The rest between rounds is 30 seconds; only World Class black belts aged 18 to 32 can have 60\./);
  assert.match(aau, /head first, then trunk, punch and Gam-jeom\.[\s\S]*AAU Art\. 13\.2, p\. 49/);
});

test('the referee guide’s tables, contents and references are styled, and its three columns fit a phone', () => {
  const css = readFileSync(new URL('../css/referee.css', import.meta.url), 'utf8');
  assert.match(css, /\.rg-table th, \.rg-table td \{ padding: 10px 12px; border: 1px solid/);
  assert.match(css, /@media \(max-width: 480px\) \{\s*\.rg-table \{ table-layout: fixed;/);
  assert.match(css, /\.rg-toc a \{[^}]*min-height: 44px/);
  assert.match(css, /\.rg-ref, [^{]*\{ font-size: \.85rem/);
  assert.match(css, /\.page-hero \.section-label \{ overflow-wrap: anywhere; \}/, 'letters at 200% on a small phone');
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
    if (p.key === 'referee') assert.match(html, /<body data-page="referee" data-paper="own">/, p.file);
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
  assert.match(html, /<div class="rf-head" id="rf-head">[\s\S]*?<h2 id="rf-title" tabindex="-1"[^>]*>/, 'the heading can take focus');
  assert.match(js, /h\.focus\(\{preventScroll: true\}\); \$\('rf-head'\)\.scrollIntoView\(\{block: 'start'/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.rf-head \{[^}]*scroll-margin-top: 84px/, 'clears the sticky header');
  const first = SCENARIOS[0];
  assert.equal(first.id, 'wt-trunk-kick'); assert.match(first.steps.join(' '), /lands on Hong’s red chest protector at 1\.50 s/);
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
/* Where a planted foot holds the mat: the ball of the foot, which stays put while the foot turns on it (the ankle swings round it).
   Its height is the ankle's, which says whether the foot is down. */
const onMat = leg => { const b = rotY([0, 0, BODY.ballOffset], leg.yaw); return [leg.ankle[0] + b[0], leg.ankle[1], leg.ankle[2] + b[2]]; };
test('kicks: no planted foot glides along the floor after contact, and the kicker lands clear of the defender\'s feet', () => {
  const kicks = SCENARIOS.filter(s => /^(instep|ball|heel)/.test((s.contact || s.miss)?.limb || ''));
  assert.ok(kicks.length >= 9, 'every kick scenario is checked');
  const planted = BODY.ankleHeight + .015, h = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  for (const s of kicks) {
    const by = (s.contact || s.miss).by, other = by === 'blue' ? 'red' : 'blue';
    let slide = 0;
    for (const side of ['left', 'right']) { let prev = null;
      for (let t = s.tc; t <= s.tc + .8 + 1e-9; t += 1 / 240) { const a = onMat(pose(s, by, t).legs[side]); if (prev && prev[1] <= planted && a[1] <= planted) slide += h(a, prev); prev = a; } }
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
test('kicks: the stored plans are the planner\'s, and the legs clear the defender and the kicker\'s own body', async () => {
  const names = new Set(KICKS.map(k => k.name));
  assert.deepEqual([...names].sort(), Object.keys(KICK_PLANS).sort(), 'every kick has a stored plan, and every plan is used');
  const plan = name => new Promise((done, fail) => { const w = new Worker(new URL('./helpers/plan-kick.mjs', import.meta.url), {workerData: name}); w.once('message', done); w.once('error', fail); w.once('exit', code => code && fail(new Error(`planning ${name} stopped with ${code}`))); });
  const planned = await Promise.all([...names].map(plan));   // each in its own thread: together they take as long as the slowest
  for (const [i, name] of [...names].entries()) assert.deepEqual(planned[i], KICK_PLANS[name], `${name}: the stored plan is the planner's`);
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

/* A back kick is a thrust. Over the last 50 ms the heel drives at the target in a straight line (within 1.5 cm of it), rising at most
   30 degrees and never falling, gaining on it all the way, never slower than 4 m/s. Swung from the hip in one go instead, it rises in
   front of the defender, all but stops, and drops onto the protector. Nor is it flicked up first: before the drive the heel moves
   no faster than 1.4 times the drive itself. (Until 22 December the drive had to be level within 3 cm. That made the heel rise the
   whole way first, twice as fast as it then struck, like a mule's kick; the second control lifts it level again.) */
test('back kicks: the heel drives straight in at the target', () => {
  const drive = (keys, s) => { const c = s.contact, side = c.limb.split(':')[1], heel = t => strikePoint(solveFighter(stateAt(keys, t)), c.limb), to = heel(s.tc), from = heel(s.tc - .05), way = sub(to, from), dt = 1 / 240;
    let slowest = 99, off = 0, fastest = 0, lift = 0, falls = 0; assert.ok(side);
    for (let t = s.tc - .05; t < s.tc - 1e-6; t += dt) { const p = heel(t), q = heel(Math.min(s.tc, t + dt)), u = (len(sub(p, from)) / len(way)); slowest = Math.min(slowest, (len(sub(to, p)) - len(sub(to, q))) / dt); fastest = Math.max(fastest, len(sub(q, p)) / dt);
      off = Math.max(off, len(sub(sub(p, from), way.map(x => x * u)))); falls = Math.max(falls, p[1] - q[1]); }
    for (let t = s.tc - .35; t < s.tc - .06; t += dt) lift = Math.max(lift, len(sub(heel(t + dt), heel(t))) / dt);
    return {slowest, off, falls, rise: Math.asin(way[1] / len(way)) * 180 / Math.PI, lift: lift / fastest}; };
  const kicks = SCENARIOS.filter(s => /back kick/i.test(s.title)); assert.equal(kicks.length, 2);
  for (const s of kicks) {
    const keys = s.keys[s.contact.by], d = drive(keys, s);
    assert.ok(d.slowest > 4, `${s.id}: the heel closes on the target at ${d.slowest.toFixed(1)} m/s at its slowest`);
    assert.ok(d.off < .015, `${s.id}: ${(d.off * 100).toFixed(1)} cm off its straight line on the way in`);
    assert.ok(d.rise >= 0 && d.rise < 30 && d.falls < .002, `${s.id}: it rises ${d.rise.toFixed(0)} degrees on the way in`);
    assert.ok(d.lift < 1.4, `${s.id}: before the drive the heel is flicked up at ${d.lift.toFixed(2)} times its speed`);
    const i = keys.findIndex(k => k.t === s.tc), side = s.contact.limb.split(':')[1], {swing, onShin} = keys[i - 1], swung = drive([...keys.slice(0, i - 1), {...keys[i], ease: undefined, strike: side, swing, onShin}, ...keys.slice(i + 1)], s);
    assert.ok(swung.slowest < 2 && swung.falls > .002, 'swung from the hip it does neither');
    const cocked = structuredClone(keys[i - 1]), foot = cocked.state.feet[side], hit = keys[i].state.feet[side]; foot.pos[0] = hit.pos[0] + (foot.pos[0] - hit.pos[0]) * .9; foot.pos[2] = hit.pos[2] + (foot.pos[2] - hit.pos[2]) * .9; foot.pos[1] = hit.pos[1];
    assert.ok(drive([...keys.slice(0, i - 1), cocked, ...keys.slice(i)], s).lift > 1.7, 'control: lifted level with the target first, the lift is the fastest part');
  }
});

/* Coming back is not the violent part: the striking foot or fist leaves no faster than 1.2 times its fastest approach, and once it
   has come down from the target it does not rise again by more than 8 cm before the step down (a hand goes back up to its guard,
   which is not a rebound). The back kick's heel left at 15.2 m/s after arriving at 6, dropped almost to the mat and rose 12 cm.
   Control: folded in as fast as it was. */
test('strikes: the limb comes back no more violently than it went', () => {
  const back = (keys, s) => { const c = s.contact || s.miss, at = t => strikePoint(solveFighter(stateAt(keys, t)), c.limb), v = t => len(sub(at(t + 1 / 480), at(t - 1 / 480))) * 240; let come = 0, go = 0, low = 9, rise = 0;
    for (let t = s.tc - .35; t < s.tc - .004; t += 1 / 240) come = Math.max(come, v(t));
    for (let t = s.tc + .004; t < s.tc + .4; t += 1 / 240) { go = Math.max(go, v(t)); const y = at(t)[1]; low = Math.min(low, y); rise = Math.max(rise, y - low); }
    return {ratio: go / come, rise, foot: !/^fist/.test(c.limb)}; };
  const strikes = SCENARIOS.filter(s => s.contact || s.miss); assert.ok(strikes.length >= 13);
  for (const s of strikes) { const r = back(s.keys[(s.contact || s.miss).by], s);
    assert.ok(r.ratio < 1.2, `${s.id}: it leaves at ${r.ratio.toFixed(2)} times its approach`); if (r.foot) assert.ok(r.rise < .08, `${s.id}: the foot drops and rises again by ${(r.rise * 100).toFixed(0)} cm`); }
  const s = SCENARIOS.find(s => s.id === 'wt-turning-trunk'), keys = s.keys.blue, i = keys.findIndex(k => k.t === s.tc) + 2, fast = [...keys.slice(0, i), {...keys[i], t: s.tc + (keys[i].t - s.tc) * .6}, ...keys.slice(i + 1)];
  assert.ok(back(fast, s).ratio > 1.2, 'control: folded in 0.6 of the time it whips');
});

/* Whoever throws a turning kick or a punch looks at the opponent as it lands and after (within 20 degrees); a back or spinning kick
   looks over the shoulder as far as a neck turns (75). And a punch lands with the arm extended: its elbow bent under 58 degrees. */
test('strikers keep their eyes on the opponent, and punches land with the arm extended', () => {
  const wrap = a => ((a + 540) % 360 + 360) % 360 - 180, off = (p, q) => { const d = sub(headCentre(q), headCentre(p)); return Math.abs(wrap(Math.atan2(d[0], d[2]) * 180 / Math.PI - ((p.chestYaw ?? p.yaw) + (p.headYaw || 0)))); };
  let punches = 0; for (const s of SCENARIOS.filter(s => s.contact || s.miss)) { const c = s.contact || s.miss, turned = /heel/.test(c.limb);
    for (let t = s.tc; t <= s.tc + .6; t += 1 / 60) { const g = off(pose(s, c.by, t), pose(s, c.on, t)); assert.ok(g < (turned ? 76 : 20), `${s.id} at ${t.toFixed(2)} s: ${c.by} looks ${g.toFixed(0)} degrees past ${c.on}`); }
    if (!/^fist/.test(c.limb)) continue; punches++;
    const a = pose(s, c.by, s.tc).arms[c.limb.split(':')[1]], u = sub(a.elbow, a.shoulder), f = sub(a.wrist, a.elbow), bend = Math.acos((u[0] * f[0] + u[1] * f[1] + u[2] * f[2]) / len(u) / len(f)) * 180 / Math.PI;
    assert.ok(bend < 58, `${s.id}: the elbow is bent ${bend.toFixed(0)} degrees as the fist lands`); }
  assert.equal(punches, 3); const s = SCENARIOS.find(s => s.id === 'wt-trunk-kick'), p = pose(s, 'blue', s.tc); assert.ok(off({...p, headYaw: (p.headYaw || 0) + 40}, pose(s, 'red', s.tc)) > 20, 'control: a head turned away');
});

/* The pushed fighter reacts to the push, not before it: her guard stays at its height (within 6 cm) until the hands arrive and through
   the push, and she is leaning back once it has begun. She used to throw both fists up a tenth of a second before she was touched. */
test('push: the pushed fighter keeps her guard up and leans back', () => {
  const s = SCENARIOS.find(s => s.push), {from, to, on} = s.push, hands = t => { const p = pose(s, on, t); return ['left', 'right'].map(k => p.arms[k].wrist[1] - p.pelvis[1]); }, start = hands(0);
  const least = t => Math.max(...hands(t).map((y, i) => Math.abs(y - start[i])));
  for (let t = 0; t <= to; t += 1 / 60) assert.ok(least(t) < .06, `${t.toFixed(2)} s: her hands are ${(least(t) * 100).toFixed(0)} cm from their height in the guard`);
  for (let t = from + .3; t <= to; t += 1 / 30) assert.ok(pose(s, on, t).lean <= -5, `${t.toFixed(2)} s: she does not lean back`);
  for (let t = 0; t <= from; t += 1 / 30) assert.ok(pose(s, on, t).lean > -1, `${t.toFixed(2)} s: she leans before the hands are on her`);
});

/* The gold marker rides on the fighter who was struck: for its 0.6 s it stays on the struck surface, wherever the head, trunk or thigh
   goes. It stayed where the contact was in the air, up to 12.6 cm off the head as that rocked away (the control). */
test('the contact marker stays on the spot that was struck', () => {
  let left = 0; const hits = SCENARIOS.filter(s => s.contact);
  for (const s of hits) { const c = s.contact, was = pose(s, c.on, s.tc), p = strikePoint(pose(s, c.by, s.tc), c.limb), d0 = distanceToTarget(was, c.region, p); let far = 0;
    for (let t = s.tc; t <= s.tc + .6; t += 1 / 60) { const now = pose(s, c.on, t), d = Math.abs(distanceToTarget(now, c.region, carried(c.region, was, now, p)) - d0); assert.ok(d < .02, `${s.id} at ${t.toFixed(2)} s: the marker is ${(d * 100).toFixed(1)} cm off the ${c.region}`); far = Math.max(far, Math.abs(distanceToTarget(now, c.region, p) - d0)); }
    if (far > .04) left++; }
  assert.ok(left >= 6, `control: left in the air it would be more than 4 cm off in ${left} of ${hits.length} exchanges`);
  // On a head that turns it goes round with the face, not only along with the skull (which is a ball: the distance to it does not tell).
  const was = pose(hits[0], hits[0].contact.on, hits[0].tc), turned = {...was, headYaw: (was.headYaw || 0) + 40}, spot = add(headCentre(was), rotY([0, 0, HEAD.radius], (was.chestYaw ?? was.yaw) + (was.headYaw || 0) + 30)), at = sub(carried('head', was, turned, spot), headCentre(turned));
  const round = Math.atan2(at[0], at[2]) * 180 / Math.PI - (turned.chestYaw ?? turned.yaw) - turned.headYaw; assert.ok(Math.abs(((round - 30) % 360 + 540) % 360 - 180) < .5, `struck 30° left of the nose, the marker is ${(((round % 360) + 540) % 360 - 180).toFixed(0)}° from it once the head has turned`);
  assert.match(readFileSync(new URL('../js/referee/arena.js', import.meta.url), 'utf8'), /flash\.show\(c \? time - scenario\.tc : -1, \(\) => \{ const hit = poses\(scenario\.tc\); return carried\(c\.region, hit\[c\.on\], p\[c\.on\], strikePoint\(hit\[c\.by\], c\.limb\)\); \}\);/);
});

/* A fall is a fall: from the loss of balance to the floor the hips speed up no faster than anything that drops (9.8 m/s²). They were pulled down
   at 12.7. The same fall played a fifth faster is over it (the control). */
test('a fighter who falls comes down no faster than gravity', () => {
  let falls = 0;
  for (const s of SCENARIOS.filter(s => s.fall)) {
    const h = 1 / 120, y = (t, rate) => pose(s, s.fall.fighter, t * rate).pelvis[1], pull = rate => { let most = 0; for (let t = s.tc / rate; t < s.fall.by / rate - h; t += h) most = Math.max(most, -(y(t + h, rate) - 2 * y(t, rate) + y(t - h, rate)) / h / h); return most; };
    falls++; assert.ok(y(s.tc, 1) - y(s.fall.by, 1) > .5, `${s.id}: she goes down to the floor`); assert.ok(pull(1) < 9.8, `${s.id}: the hips are pulled down at ${pull(1).toFixed(1)} m/s²`); assert.ok(pull(1.2) > 9.8, `a fifth faster it is ${pull(1.2).toFixed(1)}`);
  }
  assert.ok(falls >= 1);
});

/* On the way from the chamber to the target the kicker's hips keep going: they don't swing past where they are at contact and back. In the
   spinning kick they went 10 cm beyond it (the control). */
test('kicks: the hips go to where they are at contact, not past it and back', () => {
  const past = path => { const end = path.at(-1), way = norm(sub(end, path[0])); return Math.max(...path.map(p => sub(p, end).reduce((n, v, i) => n + v * way[i], 0))); };
  let kicks = 0;
  for (const s of SCENARIOS.filter(s => s.contact && /^(instep|heel)/.test(s.contact.limb))) {
    const path = Array.from({length: 18}, (_, k) => pose(s, s.contact.by, s.tc - (17 - k) / 100).pelvis); kicks++;
    assert.ok(past(path) < .01, `${s.id}: the hips go ${(past(path) * 100).toFixed(1)} cm past where they are at contact`);
    const swung = path.map((p, k) => k === 10 ? add(path.at(-1), scale(norm(sub(path.at(-1), path[0])), .1)) : p); assert.ok(past(swung) > .09);
  }
  assert.ok(kicks >= 9, `${kicks} kicks`);
});

test('the flash at a contact lasts .6 s and shows through the fighter it landed on', () => {
  const {marker, ghost, show} = contactMarker(), spot = [.1, 1.2, .3], both = [marker, ghost];
  for (const age of [-.01, .61, -1]) { show(age, () => assert.fail('nothing to place')); assert.ok(both.every(m => !m.visible), `${age} s`); }
  let last = 1;
  for (const age of [0, .2, .4, .59]) { show(age, () => spot);
    for (const m of both) { assert.ok(m.visible); assert.deepEqual(m.position.toArray(), spot); assert.ok(Math.abs(m.scale.x - 1 - 1.5 * age) < 1e-9); }
    assert.ok(ghost.material.opacity > 0 && ghost.material.opacity < .5 * marker.material.opacity && marker.material.opacity < last, `${age} s: the copy is fainter and both fade`); last = marker.material.opacity; }
  // The body in front hides the marker but not the copy, which is drawn after everything else.
  assert.ok(marker.material.depthTest && !ghost.material.depthTest && ghost.renderOrder > marker.renderOrder);
  assert.match(readFileSync(new URL('../js/referee/arena.js', import.meta.url), 'utf8'), /scene\.add\(flash\.marker, flash\.ghost\)/);
});

/* Slow motion slows the exchange, not the standing about before and after it: at a quarter speed nothing happened for four seconds after
   Play. While time runs at full speed nobody moves, in any exchange. */
test('slow motion is for the exchange: full speed only while nobody moves', () => {
  let full = 0, before = 0;
  for (const s of SCENARIOS) {
    const span = moving(s), at = t => ['blue', 'red'].flatMap(on => { const p = pose(s, on, t); return [p.pelvis, ...['left', 'right'].flatMap(k => [p.arms[k].wrist, p.legs[k].ankle])]; }), STEP = 1 / 30; let wait = 0;
    assert.ok(span.from < span.to && span.to <= s.duration, s.id);
    for (let t = 0; t < s.duration - STEP; t += STEP) {
      const pace = paceAt(t, .25, span); assert.equal(paceAt(t, 1, span), 1); assert.equal(paceAt(t, 2, span) >= 1, true); if (t < span.from) wait += STEP / pace;
      if (pace === 1) { full++; const a = at(t), b = at(t + STEP), most = Math.max(...a.map((q, k) => len(sub(q, b[k])))); assert.ok(most < .002, `${s.id} at ${t.toFixed(2)} s: a joint moves ${(most * 1000).toFixed(1)} mm in a frame at full speed`); }
      else assert.equal(pace, .25);
    }
    if (s.tc) assert.equal(paceAt(s.tc, .25, span), .25, `${s.id}: the contact itself is slow`);
    assert.ok(wait < 1.8, `${s.id}: at a quarter speed the first movement comes ${wait.toFixed(1)} s after Play`); before = Math.max(before, 4 * span.from);
  }
  assert.ok(full > 300, `${full} frames at full speed`); assert.ok(before > 3, `slowed from the start, one would begin ${before.toFixed(1)} s after Play (control)`);
  assert.match(readFileSync(new URL('../js/referee/arena.js', import.meta.url), 'utf8'), /time \+ dt \* paceAt\(time, rate, span\)/);
});

/* The head protector is closed over the crown and the forehead and open over the face; the hair it covers is under it, not through it. */
test('the head protector covers the hair of the crown and leaves the face free', async () => {
  const {THREE, core, meta, binary} = await import('./helpers/detailed-avatar.mjs'), fighter = () => core.buildAvatar(meta, binary.slice(0)).root;
  const centre = root => { root.updateMatrixWorld(true); const c = root.getObjectByName('chest').getWorldPosition(new THREE.Vector3()); return c.add(new THREE.Vector3(...HEAD.centre)); };
  const points = (root, name) => { const P = root.children.find(o => o.isSkinnedMesh && o.name === name).geometry.attributes.position; return Array.from({length: P.count}, (_, i) => new THREE.Vector3().fromBufferAttribute(P, i)); };
  const worn = fighter(), gear = addHeadGear(worn, 0xc8102e), c = centre(worn), ray = new THREE.Raycaster();
  const shell = way => { ray.set(c, way); return ray.intersectObjects([gear, ...gear.children], false)[0]?.distance ?? 0; };   // how far out the protector is that way; 0: open
  const seen = root => points(root, 'hair').filter(p => { const out = p.clone().sub(c), r = out.length(); return Math.acos(out.y / r) < .95 && r > shell(out.normalize()); }).length;
  assert.equal(seen(worn), 0, 'hair of the crown shows through the protector or beside it');
  assert.ok(seen(fighter()) > 20, 'the hair as it is without a protector would (negative control)');
  const face = points(worn, 'skin').map(p => p.clone().sub(c)).filter(v => v.length() > .08 && v.length() < .16 && Math.abs(Math.atan2(v.x, v.z)) < .45 && Math.acos(v.y / v.length()) > 1.15 && Math.acos(v.y / v.length()) < 2);
  assert.ok(face.length > 100 && face.every(v => !shell(v.normalize())), `the face is open (${face.length} points)`);
});

/* The kick that misses has to look like one from the view the exchange opens in (Side: the picture's width is the line between the
   fighters). Nowhere does any of the foot, while it is as high as the head, come within 6 cm of the head protector across that
   picture, and it swings on through instead of stopping dead as a kick on a target does. It stopped 10 cm to the side of the
   head, in line with the camera: a learner saw the same picture as the kick that touches. */
test('the kick that misses is seen to miss, in the view the exchange opens in', () => {
  const s = SCENARIOS.find(s => s.miss), side = s.miss.limb.split(':')[1], gap = keys => { let least = 9;
    for (let t = s.tc - .2; t <= s.tc + .3; t += 1 / 240) { const leg = solveFighter(stateAt(keys, t)).legs[side], head = headCentre(pose(s, s.miss.on, t));
      for (const q of FOOT.hull) { const p = footPoint(leg, side, q); if (Math.abs(p[1] - head[1]) < HEAD.radius) least = Math.min(least, head[2] - HEAD.radius - p[2]); } }
    return least; };
  assert.equal(HOME.azimuth, 90, 'the Side view looks across the line between the fighters');
  assert.ok(gap(s.keys.blue) > .06, `${(gap(s.keys.blue) * 100).toFixed(1)} cm between the foot and the head in the picture`);
  const touch = SCENARIOS.find(x => x.id === 'aau-grassroot-head-touch'); assert.ok(gap(touch.keys.blue) < 0, 'the kick that touches shows no gap');
  const at = t => pose(s, 'blue', t).legs[side].ankle, speed = t => len(sub(at(t + 1 / 240), at(t))) * 240;
  for (let t = s.tc - .06; t < s.tc + .15; t += 1 / 240) assert.ok(speed(t) > 3, `the foot slows to ${speed(t).toFixed(1)} m/s at ${t.toFixed(2)} s`);
});

/* A trunk kick lands on the protector's middle, not its bottom binding, where it looked like a kick to the belt. */
test('trunk kicks land on the middle of the protector', () => {
  const at = Object.values(KICK_PLANS).filter(p => p.target.at === 'trunk').map(p => p.target.y); assert.ok(at.length >= 2);
  for (const y of at) assert.ok(y > TRUNK.bottom + .09 && y < trunkTop(0) - .05, `${((y - TRUNK.bottom) * 100).toFixed(0)} cm above its lower edge`);
});

/* Both fighters keep a whole shadow in every exchange. The light follows the point between them; the area one performer needs
   cut off the rear foot of a fighter who had turned away. */
test('no fighter stands outside the area the shadow covers', async () => {
  const THREE = await import('../vendor/three/three.module.js'), {createLights} = await import('../js/animation/stage.js');
  assert.match(readFileSync(new URL('../js/referee/arena.js', import.meta.url), 'utf8'), /createLights\(scene, \{wide: true\}\)/);
  const outside = options => { const scene = new THREE.Scene(), lights = createLights(scene, options), cam = lights.key.shadow.camera, out = new Set();
    for (const s of SCENARIOS) for (let t = 0; t <= s.duration + 1e-9; t += 1 / 20) {
      const p = [pose(s, 'blue', t), pose(s, 'red', t)]; lights.follow(p[0].pelvis.map((v, i) => (v + p[1].pelvis[i]) / 2)); scene.updateMatrixWorld(true);
      cam.position.setFromMatrixPosition(lights.key.matrixWorld); cam.lookAt(new THREE.Vector3().setFromMatrixPosition(lights.key.target.matrixWorld)); cam.updateMatrixWorld(true);
      const view = cam.matrixWorld.clone().invert();
      for (const f of p) for (const side of ['left', 'right']) for (const q of [...FOOT.hull.map(h => footPoint(f.legs[side], side, h)), headCentre(f)]) { const v = new THREE.Vector3(...q).applyMatrix4(view); if (v.x < cam.left || v.x > cam.right || v.y < cam.bottom || v.y > cam.top) out.add(s.id); } }
    return [...out]; };
  assert.deepEqual(outside({wide: true}), []); assert.ok(outside({}).includes('wt-turning-then-fall'), 'the area for one performer is too small');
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
      for (let t = 0; t <= s.duration + 1e-9; t += dt) { const a = onMat(pose(s, who, t).legs[side]); if (prev && prev[1] <= planted && a[1] <= planted) slide += Math.hypot(a[0] - prev[0], a[2] - prev[2]); prev = a; } }
    assert.ok(slide <= .10, `${s.id}: ${who}'s planted feet slide ${(slide * 100).toFixed(1)} cm along the floor (at most 10 cm)`);
  }
  // The measure sees a foot that turns about its ankle, as the standing foot of every kick did: its ball sweeps over the mat.
  let swept = 0, prev = null; for (let d = 0; d <= 90; d++) { const b = onMat({ankle: [0, BODY.ankleHeight, 0], yaw: d}); if (prev) swept += Math.hypot(b[0] - prev[0], b[2] - prev[2]); prev = b; }
  assert.ok(swept > .15, `a foot turned a quarter about its ankle sweeps its ball ${(swept * 100).toFixed(1)} cm`);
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

/* Nor does it go through the puncher's own other arm: that fist guards the face right in front of the punching one, which
   leaves and comes home round the outside of it. The same drawn triangles, from the elbows down, 60 times a second
   through the whole exchange. Straight out and back the fists passed through each other (up to 515 edge crossings). */
test('punches: the punching hand leaves and comes home round the guarding hand, not through it (drawn meshes)', async () => {
  const THREE = await import('../vendor/three/three.module.js'), {createAvatarCore} = await import('../js/animation/avatar-core.js');
  const meta = JSON.parse(readFileSync(new URL('../assets/animation/avatar-v2.json', import.meta.url))), bin = readFileSync(new URL('../assets/animation/avatar-v2.bin', import.meta.url));
  const core = createAvatarCore(THREE), av = core.buildAvatar(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), poser = core.createPoser(av), names = meta.bones.map(b => b.name);
  const ARM = /^(elbow|fore|hand|index\d|middle\d|ring\d|pinky\d|thumb\d)\.([LR])$/, parts = {L: [], R: []}, v = new THREE.Vector3();
  av.root.traverse(m => { if (!m.isSkinnedMesh || (m.name !== 'skin' && m.name !== 'cloth')) return;
    const a = m.geometry.attributes, idx = m.geometry.index.array, side = i => { let w = -1, bi = 0; for (let k = 0; k < 4; k++) { const x = a.skinWeight.getComponent(i, k); if (x > w) { w = x; bi = a.skinIndex.getComponent(i, k); } } return ARM.exec(names[bi])?.[2]; };
    for (let t = 0; t < idx.length; t += 3) { const S = side(idx[t]); if (S && side(idx[t + 1]) === S && side(idx[t + 2]) === S) parts[S].push([m, idx[t]], [m, idx[t + 1]], [m, idx[t + 2]]); } });
  const through = state => { poser(solveFighter(state)); av.root.updateMatrixWorld(true); const [A, B] = ['L', 'R'].map(S => parts[S].map(([m, i]) => { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); return [v.x, v.y, v.z]; })); return crossings(A, B) + crossings(B, A); };
  const worst = keys => { let n = 0; for (let t = .7; t <= 1.8; t += 1 / 60) n = Math.max(n, through(stateAt(keys, t))); return n; };
  for (const s of SCENARIOS.filter(s => /^fist/.test(s.contact?.limb || ''))) {
    const keys = s.keys[s.contact.by]; assert.equal(worst(keys), 0, `${s.id}: the puncher's hands or sleeves go through each other`);
    if (s.id === 'wt-hand-head') assert.ok(worst(keys.map(({handVia, ...k}) => k)) > 50, 'straight out and back, they do');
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

test('the guide behind “Referee training” sends those who look for the judging of forms on, before anything else',()=>{
 const page=readFileSync(new URL('../referee-guide.html',import.meta.url),'utf8'),first=/<\/h1>\s*<p[^>]*>([^]*?)<\/p>/.exec(page)[1];
 assert.match(first,/about sparring/);assert.match(first,/href="\/first-tournament\.html#ft-judged"/);
 assert.match(readFileSync(new URL('../first-tournament.html',import.meta.url),'utf8'),/ id="ft-judged"/);
});

test('the guide says before the points what holds for young people and beginners, explains the sensors where they first stand, and calls the gear by one name',()=>{
 const page=readFileSync(new URL('../referee-guide.html',import.meta.url),'utf8'),main=page.slice(page.indexOf('<main'),page.indexOf('</main>'));
 const line=main.slice(0,main.indexOf('<caption>Valid points')).split('<p ').at(-1);
 assert.match(line,/Under 12, or a teen with a color belt\?<\/strong>[^<]*light only or not allowed, depending on the event\. At USA Taekwondo it is light only from age 33 on, too, for every belt\. <a href="\/first-tournament\.html#ft-parents-head">/,'the last line above the table');
 assert.match(line,/With light contact at USA Taekwondo and AAU, a turning kick to the head gives 3 points, not 6\. <span class="rg-ref">.*Art\. 3\.1 and 3\.3\.2, p\. 4; AAU Art\. 22\.4\.1–22\.4\.2, p\. 60/,'the 6 in the table is not for them');
 assert.match(readFileSync(new URL('../first-tournament.html',import.meta.url),'utf8'),/ id="ft-parents-head"/);
 const text=main.replace(/<[^>]+>/g,'');
 assert.ok(text.indexOf('Sensors (PSS) in the chest protector (hogu), the socks and the head protector')===text.indexOf('PSS')-'Sensors ('.length,'where PSS first stands');
 assert.deepEqual(text.match(/\S+ \S+ trunk protector/g),['rules call trunk protector'],'the word of the rules only as such');
});

test('the referee’s words: each with its Korean letters and what it means, and a button to hear it where the device has a Korean voice',async()=>{
 const page=readFileSync(new URL('../referee-guide.html',import.meta.url),'utf8'),part=page.slice(page.indexOf('id="rg-commands"'),page.indexOf('</section>',page.indexOf('id="rg-commands"')));
 const rows=[...part.matchAll(/<div><dt>([^<]+) <span lang="ko">([^<]+)<\/span><\/dt><dd>([\s\S]*?)<\/dd><\/div>/g)].map(m=>[m[1],m[2],m[3]]);
 const terms=new Map(JSON.parse(readFileSync(new URL('../data/glossary.json',import.meta.url),'utf8')).terms.map(t=>[t.term,t.hangul]));
 assert.equal(rows.length,15);let known=0;for(const [name,ko] of rows)if(terms.has(name)){known+=1;assert.equal(ko,terms.get(name),name);}assert.equal(known,10,'the same letters as in the glossary');
 assert.match(rows.find(r=>r[0]==='Kye-shi')[2],/one minute for first aid/);assert.match(rows.find(r=>r[0]==='Shi-gan')[2],/stops the match with it to ask the judges/);
 assert.match(page,/<script type="module" src="\/js\/pages\/referee-guide\.js"><\/script>/);
 const {installDom}=await import('./helpers/mini-dom.mjs'),{parseInto}=await import('./helpers/mini-html.mjs');
 for(const voices of [[{lang:'ko-KR',name:'Yuna',localService:true}],[]]){
  const env=installDom({url:'https://tkdflow.com/referee-guide.html'}),was=['speechSynthesis','SpeechSynthesisUtterance'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]),said=[];
  try{
   parseInto(env.doc,env.doc.body,page.slice(page.indexOf('<main'),page.indexOf('</main>')+7));
   Object.defineProperty(globalThis,'speechSynthesis',{configurable:true,value:{getVoices:()=>voices,speak:u=>{said.push(u.text);setTimeout(()=>{u.onstart?.();u.onend?.();});},cancel(){},speaking:false,pending:false}});
   Object.defineProperty(globalThis,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text;}}});
   await import(`../js/pages/referee-guide.js?run=${voices.length}`);await new Promise(done=>setTimeout(done,voices.length?60:3200));
   const buttons=env.doc.querySelectorAll('.rg-commands button'),note=env.doc.getElementById('rg-hear-note');
   assert.equal(note.hidden,false);
   if(!voices.length){assert.equal(buttons.length,0);assert.match(note.textContent,/found no Korean voice/);continue;}
   assert.match(note.textContent,/Press again to hear one more slowly/);assert.deepEqual(buttons.map(b=>b.getAttribute('aria-label')),rows.map(r=>`Hear ${r[0]}`));
   buttons[2].click();await new Promise(done=>setTimeout(done,20));assert.deepEqual(said,['차렷']);
   buttons[14].click();await new Promise(done=>setTimeout(done,150));assert.deepEqual(said.slice(1),'하나 둘 셋 넷 다섯 여섯 일곱 여덟 아홉 열'.split(' '));
  }finally{for(const [k,d] of was)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];env.restore();}
 }
});

test('somebody who only watches finds three ways on the first screen of the guide: what scores, the words, who wins',()=>{
 const html=readFileSync(new URL('../referee-guide.html',import.meta.url),'utf8'),hero=html.slice(html.indexOf('<div class="page-hero">'),html.indexOf('</div></div>',html.indexOf('<div class="page-hero">')));
 const line=hero.match(/<\/h1><p class="rg-forms">[^]*?<\/p><p class="rg-watch">([^]*?)<\/p>/)[1];assert.equal(line.replace(/<[^>]+>/g,''),'Is it your first match as a spectator? Read these three: what scores, the referee’s words, who wins.');
 const title=id=>html.match(new RegExp(`<h2 id="${id}-title">([^<]+)<`))[1];
 assert.deepEqual([...line.matchAll(/<a href="#([^"]+)">([^<]+)</g)].map(m=>[m[2],title(m[1])]),[['what scores','What scores'],['the referee’s words','Commands'],['who wins','How a round and a match are won']]);
});
