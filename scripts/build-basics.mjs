/* Builds the pages that show one basic technique step by step (techniques/*.html) from layout/basics.json, their entries in layout/pages.json
   and the overview of them in techniques.html. The poses under “Where it comes in the WT forms” are read from the lessons.

   A technique has a page only if its figure does what the official texts say: docs/basic-techniques.md says how to add one.

   Only the regions between the <!-- basic --> markers (techniques.html: <!-- basics -->) are made here. Head, header and footer are filled in by
   scripts/sync-layout.mjs, which has to run after this script (npm run sync does). The still pictures are taken by scripts/render-basic-stills.mjs.

   Usage: node scripts/build-basics.mjs           write the files
          node scripts/build-basics.mjs --check   fail if one is stale, missing or left over */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildTechniqueIndex } from './build-technique-index.mjs';
import { createFormMotion } from '../js/animation/form-motion.js';
import * as taegeuk1 from '../js/animation/taegeuk-1-motion.js';
import { withArticle } from '../js/lib/move-quiz.js';
import { titleOf } from '../js/lib/form-name.js';
import { placeText } from '../js/lib/saved-place.js';
import { DATA as PAIRS, mistakes, twoPictures } from './mistake-pairs.mjs';
import { chosen, fromAddress, movesFor } from '../js/lib/drill.js';

const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const DATA = 'layout/basics.json', PAGES = 'layout/pages.json', LIST = 'techniques.html', QUIZ = 'move-quiz.html';
export const pageFile = (technique) => `techniques/${technique.slug}.html`;
export const stillFile = (technique) => `assets/techniques/${technique.slug}.webp`;
export const basics = () => JSON.parse(read(DATA));
/** A technique that no lesson has: its figure has a movement of its own (js/animation/sparring-kicks.js), and nothing leads into a lesson. */
export const isOwn = (technique) => Boolean(technique.figure.move);

/* ── where it comes ── */

/** The movement of a lesson: its plans, its pose at any time. */
export const motionOf = (form) => (form === 'taegeuk-1' ? taegeuk1 : createFormMotion(JSON.parse(read(`data/lessons/${form}.json`))));
let standing = null;
/** The poses of the WT lessons that end in each stance: stance → form → numbers. Not the ready poses at both ends, and not a kick: it ends on one leg. */
function stances(forms) {
  if (standing) return standing;
  standing = new Map();
  for (const { id } of forms) motionOf(id).referencePlans.forEach((plan, i, all) => {
    if (!i || i === all.length - 1 || plan.kick) return;
    const byForm = standing.get(plan.after.stance) || standing.set(plan.after.stance, new Map()).get(plan.after.stance);
    byForm.set(id, [...(byForm.get(id) || []), i + 1]);
  });
  return standing;
}
/** The lessons with this technique: [{ form, poses }]. Only Kukkiwon's forms: the names and the steps are theirs. */
export function posesOf(technique, index = buildTechniqueIndex()) {
  const forms = index.forms.filter((f) => f.style === 'wt'), group = index.groups.find((g) => g.key === technique.technique);
  const found = technique.stance ? stances(forms).get(technique.stance) : new Map((group?.forms || []).map((f) => [f.id, f.rows.map((r) => r.n)]));
  return forms.map((form) => ({ form, poses: (found?.get(form.id) || []).filter((n) => !technique.except?.[form.id]?.includes(n) && (!technique.only || technique.only[form.id]?.includes(n))) })).filter((f) => f.poses.length);
}

const DAN = { koryo: '1st', keumgang: '2nd', taebaek: '3rd', pyongwon: '4th', sipjin: '5th', jitae: '6th' };
const nameOf = (form) => form.id.replace(/^taegeuk-/, 'Taegeuk ').replace(/^[a-z]/, (c) => c.toUpperCase());
/** The form that brings a technique first, for the techniques that no beginner needs (`later`). */
export const firstForm = (t, index) => posesOf(t, index)[0].form;
export function whenItComes(t, index) {
  if (t.when) return t.when.text;   // an earlier form has a variant with a name of its own
  const form = firstForm(t, index), dan = DAN[form.id];
  return dan ? `You learn it with ${nameOf(form)}, usually as a ${dan} dan.` : `It comes first in ${nameOf(form)}.`;
}

/* ── the page ── */

