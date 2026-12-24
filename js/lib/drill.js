/* "Call the moves" without the page (js/pages/drill.js): what a visitor can choose, how the choice is written into the address, which move comes
   next and when. The moves are in data/drill.json. No browser in here: the page gives the time and calls the words. */

import { numberName } from './form-name.js';

export const STORE = 'tkdflow.drill.v1';
export const PACES = [4, 6, 8, 12], MINUTES = [2, 5, 10, 0];   // seconds for a move; 0 minutes: until it is stopped
const ONE_OF = {
  set: ['first', 'form', 'runs'], part: ['all', 'stance', 'block', 'hand', 'kick'], say: ['en', 'both', 'ko'], sides: ['turns', 'called'], screen: ['dark', 'light'],
};
export const USUAL = Object.freeze({ set: 'first', part: 'all', form: 'taegeuk-1', without: [], with: [], say: 'both', pace: 6, minutes: 5, sides: 'turns', next: false, screen: 'dark' });
const NUMBERS = { pace: PACES, minutes: MINUTES };
const LISTS = ['without', 'with'], ID = /^[a-z0-9-]{1,60}$/;

/** A whole choice out of what an address or the browser's storage has: what is not known there is the usual one. */
export function choiceFrom(given, data) {
  const choice = { ...USUAL };
  for (const [name, all] of Object.entries(ONE_OF)) if (all.includes(given?.[name])) choice[name] = given[name];
  for (const [name, all] of Object.entries(NUMBERS)) if (given?.[name] !== undefined && given[name] !== '' && all.includes(Number(given[name]))) choice[name] = Number(given[name]);
  if (data.forms.some((form) => form.id === given?.form)) choice.form = given.form;
  for (const name of LISTS) { const list = given?.[name]; if (Array.isArray(list)) choice[name] = [...new Set(list.filter((id) => typeof id === 'string' && ID.test(id)))]; }
  choice.next = given?.next === true;
  return choice;
}
/** The choice in the address, or null without one. */
export function fromAddress(search, data) {
  const params = new URLSearchParams(search), given = Object.fromEntries(params);
  if (![...Object.keys(USUAL), 'only'].some((name) => params.has(name))) return null;
  for (const name of LISTS) given[name] = (given[name] || '').split('.');
  const choice = choiceFrom({ ...given, next: given.next === '1' }, data);
  return given.only ? justOne(choice, given.only, data) : choice;
}
/** `only=front-kick`: the page of a technique links to a drill of this one move. The page itself writes the long form, so what is changed there counts. */
function justOne(choice, id, data) {
  const moves = movesFor(data, choice), { own, more } = moves;
  return [...own, ...more].some((move) => move.id === id) ? own.reduce((so, move) => put(moves, so, move.id, move.id === id), put(moves, choice, id, true)) : choice;
}
/** Only what differs from the usual choice, and only what counts for this set. */
export function toAddress(choice) {
  const params = new URLSearchParams(), skip = choice.set === 'first' ? ['form'] : ['part'];
  for (const [name, usual] of Object.entries(USUAL)) {
    const value = LISTS.includes(name) ? choice[name].join('.') : name === 'next' ? (choice.next ? '1' : '') : String(choice[name]);
    if (!skip.includes(name) && value !== String(LISTS.includes(name) || name === 'next' ? '' : usual)) params.set(name, value);
  }
  // A link to the usual drill has to say something, or the page would open with what this browser kept.
  return `?${params.toString() || 'set=first'}`;
}

/* ── What can be called ── */
const styleOf = (data, choice) => (choice.set === 'first' ? 'wt' : data.forms.find((form) => form.id === choice.form).style);
const linkTo = (form, n) => `/${form.id}.html?pose=${n}#player`;
const poseOf = (form, n) => `/assets/poses/${form.id}/${n}.webp`;
/** Below the move there is one line for the name, the number and the time: “Taegeuk 3” is enough there. */
const shortName = (form) => numberName(form.id) || form.name;
/** A single move as the drill shows it. */
const fromForm = (form, move) => ({ ...move, form: shortName(form), steps: [{ ...move, img: poseOf(form, move.n), href: linkTo(form, move.n) }] });
const fromFirst = (move) => ({ ...move, steps: [{ ...move, img: `/assets/techniques/${move.slug}.webp`, href: `/techniques/${move.slug}.html` }] });

