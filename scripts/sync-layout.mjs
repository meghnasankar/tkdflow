#!/usr/bin/env node
/* Stamp the shared head / header / footer (layout/*.html) into every page
   listed in layout/pages.json, and regenerate sitemap.xml.

   Usage:
     node scripts/sync-layout.mjs          # rewrite pages in place
     node scripts/sync-layout.mjs --check  # exit 1 if any page is out of date

   Each page marks the regions it wants filled:
     <!-- layout:head -->…<!-- /layout:head -->
     <!-- layout:header -->…<!-- /layout:header -->
     <!-- layout:footer -->…<!-- /layout:footer -->
   and declares its navigation key with <body data-page="…">.
   The 23 lesson pages also share the block on top, their player, the line with a video of a person (scripts/form-videos.mjs), the top of “All movements”, what is said about the form, the help section and the links
   to the forms before and after them (layout/lesson-*.html, in regions of the same names; the order is that of data/forms.json).
   The forms library gets the plain list that is shown without JavaScript (“forms-plain”), the home page its list of belts (“belt-options”). */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { numberName, titleOf } from '../js/lib/form-name.js';
import { partsOf } from '../js/lib/form-parts.js';
import { typicalBelt, beltLine, usualBelt, aboutName, nameSources, nameTitle, namesNote, floorLine, lineSign, signOf, seriesWord, sheetNote } from './form-notes.mjs';
import { newByKind, newNumbers, newsTitle, newsIntro } from './form-news.mjs';
import { lessonReferences } from './build-companions.mjs';
import { renderLessonVideo, renderFormVideos } from './form-videos.mjs';
import { renderLessonJudged, renderGuideJudged } from './form-judging.mjs';
import { lessonPoses } from './build-technique-index.mjs';
import { renderPoseMore } from './pose-more.mjs';
import { namesFile } from '../js/lib/move-names.js';
import { BELTS } from '../js/lib/belt-list.js';
import { beltGroups, beltLabel, beltPage, otherForm } from '../js/lib/belt-choice.js';
import { createBeltStore } from '../js/lib/my-belt.js';
import { partsFor } from '../js/lib/today.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

export const manifest = JSON.parse(read('layout/pages.json'));
const forms = JSON.parse(read('data/forms.json'));
const facts = JSON.parse(read('data/form-facts.json')).forms;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* The picture that messages show for a link. A lesson and its text version have that of their form, other pages the one
   named by "card" in layout/pages.json, all the rest the general one (docs/social-preview.md). */
const GENERAL_CARD = { file: 'assets/og-animation-v2.png', type: 'image/png', alt: 'TKDflow: Learn the forms. Step by step. The full-body animated black-belt character performs a side kick.' };
const socialCards = JSON.parse(read('layout/social-cards.json')).cards;

export function socialCard(page) {
  const id = page.card || forms.find((f) => [f.lessonUrl, `companions/${f.id}.html`].includes(page.file))?.id;
  if (!id) return GENERAL_CARD;
  if (!socialCards[id]) throw new Error(`${page.file}: no picture "${id}" in layout/social-cards.json (node scripts/build-social-cards.mjs)`);
  return { file: `assets/social/${id}.jpg`, type: 'image/jpeg', alt: socialCards[id].alt };
}

/* What search engines read about a page as data (docs/search-engines.md): the way to it from its section of the site, and on the start page the
   site's name and publisher. The policy against inline scripts does not concern this block: a browser never runs a script element of this type. */
const PUBLISHER = { '@type': 'Organization', name: 'TKDflow', url: `${manifest.origin}/`, logo: `${manifest.origin}/favicon.svg` };
/** The list where a page stands, if it is not the section itself. */
const LISTS = { 'companions/': { name: 'Print a form', path: '/companions.html' }, 'belts/': { name: 'Belts in order', path: '/belts.html' } };

