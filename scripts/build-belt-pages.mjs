/* Builds the pages that say what to learn for one belt (belts/*.html), and their entries in layout/pages.json. A student knows the color of the belt,
   not the name of the form. Nothing on these pages is new: the belts and their forms are in data/belts.json, what a form brings is worked out from the
   lessons (scripts/form-news.mjs), what it means is in data/form-notes.json, and the first moves are in layout/basics.json.

   Every belt with a lesson for one of its forms has a page. Only the region between the <!-- belt --> markers is made here. Head, header and footer are
   filled in by scripts/sync-layout.mjs, which has to run after this script (npm run sync does). The list of all belts, belts.html, is made by
   scripts/build-belts.mjs.

   Usage: node scripts/build-belt-pages.mjs           write the files
          node scripts/build-belt-pages.mjs --check   fail if one is stale, missing or left over */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beltDrawing, beltList, elsewhere } from './build-belts.mjs';
import { lessonPoses } from './build-technique-index.mjs';
import { newIn } from './form-news.mjs';
import { aboutName } from './form-notes.mjs';
import { renderNewsList } from './sync-layout.mjs';
import { partsOf } from '../js/lib/form-parts.js';
import { numberName, titleOf } from '../js/lib/form-name.js';
import { beltTitle, beltWords } from '../js/lib/belt-search.js';

const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8'), json = (f) => JSON.parse(read(f));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const lower = (s) => s[0].toLowerCase() + s.slice(1);
/** “Taegeuk 1, Taegeuk 2 and Taegeuk 3”. */
const listed = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]);
export const PAGES = 'layout/pages.json', LIST = 'belts.html';
export const pageFile = (belt) => `belts/${belt.id}.html`;

