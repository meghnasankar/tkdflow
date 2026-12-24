/* The names of ATA's form sheets in the three Songahm lessons: every movement against the table of its sheet, then where the names are shown and found. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFormMotion } from '../js/animation/form-motion.js';
import { fullName, poseDescription, sharePose } from '../js/lib/lesson-nav.js';
import { parseInto } from './helpers/mini-html.mjs';
import { installDom } from './helpers/mini-dom.mjs';
import { kickNumbers, parseFinderState, selectView, summaryText } from '../js/lib/technique-finder.js';
import { STANCE_NAMES } from '../js/lib/technique-names.js';
import { partsOf } from '../js/lib/form-parts.js';
import { techniqueFor } from '../js/lib/did-you-mean.js';
import { prepareSite, searchSite } from '../js/lib/site-search.js';
import { buildTechniqueIndex } from '../scripts/build-technique-index.mjs';
import { SHEET, clash, inOneLine, movesOf, namesFor, optionsFor, questionsOf } from '../js/lib/move-quiz.js';
import { saysName } from '../scripts/build-move-quiz.mjs';
import { sheetNote } from '../scripts/form-notes.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const json = (path) => JSON.parse(read(path));
const forms = json('data/forms.json'), IDS = ['songahm-1', 'songahm-2', 'songahm-3'];

/* The tables on the last pages of ATA's sheets for Songahm 1, 2 and 3 (“last update: 1.8.24”; the addresses are in the sources of each lesson), read
   on December 24, 2026. One movement: side (B: both), technique, stance (F front, B back, M middle; a kick has none), section (H, M, L), * for a
   ki-hap. A / begins a segment. In Songahm 3 the table differs twice from the rest of the sheet, see below: 18 and 27. And it has only “Vertical
   Spearhand” for 9 and 10, where the first page and its list of new strikes say “Vertical Spearhand Strike”: the whole name stands here. */
const TABLES = {
  'songahm-1': `L High Block F H; R Reverse Punch F M; / R #2 Front Kick; R Low Block F L; / L Punch F M; R Inner Forearm Block M H; / R #3 Side Kick *; R Knifehand Strike M M; L Punch F H; /
    R High Block F H; L Reverse Punch F M; / L #2 Front Kick; L Low Block F L; / R Punch F M; L Inner Forearm Block M H; / L #3 Side Kick *; L Knifehand Strike M M; R Punch F H`,
  'songahm-2': `L Double Outer Forearm Block B H; L #3 Front Kick; R Reverse Punch F H; / R #2 Round Kick; B Twin Low Block M L; / L Outer Forearm Block F H; R Reverse Punch F H; R Outer Forearm Block F H;
    L Reverse Punch F H; / L Knifehand Strike B H *; R #2 Round Kick; R Double Outer Forearm Block B H; / R #3 Front Kick; L Reverse Punch F H; / L #2 Round Kick; B Twin Low Block M L; / R Low Block M L;
    R Backfist Strike M H; L Low Block M L; L Backfist Strike M H; / R Knifehand Strike B H *; L #2 Round Kick; L Double Outer Forearm Block B H`,
  'songahm-3': `L Knifehand Strike B M; L Double Knifehand Block B H; / R #4 Front Kick; L #2 Round Kick; L Knifehand Low Block F L; L Knifehand High Block F H; / R Punch M M *; L Punch M M *; R Vertical Spearhand Strike M M;
    L Vertical Spearhand Strike M M; / R Low Block F L; L Reverse Punch F M; R #3 Jump Front Kick; L Reverse Punch F M; / L Low Block F L; R Reverse Punch F M; L #3 Jump Front Kick *; L Reverse Punch F M; /
    R Knifehand Strike M M; L Backfist Strike M M; L Knifehand Strike M M; R Backfist Strike M M; / R Knifehand Strike B M; R Double Knifehand Block B H; / L #4 Front Kick; R #2 Round Kick;
    R Knifehand Low Block F M; R Knifehand High Block F H`,
};
const rowsOf = (id) => TABLES[id].split(';').map((text, i) => {
  const [, segment, side, name, stance, section, kihap] = /^\s*(\/?)\s*([LRB]) (.+?)(?: ([FBM]) ([HML]))?( \*)?\s*$/.exec(text);
  return { n: i + 1, segment: Boolean(segment) || i === 0, side: { L: 'left', R: 'right', B: 'both' }[side], name: name.toLowerCase(), stance, section, kihap: Boolean(kihap) };
});
const lesson = (id) => json(`data/lessons/${id}.json`);
const posesOf = (id) => createFormMotion(lesson(id)).POSES;
const words = (type) => type.replaceAll('-', ' ');