/** The section a page belongs to, with the name and the address it has in the header; "About" is only in the footer. */
function section(page) {
  if (page.key === 'about') return { name: 'About', path: '/about.html' };
  const link = read('layout/header.html').match(new RegExp(`<li><a href="([^"]+)" data-nav="${page.key}">([^<]+)<`));
  return link && page.key !== 'home' ? { name: link[2].trim(), path: link[1] } : null;
}

export function structuredData(page, html) {
  if (page.noindex) return null;
  if (page.path === '/') return { '@context': 'https://schema.org', '@type': 'WebSite', name: 'TKDflow', url: `${manifest.origin}/`, publisher: PUBLISHER };
  const top = section(page), h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html);
  if (!top || top.path === page.path || !h1) return null;   // one step alone is no trail
  const name = h1[1].replace(/<span[\s\S]*?<\/span>/g, '').replaceAll('&amp;', '&').trim();
  const trail = [top, LISTS[/^\w+\//.exec(page.file)?.[0]], { name, path: page.path }].filter(Boolean);
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: trail.map((step, i) => ({ '@type': 'ListItem', position: i + 1, name: step.name, item: manifest.origin + step.path })) };
}

function renderData(page, html) {
  const data = structuredData(page, html);
  // "<" could end the block early or open a comment.
  return data ? `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>` : '';
}

export function renderHead(page, html = '') {
  const url = manifest.origin + page.path;
  const card = socialCard(page);
  const canonical = page.canonical === false ? '' : `<link rel="canonical" href="${esc(url)}">\n`;
  return read('layout/head.html')
    .replaceAll('{{title}}', esc(page.title))
    .replaceAll('{{description}}', esc(page.description))
    .replaceAll('{{image}}', esc(`${manifest.origin}/${card.file}`))
    .replaceAll('{{imageAlt}}', esc(card.alt))
    .replace('{{imageType}}', card.type)
    .replace('{{robots}}', page.noindex ? '<meta name="robots" content="noindex">\n' : '')
    .replace('{{canonical}}', canonical)
    .replace('{{ogUrl}}', page.canonical === false ? '' : `<meta property="og:url" content="${esc(url)}">\n`)
    .replace('{{data}}', () => renderData(page, html))
    .trimEnd();
}

/** The pages that can be a step of “Practice now” (js/lib/today.js), besides the lessons. The line of an open practice stands right under their header. */
const STEP_PAGES = ['warm-up.html', 'drill.html', 'next-move.html', 'move-quiz.html'];
export function renderHeader(page) {
  const step = STEP_PAGES.includes(page.file) || forms.some((f) => f.lessonUrl === page.file) ? '\n<script src="/js/today-line.js"></script>' : '';
  return read('layout/header.html').trimEnd().replace(/<a ([^>]*?)data-nav="([a-z0-9-]+)"([^>]*)>/g, (m, pre, key, post) => {
    if (key !== page.key) return m;
    const isLogo = /navbar-logo/.test(pre + post);
    // On the home page the name says so: in a wide header it stands for the entry “Home”. It does not look like a marked entry.
    if (isLogo) return `<a ${pre}data-nav="${key}"${post} aria-current="page">`;
    return `<a ${pre}data-nav="${key}"${post} class="active" aria-current="page">`;
  }) + step;
}

export function renderFooter() {
  return read('layout/footer.html').trimEnd();
}

/* ── lesson pages ── */

/** The forms before and after one, in the library's order and within its own style. */
export function neighbors(form) {
  const style = forms.filter((f) => f.category === form.category && f.lessonUrl), i = style.findIndex((f) => f.id === form.id);
  return { previous: style[i - 1] || null, next: style[i + 1] || null };
}

/** The one line under a lesson's name: “WT · usually green belt · 20 movements”. For the first form of a style that is what a white belt
 *  looks for, in the words of the home page: “First WT form · 18 movements”. Its belts stand under “About this form”. */
export function lessonLine(form) {
  const what = form.first ? [form.first.title] : [form.organization, `usually ${usualBelt(form)}`];
  return [...what, `${form.moves} movements`].join(' · ');
}

