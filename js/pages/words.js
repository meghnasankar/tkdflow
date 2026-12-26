/* Practice the words: choose a group, then one word at a time, with four answers or as a card to turn over. Words that were not
   known come again before the end. js/lib/word-practice.js holds the rules; this file shows them.
   After each press the focus goes to the text that is new, so a screen reader reads it once and no live region is needed. */
import { loadJSON } from '../lib/data.js';
import { h, replaceChildren } from '../lib/dom.js';
import { beltStyle, createBeltStore, followBelt } from '../lib/my-belt.js';
import { hearButton, hush, onKoreanVoice } from '../lib/say-korean.js';
import { STYLES, alsoCalled, choicesFor, createList, createRound, firstStyle, gradeWords, groupWords, saveStyle } from '../lib/word-practice.js';

const $ = (id) => document.getElementById(id);
const storage = () => { try { return window.localStorage; } catch { return null; } };
const validate = (d) => (Array.isArray(d?.terms) && Array.isArray(d?.groups) && d.terms.length ? null : 'no words');
const count = (n) => `${n} ${n === 1 ? 'word' : 'words'}`;

let data = null, org = '', groups = [], belts = [], all = [], list = null, round = null, way = 'ko', how = 'pick', voice = false, changed = -Infinity, other = null, settings = null;

/** New text brings new buttons to where the last one was. The second tap of a double tap must not press them: it could end the
    practice or answer a word nobody has read. Keys (detail 0) never land on a button by accident. */
const press = (fn) => (e) => { if (!e.detail || performance.now() - changed > 400) fn(e); };

const korean = (t) => [t.term, t.hangul && [' ', h('span', { class: 'wp-ko', lang: 'ko' }, t.hangul)]];
/** The source's name and, where the lessons use another one, that too: someone who knows only “High block” must see that “Upward block” is it. */
const english = (t) => [t.english, t.lesson && [' ', h('span', { class: 'wp-lesson' }, `(in the lessons: ${t.lesson})`)]];
const side = (t, isKorean) => (isKorean ? korean(t) : english(t));
/** The same in a question and its answers. Hangul with a figure in it (“태극 4장”) would tell which “Taegeuk 4” is right, so it waits for the answer. */
const asked = (t, isKorean) => side(isKorean && /\d/.test(t.hangul) ? { ...t, hangul: null } : t, isKorean);
/** The sign with a loudspeaker, if this device has a Korean voice. */
const hear = (t, text) => (voice && t.hangul ? hearButton(t.hangul, { name: t.term, text }) : null);
/** What follows the name: “means “Front kick.”” and, where there is one, the sentence that explains it. */
const meaning = (t) => [`means “${t.english}.”`, t.lesson && `In the lessons: “${t.lesson}.”`, t.plain, alsoCalled(t)].filter(Boolean).join(' ');

/** Show one of the three parts and put the focus on its new text, with the part's top in view, or that of `top` inside it. */
function show(part, target, top = $(part)) {
  hush();
  for (const id of ['wp-setup', 'wp-round', 'wp-done']) $(id).hidden = id !== part;
  $('short-list').hidden = part !== 'wp-setup';   // it has the answers, and a round that has ended prints its own words
  changed = performance.now();
  target.focus({ preventScroll: true });
  const box = top.getBoundingClientRect(), header = document.querySelector('.navbar')?.offsetHeight || 0;
  top.style.scrollMarginTop = `${header + 12}px`;   // room for the frame of the focus too; the header grows with large letters
  if (box.top < header + 12 || box.bottom > window.innerHeight) top.scrollIntoView({ block: 'start' });
}
/** New text below the question: focus it, and bring what follows it (the next button) into view too. Where both do not fit, with very large letters,
    the text comes first: whether the answer was right must not stand behind the header. */
function reveal(target) {
  changed = performance.now(); target.focus({ preventScroll: true });
  const result = $('wp-result'), header = document.querySelector('.navbar')?.offsetHeight || 0;
  const above = Math.max(0, result.getBoundingClientRect().top - target.getBoundingClientRect().top);   // the answer on a card stands above the buttons
  const tall = above + result.offsetHeight + header + 28 > window.innerHeight, first = tall && above ? target : result;
  first.style.scrollMarginTop = `${header + 12}px`;
  first.scrollIntoView({ block: tall ? 'start' : 'nearest' });
}

const button = (text, kind, click) => h('button', { type: 'button', class: `btn btn-${kind}`, on: { click: press(click) } }, text);

function start(terms) {
  way = $('wp-way-en').checked ? 'en' : voice && $('wp-way-hear').checked ? 'hear' : 'ko';
  how = $('wp-how-card').checked ? 'card' : 'pick';
  round = createRound(terms);
  ask();
}

