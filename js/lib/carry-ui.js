/* The two sides of "Take this to another phone or computer" on My learning: the link with its square code, and the question before something is
   added. js/pages/learning.js loads this file only when one of them is asked for. What goes along, and every check, is in js/lib/carry.js.
   Words from a link are put on the page as text only. */
import { h, replaceChildren } from './dom.js';
import { loadJSON } from './data.js';
import { validateForms } from './validators.js';
import { validateEvents } from './events.js';
import { copyText } from './lesson-nav.js';
import { focusTarget } from './focus-keep.js';
import { qrCode } from './qr.js';
import { codePicture } from './qr-picture.js';
import { FILE_NAME, MAX_FILE, addAll, carryFile, carryLink, collect, contents, needs, readCarryFile, resultLines, tidy } from './carry.js';

const button = (text, kind, click) => h('button', { type: 'button', class: `btn ${kind} btn-sm`, on: { click } }, text);
const lines = (list) => h('ul', { class: 'carry-list', role: 'list' }, list.map((line) => h('li', {}, line)));

/* ---------- from here ---------- */

/** Fills the box with the link to what is kept now. Returns a function that does it again when something has changed meanwhile. */
export function showCarry(box, forms) {
  let shown = null;
  const draw = () => {
    const all = collect(), link = carryLink(all, location.origin), now = JSON.stringify(all);
    if (now === shown) return;
    shown = now;
    const parts = contents(tidy(all), forms), title = h('h3', { id: 'carry-box-title', tabindex: '-1' }, !parts.length ? 'Nothing to take along yet' : link ? 'Your link' : 'Your file');
    if (!parts.length) { replaceChildren(box, title, h('p', {}, 'This browser keeps nothing for you yet. Save a form, use a lesson’s player or make a practice plan first.')); return; }
    const code = link ? qrCode(link) : null, said = h('p', { class: 'carry-said', role: 'status' }), say = (text) => { said.textContent = text; };
    const field = h('input', { type: 'text', id: 'carry-link', readonly: true, spellcheck: 'false', autocomplete: 'off', value: link });
    field.value = link;
    const copy = async () => {
      say('');
      const { ok } = await copyText(link, { clipboard: navigator.clipboard });
      if (!ok) { field.focus(); field.select(); }
      say(ok ? 'Link copied.' : 'Copying did not work. The link is selected: copy it from there.');
    };
    const send = async () => {
      say('');
      try { await navigator.share({ title: 'My learning on TKDflow', url: link }); }
      // AbortError: closed without sending. InvalidStateError: pressed twice, the first press has already opened the sheet.
      catch (e) { if (!['AbortError', 'InvalidStateError'].includes(e?.name)) say('Sending did not work here. Copy the link instead.'); }
    };
    const save = () => {
      const url = URL.createObjectURL(new Blob([carryFile(all)], { type: 'text/plain' })), to = h('a', { href: url, download: FILE_NAME, hidden: true });
      document.body.append(to); to.click(); to.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      say(`Look for ${FILE_NAME} in your downloads. On the other device, open it at the end of My learning.`);
    };
    replaceChildren(box, title,
      h('p', {}, `The ${link ? 'link' : 'file'} holds this, with the names and dates:`), lines(parts.map((part) => part.text)),
      h('p', {}, `It holds what is here now, and not what you do later. Make it on the day you change ${link ? 'phones' : 'devices'}.`),
      h('p', { class: 'carry-own' }, `Everyone who has the ${link ? 'link' : 'file'} can read it. Send it only to yourself.`),
      code && h('figure', { class: 'carry-code' }, codePicture(code, 'carry-code-svg', 'QR code with your link'), h('figcaption', {}, 'Point the camera of the other phone or tablet at this code. Open the link in the browser that you use there.')),
      !code && h('p', {}, link ? 'This is too much for a QR code that a phone can read. Send yourself the link or a file.' : 'This is too much for a link. Save it as a file, and send the file to yourself.'),
      link && [h('label', { for: 'carry-link' }, 'Link'), field],
      h('div', { class: 'learning-card-actions' }, link && button('Copy link', 'btn-primary', copy), link && typeof navigator.share === 'function' && button('Send link', 'btn-secondary', send),
        !code && button('Save as a file', link ? 'btn-secondary' : 'btn-primary', save)),
      said);
  };
  draw();
  return draw;
}

