/* What a lesson says about a pose besides its name and the spoken instruction: which page or word explains its technique and its stance, what to
   “chamber” means where the voice says it, and what stands under “More about this movement”. It is worked out here, once, and written into the lesson
   page (scripts/sync-layout.mjs); js/lib/pose-more.js shows what belongs to the pose on the screen. */
import { readFileSync } from 'node:fs';
import { lessonPoses } from './build-technique-index.mjs';
import { explains } from './form-news.mjs';
import { judgedPoints, judgedPlace, sourceLine, JUDGED_TITLE } from './form-judging.mjs';

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const notes = json('data/pose-notes.json').forms;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** What the lesson data write under every pose of a kind. The stance has its link, the seconds stand above the name, and the leg is in the picture. */
const EVERYWHERE = /^(?:(?:deep )?(?:[a-z-]+ )?stance(?:, (?:left|right) foot forward|, stepping back)?|standing on (?:the |your )?(?:left|right) leg|both feet off the floor|turn (?:left|right) \d+°|slow: about \d+ seconds|face forward|face the starting direction in the ready position shown for this reference|return to the ready position)\.$/i;
const ONLY_AN_EXAMPLE = 'This closing transition is illustrative.', EXAMPLE = 'The way back to the ready stance is only an example here. Do it as your school does.';
/** Words that add nothing by themselves. */
const SMALL = new Set('a an and are as at be both by first for from hold i in into is it its of on one other out own same section so that the then this to toward up with you your'.split(' '));
const words = (s) => s.toLowerCase().replace(/knife-hand/g, 'knifehand').replace(/kihap/g, 'shout').replace(/[^a-z -]/g, ' ').split(/\s+/).filter((w) => w && !SMALL.has(w)).map((w) => w.replace(/(?:ing|es|e|s)$/, ''));

/** The sentences that say something the name and the spoken instruction do not. One new word is none: “the middle section”, “a deep stance”. Which foot moves is. */
export function newSentences(desc, name, spoken) {
  const known = new Set(words(`${name} ${spoken} left right`));
  return desc.split(/(?<=[.!]) /).filter((sentence) => sentence && !EVERYWHERE.test(sentence) && sentence !== ONLY_AN_EXAMPLE
    && [...new Set(words(sentence))].filter((w) => !known.has(w)).reduce((n, w) => n + (w === 'foot' ? 2 : 1), 0) >= 2);
}

/** What “More about this movement” says, or null: { text, from }. A text of data/pose-notes.json stands in place of the description, an empty one says that it only repeats. */
export function moreAbout(form, { pose }, index) {
  const own = notes[form.id]?.find((n) => n.poses.includes(index + 1));
  if (own) return own.text ? own : null;
  if (pose.desc.includes(ONLY_AN_EXAMPLE)) return { text: EXAMPLE };
  const text = newSentences(pose.desc, pose.name, narration(form)[index].text).join(' ');
  return text ? { text } : null;
}
const spoken = new Map();
function narration(form) {
  if (!spoken.has(form.id)) spoken.set(form.id, json(`data/narration/${form.id}.json`).cues);
  return spoken.get(form.id);
}

/** The word of the voice that no beginner knows: said where it is heard. */
export function chamberNote(text) {
  if (/^Re-chamber\b/.test(text)) return ['Re-chamber', 'first pull the bent leg back'];
  if (/\bChamber your (?:left|right) knee\b/.test(text)) return ['Chamber', 'lift the bent knee before you kick'];
  return /\bChamber your (?:left|right) leg\b/.test(text) ? ['Chamber', 'lift the leg and hold it bent'] : null;
}

/** Everything for one lesson, each thing once with the poses it belongs to, in the order in which a pose shows it: techniques, stance, “chamber”, text. */
export function renderPoseMore(form) {
  const kinds = [new Map(), new Map(), new Map(), new Map(), new Map()], add = (kind, html, index) => kinds[kind].set(html, [...(kinds[kind].get(html) || []), index + 1]);
  const judged = judgedPoints(form);
  const poses = lessonPoses(form);
  poses.forEach((shown, index) => {
    for (const { name, href, text } of explains(form, poses, index)) add(/ stance(?: [AB])?$/.test(name) ? 1 : 0, `a href="${href}"|${esc(name)} <span>${text}</span>`, index);
    const chamber = chamberNote(narration(form)[index].text), more = moreAbout(form, shown, index);
    if (chamber) add(2, `span|<b>${chamber[0]}:</b> ${chamber[1]}`, index);
    if (more) add(3, `div|<p>${esc(more.text)}</p>${more.from ? `<p class="move-from">Where this is written: ${sourceLine(more.from)}</p>` : ''}`, index);
    const place = judgedPlace(judged, index + 1);
    if (place) add(4, `div|<p><a href="#${place}">${JUDGED_TITLE} here</a></p>`, index);
  });
  return kinds.flatMap((kind) => [...kind]).map(([html, poses]) => {
    const [, tag, attrs, inner] = /^(\w+)([^|]*)\|([^]*)$/.exec(html);
    return `<${tag}${attrs} data-poses="${poses.join(' ')}">${inner}</${tag}>`;
  }).join('\n');
}
