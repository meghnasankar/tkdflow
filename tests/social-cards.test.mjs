/* The picture of its own that a shared link shows: scripts/build-social-cards.mjs, layout/social-cards.json, assets/social/. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cards, cardPage, figureEdges, fighterPoints, HEIGHT, imageFile, inputsOf, MARGIN, problems, RECORD, WIDTH } from '../scripts/build-social-cards.mjs';
import { titleOf } from '../js/lib/form-name.js';
import { manifest, renderHead, socialCard } from '../scripts/sync-layout.mjs';

const ROOT = new URL('..', import.meta.url);
const bytes = (p) => readFileSync(new URL(p, ROOT)), read = (p) => bytes(p).toString('utf8');
const forms = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl), list = cards(), known = JSON.parse(read(RECORD)).cards;
const GENERAL = 'assets/og-animation-v2.png';
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, name) => decode(html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`))[1]);
const clone = (value) => JSON.parse(JSON.stringify(value));

/** Width and height from a JPEG's frame header. */
function jpegSize(b) {
  assert.equal(b.readUInt16BE(0), 0xffd8, 'a JPEG');
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) {
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
  }
  throw new Error('no frame header');
}

test('every link preview picture is the one its sources give now', () => {
  assert.deepEqual(problems(), [], 'run: node scripts/build-social-cards.mjs, look at the pictures, then node scripts/sync-layout.mjs');
});

test('the check notices a changed text, pose, description, picture and a missing one', () => {
  const only = (change, record = known, image) => { const card = clone(list.find((c) => c.id === 'koryo')); change(card); return problems([card, ...list.filter((c) => c.id !== 'koryo')], record, image); };
  assert.match(only((c) => { c.lines = ['Koreo']; })[0], /^koryo: made from older data/);
  assert.match(only((c) => { c.note = '31 movements'; })[0], /^koryo: made from older data/);
  assert.match(only((c) => { c.alt += ' More.'; })[0], /^koryo: the description has changed/);
  const start = clone(list.find((c) => c.id === 'start-here')), fight = clone(list.find((c) => c.id === 'referee'));
  start.figure.pose = 1; fight.arena.time = 1;
  assert.notEqual(inputsOf(start), known['start-here'].inputsSha256);
  assert.notEqual(inputsOf(fight), known.referee.inputsSha256);
  const image = (id) => (id === 'koryo' ? Buffer.from('other') : bytes(imageFile(id)));
  assert.match(only(() => {}, known, image)[0], /^koryo: .*not the recorded picture/);
  assert.match(only(() => {}, known, (id) => (id === 'koryo' ? null : bytes(imageFile(id))))[0], /^koryo: no picture yet/);
  assert.match(problems(list.filter((c) => c.id !== 'koryo'))[0], /^koryo: recorded, but no card/);
});

test('the pictures are 1200 × 630, small enough for a message, and all different', () => {
  for (const { id } of list) {
    const b = bytes(imageFile(id));
    assert.deepEqual(jpegSize(b), { width: 1200, height: 630 }, id);
    assert.ok(b.length < 150_000, `${id}: ${b.length} bytes`);
  }
  assert.equal(new Set(list.map((c) => known[c.id].imageSha256)).size, list.length);
});

test('a lesson and its text version show the picture of their form, with the name, the Hangul and the count of the lesson', () => {
  assert.equal(forms.length, 23);
  for (const f of forms) {
    const lesson = read(f.lessonUrl), count = lesson.match(/<dt>(Movements)<\/dt><dd>(\d+)/), shown = cardPage(list.find((c) => c.id === f.id));
    const text = shown.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<\/?i\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const part of [titleOf(f), f.koreanName, f.organization, `${count[2]} ${count[1].toLowerCase()}`, 'TKDflow']) assert.ok(text.includes(part), `${f.id}: "${part}" in "${text}"`);
    for (const html of [lesson, read(`companions/${f.id}.html`)]) {
      assert.equal(meta(html, 'og:image'), `https://tkdflow.com/assets/social/${f.id}.jpg`);
      assert.ok(meta(html, 'og:image:alt').includes(`${titleOf(f)}, ${f.koreanName}`) && meta(html, 'og:image:alt').includes(`${count[2]} ${count[1].toLowerCase()}`));
    }
  }
});

