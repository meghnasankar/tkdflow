/* Which way the palm of each hand faces at the end of every technique, after the sources named in
   docs/IMPROVEMENTS-2026-11-18.md (22 December), written down apart from js/animation/techniques.js so that a hand drawn the
   wrong way round there is seen here.
   Directions: up, down; self (toward the performer), away, in (toward the other side) and out, along the way the technique goes;
   front and back, the chest's own. A palm can only turn about its own arm, so what counts is that turn: how far, about the
   hand's axis, the palm is from the described way (`turnFrom`). */
import {rotY} from '../../js/animation/motion-math.js';
const WAY = {up: [0, 1, 0], down: [0, -1, 0], self: [0, 0, -1], away: [0, 0, 1], in: [-1, 0, 0], out: [1, 0, 0]}, CHEST = {front: [0, 0, 1], back: [0, 0, -1], across: [-1, 0, 0], outside: [1, 0, 0]};
/** The described way in the world, for a hand of `side`: `goes` and `chest` are headings in degrees. */
export function wayOf(words, side, {goes, chest}) {
  const v = words.split(' ').reduce((sum, w) => { const [x, y, z] = WAY[w] || CHEST[w], q = rotY([side === 'left' ? x : -x, y, z], WAY[w] ? goes : chest); return sum.map((n, i) => n + q[i]); }, [0, 0, 0]), l = Math.hypot(...v);
  return v.map(x => x / l);
}
/** Degrees the palm would have to turn about the hand's axis to face the way `want` (all in the world). */
export function turnFrom({palm, along}, want) {
  const flat = v => { const d = v[0] * along[0] + v[1] * along[1] + v[2] * along[2]; return v.map((x, i) => x - along[i] * d); }, a = flat(want), b = flat(palm), l = Math.hypot(...a);
  if (l < .35) return NaN;   // the arm itself points that way: the words say nothing about its turn
  return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / l / Math.hypot(...b)))) * 180 / Math.PI;
}
/* Technique: [the hand doing it, the other hand]. A fist at its own hip is palm up in all three traditions. An arm raised out to
   the side with the forearm up can turn its palm to the head but not right round to the back, so there the inside wrist leads as
   far as the arm lets it. The ATA's sheets don't say which way the palm of an inner-forearm block or a back fist to the side
   faces: those two follow the other traditions' and are on the list for an instructor. */