/** Why a lesson has more pictures than the form has movements: said once, above the list of them. */
export function posesNote(form, page) {
  const { studyPoses } = facts[form.id], ends = 'the ready position is there at the start and the end';
  if (page.posesNote) return page.posesNote;
  return `${form.moves} movements in ${studyPoses} pictures: ${studyPoses > form.moves + 2 ? `a movement made of several moves has a picture for each move, and ${ends}` : ends}.`;
}

/** The plan under the player: a part a day, each time with the parts before it, and the whole form on the last day. */
function renderDays(parts) {
  const day = (n, words, buttons) => `<li><label class="days-check" for="day-${n}"><input type="checkbox" id="day-${n}" value="${n}" autocomplete="off"> <span>Day ${n}<span class="sr-only"> done</span></span></label>\n  <div class="days-work"><p>${words}</p>\n  ${buttons.map(([value, text]) => `<button type="button" class="btn btn-secondary btn-sm" data-practice="${value}" disabled>${text}</button>`).join('\n  ')}</div></li>`;
  return [...parts.map((part) => day(part.n, `${part.name}: ${part.words}`, [[`part-${part.n}`, `Practice part ${part.n}`],
    ...(part.n > 1 ? [[`moves-1-${part.last}`, `Parts 1 ${part.n === 2 ? 'and' : 'to'} ${part.n} together`]] : [])])),
  day(parts.length + 1, 'The whole form', [['on', 'Play the whole form']])].join('\n');
}
/** What the name means, the word that eight forms share, how the movements are counted where that needs a word, the sign, and the line on the floor. */
function renderMeaning(form, page) {
  const line = floorLine(form), word = seriesWord(form);
  return [`<p>${esc(aboutName(form))}</p>`, word && `<p><a href="${word.href}">${word.term}</a> ${esc(word.text)}</p>`, page.about && `<p>${esc(page.about)}</p>`, signOf(form) && `<p><strong>Sign (gwae):</strong> ${esc(signOf(form))}</p>`,
    line && `<p><strong>Line on the floor:</strong> ${lineSign(line)}, ${esc(line.text)}</p>`].filter(Boolean).join('\n');
}
/** Each new technique leads to its pose in the lesson, and to the page or the word that explains it. The pages of the belts show the same list.
    Five pages have another name for the move than the lessons (“Cat stance”, there “Tiger stance”): then the link says so. A longer form of the same name (“Spearhand thrust”) needs no word. */
const alsoCalled = (name, called) => (called && !called.toLowerCase().split(' ').some((word) => !/^(stance|block|kick)$/.test(word) && name.toLowerCase().includes(word)) ? ` (${called.toLowerCase()})` : '');
export function renderNewsList(form) {
  const item = ({ name, also, href, more }) => `<li><a href="${href}">${esc(name)}</a>${also ? ` <span>(${esc(also)})</span>` : ''}${more ? ` <a class="form-news-more" href="${more.href}" aria-label="${esc(name)}: ${more.text}${alsoCalled(name, more.called)}">${more.text}${alsoCalled(name, more.called)}</a>` : ''}</li>`;
  const kinds = newByKind(form).map(([kind, items]) => `  <div><dt>${kind}</dt><dd><ul>\n${items.map((i) => `    ${item(i)}`).join('\n')}\n  </ul></dd></div>`);
  const numbers = newNumbers(form), also = numbers && `\n<p class="form-news-also">${numbers[0]}${numbers[1].map(({ name, href }) => `<a href="${href}">${esc(name)}</a>`).join(' and the ')}${numbers[2]}</p>`;
  return `<dl class="form-news">\n${kinds.join('\n')}\n</dl>${also || ''}`;
}
const renderNews = (form) => `<h3 id="new-in-form">${newsTitle(form)}</h3>\n<p>${newsIntro(form)}</p>\n${renderNewsList(form)}`;

/** The belt of a form, as a link to the page that says what to learn for it (belts/). A form of two belts leads to the later one; where the words name
 *  both, each has its own link. */
