/* “Find the mistake” (find-the-mistake.html): the choice, the round of eight pairs, and its end. The pairs, their sentences and their pictures are taken from
   the list that stands in the page (scripts/build-mistakes.mjs). Which pairs come, and on which side, is made in js/lib/find-the-mistake.js. */
import { h, replaceChildren } from '../lib/dom.js';
import { createFullView } from '../lib/full-view.js';
import { fitting, itemOf, makeRound, shuffled, turned } from '../lib/find-the-mistake.js';

const $ = (id) => document.getElementById(id), STORE = 'tkdflow.find-the-mistake.v1';
const text = (el, selector) => el.querySelector(selector).textContent;
const pairs = [...$('fm-every').querySelectorAll('[data-pair]')].map((el) => {
  const [page, lesson] = [...el.querySelector('.fm-ways').querySelectorAll('a')].map((a) => ({ href: a.getAttribute('href'), name: a.textContent }));
  const one = (which) => ({ src: el.querySelector(`.mp-${which}`).querySelector('img').getAttribute('src'), says: text(el.querySelector(`.mp-${which}`), '.mp-text') });
  return { id: el.dataset.pair, group: el.dataset.group, ask: text(el, 'h4'), right: one('right'), wrong: one('wrong'), why: text(el, '.fm-why'), elsewhere: el.querySelector('.fm-elsewhere')?.textContent || '', page, lesson };
});
const pairOf = (item) => pairs.find((p) => p.id === item.id), picks = [...$('fm-picks').querySelectorAll('button')];
let round = null, changed = -Infinity;
const heading = () => (!$('fm-quiz').hidden ? $('fm-question') : $('fm-result').hidden ? null : $('fm-result-title')), full = createFullView({ part: heading });
/** New things have come to where the last button was: a second tap of a double tap must not press them. */
const fresh = () => { changed = performance.now(); };

/* ── What to look at ── */
const radios = () => [...$('fm-setup').querySelectorAll('input')];
/** The page of a technique links to its own pairs (?move=front-kick): they are one more choice, and the chosen one. */
const asked = pairs.filter((p) => p.page.href === `/techniques/${new URLSearchParams(location.search).get('move')}.html`), MOVE = 'move';
function offerMove() {
  if (!asked.length) return;
  const name = asked[0].page.name.split(',')[0], n = asked.length;
  $('fm-setup').querySelector('fieldset').querySelector('.fm-choice').before(h('div', { class: 'fm-choice' }, h('input', { type: 'radio', name: 'group', id: 'fm-move', value: MOVE }), h('label', { for: 'fm-move' }, `Only ${name[0].toLowerCase()}${name.slice(1)}: ${n} pair${n === 1 ? '' : 's'}`)));
  for (const radio of radios()) radio.checked = radio.value === MOVE;
}
const group = () => radios().find((radio) => radio.checked)?.value || 'all';
function sayFew() { const n = pairs.filter((p) => p.group === group()).length; $('fm-few').textContent = n && n < 8 ? `There are ${n} pairs of ${group()}, so this round is shorter.` : ''; }

function save() { try { sessionStorage.setItem(STORE, JSON.stringify({ v: 2, round })); } catch { /* the round goes on without it */ } }
function saved() {
  try { const { v, round: old } = JSON.parse(sessionStorage.getItem(STORE)) || {}, kept = fitting(old, pairs); return v === 2 ? kept : v === 1 && kept ? turned(kept) : null; } catch { return null; }
}

