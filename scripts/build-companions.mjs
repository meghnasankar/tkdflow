/* Lists carry role="list" because list-style:none can drop list semantics in
   some browser and screen-reader combinations; numbering stays in the text.
   Builds the read-and-print lesson companions from the real lesson sources:
   - /companions/<lesson>.html for each of the lessons in data/forms.json
   - the lesson list in /companions.html, and above it what to know for each belt without a lesson
   - /assets/qr/<lesson>.svg, the lesson's address as a code to scan on the printed sheets
   Rows use exactly what each lesson already shows or speaks: the study pose
   names (Taegeuk Il Jang's hand-authored POSES; createFormMotion() POSES for
   the others), officialLabel() movement labels, kihap marks, the narration cue's
   turn and its text verbatim. Reference editions and links are copied from
   the lesson data (Taegeuk Il Jang: from its own page). The Korean names are
   those of the lesson (js/lib/move-names.js). Nothing is invented,
   and no source document's content is reproduced. The picture of each pose is
   drawn by scripts/build-pose-pictures.mjs from the same pose.

   Only the regions between <!-- companion --> markers (and the index's
   <!-- companion-index --> and <!-- companion-belts --> markers) are generated; a missing page is created
   with the shared layout markers, which scripts/sync-layout.mjs then fills.

   Usage: node scripts/build-companions.mjs           write pages
          node scripts/build-companions.mjs --check   fail if any page is stale */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createFormMotion } from '../js/animation/form-motion.js';
import { POSES as TAEGEUK_1 } from '../js/lessons/taegeuk-1-data.js';
import * as TAEGEUK_1_MOTION from '../js/animation/taegeuk-1-motion.js';
import { partsOf, partQuery } from '../js/lib/form-parts.js';
import { titleOf } from '../js/lib/form-name.js';
import { officialLabel, shortLabel } from '../js/lib/place-words.js';
import { floorPlan } from '../js/lib/floor-plan.js';
import { floorMap, drawing } from '../js/lib/floor-map.js';
import { FLOOR_WORDS, readMap, BOOKS } from '../js/lib/floor-words.js';
import { ORGS } from '../js/lib/catalog.js';
import { LOOK, pictureFile } from './pose-picture-look.mjs';
import { beltInFull, beltLine, aboutName, nameSources, nameTitle, signOf, floorLine, lineSign, seriesWord, moveNames, namesNote, glossaryTerm, sheetNote } from './form-notes.mjs';
import { beltList, elsewhere } from './build-belts.mjs';
import { newIn, newsLine } from './form-news.mjs';
import { withNames, nameLine } from '../js/lib/move-names.js';
import { qrCode, qrPath } from '../js/lib/qr.js';
import { createBeltStore } from '../js/lib/my-belt.js';
import { otherForm } from '../js/lib/belt-choice.js';
import { renderCompanionJudged } from './form-judging.mjs';