test('side, stance, section, ki-hap, order and segments of the lessons are those of the sheets', () => {
  const differ = [];
  for (const id of IDS) {
    const form = lesson(id), rows = rowsOf(id);
    assert.deepEqual(form.sequence.map((s) => s.n), rows.map((r) => r.n), id);
    assert.deepEqual(form.segments, rows.filter((r) => r.segment).map((r) => r.n), `${id}: segments`);
    assert.match(form.sheet, /form sheet in sources/, 'the source of the names stands beside them');
    rows.forEach((row, i) => {
      const step = form.sequence[i], [action] = step.actions, at = `${id} ${row.n}`;
      assert.equal(Boolean(step.kihap), row.kihap, `${at}: ki-hap`);
      if (row.side !== 'both' && action.side !== row.side) differ.push(`${at} side`);
      if (!row.stance) return;
      assert.equal(step.stance, { F: 'front', B: 'back', M: 'horse' }[row.stance], `${at}: stance`);
      // A block at the height of the face, and a low one, say so in our data as height or as part of their name.
      const height = /\b(low|high|middle)\b/.exec(words(action.type))?.[1] || action.height;
      if (height && height !== { H: 'high', M: 'middle', L: 'low' }[row.section]) differ.push(`${at} section`);
    });
  }
  // The sheet does not agree with itself here. Its first page says “right” for 18, and its table “low” for 5, the same block as 27.
  assert.deepEqual(differ, ['songahm-3 18 side', 'songahm-3 27 section']);
});

test('every movement has the name of the sheet, and our word beside it where that is another one', () => {
  let named = 0;
  for (const id of IDS) {
    const form = lesson(id), poses = posesOf(id);
    for (const row of rowsOf(id)) {
      const step = form.sequence[row.n - 1], own = words(step.actions[0].type), at = `${id} ${row.n}`, pose = poses[row.n];
      const same = own === row.name;
      assert.equal(step.sheetName, same ? undefined : row.name, `${at}: only where the name differs`);
      if (step.actions[0].ataKickNumber) assert.ok(row.name.startsWith(`#${step.actions[0].ataKickNumber} `), at);
      const side = step.actions[0].side, start = side === 'left' || side === 'right' ? `${side} ` : '';
      assert.equal(pose.name.toLowerCase(), start + (same ? own : row.name), at);
      assert.equal(pose.also, same || row.name.includes(own) ? undefined : own, `${at}: our word`);
      assert.equal(pose.segment, row.segment ? form.segments.indexOf(row.n) + 1 : undefined, at);
      // The note above the poses says that a name in parentheses is ours, so a name without one has to be the sheet's.
      assert.equal(pose.name.toLowerCase().replace(/^(left|right) /, ''), row.name, at);
      named += !same;
    }
  }
  assert.equal(named, 45);
  for (const f of forms.filter((x) => x.category !== 'ata' && x.id !== 'taegeuk-1')) assert.ok(posesOf(f.id).every((p) => !p.also && !p.segment), `${f.id}: nothing changes in the other styles`);
});

test('one line of text has both names: for a screen reader and for a shared pose', async () => {
  const [, pose] = posesOf('songahm-2');
  assert.equal(fullName(pose), 'Left double outer forearm block (assisted block)');
  assert.equal(fullName(posesOf('songahm-1')[3]), 'Right #2 front kick');
  assert.match(poseDescription(pose, 1, 25), /Left double outer forearm block \(assisted block\)/);
  let sent; await sharePose({ title: 'Songahm 2', words: 'pose 2', say: `pose 2: ${fullName(pose)}`, url: 'https://tkdflow.com/songahm-2.html?pose=2' }, { share: async (data) => { sent = data; } });
  assert.equal(sent.text, 'Songahm 2, pose 2: Left double outer forearm block (assisted block)');
  assert.match(read('js/pages/lesson-player.js'), /say:`\$\{placeOf\(index\)\}: \$\{fullName\(POSES\[index\]\)\}`/, 'the lesson shares both names');
});

