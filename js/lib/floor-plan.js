/* The floor pattern of a form, seen from above: which lines the performer walks and where each movement ends on them. It is read from the
   lesson's own motion data (form-motion.js), so the map and the 3D figure cannot tell two stories. Drawn by floor-map.js.
   Metres: x is the performer's left at the start, z the way she faces at the start. Headings: 0 forward, 90 left, -90 right, 180 back. */
const turned = (deg) => { const d = ((Math.round(deg) % 360) + 540) % 360 - 180; return d === -180 ? 180 : d; };
/* Across a line: the coordinate that all places on one line share. A line runs along 0 (forward and back), 90 (left and right), 45 or -45. */
const ACROSS = { 0: [1, 0], 90: [0, 1], 45: [Math.SQRT1_2, -Math.SQRT1_2], '-45': [Math.SQRT1_2, Math.SQRT1_2] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1], gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const axisOf = (deg) => { const d = turned(deg); return d === 180 ? 0 : d === -90 ? 90 : d === -135 ? 45 : d === 135 ? -45 : d; };
/* A stance stands along the way it faces, a horse or wide stance across it. With the feet together, on one leg or crossed it can be either. */
const SIDEWAYS = new Set(['horse', 'wide-parallel']);
const EITHER = new Set(['closed', 'parallel', 'crane', 'cross', undefined]);
/* The figure's steps do not add up exactly: turning on the ball of one foot moves her a hand's width each time. The same line walked again lies
   up to 0.6 m beside the first time; two lines that the diagrams show as two are 0.69 m apart or more (Taegeuk Sam Jang). */
export const SAME_LINE = 0.65;
const ON_LINE = 0.45;   // a place without a line of its own belongs to one this near

/* With the weight on the back foot the hips stay where she stood before, and a number there would hide her step: in Taegeuk 7 the steps to the left
   would stand right of the middle, against the diagrams of the books. So these stances count from the front foot, unless the next movement goes on the
   same way and ends behind that foot: a number never stands ahead of the one after it. Everything along the way she faces only, so that the lines stay. */
const ON_BACK_FOOT = new Set(['cat', 'back', 'rear-foot']);
function takeSteps(places, plans) {
  for (let i = places.length - 2; i > 0; i--) {
    const { pelvis, facing, stance, feet, lead } = plans[places[i].last].after, foot = ON_BACK_FOOT.has(stance) && feet?.[lead]?.pos;
    if (!foot) continue;
    const way = [Math.sin(facing * Math.PI / 180), Math.cos(facing * Math.PI / 180)], ahead = ([x, z]) => (x - pelvis[0]) * way[0] + (z - pelvis[2]) * way[1];
    const next = i + 1 < places.length - 1 && places[i + 1].facing === places[i].facing ? ahead(places[i + 1].raw) : Infinity, step = Math.max(0, Math.min(ahead([foot[0], foot[2]]), next));
    places[i].raw = [pelvis[0] + way[0] * step, pelvis[2] + way[1] * step];
  }
}

/** Every movement of a form with the poses that belong to it, where it ends and the way it faces there. */
export function floorPlan({ poses, plans }) {
  const places = [];
  poses.forEach((pose, i) => {
    const { pelvis, facing, stance } = plans[i].after, last = places.at(-1), numbers = pose.official || [];
    const place = { numbers, first: i, last: i, raw: [pelvis[0], pelvis[2]], facing: turned(facing), axis: EITHER.has(stance) ? null : axisOf(SIDEWAYS.has(stance) ? facing + 90 : facing) };
    if (numbers.length && last.numbers.length && last.numbers.at(-1) === numbers.at(-1)) Object.assign(last, place, { first: last.first });   // (a movement of several poses)
    else places.push(place);
  });
  takeSteps(places, plans);
  const lines = findLines(places);
  settle(places, lines);
  const start = places[0], end = places.at(-1), moves = places.slice(1, -1);
  const ways = places.slice(1).map((place, i) => wayBetween(places[i], place, lines));
  return { start, end, moves, ways, lines };
}

/* Movements that follow one another on lines of the same direction are on the same line: nobody gets to the next line without a movement that
   leads there. Those runs are then put together where they lie side by side. The start is on both of its lines. */
function findLines(places) {
  const runs = [];
  let run = null;
  for (const place of places) {
    if (place.axis === null) continue;
    if (run?.axis !== place.axis) runs.push(run = { axis: place.axis, places: [] });
    run.places.push(place);
  }
  const lines = [];
  for (const axis of [0, 90, 45, -45]) {
    const at = (r) => r.places.reduce((sum, p) => sum + dot(p.raw, ACROSS[axis]), 0) / r.places.length;
    let line = null;
    for (const r of runs.filter((x) => x.axis === axis).sort((a, b) => at(a) - at(b))) {
      if (!line || at(r) - line.to > SAME_LINE) lines.push(line = { axis, places: [] });
      line.to = at(r); line.places.push(...r.places);
    }
  }
  for (const line of lines) {
    const across = line.places.map((p) => dot(p.raw, ACROSS[line.axis])), mean = across.reduce((a, b) => a + b, 0) / across.length;
    line.at = [0, 90].includes(line.axis) && Math.abs(mean) < SAME_LINE ? 0 : mean;   // the line through the start is drawn through the start
    for (const p of line.places) p.line = line;
  }
  return lines;
}

