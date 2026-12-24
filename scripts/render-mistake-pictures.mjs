/* Draws the pictures of “Find the mistake” (assets/mistakes/*.webp): two for every pair in layout/mistakes.json, the right pose and the one with the
   mistake, by the same figure, from the same place, in the same light. docs/find-the-mistake.md says how to make a new pair.

   It draws in a Chrome of its own, without a window, and needs one with WebGL. So it is not a part of npm run sync.
   layout/mistake-pictures.json says what each pair was made from: --check and tests/find-the-mistake.test.mjs notice when a pose has changed since.

   Usage: node scripts/render-mistake-pictures.mjs           draw the pairs that are missing or old
          node scripts/render-mistake-pictures.mjs --all     draw all of them again
          node scripts/render-mistake-pictures.mjs --check   fail if one is missing or old */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { add, rotY } from '../js/animation/motion-math.js';
import { openChrome, serve } from './build-social-cards.mjs';
import { HEIGHT, WIDTH, mistakes, pictureFile } from './mistake-pairs.mjs';
import { posesOfPair } from './mistake-poses.mjs';

const ROOT = new URL('..', import.meta.url), at = (f) => new URL(f, ROOT), sha = (data) => createHash('sha256').update(data).digest('hex');
export const RECORD = 'layout/mistake-pictures.json', WHICH = ['right', 'wrong'], MOST = 12 * 1024;   // bytes of one picture
const record = () => (existsSync(at(RECORD)) ? JSON.parse(readFileSync(at(RECORD), 'utf8')).pairs : {});

/** scale: pixels to a meter; height0: the height the camera looks at, m; tilt: how many degrees it looks down. */
export const LOOK = Object.freeze({ width: WIDTH, height: HEIGHT, background: '#d3dde6', quality: 0.72, scale: 212, tilt: 9, height0: 0.93 });

/** What is drawn for a pair. Both pictures have one camera: it is aimed at the right pose and does not follow the other one. */
export function shots(pair) {
  const { right, wrong, plan } = posesOfPair(pair), { from, scale = 1, at: beside = [0, 0, 0], tilt = LOOK.tilt } = pair.view, facing = plan.after.facing, side = plan.after.lead === 'left' ? 1 : -1;
  const aim = add([right.pelvis[0], LOOK.height0, right.pelvis[2]], rotY([side * beside[0], beside[1], beside[2]], facing));
  return Object.entries({ right, wrong }).map(([which, pose]) => ({ which, pose, aim, from: facing + from, tilt, scale: LOOK.scale * scale, light: facing }));
}
export const inputsOf = (pair) => sha(JSON.stringify([LOOK, shots(pair)], (_, v) => (typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v)));
export function problems(pairs = mistakes().pairs, known = record()) {
  return pairs.filter((pair) => {
    const was = known[pair.id];
    return !was || was.inputs !== inputsOf(pair) || WHICH.some((which) => { const file = at(pictureFile(pair, which)); return !existsSync(file) || was[which] !== sha(readFileSync(file)); });
  }).map((pair) => pair.id);
}

export const studioPage = (path) => (path === '/studio' ? '<!DOCTYPE html><script type="module" src="/scripts/mistake-figure.mjs"></script>' : null);
/** A page with the figure: gives back a function that draws one shot. */
export async function openStudio(chrome, port) {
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
  return (shot) => run(`drawFigure(${JSON.stringify(shot)})`);
}

async function build(all) {
  const { pairs } = mistakes(), known = record(), old = problems(pairs, known), todo = pairs.filter((pair) => all || old.includes(pair.id));
  if (todo.length) {
    mkdirSync(at('assets/mistakes/'), { recursive: true });
    const server = await serve(studioPage), chrome = await openChrome();
    try {
      const draw = await openStudio(chrome, server.address().port);
      for (const pair of todo) {
        const sizes = []; known[pair.id] = { inputs: inputsOf(pair) };
        for (const shot of shots(pair)) {
          const bytes = Buffer.from((await draw(shot)).url.split(',')[1], 'base64');
          if (bytes.length > MOST) throw new Error(`${pictureFile(pair, shot.which)}: ${bytes.length} bytes`);
          writeFileSync(at(pictureFile(pair, shot.which)), bytes);
          known[pair.id][shot.which] = sha(bytes); sizes.push(`${(bytes.length / 1024).toFixed(1)} KB`);
        }
        console.log(`${pair.id}  ${sizes.join(', ')}`);
      }
    } finally { await chrome.close(); server.close(); }
  }
  const note = 'Written by scripts/render-mistake-pictures.mjs: do not edit. The poses and the camera each pair was drawn from, and the two pictures themselves.';
  const text = `${JSON.stringify({ note, pairs: Object.fromEntries(pairs.map((pair) => [pair.id, known[pair.id]])) }, null, 1)}\n`;
  if (!todo.length && existsSync(at(RECORD)) && readFileSync(at(RECORD), 'utf8') === text) { console.log('Nothing to do.'); return; }
  writeFileSync(at(RECORD), text);
  console.log('Look at every new pair, also as small as it stands on a phone.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const old = problems();
    if (old.length) { console.error(`Pictures of “Find the mistake” missing or old: ${old.join(', ')} (run: node scripts/render-mistake-pictures.mjs)`); process.exit(1); }
    console.log('Pictures of “Find the mistake” are up to date.');
  } else await build(process.argv.includes('--all'));
}
