/* “Practice now” (practice.html): two steps for 5 minutes, four to six for 10, 20 or 30. Each step is a page of this site with its settings in the address. The practice is kept in
   this browser for the day; js/today-line.js reads it on the pages of its steps. On the next day its steps are thrown away, and what was chosen stays for the next practice.
   No page in this file, tested in Node. */
import { KICKS } from './form-kicks.js';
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
/** How many kicks a form has, or its parts from one to another. */
export const kicksIn = (id, from = 1, to = Infinity) => KICKS[id].parts.slice(from - 1, to).reduce((all, n) => all + n, 0);
/**
 * The part of a form to go on with; 0 is the whole form.
 * @param {string} id
 * @param {{record?: object|null, days?: number[], last?: number}} known the entry of My learning, the days checked off under “Learn it part by part” (day 1 is part 1),
 *   and the part of the last practice with this form. Whoever chose the whole form does not go back to its parts, and where nothing else is known, the part stays.
 */
export function nextPart(id, { record = null, days = [], last = -1 } = {}) {
  const parts = partsFor(id);
  if (record?.practised || last === 0) return 0;
  if (days.length) return parts.find(({ n }) => !days.includes(n))?.n || 0;
  if (!record?.last_pose) return parts[last - 1]?.n || 1;
  const number = numbersOf(id)[record.last_pose + 1];   // the movement after the one that was seen last
  return number ? parts.find(({ last }) => number <= last).n : 0;
}

/** The warm-up has a step with slow, low kicks; without kicks its page leaves that out (js/pages/warm-up.js), and the short one takes the heel lifts of the long one instead. */
const warm = (length, kicks) => ({ name: 'Warm up', minutes: length === 'short' ? 3 : 6, href: `/warm-up.html?length=${length}${kicks ? '' : '&kicks=no'}`, how: `${length === 'short' ? 'Six' : kicks ? 'Ten' : 'Nine'} easy steps with a clock.` });
const cool = (minutes) => ({ name: 'Cool down', minutes, href: '/warm-up.html#wu-after', how: minutes > 1 ? 'Walk slowly until you breathe calmly, then stretch.' : 'Walk slowly until you breathe calmly.' });
const FIRST = { stance: ['Stances', 'A voice calls the stances of WT, and a picture shows each one.'], block: ['Blocks', 'The same with the blocks. Slow and clean is better than fast.'], kick: ['Kicks', 'The same with the kicks. Kick only as high as you can stand well.'], hand: ['Punches and strikes', 'The same with the punches and strikes. Make sure that nobody stands close to you.'] };
/** Without kicks the link says so too: whoever chooses that may have careful knees, and js/pages/drill.js then does not ask for low stances. */
const first = (part, minutes, kicks) => ({ name: FIRST[part][0], minutes, href: `/drill.html?set=first&part=${part}&minutes=${minutes}${kicks ? '' : '&kicks=no'}`, how: FIRST[part][1] });

/** The steps for somebody without a form: stances, blocks and kicks, or punches and strikes in place of the kicks. Five minutes are the short warm-up and one exercise:
    a third step would leave nothing enough time, so the page asks for a slow walk at the end instead. */
const withoutForm = (minutes, kicks, third = kicks ? 'kick' : 'hand') => ({
  5: [warm('short', kicks), first('block', 2, kicks)],
  10: [warm('short', kicks), first('stance', 2, kicks), first('block', 2, kicks), first(third, 2, kicks), cool(1)],
  20: [warm('full', kicks), first('stance', 2, kicks), first('block', 5, kicks), first(third, 5, kicks), cool(2)],
  30: [warm('full', kicks), first('stance', 5, kicks), first('block', 5, kicks), first(third, 5, kicks), { name: 'Which move is this?', minutes: 6, href: '/move-quiz.html', how: 'Learn the names. One or two rounds.' }, cool(3)],
}[minutes]);
/** The steps with a form, or with one part of it. A form is not changed for a practice without kicks: its steps say how many come, and what to do there. */
function withForm(minutes, { id, name }, part, kicks) {
  const at = partsFor(id)[part - 1], title = at ? `${name}, part ${part}` : name, { without } = KICKS[id];
  // Nothing here says what is good for a knee: that stands on /first-class.html#fc-knees.
  const instead = (from, to) => { const n = kicksIn(id, from, to); return kicks ? '' : n ? ` Where its ${n === 1 ? 'kick comes' : `${n} kicks come`}, only step, or kick low.` : ' There are no kicks in it.'; }, here = at ? instead(part, part) : instead();
  const learn = (n) => ({ name: title, minutes: n, href: at ? `/${id}.html?part=${part}` : `/${id}.html?pose=1`, how: `${at ? `Movements ${at.first} to ${at.last}. Watch the part once, then do it with the figure. It repeats until you stop it.` : 'Do the form from memory first. Then look at the lesson, and at what you forgot.'}${here}` });
  const calls = (n) => ({ name: 'Call the moves', minutes: n, href: `/drill.html?set=form&form=${id}&minutes=${n}${!kicks && without ? `&without=${without}` : ''}`, how: `A voice calls single moves of ${name}${!kicks && without ? ' without the kicks' : ''}, and you do them.${at ? ' A picture shows those you have not learned yet.' : ''}` });
  const next = (n) => ({ name: 'What comes next?', minutes: n, href: `/next-move.html?form=${id}&part=${at ? part : 'all&way=mixed'}`, how: 'Sit down for this one. Choose the move that follows from three pictures.' });
  const again = (n) => (part > 1 ? { name: `${name}, parts 1 ${part === 2 ? 'and' : 'to'} ${part}`, minutes: n, href: `/${id}.html?moves=1-${at.last}`, how: `Put together what you know so far. Try it from memory first.${instead(1, part)}` }
    : { ...learn(n), name: `${title}, once more`, how: `From memory now. Look only at what you forgot.${here}` });
  return {
    5: [warm('short', kicks), learn(2)],
    10: [warm('short', kicks), learn(3), next(2), cool(2)],
    20: [warm('full', kicks), learn(6), calls(2), next(3), cool(3)],
    30: [warm('full', kicks), learn(8), calls(5), next(3), again(5), cool(3)],
  }[minutes];
}
/** What the practice is about, in words: “Taegeuk 3, part 1, without kicks”. */
const aboutOf = (minutes, form, part, kicks) => (form ? `${form.name}${part ? `, part ${part}` : ''}${kicks || !kicksIn(form.id) ? '' : ', without kicks'}` : minutes === 5 ? 'Blocks' : `Stances, blocks and ${kicks ? 'kicks' : 'punches'}`);
/** @param {{minutes: number, form?: {id: string, name: string}|null, part?: number, kicks?: boolean}} choice @param {string} day */
export const makePractice = ({ minutes, form = null, part = 0, kicks = true }, day) => ({ v: 1, day, minutes, form: form ? form.id : '', part, kicks, about: aboutOf(minutes, form, part, kicks), at: 0,
  steps: (form ? withForm(minutes, form, part, kicks) : withoutForm(minutes, kicks)).map((step) => ({ ...step, done: false })) });