const small = (name) => name[0].toLowerCase() + name.slice(1);
const list = (items, kind = 'ul') => `<${kind}>\n${items.map((item) => `<li>${item}</li>`).join('\n')}\n</${kind}>`;
const names = (t) => `<span lang="ko">${esc(t.hangul)}</span> · ${esc(t.roman)}`;

/** “kta 41 42, wtf 16” → [['kta', [41, 42]], ['wtf', [16]]] */
export const sourcesOf = (from) => (!from || from === 'figure' ? [] : from.split(', ').map((part) => { const [id, ...pages] = part.split(' '); return [id, pages.map(Number)]; }));
/** Everything a page says that has a text behind it. */
export const saidOf = (t) => [t.use, ...(t.elsewhere ? [t.elsewhere] : []), ...t.steps, ...(t.part ? [...t.part.steps, t.part.check] : []), ...t.check, ...t.mistakes, ...t.schools, ...(t.where || [])];
/** The texts behind the whole page, with all their pages, in the order of layout/basics.json. */
export function allSources(t, data) {
  const pages = new Map();
  for (const [id, numbers] of saidOf(t).flatMap((said) => sourcesOf(said.from))) {
    if (!data.sources[id]) throw new Error(`${DATA}: ${t.slug} names the source “${id}”, which is not in the list`);
    pages.set(id, new Set([...(pages.get(id) || []), ...numbers]));
  }
  return Object.keys(data.sources).filter((id) => pages.has(id)).map((id) => ({ ...data.sources[id], id, pages: [...pages.get(id)].sort((a, b) => a - b) }));
}
export const sourceLine = (s) => s.web ? `${esc(s.publisher)}, <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><cite>${esc(s.title)}</cite></a>${s.note ? ` (${esc(s.note)})` : ''}`   // a web page has no page numbers
  : `${esc(s.publisher)}, <cite>${esc(s.title)}</cite>${s.note ? ` (${esc(s.note)})` : ''}, ${s.pages.length > 1 ? 'pages' : 'page'} ${s.pages.map((n) => (
  // A booklet counts its pages without the cover: there the link opens the file at its start. `before`: so many pages of the file stand before its page 1.
  `<a href="${esc(s.url)}${s.printed ? '' : `#page=${n}`}" target="_blank" rel="noopener noreferrer">${n - (s.before || 0)}</a>`)).join(', ')}`;

/** A form often has a technique ten times. The first few say enough, and the finder has all of them. */
const FEW = { forms: 8, poses: 4 };
function whereItComes(t, index) {
  const found = posesOf(t, index), search = t.stance ? `q=${encodeURIComponent(`${t.stance} stance`)}&amp;cues=1` : `q=${encodeURIComponent(t.technique)}`;
  const row = ({ form, poses }) => `<li><span class="bt-form">${esc(titleOf(form))}</span> ${poses.slice(0, FEW.poses).map((n, i) => `<a href="${form.href}?pose=${n}#player" aria-label="${esc(titleOf(form))}, ${placeText(form.id, n - 1)}">${i ? '' : poses.length > 1 ? 'Movements ' : 'Movement '}${placeText(form.id, n - 1).replace(/^movements? /, '')}</a>`).join(' ')}${poses.length > FEW.poses ? ` <span>and ${poses.length - FEW.poses} more</span>` : ''}</li>`;
  const more = found.length - FEW.forms;
  return `<p>${t.lesson ? `The lessons call it “${esc(t.lesson)}”. ` : ''}Each link opens the lesson at that movement.</p>
<ul class="bt-poses" role="list">
${found.slice(0, FEW.forms).map(row).join('\n')}
</ul>
<p>${more > 0 ? `${more} more WT ${more === 1 ? 'form has' : 'forms have'} it too. ` : ''}<a href="/${LIST}?${search}">Search all lessons for “${esc(t.stance ? `${t.stance} stance` : t.technique)}”</a></p>`;
}

/** Where a technique is used that no lesson has. */
const whereItIsUsed = (t) => `${t.where.map((said) => `<p>${esc(said.text)}</p>\n${said.links.map(([href, text]) => `<p><a href="${esc(href)}">${esc(text)}</a></p>`).join('\n')}`).join('\n')}
<p>No lesson on this site has ${withArticle(small(t.name))}. The movement of this figure was made for this page.</p>`;

