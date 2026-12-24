/* Writes data/move-quiz.json for "Which move is this?" (move-quiz.html): every movement of the lessons that may be asked, with its
   technique, its stance, the side its question starts from and the lesson's own spoken instruction. What may be asked, and why something
   isn't, is in js/lib/move-quiz.js and below. The page needs only this list and one lesson at a time, not all 23.

   Usage: node scripts/build-move-quiz.mjs           rewrite the file
          node scripts/build-move-quiz.mjs --check   fail if it is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createFormMotion } from '../js/animation/form-motion.js';
import * as TAEGEUK_1 from '../js/animation/taegeuk-1-motion.js';
import { buildTechniqueCues, buildTechniqueIndex, lessonPoses } from './build-technique-index.mjs';
import { titleOf } from '../js/lib/form-name.js';
import { TECHNIQUES, STANCES } from '../js/lib/move-quiz.js';

const ROOT = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
export const FILE = 'data/move-quiz.json';

/* Single movements whose technique is not asked, though its name is on the list. */
export const LEFT_OUT = Object.freeze({
  'taegeuk-8:10': 'one arm high, one low: Kukkiwon calls it a single mountain block, the lesson only “Mountain block”',
  'taegeuk-8:12': 'one arm high, one low: Kukkiwon calls it a single mountain block, the lesson only “Mountain block”',
  'taegeuk-8:26': 'a low assisted block, which is a low block as well',
  'koryo:34': 'the palm presses down here, and a low block goes down too', 'koryo:42': 'the palm presses down here, and a low block goes down too',
  'sipjin:5': 'the arm of a middle punch, only with an open hand', 'sipjin:14': 'as pose 5', 'sipjin:23': 'as pose 5',
  'koryo:44': 'both hands end low in front of the body, where the strike can hardly be seen',
});

/* Where a question starts, in degrees from straight in front of the performer. Seen from straight in front, a fist or a foot that comes
   towards you hides its own arm or leg, so the view stands to the side, on the side of the other arm: the chest stays in view and the arm
   that works is seen at its full length. What goes out to the side is seen best from the front. */
export const TURN = Object.freeze({ forward: 45, sideways: 15 });
/* Other sides. Both arms open or cross: from the front, or nearly. An elbow that goes up, and a strike that turns the body with it, are seen
   from the side of that arm (minus). In Pyongwon that elbow is right in front of the chin, so a little more from the side: the eyes stay free. The low
   arm of a diamond block hangs beside the raised knee, which hides it from the other side. */
const OWN_TURN = Object.freeze({ 'bull block': 0, 'mountain block': 0, 'opening mountain block': 0, 'low opening block': 0, 'knifehand low opening block': 0, 'twin low block': 0,
  'opening block': 0, 'ridgehand opening block': 0, 'wedging block': 0, 'double side elbow': 0, 'x rising block': 15, 'cross low block': 25, 'knifehand cross low block': 25,
  'upward elbow': -35, 'knifehand inward strike': -10, 'diamond block': -15 });
const OWN_TURN_OF = Object.freeze({ 'pyongwon:6': -50, 'pyongwon:19': -50 });
/* The feet: how far apart they are in a long stance shows from the side, in a wide one from the front. A back stance seen from its open side
   looks like a horse stance, so it starts nearer to the front, where the front foot points at you and the other to the side. */
const STANCE_TURN = Object.freeze({ walking: 60, front: 60, low: 60, cat: 60, back: 25, fixed: 60, 'rear-foot': 60, crane: 40, cross: 30, horse: 0, closed: 15, parallel: 15 });

/* Words that would give the name away, and what they mean instead (data/glossary.json has the parts of the hand). An empty list: the
   sentence is nothing without them, so this technique is not asked in words. */
