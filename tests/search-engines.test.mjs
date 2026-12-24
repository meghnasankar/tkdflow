/* What a search engine and a shared link show of each page (docs/search-engines.md): titles and descriptions in the words people type, the data
   block in the head, and which pages are to be listed at all. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { structuredData } from '../scripts/sync-layout.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { origin, pages } = JSON.parse(read('layout/pages.json')), forms = JSON.parse(read('data/forms.json'));
const redirects = JSON.parse(read('vercel.json')).redirects.map((r) => r.source);
const plain = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const all = pages.map((p) => { const html = read(p.file); return { ...p, html, head: html.split('</head>')[0], main: html.slice(html.indexOf('<main'), html.indexOf('</main>')) }; });
const listed = all.filter((p) => !p.noindex), at = (file) => all.find((p) => p.file === file);
const titleOf = (p) => plain(/<title>([^<]*)<\/title>/.exec(p.head)[1]), meta = (p, name) => plain(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`).exec(p.head)[1]);
const dataOf = (p) => [...p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('no page is forgotten: every HTML file has its entry, and the sitemap has exactly the pages that are to be found', () => {
  const files = ['', 'companions/', 'events/', 'techniques/'].flatMap((dir) => readdirSync(new URL(`../${dir}`, import.meta.url)).map((f) => dir + f)).filter((f) => f.endsWith('.html')).sort();
  assert.deepEqual(pages.map((p) => p.file).sort(), files);
  const inSitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual([...inSitemap].sort(), listed.map((p) => origin + p.path).sort());
  for (const p of listed) assert.ok(!redirects.includes(p.path), `${p.path} leads elsewhere`);
});

test('every title is its own and short enough to be shown; so is every description of a page that is listed', () => {
  for (const [name, values] of [['title', all.map(titleOf)], ['description', all.map((p) => meta(p, 'description'))]]) assert.deepEqual(values.filter((v, i) => values.indexOf(v) !== i), [], `the same ${name} twice`);
  for (const p of listed) {
    const title = titleOf(p), text = meta(p, 'description');
    assert.ok(title.length >= 30 && title.length <= 60, `${p.file}: title of ${title.length}`);
    assert.ok(text.length >= (p.file.startsWith('events/') ? 110 : 120) && text.length <= 155, `${p.file}: description of ${text.length}`);
    assert.match(title, /TKDflow/, p.file); assert.doesNotMatch(title + text, /!/, p.file);
    assert.equal(meta(p, 'og:title'), title, p.file); assert.equal(meta(p, 'og:description'), text, p.file);
  }
});

const STYLE = { wt: /\bpoomsae\b/, itf: /\bITF pattern \(tul\)/, ata: /\bATA form\b/ };
test('a lesson is found by its number, its Korean name, the word its style uses and its belt', () => {
  for (const f of forms) {
    const p = at(f.lessonUrl), title = titleOf(p), text = meta(p, 'description'), n = /^태극 (\d)장$/.exec(f.koreanName)?.[1];
    assert.ok(title.startsWith(n ? `Taegeuk ${n} (${f.name.replace('Taegeuk ', '')}) ` : `${f.name} `), title);
    assert.match(title, STYLE[f.category], f.id); assert.ok(title.includes(` ${f.belt} belts`), title);
    if (/^\d\w\w Dan/.test(f.beltLabel)) assert.ok(title.includes(f.beltLabel.replace(' Dan+', ' dan ')), title);
    assert.ok(text.startsWith(n ? `${f.name} (Taegeuk ${n}) ` : `${f.name} `), text);
  }
});

test('a text version says that it has a picture chart to print, and does not promise what the lesson has', () => {
  for (const f of forms) {
    const p = at(`companions/${f.id}.html`), title = titleOf(p), text = meta(p, 'description');
    assert.match(title, /: picture chart and text — TKDflow$/); assert.equal(title.split(/ (?:poomsae|ITF|ATA)|: /)[0], titleOf(at(f.lessonUrl)).split(/ (?:poomsae|ITF|ATA)/)[0], 'the same name as the lesson');
    assert.doesNotMatch(title, /step|moves|3D|belt/); assert.match(text, /^Printable picture chart of /);
  }
});

// The picture says “30 movements” and the lesson has 52 poses: both are true, but a shared link has no room to say why they differ.
test('a shared link gives no other number than its picture', () => {
  const numbers = (s) => [...s.matchAll(/(\d+) (?:\w+ )?(?:poses|counts|movements|moves|steps)\b/g)].map((m) => m[1]);
  for (const f of forms) for (const file of [f.lessonUrl, `companions/${f.id}.html`]) {
    const p = at(file), picture = numbers(meta(p, 'og:image:alt'));
    assert.equal(picture.length, 1, `${file}: the count on the picture`);
    assert.deepEqual(numbers(`${meta(p, 'og:title')} ${meta(p, 'og:description')}`).filter((n) => n !== picture[0]), [], file);
  }
});

test('who comes for “Taegeuk 1” sees it right below the name of the form, and the name itself stays', () => {
  for (const f of forms) {
    const { main } = at(f.lessonUrl), n = /^태극 (\d)장$/.exec(f.koreanName)?.[1], line = /<\/h1>\s*<p class="lesson-line">([^<]+)<\/p>/.exec(main)[1];
    assert.deepEqual(line.match(/Taegeuk \d/g) ?? [], n ? [`Taegeuk ${n}`] : [], f.id); if (n) assert.ok(line.startsWith(`Taegeuk ${n} · `), f.id);
    assert.ok(main.includes(`<h1>${f.name} <span class="kr-title" lang="ko">${f.koreanName}</span></h1>`), f.id);
  }
});

test('data for search engines: the site’s name on the start page, the way to every page below a section, nothing else', () => {
  for (const p of all) {
    const data = dataOf(p);
    assert.equal((p.html.match(/<script(?![^>]*\bsrc=)/g) || []).length, data.length, p.file); assert.ok(data.length <= 1, p.file);
    if (p.noindex) { assert.equal(data.length, 0, `${p.file} is not to be listed`); continue; }
    if (!data.length) continue;
    const [d] = data; assert.equal(d['@context'], 'https://schema.org');
    if (p.path === '/') { assert.deepEqual([d['@type'], d.name, d.url, d.publisher['@type'], d.publisher.name], ['WebSite', 'TKDflow', `${origin}/`, 'Organization', 'TKDflow']); assert.equal(meta(p, 'og:site_name'), d.name); assert.ok(read(d.publisher.logo.replace(`${origin}/`, '')).startsWith('<svg')); continue; }
    assert.equal(d['@type'], 'BreadcrumbList', p.file);
    const steps = d.itemListElement; assert.ok(steps.length >= 2, p.file); assert.deepEqual(steps.map((s) => s.position), steps.map((s, i) => i + 1));
    // Every step is a page that is listed, the last one this page; and a visitor finds each name and each link on the page.
    for (const s of steps) assert.ok(listed.some((q) => origin + q.path === s.item), `${p.file}: ${s.item}`);
    assert.equal(steps.at(-1).item, origin + p.path); assert.ok(plain(p.main.slice(p.main.indexOf('<h1'))).replace(/^<h1[^>]*>/, '').startsWith(steps.at(-1).name), `${p.file}: ${steps.at(-1).name}`);
    for (const s of steps.slice(0, -1)) { const link = [...p.html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]*)/g)].filter((m) => origin + m[1] === s.item).map((m) => plain(m[2]).toLowerCase()); assert.ok(link.some((t) => t.startsWith(s.name.toLowerCase())), `${p.file}: ${s.name}`); }
  }
  assert.equal(dataOf(at('index.html')).length, 1);
  assert.deepEqual(dataOf(at('companions/koryo.html'))[0].itemListElement.map((s) => s.name), ['Forms Library', 'Read and print companions', 'Koryo']);
  for (const f of forms) assert.equal(dataOf(at(f.lessonUrl))[0].itemListElement.length, 2, f.id);
});

test('a name with a sign of HTML in it cannot end the data block, and is written as a visitor reads it', () => {
  const page = { file: 'x.html', key: 'forms', path: '/x.html' };
  assert.equal(structuredData(page, '<h1 id="a">Questions &amp; answers <span lang="ko">가</span></h1>').itemListElement[1].name, 'Questions & answers');
  for (const p of all) for (const [, text] of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.ok(!text.includes('<') && !text.includes('&amp;'), p.file);
});

test('pages that are not to be listed say so where it can be read: noindex in the page, no entry in the sitemap, not blocked in robots.txt', () => {
  assert.deepEqual(all.filter((p) => p.noindex).map((p) => p.file).sort(), ['404.html', 'auth.html', 'forum.html', 'learning.html', 'lesson-help.html', 'profile.html', 'search.html']);
  for (const p of all) assert.equal(/<meta name="robots" content="noindex">/.test(p.head), !!p.noindex, p.file);
  const robots = read('robots.txt').replace(/#.*/g, '');
  assert.deepEqual([...robots.matchAll(/^Disallow:[ \t]*(.*)$/gm)].map((m) => m[1].trim()).filter(Boolean), [], 'a blocked page cannot say that it is not to be listed');
  assert.match(robots, /^Sitemap: https:\/\/tkdflow\.com\/sitemap\.xml$/m);
});

