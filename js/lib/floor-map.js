/* Draws a floor pattern (floor-plan.js) as a map seen from above. The same drawing goes into the text versions (written by
   scripts/build-companions.mjs) and into the lesson (floor-view.js, when it is opened). The top of the map is the way the performer faces at
   the start, as in the diagrams of the Danish federation's Kukkiwon books, ITF Deutschland and the ATA.
   Each movement has its number beside the spot where it ends; the point on the label shows the way the performer's stance faces there. */
export const WIDTH = 320;
const SCALE = 132, TALLEST = 390;   // units for one metre at most; the pattern's own height at most
const SIDE = 30, ABOVE = 40, EDGE = 2;   // room for labels beside the pattern, above and below it; what stays free at the edge
const HIGH = 20, POINT = 7, FREE = 2, SPOT = 4, NEAR = 9, FAR = 60;   // a label up to NEAR from its spot is right beside it; none is as far as FAR
const wide = (n) => (n > 9 ? 17 : 11), BETWEEN = 6;
const round = (v) => Math.round(v * 10) / 10;
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/* A heading as a direction on the map: the performer's left is left, forward is up. */
const toward = (deg) => [-Math.sin(deg * Math.PI / 180), -Math.cos(deg * Math.PI / 180)].map((v) => Math.round(v * 1e4) / 1e4);
const slanting = ([dx, dy]) => Math.abs(dx) > 0.01 && Math.abs(dy) > 0.01;

/* Movements that end on the same spot, facing the same way, share one label. */
function labelsOf(moves) {
  const labels = [];
  for (const move of moves) {
    const last = labels.at(-1);
    if (last && last.facing === move.facing && apart(last.place, move.at) < 0.13 && last.moves.length < 3) last.moves.push(move);
    else labels.push({ facing: move.facing, place: move.at, moves: [move] });
  }
  return labels.map((label) => {
    const numbers = label.moves.flatMap((m) => m.numbers);
    return { ...label, numbers, w: numbers.reduce((sum, n) => sum + wide(n), 0) + BETWEEN * (numbers.length - 1) + 9 };
  });
}

/* The room a label takes at a place, with its point. */
function roomAt(label, [x, y]) {
  const d = toward(label.facing), w = label.w / 2, h = HIGH / 2;
  return [x - w + Math.min(0, d[0]) * POINT, y - h + Math.min(0, d[1]) * POINT, x + w + Math.max(0, d[0]) * POINT, y + h + Math.max(0, d[1]) * POINT];
}
const overlap = (a, b, free = FREE) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + free) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + free);
/* How much of a line lies under a box. */
function covered(box, [a, b]) {
  let from = 0, to = 1;
  for (const k of [0, 1]) {
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-9) { if (a[k] <= box[k] || a[k] >= box[k + 2]) return 0; continue; }
    const s = (box[k] - a[k]) / d, e = (box[k + 2] - a[k]) / d;
    from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e));
  }
  return Math.max(0, to - from) * apart(a, b);
}
/* Whether a thin line lies on a walked one instead of leading away from it: nobody can follow it there. */
function lost([from, to], [a, b]) {
  const l = apart(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], off = (p) => Math.abs((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]), on = (p) => Math.max(0, Math.min(l, (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]));
  return off(from) < 3 && off(to) < 3 && Math.abs(on(to) - on(from)) > NEAR;
}
const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const cross = ([a, b], [c, d]) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

/* Finds a place for every label: near its spot, on the right-hand side of the way walked, off the lines and off the other labels. First one after the
   other, beginning with label number `first`, then each again as long as that makes the map better. Nothing is left to chance, so a form always
   gets the same map. `faults` counts what a reader would stumble over. */
