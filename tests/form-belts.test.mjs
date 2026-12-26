/* The typical belt of each form, and what the names and numbers of the ITF patterns stand for: one source each (data/forms.json and
   data/form-notes.json), the same words on the lesson and its text version, and nothing of it in the way of a search. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyState, stateFromParams, firstItfForm, DEFAULT_STATE } from '../js/lib/catalog.js';
import { typicalBelt, beltLine, usualBelt } from '../scripts/form-notes.mjs';
import { lessonDescription } from '../scripts/sync-layout.mjs';
import { prepareSite, searchSite } from '../js/lib/site-search.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const forms = JSON.parse(read('data/forms.json')), notes = JSON.parse(read('data/form-notes.json'));
const byId = (id) => forms.find((f) => f.id === id);
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const hero = (file) => { const html = read(file), at = html.indexOf('page-hero'); return plain(html.slice(html.indexOf('>', at) + 1, html.indexOf('</main>', at))); };
const found = (q, over = {}) => applyState(forms, { ...DEFAULT_STATE, q, ...over }).map((f) => f.id);

// Typed a second time, and not from data/belts.json. belts.html names the papers with the belts of the ten geups; Taegeuk 2 to 8 are for the 7th to the
// 1st, and Taegeuk 1 is for the three before.
const WT = {
  'taegeuk-2': [7, 'yellow', 'green'], 'taegeuk-3': [6, 'green'], 'taegeuk-4': [5, 'green', 'blue'], 'taegeuk-5': [4, 'blue'],
  'taegeuk-6': [3, 'blue', 'red'], 'taegeuk-7': [2, 'red'], 'taegeuk-8': [1, 'red', 'black'],
};
// ITF, chapter on patterns, p. 7 (itf-tkd.org); By-Laws § 8.2 (itftkd.sport); syllabus sheets of ITFNZ, pp. 3–8.
const ITF = {
  'chon-ji': [9, 'white', 'yellow'], 'dan-gun': [8, 'yellow'], 'do-san': [7, 'yellow', 'green'],
  'won-hyo': [6, 'green'], 'yul-gok': [5, 'green', 'blue'], 'joong-gun': [4, 'blue'],
};

const nth = (n) => `${n}${['st', 'nd', 'rd'][n - 1] || 'th'}`;
/** The forms of a grade in both styles, WT first: Taegeuk 1 is also the form of the 9th and the 8th geup. */
const ofGrade = (grade) => [grade === 9 || grade === 8 ? 'taegeuk-1' : null, ...[WT, ITF].flatMap((style) => Object.keys(style).filter((id) => style[id][0] === grade))].filter(Boolean);

test('the WT and ITF forms have the belts and grades of the two tables, a grade finds the forms of both styles, and the belt filter files them under the main color', () => {
  assert.deepEqual(forms.filter((f) => f.category === 'itf').map((f) => f.id), Object.keys(ITF));
  assert.deepEqual(forms.filter((f) => /^taegeuk-/.test(f.id)).map((f) => f.id), ['taegeuk-1', ...Object.keys(WT)]);
  for (const [style, grade] of [[WT, 'geup'], [ITF, 'gup']]) for (const [id, [n, color, stripe]] of Object.entries(style)) {
    const f = byId(id);
    assert.equal(typicalBelt(f), `${color}${stripe ? ` with a ${stripe} stripe` : ''} (${nth(n)} ${grade})`, id);
    assert.equal(f.belt, color, id);
    if (style === ITF) assert.deepEqual(f.tags, ['ITF', `${n}th Gup`], id);
    for (const q of [`${nth(n)} gup`, `${nth(n)} geup`]) assert.deepEqual(found(q), ofGrade(n), q);
    assert.deepEqual(found(`${nth(n)} geup`, { org: f.category }), [ofGrade(n).find((other) => byId(other).category === f.category)], id);
  }
  assert.deepEqual([9, 8, 7, 1].map(ofGrade), [['taegeuk-1', 'chon-ji'], ['taegeuk-1', 'dan-gun'], ['taegeuk-2', 'do-san'], ['taegeuk-8']]);
  assert.equal(typicalBelt(byId('taegeuk-1')), 'white or yellow (10th to 8th geup)');
  const filtered = (search) => applyState(forms, stateFromParams(search)).map((f) => f.id);   // links from before keep their meaning
  assert.deepEqual(filtered('?org=itf&belt=white'), ['chon-ji']);
  assert.deepEqual(filtered('?org=itf&belt=yellow'), ['dan-gun', 'do-san']);
  assert.deepEqual(filtered('?org=itf&belt=green'), ['won-hyo', 'yul-gok']);
  assert.deepEqual(filtered('?org=itf&belt=blue'), ['joong-gun']);
  for (const [belt, ids] of Object.entries({ white: ['taegeuk-1'], yellow: ['taegeuk-1', 'taegeuk-2'], green: ['taegeuk-3', 'taegeuk-4'], blue: ['taegeuk-5', 'taegeuk-6'], red: ['taegeuk-7', 'taegeuk-8'] })) assert.deepEqual(filtered(`?org=wt&belt=${belt}`), ids, belt);
});