export function renderBeltLine(form) {
  const words = beltLine(form)[1], own = BELTS.filter((belt) => belt.page && belt.forms.includes(form.id)), link = (belt, text) => `<a href="${belt.page}">${esc(text)}</a>`;
  const lead = form.first ? 'usually learned as a ' : '', named = words.slice(lead.length);
  if (!(form.first?.belts.length > 1)) return lead + link(own.at(-1), named);
  return lead + named.split(' or ').map((text) => link(own.find(({ color, stripe }) => !stripe && text.startsWith(color)), text)).join(' or ');
}

/** From a lesson to what a belt test asks: the mistakes in this form (lower on the same page), and what there is besides the form. ATA has no word list and no theory questions here, so its lessons lead to the checklist only. */
export function renderTestWays(form) {
  const words = form.category === 'ata' ? [] : [[`/words.html?org=${form.category}`, 'Korean words'], [`/theory.html?form=${form.id}`, 'theory']];
  const ways = [[`/belt-test.html?form=${form.id}#bt-plan`, 'checklist'], ['#judged', 'common mistakes'], ...words].map(([href, text]) => `<a href="${href}">${text}</a>`);
  return `<p class="lesson-test-ways">Belt test: ${ways.join(' ')}</p>`;
}

/** What the shared lesson parts say about one form. */
function lessonValues(form, page) {
  const parts = partsOf(form.id, lessonPoses(form).map(({ pose }) => pose)), { previous, next } = neighbors(form), library = `/forms.html?org=${form.category}`, org = form.organization;
  const link = (rel, f) => f && `<li><a rel="${rel}" href="/${f.lessonUrl}"><span>${rel === 'prev' ? 'Previous' : 'Next'} form:</span> ${esc(titleOf(f))}</a></li>`;
  return {
    id: form.id,
    name: esc(titleOf(form)),
    org: esc(org),
    korean: esc(form.koreanName),
    line: esc(lessonLine(form)),
    meaning: renderMeaning(form, page),
    news: renderNews(form),
    testWays: renderTestWays(form),
    beltTitle: esc(beltLine(form)[0]),
    belt: renderBeltLine(form),
    level: esc(form.difficultyLabel),
    moves: String(form.moves),
    hasNames: namesFile(form.category) ? ' has-names' : '',   // the player keeps room for the line with the Korean name
    ownNames: form.category === 'itf' ? ' own-names' : '',   // in the list the ITF's name has a line of its own
    posesNote: esc(posesNote(form, page)),
    sheetNote: sheetNote(form) ? `<p class="move-panel-note">${esc(Object.values(sheetNote(form)).join(' '))}</p>\n` : '',
    poseMore: renderPoseMore(form),
    moreForms: [link('prev', previous), link('next', next), `<li><a href="${library}">Choose another form</a></li>`].filter(Boolean).join('\n'),
    partOptions: parts.map((part) => `<option value="part-${part.n}">${part.name}: ${part.words.replace(/^movements? /, '')}</option>`).join('\n'),
    dayCount: String(parts.length + 1),
    days: renderDays(parts),
    // Offered over the view when the lesson has played to its end.
    offerHref: next ? `/${next.lessonUrl}#player` : library,
    offerNote: next ? 'Next form' : `Last ${esc(org)} form here`,
    offerName: next ? esc(titleOf(next)) : `All ${esc(org)} forms`,
  };
}

export function renderLessonPart(part, form, page) {
  const values = lessonValues(form, page);
  return read(`layout/lesson-${part}.html`).trimEnd().replace(/( *)\{\{(\w+)\}\}/g, (m, space, key) => {
    if (!(key in values)) throw new Error(`layout/lesson-${part}.html: unknown value ${key}`);
    return space + values[key].replaceAll('\n', `\n${space}`);
  });
}

