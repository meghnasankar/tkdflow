/* “Common mistakes, and what judges look at”: the part of a lesson page (scripts/sync-layout.mjs), of its text version (scripts/build-companions.mjs) and of the
   first-tournament guide, all from data/form-judging.json. docs/form-judging.md says how a point gets into that file. */
import { readFileSync } from 'node:fs';
import { numberName } from '../js/lib/form-name.js';
import { lessonPoses } from './build-technique-index.mjs';
import { officialLabel } from '../js/lib/place-words.js';

const data = JSON.parse(readFileSync(new URL('../data/form-judging.json', import.meta.url), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** The heading in a lesson and its text version. The mistakes come first: a student before a belt test looks for them, and took “judges” for a matter of tournaments. */
export const JUDGED_TITLE = 'Common mistakes, and what judges look at';
const GUIDE = '/first-tournament.html';

/** “kta 55, dtu 14 15” → [['kta', [55]], ['dtu', [14, 15]]] */
export const judgedSources = (from) => from.split(', ').map((part) => { const [id, ...pages] = part.split(' '); return [id, pages.map(Number)]; });

/** The points of a lesson: its own ones, or for ITF and ATA what their judges look at in every form. */
export function judgedPoints(form) {
  const own = data.forms[form.id]?.points || data.common[form.category];
  if (form.category === 'wt' && !data.forms[form.id]) throw new Error(`data/form-judging.json: no points for ${form.id}`);
  return own;
}

/** “the rules of A and the cards of B”, each a link: whose rules these are stands above the points, before a reader takes them for everybody's. */
function whose(points) {
  const used = new Set(points.flatMap((p) => judgedSources(p.from).map(([id]) => id)));
  const links = Object.keys(data.sources).filter((id) => used.has(id)).map((id) => `<a href="${esc(data.sources[id].url)}">${esc(data.sources[id].short)}</a>`);
  return links.length > 1 ? `${links.slice(0, -1).join(', ')} and ${links.at(-1)}` : links[0];
}

/** The rule books behind some points, each with a link to every page that is used. In the text version, a page that has to stay small for a slow
    line, one link to each book above the points is enough: its long address for every page number would be the largest part of it. */
function books(points, pageLinks) {
  const pages = new Map();
  for (const [id, numbers] of points.flatMap((p) => judgedSources(p.from))) {
    if (!data.sources[id]) throw new Error(`data/form-judging.json: “${id}” is not in the list of sources`);
    pages.set(id, new Set([...(pages.get(id) || []), ...numbers]));
  }
  return Object.keys(data.sources).filter((id) => pages.has(id)).map((id) => {
    const s = data.sources[id], numbers = [...pages.get(id)].sort((a, b) => a - b), name = `${esc(s.by)}, <cite>${esc(s.title)}</cite>`;
    if (!numbers.length) return `<a href="${esc(s.url)}">${name}</a>, chapter “${esc(s.chapter)}”`;
    return `${name}${s.note ? ` (${esc(s.note)})` : ''}, ${numbers.length > 1 ? 'pages' : 'page'} ${numbers.map((n) => (pageLinks ? `<a href="${esc(s.url)}#page=${n}">${n}</a>` : n)).join(', ')}`;
  });
}
/** The books behind one sentence, in one line. */
export const sourceLine = (from) => books([{ from }], true).join('; ');
const bookList = (points, cls, pageLinks = true) => `<ul class="${cls}">${books(points, pageLinks).map((b) => `<li>${b}</li>`).join('')}</ul>`;

/** “Movements 2 and 8 (kick)”, each number a link. */
function poseLinks(poses, href, labels) {
  const links = poses.map((n, i) => { const label = labels[n - 1]; return i ? `<a href="${href(n)}" aria-label="${label}">${label.replace(/^Movements? /, '')}</a>` : `<a href="${href(n)}">${poses.length > 1 ? label.replace(/^Movement /, 'Movements ') : label}</a>`; });
  return `<strong>${links.length > 1 ? `${links.slice(0, -1).join(', ')} and ${links.at(-1)}` : links[0]}:</strong> `;
}
/** Where the point about a pose stands in its lesson: “judged-7”, by the first pose that it names. A pose with more than one point leads to the first. */
export const judgedPlace = (points, pose) => { const point = points.find((p) => p.poses?.includes(pose)); return point && `judged-${point.poses[0]}`; };
/** `places`: each point can be linked to. (Two points that begin with the same pose stand one below the other: the link leads to the first.) */
const pointList = (points, cls, href, places, labels) => `<ul class="${cls}">\n${points.map((p, i) => `<li${places && p.poses && points.findIndex((q) => q.poses?.[0] === p.poses[0]) === i ? ` id="judged-${p.poses[0]}"` : ''}>${p.poses ? poseLinks(p.poses, href, labels) : ''}${esc(p.do)}${p.miss ? ` <span class="judged-miss"><b>Mistake:</b> ${esc(p.miss)}</span>` : ''}</li>`).join('\n')}\n</ul>`;

/* Whose rules, and that they are not everybody's. A belt test is not a tournament, and a reader who has one soon must see that here. */
const WHO = {
  wt: (form, points) => (data.forms[form.id].general
    ? `These points are from ${whose(points)}. Neither has a page for this form, so we took the points from the general pages.`
    : `These points are from ${whose(points)}.`),
  itf: (form, points) => `These points are for every ITF pattern. They are from the tournament rules of two organizations: ${whose(points)}.`,
  ata: (form, points) => `These points are for every ATA form. They are from ${whose(points)}.`,
};
const LIMITS = 'The words are ours. Another organization or your school may look at other things. A belt test is not a tournament: ask your instructor what counts there.';
const MORE = { wt: ['ft-judged-wt', 'What judges look at in every World Taekwondo form'], itf: ['ft-judged-itf', 'How ITF patterns are judged'], ata: ['ft-judged-ata', 'How forms are judged at ATA events'] };

function body(form, cls, href, pageLinks) {
  const points = judgedPoints(form), [id, more] = MORE[form.category], labels = lessonPoses(form).map(({ pose }) => officialLabel(pose) || 'Ready position');
  return `<p>${WHO[form.category](form, points)} ${LIMITS}</p>
${pointList(points, `${cls}-points`, href, pageLinks !== false, labels)}
<p class="${cls}-more"><a href="${GUIDE}#${id}">${more}</a></p>
<p class="${cls}-from">Where this is written:</p>
${bookList(points, `${cls}-books`, pageLinks)}`;
}

/** In the lesson: one closed line. A pose link loads the lesson at that pose, as the others on the page do. */
export const renderLessonJudged = (form) => `<details class="lesson-judged" id="judged"><summary><h2>${JUDGED_TITLE}</h2></summary>
<div class="judged-body">
${body(form, 'judged', (n) => `/${form.lessonUrl}?pose=${n}#player`)}
</div></details>`;

/** In the text version the poses are on the same page. */
export const renderCompanionJudged = (form) => `<section class="cp-judged" id="judged" aria-labelledby="cp-judged-title">
<h2 id="cp-judged-title">${JUDGED_TITLE}</h2>
${body(form, 'judged', (n) => `#pose-${n}`, false)}
</section>`;

/** In the first-tournament guide: what counts in every form, and the way to each form's own points. */
export function renderGuideJudged(forms) {
  const lessons = (style) => forms.filter((f) => f.category === style).map((f) => `<li><a href="/${f.lessonUrl}#judged">${esc(numberName(f.id) || f.name)}</a></li>`).join('');
  const { wt, itf } = data.common;
  return `<section class="ft-judge" data-org="usatkd aau atu" aria-labelledby="ft-judged-wt">
<h3 id="ft-judged-wt">In every World Taekwondo form</h3>
<p>These points are from ${whose(wt)}. The words are ours. Your event may have rules of its own: see the parts above.</p>
<details class="ft-fold"><summary>What judges look at in every form</summary>
${pointList(wt, 'ft-list')}
<p>World Taekwondo takes off 0.1 for a small mistake, 0.3 for a big one and 0.6 for a new start.</p>
<p class="ft-ref">Where this is written:</p>
${bookList(wt, 'ft-list ft-ref')}
</details>
<p>Each lesson has the points of its own form:</p>
<ul class="ft-chips ft-judged-forms">${lessons('wt')}</ul>
</section>

<section class="ft-judge" data-chosen="all" aria-labelledby="ft-judged-itf">
<h3 id="ft-judged-itf">At ITF events</h3>
<p>There is more than one ITF, and each has its own rules. These points are from the tournament rules of two of them: ${whose(itf)}. The words are ours. Ask the organizer whose rules your event uses.</p>
<details class="ft-fold"><summary>What judges look at in ITF patterns</summary>
${pointList(itf, 'ft-list')}
<p class="ft-ref">Where this is written:</p>
${bookList(itf, 'ft-list ft-ref')}
</details>
<ul class="ft-chips ft-judged-forms">${lessons('itf')}</ul>
</section>`;
}