/** A mistake, with the two pictures that “Find the mistake” has of it: one pair on a page, so that it stays short. */
function mistakeLine(t, text) {
  const pair = mistakes().pairs.find((p) => p.page && p.technique === t.slug && p.mistake === text);
  return `${esc(text)}${pair ? `\n${twoPictures(pair)}` : ''}`;
}
const pairLink = (t) => `<p class="mp-more"><a href="/find-the-mistake.html?move=${t.slug}">Find the mistake: two pictures, and one is right</a></p>`;

/** The address of a drill with this technique alone, or '' for the two stances that “Call the moves” does not call. */
export function drillLink(t, drill = JSON.parse(read('data/drill.json'))) {
  const id = [...drill.first, ...(drill.extra || [])].find((move) => move.slug === t.slug)?.id || drill.forms.find((f) => f.id === t.figure.form)?.moves.find((move) => move.ko === t.hangul)?.id;
  if (!id) return '';
  const search = `?only=${id}`, choice = fromAddress(search, drill), moves = chosen(movesFor(drill, choice), choice);
  if (moves.length !== 1 || moves[0].id !== id) throw new Error(`${DATA}: drill.html${search} does not call ${t.slug} alone`);
  return `/drill.html${search}`;
}
/** The name in a heading or a list: “Walking stance (WT)”, where another organization has another stance of that name. */
export const fullName = (t) => t.called || t.name;

export function renderPage(t, data, index = buildTechniqueIndex()) {
  const name = small(t.name), section = (id, title, content) => `<section aria-labelledby="bt-${id}-title">\n<h2 id="bt-${id}-title">${title}</h2>\n${content}\n</section>\n`;
  return `<div class="page-hero bt-hero"><div class="container">
<p class="bt-back"><a href="/${LIST}#basics">All basic techniques</a></p>
<h1>${esc(fullName(t))}</h1>
<p class="bt-names">${names(t)}</p>
${t.elsewhere ? `<p class="bt-elsewhere">${esc(t.elsewhere.text)}${t.elsewhere.link ? ` <a href="${esc(t.elsewhere.link.href)}">${esc(t.elsewhere.link.text)}</a>` : ''}</p>\n` : ''}<p class="bt-care">Learn it with an instructor${t.look && !isOwn(t) ? ', ' : ': slowly, '}with free space around you, and not against another person.${t.care ? ` ${esc(t.care)}` : ''}</p>
</div></div>
<div class="container bt-main">
<div class="bt-side">
<figure class="bt-stage">
<div class="bt-figure" id="bt-figure" ${isOwn(t) ? `data-move="${t.figure.move}"` : `data-form="${t.figure.form}" data-pose="${t.figure.pose}" data-turn="${t.figure.turn}"`}>
<img class="bt-still" id="bt-still" src="/${stillFile(t)}" width="640" height="640" alt="${esc(t.still)}">
<canvas class="bt-canvas" id="bt-canvas" role="img" aria-label="3D figure doing the ${esc(name)} again and again" hidden></canvas>
<div class="bt-tools bt-run" id="bt-run" hidden><button type="button" class="bt-tool" id="bt-play">Pause</button> <button type="button" class="bt-tool" id="bt-slow" aria-pressed="false">Slower</button></div>
<div class="bt-tools bt-views" id="bt-views" role="group" aria-label="See the figure from" hidden>
<button type="button" class="bt-tool" data-view="front" aria-label="From the front">Front</button>
<button type="button" class="bt-tool" data-view="side" aria-label="From the side">Side</button>
<button type="button" class="bt-tool" data-view="back" aria-label="From behind">Behind</button>
</div>
</div>
<p class="bt-wait" id="bt-wait" role="status"><span data-load-failed="The moving figure could not load.">The moving figure is on its way…</span> <span class="load-late"><span data-load-failed="">This can take a minute on a slow connection. </span><a href="">Reload the page</a></span></p>
<noscript><link rel="stylesheet" href="/css/basic-noscript.css"><p class="bt-wait load-failed">The moving figure needs JavaScript. This picture shows the ${isOwn(t) ? 'kick' : 'end of the move'}.</p></noscript>
</figure>
<p class="bt-shows">${esc(t.shows)}</p>
</div>
<div class="bt-text">
${section('use', 'What it is', `<p>${esc(t.use.text)}${t.later ? ` ${whenItComes(t, index)}` : ''}</p>\n<p class="hear-note" id="bt-hear-note" hidden>Your device reads the Korean name. Press again to hear it more slowly. Your instructor may say it a little differently.</p>`)}${
  section('steps', 'Step by step', `${list(t.steps.map((s) => `<strong>${esc(s.name)}.</strong> ${esc(s.text)}`), 'ol')}\n<p>Then practice it on the other side too. ${isOwn(t) ? 'Schools teach this kick in different ways: do it as your instructor shows it.' : 'This is how WT (Kukkiwon) schools do it. Other styles can do it differently: ask your instructor.'}</p>${drillLink(t) && `\n<p class="bt-drill"><a href="${drillLink(t)}">Call the moves: a voice calls just this one</a></p>`}`)}${
  t.part ? section(t.part.id, esc(t.part.name), `${list(t.part.steps.map((s) => esc(s.text)), 'ol')}\n<p>${esc(t.part.check.text)}</p>`) : ''}${
  section('check', 'Check yourself', `<p>${t.look ? esc(t.look) : `${t.group === 'kicks' ? 'Do it slowly' : 'Stand still at the end'} and look in a mirror.`}</p>\n${list(t.check.map((c) => esc(c.text)))}`)}${
  section('mistakes', 'Common mistakes', `${list(t.mistakes.map((m) => mistakeLine(t, m.text)))}${mistakes().pairs.some((p) => p.technique === t.slug) ? `\n${pairLink(t)}` : ''}`)}${
  t.schools.length ? section('schools', 'Names and differences', t.schools.map((s) => `<p>${esc(s.text)}</p>`).join('\n')) : ''}${
  isOwn(t) ? section('where', 'Where it is used', whereItIsUsed(t)) : section('where', 'Where it comes in the WT forms', whereItComes(t, index))}${
  section('sources', 'Sources', `<p>The steps are in our own words, from these texts. ${isOwn(t) ? 'The Kukkiwon book says what the kick is, but not each step. The steps come from the other texts, and no organization has checked them.' : 'Which foot steps, and which side it starts with, is what the figure does.'} What the Korean name means is in the <a href="/glossary.html#${t.glossary}">Korean glossary</a>.</p>\n${list(allSources(t, data).map(sourceLine)).replace('<ul>', '<ul class="bt-sources">')}`)}<p class="bt-address">https://tkdflow.com/${pageFile(t)}</p>
</div>
</div>`;
}