const LIBRARY = json('data/forms.json'), BASICS = json('layout/basics.json').techniques, DATA = json('data/belts.json');
const ALL = beltList(DATA), RECORDS = DATA.styles.flatMap((style) => style.belts);   // the same order: a record also has the words for a belt without a form
export const BELTS = ALL.filter((belt) => belt.page);
const ORG = { wt: 'WT', itf: 'ITF', ata: 'ATA' }, FORM = { wt: 'form', itf: 'pattern', ata: 'form' };
const formOf = (id) => LIBRARY.find((form) => form.id === id), formsOf = (belt) => belt.forms.map(formOf);
/** “Taegeuk 3” in sentences and on buttons, where the Korean name beside it would only take room. */
const short = (form) => numberName(form.id) || form.name;
/** As a heading: “Taegeuk 3” and, on a line of its own, “(Sam Jang) 태극 3장”. */
const inFull = (form) => `${esc(short(form))} <span>${titleOf(form).startsWith(`${short(form)} (`) ? `${esc(titleOf(form).slice(short(form).length + 1))} ` : ''}<span lang="ko">${esc(form.koreanName)}</span></span>`;
const has = (belt, id) => belt.id === id;

/* ── what comes before and after ── */

const EVERY = (belt) => ALL.filter((other) => other.org === belt.org);
/** A young student goes from red with a black stripe to the poom belt, everybody from 15 on to the black one: both ways are shown. */
export function neighborsOf(belt) {
  const all = EVERY(belt), i = all.indexOf(belt), at = (...ids) => ids.map((id) => all.find((other) => other.id === id));
  if (has(belt, 'wt-red-black')) return { before: [all[i - 1]], after: at('wt-poom', 'wt-black') };
  if (has(belt, 'wt-black')) return { before: at('wt-red-black', 'wt-poom'), after: [] };
  return { before: all.slice(Math.max(0, i - 1), i), after: all.slice(i + 1, i + 2) };
}
/** The forms of the belts before, without those of this belt. */
const earlierForms = (belt) => { const all = EVERY(belt); return [...new Set(all.slice(0, all.indexOf(belt)).flatMap((other) => other.forms))].filter((id) => !belt.forms.includes(id)).map(formOf); };

function noLesson({ org, later }) {
  const { url, title, has: finds } = elsewhere(org, later[0], DATA);
  return `There is no lesson for ${later.length > 1 ? 'these' : esc(later[0])} here yet. ${link(url, title)} ${esc(finds)}`;
}
function neighbor(way, belt) {
  const forms = [...formsOf(belt).map(short), ...belt.later], names = forms.length > 3 ? `${forms[0]} and more` : forms.join(', ');
  const words = `<span><span class="bp-way">${way}</span> <strong>${esc(belt.name)}</strong> <span>${esc([belt.grade, names].filter(Boolean).join(' · '))}</span></span>`;
  if (belt.page) return `<li><a href="${belt.page}">${beltDrawing(belt)}${words}</a></li>`;
  // No lesson: what there is instead, on the site of the organization.
  return `<li><div>${beltDrawing(belt)}${words}</div>\n<p>${belt.later.length ? noLesson(belt) : `${esc(RECORDS[ALL.indexOf(belt)].text)}.`}</p></li>`;
}
function renderNeighbors(belt) {
  const { before, after } = neighborsOf(belt), cards = [...before.map((other) => neighbor('Before', other)), ...after.map((other) => neighbor('Next', other))];
  const end = !before.length ? 'This is the first belt.' : !after.length ? 'This is the last belt. From here on only the grade changes.' : '';
  return `<h2>${before.length && after.length ? 'The belts before and after' : before.length ? 'The belts before' : 'The next belt'}</h2>${end && `\n<p>${end}</p>`}
<ul class="bp-belts" role="list">
${cards.join('\n')}
</ul>`;
}

/* ── the parts of a page ── */

const ASK = 'Schools differ, so ask your instructor.';
/** What is usual at this belt. It is no rule, and every page says so. */
function lead(belt) {
  const form = formOf(belt.forms[0]), said = {
    'wt-white': 'First come stances, blocks, a punch and a kick. Some schools already start Taegeuk 1, the first form.',
    'wt-white-yellow': 'Some schools go on with the first moves. Others already start Taegeuk 1, the first form.',
    'wt-poom': 'Under 15, black belt grades are called poom. Students usually begin with Koryo.',
    'wt-black': 'Black belts usually begin with Koryo. More forms come with the higher dan grades.',
  }[belt.id];
  return said ? `${said} ${ASK}` : `${ORG[belt.org]} students usually learn ${belt.org === 'itf' ? 'the pattern ' : ''}<strong>${esc(short(form))}</strong> with this belt. ${ASK}`;
}

const picture = (form, more = '') => `<img src="${form.thumbnail.src}" width="${form.thumbnail.width}" height="${form.thumbnail.height}" alt=""${more}>`;
/** The form with the one large button of the page. On the page of the white belt the first moves have that button, and the form a smaller one. */
const formCard = (form, { button = 'btn-primary', about = `${form.moves} movements`, late = false } = {}) => `<section class="bp-card" aria-labelledby="bp-form">
${picture(form, late ? ' loading="lazy"' : '')}
<div><h2 id="bp-form">${inFull(form)}</h2>
<p>${esc(about)}</p></div>
<a class="btn ${button}" href="/${esc(form.lessonUrl)}">Open the ${esc(short(form))} lesson</a>
</section>`;

/** The pages for the moves of the first form, in the order in which it needs them. */
export const firstMoves = () => newIn(formOf('taegeuk-1')).map(({ more }) => BASICS.find((move) => more?.href === `/techniques/${move.slug}.html`)).filter(Boolean);
function firstMovesCard() {
  const [first] = firstMoves();
  return `<section class="bp-card bp-screen" aria-labelledby="bp-first">
<img src="/assets/techniques/${first.slug}.webp" width="640" height="640" alt="">
<div><h2 id="bp-first">The first moves</h2>
<p>Step by step, with a moving figure</p></div>
<a class="btn btn-primary" href="/techniques/${first.slug}.html">Start with the ${lower(first.name)}</a>
</section>`;
}
/** A few moves have another name in the lessons than on their own page. Whoever reads “inside block” in a lesson has to find “Middle inward block” here. */
const inLessons = (move) => {
  const { name } = newIn(formOf('taegeuk-1')).find(({ more }) => more?.href === `/techniques/${move.slug}.html`);
  return name.toLowerCase() === move.name.toLowerCase() ? '' : ` <small>(${esc(lower(name))})</small>`;
};
const renderFirstMoves = () => `<h2>${firstMoves().length} moves to start with</h2>
<p>All of them come in the first form too. <span class="on-screen">Each has a page with its steps and the usual mistakes.</span></p>
<ul class="bp-moves" role="list">
${firstMoves().map((move) => `<li><a href="/techniques/${move.slug}.html"><img src="/assets/techniques/${move.slug}.webp" width="640" height="640" loading="lazy" alt=""><span>${esc(move.name)}${inLessons(move)}</span></a></li>`).join('\n')}
</ul>
<p class="on-screen">Do you know them already? In <a href="/drill.html?set=first">Call the moves</a> a voice says them, and you do them.</p>`;
/** What only leads to other pages is of no use on paper (.bp-screen in css/belts.css). */
const onScreen = (html) => `<section class="bp-screen">\n${html}\n</section>`;
const FIRST_CLASSES = onScreen(`<h2>For your first classes</h2>
<ul class="bp-ways" role="list">
<li><a href="/first-class.html#fc-class"><strong>What happens in a class</strong> <span>from the first bow to the last</span></a></li>
<li><a href="/first-class.html#fc-words"><strong>Ten words</strong> <span>that you will hear at once</span></a></li>
<li><a href="/first-class.html#fc-belt"><strong>How to tie the belt</strong> <span>with pictures</span></a></li>
</ul>`);

/** Taegeuk 1 in its parts, each with what is new in it: for the belt between the first moves and the whole form. */
function renderParts(form) {
  const parts = partsOf(form.id, lessonPoses(form).map(({ pose }) => pose)), fresh = ({ poses: [from, to] }) => newIn(form).filter(({ pose }) => pose - 1 >= from && pose - 1 <= to && pose > 1);
  return `<h2>${esc(short(form))} in ${['one part', 'two parts', 'three parts', 'four parts', 'five parts'][parts.length - 1]}</h2>
<p>Learn one part at a time. <span class="on-screen">Each link opens the lesson at that part.</span></p>
<ol class="bp-parts" role="list">
${parts.map((part) => `<li>${link(`/${form.lessonUrl}?part=${part.n}#player`, `Part ${part.n}: ${part.words}`)}<span>New: ${esc(listed(fresh(part).map(({ name }) => lower(name))))}</span></li>`).join('\n')}
</ol>
<p>The single moves are on the page of the <a href="/belts/wt-white.html">white belt</a>, step by step.</p>`;
}

/** The black belt forms after the first one: from which grade on, and what is new in each. Under 15 the same grades are called poom. */
function renderAfter(belt) {
  const [first, ...others] = formsOf(belt), grade = has(belt, 'wt-poom') ? 'poom' : 'dan';
  const item = (form) => `<li>${picture(form, ' loading="lazy"')}<div><h3>${link(`/${form.lessonUrl}`, form.name)} <span lang="ko">${esc(form.koreanName)}</span></h3>
<p>Usually from the ${form.beltLabel.replace(' Dan+', ` ${grade}`)} on${has(belt, 'wt-black') && form.id === 'jitae' ? '. The Kukkiwon’s test for the 6th dan already asks for it.' : ''}</p>
<p>New: ${newIn(form).map(({ name, href }) => link(href, lower(name))).join(', ')}</p></div></li>`;
  return `<h2>The forms after ${esc(short(first))}</h2>
<p class="on-screen">The name of a form opens its lesson. The name of a move opens the lesson at that move.</p>
<ol class="bp-forms" role="list">
${others.map(item).join('\n')}
</ol>${belt.later.length ? `\n<p>Then come ${esc(listed(belt.later))}. <span class="on-screen">${noLesson(belt)}</span></p>` : ''}`;
}

/** For the families of young black belts. The ages are in the Kukkiwon's rules, Table 1, as on belts.html. */
const FROM_POOM_TO_DAN = `<h2>From poom to dan</h2>
<p>At 15, a 1st, 2nd or 3rd poom can be changed into the same dan. The 4th poom goes up to 17. <span class="on-screen">See <a href="/belts.html#bo-wt-black">all grades with their times and ages</a>.</span></p>`;

const renderNews = (form) => `<h2>${form.first ? 'The techniques of' : 'New in'} ${esc(short(form))}</h2>
<p>${form.first ? `It is the first ${ORG[form.category]} ${FORM[form.category]}, so everything in it is new.` : `These come here for the first time in the ${ORG[form.category]} ${FORM[form.category]}s.`} <span class="on-screen">Each name opens the lesson at that movement.</span></p>
${renderNewsList(form)}`;

/** What to repeat. What a black belt test asks for stands on belt-test.html, with its source. */
function renderRepeat(belt) {
  const forms = earlierForms(belt), grade = has(belt, 'wt-poom') ? 'poom' : 'dan', rules = '<a href="/belt-test.html#bt-wt">Kukkiwon’s rules</a>';
  if (!forms.length) return '';
  const why = has(belt, 'wt-red-black') ? `For the first black belt, the ${rules} ask for two Taegeuk forms. Under 15, both are drawn from all eight. From 15 on, one is Taegeuk 8, and the other is drawn from the first seven.`
    : belt.forms.length > 1 ? `By the ${rules}, the test for the 2nd ${grade} has Koryo and one Taegeuk form. The test for the 3rd has Keumgang and one earlier form.` : `Some tests also ask for an earlier ${FORM[belt.org]}.`;
  return `<h2>Keep practicing</h2>\n<p>${why} So repeat ${listed(forms.map((form) => link(`/${form.lessonUrl}`, short(form))))}${forms.length > 1 ? '' : ' too'}.</p>`;
}

/** What a test can ask, and how to get ready: every link carries the form. ATA has no word list and no theory questions here. */
export function testWays(belt) {
  const { id, category } = formOf(belt.forms[0]), black = belt.forms.length > 1 || has(belt, 'wt-red-black');
  return [
    black && ['/belt-test.html#bt-wt', belt.forms.length > 1 ? 'What poom and dan tests ask for' : 'What the first black belt test asks for', 'from the Kukkiwon’s rules'],
    has(belt, 'wt-red-black') && ['/form-draw.html?list=kukkiwon-1-poom', 'Draw your two forms', 'by chance, as for the 1st poom. From 15 on, choose the 1st dan there.'],
    [`/belt-test.html?form=${id}#bt-plan`, 'Belt test checklist', 'what to ask, to practice and to bring'],
    ...(category === 'ata' ? [] : [[`/theory.html?form=${id}`, 'Theory questions', 'with answers'], [`/words.html?org=${category}`, 'Korean words', 'to learn with cards']]),
    [`/practice-plan.html?new=${id}`, 'Practice plan', 'what to do on which day'],
    [`/practice.html?form=${id}`, 'Practice now', '5, 10, 20 or 30 minutes, step by step'],
    [`/next-move.html?form=${id}`, 'What comes next?', 'choose the next move from three pictures'],
    [`/companions/${id}.html`, `Print the ${FORM[category]}`, 'every movement with its picture'],
  ].filter(Boolean);
}
const renderTest = (belt) => onScreen(`<h2>Get ready for the test</h2>
<ul class="bp-ways" role="list">
${testWays(belt).map(([href, name, more]) => `<li><a href="${esc(href)}"><strong>${esc(name)}</strong> <span>${esc(more)}</span></a></li>`).join('\n')}
</ul>${belt.org === 'ata' ? '\n<p>Your school may ask for words too. We have no ATA list, so ask for it there.</p>' : ''}`);

const renderMeaning = (form, text = aboutName(form)) => `<h2>What ${esc(short(form))} means</h2>\n<p>${esc(text)}</p>`;

/** Hidden until js/pages/belt-page.js is there: without scripts nothing can be remembered. */
function renderMine(belt) {
  const several = belt.forms.length > 1, options = LIBRARY.filter((form) => form.category === belt.org && form.lessonUrl).map((form) => `<option value="${form.id}">${esc(titleOf(form))}</option>`);
  return `<section class="bp-mine" id="bp-mine" data-belt="${belt.id}" aria-labelledby="bp-mine-title" hidden>
<h2 id="bp-mine-title">Your belt</h2>
<p class="bp-said" id="bp-said" tabindex="-1">Press the button, and the practice pages begin with ${esc(short(formOf(belt.forms[0])))}. Only this browser remembers it.</p>
<p><button type="button" class="btn btn-secondary" id="bp-keep">This is my belt</button> <button type="button" class="btn btn-secondary" id="bp-forget" hidden>Forget it</button></p>
<details id="bp-other" hidden><summary>${several ? 'I am learning another form now' : `My school uses another ${FORM[belt.org]} for this belt`}</summary>
<p><label for="bp-own">Which one?</label> <select class="select-input" id="bp-own" data-usual="${belt.forms[0]}" autocomplete="off">
${options.join('\n')}
</select></p></details>
<p class="sr-only" id="bp-status" role="status"></p>
</section>`;
}

/** For a teacher who sends this page to a class or to parents. Hidden until js/pages/belt-page.js is there, which copies. */
const SHARE = `<p class="bp-share" id="bp-share" hidden><button type="button" class="btn btn-secondary btn-sm" id="bp-copy">Copy the link to this page</button> <button type="button" class="btn btn-secondary btn-sm" id="bp-send" hidden>Send link</button> <span id="bp-copied" role="status"></span></p>`;

/** The sections between the card and the belts before and after, in the order of the page. */
function sections(belt) {
  const form = formOf(belt.forms[0]);
  if (has(belt, 'wt-white')) return [renderFirstMoves(), formCard(form, { button: 'btn-secondary', about: `${form.moves} movements. ${form.description}`, late: true }), FIRST_CLASSES, renderTest(belt)];
  if (has(belt, 'wt-white-yellow')) return [renderParts(form), renderTest(belt), renderMeaning(form, form.description)];
  return [renderNews(form), belt.forms.length > 1 && renderAfter(belt), has(belt, 'wt-poom') && FROM_POOM_TO_DAN, renderRepeat(belt), renderTest(belt), roomy(belt)(renderMeaning(form))];
}
/** Six forms fill the sheet of the black belt: there the meaning and the belts before are only on the screen. */
const roomy = (belt) => (has(belt, 'wt-black') ? onScreen : (html) => html);

export function renderBelt(belt) {
  const section = (html) => (html.startsWith('<section') ? html : `<section>\n${html}\n</section>`), org = ORG[belt.org];
  return `<div class="page-hero bp-hero"><div class="container">
<p class="bp-back"><a href="/belts.html?org=${belt.org}">All ${org} belts</a></p>
<h1>${esc(beltTitle(belt))}</h1>
<p class="bp-belt">${beltDrawing(belt)} <span>${esc(belt.half ? `${belt.name}: ${belt.grade}` : belt.grade)}</span></p>
</div></div>
<div class="container bp-main">
<p class="bp-lead">${lead(belt)}</p>
${has(belt, 'wt-white') ? firstMovesCard() : formCard(formOf(belt.forms[0]))}
${SHARE}
${[...sections(belt).filter(Boolean), roomy(belt)(renderNeighbors(belt))].map(section).join('\n')}
<p class="bp-source">${has(belt, 'wt-black') ? '<a href="/belts.html#bo-wt-black">Grades, times and ages for poom and dan</a> · ' : ''}<a href="/belts.html#bo-sources">Where this order is from</a></p>
${renderMine(belt)}
<p class="bp-address">https://tkdflow.com${belt.page}</p>
</div>`;
}

/* ── the entry in layout/pages.json ── */

/** The words of a search result, all different: the belt, its form, and what is new in it, as much as fits. */
const TOLD = {
  'wt-white': ['Taekwondo white belt (WT): what to learn first', 'What a white belt learns first in WT taekwondo: stances, blocks, the punch and the front kick, step by step, then Taegeuk 1. With a test checklist.'],
  'wt-white-yellow': ['White belt with a yellow stripe (WT): Taegeuk 1', 'White belt with a yellow stripe (9th geup) in WT taekwondo: learn Taegeuk 1 in three parts, see what is new in each, and get ready for the test.'],
  'wt-poom': ['Taekwondo poom belt (WT): what to learn', 'What young black belts learn in WT taekwondo: Koryo, Keumgang and Taebaek for the poom grades, what is new in Koryo, and what the tests ask for.'],
  'wt-black': ['Taekwondo black belt (WT): what to learn', 'The black belt forms of WT taekwondo in order, from Koryo at 1st dan to Jitae at 6th dan: what is new in each, and what the dan tests ask for.'],
};
function told(belt) {
  if (TOLD[belt.id]) return TOLD[belt.id];
  const form = formOf(belt.forms[0]), org = ORG[belt.org], name = beltWords(belt), news = newIn(form).filter(({ pose }) => pose > 1).map((item) => lower(item.name));
  const title = belt.stripe ? `${name} (${org}): ${short(form)}` : `Taekwondo ${lower(name)} (${org}): what to learn`;
  const text = (moves, end) => `${name} (${belt.grade}) in ${org} taekwondo: learn ${belt.org === 'itf' ? 'the pattern ' : ''}${short(form)}${moves.length ? `, ${form.first ? 'with the' : 'with the new'} ${listed(moves)}` : ''}${end}`;
  // As many new moves as there is room for, and then the longest end that still fits.
  const ends = [', and get ready for the test with a checklist and a practice plan.', ', and get ready for the test with a checklist.', '. With a test checklist.', '.'];
  for (let n = Math.min(4, news.length); n >= 0; n--) for (const end of ends) { const words = text(news.slice(0, n), end); if (words.length >= 120 && words.length <= 155) return [title, words]; }
  throw new Error(`${belt.id}: no description of 120 to 155 characters`);
}
const pageEntry = (belt) => { const [title, description] = told(belt); return { file: pageFile(belt), card: 'belts', key: 'practice', path: belt.page, sitemap: true, title: `${title} — TKDflow`, description }; };

const SKELETON = `<!DOCTYPE html>
<html lang="en-US"><head>
<!-- layout:head -->
<!-- /layout:head -->
<link rel="stylesheet" href="/css/belts.css">
<script type="module" src="/js/pages/belt-page.js"></script>
</head><body data-page="practice" data-paper="own">
<!-- layout:header -->
<!-- /layout:header -->
<main id="main" tabindex="-1">
<!-- belt -->
<!-- /belt -->
</main>
<!-- layout:footer -->
<!-- /layout:footer -->
</body>
</html>
`;
function fill(html, content, file) {
  const mark = /(<!-- belt -->)[\s\S]*?(<!-- \/belt -->)/;
  if (!mark.test(html)) throw new Error(`${file}: missing <!-- belt --> markers`);
  return html.replace(mark, (_, open, close) => `${open}\n${content}\n${close}`);
}

/** Every file with its text. */
export function outputs() {
  const layout = json(PAGES), others = layout.pages.filter((page) => !page.file.startsWith('belts/'));
  others.splice(others.findIndex((page) => page.file === LIST) + 1, 0, ...BELTS.map(pageEntry));
  return new Map([[PAGES, `${JSON.stringify({ ...layout, pages: others }, null, 2)}\n`],
    ...BELTS.map((belt) => { const file = pageFile(belt); return [file, fill(existsSync(new URL(file, ROOT)) ? read(file) : SKELETON, renderBelt(belt), file)]; })]);
}

function main() {
  const files = outputs(), folder = new URL('belts/', ROOT);
  const stale = [...files].filter(([file, text]) => !existsSync(new URL(file, ROOT)) || read(file) !== text).map(([file]) => file);
  // Never deleted by itself: people have links to these pages.
  const left = existsSync(folder) ? readdirSync(folder).map((name) => `belts/${name}`).filter((file) => !files.has(file)) : [];
  if (left.length) { console.error(`Pages for belts that have no lesson in data/belts.json: ${left.join(', ')}. Links lead to them: decide what becomes of them.`); process.exit(1); }
  if (process.argv.includes('--check')) {
    if (stale.length) { console.error(`Belt pages out of date: ${stale.join(', ')} (run: npm run sync)`); process.exit(1); }
    console.log('Belt pages are in sync.');
    return;
  }
  mkdirSync(folder, { recursive: true });
  for (const file of stale) writeFileSync(new URL(file, ROOT), files.get(file));
  console.log(stale.length ? `Updated: ${stale.join(', ')}` : 'Nothing to update.');
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