const sourceList = (sources) => `        <ul class="lesson-sources">\n${sources.map((s) => `          <li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join('\n')}\n        </ul>`;
const region = (name, content) => `        <!-- layout:${name} -->\n${content}\n<!-- /layout:${name} -->`;
/** All sources of a lesson in one line that opens. Each part has an address: js/lib/linked-place.js opens the line for a link that leads into it. */
export function renderSources(form) {
  const { label, sources } = lessonReferences(form), names = namesNote(form);
  return `        <details class="lesson-all-sources" id="lesson-sources">
        <summary>Sources for this lesson</summary>
        <h3 id="movement-references">The movements</h3>
        <p><strong>This lesson follows:</strong> ${esc(label)}.</p>
        <p>The 3D figure is our own work. No video or drawing was copied from a source. The sides of the view, such as front or left, are measured from the starting stance.</p>
${sourceList(sources)}
${region('lesson-name-sources', `        <h3 id="name-sources">${nameTitle(form)}</h3>\n${sourceList(nameSources(form))}`)}
${region('lesson-move-names', `        <h3 id="move-names-sources">Korean names of the movements</h3>\n        <p>${esc(names.text)}</p>${names.sources.length ? `\n${sourceList(names.sources)}` : ''}`)}
        </details>`;
}

/** What js/home-early.js has to know to say “Continue Won-Hyo, movement 7” before the page is drawn: the name of each form as people say it, and for each of
 *  its movements how many poses the lesson has. (Taegeuk 1 has none for movements 6 and 12: they are shown together with the one before.) */
export function renderHomeEarly() {
  const list = forms.map((f) => {
    const counts = Array(f.moves).fill(0);
    for (const { pose } of lessonPoses(f)) if (pose.official) counts[pose.official[0] - 1]++;
    return `${f.id}|${numberName(f.id) || f.name}|${counts.join('')}`;
  });
  return `<script src="/js/home-early.js" data-forms="${esc(list.join(';'))}"></script>`;
}

/** What js/today-line.js has to know to write the first lines of “Practice now” before the page is drawn: how many parts each form has, and what stands below the
 *  list of forms for a belt whose own form has no lesson here. */
export function renderPracticeEarly() {
  const parts = forms.map((f) => `${f.id}=${partsFor(f.id).length}`), belts = BELTS.map(({ id }) => [id, otherForm(createBeltStore(() => ({ getItem: () => JSON.stringify({ belt: id }) })).read())]).filter(([, words]) => words);
  return ` <script src="/js/today-line.js" data-parts="${parts.join('|')}" data-belts="${esc(belts.map(([id, words]) => `${id}=${words.replace(/(Taegeuk|Songahm) (?=\d)/g, '$1\u00a0')}`).join('|'))}"></script>`;
}

/** The list “Which belt do you wear?” of the home page. It stands in the page, so that it has its place from the beginning, and js/home-early.js reads there
    what a remembered belt is called, where it leads and which forms belong to it. */
export function renderBeltOptions() {
  const option = (belt) => `            <option value="${belt.id}" data-page="${esc(beltPage(belt))}" data-forms="${belt.forms.join(' ')}"${belt.later.length ? ` data-later="${esc(belt.later.join(', '))}"` : ''}>${esc(beltLabel(belt))}</option>`;
  return `          <select id="hero-belt-list">
            <option value="">Which belt do you wear?</option>
${beltGroups().map(({ label, belts }) => `            <optgroup label="${esc(label)}">\n${belts.map(option).join('\n')}\n            </optgroup>`).join('\n')}
          </select>`;
}

/** The forms library without JavaScript: a plain list, inside <noscript>. It leads to the text versions, because a lesson needs scripts itself. */
export function renderPlainForms() {
  const groups = [['wt', 'WT / Kukkiwon poomsae'], ['itf', 'ITF patterns'], ['ata', 'ATA Songahm forms']].map(([style, title]) => {
    const items = forms.filter((f) => f.category === style).map((f) => `              <li><a href="/companions/${f.id}.html">${esc(titleOf(f))}</a> ${esc(beltLine(f).join(': '))}</li>`);
    return `            <h3>${title}</h3>\n            <ul>\n${items.join('\n')}\n            </ul>`;
  });
  return `        <noscript>
          <link rel="stylesheet" href="/css/noscript.css">
          <div class="plain-forms">
            <p class="plain-note">Searching the library and the moving figures need JavaScript, which is off in this browser. These text versions work without it. They list every movement in order, with the words the voice says. Schools differ in which belt learns a form.</p>