function ask() {
  const t = round.term, group = groups.find((g) => g.terms.includes(t));
  replaceChildren($('wp-word'), h('span', { class: 'wp-place' }, `${round.place} · ${group.title}`), h('span', { class: 'sr-only' }, ': '), h('span', { class: 'wp-term' }, way === 'hear' ? 'Listen to the word' : asked(t, way === 'ko')));
  // A question in Korean can be heard as well as read. One in English has no button: the word is what it asks for.
  $('wp-round').dataset.way = way;
  replaceChildren($('wp-listen'), way !== 'en' && hear(t, way === 'hear' && 'Hear the word'));
  $('wp-ask').textContent = way === 'en' ? 'What is it in Korean?' : 'What does it mean?';
  replaceChildren($('wp-result'));
  replaceChildren($('wp-answers'), how === 'card' ? button('Show the answer', 'primary', turn)
    : h('div', { class: 'wp-choices', role: 'group', 'aria-labelledby': 'wp-ask' }, choicesFor(t, groups).map((c) => {
      const b = h('button', { type: 'button', class: 'wp-choice', dataset: { word: c.id } }, h('span', {}, asked(c, way === 'en')));
      b.addEventListener('click', press(() => pick(b)));
      return b;
    })));
  noteVoice(); show('wp-round', $('wp-word'));
}

/** Only the first time a word comes decides whether it is on the list of words to look at again. */
function record(knew) { const t = round.term; if (round.answer(knew)) list.mark(t.id, knew); }
function next() { if (round.next()) ask(); else finish(); }

/** With its answer, a word that was only heard is written out too, and its button goes: the one beside “Next word” is in view on a phone, this one is not. */
function told(t) { hush(); if (way === 'hear') { replaceChildren($('wp-word').querySelector('.wp-term'), korean(t)); replaceChildren($('wp-listen')); } }
/** The line about the voice stands there only while there is a button to press. */
function noteVoice() { $('wp-hear-note').hidden = !$('wp-round').querySelector('.hear'); }

function pick(pressed) {
  const t = round.term, right = pressed.dataset.word === t.id;
  record(right);
  for (const b of $('wp-answers').querySelectorAll('.wp-choice')) {
    b.disabled = true;
    const isRight = b.dataset.word === t.id;
    if (!isRight && b !== pressed) continue;
    b.classList.add(isRight ? 'is-correct' : 'is-wrong');
    b.append(h('span', { class: 'wp-mark', 'aria-hidden': 'true' }, isRight ? '✓' : '✗'), h('span', { class: 'sr-only' }, isRight ? ' (correct answer)' : ' (your answer)'));
  }
  told(t);
  const verdict = h('p', { class: 'wp-verdict', tabindex: '-1' }, h('strong', {}, right ? 'Correct.' : 'Not this one.'), ' ', way === 'hear' ? korean(t) : t.term, ` ${meaning(t)}${right ? '' : ' It comes again.'}`);
  replaceChildren($('wp-result'), verdict, h('p', { class: 'wp-actions' }, hear(t), button(round.more ? 'Next word' : 'Finish', 'primary', next)));
  noteVoice(); reveal(verdict);
}

function turn() {
  const t = round.term; told(t);
  const answer = h('div', { class: 'wp-back-side', tabindex: '-1' }, h('p', { class: 'wp-term' }, side(t, way === 'en')), way === 'hear' && h('p', {}, korean(t)), t.plain ? h('p', {}, t.plain) : null, t.alias ? h('p', {}, alsoCalled(t)) : null);
  replaceChildren($('wp-answers'), answer);
  const say = (knew) => () => { record(knew); next(); };
  replaceChildren($('wp-result'), h('p', { class: 'wp-actions' }, hear(t), button('I knew it', 'primary', say(true)), button('Not yet', 'secondary', say(false))));
  noteVoice(); reveal(answer);
}

function finish() {
  const again = round.again, done = !round.term;
  const title = h('h2', { tabindex: '-1' }, done ? 'That was the last word' : 'Practice ended');
  const seen = done ? '' : `You answered ${round.tried} of ${count(round.total)}. `;
  const parts = [title];
  if (again.length) parts.push(
    h('p', {}, `${seen}Look at ${again.length === 1 ? 'this word' : `these ${again.length} words`} again:`),
    h('ul', { class: 'wp-again' }, again.map((t) => h('li', {}, h('a', { href: `/glossary.html?org=${org}#${t.id}` }, korean(t)), ' ', english(t)))),
    h('p', { class: 'wp-note' }, list.kept ? 'This browser keeps the list, so that you can practice only these next time.' : 'This browser doesn’t let the page keep anything, so the list is gone when you leave.'));
  else parts.push(h('p', {}, round.tried ? `${seen}You knew ${round.tried === 1 ? 'it' : 'each of them'} the first time.` : 'You didn’t answer a word.'));
  parts.push(h('p', { class: 'wp-actions' },
    again.length ? button('Practice only these', 'primary', () => start(again)) : null,
    button('Choose other words', again.length ? 'secondary' : 'primary', () => { setup(); if (settings) settings.open = true; show('wp-setup', $('wp-group'), settings ? $('wp-words') : $('wp-setup')); })));
  replaceChildren($('wp-done'), ...parts);
  show('wp-done', title);
}

