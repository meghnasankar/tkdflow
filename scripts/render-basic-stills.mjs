/* Takes the still pictures of the basic techniques (assets/techniques/*.webp): the figure of each page at the end of its move, seen from the side
   it starts from. They stand on the page until the moving figure arrives, stay where it can't be shown, and are in the overview in techniques.html.

   It opens the finished pages in a Chrome of its own, without a window, and needs one with WebGL. So it is not a part of npm run sync.
   layout/basic-stills.json says what each picture was made from: --check and tests/basics.test.mjs notice when the figure has changed since.

   Usage: node scripts/render-basic-stills.mjs           take the pictures that are missing or old
          node scripts/render-basic-stills.mjs --all     take all of them again
          node scripts/render-basic-stills.mjs --check   fail if one is missing or old */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basics, motionOf, pageFile, stillFile } from './build-basics.mjs';
import { kickClip } from '../js/animation/sparring-kicks.js';
import { openChrome, serve } from './build-social-cards.mjs';

const ROOT = new URL('..', import.meta.url), SIZE = 640;
const at = (f) => new URL(f, ROOT);
const sha = (data) => createHash('sha256').update(data).digest('hex');
export const RECORD = 'layout/basic-stills.json';
const record = () => (existsSync(at(RECORD)) ? JSON.parse(readFileSync(at(RECORD), 'utf8')).pictures : {});

/** What a picture shows: every joint at the end of the move, and the side it is seen from. */
export function inputsOf({ figure: { form, pose, turn, move } }) {
  if (move) { const clip = kickClip(move); return joints(clip.turn, clip.sample(clip.time.at(Infinity))); }   // (with reduced motion she stands there)
  const motion = motionOf(form), { start, duration } = motion.CHAPTERS[pose - 1], end = motion.movementSampler(pose - 1)(start + duration);
  return joints(turn, end);
}
const joints = (turn, pose) => sha(JSON.stringify([turn, pose], (_, v) => (typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v)));
export function problems(techniques = basics().techniques, known = record()) {
  return techniques.filter((t) => {
    const was = known[t.slug];
    return !was || !existsSync(at(stillFile(t))) || was.inputs !== inputsOf(t) || was.picture !== sha(readFileSync(at(stillFile(t))));
  }).map((t) => t.slug);
}

async function photograph(chrome, url) {
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => chrome.send(method, params, sessionId), run = async (expression) => (await page('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  try {
    await page('Emulation.setDeviceMetricsOverride', { width: SIZE + 100, height: 1200, deviceScaleFactor: 1, mobile: false });
    await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });   // she stands still at the end of the move
    await page('Page.navigate', { url });
    for (let tries = 0; !(await run('document.getElementById("bt-canvas")?.dataset.state === "still" && !document.getElementById("bt-run").hidden')); tries++) {
      if (tries > 300) throw new Error(`${url}: no figure after 30 seconds`);
      await new Promise((done) => setTimeout(done, 100));
    }
    await run(`for (const tools of document.querySelectorAll('#bt-figure .bt-tools')) tools.hidden = true; document.getElementById('bt-figure').style.width = '${SIZE}px'; document.getElementById('bt-figure').style.borderRadius = 0`);
    await new Promise((done) => setTimeout(done, 400));   // drawn again in the new size
    const box = await run('(() => { const r = document.getElementById("bt-figure").getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()');
    if (box.width !== SIZE || box.height !== SIZE) throw new Error(`${url}: the figure is ${box.width} × ${box.height}`);
    return Buffer.from((await page('Page.captureScreenshot', { format: 'webp', quality: 80, clip: { ...box, scale: 1 } })).data, 'base64');
  } finally { await chrome.send('Target.closeTarget', { targetId }); }
}

async function build(all) {
  const { techniques } = basics(), known = record(), old = problems(techniques, known), todo = techniques.filter((t) => all || old.includes(t.slug));
  if (!todo.length) { console.log('Nothing to do.'); return; }
  mkdirSync(at('assets/techniques/'), { recursive: true });
  const server = await serve(() => null), chrome = await openChrome();
  try {
    for (const t of todo) {
      const bytes = await photograph(chrome, `http://127.0.0.1:${server.address().port}/${pageFile(t)}`);
      writeFileSync(at(stillFile(t)), bytes);
      known[t.slug] = { inputs: inputsOf(t), picture: sha(bytes) };
      console.log(`${stillFile(t)}  ${Math.round(bytes.length / 1024)} KB`);
    }
  } finally { await chrome.close(); server.close(); }
  const note = 'Written by scripts/render-basic-stills.mjs: do not edit. The pose each still picture of a basic technique was made from, and the picture itself.';
  writeFileSync(at(RECORD), `${JSON.stringify({ note, pictures: Object.fromEntries(techniques.map((t) => [t.slug, known[t.slug]])) }, null, 1)}\n`);
  console.log('Look at every new picture.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const old = problems();
    if (old.length) { console.error(`Still pictures missing or old: ${old.join(', ')} (run: node scripts/render-basic-stills.mjs)`); process.exit(1); }
    console.log('Still pictures are up to date.');
  } else await build(process.argv.includes('--all'));
}