function arrange(labels, lines, height, first) {
  const spots = labels.map(({ spot: [x, y] }) => [x - SPOT, y - SPOT, x + SPOT, y + SPOT]);
  const choices = labels.map((label) => {
    const list = [], w = label.w / 2, h = HIGH / 2, [px, py] = label.spot;
    for (let ring = 0; ring < 8; ring++) for (let turn = 0; turn < 16; turn++) {
      const c = Math.cos(turn * Math.PI / 8), s = Math.sin(turn * Math.PI / 8), out = 6 + ring * 7;
      const reach = Math.min(Math.abs(c) < 1e-6 ? Infinity : (w + out) / Math.abs(c), Math.abs(s) < 1e-6 ? Infinity : (h + out) / Math.abs(s));
      const at = [round(px + c * reach), round(py + s * reach)], room = roomAt(label, at);
      if (room[0] < EDGE || room[1] < EDGE || room[2] > WIDTH - EDGE || room[3] > height - EDGE) continue;
      const lead = [label.spot, [Math.max(at[0] - w, Math.min(at[0] + w, px)), Math.max(at[1] - h, Math.min(at[1] + h, py))]], far = apart(...lead);
      if (far >= FAR) continue;
      const right = label.way ? s * label.way[0] - c * label.way[1] : 0;   // 1 straight to the right of the way walked, -1 to the left
      const onLines = lines.reduce((sum, line) => sum + covered(room, line), 0), onSpots = spots.filter((spot) => overlap(room, spot, 0)).length;
      // A label on a line reads as a place on that line, so only one whose own spot is right beside it may stand there.
      const wrong = far > NEAR ? onLines * 6 + (lines.some((line) => lost(lead, line)) ? 80 + far * 6 : 0) : 0;
      const reaches = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(room[k], label.spot[k % 2]));
      list.push({ at, room, lead, reaches, cost: far * 1.6 + far * far * 0.05 + (1 - right) * 7 + onLines * 2.2 + onSpots * 45 + wrong, wrong });
    }
    return list;
  });
  const hidden = (room, lead) => { const under = covered(room, lead); return under ? 150 + under * 25 : 0; };
  const between = (a, b) => { if (!overlap(a.reaches, b.reaches)) return 0; const area = overlap(a.room, b.room); return (area ? 500 + area * 60 : 0) + hidden(b.room, a.lead) + hidden(a.room, b.lead) + (cross(a.lead, b.lead) ? 120 : 0); };
  const clash = (a, b) => between(a, b) >= 100;   // one lies on the other or on its thin line, or the thin lines cross
  const chosen = labels.map(() => null);
  const best = (i) => {
    let least = Infinity, found = null;
    for (const choice of choices[i]) {
      let cost = choice.cost;
      for (let j = 0; j < chosen.length && cost < least; j++) if (j !== i && chosen[j]) cost += between(choice, chosen[j]);
      if (cost < least) { least = cost; found = choice; }
    }
    return found;
  };
  labels.forEach((_, k) => { const i = (first + k) % labels.length; chosen[i] = best(i); });
  const others = (i, j) => choices[i].map((choice) => chosen.reduce((sum, c, k) => (k === i || k === j ? sum : sum + between(choice, c)), choice.cost));
  for (let moved = true, rounds = 0; moved && rounds < 12; rounds++) {
    moved = false;
    labels.forEach((label, i) => { const found = best(i); if (found !== chosen[i]) { chosen[i] = found; moved = true; } });
    if (moved) continue;
    // A label that stands wrong and does not get out of it alone: it is placed again together with each of the others.
    const stuck = chosen.map((a, i) => a.wrong > 0 || chosen.some((b, j) => j !== i && clash(a, b)));
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
      if (!stuck[i] && !stuck[j]) continue;
      const one = others(i, j), two = others(j, i), from = [chosen[i], chosen[j]];
      let least = one[choices[i].indexOf(from[0])] + two[choices[j].indexOf(from[1])] + between(...from) - 0.01;
      const cheapest = Math.min(...two);
      choices[i].forEach((a, m) => one[m] + cheapest < least && choices[j].forEach((b, n) => {
        if (one[m] + two[n] >= least) return;
        const cost = one[m] + two[n] + between(a, b);
        if (cost < least) { least = cost; chosen[i] = a; chosen[j] = b; moved = true; }
      }));
    }
  }
  return { chosen, faults: chosen.reduce((sum, a, i) => sum + (a.wrong ? 1 : 0) + chosen.slice(i + 1).filter((b) => clash(a, b)).length, 0) };
}