test('the color of a stripe is found with the word stripe, and does not make a white belt a yellow one', () => {
  assert.ok(!found('yellow belt').includes('chon-ji')); assert.ok(!found('blue').includes('yul-gok')); assert.ok(!found('blue').includes('taegeuk-4')); assert.ok(!found('black belt').includes('taegeuk-8'));
  for (const q of ['white with a yellow stripe', 'white belt with yellow stripe', 'White Belt, Yellow Stripe', 'white belt yellow stripes']) assert.deepEqual(found(q), ['taegeuk-1', 'chon-ji'], q);
  for (const q of ['yellow stripe', 'yellow-stripe', 'yellow striped belt', 'yellow stripe belt', 'yellow str', 'what is the form for a yellow stripe']) assert.deepEqual(found(q), ['taegeuk-1', 'chon-ji'], q);
  for (const [q, ids] of Object.entries({ 'green stripe': ['taegeuk-2', 'do-san'], 'blue stripe': ['taegeuk-4', 'yul-gok'], 'red stripe': ['taegeuk-6'], 'black stripe': ['taegeuk-8'] })) assert.deepEqual(found(q), ids, q);
  // No white belt here has another stripe than a yellow one. Who asks for that still finds the first forms, not an empty page.
  for (const q of ['white belt black stripe', 'white belt red stripe', 'white belt green stripe', 'white belt with a black stripe']) assert.deepEqual(found(q), ['taegeuk-1', 'chon-ji', 'songahm-1'], q);
  // “Yellow belt stripe” is a yellow belt with some stripe. The library has no ITF pattern for a blue or a red belt with one.
  for (const [q, ids] of Object.entries({ 'yellow belt stripe': ['taegeuk-2', 'do-san'], 'green belt stripe': ['taegeuk-4', 'yul-gok'], 'blue belt stripe': ['taegeuk-6'], 'red belt stripe': ['taegeuk-8'], 'itf blue belt stripe': [] })) assert.deepEqual(found(q), ids, q);
  assert.deepEqual(found('striped belt'), ['taegeuk-1', 'taegeuk-2', 'taegeuk-4', 'taegeuk-6', 'taegeuk-8', 'chon-ji', 'do-san', 'yul-gok']);
});

test('what stands on the page of a belt finds its form in both styles, and the words “pre-dan” still find Taegeuk 8', () => {
  for (const [q, ids] of Object.entries({ 'yellow belt green stripe': ['taegeuk-2', 'do-san'], 'yellow with a green stripe': ['taegeuk-2', 'do-san'], 'green belt with a blue stripe': ['taegeuk-4', 'yul-gok'], 'blue belt red stripe': ['taegeuk-6'], 'red belt black stripe': ['taegeuk-8'],
    'blue belt': ['taegeuk-5', 'taegeuk-6', 'joong-gun'], 'yellow belt green stripe (7th geup)': ['taegeuk-2', 'do-san'], 'wt yellow belt green stripe': ['taegeuk-2'], 'itf yellow belt green stripe': ['do-san'], 'white or yellow belt': ['taegeuk-1'],
    'pre-dan': ['taegeuk-8'], 'pre dan': ['taegeuk-8'], 'predan form': ['taegeuk-8'], 'red belt pre-dan': ['taegeuk-8'] })) assert.deepEqual(found(q), ids, q);
});