/** The moves of the ready set, and the others of the same style that can be added. A jump is never in a ready set: it has to be chosen. */
export function movesFor(data, choice) {
  const style = styleOf(data, choice), form = data.forms.find((f) => f.id === choice.form);
  if (choice.set === 'runs') {
    return { style, form, more: [], own: form.runs.map((run) => {
      // What the step has itself counts more than the move: its side, or a Korean name that says which fist it is.
      const steps = run.steps.map((step) => ({ ...form.moves.find((move) => move.id === step.id), side: undefined, ...step, img: poseOf(form, step.n), href: linkTo(form, step.n) }));
      return { id: run.id, name: steps.map((step, i) => (i ? small(step.name) : step.name)).join(', '), form: shortName(form), jump: steps.some((step) => step.jump), run: true, steps };
    }) };
  }
  const first = data.first.map(fromFirst), part = (move) => choice.part === 'all' || move.kind === choice.part;
  const own = choice.set === 'first' ? first.filter(part) : form.moves.map((move) => fromForm(form, move)), more = new Map();
  // Never another style: its words, and often its moves, are different ones.
  for (const move of [...(style === 'wt' ? [...first, ...(data.extra || []).map(fromFirst)] : []), ...data.forms.filter((f) => f.style === style).flatMap((f) => f.moves.map((m) => fromForm(f, m)))]) {
    if (!more.has(move.id) && !own.some((m) => m.id === move.id)) more.set(move.id, move);
  }
  return { style, form: choice.set === 'first' ? null : form, own, more: [...more.values()] };
}
/** The moves that will be called. */
export function chosen({ own, more }, choice) {
  return [...own.filter((move) => (move.jump ? choice.with.includes(move.id) : !choice.without.includes(move.id))), ...more.filter((move) => choice.with.includes(move.id))];
}
/** The choice after one move was ticked or unticked. */
export function put(moves, choice, id, on) {
  const off = (list) => list.filter((other) => other !== id), usual = moves.own.some((move) => move.id === id && !move.jump);
  return { ...choice, without: usual && !on ? [...off(choice.without), id] : off(choice.without), with: !usual && on ? [...off(choice.with), id] : off(choice.with) };
}

/* ── The words ── */
const SIDE = { left: 'Left', right: 'Right' };
/** Kukkiwon's names carry the side in front, as in the lessons; the ITF's word for it is written “Orun” (data/glossary.json). */
const KOREAN_SIDE = { wt: { left: ['왼', 'Wen-'], right: ['오른', 'Oreun-'] }, itf: { left: ['왼', 'Wen '], right: ['오른', 'Orun '] } };
export const small = (s) => (/^[A-Z][ -]/.test(s) ? s : s[0].toLowerCase() + s.slice(1));   // “X block” keeps its X
/** The names of one step, with the side in front where it is called. */
export function namesOf(step, side, style) {
  const korean = side && KOREAN_SIDE[style]?.[side], lower = style === 'wt' ? small : (s) => s;
  return {
    en: side ? `${SIDE[side]} ${small(step.name)}` : step.name, also: step.also || '',
    ko: korean && step.ko ? `${korean[0]} ${step.ko}` : step.ko || '', roman: korean && step.roman ? `${korean[1]}${lower(step.roman)}` : step.roman || '',
  };
}
/** What the voice reads for a call, in order: { lang, text }. A language that has no name for one of the moves is not read at all: half a call helps nobody. */
export function wordsOf(entry, say) {
  const names = entry.steps.map((step) => step.names), words = [];
  if (say !== 'ko' || names.every((name) => !name.roman)) words.push({ lang: 'en', text: names.map((name) => name.en).join(', ') });
  if (say !== 'en' && names.every((name) => name.ko)) words.push({ lang: 'ko', text: names.map((name) => name.ko).join(', ') });
  return words;
}

/** Seconds for a call: half as much again for each further move in a row. */
export const secondsFor = (pace, moves) => pace * (1 + (moves - 1) / 2);