test('the text version and both sheets show the two names, the segments and one note; the other styles have none of it', () => {
  const env = installDom();
  try {
    for (const f of forms) {
      const page = env.doc.createElement('div'), html = read(`companions/${f.id}.html`); parseInto(env.doc, page, html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7));
      const rows = [...page.querySelectorAll('.cp-poses li')], ata = f.category === 'ata';
      const poses = ata ? posesOf(f.id) : [];
      assert.equal(page.querySelectorAll('.cp-sheet-note').length, ata ? 1 : 0, f.id);
      assert.equal(page.querySelectorAll('.cp-also').length, poses.filter((p) => p.also).length, f.id);
      assert.equal(page.querySelectorAll('.cp-segment').length, poses.filter((p) => p.segment).length, f.id);
      const parts = ata ? partsOf(f.id, poses) : [];
      poses.forEach((pose, i) => {
        assert.equal(rows[i].querySelector('.cp-name').textContent, pose.name);
        assert.equal(rows[i].querySelector('.cp-also')?.textContent, pose.also && `(${pose.also})`);
        // One line above a pose, never two: where a part begins it says the segment too.
        const part = parts.find((p) => p.poses[0] === i), lines = rows[i].querySelectorAll('.cp-part');
        assert.equal(lines.length, part || pose.segment ? 1 : 0, `${f.id} pose ${i + 1}`);
        assert.equal(lines[0]?.textContent, [part && `${part.name}: ${part.words}`, pose.segment && `Segment ${pose.segment}`].filter(Boolean).join(' · ') || undefined);
      });
      assert.equal(read(f.lessonUrl).includes('move-panel-note'), ata, `${f.id}: the note above the list`);
    }
  } finally { env.restore?.(); }
  // In a kick with the left leg she stands at the left of the picture: there the line has to go to the right of her head on the chart, in every form.
  const right = [], leftKicks = [];
  for (const f of forms) for (const [, n, part, name] of read(`companions/${f.id}.html`).matchAll(/<li id="pose-(\d+)"><p class="(cp-part[^"]*)">.*?<span class="cp-name"[^>]*>([^<]+)</g)) {
    if (part.split(' ').includes('is-right')) right.push(`${f.id} ${n}`);
    if (/^Left .*kick/i.test(name)) leftKicks.push(`${f.id} ${n}`);
  }
  assert.deepEqual(right, leftKicks);
  assert.ok(['pyongwon 20', 'songahm-1 13', 'songahm-1 17'].every((pose) => right.includes(pose)), 'a part and a segment');
  const css = read('css/companion.css'), print = css.slice(css.indexOf('@media print'));
  assert.match(print, /\.prints-chart:not\(\.is-test\) \.cp-part\.is-right \{ left: auto;/, 'on the chart the line stands beside her head, not behind it');
  assert.match(css, /\.cp-segment \{ white-space: nowrap; \}/, 'on a narrow phone the number does not stand alone on a line');
  assert.match(css, /\.is-test \.cp-sheet-note \{ display: none; \}/, 'it would help in the test');
});

test('the note says of the voice only what a listener hears', () => {
  for (const id of IDS) {
    const note = sheetNote(forms.find((f) => f.id === id)).more, said = json(`data/narration/${id}.json`).cues.map((cue) => cue.text).join(' ');
    const named = [...note.matchAll(/“([a-z ]+)” for the ([a-z ]+?)(?= and |\.)/g)].map(([, ours, sheet]) => [ours, sheet]);
    assert.ok(named.length && named.every(([ours, sheet]) => said.includes(ours) && !said.includes(sheet)), `${id}: ${note}`);
    // Each of our names that the voice does say is in the note: a student hears it, and does not find it on the sheet.
    const heard = [...new Set(posesOf(id).map((p) => p.also).filter((also) => also && said.includes(also)))];
    for (const ours of [...heard, 'horse stance']) assert.ok(named.some(([name]) => name === ours), `${id}: ${ours}`);
    assert.doesNotMatch(note, /uses our names/);
    for (const page of [`${id}.html`, `companions/${id}.html`]) assert.ok(read(page).includes(note), page);
  }
});

test('nobody is told what the numbers of the kicks mean, because no text of ATA was found that says it', () => {
  for (const id of IDS) for (const page of [`${id}.html`, `companions/${id}.html`]) assert.match(read(page), /We found no ATA text that explains the numbers of the kicks/, page);
});