/* ── A pair ── */
const mistakeAt = (item) => 1 - item.right, good = (item) => item.picked === mistakeAt(item);
const sideOf = (item, place) => (place === item.right ? 'right' : 'wrong');
function ask({ focus = false } = {}) {
  const item = round.items[round.at], pair = pairOf(item), count = `Pair ${round.at + 1} of ${round.items.length} · WT rules`;   // a student of another style reads it in every question
  $('fm-count').textContent = count;
  replaceChildren($('fm-question'), h('span', { class: 'sr-only' }, `${count}. `), `${pair.ask}. Where is the mistake?`);
  $('fm-lost').hidden = true;
  picks.forEach((button, place) => { button.querySelector('img').setAttribute('src', pair[sideOf(item, place)].src); });
  $('fm-words').setAttribute('href', `${pair.page.href}#bt-check-title`);
  told();
  if (focus) { scrollTo(0, 0); $('fm-question').focus({ preventScroll: true }); }
}
/** What stands there after an answer, and what does not yet stand there before it. */
function told() {
  const item = round.items[round.at], pair = pairOf(item), done = item.picked !== null;
  picks.forEach((button, place) => {
    const side = sideOf(item, place), image = button.querySelector('img');
    // Before the answer the description says honestly that it holds something back; the pictures are the question.
    image.setAttribute('alt', `Picture ${place + 1}. ${!done ? 'What is different is told after the answer.' : `${side === 'right' ? 'Right' : 'The mistake'}: ${pair[side].says}`}`);
    if (done) { button.setAttribute('aria-disabled', 'true'); button.dataset.mark = side; } else { button.removeAttribute('aria-disabled'); button.dataset.mark = ''; }
    replaceChildren(button.querySelector('.fm-mark'), !done ? '' : side === 'right' ? '✓ Right' : '✗ Mistake');
  });
  $('fm-hint').hidden = done; $('fm-told').hidden = !done; $('fm-quiz').classList.toggle('is-told', done);
  replaceChildren($('fm-said'), done && [
    h('p', { class: `fm-verdict${good(item) ? ' is-right' : ''}` }, `${item.shown ? 'The' : good(item) ? 'Yes, the' : 'No, the'} mistake is in picture ${mistakeAt(item) + 1}.`),
    h('p', {}, h('strong', {}, 'The mistake: '), pair.wrong.says), h('p', {}, h('strong', {}, 'Right: '), `${pair.right.says} ${pair.why}`), pair.elsewhere && h('p', {}, pair.elsewhere)]);
  if (!done) return;
  replaceChildren($('fm-links'), [pair.page, pair.lesson].map(({ href, name }) => h('a', { href }, name)));
  $('fm-next').textContent = round.at + 1 < round.items.length ? 'Next' : 'Finish';
}
/** `shown`: a remote for slides showed the answer, after a class had called out a number. Nobody knows who saw it, so the end says nothing about it. */
function answer(place, shown = false) {
  const item = round.items[round.at]; if (item.picked !== null) return;
  if (shown) item.shown = true;
  item.picked = place; save(); told(); fresh();
  $('fm-next').focus({ preventScroll: true });
  // On the smallest phones the button may end just below the window: a finger's width is scrolled, but never the pictures away.
  const under = $('fm-next').getBoundingClientRect?.().bottom - globalThis.innerHeight, above = $('fm-picks').getBoundingClientRect?.().top - 8;
  if (under > 0 && under < 60 && above > 0) scrollBy(0, Math.min(under + 8, above));
  fetchAhead(round.items[round.at + 1]);
}
/** The pictures of the next pair, while this answer is being read. No others. */
function fetchAhead(item) { if (item) for (const side of ['right', 'wrong']) new Image().src = pairOf(item)[side].src; }
function next() {
  if (round.items[round.at].picked === null) return;
  round.at += 1; save(); fresh();
  if (round.at < round.items.length) ask({ focus: true }); else showPart('result', { focus: true });
}
/** Page Up of a remote, in full screen: the answer before is shown once more, for a class that was gone on with too soon. From the end of the round too. */
function back() { if (round.at) { round.at -= 1; save(); showPart('quiz', { focus: true }); } }

/* ── The end ── */
const missed = () => round.items.filter((item) => !good(item)), wasShown = () => round.items.some((item) => item.shown);
function drawResult() {
  const again = missed().map(pairOf);
  $('fm-result-title').textContent = again.length ? 'Look at these once more' : wasShown() ? 'The end of the round' : 'You found every mistake';
  $('fm-result-text').textContent = again.length ? 'In these pairs you missed the mistake. This is how the move should look:' : 'That was the round. The next one has other pairs, as far as there are any.';
  replaceChildren($('fm-missed'), again.map((pair) => h('li', {}, h('img', { src: pair.right.src, width: 360, height: 450, alt: '' }),
    h('div', {}, h('strong', {}, pair.ask), h('p', {}, pair.right.says), h('p', {}, `The mistake was: ${pair.wrong.says}`), h('p', {}, h('a', { href: pair.page.href }, pair.page.name), ' ', h('a', { href: pair.lesson.href }, pair.lesson.name))))));
  $('fm-missed').hidden = $('fm-retry').hidden = !again.length;
  $('fm-new').className = `btn btn-lg ${again.length ? 'btn-secondary' : 'btn-primary'}`;
}