const saved = () => all.filter((t) => list.ids.includes(t.id));
function setup() {
  const words = saved();
  $('wp-saved').hidden = !words.length;
  $('wp-cleared').hidden = true;
  $('wp-saved-words').textContent = `${words.slice(0, 8).map((t) => t.term).join(', ')}${words.length > 8 ? ` and ${words.length - 8} more` : ''}. ${list.kept ? 'Only this browser keeps the list.' : 'The list is gone when you leave the page.'}`;
}

const NOTES = {
  wt: 'The spellings are those of the word list. Your school may use others.',
  itf: 'There is more than one ITF federation, and they spell some words in different ways. The list of your own school decides.',
};
const groupNow = () => [...groups, ...belts].find((g) => g.id === $('wp-group').value);
/** The chosen words with their meanings, to read and to hear before the first question. They are written when somebody opens the list. */
function learnFirst() {
  const box = $('wp-first'), group = groupNow();
  hush(); sayChosen();
  box.hidden = !group;   // all the words at once are the word list, which has its own page
  $('wp-first').querySelector('summary').textContent = $('wp-group').value === 'counting' ? `${voice ? 'Listen' : 'Read'} first: count to ten` : voice ? 'Listen first: hear these words' : 'New to these words? Learn them first';
  if (!group || !box.open) return;
  const spoken = group.terms.filter((t) => t.hangul);
  replaceChildren($('wp-first-words'), voice && spoken.length > 1 ? h('p', {}, hearButton(spoken.map((t) => t.hangul), { name: 'all of them', text: 'Hear all of them' })) : null,
    h('ul', { class: 'wp-first-list', role: 'list' }, group.terms.map((t) => h('li', {}, hear(t), h('span', {}, h('strong', {}, korean(t)), ' ', english(t))))));
}
/** An address that names the words has chosen already: what they are, the words to hear first and “Start” stand together. All the choices wait under
    “Change something”, as on the page that calls the moves. */
function foldSettings() {
  const form = $('wp-setup'), first = [h('h2', { id: 'wp-chosen' }), $('wp-first'), $('wp-start').parentNode], last = [$('wp-spelling'), $('wp-saved'), $('wp-cleared')];
  const box = h('div', {}, [...form.children]);   // everything, in its order; what stands above and below comes out again
  settings = h('details', { class: 'wp-change', id: 'wp-change' }, h('summary', {}, 'Change something'), box);
  for (const el of [...first, settings, ...last]) form.append(el);
  sayChosen();
}
/** “Counting to ten: 10 words”. The name of a belt has a colon already: “8th gup: yellow belt (6 words)”. */
function sayChosen() {
  const group = groupNow();
  if (settings) $('wp-chosen').textContent = !group ? `All ${STYLES[org]} words: ${all.length}` : group.title.includes(':') ? `${group.title} (${count(group.terms.length)})` : `${group.title}: ${count(group.terms.length)}`;
}
/** Takes the words of one style, and says so beside “Start”. A group that both styles have stays chosen. */
function useStyle(next, group = $('wp-group').value) {
  org = next;
  groups = groupWords(data, org); all = groups.flatMap((g) => g.terms); belts = gradeWords(data, org, all);
  const option = (g) => h('option', { value: g.id }, `${g.title} (${g.terms.length})`);
  replaceChildren($('wp-group'), ...groups.map(option), belts.length ? h('optgroup', { label: 'New words for one belt' }, belts.map(option)) : null, h('option', { value: 'all' }, `All ${STYLES[org]} words (${all.length})`));
  $('wp-group').value = group === 'all' || [...groups, ...belts].some((g) => g.id === group) ? group : 'counting';   // the numbers are the easiest beginning
  $('wp-belts').hidden = !belts.length;
  $('wp-with').textContent = `${STYLES[org]} words`;
  $('wp-spelling').textContent = NOTES[org];
  $('wp-any').hidden = true;
  learnFirst(); setup();
}
/** What goes with a style that is known: its answer to the question, the line under the title, its short list and the way to its words. */
function sayStyle() {
  $(`wp-org-${org}`).checked = true;
  for (const id of Object.keys(STYLES)) $(`wp-sheet-${id}`).hidden = id !== org;
  if (!other) { other = button('', 'secondary', turnList); $('wp-print').append(other); }
  other.textContent = `Show the ${otherStyle().toUpperCase()} list`;
  $('wp-which').textContent = `Words of ${STYLES[org]} schools.`;
  document.querySelector('.wp-back a').href = `/glossary.html?org=${org}`;   // the list opens with the same words
}
const choose = (id) => { useStyle(id); sayStyle(); saveStyle(storage(), id); share(); };
/** “I don’t know”: the words that both styles have, in the spelling of WT. It is no answer to keep: the question stands there again next time. */
function chooseAny() {
  useStyle('wt'); sayStyle(); $('wp-org-any').checked = true; $('wp-any').hidden = false; saveStyle(storage(), ''); share();
  // The note stands below the pressed choice. On a phone it comes into view.
  $('wp-any').scrollIntoView({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth' });
}
/** The other style's short list, from a button beside the list: the choice of the style stands far above it, and the list of the style chosen last looks
 *  like the only one. The list stays where it is on the screen, though the text above it changes. */
const otherStyle = () => Object.keys(STYLES).find((id) => id !== org);
function turnList() {
  const top = other.getBoundingClientRect().top;
  choose(otherStyle()); changed = performance.now();
  window.scrollBy(0, other.getBoundingClientRect().top - top);
  const title = $(`wp-sheet-${org}`).querySelector('h3');
  title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true });
}
/** The address names what is chosen, so that it can be sent to a class. */
function share() { history.replaceState(null, '', `${location.pathname}?group=${$('wp-group').value}&org=${org}${location.hash}`); }
/** An address from before there were ITF words names only a group. One that only one style has says which it is; for the others it is the style chosen
 *  last, that of the visitor's belt, or WT, whose words these links meant. */