/** The overview in techniques.html. */
export function renderOverview(data, index = buildTechniqueIndex()) {
  // data-names: with one of these typed in the finder, the link to the page stands above the results.
  const card = (t, first = '') => `<li><a href="/${pageFile(t)}" data-kind="${t.group}"${isOwn(t) ? '' : ` data-pose="${t.figure.form}/${t.figure.pose}"`} data-names="${esc([...(t.called ? [t.called] : []), t.name, t.roman, t.hangul, ...t.find].join('|'))}"><img src="/${stillFile(t)}" width="96" height="96" loading="lazy" alt=""><span><strong>${esc(fullName(t))}</strong> <span class="tb-names">${names(t)}</span>${first && `<span class="tb-names">${esc(first)}</span>`}</span></a></li>`;
  const group = (name, cards, id = '') => `<h3${id && ` id="basics-${id}"`}>${esc(name)}</h3>\n<ul class="tb-list" role="list">\n${cards.join('\n')}\n</ul>`;
  // What a beginner needs stands first, by kind. The rest has a list of its own, in the order in which the forms bring it.
  const order = index.forms.map((f) => f.id), later = data.techniques.filter((t) => t.later).map((t) => [t, firstForm(t, index)]).sort(([, a], [, b]) => order.indexOf(a.id) - order.indexOf(b.id));
  return `<p>Each page shows one technique again and again, says how to do it step by step, and lists what to check in a mirror. For the other techniques, use the list above: it leads to the lessons that show them.</p>
<ul class="tb-jump" role="list" aria-label="Go to">
${['kicks', 'blocks', 'hands', 'stances'].map((id) => `<li><a class="btn btn-secondary btn-sm" href="#basics-${id}">${esc(data.groups.find((g) => g.id === id).name)}</a></li>`).join('\n')}
</ul>
<nav aria-label="Basic techniques">
${[...data.groups.map((g) => group(g.name, data.techniques.filter((t) => t.group === g.id && !t.later && !isOwn(t)).map((t) => card(t)), g.id)), group(data.sparring, data.techniques.filter(isOwn).map((t) => card(t, 'No form in our lessons has it'))), group(data.later, later.map(([t, form]) => card(t, t.when?.card || `First in ${nameOf(form)}`)))].join('\n')}
</nav>`;
}

