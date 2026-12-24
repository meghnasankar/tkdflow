/* The floor pattern inside a lesson: the same drawing as in the text version (floor-map.js), with the present movement marked and every number a
   button that leads to its pose. js/pages/lesson-player.js loads this file when "Floor pattern" is opened for the first time. */
import { floorPlan } from './floor-plan.js';
import { floorMap, drawing, stroke } from './floor-map.js';
import { FLOOR_WORDS, readMap } from './floor-words.js';
import { officialLabel, fullName } from './lesson-nav.js';
import { h, append } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';
function svg(name, attrs = {}, ...children) {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  return append(el, children);
}
const make = ([name, attrs, children]) => svg(name, attrs, ...children);

/** `onPick(index)` gets the pose a pressed number belongs to; `mark(index)` shows the pose the lesson is at. */
export function createFloorView({ poses, plans, id, name, onPick }) {
  const plan = floorPlan({ poses, plans }), map = floorMap(plan), { layers, words, numbers } = drawing(map), last = poses.length - 1;
  const cells = map.labels.flatMap((label) => (label.cells || []).map((cell) => ({ ...cell, half: label.cells.length > 1 ? cell.w / 2 + 3 : label.w / 2 })));
  const targets = cells.map((cell, i) => {
    const move = plan.moves.find((m) => m.numbers.includes(cell.n));
    const el = svg('g', { role: 'button', tabindex: i ? -1 : 0, 'aria-label': `Movement ${cell.n}` },
      svg('rect', { class: 'floor-cell', x: cell.x - cell.half, y: cell.y - 10, width: cell.half * 2, height: 20, rx: 4 }), make(numbers[i]));
    return { el, n: cell.n, x: cell.x, y: cell.y, first: move.first, last: move.last };
  }).sort((a, b) => a.n - b.n);
  const [top, ...others] = map.labels.filter((label) => label.text), ends = [{ x: top.at[0], y: top.at[1], first: 0 }, ...others.map((label) => ({ x: label.at[0], y: label.at[1], first: last }))];
  const way = svg('path', { class: 'floor-way', d: '' }), wordEls = words.map(make);
  const layerEls = layers.map(make), lines = layerEls.findIndex((el) => el.getAttribute('class') === 'floor-lead');
  layerEls.splice(lines, 0, way);   // on the lines, and under everything that stands beside them
  const el = svg('svg', { class: 'floor-map', viewBox: map.viewBox, role: 'group', 'aria-label': `Floor pattern of ${name}`, 'aria-describedby': 'floor-walk' }, layerEls, wordEls, targets.map((t) => t.el));
  const now = h('p', { class: 'floor-now' });

  /* The numbers are smaller than a fingertip, so a press takes the nearest one, also a little beside its label. */
  el.addEventListener('click', (e) => {
    const own = targets.find((t) => t.el.contains(e.target));
    if (own) return onPick(own.first);
    const frame = el.getBoundingClientRect(), [, y0, width] = map.viewBox.split(' ').map(Number), scale = width / frame.width;
    const x = (e.clientX - frame.left) * scale, y = (e.clientY - frame.top) * scale + y0;
    const [near] = [...targets, ...ends].map((t) => [Math.hypot(t.x - x, t.y - y), t]).sort((a, b) => a[0] - b[0]);
    if (near[0] < 30) onPick(near[1].first);
  });
  /* One stop for the Tab key; the arrow keys go from number to number. */
  const focusOn = (target) => { for (const t of targets) t.el.setAttribute('tabindex', t === target ? '0' : '-1'); };
  el.addEventListener('keydown', (e) => {
    const at = targets.findIndex((t) => t.el === e.target);
    if (at < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(targets[at].first); return; }
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: targets.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const target = targets[Math.max(0, Math.min(targets.length - 1, to))];
    focusOn(target); target.el.focus();
  });

  function mark(index) {
    const here = targets.filter((t) => t.first <= index && index <= t.last);
    for (const t of targets) if (here.includes(t)) t.el.setAttribute('aria-current', 'step'); else t.el.removeAttribute('aria-current');
    const at = here.length ? plan.moves.findIndex((m) => m.first <= index && index <= m.last) : index === last ? map.ways.length - 1 : -1;
    way.setAttribute('d', at < 0 ? '' : stroke(map.ways[at]));
    wordEls.forEach((word, i) => word.setAttribute('class', `floor-word${index === (i ? last : 0) || (map.home && index === last) ? ' is-now' : ''}`));
    if (here.length && !targets.some((t) => t.el === document.activeElement)) focusOn(here[0]);
    now.textContent = `${officialLabel(poses[index]) || (index ? 'End' : 'Start')}: ${fullName(poses[index])}`;
  }
  return { mark, nodes: [el, now, h('p', { id: 'floor-walk' }, FLOOR_WORDS[id]), h('p', {}, `${readMap(map)} Press a number to go to that movement.`)] };
}