/* Each place moves onto its line. How far that is changes slowly through the form (it is drift), so a place that only knows its line in one
   direction takes the other from the movements before and after it. */
function settle(places, lines) {
  const known = [0, 1].map((k) => places.map((p, i) => {
    if (i === 0) return 0;
    return p.line && p.line.axis === (k === 0 ? 0 : 90) ? p.line.at - p.raw[k] : null;
  }));
  const shift = known.map((list) => list.map((value, i) => {
    if (value !== null) return value;
    let a = i, b = i;
    while (a > 0 && list[a] === null) a--;
    while (b < list.length && list[b] === null) b++;
    return b === list.length ? list[a] : list[a] + (list[b] - list[a]) * (i - a) / (b - a);
  }));
  places.forEach((p, i) => { p.at = [p.raw[0] + shift[0][i], p.raw[1] + shift[1][i]]; });
  placeSlanting(places, lines);
  for (const p of places.slice(1)) {
    if (!p.line) {
      const near = lines.map((line) => [Math.abs(dot(p.at, ACROSS[line.axis]) - line.at), line]).sort((a, b) => a[0] - b[0])[0];
      if (near && near[0] <= ON_LINE) p.line = near[1];
    }
    if (p.line) { const { axis, at } = p.line, off = at - dot(p.at, ACROSS[axis]); p.at = p.at.map((v, k) => v + off * ACROSS[axis][k]); }
  }
  const end = places.at(-1);
  if (gap(end.at, places[0].at) < SAME_LINE) end.at = [...places[0].at];
}

/* Do-San and Yul-Gok go out along two slanting lines from a corner of the pattern. The two are moved together, so that they meet in that corner. */
function placeSlanting(places, lines) {
  const [one, two] = [45, -45].map((axis) => lines.find((line) => line.axis === axis));
  if (!one || !two) return;
  const slanting = [...one.places, ...two.places], middle = (key) => [0, 1].map((k) => slanting.reduce((sum, p) => sum + p[key][k], 0) / slanting.length);
  const meet = crossing(one, two), drift = [0, 1].map((k) => middle('at')[k] - middle('raw')[k]), about = meet.map((v, k) => v + drift[k]);
  const [corner] = lines.filter((l) => l.axis === 0).flatMap((a) => lines.filter((l) => l.axis === 90).map((b) => [a.at, b.at])).sort((a, b) => gap(a, about) - gap(b, about));
  const found = gap(corner, about) < SAME_LINE, by = found ? corner.map((v, k) => v - meet[k]) : drift, tip = found ? corner : about;
  for (const p of slanting) p.at = p.raw.map((v, k) => v + by[k]);
  for (const line of [one, two]) {
    line.at += dot(by, ACROSS[line.axis]);
    const [x, z] = ACROSS[line.axis], out = (p) => (p.at[0] - tip[0]) * -z + (p.at[1] - tip[1]) * x, way = Math.sign(line.places.reduce((sum, p) => sum + out(p), 0));
    for (const p of line.places) if (out(p) * way < 0) p.at = [...tip];   // she turns in the corner; the line does not begin behind it
  }
}

const crossing = (a, b) => {
  const [p, q] = ACROSS[a.axis], [r, s] = ACROSS[b.axis], d = p * s - q * r;
  return Math.abs(d) < 1e-6 ? null : [(a.at * s - q * b.at) / d, (p * b.at - a.at * r) / d];
};
/* The way from one place to the next, along the lines: straight on, or by the corner where the two lines meet. Where the next place is on another
   line and the corner would be a detour (from the end of a slanting line back to the middle), she steps across. */
function wayBetween(from, to, lines) {
  const straight = gap(from.at, to.at), on = (p) => lines.filter((line) => Math.abs(dot(p.at, ACROSS[line.axis]) - line.at) < 1e-6);   // (only near a line: by the corner, or the drawing gets crooked)
  if (straight < 0.02) return { points: [from.at, to.at], across: false };
  let best = null;
  for (const a of on(from)) for (const b of on(to)) {
    const corner = a === b ? to.at : crossing(a, b);
    if (!corner) continue;
    const length = gap(from.at, corner) + gap(corner, to.at);
    if (!best || length < best.length) best = { length, points: [from.at, corner, to.at] };
  }
  if (!best || best.length > straight + 0.75) return { points: [from.at, to.at], across: true };
  return { points: best.points.filter((p, i, all) => i === 0 || gap(p, all[i - 1]) > 0.001), across: false };
}