test('the technique finder finds the words of the sheet, and a # number is the number of a kick', () => {
  const index = buildTechniqueIndex(), view = (q) => selectView(index, { q, style: '', form: '', cues: false });
  const found = (q) => view(q).groups.flatMap((g) => g.forms.flatMap((f) => f.rows.map((r) => `${f.id}:${r.n}`)));
  for (const [q, first, poses] of [['double outer forearm block', 'assisted block', 3], ['outer forearm block', 'outside block', 5], ['round kick', 'roundhouse kick', 8], ['twin low block', 'twin low block', 2],
    ['knifehand low block', 'knifehand low block', 24], ['double knifehand block', 'double knifehand block', 24], ['vertical spearhand strike', 'spearhand', 2], ['reverse punch', 'high punch', 30]]) {
    const v = view(q); assert.equal(v.groups[0].key, first, q); assert.equal(v.poses, poses, q); assert.equal(v.groups[0].exact, true, q);
  }
  // 10 on the sheets of ATA, 16 that the ITF patterns call Bandae Jirugi, and 4 in Taegeuk 1, where the sources say baro-jireugi.
  for (const [style, poses] of [['ata', 10], ['itf', 16], ['wt', 4]]) assert.equal(selectView(index, { q: 'reverse punch', style, form: '', cues: false }).poses, poses, style);
  assert.deepEqual(found('#2 front kick').sort(), ['songahm-1:13', 'songahm-1:4']);
  assert.deepEqual(found('side kick #3').sort(), ['songahm-1:17', 'songahm-1:8']);
  assert.deepEqual(found('#2 round kick').length, 6);
  assert.deepEqual(kickNumbers('Songahm #2 front kick'), { numbers: [], rest: 'Songahm #2 front kick' }, 'there it is the number of the form');
  for (const q of ['taegeuk il jang #1', 'Taeguk Il Jang #1', 'il jang #1', '태극 #1', '#1 taegeuk']) assert.deepEqual([...new Set(found(q).map((id) => id.split(':')[0]))], ['taegeuk-1'], q);
  assert.deepEqual(found('taegeuk yi jang #2 front kick'), found('taegeuk 2 front kick'));
  assert.equal(found('vertical spearhand').length, 2, 'as the table of the sheet has it');
  assert.ok(view('front kick').poses > 60, 'without a number nothing is left out');
  assert.equal(techniqueFor(forms, '#2 front kick').href, '/techniques.html?q=%232+front+kick', 'the forms library leads to the same');
  for (const q of ['double outer forearm block', 'outer forearm block', 'round kick', 'reverse punch', 'side kick #3']) assert.ok(techniqueFor(forms, q), `${q} in the forms library`);
});

test('“middle stance”, ATA’s name for our horse stance, leads to the ATA poses with it in all three searches', () => {
  const index = buildTechniqueIndex(), rows = (id) => rowsOf(id).filter((row) => row.stance === 'M').map((row) => `${id}:${row.n + 1}`);
  const open = (href) => { const state = parseFinderState(href.replace('/techniques.html', ''), index.forms), view = selectView(index, state); return { state, view, found: view.groups.flatMap((g) => g.forms.flatMap((f) => f.rows.map((r) => `${f.id}:${r.n}`))).sort() }; };
  const { state, view, found } = open(techniqueFor(forms, 'middle stance').href);
  assert.deepEqual(found, IDS.flatMap(rows).sort(), 'exactly the movements that have an M in the tables of the sheets');
  assert.deepEqual(found, open('/techniques.html?q=horse+stance&style=ata').found);
  assert.deepEqual(open('/techniques.html?q=middle+stance+punch').found, ['songahm-3:8', 'songahm-3:9'], 'a technique in that stance');
  assert.deepEqual(view.groups[0].forms[0].rows[0].held, ['horse stance', 'Middle stance'], 'beside each pose stands our word');
  assert.match(summaryText(view, state, {}, 'ready'), /matching “middle stance”.*“Middle stance” is ATA’s name for our “horse stance”\.$/, 'the lines below say the other name');
  assert.doesNotMatch(summaryText(view, { ...state, q: 'horse stance' }, {}, 'ready'), /ATA/);
  assert.deepEqual(new Set(open(techniqueFor(forms, 'songahm 2 middle stance').href).found.map((id) => id.split(':')[0])), new Set(['songahm-2']));
  assert.deepEqual(open('/techniques.html?q=middle+stances').found, found);
  const styles = new Set(open('/techniques.html?q=middle+punch+stance').found.map((id) => id.split(/[-:]/)[0]));
  assert.ok(['taegeuk', 'songahm', 'koryo'].every((id) => styles.has(id)), '“middle” is a height there, and no stance of ATA');
  // The two words in the other order, as the finder and the link of the forms library have to take them.
  for (const q of ['stance middle', 'stances middle', 'stance-middle', 'ata stance middle', 'stance middle ata']) assert.deepEqual(open(`/techniques.html?q=${q.replace(/ /g, '+')}`).found, found, q);
  assert.deepEqual(open(techniqueFor(forms, 'songahm 2 stance middle').href).found, open('/techniques.html?q=songahm+2+middle+stance').found);
  assert.equal(open('/techniques.html?q=stance+middle+songahm+2').found.length, 6);
  assert.match(summaryText(open('/techniques.html?q=stance+middle').view, { ...state, q: 'stance middle' }, {}, 'ready'), /“Middle stance” is ATA’s name/);
  assert.deepEqual(open('/techniques.html?q=stance+middle+punch').found, open('/techniques.html?q=middle+punch+stance').found, 'a technique follows: a height');
  const items = (q) => searchSite(prepareSite(json('data/search-index.json')), q).groups.find((g) => g.id === 'techniques').items;
  assert.equal(items('middle stance')[0].title, 'Middle stance'); assert.match(items('middle stance')[0].note, /Songahm 1, Songahm 2, Songahm 3\. ATA’s name for our “horse stance”$/);
  assert.deepEqual(open(items('middle stance')[0].href).found, found);
  assert.ok(items('horse stance').every((item) => !item.note.includes('ATA’s name')));
  const [ours, sheet] = STANCE_NAMES.ata.horse; assert.equal(SHEET[ours], sheet.toLowerCase(), 'the quiz has the same word');
});