const ROOT = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
export const INDEX = 'companions.html';
export const pageFile = (id) => `companions/${id}.html`;
const STYLE = Object.fromEntries(ORGS.filter((o) => o.id !== 'all').map((o) => [o.id, o.label]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Said once on a page, where the word comes first. */
export const KIHAP = '(a short shout)';
/** The first pose that is one of the pictures of its movement, rather “8 (kick)” than “2 (kick 1 of 2)”; undefined in a form with one picture for each movement. */
const partOf = (rows) => rows.find(({ no }) => /\([^\d]+\)/.test(no)) || rows.find(({ no }) => no.includes('('));
/** What “(kick)” means. */
export const partNote = (rows) => { const row = partOf(rows); return row ? `A movement can have more than one picture: “${row.label}” says which one it is.` : ''; };
const NOTE_SIDES = 'Left and right are the performer’s own.';
const NOTE_LINK = 'Each number links to the lesson, paused at that movement.';   // hidden while "Test yourself" is on, because then it is not so
export const VOICE = 'Instructions are the text of the lesson’s spoken guidance.';

/* Above the poses and, on paper, above the chart. */
export const PICTURE_NOTE = 'Each picture shows the end of a move, seen from a side that shows it well. The arrow is the way your stance faces: ↑ is the way you face at the start, and ← is to your left.';
/* In most side kicks the hips are turned away from the arrow, by 85°: the numbers of the movements where that is so, one for each kick. */
const sideways = (plans, poses) => plans.flatMap(({ after }, i) => (Math.cos((after.yaw - after.facing) * Math.PI / 180) < 0.25 ? poses[i].official : []));
/** The note above the pictures; it names the movements in which the arrow is not the way the body faces. */
export const pictureNote = (kicks, moves = [...new Set(kicks)]) => PICTURE_NOTE + (kicks.length
  ? ` In the side kick${kicks.length > 1 ? 's' : ''} (movement${moves.length > 1 ? 's' : ''} ${moves.join(', ').replace(/, (\d+)$/, ' and $1')}) the body is turned away: there the arrow is the way the kick goes.` : '');
/* Only on paper, when the browser's own print command came before the pictures (js/lib/print-chart.js). */
const LACKS = 'Not all pictures were loaded, so here are only the words. For the sheet with pictures, press the button “Print this sheet” on the page. It gets the pictures first.';
/** The bold number before each name on paper: the movement’s number, as on every other sheet of the form. */
/** “8 (kick)” with the word by itself: the list of the names leaves it out, because the name beside it says it. */
const numberMarkup = (no) => esc(no).replace(/ \([^)]*\)$/, '<span class="cp-no-word">$&</span>');
const paperNumber = (label) => ({ 'Ready position': 'Start', Return: 'End' })[label] || shortLabel(label);
/** What stands above the pictures on paper instead of the notes of the page: in few words, because the code to scan takes room beside it. */
function paperNotes(rows, kicks) {
  return {
    all: `The bold number is the number of the movement.${partOf(rows) ? ' A movement with more than one technique has its number more than once.' : ''} Left and right are the performer’s own.`,
    pictures: `Each picture shows the end of a move. The arrow is the way your stance faces: ↑ as at the start, ← to your left.${kicks.length ? ' In most side kicks the arrow is the way the kick goes.' : ''}`,
  };
}
/** Above the names on paper: why some of the Korean ones are missing, or say less than the English one beside them. */
export function gapsNote({ category, rows }) {
  if (category === 'ata') return '';   // a note of its own says that there are none
  const without = rows.some((r) => !r.names.length), noLetters = rows.some((r) => r.names.length && !r.names.some(({ lang }) => lang));
  const kickOnly = rows.filter((r) => / \+ /.test(r.name) && / kick /.test(r.name) && r.names.length && !/ · /.test(r.names.map(({ text }) => text).join('')));
  const words = [...new Set(kickOnly.map((r) => r.name.replace(/\b(?:Left|Right) /g, '').toLowerCase()))], numbers = kickOnly.map((r) => r.no.replace(/ \(.*$/, ''));
  return [
    without && noLetters ? 'Where a Korean name or its Korean letters are missing, we have no source for them.' : without ? 'Where the Korean name is missing, our sources have none that is certain.' : noLetters && 'Where the Korean letters are missing, we have no source for them.',
    kickOnly.length && `Movement${numbers.length > 1 ? 's' : ''} ${numbers.join(' and ')}, ${words.join(' and ')}: the Korean name is that of the kick alone.`,
  ].filter(Boolean).join(' ');
}
/** The way the stance faces after a pose, as on the floor pattern: the top is the way faced at the start. */
export const wayArrow = (facing) => ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][((Math.round(facing / 45) % 8) + 8) % 8];

/** The turn wording the lesson's pose counter uses. */
export const turnText = (turn) => (turn ? `Turn ${turn.side} ${turn.degrees}°` : '');

/** The number of movements that the lesson page states. */
export const lessonCount = (form) => ({ term: 'movements', value: form.moves });
export const countPhrase = ({ term, value }) => `${value} ${term}`;

/** The line above the sources names the text that the lesson follows. Where the first source has the same words, it would only stand there twice. */
const sameText = ({ label, sources: [first] }) => label.match(/[\p{L}\d]{4,}/gu).every((word) => first.title.includes(word));

/** Reference edition and links of a lesson. Taegeuk 1 has no file in data/lessons, so its own stand in layout/pages.json. */
export function lessonReferences(form) {
  if (form.id === 'taegeuk-1') {
    const { label, url, title } = JSON.parse(read('layout/pages.json')).pages.find((p) => p.file === form.lessonUrl).reference;
    return { label, sources: [{ url, title }] };
  }
  const data = JSON.parse(read(`data/lessons/${form.id}.json`));
  return { label: data.referenceLabel, sources: data.sources.map((s) => ({ url: s.url, title: s.title, pdfPages: s.pdfPages || null })) };
}

/** The poses of a lesson, and where the figure stands after each of them. */
export function lessonMotion(form) {
  const motion = form.id === 'taegeuk-1' ? { POSES: TAEGEUK_1, ...TAEGEUK_1_MOTION } : createFormMotion(JSON.parse(read(`data/lessons/${form.id}.json`)));
  return { poses: withNames(motion.POSES, moveNames(form), form.id), plans: motion.referencePlans };
}

const svg = (node) => (typeof node === 'string' ? esc(node) : `<${node[0]} ${Object.entries(node[1]).map(([k, v]) => `${k}="${v}"`).join(' ')}>${node[2].map(svg).join('')}</${node[0]}>`);
/** The floor pattern: the same drawing as in the lesson (js/lib/floor-view.js), written into the page so that it needs no script and can be printed. */
function renderFloor({ floor, name, id, category }) {
  const { layers, words, numbers } = drawing(floor), [books, url, title] = BOOKS[category];
  return `<section class="cp-floor" aria-labelledby="cp-floor-title">
<h2 id="cp-floor-title">Floor pattern</h2>
<svg class="floor-map" viewBox="${floor.viewBox}" role="img" aria-label="Floor pattern of ${esc(name)}" aria-describedby="cp-floor-walk">
${[...layers, ...words].map(svg).join('\n')}
${numbers.map(svg).join('')}
</svg>
<div class="cp-floor-words">
<p id="cp-floor-walk">${esc(FLOOR_WORDS[id])}</p>
<p>${esc(readMap(floor))}</p>
<p>${esc(books)} Example: <a href="${esc(url)}" rel="noopener">${esc(title)}</a> (PDF).</p>
</div>
</section>`;
}

/* "Test yourself" (js/lib/test-yourself.js): written into the page but hidden, so without JavaScript the page only shows the text,
   and the lesson's link to #test leads to the first pose. */
const testHead = (id) => `<div class="cp-poses-head" id="test"><h2 id="cp-poses-title">Movements</h2> <button type="button" class="btn btn-secondary" data-test-yourself="${id}" hidden>Test yourself</button></div>
<div class="cp-test" id="cp-test" hidden>
<p>Say or do the next move. Then tap its line to see it. Need a hint? “Picture” shows the next one without its words.</p>
<fieldset><legend>What to hide</legend>
<label for="cp-hide-all"><input type="radio" id="cp-hide-all" name="cp-hide" value="all" checked> Everything: picture, name, instruction, turn and kihap</label>
<label for="cp-hide-words"><input type="radio" id="cp-hide-words" name="cp-hide" value="words"> All the words: only the picture stays</label>
<label for="cp-hide-names"><input type="radio" id="cp-hide-names" name="cp-hide" value="names"> Only the names: the instruction stays, and it tells a part of the answer</label></fieldset>
<p class="cp-test-print"><button type="button" class="btn btn-secondary" data-print hidden>Print the test sheet</button> <span>While the test is on, the page prints as a sheet to fill in, for one learner or a class: an empty line for each picture. The sheet itself has no pictures.</span></p>
<p class="cp-test-plan">Is a belt test coming up? <a href="/belt-test.html?form=${id}#bt-plan">Open the checklist for this form</a></p>
<p class="cp-test-plan">With answers to choose from: <a href="/next-move.html?form=${id}">What comes next?</a></p>
</div>
<p class="cp-sheet cp-sheet-who"><span>Name</span> <span>Date</span></p>
<p class="cp-sheet">Write down each move. Then check it with the lesson.</p>
<p class="sr-only" id="cp-status" role="status"></p>`;
const TEST_END = `<div class="cp-bar" id="cp-bar" hidden><button type="button" class="btn btn-primary" id="cp-next">Begin</button> <button type="button" class="btn btn-secondary" id="cp-hint" aria-pressed="false">Picture</button> <button type="button" class="btn btn-secondary" id="cp-to-list" disabled>Not sure: 0</button></div>
<section class="cp-result" id="cp-result" aria-labelledby="cp-result-title" hidden>
<h2 id="cp-result-title" tabindex="-1">What you marked “Not sure”</h2>
<p id="cp-result-text"></p>
<ul class="cp-index" id="cp-unsure" role="list"></ul>
<p class="cp-result-actions"><button type="button" class="btn btn-primary" id="cp-again">Go through only these</button> <button type="button" class="btn btn-secondary" id="cp-restart">Hide all again</button> <button type="button" class="btn btn-secondary" id="cp-stop">Stop the test</button> <button type="button" class="btn btn-secondary" id="cp-clear">Clear the marks</button></p>
</section>`;

/** The words of the glossary that name whole techniques of this form, as the form spells them: [name, id of the word]. */
const GLOSSARY = JSON.parse(read('data/glossary.json')).terms;
export function glossaryWords(form, poses) {
  const itf = form.category === 'itf', found = new Map();
  for (const { korean, roman } of poses) for (const [i, part] of roman.split(' · ').entries()) {
    const name = part.replace(/^(?:Wen|Oreun)-/, ''), hangul = (korean.split(' · ')[i] ?? '').replace(/^(?:왼|오른) /, '');
    // An ITF name says stance (“Gunnun So”), tool and height too. The technique is its end: the longest word that the glossary has.
    const terms = itf
      ? [GLOSSARY.find((t) => t.org === 'itf' && t.term === `${part.split(' So ')[0]} Sogi`), glossaryTerm('itf', '', part)]
      : [glossaryTerm('wt', hangul)];
    for (const term of terms) if (term && !found.has(term.id)) found.set(term.id, itf ? term.term : name[0].toUpperCase() + name.slice(1));
  }
  return [...found].map(([id, name]) => [name, id]);
}

/** The address of a lesson as a code to scan, for its printed sheets. A file of its own: written into the page it would be 4 KB that only paper needs.
 *  The empty edge of four squares is there at the left and below. Above and at the right it is the margin of the paper (css/companion.css). */
export const lessonAddress = (form) => `https://tkdflow.com/${form.lessonUrl}`;
export const codeFile = (id) => `assets/qr/${id}.svg`;
export function renderCode(form) {
  const { size, path } = qrPath(qrCode(lessonAddress(form)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 4 ${size - 4} ${size - 4}" shape-rendering="crispEdges"><path d="${path}"/></svg>\n`;
}

/** One lesson's companion as plain data (used by the renderer and the tests). */
export function companion(form) {
  const { poses, plans } = lessonMotion(form);
  const cues = JSON.parse(read(`data/narration/${form.id}.json`)).cues;
  if (cues.length !== poses.length) throw new Error(`${form.id}: ${cues.length} cues for ${poses.length} poses`);
  const parts = partsOf(form.id, poses);
  const label = (pose, i) => officialLabel(pose) || (i === 0 ? 'Ready position' : i === poses.length - 1 ? 'Return' : '');
  return {
    id: form.id, name: titleOf(form), korean: form.koreanName, category: form.category, floor: floorMap(floorPlan({ poses, plans })), style: STYLE[form.category], lessonUrl: `/${form.lessonUrl}`,
    count: lessonCount(form), references: lessonReferences(form),
    belt: beltLine(form).join(': '), about: aboutName(form), nameSources: nameSources(form), nameTitle: nameTitle(form), sign: signOf(form), line: floorLine(form), word: seriesWord(form), news: newsLine(form), sideways: sideways(plans, poses), judged: renderCompanionJudged(form),
    namesNote: namesNote(form), sheetNote: sheetNote(form), words: glossaryWords(form, poses),
    rows: poses.map((pose, i) => ({
      n: i + 1, part: parts.find((part) => part.poses[0] === i) || null, segment: pose.segment || 0, name: pose.name, also: pose.also || '', kick: Boolean(plans[i].kick), names: nameLine(pose),
      label: label(pose, i), no: paperNumber(label(pose, i)),
      turn: turnText(cues[i].turn), kihap: !!pose.kihap, say: cues[i].text,
      picture: `/${pictureFile(form.id, i + 1)}`, way: wayArrow(plans[i].after.facing),
    })),
  };
}

export const lessons = () => JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl);

/* The words beside the picture say all that it shows, so a screen reader passes over it. \uFE0E: an iPhone draws some of these arrows as blue pictures. */
const figure = ({ picture, way }) => `<p class="cp-fig" aria-hidden="true"><img src="${picture}" width="${LOOK.width}" height="${LOOK.height}" loading="lazy" alt=""><span>${way}\uFE0E</span></p>`;
/** Above the first pose of a part (js/lib/form-parts.js): its name, and the way to the lesson that repeats it. Where a segment of ATA's sheet begins,
 *  the same line says it, so that a pose never has two. On the chart it stands on the picture: in a kick with the left leg she stands at the left
 *  there, so the words go to the right of her head. */
const partLine = (c, { part, segment, kick, name }) => (part || segment ? `<p class="cp-part${kick && name.startsWith('Left ') ? ' is-right' : ''}">${[
  part && `<a href="${c.lessonUrl}${partQuery(part)}#player">Part ${part.n}</a><span class="cp-part-moves">: ${part.words}</span>`,
  segment && `<span class="cp-segment">Segment ${segment}</span>`].filter(Boolean).join('<span class="cp-part-dot"> · </span>')}</p>` : '');
const pages = (s) => (s.pdfPages ? ` (PDF pages ${s.pdfPages[0]}–${s.pdfPages.at(-1)})` : '');

/** Where the Korean names are from. An ATA form has none: the note above its poses says so, because a part of its own would be one more sheet of paper. */
const renderNames = ({ namesNote: { text, sources }, words }) => `<section class="cp-sources" aria-labelledby="cp-names-title">
<h2 id="cp-names-title">Korean names of the movements</h2>
<p>${esc(text)}</p>
${sources.length ? `<ul>\n${sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a></li>`).join('\n')}\n</ul>\n` : ''}${words.length ? `<p class="cp-words">In the glossary: ${words.map(([name, id]) => `<a href="/glossary.html#${id}">${esc(name)}</a>`).join(', ')}</p>\n` : ''}</section>
`;

/** Two places of a movement with the same name, one after the other (“Right side kick”, low and then high): the sheets that leave out “kick 1 of 2” say “1 of 2” behind the name. */
const sameNames = (rows, { no, name }) => rows.filter((r) => r.name === name && r.no.replace(/ \(.*$/, '') === no.replace(/ \(.*$/, ''));
const countOf = (rows, r, same = sameNames(rows, r)) => (same.length > 1 ? ` data-count="${same.indexOf(r) + 1} of ${same.length}"` : '');

export function renderCompanion(c) {
  const firstKihap = c.rows.find((r) => r.kihap);
  const rows = c.rows.map((r) => `<li id="pose-${r.n}">${partLine(c, r)}${figure(r)}<p class="cp-head"><b class="cp-no">${numberMarkup(r.no)}</b> <a href="${c.lessonUrl}?pose=${r.n}#player">${esc(r.label)}</a> <span class="cp-name"${countOf(c.rows, r)}>${esc(r.name)}</span>${r.also ? ` <span class="cp-also">(${esc(r.also)})</span>` : ''}`
    + (r.names.length ? ` <span class="cp-ko">${r.names.map(({ text, lang, own }) => (lang ? `<span lang="${lang}">${esc(text)}</span>` : own ? `<b class="cp-own">${esc(text)}</b>` : esc(text))).join('')}</span>` : '') + '</p>'
    + [[r.turn && `<span class="cp-turn">${esc(r.turn)}</span>`, r.kihap && '<span class="cp-kihap">Kihap</span>', r === firstKihap && `<span class="cp-meaning">${KIHAP}</span>`].filter(Boolean).join(' ')].map((meta) => (meta ? `<p class="cp-meta">${meta}</p>` : '')).join('')
    + `<p class="cp-say">${esc(r.say)}</p></li>`).join('\n');
  // With these a form or two would need one sheet of paper more. The ITF patterns had the text about the name before, and have the room for it.
  const screen = c.category === 'itf' ? '' : ' cp-screen';
  // The Danish book is a reference for the movements too: it stands in one list only.
  const nameList = c.nameSources.filter((s) => !c.references.sources.some(({ url }) => url === s.url));
  const paper = paperNotes(c.rows, c.sideways), gaps = gapsNote(c);
  const sources = c.references.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>${pages(s)}</li>`).join('\n');
  return `<div class="page-hero cp-hero prints-chart" id="large"><div class="container" id="names">
<p class="section-label on-dark">Read or print</p>
<h1>${esc(c.name)} <span class="kr-title" lang="ko">${esc(c.korean)}</span></h1>
<p class="cp-meta-line">${esc(c.style)} · ${countPhrase(c.count)} in ${c.rows.length} pictures</p>
<p class="cp-meta-line">${esc(c.belt)}. Schools differ.</p>
<fieldset class="cp-paper" id="cp-paper" hidden><legend>On paper</legend>
<label for="cp-paper-pictures"><input type="radio" id="cp-paper-pictures" name="cp-paper" value="pictures" checked> With pictures</label>
<label for="cp-paper-large"><input type="radio" id="cp-paper-large" name="cp-paper" value="large"> Large print, with pictures</label>
<label for="cp-paper-large-words"><input type="radio" id="cp-paper-large-words" name="cp-paper" value="large-words"> Large print, words only</label>
<label for="cp-paper-words"><input type="radio" id="cp-paper-words" name="cp-paper" value="words"> Words only</label>
<label for="cp-paper-names"><input type="radio" id="cp-paper-names" name="cp-paper" value="names"> Names only</label>
<span class="cp-paper-help">The sheets with “words only” have the instruction for each movement. For a sheet to fill in, press “Test yourself” below.</span></fieldset>
<p class="cp-actions"><a class="btn btn-secondary btn-sm" href="${c.lessonUrl}">Open the full lesson</a> <a class="btn btn-secondary btn-sm" href="/lesson-faq.html?lesson=${c.id}">Lesson answers</a> <a class="btn btn-secondary btn-sm" href="/companions.html">All sheets</a> <button type="button" class="btn btn-primary btn-sm" data-print hidden>Print this sheet</button></p>
</div></div>
<div class="container cp-main prints-chart">
<img class="cp-code" src="/${codeFile(c.id)}" width="33" height="33" alt="">
<p class="cp-note cp-page-note">${partNote(c.rows) && `<span class="cp-note-counts">${esc(partNote(c.rows))}</span> `}${esc(NOTE_SIDES)} <span id="cp-note-link">${esc(NOTE_LINK)}</span></p>
<p class="cp-note cp-paper-note">${esc(paper.all)} <span class="cp-paper-pictures">${esc(paper.pictures)}</span>${gaps && `<span class="cp-paper-gaps">${esc(gaps)}</span>`}</p>
<p class="cp-print-url">Lesson: https://tkdflow.com${c.lessonUrl}</p>
<p class="cp-lacks">${esc(LACKS)}</p>
<p class="cp-about${screen}">${[esc(c.about), c.word && esc(`${c.word.term} ${c.word.text}`), c.sign && `Sign: ${esc(c.sign)}.`, c.line && `Line on the floor: ${lineSign(c.line)}, ${esc(c.line.text)}`].filter(Boolean).join(' ')}</p>
<p class="cp-news">${esc(c.news)}</p>
<p class="cp-to-poses"><a href="#cp-poses-title">Go to the movements</a></p>
${renderFloor(c)}
${testHead(c.id)}
${c.sheetNote ? `<p class="cp-note cp-sheet-note">${esc(c.sheetNote.names)} <span class="cp-sheet-more">${esc(`${c.sheetNote.more} ${c.namesNote.text}`)}</span></p>\n` : ''}<p class="cp-note cp-fig-note">${esc(pictureNote(c.sideways))}</p>
<ol class="cp-poses" role="list" aria-labelledby="cp-poses-title">
${rows}
</ol>
${TEST_END}
${c.judged}
<section class="cp-sources${screen}" aria-labelledby="cp-name-title">
<h2 id="cp-name-title">${c.nameTitle}</h2>
<ul>
${nameList.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a></li>`).join('\n')}
</ul>
</section>
<section class="cp-sources" aria-labelledby="cp-sources-title">
<h2 id="cp-sources-title">Sources</h2>
${sameText(c.references) ? '' : `<p>${esc(c.references.label)}:</p>\n`}<ul>
${sources}
</ul>
<p>${esc(VOICE)}</p>
</section>
${c.sheetNote ? '' : renderNames(c)}</div>`;
}

export function renderIndexList(list) {
  return ['wt', 'itf', 'ata'].map((style) => {
    const items = list.filter((c) => c.category === style).map((f) => {
      const c = companion(f), page = `/${pageFile(c.id)}`;
      return `<li><a href="${page}">${esc(c.name)}</a> <span lang="ko">${esc(c.korean)}</span> <span class="cp-index-belt">${beltInFull(f)}</span> <span class="cp-index-meta">${countPhrase(c.count)} · <a href="${c.lessonUrl}">lesson</a> · <a href="${page}#large">large print</a> · <a href="${page}#names">names only</a></span></li>`;
    }).join('\n');
    return `<section class="cp-index-group" aria-labelledby="cp-${style}"><h2 id="cp-${style}">${esc(STYLE[style])}</h2>\n<ul class="cp-index" role="list">\n${items}\n</ul></section>`;
  }).join('\n');
}
/** What js/pages/companions.js shows for a belt whose own form has no lesson, so no sheets: where the organization has something about it, and the form
    with sheets that stands next to it, by the rule of js/lib/my-belt.js, so that every page says the same. */
export function renderBeltNotes(list) {
  const data = JSON.parse(read('data/belts.json')), records = data.styles.flatMap(({ belts }) => belts), all = beltList(data);
  return all.flatMap((belt, i) => {
    if (belt.forms.length) return [];
    const { begin } = createBeltStore(() => ({ getItem: () => JSON.stringify({ belt: belt.id }) })).read(), next = all.findIndex(({ forms }) => forms.includes(begin)) > i;
    const sheets = `<a href="/${pageFile(begin)}">${esc(titleOf(list.find((f) => f.id === begin)))}</a>`;
    let words = `${esc(records[i].text)}.`;
    if (belt.later.length) {
      const [none] = otherForm({ ...belt, begin }).split('. '), { url, title, has } = elsewhere(belt.org, belt.later[0], data);
      words = `${esc(none)}. <a href="${esc(url)}">${esc(title)}</a> ${esc(belt.later.length > 1 ? has.replace('its name', 'their names') : has)}`;
    }
    return `<p data-belt="${belt.id}" hidden>${words} ${next ? `${sheets} comes with the next belt.` : `The last form with sheets here is ${sheets}.`}</p>`;
  }).join('\n');
}

const skeleton = (marker) => `<!DOCTYPE html>
<html lang="en-US"><head>
<!-- layout:head -->
<!-- /layout:head -->
<link rel="stylesheet" href="/css/companion.css">
<script type="module" src="/js/pages/companion.js"></script>
</head><body data-page="forms" data-paper="own">
<!-- layout:header -->
<!-- /layout:header -->
<main id="main" tabindex="-1">
<!-- ${marker} -->
<!-- /${marker} -->
</main>
<!-- layout:footer -->
<!-- /layout:footer -->
</body>
</html>
`;
function fill(html, marker, content, file) {
  const re = new RegExp(`(<!-- ${marker} -->)[\\s\\S]*?(<!-- /${marker} -->)`);
  if (!re.test(html)) throw new Error(`${file}: missing <!-- ${marker} --> markers`);
  return html.replace(re, (m, open, close) => `${open}\n${content}\n${close}`);
}

export const PLACES = 'js/lib/form-places.js';
/** What every pose is called, for the pages that know a place only by the number of its pose (js/lib/saved-place.js). */
export function renderPlaces(list) {
  const places = (f) => companion(f).rows.map(({ label }) => (label.startsWith('Movement') ? shortLabel(label) : '')).join('|');
  return `/* Generated by scripts/build-companions.mjs from the lessons (run: npm run sync). Do not edit.
   For each pose of a lesson the number of its movement, and which picture of it the pose is. The ready position and the return to it have none. */\nexport const PLACES = Object.freeze({\n${
    list.map((f) => `  '${f.id}': '${places(f)}',`).join('\n')}\n});\n`;
}

export const FACTS = 'data/form-facts.json';
/** Small public facts for the comparison page, from the same lesson data the
 *  companions use: study poses, the number of movements each lesson states, and the names of what is new in the form. */
export function renderFacts(list) {
  const forms = Object.fromEntries(list.map((f) => { const c = companion(f); return [f.id, { studyPoses: c.rows.length, referenceCounts: c.count.value, news: newIn(f).map((item) => item.name) }]; }));
  return JSON.stringify({ version: 1, forms }, null, 1) + '\n';
}

/** Every file this generator owns, with its expected content. */
export function outputs() {
  const list = lessons();
  const current = (file, marker) => (existsSync(new URL(file, ROOT)) ? read(file) : skeleton(marker));
  return [
    ...list.map((f) => [pageFile(f.id), fill(current(pageFile(f.id), 'companion'), 'companion', renderCompanion(companion(f)), pageFile(f.id))]),
    ...list.map((f) => [codeFile(f.id), renderCode(f)]),
    [INDEX, fill(fill(read(INDEX), 'companion-index', renderIndexList(list), INDEX), 'companion-belts', renderBeltNotes(list), INDEX)],
    [FACTS, renderFacts(list)],
    [PLACES, renderPlaces(list)],
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'), stale = [];
  for (const [file, content] of outputs()) {
    const url = new URL(file, ROOT), now = existsSync(url) ? readFileSync(url, 'utf8') : null;
    if (now === content) continue;
    stale.push(file);
    if (!check) { mkdirSync(new URL('.', url), { recursive: true }); writeFileSync(url, content); }
  }
  if (check && stale.length) { console.error(`Companions out of date: ${stale.join(', ')} (run: npm run sync)`); process.exit(1); }
  console.log(check ? 'Companions are in sync.' : stale.length ? `Updated: ${stale.join(', ')}` : 'Nothing to update.');
}
