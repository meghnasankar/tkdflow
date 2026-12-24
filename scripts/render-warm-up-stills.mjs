/* Takes the still pictures of the warm-up (assets/warm-up/*.webp): the figure in one moment of each step. They stand in the list of steps and on paper,
   and in the view with the clock until the moving figure arrives, where it can't be shown, and with reduced motion.

   It needs a Chrome with WebGL, so it is not a part of npm run sync. layout/warm-up-stills.json says what each picture was made from: --check and
   tests/warm-up.test.mjs notice when a move has changed since.

   Usage: node scripts/render-warm-up-stills.mjs           take the pictures that are missing or old
          node scripts/render-warm-up-stills.mjs --all     take all of them again
          node scripts/render-warm-up-stills.mjs --check   fail if one is missing or old */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MOVES, warmUpClip } from '../js/animation/warm-up-moves.js';
import { openChrome, serve } from './build-social-cards.mjs';

const ROOT = new URL('..', import.meta.url), SIZE = 480;
const at = (f) => new URL(f, ROOT), sha = (data) => createHash('sha256').update(data).digest('hex');
export const RECORD = 'layout/warm-up-stills.json', stillFile = (name) => `assets/warm-up/${name}.webp`;
const record = () => (existsSync(at(RECORD)) ? JSON.parse(readFileSync(at(RECORD), 'utf8')).pictures : {});

/** What a picture shows: every joint in that moment, the side it is seen from, and how much room the whole move needs. */
export function inputsOf(name) {
  const clip = warmUpClip(name);
  return sha(JSON.stringify([clip.turn, clip.sample(clip.time.at(Infinity)), clip.framing], (_, v) => (typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v)));
}
export function problems(names = Object.keys(MOVES), known = record()) {
  return names.filter((name) => !known[name] || !existsSync(at(stillFile(name))) || known[name].inputs !== inputsOf(name) || known[name].picture !== sha(readFileSync(at(stillFile(name)))));
}

/** One page for all pictures: any page of the site, emptied, with the site's own figure in it. */
async function photographer(chrome, origin) {
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => chrome.send(method, params, sessionId), run = async (expression) => (await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  const until = async (expression, what) => { for (let tries = 0; !(await run(expression)); tries++) { if (tries > 300) throw new Error(`${what}: nothing after 30 seconds`); await new Promise((done) => setTimeout(done, 100)); } };
  await page('Emulation.setDeviceMetricsOverride', { width: SIZE, height: SIZE, deviceScaleFactor: 1, mobile: false });
  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });   // she stands still in the moment of the picture
  await page('Page.navigate', { url: `${origin}/404.html` }); await until('document.readyState === "complete"', 'the page');
  await run(`(async () => {
    const canvas = document.createElement('canvas'); Object.assign(canvas.style, { position: 'fixed', inset: 0, width: '${SIZE}px', height: '${SIZE}px' }); document.body.replaceChildren(canvas);
    const [{ createMoveView }, { warmUpClip }] = await Promise.all([import('/js/animation/move-view.js'), import('/js/animation/warm-up-moves.js')]);
    const view = createMoveView(canvas, { onError() { window.failed = true; } }); window.shows = (name) => { canvas.dataset.state = ''; view.show(warmUpClip(name)); }; window.stands = (name) => canvas.dataset.move === 'warm-up:' + name && canvas.dataset.state === 'still'; })()`);
  return async (name) => {
    await run(`window.shows('${name}')`); await until(`window.failed || window.stands('${name}')`, name);
    await new Promise((done) => setTimeout(done, 300));
    return Buffer.from((await page('Page.captureScreenshot', { format: 'webp', quality: 80 })).data, 'base64');
  };
}

async function build(all) {
  const names = Object.keys(MOVES), known = record(), todo = all ? names : problems(names, known);
  if (!todo.length) { console.log('Nothing to do.'); return; }
  mkdirSync(at('assets/warm-up/'), { recursive: true });
  const server = await serve(() => null), chrome = await openChrome();
  try {
    const photograph = await photographer(chrome, `http://127.0.0.1:${server.address().port}`);
    for (const name of todo) {
      const bytes = await photograph(name);
      writeFileSync(at(stillFile(name)), bytes); known[name] = { inputs: inputsOf(name), picture: sha(bytes) };
      console.log(`${stillFile(name)}  ${Math.round(bytes.length / 1024)} KB`);
    }
  } finally { await chrome.close(); server.close(); }
  const note = 'Written by scripts/render-warm-up-stills.mjs: do not edit. The pose each still picture of the warm-up was made from, and the picture itself.';
  writeFileSync(at(RECORD), `${JSON.stringify({ note, pictures: Object.fromEntries(names.map((name) => [name, known[name]])) }, null, 1)}\n`);
  console.log('Look at every new picture.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const old = problems();
    if (old.length) { console.error(`Still pictures missing or old: ${old.join(', ')} (run: node scripts/render-warm-up-stills.mjs)`); process.exit(1); }
    console.log('Still pictures are up to date.');
  } else await build(process.argv.includes('--all'));
}