const HIP = 'up';
const both = w => [w, w];
export const HANDS = {
  // Blocks: the outer forearm leads with the palm away, the inner forearm with the palm to the performer.
  'low-block': ['in self', HIP], 'high-block': ['away', HIP], 'inside-block': ['self', HIP], 'outside-high-block': ['away', HIP],
  'outside-block': a => [a.edge === 'inner' ? 'self' : 'away', HIP],
  'inner-forearm-outward-block': (a, c) => [c.side ? 'across back' : 'self up', HIP], 'circular-block': ['self', HIP], 'lifting-block': ['self', HIP],
  'forearm-guarding-block': ['away', 'up'], 'twin-forearm-block': both('away down'), 'wedging-block': both('in away'), 'x-rising-block': both('away'),
  'opening-block': a => both(a.edge === 'inner' ? 'self' : 'away'), 'low-opening-block': both('in self'), 'twin-low-block': both('across'), 'low-side-block': ['across', HIP],
  'cross-low-block': both('down self'), 'knifehand-cross-low-block': both('down self'),
  'diamond-block': ['away', 'across'], 'diamond-middle-block': ['self', 'away'], 'mountain-block': both('across'), 'opening-mountain-block': both('across'), 'bull-block': both('away'),
  'scissor-block': ['self', 'in self'],
  'assisted-block': (a, c) => a.otherHand === 'chest-center' ? ['away', 'back'] : a.height === 'low' ? ['in self', 'up'] : [c.tradition === 'itf' ? 'self' : 'away', 'up'],
  'assisted-inside-block': ['self', 'up'], 'assisted-high-side-block': ['across', 'down'], 'palm-assisted-outside-block': ['self up', 'in'],
  // Open hands.
  'knifehand-block': a => ['away', a.guarding ? 'up' : HIP], 'double-knifehand-block': ['away', 'up'], 'twin-knifehand-block': both('away down'),
  'double-knifehand-low-block': ['down', 'up'], 'knifehand-low-block': ['down', 'up'], 'knifehand-low-opening-block': both('down self'),
  'knifehand-high-block': ['away', HIP], 'knifehand-side-block': (a, c) => [c.side ? 'front down' : 'away', HIP], 'inside-knifehand-block': ['self up', HIP],
  'reverse-knifehand-block': ['self up', HIP], 'ridgehand-opening-block': both('self'), 'ridgehand-guard': ['self up', 'down'],
  'hooking-block': ['down', HIP], 'upward-palm-block': ['up', HIP], 'pressing-block': ['down', 'up'], 'u-shape-block': ['up', 'down away'],
  'palm-block': a => [a.height === 'downward' ? 'down' : 'in away', a.assisted ? 'down' : HIP],
  'knifehand-turnover-grab': ['down away', HIP],   // (the hand has turned over onto the attacker's wrist)
  'palm-strike': ['away', HIP], 'arc-hand-strike': ['away', HIP], 'rock-pushing': both('away'), 'tongmilgi': both('in'), 'covered-ready': both('self'),
  'target-grab': ['front', HIP], 'wrist-turn': both('down'), 'knee-break': ['up', 'down'],
  // Punches and thrusts.
  'middle-punch': ['down', HIP], 'high-punch': ['down', HIP], 'side-punch': ['down', HIP], 'measuring-punch': ['down', HIP], 'angle-punch': ['down', HIP], 'fork-punch': both('down'),
  'diamond-front-punch': ['down', 'away'], 'twin-vertical-punch': both('in'), 'double-uppercut': both('up'), 'pulling-uppercut': both('self'),
  'spearhand': a => a.orientation === 'palm-down' ? ['down', HIP] : ['in', 'down'], 'low-upturned-spearhand': ['up', 'self'],
  // Strikes: a knife-hand that comes inward ends palm up, one that goes outward palm down.
  'backfist': (a, c) => [a.path === 'outward' || a.mode === 'outside' ? 'in' : c.side ? 'back up' : 'self', a.assisted ? 'down' : HIP], 'assisted-backfist': ['self', 'up'], 'pulling-backfist': ['self', 'down'],
  'hammerfist': a => [a.mode === 'outward' ? 'down' : 'front', HIP], 'knifehand-strike': (a, c) => [c.rear || a.mode === 'inside-neck' ? 'up self' : 'down', HIP],
  'knifehand-inward-strike': ['up self', 'self'], 'swallow-strike': ['up self', 'away'],
  'elbow-strike': (a, c) => [a.mode === 'rising' ? 'in' : 'down', a.mode === 'side' ? 'away' : a.assisted ? 'back' : a.detail === 'target' || a.targetHand || c.tradition === 'itf' ? 'self' : HIP],
  'upward-elbow': ['down', HIP], 'double-side-elbow': both('down'),
  'target-punch': ['down', 'in'], 'grasp-chamber': ['down', 'in'], 'target-hammerfist': a => a.height === 'low' ? ['self', 'up'] : ['self', 'in'],
  'large-hinge': ['up', 'down'], 'small-hinge': a => [a.detail === 'starting' ? 'back up' : 'up', 'back'], 'diamond-ready': ['up', HIP],
  'wrist-release': (a, c) => c.tradition === 'itf' ? ['up', HIP] : ['down', null],
};
/* Hands bent back at the wrist, palm heel first: turning the forearm hardly changes where the palm faces, but the fingers show it.
   Palm-heel blocks: fingers raised and tipped inward, neither straight up nor straight ahead (Kukkiwon's Taegeuk 6 and 7 videos);
   the chin strike's are twisted outward (KTA 2026: 45 degrees). */
