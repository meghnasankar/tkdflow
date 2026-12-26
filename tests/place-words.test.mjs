/* One place in a form has one number: the number of its movement. A movement with more than one picture says in a word which one it is.
   Pose numbers stay in addresses, anchors and stored places; people do not read them beside a movement. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pictureWords, officialLabel, ofTotal, placeName, shortLabel } from '../js/lib/place-words.js';
import { placeText, placeOfTotal } from '../js/lib/saved-place.js';
import { PLACES } from '../js/lib/form-places.js';
import { createFormMotion } from '../js/animation/form-motion.js';
import { mergePublishedTopics } from '../js/lib/discussions.js';
import { POSES as T1 } from '../js/lessons/taegeuk-1-data.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const forms = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl);
const posesOf = (id) => (id === 'taegeuk-1' ? T1 : createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))).POSES);
const plain = (html) => html.replace(/<script[^]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the word of a picture is what is done in it; two that would be the same are counted', () => {
  assert.deepEqual(pictureWords(['Left front kick', 'Left middle punch']), ['kick', 'punch']);
  assert.deepEqual(pictureWords(['Left front kick', 'Left middle punch', 'Right middle punch']), ['kick', 'punch 1 of 2', 'punch 2 of 2']);
  assert.deepEqual(pictureWords(['Low block + middle punch', 'Right kick']), ['block', 'kick'], 'two techniques at once: the first');
  assert.deepEqual(pictureWords(['Knee break', 'Hand release']), ['knee break', 'wrist release'], 'a word that says nothing alone gets a second one');
});

test('in all 23 forms every place has one name: the number of its movement, and no two pictures of a movement have the same word', () => {
  assert.equal(forms.length, 23);
  for (const f of forms) {
    const labels = posesOf(f.id).map(officialLabel), inside = labels.slice(1, -1);
    assert.deepEqual([labels[0], labels.at(-1)], [null, null], `${f.id}: the ready position has no number, at the start and at the end`);
    assert.equal(new Set(inside).size, inside.length, `${f.id}: each place has its own name`);
    const bases = inside.map((l) => l.replace(/ \(.*/, ''));
    inside.forEach((label, i) => {
      assert.match(label, /^Movements? \d+(–\d+)?( \([a-z]+( [a-z]+)?( \d of \d)?\))?$/, `${f.id}: ${label}`);
      assert.equal(label.includes('('), bases.filter((b) => b === bases[i]).length > 1, `${f.id}: ${label} has a word only where the movement has several pictures`);
      assert.doesNotMatch(label, /\(\d/, `${f.id}: ${label} says what it is`);
    });
    assert.equal(Number(/(\d+)(?: \(|$)/.exec(inside.at(-1))[1]), f.moves, `${f.id}: the last number is the number of movements`);
  }
});

test('the words of Taegeuk 1, written by hand, are the ones the other lessons work out', () => {
  const groups = new Map();
  for (const pose of T1) if (pose.subpose) groups.set(String(pose.official), [...(groups.get(String(pose.official)) || []), pose]);
  assert.equal(groups.size, 2);
  for (const poses of groups.values()) assert.deepEqual(poses.map((p) => p.subpose), pictureWords(poses.map((p) => p.name)));
});

test('the same place in a line, in a sentence and where there is little room', () => {
  assert.equal(ofTotal('Movement 10 (kick)', 18), 'Movement 10 of 18 (kick)');
  assert.equal(ofTotal('Movement 4 (punch 1 of 2)', 20), 'Movement 4 of 20 (punch 1 of 2)');
  assert.equal(ofTotal('Movements 5–6', 18), 'Movements 5–6 of 18');
  assert.deepEqual([placeName('Movement 10 (kick)', 11), placeName(null, 0), placeName(null, 24)], ['movement 10 (kick)', 'the ready position', 'the return to ready']);
  assert.equal(shortLabel('Movement 10 (kick)'), '10 (kick)');
});

test('pages without the lesson’s data name the same places, from a table made from the lessons', () => {
  assert.deepEqual(Object.keys(PLACES), forms.map((f) => f.id));
  for (const f of forms) {
    const poses = posesOf(f.id);
    assert.equal(PLACES[f.id].split('|').length, poses.length, f.id);
    poses.forEach((pose, i) => assert.equal(placeText(f.id, i), placeName(officialLabel(pose), i), `${f.id} pose ${i + 1}`));
    assert.equal(placeOfTotal(f.id, 1), `movement 1 of ${f.moves}`);
  }
  assert.equal(placeOfTotal('taegeuk-2', 11), 'movement 10 of 18 (kick)');
  for (const [form, i] of [['nope', 1], ['constructor', 0], ['koryo', 52], ['koryo', -1], ['koryo', NaN], ['koryo', null], ['koryo', undefined]]) assert.equal(placeText(form, i), '', `${form} ${i}`);
});

test('no page shows the number of a pose beside the movement; addresses and anchors keep it', () => {
  const pages = ['', 'belts/', 'companions/', 'techniques/'].flatMap((dir) => readdirSync(new URL('../' + (dir || '.'), import.meta.url)).filter((n) => n.endsWith('.html')).map((n) => dir + n));
  assert.ok(pages.length > 80);
  for (const file of pages) assert.doesNotMatch(plain(read(file)), /\bposes? \d|\b\d+ (?:study |lesson )?poses\b/i, file);
  for (const f of forms) {
    const html = read(`companions/${f.id}.html`), count = posesOf(f.id).length;
    for (let n = 1; n <= count; n++) assert.ok(html.includes(`<li id="pose-${n}">`) && html.includes(`href="/${f.lessonUrl}?pose=${n}#player"`), `${f.id} pose ${n}`);
  }
});

test('the cards and guides of the Community use the words of the lesson, also where a guide is stored with the old ones', () => {
  const guides = JSON.parse(read('data/forum.json')).topics, cards = JSON.parse(read('data/community.json')).posts, index = JSON.parse(read('data/search-index.json'));
  const old = /\bstudy poses?\b|\bpose[- ]links?\b|\b(?:each|lesson) pose\b|\bposes and left/i;
  for (const [file, texts] of [['guides', guides.map((t) => `${t.title} ${t.body}`)], ['cards', cards.map((c) => [c.title, c.body, ...(c.tags || [])].join(' '))], ['pages', ['community.html', 'profile.html', 'koryo.html'].map((p) => plain(read(p)))]])
    for (const text of texts) assert.doesNotMatch(text, old, file);
  // (`also`: words that are never shown. Somebody who knows the site from before may still type them.)
  assert.doesNotMatch(JSON.stringify(index, (key, value) => (key === 'also' ? undefined : value)), /\bstudy poses?\b|\bpose[- ]links?\b/i, 'search index');
  // The database still has the first wording of the guides: what it answers is shown in the words of today.
  const seed = read('supabase/discussion-guides.sql');
  for (const guide of guides) {
    const body = new RegExp(`'${guide.id}',(?:'(?:[^']|'')*',){2}'((?:[^']|'')*)'`).exec(seed)[1].replaceAll("''", "'");
    assert.equal(mergePublishedTopics(guides, [{ ...guide, body }])[0].body, guide.body, guide.title);
  }
});

test('one sentence in the beginner’s guide says what a movement is', () => {
  const text = plain(read('start-here.html'));
  assert.match(text, /What is a movement\? A movement is one numbered step of a form\./);
  assert.equal(text.match(/one numbered step of a form\. It can have more than one technique/gi).length, 2, 'and in its list of words');
});
