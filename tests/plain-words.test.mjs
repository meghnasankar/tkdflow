/* The words of docs/words.md: one name for each thing, and no word that only insiders understand. What counts is what a visitor
   reads: the text of the pages, the attributes that are read out, the texts of the scripts and the data that pages show. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { numberName, titleOf } from '../js/lib/form-name.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const pages = JSON.parse(read('layout/pages.json')).pages.map((p) => p.file), forms = JSON.parse(read('data/forms.json'));

const OLD = ['(?:study|animation) (?:pose|position|mark)s?', 'reference (?:count|edition|performance)s?', 'official (?:movement )?counts?', 'counted movements?', 'movement (?:reference|sequence)s?',
  '(?:lesson )?companions?', 'catalog(?:s|ed|ue|ues|ued)?', 'curriculum order', '3D visuali[sz]ations?', 'step-through', 'study aids?', 'cross-?checks?', 'laterality', 'corroboration',
  'technique groups?', 'editorial guidance', 'study space', 'explore', 'comprehensive', 'taekwondo journey', 'belt test plans?'];
const OLD_WORDS = new RegExp(`\\b(?:${OLD.join('|')})\\b`, 'gi');

/* Places that keep a word, each with its reason. */
const KEPT = [
  ['about.html', 'animation pose', 'the notice about data: its words stay exact'],
  ['about.html', 'study positions', 'the notice about data: its words stay exact'],
  ['js/lib/lesson-help-model.js', 'animation pose', 'the list of the moderators'],
  ['js/lib/discussions.js', 'study pose', 'the old words of a guide that is stored so: they are replaced'],
];
const kept = (file, word) => KEPT.some(([f, w]) => f === file && w === word.toLowerCase());

/** What a visitor reads or hears of a page. An address is no text. */
function words(html) {
  const text = html.replace(/<!--[^]*?-->/g, ' ').replace(/<(script|style)\b[^]*?<\/\1>/g, ' ');
  const attributes = [...text.matchAll(/ (?:aria-label|alt|placeholder|title|content)="([^"]*)"/g)].map((m) => m[1]).filter((s) => !/^https?:/.test(s));
  return [text.replace(/<[^>]+>/g, ' '), ...attributes].join(' | ').replace(/\s+/g, ' ');
}
/** The texts of a script: its strings with a space in them. Comments and names in the code are not for visitors. */
const strings = (js) => [...js.replace(/\/\*[^]*?\*\//g, ' ').replace(/(^|\s)\/\/.*$/gm, ' ').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)]
  .map((m) => m[1] ?? m[2] ?? m[3]).filter((s) => s.includes(' ')).map((s) => s.replace(/\/[\w./-]+/g, ' ')).join(' | ');
const found = (file, text) => [...text.matchAll(OLD_WORDS)].filter((m) => !kept(file, m[0])).map((m) => `${file}: “${m[0]}” in “${text.slice(Math.max(0, m.index - 40), m.index + 50)}”`);

test('no page has a word that docs/words.md replaces', () => {
  assert.ok(pages.length > 100);
  assert.deepEqual(pages.flatMap((file) => found(file, words(read(file)))), []);
  for (const [file, word] of KEPT) assert.ok(read(file).toLowerCase().includes(word), `${file} has no “${word}” any more: take it out of KEPT`);
});

test('nor has a text that a script or a data file puts on a page', () => {
  const scripts = ['js/pages', 'js/lib'].flatMap((dir) => readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `${dir}/${f}`));
  assert.ok(scripts.length > 60);
  assert.deepEqual(scripts.flatMap((file) => found(file, strings(read(file)))), []);
  assert.deepEqual(found('data/community.json', JSON.parse(read('data/community.json')).posts.flatMap((p) => [p.kind, p.title, p.body, ...p.tags]).join(' | ')), []);
});

test('a link to the belt test checklist does not call it a plan: the plan is the page that plans the days', () => {
  let links = 0;
  for (const file of pages) for (const [, text] of read(file).matchAll(/<a\b[^>]*href="\/?belt-test\.html[^"]*"[^>]*>([^]*?)<\/a>/g)) { links++; assert.doesNotMatch(text, /\bplan\b/i, file); }
  assert.ok(links > 100);
});

test('the test itself finds the old words, and does not take an address or a comment for a text', () => {
  assert.equal(found('x', words('<p>52 study <b>poses</b></p>')).length, 1); assert.equal(found('x', words('<a aria-label="Lesson companion" href="/companions/koryo.html">Print</a><!-- catalog -->')).length, 1);
  assert.equal(found('x', strings("/* the catalog */ const catalog = 'catalog'; say('The catalog is empty'); // study pose")).length, 1);
});

test('a Taegeuk form has its number first, in the one name that every page uses', () => {
  const taegeuk = forms.filter((f) => f.id.startsWith('taegeuk-'));
  assert.deepEqual(taegeuk.map(titleOf), ['Il', 'Yi', 'Sam', 'Sa', 'Oh', 'Yuk', 'Chil', 'Pal'].map((name, i) => `Taegeuk ${i + 1} (${name} Jang)`));
  for (const f of forms.filter((x) => !taegeuk.includes(x))) { assert.equal(titleOf(f), f.name); assert.equal(numberName(f.id), ''); }
  assert.equal(titleOf({ id: 'taegeuk-1', name: titleOf(taegeuk[0]) }), 'Taegeuk 1 (Il Jang)', 'a name that is made already stays as it is');
  for (const f of taegeuk) assert.ok(read(f.lessonUrl).includes(`<h1>${titleOf(f)} <span class="kr-title" lang="ko">${f.koreanName}</span></h1>`), f.id);
});

test('links and lists do not go back to the Korean name alone', () => {
  // The glossary teaches the Korean names, the area of the theory questions asks for them, and the page of a technique follows with its own list.
  for (const file of pages.filter((p) => !/^(?:techniques\/|glossary|words|theory)/.test(p))) {
    const labels = [...read(file).matchAll(/<(a|option|h1|h2|h3|th)\b[^>]*>([^]*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, ' ').trim());
    assert.deepEqual(labels.filter((s) => /^Taegeuk (?:Il|Yi|Sam|Sa|Oh|Yuk|Chil|Pal) Jang/.test(s)), [], file);
  }
});

test('kihap is explained once, where it comes first', () => {
  const meaning = '(a short shout)';
  for (const f of forms) {
    const html = read(`companions/${f.id}.html`), n = html.split(meaning).length - 1;
    assert.equal(n, html.includes('class="cp-kihap"') ? 1 : 0, f.id);
    if (n) assert.ok(html.indexOf(meaning) - html.indexOf('class="cp-kihap"') < 80, `${f.id}: at the first one`);
  }
  assert.match(read('js/pages/lesson-player.js'), /i === firstKihap \? h\('span', \{ class: 'kihap-meaning' \}, ' \(a short shout\)'\)/);
  assert.match(read('js/pages/techniques.js'), /\(a short shout\)/);
});

test('the link to the part about movements in Start here has the same words on every page, and About promises only the forms that are here', () => {
  const links = pages.flatMap((file) => [...read(file).matchAll(/<a href="\/start-here\.html#sh-reading">([^<]+)<\/a>/g)].map((m) => [file, m[1]]));
  assert.ok(links.length >= forms.length + 2);
  assert.deepEqual(links.filter(([, label]) => label !== 'How to read movements and directions'), []);
  assert.match(read('about.html'), /a 3D figure shows every form in the library, one movement at a time/); assert.ok(forms.every((f) => f.lessonUrl));
});