/** What a link asks for: /practice.html?form=koryo&minutes=10&kicks=no, each of the three alone too. Anything else in the address counts for nothing; null if none of them is there. */
export function fromAddress(search) {
  const asked = new URLSearchParams(search), form = Object.keys(PART_STARTS).find((id) => id === asked.get('form')), minutes = LENGTHS.find((n) => String(n) === asked.get('minutes'));
  const wish = { ...(form && { form }), ...(minutes && { minutes }), ...(asked.get('kicks') === 'no' && { kicks: false }) };
  return Object.keys(wish).length ? wish : null;
}

const PAGE = /^\/[a-z\d-]+\.html(?:[?#][\w=&#.-]*)?$/;
const usable = (step) => step && ['name', 'how'].every((key) => typeof step[key] === 'string') && Number.isInteger(step.minutes) && PAGE.test(step.href);
/** Was one of the steps opened or done? Then it was a practice, and not only a look at the steps. */
export const begun = ({ steps, at }) => at > 0 || steps.some((step) => step.done || step.opened);
/** What stays when the steps are thrown away: enough to put the same practice together again. Null for a practice from before this was kept, or for something else. */
function choiceOf(kept) {
  const { v, day, minutes, form, part, kicks, about, steps } = kept || {}, known = form === '' ? part === 0 : Object.keys(PART_STARTS).includes(form) && (part === 0 || Boolean(partsFor(form)[part - 1]));
  return v === 1 && LENGTHS.includes(minutes) && known && [day, about].every((words) => typeof words === 'string')
    ? { v, day, minutes, form, part, kicks: kicks !== false, about, begun: steps ? Array.isArray(steps) && steps.every(usable) && begun(kept) : kept.begun === true } : null;
}
/** The practice of this browser, if it is of today. Of one of another day only the choice stays. */
export function createTodayStore(source = () => globalThis.localStorage) {
  const read = () => { try { return JSON.parse(source().getItem(TODAY_KEY)); } catch { return null; } };   // refused or not readable: there is none
  /** The steps are thrown away. */
  const clear = () => { try { const choice = choiceOf(read()); if (choice) source().setItem(TODAY_KEY, JSON.stringify(choice)); else source().removeItem(TODAY_KEY); } catch { /* nothing was kept */ } };
  return {
    load(day) {
      const kept = read();
      if (kept?.v === 1 && kept.day === day && typeof kept.about === 'string' && [kept.minutes, kept.at].every(Number.isInteger) && Array.isArray(kept.steps) && kept.steps.length && kept.steps.every(usable)) return kept;
      if (kept && (kept.steps || !choiceOf(kept))) clear();
      return null;
    },
    /** What was chosen the last time, with its day; null if nothing is known. */
    last: () => choiceOf(read()),
    save(practice) { try { source().setItem(TODAY_KEY, JSON.stringify(practice)); return true; } catch { return false; } },
    clear,
  };
}
/** Where to go on: the step that was opened last if it is not done, else the first that is not done; -1 if all are. */
export function goOnAt({ steps, at }) {
  if (steps[at] && !steps[at].done) return at;
  const later = steps.findIndex((step, i) => i > at && !step.done);
  return later >= 0 ? later : steps.findIndex((step) => !step.done);
}