export const FINGERS = {
  'palm-block': a => a.height === 'downward' ? null : 'up up in', 'palm-strike': () => 'up up out',
};
/* Which of the two hands a technique's first place is for. */
const other = s => s === 'left' ? 'right' : 'left';
export const leadHand = a => a.type === 'scissor-block' ? a.middleSide ?? a.side : a.type.includes('hinge') ? a.hipSide : a.type === 'knee-break' ? other(a.upperHand) : a.type === 'diamond-front-punch' ? a.punchSide
  : a.type === 'diamond-middle-block' ? other(a.highSide) : a.type === 'diamond-block' ? a.highSide : a.type === 'diamond-ready' ? other(a.punchSide) : a.side === 'both' ? a.leadSide ?? a.frontSide ?? 'left' : a.side;
const isKick = a => a.type.includes('kick') || a.type === 'knee-strike';
/* The hands of a kick: a guard, fists up before the chest with the palms to each other and to the body; or a hammer-fist over the
   kicking leg, or both fists at the hip away from it. In a crescent kick the open palm waits for the sole. */
const KICK = {guard: ['across back', 'across back'], fist: ['down', HIP], hinge: ['back', HIP]};
const kickHands = a => a.type === 'knee-strike' ? both('across') : a.type === 'crescent-kick' ? ['across back', 'across'] : KICK[a.hands] || KICK.guard;
/* The ready stances, left and right hand. */
const READY = {parallel: both('across back'), ata: both('across'), 'closed-A': ['across back', 'back'], 'closed-B': ['across back', 'back'], tongmilgi: both('across'), 'overlapped-hands-closed': both('back')};
/** What each hand should do at the end of every movement of a lesson: [{left, right}], each {type, role, words, want}, `want` in
    the chest's own frame (x to the performer's left). A hand that only stays where it was keeps what it had. */
export function described(motion, {tradition = 'wt', ready} = {}) {
  let last = null;
  return motion.referencePlans.map(plan => {
    const out = {left: null, right: null}, c = plan.arms || {}, chest = plan.after.chestYaw, acts = plan.entry?.combo ? plan.actions.slice(1) : plan.actions || [], mine = new Set();
    const put = (hand, words, type, role, goes = chest, fingers = null) => { const to = w => rotY(wayOf(w, hand, {goes, chest}), -chest); out[hand] = words ? {type, role, words, want: to(words), ...(fingers ? {fingers, point: to(fingers)} : {})} : last?.[hand]; };
    const start = acts.length === 1 && acts[0].type === 'ready', pose = typeof ready === 'string' ? ready : 'parallel', stand = READY[pose === 'parallel' && tradition === 'ata' ? 'ata' : pose];
    if (start) { put('left', stand[0], 'ready', pose); put('right', stand[1], 'ready', pose); return last = out; }
    for (const a of acts) {
      const kick = isKick(a), e = kick ? kickHands(a) : a.type === 'bending-ready' ? ['away down', 'up'] : HANDS[a.type]; if (!e) throw new Error(`no hand directions for ${a.type}`);
      if (kick && a.keepHands) { out.left ??= last.left; out.right ??= last.right; continue; }
      if (kick && acts.some(x => !isKick(x))) continue;   // a kick with a technique of the hands: theirs
      const me = kick ? a.side : leadHand(a), goes = a.type === 'bending-ready' ? plan.after.facing : kick ? chest : a.heading ?? chest + (c.turn || 0), side = Math.abs(((goes - chest) % 360 + 540) % 360 - 180) >= 60;
      const [first, second] = typeof e === 'function' ? e(a, {tradition, side, rear: !!c.lead && me !== c.lead}) : e;
      put(me, first, a.type, 'me', goes, FINGERS[a.type]?.(a)); mine.add(me);
      if (!mine.has(other(me)) || a.side === 'both') put(other(me), second, a.type, 'other', goes);
    }
    return last = out;
  });
}
