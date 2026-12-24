/* A person performing each whole form: data/form-videos.json, the line below the player of a lesson, and the list on videos.html
   (scripts/form-videos.mjs, docs/form-videos.md). Whether a video is still there is looked up by hand: no test asks another site. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formVideo, videoHref, renderLessonVideo, renderFormVideos} from '../scripts/form-videos.mjs';
import {titleOf} from '../js/lib/form-name.js';
import {prepareSite, searchSite} from '../js/lib/site-search.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), json = p => JSON.parse(read(p));
const forms = json('data/forms.json'), data = json('data/form-videos.json');
const seconds = t => { const [m, s] = t.split(':').map(Number); return m * 60 + s; };
const mainOf = html => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const lineOf = form => /<p class="lesson-video">[\s\S]*?<\/p>/.exec(read(form.lessonUrl))?.[0] || '';
const withVideo = forms.filter(formVideo);

test('every form has a video of a person, or the file says why not', () => {
  assert.deepEqual(Object.keys(data.forms).sort(), forms.map(f => f.id).sort(), 'one entry for each form, and none for a form that is gone');
  assert.equal(withVideo.length, 20);
  for (const form of forms) if (!formVideo(form)) assert.ok(data.forms[form.id].none.length > 40, `${form.id}: a reason in words`);
  assert.throws(() => formVideo({id: 'no-such-form'}), /nothing about no-such-form/);
  assert.match(data.checked, /^20\d\d-\d\d-\d\d$/);
});

test('the addresses are plain, and the times fit each other', () => {
  const time = /^\d{1,2}:[0-5]\d$/, used = new Set();
  for (const form of withVideo) {
    const v = formVideo(form);
    assert.match(v.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/, `${form.id}: no list, no start, no tracking part`);
    assert.ok(!used.has(v.url), `${form.id}: a video of its own`); used.add(v.url);
    for (const key of ['start', 'length', 'video']) assert.match(v[key], time, `${form.id}: ${key}`);
    assert.ok(seconds(v.length) >= 20 && seconds(v.length) <= 180, `${form.id}: a form takes between 20 seconds and 3 minutes`);
    assert.ok(seconds(v.start) + seconds(v.length) <= seconds(v.video), `${form.id}: the form ends inside the video`);
    assert.equal(videoHref(v), `${v.url}&t=${seconds(v.start)}s`);
    for (const key of ['by', 'channel', 'title', 'published']) assert.ok(v[key], `${form.id}: ${key}`);
    // Named on the pages as the publisher of all of them.
    assert.equal(v.channel, form.category === 'wt' ? 'KUKKIWON WORLD TAEKWONDO HEADQUARTERS' : 'ITF HQ', form.id);
    assert.ok(Array.isArray(v.differs), form.id);
    for (const {at, what} of v.differs) {
      assert.match(at, time); assert.ok(what, form.id);
      assert.ok(seconds(at) >= seconds(v.start) && seconds(at) <= seconds(v.start) + seconds(v.length), `${form.id}: ${at} is inside the form`);
    }
  }
});

test('a lesson with a video says so in one line right below the player, and a lesson without one says nothing', () => {
  for (const form of forms) {
    const html = read(form.lessonUrl), v = formVideo(form), line = lineOf(form);
    assert.equal((html.match(/class="lesson-video"/g) || []).length, v ? 1 : 0, form.id);
    assert.equal(html.includes('<div class="lesson-layout has-video">'), Boolean(v), `${form.id}: the row for the line`);
    assert.equal(line, renderLessonVideo(form).trim(), `${form.id}: page and data agree`);
    if (!v) continue;
    assert.ok(html.indexOf('<!-- /layout:lesson-player -->') < html.indexOf(line) && html.indexOf(line) < html.indexOf('<!-- layout:lesson-poses -->'), form.id);
    const link = /<a href="([^"]+)" target="_blank" rel="noopener noreferrer">([^<]+)<\/a>/.exec(line);
    assert.equal(link[1].replace('&amp;', '&'), videoHref(v)); assert.equal(link[2], `${titleOf(form)} by ${v.by}, ${v.length} (opens YouTube)`);
    assert.doesNotMatch(line, /<(?:img|iframe|video)|!|approved|certified|endorsed/i, form.id);
  }
});

test('a lesson still asks no other host for anything: the video is only a link', () => {
  for (const form of forms) {
    const main = mainOf(read(form.lessonUrl));
    assert.doesNotMatch(main, /<iframe|<embed|<object|i\.ytimg|youtube-nocookie|\b(?:src|srcset|poster|data-src)="(?:https?:)?\/\//, form.id);
  }
});

test('the gallery lists the same videos by style, each with its lesson, and names the forms without one', () => {
  const page = read('videos.html'), section = /<section class="vg-whole"[\s\S]*?<\/section>/.exec(page)[0];
  assert.equal(section, renderFormVideos(forms).trim(), 'page and data agree');
  const rows = [...section.matchAll(/<li><span class="vg-form">([^<]+)<\/span> <span class="vg-links"><a href="([^"]+)" rel="noopener">Watch<span class="sr-only"> ([^<]+) on YouTube<\/span>: ([^<]+), (\d+:\d\d)<\/a> <a href="\/([^"]+)">Lesson/g)];
  assert.deepEqual(rows.map(([, , href, name, , length, lesson]) => [name, href.replace('&amp;', '&'), length, lesson]),
    withVideo.map(form => [titleOf(form), videoHref(formVideo(form)), formVideo(form).length, form.lessonUrl]));
  assert.ok(section.includes('Taegeuk 3 (Sam Jang)'));
  assert.match(section, /<h3 id="whole-forms-ata">ATA<\/h3>\s*<p>We found no video of Songahm 1, Songahm 2 or Songahm 3 from ATA itself\.<\/p>/);
  assert.doesNotMatch(section, /<img|<iframe/);
  assert.ok(page.indexOf('id="vg-grid"') < page.indexOf(section) && page.indexOf('href="#whole-forms"') < page.indexOf('id="vg-grid"'), 'the cards come first, with a way past them');
});

test('a link to the list stops below the 69 px header', () => {
  // styles.css does that for headings with an id; here the id is on the section.
  assert.match(read('videos.html'), /<section class="vg-whole" id="whole-forms"/);
  const margin = /\.vg-whole \{[^}]*scroll-margin-top: (\d+)px/.exec(read('css/videos.css'));
  assert.ok(margin && Number(margin[1]) > 69, 'the heading would be behind the header');
});

test('what to watch for is what the video shows', () => {
  // Taegeuk 7: the hands pass the chin at 1:33 and end in front of the mouth, as the lesson says too.
  assert.match(data.forms['taegeuk-7'].watch, /hands rise to the mouth/);
  assert.match(read('data/lessons/taegeuk-7.json'), /both rise to in front of the mouth/);
  // Koryo's lesson data calls the second side kicks “middle”, and in the video they reach the head: the owner has to find that in “differs”.
  assert.deepEqual(data.forms.koryo.differs.map(d => d.at), ['1:00', '1:05']);
  assert.match(data.compared, /How high the kicks go was compared only for/, 'an empty “differs” says nothing about the height of the kicks');
  // Here the small picture is there for a part of the form only, also while the back is to the camera.
  for (const id of ['taegeuk-4', 'taebaek', 'sipjin']) assert.match(data.forms[id].watch, /^In part of the form, a small picture/, id);
});

test('the site search finds the videos of whole forms', () => {
  const site = prepareSite(json('data/search-index.json'));
  const hits = q => searchSite(site, q).groups.flatMap(g => g.items.map(i => i.href));
  for (const q of ['koryo video', 'watch taegeuk 3', 'taegeuk 3 video', 'real speed', 'do-san video', 'form videos']) assert.ok(hits(q).includes('/videos.html#whole-forms'), q);
  for (const q of ['koryo video', 'taegeuk 3 video', 'real speed']) assert.equal(hits(q)[0], '/videos.html#whole-forms', q);
  assert.equal(hits('watch taegeuk 3')[0], '/taegeuk-3.html', 'the lesson has the line too');
  assert.equal(hits('koryo')[0], '/koryo.html', 'the name alone still asks for the lesson');
  for (const n of [1, 8]) assert.ok(hits(`taegeuk ${n} video`).includes(`/videos.html#vg-taegeuk-${n}`), `the card about Taegeuk ${n} is an answer beside the list`);
  // “ITF” is a heading in the list, but whoever asks for ITF wants to read what it is.
  for (const q of ['itf', 'what is itf', 'ata', 'what is ata', 'wt', 'what is wt']) {
    const first = searchSite(site, q).groups.find(g => g.id === 'pages').items[0].href;
    assert.equal(first, `/start-here.html#sh-style-${q.split(' ').pop()}`, q);
  }
  for (const q of ['itf videos', 'kukkiwon videos', 'wt videos']) assert.equal(hits(q)[0], '/videos.html#whole-forms', q);
});

test('the owner finds how to replace a video', () => {
  const doc = read('docs/form-videos.md');
  for (const word of ['data/form-videos.json', 'npm run sync', 'none', 'start', 'length']) assert.ok(doc.includes(word), word);
});
