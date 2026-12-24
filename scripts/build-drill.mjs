/* Writes data/drill.json, what "Call the moves" (drill.html) can call: the basic techniques of techniques.html, and for every lesson its
   techniques, each once, and its short runs of two or three moves. All names are the lessons' own (scripts/form-news.mjs tells which poses
   are the same technique), and a run is always a piece of the form as it stands there.

   Usage: node scripts/build-drill.mjs           rewrite the file
          node scripts/build-drill.mjs --check   fail if it is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lessonPoses, slug } from './build-technique-index.mjs';
import { basics, isOwn, motionOf } from './build-basics.mjs';
import { kindOf, movesOf } from './form-news.mjs';
import { titleOf } from '../js/lib/form-name.js';

export const FILE = 'data/drill.json';
const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Nothing to do when it is called: ready positions, the hinge that only gets ready for the next move, and the slow punch that only measures the distance. */
export const NOT_CALLED = /\bready\b|\bhinge$|^measuring punch$/i;
/** Two kicks that are one technique: the lesson has a pose for each. */
const TWICE = new Set(['거듭 옆차기', '두발당성차기']);
const KINDS = { Stances: 'stance', Blocks: 'block', 'Punches and strikes': 'hand', Kicks: 'kick', 'Other moves': 'other' };

/** What an ITF class says where our lesson has another word. The ITF's word alone would be the name of two different moves here, so the part of
 *  the arm stands before it, as in the Korean name (Sonkal … Daebi Makgi, Doo Palmok Nopunde Makgi; both in data/glossary.json). */
const ITF_WORDS = { 'guarding block': 'Knifehand guarding block', 'high block': 'Double forearm high block' };
const ITF_STANCE = /^(?:Gunnun|Niunja|Annun|Gojung|Nachuo|Kyocha|Dwitbal|Moa) So /, ITF_STANCE_HANGUL = /^\S+서기 /;

const sideOf = (words) => (/^(?:left|왼) /i.test(words) ? 'left' : /^(?:right|오른) /i.test(words) ? 'right' : '');

/** Every move that can be called in one form, pose by pose: [{ n, moves: [{ key, name, also, ko, roman, side, jump, kind }], number, facing }] */
export function callsOf(form, romans, known = new Map()) {
  const style = form.category, poses = lessonPoses(form), plans = motionOf(form.id).referencePlans, itf = style === 'itf';
  return poses.map((shown, i) => {
    const { pose } = shown, ends = i === 0 || i === poses.length - 1;
    const parts = pose.name.split(' + '), korean = pose.korean.split(' · ');
    const moves = ends ? [] : movesOf(shown, style, i).filter(({ name }) => !NOT_CALLED.test(name)).map((move, at) => {
      const word = itf && !/stance/.test(move.also) ? move.also.replace(/^ITF: /, '') : '';
      // One technique has one name in all forms of a style: the one it has where it comes first.
      if (!known.has(move.key)) known.set(move.key, word ? ITF_WORDS[word] || sentence(word) : move.name);
      // One pose with two moves names the side with each; a single move has it in front of its name.
      const side = sideOf(korean[at] || '') || sideOf(parts[at] || parts[0]);
      return {
        key: move.key, name: known.get(move.key), also: word ? move.name : style === 'ata' && pose.also ? sentence(pose.also) : '',
        // Kukkiwon's name of the technique, whichever fist it is; the ITF's without the stance.
        ko: itf ? pose.korean.replace(ITF_STANCE_HANGUL, '') : style === 'wt' ? move.key : '',
        roman: itf ? pose.roman.replace(ITF_STANCE, '') : style === 'wt' ? romans.get(move.key) : '',
        side, jump: /\bjump\b/i.test(move.name), kind: KINDS[kindOf(style === 'wt' ? known.get(move.key) : move.name)],
      };
    });
    return { n: i + 1, moves, again: moves.length === 1 && TWICE.has(moves[0].key) && poses[i - 1].pose.korean === pose.korean, number: pose.official?.join() || '', facing: plans[i].after.facing };
  });
}

/** The romanized name of every Korean one, without its side. */
function romansOf(forms) {
  const romans = new Map();
  for (const form of forms) for (const { pose } of lessonPoses(form)) {
    const roman = pose.roman.split(' · ');
    pose.korean.split(' · ').forEach((ko, i) => { const bare = ko.replace(/^(?:왼|오른) /, ''); if (ko && !romans.has(bare)) romans.set(bare, sentence(roman[i].replace(/^(?:Wen|Oreun)-/, ''))); });
  }
  return romans;
}