const HAND = [[/your (left|right) knifehand/g, 'the edge of your open $1 hand'], [/the front knifehand/g, 'your front open hand']];
const FIST = [[/your (left|right) backfist/g, 'the back of your $1 fist'], [/your (left|right) hammerfist/g, 'the bottom of your $1 fist']];
const PLAIN = Object.freeze({
  'low block': [[/ for a low block/, ' to block']],
  'low side block': [[/ for the low side block/, ' to block']],
  'outside high block': [[/ into a high block/, ' to block']],
  'opening block': [[/ into a middle block/, ' at the height of your chest']],
  'cross low block': [[/ for a low block/, ' at a low level']],
  'knifehand cross low block': [[/ for a low block/, ' at a low level']],
  'knifehand low opening block': [[/ into the low block/, ' at a low level']],
  'mountain block': [[/ into the mountain block/, ' to block, with your fists at the height of your face']],
  'opening mountain block': [],
  'circular block': [[/ in a circular block/, ' to block']],
  'forearm guarding block': [[/ with the other arm guarding/, ' with the other arm in front of your body']],
  'hooking block': [],   // (without "hook" it could be any block with the open hand)
  'twin knifehand block': [], 'reverse knifehand block': [[/$/, '']], 'inner forearm outward block': [],
  'upward palm block': [[/ upward to block/, ' to block']],
  'pressing block': [[/Press down/, 'Push down']],
  'wedging block': [[/Wedge both forearms/, 'Move both forearms']],
  'x rising block': [[/ in a rising block/, '']],
  'u shape block': [[/ in a U-shaped block/, '']],
  'ridgehand opening block': [],
  'middle punch': [[/[Pp]unch to the middle/, (m) => `${m[0]}unch at the height of your chest`]],
  'high punch': [[/Punch high/, 'Punch at the height of your face']],
  'side punch': [], 'twin vertical punch': [], 'upward elbow': [], 'arc hand strike': [],
  'angle punch': [[/ at an angle/, '']],
  'pulling uppercut': [[/ in an uppercut/, '']],
  'palm strike': [[/ to strike/, '']],
  'elbow strike': [[/ to strike/, '']],
  'crescent kick': [[/ in a crescent/, '']],
  'front kick': [], 'jump front kick': [], 'side kick': [], 'turning side kick': [], 'roundhouse kick': [],
});
/** Do these words say the name? They do if each of its words is there, also as "blocks" or "outward". */
export const saysName = (text, name) => { const said = text.toLowerCase().match(/[a-z]+/g) || []; return name.split(' ').every((word) => said.some((w) => w.startsWith(word))); };
/** The lesson's instruction as a question: without the name, or empty where nothing is left to go by. */
export function inWords(line, technique) {
  if (PLAIN[technique] && !PLAIN[technique].length) return '';
  const text = [...(PLAIN[technique] || []), ...HAND, ...FIST].reduce((s, [from, to]) => s.replace(from, to), line).replace(/ Finish with a strong shout\./, '');
  /* ("Step forward and punch with your right fist" doesn't say how high.) */
  return saysName(text, technique) || (technique === 'middle punch' && !text.includes('chest')) ? '' : text;
}

/** Which way the working hand or foot points in the finished pose: 0 is where the performer faces, 90 out to the side it belongs to. */
function reachOf({ poseAtTime }, { after, at, kick }, side) {
  const pose = poseAtTime(at), from = kick ? pose.legs[side].hip : pose.arms[side].shoulder, to = kick ? pose.legs[side].ankle : pose.arms[side].wrist;
  const angle = Math.atan2(to[0] - from[0], to[2] - from[2]) * 180 / Math.PI - after.facing;
  return (((angle + 180) % 360 + 360) % 360 - 180) * (side === 'left' ? 1 : -1);
}
/** The side a technique's question starts from (degrees, + towards the performer's left). */
export function startTurn(motion, plan, technique, id) {
  const { side } = plan.actions.at(-1), one = side === 'left' || side === 'right', away = (one ? side : plan.entry?.lead) === 'right' ? 1 : -1;
  const turn = OWN_TURN_OF[id] ?? OWN_TURN[technique] ?? (one && Math.abs(reachOf(motion, plan, side)) >= 50 ? TURN.sideways : TURN.forward);
  return turn * away || 0;
}

export function buildMoveQuiz(forms = JSON.parse(read('data/forms.json'))) {
  const { cues } = buildTechniqueCues(buildTechniqueIndex(forms));
  return { version: 1, forms: forms.filter((f) => f.lessonUrl).map((form) => {
    const motion = form.id === 'taegeuk-1' ? TAEGEUK_1 : createFormMotion(JSON.parse(read(`data/lessons/${form.id}.json`)));
    const moves = [];
    lessonPoses(form).forEach(({ techniques }, i, all) => {
      if (!i || i === all.length - 1) return;
      const n = i + 1, id = `${form.id}:${n}`, plan = motion.referencePlans[i], [name] = techniques, line = cues[id];
      const technique = techniques.length === 1 && Object.hasOwn(TECHNIQUES, name) && !LEFT_OUT[id] ? name : '';
      const stance = plan.kick ? '' : STANCES[plan.entry?.stance] || '';
      if (!technique && !stance) return;
      const said = technique && inWords(line, technique), lead = plan.entry?.lead === 'right' ? 1 : -1;
      moves.push([n, technique, stance, technique ? startTurn(motion, plan, technique, id) : 0, stance ? lead * STANCE_TURN[plan.entry.stance] || 0 : 0, line, said === line ? true : said]);
    });
    return { id: form.id, name: titleOf(form), style: form.category, url: `/${form.lessonUrl}`, moves };
  }) };
}
export const render = (quiz) => `{"version":${quiz.version},"forms":[\n${quiz.forms.map(({ moves, ...form }) => `${JSON.stringify(form).slice(0, -1)},"moves":[\n${moves.map((m) => JSON.stringify(m)).join(',\n')}]}`).join(',\n')}]}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const next = render(buildMoveQuiz());
  let current = null; try { current = read(FILE); } catch { /* not built yet */ }
  if (process.argv.includes('--check')) { if (current !== next) { console.error(`${FILE} is stale (run: npm run sync)`); process.exit(1); } }
  else if (current !== next) { writeFileSync(new URL(FILE, ROOT), next); console.log(`Updated: ${FILE}`); }
}