/* ── One part of the page at a time ── */
function showPart(part, { focus = false } = {}) {
  if (focus) fresh();   // only after a press: when the page has just loaded, the first tap counts
  document.documentElement.classList.toggle('fm-open', part !== 'setup');
  $('fm-page').hidden = part !== 'setup'; $('fm-quiz').hidden = part !== 'quiz'; $('fm-result').hidden = part !== 'result';
  if (part === 'quiz') ask({ focus });
  if (part === 'result') { drawResult(); if (focus) $('fm-result-title').focus({ preventScroll: true }); }
  if (part === 'setup') {
    const running = round && round.at < round.items.length;
    $('fm-resume').hidden = !running; if (running) $('fm-resume-text').textContent = `You have a round open, at pair ${round.at + 1} of ${round.items.length}.`;
    if (focus) $('fm-start').focus({ preventScroll: true });
  }
  scrollTo(0, 0);
}
const showRound = (options) => showPart(round.at < round.items.length ? 'quiz' : 'result', options);
/** `seen` are the pairs of the whole round, also while its missed ones are looked at again: the next round is to bring others. */
function begin(items, name = round.group, seen = items.map(({ id }) => id)) { round = { group: name, items, at: 0, seen }; save(); showRound({ focus: true }); }
const played = () => round?.seen || round?.items.map(({ id }) => id) || [];
/* The round is a step of its own in the browser's history: Back closes it, and Back from a lesson opens it again. */
function enter() { if (!history.state?.round) history.pushState({ round: true }, ''); }
function leave() { if (history.state?.study) history.go(-2); else if (history.state?.round) history.back(); else showPart('setup', { focus: true }); }   // (full screen is a step on top of the round)

function listen() {
  // Links too, so it is caught here and not at each button. Keys (detail 0) never land on something by accident.
  document.addEventListener('click', (event) => { if (event.detail && performance.now() - changed < 400) { event.preventDefault(); event.stopPropagation(); } }, true);
  $('fm-setup').addEventListener('change', sayFew);
  const go = () => { const name = group(); enter(); if (name === MOVE) begin(shuffled(asked).map(({ id }) => itemOf(id)), asked[0].group); else begin(makeRound(pairs, { group: name, avoid: played() }), name); };
  $('fm-setup').addEventListener('submit', (event) => { event.preventDefault(); go(); });
  $('fm-start-full').addEventListener('click', () => { go(); full.enter(); });
  $('fm-back').addEventListener('click', () => { enter(); showRound({ focus: true }); });
  $('fm-leave').addEventListener('click', leave); $('fm-change').addEventListener('click', leave);
  $('fm-next').addEventListener('click', next);
  $('fm-retry').addEventListener('click', () => begin(shuffled(missed()).map(({ id }) => itemOf(id)), round.group, played()));
  $('fm-new').addEventListener('click', () => begin(makeRound(pairs, { group: round.group, avoid: played() })));
  $('fm-show').addEventListener('click', () => {
    const open = $('fm-every').hidden; $('fm-every').hidden = !open; $('fm-show').setAttribute('aria-expanded', String(open));
    $('fm-show').textContent = open ? 'Hide the pairs' : 'Show all pairs with their answers';
  });
  picks.forEach((button, place) => {
    button.addEventListener('click', () => answer(place));
    button.querySelector('img').addEventListener('error', () => { if (!$('fm-quiz').hidden) $('fm-lost').hidden = false; });
  });
  $('fm-again').addEventListener('click', () => { $('fm-lost').hidden = true; for (const button of picks) { const image = button.querySelector('img'), src = image.getAttribute('src'); image.setAttribute('src', ''); image.setAttribute('src', src); } picks[0].focus({ preventScroll: true }); });
  addEventListener('popstate', () => { if (!history.state?.round || !round) showPart('setup', { focus: true }); else if (!heading()) showRound(); });   // (from full screen back to the page: the same pair stands there)
  document.addEventListener('keydown', (event) => {
    // The focus has moved on to the next button: Enter that is still held must not press that one too.
    if (event.key === 'Enter' && event.repeat && event.target.closest?.('main')) event.preventDefault();
    if (!$('fm-result').hidden) { full.atEnd(event, { section: $('fm-result'), since: changed, remote: wasShown(), back }); return; }
    if ($('fm-quiz').hidden || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const item = round.items[round.at], way = full.way(event);   // way: what a remote for slides sends: the answer, then the next pair
    if (event.key === '1' || event.key === '2') answer(event.key - 1);
    else if (way) { event.preventDefault(); if (way === 'prev') back(); else if (item.picked !== null) next(); else answer(mistakeAt(item), true); }
    else if (event.key === 'Enter' && item.picked !== null && !event.target.closest?.('a, button')) { event.preventDefault(); next(); }   // a button does it by itself
  });
}

listen();
$('fm-wait').hidden = true; $('fm-setup').hidden = $('fm-show-line').hidden = false; offerMove(); sayFew();
round = saved();
if (round && history.state?.round) showRound(); else if (round) showPart('setup');
full.start();