/** The finished map, 320 units wide: lines, labels with their numbers, and the way of each movement (the last way is the return). */
export function floorMap(plan) {
  const corners = plan.ways.flatMap((way) => way.points), of = (k) => corners.map((p) => -p[k]), low = [0, 1].map((k) => Math.min(...of(k))), size = [0, 1].map((k) => Math.max(...of(k)) - low[k]);
  const scale = Math.min(SCALE, (WIDTH - 2 * SIDE) / Math.max(0.01, size[0]), TALLEST / Math.max(0.01, size[1]));
  const home = apart(plan.start.at, plan.end.at) < 0.05;
  let map = null;
  // A form on a single line (Pyongwon) needs more room above and below it than its lines ask for.
  for (const above of [ABOVE, ABOVE + 18, ABOVE + 36, ABOVE + 54]) {
    const height = Math.round(size[1] * scale + 2 * above);
    const put = (p) => [round((WIDTH - size[0] * scale) / 2 + (-p[0] - low[0]) * scale), round(above + (-p[1] - low[1]) * scale)];
    const ways = plan.ways.map((way) => way.points.map(put)), pieces = (across) => ways.flatMap((way, i) => (plan.ways[i].across === across ? way.slice(1).map((p, j) => [way[j], p]) : []));
    const lines = strokes(pieces(false)), steps = pieces(true);
    const headed = (move) => { const [a, b] = ways[plan.moves.indexOf(move)].slice(-2), l = apart(a, b); return l < 3 ? null : [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const labels = [
      { text: home ? 'Start, end' : 'Start', facing: 0, spot: put(plan.start.at), w: home ? 68 : 40 },
      ...(home ? [] : [{ text: 'End', facing: 0, spot: put(plan.end.at), w: 34 }]),
      ...labelsOf(plan.moves).map((label) => ({ ...label, spot: put(label.place), way: headed(label.moves[0]) })),
    ];
    // Which label is placed first decides where the others find room, so a map with a fault is tried again from another label on.
    for (let start = 0; start < 8; start++) {
      const { chosen, faults } = arrange(labels, [...lines, ...steps], height, Math.round(start * labels.length / 8));
      if (!map || faults < map.faults) map = { width: WIDTH, height, scale, home, lines, steps, ways, faults, labels: labels.map((label, i) => ({ ...label, ...chosen[i], cells: cellsOf(label, chosen[i].at) })) };
      if (!faults || faults > 5) break;   // (with that many it needs more room, not another try)
    }
    if (!map.faults) break;
  }
  // The drawing ends where its labels and lines end.
  const rooms = map.labels.map((l) => l.room), ends = [...map.lines, ...map.steps].flat().map((p) => p[1]);
  const top = Math.floor(Math.min(...rooms.map((r) => r[1]), ...ends) - 4), bottom = Math.ceil(Math.max(...rooms.map((r) => r[3]), ...ends) + 4);
  return { ...map, viewBox: `0 ${top} ${WIDTH} ${bottom - top}` };
}
/* Where each number of a label stands. */
function cellsOf(label, [x, y]) {
  let left = x - label.w / 2 + 4.5;
  return (label.numbers || []).map((n) => { const cell = { n, x: round(left + wide(n) / 2), y, w: wide(n) }; left += wide(n) + BETWEEN; return cell; });
}
/* The pattern drawn once, however often its lines are walked: pieces that lie on the same line and touch become one stroke. */
function strokes(pieces) {
  const kept = [];
  for (const piece of pieces) {
    if (apart(...piece) < 0.5) continue;
    let one = piece;
    for (let i = kept.length - 1; i >= 0; i--) { const joined = join(kept[i], one); if (joined) { one = joined; kept.splice(i, 1); } }
    kept.push(one);
  }
  return kept;
}
function join([a, b], two) {
  const l = apart(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], along = (p) => (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1];
  if (two.some((p) => Math.abs((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) > 0.4)) return null;
  const [from, to] = two.map(along).sort((x, y) => x - y);
  if (from > l + 0.4 || to < -0.4) return null;
  const ends = [a, b, ...two].sort((p, q) => along(p) - along(q));
  return [ends[0], ends.at(-1)];
}

const box = ([x, y], w) => `M${round(x - w / 2 + 5)} ${round(y - 10)}h${round(w - 10)}a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5h${round(10 - w)}a5 5 0 0 1-5-5v-10a5 5 0 0 1 5-5z`;
function pointer({ at: [x, y], w, facing }) {
  const d = toward(facing), out = Math.min(d[0] ? w / 2 / Math.abs(d[0]) : Infinity, d[1] ? HIGH / 2 / Math.abs(d[1]) : Infinity), tip = out + POINT + (slanting(d) ? 3 : 0);
  const p = (along, across) => `${round(x + d[0] * along - d[1] * across)} ${round(y + d[1] * along + d[0] * across)}`;
  return `M${p(out - 2, 6)}L${p(tip, 0)}L${p(out - 2, -6)}z`;
}
export const stroke = (points) => `M${points.map((p) => p.join(' ')).join('L')}`;

/** The drawing as [name, attributes, children]: the layers from the lowest to the highest, then the words, then the numbers. */
export function drawing(map) {
  const { labels } = map, path = (name, list) => (list.length ? [['path', { class: name, d: list.join('') }, []]] : []);
  const text = (name, x, y, words) => ['text', { ...(name && { class: name }), x, y: round(y) }, [words]];
  const written = (yes) => labels.filter((l) => Boolean(l.text) === yes);
  return {
    layers: [
      ...path('floor-step', map.steps.map(stroke)),
      ...path('floor-line', map.lines.map(stroke)),
      ...path('floor-lead', labels.map((l) => stroke(l.lead))),
      ...path('floor-spot', labels.map((l) => `M${l.spot.join(' ')}h0`)),
      ...path('floor-point', labels.map(pointer)),
      ...path('floor-box', written(false).map((l) => box(l.at, l.w))),
      ...path('floor-ends', written(true).map((l) => box(l.at, l.w))),
    ],
    words: written(true).map((l) => text('floor-word', l.at[0], l.at[1] + 4.2, l.text)),
    numbers: written(false).flatMap((l) => l.cells.map((c) => text('', c.x, c.y + 4.6, String(c.n)))),
  };
}
