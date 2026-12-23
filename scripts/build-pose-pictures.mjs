/* A picture of every pose of every lesson, for the text versions and the printed charts (companions/): assets/poses/<lesson>/<pose>.webp.
   What each picture was made from is written down in layout/pose-pictures.json. See docs/pose-pictures.md.

     node scripts/build-pose-pictures.mjs           draw the pictures that are missing or out of date, then look at them
     node scripts/build-pose-pictures.mjs --all     draw every one
     node scripts/build-pose-pictures.mjs --check   fail if a picture is out of date (needs no browser; runs in npm run check)

   Drawing needs Chrome and Node 22 or later. Without Chrome nothing is drawn, and the script says which pictures wait. */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createFormMotion } from '../js/animation/form-motion.js';
import * as TAEGEUK_1 from '../js/animation/taegeuk-1-motion.js';
import { lessonPoses } from './build-technique-index.mjs';
import { FILE as QUIZ, startTurn } from './build-move-quiz.mjs';
import { FOLDER, LOOK, pictureFile } from './pose-picture-look.mjs';
import { chromeProgram, openChrome, serve } from './build-social-cards.mjs';

const ROOT = new URL('..', import.meta.url);
const bytes = (p) => readFileSync(new URL(p, ROOT)), read = (p) => bytes(p).toString('utf8');
const sha = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16);
export const RECORD = 'layout/pose-pictures.json';
export const FREE = 6;   // the figure stays this far from the border

/* The side a pose is seen from, in degrees from straight in front of the performer, + towards the performer's left. The camera turns with the
   performer: seen from one fixed place, half of the poses of a form show only a back. What faces where on the floor is told by an arrow.
   “Which move is this?” already has a side for every pose from which it can be recognized. The others follow the same rules. */
const READY = 20;
/* Poses that need another side than those rules give, found by looking at every picture. */
export const OWN_SIDE = Object.freeze({
  'koryo:42': 60,   // the pressing arm crosses the body: from its other side the shoulder hides it
  'sipjin:39': -20,   // the hips turn away: from the side only the back of a shoulder is seen
});

const lessons = () => JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl);
const motionOf = (id) => (id === 'taegeuk-1' ? TAEGEUK_1 : createFormMotion(JSON.parse(read(`data/lessons/${id}.json`))));
const rounded = (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);   // every computer gets the same text

/* What draws the figure. Comments don't count, everything else does: a new light or a new sleeve changes every picture. */
const DRAWN_BY = ['scripts/pose-picture-figure.mjs', ...['avatar', 'avatar-core', 'avatar-geometry', 'avatar-pack', 'media', 'stage'].map((f) => `js/animation/${f}.js`)];
const DRAWN_WITH = ['vendor/three/three.module.js', 'assets/animation/avatar-v3.bin', 'assets/animation/avatar-v3.json'];
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '').replace(/\s+/g, ' ');
const drawing = () => sha([...DRAWN_BY.map((f) => code(read(f))), ...DRAWN_WITH.map((f) => sha(bytes(f)))].join('\n'));

/** Every picture there has to be: { form, n, from, inputs }. `from` is where the camera stands (0 is in front of the start), `inputs` a hash of all it shows. */
export function pictures(forms = lessons(), drawnBy = drawing()) {
  const quiz = new Map(JSON.parse(read(QUIZ)).forms.map((f) => [f.id, new Map(f.moves.map((m) => [m[0], m[1] ? m[3] : m[4]]))]));
  return forms.flatMap((form) => {
    const motion = motionOf(form.id), poses = lessonPoses(form);
    return poses.map(({ techniques }, i) => {
      const n = i + 1, id = `${form.id}:${n}`, plan = motion.referencePlans[i], ends = i === 0 || i === poses.length - 1;
      const side = OWN_SIDE[id] ?? (ends ? READY : quiz.get(form.id).get(n) ?? startTurn(motion, plan, techniques.at(-1), id));
      const from = plan.after.facing + side, { t, ...pose } = motion.poseAtIndex(i);
      return { form: form.id, n, from, inputs: sha(JSON.stringify([LOOK, from, plan.after.facing, pose, drawnBy], rounded)) };
    });
  });
}

const record = () => (existsSync(new URL(RECORD, ROOT)) ? JSON.parse(read(RECORD)).pictures : {});
const imageOf = (form, n) => { const url = new URL(pictureFile(form, n), ROOT); return existsSync(url) ? readFileSync(url) : null; };
/** Every picture that is there: "koryo/12.webp". */
const files = () => (existsSync(new URL(FOLDER, ROOT)) ? readdirSync(new URL(FOLDER, ROOT), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? readdirSync(new URL(`${FOLDER}/${d.name}`, ROOT)).map((f) => `${d.name}/${f}`) : [d.name])) : []);
const near = ([left, top, right, bottom]) => Math.min(left, top, LOOK.width - right, LOOK.height - bottom);