test('the search of the whole site shows the lessons of both styles for the words of a belt, beside the pages of that belt', () => {
  const site = prepareSite(JSON.parse(read('data/search-index.json')));
  for (const [q, ids] of Object.entries({ 'yellow belt green stripe': ['taegeuk-2', 'do-san'], 'red belt black stripe': ['taegeuk-8'], 'blue belt': ['taegeuk-5', 'taegeuk-6', 'joong-gun'], '7th geup': ['taegeuk-2', 'do-san'], '7th gup': ['taegeuk-2', 'do-san'], 'pre-dan': ['taegeuk-8'] })) {
    const { groups } = searchSite(site, q), hrefs = (id) => (groups.find((g) => g.id === id)?.items || []).map((item) => item.href);
    assert.deepEqual(hrefs('lessons'), ids.map((id) => `/${id}.html`), q);
    if (q !== 'pre-dan') assert.ok(hrefs('belts').includes({ 'taegeuk-2': '/belts/wt-yellow-green.html', 'taegeuk-5': '/belts/wt-blue.html', 'taegeuk-8': '/belts/wt-red-black.html' }[ids[0]]), q);
  }
});

test('the number of a form is not taken for a grade: “what belt is taegeuk 8” is about that one, and a poom is no geup', () => {
  for (let n = 1; n <= 8; n++) for (const q of [`taegeuk ${n} belt`, `what belt is taegeuk ${n}`, `poomsae ${n}`, `taegeuk ${n} belt color`]) assert.deepEqual(found(q), [`taegeuk-${n}`], q);
  assert.deepEqual(['1st poom', '2nd poom', '3rd poom'].map((q) => found(q)), [['koryo'], ['keumgang'], ['taebaek']]);
});

test('a grade is found in every spelling, and brings no form that only has the figure somewhere', () => {
  for (let n = 1; n <= 9; n++) for (const q of [`gup ${n}`, `kup ${n}`, `geup ${n}`, `${n}. kup`, `${n}.kup`, `${n}kup`, `${n}gup`, `gup ${n} form`]) assert.deepEqual(found(q), ofGrade(n), q);
});

test('a search for the 10th gup shows the first ITF pattern, and the page can say that it comes one grade later', () => {
  const said = (over) => firstItfForm(forms, { ...DEFAULT_STATE, ...over })?.id ?? null;
  for (const q of ['10th gup', '10 kup', 'tenth geup', '10th gup form', 'gup 10', 'kup 10', '10. kup', '10.kup', '10kup', '10th', '10th and 9th gup', '9th and 10th gup', 'itf 10th gup', 'what is the 10th gup pattern']) { assert.ok(found(q).includes('chon-ji'), q); assert.equal(said({ q }), 'chon-ji', q); }
  assert.equal(said({ q: '10th gup', org: 'itf' }), 'chon-ji');
  for (const over of [{}, { q: '10th gup', org: 'wt' }, { q: '9th gup' }, { q: '110 gup' }, { q: '10th dan' }, { q: 'white belt' },
    // Another style, or a form of one, is another question.
    ...['taegeuk 10th gup', 'wt 10th gup', '10th gup poomsae', 'songahm 10th gup', 'ata 10th gup', '10th gup koryo', 'taegeuk gup 10'].map((q) => ({ q }))]) assert.equal(said(over), null, JSON.stringify(over));
});

test('every lesson and its text version say the typical belt in one line, the first form of a style that it is the first, from the library’s data and without JavaScript', () => {
  assert.equal(typicalBelt(byId('songahm-2')), 'orange');
  assert.equal(typicalBelt(byId('koryo')), 'black (1st dan or higher)'); assert.equal(typicalBelt(byId('taegeuk-8')), 'red with a black stripe (1st geup)');
  for (const f of forms) {
    assert.match(typicalBelt(f), /^(?:white or yellow|(?:white|orange|yellow|green|blue|red|black)(?: with a \w+ stripe)?)(?: \([^()]+\))?$/, f.id);
    assert.ok(typicalBelt(f).startsWith((f.first?.belts || [f.belt]).join(' or ')), `${f.id}: the filter and the line name the same colors`);
    for (const file of [f.lessonUrl, `companions/${f.id}.html`]) {
      assert.equal(hero(file).split(`${beltLine(f).join(': ')}. Schools differ.`).length, 2, `${file}: once`);
    }
    if (!f.first) assert.deepEqual(beltLine(f), ['Typical belt', typicalBelt(f)]);
  }
  assert.deepEqual(['taegeuk-1', 'chon-ji', 'songahm-1'].map((id) => beltLine(byId(id)).join(': ')), ['First WT form: usually learned as a white or yellow belt',
    'First ITF pattern: usually learned as a white belt with a yellow stripe (9th gup)', 'First ATA form: usually learned as a white belt']);
});