test('the named pages have their own picture, all other pages keep the general one', () => {
  const own = { 'start-here.html': 'start-here', 'forms.html': 'forms', 'glossary.html': 'glossary', 'competitions.html': 'events', 'first-tournament.html': 'first-tournament', 'referee.html': 'referee', 'referee-guide.html': 'referee-guide', 'scoreboard.html': 'scoreboard', 'words.html': 'words', 'move-quiz.html': 'move-quiz', 'next-move.html': 'next-move', 'find-the-mistake.html': 'find-the-mistake', 'drill.html': 'drill', 'warm-up.html': 'warm-up', 'belt-test.html': 'belt-test', 'theory.html': 'theory', 'form-draw.html': 'form-draw', 'practice-plan.html': 'practice-plan', 'first-class.html': 'first-class', 'coming-back.html': 'coming-back', 'belts.html': 'belts' };
  const lessons = new Set(forms.flatMap((f) => [f.lessonUrl, `companions/${f.id}.html`]));
  for (const { file } of manifest.pages) if (file.startsWith('events/')) own[file] = 'events';   // the events of one place
  for (const { file } of manifest.pages) if (file.startsWith('techniques/')) own[file] = 'basics';   // one technique
  for (const { file } of manifest.pages) if (file.startsWith('belts/')) own[file] = 'belts';   // one belt
  for (const page of manifest.pages) {
    const html = read(page.file), image = meta(html, 'og:image').replace('https://tkdflow.com/', '');
    if (!lessons.has(page.file)) assert.equal(image, own[page.file] ? imageFile(own[page.file]) : GENERAL, page.file);
    assert.equal(meta(html, 'og:image:type'), image.endsWith('.jpg') ? 'image/jpeg' : 'image/png', page.file);
    assert.equal(meta(html, 'twitter:image'), meta(html, 'og:image'), page.file);
    assert.equal(meta(html, 'twitter:image:alt'), meta(html, 'og:image:alt'), page.file);
    assert.doesNotMatch(html, /\{\{/, page.file);
  }
  assert.throws(() => socialCard({ file: 'x.html', card: 'nothing' }), /no picture "nothing"/);
  assert.match(renderHead({ ...manifest.pages[0], card: 'words' }), /assets\/social\/words\.jpg/, 'a page only has to name its card');
});

test('the number of a Taegeuk form stands on its picture as a figure, and "Il" cannot be read as the Roman number II', () => {
  const taegeuk = list.filter((c) => c.id.startsWith('taegeuk-'));
  assert.equal(taegeuk.length, 8);
  for (const card of taegeuk) {
    const number = card.id.split('-')[1];
    assert.ok(cardPage(card).includes(`>Taegeuk ${number}<`), card.id);
    assert.ok(card.alt.startsWith(`TKDflow: Taegeuk ${number} (`), card.id);
  }
  assert.match(cardPage(taegeuk[0]), /<i class="serif">I<\/i>l Jang/);
});

test('every figure stands 60 px or more away from the border, and the check says so if not', () => {
  let measured = 0;
  for (const card of list) {
    const e = figureEdges(card, known[card.id]);
    if (!e) { assert.ok(card.tiles, `${card.id}: only four small pictures have no edges`); continue; }
    measured++;
    assert.ok(e.top >= MARGIN && e.right <= WIDTH - MARGIN && e.bottom <= HEIGHT - MARGIN && e.bottom > e.top + 300, `${card.id}: ${JSON.stringify(e)}`);
  }
  assert.equal(measured, list.length - 2, 'all but the library and the warm-up');
  const low = clone(known); low.glossary.edges.bottom = 585;
  assert.deepEqual(problems(list, low), ['glossary: the figure stands 45 px from the border, not 60']);
});

test('on the scoreboard picture each fighter stands below the score of the same color', () => {
  const card = list.find((c) => c.id === 'scoreboard'), { blue, red } = fighterPoints(card), middle = (points) => points.reduce((sum, p) => sum + p[0], 0) / points.length;
  assert.equal(card.prop.indexOf('Blue') < card.prop.indexOf('Red'), middle(blue) < middle(red));
});

test('stopping the script leaves neither its browser nor its temporary folder behind', { skip: process.platform === 'win32', timeout: 30_000 }, async () => {
  // A stand-in for Chrome that never answers: it only writes down its process number.
  const folder = mkdtempSync(join(tmpdir(), 'cards-test-')), chrome = join(folder, 'chrome'), note = join(folder, 'pid');
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } }, pause = () => new Promise((done) => setTimeout(done, 50));
  writeFileSync(chrome, `#!/bin/sh\necho $$ > "${note}"\nexec sleep 60\n`, { mode: 0o755 });
  let pid = 0;
  try {
    for (const signal of ['SIGINT', 'SIGTERM']) {
      rmSync(note, { force: true });
      const script = spawn(process.execPath, [fileURLToPath(new URL('scripts/build-social-cards.mjs', ROOT)), '--all'], { env: { ...process.env, CHROME: chrome, TMPDIR: folder }, stdio: 'ignore' });
      const ended = new Promise((done) => script.on('exit', done));
      while (!existsSync(note) || !readFileSync(note, 'utf8').trim()) await pause();
      pid = Number(readFileSync(note, 'utf8'));
      assert.ok(readdirSync(folder).some((f) => f.startsWith('tkdflow-cards-')), 'the script made its profile folder here');
      script.kill(signal); await ended;
      for (let i = 0; alive(pid) && i < 40; i++) await pause();
      assert.ok(!alive(pid), `${signal}: the browser is still running`);
      assert.deepEqual(readdirSync(folder).filter((f) => f.startsWith('tkdflow-cards-')), [], signal);
    }
  } finally { if (pid && alive(pid)) process.kill(pid, 'SIGKILL'); rmSync(folder, { recursive: true, force: true }); }
});

test('pictures of pages carry no number that will be wrong next month', () => {
  for (const card of list.filter((c) => !c.badge)) assert.doesNotMatch([...card.lines, card.accent, card.note, card.alt].join(' '), /\b(?!3D)\d/, card.id);
});

test('addresses that were shared before still work', () => {
  for (const file of [GENERAL, 'assets/og-image.png']) assert.ok(bytes(file).length > 1000);
});
