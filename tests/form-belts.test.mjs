/* The typical belt of each form, and what the names and numbers of the ITF patterns stand for: one source each (data/forms.json and
   data/form-notes.json), the same words on the lesson and its text version, and nothing of it in the way of a search. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyState, stateFromParams, firstItfForm, DEFAULT_STATE } from '../js/lib/catalog.js';
import { typicalBelt, beltLine, usualBelt } from '../scripts/form-notes.mjs';
import { lessonDescription } from '../scripts/sync-layout.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const forms = JSON.parse(read('data/forms.json')), notes = JSON.parse(read('data/form-notes.json'));
const byId = (id) => forms.find((f) => f.id === id);
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const hero = (file) => { const html = read(file), at = html.indexOf('page-hero'); return plain(html.slice(html.indexOf('>', at) + 1, html.indexOf('</main>', at))); };
const found = (q, over = {}) => applyState(forms, { ...DEFAULT_STATE, q, ...over }).map((f) => f.id);

// ITF, chapter on patterns, p. 7 (itf-tkd.org); By-Laws § 8.2 (itftkd.sport); syllabus sheets of ITFNZ, pp. 3–8.
const ITF = {
  'chon-ji': [9, 'white', 'yellow'], 'dan-gun': [8, 'yellow'], 'do-san': [7, 'yellow', 'green'],
  'won-hyo': [6, 'green'], 'yul-gok': [5, 'green', 'blue'], 'joong-gun': [4, 'blue'],
};

test('the ITF patterns have the belts and grades of the ITF table, and the belt filter files them under the main color', () => {
  assert.deepEqual(forms.filter((f) => f.category === 'itf').map((f) => f.id), Object.keys(ITF));
  for (const [id, [gup, color, stripe]] of Object.entries(ITF)) {
    const f = byId(id);
    assert.equal(typicalBelt(f), `${color}${stripe ? ` with a ${stripe} stripe` : ''} (${gup}th gup)`, id);
    assert.equal(f.belt, color, id);
    assert.deepEqual(f.tags, ['ITF', `${gup}th Gup`], id);
    assert.deepEqual(found(`${gup}th gup`), [id]);
  }
  const filtered = (search) => applyState(forms, stateFromParams(search)).map((f) => f.id);   // links from before keep their meaning
  assert.deepEqual(filtered('?org=itf&belt=white'), ['chon-ji']);
  assert.deepEqual(filtered('?org=itf&belt=yellow'), ['dan-gun', 'do-san']);
  assert.deepEqual(filtered('?org=itf&belt=green'), ['won-hyo', 'yul-gok']);
  assert.deepEqual(filtered('?org=itf&belt=blue'), ['joong-gun']);
});

test('the color of a stripe is found with the word stripe, and does not make a white belt a yellow one', () => {
  assert.ok(!found('yellow belt').includes('chon-ji')); assert.ok(!found('blue').includes('yul-gok'));
  for (const q of ['white with a yellow stripe', 'white belt with yellow stripe', 'White Belt, Yellow Stripe', 'white belt yellow stripes']) assert.deepEqual(found(q), ['chon-ji'], q);
  for (const q of ['yellow stripe', 'yellow-stripe', 'yellow striped belt', 'yellow stripe belt', 'yellow str', 'what is the form for a yellow stripe']) assert.deepEqual(found(q), ['chon-ji'], q);
  assert.deepEqual(found('green stripe'), ['do-san']); assert.deepEqual(found('blue stripe'), ['yul-gok']); assert.deepEqual(found('red stripe'), []);
  // “Yellow belt stripe” is a yellow belt with some stripe, and the library has no blue belt with one.
  assert.deepEqual(found('yellow belt stripe'), ['do-san']); assert.deepEqual(found('green belt stripe'), ['yul-gok']); assert.deepEqual(found('blue belt stripe'), []);
  assert.deepEqual(found('striped belt'), ['chon-ji', 'do-san', 'yul-gok']);
});

test('a grade is found in every spelling, and brings no form that only has the figure somewhere', () => {
  for (const [id, [gup]] of Object.entries(ITF)) for (const q of [`gup ${gup}`, `kup ${gup}`, `${gup}. kup`, `${gup}.kup`, `${gup}kup`, `${gup}gup`, `gup ${gup} form`]) assert.deepEqual(found(q), [id], q);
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
  assert.equal(typicalBelt(byId('taegeuk-1')), 'yellow'); assert.equal(typicalBelt(byId('songahm-2')), 'orange');
  assert.equal(typicalBelt(byId('koryo')), 'black (1st dan or higher)'); assert.equal(typicalBelt(byId('taegeuk-8')), 'red (pre-dan, the last grade before black belt)');
  for (const f of forms) {
    assert.match(typicalBelt(f), /^(?:white|orange|yellow|green|blue|red|black)(?: with a \w+ stripe)?(?: \([^()]+\))?$/, f.id);
    assert.ok(typicalBelt(f).startsWith(f.belt), `${f.id}: the filter and the line name one color`);
    for (const file of [f.lessonUrl, `companions/${f.id}.html`]) {
      assert.equal(hero(file).split(`${beltLine(f).join(': ')}. Schools differ.`).length, 2, `${file}: once`);
    }
    if (!f.first) assert.deepEqual(beltLine(f), ['Typical belt', typicalBelt(f)]);
  }
  assert.deepEqual(['taegeuk-1', 'chon-ji', 'songahm-1'].map((id) => beltLine(byId(id)).join(': ')), ['First WT form: usually learned as a white or yellow belt',
    'First ITF pattern: usually learned as a white belt with a yellow stripe (9th gup)', 'First ATA form: usually learned as a white belt']);
});

test('the line under the name of a lesson says the usual belt in a few words, the same color as the longer line, or that the form is the first one', () => {
  assert.equal(usualBelt(byId('koryo')), '1st dan black belt'); assert.equal(usualBelt(byId('chon-ji')), 'white belt, yellow stripe'); assert.equal(usualBelt(byId('taegeuk-8')), 'red belt');
  const line = (f) => /<p class="lesson-line">([^<]+)<\/p>/.exec(read(f.lessonUrl))[1];
  for (const f of forms) {
    assert.ok(usualBelt(f).includes(f.belt) && usualBelt(f).length <= 26, f.id);
    if (!f.first) assert.ok(line(f).includes(` · usually ${usualBelt(f)} · `), f.id);
  }
  assert.deepEqual(['taegeuk-1', 'chon-ji', 'songahm-1'].map((id) => line(byId(id))), ['Taegeuk 1 · first WT form · 18 movements', 'First ITF pattern · 19 movements', 'First ATA form · 18 movements']);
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

test('the description for search engines names the belt only where it stays short', () => {
  const pages = JSON.parse(read('layout/pages.json')).pages;
  let named = 0;
  for (const f of forms) {
    const page = pages.find((p) => p.file === f.lessonUrl), said = lessonDescription(f, page);
    assert.ok(said.length <= 155, `${f.id}: ${said.length}`); assert.ok(said.startsWith(page.description));
    if (said !== page.description) { named++; assert.ok(said.endsWith(` Typical belt: ${f.id === 'taegeuk-1' ? 'white or yellow' : typicalBelt(f)}.`), said); }
    assert.equal(plain(read(f.lessonUrl).match(/<meta name="description" content="([^"]*)">/)[1]), said, f.id);
  }
  assert.ok(named > 0 && named < forms.length);
});