${groups.join('\n')}
          </div>
        </noscript>`;
}

/** For search engines: the typical belt too, with its grade where the whole is still short enough to be shown. */
export function lessonDescription(form, page) {
  const belt = typicalBelt(form);
  return [belt, belt.replace(/ \(.*\)$/, '')].map((words) => `${page.description} Typical belt: ${words}.`).find((text) => text.length <= 155) || page.description;
}

/** Every page declares the site language (layout/pages.json "lang") on its <html> element. */
export function renderLang(html, file) {
  const re = /<html lang="[^"]*">/;
  if (!re.test(html)) throw new Error(`${file}: missing <html lang="…">`);
  return html.replace(re, `<html lang="${esc(manifest.lang)}">`);
}

function replaceRegion(html, name, content, file) {
  const re = new RegExp(`(<!-- layout:${name} -->)[\\s\\S]*?(<!-- /layout:${name} -->)`);
  if (!re.test(html)) throw new Error(`${file}: missing <!-- layout:${name} --> markers`);
  return html.replace(re, `$1\n${content}\n$2`);
}

export function renderPage(page, html) {
  const form = forms.find((f) => f.lessonUrl === page.file);
  let out = renderLang(html, page.file);
  if (form) for (const part of ['top', 'player', 'poses', 'about', 'more', 'help']) out = replaceRegion(out, `lesson-${part}`, renderLessonPart(part, form, page), page.file);
  out = replaceRegion(out, 'head', renderHead(form ? { ...page, description: lessonDescription(form, page) } : page, out), page.file);
  out = replaceRegion(out, 'header', renderHeader(page), page.file);
  out = replaceRegion(out, 'footer', renderFooter(), page.file);
  if (page.file === 'forms.html') out = replaceRegion(out, 'forms-plain', renderPlainForms(), page.file);
  if (page.file === 'index.html') out = replaceRegion(replaceRegion(out, 'home-early', renderHomeEarly(), page.file), 'belt-options', renderBeltOptions(), page.file);
  if (page.file === 'practice.html') out = replaceRegion(out, 'practice-early', renderPracticeEarly(), page.file);
  if (form) {
    // Without a video the row for its line would leave a gap below the player, so only a page that has one says so.
    const line = renderLessonVideo(form);
    out = replaceRegion(out, 'lesson-video', line, page.file).replace(/<div class="lesson-layout(?: has-video)?">/, `<div class="lesson-layout${line && ' has-video'}">`);
  }
  if (form) out = replaceRegion(out, 'lesson-judged', renderLessonJudged(form), page.file);
  if (page.file === 'first-tournament.html') out = replaceRegion(out, 'form-judging', renderGuideJudged(forms), page.file);
  if (page.file === 'videos.html') out = replaceRegion(out, 'form-videos', renderFormVideos(forms), page.file);
  if (form) out = replaceRegion(out, 'lesson-sources', renderSources(form), page.file);
  return out;
}

export function renderSitemap() {
  const urls = manifest.pages.filter((p) => p.sitemap)
    .map((p) => `  <url><loc>${esc(manifest.origin + p.path)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function main() {
  const check = process.argv.includes('--check');
  const stale = [];
  const outputs = manifest.pages.map((p) => [p.file, renderPage(p, read(p.file))]);
  outputs.push(['sitemap.xml', renderSitemap()]);
  for (const [file, content] of outputs) {
    let current = '';
    try { current = read(file); } catch { /* new file */ }
    if (current !== content) {
      stale.push(file);
      if (!check) writeFileSync(join(ROOT, file), content);
    }
  }
  if (check && stale.length) {
    console.error(`Layout out of date in: ${stale.join(', ')}\nRun: node scripts/sync-layout.mjs`);
    process.exit(1);
  }
  console.log(check ? 'Layout is in sync.' : stale.length ? `Updated: ${stale.join(', ')}` : 'Nothing to update.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