/** Two or three moves as they follow each other in the form without a turn. A movement of the form stays in one piece. */
export function runsOf(calls) {
  const lines = [];
  calls.filter((call) => !call.again).forEach((call, i, all) => {
    const before = all[i - 1], same = before && call.number && call.number === before.number;
    const turned = !before || (call.facing - before.facing) % 360 !== 0;
    if (!call.moves.length) { lines.push([]); return; }   // a step that has no name to call: what stands around it does not follow each other
    if (!lines.length || (turned && !same)) lines.push([]);
    const line = lines[lines.length - 1];
    if (same && line.length) line[line.length - 1].push(call); else line.push([call]);
  });
  const runs = [], size = (movements) => movements.flat().reduce((n, call) => n + call.moves.length, 0);
  for (const line of lines) {
    let run = [];
    const close = () => { const n = size(run); if (n === 2 || n === 3) runs.push(run.flat()); run = []; };
    for (const movement of line) { if (run.length && size([...run, movement]) > 3) close(); run.push(movement); }
    close();
  }
  return runs;
}

const idOf = (name) => slug(name.toLowerCase());
/** The moves in the order of the form, each at the first pose that shows it. */
function eachOnce(calls) {
  const seen = new Map();
  for (const { n, moves } of calls) for (const { key, ...move } of moves) if (!seen.has(key)) seen.set(key, { id: idOf(move.name), n, ...move });
  return [...seen.values()];
}
/** Leaves out what is empty: the page takes a missing word for none. */
const lean = (o) => Object.fromEntries(Object.entries(o).filter(([, value]) => value));

export function buildDrill() {
  const lessons = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl), romans = romansOf(lessons), names = { wt: new Map(), itf: new Map(), ata: new Map() };   // technique → its name
  const forms = lessons.map((form) => {
    const style = form.category, calls = callsOf(form, romans, names[style]), moves = eachOnce(calls), runs = new Map();
    for (const run of runsOf(calls)) {
      const steps = run.flatMap((call) => call.moves.map((move) => {
        // The ITF's Korean name says which arm it is, the one on the side of the leg that is bent more (Baro) or the other (Bandae), and that can differ from the first pose of the move.
        const step = lean({ id: idOf(move.name), n: call.n, side: move.side }), first = moves.find((other) => other.id === step.id);
        return first.ko === move.ko && first.roman === move.roman ? step : { ...step, ko: move.ko, roman: move.roman };
      }));
      const id = steps.map((step) => step.id).join('+');
      if (!runs.has(id)) runs.set(id, { id: String(run[0].n), steps });   // the other side of the same run is the same run
    }
    return { id: form.id, name: titleOf(form), style, moves: moves.map(lean), runs: [...runs.values()] };
  });
  const lessonsMoves = new Map(forms.filter((f) => f.style === 'wt').flatMap((f) => f.moves).map((move) => [move.ko, move.id]));
  const { techniques, groups } = basics(), KIND = { stances: 'stance', blocks: 'block', hands: 'hand', kicks: 'kick' };
  // The basic techniques “for the later forms” are not for a beginner's first drill. Their blocks and strikes can be added: the forms have them.
  const first = techniques.filter((t) => !t.later && !isOwn(t)).map((t) => {
    // The same move has the same id as in the lessons, so that it stands in the list once. Two official names for the high block: the lessons have the other.
    const id = lessonsMoves.get(t.hangul) || (t.slug === 'high-block' ? 'high-block' : idOf(t.name));
    const { pose } = lessonPoses(lessons.find((f) => f.id === t.figure.form))[t.figure.pose - 1];
    // Kukkiwon's stances are called without a side: a class says “front stance”, and the foot in front follows from the step.
    return lean({ id, slug: t.slug, name: t.name, ko: t.hangul, roman: t.roman, kind: KIND[t.group], side: t.group === 'stances' ? '' : sideOf(pose.korean), jump: /\bjump\b/i.test(t.name) });
  });
  // Kicks that no form has: they can be added, and are in no ready set. Both figures kick with the right leg.
  const extra = techniques.filter(isOwn).map((t) => ({ id: idOf(t.name), slug: t.slug, name: t.name, ko: t.hangul, roman: t.roman, kind: KIND[t.group], side: 'right' }));
  return { groups: groups.map(({ id, name }) => ({ id: KIND[id], name })), first, extra, forms };
}
export const render = (data) => `${JSON.stringify(data)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const next = render(buildDrill());
  if (process.argv.includes('--check')) {
    let now = ''; try { now = read(FILE); } catch { /* not there yet */ }
    if (now !== next) { console.error(`${FILE} is out of date. Run: node scripts/build-drill.mjs`); process.exit(1); }
    console.log(`${FILE} is up to date.`);
  } else { writeFileSync(new URL(FILE, ROOT), next); console.log(`Wrote ${FILE} (${next.length} bytes).`); }
}