/* ── Which move comes next ── */
/** Every move once before one comes again, and never the same twice in a row unless it is the only one. */
export function createBag(items, random = Math.random) {
  let left = [], last = null;
  return () => {
    if (!left.length) {
      left = [...items];
      for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
      if (left.length > 1 && left[0] === last) left.push(left.shift());
    }
    last = left.shift();
    return last;
  };
}
/** Left and right by turns, for each move by itself. A run has the sides it has in the form. */
function createSides(choice, style, random) {
  const turn = new Map(), other = { left: 'right', right: 'left' };
  return (move) => {
    const called = choice.sides === 'called', name = (step, side) => ({ ...step, side, names: namesOf(step, called ? side : '', style) });
    if (move.run) return { ...move, steps: move.steps.map((step) => name(step, step.side)) };
    const [step] = move.steps;
    if (!step.side) return { ...move, steps: [name(step, '')] };
    const side = other[turn.get(move.id)] || (called && random() < .5 ? other[step.side] : step.side);
    turn.set(move.id, side);
    return { ...move, steps: [{ ...name(step, side), mirrored: side !== step.side }] };   // there is one picture of each move
  };
}

/* ── The drill ── */
/** Milliseconds before the first move; how much of its time a move has at least when the voice is through; and how late the clock may be before it
    is clear that the device slept. */
const COUNT = 3000, AFTER = 2000, LATE = 3000;

/**
 * @param {object} o
 * @param {object[]} o.moves what is called, @param {object} o.choice, @param {string} o.style
 * @param {(entry: object, done: () => void) => void} o.call reads the words, and says when it is through; @param {() => void} o.hush stops them
 * @param {(state: object) => void} o.show draws the state after each change and each tick
 * @param {(ended: {finished: boolean}) => void} o.over
 */
export function createDrill({ moves, choice, style, call, hush, show, over, random = Math.random }) {
  const draw = createBag(moves, random), sides = createSides(choice, style, random), fresh = () => ({ ...sides(draw()), called: false });
  const line = [fresh(), fresh()];   // all moves so far, and the one that comes
  let at = 0, phase = 'ready', left = COUNT, total = 0, time = 0, last = 0, speaking = 0, runs = 0;
  const timeFor = (entry) => 1000 * secondsFor(choice.pace, entry.steps.length);
  const state = () => ({
    phase, entry: line[at], coming: line[at + 1], number: at + 1, count: phase === 'count' ? Math.max(1, Math.ceil(left / 1000)) : 0,
    share: phase === 'count' ? 1 : Math.max(0, Math.min(1, left / time)), seconds: Math.max(0, Math.ceil(left / 1000)), total, toGo: choice.minutes ? Math.max(0, choice.minutes * 60000 - total) : null,
  });
  const quiet = () => { speaking = 0; hush(); };
  function begin() {
    const entry = line[at], mine = ++runs;
    phase = 'move'; time = left = timeFor(entry); entry.called = true; speaking = mine;
    call(entry, () => { if (speaking === mine) speaking = 0; });
  }
  function end(finished) { if (phase === 'over') return; phase = 'over'; quiet(); over({ finished }); }
  /** Another move. While the drill rests it is only shown. */
  function go(to) {
    at = to; if (at + 1 >= line.length) line.push(fresh());
    quiet();
    if (phase === 'move') begin(); else { time = timeFor(line[at]); left = phase === 'count' ? COUNT : time; }
    show(state());
  }
  return {
    get state() { return state(); },
    /** Every move that was called, in order. */
    get called() { return line.filter((entry) => entry.called); },
    start(now) { phase = 'count'; left = COUNT; last = now; show(state()); },
    tick(now) {
      const passed = now - last; last = now;
      if (phase !== 'count' && phase !== 'move') return;
      if (passed > LATE) { this.pause(); return; }   // the phone slept, or the browser stopped the page: the moves it missed don't count
      left -= passed;
      if (phase === 'move') {
        total += passed;
        if (speaking) left = Math.max(left, Math.min(AFTER, time));
      }
      if (left <= 0) {
        if (phase === 'count') begin();
        else if (choice.minutes && total >= choice.minutes * 60000) { end(true); return; }   // the last move has its full time
        else { go(at + 1); return; }
      }
      show(state());
    },
    pause() { if (phase !== 'count' && phase !== 'move') return; phase = 'paused'; quiet(); show(state()); },
    /** After a pause there is time to get ready again, and the move is called once more. */
    goOn(now) { if (phase === 'paused') this.start(now); },
    back() { if (phase !== 'over' && at > 0) go(at - 1); },
    next() { if (phase !== 'over') go(at + 1); },
    end() { end(false); },
  };
}

/** What was called, each move once with how often, in the order in which it first came. */
export function tally(called) {
  const list = new Map();
  for (const entry of called) { const known = list.get(entry.id); if (known) known.times++; else list.set(entry.id, { entry, times: 1 }); }
  return [...list.values()];
}
export const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