/* ── files ── */

/** The entry of a page in layout/pages.json. */
export const pageEntry = (t) => ({ file: pageFile(t), card: 'basics', key: 'forms', path: `/${pageFile(t)}`, sitemap: true, title: `How to do ${withArticle(small(fullName(t)))} in taekwondo — TKDflow`, description: t.description });

/** The figure is the quiz's, so its files are named once, there. Instead of the list of questions, this page reads one lesson. */
function early(t) {
  const quiz = /data-early="([^"]+)"/.exec(read(QUIZ))[1].split(' ').filter((file) => file !== '/data/move-quiz.json');
  if (isOwn(t)) return ['/js/animation/sparring-kicks.js', ...quiz].join(' ');
  return [t.figure.form === 'taegeuk-1' ? '/js/animation/taegeuk-1-motion.js' : `/data/lessons/${t.figure.form}.json`, ...quiz].join(' ');
}
const skeleton = () => `<!DOCTYPE html>
<html lang="en-US"><head>
<!-- layout:head -->
<!-- /layout:head -->
<link rel="stylesheet" href="/css/basic.css">
<link rel="stylesheet" href="/css/basic-print.css" media="print">
<!-- basic-script -->
<!-- /basic-script -->
<script type="module" src="/js/pages/basic.js"></script>
</head><body data-page="forms" data-paper="own">
<!-- layout:header -->
<!-- /layout:header -->
<main id="main" tabindex="-1">
<!-- basic -->
<!-- /basic -->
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

/** Path → text of every file this script makes or fills. */
export function outputs(data = basics()) {
  for (const pair of mistakes().pairs) if (pair.mistake && !data.techniques.find((t) => t.slug === pair.technique)?.mistakes.some((m) => m.text === pair.mistake)) throw new Error(`${PAIRS}: ${pair.id} belongs to a mistake that ${pair.technique} does not list: “${pair.mistake}”`);
  const index = buildTechniqueIndex(), layout = JSON.parse(read(PAGES)), others = layout.pages.filter((p) => !p.file.startsWith('techniques/'));
  others.splice(others.findIndex((p) => p.file === LIST) + 1, 0, ...data.techniques.map(pageEntry));
  return new Map([
    [PAGES, `${JSON.stringify({ ...layout, pages: others }, null, 2)}\n`],
    [LIST, fill(read(LIST), 'basics', renderOverview(data, index), LIST)],
    ...data.techniques.map((t) => {
      const file = pageFile(t), script = `<script defer src="/js/load-check.js" data-early="${early(t)}"></script>${mistakes().pairs.some((p) => p.page && p.technique === t.slug) ? '\n<link rel="stylesheet" href="/css/mistake-pairs.css">' : ''}`;
      return [file, fill(fill(existsSync(new URL(file, ROOT)) ? read(file) : skeleton(), 'basic-script', script, file), 'basic', renderPage(t, data, index), file)];
    }),
  ]);
}

function main() {
  const files = outputs(), folder = new URL('techniques/', ROOT);
  const stale = [...files].filter(([file, text]) => !existsSync(new URL(file, ROOT)) || read(file) !== text).map(([file]) => file);
  // Never deleted by itself: people have links to the pages.
  const left = existsSync(folder) ? readdirSync(folder).map((name) => `techniques/${name}`).filter((file) => !files.has(file)) : [];
  if (left.length) { console.error(`Pages that ${DATA} does not name: ${left.join(', ')}. Put their techniques back.`); process.exit(1); }
  if (process.argv.includes('--check')) {
    if (stale.length) { console.error(`Pages of the basic techniques out of date: ${stale.join(', ')} (run: npm run sync)`); process.exit(1); }
    console.log('Pages of the basic techniques are in sync.');
    return;
  }
  mkdirSync(folder, { recursive: true });
  for (const file of stale) writeFileSync(new URL(file, ROOT), files.get(file));
  console.log(stale.length ? `Updated: ${stale.join(', ')}` : 'Nothing to update.');
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