/* ---------- to here ---------- */

const PROBLEMS = {
  broken: (what) => `The ${what} is not complete, or something in it was changed on the way. Some apps cut long links. Make a new one on the other device.`,
  newer: () => 'It was made with a newer version of this page than your browser has. Load the page again.',
};
/** The site's own lists, for what a link has only a code for. */
async function listsFor(data) {
  const { events, words, scenes } = needs(data);
  const [calendar, glossary, referee] = await Promise.all([events && loadJSON('/data/competitions.json', { validate: validateEvents }), words && loadJSON('/data/glossary.json'), scenes && import('../referee/scenarios.js')]);
  return { events: calendar ? calendar.events : [], words: glossary ? glossary.terms.map((t) => t.id) : [], scenes: referee ? referee.SCENARIOS.map((s) => s.id) : [] };
}

/**
 * Says what came and asks. Nothing is kept before “Add to this device” is pressed.
 * @param {Element} box
 * @param {{data?: object, problem?: string}} read what the link or the file said
 * @param {{what: string, focus: boolean, account: () => boolean, close: () => void, added: () => void}} page close: the question is answered with no;
 *   added: something was added. Both take the data out of the address and show the page again.
 */
export async function askToAdd(box, read, { what, focus, account, close, added }) {
  const title = (text) => h('h2', { id: 'learning-got-title', tabindex: '-1' }, text), show = (...parts) => { replaceChildren(box, ...parts); };
  const heard = () => { focusTarget(box.querySelector('h2')); window.scrollTo({ top: 0, behavior: 'instant' }); };
  if (read.problem) {
    show(title(`This ${what} can’t be read`), h('p', {}, PROBLEMS[read.problem](what)), h('div', { class: 'learning-card-actions' }, button('Go to My learning', 'btn-primary', close)));
    if (focus) heard();
    return;
  }
  const { data } = read;
  let forms;
  try { forms = await loadJSON('/data/forms.json', { validate: validateForms }); } catch { lost(); return; }
  const said = h('p', { class: 'carry-said', role: 'status' }), add = button('Add to this device', 'btn-primary', put);
  show(title(`Add what this ${what} holds?`), h('p', {}, 'It comes from another phone or computer:'), lines(contents(data, forms).map((part) => part.text)),
    h('p', {}, 'Nothing that is kept here is deleted. If a form is in both, the later place counts.'),
    h('p', {}, `If you did not make this ${what} yourself, choose “No, thanks”.`),
    h('div', { class: 'learning-card-actions' }, add, button('No, thanks', 'btn-secondary', close)), said);
  if (focus) heard();

  function lost() {
    show(title('A part of the page did not load'), h('p', {}, `Check your connection and load the page again. Nothing is lost: the ${what} still holds everything.`),
      h('div', { class: 'learning-card-actions' }, button('Load the page again', 'btn-primary', () => location.reload()), button('Go to My learning', 'btn-secondary', close)));
    if (focus) heard();
  }
  async function put() {
    if (add.getAttribute('aria-disabled')) return;   // pressed twice
    add.setAttribute('aria-disabled', 'true'); said.textContent = 'Adding…';
    let lists;
    try { lists = await listsFor(data); } catch { add.removeAttribute('aria-disabled'); said.textContent = 'A part of the page did not load. Check your connection and press the button again.'; return; }
    const results = addAll(data, lists), failed = results.some((r) => r.failed), more = results.some((r) => !r.failed && (r.added || r.updated)), left = results.some((r) => r.full || r.gone || r.other);
    show(title(failed ? 'Not everything was added' : more ? 'Added to this device' : left ? 'Nothing was added' : 'Everything is here already'),
      failed && h('p', {}, `This browser refuses to keep it, or has no room. The ${what} still holds everything: try it in another browser.`),
      lines(resultLines(results).map(({ name, href, text }) => [href ? h('a', { href }, name) : name, `: ${text}`])),
      account() && results.some((r) => r.part === 'forms') && h('p', {}, 'You are signed in. The forms are in this browser now, not in your account. “Add browser saves to my account” below copies them.'));
    added({ failed });
    heard();
  }
}

/** Reads a file that somebody chose. */
export async function readFile(file) {
  if (!file || file.size > MAX_FILE) return { problem: 'broken' };
  try { return readCarryFile(await file.text()); } catch { return { problem: 'broken' }; }
}