test('the search of the site knows the names of the sheets and says which of our names they stand for', () => {
  const site = prepareSite(json('data/search-index.json')), first = (q) => searchSite(site, q).groups.find((g) => g.id === 'techniques').items;
  for (const [q, title, ours] of [['double outer forearm block', 'Double outer forearm block', 'assisted block'], ['outer forearm block', 'Outer forearm block', 'outside block'], ['round kick', 'Round kick', 'roundhouse kick'],
    ['reverse punch', 'Reverse punch', 'middle punch” or “high punch'], ['twin low block', 'Twin low block'], ['knifehand low block', 'Knifehand low block'], ['double knifehand block', 'Double knifehand block'],
    ['#2 front kick', '#2 front kick'], ['side kick #3', '#3 side kick'], ['vertical spearhand strike', 'Vertical spearhand strike']]) {
    const [item] = first(q); assert.equal(item.title, title, q);
    assert.equal(item.note.includes('ATA’s name for our'), Boolean(ours), q); if (ours) assert.ok(item.note.includes(`“${ours}”`), item.note);
  }
  assert.ok(first('punch').every((item) => item.title !== 'Punch'), 'who types “punch” asks for all of them, not for six poses of ATA');
  assert.ok(first('front kick').every((item) => !item.title.startsWith('#')), 'without a number the numbered names do not fill the list');
});

test('“Which move is this?” gives ATA answers with the word of the sheet, and none of the wrong ones is true under either name', () => {
  assert.deepEqual(namesFor('assisted block', 'ata'), { name: 'double outer forearm block', also: 'assisted block' });
  assert.deepEqual(namesFor('assisted block', 'wt'), { name: 'assisted block', also: '' }, 'the other styles keep their names');
  assert.equal(inOneLine('backfist', 'ata'), 'backfist strike'); assert.equal(inOneLine('high punch', 'ata'), 'high punch (punch or reverse punch)');
  // Each word is the one that the lessons have for that technique.
  const bare = new Map(IDS.flatMap((id) => lesson(id).sequence.filter((s) => s.sheetName).map((s) => [words(s.actions[0].type), s.sheetName.replace(/^#\d /, '')])));
  for (const [own, sheet] of bare) if (!/punch|^(jump )?front kick$|^side kick$/.test(own)) assert.equal(SHEET[own], sheet, own);
  const all = movesOf(json('data/move-quiz.json')), questions = [...questionsOf(all), ...questionsOf(all, { words: true })].filter((q) => q.move.style === 'ata');
  assert.ok(questions.length > 80);
  for (const q of questions) for (let i = 0; i < 6; i++) {
    const options = optionsFor(q, all, IDS, Math.random), shown = options.map((name) => inOneLine(name, 'ata'));
    assert.equal(new Set(shown).size, 4);
    for (const a of options) for (const b of options) if (a !== b) {
      const [x, y] = [a, b].map((name) => ` ${namesFor(name, 'ata').name} `);
      assert.ok(!x.includes(y), `${q.id}: “${y}” is also true where “${x}” is`);
    }
    if (q.move.words) for (const name of options) if (!questionsOf([q.move]).includes(q)) assert.ok(!SHEET[name] || !saysName(q.move.words, SHEET[name]) || name === q.answer, `${q.id}: ${q.move.words}`);
  }
  assert.ok(clash('assisted block', 'outside block', 'ata'));
  assert.match(read('js/pages/move-quiz.js'), /nameOf\(name, move\.style\)/, 'the answers to choose have both names');
});