test('the line under the name of a lesson says the usual belt in a few words, the same color as the longer line, or that the form is the first one', () => {
  assert.equal(usualBelt(byId('koryo')), '1st dan black belt'); assert.equal(usualBelt(byId('chon-ji')), 'white belt, yellow stripe'); assert.equal(usualBelt(byId('taegeuk-8')), 'red belt, black stripe'); assert.equal(usualBelt(byId('taegeuk-2')), 'yellow belt, green stripe');
  const line = (f) => /<p class="lesson-line">([^<]+)<\/p>/.exec(read(f.lessonUrl))[1];
  for (const f of forms) {
    assert.ok(usualBelt(f).includes(f.belt) && usualBelt(f).length <= 26, f.id);
    if (!f.first) assert.ok(line(f).includes(` · usually ${usualBelt(f)} · `), f.id);
  }
  assert.deepEqual(['taegeuk-1', 'chon-ji', 'songahm-1'].map((id) => line(byId(id))), ['First WT form · 18 movements', 'First ITF pattern · 19 movements', 'First ATA form · 18 movements']);
});

test('the note under the belt filter tells where a belt with a stripe is, and Start here lists the sources of the ITF belts', () => {
  assert.match(plain(read('forms.html').match(/<p class="filter-note" id="belt-note">(.*?)<\/p>/)[1]), /stripe/);
  const page = read('start-here.html'), sources = page.slice(page.indexOf('id="sh-sources"'));
  for (const name of ['120023-patterns.pdf', 'By-Laws-Version-1-2025-clean-ENG.pdf', 'Syllabus-Check-Sheets.pdf']) assert.match(sources, new RegExp(`href="https://[^"]+/${name}"`), name);
});

test('the ITF lessons give name and number together, the same in the text version, with the sources on the page', () => {
  let seen = 0;
  for (const [id, note] of Object.entries(notes.forms).filter(([id]) => ITF[id])) {
    const f = byId(id), text = `${f.description} ${note.text}`;
    seen += 1; assert.match(text, new RegExp(`\\b${f.moves}\\b`), `${id}: the number`);
    assert.ok(note.sources.length >= 3, id);
    for (const file of [f.lessonUrl, `companions/${id}.html`]) {
      const html = read(file);
      assert.equal(plain(html).split(text).length, 2, `${file}: once`);
      for (const s of note.sources) { assert.match(s.url, /^https:\/\//); assert.ok(html.includes(`href="${s.url.replace(/&/g, '&amp;')}"`), `${file}: ${s.url}`); }
    }
  }
  assert.equal(seen, 6);
  assert.match(byId('yul-gok').description, /pen name/); assert.match(byId('joong-gun').description, /Ito Hirobumi/);
  assert.deepEqual(found('hiro-bumi ito'), ['joong-gun'], 'the ITF spelling finds it too');
});

test('what the numbers stand for is not in the text that the library searches', () => {
  for (const q of ['30', 'map', 'latitude', '2333', '1910']) assert.deepEqual(found(q), [], q);
});

test('the description for search engines names the belt of every form with its stripe, and the grade only where the whole stays short', () => {
  const pages = JSON.parse(read('layout/pages.json')).pages;
  let graded = 0;
  for (const f of forms) {
    const page = pages.find((p) => p.file === f.lessonUrl), said = lessonDescription(f, page), belt = typicalBelt(f), whole = `${page.description} Typical belt: ${belt}.`;
    assert.ok(said.length <= 155, `${f.id}: ${said.length}`);
    assert.equal(said, whole.length <= 155 ? whole : `${page.description} Typical belt: ${belt.replace(/ \(.*/, '')}.`, f.id);
    if (said.endsWith(').')) graded++;
    assert.equal(plain(read(f.lessonUrl).match(/<meta name="description" content="([^"]*)">/)[1]), said, f.id);
  }
  assert.ok(graded > 0 && graded < forms.length);
  assert.equal(lessonDescription(byId('koryo'), { description: 'x'.repeat(150) }), 'x'.repeat(150), 'no belt at all where even that is too long');
});
