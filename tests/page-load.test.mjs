/* What a page loads before it can show its own part: the files that its script imports, and the files that those import. One import too many
   goes unnoticed on a fast computer. My learning took the whole moving figure with it for the sake of one number (REST in js/lib/practice.js):
   twelve files more, one after another, and on a slow phone the saved forms came more than a second later. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (file) => readFileSync(join(ROOT, file), 'utf8');
/** The files named in the imports at the top of a file (an import() inside a function is only loaded when it is needed). */
function importsOf(file) {
  const code = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return [...code.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w*{][^'"`;()]*?\sfrom\s*|(?=['"]))['"]([^'"]+)['"]/g)].map(([, to]) => (to.startsWith('/') ? to.slice(1) : posix.join(posix.dirname(file), to)));
}
/** Everything a page loads from the start, each file with the number of steps before it is asked for. */
function loadedBy(page) {
  const steps = new Map();
  let next = [...read(page).matchAll(/<script type="module" src="\/([^"?]+)/g)].map(([, file]) => file);
  for (let step = 1; next.length; step++) {
    const found = next.filter((file) => !steps.has(file) && existsSync(join(ROOT, file)));
    for (const file of found) steps.set(file, step);
    next = found.flatMap(importsOf);
  }
  return steps;
}
const pages = readdirSync(ROOT).filter((file) => file.endsWith('.html'));

test('only a page that shows a moving figure from the start loads the animation', () => {
  const withFigure = pages.filter((page) => /data-avatar=|id="player"|id="rf-practice"/.test(read(page)));
  assert.ok(withFigure.includes('taegeuk-1.html') && withFigure.includes('referee.html') && withFigure.length === 24, `23 lessons and the referee practice: ${withFigure.length}`);
  const too = pages.filter((page) => !withFigure.includes(page)).flatMap((page) => [...loadedBy(page).keys()].filter((file) => /^js\/(?:animation|lessons)\//.test(file)).map((file) => `${page}: ${file}`));
  assert.deepEqual(too, []);
  assert.ok([...loadedBy('taegeuk-2.html').keys()].includes('js/animation/lesson-timeline.js'), 'the walk through the imports finds it where it belongs');
});

test('the rules of the calendar are loaded where events are shown, not wherever the list of forms is checked', () => {
  const calendar = pages.filter((page) => loadedBy(page).has('js/lib/events.js'));
  assert.deepEqual(calendar, ['competitions.html', 'practice-plan.html']);
});

test('no page waits for more than five rounds of files', () => {
  for (const page of pages) {
    const steps = loadedBy(page), most = Math.max(0, ...steps.values());
    assert.ok(most <= 5, `${page}: ${most} rounds, the last for ${[...steps].filter(([, step]) => step === most).map(([file]) => file).join(', ')}`);
  }
});

test('the count of the events has its place before it comes, as high as its text: the list below does not move', () => {
  const css = read('styles.css'), one = css.indexOf('\n#events-summary:empty { min-height: 1.6em; }'), two = css.indexOf('\n@media (max-width: 408px) and (scripting) { #events-summary:empty { min-height: 3.2em; } }');
  assert.ok(one > 0 && two > one, 'two lines on a phone, one on wider screens');
  assert.match(read('competitions.html'), /<p class="results-summary" id="events-summary" aria-live="polite"><\/p>/, 'nothing inside, not even a space');
});

test('the title of the scoreboard has room to spare on a phone of 390 px, so it takes one line in the substitute font too', () => {
  const css = read('css/scoreboard.css'), usual = css.indexOf('\n.sb-hero h1 {'), phone = css.indexOf('\n@media (max-width: 400px) { .sb-hero h1 { font-size: min(1.55rem, 13vw); } }');
  assert.ok(usual > 0 && phone > usual, 'smaller letters up to 400 px, after the usual size');
});