function styleOf(asked, group) {
  if (Object.hasOwn(STYLES, asked)) return asked;
  const having = Object.keys(STYLES).filter((id) => [...groupWords(data, id), ...gradeWords(data, id)].some((g) => g.id === group));
  return having.length === 1 ? having[0] : firstStyle(storage(), beltStyle(createBeltStore(storage))) || (having.length || group === 'all' ? 'wt' : '');
}

async function init() {
  const address = new URLSearchParams(location.search), group = address.get('group');
  $('wp-nojs').hidden = true;
  $('wp-print').hidden = false; $('wp-print').querySelector('button').addEventListener('click', () => window.print());
  try { data = await loadJSON('/data/glossary.json', { validate }); }
  catch { $('wp-load-error').hidden = false; $('wp-room').classList.remove('wp-wait'); return; }
  list = createList(storage(), data.terms.map((t) => t.id));
  const style = styleOf(address.get('org') ?? '', group);
  // Where nothing says which words this visitor needs, the page begins with counting to ten, which is the same in both styles, in the spelling of WT. The question stays open.
  useStyle(style || 'wt', group);
  if (style) sayStyle(); else for (const id of ['wt', 'itf', 'any']) $(`wp-org-${id}`).checked = false;   // after Back the browser can mark one again, and a marked one sends no change
  if (style && group === $('wp-group').value) foldSettings();
  for (const id of Object.keys(STYLES)) $(`wp-org-${id}`).addEventListener('change', () => choose(id));
  $('wp-org-any').addEventListener('change', chooseAny);
  $('wp-group').addEventListener('change', () => { share(); learnFirst(); });
  $('wp-first').addEventListener('toggle', learnFirst);
  $('wp-setup').addEventListener('submit', (e) => { e.preventDefault(); const g = [...groups, ...belts].find((x) => x.id === $('wp-group').value); start(g ? g.terms : all); });
  $('wp-saved-only').addEventListener('click', press(() => start(saved())));
  $('wp-saved-clear').addEventListener('click', press(() => { list.clear(all.map((t) => t.id)); setup(); $('wp-cleared').hidden = false; $('wp-cleared').focus(); }));
  $('wp-end').addEventListener('click', press(finish));
  // The choice “Hear it” stands there from the start where the voice is found in time, so that nothing moves; a late one still brings it.
  await Promise.race([new Promise((known) => { onKoreanVoice((found) => { voice = found; $('wp-hear').hidden = !found; learnFirst(); known(); }); }), new Promise((go) => { setTimeout(go, 500); })]);
  $('wp-app').hidden = false; $('wp-room').classList.remove('wp-wait');
  if (location.hash === '#short-list') $('short-list').scrollIntoView();   // what stands above it has just grown
}
init();
followBelt();
