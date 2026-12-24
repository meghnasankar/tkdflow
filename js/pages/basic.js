/* The figure of a page about one technique (techniques/*.html, made by scripts/build-basics.mjs). All the text is in the page already, and a
   picture of the finished move stands in the place of the figure until she arrives. If she can't come, it stays and the line below it says why.
   The figure is the quiz's: js/animation/move-view.js. */
import { sayLost } from '../lib/lost-files.js';
import { hearButton, onKoreanVoice } from '../lib/say-korean.js';

const $ = (id) => document.getElementById(id);
const box = $('bt-figure'), canvas = $('bt-canvas'), wait = $('bt-wait');
const shows = `This picture shows the ${box.dataset.move ? 'kick' : 'end of the move'}.`;
let view = null, seen = true;

function noFigure(reason) {
  view?.rest(true); view = null;
  canvas.hidden = $('bt-run').hidden = $('bt-views').hidden = true;
  if (reason?.lost) { sayLost(wait, `The moving figure did not arrive. ${shows}`); return; }
  wait.hidden = false; wait.classList.add('load-failed'); wait.textContent = `This browser can’t show the moving figure. ${shows}`;
}
/** She takes the picture's place, and the buttons come, once she stands there. */
function ready() {
  wait.hidden = $('bt-still').hidden = true;
  canvas.classList.remove('is-waiting'); $('bt-run').hidden = $('bt-views').hidden = false;
}
async function start() {
  const { form, pose, turn, move } = box.dataset;   // a kick that no lesson has (`move`) has a movement of its own
  let lib, clip;
  try {
    [lib, clip] = await Promise.all([import('../animation/move-view.js'),
      move ? import('../animation/sparring-kicks.js').then((kicks) => kicks.kickClip(move)) : import('../animation/move-clip.js').then((lesson) => lesson.loadClip({ form, n: Number(pose), turn: Number(turn) }))]);
  } catch { noFigure({ lost: true }); return; }
  canvas.classList.add('is-waiting'); canvas.hidden = false;
  try {
    view = lib.createMoveView(canvas, { onReady: ready, onError: noFigure,
      onPlay(playing) { $('bt-play').textContent = playing ? 'Pause' : 'Play'; },
      onTurn(name) { for (const button of $('bt-views').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.view === name)); } });
  } catch { noFigure(); return; }
  view.show(clip); view.rest(!seen);
}

$('bt-play').addEventListener('click', () => view?.play(!view.playing));
$('bt-slow').addEventListener('click', (event) => {
  const slow = event.currentTarget.getAttribute('aria-pressed') !== 'true';
  event.currentTarget.setAttribute('aria-pressed', String(slow)); view?.slow(slow);
});
$('bt-views').addEventListener('click', (event) => { const button = event.target.closest('button'); if (button) view?.look(button.dataset.view); });
// Nobody sees her while the text below is read on a phone: then nothing is drawn.
new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; view?.rest(!seen); }).observe(box);
start();
// A device with a Korean voice reads the Korean name.
onKoreanVoice((found) => {
  const note = $('bt-hear-note');
  note.classList.toggle('is-gone', !found && note.getBoundingClientRect().top > window.innerHeight);   // its place is kept free: a gap nobody has seen yet can go
  if (!found) return;
  const names = document.querySelector('.bt-names'), korean = names.querySelector('[lang="ko"]').textContent;
  names.append(' ', hearButton(korean, { name: names.textContent.split(' · ')[1] })); note.hidden = false;
});
