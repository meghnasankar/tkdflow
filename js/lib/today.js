/* “Practice now” (practice.html): two steps for 5 minutes, four to six for 10, 20 or 30. Each step is a page of this site with its settings in the address. The practice is kept in
   this browser for the day; js/today-line.js reads it on the pages of its steps. No page in this file, tested in Node. */
import { PART_STARTS } from './form-parts.js';
import { PLACES } from './form-places.js';

export const TODAY_KEY = 'tkdflow.today.v1';
export const LENGTHS = Object.freeze([5, 10, 20, 30]);

/** For each picture of a form the number of its movement; 0 for the ready position. */
const numbersOf = (id) => PLACES[id].split('|').map((place) => Number(/^\d+/.exec(place)?.[0] || 0));
/** The parts of a form, by movement numbers. */
export function partsFor(id) {
  const last = Math.max(...PLACES[id].split('|').flatMap((place) => (place.replace(/ \(.*/, '').match(/\d+/g) || []).map(Number)));
  return PART_STARTS[id].map((first, i, all) => ({ n: i + 1, first, last: (all[i + 1] ?? last + 1) - 1 }));
}
/**
 * The part of a form to go on with; 0 is the whole form.
 * @param {string} id
 * @param {{record?: object|null, days?: number[]}} known the entry of My learning, and the days checked off under “Learn it part by part”: day 1 is part 1
 */
export function nextPart(id, { record = null, days = [] } = {}) {
  const parts = partsFor(id);
  if (record?.practised) return 0;
  if (days.length) return parts.find(({ n }) => !days.includes(n))?.n || 0;
  if (!record?.last_pose) return 1;
  const number = numbersOf(id)[record.last_pose + 1];   // the movement after the one that was seen last
  return number ? parts.find(({ last }) => number <= last).n : 0;
}

const WARM = { short: { name: 'Warm up', minutes: 3, href: '/warm-up.html?length=short', how: 'Six easy steps with a clock.' }, full: { name: 'Warm up', minutes: 6, href: '/warm-up.html?length=full', how: 'Ten easy steps with a clock.' } };
const cool = (minutes) => ({ name: 'Cool down', minutes, href: '/warm-up.html#wu-after', how: minutes > 1 ? 'Walk slowly until you breathe calmly, then stretch.' : 'Walk slowly until you breathe calmly.' });
const FIRST = { stance: ['Stances', 'A voice calls the stances of WT, and a picture shows each one.'], block: ['Blocks', 'The same with the blocks. Slow and clean is better than fast.'], kick: ['Kicks', 'The same with the kicks. Kick only as high as you can stand well.'] };
const first = (part, minutes) => ({ name: FIRST[part][0], minutes, href: `/drill.html?set=first&part=${part}&minutes=${minutes}`, how: FIRST[part][1] });

/** The steps for somebody without a form: stances, blocks and kicks. Five minutes are the short warm-up and one exercise: a third step would leave nothing
    enough time, so the page asks for a slow walk at the end instead. */
const withoutForm = (minutes) => ({
  5: [WARM.short, first('block', 2)],
  10: [WARM.short, first('stance', 2), first('block', 2), first('kick', 2), cool(1)],
  20: [WARM.full, first('stance', 2), first('block', 5), first('kick', 5), cool(2)],
  30: [WARM.full, first('stance', 5), first('block', 5), first('kick', 5), { name: 'Which move is this?', minutes: 6, href: '/move-quiz.html', how: 'Learn the names. One or two rounds.' }, cool(3)],
}[minutes]);
/** The steps with a form, or with one part of it. */
function withForm(minutes, { id, name }, part) {
  const at = partsFor(id)[part - 1], title = at ? `${name}, part ${part}` : name;
  const learn = (n) => ({ name: title, minutes: n, href: at ? `/${id}.html?part=${part}` : `/${id}.html?pose=1`, how: at ? `Movements ${at.first} to ${at.last}. Watch the part once, then do it with the figure. It repeats until you stop it.` : 'Do the form from memory first. Then look at the lesson, and at what you forgot.' });
  const calls = (n) => ({ name: 'Call the moves', minutes: n, href: `/drill.html?set=form&form=${id}&minutes=${n}`, how: `A voice calls single moves of ${name}, and you do them.${at ? ' A picture shows those you have not learned yet.' : ''}` });
  const next = (n) => ({ name: 'What comes next?', minutes: n, href: `/next-move.html?form=${id}&part=${at ? part : 'all&way=mixed'}`, how: 'Sit down for this one. Choose the move that follows from three pictures.' });
  const again = (n) => (part > 1 ? { name: `${name}, parts 1 ${part === 2 ? 'and' : 'to'} ${part}`, minutes: n, href: `/${id}.html?moves=1-${at.last}`, how: 'Put together what you know so far. Try it from memory first.' }
    : { ...learn(n), name: `${title}, once more`, how: 'From memory now. Look only at what you forgot.' });
  return {
    5: [WARM.short, learn(2)],
    10: [WARM.short, learn(3), next(2), cool(2)],
    20: [WARM.full, learn(6), calls(2), next(3), cool(3)],
    30: [WARM.full, learn(8), calls(5), next(3), again(5), cool(3)],
  }[minutes];
}
/** @param {{minutes: number, form?: {id: string, name: string}|null, part?: number}} choice @param {string} day */
export const makePractice = ({ minutes, form = null, part = 0 }, day) => ({ v: 1, day, minutes, about: form ? `${form.name}${part ? `, part ${part}` : ''}` : minutes === 5 ? 'Blocks' : 'Stances, blocks and kicks', at: 0, steps: (form ? withForm(minutes, form, part) : withoutForm(minutes)).map((step) => ({ ...step, done: false })) });

const PAGE = /^\/[a-z\d-]+\.html(?:[?#][\w=&#.-]*)?$/;
const usable = (step) => step && ['name', 'how'].every((key) => typeof step[key] === 'string') && Number.isInteger(step.minutes) && PAGE.test(step.href);
/** The practice of this browser, if it is of today. One of another day is thrown away. */
export function createTodayStore(source = () => globalThis.localStorage) {
  return {
    load(day) {
      try {
        const kept = JSON.parse(source().getItem(TODAY_KEY));
        if (kept?.v === 1 && kept.day === day && typeof kept.about === 'string' && [kept.minutes, kept.at].every(Number.isInteger) && Array.isArray(kept.steps) && kept.steps.length && kept.steps.every(usable)) return kept;
        if (kept) source().removeItem(TODAY_KEY);
      } catch { /* refused or not readable: there is none */ }
      return null;
    },
    save(practice) { try { source().setItem(TODAY_KEY, JSON.stringify(practice)); return true; } catch { return false; } },
    clear() { try { source().removeItem(TODAY_KEY); } catch { /* nothing was kept */ } },
  };
}
/** Where to go on: the step that was opened last if it is not done, else the first that is not done; -1 if all are. */
export function goOnAt({ steps, at }) {
  if (steps[at] && !steps[at].done) return at;
  const later = steps.findIndex((step, i) => i > at && !step.done);
  return later >= 0 ? later : steps.findIndex((step) => !step.done);
}