/** What is wrong with the pictures: [{ id, why }]; nothing if all is well. */
export function problems({ list = pictures(), known = record(), image = imageOf, there = files() } = {}) {
  const out = [], wanted = new Set(list.map((p) => `${p.form}/${p.n}.webp`));
  for (const { form, n, inputs } of list) {
    const [was, made, edges] = known[form]?.[n - 1] || [], data = image(form, n), id = `${form}:${n}`;
    if (!was || !data) out.push({ id, why: 'no picture yet' });
    else if (was !== inputs) out.push({ id, why: 'made from an older pose, side or figure' });
    else if (made !== sha(data)) out.push({ id, why: `${pictureFile(form, n)} is not the recorded picture` });
    else if (near(edges) < FREE) out.push({ id, why: `the figure stands ${near(edges)} px from the border, not ${FREE}` });
  }
  for (const file of there) if (!wanted.has(file)) out.push({ id: `${FOLDER}/${file}`, why: 'belongs to no pose' });
  return out;
}

/** Opens the page that draws (scripts/pose-picture-figure.mjs) and gives a function that draws one picture. */
async function openStudio(chrome, port) {
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const run = async (expression) => {
    const { result, exceptionDetails: wrong } = await chrome.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (wrong) throw new Error(wrong.exception?.description || wrong.text);
    return result.value;
  };
  await chrome.send('Page.navigate', { url: `http://127.0.0.1:${port}/studio` }, sessionId);
  for (let tries = 0; !(await run('typeof openStudio === "function"')); tries++) {
    if (tries > 300) throw new Error('The page that draws did not open');
    await new Promise((done) => setTimeout(done, 100));
  }
  await run(`openStudio(${JSON.stringify(LOOK)})`);
  return ({ form, n, from }) => run(`drawPose(${JSON.stringify({ form, pose: n - 1, from })})`);
}

async function build(all) {
  const list = pictures(), known = record(), wrong = problems({ list, known }), ids = new Set(wrong.map((p) => p.id));
  const todo = list.filter((p) => all || ids.has(`${p.form}:${p.n}`));
  if (todo.length && !(chromeProgram() && globalThis.WebSocket)) { console.log(`Pictures of the poses: ${todo.length} wait to be drawn. That needs Chrome and Node 22 (docs/pose-pictures.md).`); return; }
  for (const file of files()) if (ids.has(`${FOLDER}/${file}`)) rmSync(new URL(`${FOLDER}/${file}`, ROOT), { recursive: true });
  if (todo.length) {
    const server = await serve((path) => (path === '/studio' ? '<!DOCTYPE html><script type="module" src="/scripts/pose-picture-figure.mjs"></script>' : null)), chrome = await openChrome();
    try {
      const draw = await openStudio(chrome, server.address().port);
      for (const p of todo) {
        const { url, edges } = await draw(p), data = Buffer.from(url.split(',')[1], 'base64');
        mkdirSync(new URL(`${FOLDER}/${p.form}`, ROOT), { recursive: true });
        writeFileSync(new URL(pictureFile(p.form, p.n), ROOT), data);
        (known[p.form] ||= [])[p.n - 1] = [p.inputs, sha(data), edges];
      }
    } finally { await chrome.close(); server.close(); }
  }
  const note = 'Written by scripts/build-pose-pictures.mjs: do not edit. For each pose of a lesson, in order: a hash of what its picture shows, a hash of the picture, and the edges of the figure in it (left, top, right, bottom).';
  const rows = [...new Set(list.map((p) => p.form))].map((form) => `${JSON.stringify(form)}:[\n${list.filter((p) => p.form === form).map((p) => JSON.stringify(known[form][p.n - 1])).join(',\n')}]`);
  writeFileSync(new URL(RECORD, ROOT), `{"note":${JSON.stringify(note)},"pictures":{\n${rows.join(',\n')}}}\n`);
  for (const { id, why } of problems({ list })) console.error(`${id}: ${why}`);
  console.log(todo.length ? `Drawn: ${todo.map((p) => `${p.form}:${p.n}`).slice(0, 40).join(', ')}${todo.length > 40 ? ` and ${todo.length - 40} more` : ''}. Look at every new picture.` : 'Pictures of the poses: nothing to do.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const wrong = problems();
    if (wrong.length) { console.error(`Pictures of the poses out of date:\n${wrong.map(({ id, why }) => `${id}: ${why}`).join('\n')}\nRun: node scripts/build-pose-pictures.mjs (docs/pose-pictures.md)`); process.exit(1); }
    console.log('Pictures of the poses are up to date.');
  } else await build(process.argv.includes('--all'));
}