test('an address with filters, a pose or a topic leads to the page itself: one canonical address without them, and no script changes it', () => {
  for (const p of listed) assert.deepEqual([...p.head.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]), [origin + p.path], p.file);
  for (const dir of ['js', 'js/lib', 'js/pages']) for (const f of readdirSync(new URL(`../${dir}`, import.meta.url)).filter((n) => n.endsWith('.js'))) assert.doesNotMatch(read(`${dir}/${f}`), /rel=.?canonical|name=.?robots/, f);
});

test('headings: one h1, before every other heading, and no level is left out', () => {
  for (const p of all) {
    const levels = [...p.html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    assert.equal(levels[0], 1, p.file); assert.equal(levels.filter((n) => n === 1).length, 1, p.file);
    levels.forEach((n, i) => assert.ok(!i || n <= levels[i - 1] + 1, `${p.file}: h${levels[i - 1]} is followed by h${n}`));
  }
});

test('the site’s own search keeps the short names of the pages, not the titles made for search engines', () => {
  const found = JSON.parse(read('data/search-index.json')).pages, named = all.filter((p) => p.name);
  assert.ok(named.length > 10);
  for (const p of named) { assert.notEqual(p.name, titleOf(p).replace(/ — TKDflow$/, ''), `${p.file}: a name that says the same is not needed`); const entry = found.find((q) => q.url === p.path); if (entry) assert.equal(entry.title, p.name, p.file); }
});

test('the name that the site’s own search shows is the one a visitor then reads on the page', () => {
  const words = (s) => plain(s.replace(/<[^>]+>/g, '')).toLowerCase().match(/[\p{L}\p{N}’]+/gu).filter((w) => !['taekwondo', 'tkdflow'].includes(w));
  for (const p of all.filter((q) => q.name)) {
    const name = words(p.name), heading = words(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(p.main)[1]);
    assert.ok(heading.filter((w) => name.includes(w)).length > heading.length / 2, `${p.file}: “${p.name}” leads to “${heading.join(' ')}”`);
  }
});
